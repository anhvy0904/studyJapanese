import { randomBytes, randomUUID, scrypt, createHash, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import type { Client, Row } from '@libsql/client';
import { createClient as createRemote } from '@libsql/client/http';

export const SESSION_SECONDS = 14 * 24 * 60 * 60;
export type Profile = {
  id: string;
  name: string;
  email: string;
  goal: string;
  createdAt: number;
};

export function accountConfigured() {
  const url = process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN;
  if (!url && !token) return !process.env.VERCEL;
  return !!url && /^(libsql|https):\/\//.test(url) && !!token;
}

let connection: Promise<Client> | undefined;
async function initialize() {
  if (!accountConfigured()) throw new Error('Missing account database configuration');
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) mkdirSync('.jlpt-data', { recursive: true });
  const db = url
    ? createRemote({ url, authToken: process.env.TURSO_AUTH_TOKEN })
    : (await import('@libsql/client/sqlite3')).createClient({ url: 'file:.jlpt-data/accounts.db' });
  // Two local Next processes may briefly contend for the same SQLite file.
  // The HTTP service handles its own locking and does not accept this pragma.
  if (!url) await db.execute('PRAGMA busy_timeout = 4000');
  await db.batch([
    `CREATE TABLE IF NOT EXISTS learners (
       id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
       salt TEXT NOT NULL, password_hash TEXT NOT NULL,
       goal TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS learner_sessions (
       digest TEXT PRIMARY KEY, learner_id TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
       expires_at INTEGER NOT NULL
    )`,
    'CREATE INDEX IF NOT EXISTS session_expiry ON learner_sessions(expires_at)',
    `CREATE TABLE IF NOT EXISTS learner_progress (
       learner_id TEXT PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
       revision INTEGER NOT NULL, payload TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS recovery_codes (
      learner_id TEXT PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
      digest TEXT NOT NULL, expires_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS account_limits (
       bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, resets_at INTEGER NOT NULL
    )`,
  ], 'write');
  return db;
}
function database() {
  return connection ??= initialize().catch(error => {
    connection = undefined;
    throw error;
  });
}

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function allowAttempt(ip: string, email: string) {
  const db = await database();
  const now = Date.now();
  const results = await db.batch([
    { sql: 'DELETE FROM account_limits WHERE resets_at <= ?', args: [now] },
    ...['ip:' + ip, 'email:' + email].map(key => ({
      sql: `INSERT INTO account_limits VALUES (?, 1, ?)
            ON CONFLICT(bucket) DO UPDATE SET hits = hits + 1 RETURNING hits`,
      args: [digest(key), now + 60000],
    })),
  ], 'write');
  return Number(results[1].rows[0].hits) <= 30 && Number(results[2].rows[0].hits) <= 8;
}

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (err, hash) => err ? reject(err) : resolve(hash));
  });
}

function profile(row: Row): Profile {
  return {
    id: String(row.id), email: String(row.email), name: String(row.name),
    goal: String(row.goal), createdAt: Number(row.created_at),
  };
}

export async function authenticate(email: string, password: string, name?: string) {
  const db = await database();
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const id = randomUUID();
  const statements = [];
  let learner: string = id;
  let verifiedHash: string | null = null;
  if (name !== undefined) {
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(password, salt)).toString('hex');
    statements.push({
      sql: `INSERT INTO learners(id, email, name, salt, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`,
      args: [id, email, name, salt, hash, now],
    });
  } else {
    const { rows: [row] } = await db.execute({
      sql: 'SELECT id, salt, password_hash FROM learners WHERE email = ?', args: [email],
    });
    const hash = await derive(password, String(row?.salt ?? randomBytes(16).toString('hex')));
    if (!row || !timingSafeEqual(hash, Buffer.from(String(row.password_hash), 'hex'))) return null;
    learner = String(row.id);
    verifiedHash = String(row.password_hash);
  }
  // The new UUID is only present if registration succeeded, even for concurrent requests.
  const results = await db.batch([
    ...statements,
    { sql: 'DELETE FROM learner_sessions WHERE expires_at <= ?', args: [now] },
    {
      sql: `INSERT INTO learner_sessions SELECT ?, id, ? FROM learners WHERE id = ? AND (? IS NULL OR password_hash=?)`,
      args: [digest(token), now + SESSION_SECONDS * 1000, learner, verifiedHash, verifiedHash],
    },
    { sql: 'SELECT id, email, name, goal, created_at FROM learners WHERE id = ?', args: [learner] },
  ], 'write');
  const row = results[results.length - 1].rows[0];
  return row && results[results.length - 2].rowsAffected ? { token, user: profile(row) } : null;
}

export async function readProfile(token?: string, edit?: Pick<Profile, 'id' | 'name' | 'goal'>) {
  if (!token) return null;
  const db = await database();
  const session = 'SELECT learner_id FROM learner_sessions WHERE digest = ? AND expires_at > ?';
  const values = [digest(token), Date.now()];
  const { rows: [row] } = await db.execute(edit ? {
    sql: `UPDATE learners SET name = ?, goal = ? WHERE id = ? AND id = (${session})
          RETURNING id, email, name, goal, created_at`,
    args: [edit.name, edit.goal, edit.id, ...values],
  } : {
    sql: `SELECT id, email, name, goal, created_at FROM learners WHERE id = (${session})`,
    args: values,
  });
  return row ? profile(row) : null;
}

export async function signOut(token?: string) {
  if (!token) return;
  const db = await database();
  await db.execute({ sql: 'DELETE FROM learner_sessions WHERE digest = ?', args: [digest(token)] });
}

// Keep progress writes isolated from account initialization. The first pre-sync
// version and the six most recent revisions can be recovered per account.
async function progressDatabase() {
  const db = await database();
  await (historyReady ??= db.execute(`CREATE TABLE IF NOT EXISTS learner_progress_history (
    learner_id TEXT NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL, payload TEXT NOT NULL, archived_at INTEGER NOT NULL,
    PRIMARY KEY (learner_id, revision)
  )`).catch(error => { historyReady = undefined; throw error; }));
  return db;
}
let historyReady: Promise<unknown> | undefined;

export async function progressHistory(id: string, revision?: number) {
  const db = await progressDatabase();
  if (revision !== undefined) {
    const result = await db.execute({
      sql: 'SELECT payload FROM learner_progress_history WHERE learner_id=? AND revision=?',
      args: [id, revision],
    });
    return result.rows[0] ? JSON.parse(String(result.rows[0].payload)) : null;
  }
  const result = await db.execute({
    sql: 'SELECT revision, archived_at FROM learner_progress_history WHERE learner_id=? ORDER BY revision DESC',
    args: [id],
  });
  return result.rows.map(row => ({revision:Number(row.revision), time:Number(row.archived_at)}));
}

export async function progressSnapshot(id: string, update?: {revision:number;payload:string}, since = -1) {
  const db = await database();
  if (!update) {
    const { rows: [row] } = await db.execute({
      sql: 'SELECT revision, CASE WHEN revision <> ? THEN payload END AS payload FROM learner_progress WHERE learner_id=?',
      args: [since, id],
    });
    if (!row) return null;
    return row.payload === null ? {revision: Number(row.revision), unchanged: true}
      : {revision: Number(row.revision), backup: JSON.parse(String(row.payload))};
  }
  if (update.revision === 0) {
    const result = await db.execute({
      sql: 'INSERT INTO learner_progress VALUES (?,1,?) ON CONFLICT DO NOTHING',
      args: [id,update.payload],
    });
    return result.rowsAffected ? {revision:1} : null;
  }

  // One write transaction. A stale client cannot archive or replace a newer row.
  await progressDatabase();
  const [,updated] = await db.batch([
    {sql:`INSERT OR IGNORE INTO learner_progress_history
      SELECT learner_id, revision, payload, ? FROM learner_progress WHERE learner_id=? AND revision=?`,
      args:[Date.now(),id,update.revision]},
    {sql:'UPDATE learner_progress SET revision=revision+1,payload=? WHERE learner_id=? AND revision=?',
      args:[update.payload,id,update.revision]},
    {sql:`DELETE FROM learner_progress_history WHERE learner_id=?
      AND revision<>(SELECT MIN(revision) FROM learner_progress_history WHERE learner_id=?)
      AND revision<(SELECT revision-6 FROM learner_progress WHERE learner_id=?)`,args:[id,id,id]},
  ],'write');
  return updated.rowsAffected === 1 ? {revision:update.revision+1} : null;
}

type Recovery = {action:'reset';email:string;code:string;password:string} |
  {action:'issue'|'change';id:string;current:string;password?:string};
export async function managePassword(body:Recovery, token?:string) {
  const db = await database();
  const session = 'SELECT learner_id FROM learner_sessions WHERE digest=? AND expires_at>?';
  // The condition is rechecked by the write transaction after the expensive KDF.
  let condition:string, args:(string|number)[];
  if (body.action==='reset') {
    condition='email=? AND id IN (SELECT learner_id FROM recovery_codes WHERE digest=? AND expires_at>?)';
    args=[body.email,digest(body.code),Date.now()];
  } else {
    if (!token) return null;
    const {rows:[row]} = await db.execute({
      sql:'SELECT salt,password_hash FROM learners WHERE id=? AND id=('+session+')',
      args:[body.id,digest(token),Date.now()]
    });
    if (!row || !timingSafeEqual(await derive(body.current,String(row.salt)), Buffer.from(String(row.password_hash),'hex'))) return null;
    condition='id=? AND password_hash=? AND id=('+session+')';
    args=[body.id,String(row.password_hash),digest(token),Date.now()];
    if(body.action==='issue') {
      const code=randomBytes(24).toString('hex');
      const result=await db.execute({
        sql:'INSERT OR REPLACE INTO recovery_codes SELECT id,?,? FROM learners WHERE '+condition,
        args:[digest(code),Date.now()+365*86400000,...args]
      });
      return result.rowsAffected===1 ? {code} : null;
    }
  }
  if(!body.password) return null;
  const salt=randomBytes(16).toString('hex');
  const hash=(await derive(body.password,salt)).toString('hex');
  // Fresh random salt and derived hash identify only the row changed in this batch.
  const changed='SELECT id FROM learners WHERE salt=? AND password_hash=?';
  const [updated]=await db.batch([
    {sql:'UPDATE learners SET salt=?,password_hash=? WHERE '+condition,args:[salt,hash,...args]},
    {sql:'DELETE FROM learner_sessions WHERE learner_id IN ('+changed+')',args:[salt,hash]},
    {sql:'DELETE FROM recovery_codes WHERE learner_id IN ('+changed+')',args:[salt,hash]},
  ],'write');
  return updated.rowsAffected===1 ? {user:null} : null;
}

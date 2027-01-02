import { loadLocalModule } from '../scripts/project-module.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const { NextRequest } = require('next/server');

// Exercise the app's TypeScript handlers and real SQL against an isolated database.
// Neither local credentials nor production URLs are used by this suite.
function load(file, dependencies = {}, globals = {}) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const resolve = name => dependencies[name] ?? require(name);
  new Function('exports', 'require', ...Object.keys(globals), outputText)(exports, resolve, ...Object.values(globals));
  return exports;
}

function setup(env = {}, remote = false) {
  const db = require('@libsql/client/sqlite3').createClient({ url: ':memory:' });
  const accounts = load('lib/accounts.ts', {
    'node:fs': { mkdirSync: () => {} },
    '@libsql/client/sqlite3': { createClient: () => {
      assert.equal(remote, false);
      return db;
    } },
    '@libsql/client/http': { createClient: options => {
      assert.ok(remote);
      assert.deepEqual(options, { url: 'libsql://example.test', authToken: 'test' });
      return db;
    } },
  }, { process: { env } });
  const route = load('app/api/account/route.ts', { '@/lib/accounts': accounts }, { process: { env } });
  async function request(body, cookie = '', extra = {}) {
    const method = body ? 'POST' : 'GET';
    const req = new NextRequest('https://example.test/api/account', {
      method, headers: { cookie, 'Content-Type': 'application/json', 'X-JLPT-Client': 'web', ...extra },
      body: JSON.stringify(body),
    });
    const res = await route[method](req);
    const header = res.headers.get('set-cookie') || '';
    assert.match(res.headers.get('cache-control'), /no-store/);
    return { status: res.status, data: await res.json(), cookie: header.split(';')[0], header };
  }
  return { request, db, accounts };
}

const login = { action: 'login', email: 'mai@example.test', password: 'only-for-this-test' };
const register = { ...login, action: 'register', name: ' Mai ' };

test('registration normalizes identity and issues a private session, without storing plaintext secrets', async () => {
  const { request, db } = setup();
  const a = await request({ ...register, email: ' MAI@example.test ' });
  assert.equal(a.status, 200);
  assert.match(a.header, /HttpOnly/i);
  assert.match(a.header, /Secure/i);
  assert.match(a.header, /SameSite=lax/i);
  assert.equal(a.data.user.email, login.email);
  assert.equal(a.data.user.name, 'Mai');
  assert.deepEqual(Object.keys(a.data.user).sort(), ['createdAt', 'email', 'goal', 'id', 'name']);
  const stored = await db.execute('SELECT * FROM learners JOIN learner_sessions ON learners.id = learner_id');
  assert.ok(!JSON.stringify(stored.rows).includes(login.password));
  assert.ok(!JSON.stringify(stored.rows).includes(a.cookie.split('=')[1]));
  assert.deepEqual((await request(undefined, a.cookie)).data.user, a.data.user);
  assert.equal((await request(register)).status, 409);
  assert.equal((await request({ ...login, password: 'wrong-password' })).status, 401);
  assert.equal((await request({ ...login, email: 'other@example.test' })).status, 401);
  assert.equal((await request(login)).data.user.id, a.data.user.id);
});

test('rejects invalid fields, extra privileges and cross-site writes', async () => {
  const { request } = setup();
  for (const fields of [{ name: ' ' }, { email: 'bad' }, { password: '123' }, { role: 'admin' }]) {
    assert.equal((await request({ ...register, ...fields })).status, 400);
  }
  assert.equal((await request(register, '', { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await request(register, '', { 'X-JLPT-Client': '' })).status, 403);
});

test('only the session owner can update a profile, including across logins', async () => {
  const { request } = setup();
  const a = await request(register);
  const b = await request({ ...register, name: 'An', email: 'an@example.test' });
  const edit = { action: 'edit', id: a.data.user.id, name: 'Mai Anh', goal: 'Đỗ N3' };
  assert.equal((await request(edit)).status, 401);
  assert.equal((await request(edit, b.cookie)).status, 401);
  assert.equal((await request(edit, a.cookie)).status, 200);
  assert.equal((await request(login)).data.user.goal, edit.goal);
  assert.equal((await request(undefined, b.cookie)).data.user.name, 'An');
});

test('logout revokes only that session and expired sessions cannot read or edit', async () => {
  const { request, db } = setup();
  const a = await request(register);
  const b = await request(login);
  assert.match((await request({ action: 'logout' }, a.cookie)).header, /Max-Age=0/);
  assert.equal((await request(undefined, a.cookie)).data.user, null);
  assert.equal((await request(undefined, b.cookie)).data.user.name, 'Mai');
  await db.execute('UPDATE learner_sessions SET expires_at = 0');
  assert.equal((await request(undefined, b.cookie)).data.user, null);
  assert.equal((await request({ action: 'edit', id: b.data.user.id, name: 'An', goal: '' }, b.cookie)).status, 401);
});

test('limits persist in SQL and block rapid repeated attempts', async () => {
  const { accounts, request } = setup();
  for (let i = 0; i < 8; i++) assert.ok(await accounts.allowAttempt('local', login.email));
  assert.equal((await request(login)).status, 429);
});

test('Vercel never silently creates accounts on ephemeral storage', async () => {
  for (const env of [{ VERCEL: '1' }, { TURSO_DATABASE_URL: 'libsql://example.test' }, { TURSO_AUTH_TOKEN: 'test' }]) {
    const { request } = setup(env);
    assert.equal((await request()).data.available, false);
    assert.equal((await request(register)).status, 503);
  }
});

test('configured Vercel selects the HTTP adapter and passes Turso credentials only to the server', async () => {
  const { request } = setup({ VERCEL: '1', TURSO_DATABASE_URL: 'libsql://example.test', TURSO_AUTH_TOKEN: 'test' }, true);
  const a = await request(register);
  assert.equal(a.status, 200);
  assert.equal((await request(undefined, a.cookie)).data.user.name, 'Mai');
  assert.match(a.header, /Secure/i);
});

test('companion preferences follow the active learner and safely handle invalid local data', () => {
  const store = new Map();
  const storage = load('lib/learnerStorage.ts', {}, { localStorage: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  } });
  const { companionKey, readCompanion, defaults } = load('components/companionSettings.ts', {
    '@/lib/learnerStorage': storage,
  });
  const preferences = { name: 'Mochi', nickname: 'Vy', accessory: 'flower', motion: false };
  storage.selectLearner('A');
  storage.learnerStorage.setItem(companionKey, JSON.stringify(preferences));
  assert.deepEqual(readCompanion(), preferences);
  storage.selectLearner('B');
  assert.deepEqual(readCompanion(), defaults);
  storage.learnerStorage.setItem(companionKey, '{"name":42,"accessory":"other","motion":"bad"}');
  assert.deepEqual(readCompanion(), defaults);
  storage.selectLearner();
  storage.learnerStorage.setItem(companionKey, '{broken');
  assert.deepEqual(readCompanion(), defaults);
  assert.equal(storage.learnerStorage.getItem(companionKey), '{broken');
  storage.selectLearner('A');
  assert.deepEqual(readCompanion(), preferences);
});

test('guest, A and B isolate old keys, lesson scans, goals, cards and attempts', () => {
  const store = new Map([['jlptn3:v1:attempts', 'guest']]);
  const localStorage = {
    get length() { return store.size; },
    key: i => Array.from(store.keys())[i],
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: k => store.delete(k),
  };
  const { learnerStorage: storage, selectLearner } = load('lib/learnerStorage.ts', {}, { localStorage });
  const keys = ['jlptn3:v1:attempts', 'jlptn3:v2:study', 'jlptn3:v1:flashcards_list', 'vuyanh-translation-v2:1:vi-ja'];
  for (const id of ['A', 'B']) {
    selectLearner(id);
    assert.deepEqual(storage.keys(), []);
    for (const key of keys) {
      assert.equal(storage.getItem(key), null);
      storage.setItem(key, id);
    }
    assert.deepEqual(storage.keys(), keys);
  }
  storage.removeItem(keys[0]);
  selectLearner('A');
  for (const key of keys) assert.equal(storage.getItem(key), 'A');
  selectLearner();
  assert.deepEqual(storage.keys(), [keys[0]]);
  assert.equal(storage.getItem(keys[0]), 'guest');
});

test('sync serializes competing writers and retains the first and six most recent revisions',async()=>{
  const {request,accounts,db}=setup();
  const id=(await request(register)).data.user.id;
  assert.ok(Number((await db.execute('PRAGMA busy_timeout')).rows[0].timeout)>0);
  const save=(revision,value)=>accounts.progressSnapshot(id,{revision,payload:JSON.stringify({value})});
  const first=await Promise.all([save(0,'one'),save(0,'two')]);
  assert.equal(first.filter(Boolean).length,1);
  const original=await accounts.progressSnapshot(id);
  const next=await Promise.all([save(1,'three'),save(1,'four')]);
  assert.equal(next.filter(Boolean).length,1);
  assert.deepEqual(await accounts.progressSnapshot(id,undefined,2),{revision:2,unchanged:true});
  assert.deepEqual(await accounts.progressHistory(id,1),original.backup);
  assert.equal(await accounts.progressHistory('other',1),null);
  for(let revision=2;revision<12;revision++) await save(revision,revision+1);
  assert.equal(await save(2,'stale'),null);
  assert.deepEqual((await accounts.progressHistory(id)).map(v=>v.revision),[11,10,9,8,7,6,1]);
  assert.deepEqual(await accounts.progressSnapshot(id),{revision:12,backup:{value:12}});
  await db.execute("CREATE TRIGGER deny_update BEFORE UPDATE ON learner_progress BEGIN SELECT RAISE(ABORT, 'fail'); END");
  await assert.rejects(save(12,'broken'));
  assert.equal(await accounts.progressHistory(id,12),null);
  assert.deepEqual(await accounts.progressSnapshot(id),{revision:12,backup:{value:12}});
});

test('progress API binds current and historical snapshots to session and owner, never caches them',async()=>{
  const {request,accounts}=setup();
  const {cookie,data:{user:{id}}}=await request(register);
  const route=load('app/api/progress/route.ts',{'@/lib/accounts':accounts,'@/lib/progressBackup':loadLocalModule('progressBackup')});
  const backup={owner:id,exportedAt:new Date().toISOString(),version:2,entries:{'jlptn3:v1:bookmarks':'["old"]'}};
  async function call(query,body,status,extra={}) {
    const method=body?'POST':'GET';
    const req=new NextRequest('https://example.test/api/progress'+query,{
      method,body:body?JSON.stringify(body):undefined,headers:{
        cookie,'Content-Type':'application/json','X-JLPT-Client':'web','X-Learner-Id':id,...extra,
      },
    });
    const res=await route[method](req);
    assert.equal(res.status,status);
    assert.match(res.headers.get('cache-control'),/private, no-store/);
    return res.json();
  }
  const first={revision:0,backup};
  await call('',first,403,{'sec-fetch-site':'cross-site'});
  await call('',first,401,{'x-learner-id':'wrong'});
  await call('',{...first,backup:{...backup,owner:'wrong'}},400);
  await call('',{...first,backup:{...backup,entries:{'jlpt_admin_secret':'{}'}}},400);
  await call('',{...first,backup:{...backup,entries:{'jlptn3:v2:study':'{broken'}}},400);
  await call('',first,413,{'content-length':'3500001'});
  assert.deepEqual(await call('',null,200),{revision:0,backup:null});
  await call('',first,200);
  await call('',first,409);
  await call('',{revision:1,backup},200);
  assert.deepEqual(await call('?since=2',null,200),{revision:2,unchanged:true});
  assert.deepEqual(await call('?history=1',null,200),{backup});
  await call('?history=1',null,401,{cookie:''});
  await call('?history',null,401,{'x-learner-id':'other'});
  await call('?history=-1',null,400);
  await call('?history=1234',null,404);
});

test('verified code rotation, one concurrent reset, password change and revocation preserve the learner',async()=>{
  const {request,accounts,db}=setup();
  const {cookie,data:{user:{id}}}=await request(register);
  const issue={action:'issue',id,current:login.password};
  await accounts.progressSnapshot(id,{revision:0,payload:'{"kept":true}'});
  assert.equal((await request({...issue,current:'wrong-current'},cookie)).status,401);
  const first=(await request(issue,cookie)).data.code;
  const code=(await request(issue,cookie)).data.code;
  assert.notEqual(first,code);
  assert.doesNotMatch(JSON.stringify((await db.execute('SELECT * FROM recovery_codes')).rows),new RegExp(code));
  const reset={action:'reset',email:login.email,code,password:require('node:crypto').randomUUID()};
  assert.equal((await request({...reset,code:first})).status,401);
  assert.deepEqual((await Promise.all([request(reset),request(reset)])).map(x=>x.status).sort(),[200,401]);
  assert.equal((await request(undefined,cookie)).data.user,null);
  await db.execute('DELETE FROM account_limits');
  assert.equal((await request(login)).status,401);
  const next=await request({...login,password:reset.password});
  assert.equal(next.data.user.id,id);
  assert.equal((await request({action:'change',id,current:reset.password,password:login.password},next.cookie)).status,200);
  assert.equal((await request(undefined,next.cookie)).data.user,null);
  assert.equal((await accounts.progressSnapshot(id)).backup.kept,true);
});

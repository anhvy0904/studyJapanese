// Only paths and digests are tracked. Reuse the current live deployment on a fresh checkout.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { contentOrigin } from './content-origins.cjs';
const backup = process.env.JLPT_CONTENT_BACKUP || '.jlpt-data/content-backup';
const backupOnly = process.argv.includes('--offline');
const saveBackup = process.argv.includes('--backup');
const hash = text => createHash('sha256').update(JSON.stringify(JSON.parse(text))).digest('hex');
const files = readFileSync(new URL('./content.sha256', import.meta.url), 'utf8').trim().split(/\r?\n/);
const verifyOnly = process.argv.includes('--verify-remote');
const missing = files.filter(line => saveBackup || verifyOnly || !existsSync(line.split(' ')[1]));
const count = missing.length;

async function restore(line) {
  const [digest, file] = line.split(' ');
  if (!/^public\/data\/[a-z0-9_/-]+\.json$/i.test(file)) throw new Error('Invalid data path');
  const cached = path.join(backup, digest + '.json');
  if (saveBackup) {
    const text = readFileSync(file,'utf8');
    if (hash(text) !== digest) throw Error('Refusing to back up changed file: ' + file);
    mkdirSync(backup,{recursive:true});
    if (!existsSync(cached)) writeFileSync(cached,text,{flag:'wx'});
    if (hash(readFileSync(cached,'utf8')) !== digest) throw Error('Invalid backup: ' + file);
    return;
  }
  if (!verifyOnly && existsSync(cached)) {
    const text = readFileSync(cached,'utf8');
    if (hash(text) !== digest) throw Error('Invalid backup: ' + file);
    mkdirSync(path.dirname(file),{recursive:true});
    writeFileSync(file,text,{flag:'wx'});
    return;
  }
  if (backupOnly) throw Error('Missing offline backup: ' + file);
  const origin = contentOrigin();
  const res = await fetch(new URL(file.slice(6), origin), {
    signal: AbortSignal.timeout(20000), redirect: 'error',
  }).catch(() => { throw Error('Cannot fetch ' + file + '. Check the source or restore from local backup.'); });
  if (!res.ok) throw Error('Cannot restore ' + file + ' (HTTP ' + res.status + ').');
  const text = await res.text();
  if (hash(text) !== digest) throw Error('Content checksum mismatch: ' + file);
  if (!verifyOnly) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text, { flag: 'wx' });
  }
}

await Promise.all(Array.from({ length: 4 }, async () => {
  while (missing.length) await restore(missing.pop());
}));
console.log('Verified ' + count + ' content files.');
if (!saveBackup && !verifyOnly && !existsSync('public/data/exams/index.json')) await import('./sync-exams.mjs');

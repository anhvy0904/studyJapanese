import type { Entries } from './mergeProgress';
import type { ProgressBackup } from './progressBackup';

export type Checkpoint = { revision:number; base:Entries; deferred:boolean };
export type LocalCopy = {time:number; backup:ProgressBackup};

// Keep the comparison point and recovery data outside the smaller localStorage
// quota. Both are private to the selected account, including on shared browsers.
let opening: Promise<IDBDatabase> | undefined;
function database() {
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve,reject) => {
      const request = indexedDB.open('jlpt-progress-sync',1);
      request.onupgradeneeded = () => request.result.createObjectStore('records');
      request.onerror = request.onblocked = () => reject(Error('storage'));
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); opening = undefined; };
        resolve(db);
      };
    }).catch(error => { opening = undefined; throw error; });
  }
  return opening;
}

async function record<T>(key:string, value?:T) {
  const db = await database();
  return new Promise<T | undefined>((resolve,reject) => {
    const tx = db.transaction('records', value ? 'readwrite' : 'readonly');
    const store = tx.objectStore('records');
    const read = value ? undefined : store.get(key);
    if (value) store.put(value,key);
    tx.oncomplete = () => resolve(read?.result);
    tx.onabort = tx.onerror = () => reject(Error('storage'));
  });
}

export const checkpoint = (owner:string, value?:Checkpoint) => record<Checkpoint>('base:'+owner,value);
export const localCopies = async (owner:string) => await record<LocalCopy[]>('copies:'+owner) || [];

export async function protectLocal(backup:ProgressBackup) {
  if (!backup.owner || !Object.keys(backup.entries).length) return;
  const copies = await localCopies(backup.owner);
  if (JSON.stringify(copies[0]?.backup.entries) === JSON.stringify(backup.entries)) return;
  // Pin the first pre-merge copy, then retain the three latest alternatives.
  if (copies.length >= 4) copies.splice(2,copies.length-3);
  await record('copies:'+backup.owner,[{time:Date.now(),backup},...copies]);
}

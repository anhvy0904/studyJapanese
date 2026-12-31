import { changedLearnerKey, currentLearner, learnerStorage, observeLearnerWrites } from './learnerStorage';
import { mergeProgress, sameEntries, type Entries } from './mergeProgress';
import { isProgressKey, snapshot, validateBackup, type ProgressBackup } from './progressBackup';
import { checkpoint, protectLocal } from './syncCache';

export type SyncStatus = 'idle'|'checking'|'saved'|'dirty'|'deferred'|'offline'|'auth'|'large'|'invalid'|'storage'|'retry';
export const syncMessage: Record<SyncStatus,string> = {
  idle:'Tiến độ khách chỉ lưu trên thiết bị này.',
  checking:'Đang đồng bộ tiến độ…',
  saved:'Đã đồng bộ với tài khoản.',
  dirty:'Đã lưu trên thiết bị. Đang chờ đồng bộ…',
  deferred:'Đã gửi thay đổi. Dữ liệu từ máy khác sẽ hiện khi bạn về trang chủ hoặc Tiến độ.',
  offline:'Đang ngoại tuyến. Sẽ thử đồng bộ lại khi có mạng.',
  auth:'Phiên đăng nhập đã thay đổi. Đăng nhập lại đúng tài khoản để tiếp tục đồng bộ.',
  large:'Tiến độ vượt giới hạn 3,5 MB. Bản trên máy này vẫn còn, chưa thể gửi lên máy chủ.',
  invalid:'Có dữ liệu không tương thích. Đã dừng đồng bộ để giữ nguyên bản cũ.',
  storage:'Không đủ bộ nhớ hoặc trình duyệt chặn lưu trữ. Chưa thể hoàn tất đồng bộ.',
  retry:'Chưa kết nối được máy chủ. Tiến độ vẫn ở máy này và sẽ được gửi lại.',
};
class SyncError extends Error {
  constructor(public status: SyncStatus) { super(syncMessage[status]); }
}

type Remote = {revision:number; backup?:ProgressBackup|null; unchanged?:boolean};
export type CopyInfo = {revision:number; time:number};
type Upload = {revision:number; backup:ProgressBackup};

async function request<T>(id:string, query:string, upload?:Upload):Promise<T|null> {
  if (!currentLearner(id)) throw new SyncError('auth');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),10000);
  try {
    const body = upload && JSON.stringify(upload);
    if (body && new Blob([body]).size > 3500000) throw new SyncError('large');
    const res = await fetch('/api/progress'+query,{
      method: upload ? 'POST' : 'GET', cache:'no-store', credentials:'same-origin',
      headers:{'X-Learner-Id':id,'X-JLPT-Client':'web','Content-Type':'application/json'},
      signal:controller.signal, body,
    });
    if (res.status===409 && upload) return null;
    if (res.status===401 || res.status===403) throw new SyncError('auth');
    if (res.status===413) throw new SyncError('large');
    if (res.status===400) throw new SyncError('invalid');
    if (!res.ok) throw new SyncError('retry');
    const result = await res.json();
    if (!currentLearner(id)) throw new SyncError('auth');
    return result;
  } catch (e) {
    if (e instanceof SyncError) throw e;
    throw new SyncError(navigator.onLine ? 'retry' : 'offline');
  } finally {clearTimeout(timer);}
}

export async function previousVersions(id:string) {
  const result = await request<{versions:CopyInfo[]}>(id,'?history');
  return result?.versions || [];
}
export async function previousBackup(id:string,revision:number) {
  const result = await request<Remote>(id,'?history='+revision);
  return validateBackup(result?.backup,id);
}

function checked(copy:unknown,id:string) {
  try { return validateBackup(copy,id); }
  catch { throw new SyncError('invalid'); }
}

export const syncLanding = new Set(['/','/learn','/profile','/dashboard','/exams']);
function applyChanges(before:Entries, next:Entries) {
  // Never clear the namespace. Save only the changed keys and undo partial
  // writes on quota errors. The durable pre-merge copy is kept independently.
  const changes = Array.from(new Set([...Object.keys(before),...Object.keys(next)]))
    .filter(k => before[k] !== next[k]);
  const written:string[] = [];
  function set(key:string,raw?:string) {
    if (raw===undefined) learnerStorage.removeItem(key);
    else learnerStorage.setItem(key,raw);
  }
  try {
    for (const key of changes) {
      if (learnerStorage.getItem(key)!==(before[key] ?? null)) throw new SyncError('retry');
      set(key,next[key]);
      written.push(key);
    }
  } catch (e) {
    for (const key of written.reverse()) {
      if (learnerStorage.getItem(key)===(next[key] ?? null)) set(key,before[key]);
    }
    throw e;
  }
  window.dispatchEvent(new Event('study-updated'));
  window.dispatchEvent(new Event('progress-restored'));
}

export function startProgressSync(id:string, report:(state:SyncStatus)=>void) {
  let stopped=false, starting=true, applying=false, rerun=false;
  let running:Promise<void>|undefined;
  let timer:ReturnType<typeof setTimeout>|undefined;
  let retryDelay=3000;
  let status:SyncStatus='checking';
  const active=()=>!stopped && currentLearner(id);
  const canApply=()=>starting || syncLanding.has(location.pathname);
  function show(state:SyncStatus) {
    status=state;
    if (active()) report(state);
  }
  function schedule(delay:number) {
    if (timer || !active()) return;
    timer=setTimeout(()=>{timer=undefined; void run();},delay);
  }
  function changed(key:string) {
    if (applying || !active() || !isProgressKey(key)) return;
    show(navigator.onLine?'dirty':'offline');
    schedule(1500);
  }

  async function reconcile() {
    if (!active()) return;
    if (!navigator.onLine) throw new SyncError('offline');
    const last = await checkpoint(id);
    if (!active()) return;
    for (let attempt=0;attempt<4;attempt++) {
      // Re-read both copies on a collision. A stale POST never wins by retrying blindly.
      const since = last && !last.deferred ? last.revision : -1;
      const cloud = await request<Remote>(id,'?since='+since);
      if (!active()) return;
      if (!cloud || !Number.isSafeInteger(cloud.revision) || cloud.revision<0 ||
          (cloud.unchanged && cloud.revision!==since)) throw new SyncError('invalid');
      const remote = cloud.unchanged ? last!.base :
        cloud.revision===0 && cloud.backup===null ? {} : checked(cloud.backup,id).entries;
      const before = snapshot(id);
      const local = before.entries;
      if (Object.keys(local).length) checked(before,id);
      if (cloud.unchanged && sameEntries(local,remote)) { show('saved'); return; }
      // A cleared browser or reset server is not a request to delete the other copy.
      const base = last && cloud.revision>=last.revision && Object.keys(local).length && cloud.revision
        ? last.base : {};
      let entries:Entries;
      try { entries=mergeProgress(base,local,remote).entries; }
      catch { throw new SyncError('invalid'); }
      const combined = {...before,entries};
      const upload = !sameEntries(entries,remote);
      const download = !sameEntries(entries,local);
      if (download || upload) checked(combined,id);
      const safeToApply=canApply();
      if (download && (safeToApply || upload)) await protectLocal(before);
      if (!active()) return;
      let revision=cloud.revision;
      if (upload) {
        const saved = await request<Remote>(id,'',{revision,backup:combined});
        if (!active()) return;
        if (!saved) continue;
        if (saved.revision!==revision+1) throw new SyncError('invalid');
        revision=saved.revision;
      }
      // No network or IndexedDB wait between this check and the local write.
      // A quiz answer entered while the request ran belongs in the next pass.
      const dirty=!sameEntries(snapshot(id).entries,local);
      const deferred=download && (dirty || !safeToApply || !canApply());
      if (download && !deferred) {
        applying=true;
        try { applyChanges(local,entries); }
        finally { applying=false; }
      }
      await checkpoint(id,{revision,base:deferred?local:entries,deferred});
      if (!active()) return;
      const changedAgain=dirty || !sameEntries(snapshot(id).entries,deferred?local:entries);
      show(changedAgain?'dirty':deferred?'deferred':'saved');
      if (changedAgain || (deferred && canApply())) schedule(1000);
      return;
    }
    throw new SyncError('retry');
  }

  function run():Promise<void> {
    if (!active()) return Promise.resolve();
    if (running) {rerun=true;return running;}
    if (timer) {clearTimeout(timer);timer=undefined;}
    if (status==='dirty' || status==='idle') show('checking');
    running=(async()=>{
      try {
        if (navigator.locks) await navigator.locks.request('jlpt-progress:'+id,reconcile);
        else await reconcile();
        retryDelay=3000;
      } catch(e) {
        const reason=e instanceof SyncError?e.status:'storage';
        show(reason);
        if (reason==='retry' && !document.hidden) {
          schedule(retryDelay);
          retryDelay=Math.min(30000,retryDelay*2);
        }
      }
    })().finally(()=>{
      running=undefined;
      if (rerun) { rerun=false; schedule(250); }
    });
    return running;
  }

  function resume(){if (!document.hidden) void run();}
  function visibility(){
    if (!document.hidden || status==='dirty') void run();
  }
  function storage(event:StorageEvent) {
    const key=changedLearnerKey(event.key);
    if (key && isProgressKey(key)) changed(key);
  }
  function flushHidden(){if (status==='dirty') void run();}
  const interval=setInterval(resume,30000);
  observeLearnerWrites(changed);
  window.addEventListener('storage',storage);
  window.addEventListener('online',resume);
  window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('pagehide',flushHidden);
  document.addEventListener('visibilitychange',visibility);
  return {
    async hydrate() {
      // A slow network must not prevent using an existing local profile.
      let limit:ReturnType<typeof setTimeout>|undefined;
      await Promise.race([run(),new Promise<void>(resolve=>{limit=setTimeout(resolve,5000);})]);
      clearTimeout(limit);
      starting=false;
    },
    run,
    async flush(){
      if (running) await running;
      await run();
      if (active() && status==='dirty') await run();
    },
    stop(){
      stopped=true;
      clearTimeout(timer);
      clearInterval(interval);
      observeLearnerWrites();
      window.removeEventListener('storage',storage);
      window.removeEventListener('online',resume);
      window.removeEventListener('pageshow',resume);
      window.removeEventListener('focus',resume);
      window.removeEventListener('pagehide',flushHidden);
      document.removeEventListener('visibilitychange',visibility);
    },
  };
}

'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { startProgressSync, syncLanding, type SyncStatus } from '@/lib/progressSync';
import type { Profile } from '@/lib/accounts';
import { fetchAppJson } from '@/lib/fetchAppJson';
import {activateOffline,unbindOffline} from '@/lib/offlineStudy';
import { selectLearner } from '@/lib/learnerStorage';

type Account = { user: Profile | null; available: boolean };
const AccountContext = createContext<Account & { update: (user: Profile) => void }>({
  user: null, available: false, update: () => {},
});
export const useAccount = () => useContext(AccountContext);

type Sync = {status:SyncStatus; sync:()=>Promise<void>};
const SyncContext = createContext<Sync>({status:'idle',sync:async()=>{}});
export const useProgressStatus = () => useContext(SyncContext);

const changeKey = 'jlpt:identity-changed';
export async function accountAction(body: object): Promise<Profile | null> {
  return (await accountRequest(body)).user;
}
export async function accountRequest(body: object) {
  const response = await fetch('/api/account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-JLPT-Client': 'web' },
    body: JSON.stringify(body),
  }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok || !data) throw new Error(data?.error || 'Không kết nối được máy chủ. Hãy thử lại.');
  return data;
}

export function changeAccount(href: string) {
  unbindOffline();
  try { localStorage.setItem(changeKey, String(Date.now())); } catch { /* Recheck on focus. */ }
  window.location.replace(href);
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account>();
  const path = usePathname();
  const sync = useRef<ReturnType<typeof startProgressSync>>();
  const [status,setStatus] = useState<SyncStatus>('idle');
  useEffect(() => {
    if (sync.current && syncLanding.has(path)) void sync.current.run();
  }, [path]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let identity: string | undefined;
    let initial = true;
    async function check() {
      try {
        const data = await fetchAppJson<Account>('/api/account', 'same-origin');
        if (!active) return;
        if (initial) {
          initial = false;
          identity = data.user?.id;
          selectLearner(identity);
          if (identity) {
            sync.current = startProgressSync(identity,setStatus);
            await sync.current.hydrate();
          }
          if (active) {activateOffline();setAccount(data);}
        } else if (data.user?.id !== identity) {
          window.location.reload();
        } else {activateOffline();}
      } catch {
        if(active && initial){
          setFailed(true);
          if(!navigator.onLine && navigator.serviceWorker?.controller && !location.pathname.startsWith('/admin'))
            location.replace('/offline.html');
        }
      }
    }
    function changed(event: StorageEvent) {
      if (event.key === changeKey) window.location.reload();
    }
    function reconnect() {
      if (initial) setFailed(false);
      void check();
    }
    function refresh() {
      if (!initial && !document.hidden) void check();
    }
    void check();
    window.addEventListener('online', reconnect);
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 5 * 60 * 1000);
    return () => {
      active = false;
      sync.current?.stop();
      sync.current = undefined;
      window.clearInterval(timer);
      window.removeEventListener('online', reconnect);
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  // Do not mount any study effect until the server has selected the identity.
  if (!account) return (
    <div className="m-auto p-6 text-center text-emerald-900" role="status">
      <img src="/images/sen.svg" width="58" height="58" className="mx-auto mb-4" alt="" />
      {failed ? <>
        <p className="mb-4">Chưa xác định được phiên đăng nhập. Hãy kiểm tra kết nối.</p>
        <button className="study-primary" onClick={() => window.location.reload()}>Thử lại</button>
        <a href="/offline.html" className="study-back ml-3">Mở kho ngoại tuyến</a>
      </> : 'Đang mở góc học tập…'}
    </div>
  );
  return (
    <AccountContext.Provider value={{ ...account, update: user => setAccount({ ...account, user }) }}>
      <SyncContext.Provider value={{status,sync:async()=>{await sync.current?.flush();}}}>
        {children}
      </SyncContext.Provider>
    </AccountContext.Provider>
  );
}

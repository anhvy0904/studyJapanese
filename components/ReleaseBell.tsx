'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, CheckCheck, RefreshCw, X } from 'lucide-react';
import { learnerStorage } from '@/lib/learnerStorage';
import { fetchAppJson } from '@/lib/fetchAppJson';
import { releases } from '@/lib/releases';

const version = process.env.NEXT_PUBLIC_RELEASE!;
const readKey = 'jlpt:updates:read';
const reloadKey = 'jlpt:updates:reload';
const safePages = new Set(['/', '/learn', '/exams']);

function useReleaseCheck(path: string) {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    let stopped = false;
    let busy = false;
    let lastInput = Date.now();
    let waiting = false;
    let idle: ReturnType<typeof setTimeout>;
    function checkAfterPause() {
      clearTimeout(idle);
      idle = setTimeout(check, 4000);
    }
    function interacted() {
      lastInput = Date.now();
      if (waiting && safePages.has(path)) checkAfterPause();
    }
    async function check() {
      if (busy || document.hidden || !navigator.onLine) return;
      busy = true;
      try {
        const { version: next } = await fetchAppJson<{ version: unknown }>('/api/release', 'omit');
        if (stopped || typeof next !== 'string' || !/^[a-f0-9]{12}$/.test(next)) return;
        const newer = next !== version;
        waiting = newer;
        setPending(newer);
        // A lesson, practice timer, editor or open dialog must never be interrupted.
        if (!newer || !safePages.has(path) || location.pathname !== path ||
            document.hidden || !navigator.onLine) return;
        // A tap just before the first response did not yet know about the update.
        // Retry when idle instead of making the learner wait for the next poll.
        if (Date.now() - lastInput < 3000) {
          checkAfterPause();
          return;
        }
        if (document.querySelector('dialog[open], details[open] form, [aria-modal="true"], [contenteditable=true]:focus') ||
            Array.from(document.querySelectorAll('input, textarea, select')).some(el =>
              !el.closest('dialog:not([open]), details:not([open])') && el.getClientRects().length &&
              (el === document.activeElement ||
                (el instanceof HTMLInputElement && el.value.trim()) ||
                (el instanceof HTMLTextAreaElement && el.value.trim())))) return;
        // At most one reload per target in this tab, even with a stale edge cache.
        if (sessionStorage.getItem(reloadKey) === next) return;
        sessionStorage.setItem(reloadKey, next);
        location.reload();
      } catch { /* Offline, storage unavailable or a deployment in progress. Retry later. */ }
      finally { busy = false; }
    }
    const initial = setTimeout(check, 4000);
    const timer = setInterval(check, 90000);
    window.addEventListener('online', check);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pointerdown', interacted);
    window.addEventListener('keydown', interacted);
    return () => {
      stopped = true;
      clearTimeout(initial);
      clearTimeout(idle);
      clearInterval(timer);
      window.removeEventListener('online', check);
      window.removeEventListener('pageshow', check);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pointerdown', interacted);
      window.removeEventListener('keydown', interacted);
    };
  }, [path]);
  return pending;
}

export function useReleaseBell(path: string) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useReleaseCheck(path);
  const [read, setRead] = useState('');
  const receipt = version + '/' + releases[0].id;
  useEffect(() => {
    function refresh() {
      try { setRead(learnerStorage.getItem(readKey) || ''); } catch {}
    }
    refresh();
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  useEffect(() => { dialog.current?.close(); }, [path]);
  const unread = read !== receipt;
  const generic = !!read && read.endsWith('/' + releases[0].id) && unread;
  const label = pending ? 'Thông báo, có bản cập nhật' : unread ? 'Thông báo, có tin mới' : 'Thông báo';
  function markRead() {
    setRead(receipt);
    try { learnerStorage.setItem(readKey, receipt); } catch {}
  }
  function trigger(mobile: boolean) {
    return <button type="button" aria-label={label} aria-haspopup="dialog" title={label}
      className={mobile ? 'ml-auto grid size-11 shrink-0 place-items-center rounded-full text-emerald-900 hover:bg-emerald-50' : 'sidebar-item'}
      onClick={event => {
        // WebKit can leave focus on the page when a button is tapped.
        event.currentTarget.focus({ preventScroll: true });
        dialog.current?.showModal();
      }}>
      <span className="relative shrink-0 learner-bell">
        <Bell size={20} aria-hidden />
        {(unread || pending) && <i aria-hidden className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-rose-500 ring-2 ring-white" />}
      </span>
      {!mobile && <span>Thông báo</span>}
    </button>;
  }
  return {
    desktop: trigger(false),
    mobile: trigger(true),
    panel: <dialog ref={dialog} aria-labelledby="updates-heading"
      className="m-auto w-[min(26rem,94vw)] rounded-3xl bg-white text-slate-800 shadow-xl backdrop:bg-emerald-950/30"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="max-h-[82dvh] overflow-y-auto">
        <div className="sticky top-0 flex items-center gap-2 border-b bg-white px-5 py-3 text-emerald-900">
          <Bell size={19} aria-hidden />
          <h2 id="updates-heading" className="font-extrabold">Thông báo</h2>
          <button aria-label="Đóng thông báo" onClick={() => dialog.current?.close()}
            className="ml-auto rounded-full p-3 hover:bg-emerald-50"><X size={19} /></button>
        </div>
        {version !== 'local' && <p className="px-5 pt-3 text-xs text-slate-600">
          Phiên bản đang dùng · <span className="font-mono">{version.slice(0, 7)}</span>
        </p>}
        {pending && <div role="status" className="m-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
          <p className="mb-1 flex items-center gap-2 font-bold"><RefreshCw size={16} />Đã có bản mới</p>
          {safePages.has(path) ? 'Đóng thông báo để ứng dụng tự cập nhật khi bạn ngừng thao tác.' :
            'Bạn có thể tiếp tục học. Ứng dụng sẽ cập nhật khi bạn về trang chủ.'}
        </div>}
        {generic && <p className="bg-emerald-50 px-5 py-3 text-sm text-emerald-900">Ứng dụng đã cập nhật lên phiên bản mới.</p>}
        <ul className="divide-y px-5">
          {releases.map(note => <li key={note.id} className="py-4">
            <p className="text-xs text-slate-500">{note.date}</p>
            <h3 className="mt-1 font-extrabold">{note.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{note.body}</p>
            {note.href && <Link href={note.href} onClick={() => { markRead(); dialog.current?.close(); }}
              className="mt-2 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900">
              {note.action}<ArrowRight size={16} aria-hidden />
            </Link>}
          </li>)}
        </ul>
        <button type="button" disabled={!unread} onClick={markRead}
          className="flex w-full items-center justify-center gap-2 border-t p-4 text-sm font-bold text-emerald-800 disabled:text-slate-500">
          <CheckCheck size={17} aria-hidden />{unread ? 'Đánh dấu đã đọc' : 'Đã đọc tất cả'}
        </button>
      </div>
    </dialog>,
  };
}

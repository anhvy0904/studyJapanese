'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallApp() {
  const path = usePathname();
  const dock = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const prompt = useRef<InstallPrompt | null>(null);
  const [platform, setPlatform] = useState<'apple' | 'android' | 'desktop'>();
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [atTop, setAtTop] = useState(false);

  useEffect(() => {
    const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setPlatform(apple ? 'apple' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop');
    const standalone = matchMedia('(display-mode: standalone)');
    function hide() {
      dialog.current?.close();
      prompt.current = null;
      setInstalled(true);
    }
    function checkDisplay() {
      if (standalone.matches || (navigator as Navigator & {standalone?: boolean}).standalone) hide();
    }
    function capture(event: Event) {
      event.preventDefault();
      prompt.current = event as InstallPrompt;
    }
    function onScroll() { setAtTop(window.scrollY < 12); }
    checkDisplay();
    onScroll();
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', hide);
    window.addEventListener('scroll', onScroll, {passive: true});
    standalone.addEventListener('change', checkDisplay);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator && window.isSecureContext) {
      // A restricted browser can still use every lesson without a worker.
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', hide);
      window.removeEventListener('scroll', onScroll);
      standalone.removeEventListener('change', checkDisplay);
    };
  }, []);

  async function install() {
    const event = prompt.current;
    if (!event) {
      dialog.current?.showModal();
      return;
    }
    // One browser event allows one prompt. Only use it from a user gesture.
    prompt.current = null;
    setBusy(true);
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') setInstalled(true);
    } catch {
      dialog.current?.showModal();
    } finally {
      setBusy(false);
    }
  }

  const floating = !!platform && !installed && atTop && !dismissed &&
    ['/', '/learn', '/dashboard', '/guide'].includes(path);
  useEffect(() => {
    const pill = dock.current;
    const main = document.querySelector('main');
    if (!floating || !pill || !main) return;
    // Prefer the bottom right corner, but leave the full tap area of nearby
    // controls (notably the garden and the daily goal picker) available.
    function place() {
      if (!pill || !main) return;
      pill.removeAttribute('data-inline');
      pill.style.removeProperty('transform');
      if (getComputedStyle(pill).position !== 'fixed') return;
      const bounds = pill.getBoundingClientRect();
      const targets = Array.from(main.querySelectorAll('a, button, input, select, textarea, summary'))
        .map(el => el.getBoundingClientRect())
        .filter(r => r.width && r.height && r.top < innerHeight && r.bottom > 0)
        .sort((a, b) => b.top - a.top);
      let bottom = bounds.bottom;
      for (const r of targets) {
        if (r.right > bounds.left - 4 && r.left < bounds.right + 4 &&
            r.bottom > bottom - bounds.height - 4 && r.top < bottom + 4) {
          bottom = r.top - 4;
        }
      }
      if (bottom < Math.max(bounds.height, innerHeight * 0.64)) {
        pill.setAttribute('data-inline', '');
        return;
      }
      pill.style.transform = `translateY(${bottom - bounds.bottom}px)`;
    }
    const observer = new ResizeObserver(place);
    observer.observe(main);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, { passive: true });
    place();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place);
      pill.removeAttribute('data-inline');
      pill.style.removeProperty('transform');
    };
  }, [floating, path]);

  if (!platform || installed || path.startsWith('/admin')) return null;
  return (
    <>
      <div ref={dock} className={'install-entry' + (floating ? ' install-dock' : '')}>
        <button type="button" className="install-trigger" onClick={install} disabled={busy} aria-haspopup="dialog">
          <Download size={17} aria-hidden />Cài ứng dụng
        </button>
        {floating && <button type="button" className="install-hide" aria-label="Ẩn nút cài nổi"
          onClick={() => setDismissed(true)}><X size={16} aria-hidden /></button>}
      </div>
      <dialog ref={dialog} className="install-guide" aria-labelledby="install-heading"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div>
          <div className="flex items-center gap-3">
            <img src="/images/icon-192.png" width="48" height="48" className="rounded-xl" alt="" />
            <h2 id="install-heading">Cài Học cùng VuyAnh</h2>
            <button type="button" aria-label="Đóng hướng dẫn cài đặt" className="ml-auto p-3"
              onClick={() => dialog.current?.close()}><X size={20} /></button>
          </div>
          {platform === 'apple' ? (
            <ol>
              <li>Mở trang này trong <strong>Safari</strong> trên iPhone hoặc iPad.</li>
              <li>Nhấn <Share size={18} className="inline" aria-hidden /> <strong>Chia sẻ</strong> trên thanh công cụ hoặc trong menu trang.</li>
              <li>Chọn <strong>Thêm vào Màn hình chính</strong>. Nếu có, bật <strong>Mở dưới dạng ứng dụng web</strong>, rồi nhấn <strong>Thêm</strong>.</li>
            </ol>
          ) : platform === 'android' ? (
            <ol>
              <li>Mở trang này bằng <strong>Chrome</strong> trên Android.</li>
              <li>Nhấn <strong>⋮</strong> rồi chọn <strong>Thêm vào màn hình chính</strong> hoặc <strong>Cài đặt ứng dụng</strong>.</li>
              <li>Nhấn <strong>Cài đặt</strong>. Nếu chỉ có tùy chọn tạo lối tắt, chọn <strong>Thêm</strong>.</li>
            </ol>
          ) : (
            <p>Trên Chrome hoặc Edge, mở menu trình duyệt và chọn cài trang này dưới dạng ứng dụng nếu có. Trên điện thoại, mở website bằng Safari hoặc Chrome rồi nhấn <strong>Cài ứng dụng</strong>.</p>
          )}
          <p className="install-note">Cần mạng để tải bài. Nếu đang học với hồ sơ khách, hãy tải bản sao trong Tiến độ trước khi chuyển sang ứng dụng.</p>
        </div>
      </dialog>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, List, LockKeyhole } from 'lucide-react';
import { searchKey, type GrammarLesson } from '@/lib/grammar';
import { LessonSearch } from './LessonSearch';

export function GrammarContents({ lesson, count }: { lesson: GrammarLesson; count: number }) {
  const { points } = lesson;
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const term = searchKey(query);
  const position = Math.min(active, count, points.length - 1);

  useEffect(() => {
    const sections = points.slice(0, count + 1).map(p => document.getElementById('m-' + p.id));
    let frame = 0;
    function measure() {
      frame = 0;
      let index = 0;
      const line = Math.max(100, window.innerHeight * .25);
      for (let i = 0; i < sections.length; i++) {
        const article = sections[i];
        if (!article || article.getBoundingClientRect().top > line) break;
        index = i;
      }
      setActive(index);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    const observer = new ResizeObserver(schedule);
    sections.forEach(article => { if (article) observer.observe(article); });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [points, count]);

  // Scroll only the contents list. Moving the page would interrupt reading.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    if (term) { box.scrollTop = 0; return; }
    const item = box.querySelector('[aria-current]')?.getBoundingClientRect();
    const bounds = box.getBoundingClientRect();
    if (!item) return;
    if (item.top < bounds.top) box.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) box.scrollTop += item.bottom - bounds.bottom;
  }, [active, open, term]);

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    }
    // WebKit does not always focus buttons on tap, so Escape may target the document.
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    }
    const viewport = window.visualViewport;
    function fitPanel() {
      if (!nav.current) return;
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const space = bottom - nav.current.getBoundingClientRect().bottom - 16;
      nav.current.style.setProperty('--contents-space', Math.max(120, space) + 'px');
    }
    fitPanel();
    viewport?.addEventListener('resize', fitPanel);
    viewport?.addEventListener('scroll', fitPanel);
    window.addEventListener('scroll', fitPanel, { passive: true });
    window.addEventListener('resize', fitPanel);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      viewport?.removeEventListener('resize', fitPanel);
      viewport?.removeEventListener('scroll', fitPanel);
      window.removeEventListener('scroll', fitPanel);
      window.removeEventListener('resize', fitPanel);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  const matches = points.flatMap((p, i) => {
    const locked = i > count;
    const fields = locked ? [p.pattern, p.reading] :
      [p.pattern, p.reading, p.meaning, p.form, p.usage, ...p.examples.flatMap(e => [e.ja, e.vi])];
    if (term && !fields.some(field => searchKey(field).includes(term))) return [];
    const label = <>
      <span className="try-number">
        {locked ? <LockKeyhole size={14} aria-label="Chưa mở"/> : i < count ? <Check size={16} aria-label="Đã học"/> : i + 1}
      </span>
      <span>
        <strong lang="ja">{p.pattern}</strong>
        <span className="block text-sm">{locked ? 'Mở sau mẫu ' + i : p.meaning}</span>
      </span>
    </>;
    return [locked ? <div key={p.id} className="try-step is-locked">{label}</div> :
      <a key={p.id} className="try-step" aria-current={position === i ? 'location' : undefined}
        href={'#m-' + p.id} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          setOpen(false);
          requestAnimationFrame(() => document.getElementById('heading-' + p.id)?.focus({ preventScroll: true }));
        }}>{label}</a>];
  });

  return <nav ref={nav} id="contents" aria-label="Mục lục bài" className="grammar-contents" data-open={open}>
    <button type="button" ref={toggle} className="contents-toggle" aria-expanded={open} aria-controls="contents-panel"
      onClick={() => setOpen(!open)}>
      <List size={18} aria-hidden /><span>Mục lục</span>
      <span className="min-w-0 flex-1 truncate text-left font-medium" lang="ja">{points[position].pattern}</span>
      <span className="text-sm">{position + 1}/{points.length}</span>
      <ChevronDown size={16} aria-hidden />
    </button>
    <div id="contents-panel" className="contents-panel">
      <div className="contents-title"><List size={18} aria-hidden /> Mục lục
        <span className="ml-auto text-sm font-semibold">Đã học {count}/{points.length}</span>
      </div>
      <LessonSearch label="Tìm trong bài ngữ pháp" placeholder="Tìm trong bài…" value={query} onChange={setQuery} />
      {term && <p className="text-sm text-slate-600" role="status">
        {matches.length ? matches.length + ' mẫu phù hợp' : 'Không tìm thấy mẫu phù hợp.'}
      </p>}
      <div ref={list} className="contents-list">{matches}</div>
    </div>
  </nav>;
}

import { useRef } from 'react';
import { Search, X } from 'lucide-react';

export function LessonSearch({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (value: string) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  function clear() {
    onChange('');
    field.current?.focus({ preventScroll: true });
  }
  return <div className="lesson-search">
    <label className="flex min-w-0 flex-1 cursor-text items-center gap-2 pl-3">
      <Search size={18} aria-hidden className="shrink-0 text-emerald-800" />
      <input ref={field} type="search" className="w-full min-w-0 bg-transparent py-2"
        aria-label={label} placeholder={placeholder} value={value} autoComplete="off" spellCheck={false}
        onChange={event => onChange(event.target.value)}
        onKeyDown={event => {
          if (value && event.key === 'Escape' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            clear();
          }
        }} />
    </label>
    {value && <button type="button" aria-label="Xóa tìm kiếm" className="grid w-11 shrink-0 place-items-center text-emerald-900"
      onClick={clear}><X size={18} aria-hidden /></button>}
  </div>;
}

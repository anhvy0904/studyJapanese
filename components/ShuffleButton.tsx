import { Shuffle } from 'lucide-react';

export function ShuffleButton({ cards = false, count, onShuffle }: {
  cards?: boolean; count: number; onShuffle: () => void;
}) {
  const unit = cards ? 'thẻ' : 'câu';
  const hint = count < 2 ? 'Cần ít nhất hai ' + unit + ' để xáo' :
    cards ? 'Đổi thứ tự các thẻ đang ôn' : 'Xáo các câu chưa làm, giữ nguyên câu đang nhập và câu đã chấm';
  return <button type="button" disabled={count < 2} onClick={onShuffle} title={hint}
    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-bold text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50">
    <Shuffle size={16} aria-hidden />Xáo {unit}
  </button>;
}

'use client';

import { studyLevels, updateStudy, type StudyLevel } from '@/lib/study';

export function StudyLevelPicker({ level }: { level: StudyLevel }) {
  return (
    <div><div className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-semibold text-slate-600">Cấp độ</span>
      <div role="group" aria-label="Cấp độ JLPT" className="level-switch">
        {studyLevels.map((value) => (
          <button
            key={value}
            type="button"
            title={value === 'N3' ? 'Có khóa học riêng' : 'Chỉ có nội dung chung, chưa có khóa riêng'}
            aria-pressed={value === level}
            onClick={() => {
              if (value !== level) updateStudy((data) => { data.level = value; });
            }}
          >
            {value}{value !== 'N3' && <small className="block">Nội dung chung</small>}
          </button>
        ))}
      </div>
    </div><p className="mt-1 text-xs font-semibold text-emerald-950">{level==='N3'?'N3 · Khóa chính':'Học nội dung chung như luyện dịch, kính ngữ. Chọn N3 để về khóa chính. Tiến độ được giữ nguyên.'}</p></div>
  );
}

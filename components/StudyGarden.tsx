'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RotateCcw, Trees, X } from 'lucide-react';
import { growthDays, studyGarden, treeNames, updateStudy, type StudyData, type TreeKind, type studyPlan } from '@/lib/study';
import { Tree, stageNames } from './GardenTree';

export default function StudyGarden({ data, plan }: { data: StudyData; plan: ReturnType<typeof studyPlan> }) {
  const { today, goals, minutes, count } = plan;
  const modal = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const { seed, stage, kind, caredToday, grown } = studyGarden(data, today);
  const stages = stageNames(kind);
  const mature = stage === growthDays;
  const remaining = [
    minutes < goals.minutes && (goals.minutes - minutes) + ' phút',
    count < goals.items && (goals.items - count) + ' mục',
  ].filter(Boolean).join(' và ');
  useEffect(() => {
    // An existing learner may already have finished today before the garden was added.
    if (!remaining && !caredToday) updateStudy(() => {});
  }, [today, remaining, caredToday]);

  function showGarden() {
    setOpen(true);
    modal.current?.showModal();
  }

  return (
    <div className="study-garden">
      <div className="garden-scene">
        <Tree kind={kind} stage={stage} />
        {caredToday && (
          <button type="button" className="watering-replay" title="Xem lại cảnh tưới cây"
            aria-label="Xem lại cảnh tưới cây" onClick={() => window.dispatchEvent(new Event('garden-replay'))}>
            <RotateCcw size={15} />
          </button>
        )}
      </div>
      <div className="garden-info">
        <div className="flex flex-wrap items-center gap-x-1">
          <button type="button" onClick={() => {
            showGarden();
            modal.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
          }} aria-haspopup="dialog" className="seed-picker"
            aria-label={`${treeNames[kind]} · Chọn giống ${stage ? 'cho cây tiếp theo' : 'để gieo'}`}>
            {treeNames[kind]} <ChevronDown size={15} />
          </button>
          <button type="button" onClick={showGarden} aria-haspopup="dialog" className="garden-link"
            aria-label={`Vườn cây (${grown.length})`}>
            <Trees size={17}/> <span>Vườn cây</span> ({grown.length})
          </button>
        </div>
        <div role="status">
          <p><strong>{stages[stage]}</strong> · {stage}/{growthDays} ngày</p>
          <div className="growth-meter" aria-hidden>
            {stages.slice(1).map((label, index) => <span key={label} data-filled={index < stage} />)}
          </div>
          <p className="text-xs">{mature ? 'Cây đã vào vườn! Mai mình gieo hạt mới.' :
            caredToday ? 'Đã chăm cây hôm nay. Bước tiếp theo là ' + stages[stage + 1].toLowerCase() + '.' :
              remaining ? 'Còn ' + remaining + (stage ? ' để cây ' : ' để hạt ') + stages[stage + 1].toLowerCase() + '.' :
                'Bạn đã đạt mục tiêu hôm nay.'}</p>
        </div>
      </div>
      <dialog ref={modal} className="garden-dialog" aria-labelledby="garden-title"
        onClose={() => setOpen(false)} onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <div className="p-5">
          <div className="flex items-center justify-between">
            <h2 id="garden-title">Vườn cây của bạn</h2>
            <button type="button" className="p-2" aria-label="Đóng vườn cây" onClick={() => modal.current?.close()}><X size={21}/></button>
          </div>
          <h3 className="mt-2 font-extrabold">{treeNames[kind]} · {stage}/{growthDays} ngày đạt mục tiêu</h3>
          <ol className="growth-stages">
            {stages.map((label, index) => (
              <li key={label} aria-current={index === stage ? 'step' : undefined} data-reached={index <= stage}>
                <Tree kind={kind} stage={index} />
                {label}
              </li>
            ))}
          </ol>
          <p className="text-sm">Mỗi ngày học đủ số phút và luyện đủ số mục, cây lớn thêm một bước. Bạn có thể nghỉ giữa các ngày.</p>
          <fieldset className="mt-4">
            <legend className="font-bold">{stage ? 'Chọn giống cho cây tiếp theo' : 'Chọn giống để gieo'}</legend>
            <div className="grid grid-cols-3 gap-2 my-2">
              {(Object.keys(treeNames) as TreeKind[]).map(kind => (
                <button type="button" key={kind} className="seed-choice" aria-pressed={seed === kind}
                  onClick={() => {
                    updateStudy(d => { d.seed = kind; });
                    modal.current?.close();
                  }}>
                  <Tree kind={kind} />{treeNames[kind]}
                </button>
              ))}
            </div>
          </fieldset>
          <h3 className="mt-4 font-extrabold">Cây trưởng thành ({grown.length})</h3>
          {grown.length === 0 ? <p className="text-sm mt-1">Sau {growthDays - stage} ngày đạt mục tiêu nữa, cây đầu tiên sẽ vào vườn.</p> :
            <ul className="garden-history">
              {open && grown.map(({ kind, date }) => {
                return (
                  <li key={date}>
                    <Tree kind={kind}/>
                    <strong>{treeNames[kind]}</strong>
                    <time dateTime={date}>{date.split('-').reverse().join('/')}</time>
                  </li>
                );
              })}
            </ul>}
        </div>
      </dialog>
    </div>
  );
}

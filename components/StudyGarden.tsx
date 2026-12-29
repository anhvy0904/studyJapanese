'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronDown, RotateCcw, Sprout, Trees, X } from 'lucide-react';
import { growthDays, studyGarden, treeNames, updateStudy, type StudyData, type TreeKind, type studyPlan } from '@/lib/study';
import { Tree, stageNames } from './GardenTree';
import GardenWalk from './GardenWalk';

export default function StudyGarden({ data, plan }: { data: StudyData; plan: ReturnType<typeof studyPlan> }) {
  const { today, goals, minutes, count } = plan;
  const modal = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<'garden' | 'seeds' | null>(null);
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

  useEffect(() => {
    const dialog = modal.current;
    if (!view || !dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (view === 'seeds') dialog.querySelector<HTMLButtonElement>('.seed-choice[aria-pressed=true]')?.focus();
    else dialog.querySelector<HTMLHeadingElement>('h2')?.focus({ preventScroll: true });
  }, [view]);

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
          <button type="button" onClick={() => setView('seeds')} aria-haspopup="dialog" className="seed-picker"
            aria-label={`${treeNames[kind]} · Chọn giống ${stage ? 'cho cây tiếp theo' : 'để gieo'}`}>
            {treeNames[kind]} <ChevronDown size={15} />
          </button>
          <button type="button" onClick={() => setView('garden')} aria-haspopup="dialog" className="garden-link"
            aria-label={`Vườn cây (${grown.length})`}>
            <Trees size={17}/> Vườn cây <span>({grown.length})</span>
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
      <dialog ref={modal} className="garden-dialog" data-view={view} aria-labelledby="garden-title"
        onClose={() => setView(null)} onClick={e => { if (e.target === e.currentTarget) modal.current?.close(); }}>
        <div>
          <div className="garden-heading">
            {view === 'seeds' && <button type="button" onClick={() => setView('garden')} aria-label="Về vườn cây"><ArrowLeft size={20}/></button>}
            <h2 id="garden-title" tabIndex={-1}>{view === 'seeds' ? 'Hành trình lớn lên' : 'Vườn cây của bạn'}</h2>
            {view === 'garden' && <button type="button" className="garden-seeds" onClick={() => setView('seeds')}>
              <Sprout size={17}/> Chọn giống
            </button>}
            <button type="button" aria-label="Đóng vườn cây" onClick={() => modal.current?.close()}><X size={21}/></button>
          </div>
          {view === 'garden' && <GardenWalk kind={kind} stage={stage} grown={grown}/>}
          {view === 'seeds' && <div className="px-5 pb-5">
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
          </div>}
        </div>
      </dialog>
    </div>
  );
}

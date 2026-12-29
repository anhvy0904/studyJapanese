'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { learnerStorage } from '@/lib/learnerStorage';
import { dayKey, growthDays, readStudy, studyGarden, treeNames, type TreeKind } from '@/lib/study';
import { useCompanion } from './companionSettings';
import { Frog } from './Frog';
import { Tree, stageNames } from './GardenTree';

const lastShown = 'jlpt:garden:watered';
type Reward = { today: string; kind: TreeKind; stage: number; replay: boolean; id: number };

export function Gardener() {
  return (
    <>
      <g transform="translate(30 14) scale(.7)">
        <Frog pose="water" />
      </g>
      <g className="watering-rain" fill="#54bfea" stroke="#2586ac" strokeWidth="1">
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(${202 + i % 3 * 2} ${98 + i % 3 * 5})`}>
            <path className={'water-drop stream-' + i % 3} style={{ animationDelay: (i * 0.055) + 's' }}
              d="M-3-3Q4-2 3 1Q1 5-2 2Z"/>
          </g>
        ))}
      </g>
      <g className="watering-splash" stroke="#3badce" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M229 132q-1-6-6-7m13 7q2-8 7-9m-12 3v-4"/>
      </g>
    </>
  );
}

function WateringScene({ kind, stage }: Reward) {
  return (
    <svg className="watering-scene" viewBox="0 0 360 154" aria-hidden="true" data-stage={stage}>
      <circle cx="41" cy="33" r="20" fill="#ffdf82"/>
      <path fill="#fffef4" d="M6 50q0-10 13-10c2-18 30-18 32 0q14-1 15 10ZM165 32q0-9 11-9c1-18 30-18 30 0q13-1 14 9Z"/>
      <path fill="#c1e4af" d="M0 101Q60 61 144 96Q250 39 360 94V154H0Z"/>
      <path fill="#a8d483" d="M0 96Q132 131 248 96Q321 73 360 88V154H0Z"/>
      <path fill="#d8ed9e" d="M0 114Q119 92 223 112Q289 128 360 108V154H0Z"/>
      <ellipse cx="101" cy="134" rx="67" ry="10" fill="#a1c66b"/>
      <path d="M14 131l-4-6m8 6 1-8m313 13 4-7m-10 5-3-7" stroke="#82b455" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(196 19) scale(1.16)">
        <g className="watering-before"><Tree kind={kind} stage={stage - 1} nested /></g>
        <g className="watering-after"><Tree kind={kind} stage={stage} nested /></g>
      </g>
      <Gardener />
      {[[213,42],[326,68],[293,19],[208,90]].map(([x,y],i) => (
        <g transform={`translate(${x} ${y})`} key={x}>
          <path className="watering-star" style={{ animationDelay: (3.6 + i * .23) + 's' }}
            d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12Z" fill="#fff57b" stroke="#e99a28" strokeWidth="1.5"/>
        </g>
      ))}
    </svg>
  );
}

export default function GardenWatering() {
  const { settings } = useCompanion();
  const [reward, setReward] = useState<Reward>();
  const sequence = useRef(0);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function show(event?: Event) {
      if (document.hidden) return;
      const replay = event?.type === 'garden-replay';
      const today = dayKey();
      try {
        if (!replay && learnerStorage.getItem(lastShown) === today) return;
      } catch { return; }
      const { kind, stage, caredToday } = studyGarden(readStudy(), today);
      if (caredToday) setReward({ today, kind, stage, replay, id: ++sequence.current });
    }
    show();
    window.addEventListener('garden-watered', show);
    window.addEventListener('garden-replay', show);
    document.addEventListener('visibilitychange', show);
    return () => {
      window.removeEventListener('garden-watered', show);
      window.removeEventListener('garden-replay', show);
      document.removeEventListener('visibilitychange', show);
    };
  }, []);

  useEffect(() => {
    const node = card.current;
    if (!reward || !node) return;
    // A manual popover also appears above the fullscreen flashcard dialog without taking focus.
    if (node.showPopover) {
      node.setAttribute('popover', 'manual');
      node.showPopover();
    }
    if (!reward.replay) {
      try { learnerStorage.setItem(lastShown, reward.today); } catch { /* Progress was already saved. */ }
    }
    const timer = window.setTimeout(() => setReward(undefined), 6200);
    return () => window.clearTimeout(timer);
  }, [reward]);

  if (!reward) return null;
  const { kind, stage } = reward;
  return (
    <div ref={card} className="watering-reward" key={reward.id}>
      <WateringScene {...reward} />
      <div className="watering-caption" role="status">
        <strong>Bạn đã đạt mục tiêu hôm nay!</strong>
        <span className="watering-message" aria-hidden>{settings.name} đang tưới cây…</span>
        <span className="watering-result">{treeNames[kind]} · {stageNames(kind)[stage]} · {stage}/{growthDays} ngày</span>
      </div>
      <button type="button" onClick={() => setReward(undefined)} aria-label="Đóng cảnh tưới cây"><X size={18} /></button>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Trees } from 'lucide-react';
import { growthDays, treeNames, type studyGarden } from '@/lib/study';
import { useCompanion } from './companionSettings';
import { Tree, stageNames } from './GardenTree';
import { Gardener } from './GardenWatering';
import GardenLandscape, { Butterfly } from './GardenLandscape';

type Garden = Pick<ReturnType<typeof studyGarden>, 'kind' | 'stage' | 'grown'>;
type Point = { x: number; y: number };

function layoutGarden({ kind, stage, grown }: Garden, width: number) {
  // On day seven the current tree is already the newest tree in the garden.
  const trees = grown.map(tree => ({ ...tree, stage: growthDays }));
  if (stage < growthDays) trees.unshift({ kind, stage, date: '' });
  const columns = Math.min(trees.length, Math.max(2, Math.floor(width / 168)));
  const rows = Math.ceil(trees.length / columns);
  const height = rows === 1 ? 360 : 307 + (rows - 1) * 130;
  const size = Math.min(trees.length <= 2 ? 165 : 136, width / columns * .65);
  const plots = trees.map((tree, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, trees.length - row * columns);
    const col = index % columns;
    const x = width * (col + .5) / inRow;
    const y = (rows === 1 ? 268 : 228) + row * 130 + (col % 2 ? 12 : -5);
    return { ...tree, x, y };
  });
  return { plots, height, size };
}

function translate({ x, y }: Point) {
  return `translate(${x}px, ${y}px)`;
}

// Keep the shadow on the ground while the frog follows short arcs between trees.
function GardenFrog({ target, width, size, moving, turn, onNext }: {
  target: Point; width: number; size: number; moving: boolean; turn: number; onNext: () => void;
}) {
  const walker = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const position = useRef<Point>();
  const [tending, setTending] = useState(false);
  const scale = size / 196;
  const side = target.x === width / 2 ? (turn % 2 ? 1 : -1) : target.x > width / 2 ? -1 : 1;
  const x = target.x + side * scale * 156;
  const y = target.y + 9;

  useEffect(() => {
    const frog = walker.current!;
    const sprite = body.current!;
    const last = position.current;
    const from = !last ? { x: width * .23, y: 181 } :
      Math.abs(last.y - y) > 400 ? { x: width / 2, y: y - 95 } : last;
    const destination = { x, y };
    const distance = Math.hypot(x - from.x, y - from.y);
    const hops = Math.max(2, Math.min(7, Math.ceil(distance / 65)));
    const duration = hops * 330;
    const face = (sign: number) => sprite.setAttribute('transform', `scale(${sign * scale} ${scale})`);
    face(-side);
    frog.style.transform = translate(destination);
    if (!moving) {
      position.current = destination;
      setTending(false);
      return;
    }
    setTending(false);
    face(Math.sign(x - from.x) || -side);
    // Pass in front of the trunks on the way to the next patch of grass.
    const path = Array.from({ length: hops * 2 + 1 }, (_, i) => {
      const t = i / (hops * 2);
      return { transform: translate({
        x: from.x + (x - from.x) * t + (distance < 55 ? 58 * side * Math.sin(Math.PI * t) : 0),
        y: from.y + (y - from.y) * t + 35 * Math.sin(Math.PI * t),
      }) };
    });
    const walk = frog.animate(path, duration);
    const bounce = sprite.firstElementChild!.animate([
      { transform: 'scale(1.04,.94)', easing: 'ease-out' },
      { transform: 'translateY(-24px) scale(.99,1.03)', easing: 'ease-in' },
      { transform: 'scale(1.04,.94)' },
    ], { duration: 330, iterations: hops });
    const arrive = window.setTimeout(() => {
      face(-side);
      setTending(true);
    }, duration);
    const leave = window.setTimeout(onNext, duration + 4800);
    return () => {
      const matrix = new DOMMatrix(getComputedStyle(frog).transform);
      position.current = { x: matrix.e, y: matrix.f };
      walk.cancel();
      bounce.cancel();
      window.clearTimeout(arrive);
      window.clearTimeout(leave);
    };
  }, [x, y, scale, width, moving, turn, side, onNext]);

  return (
    <g ref={walker} aria-hidden="true" pointerEvents="none" className="garden-walker">
      <ellipse cy="1" rx={65 * scale} ry={11 * scale} fill="#639443" opacity=".52"/>
      <g ref={body}>
        <g className={tending ? 'orchard-tending' : undefined}>
          <g transform="translate(-100 -132)"><Gardener /></g>
          {tending && <path className="garden-heart" fill="#ff8a87" stroke="#fff9d8" strokeWidth="2.5"
            d="M0 8C-24-7-6-20 0-8C8-20 24-7 0 8Z"/>}
        </g>
      </g>
    </g>
  );
}

export default function GardenWalk({ kind, stage, grown }: Garden) {
  const { settings } = useCompanion();
  const area = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(740);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [selected, setSelected] = useState(0);
  const [visit, setVisit] = useState({ index: 0, turn: 0 });
  const { plots, height, size } = useMemo(() => layoutGarden({ kind, stage, grown }, width), [kind, stage, grown, width]);
  const current = plots[selected] ?? plots[0];
  const moving = settings.motion && !reduced && !paused;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(388, Math.round(entry.contentRect.width))));
    observer.observe(area.current!);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', change);
    };
  }, []);

  // Only visit trees that are in view, even after years of learning.
  const next = useCallback((onlyIfOffscreen = false) => {
    const panel = area.current;
    if (!panel?.clientWidth) return;
    const ratio = width / panel.clientWidth;
    const top = panel.scrollTop * ratio;
    const bottom = top + panel.clientHeight * ratio;
    const visible = (index: number) => plots[index]?.y > top + 55 && plots[index].y < bottom - 12;
    setVisit(previous => {
      if (onlyIfOffscreen && visible(previous.index)) return previous;
      for (let i = 1; i <= plots.length; i++) {
        const index = (previous.index + i) % plots.length;
        if (visible(index)) return { index, turn: previous.turn + 1 };
      }
      return onlyIfOffscreen ? previous : { ...previous, turn: previous.turn + 1 };
    });
  }, [plots, width]);

  useEffect(() => {
    const panel = area.current!;
    let timer: number;
    const follow = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => next(true), 150);
    };
    panel.addEventListener('scroll', follow);
    return () => {
      panel.removeEventListener('scroll', follow);
      window.clearTimeout(timer);
    };
  }, [next]);

  function pick(index: number) {
    setSelected(index);
    setVisit(previous => ({ index, turn: previous.turn + 1 }));
  }
  const describe = (tree: typeof current) => tree.date
    ? 'Trưởng thành ngày ' + tree.date.split('-').reverse().join('/')
    : stageNames(tree.kind)[tree.stage] + ' · ' + tree.stage + '/' + growthDays + ' ngày';

  return (
    <div className="garden-walk" data-moving={moving}>
      <div ref={area} className="garden-viewport">
        <svg viewBox={`0 0 ${width} ${height}`} className="garden-meadow" role="group" aria-label="Chọn cây trong vườn">
          <GardenLandscape width={width} height={height}/>
          {plots.map((tree, index) => {
            const label = treeNames[tree.kind] + ' · ' + describe(tree);
            return (
              <g key={tree.date || 'current'} className="garden-plant" data-selected={tree === current}
                transform={`translate(${tree.x} ${tree.y}) scale(${size / 120})`}>
                <title>{label}</title>
                <ellipse className="plot-ring" rx="53" ry="13" fill="#eeffa2"/>
                <g transform="translate(-60 -98)" aria-hidden="true">
                  <Tree nested kind={tree.kind} stage={tree.stage}/>
                </g>
                <rect x="-53" y="-96" width="106" height="110" fill="transparent"
                  className="garden-plot" role="button" tabIndex={0} aria-label={label} aria-pressed={tree === current}
                  onClick={() => pick(index)} onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(index); }
                  }}/>
              </g>
            );
          })}
          <GardenFrog target={plots[visit.index] ?? plots[0]} width={width} size={size}
            moving={moving} turn={visit.turn} onNext={next}/>
          <g transform={`translate(${width * .66} 92)`}><Butterfly /></g>
        </svg>
      </div>
      <div className="garden-toolbar">
        <span className="garden-count"><Trees size={19}/> {grown.length} cây trưởng thành</span>
        {settings.motion && !reduced && <button type="button" onClick={() => setPaused(!paused)}>
          {paused ? <Play size={15}/> : <Pause size={15}/>} {paused ? 'Tiếp tục' : 'Tạm dừng'}
        </button>}
      </div>
      <div className="garden-selection" aria-live="polite">
        <Tree kind={current.kind} stage={current.stage}/>
        <div><strong>{treeNames[current.kind]}</strong><p>{describe(current)}</p></div>
      </div>
      <p className="garden-hint">{moving ? 'Chạm vào cây để gọi ' + settings.name + ' đến tưới.' : 'Chạm vào cây để xem thông tin.'}</p>
    </div>
  );
}

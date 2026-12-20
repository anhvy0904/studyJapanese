import { growthDays, type TreeKind } from '@/lib/study';

function Canopy({ kind, grown }: { kind: TreeKind; grown: boolean }) {
  const pink = kind === 'cherry' && grown;
  if (kind === 'pine') return (
    <>
      <path fill="#489976" d="M42 45Q38 62 19 77Q13 84 42 82Q60 91 78 82Q108 84 101 77Q82 62 78 45Z"/>
      <path fill="#6ab879" d="M48 28Q43 48 27 60Q21 68 45 65Q60 74 75 65Q99 68 93 60Q77 48 72 28Z"/>
      <path fill="#a3d96a" d="M55 14Q50 30 37 42Q31 50 51 47Q60 54 69 47Q89 50 83 42Q70 30 65 14Q60 5 55 14Z"/>
      {grown && <g className="tree-fruit">
        <path fill="#ffce51" strokeWidth="2.3" d="M60 2L64 10L74 12L67 19L68 28L60 24L52 28L53 19L46 12L56 10Z"/>
        {[[48,43],[73,59],[39,72]].map(([x,y]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(15)`} strokeWidth="2">
            <ellipse rx="5" ry="8" fill="#db9254"/>
            <path d="M-4-2l4 3 4-3" />
          </g>
        ))}
      </g>}
    </>
  );
  return (
    <>
      <path fill={pink ? '#ec8fa4' : '#75b94f'}
        d="M36 78C12 81 7 55 22 45C17 33 28 21 40 23C47 3 73 3 82 24C95 23 105 35 99 48C115 64 101 83 83 79Q61 96 36 78Z" />
      <path fill={pink ? '#ffbbca' : '#a6d967'} stroke="none"
        d="M19 57Q20 50 25 46C20 33 30 22 42 25C48 6 72 6 81 26Q100 25 98 43Q92 61 72 59Q53 79 36 61Q21 67 19 57Z"/>
      <path fill="none" stroke={pink ? '#fff0ee' : '#e4f995'} strokeWidth="5" d="M34 34l4-2M50 24q4-6 11-6"/>
      {grown && [[37, 50], [64, 33], [83, 57], [57, 68]].map(([x,y]) => (
        <g key={x} transform={`translate(${x} ${y})`} strokeWidth="2"><g className="tree-fruit">
          {pink ? <>
            <path fill="#fff0ee" stroke="#b45570" d="M-4-5C-4-14 5-14 5-5C14-7 14 2 7 3C12 10 3 14 0 7C-4 14-12 10-7 3C-15 2-13-7-4-5Z"/>
            <circle r="3" fill="#ffb83e" stroke="none"/>
          </> : <>
            <circle r="8" fill="#ffae38"/>
            <path d="M0-7q-2-8 8-7Q7-7 0-7Z" fill="#62ab51"/>
            <path d="M-4-2l1-1" stroke="#fff1ac" strokeWidth="3"/>
          </>}
        </g></g>
      ))}
    </>
  );
}

function Sapling({ stage }: { stage: number }) {
  if (stage <= 1) return (
    <>
      {stage === 1 && <g className="tree-sprout">
        <path d="M60 73Q55 55 65 40" strokeWidth="9"/>
        <path d="M60 73Q55 55 65 40" stroke="#9bcd50" strokeWidth="3.5"/>
        <path fill="#b1e66c" d="M59 54Q53 23 89 25Q89 58 59 54Z"/>
        <path d="M59 54l15-15" strokeWidth="2.5"/>
      </g>}
      <path fill="#ffcf78" d="M35 85C35 46 85 46 85 85Q84 100 60 99Q36 100 35 85Z"/>
      {stage === 1 ? <path d="M59 56l-6 7 9 1-3 6" strokeWidth="2.5"/> :
        <path d="M46 70q3-5 10-6" stroke="#fff2ac" strokeWidth="5"/>}
      <circle cx="49" cy="80" r="2.2"/><circle cx="71" cy="80" r="2.2"/>
      <path d="M55 85q5 6 10 0" strokeWidth="2.8"/>
      <path stroke="#f59571" strokeWidth="5" d="M43 87h4m26 0h4"/>
    </>
  );
  const wood = stage === 2 ? '#b5ce62' : '#cf915c';
  return (
    <>
      <path fill={wood} d="M49 96Q57 76 55 58L53 31Q54 22 61 29Q67 56 67 74L71 96Q60 100 49 96Z"/>
      <path stroke="#ffdda0" strokeWidth="2.5" d="M58 35l1 13"/>
      {stage >= 3 && <>
        {['M60 70Q37 62 30 43M40 58L24 57', 'M61 53Q79 49 87 31M80 42L95 42'].map(branch => (
          <g key={branch} className="tree-branch">
            <path d={branch} strokeWidth="10"/><path d={branch} stroke={wood} strokeWidth="4.5"/>
          </g>
        ))}
        <path d="M60 69L59 51" stroke={wood} strokeWidth="7"/>
      </>}
      {stage === 4 && <g className="tree-leaves">
        <path fill="#99d656" d="M31 44Q10 46 9 24Q30 21 31 44ZM86 32Q85 12 107 13Q107 34 86 32Z"/>
        <path fill="#b1e66c" d="M57 28Q36 30 34 9Q55 8 57 28ZM57 28Q56 5 80 6Q79 28 57 28Z"/>
        <path fill="#76bb48" d="M24 57Q12 49 5 64Q21 70 24 57ZM95 42Q110 34 115 52Q99 56 95 42Z"/>
        <path d="M57 28l-9-8m9 8 10-10M31 44l-9-8m64-4 9-9" strokeWidth="2"/>
      </g>}
    </>
  );
}

export function Tree({ kind, stage = growthDays, nested }: { kind: TreeKind; stage?: number; nested?: boolean }) {
  const grown = stage === growthDays;
  return (
    <svg viewBox="0 0 120 112" aria-hidden="true" stroke="#354d2d" strokeWidth="3.2"
      width={nested ? 120 : undefined} height={nested ? 112 : undefined}
      strokeLinejoin="round" strokeLinecap="round" fill="none">
      <ellipse cx="60" cy="99" rx="47" ry="9" fill="#8bb855" stroke="none" opacity=".48"/>
      <path d="M25 97Q58 76 96 97Q61 106 25 97Z" fill="#c58851" stroke="#754e33" strokeWidth="2"/>
      <path d="M17 95l-6-6m9 3-1-8m80 13 3-9m1 10 7-4" stroke="#659937" />
      <g className="growing-tree" key={kind + stage}>
        {stage <= 4 ? <Sapling stage={stage} /> : (
          <g transform={stage === 5 ? 'translate(8 8) scale(.86 .92)' : undefined}>
            <path fill="#b97b44" d="M49 97Q56 87 53 62H67Q65 89 72 97Q60 99 49 97Z"/>
            <g className="tree-crown"><Canopy kind={kind} grown={grown}/></g>
            {stage === 6 && [[42,46],[63,28],[78,57],[55,70]].map(([cx,cy]) => (
              <ellipse className="tree-bud" key={cx} cx={cx} cy={cy} rx="4" ry="5" strokeWidth="2"
                fill={kind === 'pine' ? '#d19564' : kind === 'cherry' ? '#ffacc0' : '#fff4bb'}/>
            ))}
          </g>
        )}
        {grown && <path fill="#ffd459" stroke="#dc9425" strokeWidth="1.5"
          d="M15 20Q15 29 23 30Q15 31 15 40Q14 31 7 30Q14 29 15 20ZM104 8Q104 20 114 21Q104 22 104 34Q102 22 94 21Q102 20 104 8Z"/>}
      </g>
    </svg>
  );
}

export function stageNames(kind: TreeKind) {
  return ['Hạt giống', 'Nảy mầm', 'Vươn thân', 'Đâm cành', 'Ra lá', 'Xòe tán',
    kind === 'pine' ? 'Ra nón' : 'Đơm nụ',
    { orange: 'Trĩu quả', cherry: 'Nở hoa', pine: 'Trưởng thành' }[kind]];
}

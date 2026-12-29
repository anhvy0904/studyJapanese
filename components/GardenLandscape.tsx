import { memo, useId } from 'react';

function Cottage() {
  return (
    <g stroke="#845a39" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#cd8f64" d="M75 38V12H90V39"/>
      <rect x="71" y="9" width="23" height="8" rx="2" fill="#ffddad"/>
      <path fill="#ffedc4" d="M11 53L54 20L96 53V94H11Z"/>
      <path fill="#e5ad75" d="M11 83H96V95H11Z"/>
      <path fill="#ee9064" d="M-1 49L45 9Q54 2 63 9L109 49Q115 57 102 61L54 21L6 61Q-7 57-1 49Z"/>
      <path d="M7 48L48 13Q54 9 60 14L81 32" stroke="#ffc68b" strokeWidth="4" fill="none"/>
      <path fill="#89b575" d="M26 94V67C26 47 52 47 52 67V94Z"/>
      <circle cx="45" cy="77" r="2" fill="#ffe497"/>
      <rect x="63" y="58" width="22" height="21" rx="4" fill="#b8e7df"/>
      <path d="M74 59V78M63 68H85M61 80H87"/>
      <circle cx="54" cy="38" r="7" fill="#ffd879"/>
      <path fill="#8cbd60" stroke="#659047" d="M-8 98C-21 88-6 78 2 83C5 68 26 78 21 90Q29 100 11 101Z"/>
    </g>
  );
}

function Pond() {
  return (
    <>
      <path fill="#91be64" d="M-123 32C-127 4-73 6-65-6C-51-27 4-24 21-11Q77 10 50 60H-125Z"/>
      <path fill="#81d5d4" stroke="#f1f5ac" strokeWidth="4" d="M-121 52C-130 12-71 14-59-3C-38-26 17-12 29 3L44 66Z"/>
      <g className="orchard-ripples" fill="none" stroke="#e4fff0" strokeWidth="3" strokeLinecap="round">
        <path d="M-98 29h22m6 8h8m19-32h20m-7 24h14"/>
      </g>
      <path d="M-42 20L-59 18C-59 7-22 6-22 19C-22 29-61 28-59 20Z" fill="#a5d954" stroke="#498c54" strokeWidth="2"/>
      <path fill="#ffadbd" stroke="#bc6c78" strokeWidth="1.8" d="M-40 17Q-49 18-54 5Q-47 5-45 8Q-45 1-40-4Q-35 1-35 8Q-31 5-26 5Q-29 18-40 17Z"/>
    </>
  );
}

export default memo(function GardenLandscape({ width: w, height: h }: { width: number; height: number }) {
  const id = useId();
  const small = w < 530;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="#a5e4ee"/><stop offset="1" stopColor="#fff5cc"/>
        </linearGradient>
        <linearGradient id={id + 'grass'} x2="0" y2="1">
          <stop stopColor="#bada79"/><stop offset=".52" stopColor="#dbed97"/><stop offset="1" stopColor="#b1d76b"/>
        </linearGradient>
        <pattern id={id + 'fence'} width="47" height="46" patternUnits="userSpaceOnUse">
          <path fill="#e6b977" stroke="#ad8149" strokeWidth="1.7" d="M-2 12H49V21H-2ZM-2 30H49V38H-2Z"/>
          <path fill="#ffe8ac" stroke="#ad8149" strokeWidth="1.7" d="M8 46V8L16 1L24 8V46"/>
          <path stroke="#c49761" strokeWidth="3.4" strokeLinecap="round" d="M16 16v1m0 16v1"/>
        </pattern>
        <pattern id={id + 'flowers'} width="184" height="107" patternUnits="userSpaceOnUse">
          <path d="M14 37l-5-6m9 6 3-9m78 58-3-6m7 7 5-4m23-65 5-5M66 57l2-4" fill="none" stroke="#8dbb55" strokeLinecap="round" strokeWidth="3"/>
          <path d="M16 39l-1-13M155 75l4-10" stroke="#75ac51" strokeWidth="2.5"/>
          {[[14,25],[159,63],[169,70]].map(([x,y], i) => (
            <g transform={`translate(${x} ${y}) scale(${i === 2 ? .72 : 1})`} key={x}>
              <path d="M-2-2C-5-9 5-9 2-2C10-5 10 5 2 2C5 9-5 9-2 2C-10 5-10-5-2-2Z" fill={i ? '#fffdef' : '#ffad9e'}/>
              <circle r="2.5" fill="#f3a83c"/>
            </g>
          ))}
          <path d="M74 18h6m45 47h9M37 82h5" strokeWidth="3" strokeLinecap="round" stroke="#edf7a9"/>
        </pattern>
      </defs>
      <rect width={w} height="146" fill={`url(#${id}sky)`}/>
      <circle cx={w * .74} cy="48" r="41" fill="#fff5ba" opacity=".6"/>
      <circle cx={w * .74} cy="48" r="32" fill="#ffdc75" stroke="#fff3b4" strokeWidth="4"/>
      <g className="orchard-clouds" fill="#fffef4">
        {[w * .12, w * .58, w - 50].map((x,i) => (
          <path key={i} transform={`translate(${x} ${[40,56,35][i]}) scale(${i === 1 ? .75 : 1})`}
            d="M-47 0Q-52-13-29-14C-28-41 9-44 15-22Q40-25 40-10Q58-8 54 0Z"/>
        ))}
      </g>
      <g transform={`scale(${w / 740} 1)`}>
        <path d="M0 70Q76 45 160 93Q223 103 315 55Q359 30 457 78T624 82Q701 47 740 57V147H0Z" fill="#96cfaa"/>
        <path d="M0 93Q148 43 274 97T525 91Q628 58 740 87V147H0Z" fill="#aacf78"/>
        <path d="M0 123Q115 83 261 119Q410 138 524 108T740 117V148H0Z" fill="#7fb76d"/>
      </g>
      <path d="M-19 0Q-11-2-6 5Q-3-3 6-4M9-11Q15-12 19-8Q21-15 28-16"
        transform={`translate(${w * .4} 35)`} stroke="#669586" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
      <rect y="133" width={w} height={h - 133} fill={`url(#${id}grass)`}/>
      <g transform="translate(0 99)"><rect width={w} height="46" fill={`url(#${id}fence)`}/></g>
      <path fill="#e8ed9e" d={`M0 145Q${w * .3} 132 ${w * .58} 146T${w} 138V160Q${w * .42} 144 0 164Z`}/>
      <g transform={small ? 'translate(22 71) scale(.8)' : 'translate(44 42) scale(1.1)'}><Cottage/></g>
      <path fill="none" stroke="#f7df95" strokeWidth="29" d={`M${small ? 53 : 86} 145Q${w * .28} 179 -19 206`}/>
      <rect y="145" width={w} height={h - 145} fill={`url(#${id}flowers)`}/>
      <g transform={`translate(${w - 5} ${h - 34})`}><Pond/></g>
      <path d="M-5 6Q7-41 34-14Q50-64 83-20Q100-31 125 4Z" transform={`translate(0 ${h})`} fill="#82b957" stroke="#70a64e" strokeWidth="2"/>
      <path d="M-6-6Q19-37 42-7Q52-17 70 2H-6Z" transform={`translate(0 ${h})`} fill="#a3d44f"/>
    </g>
  );
});

export function Butterfly() {
  return (
    <g className="garden-butterfly" aria-hidden="true" pointerEvents="none">
      <g stroke="#985832" strokeWidth="1.8" fill="#ffac52">
        <path d="M0 0C-10-23-26-6-12-1C-22 10-4 12 0 0ZM0 0C11-23 26-6 12-1C22 10 4 12 0 0Z"/>
        <path d="M0-4v8" strokeWidth="4" strokeLinecap="round"/>
      </g>
    </g>
  );
}

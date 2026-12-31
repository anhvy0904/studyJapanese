import { learnerStorage, hasLearner } from './learnerStorage';

type Row = Record<string, any>;
type Parts = Record<string, number>;

// Every signed-in installation increments its own component. Replaying a
// request after a lost reply then has no effect on time or attempt totals.
// The random label is local to one account, never a hardware identifier.
function installation() {
  const key = 'jlpt:counter-source';
  try {
    if (!hasLearner()) return;
    const existing = learnerStorage.getItem(key);
    if (existing && /^[a-f0-9]{16}$/.test(existing)) return existing;
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    learnerStorage.setItem(key,id);
    return id;
  } catch { return; }
}

function sum(values:Parts) {
  return Object.values(values).reduce((n, v) => n + v, 0);
}
function components(row:Row, key:string):Parts {
  const parts = row.bySource?.[key] ?? {};
  if (!Object.entries(parts).every(([source,n]) =>
      /^[a-f0-9]{16}$/.test(source) && Number.isSafeInteger(n) && Number(n) >= 0) ||
      sum(parts) > row[key]) throw Error('Invalid progress counter');
  return parts;
}
export function increment(row: Row, key:string, amount:number) {
  const source = installation();
  if (source) {
    const parts = components(row,key);
    row.bySource = {...row.bySource, [key]:{...parts,[source]:(parts[source] || 0) + amount}};
  }
  row[key] += amount;
}

export function mergedCounts(a:Row,b:Row,fields:string[]) {
  const totals:Row = {};
  const bySource:Record<string,Parts> = {};
  for (const key of fields) {
    const left = components(a,key), right = components(b,key);
    const combined = {...left};
    for (const [source,n] of Object.entries(right)) combined[source] = Math.max(combined[source] || 0,n);
    // Old copies can contain the same undifferentiated history.
    totals[key] = Math.max(a[key]-sum(left), b[key]-sum(right)) + sum(combined);
    if (Object.keys(combined).length) bySource[key] = combined;
  }
  if (Object.keys(bySource).length) totals.bySource = bySource;
  return totals;
}

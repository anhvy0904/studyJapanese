import { mergedCounts } from './progressCounters';
import { passedQuiz, STUDY_KEY, type StudyLesson } from './study';

export type Entries = Record<string, string>;
type Row = Record<string, any>;
type Combine = (base: Row, here: Row, there: Row, key: string) => unknown;
const equal = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const object = (x: unknown): x is Row => !!x && typeof x === 'object' && !Array.isArray(x);
const keys = (a: Row, b: Row) => Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
const get = (row: Row, key: string) => Object.prototype.hasOwnProperty.call(row, key) ? row[key] : undefined;
export const sameEntries = (a: Entries, b: Entries) => keys(a,b).every(k => a[k] === b[k]);

// Omission means deletion only when the same item was present in the common
// checkpoint AND the other side did not edit it. A first login has no checkpoint.
function choose(old: any, local: any, remote: any, combine?: Combine, key = ''): any {
  if (equal(local, remote) || equal(local, old)) return remote;
  if (equal(remote, old) || remote === undefined) return local;
  if (local === undefined) return remote;
  if (combine && object(local) && object(remote)) return combine(object(old) ? old : {}, local, remote, key);
  return remote;
}

function records(old: Row = {}, local: Row = {}, remote: Row = {}, combine?: Combine): Row {
  const result: Row = Object.create(null);
  for (const key of keys(local, remote)) {
    const v = choose(get(old,key), get(local,key), get(remote,key), combine, key);
    if (v !== undefined) result[key] = v;
  }
  return result;
}

// Merge additions and explicit removals relative to the last synchronized set.
function union<T>(old: T[] = [], local: T[] = [], remote: T[] = []): T[] {
  const base = new Set(old), a = new Set(local), b = new Set(remote);
  return Array.from(new Set([...remote, ...local])).filter(id => !base.has(id) || (a.has(id) && b.has(id)));
}

const newer: Combine = (_, a, b) => (a.updatedAt || '') > (b.updatedAt || '') ? a : b;
function lesson(old: Row, a: Row, b: Row, key: string) {
  const latest = a.updatedAt > b.updatedAt ? a : b;
  const graded = (a.assessedAt || '') > (b.assessedAt || '') ? a : b;
  const result: Row = { ...a, ...b, ...latest, exposed: a.exposed || b.exposed };
  if (passedQuiz(a as StudyLesson) || passedQuiz(b as StudyLesson)) result.passed = true;
  // Lessons exposed before per-point tracking are already fully unlocked.
  if (key.startsWith('grammar:patterns:') && [a,b].some(l => (l.exposed || passedQuiz(l as StudyLesson)) && !l.completedPoints)) {
    delete result.completedPoints;
  } else if (a.completedPoints || b.completedPoints) {
    result.completedPoints = union([], a.completedPoints, b.completedPoints);
  }
  if (a.answers || b.answers) {
    const answers = records(old.answers, a.answers, b.answers);
    const values = Object.values(answers);
    result.answers = answers;
    if (values.length) result.accuracy = values.filter(Boolean).length / values.length;
    result.coverage = Math.max(a.coverage || 0, b.coverage || 0);
    if (graded.assessedAt) result.assessedAt = graded.assessedAt;
    if (graded.score !== undefined) result.score = graded.score;
    if (graded.questions !== undefined) result.questions = graded.questions;
  }
  return result;
}

function study(old: Row, a: Row, b: Row) {
  const result = records(old, a, b);
  result.agenda = choose(old.agenda,a.agenda,b.agenda,(_,x,y)=>
    x.started===y.started && x.index!==y.index ? (x.index>y.index?x:y) : (x.updatedAt>y.updatedAt?x:y));
  result.goals = choose(old.goals, a.goals, b.goals, (o,x,y) => records(o,x,y));
  result.lessons = records(old.lessons, a.lessons, b.lessons, lesson);
  result.sessions = records(old.sessions, a.sessions, b.sessions, newer);
  result.items = records(old.items, a.items, b.items, (_, x, y) => {
    const item = x.updatedAt > y.updatedAt ? x : y;
    const card = (x.flashcard?.lastReviewed || '') > (y.flashcard?.lastReviewed || '') ? x.flashcard : y.flashcard;
    const events = new Map<string,Row>();
    for(const entry of [...(x.history||[]),...(y.history||[])]) events.set(JSON.stringify(entry),entry);
    const ordered=Array.from(events.values()).sort((u,v)=>u.at.localeCompare(v.at));
    return { ...item, ...(card && { flashcard: card }), recall:item.recall || x.recall || y.recall,
      ...(ordered.length && {history:ordered.slice(-12)}),
      mistakes: Math.max(x.mistakes || 0, y.mistakes || 0,ordered.filter(e=>!e.correct).length) };
  });
  result.days = records(old.days, a.days, b.days, (_,x,y) => ({
    ...x, ...y,
    ...mergedCounts(x,y,['seconds']),
    learned: union([],x.learned,y.learned),
    reviewed: union([],x.reviewed,y.reviewed),
    lessons: union([],x.lessons,y.lessons),
  }));
  return result;
}

function list(key: string, base: Row[] = [], a: Row[], b: Row[]) {
  function id(row: Row) {
    if (row.attemptId && (key.endsWith(':attempts') || key.endsWith(':surveys'))) return row.attemptId;
    if (key.endsWith(':flashcards_list') && row.id?.startsWith('personal:')) return row.id;
    if (key.endsWith(':flashcards_list')) return JSON.stringify([row.examId || '',row.word]);
    if (key === 'vuyanh-tango-n3-custom-data-v1') return row.chapterId ?? JSON.stringify(row);
    return row.id || JSON.stringify(row);
  }
  function byId(rows: Row[]) {
    const result:Row = Object.create(null);
    for (const row of rows) {
      const key=id(row);
      if (result[key] && !equal(row,result[key])) throw Error('Duplicate progress ID');
      result[key]=row;
    }
    return result;
  }
  const merged = records(byId(base),byId(a),byId(b),(old,x,y) => {
    if (key.endsWith(':attempts')) {
      // A submitted result must keep its own answers, score and grading revision.
      if (x.status === 'completed' || y.status === 'completed') return y.status === 'completed' ? y : x;
      const active = x.elapsedSeconds > y.elapsedSeconds ? x : y;
      return { ...active, answers: records(old.answers,x.answers,y.answers),
        flaggedQuestionIds: union(old.flaggedQuestionIds,x.flaggedQuestionIds,y.flaggedQuestionIds),
        checkedQuestionIds: union(old.checkedQuestionIds,x.checkedQuestionIds,y.checkedQuestionIds) };
    }
    if (key.endsWith(':flashcards_list')) return (x.lastReviewed || x.addedAt || '') > (y.lastReviewed || y.addedAt || '') ? x : y;
    return y;
  });
  const rows: Row[] = Array.from(new Set([...b,...a].map(id))).map(k => merged[k]).filter(Boolean);
  return rows.sort((x,y) => String(y.startedAt || y.timestamp || y.addedAt || '').localeCompare(String(x.startedAt || x.timestamp || x.addedAt || '')));
}

function rank(run: Row) {
  return [!!(run.finished || run.isFinished), run.results?.length ?? run.currentIdx ?? run.index ?? run.at ?? 0,
    !!(run.checked || run.isAnswered || run.answers?.length > run.at), !!(run.input || run.value || run.selectedOptionId || run.selected)].map(Number);
}
function session(_: Row, a: Row, b: Row) {
  // Never mix the cursor or answers of one randomized queue with another.
  const left = rank(a), right = rank(b);
  const diff = left.findIndex((n,i) => n !== right[i]);
  return diff >= 0 && left[diff] > right[diff] ? a : b;
}

function combineEntry(key: string, old: any, a: any, b: any) {
  if (key === STUDY_KEY) return study(old || {},a,b);
  if (Array.isArray(a) && Array.isArray(b)) {
    if ([...a,...b].every(item => typeof item === 'string')) return union(old,a,b);
    return list(key,old,a,b);
  }
  if (!object(a) || !object(b)) return b;
  const base = old || {};
  if (key.endsWith(':learning_progress') || key.endsWith(':flashcards_progress')) {
    const result = records(base,a,b);
    for (const k of keys(a,b)) {
      if (!Array.isArray(a[k]) || !Array.isArray(b[k])) continue;
      result[k] = k === 'quizHistory' ? list(k,base[k],a[k],b[k]) : union(base[k],a[k],b[k]);
    }
    return result;
  }
  if (key === 'vuyanh-tango-n3-progress-v1') return records(base,a,b,(_,x,y) =>
    (x.lastStudied || '') > (y.lastStudied || '') ? x : y);
  if (key.endsWith(':grammar:notes')) return records(base,a,b,(o,x,y) => records(o,x,y));
  if (key.endsWith(':grammar:report')) return records(base,a,b,(_,x,y) =>
    mergedCounts(x,y,['right','wrong','help']));
  if (key.startsWith('vuyanh-translation-v2:') && Array.isArray(a.rows) && Array.isArray(b.rows)) {
    const rows = Array.from({length: Math.max(a.rows.length,b.rows.length)},(_,i) => {
      const x = a.rows[i], y = b.rows[i];
      if (!x || !y) return x || y;
      if (!base.rows?.[i] && x.answer && !y.answer) return x;
      return choose(base.rows?.[i],x,y);
    });
    return { ...b, rows, cursor:choose(base.cursor,a.cursor,b.cursor),whole:choose(base.whole,a.whole,b.whole), elapsed: Math.max(a.elapsed || 0,b.elapsed || 0) };
  }
  if (key.endsWith(':session:recall') || key.endsWith(':session:quick-exam') || key.endsWith(':session:listening')) {
    if (a.started!==b.started) return (a.started||'')>(b.started||'') ? a : b;
  }
  if (key.includes(':session:') || key.endsWith(':personal-flashcards')) return session(base,a,b);
  return records(base,a,b);
}

export function mergeProgress(base: Entries, local: Entries, remote: Entries) {
  const entries: Entries = Object.create(null);

  for (const key of keys(local,remote)) {
    const a = local[key], b = remote[key], old = base[key];
    let value;
    // An absent storage key is never evidence of an intentional deletion.
    if (a === undefined || a === b || a === old) value = b ?? a;
    else if (b === undefined || b === old) value = a;
    else {
      const merged = combineEntry(key,old === undefined ? undefined : JSON.parse(old),JSON.parse(a),JSON.parse(b));
      value = JSON.stringify(merged);
    }
    if (value !== undefined) entries[key] = value;
  }
  return {entries};
}

import { learnerStorage } from '@/lib/learnerStorage';
import type { Catalog } from './learningCatalog';
import type { ReviewCalculationResult } from './storage';
export const STUDY_KEY = 'jlptn3:v2:study';
export const MASTERY_THRESHOLD = 0.8;
export function progressPercent(done: number, total: number) {
  if (done <= 0 || !total) return '0%';
  if (done >= total) return '100%';
  const value = Math.floor(done * 10000 / total) / 100;
  return value.toLocaleString('vi-VN') + '%';
}
export type StudySession = {
  id: string;
  topic: string;
  title: string;
  mode: string;
  href: string;
  position: number;
  total: number;
  updatedAt: string;
  finished?: boolean;
  drill?: { checked:number; correct:number };
  engaged?: boolean;
};
export type Recall = {meaning:string;reading:string};
export type PracticeEvent = {eventId?:string;at:string;correct:boolean;chosen?:string;expected?:string;context?:string};
export type Agenda = {started:string;minutes:number;steps:string[];index:number;paused:boolean;updatedAt:string};
export type StudyItem = {
  history?: PracticeEvent[];
  recall?: Recall;
  id: string;
  topic: string;
  lessonId: string;
  label: string;
  href: string;
  correct: boolean | null;
  due: string;
  streak: number;
  mistakes?: number;
  flashcard?: ReviewCalculationResult;
  updatedAt: string;
};
export type StudyLesson = {
  id: string;
  passed?: boolean;
  title?: string;
  exposed: boolean;
  wordTotal?: number;
  completedPoints?: string[];
  accuracy?: number;
  coverage?: number;
  answers?: Record<string, boolean>;
  score?: number;
  questions?: number;
  assessedAt?: string;
  updatedAt: string;
};
export const studyLevels = ['N3', 'N2', 'N1'] as const;
export type StudyLevel = (typeof studyLevels)[number];
export const treeNames = { orange: 'Quýt', cherry: 'Anh đào', pine: 'Thông' };
export type TreeKind = keyof typeof treeNames;
export const growthDays = 7;
export type StudyDay = { seconds: number; learned: string[]; reviewed: string[]; lessons?: string[]; tree?: TreeKind };
export type StudyData = {
  version: 2;
  agenda?: Agenda;
  examGoal?: {date:string;days:number;skill:string};
  level?: StudyLevel;
  goals?: Goals;
  seed?: TreeKind;
  sessions: Record<string, StudySession>;
  items: Record<string, StudyItem>;
  lessons: Record<string, StudyLesson>;
  days: Record<string, StudyDay>;
};
export function studyLevel(data: StudyData): StudyLevel {
  return data.level === 'N2' || data.level === 'N1' ? data.level : 'N3';
}
const n3Courses = new Set(['tango', 'mimikara', 'exam']);
export function matchesLevel(id: string, level: StudyLevel) {
  return level === 'N3' || (!n3Courses.has(id.split(':')[0]) && id !== 'patterns' && !id.startsWith('grammar:patterns:'));
}
export function courseSections(catalog: Catalog, level: StudyLevel) {
  return {
    vocabulary: catalog.filter(c => c.id !== 'exam' && n3Courses.has(c.id) && matchesLevel(c.id, level)),
    discovery: catalog.filter(c => !n3Courses.has(c.id) && matchesLevel(c.id, level)),
  };
}
export function studySuggestion(data: StudyData, catalog?: Catalog) {
  const { vocabulary, discovery } = courseSections(catalog ?? [], studyLevel(data));
  const nextLesson = (c: Catalog[number]) => c.suggestions?.find(s =>
    !data.lessons[s.lesson]?.exposed && !data.sessions[s.lesson + ':vi-ja']?.finished);
  const course = vocabulary[0] ?? discovery.find(nextLesson) ?? discovery[0];
  const lesson = course && nextLesson(course);
  return {
    id: course?.id,
    title: lesson?.title ?? course?.title ?? 'Khám phá bài học',
    description: lesson?.description ?? course?.description ?? 'Chọn một chủ đề để luyện hôm nay.',
    href: lesson?.href ?? course?.href ?? '/learn',
  };
}
export function emptyStudy(): StudyData {
  return { version: 2, sessions: {}, items: {}, lessons: {}, days: {} };
}
const record = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const validTree = (kind: unknown) => kind === undefined ||
  (typeof kind === 'string' && Object.prototype.hasOwnProperty.call(treeNames, kind));
export function validStudy(v: unknown): v is StudyData {
  if (!record(v) || v.version !== 2 || !['sessions', 'items', 'lessons', 'days'].every((k) => record(v[k])))
    return false;
  const strings = (x: Record<string, any>, keys: string[]) => keys.every((k) => typeof x[k] === 'string');
  return (
    validTree(v.seed) &&
    (v.agenda===undefined || (record(v.agenda) && strings(v.agenda,['started','updatedAt']) &&
      [5,15,30].includes(v.agenda.minutes) && Array.isArray(v.agenda.steps) &&
      v.agenda.steps.every((i:unknown)=>typeof i==='string') && Number.isInteger(v.agenda.index) &&
      v.agenda.index>=0 && v.agenda.index<=v.agenda.steps.length)) &&
    (v.examGoal===undefined || (record(v.examGoal) && strings(v.examGoal,['skill','date']) &&
      Number.isInteger(v.examGoal.days) && v.examGoal.days>=1 && v.examGoal.days<=7)) &&
    Object.values(v.sessions).every(
      (s) =>
        record(s) &&
        strings(s, ['id', 'topic', 'title', 'mode', 'href', 'updatedAt']) &&
        s.href.startsWith('/') &&
        (s.drill===undefined || (record(s.drill) && Number.isInteger(s.drill.checked) &&
          Number.isInteger(s.drill.correct) && s.drill.correct>=0 &&
          s.drill.correct<=s.drill.checked && s.drill.checked<=s.total)) &&
        Number.isFinite(s.position) &&
        s.position >= 0 &&
        Number.isFinite(s.total) &&
        s.total >= 0,
    ) &&
    Object.values(v.items).every(
      (i) =>
        record(i) &&
        strings(i, ['id', 'topic', 'lessonId', 'label', 'href', 'due', 'updatedAt']) &&
        i.href.startsWith('/') &&
        (i.correct === null || typeof i.correct === 'boolean') &&
        Number.isFinite(i.streak) &&
        (i.recall===undefined || (record(i.recall) && strings(i.recall,['meaning','reading']))) &&
        (i.history===undefined || (Array.isArray(i.history) && i.history.every((e:unknown)=>record(e) &&
          typeof e.at==='string' && typeof e.correct==='boolean' &&
          ['context','chosen','expected'].every(k=>e[k]===undefined||typeof e[k]==='string')))),
    ) &&
    Object.values(v.lessons).every(
      (l) =>
        record(l) &&
        strings(l, ['id', 'updatedAt']) &&
        typeof l.exposed === 'boolean' &&
        (l.completedPoints === undefined || (Array.isArray(l.completedPoints) &&
          l.completedPoints.every((point:unknown) => typeof point === 'string' && point.length > 0) &&
          new Set(l.completedPoints).size === l.completedPoints.length)) &&
        (l.title === undefined || typeof l.title === 'string') &&
        (l.answers === undefined ||
          (record(l.answers) && Object.values(l.answers).every((v) => typeof v === 'boolean'))) &&
        (l.accuracy === undefined || (Number.isFinite(l.accuracy) && l.accuracy >= 0 && l.accuracy <= 1)),
    ) &&
    Object.values(v.days).every(
      (d) =>
        record(d) &&
        validTree(d.tree) &&
        Number.isFinite(d.seconds) &&
        d.seconds >= 0 &&
        Array.isArray(d.learned) &&
        d.learned.every((id: unknown) => typeof id === 'string') &&
        Array.isArray(d.reviewed) &&
        d.reviewed.every((id: unknown) => typeof id === 'string') &&
        (d.lessons === undefined ||
          (Array.isArray(d.lessons) && d.lessons.every((id: unknown) => typeof id === 'string'))),
    )
  );
}
export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function readStudy(): StudyData {
  if (typeof window === 'undefined') return emptyStudy();
  try {
    const value = JSON.parse(learnerStorage.getItem(STUDY_KEY) || 'null');
    if (!validStudy(value)) return emptyStudy();
    return {
      ...emptyStudy(),
      ...value,
      sessions: value.sessions || {},
      items: value.items || {},
      lessons: value.lessons || {},
      days: value.days || {},
    };
  } catch {
    return emptyStudy();
  }
}
export function updateStudy(change: (data: StudyData) => void) {
  if (typeof window === 'undefined') return;
  try {
    // Preserve malformed original data; never silently replace it.
    const raw = learnerStorage.getItem(STUDY_KEY);
    const data: unknown = raw === null ? emptyStudy() : JSON.parse(raw);
    if (!validStudy(data)) throw new Error('Unsupported study data');
    change(data);
    // A date contributes at most one care day, even after a goal edit or another session.
    const day = data.days[dayKey()];
    const goals = dailyGoals(data);
    const watered = day && !day.tree && day.seconds >= goals.minutes * 60 && studiedCount(day) >= goals.items;
    if (watered) {
      day.tree = data.seed ?? 'orange';
    }
    learnerStorage.setItem(STUDY_KEY, JSON.stringify(data));
    window.dispatchEvent(new Event('study-updated'));
    if (watered) window.dispatchEvent(new Event('garden-watered'));
    return true;
  } catch {
    window.dispatchEvent(new Event('study-storage-error'));
  }
}
export function saveStudySession(session: Omit<StudySession, 'updatedAt'>) {
  if (!session.total || session.mode === 'list') return;
  updateStudy((data) => {
    data.sessions[session.id] = { ...session, engaged: true, updatedAt: new Date().toISOString() };
  });
}

// Old Tango links used chapter/unit and two listening modes. Keep bookmarks and
// review targets working without creating a second set of dictation exercises.
export function tangoDictationHref(section: string, target = '') {
  return '/learn/tango?lesson=' + encodeURIComponent(section) + '&mode=dictation' +
    (target ? '&review=1&target=' + encodeURIComponent(target) : '');
}

function tangoReview(item: StudyItem): StudyItem {
  const lesson = /^tango:(\d+):(\d+)$/.exec(item.lessonId);
  if (!lesson || !item.id.startsWith('tango:') || item.id.startsWith('tango:word:')) return item;
  const section = lesson[1] + '-' + lesson[2];
  const target = item.id.slice(6).replace(/:(word|example)$/, '');
  return {
    ...item, id: 'tango:word:' + target, lessonId: 'tango:' + section,
    label: item.label.replace(/ · (Câu ví dụ|Từ vựng)$/, ''),
    href: tangoDictationHref(section, target),
  };
}

// Normalize for display only. Keep the original attempts and history intact.
export function reviewItems(legacy: StudyItem[], current: StudyItem[]) {
  const merged = new Map<string, StudyItem>();
  for (const raw of [...legacy, ...current]) {
    const item = tangoReview(raw);
    const previous = merged.get(item.id);
    if (!previous || item.updatedAt >= previous.updatedAt) merged.set(item.id, item);
  }
  return Array.from(merged.values());
}

// Only promote deliberate work. Older sessions never had an engagement flag.
export function resumable(data: StudyData, cardCount: number, activeExamIds: string[]) {
  const sessions = new Map(Object.entries(data.sessions));
  for (const s of Object.values(data.sessions)) {
    const legacy = /^tango:(\d+):(\d+):(word|example)(?::(.+))?$/.exec(s.id);
    if (!legacy) continue;
    sessions.delete(s.id);
    const section = legacy[1] + '-' + legacy[2];
    const wrongOnly = legacy[4] === 'wrong';
    const target = wrongOnly ? '' : legacy[4] || '';
    const id = 'tango:' + section + ':dictation' + (target ? ':' + target + ':review' : wrongOnly ? ':review' : '');
    // Never resurrect an old drill over an actual dictation session.
    if (data.sessions[id] || s.finished || !s.total || !(s.engaged || s.position > 0)) continue;
    const newer = sessions.get(id);
    if (!newer || s.updatedAt > newer.updatedAt) {
      const href = tangoDictationHref(section, target) + (wrongOnly ? '&review=1&wrong=1' : '');
      sessions.set(id, { ...s, id, mode: 'dictation', position: 0, engaged: true, href });
    }
  }
  return Array.from(sessions.values())
    .filter((s) => {
      if (s.finished || !s.total || s.mode === 'list') return false;
      if (s.id === 'personal:flashcards' && !cardCount) return false;
      if (s.id.startsWith('exam:')) return activeExamIds.includes(s.id);
      if (s.id.endsWith(':review') && !s.engaged) {
        const lesson = s.id.split(':').slice(0, 2).join(':');
        if (!Object.values(data.items).some((i) => i.lessonId === lesson && needsReview(i))) return false;
      }
      return s.engaged || s.position > 0;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

type Result = Omit<StudyItem, 'due' | 'streak' | 'updatedAt'> & {response?:Omit<PracticeEvent,'at'|'correct'>};
export function recordStudyItems(items: Result[], scheduledDue?: string) {
  if (!items.length) return;
  updateStudy((data) => {
    applyResults(data,items,new Date(),scheduledDue);
  });
}
export function applyResults(data:StudyData,items:Result[],now:Date,scheduledDue?:string) {
    const day = (data.days[dayKey(now)] ||= { seconds: 0, learned: [], reviewed: [] });
    for (const {response,...item} of items) {
      const old = data.items[item.id];
      if(response?.eventId && old?.history?.some(e=>e.eventId===response?.eventId)) continue;
      const streak = item.correct === true ? (old?.streak || 0) + 1 : 0;
      const due = new Date(now);
      due.setDate(due.getDate() + (streak ? 2 ** Math.min(streak, 4) : 0));
      const mistakes = (old?.mistakes ?? (old?.correct === false ? 1 : 0)) + Number(item.correct === false);
      data.items[item.id] = {
        flashcard: old?.flashcard,
        recall: old?.recall,
        ...item,
        history: item.correct===null ? old?.history : [...(old?.history||[]),{
          ...response,at:now.toISOString(),correct:item.correct
        }].slice(-12),
        mistakes,
        streak,
        due: item.flashcard?.dueDate || scheduledDue || dayKey(due),
        updatedAt: item.flashcard?.lastReviewed || now.toISOString(),
      };
      // An older offline answer contributes history, but cannot replace a newer grade or schedule.
      if(old && old.updatedAt>now.toISOString() && response?.eventId) {
        const history=data.items[item.id].history?.sort((a,b)=>a.at.localeCompare(b.at));
        data.items[item.id]={...old,history,mistakes};
      }
      const list = old || item.id.startsWith('card:') ? day.reviewed : day.learned;
      if (!list.includes(item.id)) list.push(item.id);
    }
}
export function recordStudyItem(item: Result, scheduledDue?: string) {
  recordStudyItems([item], scheduledDue);
}

export type CheckedEntry = { entryId: string; correct: boolean };
// Repeated prompts test different contexts. Require all of them for this word.
export function evidence(results: CheckedEntry[]) {
  const words: Record<string, boolean> = Object.create(null);
  for (const r of results) words[r.entryId] = (words[r.entryId] ?? true) && r.correct;
  return words;
}
export function passedQuiz(lesson?: StudyLesson) {
  return !!lesson?.passed || (lesson?.coverage === 1 && (lesson.accuracy ?? 0) >= MASTERY_THRESHOLD);
}
export function unlockedCount(data: StudyData, keys: string[]) {
  const firstPending = keys.findIndex(key => !passedQuiz(data.lessons[key]));
  return firstPending === -1 ? keys.length : firstPending + 1;
}
// Apply the same gate to resume links, including links saved before courses were sequenced.
export function canResume(data: StudyData, catalog: Catalog | undefined, id: string) {
  const [course, chapter, unit] = id.split(':');
  const order = catalog?.find(c => c.id === course)?.sequence;
  if (!order) return true;
  if (!chapter) return false;
  const section = course === 'tango' && !chapter.includes('-') ? chapter + '-' + unit : chapter;
  const index = order.indexOf(section);
  return index >= 0 && index < unlockedCount(data, order.map(s => course + ':' + s));
}
export function recordLesson(
  id: string,
  results?: CheckedEntry[],
  total?: number,
  retest = false,
  title?: string,
) {
  updateStudy((data) => {
    const date = new Date();
    const now = date.toISOString();
    const day: StudyDay = (data.days[dayKey(date)] ||= { seconds: 0, learned: [], reviewed: [] });
    const complete = !retest && (!results || (!!total && Object.keys(evidence(results)).length === total));
    if (complete) {
      const lessons = (day.lessons ||= []);
      if (!lessons.includes(id)) lessons.push(id);
    }
    const previous = data.lessons[id];
    const lesson: StudyLesson = {
      ...previous,
      id,
      title: title || previous?.title,
      exposed: !!previous?.exposed || complete,
      ...(/^(tango|mimikara|ono):/.test(id) && total ? {wordTotal:total} : {}),
      updatedAt: now,
    };
    if (results?.length && total) {
      const checked = evidence(results);
      const ids = Object.keys(checked);
      if (ids.length === total && !retest) {
        lesson.answers = checked;
        lesson.coverage = 1;
        lesson.questions = results.length;
        lesson.score = results.filter((r) => r.correct).length;
      } else if (
        retest &&
        previous?.answers &&
        Object.keys(previous.answers).length === total &&
        ids.every((key) => Object.prototype.hasOwnProperty.call(previous.answers, key))
      ) {
        // Only a graded retest can revise specific words. Keep original quiz score.
        lesson.answers = { ...previous.answers, ...checked };
      }
      if (lesson.answers && lesson.answers !== previous?.answers) {
        const values = Object.values(lesson.answers);
        lesson.accuracy = values.filter(Boolean).length / values.length;
        // Review may lower the new score but never revoke an earned unlock.
        lesson.passed = passedQuiz(previous) || passedQuiz(lesson);
        lesson.assessedAt = now;
      }
    }
    data.lessons[id] = lesson;
  });
}
export function lessonStatus(data: StudyData, id: string, legacyCompleted = false) {
  const l = data.lessons[id];
  const failed = Object.values(data.items).some(
    (i) =>
      i.lessonId === id &&
      i.correct === false &&
      (l?.accuracy === undefined || i.updatedAt > (l.assessedAt || l.updatedAt)),
  );
  if (failed || (l?.accuracy !== undefined && l.accuracy < MASTERY_THRESHOLD)) return 'Cần ôn';
  if (l?.accuracy !== undefined && l.accuracy >= MASTERY_THRESHOLD && l.coverage === 1) return 'Đã nắm';
  if (l?.exposed || legacyCompleted) return 'Đã học';
  if (l?.wordTotal || l?.completedPoints?.length) return 'Đang học';
  if (
    Object.values(data.sessions).some(
      (s) => s.id.startsWith(id + ':') && s.total && s.mode !== 'list' && (s.engaged || s.position),
    )
  )
    return 'Đang học';
  return 'Chưa học';
}
export function needsReview(item: StudyItem, today = dayKey()) {
  if (item.flashcard && (item.correct === true || item.flashcard.lastReviewed === item.updatedAt))
    return item.flashcard.dueAt ? item.flashcard.dueAt <= Date.now() : item.flashcard.dueDate <= today;
  return item.correct !== true || item.due <= today;
}
export function retests(data: StudyData) {
  return Object.values(data.lessons).filter(
    (l) =>
      l.id.startsWith('ono:') &&
      lessonStatus(data, l.id) === 'Cần ôn' &&
      !Object.values(data.items).some((i) => i.lessonId === l.id && needsReview(i)),
  );
}

export type Goals = { minutes: number; items: number; days: number };
export function isStudyDay(day?: StudyDay) {
  return !!day && (day.seconds > 0 || !!day.learned.length || !!day.reviewed.length || !!day.lessons?.length);
}
export function studiedCount(day?: StudyDay) {
  return day ? new Set([...day.learned, ...day.reviewed]).size : 0;
}
function dailyGoals(data: StudyData): Goals {
  const g = data.goals;
  return g && [g.days, g.minutes, g.items].every((n) => Number.isInteger(n) && n > 0) && g.days <= 7
    ? g
    : { minutes: 15, items: 10, days: 5 };
}

export function studyGarden(data: StudyData, today = dayKey()) {
  // Keep the original daily awards as care dates. The first date fixes each tree's species.
  const dates = Object.keys(data.days).filter(date => date <= today && data.days[date].tree).sort();
  const grown: { kind: TreeKind; date: string }[] = [];
  for (let i = 0; i + growthDays <= dates.length; i += growthDays) {
    grown.push({ kind: data.days[dates[i]].tree!, date: dates[i + growthDays - 1] });
  }
  const caredToday = !!data.days[today]?.tree;
  // Show the mature tree on its last day. The next morning starts a fresh seed.
  const stage = dates.length % growthDays || (caredToday ? growthDays : 0);
  const seed = data.seed ?? 'orange';
  const kind = stage ? data.days[dates[dates.length - stage]].tree! : seed;
  return { stage, kind, seed, caredToday, grown: grown.reverse() };
}

export function studyPlan(data: StudyData, date = new Date()) {
  const today = dayKey(date);
  const offset = (n: number) => {
    const next = new Date(date);
    next.setDate(next.getDate() + n);
    return dayKey(next);
  };
  const active = (key: string) => isStudyDay(data.days[key]);
  const monday = -((date.getDay() + 6) % 7);
  const week = Array.from({ length: 7 }, (_, i) => offset(monday + i));
  let streak = 0;
  const start = active(today) ? 0 : 1;
  while (active(offset(-streak - start))) streak++;
  const d = data.days[today];
  const count = studiedCount(d);
  return {
    goals: dailyGoals(data),
    count,
    minutes: Math.floor((d?.seconds || 0) / 60),
    streak,
    week,
    today,
    activeDays: week.filter(active),
    hasHistory: Object.keys(data.days).some(active),
  };
}

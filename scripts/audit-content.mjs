// Read-only check. Run from the project root after data:restore.
// --remote compares each public deployment independently, without falling back.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { origins } from './content-origins.mjs';
import { loadLocalModule } from './project-module.mjs';
const { examDetailSchema } = loadLocalModule('validation');
const { reviewGrammar } = loadLocalModule('grammarPractice');
const { reviewExam } = loadLocalModule('examCorrections');
const { getEnrichedQuestionVocabulary } = loadLocalModule('kanji-dict');

const broken = [];
function check(ok, message) {
  if (!ok) broken.push(message);
}
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const data = name => read('public/data/' + name + '.json');
const digest = json => createHash('sha256').update(JSON.stringify(json)).digest('hex');
const manifest = new Map(readFileSync('scripts/content.sha256', 'utf8').trim().split(/\r?\n/).map(line => {
  const [hash, file] = line.split(/\s+/);
  return [file, hash];
}));
const { editionIds, editionPath } = loadLocalModule('examEditions');
const generated = [...editionIds.map(id => 'public' + editionPath(id)), 'public/data/flashcard-context.json', 'public/data/exams/index.json'];
const expected = new Set([...manifest.keys(), ...generated]);
for (const file of expected) {
  try {
    const json = read(file);
    if (manifest.has(file)) check(digest(json) === manifest.get(file), 'Changed: ' + file);
  } catch (error) {
    console.error(file, error.message);
    process.exitCode = 1;
  }
}
if (process.exitCode) {
  console.error('Missing or invalid JSON. Check the files before auditing their contents.');
  process.exit(1);
}
for (const path of readdirSync('public/data', {recursive:true})) {
  const file = 'public/data/' + path.replaceAll('\\', '/');
  if (file.endsWith('.json')) check(expected.has(file), 'Outside the restore list: ' + file);
}
function unique(rows, label) {
  const ids = new Set();
  for (const { id } of rows) {
    check(id != null && id !== '' && !ids.has(id), label + ' invalid or repeated ID: ' + id);
    ids.add(id);
  }
}
function withoutDate(rows) {
  return rows.map(({lastUpdated, ...rest}) => rest).sort((a,b) => a.id.localeCompare(b.id));
}

const index = data('exams/index');
const context = data('flashcard-context');
unique(index, 'Exam catalog');
const files = readdirSync('public/data/exams').filter(f => f.endsWith('.json') && f !== 'index.json');
check(same(files.sort(), index.map(e => e.id + '.json').sort()), 'Catalog differs from exam files');
const images = new Set();
const questions = [];
let revised = 0;
let linked = 0;
for (const item of index) {
  const e = data('exams/' + item.id);
  const parsed = examDetailSchema.safeParse(e);
  if (!parsed.success) {
    const counts = new Map();
    for (const issue of parsed.error.issues) {
      const key = issue.path.filter(k => typeof k !== 'number').join('.');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    broken.push(e.id + ' rejected by admin schema: ' + [...counts].map(([field,n]) => field + ' (' + n + ')').join(', '));
  }
  const qs = e.questions;
  const ps = e.passages ?? [];
  const reviewed = reviewExam(e);
  const noContext = new Set();
  const omitted = [];
  for (const [position, q] of reviewed.questions.entries()) {
    if (e.status === "published" && !same(q, qs[position])) revised++;
    if (q.passageId) linked++;
    const entries = getEnrichedQuestionVocabulary(q);
    for (const v of q.explanation?.vocabulary ?? []) {
      if (v.reading && !v.hiragana && !entries.some(w => w.word === v.word)) omitted.push(q.id);
    }
    for (const v of entries) {
      if (!context['reading:' + v.word + ':' + v.hiragana] && !context[v.word]) noContext.add(v.word);
    }
  }
  if (omitted.length) broken.push(e.id + ' missing legacy vocabulary entries: ' + omitted.length);
  if (noContext.size) {
    const message = e.id + ' missing flashcard contexts: ' + [...noContext].join(', ');
    if (e.status === 'published') broken.push(message);
    else broken.push('Draft: ' + message);
  }
  const importedMissing = qs.filter(q => !q.correctOptionId);
  const missing = reviewed.questions.filter(q => !q.correctOptionId);
  check(!reviewed.source?.answerKeySource || missing.length === 0, e.id + ' reviewed key incomplete');
  const verified = qs.filter(q => q.review?.status === 'verified' && q.correctOptionId);
  const sections = {vocabulary:0, grammar:0, reading:0};
  unique(ps, e.id + ' passages');
  for (const q of qs) {
    sections[q.section]++;
    questions.push(q);
    unique(q.options, q.id);
    const texts = q.options.map(o => o.text.trim().normalize('NFC'));
    check(texts.every(Boolean) && new Set(texts).size === texts.length, q.id + ' blank or duplicate option');
    check(!q.correctOptionId || q.options.some(o => o.id === q.correctOptionId), q.id + ' unknown answer');
    if (q.passageId || q.section === 'reading') check(ps.some(p => p.id === q.passageId), q.id + ' broken passage');
    if (q.questionImagePath) images.add(q.questionImagePath);
  }
  for (const p of ps) {
    check(qs.some(q => q.passageId === p.id), e.id + ' unused passage ' + p.id);
    for (const path of [p.imagePath, ...(p.additionalImagePaths ?? [])]) if (path) images.add(path);
  }
  const stats = { questionsWithText: qs.filter(q => q.questionText?.trim()).length, verifiedQuestions: verified.length,
    totalQuestions: qs.length, passagesWithText: ps.filter(p => p.text?.trim()).length, totalPassages: ps.length };
  const unverified = e.status === 'draft' || verified.length !== qs.length;
  check(e.status !== 'published' || !unverified, e.id + ' published before verification');
  check(['id','title','description','status','level','questionCount'].every(k => item[k] === e[k]) &&
    item.timeLimitMinutes === e.settings.timeLimitMinutes && same(item.allowedModes, e.settings.allowedModes ?? ['practice','exam']) &&
    item.questionCount === qs.length && same(item.sectionCounts, sections) && same(item.stats, stats) &&
    same(item.tags, [...new Set(qs.flatMap(q => q.tags ?? []))]) &&
    same(item.subtypes, [...new Set(qs.map(q => q.subtype).filter(Boolean))]) &&
    item.hasUnverifiedAnswers === unverified, e.id + ' stale catalog');
  console.log(e.id, e.status, verified.length + '/' + qs.length, 'verified. Missing keys in learner view:', missing.map(q=>q.id).join(', ') || 'none');
  if (importedMissing.length) console.log('  Archived import missing keys:', importedMissing.map(q=>q.id).join(', '));
}
unique(questions, 'Exam questions across all exams');
for (const id of editionIds) {
  const edition = examDetailSchema.parse(read('public' + editionPath(id)));
  check(edition.id === id && edition.status === 'published' && !edition.source.reviewedByHuman &&
    edition.questions.length === 73 && edition.questions.every(q => q.review.status === 'verified' && q.correctOptionId),
    id + ' invalid practice edition');
  console.log(id, 'graded edition', edition.questions.length + '/73');
}
for (const path of images) check(existsSync('public/' + path.replace(/^\//,'')), 'Missing image ' + path);
console.log(questions.length, 'questions,', linked, 'linked to passages,', revised, 'adjusted for learners,', images.size, 'distinct referenced images');

const tango = data('tango_n3').flatMap(c => c.units.map(u => ({...u,id:c.chapterId+'-'+u.unitId})));
const mimi = data('learning/mimikara-n3');
const ono = data('learning/onomatopoeia/index');
const courses = {tango, mimi, ono:ono.sections.map(s => ({...s,words:ono.entries.filter(w=>w.sectionId === s.id)}))};
for (const [name, units] of Object.entries(courses)) {
  const words = units.flatMap(u=>u.words);
  unique(units,name);
  unique(words,name);
  if (name === 'ono') check(words.length === ono.entries.length, 'Unknown section');
  for (const unit of units) check(unit.words.length, name + ' empty unit ' + unit.id);
  for (const w of words) check((w.kanji || w.word)?.trim() && (w.hiragana || w.reading)?.trim() && w.meaning?.trim(), name + ' missing field ' + w.id);
  console.log(name, units.length, 'units,', words.length, 'entries');
}
for (const m of data('learning/index').modules) {
  const catalog = data('learning/' + m.id + '/index');
  const topics = catalog.categories ?? catalog;
  unique(topics, m.id);
  check(m.totalTopics === topics.length, m.id + ' stale topic count');
  const quizzes = reviewGrammar(m.id, data('learning/quizzes/' + m.id + '-quizzes'));
  unique(quizzes, m.id + ' quizzes');
  const topic = q => q.formId ?? q.topicId;
  for (const t of topics) {
    check(data('learning/' + m.id + '/' + t.id).id === t.id, 'Topic ID mismatch ' + t.id);
    check(quizzes.some(q => topic(q) === t.id), 'No practice for ' + t.id);
  }
  for (const q of quizzes) {
    unique(q.options, q.id);
    check(topics.some(t => t.id === topic(q)), 'Unknown quiz topic ' + q.id);
    check(q.options.some(o => o.id === q.correctOptionId), 'Invalid answer ' + q.id);
  }
  console.log(m.id, topics.length, 'topics,', quizzes.length, 'quizzes');
}
if (process.argv.includes('--remote')) {
  for (const origin of origins) {
    try {
      const res = await fetch(origin + '/api/account', {redirect:'error',signal:AbortSignal.timeout(15000)});
      check(res.ok && (await res.json()).available===true, origin + ' account service unavailable');
    } catch (error) {broken.push(origin+' /api/account '+error.message);}
    const queue = [...expected];
    const httpErrors = new Map();
    let matches = 0;
    async function worker() {
      while (queue.length) {
        const file = queue.pop();
        try {
          const r = await fetch(origin + file.slice(6), {redirect:'error', signal:AbortSignal.timeout(20000)});
          if (!r.ok) {
            const reason = 'HTTP ' + r.status + ' ' + (r.headers.get('x-vercel-error') ?? '');
            if (!httpErrors.has(reason)) httpErrors.set(reason, []);
            httpErrors.get(reason).push(file);
            await r.body?.cancel();
            continue;
          }
          const remote = await r.json();
          const equal = file.endsWith('/exams/index.json') ? same(withoutDate(index), withoutDate(remote)) : same(read(file), remote);
          if (equal) matches++;
          else broken.push(origin + ' differs: ' + file);
        } catch (err) { broken.push(origin + ' ' + file + ' ' + err.message); }
      }
    }
    await Promise.all(Array.from({length:3},worker));
    for (const [reason, files] of httpErrors) {
      broken.push(origin + ' ' + reason + ' ' + (files.length === expected.size ? 'all JSON files' : files.join(', ')));
    }
    console.log(origin, matches + '/' + expected.size, 'match (ignoring exam build dates)');
  }
}
console.log(manifest.size, 'manifest entries checked.', broken.length, 'issues');
if (broken.length) {
  console.error(broken.join('\n'));
  process.exitCode = 1;
}

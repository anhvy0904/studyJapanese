import { z } from 'zod';
import { validStudy, STUDY_KEY } from './study';
import { learnerStorage } from './learnerStorage';
import { readCustomLessons, CUSTOM_LESSONS_KEY } from './translation-import';
import { translationLessons } from './translation-lessons';

const allowed = /^(?:jlptn3:v1:(?:attempts|surveys|bookmarks|question_reports|flashcards_list|flashcards_progress|learning_progress|onomatopoeia-completed-lessons|(?:tango|mimikara|onomatopoeia)-learned)|jlptn3:v2:(?:study|personal-flashcards|hanviet|card-playback|session:.+)|jlpt:companion:v1|vuyanh-tango-n3-(?:progress|custom-data)-v1|vuyanh-custom-translation-lessons-v1|vuyanh-translation-v[12]:.+)$/;
const schema = z.strictObject({
  version:z.literal(2), owner:z.string().nullable(), exportedAt:z.iso.datetime(),
  entries:z.record(z.string().regex(allowed),z.string()),
});
export type ProgressBackup = z.infer<typeof schema>;
const record = z.record(z.string(),z.unknown());
const strings = z.array(z.string());
const shapes: Record<string,z.ZodType> = {
  'jlptn3:v1:attempts': z.array(z.object({
    attemptId:z.string(), gradingRevision:z.literal('r1').optional(), examId:z.string().regex(/^[a-z0-9-]+$/), answers:z.record(z.string(),z.string()),
    startedAt:z.string(), mode:z.enum(['exam','practice']), status:z.enum(['completed','in_progress']),
    elapsedSeconds:z.number().nonnegative(), flaggedQuestionIds:strings.optional(), checkedQuestionIds:strings.optional(),
  })),
  'jlptn3:v1:surveys': z.array(z.object({attemptId:z.string(),difficultyRating:z.number(),usefulnessRating:z.number()})),
  'jlptn3:v1:question_reports':z.array(record),
  'jlptn3:v1:flashcards_list':z.array(z.object({word:z.string(),reading:z.string(),meaning:z.string()})),
  'jlptn3:v1:bookmarks':strings,
  'jlptn3:v1:onomatopoeia-completed-lessons':strings,
  'jlptn3:v2:hanviet':z.union([z.literal(0),z.literal(1)]),
  'vuyanh-tango-n3-custom-data-v1':z.array(record),
};
export function validateBackup(input: unknown, owner:string|null): ProgressBackup {
  const parsed=schema.safeParse(input);
  if (!parsed.success || parsed.data.owner !== owner) throw Error('Sai phiên bản hoặc bản sao thuộc hồ sơ khác.');
  const data=parsed.data;
  if (!Object.keys(data.entries).length) throw Error('Chưa có dữ liệu để chuyển.');
  for (const [key,raw] of Object.entries(data.entries)) {
    const value=JSON.parse(raw);
    if (key === STUDY_KEY) {
      if (!validStudy(value) || [...Object.values(value.sessions),...Object.values(value.items)].some(
        item=>!/^\/(?![\/\\])/.test(item.href) || /[\r\n\t]/.test(item.href)
      )) throw Error('Tiến độ hoặc liên kết bài học không hợp lệ.');
    } else if (key === CUSTOM_LESSONS_KEY) {
      readCustomLessons(raw,translationLessons.map(l=>l.id));
    } else if (!(shapes[key] ?? (key.endsWith('-learned') ? strings : record)).safeParse(value).success) {
      throw Error('Dữ liệu không hợp lệ trong '+key);
    }
  }
  return data;
}
export function isProgressKey(key:string) { return allowed.test(key); }
function readEntries() {
  const entries:Record<string,string>={};
  for (const key of learnerStorage.keys().filter(k=>allowed.test(k)).sort()) {
    const raw=learnerStorage.getItem(key);
    if (raw !== null) entries[key]=raw;
  }
  return entries;
}
export function snapshot(owner:string|null) {
  return {version:2 as const,owner,exportedAt:new Date().toISOString(),entries:readEntries()};
}
export function restoreProgress(input:unknown, before:ProgressBackup) {
  const next=validateBackup(input,before.owner);
  if (JSON.stringify(before.entries)!==JSON.stringify(readEntries())) throw Error('Tiến độ vừa thay đổi. Hãy xem trước lại.');
  function replace(entries:Record<string,string>) {
    for (const key of learnerStorage.keys().filter(k=>allowed.test(k))) learnerStorage.removeItem(key);
    for (const [key,value] of Object.entries(entries)) learnerStorage.setItem(key,value);
  }
  try { replace(next.entries); }
  catch {
    try { replace(before.entries); }
    catch { throw Error('Trình duyệt chặn khôi phục. Nhập lại tệp đã tải trước khi thay đổi.'); }
    throw Error('Không đủ bộ nhớ. Đã giữ lại dữ liệu cũ.');
  }
}

export function guestSnapshot() {
  const entries:Record<string,string>={};
  for(let i=0;i<localStorage.length;i++) {
    const key=localStorage.key(i);
    if(key && isProgressKey(key)) {
      const raw=localStorage.getItem(key);
      if(raw!==null)entries[key]=raw;
    }
  }
  return validateBackup({owner:null,version:2,exportedAt:new Date().toISOString(),entries},null);
}

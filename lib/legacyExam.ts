import type { ExamDetail } from './types';

// Adapt legacy JSON before validation or display. Keep source fields and review flags.
export function normalizeLegacyExam(input: unknown): unknown {
  if (!input || typeof input !== 'object') return input;
  const exam = input as Record<string, any>;
  if (!Array.isArray(exam.questions)) return input;
  const legacyKanji = ['n3-kanji-reading-50','n3-kanji-writing-46'].includes(exam.id);
  const settings = exam.settings;
  const modes = legacyKanji && settings && !settings.allowedModes ? [
    ...(settings.allowPracticeMode ? ['practice'] : []),
    ...(settings.allowExamMode ? ['exam'] : []),
  ] : undefined;
  return {
    ...exam,
    ...(legacyKanji && !exam.source ? {source:{
      fileName:exam.id + '.json', type:'legacy', reviewedByHuman:false,
      notes:'Dữ liệu Kanji cũ. Chưa có thông tin về tệp gốc.',
    }} : {}),
    ...(modes ? {settings:{...settings, allowedModes:modes}} : {}),
    questions:exam.questions.map(q=>{
      if (!q || typeof q !== 'object') return q;
      const e = q.explanation;
      const notes = q.review?.notes;
      return {
        ...q,
        difficulty:q.difficulty === 'medium' ? 3 : q.difficulty,
        review:Array.isArray(notes) && notes.every(n=>typeof n === 'string')
          ? {...q.review,notes:notes.join('\n')} : q.review,
        explanation:e && typeof e === 'object' ? {
          ...e,
          ...(e.readingEvidenceJa === null ? {readingEvidenceJa:undefined} : {}),
          ...(Array.isArray(e.vocabulary) ? {vocabulary:e.vocabulary.map((v:any) =>
            v?.reading && !v.hiragana ? {...v,hiragana:v.reading} : v)} : {}),
        } : e,
      };
    }),
  };
}

export function normalizeExam(exam: ExamDetail): ExamDetail {
  return normalizeLegacyExam(exam) as ExamDetail;
}

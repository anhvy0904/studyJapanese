import { lessonCardMeaning } from './cardGlossary';
import { hiragana, studyForms, type VocabBook } from './vocabulary';

type Examples = Record<string, { example: { ja: string; vi: string } }>;

// Called on the server. Ship just the examples for the current course.
export function withPractice(book: VocabBook, contexts: Examples): VocabBook {
  const provided = new Map(book.exercises.map(q => [q.entryId, q]));
  const entries = book.entries.map(e => {
    const context = contexts['ono:' + e.id] ?? contexts[e.word];
    const meaning = lessonCardMeaning(e.word, e.meaning);
    return { ...e, meaning, reading: hiragana(e.reading), practiceExample: context?.example };
  });
  const exercises = entries.map(e => {
    const original = provided.get(e.id);
    if (original && !original.id.startsWith('recall-')) return original;
    const sentence = e.practiceExample;
    const forms = studyForms(e.word);
    // Prefer the full form, so that a prefix or cue is never repeated in the gap.
    const answer = forms.filter(w => sentence?.ja.includes(w)).sort((a,b) => b.length - a.length)[0];
    if (!answer || !sentence) {
      if (original) return original;
      throw new Error('Missing practice context for ' + e.id);
    }
    const alternatives = e.word.split('・');
    const index = alternatives.indexOf(answer);
    const readings = e.reading.split('・');
    const acceptedAnswers = alternatives.length > 1
      ? [answer, readings[index] ?? readings[0]]
      : original?.acceptedAnswers ?? [...forms, ...studyForms(e.reading)];
    return {
      id: original?.id ?? 'context-' + e.id, entryId: e.id,
      prompt: sentence.ja.replaceAll(answer, '___') + '\n' + sentence.vi.replaceAll(answer, '…'),
      answer, acceptedAnswers,
      explanation: e.word + '（' + e.reading + '） · ' + e.meaning + '\n' + sentence.ja + '\n' + sentence.vi,
    };
  });
  return { ...book, entries, exercises };
}

export function lessonSlice(book:VocabBook, section:string) {
  const sections=book.sections.filter(s=>s.id===section);
  if (!sections.length) return null;
  const entries=book.entries.filter(e=>e.sectionId===section);
  const ids=new Set(entries.map(e=>e.id));
  const included=(item:{entryId:string})=>ids.has(item.entryId);
  return {
    ...book, sections, entries, chapters:undefined,
    quizzes:book.quizzes.filter(included),
    dictations:book.dictations.filter(included),
    exercises:book.exercises.filter(included),
    // Short lessons may need additional meanings to supply three distractors.
    alternatives:book.entries.slice(0,16).map(({word,meaning})=>({word,meaning})),
  };
}

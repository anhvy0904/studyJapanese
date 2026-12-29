// Server only. Index pages send search keys. Static routes send one lesson each.
import tango from '@/public/data/tango_n3.json';
import mimikara from '@/public/data/learning/mimikara-n3.json';
import ono from '@/public/data/learning/onomatopoeia/index.json';
import contexts from '@/public/data/flashcard-context.json';
import { fromTango, fromMimikara, type Course, type VocabBook } from './vocabulary';
import { onomatopoeiaBookSchema } from './onomatopoeia';
import { withPractice } from './lessonPractice';

const books = new Map<Course,VocabBook>();
export function courseBook(course:Course) {
  const cached=books.get(course);
  if (cached) return cached;
  const source=course==='tango' ? fromTango(tango) :
    course==='mimikara' ? fromMimikara(mimikara) : onomatopoeiaBookSchema.parse(ono);
  const book=withPractice(source,contexts);
  books.set(course,book);
  return book;
}
export function courseIndex(course:Course) {
  const {sections,chapters,entries,sourceName,sourceUrl}=courseBook(course);
  return {sections,chapters,sourceName,sourceUrl,entries:entries.map(({id,sectionId,word})=>({id,sectionId,word}))};
}

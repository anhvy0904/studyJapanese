import { courseBook } from '@/lib/courseBooks';
import { lessonSlice } from '@/lib/lessonPractice';
import type { Course } from '@/lib/vocabulary';

const courses:Course[]=['tango','mimikara','ono'];
export const dynamicParams=false;
export function generateStaticParams() {
  return courses.flatMap(course=>courseBook(course).sections.map(s=>({course,section:s.id})));
}
export function GET(_req:Request,{params}:{params:{course:Course;section:string}}) {
  const {course,section}=params;
  const lesson=courses.includes(course) && lessonSlice(courseBook(course),section);
  return lesson ? Response.json(lesson) : new Response(null,{status:404});
}

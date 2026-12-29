import { grammarLessons } from '@/lib/grammarContent';
import { lessonBank } from '@/lib/grammarChecks';

// Keep the directory light. Only fetch exercises for the lesson the learner opens.
export const dynamicParams = false;
export function generateStaticParams() {
  return grammarLessons.map(({ id }) => ({ lessonId: id }));
}
export function GET(_request: Request, { params }: { params: { lessonId: string } }) {
  const lesson = grammarLessons.find(l => l.id === params.lessonId);
  return lesson ? Response.json(lessonBank(lesson)) : new Response(null, { status: 404 });
}

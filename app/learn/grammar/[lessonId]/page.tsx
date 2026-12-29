import { notFound } from 'next/navigation';
import { grammarLessons } from '@/lib/grammarContent';
import { lessonBank } from '@/lib/grammarChecks';
import { GrammarReader } from '@/components/GrammarReader';

export function generateStaticParams() {
  return grammarLessons.map(({id})=>({lessonId:id}));
}
export default function Page({params}:{params:{lessonId:string}}) {
  const i=grammarLessons.findIndex(l=>l.id===params.lessonId);
  if(i<0) notFound();
  const lesson=grammarLessons[i];
  return <GrammarReader key={lesson.id} lesson={lesson} questions={lessonBank(lesson)} next={grammarLessons[i+1]?.id} />;
}

import Link from 'next/link';
import { base } from '@/lib/grammar';
import { grammarLessons } from '@/lib/grammarContent';
import { lessonBank } from '@/lib/grammarChecks';
import { GrammarQuiz } from '@/components/GrammarQuiz';

export default function Review({searchParams}:{searchParams:{ids?:string}}){
  const ids=typeof searchParams.ids==='string'?Array.from(new Set(searchParams.ids.split(','))).slice(0,30):[];
  const bank=grammarLessons.flatMap(lessonBank);
  const questions=ids.flatMap(id=>bank.filter(q=>q.id===id));
  return <div className="study-page !max-w-3xl space-y-4">
    <Link className="study-back" href={base}>← Ngữ pháp Try N3</Link>
    <h1>Tổng ôn ngữ pháp</h1>
    <p>{questions.length} câu · Lượt này chỉ cập nhật từng câu và lịch ôn.</p>
    <GrammarQuiz id="review" title="Tổng ôn ngữ pháp" questions={questions} mixed={'ids='+questions.map(q=>q.id).join(',')}/>
  </div>;
}

import { grammarLessons } from '@/lib/grammarContent';
import { indexOfLessons } from '@/lib/grammar';
import { GrammarDirectory } from '@/components/GrammarDirectory';

export const metadata = { title: 'Ngữ pháp N3 | Học cùng VuyAnh' };
export default function Page() {
  return <GrammarDirectory lessons={indexOfLessons(grammarLessons)} />;
}

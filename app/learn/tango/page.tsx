import OnomatopoeiaStudy from '@/components/OnomatopoeiaStudy';
import { courseIndex } from '@/lib/courseBooks';

export const metadata = { title: 'Tango N3 | Học cùng VuyAnh' };
export default function TangoPage() {
  return <OnomatopoeiaStudy course="tango" data={courseIndex('tango')} />;
}

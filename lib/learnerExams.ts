import type { ExamAttempt, ExamDetail } from './types';
import { reviewExam } from './examCorrections';
import { editionPath, attemptPath, editionRevision } from './examEditions';

export function readLearnerExam(data: ExamDetail, path: string) {
  if (path.startsWith('/data/editions/')) {
    if (path !== editionPath(data.id) || data.gradingRevision !== editionRevision ||
        data.status !== 'published' || data.source.type !== 'practice_edition') {
      throw new Error('Sai phiên bản đề luyện');
    }
    return data;
  }
  return reviewExam(data);
}

async function load(path: string): Promise<ExamDetail> {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) throw new Error('Không thể tải đề thi');
  return readLearnerExam(await response.json(), path);
}

export function loadExam(id: string, attempt?: ExamAttempt | null) {
  return load(editionPath(id, attempt));
}

export async function loadAttemptExams(attempts: ExamAttempt[]) {
  const exams: Record<string, ExamDetail> = {};
  const paths = new Set(attempts.map(attemptPath));
  await Promise.all(Array.from(paths, async path => {
    const exam = await load(path).catch(() => null);
    if (exam) exams[path] = exam;
  }));
  return exams;
}

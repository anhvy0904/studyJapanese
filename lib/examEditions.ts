import type { ExamAttempt, ExamIndexItem } from './types';

export const editionIds = ['n3-2021-12', 'n3-2025-07', 'n3-2025-12'];
export const editionRevision = 'r1';
export const editionDescription = 'Đề luyện có chấm điểm. Codex (AI) đã đối chiếu đáp án và lời giải với hai nguồn cộng đồng. Điểm quy đổi chỉ dùng để luyện tập.';

// An attempt without the revision predates publication. Keep its original
// question order, ungraded status and selected options on every screen.
export function editionPath(id: string, attempt?: ExamAttempt | null) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('ID đề không hợp lệ');
  if (editionIds.includes(id) && (!attempt || attempt.gradingRevision === editionRevision)) {
    return '/data/editions/' + id + '-' + editionRevision + '.json';
  }
  return '/data/exams/' + id + '.json';
}

export function learnerIndex(item: ExamIndexItem): ExamIndexItem {
  if (!editionIds.includes(item.id)) return item;
  return { ...item, status: 'published', description: editionDescription, hasUnverifiedAnswers: false,
    lastUpdated: '2026-12-30',
    stats: item.stats && { ...item.stats, verifiedQuestions: item.questionCount } };
}

export function attemptPath(attempt: ExamAttempt) {
  return editionPath(attempt.examId, attempt);
}

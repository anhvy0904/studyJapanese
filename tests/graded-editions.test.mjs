import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadLocalModule } from '../scripts/project-module.mjs';
import { referenceKeys } from '../scripts/draft-keys.mjs';

const { editionPath, attemptPath, learnerIndex } = loadLocalModule('examEditions');
const { readLearnerExam } = loadLocalModule('learnerExams');
const { scoreAttempt } = loadLocalModule('scoring');
const { examDetailSchema } = loadLocalModule('validation');
const read = path => JSON.parse(readFileSync('public' + path, 'utf8'));

for (const [id, refs] of Object.entries(referenceKeys)) {
  test(id + ' · all 292 selections, explanations and reading citations', () => {
    const path = editionPath(id);
    const exam = readLearnerExam(read(path), path);
    const attempt = { examId: id, gradingRevision: exam.gradingRevision, answers: {}, mode: 'exam' };
    assert.equal(attemptPath(attempt), path);
    assert.equal(exam.questions.length, 73);
    assert.equal(exam.source.reviewedByHuman, false);
    assert.equal(exam.source.originalType, 'pdf');
    assert.equal(exam.questions.filter(q => q.section === 'reading').length, 16);
    for (const [index, q] of exam.questions.entries()) {
      assert.equal(q.correctOptionId, refs.astra[index]);
      if (q.section === 'reading') {
        const text = exam.passages.find(p => p.id === q.passageId).text;
        for (const line of q.explanation.readingEvidenceJa.split('\n')) assert.ok(line && text.includes(line));
      }
      for (const o of q.options) {
        assert.ok(q.explanation.optionReasonsVi[o.id]?.trim());
        const score = scoreAttempt(exam, { ...attempt, answers: { [q.id]: o.id } });
        assert.equal(score.correctCount, Number(o.id === refs.astra[index]), q.id);
        assert.equal(score.incorrectCount, Number(o.id !== refs.astra[index]), q.id);
        assert.equal(score.skippedCount, 72);
      }
      attempt.answers[q.id] = refs.astra[index];
    }
    const all = scoreAttempt(exam, attempt);
    assert.equal(all.gradedCount, 73);
    assert.equal(all.correctCount, 73);
    assert.equal(all.hasUnverifiedAnswers, false);
    assert.equal(all.jlptScore.totalScaledScore, 120);
    assert.equal(all.jlptScore.isOverallPassed, true);
    assert.equal(scoreAttempt(exam, { ...attempt, answers: {} }).jlptScore.isOverallPassed, false);
  });
  test(id + ' · retain old attempts and require human signoff for the original PDF', () => {
    const old = { examId: id, mode: 'practice', answers: { [id + '-q001']: '1' } };
    const path = attemptPath(old);
    assert.notEqual(path, editionPath(id));
    const archived = readLearnerExam(read(path), path);
    assert.equal(archived.status, 'draft');
    assert.equal(scoreAttempt(archived, old).gradedCount, 0);
    assert.throws(() => readLearnerExam(read(path), editionPath(id)));
    const edition = read(editionPath(id));
    assert.equal(examDetailSchema.safeParse({ ...edition, source: { ...edition.source, type: 'pdf' } }).success, false);
  });
}
test('Student catalog lists all scored editions without changing the source index', () => {
  const original = read('/data/exams/index.json');
  const list = original.map(learnerIndex);
  assert.equal(list.filter(item => item.status === 'published').length, 9);
  assert.equal(list.reduce((sum, item) => sum + item.stats.verifiedQuestions, 0), 611);
  assert.equal(original.filter(item => item.status === 'draft').length, 3);
});

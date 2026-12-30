// Produce a local reviewer workbook from the exact data used for practice.
// No network, account, attempt or deployment data is read.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadLocalModule } from './project-module.mjs';
import { referenceKeys } from './draft-keys.mjs';

const { reviewExam } = loadLocalModule('examCorrections');
const { examDetailSchema } = loadLocalModule('validation');
const out = '.jlpt-data/doi-chieu-07';
const rows = [[
  'Đối chiếu', 'Bộ đề', 'Câu', 'Trang gốc', 'Mã đoạn', 'Đáp án cũ', 'astraJLPT', 'Gokakuya',
  'Đề xuất', 'Bản dịch', 'Lý do 1', 'Lý do 2', 'Lý do 3', 'Lý do 4',
  'Ghi chú', 'Nguồn câu', 'Nguồn đối chiếu', 'Người kiểm tra', 'Duyệt xuất bản',
]];
mkdirSync(out, {recursive:true});
for (const [id, ref] of Object.entries(referenceKeys)) {
  const raw = JSON.parse(readFileSync('public/data/exams/' + id + '.json', 'utf8'));
  const e = examDetailSchema.parse(reviewExam(raw));
  assert.equal(e.status, 'draft');
  assert.equal(e.questions.length, 73);
  const [, second] = e.source.answerKeySource.split(' · ');
  for (const [i, q] of e.questions.entries()) {
    const prev = raw.questions[i];
    const { optionReasonsVi, translationVi } = q.explanation;
    const notes = q.review.notes.split('\n');
    const source = notes.pop();
    const reasons = q.options.map(o => optionReasonsVi[o.id]);
    assert.equal(q.correctOptionId, ref.astra[i], q.id);
    if (q.id !== 'n3-2025-12-q010') assert.equal(q.correctOptionId, ref.gokakuya[i], q.id);
    assert.ok(reasons.length === 4 && reasons.every(r => r.trim()) && new Set(reasons).size === 4);
    assert.ok(translationVi && !translationVi.includes('Chưa có bản dịch'));
    assert.ok(source.includes('#') && second.startsWith('https://gokakuya.com/'));
    const info = notes.slice(1);
    if (q.questionImagePath && q.questionImagePath !== prev.questionImagePath) info.push('Chuyển ảnh sang trang ' + q.sourcePage + '.');
    rows.push(['[x]', id, q.number, q.sourcePage, q.passageId ?? '', prev.correctOptionId ?? 'Thiếu',
      ref.astra[i], ref.gokakuya[i], q.correctOptionId, translationVi, ...reasons, info.join(' '),
      source, second, 'Codex (AI)', q.review.status === 'verified' ? 'Đã xác nhận' : 'Chờ người duyệt']);
  }
  writeFileSync(out + '/' + id + '.json', JSON.stringify(e, null, 2) + '\n');
}
assert.equal(rows.length, 220);
const quote = value => '"' + String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
writeFileSync(out + '/doi-chieu-219.csv', '\ufeff' + rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n');
console.log('Đã đối chiếu 219 câu, 876 lý do và 219 bản dịch. Bảng chi tiết tại', out + '/doi-chieu-219.csv');

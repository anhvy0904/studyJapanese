import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { referenceKeys } from '../scripts/draft-keys.mjs';
import { loadLocalModule } from '../scripts/project-module.mjs';

const { reviewExam } = loadLocalModule('examCorrections');
const { examDetailSchema } = loadLocalModule('validation');
const { canGrade } = loadLocalModule('scoring');
const read = id => JSON.parse(readFileSync('public/data/exams/' + id + '.json', 'utf8'));

const starOrders = {
  'n3-2021-12': ['1432','3412','4132','2341','4132'],
  'n3-2025-07': ['1342','3421','4213','2431','3241'],
  'n3-2025-12': ['1432','3214','2143','4123','4231'],
};
for (const [id, {astra: expected, gokakuya}] of Object.entries(referenceKeys)) {
  test(id + ' · 73 answer keys, reasons, Japanese targets, images and draft guard', () => {
    const raw = read(id);
    const original = structuredClone(raw);
    const e = reviewExam(raw);
    assert.deepEqual(raw, original);
    assert.deepEqual(reviewExam(e), e);
    assert.equal(e.status, 'draft');
    assert.equal(e.source.reviewedByHuman, false);
    assert.ok(!e.source.reviewer);
    assert.match(e.source.answerKeySource, /astrajlpt.*gokakuya/);
    assert.equal(e.questions.length, 73);
    assert.equal(e.passages.length, id === 'n3-2021-12' ? 10 : 9);
    const saved = examDetailSchema.parse(e);
    assert.deepEqual(reviewExam(saved), saved);
    assert.equal(examDetailSchema.safeParse({...e,status:'published'}).success, false);
    for (const p of e.passages) {
      assert.equal(p.reviewStatus, 'needs_review');
      assert.doesNotMatch(p.text, /判読不可|原本PDF|復元できません|あっての可能性/);
      for (const mark of p.highlights || []) assert.ok(p.text.includes(mark));
      for (const url of [p.imagePath, ...p.additionalImagePaths || []].filter(Boolean)) assert.ok(existsSync('public'+url));
    }
    for (const [i,q] of e.questions.entries()) {
      assert.equal(q.number, i+1);
      assert.equal(q.id, original.questions[i].id);
      assert.equal(q.review.status, 'needs_review');
      assert.equal(canGrade(q), false);
      assert.match(q.review.notes, /Codex.*[\s\S]*#(reading|vocab)-q\d{3}/);
      assert.equal(q.correctOptionId, expected[i], q.id);
      if (q.id === 'n3-2025-12-q010') assert.equal(gokakuya[i], '3');
      else assert.equal(q.correctOptionId, gokakuya[i], q.id);
      assert.ok(q.options.some(o => o.id === q.correctOptionId));
      assert.equal(new Set(q.options.map(o=>o.text.trim())).size, 4);
      const f = q.explanation;
      assert.equal(f.correctReasonVi, f.optionReasonsVi[q.correctOptionId], q.id);
      assert.equal(new Set(Object.values(f.optionReasonsVi)).size, 4);
      assert.ok(f.translationVi.trim().length > 8);
      assert.doesNotMatch(f.translationVi, /Chưa có bản dịch/);
      for (const o of q.options) {
        assert.doesNotMatch(o.text, /判読不可|^[①②③④]$/);
        assert.ok(f.optionReasonsVi[o.id]?.length > 6, q.id);
        assert.doesNotMatch(f.optionReasonsVi[o.id],/cần kiểm duyệt chi tiết|Không được đề xuất|Chưa có đáp án/);
      }
      if (q.number <= 14 || (q.number >= 26 && q.number <= 30)) {
        const marked = q.questionText.match(/__([^_]+)__/);
        assert.ok(marked, q.id);
        if (q.number <= 14) assert.equal(marked[1], raw.questions[i].targetText);
      }
      if (q.number >= 31 && q.number <= 35) {
        for (const o of q.options) assert.ok(o.highlight && o.text.includes(o.highlight), q.id + '-' + o.id);
      }
      if (q.number >= 49 && q.number <= 53) {
        const order = starOrders[id][q.number - 49];
        assert.match(q.questionText,/＿＿\s*＿＿\s*★\s*＿＿/);
        assert.equal(q.correctOptionId, order[2]);
        assert.ok(f.correctReasonVi.startsWith([...order].map(n=>q.options[+n-1].text).join(' → ')));
      }
      if (q.questionImagePath) {
        assert.ok(existsSync('public' + q.questionImagePath));
        assert.ok(q.questionImagePath.endsWith('source-page-'+String(q.sourcePage).padStart(2,'0')+'.webp'));
      } else assert.ok(['n3-2025-07-q072','n3-2025-12-q059'].includes(q.id));
      if (q.passageId) {
        const p = e.passages.find(x => x.id === q.passageId);
        assert.ok(p, q.id);
        if (q.number >= 54 && q.number <= 57) assert.ok(p.text.includes('（'+(q.number-35)+'）'));
        if (f.readingEvidenceJa) assert.ok(p.text.includes(f.readingEvidenceJa));
      }
    }
  });
}

test('repaired forms retain evidence and the order of alternatives', () => {
  const winter = reviewExam(read('n3-2021-12'));
  assert.match(winter.passages.find(p => p.id === 'p010').text, /大山町図書館.*月曜[\s\S]*4月12日[\s\S]*三日前/);
  const july = reviewExam(read('n3-2025-07'));
  assert.deepEqual(july.questions[2].options.map(o=>o.text), ['ちめい','ちめん','じめい','じめん']);
  assert.ok(july.questions[2].tags.includes('revised_scan'));
  assert.equal(july.questions[2].explanation.vocabulary.find(v => v.word === '地面').hiragana,'じめん');
  assert.equal(july.questions[55].options[3].text, 'あの');
  assert.match(july.questions[71].questionText, /木曜日/);
  assert.match(july.questions[71].options[1].text, /150円.*妹.*無料/);
  assert.match(july.passages.find(p=>p.id==='j009').text,/卓球室.*150円[\s\S]*木曜日.*無料/);
  const dec = reviewExam(read('n3-2025-12'));
  assert.match(dec.questions[9].questionText, /__ず__/);
  assert.equal(dec.questions[9].options[1].text, '図');
  assert.match(dec.questions[58].options[3].text, /年会費.*飲み物/);
  assert.match(dec.passages.find(p=>p.id==='d003').text, /申し込みは要りません[\s\S]*2,000円.*参加費はかかりません/);
});

test('never overwrite a newer editor decision', () => {
  const e = read('n3-2025-07');
  e.questions[2].editedContent = true;
  e.questions[2].questionText = '編集後';
  const after = reviewExam(e);
  assert.equal(after.questions[2].questionText,'編集後');
  assert.equal(after.questions[2].correctOptionId,'3');
});

// Produce learner editions separately from the PDF import and the admin workflow.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadLocalModule } from './project-module.mjs';
import { referenceKeys } from './draft-keys.mjs';

const { reviewExam } = loadLocalModule('examCorrections');
const { examDetailSchema } = loadLocalModule('validation');
const { editionPath, editionRevision, editionDescription } = loadLocalModule('examEditions');

// Select the supporting lines from the actual learner text, including tables.
// One entry per reading question, 58–73. Stop if a passage changes.
const evidence = {
  'n3-2021-12': [
    '大会当日の午前7時', '歩きながら', 'その他の製品', 'と断られて',
    '骨折し', '若い人たちと', '生きる力',
    '安くなって', 'まず、必要|同じような物|しまう場所がある', '安いからといって',
    'クラス会の席|学生時代の思い出', '最後にお会い|あれから', '大学をおやめ|奥様との', '川上君|写真をお送り',
    '深川町図書館 |閉館中', '大山町図書館 |4月12日|親子で|三日前',
  ],
  'n3-2025-07': [
    'もう一度|今週中', '予約した本|特別窓口でも可能', '洗濯をして', '最も悪かった',
    '姿勢は逆', '姿勢は逆|妹はいつも', 'うそである',
    '字が読める', '近くにいるカラス|危険を感じ', '不思議に思って',
    'ほとんどなく', '減り続けて|動きが広がって', 'おいしさや|両親も同じ', '缶詰|どういうもの',
    '施設 |卓球室 |火・木曜日', '曜日 |火 |木 |金 ',
  ],
  'n3-2025-12': [
    '皮を煮て', '飲み物は|年会費', '全部予約|ベッド付き', '深くなる|エネルギーで',
    '必要な物', '紹介してくれました|やめてしまいました', '夫と一緒に|大切な時間',
    '別々の建物', '町の日常', '分散して|良い影響|町の日常',
    '娘が喜ぶなら', '子供たちに向けて', '私が子供のころ|今の子供たち', '次は座ってね',
    '読書席A（|利用可能時間', '読書席B（|学習席（|貸し出しカード',
  ],
};

// Digest of the complete edition, including the question order, translations,
// distractor explanations and supporting passages. Re-review before changing.
const reviewed = {
  'n3-2021-12': '7523c094541893caed34c6d86a3a029bd52596495fd94d28e7cc03b86fc14781',
  'n3-2025-07': '44138f08c36522d0e9f0bf9b7d1c700455483d50be803b70da54b2006cd58d6f',
  'n3-2025-12': '36a5109ec79f617b28ae33df121b346fd951b6be69795dc4224d654aed1b1954',
};
function citation(exam, q) {
  const passage = exam.passages.find(p => p.id === q.passageId);
  const lines = passage.text.split(/(?<=。)|\n/).map(line => line.trim());
  return evidence[exam.id][q.number - 58].split('|').map(fragment => {
    const selected = lines.filter(line => line.includes(fragment));
    assert.equal(selected.length, 1, q.id + ' · ' + fragment);
    return selected[0];
  }).join('\n');
}

for (const [id, refs] of Object.entries(referenceKeys)) {
  const original = JSON.parse(readFileSync('public/data/exams/' + id + '.json', 'utf8'));
  const draft = reviewExam(original);
  assert.equal(draft.status, 'draft');
  assert.equal(draft.id, id);
  assert.equal(draft.questions.length, 73);
  assert.ok(draft.source.answerKeySource?.includes('gokakuya.com'));
  const edition = examDetailSchema.parse({
    ...draft, status: 'published', description: editionDescription,
    gradingRevision: editionRevision,
    source: { ...draft.source, type: 'practice_edition', originalType: draft.source.type,
      reviewedByHuman: false, reviewer: 'Codex (AI)', notes: editionDescription },
    passages: draft.passages.map(p => ({ ...p, reviewStatus: 'verified' })),
    questions: draft.questions.map((q, i) => {
      const key = q.correctOptionId;
      assert.equal(key, refs.astra[i], q.id);
      if (key !== refs.gokakuya[i]) {
        assert.equal(q.id, 'n3-2025-12-q010');
        assert.ok(q.questionText.includes('__ず__') && q.options[Number(key)-1].text === '図');
      }
      const a = q.explanation;
      assert.ok(a.translationVi.trim() && a.correctReasonVi === a.optionReasonsVi[key], q.id);
      assert.equal(new Set(q.options.map(o => a.optionReasonsVi[o.id].trim())).size, 4, q.id);
      assert.equal(new Set(q.options.map(o => o.text.trim())).size, 4, q.id);
      const explanation = q.section === 'reading' ? { ...a, readingEvidenceJa: citation(draft, q) } : a;
      return { ...q, explanation, review: { status: 'verified',
        notes: q.review.notes.replace('Đối chiếu bản nháp, chờ người duyệt.', 'Đã đối chiếu cho bản luyện tập (AI).') } };
    }),
  });
  const hash = createHash('sha256').update(JSON.stringify(edition)).digest('hex');
  assert.equal(hash, reviewed[id], id + ' · Cần đối chiếu lại bản luyện trước khi phát hành');
  mkdirSync('public/data/editions', { recursive: true });
  writeFileSync('public' + editionPath(id), JSON.stringify(edition));
  console.log(id, '73/73 · 292 lời giải · 16 dẫn chứng');
}

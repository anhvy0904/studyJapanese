import type { ExamDetail, ExamQuestion, ExamPassage } from '../types';
import { targets } from '@/lib/draftReview/targets';
import type { ReviewRow } from '@/lib/draftReview/types';
import winter21 from '@/lib/draftReview/n3-2021-12';
import summer25 from '@/lib/draftReview/n3-2025-07';
import winter25 from '@/lib/draftReview/n3-2025-12';

const sets: Record<string, { paper: string; rows: ReviewRow[] }> = {
  'n3-2021-12': { paper: 'N3_12_2021', rows: winter21 },
  'n3-2025-07': { paper: 'N3_07_2025', rows: summer25 },
  'n3-2025-12': { paper: 'N3_12_2025', rows: winter25 },
};

// Use the contextual sense on the card, including the inflected form in the scan.
const meanings: Record<string, string> = {
  生えた: 'đã mọc', 恋しく: 'nhớ nhung', 涙: 'nước mắt', 地面: 'mặt đất',
  呼吸: 'hơi thở, hô hấp', 身長: 'chiều cao cơ thể', 困って: 'gặp khó khăn', 薬局: 'hiệu thuốc',
  西洋: 'phương Tây', 苦しい: 'khó khăn, vất vả', 他人: 'người khác', 腹痛: 'đau bụng',
  終点: 'điểm cuối tuyến, ga cuối', 泣いて: 'khóc', 帯: 'đai thắt kimono',
};

// Preserve the archived imports. Text takes precedence over the damaged scans.
// These are editorial suggestions. Only a human can sign the publication review.
const corrections: Record<string, { text?: string; choices?: Record<string, string>; note: string }> = {
  'n3-2021-12-q053': { note: 'Đổi 4 thành 3. Thứ tự 4 → 1 → 3 → 2.' },
  'n3-2021-12-q064': { choices: { 1: '自分は生きる価値のある人間だと気づかせてくれる。' }, note: 'Ảnh trang 10 ghi 値段. Hai nguồn đối chiếu dùng 価値, phù hợp với ý nghĩa giá trị của cuộc sống.' },
  'n3-2021-12-q073': { note: 'Lịch nghỉ ở tài liệu A, cách đăng ký ở B. Đọc cả hai.' },
  'n3-2025-07-q003': {
    choices: { 3: 'じめい', 4: 'じめん' },
    note: 'Ảnh trang 1 in trùng じめん. Khôi phục thứ tự 3 và 4 theo cả hai nguồn. Đáp án chuyển từ 3 sang 4.',
  },
  'n3-2025-07-q010': { text: '物が燃えるときに、けむりが出ます。', note: 'Sửa 胸 thành 物 theo hai bản đối chiếu.' },
  'n3-2025-07-q034': { choices: { 2: '机にぶつけて、パソコンの皮に傷がついてしまった。' }, note: 'Khôi phục động từ va vào bàn ở lựa chọn 2.' },
  'n3-2025-07-q039': { choices: { 3: '必ずしも' }, note: 'Thay 実は để tránh hai cách trả lời tự nhiên.' },
  'n3-2025-07-q046': { choices: { 4: '参加できております' }, note: 'Khôi phục lựa chọn 4, tránh hai cách mời đều hợp lệ.' },
  'n3-2025-07-q056': { note: 'Đổi 1 thành 4. Người kể nhớ lại chuyến đi của chính mình.' },
  'n3-2025-07-q072': {
    choices: { 1: '二人とも無料', 2: '石田さん 150円・妹 無料', 3: '石田さん 150円・妹 100円', 4: '石田さん 190円・妹 130円' },
    note: 'Ảnh 24 thiếu số tiền. Dùng bản thứ Năm, bảng giá trang 25 và thứ tự ở câu đọc 37 của astraJLPT.',
  },
  'n3-2025-12-q009': { choices: { 4: '迎り' }, note: 'Sửa ký tự nhầm ở phương án nhiễu theo ảnh trang 3.' },
  'n3-2025-12-q010': { note: 'Trang 3 và astraJLPT hỏi ず nên chọn 2. Gokakuya hỏi ひょう nên chọn 3 trong dị bản đó.' },
  'n3-2025-12-q024': { choices: { 1: '満足な' }, note: 'Khôi phục lựa chọn 1 theo ảnh trang 4.' },
  'n3-2025-12-q058': { text: 'やってみようと思ったとあるが、何をしようと思ったのか。', note: 'Khôi phục đầy đủ phần gạch chân.' },
  'n3-2025-12-q059': {
    text: 'ピクニック当日に入会を希望する人に必要な準備はどれか。',
    choices: {
      1: '事前にメールで申し込み、年会費と飲み物を用意する。',
      2: '年会費に加え、菓子と飲み物を用意する。',
      3: '年会費と参加費の両方を払い、飲み物を持参する。',
      4: '年会費を払い、飲み物を持参する。',
    },
    note: 'Trang 16 mất chữ. Biên soạn lại thông báo và bốn lựa chọn theo câu đọc 24, giữ thứ tự và điều kiện gốc.',
  },
};

function passageText(p: ExamPassage, exam: ExamDetail): string {
  switch (p.id) {
    case 'p010': {
      // The closing day used in q073 is only stated on sheet A.
      const timetable = exam.passages.find(a => a.id === 'p009')!.text.split('借り方')[0].trim();
      return '【資料A】\n' + timetable + '\n\n【資料B】\n' + p.text;
    }
    case 'j005': return p.text.replace('あっての可能性', 'あった可能性');
    case 'j006': return p.text.replace('宿題を終わって', '宿題をやって')
      .replace('もう一つ例', 'もう一つ①例').replace('妹もしかられた', '②妹もしかられた');
    case 'j007': return p.text.replace('カラスはそこを通って', 'まず、そこを通って');
    case 'd003': return [
      '国際交流クラブ　春のピクニック',
      '4月20日（土）14時から16時まで　花森公園・北広場',
      '留学生も日本人学生も、会員でなくても参加できます。参加の申し込みは要りません。質問があればメールでお問い合わせください。',
      'お菓子はクラブで用意します。飲み物は各自でお持ちください。',
      '当日の参加費は300円です。会員は無料です。当日、年会費2,000円を払って入会する方も、参加費はかかりません。',
    ].join('\n');
    default: return p.text;
  }
}

function annotatePassage(p: ExamPassage, exam: ExamDetail): ExamPassage {
  const text = passageText(p, exam);
  const highlights = exam.questions.filter(q => q.section === 'reading' && q.passageId === p.id)
    .map(q => p.id === 'j006' && q.number === 62 ? '①例' : targets[exam.id][q.number]).filter(t => t && text.includes(t));
  if (p.id === 'p010') return { ...p, text, title: 'あおい市立図書館（資料A・B）',
    additionalImagePaths: [exam.passages.find(a => a.id === 'p009')!.imagePath!] };
  if (p.id === 'p009') return { ...p, title: 'あおい市立図書館のご利用案内（資料A）', text: text.replace('三つの図書館のどちらでも', '三つの図書館のどこでも') };
  if (p.id === 'd003') return { ...p, text, imagePath: undefined };
  if (p.id === 'j009') return { ...p, text, imagePath: p.additionalImagePaths?.[0], additionalImagePaths: [] };
  return { ...p, text, highlights };
}

function explain(q: ExamQuestion, row: ReviewRow) {
  if (row.length === 6) {
    return { translation: row[5], reason: row[Number(row[0])], options: { '1': row[1], '2': row[2], '3': row[3], '4': row[4] } };
  }
  const [, order, why] = row;
  const sequence = order.split('').map(id => q.options.find(o => o.id === id)!.text);
  const reason = sequence.join(' → ') + '. ' + why;
  const options = Object.fromEntries(order.split('').map((id, i) => [id, i === 2 ? reason :
    sequence[i] + ' ở ô ' + (i + 1) + (i === 0 ? ', trước ' + sequence[1] : ', sau ' + sequence[i - 1]) + '.']));
  return { reason, options, translation: row[3] };
}

function annotate(q: ExamQuestion, exam: ExamDetail, row: ReviewRow, url: string): ExamQuestion {
  const n = q.number;
  const patch = corrections[q.id];
  const target = targets[exam.id][n];
  const text = patch?.text ?? q.questionText;
  // In 問題5 the underline belongs to the inflected form inside each choice.
  const options = q.options.map(o => {
    const choice = patch?.choices?.[o.id] ?? o.text;
    if (q.subtype !== 'usage') return { ...o, text: choice };
    const inflections: Record<string, string[]> = {
      '追い抜く': ['追い抜いた'], 'だるい': ['だるく'], 'にぎる': ['にぎった', 'にぎって'],
    };
    const highlight = [text, ...(inflections[text] ?? [])].find(t => choice.includes(t));
    return { ...o, text: choice, highlight };
  });
  const tags = (q.tags ?? []).filter(t => t !== 'requires_image_asset');
  if (['n3-2021-12-q064', 'n3-2025-07-q003', 'n3-2025-07-q010', 'n3-2025-07-q034', 'n3-2025-07-q046'].includes(q.id)) {
    tags.push('revised_scan');
  }
  const feedback = explain(q, row);
  const vocabulary = [...(q.explanation.vocabulary ?? [])];
  if (q.subtype === 'kanji_reading' && meanings[target] && !vocabulary.some(v => v.word === target)) {
    vocabulary.push({ word: target, hiragana: options[Number(row[0]) - 1].text, meaningVi: meanings[target] });
  }
  const sectionEnd = exam.id === 'n3-2025-12' ? 57 : 35;
  const anchor = n <= sectionEnd ? 'vocab-q' + String(n).padStart(3, '0') : 'reading-q' + String(n - sectionEnd).padStart(3, '0');
  const damaged = ['n3-2025-07-q072', 'n3-2025-12-q059'].includes(q.id);
  return {
    ...q,
    questionText: target ? text.replace(target, '__' + target + '__') : text,
    questionImagePath: damaged ? undefined : '/data/exams/assets/' + exam.id + '/source-page-' + String(q.sourcePage).padStart(2, '0') + '.webp',
    tags, options,
    correctOptionId: row[0],
    explanation: { ...q.explanation, vocabulary, correctReasonVi: feedback.reason, summaryVi: feedback.reason,
      optionReasonsVi: feedback.options, translationVi: feedback.translation, readingEvidenceJa: n > 57 ? target : undefined },
    review: { ...q.review, notes: ['Codex · Đối chiếu bản nháp, chờ người duyệt.', patch?.note, url + '#' + anchor].filter(Boolean).join('\n') },
  };
}

export function reviewDraft(exam: ExamDetail): ExamDetail {
  const set = sets[exam.id];
  // Only replay on the untouched legacy import. Never replace later editor decisions.
  if (exam.status !== 'draft' || !set || exam.source.reviewedByHuman || exam.source.answerKeySource ||
      exam.passages.length !== (exam.id === 'n3-2021-12' ? 10 : 9) || exam.passages.some(p => p.reviewStatus) ||
      (exam.id === 'n3-2021-12' && !exam.passages.some(p => p.id === 'p009' && p.imagePath)) ||
      exam.questions.length !== set.rows.length || exam.questions.some((q, i) =>
        q.editedContent || q.review.status !== 'needs_review' || q.number !== i + 1 ||
        q.id !== exam.id + '-q' + String(i + 1).padStart(3, '0') ||
        !q.review.notes?.startsWith('Chưa có đáp án gốc') || q.options.map(o => o.id).join('') !== '1234')) return exam;
  const paper = 'https://astrajlpt.github.io/astraJLPT-Editorial/papers/' + set.paper + '.html';
  const language = exam.id === 'n3-2021-12' ? 'en' : 'ja';
  const answers = 'https://gokakuya.com/' + language + '/exams/' + exam.id + '/answers';
  return { ...exam, source: { ...exam.source,
    notes: 'Codex đã đối chiếu bản nhập với hai nguồn tham khảo cộng đồng. Chờ người duyệt xác nhận.',
    answerKeySource: paper + ' · ' + answers },
    passages: exam.passages.map(p => ({ ...annotatePassage(p, exam), reviewStatus: 'needs_review' })),
    questions: exam.questions.map((q, i) => annotate(q, exam, set.rows[i], paper)),
  };
}

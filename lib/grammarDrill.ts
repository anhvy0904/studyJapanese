import { prefix } from './grammar';

export const drillTypes = {
  dien_khuyet: 'Điền khuyết',
  hieu_ngu_canh: 'Hiểu ngữ cảnh',
  chon_cau: 'Chọn câu',
  cach_dung: 'Cách dùng',
  cung_chuc_nang: 'Cùng chức năng',
  doi_chieu: 'Đối chiếu',
  ghep_nghia: 'Ghép nghĩa',
  tim_loi: 'Tìm lỗi',
  ghep_bon_cau: 'Ghép bốn câu',
};
export const letters = ['A', 'B', 'C', 'D'] as const;
export type Letter = typeof letters[number];
export type DrillQuestion = {
  id: string;
  type: keyof typeof drillTypes;
  question: string;
  options: Record<Letter, string>;
  answer: Letter;
  explanations: Record<Letter, string>;
  solution_ja: string;
  note_vi: string;
  translation_vi?: string;
};
export type DrillBank = { lesson: string; point: string; pattern: string; questions: DrillQuestion[] };
export const drillSize = 20;
export const drillTarget = (point:string) => point+'-drill';
export const drillSession = (lesson:string,point:string) => prefix+lesson+':quiz:'+drillTarget(point);
export const drillFile = (point:string) => '/data/grammar-practice/'+point+'.json';

const text = (v:unknown) => typeof v === 'string' && !!v.trim();
const isLetter = (v:unknown):v is Letter => letters.some(l=>l===v);
export function validDrill(value:unknown, lesson:string, point:string, pattern:string): value is DrillBank {
  const bank=value as DrillBank;
  return !!bank && bank.lesson===lesson && bank.point===point && bank.pattern===pattern &&
    Array.isArray(bank.questions) && bank.questions.length===drillSize &&
    bank.questions.every(q=>q && text(q.id) && text(q.question) && text(q.note_vi) && text(q.solution_ja) &&
      (q.translation_vi===undefined || text(q.translation_vi)) && isLetter(q.answer) &&
      Object.prototype.hasOwnProperty.call(drillTypes,q.type) &&
      letters.every(l=>text(q.options?.[l]) && text(q.explanations?.[l])) &&
      new Set(letters.map(l=>q.options[l].trim())).size===letters.length) &&
    new Set(bank.questions.map(q=>q.id)).size===drillSize;
}

// Keep only choices and positions in the learner's backup, never a copy of the questions.
export type DrillRun = { order:number[]; at:number; answers:Letter[]; selected:Letter|null };
export function startDrill(order=Array.from({length:drillSize},(_,i)=>i)):DrillRun {
  return {order,at:0,answers:[],selected:null};
}
export function validRun(value:unknown):value is DrillRun {
  const r=value as DrillRun;
  return !!r && Array.isArray(r.order) && r.order.length>0 && r.order.length<=drillSize &&
    new Set(r.order).size===r.order.length && r.order.every(i=>Number.isInteger(i)&&i>=0&&i<drillSize) &&
    Number.isInteger(r.at) && r.at>=0 && r.at<=r.order.length &&
    Array.isArray(r.answers) && r.answers.every(isLetter) && r.answers.length<=r.order.length &&
    (r.answers.length===r.at || r.answers.length===r.at+1) &&
    (r.selected===null || (isLetter(r.selected) && r.at<r.order.length && r.answers.length===r.at));
}
export function missedQuestions(bank:DrillBank,run:DrillRun){
  return run.order.slice(0,run.answers.length).filter((index,i)=>bank.questions[index].answer!==run.answers[i]);
}

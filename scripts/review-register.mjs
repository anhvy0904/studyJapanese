// Reproducible, read-only inventory. Never change a source question or mark it verified.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {loadLocalModule} from './project-module.mjs';

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'));
const {reviewExam}=loadLocalModule('examCorrections');
const {reviewGrammar}=loadLocalModule('grammarPractice');
const {fromTango,fromMimikara}=loadLocalModule('vocabulary');
const {translationLessons}=loadLocalModule('translation-lessons');
const rows=[];
const ids=new Set();
function add(group,id,source,status,details='') {
  const key=group+'/'+id;
  if(ids.has(key))throw Error('Repeated '+key);
  ids.add(key);
  rows.push([group,id,source,status,details]);
}
for(const {id} of read('exams/index')){
  const raw=read('exams/'+id);
  const exam=reviewExam(raw);
  for(const [i,q] of exam.questions.entries()){
    const patched=!isDeepStrictEqual(q,raw.questions[i]);
    const source=q.questionImagePath || exam.source.fileName;
    const details=[
      q.review.status,
      !q.correctOptionId && 'Thiếu đáp án',
      q.id==='n3-2025-07-q072' && 'Thiếu số tiền ở các lựa chọn',
      q.id==='n3-2025-12-q059' && 'Cần trang 16 đọc được',
      q.id==='n3-best-moshi-02-voc-035' && 'Bảng ghi 5 ngoài phạm vi. Lời giải chọn 3',
    ].filter(Boolean).join(' · ');
    add(id,q.id,source,exam.status==='draft'?'Chờ nguồn và duyệt':patched?'Ưu tiên đối chiếu bản hiển thị':'Đã kiểm tra cấu trúc',details);
  }
}
for(const [name,book] of [
  ['tango',fromTango(read('tango_n3'))],
  ['mimikara',fromMimikara(read('learning/mimikara-n3'))],
  ['ono',read('learning/onomatopoeia/index')],
])for(const w of book.entries)add(name,w.id,book.sourceName+' / '+w.sectionId,'Đã kiểm tra cấu trúc');
for(const lesson of translationLessons)
  for(const [index] of lesson.sentences.entries())add('translation',lesson.id+'-'+(index+1),'lib/translation-lessons.js','Đã kiểm tra cấu trúc');
for(const m of ['verb-forms','keigo'])
  for(const q of reviewGrammar(m,read('learning/quizzes/'+m+'-quizzes')))add(m,q.id,q.topicId||q.formId,'Đã kiểm tra cấu trúc');

const escape=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
const result=[['Bộ','ID','Nguồn hoặc bài','Trạng thái kỹ thuật','Ngoại lệ hoặc cờ gốc'],...rows];
mkdirSync('.jlpt-data',{recursive:true});
writeFileSync('.jlpt-data/review-inventory.csv','\ufeff'+result.map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n');
console.log(ids.size,'unique records in .jlpt-data/review-inventory.csv');

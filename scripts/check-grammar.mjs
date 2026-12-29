// Validate the authored course and optionally export a private answer key.
// node scripts/check-grammar.mjs --answers
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadLocalModule } from './project-module.mjs';
const {grammarLessons:units}=loadLocalModule('grammarContent');
const {lessonBank}=loadLocalModule('grammarChecks');
const {compareGrammar}=loadLocalModule('grammarImport');
const {titleOf,checkGrammar}=loadLocalModule('grammar');
const all=units.flatMap(lessonBank);
checkGrammar(units,all);
const {reused}=compareGrammar(units,units);
console.log(units.length,'bài,',reused.length,'cách dùng,',all.length,'câu');
if(process.argv.includes('--answers')){
  const rows=['# Đáp án và giải thích · Ngữ pháp N3','',
    'Câu hỏi tự biên soạn. Số thứ tự ứng với lượt làm cả bài. Các đáp án này không dùng để chấm trực tiếp bản quét.',
    'Với bài tự điền, đối chiếu chính xác phần đã ẩn sau khi chuẩn hóa khoảng trắng và ký tự rộng, hẹp. Câu dịch tự viết chỉ để tham khảo.',''];
  for(const u of units){
    rows.push('## '+titleOf(u.id)+' · '+u.title,'');
    lessonBank(u).forEach((q,i)=>{
      const p=u.points.find(item=>item.id===q.point);
      rows.push('### '+(i+1)+'. '+p.pattern+' · '+q.id,'',q.context||p.source,'',
        q.example.ja,'',q.example.vi,'','**'+(q.order?'★ ':'')+q.answer+'**',
        q.kind==='form'?' · Tự điền **'+q.example.answer+'**':'','');
      if(q.order)rows.push('Thứ tự đúng · '+q.order.join(' → '),'');
      for(const o of q.options)rows.push('- '+(o.text===q.answer?'✓ ':'')+o.text+' — '+o.reason);
      rows.push('');
    });
  }
  mkdirSync('.jlpt-data/grammar',{recursive:true});
  writeFileSync('.jlpt-data/grammar/dap-an.md',rows.join('\n'));
}

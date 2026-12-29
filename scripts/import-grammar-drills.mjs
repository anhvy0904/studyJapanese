// Import the teacher's UTF-8 JSON Lines export. Only the reviewed fields go into public/data.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { loadLocalModule } from './project-module.mjs';

const { grammarLessons } = loadLocalModule('grammarContent');
const { validDrill, drillFile, drillSize, letters } = loadLocalModule('grammarDrill');
const [source] = process.argv.slice(2);
if(!source) throw Error('Usage: node scripts/import-grammar-drills.mjs <questions.txt>');
const rows = new Map();
const prompts = new Set();
const files = [];
const types = new Set();
const requireValue = (ok, id, what) => { if(!ok) throw Error(id+' · '+what); };
const lines = readFileSync(source,'utf8').replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
for(const [i,line] of lines.entries()){
  let q;
  try { q=JSON.parse(line); } catch { throw Error('Invalid JSON on line '+(i+1)); }
  requireValue(q?.id && !rows.has(q.id),i+1,'missing or duplicate ID');
  requireValue(!prompts.has(q.question),q.id,'duplicate question');
  prompts.add(q.question);
  rows.set(q.id,q);
}

for(const lesson of grammarLessons){
  const sourceId=({extra:'BT18',n2:'N2'})[lesson.id] ?? lesson.id;
  for(const [i,p] of lesson.points.entries()){
    const group=sourceId+'-'+String(i+1).padStart(2,'0');
    const questions=Array.from({length:drillSize},(_,j)=>{
      const id=group+'-'+String(j+1).padStart(2,'0');
      const row=rows.get(id);
      requireValue(row && row.grammar_id===group && row.lesson_id===sourceId &&
        row.grammar===p.pattern,id,'wrong or missing lesson or pattern');
      rows.delete(id);
      const {type,question,options,answer,explanations,solution_ja,note_vi,translation_vi}=row;
      requireValue([options,explanations].every(v=>v&&Object.keys(v).sort().join('')==='ABCD') &&
        letters.every(l=>explanations[l].startsWith(l===answer?'Đúng.':'Sai.')),id,'invalid answer or explanation');
      if(type==='dien_khuyet'){
        requireValue(translation_vi && question.split('\n').at(-1).replace('（　）',options[answer])===solution_ja,id,'completion');
      }else if(type==='hieu_ngu_canh'){
        requireValue(options[answer]===row.grammar_meaning_vi,id,'meaning');
      }else if(type==='chon_cau'||type==='cung_chuc_nang'){
        requireValue(options[answer].replace(/[【】]/g,'')===solution_ja,id,'sample sentence');
      }
      types.add(type);
      return {id,type,question,options,answer,explanations,solution_ja,note_vi,translation_vi};
    });
    const bank={lesson:lesson.id,point:p.id,pattern:p.pattern,questions};
    requireValue(validDrill(bank,lesson.id,p.id,p.pattern),group,'invalid quiz');
    const json=JSON.stringify(bank);
    const hash=createHash('sha256').update(json).digest('hex');
    files.push({name:'public'+drillFile(p.id),json,hash});
  }
}
requireValue(rows.size===0,'Input','unexpected question IDs');
requireValue(new Set(files.map(f=>f.name)).size===files.length,'Output','duplicate pattern ID');

// Validate the entire export before replacing any files. Keep a local recovery copy by digest.
const manifest='scripts/content.sha256';
const keep=readFileSync(manifest,'utf8').trimEnd().split(/\r?\n/).filter(l=>!l.includes(' public/data/grammar-practice/'));
const backup='.jlpt-data/content-backup';
mkdirSync('public/data/grammar-practice',{recursive:true});
mkdirSync(backup,{recursive:true});
for(const {name,json,hash} of files){
  const copy=backup+'/'+hash+'.json';
  if(!existsSync(copy))writeFileSync(copy,json,{flag:'wx'});
  requireValue(readFileSync(copy,'utf8')===json,name,'backup mismatch');
  if(!existsSync(name)||readFileSync(name,'utf8')!==json)writeFileSync(name,json);
  keep.push(hash+' '+name);
}
writeFileSync(manifest,keep.sort((a,b)=>a.split(' ')[1]<b.split(' ')[1]?-1:1).join('\n')+'\n');
console.log(grammarLessons.length+' lessons, '+files.length+' patterns, '+prompts.size+' unique questions, '+types.size+' types.');

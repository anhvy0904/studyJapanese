export type Example = { ja:string; vi:string; answer:string; offset:number; ruby:string };
export type Point = {
  id:string; pattern:string; reading:string; form:string; meaning:string; usage:string; source:string;
  examples:[Example, Example];
};
export type GrammarLesson = { id:string; title:string; intro:string; points:Point[] };
export type IndexLesson = Omit<GrammarLesson,'points'> & {
  points:(Pick<Point,'id'|'meaning'|'pattern'|'reading'|'form'> & {sample: Pick<Example,'ja'|'vi'>})[];
};
export type Option = { text:string; reason:string };
export type Question = {
  id:string; unit:string; point:string; pattern:string; meaning:string; form:string; usage:string;
  example:Example; kind:'meaning'|'form'|'star'|'passage'; options:Option[]; answer:string;
  context?:string; order?:string[]; star?:number;
};
export const base = '/learn/grammar';
export const prefix = 'grammar:patterns:';
export const titleOf = (id:string) => id==='n2' ? 'Mở rộng N2' : id==='extra' ? 'Bổ trợ 18' : 'Bài '+id;
export const searchKey = (text:string) => text.normalize('NFKC').toLowerCase()
  .replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC')
  .replace(/[～~〜・\s]/g,'');
export const normalized = (s:string) => s.normalize('NFKC').replace(/\s/g,'');
export const pointUrl = (unit:string,id:string) => base+'/'+unit+'#m-'+id;
export const quizUrl = (unit:string,id:string) => base+'/'+unit+'?target='+encodeURIComponent(id)+'#practice';
export const pointItemIds = (key:string) => [prefix+key+'-meaning',prefix+key+'-form',prefix+key+'-star',prefix+key+'-passage'];
export function indexOfLessons(lessons:GrammarLesson[]):IndexLesson[] {
  return lessons.map(l=>({...l,points:l.points.map(({id,meaning,pattern,reading,form,examples:[{ja,vi}]})=>({id,meaning,pattern,reading,form,sample:{ja,vi}}))}));
}
export function questionsFor(unit:GrammarLesson):Question[] {
  return (['meaning','form'] as const).flatMap((kind,k)=>unit.points.map((p,i)=>{
    const text = (a:Point)=>kind==='meaning'?a.meaning:a.form;
    const pool = unit.points.slice(i+1).concat(unit.points.slice(0,i));
    const picked = [p];
    for(const other of pool) {
      if(picked.every(a=>text(a)!==text(other) && (kind==='meaning' || a.pattern!==other.pattern && !a.pattern.includes(other.pattern) && !other.pattern.includes(a.pattern)))) picked.push(other);
      if(picked.length===4) break;
    }
    const shift = (i+1+k*2)%picked.length;
    const options=picked.slice(shift).concat(picked.slice(0,shift)).map(a=>({
      text:text(a), reason:a.pattern+' · '+(kind==='meaning'?a.form:a.meaning)+'. '+a.usage
    }));
    const {id,pattern,meaning,form,usage}=p;
    return { id:id+'-'+kind,unit:unit.id,point:id,pattern,meaning,form,usage,example:p.examples[k],kind,options,answer:text(p) };
  }));
}
export function checkGrammar(units:GrammarLesson[],bank:Question[]) {
  const ids=new Set<string>();
  function unique(id:string) {
    if(!/^[a-z0-9-]+$/.test(id)||ids.has(id))throw new Error('ID không hợp lệ hoặc trùng '+id);
    ids.add(id);
  }
  for(const u of units) {
    unique(u.id);
    for(const p of u.points){
      unique(p.id);
      if(!p.source.trim()||!p.form||!p.meaning||!p.usage||p.examples.length!==2)throw new Error('Thiếu dữ liệu '+p.id);
      for(const e of p.examples)if(!e.vi||!e.answer||!e.ja.startsWith(e.answer,e.offset)||
        e.ruby.replace(/\[([^|]+)\|[^\]]+\]/g,'$1')!==e.ja)throw new Error('Ví dụ '+p.id);
    }
  }
  for(const q of bank){
    unique(q.id);
    if(!units.find(u=>u.id===q.unit)?.points.some(p=>p.id===q.point))throw new Error('Liên kết hỏng '+q.id);
    if(q.kind==='star'&&(!q.order||q.order.length!==4||q.order[q.star??-1]!==q.answer||
      !q.example.ja.includes(q.order.join(''))||q.order.some(text=>!q.options.some(o=>o.text===text))))throw new Error('Thứ tự '+q.id);
    if((q.kind==='star'||q.kind==='passage')&&!q.context)throw new Error('Ngữ cảnh '+q.id);
    if(q.options.length<2||new Set(q.options.map(o=>o.text)).size!==q.options.length||
      !q.options.some(o=>o.text===q.answer)||q.options.some(o=>!o.reason))throw new Error('Đáp án '+q.id);
  }
}

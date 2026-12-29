import { checkGrammar, type GrammarLesson, type Point } from './grammar';
import { lessonBank } from './grammarChecks';

// Compare a complete candidate edition before replacing any published lessons.
// A point ID identifies a meaning, independent of display order and lesson number.
export function compareGrammar(current:GrammarLesson[],candidate:GrammarLesson[]) {
  const oldBank=current.flatMap(lessonBank);
  const nextBank=candidate.flatMap(lessonBank);
  checkGrammar(candidate,nextBank);
  const keys=new Map<string,string>();
  const oldPoints=new Map(current.flatMap(l=>l.points.map(p=>[p.id,{unit:l.id,point:p}] as const)));
  const added:string[]=[],moved:string[]=[],edited:string[]=[],reused:string[]=[];
  const release=new Set<string>();
  const comparable=(p:Point)=>JSON.stringify([p.pattern.normalize('NFKC'),p.meaning.trim().toLowerCase()]);
  for(const l of candidate)for(const p of l.points){
    const k=comparable(p);
    if(keys.has(k))throw new Error('Trùng cách dùng '+keys.get(k)+' / '+p.id);
    keys.set(k,p.id);
    release.add(p.id);
    const row=oldPoints.get(p.id);
    if(!row){added.push(p.id);continue;}
    if(l.id!==row.unit)moved.push(p.id);
    if(JSON.stringify(row.point)!==JSON.stringify(p))edited.push(p.id);
    else reused.push(p.id);
  }
  const nextById=new Map(nextBank.map(q=>[q.id,q]));
  const retired=oldBank.filter(q=>!nextById.has(q.id)).map(q=>q.id);
  const rekey=oldBank.filter(q=>{
    const next=nextById.get(q.id);
    return next&&(q.answer!==next.answer||q.example.answer!==next.example.answer||
      q.order?.join('')!==next.order?.join('')||q.pattern!==next.pattern);
  }).map(q=>q.id);
  const removed=Array.from(oldPoints.keys()).filter(id=>!release.has(id));
  return {added,moved,edited,reused,removed,retired,rekey};
}

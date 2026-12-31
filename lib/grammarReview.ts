import { increment } from './progressCounters';
import { pointItemIds, prefix, type IndexLesson, type Question } from './grammar';
import { learnerStorage } from './learnerStorage';
import { needsReview, type StudyData } from './study';

type Count={right:number;help:number;wrong:number};
export type Counts=Record<string,Count>;
const key='jlptn3:v2:session:grammar:report';
export function grammarCounts():Counts {
  const raw:unknown=JSON.parse(learnerStorage.getItem(key)||'{}');
  if(!raw||typeof raw!=='object'||Array.isArray(raw)) throw new Error('Báo cáo lỗi');
  return Object.fromEntries(Object.entries(raw).filter(([,c])=>
    c&&[c.right,c.help,c.wrong].every(n=>Number.isSafeInteger(n)&&n>=0)));
}
export function countAttempt(q:Question,correct:boolean,help:boolean){
  const report=grammarCounts();
  const current=report[q.id]??{right:0,help:0,wrong:0};
  increment(current,help?'help':correct?'right':'wrong',1);
  report[q.id]=current;
  learnerStorage.setItem(key,JSON.stringify(report));
}
export function pickReview(lessons:IndexLesson[],data:StudyData,limit:number,available?:(unit:string,id:string)=>boolean){
  // Prefer a due point, then the less recently seen of its two contexts.
  const picks=lessons.flatMap(l=>l.points.map(p=>{
    const items=pointItemIds(p.id).filter(k=>!available||available(l.id,k.slice(prefix.length)))
      .map(k=>data.items[k]).filter(Boolean);
    const contexts=pointItemIds(p.id).slice(0,2);
    const due=items.filter(i=>needsReview(i)).sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt));
    const weight=due.some(i=>i.correct===false)?3:due.length?2:items.some(i=>i.mistakes)?1:0;
    const next=contexts.sort((a,b)=>(data.items[a]?.updatedAt||'').localeCompare(data.items[b]?.updatedAt||''))[0];
    const chosen=due.find(i=>i.correct===false)?.id||due[0]?.id||next;
    return {weight,id:chosen.slice(prefix.length),fresh:!data.items[chosen],time:data.items[chosen]?.updatedAt||''};
  }));
  return picks.sort((a,b)=>b.weight-a.weight||a.time.localeCompare(b.time)).slice(0,limit);
}

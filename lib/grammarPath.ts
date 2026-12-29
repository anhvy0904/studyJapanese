import { base, pointUrl, prefix, titleOf, type GrammarLesson } from './grammar';
import { dayKey, passedQuiz, updateStudy, type StudyData } from './study';

// The browser needs the order and stable IDs, not the contents of unopened lessons.
export function grammarSteps(lessons: GrammarLesson[]) {
  return lessons.map(l => ({ id: l.id, points: l.points.map(p => p.id) }));
}
export type GrammarSteps = ReturnType<typeof grammarSteps>;

export function grammarPath(steps: GrammarSteps, data: StudyData) {
  let unlocked = true;
  const units = steps.map(({id,points}) => {
    const lesson = data.lessons[prefix + id];
    // Before per-pattern tracking, only explicit confirmation or a graded lesson set exposed.
    const legacy = !lesson?.completedPoints && (lesson?.exposed || passedQuiz(lesson));
    const checked = new Set(lesson?.completedPoints);
    const firstMissing = legacy ? -1 : points.findIndex(point => !checked.has(point));
    const count = firstMissing < 0 ? points.length : firstMissing;
    const open = unlocked;
    const complete = open && count === points.length;
    unlocked = complete;
    const current = open ? points[count] : undefined;
    function learned(point:string) {
      const index = points.indexOf(point);
      return open && index >= 0 && index < count;
    }
    return {
      id, open, complete, count, points, current, learned,
      available: (point:string) => learned(point) || current === point,
      href: current ? pointUrl(id,current) : base+'/'+id,
    };
  });
  const lookup = new Map(units.map(u => [u.id,u]));
  const next = units.find(u => u.open && !u.complete);
  const done = units.filter(u => u.complete).length;
  function questionAvailable(id:string, question:string, review=false) {
    const unit = lookup.get(id);
    if(!unit?.open) return false;
    const match = /^(.+)-(meaning|form|passage|star|drill)$/.exec(question);
    if(!match || !unit.points.includes(match[1])) return false;
    if(match[2]==='drill')return !review && unit.available(match[1]);
    if(match[2]==='star'||match[2]==='passage') return unit.complete;
    return review ? unit.learned(match[1]) : unit.available(match[1]);
  }
  function canContinue(id:string) {
    if(!id.startsWith(prefix))return true;
    const [unit,mode,detail] = id.slice(prefix.length).split(':');
    if(unit==='path')return !!next;
    if(unit==='review' && mode==='quiz'){
      const ids=new URLSearchParams(detail).get('ids')?.split(',')||[];
      return !!ids.length && ids.every(q=>units.some(u=>questionAvailable(u.id,q,true)));
    }
    if(mode==='quiz')return detail?questionAvailable(unit,detail):!!lookup.get(unit)?.complete;
    return !!lookup.get(unit)?.open;
  }
  return {units, lookup, next, done, questionAvailable, canContinue};
}

// Check the latest stored state in the same write that unlocks the next point.
// Duplicate clicks, stale tabs and attempts to skip a prerequisite do no work.
export function markGrammarPoint(steps:GrammarSteps, id:string, point:string, title:string) {
  updateStudy(data=>{
    const before=grammarPath(steps,data).next;
    if(!before || before.id!==id || before.current!==point)return;
    const now=new Date();
    const stamp=now.toISOString();
    const key=prefix+id;
    const completedPoints=before.points.slice(0,before.count+1);
    const complete=completedPoints.length===before.points.length;
    data.lessons[key]={
      ...data.lessons[key],id:key,title,completedPoints,exposed:complete,updatedAt:stamp,
    };
    const day=data.days[dayKey(now)]??={seconds:0,learned:[],reviewed:[]};
    const item=key+':point:'+point;
    if(!day.learned.includes(item))day.learned.push(item);
    if(complete){
      const lessons=day.lessons??=[];
      if(!lessons.includes(key))lessons.push(key);
    }
    const next=grammarPath(steps,data).next;
    const session=prefix+'path';
    if(next){
      data.sessions[session]={
        id:session,topic:'Ngữ pháp',mode:'read',engaged:true,updatedAt:stamp,
        title:'Try N3 · '+titleOf(next.id)+' · Mẫu '+(next.count+1),
        position:next.count,total:next.points.length,href:next.href,
      };
    }else delete data.sessions[session];
  });
}

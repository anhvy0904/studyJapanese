import {type StudyItem,type StudySession,type StudyData,type Agenda} from './study';

export function planSteps(minutes:number,due:StudyItem[],sessions:StudySession[],at=new Date().toISOString(),n3=true):Agenda {
  // IDs only. Rebuild destinations from the current unlocked catalog, never a saved URL.
  const steps=Array.from(new Set([...(sessions.length?['resume:'+sessions[0].id]:[]),
    ...due.map(i=>'item:'+i.id)])).slice(0,Math.ceil(minutes/2));
  const extras=n3?['next','grammar','listening','translation','quick']:['next','translation','keigo'];
  const target=steps.length?Math.ceil(minutes/2):Math.ceil(minutes/6);
  steps.push(...extras.slice(0,Math.max(0,target-steps.length)));
  return {started:at,minutes,steps,index:0,paused:false,updatedAt:at};
}
export function recap(data:StudyData,since:string,until?:string){
  const practiced=Object.values(data.items).filter(i=>i.updatedAt>=since && (!until||i.updatedAt<=until));
  const errors=practiced.filter(i=>i.correct===false);
  const next=practiced.map(i=>i.due).sort()[0];
  return {practiced,errors,next};
}
export function recallQueue(items:StudyItem[],limit:number) {
  const groups=new Map<string,StudyItem[]>();
  for (const i of items.filter(i=>i.mistakes && i.recall).sort((a,b)=>
    Number(a.correct)-Number(b.correct) || b.mistakes!-a.mistakes!)){
    const group=groups.get(i.lessonId)||[];
    group.push(i);groups.set(i.lessonId,group);
  }
  const result:StudyItem[]=[];
  for(let n=0;result.length<limit;n++) {
    const more=Array.from(groups.values()).map(group=>group[n]).filter(Boolean);
    if(!more.length)break;
    result.push(...more);
  }
  return result.slice(0,limit);
}

export const skills=['Từ vựng','Ngữ pháp','Luyện dịch','Nghe','Đọc hiểu'];
export function weeklyReport(data:StudyData,skill:string,time=Date.now()){
  const recent=Object.values(data.items).filter(i=>{
    const category=/^(ono:|tango:|mimikara:|card:)/.test(i.id)?skills[0]:i.topic;
    return category===skill;
  }).flatMap(i=>(i.history||[]).filter(e=>time-Date.parse(e.at)>=0&&time-Date.parse(e.at)<7*86400000));
  const wrong=recent.filter(e=>!e.correct).length;
  const sample=recent.length;
  const target=sample>=5&&wrong>=2?'Ôn các câu sai':[
    'Luyện một bài từ vựng','Luyện 20 câu theo mẫu đã mở','Dịch và đối chiếu 3 câu','Nghe một hội thoại','Làm 10 câu đọc hiểu'
  ][skills.indexOf(skill)];
  return {sample,wrong,target,href:sample>=5&&wrong>=2?'/review#mistakes':
    ['/learn/tango','/learn/grammar','/learn/translation','/learn/listening','/exams#quick-exam'][skills.indexOf(skill)]};
}

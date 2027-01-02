import {learnerStorage} from './learnerStorage';
import {applyResults,updateStudy} from './study';
import {vocabulary,type Course} from './vocabulary';
import {dialogues} from './dialogues';

export const bundleCache='jlpt-public-lessons-v1';
const active='jlpt:offline-active';
const deviceKey='jlpt:offline-tag';

export function unbindOffline(){
  try{localStorage.removeItem(active);}catch{}
}
export function activateOffline(){
  try{
    let tag=learnerStorage.getItem(deviceKey);
    if(!tag){tag=crypto.randomUUID();learnerStorage.setItem(deviceKey,tag);}
    localStorage.setItem(active,tag);
    const prefix='jlpt:pending:'+tag+':';
    type Job = {at:string;course:string;section:string;word:string;meaning:string;reading:string;part:number;choice:number|string;entryId:string};
    const jobs:{key:string;value:Job}[]=[];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix))continue;
      const value=JSON.parse(localStorage.getItem(key)||'null');
      if(value && typeof value.at==='string' && Number.isFinite(Date.parse(value.at)))jobs.push({key,value});
    }
    if(!jobs.length)return;
    const consumed:string[]=[];
    const ok=updateStudy(data=>{
      for(const {key,value:v} of jobs.sort((a,b)=>a.value.at.localeCompare(b.value.at))){
        const {course,section,word,meaning,reading,part,choice,entryId}=v;
        const eventId=key.slice(prefix.length);
        if(Number.isInteger(part)&&dialogues[part]){
          const d=dialogues[part];
          if(typeof choice!=='number'||!Number.isInteger(choice)||!d.options[choice])continue;
          applyResults(data,[{id:'listening:'+part,label:d.title,lessonId:'listening',topic:'Nghe',
            correct:choice===d.answer,href:'/learn/listening?part='+(part+1),
            response:{eventId,chosen:d.options[choice],expected:d.options[d.answer],context:d.question}}],new Date(v.at));
        }else{
          if(typeof choice!=='string'||!['tango','ono','mimikara'].includes(course)||![section,word,reading,meaning,entryId,choice].every(s=>typeof s==='string'&&s.length<=1000))continue;
          const book=vocabulary[course as Course];
          applyResults(data,[{id:book.prefix+entryId,lessonId:course+':'+section,label:word,topic:book.title,
            href:book.path+'?lesson='+encodeURIComponent(section)+'&mode=quiz&review=1&target='+encodeURIComponent(entryId),
            correct:choice===meaning,recall:{reading,meaning},response:{eventId,chosen:choice,expected:meaning,context:word}}],new Date(v.at));
        }
        consumed.push(key);
      }
    });
    if(ok)for(const key of consumed)localStorage.removeItem(key);
  }catch{window.dispatchEvent(new Event('study-storage-error'));}
}

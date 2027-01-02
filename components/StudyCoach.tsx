'use client';
import Link from 'next/link';
import {useState} from 'react';
import {recordStudyItem,studyLevel,updateStudy,type Agenda,type StudyData,type StudyItem,type StudySession} from '@/lib/study';
import {planSteps,recap,recallQueue} from '@/lib/studyCoach';
import {acceptsAnswer} from '@/lib/onomatopoeia';
import {studyForms} from '@/lib/vocabulary';
import {useSessionSnapshot,useStudySession} from './useStudy';

type Destination={title:string;href:string};
export function StudyCoach({data,due,sessions,next,link}:{data:StudyData;due:StudyItem[];sessions:StudySession[];next:Destination;link:(i:StudyItem)=>string}) {
  const plan=data.agenda;
  const key=plan?.steps[plan.index];
  const item=due.find(i=>'item:'+i.id===key), session=sessions.find(s=>'resume:'+s.id===key);
  const extra=new Map<string,Destination>([
    ['next',next],['grammar',{title:'Học một mẫu Try N3',href:'/learn/grammar'}],
    ['listening',{title:'Nghe một hội thoại',href:'/learn/listening'}],
    ['translation',{title:'Dịch một câu',href:'/learn/translation'}],
    ['quick',{title:'Luyện nhanh theo kỹ năng',href:'/exams#quick-exam'}],
    ['keigo',{title:'Luyện kính ngữ',href:'/learn/keigo'}]
  ]);
  const dest=item?{title:'Ôn '+item.label,href:link(item)}:session||extra.get(key||'')||next;
  const summary=plan&&recap(data,plan.started,key?undefined:plan.updatedAt);
  function save(value:Agenda){
    updateStudy(d=>{d.agenda={...value,updatedAt:new Date().toISOString()};});
  }
  return <section className="study-surface space-y-3" id="short-study">
    <h2>Buổi học ngắn</h2>
    {plan&&key?<><p>{plan.minutes} phút · Bước {plan.index+1}/{plan.steps.length}</p>
      <progress aria-label="Tiến độ buổi học" className="w-full accent-emerald-700" value={plan.index} max={plan.steps.length}/>
      {plan.paused?<button className="study-primary" onClick={()=>save({...plan,paused:false})}>Tiếp tục buổi học</button>:
        <><p>{!item&&!session&&!extra.has(key)?'Mục này không còn cần ôn hoặc đã hoàn thành.':'Dành khoảng '+Math.max(1,Math.round(plan.minutes/plan.steps.length))+' phút cho bước này, rồi về đây để chuyển bước.'}</p>
        <div className="flex flex-wrap gap-2">
          {(extra.has(key)||session||item)&&<Link href={dest.href} className="study-primary">{dest.title} →</Link>}
          <button className="study-secondary" onClick={()=>save({...plan,index:plan.index+1})}>{plan.index===plan.steps.length-1?'Xem tổng kết':'Bước tiếp'}</button>
          <button className="study-back" onClick={()=>save({...plan,paused:true})}>Tạm dừng</button>
          {plan.index+1<plan.steps.length&&<button className="study-back" onClick={()=>save({...plan,index:plan.steps.length})}>Kết thúc sớm</button>}
        </div></>}
    </>:<>
      {summary&&<div role="status">
        <p>Đã luyện {summary.practiced.length} mục · {summary.errors.length} mục cần sửa</p>
        <p>{summary.practiced.slice(0,8).map(i=>i.label).join(' · ')}</p>
        {summary.errors.length>0&&<Link className="study-back" href="/review">Sửa lỗi · {summary.errors.slice(0,5).map(i=>i.label).join('、')}</Link>}
        {summary.next&&<p>Ôn lại từ {summary.next}</p>}
      </div>}
      <p className="text-sm">Chọn thời lượng gợi ý. Ưu tiên bài dở, câu sai và mục đến hạn.</p>
      <div className="flex flex-wrap gap-2">{[5,15,30].map(n=><button key={n} className="study-secondary" onClick={()=>save(planSteps(n,due,sessions,undefined,studyLevel(data)==='N3'))}>{n} phút</button>)}</div>
    </>}
  </section>;
}

type Retest={ids:string[];index:number;answer:string;results:boolean[];finished:boolean;started:string};
export function MistakeBook({items,link}:{items:StudyItem[];link:(i:StudyItem)=>string}){
  const [expanded,setExpanded]=useState(false);
  const [limit,show]=useState(30);
  const errors=items.filter(i=>i.mistakes).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const [run,setRun]=useState<Retest>({ids:[],index:0,answer:'',results:[],finished:false,started:''});
  const saved=useSessionSnapshot('jlptn3:v2:session:recall',run,setRun,(v):v is Retest=>{
    const r=v as Retest;
    return !!r&&Array.isArray(r.ids)&&r.ids.every(k=>typeof k==='string')&&Array.isArray(r.results)&&
      typeof r.answer==='string'&&Number.isInteger(r.index)&&r.index>=0&&r.index<=r.ids.length;
  });
  const touch=useStudySession({id:'recall',topic:'Sổ lỗi',title:'Viết lại từ đã nhầm',mode:'exercise',href:'/review#mistakes',position:run.index,total:run.ids.length,finished:run.finished},saved.ready);
  const pool=recallQueue(errors,10);
  const current=errors.find(i=>i.id===run.ids[run.index]);
  const checked=run.results.length>run.index;
  function check(){
    if(!current?.recall||checked||!run.answer.trim())return;
    const {id,lessonId,topic,label,href,recall}=current;
    const correct=acceptsAnswer(run.answer,[...studyForms(label),...studyForms(recall.reading)]);
    recordStudyItem({id,lessonId,topic,label,href,correct,recall,response:{chosen:run.answer,expected:label,context:recall.meaning}});
    touch();setRun({...run,results:[...run.results,correct]});
  }
  return <section id="mistakes" className="study-surface space-y-3">
    <h2>Sổ lỗi cá nhân · {errors.length}</h2>
    {saved.error&&<p role="alert">{saved.error}</p>}
    {run.finished&&<p role="status">Đúng {run.results.filter(Boolean).length}/{run.ids.length} từ. Điểm bài chính giữ nguyên.</p>}
    {run.ids.length&&!run.finished?<div className="space-y-3">
      <p>Viết lại từ tiếng Nhật · {run.index+1}/{run.ids.length}</p>
      {current?.recall?<><label className="block">{current.recall.meaning}
        <input className="study-select" readOnly={checked} value={run.answer} maxLength={100}
          onChange={e=>{touch();setRun({...run,answer:e.target.value});}}/></label>
        {checked?<p role="status">{run.results[run.index]?'Đúng':'Cần ôn'} · {current.label}（{current.recall.reading}）</p>:
          <button className="study-primary" disabled={!run.answer.trim()} onClick={check}>Kiểm tra</button>}</>:<p>Mục đã thay đổi, hãy chuyển câu.</p>}
      {(checked||!current?.recall)&&<button className="study-secondary" onClick={()=>{touch();setRun({...run,index:run.index+1,answer:'',results:checked?run.results:[...run.results,false],finished:run.index+1===run.ids.length});}}>Tiếp</button>}
    </div>:pool.length>=5?<div className="flex flex-wrap gap-2">
      {Array.from(new Set([5,pool.length])).map(n=><button key={n} className="study-secondary" disabled={!saved.ready||!!saved.error}
        onClick={()=>setRun({ids:pool.slice(0,n).map(i=>i.id),index:0,answer:'',results:[],finished:false,started:new Date().toISOString()})}>Kiểm tra lại {n} từ</button>)}
    </div>:<p>Đã có {pool.length}/5 từ có đủ dữ liệu để luyện viết lại. Có thể ôn từng lỗi ngay bên dưới.</p>}
    <details onToggle={e=>setExpanded(e.currentTarget.open)}><summary>Xem các lần nhầm và sửa</summary>
      {expanded&&errors.slice(0,limit).map(i=><details key={i.id} className="border-t py-3">
        <summary>{i.label} · {i.mistakes} lần nhầm · {i.correct?'Đã sửa':'Cần ôn'}</summary>
        {i.history?.slice().reverse().map((e,n)=><div key={n} className="my-2 rounded-xl bg-slate-50 p-3 text-sm break-words">
          <strong>{new Date(e.at).toLocaleString('vi-VN')} · {e.correct?'Đúng':'Sai'}</strong>
          <p>{e.context}</p>{e.chosen&&<p>Bạn chọn {e.chosen} · Đáp án {e.expected}</p>}
        </div>)}
        <Link className="study-back" href={link(i)}>Ôn trong bài</Link>
      </details>)}
      {errors.length>limit&&<button className="study-secondary" onClick={()=>show(limit+30)}>Xem thêm lỗi</button>}
    </details>
  </section>;
}

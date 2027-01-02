'use client';
import {useEffect,useState} from 'react';
import {recordStudyItems,readStudy} from '@/lib/study';
import {editionIds} from '@/lib/examEditions';
import {loadExam} from '@/lib/learnerExams';
import type {ExamDetail,ExamQuestion,SectionType} from '@/lib/types';
import {useSessionSnapshot} from './useStudy';

type Run={ids:string[];index:number;answers:Record<string,string>;started:string;end:number;finished:boolean;section:SectionType};
const initial:Run={ids:[],index:0,answers:{},started:'',end:0,finished:false,section:'vocabulary'};
const skills={vocabulary:'Từ vựng',grammar:'Ngữ pháp',reading:'Đọc hiểu'};
export function QuickExam(){
  const [run,setRun]=useState(initial);
  const [section,select]=useState<SectionType>('vocabulary');
  const [now,tick]=useState(Date.now);
  const [bank,setBank]=useState<ExamDetail[]>([]);
  const [pending,loading]=useState(false);
  const [message,notice]=useState('');
  const {ready,error}=useSessionSnapshot('jlptn3:v2:session:quick-exam',run,setRun,(value):value is Run=>{
    const r=value as Run;
    return !!r && Array.isArray(r.ids) && r.ids.every(k=>typeof k==='string') && Number.isInteger(r.index) &&
      r.index>=0 && (r.index<r.ids.length || !r.ids.length) && typeof r.started==='string' &&
      !!r.answers && typeof r.answers==='object' && Number.isFinite(r.end) && Object.hasOwn(skills,r.section);
  });
  async function load(){
    loading(true);notice('');
    try{const exams=await Promise.all(editionIds.map(id=>loadExam(id)));setBank(exams);return exams;}
    catch{notice('Không tải được đề. Lượt cũ vẫn được giữ.');}
    finally{loading(false);}
  }
  useEffect(()=>{if(run.ids.length && !bank.length)void load();},[run.ids.length,bank.length]);
  useEffect(()=>{
    if(!run.end||run.finished)return;
    const refresh=()=>{
      tick(Date.now());
      if(Date.now()>=run.end)setRun(r=>({...r,finished:true}));
    };
    refresh();const timer=setInterval(refresh,500);return ()=>clearInterval(timer);
  },[run.end,run.finished]);
  async function start(timed:boolean){
    const exams=bank.length?bank:await load();
    if(!exams)return;
    const qs=exams.flatMap(e=>e.questions.filter(q=>q.section===section&&q.correctOptionId&&q.questionText&&
      (!q.passageId||e.passages.some(p=>p.id===q.passageId&&p.text))));
    for(let i=qs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[qs[i],qs[j]]=[qs[j],qs[i]];}
    if(qs.length<10)return notice('Chưa đủ câu cho kỹ năng này.');
    tick(Date.now());
    setRun({...initial,section,started:new Date().toISOString(),end:timed?Date.now()+900000:0,ids:qs.slice(0,timed?30:10).map(q=>q.id)});
  }
  const all=bank.flatMap(e=>e.questions);
  const rows=run.ids.map(id=>all.find(q=>q.id===id)).filter((q):q is ExamQuestion=>!!q);
  const q=rows[run.index];
  const left=Math.max(0,Math.ceil((run.end-now)/1000));
  const passage=q?.passageId&&bank.find(e=>e.questions.includes(q))?.passages.find(p=>p.id===q.passageId);
  const score=rows.filter(row=>row.correctOptionId===run.answers[row.id]).length;
  useEffect(()=>{
    if(!run.finished || !rows.length || rows.length!==run.ids.length)return;
    const marker='quick:'+run.started;
    // Count only submitted responses. Never write an exam attempt or change a full-test grade.
    const existing=readStudy().items;
    const answers=rows.filter(row=>run.answers[row.id]);
    recordStudyItems(answers.map(row=>({
      id:marker+':'+row.id,lessonId:'quick:'+run.section,topic:skills[run.section],label:'Lượt ngắn · Câu '+(run.ids.indexOf(row.id)+1),
      href:'/exams#quick-exam',correct:row.correctOptionId===run.answers[row.id],
      response:{context:row.questionText,chosen:row.options.find(o=>o.id===run.answers[row.id])?.text,
        expected:row.options.find(o=>o.id===row.correctOptionId)?.text}
    })).filter(i=>!existing[i.id]));
  },[run,bank]);
  const disabled=!ready||pending||!!error;
  return <section className="study-surface space-y-3" id="quick-exam">
    <h2>Luyện nhanh theo kỹ năng</h2>
    <p className="text-sm">Lưu riêng lượt gần nhất. Không cộng vào điểm thi thử. Lượt 15 phút vẫn đếm giờ khi rời trang.</p>
    {(error||message)&&<p role="alert">{error||message} {message&&<button onClick={()=>void load()}>Tải lại</button>}</p>}
    {(!run.ids.length||run.finished)&&<div className="flex gap-2 flex-wrap">
      <select className="study-select max-w-xs" value={section} aria-label="Kỹ năng luyện nhanh" onChange={e=>select(e.target.value as SectionType)}>
        {Object.entries(skills).map(([key,text])=><option key={key} value={key}>{text}</option>)}
      </select>
      <button disabled={disabled} className="study-secondary" onClick={()=>start(false)}>10 câu</button>
      <button disabled={disabled} className="study-secondary" onClick={()=>start(true)}>15 phút</button>
    </div>}
    {pending&&<p role="status">Đang tải câu hỏi…</p>}
    {q&&rows.length===run.ids.length&&<>
      {run.finished&&<p className="font-bold text-emerald-800" role="status">Lượt ngắn · Đúng {score}/{rows.length}</p>}
      <strong>{skills[run.section]} · Câu {run.index+1}/{rows.length} {run.end>0&&!run.finished&&' · Còn '+Math.floor(left/60)+' phút '+left%60+' giây'}</strong>
      {passage&&<p className="max-h-64 overflow-y-auto whitespace-pre-wrap bg-slate-50 p-3" lang="ja">{passage.text}</p>}
      <p className="whitespace-pre-line" lang="ja">{q.questionText.split('__').map((t,i)=>i%2?<u key={i}>{t}</u>:t)}</p>
      <div className="grid gap-2 md:grid-cols-2">{q.options.map(o=><button className={run.answers[q.id]===o.id?'study-primary':'study-secondary'}
        key={o.id} disabled={run.finished} aria-pressed={run.answers[q.id]===o.id} onClick={()=>{
          if(!run.end||Date.now()<run.end)setRun({...run,answers:{...run.answers,[q.id]:o.id}});
        }}>{o.id}. {o.text}</button>)}</div>
      {run.finished&&<p>Đáp án {q.correctOptionId} · {q.explanation.correctReasonVi||q.explanation.summaryVi}</p>}
      <div className="flex gap-2 flex-wrap">
        <button className="study-secondary" disabled={!run.index} onClick={()=>setRun({...run,index:run.index-1})}>Trước</button>
        <button className="study-secondary" disabled={run.index+1===rows.length} onClick={()=>setRun({...run,index:run.index+1})}>Tiếp</button>
        {!run.finished&&<button className="study-primary" onClick={()=>setRun({...run,finished:true,index:0})}>Chấm lượt ngắn · {Object.keys(run.answers).length}/{rows.length}</button>}
      </div>
    </>}
  </section>;
}

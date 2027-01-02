'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ClipboardList, X } from 'lucide-react';
import { prefix, quizUrl, titleOf, type Point } from '@/lib/grammar';
import {
  drillFile, drillSession, drillSize, drillTarget, drillTypes, letters, missedQuestions,
  startDrill, validDrill, validRun, type DrillBank, type DrillQuestion, type DrillRun, type Letter,
} from '@/lib/grammarDrill';
import { recordStudyItem, type StudySession } from '@/lib/study';
import { GrammarPopup } from './GrammarPopup';
import { useSessionSnapshot, useStudySession } from './useStudy';

export function DrillButton({point,session,open}:{point:string;session?:StudySession;open:()=>void}) {
  const progress=session?.drill;
  return <div className="flex flex-wrap items-center gap-3">
    <button className="study-primary" aria-haspopup="dialog" aria-describedby={'heading-'+point} onClick={e=>{
      // Safari does not always focus a button tapped before showModal().
      e.currentTarget.focus({preventScroll:true});
      open();
    }}>
      <ClipboardList aria-hidden size={18}/> Trắc nghiệm {drillSize} câu
    </button>
    {session&&progress&&<span className="text-sm font-bold text-emerald-800">
      {session.total<drillSize?'Ôn câu sai · ':''}
      {session.finished?'Đúng '+progress.correct+'/'+session.total:'Đã trả lời '+progress.checked+'/'+session.total}
    </span>}
  </div>;
}

type Props = { lesson:string; point:Point; onDismiss:()=>void };
export function DrillDialog({lesson,point,onDismiss}:Props) {
  const [bank,setBank]=useState<DrillBank>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(drillFile(point.id),{signal:controller.signal}).then(async response=>{
      if(!response.ok)throw Error();
      const value:unknown=await response.json();
      if(!validDrill(value,lesson,point.id,point.pattern))throw Error();
      if(!controller.signal.aborted)setBank(value);
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>controller.abort();
  },[attempt,lesson,point.id,point.pattern]);

  return <GrammarPopup heading={<>Trắc nghiệm {drillSize} câu · <span lang="ja">{point.pattern}</span></>} onDismiss={onDismiss}>
    {failed?<p role="alert">Chưa tải được bài tập. <button className="study-secondary" onClick={()=>{
      setFailed(false);setAttempt(n=>n+1);
    }}>Thử lại</button></p>:bank?<DrillPlayer bank={bank} onDismiss={onDismiss}/>:<p role="status">Đang mở bài tập…</p>}
  </GrammarPopup>;
}

// Keep the source's line breaks and mark only Japanese text enclosed in brackets.
function Text({value}:{value:string}) {
  // Prompts and explanations often alternate between Vietnamese and Japanese.
  return <>{value.split(/(【[^】\s][^】]*】|[ぁ-ヿ㐀-鿿々〆〇。、！？「」『』（）　～]+)/g).map((part,i)=>{
    if(i%2===0)return part;
    return part.startsWith('【')?<mark lang="ja" key={i}>{part.slice(1,-1)}</mark>:<span lang="ja" key={i}>{part}</span>;
  })}</>;
}

function Feedback({q,picked}:{q:DrillQuestion;picked:Letter}) {
  const correct=picked===q.answer;
  return <div className="drill-feedback space-y-3">
    <div role="status" className={'drill-result '+(correct?'is-right':'is-wrong')}>
      <strong>{correct?'Chính xác!':'Chưa đúng.'} Đáp án {q.answer}</strong>
      {!correct&&<p className="mt-1"><Text value={q.options[q.answer]}/></p>}
    </div>
    <div className="space-y-1">
      <p lang="ja" className="text-lg font-bold">{q.solution_ja}</p>
      {q.translation_vi&&<p>{q.translation_vi}</p>}
      <p><Text value={q.note_vi}/></p>
    </div>
    {!correct&&<p><b>Bạn chọn {picked}. </b><Text value={q.explanations[picked]}/></p>}
    <details>
      <summary className="cursor-pointer py-2 font-bold text-emerald-800">Giải thích từng đáp án</summary>
      {letters.map(l=><p key={l} className="border-t py-2"><b>{l}. </b><Text value={q.explanations[l]}/></p>)}
    </details>
  </div>;
}

function DrillPlayer({bank,onDismiss}:{bank:DrillBank;onDismiss:()=>void}) {
  const {lesson,point,pattern,questions}=bank;
  const sessionId=drillSession(lesson,point);
  const [run,setRun]=useState<DrillRun>(()=>startDrill());
  const {ready,error}=useSessionSnapshot('jlptn3:v2:session:'+sessionId+':v1',run,setRun,validRun);
  const total=run.order.length;
  const done=run.at===total;
  const wrong=missedQuestions(bank,run);
  const checked=run.answers.length;
  const correct=checked-wrong.length;
  const href=quizUrl(lesson,drillTarget(point));
  const title='Try N3 · '+titleOf(lesson)+' · '+pattern+' · '+(total===drillSize?'Trắc nghiệm':'Ôn câu sai');
  const touch=useStudySession({id:sessionId,title,topic:'Ngữ pháp',mode:'quiz',href,
    position:run.at,total,finished:done,drill:{checked,correct}},ready);
  const top=useRef<HTMLParagraphElement>(null);
  const feedback=useRef<HTMLDivElement>(null);
  const move=useRef(false);
  const locked=useRef(false);
  const picked=run.answers[run.at];
  useEffect(()=>{
    if(!move.current||!ready)return;
    move.current=false;
    const panel=top.current?.closest('#practice');
    if(!panel)return;
    const focus=picked?feedback.current:top.current;
    focus?.focus({preventScroll:true});
    panel.scrollTop=picked&&focus?panel.scrollTop+focus.getBoundingClientRect().top-panel.getBoundingClientRect().top-12:0;
  },[ready,run.at,picked]);
  function change(next:DrillRun,focus=false){
    move.current=focus;
    setRun(next);
    touch();
  }
  function advance(next:DrillRun){
    locked.current=false;
    change(next,true);
  }
  function check(){
    if(!run.selected||picked||locked.current)return;
    locked.current=true;
    const next={...run,answers:[...run.answers,run.selected],selected:null};
    change(next,true);
    if(next.answers.length===total){
      // Keep the entire drill as one review item. It never grades or unlocks the lesson.
      const missed=missedQuestions(bank,next)[0];
      const sample=questions[missed??run.order[run.at]];
      const selected=next.answers[next.order.indexOf(missed??run.order[run.at])];
      recordStudyItem({response:{context:sample.question,chosen:sample.options[selected],expected:sample.options[sample.answer]},id:prefix+drillTarget(point),lessonId:prefix+lesson,topic:'Ngữ pháp',
        label:'Trắc nghiệm · '+pattern+' · '+titleOf(lesson),href,correct:missedQuestions(bank,next).length===0});
    }
  }
  if(!ready)return <p role="status">Đang khôi phục bài tập…</p>;
  const warning=error&&<p role="alert">{error}</p>;
  if(done)return <div className="drill space-y-4">
    {warning}
    <p ref={top} role="status" tabIndex={-1} className="text-lg font-bold text-emerald-800">
      {total<drillSize?'Ôn câu sai · ':''}Đúng {correct}/{total} câu · {Math.round(100*correct/total)}%
    </p>
    <progress className="w-full" aria-label="Kết quả trắc nghiệm" value={correct} max={total}/>
    <div className="flex flex-wrap gap-2">
      {wrong.length>0&&<button className="study-primary" onClick={()=>advance(startDrill(wrong))}>Làm lại {wrong.length} câu sai</button>}
      <button className="study-secondary" onClick={()=>advance(startDrill())}>Làm lại 20 câu</button>
      <button className="study-secondary" onClick={onDismiss}>Quay lại mẫu</button>
    </div>
    <p className="text-sm text-slate-600">Điểm trắc nghiệm tính riêng. Tích “Đã học mẫu này” trong bài đọc để mở mẫu sau.</p>
    <h3 className="font-bold">Xem lại từng câu</h3>
    {run.order.map((index,i)=>{
      const q=questions[index];
      const choice=run.answers[i];
      const right=choice===q.answer;
      return <details key={q.id} className="border-t">
        <summary className="cursor-pointer py-3 font-semibold">Câu {index+1} · {drillTypes[q.type]}
          <span className={right?'text-emerald-800':'text-red-800'}>{right?' · Đúng':' · Sai'}</span>
        </summary>
        <div className="mb-3 whitespace-pre-line"><Text value={q.question}/></div>
        {letters.map(l=><p className="mb-2" key={l}><b>{l}. </b><Text value={q.options[l]}/>{l===choice&&' (Bạn chọn)'}</p>)}
        <Feedback q={q} picked={choice}/>
      </details>;
    })}
  </div>;

  const q=questions[run.order[run.at]];
  return <div className="drill space-y-4">
    {warning}
    <div>
      <p ref={top} tabIndex={-1} className="flex flex-wrap justify-between gap-1 text-sm font-bold text-emerald-800">
        <span>Câu {run.at+1}/{total} · {drillTypes[q.type]}</span>
        <span>{correct} đúng · {wrong.length} sai</span>
      </p>
      <progress aria-label="Số câu đã trả lời" value={checked} max={total} className="mt-2 block w-full"/>
    </div>
    <div key={q.id} className="space-y-4">
      <div id="drill-question" className="drill-question">
        {q.question.split('\n').map((line,i)=><p key={i}><Text value={line}/></p>)}
      </div>
      <div className="grid gap-2" role="group" aria-labelledby="drill-question">
        {letters.map(l=>{
          const active=(picked||run.selected)===l;
          const state=!picked?'':l===q.answer?' is-right':active?' is-wrong':'';
          return <button key={l} type="button" className={'drill-choice'+state} aria-pressed={active}
            disabled={!!picked} onClick={()=>change({...run,selected:l})}>
            <b>{l}</b>
            <span><Text value={q.options[l]}/></span>
            {picked&&(l===q.answer?<Check size={18} aria-label="Đáp án đúng"/>:active?<X size={18} aria-label="Đáp án sai"/>:null)}
          </button>;
        })}
      </div>
      {picked&&<div ref={feedback} tabIndex={-1}><Feedback q={q} picked={picked}/></div>}
    </div>
    <div className="drill-actions">
      {picked?<button className="study-primary" onClick={()=>advance({...run,at:run.at+1})}>
        {run.at+1===total?'Xem kết quả':'Câu tiếp'}
      </button>:<button className="study-primary" onClick={check} disabled={!run.selected}>Kiểm tra</button>}
    </div>
  </div>;
}

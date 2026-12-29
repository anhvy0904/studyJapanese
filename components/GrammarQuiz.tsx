'use client';
import { useEffect, useRef, useState } from 'react';
import { base, normalized, pointUrl, prefix, quizUrl, type Question } from '@/lib/grammar';
import { countAttempt } from '@/lib/grammarReview';
import { needsReview, readStudy, recordLesson, recordStudyItem } from '@/lib/study';
import { LockedGrammar, useGrammarPath } from './GrammarPath';
import { useSessionSnapshot, useStudySession, useStudyData } from './useStudy';

type Props={id:string;title:string;questions:Question[];mixed?:string};
type Mark={value:string;correct:boolean;help:boolean;typed:boolean};
type Run={at:number;marks:Record<string,Mark>;typed:boolean;value:string;hint:number;retry:boolean};
const fresh:Run={at:0,marks:{},typed:false,value:'',hint:0,retry:false};
export function GrammarQuiz(props:Props){
  const {data,ready}=useStudyData();
  const path=useGrammarPath(data);
  if(!ready)return <p role="status">Đang đọc tiến độ…</p>;
  if(props.questions.some(q=>!path.questionAvailable(q.unit,q.id,true)))
    return <LockedGrammar path={path}>Tổng ôn chỉ gồm những mẫu đã đánh dấu học xong. Hãy quay lại danh mục để chọn lại bài.</LockedGrammar>;
  if(!props.questions.length)return <p>Chưa có câu đã duyệt để chấm.</p>;
  return <section className="study-surface space-y-4" id="practice">
    <h2>Luyện tập</h2>
    <Practice {...props} single={false}/>
  </section>;
}

type DialogProps = Omit<Props,'questions'> & {
  questions?: Question[];
  target?: string;
  onDismiss: () => void;
  onFull?: () => void;
};

export function GrammarDialog({id,title,questions,target,onDismiss,onFull}:DialogProps){
  const ref=useRef<HTMLDialogElement>(null);
  const [loaded,setLoaded]=useState<Question[]>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const dialog=ref.current!;
    const opener=document.activeElement;
    dialog.showModal();
    return ()=>{
      dialog.close();
      if(opener instanceof HTMLElement&&opener.isConnected) opener.focus({preventScroll:true});
    };
  },[]);
  useEffect(()=>{
    if(questions) return;
    const controller=new AbortController();
    fetch('/api/grammar/'+encodeURIComponent(id),{signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw new Error();
        const bank:Question[]=await response.json();
        if(!bank.length||!bank.every(q=>q.unit===id))throw new Error();
        if(!controller.signal.aborted)setLoaded(bank);
      })
      .catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>controller.abort();
  },[id,questions,attempt]);
  const bank=questions??loaded;
  const match=target?bank?.find(q=>q.id===target):undefined;
  const heading=match?.kind==='form'?'Luyện cách nối':match?.kind==='meaning'?'Ôn nghĩa':match?'Ôn riêng':'Luyện bài';
  return <dialog ref={ref} className="grammar-dialog" aria-labelledby="grammar-dialog-title"
    onCancel={event=>{event.preventDefault();onDismiss()}}
    onClick={event=>{if(event.target===event.currentTarget)onDismiss()}}>
    <div className="flex min-h-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50 px-4 py-2 sm:px-6">
        <h2 id="grammar-dialog-title">{heading} · {title.split(' · ')[0]}</h2>
        <button type="button" className="study-secondary shrink-0" onClick={onDismiss}>Đóng <span aria-hidden="true">×</span></button>
      </header>
      <section id="practice" className="space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {failed?<div role="alert">Chưa tải được câu hỏi. <button className="study-secondary" onClick={()=>{setFailed(false);setAttempt(n=>n+1)}}>Thử lại</button></div>
          :!bank?<p role="status">Đang mở câu hỏi…</p>
          :target&&!match?<p>Câu này đã được cập nhật. <button className="underline" onClick={onDismiss}>Mở lại mục lục</button></p>
          :<Practice key={target||id} id={id} title={title} questions={match?[match]:bank} single={!!match} onFull={onFull} onDismiss={onDismiss}/>}
      </section>
    </div>
  </dialog>;
}

function Practice({id,title,questions,single,mixed,onFull,onDismiss}:Props&{single:boolean;onFull?:()=>void;onDismiss?:()=>void}){
  const total=questions.length;
  const unit=prefix+id;
  const sessionId=unit+':quiz'+(single?':'+questions[0].id+':review':mixed?':'+mixed:'');
  const [s,set]=useState(fresh);
  const lock=useRef(false);
  const moveFocus=useRef(false);
  const position=useRef<HTMLParagraphElement>(null);
  const [notice,setNotice]=useState('');
  const {ready,error}=useSessionSnapshot('jlptn3:v2:session:'+sessionId+':'+questions.map(q=>q.id).join('.'),s,set,
    (v):v is Run=>{
      const r=v as Run;
      return !!r&&Number.isInteger(r.at)&&r.at>=0&&r.at<=total&&typeof r.value==='string'&&
        typeof r.typed==='boolean'&&Number.isInteger(r.hint)&&!!r.marks&&typeof r.marks==='object'&&
        Object.entries(r.marks).every(([key,m])=>questions.some(q=>q.id===key)&&!!m&&typeof m.value==='string'&&typeof m.correct==='boolean');
    });
  const done=s.at>=total;
  useEffect(()=>{
    if(!moveFocus.current||!ready)return;
    moveFocus.current=false;
    position.current?.focus({preventScroll:true});
    const panel=position.current?.closest('#practice');
    if(panel?.closest('dialog')) panel.scrollTop=0;
    else panel?.scrollIntoView({block:'start',behavior:'instant'});
  },[s.at,ready]);
  const q=questions[s.at];
  const mark=q&&s.marks[q.id];
  const touch=useStudySession({id:sessionId,title,topic:'Ngữ pháp',mode:'quiz',
    href:single?quizUrl(id,questions[0].id):mixed?base+'/review?'+mixed+'#practice':base+'/'+id+'#practice',
    position:s.at,total,finished:done,engaged:true},ready);
  const results=Object.entries(s.marks);
  const score=results.filter(([,m])=>m.correct&&!m.help).length;
  const summary=<p ref={position} tabIndex={-1} role="status">{score}/{total} tự làm đúng · {results.filter(([,m])=>m.help).length} có trợ giúp · {total-results.length} chưa trả lời</p>;
  const again=()=>{moveFocus.current=true;lock.current=false;set({...fresh,retry:true});touch();};
  function update(changes:Partial<Run>){set(old=>({...old,...changes}));touch();}
  function submit(){
    if(mark||lock.current||!s.value.trim())return;
    lock.current=true;
    const correct=q.order?q.order.join('／')===s.value:s.typed?normalized(s.value)===normalized(q.example.answer):s.value===q.answer;
    const help=s.hint>0;
    const marks={...s.marks,[q.id]:{value:s.value,correct,help,typed:s.typed}};
    update({marks});
    if(!s.retry)try{countAttempt(q,correct,help)}catch{setNotice('Không ghi được báo cáo theo mẫu.')}
    const item=prefix+q.id;
    const prior=readStudy().items[item];
    if(!help&&!s.retry&&(!prior||!correct||needsReview(prior))){
      recordStudyItem({id:item,lessonId:prefix+q.unit,topic:'Ngữ pháp',label:q.pattern+' · '+q.meaning,href:quizUrl(q.unit,q.id),correct});
    }
    if(!single&&!mixed&&!s.retry&&Object.keys(marks).length===total){
      recordLesson(unit,Object.entries(marks).map(([entryId,m])=>({entryId,correct:m.correct&&!m.help})),total,false,title);
    }
  }
  if(!ready)return <p>Đang khôi phục…</p>;
  if(done)return <>
    {(error||notice)&&<p role="alert">{error||notice}</p>}{summary}
    <p>{single||mixed?'Lượt ôn riêng không thay điểm cả bài.':results.length<total?'Còn câu bỏ qua. Chưa ghi điểm cả bài.':s.retry?'Lượt củng cố không thay điểm lần đầu.':score/total>=.8?'Đã đạt bài.':'Hãy xem lại những mẫu cần ôn.'}</p>
    {questions.map((q,i)=><details key={q.id}><summary className="cursor-pointer py-2">
      {i+1}. {q.pattern} · {s.marks[q.id]?.help?'Có trợ giúp':s.marks[q.id]?.correct?'Đúng':s.marks[q.id]?'Sai':'Bỏ qua'}
    </summary><p>{q.context} {q.example.ja}</p><p>{q.example.vi}</p><p>{q.usage}</p>
      <p>{q.order?'★ ':''}Đáp án · {s.marks[q.id]?.typed?q.example.answer:q.answer}</p>
      <a href={pointUrl(q.unit,q.point)} onClick={onDismiss} className="underline">Ôn cách dùng</a></details>)}
    <div className="flex flex-wrap gap-3">
      <button className="study-secondary" onClick={again}>Luyện lại không tính điểm</button>
      {!single&&<button className="study-primary" onClick={()=>{moveFocus.current=true;lock.current=false;set(fresh);touch()}}>Bắt đầu lượt mới</button>}
      {single&&<button className="study-primary" onClick={()=>{moveFocus.current=true;lock.current=false;set(fresh);touch()}}>Ôn lượt mới</button>}
      {single&&onFull&&<button className="study-primary" onClick={onFull}>Về bài đầy đủ</button>}
    </div>
  </>;
  const {ja,vi,answer,offset}=q.example;
  const typed=s.typed;
  const pieces=s.value?s.value.split('／'):[];
  const arranged=q.order&&pieces.length===q.order.length;
  return <>
    {(error||notice)&&<p role="alert">{error||notice}</p>}
    <p ref={position} tabIndex={-1} aria-describedby="grammar-instruction" className="text-sm text-emerald-800">{single?'Ôn riêng · ':''}Câu {s.at+1}/{total} · {s.retry?'Củng cố':single||mixed?'Không đổi điểm cả bài':'Tính lần đầu, đạt từ 80% khi làm đủ bài'}</p>
    {q.kind==='form'&&!mark&&!s.hint&&<button className="study-secondary" onClick={()=>update({typed:!typed,value:''})}>{typed?'Trắc nghiệm':'Tự điền tiếng Nhật'}</button>}
    <p id="grammar-instruction" className="font-semibold">{typed?'Điền đúng phần còn thiếu theo bản dịch.':q.kind==='meaning'?'Phần tô đậm diễn đạt ý gì?':q.kind==='form'?'Chọn cách nối phù hợp với chỗ trống theo bản dịch.':q.kind==='star'?'Chọn bốn mảnh theo đúng thứ tự, chú ý vị trí ★.':'Đọc đoạn văn và chọn phần còn thiếu.'}</p>
    {q.context&&<p lang="ja" className="whitespace-pre-line text-lg">{q.context}</p>}
    {q.order&&<div className="space-y-2">
      <p aria-live="polite" aria-atomic="true" className="rounded-lg bg-emerald-50 p-3 text-lg" lang="ja">{q.order.map((_,i)=>
        <span key={i} className="mr-3 inline-block">{i===q.star?'★ ':''}{pieces[i]||'＿＿'}</span>)}</p>
      {!mark&&<button className="study-secondary" disabled={!s.value} onClick={()=>update({value:pieces.slice(0,-1).join('／')})}>Gỡ mảnh cuối</button>}
    </div>}
    {q.kind!=='star'&&<p lang="ja" className="rounded-xl bg-emerald-50 p-4 text-xl leading-9">{ja.slice(0,offset)}<strong className="text-emerald-800 underline">{typed||q.kind==='passage'||q.kind==='form'&&!mark?'（　）':answer}</strong>{ja.slice(offset+answer.length)}</p>}
    {!typed&&q.kind==='form'&&<p>{vi}</p>}
    {typed?<><p>{vi} · {answer.length} ký tự theo câu mẫu</p>
      <input lang="ja" className="w-full rounded-xl border p-3" aria-label="Điền tiếng Nhật" disabled={!!mark}
        value={s.value} onChange={e=>update({value:e.target.value})} onKeyDown={e=>{
          if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229)submit();
        }}/>
      {!mark&&s.hint<3&&<button className="study-secondary" onClick={()=>update({hint:s.hint+1})}>Gợi ý {s.hint+1}/3</button>}
      {s.hint>0&&<p>{q.meaning} {s.hint>1&&q.form} {s.hint>2&&answer}</p>}</>:
      <div className="grid gap-2">{q.options.map(o=><button key={o.text} lang={q.kind==='star'||q.kind==='passage'?'ja':'vi'} disabled={!!mark||!!q.order&&pieces.includes(o.text)}
        className={'rounded-xl border p-3 text-left '+((q.order?pieces.includes(o.text):s.value===o.text)?'border-emerald-800 bg-emerald-50 font-bold':'border-slate-300')}
        aria-pressed={q.order?pieces.includes(o.text):s.value===o.text} onClick={()=>update({value:q.order?[...pieces,o.text].join('／'):o.text})}>{o.text}</button>)}</div>}
    {mark&&<div className="space-y-2 border-t pt-4">
      <p role="status" className="font-bold">{mark.correct?'Chính xác':typed?'Chưa khớp câu mẫu':'Chưa đúng'}{mark.help?' · Có trợ giúp':''} · {q.order?'★ ':''}{typed?answer:q.answer}</p>
      <p>{ja} · {vi}</p><p>{q.usage}</p>
      {!typed&&<details><summary className="cursor-pointer py-2">Giải thích từng lựa chọn</summary>
        {q.options.map(o=><p className="mb-3" key={o.text}><b>{o.text}</b> · {o.reason}</p>)}</details>}
      <a className="underline" onClick={onDismiss} href={pointUrl(q.unit,q.point)}>Xem lại mẫu {q.pattern}</a>
    </div>}
    <div className="flex flex-wrap gap-2">
      {!mark&&<button className="study-primary disabled:opacity-50" disabled={!s.value.trim()||!!q.order&&!arranged} onClick={submit}>Kiểm tra</button>}
      <button className="study-secondary" onClick={()=>{
        moveFocus.current=true;
        lock.current=false;update({at:s.at+1,value:'',hint:0,typed:false});
      }}>{!mark?'Bỏ qua':s.at===total-1?'Xem kết quả':'Câu tiếp'}</button>
    </div>
  </>;
}

'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { base, titleOf, type GrammarLesson, type Question } from '@/lib/grammar';
import { comparisons, examGrammar, translationUrl } from '@/lib/grammarLinks';
import { markGrammarPoint } from '@/lib/grammarPath';
import { LockedGrammar, useGrammarPath } from './GrammarPath';
import { Check, LockKeyhole } from 'lucide-react';
import { useStudyData } from './useStudy';
import { useCardAudio } from './useCardAudio';
import { useNotebook } from './GrammarNotes';
import { DrillButton, DrillDialog } from './GrammarDrill';
import { drillTarget, drillSession } from '@/lib/grammarDrill';
import { GrammarDialog } from './GrammarQuiz';

function Sentence({text,show}:{text:string;show:boolean}){
  return <span lang="ja" className="text-xl leading-[2.3]">{text.split(/(\[[^|]+\|[^\]]+\])/).map((s,i)=>{
    if(!s.startsWith('['))return s;
    const [word,reading]=s.slice(1,-1).split('|');
    return show?<ruby key={i}>{word}<rt aria-hidden="true">{reading}</rt></ruby>:word;
  })}</span>;
}

export function GrammarReader({lesson:l,questions,next}:{lesson:GrammarLesson;questions:Question[];next?:string}){
  const {data,ready:progressReady}=useStudyData();
  const path=useGrammarPath(data);
  const unit=path.lookup.get(l.id);
  const [anchor,setAnchor]=useState('');
  const [ruby,setRuby]=useState(true);
  const audio=useCardAudio(12000);
  const [playing,setPlaying]=useState('');
  const {notes,change,ready,error}=useNotebook();
  const [back,setBack]=useState({point:'',href:''});
  // null is reading mode. An empty target is the whole lesson.
  const [target,setTarget]=useState<string|null>(null);
  const readingUrl=useRef('');
  const fromLink=useRef(false);
  const returnTo=useRef('');
  function practice(question=''){
    const url=new URL(location.href);
    if(target===null){
      readingUrl.current=url.href;
      fromLink.current=false;
    }
    if(question)url.searchParams.set('target',question);
    else url.searchParams.delete('target');
    url.hash='practice';
    history.replaceState(history.state,'',url);
    setTarget(question);
  }
  function dismiss(){
    if(readingUrl.current){
      const url=new URL(readingUrl.current);
      // A drill opened from a report or a reload has no button to restore.
      if(fromLink.current&&!blockedTarget){
        const point=drill?.id??questions.find(q=>q.id===target)?.point;
        returnTo.current=point?'m-'+point:'contents';
        url.hash=returnTo.current;
        setAnchor(point??'');
      }
      history.replaceState(history.state,'',url);
    }
    setTarget(null);
  }
  useEffect(()=>{
    if(target!==null||!returnTo.current)return;
    const section=document.getElementById(returnTo.current);
    returnTo.current='';
    section?.scrollIntoView({block:'start',behavior:'instant'});
    section?.querySelector<HTMLElement>('h2,button')?.focus({preventScroll:true});
  },[target]);

  const title=titleOf(l.id)+' · '+l.title;
  useEffect(()=>{
    if(!progressReady)return;
    const params=new URLSearchParams(location.search);
    const question=params.get('question')||'';
    const attempt=params.get('attempt')||'';
    const match=examGrammar[question];
    if(match?.[0]===l.id&&/^[a-zA-Z0-9_-]+$/.test(attempt))
      setBack({point:match[1],href:'/results/'+attempt+'#answer-'+question});
    function jump(){
      const id=location.hash.slice(1);
      setAnchor(id.startsWith('m-')?id.slice(2):'');
      const url=new URL(location.href);
      if(id==='practice'||(!id&&url.searchParams.has('target'))){
        fromLink.current=true;
        setTarget(url.searchParams.get('target')||'');
        url.searchParams.delete('target');
        url.hash='';
        readingUrl.current=url.href;
        return;
      }
      // An old question link must not reopen its dialog after choosing a reading anchor.
      if(url.searchParams.has('target')){
        url.searchParams.delete('target');
        history.replaceState(history.state,'',url);
      }
      setTarget(null);
      if(id) document.getElementById(id)?.scrollIntoView({behavior:'instant'});
    }
    jump();
    window.addEventListener('hashchange',jump);
    return ()=>window.removeEventListener('hashchange',jump);
  },[l.id,progressReady]);
  if(!progressReady)return <p className="study-page" role="status">Đang đọc tiến độ…</p>;
  const backLink=<Link prefetch={false} className="study-back" href={base}>← Ngữ pháp Try N3</Link>;
  const returnToExam=back.href&&<a className="study-secondary" href={back.href}>← Về câu trong kết quả thi</a>;
  if(!unit?.open)return <div className="study-page !max-w-3xl space-y-4">
    {backLink}
    <LockedGrammar path={path}>{titleOf(l.id)} đang khóa. Hãy đánh dấu đã học lần lượt các mẫu của bài trước.</LockedGrammar>
    {returnToExam}
    {anchor&&translationUrl(anchor)&&<a className="study-secondary" href={translationUrl(anchor)}>← Quay lại bài dịch</a>}
  </div>;
  const drill=l.points.find(p=>drillTarget(p.id)===target);
  const blockedTarget=target!==null&&(target===''?!unit.complete:
    (target.endsWith('-drill') || questions.some(q=>q.id===target))&&!path.questionAvailable(l.id,target));
  const blockedAnchor=anchor&&!unit.available(anchor);
  const count=unit.count;
  const current=l.points[count];
  const message=unit.complete?'Đã học xong bài':count?'Đang học':'Chưa học';
  const practiceButton=<button className="study-primary" aria-haspopup="dialog" onClick={e=>{
    e.currentTarget.focus({preventScroll:true});
    practice();
  }}>Luyện bài</button>;
  return <div className="study-page grammar-reader !max-w-4xl space-y-5 [&_section]:scroll-mt-24 [&_article]:scroll-mt-24">
    {backLink}
    <header className="space-y-2">
      <p className="font-semibold text-emerald-700">{titleOf(l.id)} · {message}</p>
      <h1>{l.title}</h1><p>{l.intro}</p>
      <div className="flex flex-wrap items-center gap-3" role="status">
        <progress aria-label="Tiến độ mẫu ngữ pháp" max={l.points.length} value={count} className="w-36"/>
        <span className="text-sm font-bold text-emerald-800">Đã học {count}/{l.points.length} mẫu</span>
      </div>
      <p className="text-sm text-slate-600">{unit.complete?'Bạn có thể luyện lại bất cứ lúc nào.':'Tích “Đã học mẫu này” ở cuối mỗi mẫu để mở mẫu kế tiếp. Học đủ các mẫu để mở phần Luyện bài và bài sau.'}</p>
    </header>
    {(blockedAnchor||blockedTarget)&&<div className="study-surface space-y-2">
      <p role="status">{blockedTarget?'Chưa mở bài luyện này.':'Mẫu này chưa mở.'} Hãy học lần lượt các mẫu theo thứ tự.</p>
      {current&&<a className="study-secondary" href={'#m-'+current.id}>Học tiếp mẫu {count+1}</a>}
      {returnToExam}
      {blockedAnchor&&translationUrl(anchor)&&<a className="study-secondary" href={translationUrl(anchor)}>← Quay lại bài dịch</a>}
    </div>}
    <nav id="contents" aria-label="Mục lục bài" className="study-surface scroll-mt-24">
      <div className="mb-3 flex flex-wrap gap-2">
        {current?<a className="study-primary" href={'#m-'+current.id}>{count?'Học tiếp':'Bắt đầu'} · Mẫu {count+1}</a>:practiceButton}
        <button className="study-secondary" aria-pressed={ruby} onClick={()=>setRuby(!ruby)}>{ruby?'Ẩn':'Hiện'} furigana</button>
      </div>
      {l.points.map((p,i)=>unit.available(p.id)?
        <a key={p.id} className="try-step" aria-current={i===count?'step':undefined} href={'#m-'+p.id}>
          <span className="try-number">{i<count?<Check size={16} aria-label="Đã học"/>:i+1}</span>
          <span><strong lang="ja">{p.pattern}</strong> · {p.meaning}</span>
        </a>:
        <div key={p.id} className="try-step is-locked">
          <span className="try-number"><LockKeyhole size={14} aria-label="Chưa mở"/></span>
          <span>{i+1}. <strong lang="ja">{p.pattern}</strong> · Mở sau mẫu {i}</span>
        </div>)}
      <p className="mt-3 text-sm text-slate-600">V là động từ, N là danh từ, Aい và Aな là hai nhóm tính từ. “Bỏ ます” nghĩa là lấy phần trước ます của động từ đã chia lịch sự.</p>
      <div className="mt-3 flex flex-wrap gap-4 text-emerald-800 underline">
        <Link prefetch={false} href="/learn/verb-forms">Ôn thể động từ</Link><Link prefetch={false} href="/learn/keigo">Ôn kính ngữ</Link>
      </div>
    </nav>
    {error&&<p role="alert">{error}</p>}
    {l.points.slice(0,count+1).map((p,i)=><article key={p.id} id={'m-'+p.id} className="study-surface space-y-4">
      <p className="text-sm font-bold text-emerald-800">
        {titleOf(l.id)} · Mẫu {i+1}/{l.points.length} · {i<count?'✓ Đã học':'Đang học'}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 tabIndex={-1} id={'heading-'+p.id}><span className="text-emerald-700" lang="ja">{p.pattern}</span> · {p.meaning}</h2>
        <button className="study-secondary" aria-describedby={'heading-'+p.id} aria-pressed={!!notes[p.id]?.saved} disabled={!ready} onClick={()=>change(p.id,{saved:!notes[p.id]?.saved})}>{notes[p.id]?.saved?'Bỏ lưu':'Lưu mẫu'}</button>
      </div>
      <p className="rounded-xl bg-emerald-50 px-4 py-3 font-bold text-emerald-900">{p.form}</p>
      <p className="leading-7">{p.usage}</p>
      {comparisons.filter(([a,b])=>a===p.id||b===p.id).map(([a,b,left,right,note])=>
        <details className="rounded-lg bg-amber-50 p-3" key={a+b}>
          <summary className="cursor-pointer font-semibold">So sánh trong ngữ cảnh</summary>
          <p lang="ja" className="mt-2 text-lg">{left}</p><p lang="ja" className="text-lg">{right}</p><p className="mt-2">{note}</p>
        </details>)}
      {back.point===p.id&&returnToExam}
      {translationUrl(p.id)&&<a className="study-secondary" href={translationUrl(p.id)}>Mở câu trong bài dịch Kyoto</a>}
      {p.examples.map((e,j)=><div key={e.ja} className="border-l-4 border-emerald-100 pl-3">
        <span id={'example-'+p.id+'-'+j}><Sentence text={e.ruby} show={ruby}/></span>
        <div className="flex items-start gap-4">
          <button aria-describedby={'example-'+p.id+'-'+j} className="font-semibold text-emerald-800" onClick={()=>{setPlaying(p.id+'-'+j);audio.speak(e.ja)}}><span aria-hidden="true">▷</span> Nghe</button>
          <details className="min-w-0"><summary aria-describedby={'example-'+p.id+'-'+j} className="cursor-pointer py-2.5">Bản dịch</summary>{e.vi}</details>
        </div>
        {audio.error&&playing===p.id+'-'+j&&<p role="status" className="text-sm text-amber-900">{audio.error}</p>}
      </div>)}
      <details>
        <summary className="cursor-pointer font-semibold text-emerald-800">Tự đặt câu hoặc luyện dịch</summary>
        <p className="py-2">Hãy tự viết một câu dùng {p.pattern}, hoặc dịch câu “{p.examples[1].vi}” sang tiếng Nhật.</p>
        <textarea aria-label={'Bài viết · '+p.pattern+' · '+p.meaning} lang="ja" disabled={!ready} className="w-full rounded-lg border p-3" maxLength={1000}
          value={notes[p.id]?.draft||''} onChange={e=>change(p.id,{draft:e.target.value})}/>
        <p className="text-sm">Lưu nháp theo hồ sơ. Tự đối chiếu, không tính điểm.</p>
        {notes[p.id]?.draft?.trim()&&<details><summary className="cursor-pointer py-2">Xem câu tham khảo</summary>{p.examples[1].ja}</details>}
      </details>
      <DrillButton point={p.id} session={data.sessions[drillSession(l.id,p.id)]}
        open={()=>practice(drillTarget(p.id))}/>
      <div className="try-tick">
        <label className={i<count?'is-complete':''}>
          <input type="checkbox" checked={i<count} disabled={i<count} aria-describedby={'heading-'+p.id}
            onChange={()=>{
              if(blockedTarget)dismiss();
              markGrammarPoint(path.steps,l.id,p.id,title);
            }}/>
          Đã học mẫu này
          {i===count&&<span aria-hidden="true">{l.points[i+1]?'Mở mẫu '+(i+2):'Hoàn thành bài'}</span>}
        </label>
        {i<count&&l.points[i+1]&&<a href={'#m-'+l.points[i+1].id}>Mẫu {i+2} →</a>}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-600"><span>Nguồn kiến thức · {p.source}</span>
        <a className="underline" href="#contents">Mục lục ↑</a></div>
    </article>)}
    {unit.complete&&<section className="study-surface space-y-3">
      <h2>✓ Đã học xong {titleOf(l.id)}</h2>
      <p>{questions.length} câu luyện · Kết quả luyện tập được tính riêng.</p>
      <div className="flex flex-wrap gap-3">
        {practiceButton}
        {next?<Link prefetch={false} className="study-secondary" href={base+'/'+next}>Tiếp theo · {titleOf(next)} →</Link>:
          <Link prefetch={false} className="study-secondary" href={base}>Về tổng ôn Try N3</Link>}
      </div>
    </section>}
    {target!==null&&!blockedTarget&&(drill?
      <DrillDialog key={drill.id} lesson={l.id} point={drill} onDismiss={dismiss}/>:
      <GrammarDialog id={l.id} title={title} questions={questions} target={target}
      onFull={unit.complete?()=>practice():undefined} onDismiss={dismiss}/>)}
  </div>;
}

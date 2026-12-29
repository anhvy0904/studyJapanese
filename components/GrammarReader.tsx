'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { base, prefix, titleOf, type GrammarLesson, type Question } from '@/lib/grammar';
import { comparisons, examGrammar, translationUrl } from '@/lib/grammarLinks';
import { recordLesson, lessonStatus } from '@/lib/study';
import { useStudyData } from './useStudy';
import { useCardAudio } from './useCardAudio';
import { useNotebook } from './GrammarNotes';
import { GrammarDialog } from './GrammarQuiz';

function Sentence({text,show}:{text:string;show:boolean}){
  return <span lang="ja" className="text-xl leading-[2.3]">{text.split(/(\[[^|]+\|[^\]]+\])/).map((s,i)=>{
    if(!s.startsWith('['))return s;
    const [word,reading]=s.slice(1,-1).split('|');
    return show?<ruby key={i}>{word}<rt aria-hidden="true">{reading}</rt></ruby>:word;
  })}</span>;
}

export function GrammarReader({lesson:l,questions,next}:{lesson:GrammarLesson;questions:Question[];next?:string}){
  const {data}=useStudyData();
  const [ruby,setRuby]=useState(true);
  const audio=useCardAudio();
  const [playing,setPlaying]=useState('');
  const {notes,change,ready,error}=useNotebook();
  const [back,setBack]=useState({point:'',href:''});
  // null is reading mode. An empty target is the whole lesson.
  const [target,setTarget]=useState<string|null>(null);
  const readingUrl=useRef('');
  function practice(question=''){
    const url=new URL(location.href);
    if(target===null)readingUrl.current=url.href;
    if(question)url.searchParams.set('target',question);
    else url.searchParams.delete('target');
    url.hash='practice';
    history.replaceState(history.state,'',url);
    setTarget(question);
  }
  function dismiss(){
    if(readingUrl.current)history.replaceState(history.state,'',readingUrl.current);
    setTarget(null);
  }
  const key=prefix+l.id;
  const title=titleOf(l.id)+' · '+l.title;
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    const question=params.get('question')||'';
    const attempt=params.get('attempt')||'';
    const match=examGrammar[question];
    if(match?.[0]===l.id&&/^[a-zA-Z0-9_-]+$/.test(attempt))
      setBack({point:match[1],href:'/results/'+attempt+'#answer-'+question});
    function jump(){
      const id=location.hash.slice(1);
      const url=new URL(location.href);
      if(id==='practice'||url.searchParams.has('target')){
        setTarget(url.searchParams.get('target')||'');
        url.searchParams.delete('target');
        url.hash='';
        readingUrl.current=url.href;
        return;
      }
      setTarget(null);
      if(id) document.getElementById(id)?.scrollIntoView({behavior:'instant'});
    }
    jump();
    window.addEventListener('hashchange',jump);
    return ()=>window.removeEventListener('hashchange',jump);
  },[l.id]);
  return <div className="study-page grammar-reader !max-w-4xl space-y-5 [&_section]:scroll-mt-24 [&_article]:scroll-mt-24">
    <Link className="study-back" href={base}>← Ngữ pháp Try N3</Link>
    <header className="space-y-2">
      <p className="font-semibold text-emerald-700">{titleOf(l.id)} · {lessonStatus(data,key)}</p>
      <h1>{l.title}</h1><p>{l.intro}</p>
      <p className="text-sm text-slate-600">{l.points.length} cách dùng · {questions.length} câu luyện · Ví dụ và bài tập tự biên soạn</p>
    </header>
    <nav id="contents" aria-label="Mục lục bài" className="study-surface scroll-mt-24">
      <div className="mb-3 flex flex-wrap gap-2">
        <button className="study-primary" aria-haspopup="dialog" onClick={()=>practice()}>Luyện bài</button>
        <button className="study-secondary" aria-pressed={ruby} onClick={()=>setRuby(!ruby)}>{ruby?'Ẩn':'Hiện'} furigana</button>
      </div>
      {l.points.map((p,i)=><a key={p.id} className="block border-t py-3 hover:text-emerald-700" href={'#m-'+p.id}>
        {i+1}. <strong lang="ja">{p.pattern}</strong> · {p.meaning}</a>)}
      <p className="mt-3 text-sm text-slate-600">V là động từ, N là danh từ, Aい và Aな là hai nhóm tính từ. “Bỏ ます” nghĩa là lấy phần trước ます của động từ đã chia lịch sự.</p>
      <div className="mt-3 flex flex-wrap gap-4 text-emerald-800 underline">
        <Link href="/learn/verb-forms">Ôn thể động từ</Link><Link href="/learn/keigo">Ôn kính ngữ</Link>
      </div>
    </nav>
    {error&&<p role="alert">{error}</p>}
    {l.points.map((p,i)=><article key={p.id} id={'m-'+p.id} className="study-surface space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={'heading-'+p.id}><span className="text-emerald-700">{i+1}. <span lang="ja">{p.pattern}</span></span> · {p.meaning}</h2>
        <button className="study-secondary" aria-describedby={'heading-'+p.id} aria-pressed={!!notes[p.id]?.saved} disabled={!ready} onClick={()=>change(p.id,{saved:!notes[p.id]?.saved})}>{notes[p.id]?.saved?'Bỏ lưu':'Lưu mẫu'}</button>
      </div>
      <p className="rounded-xl bg-emerald-50 px-4 py-3 font-bold text-emerald-900">{p.form}</p>
      <p className="leading-7">{p.usage}</p>
      {comparisons.filter(([a,b])=>a===p.id||b===p.id).map(([a,b,left,right,note])=>
        <details className="rounded-lg bg-amber-50 p-3" key={a+b}>
          <summary className="cursor-pointer font-semibold">So sánh trong ngữ cảnh</summary>
          <p lang="ja" className="mt-2 text-lg">{left}</p><p lang="ja" className="text-lg">{right}</p><p className="mt-2">{note}</p>
        </details>)}
      {back.point===p.id&&<a className="study-secondary" href={back.href}>← Về câu trong kết quả thi</a>}
      {translationUrl(p.id)&&<a className="study-secondary" href={translationUrl(p.id)}>Mở câu trong bài dịch Kyoto</a>}
      {p.examples.map((e,j)=><div key={e.ja} className="border-l-4 border-emerald-100 pl-3">
        <span id={'example-'+p.id+'-'+j}><Sentence text={e.ruby} show={ruby}/></span>
        <div className="flex items-start gap-4">
          <button aria-describedby={'example-'+p.id+'-'+j} className="font-semibold text-emerald-800" onClick={()=>{setPlaying(p.id);audio.speak(e.ja)}}><span aria-hidden="true">▷</span> Nghe</button>
          <details className="min-w-0"><summary aria-describedby={'example-'+p.id+'-'+j} className="cursor-pointer py-2.5">Bản dịch</summary>{e.vi}</details>
        </div>
      </div>)}
      {audio.error&&playing===p.id&&<p role="status" className="text-sm text-amber-900">{audio.error}</p>}
      <details>
        <summary className="cursor-pointer font-semibold text-emerald-800">Tự đặt câu hoặc luyện dịch</summary>
        <p className="py-2">Hãy tự viết một câu dùng {p.pattern}, hoặc dịch câu “{p.examples[1].vi}” sang tiếng Nhật.</p>
        <textarea aria-label={'Bài viết · '+p.pattern+' · '+p.meaning} lang="ja" disabled={!ready} className="w-full rounded-lg border p-3" maxLength={1000}
          value={notes[p.id]?.draft||''} onChange={e=>change(p.id,{draft:e.target.value})}/>
        <p className="text-sm">Lưu nháp theo hồ sơ. Tự đối chiếu, không tính điểm.</p>
        {notes[p.id]?.draft?.trim()&&<details><summary className="cursor-pointer py-2">Xem câu tham khảo</summary>{p.examples[1].ja}</details>}
      </details>
      <div className="flex flex-wrap gap-2">
        <button aria-describedby={'heading-'+p.id} aria-haspopup="dialog" className="study-secondary" onClick={()=>practice(p.id+'-meaning')}>Ôn nghĩa</button>
        <button aria-describedby={'heading-'+p.id} aria-haspopup="dialog" className="study-secondary" onClick={()=>practice(p.id+'-form')}>Luyện cách nối</button>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-600"><span>Nguồn kiến thức · {p.source}</span>
        <a className="underline" href="#contents">Mục lục ↑</a></div>
    </article>)}
    <button className="study-secondary" onClick={()=>recordLesson(key,undefined,undefined,false,title)}>{data.lessons[key]?.exposed?'Đã xem bài ✓':'Xác nhận đã xem bài'}</button>
    <button className="study-primary" aria-haspopup="dialog" onClick={()=>practice()}>Luyện bài</button>
    {target!==null&&<GrammarDialog id={l.id} title={title} questions={questions} target={target}
      onFull={()=>practice()} onDismiss={dismiss}/>}
    {next&&<Link prefetch={false} className="study-secondary" href={base+'/'+next}>Tiếp theo · {titleOf(next)} →</Link>}
  </div>;
}

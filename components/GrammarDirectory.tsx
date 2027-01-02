'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { base, pointItemIds, pointUrl, prefix, quizUrl, searchKey, titleOf, type IndexLesson } from '@/lib/grammar';
import { needsReview, passedQuiz } from '@/lib/study';
import { grammarCounts, pickReview, type Counts } from '@/lib/grammarReview';
import { useStudyData } from './useStudy';
import { GrammarDialog } from './GrammarQuiz';
import { drillSession, drillTarget, drillSize } from '@/lib/grammarDrill';
import { useGrammarPath } from './GrammarPath';
import { Check, LockKeyhole, ListPlus, ListChecks } from 'lucide-react';
import { useNotebook } from './GrammarNotes';

export function GrammarDirectory({lessons}:{lessons:IndexLesson[]}) {
  const {data,ready}=useStudyData();
  const path=useGrammarPath(data);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('Tất cả');
  const {notes,error,change,ready:notesReady}=useNotebook();
  const [scope,setScope]=useState<string[]>([]);
  const [practice,setPractice]=useState<IndexLesson>();
  function toggleLesson(id:string){
    setScope(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  }
  const [limit,setLimit]=useState(10);
  const [counts,setCounts]=useState<Counts>({});
  const [notice,setNotice]=useState('');
  useEffect(()=>{try{setCounts(grammarCounts())}catch{setNotice('Không đọc được báo cáo cục bộ.')}},[data]);
  const term=searchKey(query);
  const shown=lessons.map(l=>{
    const all=/^(?:bai)?\d+$/.test(term)
      ? Number(term.replace('bai',''))===Number(l.id)
      : searchKey(titleOf(l.id)+' '+l.title).includes(term);
    return {...l,points:l.points.filter(p=>{
      const items=[...pointItemIds(p.id),prefix+drillTarget(p.id)].map(id=>data.items[id]).filter(Boolean);
      return (all||[p.pattern,p.meaning,p.reading].some(t=>searchKey(t).includes(term)))&&
        (filter==='Tất cả'||(filter==='Đã lưu'&&notes[p.id]?.saved)||(filter==='Từng sai'&&items.some(i=>i.mistakes))||
          (filter==='Đến hạn'&&items.some(i=>needsReview(i))));
    })};
  }).filter(l=>l.points.length);
  const picks=pickReview(shown.filter(l=>!scope.length||scope.includes(l.id)).map(l=>({
    ...l,points:l.points.filter(p=>path.lookup.get(l.id)?.learned(p.id)),
  })),data,limit,path.questionAvailable);
  const selected=lessons.filter(l=>scope.includes(l.id));
  const reviewUrl=base+'/review?ids='+picks.map(p=>p.id).join(',');
  const {done,next}=path;
  if(!ready)return <p className="study-page" role="status">Đang đọc tiến độ…</p>;

  return <div className="study-page space-y-5">
    <Link className="study-back" prefetch={false} href="/learn">← Học bài</Link>
    <header className="space-y-2">
      <p className="text-sm font-bold text-emerald-700">文法 · JLPT N3</p>
      <h1>Ngữ pháp Try N3</h1>
      <p>Đã học {done}/{lessons.length} bài · {lessons.reduce((n,l)=>n+l.points.length,0)} cách dùng</p>
      <progress className="w-full" aria-label="Tiến độ Try N3" max={lessons.length||1} value={done}/>
    </header>
    {next&&<section className="try-continue">
      <div>
        <h2>{titleOf(next.id)} · Mẫu {next.count+1}/{next.points.length}</h2>
        <p>Tích “Đã học mẫu này” để mở mẫu tiếp theo. Học đủ các mẫu sẽ mở bài sau.</p>
      </div>
      <Link className="study-primary" prefetch={false} href={next.href}>{done||next.count?'Học tiếp':'Bắt đầu học'} →</Link>
    </section>}
    <section className="study-surface space-y-3">
      <label className="block font-semibold" htmlFor="grammar-query">Tra mẫu, nghĩa hoặc số bài</label>
      <input type="search" id="grammar-query" className="w-full rounded-xl border p-3" placeholder="うちに, trong lúc, bài 14…" value={query} onChange={e=>setQuery(e.target.value)} />
      <div className="flex flex-wrap gap-2">{['Tất cả','Đã lưu','Từng sai','Đến hạn'].map(f=>
        <button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)} className={filter===f?'study-primary':'study-secondary'}>{f}</button>)}</div>
      {error&&<p role="alert">{error}</p>}
    </section>
    <details className="study-surface">
      <summary className="cursor-pointer font-bold">Tổng ôn theo bài · {scope.length>0&&scope.length+' bài · '}{picks.length} câu</summary>
      <p className="my-3 text-sm">Chọn những bài muốn ôn chung. Nếu không chọn bài, bạn sẽ ôn tất cả mẫu đã tích trong kết quả đang lọc. Mỗi mẫu có một câu, ưu tiên mẫu từng sai hoặc đến hạn.</p>
      <div className="flex flex-wrap gap-3">{lessons.filter(l=>{
        const unit=path.lookup.get(l.id);
        return unit?.open&&unit.count>0;
      }).map(l=><label className="py-2" key={l.id}>
        <input type="checkbox" checked={scope.includes(l.id)} onChange={()=>toggleLesson(l.id)}/> {titleOf(l.id)}</label>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label>Số câu tối đa <select className="rounded border p-2" value={limit} onChange={e=>setLimit(Number(e.target.value))}>
          {[5,10,20,30].map(n=><option key={n}>{n}</option>)}</select></label>
        {!!picks.length&&<Link prefetch={false} className="study-primary" href={reviewUrl}>Ôn {picks.length} câu</Link>}
        {!picks.length?'Chưa có mẫu đã học phù hợp.':!picks.some(p=>p.fresh)?'Đang luyện lại câu đã gặp.':null}
      </div>
    </details>
    <details className="study-surface">
      <summary className="cursor-pointer font-bold">Báo cáo theo mẫu</summary>
      {notice&&<p>{notice}</p>}
      {!Object.keys(counts).length&&!Object.values(data.sessions).some(s=>s.drill)&&<p className="mt-2">Làm một câu để bắt đầu ghi nhận. Số liệu hiển thị theo lượt, không xếp hạng.</p>}
      {shown.flatMap(l=>l.points.filter(p=>path.lookup.get(l.id)?.available(p.id)).map(p=>{
        const entries=pointItemIds(p.id).map(k=>k.slice(prefix.length)).filter(k=>counts[k]&&path.questionAvailable(l.id,k));
        const session=data.sessions[drillSession(l.id,p.id)];
        if(!entries.length&&!session?.drill)return null;
        return <div className="mt-3 border-t pt-3" key={p.id}><b>{p.pattern} · {p.meaning}</b>
          {session?.drill&&<p className="my-2 text-sm">
            <a className="font-semibold text-emerald-800 underline" href={quizUrl(l.id,drillTarget(p.id))}>
              {session.total===drillSize?'Trắc nghiệm 20 câu':'Ôn câu sai'}
            </a>
            {' · '}{session.drill.checked}/{session.total} đã trả lời · {session.drill.correct} đúng
          </p>}
          {entries.map(id=><p className="my-2 text-sm" key={id}>
            <a className="font-semibold text-emerald-800 underline" href={quizUrl(l.id,id)}>
              {id.endsWith('-meaning')?'Nhận nghĩa':id.endsWith('-form')?'Cách nối':id.endsWith('-star')?'Sắp xếp':'Đọc đoạn'}</a>
            {' · '}{counts[id].right} tự làm đúng · {counts[id].help} trợ giúp · {counts[id].wrong} sai
          </p>)}</div>;
      }))}
    </details>
    {!shown.length&&<p role="status">{lessons.length?'Chưa có mẫu phù hợp với bộ lọc.':'Chưa có bài được phát hành.'}</p>}
    {selected.length>0&&<aside className="try-selection" aria-label="Các bài đã chọn">
      <p role="status">Tổng ôn · {selected.map(l=>titleOf(l.id)).join(', ')}</p>
      <div className="flex flex-wrap gap-2">
        {picks.length>0?<Link prefetch={false} className="study-primary" href={reviewUrl}>Ôn {picks.length} câu</Link>
          :<span>Không có mẫu đã học khớp bộ lọc.</span>}
        <button className="study-secondary" onClick={()=>setScope([])}>Bỏ chọn tất cả</button>
      </div>
    </aside>}
    <div className="grid items-start gap-4 md:grid-cols-2">{shown.map(l=>{
      const unit=path.lookup.get(l.id)!;
      const selectedHere=scope.includes(l.id);
      const index=lessons.findIndex(entry=>entry.id===l.id);
      const previous=lessons[index-1];
      const lesson=data.lessons[prefix+l.id];
      const canSelect=unit.open&&unit.count>0;
      return <article className={'study-surface min-w-0 space-y-3 try-unit'+(!unit.open?' is-locked':'')} key={l.id} data-unit={l.id}>
        <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-emerald-800">
          <span>{titleOf(l.id)}</span>
          {!unit.open?<span className="flex items-center gap-1 text-slate-600"><LockKeyhole size={14}/>Chưa mở</span>:
            <span>{unit.complete?'✓ Hoàn thành':unit.count?'Đang học':'Chưa học'} · {unit.count}/{unit.points.length} mẫu</span>}
        </div>
        <h2 id={'lesson-'+l.id}>{unit.open?<Link prefetch={false} href={unit.href}>{l.title}</Link>:l.title}</h2>
        {!unit.open?<div className="space-y-2 text-sm text-slate-600">
          <p>Hoàn thành {previous&&titleOf(previous.id)} để mở bài này · {unit.points.length} mẫu</p>

        </div>:<>
          <p className="text-sm text-slate-600">{l.intro}</p>
          {lesson?.accuracy!==undefined&&<p className="text-sm font-bold text-emerald-800">Luyện bài · {passedQuiz(lesson)?'Đã đạt':'Cần ôn'} · Lần gần nhất {Math.round(lesson.accuracy*100)}%</p>}
          <div className="try-outline">{l.points.map(p=>{
            const number=unit.points.indexOf(p.id)+1;
            return unit.available(p.id)?
              <Link key={p.id} prefetch={false} className="try-step" href={pointUrl(l.id,p.id)}
                aria-current={unit.current===p.id?'step':undefined}>
                <span className="try-number">{unit.learned(p.id)?<Check aria-label="Đã học" size={16}/>:number}</span>
                <span><strong lang="ja">{p.pattern}</strong> · {p.meaning}</span>
              </Link>:
              <div key={p.id} className="try-step is-locked">
                <span className="try-number"><LockKeyhole size={14} aria-label="Chưa mở"/></span>
                <span>{number}. <strong lang="ja">{p.pattern}</strong> · Mở sau mẫu {number-1}</span>
              </div>;
          })}</div>
          <div className="flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-3">
            {unit.complete?<button className="study-primary" aria-haspopup="dialog" aria-describedby={'lesson-'+l.id} onClick={()=>setPractice(l)}>Luyện bài</button>
              :<Link className="study-primary" prefetch={false} href={unit.href}>Học mẫu {unit.count+1} →</Link>}
            {canSelect&&<div className="try-help">
              <button className="study-secondary" aria-pressed={selectedHere} aria-describedby={'help-'+l.id+' lesson-'+l.id}
                onClick={()=>toggleLesson(l.id)}>
                {selectedHere?<ListChecks size={17}/>:<ListPlus size={17}/>}
                {selectedHere?'Bỏ khỏi tổng ôn':'Thêm vào tổng ôn'}
              </button>
              <span id={'help-'+l.id} role="tooltip">{selectedHere?'Bỏ bài khỏi lượt ôn chung. Tiến độ vẫn được giữ.':'Ôn chung các mẫu đã học của bài này với những bài bạn chọn.'}</span>
            </div>}
          </div>
          {selectedHere&&<div className="text-sm text-emerald-800" role="status">
            Đã chọn {scope.length} bài để tổng ôn. {picks.length>0&&<Link className="font-bold underline" prefetch={false} href={reviewUrl}>Bắt đầu ôn {picks.length} câu →</Link>}
          </div>}
        </>}
        {(term || filter==='Đã lưu') && l.points.map(p=><section key={p.id} className="lookup-note space-y-2">
          <h3><strong lang="ja">{p.pattern}</strong> · {p.meaning}</h3>
          <p>Cách nối · {p.form}</p>
          <p lang="ja">{p.sample.ja}</p><p className="text-sm">{p.sample.vi}</p>
          <button disabled={!notesReady || !!error} className="study-secondary" aria-pressed={!!notes[p.id]?.saved}
            onClick={()=>change(p.id,{saved:!notes[p.id]?.saved})}>{notes[p.id]?.saved?'Bỏ lưu':'Lưu để xem sau'}</button>
        </section>)}
      </article>;
    })}</div>
    {practice&&path.lookup.get(practice.id)?.complete&&<GrammarDialog key={practice.id} id={practice.id} title={titleOf(practice.id)+' · '+practice.title} onDismiss={()=>setPractice(undefined)}/>}
  </div>;
}

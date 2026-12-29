'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { base, pointItemIds, pointUrl, prefix, quizUrl, searchKey, titleOf, type IndexLesson } from '@/lib/grammar';
import { lessonStatus, needsReview, passedQuiz } from '@/lib/study';
import { grammarCounts, pickReview, type Counts } from '@/lib/grammarReview';
import { useStudyData } from './useStudy';
import { GrammarDialog } from './GrammarQuiz';
import { useNotebook } from './GrammarNotes';

export function GrammarDirectory({lessons}:{lessons:IndexLesson[]}) {
  const {data}=useStudyData();
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('Tất cả');
  const {notes,error}=useNotebook();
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
      const items=pointItemIds(p.id).map(id=>data.items[id]).filter(Boolean);
      return (all||[p.pattern,p.meaning,p.reading].some(t=>searchKey(t).includes(term)))&&
        (filter==='Tất cả'||(filter==='Đã lưu'&&notes[p.id]?.saved)||(filter==='Từng sai'&&items.some(i=>i.mistakes))||
          (filter==='Đến hạn'&&items.some(i=>needsReview(i))));
    })};
  }).filter(l=>l.points.length);
  const picks=pickReview(shown.filter(l=>!scope.length||scope.includes(l.id)),data,limit);
  const done=lessons.filter(l=>passedQuiz(data.lessons[prefix+l.id])).length;
  return <div className="study-page space-y-5">
    <Link className="study-back" href="/learn">← Học bài</Link>
    <header className="space-y-2">
      <p className="text-sm font-bold text-emerald-700">文法 · JLPT N3</p>
      <h1>Ngữ pháp Try N3</h1>
      <p>Đã đạt {done}/{lessons.length} bài · {lessons.reduce((n,l)=>n+l.points.length,0)} cách dùng</p>
    </header>
    <section className="study-surface space-y-3">
      <label className="block font-semibold" htmlFor="grammar-query">Tra mẫu, nghĩa hoặc số bài</label>
      <input type="search" id="grammar-query" className="w-full rounded-xl border p-3" placeholder="うちに, trong lúc, bài 14…" value={query} onChange={e=>setQuery(e.target.value)} />
      <div className="flex flex-wrap gap-2">{['Tất cả','Đã lưu','Từng sai','Đến hạn'].map(f=>
        <button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)} className={filter===f?'study-primary':'study-secondary'}>{f}</button>)}</div>
      {error&&<p role="alert">{error}</p>}
    </section>
    <details className="study-surface">
      <summary className="cursor-pointer font-bold">Tổng ôn theo bài · {scope.length>0&&scope.length+' bài · '}{picks.length} câu</summary>
      <p className="my-3 text-sm">Ưu tiên mẫu sai và đến hạn trong kết quả đang lọc. Mỗi mẫu lấy một câu. Để trống phạm vi để chọn tất cả.</p>
      <div className="flex flex-wrap gap-3">{lessons.map(l=><label className="py-2" key={l.id}>
        <input type="checkbox" checked={scope.includes(l.id)} onChange={()=>toggleLesson(l.id)}/> {titleOf(l.id)}</label>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label>Số câu tối đa <select className="rounded border p-2" value={limit} onChange={e=>setLimit(Number(e.target.value))}>
          {[5,10,20,30].map(n=><option key={n}>{n}</option>)}</select></label>
        {!!picks.length&&<Link prefetch={false} className="study-primary" href={base+'/review?ids='+picks.map(p=>p.id).join(',')}>Ôn {picks.length} câu</Link>}
        {!picks.length?'Không có mẫu phù hợp.':!picks.some(p=>p.fresh)?'Đang luyện lại câu đã gặp.':null}
      </div>
    </details>
    <details className="study-surface">
      <summary className="cursor-pointer font-bold">Báo cáo theo mẫu</summary>
      {notice&&<p>{notice}</p>}
      {!Object.keys(counts).length&&<p className="mt-2">Làm một câu để bắt đầu ghi nhận. Số liệu hiển thị theo lượt, không xếp hạng.</p>}
      {shown.flatMap(l=>l.points.map(p=>{
        const entries=pointItemIds(p.id).map(k=>k.slice(prefix.length)).filter(k=>counts[k]);
        if(!entries.length)return null;
        return <div className="mt-3 border-t pt-3" key={p.id}><b>{p.pattern} · {p.meaning}</b>
          {entries.map(id=><p className="my-2 text-sm" key={id}>
            <a className="font-semibold text-emerald-800 underline" href={quizUrl(l.id,id)}>
              {id.endsWith('-meaning')?'Nhận nghĩa':id.endsWith('-form')?'Cách nối':id.endsWith('-star')?'Sắp xếp':'Đọc đoạn'}</a>
            {' · '}{counts[id].right} tự làm đúng · {counts[id].help} trợ giúp · {counts[id].wrong} sai
          </p>)}</div>;
      }))}
    </details>
    {!shown.length&&<p role="status">{lessons.length?'Chưa có mẫu phù hợp với bộ lọc.':'Chưa có bài được phát hành.'}</p>}
    <div className="grid gap-4 md:grid-cols-2">{shown.map(l=>
      <article className="study-surface min-w-0 space-y-3" key={l.id}>
        <div className="flex flex-wrap justify-between gap-2 text-sm font-bold text-emerald-700">
          <span>{titleOf(l.id)}</span><span>{lessonStatus(data,prefix+l.id)}</span>
        </div>
        <h2 id={'lesson-'+l.id}><Link prefetch={false} href={base+'/'+l.id}>{l.title} →</Link></h2>
        <p className="text-sm text-slate-600">{l.intro}</p>
        <div className="flex flex-wrap gap-2">{l.points.map(p=><Link key={p.id} prefetch={false} className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-900 hover:bg-emerald-100"
          href={pointUrl(l.id,p.id)}>{p.pattern} <span className="text-sm">· {p.meaning}</span></Link>)}</div>
        <div className="flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-3">
          <button className="study-primary" aria-haspopup="dialog" aria-describedby={'lesson-'+l.id} onClick={()=>setPractice(l)}>Luyện bài</button>
          <button className="study-secondary" aria-pressed={scope.includes(l.id)} aria-describedby={'lesson-'+l.id}
            onClick={()=>toggleLesson(l.id)}>{scope.includes(l.id)?'Bỏ khỏi tổng ôn':'Thêm bài'}</button>
          {scope.includes(l.id)&&<span role="status" className="text-sm text-emerald-800">Đã chọn {scope.length} bài để tổng ôn</span>}
        </div>
      </article>)}</div>
    {practice&&<GrammarDialog key={practice.id} id={practice.id} title={titleOf(practice.id)+' · '+practice.title} onDismiss={()=>setPractice(undefined)}/>}
  </div>;
}

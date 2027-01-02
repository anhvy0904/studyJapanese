'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {dialogues} from '@/lib/dialogues';
import {recordStudyItem} from '@/lib/study';
import {useSessionSnapshot,useStudySession} from '@/components/useStudy';
import {DownloadLesson} from '@/components/DownloadLesson';

type Run={started:string;index:number;exam:boolean;played:number[];answers:Record<number,number>};
const initial:Run={started:'',index:0,exam:false,played:[],answers:{}};

export default function ListeningPage(){
  const [run,set]=useState(initial);
  const [speed,changeSpeed]=useState(1);
  const [notice,say]=useState('');
  const [playing,setPlaying]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  const {ready,error}=useSessionSnapshot('jlptn3:v2:session:listening',run,set,(v):v is Run=>{
    const r=v as Run;
    return !!r && Number.isInteger(r.index)&&!!dialogues[r.index]&&Array.isArray(r.played)&&
      typeof r.started==='string'&&!!r.answers&&typeof r.answers==='object'&&typeof r.exam==='boolean';
  });
  const {index,exam,answers}=run;
  const dialogue=dialogues[index];
  const done=answers[index]!==undefined;
  const locked=exam&&run.played.includes(index);
  const total=Object.keys(answers).length;
  const href='/learn/listening?part='+(index+1);
  const touch=useStudySession({id:'listening',topic:'Nghe',title:dialogue.title,mode:'listen',href,
    position:index,total:dialogues.length,finished:total===dialogues.length},ready);
  useEffect(()=>{
    if(!ready)return;
    const i=Number(new URLSearchParams(window.location.search).get('part'))-1;
    if(dialogues[i])set(r=>({...r,index:i}));
  },[ready]);
  function move(i:number,restart=false){
    audio.current?.pause();setPlaying(false);say('');
    set(restart?{...initial,exam,index:i,started:new Date().toISOString()}:{...run,index:i});
    window.history.replaceState(window.history.state,'','/learn/listening?part='+(i+1));
  }
  async function play(){
    const player=audio.current;
    if(!player||locked||playing)return;
    say('');setPlaying(true);
    player.currentTime=0;player.playbackRate=exam?1:speed;
    try{await player.play();touch();
      set(r=>({...r,started:r.started||new Date().toISOString(),played:Array.from(new Set([...r.played,index]))}));
    }catch{setPlaying(false);say('Chưa phát được âm thanh. Hãy thử lại.');}
  }
  function answer(choice:number){
    if(done||!run.played.includes(index))return;
    touch();audio.current?.pause();setPlaying(false);
    set({...run,answers:{...answers,[index]:choice}});
    recordStudyItem({id:'listening:'+index,topic:'Nghe',label:dialogue.title,lessonId:'listening',href,correct:choice===dialogue.answer,
      response:{chosen:dialogue.options[choice],expected:dialogue.options[dialogue.answer],context:dialogue.question}});
  }
  return <div className="study-page space-y-5">
    <Link className="study-back" href="/exams">← Luyện đề</Link>
    <h1>Luyện nghe N3</h1>
    <p>10 hội thoại tự biên soạn · Giọng tổng hợp · Bản thử nghiệm, điểm riêng.</p>
    <section className="study-surface space-y-4">
      {error&&<p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <select aria-label="Chế độ nghe" className="study-select max-w-xs" value={exam?'exam':'learn'}
          disabled={!ready||run.played.length>0} onChange={e=>set({...run,exam:e.target.value==='exam'})}>
          <option value="learn">Học · Phát lại tùy ý</option><option value="exam">Thi · Một lần mỗi đoạn</option>
        </select>
        <button className="study-secondary" onClick={()=>{if(!run.played.length||window.confirm('Bắt đầu lượt nghe mới? Kết quả cũ vẫn có trong lịch sử học.'))move(0,true);}}>Lượt mới</button>
      </div>
      <p>Đã trả lời {total}/10 · Đúng {dialogues.filter((d,i)=>answers[i]===d.answer).length} câu</p>
      <div className="flex flex-wrap gap-2">{dialogues.map((d,i)=><button key={i} className={index===i?'study-primary':'study-secondary'}
        aria-label={'Đoạn '+(i+1)} onClick={()=>move(i)} disabled={playing&&exam}>{i+1}{answers[i]!==undefined?' ✓':''}</button>)}</div>
      <h2 lang="ja">{index+1}. {dialogue.title}</h2>
      <p lang="ja">{dialogue.question}</p>
      <audio key={'audio-'+index} ref={audio} src={dialogue.src} preload="metadata" onEnded={()=>setPlaying(false)}
        onError={()=>{setPlaying(false);say('Lỗi tải tệp nghe. Kiểm tra mạng rồi thử lại.');}}/>
      <div className="flex flex-wrap gap-2">
        <button className="study-primary" disabled={!ready||!!error||playing||locked} onClick={play}>{playing?'Đang phát…':locked?'Đã phát một lần':run.played.includes(index)?'Nghe lại':'Nghe hội thoại'}</button>
        {!exam&&<>
          <select className="study-select max-w-32" aria-label="Tốc độ nghe" value={speed} onChange={e=>{
            const n=Number(e.target.value);changeSpeed(n);if(audio.current)audio.current.playbackRate=n;
          }}>{[0.75,1,1.25].map(n=><option key={n} value={n}>{n}×</option>)}</select>
          <button className="study-secondary" disabled={!playing} onClick={()=>{const a=audio.current;if(a)a.currentTime=Math.max(0,a.currentTime-5);}}>Lùi 5 giây</button>
        </>}
      </div>
      {notice&&<p role="alert">{notice}</p>}
      <div className="grid gap-2 sm:grid-cols-2">{dialogue.options.map((o,i)=><button key={i} lang="ja"
        className={answers[index]===i?'study-primary':'study-secondary'} disabled={done||!run.played.includes(index)||(exam&&playing)}
        onClick={()=>answer(i)}>{i+1}. {o}</button>)}</div>
      {done&&<div className="space-y-3 rounded-xl bg-emerald-50 p-4">
        <strong>{answers[index]===dialogue.answer?'Chính xác':'Cần ôn'} · Đáp án {dialogue.answer+1}</strong>
        <p>{dialogue.why}</p>
        <details><summary>Lời thoại</summary>{dialogue.lines.map((line,i)=><p className="mt-2" lang="ja" key={i}>{i%2?'B':'A'} · {line}</p>)}</details>
        {index<9&&<button className="study-primary" onClick={()=>move(index+1)}>Đoạn tiếp</button>}
      </div>}
      {!exam&&<DownloadLesson key={'pack-'+index} part={index} title={'Nghe N3 · '+dialogue.title}/>}
    </section>
    <a className="study-back text-sm" href="/listening/credits.txt">Giọng Mei · MMDAgent · CC BY 3.0</a>
  </div>;
}

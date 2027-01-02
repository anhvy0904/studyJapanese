'use client';
import {useState} from 'react';
import Link from 'next/link';
import {savePersonalCard} from '@/lib/storage';

export function SaveCard({source,entry}:{source:string;entry?:{word:string;reading:string;meaning:string}}) {
  const [saved,setSaved]=useState('');
  const [error,setError]=useState('');
  function save(word:string,reading:string,meaning:string) {
    try{setSaved(savePersonalCard(word,reading,meaning,source).word);setError('');}
    catch(e){setError((e as Error).message);}
  }
  const status=<>{error&&<p role="alert">{error}</p>}
    {saved&&<Link className="study-back" href="/flashcards">Đã lưu {saved} · Xem thẻ cá nhân</Link>}</>;
  return entry?<div className="text-sm">
    {saved?status:<><button className="study-secondary" onClick={()=>save(entry.word,entry.reading,entry.meaning)}>+ Thẻ cá nhân</button>{status}</>}
  </div>:<details className="mt-4 text-sm">
    <summary className="cursor-pointer font-bold">+ Thẻ cá nhân từ bài đọc</summary>
    <form className="space-y-2 py-2" onSubmit={e=>{
      e.preventDefault();const form=e.currentTarget;
      const data=new FormData(form);
      save(String(data.get('word')),String(data.get('reading')),String(data.get('meaning')));
    }} onInput={()=>setSaved('')}>
      <label className="block">Từ trong đoạn đọc<input name="word" className="study-select" required maxLength={100}/></label>
      <label className="block">Cách đọc<input name="reading" className="study-select" maxLength={100}/></label>
      <label className="block">Nghĩa tiếng Việt<input name="meaning" className="study-select" required maxLength={300}/></label>
      <button className="study-secondary">Lưu thẻ</button>
      {status}
    </form>
  </details>;
}

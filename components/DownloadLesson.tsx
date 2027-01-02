'use client';
import {useEffect,useState} from 'react';
import {useProgressStatus} from './AccountProvider';
import {bundleCache} from '@/lib/offlineStudy';
import {dialogues} from '@/lib/dialogues';
import type {Course} from '@/lib/vocabulary';
import type {StudyEntry} from '@/lib/onomatopoeia';

export function DownloadLesson({title,course,section,part}:{title:string;course?:Course;section?:string;part?:number}){
  const path='/offline-packs/'+(part!==undefined?'listening/'+part:course+'/'+section);
  const [downloaded,set]=useState(false);
  const [busy,start]=useState(false);
  const [error,report]=useState('');
  const {status}=useProgressStatus();
  useEffect(()=>{
    if('caches' in window)void caches.open(bundleCache).then(c=>c.match(path)).then(r=>set(!!r)).catch(()=>{});
  },[path]);
  async function download(){
    start(true);report('');
    try{
      if(!navigator.serviceWorker||!window.caches)throw Error();
      await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,8000))]);
      const cache=await caches.open(bundleCache);
      if(part!==undefined){
        const d=dialogues[part];
        const response=await fetch(d.src,{credentials:'omit'});
        if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/'))throw Error();
        const audio=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;
          void response.blob().then(blob=>reader.readAsDataURL(blob),reject);
        });
        await cache.put(path,Response.json({title,part,dialogue:d,audio}));
      }else{
        const response=await fetch('/api/lessons/'+course+'/'+section,{credentials:'omit'});
        if(!response.ok)throw Error();
        const {entries}:{entries:StudyEntry[]}=await response.json();
        if(!entries?.length)throw Error();
        await cache.put(path,Response.json({title,course,section,entries:entries.map(({id,word,meaning,reading,practiceExample})=>
          ({entryId:id,word,meaning,reading,example:practiceExample?.ja}))}));
      }
      set(true);
    }catch{report('Chưa tải được. Kiểm tra kết nối, dung lượng và quyền lưu ngoại tuyến.');}
    finally{start(false);}
  }
  return <div className="space-y-2 text-sm">
    <div className="flex flex-wrap gap-2 items-center">
      <button className="study-secondary" disabled={busy} onClick={download}>{busy?'Đang tải…':downloaded?'Tải lại bài':'Tải bài ngoại tuyến'}</button>
      {downloaded&&<a className="study-back" href="/offline.html">Mở kho ngoại tuyến</a>}
    </div>
    <p role="status">{error||(downloaded?'Đã tải bài · '+(status==='saved'?'Đã đồng bộ tiến độ':'Đã lưu trên máy'):
      part!==undefined?'Bao gồm tệp nghe MP3 và lời thoại.':'Gồm từ, ví dụ và luyện nghĩa. Cần giọng Nhật đã cài để nghe khi mất mạng.')}</p>
  </div>;
}

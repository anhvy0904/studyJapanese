'use client';
import {useState} from 'react';
import {snapshot,guestSnapshot,restoreProgress,type ProgressBackup} from '@/lib/progressBackup';
import {mergeProgress} from '@/lib/mergeProgress';
import {currentLearner} from '@/lib/learnerStorage';
import {protectLocal} from '@/lib/syncCache';
import {STUDY_KEY} from '@/lib/study';
import {useProgressStatus} from './AccountProvider';

export function GuestImport({id}:{id:string}) {
  const [preview,setPreview]=useState<ProgressBackup>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const {sync}=useProgressStatus();
  const raw=preview?.entries;
  const study=JSON.parse(raw?.[STUDY_KEY] || '{}');
  async function confirm(){
    if(!preview||busy)return;
    setBusy(true);
    try{
      await sync();
      const before=snapshot(id);
      await protectLocal(before);
      if(!currentLearner(id)||JSON.stringify(guestSnapshot().entries)!==JSON.stringify(preview.entries))
        throw Error('Dữ liệu đã đổi. Vui lòng xem trước lại.');
      const merged=mergeProgress({},preview.entries,before.entries);
      restoreProgress({...before,...merged},before);
      setPreview(undefined);
      await sync();
      window.location.reload();
    }catch(e){setMessage((e as Error).message);}
    finally{setBusy(false);}
  }
  return <section className="study-surface space-y-3">
    <h2>Dữ liệu khách trên máy này</h2>
    <p>Mặc định giữ riêng. Chỉ gộp nếu bạn là người đã học trên máy này. Bản khách sẽ được giữ lại.</p>
    <button disabled={busy} className="study-secondary" onClick={()=>{
      try{setPreview(guestSnapshot());setMessage('');}catch(e){setMessage((e as Error).message);}
    }}>Xem trước dữ liệu khách</button>
    {raw&&<div className="space-y-2">
      <p>{Object.keys(raw).length} nhóm · {Object.keys(study.items||{}).length} mục học · {JSON.parse(raw['jlptn3:v1:attempts']||'[]').length} lượt thi · {JSON.parse(raw['jlptn3:v1:flashcards_list']||'[]').length} thẻ</p>
      <p>Phiên trùng sẽ giữ lượt đã đi xa hơn. Bản cũ của tài khoản được lưu trên máy trước khi gộp.</p>
      <div className="flex flex-wrap gap-2"><button disabled={busy} className="study-primary" onClick={()=>setPreview(undefined)}>Giữ riêng</button>
      <button disabled={busy} className="study-secondary" onClick={confirm}>Xác nhận gộp vào tài khoản</button></div>
    </div>}
    {message&&<p role="status">{message}</p>}
  </section>;
}

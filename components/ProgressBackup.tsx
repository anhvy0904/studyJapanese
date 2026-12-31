'use client';

import {useState} from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import {mergeProgress} from '@/lib/mergeProgress';
import {localCopies,protectLocal,type LocalCopy} from '@/lib/syncCache';
import {previousVersions,previousBackup,syncMessage,type CopyInfo} from '@/lib/progressSync';
import {useAccount,useProgressStatus} from './AccountProvider';
import {restoreProgress,snapshot,validateBackup,type ProgressBackup as Copy} from '@/lib/progressBackup';

function download(data:Copy) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='jlpt-'+data.exportedAt.replace(/[:.]/g,'-')+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function describe(data:Copy) {
  const study=JSON.parse(data.entries['jlptn3:v2:study'] || '{}');
  const count=(name:string)=>JSON.parse(data.entries['jlptn3:v1:'+name]||'[]').length;
  return Object.keys(study.days||{}).length+' ngày · '+count('attempts')+' lượt làm · '+count('flashcards_list')+' thẻ · '+Object.keys(data.entries).length+' nhóm dữ liệu';
}
type Preview={before:Copy; incoming:Copy};
const dateLabel=(time:number)=>new Date(time).toLocaleString('vi-VN');

export default function ProgressBackup() {
  const {user}=useAccount();
  const {status,sync}=useProgressStatus();
  const id=user?.id??null;
  const [preview,setPreview]=useState<Preview>();
  const [copies,setCopies]=useState<LocalCopy[]>([]);
  const [history,setHistory]=useState<CopyInfo[]>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const warning=['auth','invalid','large','offline','storage','retry'].includes(status);
  async function run(fn:()=>Promise<void>|void) {
    setBusy(true);setMessage('');
    try { await fn(); }
    catch(e) {setPreview(undefined);setMessage(e instanceof Error?e.message:'Không thể chuyển tiến độ.');}
    finally {setBusy(false);}
  }

  return <section className="study-surface space-y-3" id="progress-sync">
    <h2>{id?'Đồng bộ tiến độ':'Sao lưu và chuyển tiến độ'}</h2>
    {id && <>
      <div className={'flex flex-wrap items-center gap-3 rounded-xl p-3 '+(warning?'bg-amber-50 text-amber-950':'bg-emerald-50 text-emerald-900')}>
        {warning?<CloudOff aria-hidden size={21}/>:<Cloud aria-hidden size={21}/>}
        <span role="status" data-sync={status} className="min-w-32 flex-1 text-sm font-bold">{syncMessage[status]}</span>
        <button className="study-secondary gap-2 text-sm" disabled={busy || status==='checking'} onClick={()=>run(sync)}>
          <RefreshCw size={15} aria-hidden/>Đồng bộ ngay
        </button>
      </div>
      <p className="text-sm">Bài đã học, lượt thi, thẻ và ghi chú tự đồng bộ khi có mạng. Khi hai máy sửa cùng một bản nháp, bạn có thể tìm lại nội dung cũ trong các bản trước khi gộp.</p>
    </>}
    <fieldset disabled={busy} className="space-y-3 min-w-0">
      {id && <>
        <button className="font-semibold text-emerald-800 underline" aria-expanded={!!history} onClick={()=>run(async()=>{
          if (history) {setHistory(undefined);return;}
          setCopies(await localCopies(id));
          setHistory([]);
          setHistory(await previousVersions(id));
        })}>{history?'Ẩn các bản trước khi gộp':'Xem các bản trước khi gộp'}</button>
        {history && <div className="rounded-xl border p-3 text-sm">
          {!copies.length && !history.length && <p>Chưa có bản cũ để tải.</p>}
          {copies.map(({time,backup},i)=><button className="block text-left underline" key={i}
            onClick={()=>run(()=>download(validateBackup(backup,id)))}>Tải bản trên thiết bị · {dateLabel(time)}</button>)}
          {history.map(({revision,time})=><button className="block text-left underline" key={revision}
            onClick={()=>run(async()=>download(await previousBackup(id,revision)))}>Tải bản máy chủ #{revision} · {dateLabel(time)}</button>)}
        </div>}
      </>}
      <p className="text-sm text-slate-600">Bản sao riêng tư gồm lịch ôn, ghi chú, bài làm và tiến độ của {id?'tài khoản này':'khách'}. Chỉ lưu tệp ở nơi an toàn.</p>
      <button className="study-secondary" onClick={()=>run(()=>download(validateBackup(snapshot(id),id)))}>Tải bản sao</button>
      <label className="block text-sm">Xem trước tệp sao lưu
        <input type="file" accept=".json,application/json" className="mt-2 block w-full" onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';
          if(file)void run(async()=>{
            if(file.size>25000000)throw Error('Tệp vượt 25 MB.');
            const incoming=validateBackup(JSON.parse(await file.text()),id);
            setPreview({before:snapshot(id),incoming});
          });
        }}/>
      </label>
      {preview && <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950 space-y-3">
        <p>Trên máy · {describe(preview.before)}</p>
        <p>Trong tệp · {describe(preview.incoming)}</p>
        <p>{id?'Gộp dữ liệu của tệp vào tài khoản. Tệp có thể thay nội dung của bản nháp trùng nhau.':'Bản được chọn sẽ thay tiến độ khách trên máy này.'} Hãy đóng các tab học khác. Bản cũ sẽ được tải về trước khi thay đổi.</p>
        <div className="flex flex-wrap gap-2">
          <button className="study-primary" onClick={()=>run(async()=>{
            const {before,incoming}=preview;
            if(id) await protectLocal(before);
            const merged=id ? {...incoming,entries:mergeProgress({},before.entries,incoming.entries).entries} : incoming;
            if(Object.keys(before.entries).length)download(before);
            restoreProgress(merged,before);
            window.location.reload();
          })}>{id?'Gộp tệp vào tài khoản':'Thay tiến độ trên máy này'}</button>
          <button className="study-back" onClick={()=>setPreview(undefined)}>Hủy</button>
        </div>
      </div>}
    </fieldset>
    <p role="status">{busy?'Đang xử lý…':message}</p>
  </section>;
}

'use client';

import {useState} from 'react';
import {useAccount} from './AccountProvider';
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
type Preview={before:Copy; incoming:Copy|null; revision?:number};

export default function ProgressBackup() {
  const {user}=useAccount();
  const id=user?.id??null;
  const [preview,setPreview]=useState<Preview>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function run(fn:()=>Promise<void>|void) {
    setBusy(true);setMessage('');
    try { await fn(); }
    catch(e) {setPreview(undefined);setMessage(e instanceof Error?e.message:'Không thể chuyển tiến độ.');}
    finally {setBusy(false);}
  }
  async function cloud(update?:{revision:number;backup:Copy}) {
    const res=await fetch('/api/progress',{
      method:update?'POST':'GET',cache:'no-store',
      headers:{'X-Learner-Id':id||'', 'X-JLPT-Client':'web','Content-Type':'application/json'},
      body:update && JSON.stringify(update),
    });
    if(!res.ok) throw Error(res.status===409?'Thiết bị khác vừa lưu. Hãy so sánh lại trước khi chọn bản cần giữ.':
      res.status===413?'Bản sao vượt 3,5 MB. Hãy lưu bằng tệp.':'Không kết nối được. Kiểm tra mạng và phiên đăng nhập.');
    return res.json();
  }
  return <section className="study-surface space-y-3">
    <h2>Sao lưu và chuyển tiến độ</h2>
    <p className="text-sm">Bản sao gồm lịch, vườn, bài dịch, ghi chú, bài làm, thẻ và lịch ôn của {user?'tài khoản này':'khách'}. Hãy giữ tệp riêng tư. Đóng các tab học khác trước khi khôi phục.</p>
    <fieldset disabled={busy} className="space-y-3 min-w-0">
      <div className="flex flex-wrap gap-2">
        <button className="study-secondary" onClick={()=>run(()=>download(validateBackup(snapshot(id),id)))}>Tải bản sao</button>
        {id && <button className="study-secondary" onClick={()=>run(async()=>{
          const {revision,backup}=await cloud();
          setPreview({before:snapshot(id),revision,incoming:backup?validateBackup(backup,id):null});
        })}>So sánh với máy chủ</button>}
      </div>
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
      {preview && <div className="rounded-xl bg-amber-50 p-4 space-y-3 text-sm text-amber-950">
        <p>Trình duyệt này · {describe(preview.before)}</p>
        <p>{preview.revision===undefined?'Tệp':'Máy chủ'} · {preview.incoming?describe(preview.incoming)+' · '+new Date(preview.incoming.exportedAt).toLocaleString('vi-VN'):'Chưa có bản sao'}</p>
        <p>Bản được chọn sẽ thay toàn bộ tiến độ ở nơi nhận. Hai bản không tự gộp. Nếu đã có dữ liệu, trình duyệt sẽ tải bản cũ trước khi thay.</p>
        <div className="flex flex-wrap gap-2">
          {preview.incoming && <button className="study-primary" onClick={()=>run(async()=>{
            if(preview.revision!==undefined && (await cloud()).revision!==preview.revision) throw Error('Bản trên máy chủ đã thay đổi. Hãy so sánh lại.');
            if(Object.keys(preview.before.entries).length)download(preview.before);
            restoreProgress(preview.incoming,preview.before);
            window.location.reload();
          })}>Thay tiến độ trên máy này</button>}
          {preview.revision!==undefined && <button className="study-secondary" onClick={()=>run(async()=>{
            const latest=snapshot(id);
            if(JSON.stringify(latest.entries)!==JSON.stringify(preview.before.entries))throw Error('Tiến độ đã thay đổi. Hãy so sánh lại.');
            const backup=validateBackup(latest,id);
            if(preview.incoming)download(preview.incoming);
            await cloud({revision:preview.revision!,backup});
            setPreview(undefined);setMessage('Đã lưu trên máy chủ. Trên thiết bị khác, mở Hồ sơ và chọn So sánh với máy chủ.');
          })}>Lưu bản này lên máy chủ</button>}
          <button className="study-back" onClick={()=>setPreview(undefined)}>Hủy</button>
        </div>
      </div>}
    </fieldset>
    <p role="status">{busy?'Đang xử lý…':message}</p>
  </section>;
}

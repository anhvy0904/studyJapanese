'use client';
import {useState, type FormEvent} from 'react';
import {accountRequest,changeAccount,useProgressStatus} from './AccountProvider';

export function PasswordPanel({id}:{id?:string}) {
  const [issue,setIssue]=useState(!!id);
  const [message,setMessage]=useState('');
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);
  const {sync}=useProgressStatus();
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const {newPassword:password,confirm,current,resetEmail:email,recovery}=Object.fromEntries(new FormData(form));
    setCode('');setMessage('');
    if(!issue && password!==confirm)return setMessage('Hai mật khẩu chưa khớp.');
    setBusy(true);
    try{
      if(id && !issue)await sync();
      const result=await accountRequest(issue?{action:'issue',id,current}:id?
        {action:'change',id,current,password}:{action:'reset',email,code:recovery,password});
      form.reset();
      if(issue)setCode(result.code);
      else if(id)changeAccount('/login');
      else setMessage('Đã đặt mật khẩu mới. Hãy đăng nhập lại.');
    } catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  }
  return <details className="study-surface my-4" onToggle={e=>{if(!e.currentTarget.open)setCode('');}}>
    <summary className="cursor-pointer font-bold">{id?'Mã khôi phục và đổi mật khẩu':'Quên mật khẩu?'}</summary>
    <form className="mt-4 space-y-3 text-sm" onSubmit={submit}>
      {id?<><label className="block">Thao tác
        <select className="study-select" disabled={busy} value={issue?'issue':'change'} onChange={e=>{setIssue(e.target.value==='issue');setCode('');setMessage('');}}>
          <option value="issue">Tạo mã khôi phục một lần</option><option value="change">Đổi mật khẩu</option>
        </select></label>
        <label className="block">Mật khẩu hiện tại<input className="study-select" autoComplete="current-password" name="current" type="password" required /></label></>:
        <><p>Dùng mã đã tạo trước trong Hồ sơ. Nếu chưa có mã, hãy tạo mã khi vẫn còn đăng nhập và biết mật khẩu hiện tại.</p>
          <label className="block">Email tài khoản<input className="study-select" type="email" name="resetEmail" required /></label>
          <label className="block">Mã khôi phục<input name="recovery" autoComplete="off" className="study-select" type="password" required /></label></>}
      {issue?<p>Mã mới thay thế mã cũ, dùng một lần trong 365 ngày. Cất riêng trong trình quản lý mật khẩu.</p>:<>
        <label className="block">Mật khẩu mới · Tối thiểu 10 ký tự<input className="study-select" name="newPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={128}/></label>
        <label className="block">Nhập lại mật khẩu mới<input className="study-select" name="confirm" type="password" autoComplete="new-password" required /></label>
        <p>Đổi mật khẩu sẽ đăng xuất mọi thiết bị và hủy mã cũ. Hãy đồng bộ bài đang học trước.</p></>}
      <button disabled={busy} className="study-secondary">{issue?'Tạo mã mới':'Xác nhận đổi mật khẩu'}</button>
      {message&&<p role="status">{message}</p>}
      {code&&<p role="status">Mã chỉ hiện lần này <code className="block break-all select-all">{code}</code></p>}
    </form>
  </details>;
}

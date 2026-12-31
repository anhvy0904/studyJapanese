"use client";
import Link from 'next/link';
import { useProgressStatus } from './AccountProvider';
import { syncMessage } from '@/lib/progressSync';
import { learnerStorage } from '@/lib/learnerStorage';
import { useEffect, useState } from 'react';
import { STUDY_KEY, validStudy } from '@/lib/study';

export default function StudyStorageNotice() {
  const {status} = useProgressStatus();
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    const error=()=>setFailed(true);
    try { const raw=learnerStorage.getItem(STUDY_KEY);if(raw&&!validStudy(JSON.parse(raw)))error(); } catch { error(); }
    window.addEventListener('study-storage-error',error);
    return()=>window.removeEventListener('study-storage-error',error);
  },[]);
  if (!failed && ['auth','invalid','large','offline','storage','retry','deferred'].includes(status)) {
    return <p role="status" className="mx-auto max-w-5xl rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-950">
      {syncMessage[status]} <Link className="font-semibold underline" href="/profile#progress-sync">Xem đồng bộ</Link>
    </p>;
  }
  return failed?<p role="alert" className="mx-auto max-w-5xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">Không đọc hoặc lưu được tiến độ chung. Dữ liệu đã lưu được giữ nguyên. Kết quả mới có thể chỉ tồn tại trong phiên này.</p>:null;
}

import { useEffect, useRef, type ReactNode } from 'react';

export function GrammarPopup({heading,onDismiss,children}:{
  heading:ReactNode;onDismiss:()=>void;children:ReactNode;
}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    const opener=document.activeElement;
    dialog.showModal();
    return ()=>{
      dialog.close();
      if(opener instanceof HTMLElement&&opener.isConnected) opener.focus({preventScroll:true});
    };
  },[]);
  return <dialog ref={ref} className="grammar-dialog" aria-labelledby="grammar-dialog-title"
    onCancel={event=>{event.preventDefault();onDismiss()}}
    onClick={event=>{if(event.target===event.currentTarget)onDismiss()}}>
    <div className="flex min-h-0 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50 px-4 py-2 sm:px-6">
        <h2 id="grammar-dialog-title">{heading}</h2>
        <button type="button" className="study-secondary shrink-0" onClick={onDismiss}>Đóng <span aria-hidden="true">×</span></button>
      </header>
      <section id="practice" className="space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {children}
      </section>
    </div>
  </dialog>;
}

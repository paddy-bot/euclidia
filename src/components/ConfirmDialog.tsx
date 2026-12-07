import { useEffect, useRef, type ReactNode } from "react";
export default function ConfirmDialog({title,confirmLabel,onCancel,onConfirm,children}:{title:string;confirmLabel:string;onCancel:()=>void;onConfirm:()=>void;children?:ReactNode}) {
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} className="witch-confirm" onCancel={e=>{e.preventDefault();onCancel();}} aria-label={title}><h3>{title}</h3>{children && <div className="witch-confirm-preview">{children}</div>}<div className="witch-confirm-actions"><button autoFocus onClick={onCancel}>Cancel</button><button onClick={onConfirm}>{confirmLabel}</button></div></dialog>;
}

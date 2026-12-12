"use client";
import {useEffect,useId,useRef,useState} from "react";
import {avatarBlob} from "@/lib/avatar-media";
import {avatarUi} from "@/content/avatar";
import {useLanguage} from "./language-provider";
export function AvatarViewer({source,label,privatePhoto=false,onClose}:{source:string;label:string;privatePhoto?:boolean;onClose:()=>void}){
 const{locale}=useLanguage(),t=avatarUi[locale],id=useId(),dialog=useRef<HTMLDialogElement>(null);const[url,setUrl]=useState(""),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{const el=dialog.current;if(!el)return;const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow="hidden";el.showModal();return()=>{el.close();document.body.style.overflow=overflow;if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};},[]);
 useEffect(()=>{let active=true,objectUrl="";const controller=new AbortController();setUrl("");setFailed(false);setLoaded(false);
  void avatarBlob(source,privatePhoto,true,controller.signal).then(blob=>{if(active){objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);}},()=>{if(active)setFailed(true);});
  // Recheck sharing/current image while open. Old object URLs are revoked on refresh/close.
  const timer=setTimeout(()=>{if(active)setRetry(v=>v+1);},45000);
  return()=>{active=false;controller.abort();clearTimeout(timer);if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[source,privatePhoto,retry]);
 return <dialog className="avatar-viewer" ref={dialog} aria-labelledby={id} onKeyDown={e=>{if(e.key!=="Tab")return;const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")),first=buttons[0],last=buttons.at(-1);if(first&&last&&((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last))){e.preventDefault();(e.shiftKey?last:first).focus();}}} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
  <div className="avatar-viewer-content"><div className="avatar-viewer-heading"><h2 id={id}>{t.title} {label}</h2><button className="avatar-viewer-close" type="button" autoFocus onClick={onClose}>{t.close}</button></div>
  {!failed&&!loaded&&<p role="status">{t.loading}<progress aria-label={t.loading}/></p>}{failed?<div role="alert"><p>{t.loadError}</p><button type="button" onClick={()=>setRetry(v=>v+1)}>{t.retryPhoto}</button></div>:url&&<img src={url} alt={label} onLoad={()=>setLoaded(true)} onError={()=>{setFailed(true);setUrl("");}}/>}</div>
 </dialog>;
}
export function PrivateAvatar({path,label}:{path:string;label:string}){
 const{locale}=useLanguage(),t=avatarUi[locale];const[url,setUrl]=useState(""),[open,setOpen]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{let active=true,objectUrl="";setUrl("");setFailed(false);setOpen(false);void avatarBlob(path,true,false).then(blob=>{if(active){objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);}},()=>{if(active)setFailed(true);});return()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};},[path]);
 return <>{url?<button className="avatar-open private-avatar-open" type="button" aria-label={`${t.open} ${label}`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><img className="community-image" src={url} alt={label} width={144} height={144}/></button>:<p role="status">{failed?t.loadError:t.loading}</p>}{open&&<AvatarViewer source={path} privatePhoto label={label} onClose={()=>setOpen(false)}/>}</>;
}

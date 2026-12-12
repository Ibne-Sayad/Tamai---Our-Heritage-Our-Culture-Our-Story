"use client";
import { SymbolIcon } from "./icon";
import {useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {PublicShell} from "./public-shared";
import {useLanguage} from "./language-provider";
import {browserSupabase} from "@/lib/supabase/client";
import {avatarBlob} from "@/lib/avatar-media";
import {avatarUi} from "@/content/avatar";
import {AvatarViewer} from "./avatar-viewer";
export function CommunityPage({title,intro,children}:{title:ReactNode;intro?:string;children:ReactNode}){
 return <PublicShell><section className="container community-page section"><p className="eyebrow">TAMAI · <span lang="bn">তামাই</span></p><h1>{title}</h1>{intro&&<p className="community-lead">{intro}</p>}{children}</section></PublicShell>;
}
export function CommunityGate({state}:{state:"setup"|"error"|"forbidden"}){const {copy}=useLanguage();const t=copy.community;return <CommunityPage title={t.account}><p role="status" className="public-notice">{t[state]}</p><Link className="text-link" href="/">{copy.nav[0]}</Link></CommunityPage>;}
export function Pagination({page,hasNext,onChange,disabled=false}:{page:number;hasNext:boolean;onChange:(page:number)=>void;disabled?:boolean}){const{copy,locale}=useLanguage();const t=copy.community;return <nav className="community-pagination" aria-label={t.page}><button disabled={disabled||page===0} onClick={()=>onChange(page-1)}>{t.previous}</button><span>{t.page} {new Intl.NumberFormat(locale).format(page+1)}</span><button disabled={disabled||!hasNext} onClick={()=>onChange(page+1)}>{t.next}</button></nav>;}
export function PrivateMedia({bucket,path,label,image=false}:{bucket:string;path:string;label:string;image?:boolean}){
 const [url,setUrl]=useState("");const [failed,setFailed]=useState(false);const{copy}=useLanguage();
 useEffect(()=>{let active=true;setUrl("");setFailed(false);async function sign(){try{const c=browserSupabase();if(!c)return;const {data,error}=await c.storage.from(bucket).createSignedUrl(path,60);if(active){setUrl(data?.signedUrl??"");setFailed(!!error);}}catch{if(active)setFailed(true);}}void sign();const timer=setInterval(()=>void sign(),45000);return()=>{active=false;clearInterval(timer);};},[bucket,path]);
 if(!url)return <span className="community-media-empty">{failed?copy.community.error:copy.community.loading}</span>;
 return image?<img className="community-image" src={url} alt={label} loading="lazy"/>:<a href={url} target="_blank" rel="noopener noreferrer" className="text-link">{label} <SymbolIcon name="arrow-up-right"/></a>;
}

// Fetch only opaque same-origin references. Blob URLs never disclose Storage URLs.
export function PublicAvatar({src,label,fallback}:{src:string;label:string;fallback?:ReactNode}){
 const[url,setUrl]=useState("");const[failed,setFailed]=useState(false);const[open,setOpen]=useState(false);const{copy,locale}=useLanguage();
 useEffect(()=>{
  let active=true;let objectUrl="";const controller=new AbortController();
  setUrl("");setFailed(false);
  async function refresh(){
   try{
    const blob=await avatarBlob(src,false,false,controller.signal);
    if(active){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);setFailed(false);}
   }catch{if(active){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl="";setUrl("");setFailed(true);}}
  }
  void refresh();const timer=setInterval(()=>void refresh(),45000);
  return()=>{active=false;controller.abort();clearInterval(timer);if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[src]);
 return <>{url?<button type="button" className="avatar-open" aria-haspopup="dialog" aria-label={`${avatarUi[locale].open} ${label}`} onClick={()=>setOpen(true)}><img className="community-image" src={url} alt={label} loading="lazy" onError={()=>{setUrl("");setFailed(true);}}/></button>:fallback??<span className="community-media-empty">{failed?copy.community.error:copy.community.loading}</span>}{open&&<AvatarViewer source={src} label={label} onClose={()=>setOpen(false)}/>}</>;
}

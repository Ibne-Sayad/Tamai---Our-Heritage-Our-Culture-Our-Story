"use client";
import {useEffect,useId,useRef,useState} from "react";
import {pwaTranslations} from "@/content/pwa";
import {useLanguage} from "./language-provider";

interface InstallPrompt extends Event {
 prompt:()=>Promise<void>;
 userChoice:Promise<{outcome:"accepted"|"dismissed"}>;
}

// Installation only: no service worker, Cache Storage, personal data or offline copies.
export function InstallApp(){
 const{locale}=useLanguage(),t=pwaTranslations[locale],id=useId();
 const[prompt,setPrompt]=useState<InstallPrompt|null>(null),[installed,setInstalled]=useState(false);
 const[open,setOpen]=useState(false),[busy,setBusy]=useState(false),lock=useRef(false),trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const display=window.matchMedia("(display-mode: standalone)");
  const detect=()=>setInstalled(display.matches||!!(navigator as Navigator&{standalone?:boolean}).standalone);
  const offer=(event:Event)=>{event.preventDefault();setPrompt(event as InstallPrompt);};
  const complete=()=>{setInstalled(true);setOpen(false);setPrompt(null);};
  detect();display.addEventListener("change",detect);
  window.addEventListener("beforeinstallprompt",offer);window.addEventListener("appinstalled",complete);
  return()=>{display.removeEventListener("change",detect);window.removeEventListener("beforeinstallprompt",offer);window.removeEventListener("appinstalled",complete);};
 },[]);
 async function install(){
  if(lock.current)return;
  if(!prompt){setOpen(value=>!value);return;}
  lock.current=true;setBusy(true);setOpen(false);
  try{await prompt.prompt();await prompt.userChoice;}catch{setOpen(true);}
  finally{setPrompt(null);lock.current=false;setBusy(false);}
 }
 if(installed)return null;
 return <div className="pwa-install" onKeyDown={event=>{if(event.key==="Escape"){setOpen(false);event.currentTarget.querySelector<HTMLButtonElement>("button")?.focus();}}}>
  <button ref={trigger} type="button" disabled={busy} aria-expanded={open} aria-controls={id} onClick={()=>void install()}>{t.install}</button>
  <div id={id} hidden={!open} className="pwa-instructions"><p>{t.ios}</p><p>{t.browser}</p><p>{t.online}</p><button type="button" onClick={()=>{setOpen(false);trigger.current?.focus();}}>{t.close}</button></div>
 </div>;
}

"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {setAnnouncementPriority} from "@/app/announcements/lifecycle-actions";
import {announcementPriorityUi} from "@/content/announcement-priority";
import type {Announcement} from "@/types/announcements";
import {useLanguage} from "./language-provider";
export function AnnouncementPriority({record,onChange,disabled=false}:{record:Announcement;onChange:(record:Announcement)=>void;disabled?:boolean}){
 const{locale}=useLanguage(),t=announcementPriorityUi[locale],router=useRouter();
 const[position,setPosition]=useState(record.is_pinned?record.pin_order??100:0),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);const locked=useRef(false);
 useEffect(()=>{setPosition(record.is_pinned?record.pin_order??100:0);},[record.id,record.updated_at,record.is_pinned,record.pin_order]);
 if(record.status!=="published")return null;
 const options=Array.from({length:10},(_,i)=>i+1);if(position>10&&position<100)options.push(position);
 return <form className="announcement-priority" onSubmit={async event=>{event.preventDefault();if(locked.current||disabled)return;locked.current=true;setBusy(true);setMessage("");setFailed(false);try{const result=await setAnnouncementPriority(record.id,position,record.updated_at);if(!result.ok){setFailed(true);setMessage(result.expired?t.expired:t.error);return;}onChange(result.record);setMessage(t.saved);router.refresh();}catch{setFailed(true);setMessage(t.error);}finally{locked.current=false;setBusy(false);}}}>
 <label>{t.title}<select aria-label={`${t.label} ${record.title}`} value={position} disabled={disabled||busy} onChange={e=>{setPosition(Number(e.target.value));setMessage("");}}><option value={0}>{t.normal}</option>{options.map(n=><option key={n} value={n}>{n===1?t.first:`${t.position} ${new Intl.NumberFormat(locale).format(n)}`}</option>)}<option value={100}>{t.automatic}</option></select></label>
 <p className="community-help">{t.help}</p><button type="submit" disabled={disabled||busy}>{t.save}</button>{message&&<p role={failed?"alert":"status"}>{message}</p>}
 </form>;
}

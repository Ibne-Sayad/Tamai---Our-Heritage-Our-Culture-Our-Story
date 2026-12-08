"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import type {Announcement} from "@/types/announcements";
import {announcementLifecycleTranslations} from "@/content/announcement-lifecycle";
import {changeAnnouncementState,configureAnnouncement} from "@/app/announcements/lifecycle-actions";
import {useLanguage} from "./language-provider";
function localTime(value:string|null|undefined){if(!value)return "";const d=new Date(value);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function iso(value:string){return value?new Date(value).toISOString():null;}
export function AnnouncementLifecycleControls({record,onChange,disabled=false}:{record:Announcement;onChange:(record:Announcement)=>void;disabled?:boolean}){
 const{locale}=useLanguage(),t=announcementLifecycleTranslations[locale],router=useRouter();
 const[action,setAction]=useState(""),[reason,setReason]=useState(""),[reviewed,setReviewed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[failed,setFailed]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const[dates,setDates]=useState({archive_at:localTime(record.archive_at),event_ends_at:localTime(record.event_ends_at),expires_at:localTime(record.expires_at),pin_until:localTime(record.pin_until)});
 const actions=record.status==="published"?["archive","unpublish"]:record.status==="archived"?["restore","unpublish"]:record.status==="unpublished"?["republish"]:[];
 const labels:Record<string,string>={archive:t.archive,unpublish:t.unpublish,restore:t.restore,republish:t.republish};
 useEffect(()=>{setDates({archive_at:localTime(record.archive_at),event_ends_at:localTime(record.event_ends_at),expires_at:localTime(record.expires_at),pin_until:localTime(record.pin_until)});},[record.updated_at,record.archive_at,record.event_ends_at,record.expires_at,record.pin_until]);
 useEffect(()=>{const requested=new URLSearchParams(location.search).get("action");if(requested&&actions.includes(requested))setAction(requested);},[record.id]);
 useEffect(()=>{if(action&&!dialog.current?.open)dialog.current?.showModal();else if(!action)dialog.current?.close();},[action]);
 function close(){if(busy)return;setAction("");setReason("");setReviewed(false);}
 return <section id="announcement-lifecycle" className="announcement-lifecycle"><div className="community-actions">{actions.map(key=><button type="button" key={key} disabled={disabled||busy} onClick={()=>{setAction(key);setMessage("");}}>{labels[key]}</button>)}</div>
 <dialog ref={dialog} onCancel={event=>{event.preventDefault();close();}} aria-labelledby="announcement-action-title"><h2 id="announcement-action-title">{labels[action]}</h2><p>{t.warning}</p><form onSubmit={async event=>{event.preventDefault();setBusy(true);setFailed(false);try{const result=await changeAnnouncementState(record.id,action,reason,reviewed,iso(dates.archive_at));if(!result.ok)throw Error();onChange(result.record);setAction("");setReason("");setReviewed(false);setMessage(t.saved);router.refresh();}catch{setFailed(true);setMessage(t.error);}finally{setBusy(false);}}}>
 <label>{t.reason}<textarea value={reason} onChange={e=>setReason(e.target.value)} required={action==="unpublish"} maxLength={2000} rows={3}/></label>
 {["restore","republish"].includes(action)&&<><p className="community-help">{t.scheduleHint}</p><label>{t.archiveAt}<input type="datetime-local" value={dates.archive_at} onChange={e=>setDates(d=>({...d,archive_at:e.target.value}))}/></label><label className="form-check"><input type="checkbox" required checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/><span>{t.reviewed}</span></label></>}
 <div className="community-actions"><button className="button button-green" disabled={busy}>{t.confirm}</button><button type="button" disabled={busy} onClick={close}>{t.cancel}</button></div>{message&&failed&&<p role="alert">{message}</p>}</form></dialog>
 <details><summary>{t.schedule}</summary><p className="community-help">{t.scheduleHint}</p><form className="announcement-schedule" onSubmit={async event=>{event.preventDefault();setBusy(true);setFailed(false);try{const result=await configureAnnouncement(record.id,record.updated_at,{archive_at:iso(dates.archive_at),event_ends_at:iso(dates.event_ends_at),expires_at:iso(dates.expires_at),pin_until:iso(dates.pin_until)});if(!result.ok)throw Error();onChange(result.record);setMessage(t.savedSettings);router.refresh();}catch{setFailed(true);setMessage(t.error);}finally{setBusy(false);}}}>{([['archive_at',t.archiveAt],['event_ends_at',t.eventEnds],['expires_at',t.expires],['pin_until',t.pinUntil]] as const).map(([field,label])=><label key={field}>{label}<input type="datetime-local" value={dates[field]} onChange={e=>setDates(d=>({...d,[field]:e.target.value}))}/></label>)}<button className="button button-green" disabled={busy||disabled}>{t.confirm}</button></form></details>
 {message&&!action&&<p className="public-notice" role={failed?"alert":"status"}>{message}</p>}</section>;
}

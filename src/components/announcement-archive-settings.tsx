"use client";
import {useEffect,useState} from "react";
import {browserSupabase} from "@/lib/supabase/client";
import {announcementLifecycleTranslations} from "@/content/announcement-lifecycle";
import {announcementTranslations} from "@/content/announcements";
import type {AnnouncementCategory} from "@/types/announcements";
import {useLanguage} from "./language-provider";
export function AnnouncementArchiveSettings(){
 const{locale}=useLanguage(),t=announcementLifecycleTranslations[locale];const[rows,setRows]=useState<{category:string;days:number|null}[]>([]),[failed,setFailed]=useState(false),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;const c=browserSupabase();if(c)void c.rpc('announcement_archive_settings').then(({data,error})=>{if(active){setRows(data??[]);setFailed(!!error);}},()=>{if(active)setFailed(true);});return()=>{active=false;};},[]);
 return <details className="announcement-archive-settings"><summary>{t.defaults}</summary>{rows.map(row=><form key={row.category} onSubmit={async e=>{e.preventDefault();const form=new FormData(e.currentTarget);setBusy(true);setFailed(false);const c=browserSupabase();try{if(!c)throw Error();const{data,error}=await c.rpc('announcement_archive_settings',{p_category:row.category,p_days:row.category==='urgent'?null:Number(form.get('days'))});if(error)throw error;setRows(data??[]);}catch{setFailed(true);}finally{setBusy(false);}}}><label>{announcementTranslations[locale].categories[row.category as AnnouncementCategory]} {row.category==='urgent'?<span>{t.manual}</span>:<input name="days" type="number" min={1} max={3650} defaultValue={row.days??undefined} required/>}</label>{row.category!=='urgent'&&<button disabled={busy}>{t.confirm}</button>}</form>)}{failed&&<p role="alert">{t.error}</p>}</details>;
}

"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {AnnouncementEditLink} from "./announcement-edit-link";
import {announcementLifecycleTranslations} from "@/content/announcement-lifecycle";
import {browserSupabase} from "@/lib/supabase/client";
import {announcementCategories,type PublicAnnouncement,type AnnouncementInformation} from "@/types/announcements";
import {announcementTranslations} from "@/content/announcements";
import {useLanguage} from "./language-provider";
import {CommunityPage,Pagination} from "./community-shared";
// Metadata reveals only an authorized proxy URL; the proxy rechecks access for every request.
export function AnnouncementThumbnail({id,title}:{id:string;title:string}){
 const[url,setUrl]=useState("");
 useEffect(()=>{let active=true;setUrl("");const client=browserSupabase();
  if(client&&/^[0-9a-f-]{36}$/i.test(id))void(async()=>{try{const result=await client.rpc("public_announcement_information",{p_id:id}).maybeSingle();const path=`/api/community/announcements/${id}/photo`,photo=result.data?.photo_url;
   if(active&&!result.error&&photo&&(photo===path||new RegExp("^"+path+"\\?v=[0-9a-f]{32}$").test(photo)))setUrl(photo+(photo.includes("?")?"&":"?")+"w=640");
  }catch{if(active)setUrl("");}})();return()=>{active=false;};
 },[id]);
 return url?<div className="announcement-thumbnail"><Image src={url} alt={title} width={640} height={360} unoptimized loading="lazy" onError={()=>setUrl("")}/></div>:null;
}
export function AnnouncementCards({rows}:{rows:PublicAnnouncement[]}){
 const{locale}=useLanguage();const t=announcementTranslations[locale];
 return <div className="announcement-grid">{rows.map(a=><article key={a.id}><Link className="announcement-card" href={`/announcements/${a.id}`} prefetch={false} aria-label={`${t.read}: ${a.title}`}><AnnouncementThumbnail id={a.id} title={a.title}/><p className="announcement-meta"><span>{t.categories[a.category]}</span>{a.is_pinned&&<span className="announcement-pin">{t.pinned}</span>}{a.status==="archived"&&<span>{announcementLifecycleTranslations[locale].archived}</span>}</p><h3>{a.title}</h3><time dateTime={a.published_at}>{new Intl.DateTimeFormat(locale,{year:"numeric",month:"short",day:"numeric"}).format(new Date(a.published_at))}</time><p className="announcement-excerpt">{a.excerpt}</p><span className="text-link">{t.read}</span></Link></article>)}</div>;
}
export function AnnouncementFeed({compact=false,initialRows}:{compact?:boolean;initialRows?:PublicAnnouncement[]}){
 const{copy,locale}=useLanguage();const t=announcementTranslations[locale],c=copy.community;
 const[rows,setRows]=useState<PublicAnnouncement[]>(initialRows??[]),[loading,setLoading]=useState(initialRows===undefined),[error,setError]=useState(false),[page,setPage]=useState(0),[category,setCategory]=useState(""),[pinned,setPinned]=useState(false),[retry,setRetry]=useState(0);
 const[view,setView]=useState("latest");const l=announcementLifecycleTranslations[locale];
 const configured=!!browserSupabase();
 useEffect(()=>{const refresh=()=>{if(document.visibilityState!=="hidden")setRetry(r=>r+1);};const timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh);};},[]);
 useEffect(()=>{if(initialRows!==undefined&&!compact&&page===0&&!category&&!pinned&&view==="latest"&&retry===0){setRows(initialRows);setError(false);setLoading(false);return;}let active=true;const client=browserSupabase();if(!client)return;setLoading(true);setError(false);setRows([]);void(async()=>{try{const{data,error}=await client.rpc("announcement_feed",{p_page:page,p_limit:compact?4:12,p_category:category,p_pinned:pinned,p_view:compact?"latest":view});if(error)throw error;if(active)setRows(data??[]);}catch{if(active)setError(true);}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[page,category,pinned,compact,retry,initialRows,view]);
 const content=<>{!compact&&<><div className="community-actions"><Link className="button button-green" href="/dashboard/announcements/new">{t.submit}</Link><Link className="text-link" href="/dashboard/announcements">{t.mine}</Link></div><div className="announcement-filters"><label>{copy.community.status}<select value={view} onChange={e=>{setPage(0);setView(e.target.value);}}><option value="latest">{l.latest}</option><option value="older">{l.older}</option></select></label><label>{t.category}<select value={category} onChange={e=>{setPage(0);setCategory(e.target.value);}}><option value="">{c.all}</option>{announcementCategories.map(k=><option key={k} value={k}>{t.categories[k]}</option>)}</select></label><label className="form-check"><input type="checkbox" checked={pinned} onChange={e=>{setPage(0);setPinned(e.target.checked);}}/><span>{t.pinnedOnly}</span></label></div></>}
 {!configured?<p className="announcement-state" role="status">{c.setup}</p>:loading?<p className="announcement-state" role="status">{c.loading}</p>:error?<div className="announcement-state" role="alert"><p>{c.error}</p><button type="button" onClick={()=>setRetry(r=>r+1)}>{c.refresh}</button></div>:rows.length?<AnnouncementCards rows={rows.slice(0,compact?4:12)}/>:<p className="announcement-state" role="status">{category||pinned?t.noResults:t.empty}</p>}
 {compact?<Link className="text-link announcement-all" href="/announcements">{t.all}</Link>:configured&&!error&&<Pagination page={page} disabled={loading} hasNext={rows.length>12&&page<10000} onChange={setPage}/>}</>;
 return compact?<section className="container home-announcements" aria-labelledby="home-announcement-title"><div className="announcement-heading"><h2 id="home-announcement-title">{t.title}</h2></div>{content}</section>:<CommunityPage title={t.title} intro={t.intro}>{content}</CommunityPage>;
}
export function AnnouncementDetail({entry,information,state="missing"}:{entry?:PublicAnnouncement;information?:AnnouncementInformation|null;state?:"missing"|"error"|"setup"}){
 const{copy,locale}=useLanguage();const t=announcementTranslations[locale];
 const l=announcementLifecycleTranslations[locale];
 const initialEntry=entry,initialInformation=information;
 const[current,setCurrent]=useState(entry),[currentInformation,setCurrentInformation]=useState(information);
 useEffect(()=>{let active=true,generation=0;setCurrent(initialEntry);setCurrentInformation(initialInformation);const client=browserSupabase();if(!initialEntry||!client)return;const id=initialEntry.id;
  async function check(){const version=++generation;try{const result=await client!.rpc('announcement_feed',{p_id:id});if(!active||version!==generation)return;if(result.error||!result.data?.[0]){setCurrent(undefined);setCurrentInformation(null);return;}setCurrent(result.data[0]);const details=await client!.rpc('public_announcement_information',{p_id:id}).maybeSingle();if(active&&version===generation)setCurrentInformation(details.error?null:details.data);}catch{if(active&&version===generation){setCurrent(undefined);setCurrentInformation(null);}}}
  const resume=()=>{if(document.visibilityState!=='hidden'){setCurrent(undefined);setCurrentInformation(null);void check();}};void check();const timer=setInterval(()=>{if(document.visibilityState!=='hidden')void check();},15000);window.addEventListener('focus',resume);window.addEventListener('pageshow',resume);document.addEventListener('visibilitychange',resume);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',resume);window.removeEventListener('pageshow',resume);document.removeEventListener('visibilitychange',resume);};
 },[initialEntry,initialInformation]);
 entry=current;information=currentInformation;
 const photoPath=entry?`/api/community/announcements/${entry.id}/photo`:"";
 const photoUrl=information?.photo_url;
 const safePhoto=!!photoPath&&!!photoUrl&&(photoUrl===photoPath||new RegExp("^"+photoPath+"\\?v=[0-9a-f]{32}$").test(photoUrl));
 return <CommunityPage title={entry?.title??t.title}><div className="community-actions"><Link className="text-link" href="/announcements">{t.back}</Link>{entry&&<><AnnouncementEditLink id={entry.id} status={entry.status}/><Link className="text-link" prefetch={false} href={`/announcements/${entry.id}/removal-request`}>{l.remove}</Link></>}</div>{entry?<article className="announcement-detail"><p className="announcement-meta">{t.categories[entry.category]} {entry.is_pinned&&t.pinned} {entry.status==="archived"&&l.archived}</p><time dateTime={entry.published_at}>{new Intl.DateTimeFormat(locale,{dateStyle:"long"}).format(new Date(entry.published_at))}</time>{information&&<>{information.relevant_date&&<p>{t.relevantDate}: <time dateTime={information.relevant_date}>{new Intl.DateTimeFormat(locale,{dateStyle:"long",timeZone:"UTC"}).format(new Date(information.relevant_date+"T00:00:00Z"))}</time></p>}{information.relevant_time&&<p>{t.relevantTime}: {information.relevant_time}</p>}{information.location_text&&<p className="announcement-body">{t.location}: {information.location_text}</p>}{safePhoto&&photoUrl&&<Image className="announcement-photo" src={photoUrl} alt={entry.title} width={960} height={640} unoptimized/>}</>}<p className="announcement-body">{entry.body}</p></article>:<p className="public-notice" role={state==="error"?"alert":"status"}>{state==="missing"?t.missing:copy.community[state]}</p>}</CommunityPage>;
}

"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {AnnouncementEditLink} from "./announcement-edit-link";
import {browserSupabase} from "@/lib/supabase/client";
import {announcementCategories,type PublicAnnouncement,type AnnouncementInformation} from "@/types/announcements";
import {announcementTranslations} from "@/content/announcements";
import {useLanguage} from "./language-provider";
import {CommunityPage,Pagination} from "./community-shared";
export function AnnouncementCards({rows}:{rows:PublicAnnouncement[]}){
 const{locale}=useLanguage();const t=announcementTranslations[locale];
 return <div className="announcement-grid">{rows.map(a=><article key={a.id}><p className="announcement-meta"><span>{t.categories[a.category]}</span>{a.is_pinned&&<span className="announcement-pin">{t.pinned}</span>}</p><h3><Link href={`/announcements/${a.id}`} prefetch={false}>{a.title}</Link></h3><time dateTime={a.published_at}>{new Intl.DateTimeFormat(locale,{year:"numeric",month:"short",day:"numeric"}).format(new Date(a.published_at))}</time><p className="announcement-excerpt">{a.excerpt}</p><Link className="text-link" href={`/announcements/${a.id}`} prefetch={false} aria-label={`${t.read}: ${a.title}`}>{t.read}</Link></article>)}</div>;
}
export function AnnouncementFeed({compact=false,initialRows}:{compact?:boolean;initialRows?:PublicAnnouncement[]}){
 const{copy,locale}=useLanguage();const t=announcementTranslations[locale],c=copy.community;
 const[rows,setRows]=useState<PublicAnnouncement[]>(initialRows??[]),[loading,setLoading]=useState(initialRows===undefined),[error,setError]=useState(false),[page,setPage]=useState(0),[category,setCategory]=useState(""),[pinned,setPinned]=useState(false),[retry,setRetry]=useState(0);
 const configured=!!browserSupabase();
 useEffect(()=>{if(initialRows!==undefined&&!compact&&page===0&&!category&&!pinned){setRows(initialRows);setError(false);setLoading(false);return;}let active=true;const client=browserSupabase();if(!client)return;setLoading(true);setError(false);setRows([]);void(async()=>{try{const{data,error}=await client.rpc("public_announcements",{p_page:page,p_limit:compact?4:12,p_category:category,p_pinned:pinned});if(error)throw error;if(active)setRows(data??[]);}catch{if(active)setError(true);}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[page,category,pinned,compact,retry,initialRows]);
 const content=<>{!compact&&<><div className="community-actions"><Link className="button button-green" href="/dashboard/announcements/new">{t.submit}</Link><Link className="text-link" href="/dashboard/announcements">{t.mine}</Link></div><div className="announcement-filters"><label>{t.category}<select value={category} onChange={e=>{setPage(0);setCategory(e.target.value);}}><option value="">{c.all}</option>{announcementCategories.map(k=><option key={k} value={k}>{t.categories[k]}</option>)}</select></label><label className="form-check"><input type="checkbox" checked={pinned} onChange={e=>{setPage(0);setPinned(e.target.checked);}}/><span>{t.pinnedOnly}</span></label></div></>}
 {!configured?<p className="announcement-state" role="status">{c.setup}</p>:loading?<p className="announcement-state" role="status">{c.loading}</p>:error?<div className="announcement-state" role="alert"><p>{c.error}</p><button type="button" onClick={()=>setRetry(r=>r+1)}>{c.refresh}</button></div>:rows.length?<AnnouncementCards rows={rows.slice(0,compact?4:12)}/>:<p className="announcement-state" role="status">{category||pinned?t.noResults:t.empty}</p>}
 {compact?<Link className="text-link announcement-all" href="/announcements">{t.all}</Link>:configured&&!error&&<Pagination page={page} disabled={loading} hasNext={rows.length>12&&page<10000} onChange={setPage}/>}</>;
 return compact?<section className="container home-announcements" aria-labelledby="home-announcement-title"><div className="announcement-heading"><h2 id="home-announcement-title">{t.title}</h2></div>{content}</section>:<CommunityPage title={t.title} intro={t.intro}>{content}</CommunityPage>;
}
export function AnnouncementDetail({entry,information,state="missing"}:{entry?:PublicAnnouncement;information?:AnnouncementInformation|null;state?:"missing"|"error"|"setup"}){
 const{copy,locale}=useLanguage();const t=announcementTranslations[locale];
 const photoPath=entry?`/api/community/announcements/${entry.id}/photo`:"";
 const photoUrl=information?.photo_url;
 const safePhoto=!!photoPath&&!!photoUrl&&(photoUrl===photoPath||new RegExp("^"+photoPath+"\\?v=[0-9a-f]{32}$").test(photoUrl));
 return <CommunityPage title={entry?.title??t.title}><div className="community-actions"><Link className="text-link" href="/announcements">{t.back}</Link>{entry&&<AnnouncementEditLink id={entry.id}/>}</div>{entry?<article className="announcement-detail"><p className="announcement-meta">{t.categories[entry.category]} {entry.is_pinned&&t.pinned}</p><time dateTime={entry.published_at}>{new Intl.DateTimeFormat(locale,{dateStyle:"long"}).format(new Date(entry.published_at))}</time>{information&&<>{information.relevant_date&&<p>{t.relevantDate}: <time dateTime={information.relevant_date}>{new Intl.DateTimeFormat(locale,{dateStyle:"long",timeZone:"UTC"}).format(new Date(information.relevant_date+"T00:00:00Z"))}</time></p>}{information.relevant_time&&<p>{t.relevantTime}: {information.relevant_time}</p>}{information.location_text&&<p className="announcement-body">{t.location}: {information.location_text}</p>}{safePhoto&&photoUrl&&<Image className="announcement-photo" src={photoUrl} alt={entry.title} width={960} height={640} unoptimized/>}</>}<p className="announcement-body">{entry.body}</p></article>:<p className="public-notice" role={state==="error"?"alert":"status"}>{state==="missing"?t.missing:copy.community[state]}</p>}</CommunityPage>;
}

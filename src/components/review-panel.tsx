"use client";
import {contributionCategories,contributionCategoryUi} from "@/content/contribution-categories";
import {DeletePostButton} from "./delete-post-button";
import {SymbolIcon} from "./icon";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {browserSupabase} from "@/lib/supabase/client";
import {publishReviewedContribution,contributionLifecycle} from "@/app/contribution-actions";
import {publishingUi} from "@/content/publishing";
import type {Contribution,Media,ReviewEvent} from "@/types/community";
import {CommunityPage,PrivateMedia} from "./community-shared";
import {useLanguage} from "./language-provider";
export function ReviewPanel({initial,media,contributor,events,reviewerId,isAdmin=false,isSuperAdmin=false}:{initial:Contribution;media:Media[];contributor:string;events:ReviewEvent[];reviewerId:string;isAdmin?:boolean;isSuperAdmin?:boolean}){
 const{copy,locale}=useLanguage(),t=copy.community,p=publishingUi[locale],router=useRouter();
 const[record,setRecord]=useState(initial),[notes,setNotes]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const[reviewHistory,setReviewHistory]=useState(events),[historyError,setHistoryError]=useState(false);
 const own=record.user_id===reviewerId,eligible=["submitted","under_review","approved"].includes(record.status),canPublish=record.contribution_type!=="correction"&&eligible&&(!own||isAdmin);
 useEffect(()=>{setReviewHistory(events);setHistoryError(false);},[events]);
 async function decide(action:string){
  if(busy)return;if(action==="needs_changes"&&!notes.trim()){setMessage(t.notesRequired);return;}
  if(["archive","unpublish"].includes(action)&&!window.confirm(p.confirm))return;
  if(action==="unpublish"&&!notes.trim()){setMessage(p.reason);return;}
  const c=browserSupabase();if(!c)return;setBusy(true);setMessage("");setHistoryError(false);
  try{
   let next:Contribution;
   if(action==="published"){const r=await publishReviewedContribution(record.id,notes);if(!r.ok)throw Error();next=r.record;}
   else if(["archive","unpublish","republish"].includes(action)){const r=await contributionLifecycle(record.id,action,notes);if(!r.ok)throw Error();next=r.record;}
   else{const r=await c.rpc("review_contribution",{p_id:record.id,p_status:action,p_notes:notes}).single();if(r.error)throw r.error;next=r.data;}
   setRecord(next);setNotes("");setMessage(action==="published"?p.success:action==="needs_changes"?t.reviewSaved:p.lifecycleSaved);
   try{const h=await c.from("review_events").select("*").eq("contribution_id",next.id).order("created_at",{ascending:false}).order("id",{ascending:false});if(h.error)throw h.error;setReviewHistory(h.data??[]);}catch{setHistoryError(true);}router.refresh();
  }catch{setMessage(t.error);}finally{setBusy(false);}
 }
 return <CommunityPage title={record.title} intro={t.review}>
 <p className="community-status">{t.statuses[record.status]}</p>
 {record.status==="published"&&record.contribution_type!=="correction"&&<Link href={"/archive/"+record.id} className="text-link">{t.viewArchive}</Link>}
 <dl className="public-facts community-review-facts">{[[t.contributor,contributor],[t.type,contributionCategories[record.contribution_type].label[locale]],[t.period,record.approximate_year],[t.location,record.location_text],[t.source,record.source_information],[t.notes,record.additional_notes],[t.reviewerNotes,record.reviewer_notes]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"—"}</dd></div>)}</dl>
 <p className="community-story-text">{record.description}</p><h2>{t.attachments}</h2><div className="community-review-media">{media.map(m=><div key={m.id}>{m.bucket==="contribution-images"&&<PrivateMedia bucket={m.bucket} path={m.path} label={m.original_name} image/>}<PrivateMedia bucket={m.bucket} path={m.path} label={m.original_name}/></div>)}</div>
 {isSuperAdmin&&<DeletePostButton kind="contribution" id={record.id} disabled={busy}/>}
 {isAdmin&&["submitted","under_review","approved","published","archived","unpublished"].includes(record.status)&&<Link className="text-link" href={"/admin/"+record.id+"/edit"}>{t.editContribution}</Link>}
 {record.contribution_type==="correction"&&<p className="public-notice">{contributionCategoryUi[locale].privateCorrection}</p>}{canPublish&&<div className="community-actions"><button type="button" className="button button-green" disabled={busy} onClick={()=>decide("published")}>{p.approve}</button></div>}
 {eligible&&!own&&<details><summary>{t.statuses.needs_changes}</summary><form className="community-review-form" onSubmit={e=>{e.preventDefault();void decide("needs_changes");}}><label>{t.reviewerNotes}<textarea required rows={4} maxLength={4000} value={notes} onChange={e=>setNotes(e.target.value)}/></label><button disabled={busy}>{t.apply}</button></form></details>}
 {own&&!isAdmin&&<p className="public-notice">{t.noSelfReview}</p>}
 {isAdmin&&["published","archived","unpublished"].includes(record.status)&&<details><summary>{t.reviewAction}</summary><label>{p.reason}<textarea maxLength={4000} value={notes} onChange={e=>setNotes(e.target.value)}/></label><div className="community-actions">{record.status==="published"&&<button disabled={busy} onClick={()=>decide("archive")}>{p.archive}</button>}{record.status!=="unpublished"&&<button disabled={busy} onClick={()=>decide("unpublish")}>{p.unpublish}</button>}{record.status!=="published"&&record.contribution_type!=="correction"&&<button disabled={busy} onClick={()=>decide("republish")}>{p.restore}</button>}</div></details>}
 {message&&<p role="status" className="public-notice">{message}</p>}<h2>{t.history}</h2>{historyError&&<p role="alert" className="public-notice">{t.historyRefreshError}</p>}{reviewHistory.length?<ol className="community-review-events">{reviewHistory.map(e=><li key={e.id}><p>{t.statuses[e.from_status as keyof typeof t.statuses]} <SymbolIcon name="arrow-right"/> {t.statuses[e.to_status as keyof typeof t.statuses]}</p><p>{e.notes}</p></li>)}</ol>:<p>{t.noReviews}</p>}<Link href="/admin" className="text-link">{t.queue}</Link>
 </CommunityPage>;
}

"use client";
import {contributionCategoryUi} from "@/content/contribution-categories";
import {consentUi} from "@/content/consent";
import {DeletePostButton} from "./delete-post-button";
import {isAdminRole} from "@/lib/roles";
import {finalizeContribution,refreshContribution} from "@/app/contribution-actions";
import {publishingUi} from "@/content/publishing";
import {PolicyLinks} from "./policy-links";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {browserSupabase} from "@/lib/supabase/client";
import {prepareUpload} from "@/lib/supabase/uploads";
import {contributionTypes,type Contribution,type Media} from "@/types/community";
import {useLanguage} from "./language-provider";
import {useAuth} from "./auth-provider";
import {PrivateMedia} from "./community-shared";
import {attachPending,type PendingAttachment} from "@/lib/contribution-attachments";
type Draft=Pick<Contribution,"contribution_type"|"title"|"description"|"approximate_year"|"location_text"|"source_information"|"additional_notes"|"good_faith"|"rights_confirmed">;
const empty:Draft={contribution_type:"history",title:"",description:"",approximate_year:"",location_text:"",source_information:"",additional_notes:"",good_faith:false,rights_confirmed:false};
export function ContributionEditor({initial,selectedType,adminMode=false}:{initial?:Contribution;adminMode?:boolean;selectedType?:typeof contributionTypes[number]}){
 const{copy,locale}=useLanguage();const t=copy.community,p=publishingUi[locale],consent=consentUi[locale];const router=useRouter();const{user,profile,loading}=useAuth();const direct=profile?.id===user?.id&&isAdminRole(profile?.role);const[draft,setDraft]=useState<Draft>(initial??empty);const[record,setRecord]=useState(initial);const[media,setMedia]=useState<Media[]>([]);const[busy,setBusy]=useState(false);const[message,setMessage]=useState<"published"|"changesSaved"|"draftSaved"|"submitted"|"uploading"|"uploaded"|"filesSelected"|"saveError"|"uploadError"|"fileError"|"limit"|"confirmRequired"|"error"|null>(initial?.status==="draft"?"draftSaved":initial?.status==="submitted"?"submitted":null);
 const[removed,setRemoved]=useState<string[]>([]);const[pending,setPending]=useState<PendingAttachment[]>([]);const pendingRef=useRef<PendingAttachment[]>([]);const locked=useRef(false);const[progress,setProgress]=useState({done:0,total:0});const[mediaLoading,setMediaLoading]=useState(!!initial);const[mediaError,setMediaError]=useState(false);
 function queue(items:PendingAttachment[]){pendingRef.current=items;setPending(items);}
 useEffect(()=>()=>{pendingRef.current.forEach(item=>URL.revokeObjectURL(item.preview));},[]);
 useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(pendingRef.current.length||locked.current)e.preventDefault();};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn);},[]);
 const configured=!!browserSupabase();const editable=adminMode?!!record&&["submitted","under_review","approved","published","archived","unpublished"].includes(record.status):!record||["draft","needs_changes"].includes(record.status);
 useEffect(()=>{if(selectedType&&(!record||["draft","needs_changes"].includes(record.status))){setDraft(d=>({...d,contribution_type:selectedType}));setMessage(null);}},[selectedType]);
 useEffect(()=>{let active=true;const c=browserSupabase();if(initial?.id&&c){setMediaLoading(true);void (async()=>{try{const{data,error}=await c.from("contribution_media").select("*").eq("contribution_id",initial.id).order("created_at");if(error)throw error;if(active){setMedia(data??[]);setMediaError(false);}}catch{if(active){setMediaError(true);setMessage("error");}}finally{if(active)setMediaLoading(false);}})();}return()=>{active=false;};},[initial?.id]);
 async function save(submit:boolean,automatic=false){
  const c=browserSupabase();if(!c||!user||locked.current||!editable||mediaLoading||mediaError)return;
  if((submit||adminMode)&&(!draft.title.trim()||!draft.description.trim()||!draft.good_faith||((media.length+pending.length)>0&&!draft.rights_confirmed))){setMessage("confirmRequired");return;}
  locked.current=true;setBusy(true);setMessage(null);let uploading=false;
  try{
   const saved=adminMode?await c.rpc("admin_edit_contribution",{p_id:record!.id,p_data:{...draft},p_updated_at:record!.updated_at}).single():await c.rpc("save_contribution",{p_id:record?.id??null,p_data:{...draft},p_submit:false}).single();if(saved.error)throw saved.error;
   let current=saved.data;setRecord(current);
   if(adminMode){for(const id of removed){const item=media.find(m=>m.id===id);if(!item)continue;const result=await c.rpc("admin_remove_media",{p_id:id});if(result.error)throw result.error;setMedia(items=>items.filter(m=>m.id!==id));setRemoved(ids=>ids.filter(value=>value!==id));const deleted=await c.storage.from(item.bucket).remove([item.path]);if(deleted.error)throw deleted.error;}}
   const files=[...pendingRef.current];setProgress({done:0,total:files.length});
   for(const [index,item] of files.entries()){
    uploading=true;setMessage("uploading");const attached=await attachPending(c,current.id,adminMode?current.user_id:user.id,item,adminMode);
    setMedia(items=>items.some(m=>m.id===attached.id)?items:[...items,attached]);
    URL.revokeObjectURL(item.preview);queue(pendingRef.current.filter(f=>f.id!==item.id));setProgress({done:index+1,total:files.length});
   }
   uploading=false;
   if(submit&&!adminMode){const result=await finalizeContribution(current.id,{...draft},direct&&draft.contribution_type!=="correction");if(!result.ok)throw Error();current=result.record;setRecord(current);}else if(adminMode){await refreshContribution(current.id);}
   setDraft(current);setMessage(adminMode?"changesSaved":submit?(direct&&draft.contribution_type!=="correction"?"published":"submitted"):automatic?"uploaded":"draftSaved");if(adminMode)router.refresh();
   if(!initial&&!automatic)router.replace("/dashboard/contributions/"+current.id);
  }catch(error){setMessage(uploading?(error instanceof Error&&error.message==="file"?"fileError":"uploadError"):"saveError");}
  finally{locked.current=false;setBusy(false);}
 }
 async function selectFiles(files:File[]){
  if(locked.current||!editable||mediaLoading||mediaError)return;
  if(media.length-removed.length+pendingRef.current.length+files.length>7){setMessage("limit");return;}
  locked.current=true;setBusy(true);setMessage(null);const added:PendingAttachment[]=[];let selected=false;
  try{for(const file of files){
   if([...pendingRef.current,...added].some(item=>item.file.name===file.name&&item.file.size===file.size&&item.file.lastModified===file.lastModified))continue;
   const prepared=await prepareUpload(file);added.push({id:crypto.randomUUID(),file,prepared,preview:file.type==="application/pdf"?"":URL.createObjectURL(prepared.file)});
  }queue([...pendingRef.current,...added]);setMessage("filesSelected");selected=true;}
  catch{added.forEach(item=>URL.revokeObjectURL(item.preview));setMessage("fileError");}finally{locked.current=false;setBusy(false);}
  if(selected&&!adminMode)await save(false,true);
 }
 async function removePending(item:PendingAttachment){
  if(locked.current)return;const c=browserSupabase();if(!c)return;locked.current=true;setBusy(true);
  try{
   if(record&&!adminMode){const bucket=item.file.type==="application/pdf"?"contribution-documents":"contribution-images";const path=item.path??user!.id+"/"+record.id+"/"+item.id+"."+item.prepared.extension;
    const found=await c.from("contribution_media").select("*").eq("contribution_id",record.id).eq("bucket",bucket).eq("path",path).maybeSingle();if(found.error)throw found.error;
    const removed=await c.storage.from(bucket).remove([path]);if(removed.error)throw removed.error;
    if(found.data){const result=await c.rpc("remove_media",{p_id:found.data.id});if(result.error)throw result.error;}
   }
   URL.revokeObjectURL(item.preview);queue(pendingRef.current.filter(f=>f.id!==item.id));setMessage(null);
  }catch{setMessage("uploadError");}finally{locked.current=false;setBusy(false);}
 }
 if(!configured)return <p className="public-notice">{t.setup}</p>;
 if(loading)return <p role="status">{t.loading}</p>;
 if(!user)return <div className="public-notice"><p>{t.loginContribute}</p><Link className="button button-green" href="/auth/sign-in?next=/contribute">{t.signIn}</Link></div>;
 return <div className="community-editor">{profile?.id===user.id&&profile.role==="super_admin"&&record&&<DeletePostButton kind="contribution" id={record.id} disabled={busy}/>}<PolicyLinks context="guidelines"/>{record&&<p className="community-status">{t.status}: {t.statuses[record.status]}</p>}{record?.reviewer_notes&&<div className="public-notice"><h3>{t.reviewerNotes}</h3><p>{record.reviewer_notes}</p></div>}{!editable&&<><p className="public-notice">{record&&["submitted","under_review","approved"].includes(record.status)?p.ready:t.readOnly}</p>{direct&&record&&<Link className="text-link" href={"/admin/"+record.id}>{t.editContribution}</Link>}</>}<form onChange={()=>setMessage(null)} onSubmit={e=>{e.preventDefault();void save(!adminMode);}}><fieldset disabled={busy||!editable||mediaLoading||mediaError}><legend className="sr-only">{t.newContribution}</legend><div className="community-fields"><label className="field-wide">{t.type} *<select value={draft.contribution_type} onChange={e=>setDraft(d=>({...d,contribution_type:e.target.value as Draft["contribution_type"]}))}>{contributionTypes.map((id,i)=><option key={id} value={id}>{copy.public.contribution.types[i]}</option>)}</select></label>{(["title","description","approximate_year","location_text"] as const).map(key=><label className={["title","description","source_information","additional_notes"].includes(key)?"field-wide":""} key={key}>{({title:t.title,description:t.description,approximate_year:t.period,location_text:t.location,source_information:t.source,additional_notes:t.notes})[key]}{["title","description","source_information"].includes(key)?" *":""}{key==="description"?<textarea required rows={key==="description"?7:3} maxLength={key==="description"?30000:4000} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/>:<input required={key==="title"} maxLength={key==="approximate_year"?120:200} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/>}</label>)}</div>{message&&<p role="status" className="public-notice">{message==="published"?p.success:message==="submitted"?p.ready:message==="filesSelected"?p.selected:t[message]}{message==="uploading"&&` ${progress.done}/${progress.total}`}</p>}<section className="community-attachments"><h3>{t.attachments}</h3><p className="community-help">{t.fileHint}</p><p className="community-help">{adminMode?t.adminEditHint:p.uploadHint}</p>{busy&&progress.total>0&&<progress aria-label={p.uploading} max={progress.total} value={progress.done}/>}<label>{t.upload}<input type="file" multiple disabled={busy||!editable||mediaLoading||mediaError} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";if(files.length)void selectFiles(files);}}/></label><ul className="community-media-list">{pending.map(item=><li key={item.id}>{item.preview&&<img className="community-image" src={item.preview} alt={item.file.name}/>}<span>{item.file.name}</span><button type="button" disabled={busy} onClick={()=>void removePending(item)}>{t.remove}</button></li>)}</ul><ul className="community-media-list">{media.filter(m=>!removed.includes(m.id)).map(m=><li key={m.id}>{m.bucket==="contribution-images"&&<PrivateMedia bucket={m.bucket} path={m.path} label={m.original_name} image/>}<PrivateMedia bucket={m.bucket} path={m.path} label={m.original_name}/>{editable&&<button type="button" disabled={busy} onClick={async()=>{if(adminMode){setRemoved(ids=>[...ids,m.id]);return;}if(locked.current)return;const c=browserSupabase();if(!c)return;locked.current=true;setBusy(true);try{const{error}=await c.storage.from(m.bucket).remove([m.path]);if(error)throw error;const result=await c.rpc("remove_media",{p_id:m.id});if(result.error)throw result.error;setMedia(items=>items.filter(item=>item.id!==m.id));}catch{setMessage("uploadError");}finally{locked.current=false;setBusy(false);}}}>{t.remove}</button>}</li>)}</ul></section><details className="consent-details"><summary>{consent.additional}</summary>{(["source_information","additional_notes"] as const).map(key=><label key={key}>{key==="source_information"?t.source:t.notes}<textarea rows={3} maxLength={4000} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}</details><p className="community-help">{consent.examples}</p><p className="community-help">{consent.care}</p><label className="form-check"><input type="checkbox" required disabled={adminMode} checked={draft.good_faith&&draft.rights_confirmed} onChange={e=>setDraft(d=>({...d,good_faith:e.target.checked,rights_confirmed:e.target.checked}))}/><span>{consent.confirm}</span></label>{draft.contribution_type==="correction"&&<p className="community-help">{contributionCategoryUi[locale].privateCorrection}</p>}{editable&&<div className="community-actions"><button type="button" onClick={()=>void save(false)}>{adminMode?t.saveChanges:t.saveDraft}</button>{adminMode?<button type="button" onClick={()=>router.push("/admin/"+record!.id)}>{t.cancel}</button>:<button type="submit" className="button button-green">{direct&&draft.contribution_type!=="correction"?p.publish:t.submitReview}</button>}</div>}</fieldset></form>{record?.status==="published"&&record.contribution_type!=="correction"&&<Link className="text-link" href={"/archive/"+record.id}>{p.view}</Link>}{!adminMode&&<Link className="text-link" href="/dashboard">{t.myContributions}</Link>}</div>;
}

"use client";
import {useRef,useState} from "react";
import {uploadObject} from "@/lib/supabase/uploads";
import {avatarUi} from "@/content/avatar";
import {useLanguage} from "./language-provider";
import {PrivateAvatar} from "./avatar-viewer";
export function AvatarUpload({ownerId,path,label,onChange,onBusy}:{ownerId:string;path:string|null;label:string;onChange:(path:string|null)=>void;onBusy:(busy:boolean)=>void}){
 const{locale,copy}=useLanguage(),t=avatarUi[locale],locked=useRef(false);const[busy,setBusy]=useState(false),[file,setFile]=useState<File|null>(null),[status,setStatus]=useState<"ready"|"invalid"|"error"|null>(null);
 async function upload(selected:File){if(locked.current)return;locked.current=true;setBusy(true);onBusy(true);setStatus(null);setFile(selected);try{const next=await uploadObject("avatars",ownerId,selected,true);onChange(next);setStatus("ready");setFile(null);}catch(e){setStatus(e instanceof Error&&e.message==="file"?"invalid":"error");}finally{locked.current=false;setBusy(false);onBusy(false);}}
 return <div className="profile-photo" aria-busy={busy}><div className="profile-photo-preview">{path?<PrivateAvatar path={path} label={label}/>:<p>{copy.community.noPhoto}</p>}</div><div className="profile-photo-controls"><label>{copy.community.photo}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const selected=e.target.files?.[0];e.target.value="";if(selected)void upload(selected);}}/></label><p className="community-help">{t.hint}</p>
 {busy&&<p role="status"><progress aria-label={t.uploading}/>{t.uploading}</p>}{status&&<p role={status==="ready"?"status":"alert"}>{t[status]}</p>}{!busy&&status==="error"&&file&&<button type="button" onClick={()=>void upload(file)}>{t.retry}</button>}{path&&<button type="button" disabled={busy} onClick={()=>{onChange(null);setStatus(null);}}>{copy.community.removePhoto}</button>}</div></div>;
}

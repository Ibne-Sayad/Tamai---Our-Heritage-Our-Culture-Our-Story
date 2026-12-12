"use client";
import {useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {deletePost} from "@/app/post-deletion-actions";
import {postDeletionUi} from "@/content/post-deletion";
import {useLanguage} from "./language-provider";
export function DeletePostButton({kind,id,disabled=false}:{kind:"announcement"|"contribution";id:string;disabled?:boolean}){
 const{locale}=useLanguage(),t=postDeletionUi[locale],router=useRouter(),locked=useRef(false);const[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 return <div className="community-actions"><button type="button" disabled={disabled||busy} onClick={async()=>{if(locked.current||!window.confirm(t.confirm))return;locked.current=true;setBusy(true);setMessage("");try{const r=await deletePost(kind,id);if(!r.ok)throw Error();setMessage(t.success);router.replace(kind==="announcement"?"/admin/announcements":"/admin");}catch{setMessage(t.error);}finally{locked.current=false;setBusy(false);}}}>{t.delete}</button>{message&&<p role="status">{message}</p>}</div>;
}

"use client";
import {useState,type InputHTMLAttributes} from "react";
import {useLanguage} from "./language-provider";
export function PasswordInput(props:Omit<InputHTMLAttributes<HTMLInputElement>,"type">){
 const[visible,setVisible]=useState(false);const{copy}=useLanguage();
 return <span className="password-field"><input {...props} type={visible?"text":"password"}/><button type="button" className="password-toggle" disabled={props.disabled} aria-label={visible?copy.community.hidePassword:copy.community.showPassword} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible&&<path d="m3 3 18 18"/>}</svg></button></span>;
}

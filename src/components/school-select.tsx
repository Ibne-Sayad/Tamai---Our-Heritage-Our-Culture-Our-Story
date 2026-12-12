"use client";
import {useState} from "react";
import {institutionNames,schoolSelectUi} from "@/content/institutions";
import {useLanguage} from "./language-provider";
const schools=institutionNames.education??[];
export function SchoolSelect({value,onChange}:{value:string;onChange:(school:string)=>void}){
 const{locale,copy}=useLanguage(),t=schoolSelectUi[locale];const[other,setOther]=useState(false);
 const custom=other||!!value&&!schools.some(s=>s.en===value||s.bn===value);
 return <div className="profile-school-field"><label>{copy.community.school}<select value={custom?"__other_school__":value} onChange={e=>{const selected=e.target.value;setOther(selected==="__other_school__");onChange(selected==="__other_school__"?"":selected);}}><option value="">{t.choose}</option>{schools.map(s=><option key={s.en} value={value===s.bn?s.bn:s.en}>{s[locale]}</option>)}<option value="__other_school__">{copy.community.other}</option></select></label>{custom&&<label>{t.name}<input maxLength={160} value={value} onChange={e=>onChange(e.target.value)}/></label>}</div>;
}

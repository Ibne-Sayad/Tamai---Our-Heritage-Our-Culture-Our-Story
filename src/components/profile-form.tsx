"use client";
import {PolicyLinks} from "./policy-links";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {optionalTextFields,optionalLimits,validatedProfileInfo,type OptionalTextField} from "@/lib/profile-details";
import {relationships} from "@/types/community";
import type {Profile,Para} from "@/types/community";

import {browserSupabase} from "@/lib/supabase/client";
import {uploadObject} from "@/lib/supabase/uploads";
import {sortedParas} from "@/lib/paras";
import {useLanguage} from "./language-provider";
import {useAuth} from "./auth-provider";
import {CommunityPage,PrivateMedia} from "./community-shared";
export function ProfileForm({initial}:{initial:Profile}){
 const{copy,locale}=useLanguage();const t=copy.community;const{refresh}=useAuth();const router=useRouter();
 const[profile,setProfile]=useState<Profile>({...initial,optional_info:initial.optional_info??{},public_fields:initial.public_fields??[]});const[paras,setParas]=useState<Para[]>([]);const[busy,setBusy]=useState(false);const[message,setMessage]=useState<"profileSaved"|"invalidOptional"|"saveError"|"fileError"|"uploadError"|null>(null);
 useEffect(()=>{void browserSupabase()?.from("paras").select("*").eq("active",true).order("name_en").then(({data})=>setParas(data??[]));},[]);
 function update(key:keyof Profile,value:string|boolean|null){setProfile(p=>({...p,[key]:value}));setMessage(null);}

 function optionalField(field:OptionalTextField){
  const label=t.profileFields[field];const isUrl=field.endsWith("_url");const value=profile.optional_info[field]??"";
  const change=(value:string)=>{setProfile(p=>({...p,optional_info:{...p.optional_info,[field]:value}}));setMessage(null);};
  return <div key={field} className="profile-optional-field"><label>{label}{optionalLimits[field]===500&&!isUrl?<textarea rows={3} maxLength={optionalLimits[field]} value={value} onChange={e=>change(e.target.value)}/>:<input type={isUrl?"url":"text"} maxLength={optionalLimits[field]} value={value} onChange={e=>change(e.target.value)}/>}</label><label className="form-check"><input type="checkbox" checked={profile.public_fields.includes(field)} onChange={e=>{const checked=e.target.checked;setProfile(p=>({...p,public_fields:checked?[...p.public_fields.filter(f=>f!==field),field]:p.public_fields.filter(f=>f!==field)}));setMessage(null);}}/><span>{t.shareField}: {label}</span></label></div>;
 }
 return <CommunityPage title={t.profile} intro={t.profileIntro}>
  <PolicyLinks context="privacy"/><form className="community-profile" onInvalidCapture={e=>{const details=(e.target as HTMLElement).closest<HTMLDetailsElement>("details");if(details)details.open=true;}} onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage(null);try{const c=browserSupabase();if(!c)throw new Error();const {data,error}=await c.rpc("save_profile",{p_data:{optional_info:validatedProfileInfo(profile.optional_info),public_fields:profile.public_fields,full_name:profile.full_name,relationship_to_tamai:profile.relationship_to_tamai,para:profile.para,para_other:profile.para_other,profession:profile.profession,current_address:profile.current_address,school:profile.school,current_city:profile.current_city,current_country:profile.current_country,avatar_url:profile.avatar_url,public_profile:profile.public_profile}}).single();if(error)throw error;if(initial.avatar_url&&initial.avatar_url!==data.avatar_url)await c.storage.from("avatars").remove([initial.avatar_url]);setProfile(data);setMessage("profileSaved");await refresh();router.refresh();}catch(error){setMessage(error instanceof Error&&error.message==="optional_profile"?"invalidOptional":"saveError");}finally{setBusy(false);}}}>
   <fieldset disabled={busy}><legend className="sr-only">{t.profile}</legend>
    <details className="profile-section" open><summary>{t.basicInformation}</summary><div className="community-fields"><label>{t.name} *<input value={profile.full_name} maxLength={120} required onChange={e=>update("full_name",e.target.value)}/></label><label>{t.para}<select value={profile.para} onChange={e=>update("para",e.target.value)}>{sortedParas(paras,locale).map(p=><option key={p.id} value={p.id}>{locale==="bn"?p.name_bn:p.name_en}</option>)}<option value="other">{t.other}</option></select></label>{profile.para==="other"&&<label>{t.paraOther}<input maxLength={120} value={profile.para_other} onChange={e=>update("para_other",e.target.value)}/></label>}<label>{t.connectionToTamai}<select value={profile.relationship_to_tamai} onChange={e=>update("relationship_to_tamai",e.target.value)}>{relationships.map(value=><option key={value} value={value}>{t.relationships[value]}</option>)}</select></label><label>{t.profession}<input maxLength={160} value={profile.profession??""} onChange={e=>update("profession",e.target.value)}/></label><label>{t.currentAddress}<textarea maxLength={500} rows={3} autoComplete="street-address" value={profile.current_address??""} onChange={e=>update("current_address",e.target.value)}/><small>{t.addressPrivacy}</small></label>{(["school","current_city","current_country"] as const).map((key,i)=><label key={key}>{[t.school,t.city,t.country][i]}<input maxLength={key==="school"?160:120} value={profile[key]} onChange={e=>update(key,e.target.value)}/></label>)}</div><div className="profile-photo">{profile.avatar_url?<PrivateMedia bucket="avatars" path={profile.avatar_url} label={profile.full_name} image/>:<p>{t.noPhoto}</p>}<label>{t.photo}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;setBusy(true);try{const path=await uploadObject("avatars",profile.id,file,true);update("avatar_url",path);}catch(error){setMessage(error instanceof Error&&error.message==="file"?"fileError":"uploadError");}finally{setBusy(false);}}}/></label><p className="community-help">{t.avatarHint}</p>{profile.avatar_url&&<button type="button" onClick={()=>update("avatar_url",null)}>{t.removePhoto}</button>}</div></details>
    <details className="profile-section"><summary>{t.aboutMe}</summary>
     <p className="community-help">{t.optionalPrivacyNote}</p>
     <label>{t.profileFields.birth_year}<input type="number" min={1} max={new Date().getFullYear()} step={1} value={profile.optional_info.birth_year??""} onChange={e=>{const value=e.target.value;setProfile(p=>({...p,optional_info:{...p.optional_info,birth_year:value===""?null:Number(value)}}));setMessage(null);}}/><small>{t.birthYearPrivacy}</small></label>
     <div className="community-fields">{optionalTextFields.filter(f=>!f.endsWith("_url")).map(optionalField)}</div>
    </details>
    <details className="profile-section"><summary>{t.socialPrivacy}</summary><div className="community-fields">{optionalTextFields.filter(f=>f.endsWith("_url")).map(optionalField)}</div><label className="form-check"><input type="checkbox" checked={profile.public_profile} onChange={e=>update("public_profile",e.target.checked)}/><span>{t.visibility}</span></label><p className="community-help">{t.visibilityNote}</p></details>
    <button type="submit" className="button button-green">{busy?t.loading:t.saveProfile}</button>
   </fieldset>
   {message&&<p role="status" className="public-notice">{t[message]}</p>}
  </form>
 </CommunityPage>;
}

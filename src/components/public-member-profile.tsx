"use client";
import {AdminBadge} from "./admin-badge";
import Link from "next/link";
import {optionalTextFields,safeProfileUrl} from "@/lib/profile-details";
import type {PublicMember} from "@/types/community";
import {memberInitials} from "@/lib/member-initials";
import {useLanguage} from "./language-provider";
import {CommunityPage,PublicAvatar} from "./community-shared";
export function PublicMemberProfile({member,state="missing",isAdmin=false,superAdmin=false}:{member?:PublicMember;isAdmin?:boolean;superAdmin?:boolean;state?:"missing"|"setup"|"error"}){
 const{copy,locale}=useLanguage();const t=copy.community;
 const fallback=member?<span className="directory-initials" aria-hidden="true">{memberInitials(member.full_name,locale)}</span>:null;
 return <CommunityPage title={member?<>{member.full_name}<AdminBadge verified={isAdmin===true} superAdmin={superAdmin}/></>:t.publicProfile}>
  <div className="member-directory public-member-profile">
   <Link href="/community" className="text-link">{t.backToCommunity}</Link>
   {member?<article className="public-member-details">
    <div className="directory-avatar">{member.avatar_url?<PublicAvatar src={member.avatar_url} label={member.full_name} fallback={fallback}/>:fallback}</div>
    <dl>{[[t.para,locale==="bn"?member.para_bn:member.para],[t.schoolFilter,member.school],[t.currentLocation,[member.current_city,member.current_country].filter(Boolean).join(", ")],[t.joined,new Intl.NumberFormat(locale,{useGrouping:false}).format(member.join_year)]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {optionalTextFields.some(field=>member.optional_info?.[field])&&<dl className="public-member-optional">{optionalTextFields.map(field=>{
     const value=member.optional_info?.[field];if(!value||typeof value!=="string")return null;
     const url=field.endsWith("_url")?safeProfileUrl(value,field):null;
     if(field.endsWith("_url")&&!url)return null;
     return <div key={field}><dt>{t.profileFields[field]}</dt><dd>{url?<a href={url} target="_blank" rel="noopener noreferrer nofollow ugc">{t.profileFields[field]}</a>:value}</dd></div>;
    })}</dl>}
   </article>:<p className="public-notice" role={state==="error"?"alert":"status"}>{state==="missing"?t.profileUnavailable:t[state]}</p>}
  </div>
 </CommunityPage>;
}

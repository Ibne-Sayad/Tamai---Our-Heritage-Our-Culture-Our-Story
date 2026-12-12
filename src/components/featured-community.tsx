"use client";
import Link from "next/link";
import {useLanguage} from "./language-provider";
import {useAuth} from "./auth-provider";
import {PublicAvatar} from "./community-shared";
import {AdminBadge} from "./admin-badge";
import {memberInitials} from "@/lib/member-initials";
import {communityFeatureTranslations} from "@/content/community-feature";
import type {FeaturedCommunityResult} from "@/lib/featured-community";
export function FeaturedCommunity({result}:{result?:FeaturedCommunityResult}){
 const{copy,locale}=useLanguage(),{user,loading}=useAuth(),t=communityFeatureTranslations[locale];
 const rows=result?.state==="ready"?result.members.slice(0,4):[];
 return <section className="container home-community" aria-labelledby="home-community-title"><div className="home-community-heading"><h2 id="home-community-title">{t.heading}</h2><p>{t.intro}</p></div>
  {rows.length?<div className="home-community-grid">{rows.map(member=>{
   const initials=<span className="directory-initials" aria-hidden="true">{memberInitials(member.full_name,locale)}</span>;
   return <article key={member.member_key}><div className="directory-avatar">{member.avatar_url?<PublicAvatar src={member.avatar_url} label={member.full_name} fallback={initials}/>:initials}</div><h3><Link href={`/community/${member.member_key}`} prefetch={false}>{member.full_name}</Link><AdminBadge verified={member.is_admin===true} superAdmin={member.is_super_admin===true}/></h3>{(locale==="bn"?member.para_bn:member.para)&&<p>{locale==="bn"?member.para_bn:member.para}</p>}</article>;
  })}</div>:<p className="home-community-state" role={result?.state==="error"?"alert":"status"}>{result?.state==="ready"?t.empty:copy.community[result?.state==="error"?"error":"setup"]}</p>}
  <div className="community-actions"><Link className="button button-green" href="/community">{t.explore}</Link>{!loading&&!user&&<Link className="text-link" href="/auth/sign-up">{t.join}</Link>}</div>
 </section>;
}

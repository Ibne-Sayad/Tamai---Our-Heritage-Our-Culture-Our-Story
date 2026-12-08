"use client";
import Link from "next/link";
import {policyPages,policyPaths,policyUi,type PolicyPath} from "@/content/policies";
import {useLanguage} from "./language-provider";
export function PolicyLinks({context="all"}:{context?:"all"|"registration"|"guidelines"|"privacy"}){
 const{locale}=useLanguage(),t=policyUi[locale];
 const paths:readonly PolicyPath[]=context==="registration"?["/privacy-policy","/terms"]:context==="guidelines"?["/community-guidelines"]:context==="privacy"?["/privacy-policy","/contact"]:policyPaths;
 return <div className="policy-context">{context!=="all"&&<p className="community-help">{context==="registration"?t.registration:context==="guidelines"?t.guidance:t.privacy}</p>}<nav className="policy-links" aria-label={t.navigation}>{paths.map(path=><Link key={path} href={path}>{policyPages[locale][path].title}</Link>)}</nav></div>;
}

"use client";
import Link from "next/link";
import {policyPages,policyUi,type PolicyPath} from "@/content/policies";
import {useLanguage} from "./language-provider";
import {CommunityPage} from "./community-shared";
import {PolicyLinks} from "./policy-links";
import {ContactForm} from "./private-contact";
export function PolicyPage({path}:{path:PolicyPath}){
 const{locale}=useLanguage(),page=policyPages[locale][path],t=policyUi[locale];
 return <CommunityPage title={page.title} intro={page.description}><div className="policy-content">{page.sections.map(section=><section key={section.heading}><h2>{section.heading}</h2>{section.text.map(text=><p key={text}>{text}</p>)}</section>)}{["/privacy-policy","/terms","/contact"].includes(path)&&<p className="public-notice">{t.operator}</p>}{path==="/privacy-policy"&&<section><h2>{t.provider}</h2><p><a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">Supabase</a>{" · "}<a href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel</a></p></section>}{path==="/contact"?<ContactForm/>:<Link className="text-link" href="/contact">{t.contact}</Link>}<PolicyLinks/></div></CommunityPage>;
}

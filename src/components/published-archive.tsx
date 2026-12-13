"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {contributionCategories,publicContributionCategories,isPublicContribution,contributionCategoryUi,type PublicContributionCategory} from "@/content/contribution-categories";
import {siteUrl} from "@/lib/site";
import {browserSupabase} from "@/lib/supabase/client";
import type {PublishedArchiveEntry} from "@/types/community";
import {CommunityPage,Pagination} from "./community-shared";
import {useLanguage} from "./language-provider";
import {SectionHeading} from "./section-heading";
import {Arrow} from "./icon";

function usePublished(search:string,type:string,page:number,imagesOnly=false,initialRows?:PublishedArchiveEntry[]){
 const[rows,setRows]=useState<PublishedArchiveEntry[]>(initialRows??[]);
 const[loading,setLoading]=useState(initialRows===undefined),[error,setError]=useState(false);
 const configured=!!browserSupabase();
 useEffect(()=>{
  let active=true;const client=browserSupabase();
  if(initialRows!==undefined&&!search&&!type&&page===0){setRows(initialRows);setError(false);setLoading(false);return;}
  if(!client){setLoading(false);return;}
  setLoading(true);setError(false);
  void(async()=>{try{
   const result=await client.rpc("published_archive",{p_search:search,p_type:type,p_page:page,p_images_only:imagesOnly});
   if(result.error)throw result.error;
   if(active)setRows(result.data??[]);
  }catch{if(active){setRows([]);setError(true);}}
  finally{if(active)setLoading(false);}})();
  return()=>{active=false;};
 },[search,type,page,imagesOnly,initialRows]);
 return{rows:rows.filter(entry=>isPublicContribution(entry)&&(!type||entry.contribution_type===type)&&(!imagesOnly||!!entry.image_id)),loading,error,configured};
}
function PublishedFacts({entry}:{entry:PublishedArchiveEntry}){
 const{copy,locale}=useLanguage();const t=copy.community;
 const date=entry.published_at?new Date(entry.published_at):null;
 return <dl className="public-facts published-facts">
  <div><dt>{t.contributor}</dt><dd>{entry.contributor_name||t.communityContributor}</dd></div>
  <div><dt>{t.type}</dt><dd>{contributionCategories[entry.contribution_type].label[locale]}</dd></div>
  <div><dt>{t.publicationDate}</dt><dd>{date&&!Number.isNaN(date.getTime())?<time dateTime={entry.published_at!}>{new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"Asia/Dhaka"}).format(date)}</time>:t.dateUnavailable}</dd></div>
 </dl>;
}
function PublishedImage({entry}:{entry:PublishedArchiveEntry}){
 const[failed,setFailed]=useState(false);
 const src=`/api/community/contributions/${entry.id}/images/${entry.image_id}`;
 return entry.image_id&&!failed?<picture><source srcSet={`${src}?w=320 320w, ${src}?w=640 640w, ${src}?w=960 960w`} sizes="(max-width: 600px) calc(100vw - 74px), (max-width: 900px) 45vw, 400px"/><Image className="published-image" src={`${src}?w=640`} alt={entry.title} width={800} height={500} style={{aspectRatio:"8 / 5"}} loading="lazy" decoding="async" unoptimized onError={()=>setFailed(true)}/></picture>:null;
}
export function PublishedCards({rows}:{rows:PublishedArchiveEntry[]}){
 const{copy}=useLanguage();
 return <div className="published-contribution-grid">{rows.filter(isPublicContribution).map(entry=><article key={entry.id}>
  <PublishedImage entry={entry}/><h3 dir="auto"><Link href={`/archive/${entry.id}`}>{entry.title}</Link></h3>
  <PublishedFacts entry={entry}/><p className="published-excerpt" dir="auto">{entry.description.slice(0,240)}{entry.description.length>240?"\u2026":""}</p>
  <Link className="text-link" href={`/archive/${entry.id}`}>{copy.community.readContribution}<Arrow/></Link>
 </article>)}</div>;
}
export function PublishedSection({category}:{category:PublicContributionCategory}){
 const{copy,locale}=useLanguage();const t=copy.community,config=contributionCategories[category];
 const{rows,loading,error,configured}=usePublished("",category,0,config.imagesOnly);
 return <section className="container section published-community-section" id="community-contributions">
  <SectionHeading eyebrow={t.communityContributions} title={config.section[locale]} text={t.originalLanguageNote}/>
  {!configured?<p className="public-notice">{t.setup}</p>:loading?<p role="status">{t.loading}</p>:error?<p role="alert">{t.error}</p>:rows.length?<PublishedCards rows={rows.slice(0,3)}/>:<p className="public-notice">{t.noPublished}</p>}
  <Link href="/archive" className="text-link">{t.viewArchive}<Arrow/></Link>
 </section>;
}
export function PublishedArchive({initialRows}:{initialRows?:PublishedArchiveEntry[]}={}){
 const{copy,locale}=useLanguage();const t=copy.community;
 const[search,setSearch]=useState(""),[type,setType]=useState("");
 const[query,setQuery]=useState({search:"",type:""}),[page,setPage]=useState(0);
 const{rows,loading,error,configured}=usePublished(query.search,query.type,page,false,initialRows);
 return <CommunityPage title={t.archive} intro={t.publishedIntro}>
  <p className="community-help">{t.originalLanguageNote}</p>
  <form className="community-filters archive-filters" onSubmit={event=>{event.preventDefault();setPage(0);setQuery({search:search.trim(),type});}}>
   <label>{t.archiveSearch}<input type="search" maxLength={120} value={search} onChange={event=>setSearch(event.target.value)}/></label>
   <label>{t.type}<select value={type} onChange={event=>{setType(event.target.value);setPage(0);setQuery({search:search.trim(),type:event.target.value});}}><option value="">{t.all}</option>{publicContributionCategories.map(id=><option key={id} value={id}>{contributionCategories[id].label[locale]}</option>)}</select></label>
   <button className="button button-green" disabled={loading||!configured}>{t.archiveSearchButton}</button>
  </form>
  {!configured?<p className="public-notice">{t.setup}</p>:loading?<p role="status">{t.loading}</p>:error?<p role="alert">{t.error}</p>:rows.length?<PublishedCards rows={rows.slice(0,12)}/>:<p className="public-notice">{t.noArchiveResults}</p>}
  {configured&&!error&&<Pagination page={page} hasNext={!loading&&rows.length>12} onChange={next=>{if(!loading)setPage(next);}}/>}
 </CommunityPage>;
}
export function PublishedDetail({entry}:{entry:PublishedArchiveEntry}){
 const{copy,locale}=useLanguage();const t=copy.community;
 if(!isPublicContribution(entry))return <CommunityPage title={t.archive}><p>{t.noPublished}</p></CommunityPage>;
 const category=contributionCategories[entry.contribution_type],destination=category.route!;
 const breadcrumb={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
  {"@type":"ListItem",position:1,name:copy.nav[0],item:siteUrl.toString()},
  {"@type":"ListItem",position:2,name:category.page[locale],item:new URL(destination,siteUrl).toString()},
  {"@type":"ListItem",position:3,name:entry.title,item:new URL(`/archive/${entry.id}`,siteUrl).toString()}
 ]};
 return <CommunityPage title={entry.title} intro={t.publishedIntro}>
  <nav className="public-breadcrumb" aria-label={contributionCategoryUi[locale].breadcrumb}><Link href="/">{copy.nav[0]}</Link><span aria-hidden="true"> / </span><Link href={destination}>{category.page[locale]}</Link><span aria-hidden="true"> / </span><span aria-current="page" dir="auto">{entry.title}</span></nav>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumb).replace(/</g,"\\u003c")}}/>
  <PublishedFacts entry={entry}/><PublishedImage entry={entry}/>
  <p className="community-story-text" dir="auto">{entry.description}</p>
  <dl className="public-facts">{[[t.period,entry.approximate_year],[t.location,entry.location_text],[t.source,entry.source_information]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd dir="auto">{value}</dd></div>)}</dl>
  <Link href="/archive" className="text-link">{t.viewArchive}<Arrow/></Link>
 </CommunityPage>;
}

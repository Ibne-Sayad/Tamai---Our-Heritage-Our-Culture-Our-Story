"use client";
import {AdminBadge} from "./admin-badge";
import {publicRoleBadges} from "@/lib/member-badges";
import Link from "next/link";
import {memberInitials} from "@/lib/member-initials";
import {useEffect,useState} from "react";
import {browserSupabase} from "@/lib/supabase/client";
import {relationships,type Member,type Para} from "@/types/community";
import {sortedParas} from "@/lib/paras";
import {useLanguage} from "./language-provider";
import {CommunityPage,Pagination,PublicAvatar} from "./community-shared";

const emptyFilters={search:"",para:"",school:"",city:"",country:"",relationship:""};
const pageSize=12;
export function CommunityDirectory(){
 const{copy,locale}=useLanguage();const t=copy.community;
 const[filtersOpen,setFiltersOpen]=useState(false);
 const[paras,setParas]=useState<Para[]>([]);
 const[paraError,setParaError]=useState(false);
 const[filters,setFilters]=useState(emptyFilters);
 const[query,setQuery]=useState(emptyFilters);
 const[page,setPage]=useState(0);
 const[rows,setRows]=useState<Member[]>([]);
 const[adminKeys,setAdminKeys]=useState<Map<string,"admin"|"super_admin">>(new Map());
 const[loading,setLoading]=useState(true);
 const[error,setError]=useState(false);
 const[retry,setRetry]=useState(0);
 const configured=!!browserSupabase();
 useEffect(()=>{
  let active=true;const c=browserSupabase();if(!c)return;
  setParaError(false);
  void(async()=>{try{
   const{data,error}=await c.from("paras").select("id,name_en,name_bn,active").eq("active",true).order("name_en");
   if(error)throw error;
   if(active)setParas(data??[]);
  }catch{if(active)setParaError(true);}})();
  return()=>{active=false;};
 },[retry]);
 useEffect(()=>{
  let active=true;const c=browserSupabase();if(!c)return;
  setLoading(true);setError(false);setRows([]);
  void(async()=>{try{
   const{data,error}=await c.rpc("community_directory",{p_search:query.search.trim(),p_para:query.para,p_school:query.school.trim(),p_city:query.city.trim(),p_country:query.country.trim(),p_relationship:query.relationship,p_page:page});
   if(error)throw error;
   const badges=await publicRoleBadges(c,(data??[]).slice(0,pageSize).map(member=>member.member_key));
   if(active){setRows(data??[]);setAdminKeys(badges);}
  }catch{if(active)setError(true);}finally{if(active)setLoading(false);}})();
  return()=>{active=false;};
 },[query,page,retry]);
 return <CommunityPage title={t.community} intro={t.communityIntro}>
  <div className="member-directory">
   <p className="community-help">{t.privacy}</p>
   {!configured&&<p className="public-notice">{t.setup}</p>}
   <form className="directory-search" onSubmit={e=>{e.preventDefault();setLoading(true);setPage(0);setQuery({...filters});}}>
    <div className="directory-search-row">
     <label>{t.search}<input type="search" maxLength={120} placeholder={t.memberSearchHint} value={filters.search} onChange={e=>setFilters(f=>({...f,search:e.target.value}))}/></label>
     <button type="submit" className="button button-green" disabled={loading||!configured}>{t.searchButton}</button>
    </div>
    <div className="directory-filter-actions">
     <button type="button" aria-expanded={filtersOpen} aria-controls="member-filter-options" onClick={()=>setFiltersOpen(!filtersOpen)}>{t.filtersLabel}</button>
     <button type="button" disabled={!configured||loading} onClick={()=>{setFilters(emptyFilters);setQuery({...emptyFilters});setPage(0);setLoading(true);}}>{t.clearFilters}</button>
    </div>
    <div id="member-filter-options" className="directory-filter-options" hidden={!filtersOpen}>
     <label>{t.para}<select disabled={paraError} value={filters.para} onChange={e=>setFilters(f=>({...f,para:e.target.value}))}>
      <option value="">{t.all}</option>{sortedParas(paras,locale).map(p=><option key={p.id} value={p.id}>{locale==="bn"?p.name_bn:p.name_en}</option>)}<option value="other">{t.other}</option>
     </select></label>
     {([['school',t.schoolFilter,160],['city',t.cityFilter,120],['country',t.countryFilter,120]] as const).map(([field,label,maxLength])=><label key={field}>{label}<input maxLength={maxLength} value={filters[field]} onChange={e=>setFilters(f=>({...f,[field]:e.target.value}))}/></label>)}
     <label>{t.relationship}<select value={filters.relationship} onChange={e=>setFilters(f=>({...f,relationship:e.target.value}))}><option value="">{t.all}</option>{relationships.map(id=><option value={id} key={id}>{t.relationships[id]}</option>)}</select></label>
    </div>
   </form>
   {paraError&&<p role="alert">{t.directoryParaError} <button type="button" onClick={()=>setRetry(r=>r+1)}>{t.refresh}</button></p>}
   <div aria-busy={configured&&loading}>
    {configured&&(loading?<p className="public-notice" role="status">{t.loading}</p>:error?<div className="public-notice" role="alert"><p>{t.error}</p><button type="button" onClick={()=>setRetry(r=>r+1)}>{t.refresh}</button></div>:rows.length?
     <div className="community-member-grid">{rows.slice(0,pageSize).map(m=>{
      const fallback=<span className="directory-initials" aria-hidden="true">{memberInitials(m.full_name,locale)}</span>;
      return <article key={m.member_key}>
       <div className="directory-member-heading"><div className="directory-avatar">{m.avatar_url?<PublicAvatar src={m.avatar_url} label={m.full_name} fallback={fallback}/>:fallback}</div><div><h2><Link href={`/community/${m.member_key}`} prefetch={false}>{m.full_name}</Link><AdminBadge verified={adminKeys.has(m.member_key)} superAdmin={adminKeys.get(m.member_key)==="super_admin"}/></h2><p>{t.relationships[m.relationship_to_tamai]}</p></div></div>
       <dl>{[[t.para,locale==="bn"?m.para_bn:m.para],[t.schoolFilter,m.school],[t.currentLocation,[m.current_city,m.current_country].filter(Boolean).join(", ")]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <Link className="directory-profile-link" href={`/community/${m.member_key}`} prefetch={false} aria-label={`${t.viewProfile}: ${m.full_name}`}>{t.viewProfile}</Link>
     </article>;
     })}</div>:<p className="public-notice" role="status">{t.noMembers}</p>)}
   </div>
   {configured&&!error&&<Pagination page={page} hasNext={rows.length>pageSize&&page<10000} disabled={loading} onChange={next=>{setLoading(true);setPage(next);}}/>}
  </div>
 </CommunityPage>;
}

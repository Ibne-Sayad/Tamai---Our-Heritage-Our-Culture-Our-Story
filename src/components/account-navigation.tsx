"use client";
import {isAdminRole} from "@/lib/roles";
import {adminManagementUi} from "@/content/admin-management";
import {AdminBadge} from "./admin-badge";
import {communityFeatureTranslations} from "@/content/community-feature";
import Link from "next/link";
import {useRouter,usePathname} from "next/navigation";
import {useEffect,useId,useRef,useState} from "react";
import {useLanguage} from "./language-provider";
import {useAuth} from "./auth-provider";
import {browserSupabase} from "@/lib/supabase/client";
import {isReviewer} from "@/types/community";
export function AccountNavigation({onNavigate}:{onNavigate?:()=>void}){
 const{copy,locale}=useLanguage();const t=copy.community;const{user,profile,loading,refresh}=useAuth();const router=useRouter();const pathname=usePathname();
 const[error,setError]=useState(false);const[busy,setBusy]=useState(false);const[open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLButtonElement>(null);const panel=useRef<HTMLElement>(null);const focusEdge=useRef<"first"|"last"|null>(null);const id=useId();
 const verifiedAdmin=!!user&&!loading&&profile?.id===user.id&&isAdminRole(profile.role);
 const name=user?profile?.full_name?.trim():null;
 function items(){return Array.from(panel.current?.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)")??[]);}
 function close(){setOpen(false);}
 function navigate(){close();onNavigate?.();}
 useEffect(()=>{function dismiss(event:PointerEvent){if(!root.current?.contains(event.target as Node))setOpen(false);}document.addEventListener("pointerdown",dismiss);return()=>document.removeEventListener("pointerdown",dismiss);},[]);
 useEffect(()=>{setOpen(false);},[pathname,user?.id]);
 useEffect(()=>{if(open&&focusEdge.current){const links=items();(focusEdge.current==="last"?links.at(-1):links[0])?.focus();focusEdge.current=null;}},[open]);
 return <div className="utility-bar"><div className="container utility-inner"><Link className="utility-community" href="/community" aria-current={pathname==="/community"?"page":undefined} onClick={navigate}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/></svg><span>{t.community}</span></Link><div className="utility-account" ref={root} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))close();}} onKeyDown={event=>{
  if(event.key==="Escape"&&open){event.preventDefault();event.stopPropagation();close();trigger.current?.focus();return;}
  if(event.target===trigger.current&&["ArrowDown","ArrowUp"].includes(event.key)){event.preventDefault();focusEdge.current=event.key==="ArrowUp"?"last":"first";if(open){const links=items();(focusEdge.current==="last"?links.at(-1):links[0])?.focus();focusEdge.current=null;}setOpen(true);return;}
  if(open&&["ArrowDown","ArrowUp","Home","End"].includes(event.key)){event.preventDefault();const links=items();const index=links.indexOf(document.activeElement as HTMLElement);const next=event.key==="Home"?0:event.key==="End"?links.length-1:(index+(event.key==="ArrowDown"?1:-1)+links.length)%links.length;links[next]?.focus();}
 }}><button ref={trigger} className="utility-trigger" type="button" disabled={loading} aria-busy={loading||busy} aria-expanded={open} aria-controls={id} aria-label={(name?t.account+": "+name:t.account)+(verifiedAdmin?", "+(profile?.role==="super_admin"?communityFeatureTranslations[locale].verifiedSuperAdmin:communityFeatureTranslations[locale].verifiedAdmin):"")} onClick={()=>setOpen(value=>!value)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg><span className="utility-name">{loading?t.loading:name||t.account}</span><AdminBadge verified={verifiedAdmin} superAdmin={profile?.role==="super_admin"}/><svg className="utility-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 4 3 3 3-3"/></svg></button><nav ref={panel} id={id} className="utility-popover" aria-label={t.account} hidden={!open}>
 {user?<><Link href="/dashboard" aria-current={pathname==="/dashboard"?"page":undefined} onClick={navigate}>{t.dashboard}</Link><Link href="/dashboard/profile" aria-current={pathname==="/dashboard/profile"?"page":undefined} onClick={navigate}>{t.myProfile}</Link><Link href="/dashboard" onClick={navigate}>{t.myContributions}</Link>{profile?.role==="super_admin"&&<Link href="/admin/manage-admins" onClick={navigate}>{adminManagementUi[locale].title}</Link>}{profile&&profile.role!=="super_admin"&&<Link href="/dashboard/admin-application" onClick={navigate}>{isAdminRole(profile.role)?adminManagementUi[locale].status:adminManagementUi[locale].apply}</Link>}{isReviewer(profile?.role)&&<Link href="/admin" onClick={navigate}>{t.admin}</Link>}<button className="utility-signout" type="button" disabled={busy} onClick={async()=>{if(busy)return;setBusy(true);setError(false);try{const c=browserSupabase();if(!c)throw new Error();const result=await c.auth.signOut();if(result.error)throw result.error;await refresh();navigate();router.replace("/auth/sign-in");router.refresh();}catch{setError(true);}finally{setBusy(false);}}}>{busy?t.loading:t.signOut}</button></>:<><Link href="/auth/sign-in" onClick={navigate}>{t.signIn}</Link><Link href="/auth/sign-up" onClick={navigate}>{t.joinCommunity}</Link></>}
 {error&&<p role="alert">{t.error}</p>}</nav></div></div></div>;
}

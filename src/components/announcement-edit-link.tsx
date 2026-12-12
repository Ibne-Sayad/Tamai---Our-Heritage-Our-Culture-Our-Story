"use client";
import {isAdminRole} from "@/lib/roles";
import Link from "next/link";
import {announcementLifecycleTranslations} from "@/content/announcement-lifecycle";
import {useAuth} from "./auth-provider";
import {useLanguage} from "./language-provider";
import {announcementTranslations} from "@/content/announcements";
export function AnnouncementEditLink({id,status="published"}:{id:string;status?:string}){
 const{user,profile,loading}=useAuth();const{locale}=useLanguage();
 // Published detail pages are public; members edit their private drafts in Dashboard.
 // The destination guard and save RPC independently enforce database authorization.
 if(loading||!user||profile?.id!==user.id||!isAdminRole(profile.role))return null;
 const l=announcementLifecycleTranslations[locale];return <><Link className="text-link" href={`/admin/announcements/${id}`} prefetch={false}>{announcementTranslations[locale].editAnnouncement}</Link><Link className="text-link" href={`/admin/announcements/${id}?action=${status==="archived"?"restore":"archive"}#announcement-lifecycle`} prefetch={false}>{status==="archived"?l.restore:l.archive}</Link><Link className="text-link" href={`/admin/announcements/${id}?action=unpublish#announcement-lifecycle`} prefetch={false}>{l.unpublish}</Link></>;
}

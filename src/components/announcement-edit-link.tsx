"use client";
import Link from "next/link";
import {useAuth} from "./auth-provider";
import {useLanguage} from "./language-provider";
import {announcementTranslations} from "@/content/announcements";
export function AnnouncementEditLink({id}:{id:string}){
 const{user,profile,loading}=useAuth();const{locale}=useLanguage();
 // Published detail pages are public; members edit their private drafts in Dashboard.
 // The destination guard and save RPC independently enforce database authorization.
 if(loading||!user||profile?.id!==user.id||profile.role!=="admin")return null;
 return <Link className="text-link" href={`/admin/announcements/${id}`} prefetch={false}>{announcementTranslations[locale].editAnnouncement}</Link>;
}

import {isPublicContribution} from "@/content/contribution-categories";
import {cache} from "react";
import {serverSupabase} from "./supabase/server";
import type {PublishedArchiveEntry} from "@/types/community";
import type {PublicAnnouncement,AnnouncementInformation} from "@/types/announcements";
type Result<T>={state:"ready"|"setup"|"error";rows:T[]};
// React cache deduplicates within a server render, never across sessions/requests.
export const publicArchive=cache(async(id?:string,page=0,type="",imagesOnly=false):Promise<Result<PublishedArchiveEntry>>=>{
 try{
  if(type==="correction")return {state:"ready",rows:[]};
  const client=await serverSupabase();if(!client)return {state:"setup",rows:[]};
  const result=await client.rpc("published_archive",{p_id:id,p_page:page,p_type:type,p_images_only:imagesOnly});
  return result.error?{state:"error",rows:[]}:{state:"ready",rows:(result.data??[]).filter(entry=>isPublicContribution(entry)&&(!type||entry.contribution_type===type)&&(!imagesOnly||!!entry.image_id))};
 }catch{return {state:"error",rows:[]};}
});
export const publicAnnouncements=cache(async(id?:string):Promise<Result<PublicAnnouncement>>=>{
 try{
  const client=await serverSupabase();if(!client)return {state:"setup",rows:[]};
  const result=await client.rpc("announcement_feed",{p_id:id,p_page:0,p_limit:12});
  return result.error?{state:"error",rows:[]}:{state:"ready",rows:result.data??[]};
 }catch{return {state:"error",rows:[]};}
});
export const publicAnnouncementInformation=cache(async(id:string):Promise<AnnouncementInformation|null>=>{
 try{
  const client=await serverSupabase();if(!client)return null;
  const{data,error}=await client.rpc("public_announcement_information",{p_id:id}).maybeSingle();
  return error?null:data;
 }catch{return null;}
});

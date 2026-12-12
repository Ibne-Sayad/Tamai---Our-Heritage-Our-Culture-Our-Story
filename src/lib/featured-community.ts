import {publicRoleBadges} from "./member-badges";
import {cache} from "react";
import {serverSupabase} from "./supabase/server";
import type {FeaturedMember} from "@/types/community";
export type FeaturedCommunityResult={state:"ready"|"setup"|"error";members:FeaturedMember[]};
export const featuredCommunity=cache(async():Promise<FeaturedCommunityResult>=>{
 try{
  const client=await serverSupabase();if(!client)return {state:"setup",members:[]};
  const {data,error}=await client.rpc("featured_community_members");
  if(error)return {state:"error",members:[]};
  const rows=(data??[]).slice(0,4),badges=await publicRoleBadges(client,rows.map(m=>m.member_key));return {state:"ready",members:rows.map(m=>({...m,is_admin:badges.has(m.member_key),is_super_admin:badges.get(m.member_key)==="super_admin"}))};
 }catch{return {state:"error",members:[]};}
});

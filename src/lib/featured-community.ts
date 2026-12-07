import {cache} from "react";
import {serverSupabase} from "./supabase/server";
import type {FeaturedMember} from "@/types/community";
export type FeaturedCommunityResult={state:"ready"|"setup"|"error";members:FeaturedMember[]};
export const featuredCommunity=cache(async():Promise<FeaturedCommunityResult>=>{
 try{
  const client=await serverSupabase();if(!client)return {state:"setup",members:[]};
  const {data,error}=await client.rpc("featured_community_members");
  if(error)return {state:"error",members:[]};
  return {state:"ready",members:(data??[]).slice(0,4)};
 }catch{return {state:"error",members:[]};}
});

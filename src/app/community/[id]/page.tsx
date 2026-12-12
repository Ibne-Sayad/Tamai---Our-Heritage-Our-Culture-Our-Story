import {publicRoleBadges} from "@/lib/member-badges";
import {notFound} from "next/navigation";
import {serverSupabase} from "@/lib/supabase/server";
import {PublicMemberProfile} from "@/components/public-member-profile";
import {pageMetadata} from "@/lib/site";
import {seoLocale} from "@/lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const{id}=await params,locale=await seoLocale();
 return pageMetadata("/community/"+id,locale==="bn"?"তামাই কমিউনিটি প্রোফাইল":"Tamai Community Profile",locale==="bn"?"সদস্যের স্পষ্ট সম্মতি অনুযায়ী প্রকাশিত প্রোফাইলের তথ্য।":"Public profile information shared with the member's explicit consent.",locale,false);
}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 if(!/^[0-9a-f]{32}$/.test(id))notFound();
 let result;let client;
 try{
  client=await serverSupabase();
  if(!client)return <PublicMemberProfile state="setup"/>;
  result=await client.rpc("public_member_profile_details",{p_member_key:id}).maybeSingle();
 }catch{return <PublicMemberProfile state="error"/>;}
 if(result.error)return <PublicMemberProfile state="error"/>;
 if(!result.data)notFound();
 const admins=client?await publicRoleBadges(client,[result.data.member_key]):new Map<string,string>();
 return <PublicMemberProfile member={result.data} isAdmin={admins.has(result.data.member_key)} superAdmin={admins.get(result.data.member_key)==="super_admin"}/>;
}

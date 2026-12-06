import {notFound} from "next/navigation";
import {serverSupabase} from "@/lib/supabase/server";
import {PublicMemberProfile} from "@/components/public-member-profile";
export const dynamic="force-dynamic";
export const metadata={title:"Community profile ? Tamai",robots:{index:false,follow:true}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 if(!/^[0-9a-f]{32}$/.test(id))notFound();
 let result;
 try{
  const client=await serverSupabase();
  if(!client)return <PublicMemberProfile state="setup"/>;
  result=await client.rpc("public_member_profile_details",{p_member_key:id}).maybeSingle();
 }catch{return <PublicMemberProfile state="error"/>;}
 if(result.error)return <PublicMemberProfile state="error"/>;
 if(!result.data)notFound();
 return <PublicMemberProfile member={result.data}/>;
}

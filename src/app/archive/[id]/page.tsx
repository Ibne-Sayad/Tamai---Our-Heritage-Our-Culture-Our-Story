import {notFound} from "next/navigation";
import {serverSupabase} from "@/lib/supabase/server";
import {CommunityGate} from "@/components/community-shared";
import {PublishedDetail} from "@/components/published-archive";
export const dynamic="force-dynamic";
export const metadata={title:"Community contribution — Tamai"};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const client=await serverSupabase();
 if(!client)return <CommunityGate state="setup"/>;
 const{data,error}=await client.rpc("published_archive",{p_id:id}).maybeSingle();
 if(error)return <CommunityGate state="error"/>;
 if(!data)notFound();
 return <PublishedDetail entry={data}/>;
}

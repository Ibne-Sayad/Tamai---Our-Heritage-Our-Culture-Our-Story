import {isAdminRole} from "@/lib/roles";
import {notFound} from "next/navigation";
import {requireAccount} from "@/lib/supabase/guards";
import {serverSupabase} from "@/lib/supabase/server";
import {CommunityGate} from "@/components/community-shared";
import {AdminContributionEditor} from "@/components/admin-contribution-editor";
export const dynamic="force-dynamic";
export const metadata={title:"Edit contribution - Tamai",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const account=await requireAccount("/admin/"+id+"/edit",true);
 if(account.state!=="ready")return <CommunityGate state={account.state}/>;
 if(!isAdminRole(account.profile.role))return <CommunityGate state="forbidden"/>;
 const c=await serverSupabase();const{data,error}=await c!.from("contributions").select("*").eq("id",id).in("status",["submitted","under_review","approved","published","archived","unpublished"]).maybeSingle();
 if(error)return <CommunityGate state="error"/>;if(!data)notFound();
 return <AdminContributionEditor initial={data}/>;
}

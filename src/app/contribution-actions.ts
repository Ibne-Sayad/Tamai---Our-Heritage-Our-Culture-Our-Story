"use server";
import {isAdminRole} from "@/lib/roles";
import {revalidatePath} from "next/cache";
import {serverSupabase} from "@/lib/supabase/server";
import type {Json} from "@/types/database";
function invalidate(id:string){for(const path of ["/","/archive",`/archive/${id}`,"/history","/culture","/people-stories","/lungi-textile","/institutions","/gallery","/dashboard",`/dashboard/contributions/${id}`,"/admin",`/admin/${id}`])revalidatePath(path);}
export async function finalizeContribution(id:string,data:Json,publish:boolean){
 const client=await serverSupabase();if(!client)return {ok:false as const};const identity=await client.auth.getUser();if(identity.error||!identity.data.user)return {ok:false as const};
 const result=await client.rpc("finalize_contribution",{p_id:id,p_data:data,p_publish:publish}).single();if(result.error||!result.data)return {ok:false as const};invalidate(id);return {ok:true as const,record:result.data};
}
export async function publishReviewedContribution(id:string,notes:string){
 const client=await serverSupabase();if(!client)return {ok:false as const};const identity=await client.auth.getUser();if(identity.error||!identity.data.user)return {ok:false as const};
 const result=await client.rpc("publish_reviewed_contribution",{p_id:id,p_notes:notes}).single();if(result.error||!result.data)return {ok:false as const};invalidate(id);return {ok:true as const,record:result.data};
}
export async function refreshContribution(id:string){
 const client=await serverSupabase();if(!client)return;const identity=await client.auth.getUser();if(identity.error||!identity.data.user)return;
 const profile=await client.from("profiles").select("role").eq("id",identity.data.user.id).single();if(profile.error||!isAdminRole(profile.data?.role))return;invalidate(id);
}
export async function contributionLifecycle(id:string,action:string,reason:string){
 const client=await serverSupabase();if(!client)return {ok:false as const};const identity=await client.auth.getUser();if(identity.error||!identity.data.user)return {ok:false as const};
 const result=await client.rpc("admin_contribution_lifecycle",{p_id:id,p_action:action,p_reason:reason}).single();if(result.error||!result.data)return {ok:false as const};invalidate(id);return {ok:true as const,record:result.data};
}

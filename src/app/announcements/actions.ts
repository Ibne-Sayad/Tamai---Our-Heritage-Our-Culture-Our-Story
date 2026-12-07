"use server";
import {revalidatePath} from "next/cache";
import {serverSupabase} from "@/lib/supabase/server";
import type {Json} from "@/types/database";
// Every invocation is untrusted. The RPC checks the database role, ownership,
// editable state, optimistic version, field limits, photo path and consent.
export async function saveAnnouncement(id:string|null,data:Json,submit:boolean,updatedAt?:string){
 const client=await serverSupabase();
 if(!client)return {ok:false as const};
 const identity=await client.auth.getUser();
 if(identity.error||!identity.data.user)return {ok:false as const};
 const result=await client.rpc("save_announcement",{p_id:id,p_data:data,p_submit:submit,...(updatedAt?{p_updated_at:updatedAt}:{})}).single();
 if(result.error||!result.data)return {ok:false as const,stale:result.error?.message==="stale_edit"};
 const record=result.data;
 revalidatePath("/");revalidatePath("/announcements");revalidatePath(`/announcements/${record.id}`);
 revalidatePath("/dashboard/announcements");revalidatePath(`/dashboard/announcements/${record.id}`);
 revalidatePath("/admin/announcements");revalidatePath(`/admin/announcements/${record.id}`);
 return {ok:true as const,record};
}

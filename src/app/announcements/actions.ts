"use server";
import {invalidateAnnouncement} from "@/lib/announcement-cache";
import {serverSupabase} from "@/lib/supabase/server";
import type {Json} from "@/types/database";
// Every invocation is untrusted. The RPC checks the database role, ownership,
// editable state, optimistic version, field limits, photo path and consent.
export async function saveAnnouncement(id:string|null,data:Json,submit:boolean,updatedAt?:string,publish=false){
 const client=await serverSupabase();
 if(!client)return {ok:false as const};
 const identity=await client.auth.getUser();
 if(identity.error||!identity.data.user)return {ok:false as const};
 const result=submit?await client.rpc("finalize_announcement",{p_id:id,p_data:data,p_publish:publish,...(updatedAt?{p_updated_at:updatedAt}:{})}).single():await client.rpc("save_announcement",{p_id:id,p_data:data,p_submit:false,...(updatedAt?{p_updated_at:updatedAt}:{})}).single();
 if(result.error||!result.data)return {ok:false as const,stale:result.error?.message==="stale_edit"};
 const record=result.data;
 invalidateAnnouncement(record.id);
 return {ok:true as const,record};
}
export async function publishReviewedAnnouncement(id:string,notes:string,data?:Json,updatedAt?:string){
 const client=await serverSupabase();if(!client)return {ok:false as const};const identity=await client.auth.getUser();if(identity.error||!identity.data.user)return {ok:false as const};
 const result=await client.rpc("publish_reviewed_announcement",{p_id:id,p_notes:notes,...(data?{p_data:data,p_updated_at:updatedAt}:{})}).single();if(result.error||!result.data)return {ok:false as const};invalidateAnnouncement(id);return {ok:true as const,record:result.data};
}

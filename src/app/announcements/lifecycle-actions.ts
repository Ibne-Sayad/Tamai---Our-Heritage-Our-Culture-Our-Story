"use server";
import {isAdminRole} from "@/lib/roles";
import {privateRequestClient} from "@/lib/private-request-client";
import {serverSupabase} from "@/lib/supabase/server";
import {invalidateAnnouncement} from "@/lib/announcement-cache";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function adminClient(){
 const client=await serverSupabase();if(!client)return null;
 const{data,error}=await client.auth.getUser();if(error||!data.user)return null;
 const profile=await client.from("profiles").select("role").eq("id",data.user.id).single();
 return !profile.error&&isAdminRole(profile.data?.role)?client:null;
}
export async function changeAnnouncementState(id:string,action:string,reason:string,reviewed:boolean,archiveAt:string|null=null){
 if(!uuid.test(id)||!["archive","restore","unpublish","republish"].includes(action)||typeof reason!=="string"||reason.length>2000||typeof reviewed!=="boolean")return {ok:false as const};
 const client=await adminClient();if(!client)return {ok:false as const};
 const{data,error}=await client.rpc("admin_announcement_lifecycle",{p_id:id,p_action:action,p_reason:reason,p_reviewed:reviewed,p_archive_at:archiveAt}).single();
 if(error||!data)return {ok:false as const};invalidateAnnouncement(id);return {ok:true as const,record:data};
}
export async function configureAnnouncement(id:string,version:string,values:{archive_at:string|null;event_ends_at:string|null;expires_at:string|null;pin_until:string|null}){
 if(!uuid.test(id)||!values||typeof version!=="string")return {ok:false as const};const client=await adminClient();if(!client)return {ok:false as const};
 const{data,error}=await client.rpc("configure_announcement_lifecycle",{p_id:id,p_updated_at:version,p_archive_at:values.archive_at,p_event_ends_at:values.event_ends_at,p_expires_at:values.expires_at,p_pin_until:values.pin_until}).single();
 if(error||!data)return {ok:false as const};invalidateAnnouncement(id);return {ok:true as const,record:data};
}
export async function setAnnouncementPriority(id:string,position:number,version:string){
 if(!uuid.test(id)||!Number.isInteger(position)||position<0||position>100||typeof version!=="string")return {ok:false as const,expired:false};
 const client=await adminClient();if(!client)return {ok:false as const,expired:false};
 const{data,error}=await client.rpc("set_announcement_priority",{p_id:id,p_position:position,p_updated_at:version}).single();
 if(error||!data)return {ok:false as const,expired:error?.message==="pin_expired"};invalidateAnnouncement(id);return {ok:true as const,record:data};
}
export async function submitRemovalRequest(id:string,data:{relationship:string;reason:string;contact:string;confirmed:boolean;website:string}){
 if(!data||typeof data.reason!=="string"||typeof data.contact!=="string"||typeof data.website!=="string")return {ok:false};
 if(data.website)return {ok:true};
 if(!uuid.test(id)||data.confirmed!==true||!["author","affected","representative"].includes(data.relationship)||data.reason.trim().length<10||data.reason.length>2000||data.contact.length>254)return {ok:false};
 const connection=await privateRequestClient();if(!connection)return {ok:false};const{client,clientHash}=connection;
 const{error}=await client.rpc("request_announcement_removal",{p_id:id,p_relationship:data.relationship,p_reason:data.reason,p_contact:data.contact,p_client_hash:clientHash});
 return {ok:!error};
}
export async function reviewRemovalRequest(id:string,action:string,notes:string){
 if(!uuid.test(id)||!["review","unpublish","reject","resolve"].includes(action)||typeof notes!=="string"||notes.length>2000)return {ok:false as const};
 const client=await adminClient();if(!client)return {ok:false as const};
 const{data,error}=await client.rpc("review_announcement_removal",{p_id:id,p_action:action,p_notes:notes}).single();
 if(error||!data)return {ok:false as const};invalidateAnnouncement(data.announcement_id);return {ok:true as const,record:data};
}

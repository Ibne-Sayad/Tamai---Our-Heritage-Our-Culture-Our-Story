"use server";
import {isAdminRole} from "@/lib/roles";
import {revalidatePath} from "next/cache";
import {privateRequestClient} from "@/lib/private-request-client";
import {validContact,contactReference} from "@/lib/contact-validation";
import {serverSupabase} from "@/lib/supabase/server";
export async function submitContact(data:unknown){
 if(!validContact(data))return {ok:false};if(data.website)return {ok:true};
 try{const connection=await privateRequestClient();if(!connection)return {ok:false};const{client,clientHash}=connection;
 const{error}=await client.rpc("submit_contact_request",{p_topic:data.topic,p_message:data.message.trim(),p_reply_email:data.reply_email.trim(),p_reference:contactReference(data.reference)!,p_client_hash:clientHash});return {ok:!error};
 }catch{return {ok:false};}
}
export async function reviewContact(id:string,action:string,notes:string){
 if(!/^[0-9a-f-]{36}$/i.test(id)||!["review","resolve","reject"].includes(action)||typeof notes!=="string"||Array.from(notes).length>2000)return {ok:false};
 try{const client=await serverSupabase();if(!client)return {ok:false};const{data,error}=await client.auth.getUser();if(error||!data.user)return {ok:false};
 const profile=await client.from("profiles").select("role").eq("id",data.user.id).single();if(profile.error||!isAdminRole(profile.data?.role))return {ok:false};
 const result=await client.rpc("review_contact_request",{p_id:id,p_action:action,p_notes:notes});if(result.error)return {ok:false};revalidatePath("/admin/contact-requests");return {ok:true};
 }catch{return {ok:false};}
}

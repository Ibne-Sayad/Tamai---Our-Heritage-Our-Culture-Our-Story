"use server";
import {revalidatePath} from "next/cache";
import {serverSupabase} from "@/lib/supabase/server";
import {invalidateAnnouncement} from "@/lib/announcement-cache";
export async function deletePost(kind:"announcement"|"contribution",id:string){
 if(!["announcement","contribution"].includes(kind)||typeof id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return {ok:false};
 const client=await serverSupabase();if(!client)return {ok:false};const user=await client.auth.getUser();if(user.error||!user.data.user)return {ok:false};
 const profile=await client.from("profiles").select("role").eq("id",user.data.user.id).single();if(profile.error||profile.data?.role!=="super_admin")return {ok:false};
 const result=await client.rpc("delete_post",{p_kind:kind,p_id:id});if(result.error)return {ok:false};
 if(kind==="announcement"){invalidateAnnouncement(id);revalidatePath(`/api/community/announcements/${id}/photo`);}
 else{for(const path of ["/","/archive",`/archive/${id}`,"/history","/culture","/people-stories","/lungi-textile","/gallery","/dashboard",`/dashboard/contributions/${id}`,"/admin",`/admin/${id}`])revalidatePath(path);}
 revalidatePath("/sitemap.xml");return {ok:true};
}

"use server";
import {revalidatePath} from "next/cache";
import {serverSupabase} from "@/lib/supabase/server";
import type {AdminManagementData} from "@/types/admin-management";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function superClient(){const c=await serverSupabase();if(!c)return null;const u=await c.auth.getUser();if(u.error||!u.data.user)return null;const p=await c.from("profiles").select("role").eq("id",u.data.user.id).single();return !p.error&&p.data?.role==="super_admin"?c:null;}
function invalidate(){for(const p of ["/","/community","/admin/manage-admins","/dashboard/admin-application"])revalidatePath(p);revalidatePath("/community/[id]","page");}
export async function loadAdminManagement(page:number,search:string){
 if(!Number.isInteger(page)||page<0||page>10000||typeof search!=="string"||search.length>120)return {ok:false as const};
 const c=await superClient();if(!c)return {ok:false as const};const r=await c.rpc("admin_management_data",{p_page:page,p_search:search});return r.error||!r.data?{ok:false as const}:{ok:true as const,data:r.data as unknown as AdminManagementData};
}
export async function reserveAdminReauthentication(){const c=await superClient();if(!c)return {ok:false};const r=await c.rpc("reserve_admin_reauthentication");return {ok:!r.error};}
export async function manageAdmin(target:string,grant:boolean,reason:string){
 if(!uuid.test(target)||typeof grant!=="boolean"||typeof reason!=="string"||reason.trim().length<3||Array.from(reason).length>1000)return {ok:false};
 const c=await superClient();if(!c)return {ok:false};const r=await c.rpc("manage_admin_role",{p_target:target,p_grant:grant,p_reason:reason});if(r.error)return {ok:false};invalidate();return {ok:true};
}
export async function reviewAdminApplication(id:string,approve:boolean,notes:string){
 if(!uuid.test(id)||typeof approve!=="boolean"||typeof notes!=="string"||notes.trim().length<3||Array.from(notes).length>1000)return {ok:false};
 const c=await superClient();if(!c)return {ok:false};const r=await c.rpc("review_admin_application",{p_id:id,p_approve:approve,p_notes:notes});if(r.error)return {ok:false};invalidate();return {ok:true};
}
export async function applyForAdmin(message:string){
 if(typeof message!=="string"||Array.from(message.trim()).length<10||Array.from(message).length>1000)return {ok:false};
 const c=await serverSupabase();if(!c)return {ok:false};const u=await c.auth.getUser();if(u.error||!u.data.user)return {ok:false};
 const r=await c.rpc("apply_for_admin",{p_message:message.trim()});if(r.error)return {ok:false};revalidatePath("/dashboard/admin-application");return {ok:true};
}

import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/types/database";
export async function publicRoleBadges(client:SupabaseClient<Database>,keys:string[]):Promise<Map<string,"admin"|"super_admin">>{
 const requested=[...new Set(keys.filter(key=>/^[0-9a-f]{32}$/.test(key)))].slice(0,13);if(!requested.length)return new Map();
 try{const r=await client.rpc("public_member_role_badges",{p_member_keys:requested});if(r.error)return new Map();return new Map((r.data??[]).filter(row=>requested.includes(row.member_key)&&(row.badge==="admin"||row.badge==="super_admin")).map(row=>[row.member_key,row.badge as "admin"|"super_admin"]));}catch{return new Map();}
}
export async function publicAdminKeys(client:SupabaseClient<Database>,keys:string[]):Promise<Set<string>>{
 const requested=[...new Set(keys.filter(key=>/^[0-9a-f]{32}$/.test(key)))].slice(0,13);
 if(!requested.length)return new Set();
 try{
  const {data,error}=await client.rpc("public_member_badges",{p_member_keys:requested});
  if(error)return new Set();
  return new Set((data??[]).filter(row=>row.is_admin===true&&requested.includes(row.member_key)).map(row=>row.member_key));
 }catch{return new Set();}
}

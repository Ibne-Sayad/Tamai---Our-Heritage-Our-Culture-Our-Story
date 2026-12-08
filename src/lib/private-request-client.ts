import {createHmac} from "node:crypto";
import {isIP} from "node:net";
import {headers} from "next/headers";
import {serverSupabase} from "./supabase/server";
// Reuse the announcement intake boundary and shared abuse budget; never return this to a client.
export async function privateRequestClient(){
 const secret=process.env.COMMUNITY_AVATAR_PROXY_SECRET;if(!secret||secret.length<32)return null;
 const incoming=await headers();let ip=incoming.get("x-forwarded-for")?.split(",")[0].trim()??"";
 if(!isIP(ip)){if(process.env.VERCEL==="1")return null;ip="local-development";}
 const clientHash=createHmac("sha256",secret).update("announcement-removal:"+new Date().toISOString().slice(0,10)+":"+ip).digest("hex");
 const client=await serverSupabase({"x-tamai-avatar-proxy":secret});if(!client)return null;
 await client.auth.getUser();
 return {client,clientHash};
}

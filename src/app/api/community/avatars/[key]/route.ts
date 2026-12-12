import {serverSupabase} from "@/lib/supabase/server";
import {imageThumbnail,thumbnailWidth} from "@/lib/image-thumbnail";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
export async function GET(_request:Request,{params}:{params:Promise<{key:string}>}){
 const {key}=await params;
 if(!/^[0-9a-f]{32}$/.test(key))return new Response(null,{status:404,headers});
 const secret=process.env.COMMUNITY_AVATAR_PROXY_SECRET;
 if(!secret||secret.length<32)return new Response(null,{status:503,headers});
 try{
  const width=thumbnailWidth(_request)??320;
  const client=await serverSupabase({"x-tamai-avatar-proxy":secret});
  if(!client)return new Response(null,{status:503,headers});
  const result=await client.rpc("resolve_community_avatar",{p_member_key:key});
  if(result.error||!result.data)return new Response(null,{status:404,headers});
  const file=await client.storage.from("avatars").download(result.data);
  if(file.error||!file.data||file.data.size===0||file.data.size>2*1024*1024||
   !["image/jpeg","image/png","image/webp"].includes(file.data.type))return new Response(null,{status:404,headers});
  const body=await imageThumbnail(file.data,width);
  return new Response(body,{headers:{...headers,"Content-Type":body.type}});
 }catch{return new Response(null,{status:404,headers});}
}

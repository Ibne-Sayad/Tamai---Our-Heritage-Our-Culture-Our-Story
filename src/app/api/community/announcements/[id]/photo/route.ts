import {serverSupabase} from "@/lib/supabase/server";
import {imageThumbnail,thumbnailWidth} from "@/lib/image-thumbnail";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new Response(null,{status:404,headers});
 const secret=process.env.COMMUNITY_AVATAR_PROXY_SECRET;
 if(!secret||secret.length<32)return new Response(null,{status:503,headers});
 try{
  const width=thumbnailWidth(request);
  const client=await serverSupabase({"x-tamai-avatar-proxy":secret});
  if(!client)return new Response(null,{status:503,headers});
  const result=await client.rpc("resolve_announcement_photo",{p_id:id});
  if(result.error||!result.data)return new Response(null,{status:404,headers});
  const file=await client.storage.from("announcement-images").download(result.data);
  if(file.error||!file.data||!file.data.size||file.data.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.data.type))return new Response(null,{status:404,headers});
  // Decode and normalize even the largest variant; unvalidated bytes never reach the browser.
  const body=await imageThumbnail(file.data,width??960);
  return new Response(body,{headers:{...headers,"Content-Type":body.type}});
 }catch{return new Response(null,{status:404,headers});}
}

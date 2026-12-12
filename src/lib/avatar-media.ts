import {browserSupabase} from "./supabase/client";
// Never accept arbitrary URLs or return signed/private Storage URLs to public viewers.
export async function avatarBlob(source:string,privatePhoto:boolean,large:boolean,signal?:AbortSignal):Promise<Blob>{
 let blob:Blob;
 if(privatePhoto){
  if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webp|png|jpg|jpeg)$/i.test(source))throw Error("photo");
  const client=browserSupabase();if(!client)throw Error("photo");const r=await client.storage.from("avatars").download(source);if(r.error||!r.data)throw Error("photo");blob=r.data;
 }else{
  if(!/^\/api\/community\/avatars\/[0-9a-f]{32}$/.test(source))throw Error("photo");
  const r=await fetch(source+"?w="+(large?960:320),{cache:"no-store",redirect:"error",signal});if(!r.ok)throw Error("photo");blob=await r.blob();
 }
 if(!blob.size||blob.size>2*1024*1024||!["image/jpeg","image/png","image/webp"].includes(blob.type))throw Error("photo");return blob;
}

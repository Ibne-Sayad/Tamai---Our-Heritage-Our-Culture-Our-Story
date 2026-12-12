"use client";
import {browserSupabase} from "./client";
export async function prepareUpload(file:File,avatar=false):Promise<{file:Blob;extension:string}>{
 const image=["image/jpeg","image/png","image/webp"].includes(file.type);
 const limit=(avatar?10:image?5:10)*1024*1024;
 if(file.size>limit||file.size===0||(!image&&(avatar||file.type!=="application/pdf")))throw new Error("file");
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 if(!image){if(new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")throw new Error("file");return{file,extension:"pdf"};}
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
 const webp=new TextDecoder().decode(bytes.slice(0,4))==="RIFF"&&new TextDecoder().decode(bytes.slice(8,12))==="WEBP";
 if(!jpeg&&!png&&!webp)throw new Error("file");
 if(avatar&&!((jpeg&&file.type==="image/jpeg")||(png&&file.type==="image/png")||(webp&&file.type==="image/webp")))throw new Error("file");
 let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});}catch{throw new Error("file");}
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>40000000)throw new Error("file");
  const scale=Math.min(1,(avatar?1024:1600)/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d");if(!ctx)throw new Error("file");ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const encode=(quality:number)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("file")),"image/webp",quality));
  let blob=await encode(.82);if(avatar&&blob.size>512*1024)blob=await encode(.68);if(avatar&&blob.size>512*1024)blob=await encode(.54);
  if(avatar&&(!blob.size||blob.size>2*1024*1024||!["image/webp","image/png","image/jpeg"].includes(blob.type)))throw new Error("file");
  return{file:blob,extension:blob.type==="image/webp"?"webp":blob.type==="image/jpeg"?"jpg":"png"};
 }finally{bitmap.close();}
}
export type PreparedUpload={file:Blob;extension:string};
export async function uploadObject(bucket:string,folder:string,file:File,avatar=false,retry?:{id:string;prepared:PreparedUpload}){
 const c=browserSupabase();if(!c)throw new Error("setup");
 const prepared=retry?.prepared??await prepareUpload(file,avatar);const path=folder+"/"+(retry?.id??crypto.randomUUID())+"."+prepared.extension;
 const{error}=await c.storage.from(bucket).upload(path,prepared.file,{contentType:prepared.file.type,upsert:false,cacheControl:"60"});
 // A lost response can leave the immutable object in Storage. Retry the same UUID,
 // never overwrite it; register_media still verifies its owner and contribution.
 if(error&&!(retry&&(String(error.statusCode)==="409"||error.message==="The resource already exists")))throw error;return path;
}

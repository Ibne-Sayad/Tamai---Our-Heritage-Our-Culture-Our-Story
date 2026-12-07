import sharp from "sharp";

export const thumbnailWidths=[320,640,960] as const;
export function thumbnailWidth(request:Request):number|undefined{
 const values=new URL(request.url).searchParams.getAll("w");
 if(!values.length)return undefined;
 if(values.length!==1||!thumbnailWidths.some(width=>String(width)===values[0]))throw new Error("width");
 return Number(values[0]);
}
// Called only after the existing published-image RPC has authorized the object.
// No shared cache: withdrawal of publication takes effect on the next request.
export async function imageThumbnail(file:Blob,width:number):Promise<Blob>{
 const input=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000,animated:false});
 const metadata=await input.metadata();
 if(!["jpeg","png","webp"].includes(metadata.format??""))throw new Error("format");
 const output=await input.rotate().resize({width,height:width,fit:"inside",withoutEnlargement:true})
  .webp({quality:75,effort:3}).toBuffer();
 return new Blob([new Uint8Array(output)],{type:"image/webp"});
}

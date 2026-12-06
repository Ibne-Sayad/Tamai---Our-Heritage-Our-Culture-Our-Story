import type {SupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@/types/database";
import type {Media} from "@/types/community";
import {uploadObject,type PreparedUpload} from "./supabase/uploads";
export type PendingAttachment={id:string;file:File;prepared:PreparedUpload;preview:string;path?:string};
export async function attachPending(client:SupabaseClient<Database>,contribution:string,owner:string,item:PendingAttachment,adminMode=false):Promise<Media>{
 const bucket=item.file.type==="application/pdf"?"contribution-documents":"contribution-images";
 item.path??=await uploadObject(bucket,owner+"/"+contribution,item.file,false,item);
 const lookup=()=>client.from("contribution_media").select("*").eq("contribution_id",contribution).eq("bucket",bucket).eq("path",item.path!).maybeSingle();
 const existing=await lookup();if(existing.error)throw existing.error;if(existing.data)return existing.data;
 const result=await client.rpc(adminMode?"admin_register_media":"register_media",{p_contribution:contribution,p_bucket:bucket,p_path:item.path,p_name:item.file.name}).single();
 if(!result.error)return result.data;
 // Registration may have committed even if its response was interrupted.
 const recovered=await lookup();if(recovered.data&&!recovered.error)return recovered.data;
 throw result.error;
}

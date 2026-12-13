import {cookies} from "next/headers";
import {publicSeo,type SeoPath} from "@/content/seo";
import {publicEditorialPhotographs} from "@/content/editorial";
import {languageKey,savedLocale} from "./language";
import {pageMetadata} from "./site";
import {publicArchive,publicAnnouncements} from "./public-discovery";
export async function seoLocale(){return savedLocale((await cookies()).get(languageKey)?.value)??"bn";}
export async function publicPageMetadata(path:SeoPath){
 const locale=await seoLocale(),copy=publicSeo[path][locale];let index=true;
 if(path==="/archive")index=(await publicArchive()).rows.length>0;
 if(path==="/announcements")index=(await publicAnnouncements()).rows.length>0;
 if(path==="/people-stories")index=(await publicArchive(undefined,0,"story")).rows.length>0;
 if(path==="/gallery")index=publicEditorialPhotographs("gallery").length>0||(await publicArchive(undefined,0,"photo",true)).rows.length>0;
 return pageMetadata(path,copy.title,copy.description,locale,index);
}

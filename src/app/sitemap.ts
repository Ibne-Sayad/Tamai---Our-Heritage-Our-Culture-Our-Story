import {policyPaths} from "@/content/policies";
import type { MetadataRoute } from "next";
import {siteUrl} from "@/lib/site";
import {editorialSeoPaths} from "@/content/seo";
import {publicEditorialPhotographs} from "@/content/editorial";
import {publicArchive,publicAnnouncements} from "@/lib/public-discovery";
export const dynamic = "force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const paths=new Set<string>([...editorialSeoPaths,...policyPaths]);
 // Four bounded public lookups, independent of collection size; never scan all pages.
 const [archive,announcements,images,stories]=await Promise.all([publicArchive(),publicAnnouncements(),publicArchive(undefined,0,"photo",true),publicArchive(undefined,0,"story")]);
 if(archive.rows.length)paths.add("/archive");
 for(const entry of archive.rows.slice(0,12)){
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(entry.id))paths.add("/archive/"+entry.id);
 }
 // Keep editorial destinations discoverable; their own metadata gates empty results.
 paths.add("/people-stories");paths.add("/gallery");paths.add("/announcements");
 if(!(announcements.rows.length))paths.delete("/announcements");
 if(!publicEditorialPhotographs("gallery").length&&!images.rows.length)paths.delete("/gallery");
 if(!stories.rows.length)paths.delete("/people-stories");
 return Array.from(paths,path=>({url:new URL(path,siteUrl).toString()}));
}

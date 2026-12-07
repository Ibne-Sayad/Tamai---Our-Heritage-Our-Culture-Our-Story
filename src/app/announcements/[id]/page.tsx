import {notFound} from "next/navigation";
import {publicAnnouncements,publicAnnouncementInformation} from "@/lib/public-discovery";
import {pageMetadata} from "@/lib/site";
import {seoLocale} from "@/lib/seo";
import {publicSeo} from "@/content/seo";
import {AnnouncementDetail} from "@/components/announcements-public";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const{id}=await params,locale=await seoLocale(),copy=publicSeo["/announcements"][locale];
 const result=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?await publicAnnouncements(id):null;
 const entry=result?.state==="ready"?result.rows[0]:undefined;
 return pageMetadata("/announcements/"+id,entry?entry.title+" | Tamai":copy.title,entry?entry.body.replace(/\s+/g," ").slice(0,160):copy.description,locale,false);
}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const result=await publicAnnouncements(id);
 if(result.state!=="ready")return <AnnouncementDetail state={result.state}/>;
 const entry=result.rows[0];if(!entry)notFound();return <AnnouncementDetail entry={entry} information={await publicAnnouncementInformation(id)}/>;
}

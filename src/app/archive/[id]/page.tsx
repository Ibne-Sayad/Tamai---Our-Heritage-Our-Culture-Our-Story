import {notFound} from "next/navigation";
import {publicArchive} from "@/lib/public-discovery";
import {pageMetadata} from "@/lib/site";
import {seoLocale} from "@/lib/seo";
import {publicSeo} from "@/content/seo";
import {CommunityGate} from "@/components/community-shared";
import {PublishedDetail} from "@/components/published-archive";
import {contributionCategories} from "@/content/contribution-categories";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const{id}=await params,locale=await seoLocale(),copy=publicSeo["/archive"][locale];
 const result=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?await publicArchive(id):null;
 const entry=result?.state==="ready"?result.rows[0]:undefined;
 return pageMetadata("/archive/"+id,entry?entry.title+" | "+contributionCategories[entry.contribution_type].label[locale]+" | Tamai":copy.title,entry?entry.description.replace(/\s+/g," ").slice(0,160):copy.description,locale,!!entry);
}
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const result=await publicArchive(id);
 if(result.state!=="ready")return <CommunityGate state={result.state}/>;
 const data=result.rows[0];
 if(!data)notFound();
 return <PublishedDetail entry={data}/>;
}

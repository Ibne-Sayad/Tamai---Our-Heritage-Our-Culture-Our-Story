import {publicArchive} from "@/lib/public-discovery";
import {PublishedArchive} from "@/components/published-archive";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/archive");
export default async function Page(){const result=await publicArchive();return <PublishedArchive initialRows={result.state==="ready"?result.rows:undefined}/>;}

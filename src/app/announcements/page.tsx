import {publicAnnouncements} from "@/lib/public-discovery";
import {AnnouncementFeed} from "@/components/announcements-public";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/announcements");
export default async function Page(){const result=await publicAnnouncements();return <AnnouncementFeed initialRows={result.state==="ready"?result.rows:undefined}/>;}

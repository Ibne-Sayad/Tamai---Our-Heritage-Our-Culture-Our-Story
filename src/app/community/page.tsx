import {CommunityDirectory} from "@/components/community-directory";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/community");
export default function Page(){return <CommunityDirectory/>;}

import {featuredCommunity} from "@/lib/featured-community";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/");
import { Home } from "@/components/home";
export default async function Page() { const community=await featuredCommunity();return <Home community={community}/>; }

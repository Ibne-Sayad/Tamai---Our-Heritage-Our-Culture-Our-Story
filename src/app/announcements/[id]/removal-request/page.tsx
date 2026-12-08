import {notFound} from "next/navigation";
import {publicAnnouncements} from "@/lib/public-discovery";
import {AnnouncementRemovalForm} from "@/components/announcement-removal";
import {CommunityGate} from "@/components/community-shared";
export const dynamic="force-dynamic";
export const metadata={title:"Private removal request | Tamai",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();const result=await publicAnnouncements(id);if(result.state!=='ready')return <CommunityGate state={result.state}/>;if(!result.rows.length)notFound();return <AnnouncementRemovalForm id={id}/>;}

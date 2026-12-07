import {notFound} from "next/navigation";
import {requireAccount} from "@/lib/supabase/guards";
import {serverSupabase} from "@/lib/supabase/server";
import {CommunityGate} from "@/components/community-shared";
import {AnnouncementEditor} from "@/components/announcements-manage";
export const dynamic="force-dynamic";
export const metadata={title:"Announcement ? Tamai",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const{id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const account=await requireAccount("/dashboard/announcements/"+id);if(account.state!=="ready")return <CommunityGate state={account.state}/>;
 const client=await serverSupabase();if(!client)return <CommunityGate state="setup"/>;
 const{data,error}=await client.from("announcements").select("*").eq("id",id).maybeSingle();if(error)return <CommunityGate state="error"/>;
 if(!data||data.user_id!==account.user.id)notFound();return <AnnouncementEditor initial={data} role={account.profile.role} userId={account.user.id} />;
}

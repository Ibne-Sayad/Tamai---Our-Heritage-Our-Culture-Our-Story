import {requireAccount} from "@/lib/supabase/guards";
import {CommunityGate} from "@/components/community-shared";
import {AnnouncementManager} from "@/components/announcements-manage";
export const dynamic="force-dynamic";
export const metadata={title:"Announcements ? Tamai",robots:{index:false,follow:false}};
export default async function Page(){const account=await requireAccount("/admin/announcements",true);return account.state==="ready"?<AnnouncementManager userId={account.user.id} role={account.profile.role} review/>:<CommunityGate state={account.state}/>;}

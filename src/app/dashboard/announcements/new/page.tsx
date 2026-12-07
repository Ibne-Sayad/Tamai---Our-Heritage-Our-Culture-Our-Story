import {requireAccount} from "@/lib/supabase/guards";
import {CommunityGate} from "@/components/community-shared";
import {AnnouncementEditor} from "@/components/announcements-manage";
export const dynamic="force-dynamic";
export const metadata={title:"Submit announcement ? Tamai",robots:{index:false,follow:false}};
export default async function Page(){const account=await requireAccount("/dashboard/announcements/new");return account.state==="ready"?<AnnouncementEditor role={account.profile.role} userId={account.user.id}/>:<CommunityGate state={account.state}/>;}

import {isAdminRole} from "@/lib/roles";
import {requireAccount} from "@/lib/supabase/guards";
import {CommunityGate} from "@/components/community-shared";
import {AnnouncementRemovalQueue} from "@/components/announcement-removal";
export const dynamic="force-dynamic";
export const metadata={title:"Removal requests | Tamai",robots:{index:false,follow:false}};
export default async function Page(){const account=await requireAccount('/admin/announcements/removal-requests',true);if(account.state!=='ready')return <CommunityGate state={account.state}/>;return isAdminRole(account.profile.role)?<AnnouncementRemovalQueue/>:<CommunityGate state="forbidden"/>;}

import {isAdminRole} from "@/lib/roles";
import {requireAccount} from "@/lib/supabase/guards";
import {CommunityGate} from "@/components/community-shared";
import {PrivateContactQueue} from "@/components/private-contact";
export const dynamic="force-dynamic";
export const metadata={title:"Private requests | Tamai",robots:{index:false,follow:false}};
export default async function Page(){const account=await requireAccount('/admin/contact-requests',true);if(account.state!=='ready')return <CommunityGate state={account.state}/>;return isAdminRole(account.profile.role)?<PrivateContactQueue/>:<CommunityGate state="forbidden"/>;}

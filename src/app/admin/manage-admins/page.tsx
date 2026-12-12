import {requireAccount} from "@/lib/supabase/guards";
import {CommunityGate} from "@/components/community-shared";
import {AdminManagement} from "@/components/admin-management";
export const dynamic="force-dynamic";
export const metadata={title:"Manage Admins | Tamai",robots:{index:false,follow:false}};
export default async function Page(){const a=await requireAccount("/admin/manage-admins",true);if(a.state!=="ready")return <CommunityGate state={a.state}/>;return a.profile.role==="super_admin"?<AdminManagement/>:<CommunityGate state="forbidden"/>;}

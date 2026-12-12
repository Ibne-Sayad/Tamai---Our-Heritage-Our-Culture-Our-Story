import {requireAccount} from "@/lib/supabase/guards";
import {serverSupabase} from "@/lib/supabase/server";
import {isAdminRole} from "@/lib/roles";
import {CommunityGate} from "@/components/community-shared";
import {AdminApplicationForm} from "@/components/admin-management";
export const dynamic="force-dynamic";
export const metadata={title:"Admin application | Tamai",robots:{index:false,follow:false}};
export default async function Page(){const a=await requireAccount("/dashboard/admin-application");if(a.state!=="ready")return <CommunityGate state={a.state}/>;const c=await serverSupabase();const r=await c!.rpc("my_admin_applications");return r.error?<CommunityGate state="error"/>:<AdminApplicationForm initial={r.data??[]} canApply={!isAdminRole(a.profile.role)}/>;}

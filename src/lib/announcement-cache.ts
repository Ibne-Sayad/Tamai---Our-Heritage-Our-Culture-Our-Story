import {revalidatePath} from "next/cache";
export function invalidateAnnouncement(id:string){
 for(const path of ["/","/announcements",`/announcements/${id}`,"/dashboard/announcements",`/dashboard/announcements/${id}`,"/admin/announcements",`/admin/announcements/${id}`,"/admin/announcements/removal-requests"]){revalidatePath(path);}
}

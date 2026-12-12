export const announcementCategories=["death","good_news","event","village_news","urgent"] as const;
export type AnnouncementCategory=typeof announcementCategories[number];
export const announcementStatuses=["draft","submitted","under_review","needs_changes","rejected","published","archived","unpublished"] as const;
export type AnnouncementStatus=typeof announcementStatuses[number];
export interface Announcement {pin_order:number;deleted_at?:string|null;id:string;user_id:string;category:AnnouncementCategory;title:string;body:string;source_information:string;permission_basis:string;permission_confirmed:boolean;family_authorized:boolean;status:AnnouncementStatus;reviewer_notes:string;is_pinned:boolean;created_at:string;updated_at:string;published_at:string|null;relevant_date:string|null;relevant_time:string|null;location_text:string;photo_path:string|null;public_authorized:boolean;active_since:string|null;archived_at:string|null;unpublished_at:string|null;archive_at:string|null;event_ends_at:string|null;expires_at:string|null;pin_until:string|null;lifecycle_reason:string;}
export interface PublicAnnouncement {id:string;category:AnnouncementCategory;title:string;excerpt:string;body:string;published_at:string;is_pinned:boolean;status?:AnnouncementStatus;}
export interface AnnouncementEvent {id:number;announcement_id:string;actor_id:string|null;from_status:string|null;to_status:AnnouncementStatus;before_values:Record<string,unknown>|null;after_values:Record<string,unknown>;created_at:string;}
export interface AnnouncementInformation {relevant_date:string|null;relevant_time:string|null;location_text:string;photo_url:string|null;}

export interface AnnouncementRemovalRequest {id:string;announcement_id:string;requester_id:string|null;relationship:"author"|"affected"|"representative";contact_email:string;reason:string;status:"open"|"under_review"|"rejected"|"resolved";resolution_notes:string;created_at:string;updated_at:string;}
export interface AnnouncementRemovalEvent {id:number;request_id:string;actor_id:string|null;created_at:string;before_values:Record<string,unknown>|null;after_values:Record<string,unknown>;}

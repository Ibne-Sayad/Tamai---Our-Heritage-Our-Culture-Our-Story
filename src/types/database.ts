import type {FeaturedMember} from "./community";
import type {Announcement,AnnouncementEvent,PublicAnnouncement,AnnouncementInformation} from "./announcements";
import type { Profile,PublicMember,Para,Contribution,Media,Member,PublishedContribution,PublishedArchiveEntry,ReviewEvent } from "./community";
export type Json = string|number|boolean|null|{[key:string]:Json|undefined}|Json[];
type Table<T> = {Row:{[K in keyof T]:T[K]};Insert:never;Update:never;Relationships:[]};
export type Database = { public:{
 Tables:{announcements:Table<Announcement>;announcement_events:Table<AnnouncementEvent>;contribution_edits:Table<{id:number;contribution_id:string;admin_id:string;created_at:string;changes:Json}>;profiles:Table<Profile>;paras:Table<Para>;contributions:Table<Contribution>;contribution_media:Table<Media>;review_events:Table<ReviewEvent>};
 Views:Record<string,never>;Enums:Record<string,never>;CompositeTypes:Record<string,never>;
 Functions:{
 public_member_badges:{Args:{p_member_keys:string[]};Returns:{member_key:string;is_admin:boolean}[]};
 featured_community_members:{Args:Record<string,never>;Returns:FeaturedMember[]};
 public_announcement_information:{Args:{p_id:string};Returns:AnnouncementInformation[]};
 resolve_announcement_photo:{Args:{p_id:string};Returns:string|null};
 public_announcements:{Args:{p_page?:number;p_id?:string;p_limit?:number;p_category?:string;p_pinned?:boolean};Returns:PublicAnnouncement[]};
 save_announcement:{Args:{p_id:string|null;p_data:Json;p_submit?:boolean;p_updated_at?:string};Returns:Announcement[]};
 review_announcement:{Args:{p_id:string;p_status:string;p_notes?:string};Returns:Announcement[]};
 pin_announcement:{Args:{p_id:string;p_pinned:boolean};Returns:Announcement[]};
 public_member_profile_details:{Args:{p_member_key:string};Returns:PublicMember[]};
 public_member_profile:{Args:{p_member_key:string};Returns:Member[]};
 resolve_community_avatar:{Args:{p_member_key:string};Returns:string|null};
 save_profile:{Args:{p_data:Json};Returns:Profile[]};
 save_contribution:{Args:{p_id:string|null;p_data:Json;p_submit:boolean};Returns:Contribution[]};
 admin_edit_contribution:{Args:{p_id:string;p_data:Json;p_updated_at:string};Returns:Contribution[]};
 admin_register_media:{Args:{p_contribution:string;p_bucket:string;p_path:string;p_name:string};Returns:Media[]};
 admin_remove_media:{Args:{p_id:string};Returns:undefined};
 admin_publish_contribution:{Args:{p_id:string;p_notes?:string};Returns:Contribution[]};
 review_contribution:{Args:{p_id:string;p_status:string;p_notes:string};Returns:Contribution[]};
 register_media:{Args:{p_contribution:string;p_bucket:string;p_path:string;p_name:string};Returns:Media[]};
 remove_media:{Args:{p_id:string};Returns:undefined};
 community_members:{Args:{p_search?:string;p_para?:string;p_school?:string;p_country?:string;p_relationship?:string;p_page?:number};Returns:Member[]};
 community_directory:{Args:{p_search?:string;p_para?:string;p_school?:string;p_country?:string;p_relationship?:string;p_page?:number;p_city?:string};Returns:Member[]};
 published_archive:{Args:{p_search?:string;p_type?:string;p_page?:number;p_id?:string;p_images_only?:boolean};Returns:PublishedArchiveEntry[]};
 resolve_published_image:{Args:{p_contribution:string;p_image:string};Returns:string|null};
 published_contributions:{Args:{p_page?:number};Returns:PublishedContribution[]};
 }
}};

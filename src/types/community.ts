import {isAdminRole} from "@/lib/roles";
import type {OptionalProfileInfo,OptionalTextField,PublicProfileInfo} from "@/lib/profile-details";
export const relationships = ["born","family","lived","current","connected"] as const;
export type Relationship = typeof relationships[number];
export const contributionTypes = ["history","story","institution","photo","textile","culture","correction","other"] as const;
export const contributionStatuses = ["draft","submitted","under_review","needs_changes","approved","rejected","published","archived","unpublished"] as const;
export type ContributionStatus = typeof contributionStatuses[number];
export type Role = "user"|"moderator"|"admin"|"super_admin";
export interface Profile { optional_info:OptionalProfileInfo;public_fields:OptionalTextField[]; id:string;full_name:string;avatar_url:string|null;relationship_to_tamai:Relationship;para:string;para_other:string;profession:string;current_address:string;school:string;current_city:string;current_country:string;public_profile:boolean;role:Role;created_at:string;updated_at:string; }
export interface Para {id:string;name_en:string;name_bn:string;active:boolean;}
export interface Contribution {deleted_at?:string|null;id:string;user_id:string;contribution_type:typeof contributionTypes[number];title:string;description:string;approximate_year:string;location_text:string;source_information:string;additional_notes:string;status:ContributionStatus;good_faith:boolean;rights_confirmed:boolean;reviewer_notes:string;created_at:string;updated_at:string;submitted_at:string|null;published_at:string|null;}
export interface Media {id:string;contribution_id:string;user_id:string;bucket:"contribution-images"|"contribution-documents";path:string;original_name:string;created_at:string;}
// Public avatar_url is a same-origin proxy reference, never a Storage path.
export interface Member {member_key:string;full_name:string;avatar_url:string|null;para:string;para_bn:string;school:string;current_city:string;current_country:string;relationship_to_tamai:Relationship;join_year:number;}
export type PublishedContribution = Pick<Contribution,"id"|"contribution_type"|"title"|"description"|"approximate_year"|"location_text"|"source_information"|"published_at">;
export interface ReviewEvent {id:number;contribution_id:string;reviewer_id:string;from_status:string;to_status:string;notes:string;created_at:string;}
export function isReviewer(role?:string){return isAdminRole(role)||role==="moderator";}
export function reviewTransitions(status:ContributionStatus):ContributionStatus[]{return status==="submitted"?["under_review","needs_changes","rejected"]:status==="under_review"?["published","needs_changes","rejected"]:status==="approved"?["published","needs_changes","rejected"]:[];}

export interface PublishedArchiveEntry extends PublishedContribution {contributor_name:string;image_id:string|null;}

export interface PublicMember extends Member {optional_info?:PublicProfileInfo;}

export type FeaturedMember=Pick<Member,"member_key"|"full_name"|"avatar_url"|"para"|"para_bn">&{is_admin:boolean;is_super_admin?:boolean};

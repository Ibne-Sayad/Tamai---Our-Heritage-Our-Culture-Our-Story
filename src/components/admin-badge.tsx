"use client";
import {useLanguage} from "./language-provider";
import {communityFeatureTranslations} from "@/content/community-feature";
// Presentation only. Callers must supply a boolean from a trusted DB projection.
export function AdminBadge({verified,superAdmin=false}:{verified:boolean;superAdmin?:boolean}){
 const{locale}=useLanguage(),t=communityFeatureTranslations[locale];
 return verified===true?<span className="community-admin-badge" aria-label={superAdmin?t.verifiedSuperAdmin:t.verifiedAdmin}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" focusable="false">{superAdmin?<path d="m3 6 4 4 5-6 5 6 4-4-2 12H5L3 6Zm2 15h14"/>:<><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/></>}</svg><span>{superAdmin?t.superAdmin:t.admin}</span></span>:null;
}

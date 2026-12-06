"use client";
import {ContributionEditor} from "./contribution-editor";
import {CommunityPage} from "./community-shared";
import {useLanguage} from "./language-provider";
import type {Contribution} from "@/types/community";
export function AdminContributionEditor({initial}:{initial:Contribution}){
 const{copy}=useLanguage();return <CommunityPage title={copy.community.editContribution}><ContributionEditor initial={initial} adminMode/></CommunityPage>;
}

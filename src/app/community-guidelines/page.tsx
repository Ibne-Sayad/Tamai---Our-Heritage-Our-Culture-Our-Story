import {PolicyPage} from "@/components/policy-page";
import {policyMetadata} from "@/lib/policy-metadata";
export const dynamic="force-dynamic";
export const generateMetadata=()=>policyMetadata("/community-guidelines");
export default function Page(){return <PolicyPage path="/community-guidelines"/>;}

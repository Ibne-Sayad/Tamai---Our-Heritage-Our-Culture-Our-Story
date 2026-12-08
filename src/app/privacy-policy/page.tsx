import {PolicyPage} from "@/components/policy-page";
import {policyMetadata} from "@/lib/policy-metadata";
export const dynamic="force-dynamic";
export const generateMetadata=()=>policyMetadata("/privacy-policy");
export default function Page(){return <PolicyPage path="/privacy-policy"/>;}

import { ContributePage } from "@/components/contribute-page";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/contribute");
export default function Page(){return <ContributePage/>;}

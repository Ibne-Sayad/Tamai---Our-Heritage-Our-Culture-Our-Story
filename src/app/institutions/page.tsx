import {publicPageMetadata} from "@/lib/seo";
import { InstitutionsPage } from "@/components/institutions-page";
import "./institutions.css";

export const generateMetadata=()=>publicPageMetadata("/institutions");
export default function Page() { return <InstitutionsPage/>; }

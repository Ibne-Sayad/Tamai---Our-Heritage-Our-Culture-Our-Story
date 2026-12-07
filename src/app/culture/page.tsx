import {publicPageMetadata} from "@/lib/seo";
import { CulturePage } from "@/components/culture-page";
import "./culture.css";
export const generateMetadata=()=>publicPageMetadata("/culture");
export default function Page() { return <CulturePage/>; }
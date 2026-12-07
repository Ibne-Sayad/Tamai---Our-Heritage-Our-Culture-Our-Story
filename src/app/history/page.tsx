import {publicPageMetadata} from "@/lib/seo";
import { HistoryPage } from "@/components/history-page";
import "./history.css";

export const generateMetadata=()=>publicPageMetadata("/history");
export default function Page() { return <HistoryPage/>; }

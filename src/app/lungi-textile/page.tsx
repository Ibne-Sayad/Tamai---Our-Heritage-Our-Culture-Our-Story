import {publicPageMetadata} from "@/lib/seo";
import { TextileHeritage } from "@/components/textile-heritage";
import "./textile.css";

export const generateMetadata=()=>publicPageMetadata("/lungi-textile");
export default function TextilePage() { return <TextileHeritage/>; }

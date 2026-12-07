import { GalleryPage } from "@/components/gallery-page";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/gallery");
export default function Page(){return <GalleryPage/>;}

import { PeopleStoriesPage } from "@/components/people-stories-page";
import {publicPageMetadata} from "@/lib/seo";
export const generateMetadata=()=>publicPageMetadata("/people-stories");
export default function Page(){return <PeopleStoriesPage/>;}

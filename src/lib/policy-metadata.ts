import {policyPages,type PolicyPath} from "@/content/policies";
import {seoLocale} from "./seo";
import {pageMetadata} from "./site";
export async function policyMetadata(path:PolicyPath){const locale=await seoLocale(),p=policyPages[locale][path];return pageMetadata(path,p.title+" | Tamai",p.description,locale,true);}

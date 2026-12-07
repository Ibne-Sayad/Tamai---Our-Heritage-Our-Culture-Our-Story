"use client";
import {usePathname} from "next/navigation";
import {useLanguage} from "./language-provider";
import {publicSeo,breadcrumbPaths,type SeoPath} from "@/content/seo";
import {siteUrl,siteName} from "@/lib/site";
export function SiteStructuredData(){
 const path=usePathname(),{locale}=useLanguage();
 if(!(path in publicSeo))return null;
 const url=siteUrl.toString(),graph:object[]=[];
 if(path==="/")graph.push(
  {"@type":"Organization","@id":url+"#organization",name:"Tamai Heritage",url,description:publicSeo["/"][locale].description},
  {"@type":"WebSite","@id":url+"#website",name:siteName,alternateName:"তামাই",url,inLanguage:["bn","en"],publisher:{"@id":url+"#organization"}},
 );
 if(breadcrumbPaths.some(item=>item===path))graph.push({"@type":"BreadcrumbList",itemListElement:[
  {"@type":"ListItem",position:1,name:publicSeo["/"][locale].label,item:url},
  {"@type":"ListItem",position:2,name:publicSeo[path as SeoPath][locale].label,item:new URL(path,siteUrl).toString()},
 ]});
 return graph.length?<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c")}}/>:null;
}

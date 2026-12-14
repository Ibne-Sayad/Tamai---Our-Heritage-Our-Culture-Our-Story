import type {MetadataRoute} from "next";

export default function manifest():MetadataRoute.Manifest {
 return {
  id:"/",name:"Tamai Heritage",short_name:"Tamai",start_url:"/",scope:"/",
  display:"standalone",background_color:"#f8f5ed",theme_color:"#24483c",
  prefer_related_applications:false,
  icons:[
   {src:"/pwa/icon-192-v1.png",sizes:"192x192",type:"image/png",purpose:"any"},
   {src:"/pwa/icon-512-v1.png",sizes:"512x512",type:"image/png",purpose:"any"},
   {src:"/pwa/maskable-512-v1.png",sizes:"512x512",type:"image/png",purpose:"maskable"}
  ]
 };
}

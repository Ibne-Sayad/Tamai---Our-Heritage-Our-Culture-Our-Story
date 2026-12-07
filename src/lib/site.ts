import type { Metadata } from "next";
export { publicRoutes } from "./routes";
const configured = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://tamai-heritage.vercel.app");
if (!["http:", "https:"].includes(configured.protocol) || configured.username || configured.password || configured.search || configured.hash || configured.pathname !== "/") {
 throw new Error("NEXT_PUBLIC_SITE_URL must be an http(s) site origin, without a path, credentials, query or fragment.");
}
// Local development must never publish localhost as the canonical/search origin.
export const siteUrl = ["localhost","127.0.0.1","[::1]"].includes(configured.hostname)?new URL("https://tamai-heritage.vercel.app"):configured;
export const siteName = "Tamai — Our Heritage, Our Culture, Our Story";
export function pageMetadata(path: string, title: string, description: string,locale:"en"|"bn"="bn",index=true): Metadata {
 const url = new URL(path, siteUrl);
 return {
  metadataBase: siteUrl, title, description, alternates: { canonical: url },robots:{index,follow:true},
  openGraph: { type: "website", title, description, url, siteName, locale:locale==="bn"?"bn_BD":"en_US", alternateLocale: [locale==="bn"?"en_US":"bn_BD"],
   images: [{ url: new URL("/social-preview.png",siteUrl), width:1200, height:630, alt:"Tamai — Our Heritage, Our Culture, Our Story. A woven graphic." }] },
  twitter: { card:"summary_large_image", title, description, images:[new URL("/social-preview.png",siteUrl).toString()] }
 };
}

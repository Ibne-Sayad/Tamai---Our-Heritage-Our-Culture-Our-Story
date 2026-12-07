import type {NextConfig} from "next";
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
let elevated=key?.startsWith("sb_secret_")??false;
if(key?.split(".").length===3){
 try{const payload=JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString("utf8"));elevated=elevated||payload.role==="service_role";}catch{/* Invalid public configuration is handled by the setup state. */}
}
if(elevated)throw new Error("Use only a Supabase public anon/publishable key in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Secret and service-role keys must never be bundled.");
const nextConfig:NextConfig={
 images:{
  formats:["image/avif","image/webp"],qualities:[75],minimumCacheTTL:3600,
  deviceSizes:[360,480,640,768,1024,1280,1600,1920],imageSizes:[32,64,96,128,256],
  maximumDiskCacheSize:256*1024*1024,maximumRedirects:0,
  // Never send authenticated API routes through the shared image optimizer.
  localPatterns:["/_next/static/media/**","/media/**","/editorial/**","/*.png","/*.jpg","/*.jpeg","/*.webp","/*.avif"].map(pathname=>({pathname,search:""})),
 },
 async headers(){return[
  ...["/dashboard/:path*","/admin/:path*","/auth/:path*","/api/:path*"].map(source=>({source,headers:[{key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"}]})),
  {source:"/:image([^/]+\\.(?:avif|webp|png|jpg|jpeg))",headers:[{key:"Cache-Control",value:"public, max-age=3600, s-maxage=3600, must-revalidate"}]},
  // Only content-hashed, generated editorial assets belong in this directory.
  {source:"/media/:path*",headers:[{key:"Cache-Control",value:"public, max-age=31536000, immutable"}]},
 ];},
};
export default nextConfig;

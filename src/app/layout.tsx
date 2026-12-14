import {SiteStructuredData} from "@/components/site-structured-data";
import {cookies} from "next/headers";
import Script from "next/script";
import {languageKey,languageGuardId,languageBootstrap,savedLocale} from "@/lib/language";
import { siteUrl, siteName } from "@/lib/site";
import { Cormorant_Garamond, Hind_Siliguri, Inter } from "next/font/google";
import "./globals.css";
import "./public-pages.css";
import { AuthProvider } from "@/components/auth-provider";
import "./community.css";
import "./community-feature.css";
import "./announcements.css";
import "./policies.css";
import "./mobile.css";
import "./v2.css";
import "./pwa.css";
import { LanguageProvider } from "@/components/language-provider";

const headingFont = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], display: "swap", variable: "--font-heading" });
const bodyFont = Inter({ subsets: ["latin"], display: "swap", variable: "--font-body" });
const banglaFont = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-bangla" });

export const metadata = {metadataBase:siteUrl,title:siteName,robots:{index:false,follow:true},applicationName:"Tamai Heritage",appleWebApp:{capable:true,title:"Tamai",statusBarStyle:"default" as const},icons:{apple:[{url:"/pwa/apple-touch-icon-v1.png",sizes:"180x180",type:"image/png"}]},other:{"mobile-web-app-capable":"yes"}};
export const viewport = {themeColor:"#24483c"};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale=savedLocale((await cookies()).get(languageKey)?.value)??"bn";
  // Grammarly and similar extensions may add body attributes before React hydrates.
  // Suppression is scoped to this element; descendants retain hydration checks.
  return <html lang={locale} data-scroll-behavior="smooth" className={`${headingFont.variable} ${bodyFont.variable} ${banglaFont.variable}`}><head><style id={languageGuardId}/><Script id="tamai-language-bootstrap" strategy="beforeInteractive" dangerouslySetInnerHTML={{__html:languageBootstrap}}/></head><body suppressHydrationWarning><LanguageProvider initialLocale={locale}><AuthProvider><SiteStructuredData/>{children}</AuthProvider></LanguageProvider></body></html>;
}

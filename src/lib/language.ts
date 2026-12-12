import type {Locale} from "@/content/translations";
export const languageKey="tamai-language";
export const languageGuardId="tamai-language-guard";
export function savedLocale(value:unknown):Locale|undefined{return value==="en"||value==="bn"?value:undefined;}
// Static Next.js beforeInteractive bootstrap. CSSOM changes do not alter hydrated markup.
// A legacy localStorage preference is hidden only until React commits that language.
export const languageBootstrap=`(()=>{try{const key="tamai-language";let cookie;try{cookie=document.cookie.match(/(?:^|;\\s*)tamai-language=(en|bn)(?:;|$)/);}catch{}if(cookie)return;const saved=localStorage.getItem(key);if(saved!=="en"&&saved!=="bn")return;try{document.cookie=key+"="+saved+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");}catch{}if(saved!==document.documentElement.lang){document.getElementById("tamai-language-guard")?.sheet?.insertRule("body{visibility:hidden}",0);}}catch{}})();`;

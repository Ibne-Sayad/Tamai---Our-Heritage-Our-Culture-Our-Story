"use client";
import {createContext,useContext,useLayoutEffect,useRef,useState} from "react";
import {translations,type Locale} from "@/content/translations";
import {languageKey,languageGuardId,savedLocale} from "@/lib/language";
const LanguageContext=createContext({locale:"bn" as Locale,setLocale:(_locale:Locale)=>{},copy:translations.bn});
function clientPreference():Locale|undefined{
 try{const cookie=document.cookie.match(/(?:^|;\s*)tamai-language=(en|bn)(?:;|$)/);if(cookie)return savedLocale(cookie[1]);}catch{}
 try{return savedLocale(localStorage.getItem(languageKey));}catch{return undefined;}
}
function remember(locale:Locale){
 try{document.cookie=languageKey+"="+locale+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");}catch{}
 try{localStorage.setItem(languageKey,locale);}catch{/* In-memory switching still works when storage is disabled. */}
}
export function LanguageProvider({children,initialLocale="bn"}:{children:React.ReactNode;initialLocale?:Locale}){
 const[locale,setLocale]=useState<Locale>(initialLocale);
 const desired=useRef<Locale|null>(null);
 useLayoutEffect(()=>{
  desired.current??=clientPreference()??initialLocale;
  if(desired.current!==locale){setLocale(desired.current);return;}
  document.documentElement.lang=locale;remember(locale);
  const sheet=(document.getElementById(languageGuardId) as HTMLStyleElement|null)?.sheet;
  if(sheet)while(sheet.cssRules.length)sheet.deleteRule(0);
 },[locale,initialLocale]);
 function changeLanguage(value:Locale){if(!savedLocale(value))return;desired.current=value;remember(value);setLocale(value);}
 return <LanguageContext.Provider value={{locale,setLocale:changeLanguage,copy:translations[locale]}}>{children}</LanguageContext.Provider>;
}
export function useLanguage(){return useContext(LanguageContext);}

"use client";
import {PolicyLinks} from "./policy-links";
import {InstallApp} from "./install-app";
import { SymbolIcon } from "./icon";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { publicRoutes } from "@/lib/routes";
import { AccountNavigation } from "./account-navigation";
import {communityFeatureTranslations} from "@/content/community-feature";
import { announcementTranslations } from "@/content/announcements";
import { useLanguage } from "./language-provider";

function destination(index: number) { return publicRoutes[index]; }
export function Wordmark() {
  const { copy } = useLanguage();
  return <Link href="/" className="wordmark"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>{copy.name}<span className="brand-dot">.</span></Link>;
}
export function Header() {
  const { copy, locale, setLocale } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  useEffect(() => { function dismiss(event: PointerEvent) { if (!header.current?.contains(event.target as Node)) setOpen(false); } document.addEventListener("pointerdown", dismiss); return () => document.removeEventListener("pointerdown", dismiss); }, []);
  const navigation = copy.nav.map((label, index) => ({label, href: destination(index) as string}));
  navigation.splice(7, 0, {label: announcementTranslations[locale].navLabel, href: "/announcements"});
  navigation.splice(1,0,{label:communityFeatureTranslations[locale].nav,href:"/community"});
  const active = (href: string) => pathname === href || (["/announcements","/community"].includes(href) && pathname.startsWith(href+"/"));
  return <><header ref={header} className="site-header" onKeyDown={event => { if (event.key === "Escape") { setOpen(false); header.current?.querySelector<HTMLButtonElement>(".menu-button")?.focus(); } }}><div className="container header-inner"><Wordmark/>
    <nav aria-label={copy.menu} className="desktop-nav">{navigation.map(({label, href}) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={active(href) ? "current" : href === "/contribute" ? "nav-contribute" : href === "/community" ? "nav-community" : ""}>{label}</Link>)}</nav>
    <div className="header-actions"><div className="language-switch" role="group" aria-label={copy.language}><button lang="en" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button><span aria-hidden="true">/</span><button lang="bn" aria-pressed={locale === "bn"} onClick={() => setLocale("bn")}>বাংলা</button></div><button className="menu-button" aria-label={open ? copy.close : copy.menu} aria-expanded={open} aria-controls="header-panel" onClick={() => setOpen(!open)}><span className="menu-label">{open ? copy.close : copy.menu}</span><span aria-hidden="true">{open ? <SymbolIcon name="close"/> : <SymbolIcon name="menu"/>}</span></button></div>

  </div><div id="header-panel" className="header-panel" data-open={open}>    <nav id="mobile-nav" aria-label={copy.menu} className="mobile-nav" hidden={!open} onKeyDown={event => { if (event.key === "Escape") { setOpen(false); document.querySelector<HTMLButtonElement>(".menu-button")?.focus(); } }}>{navigation.map(({label, href}) => <Link key={href} href={href} className={href==="/community"?"nav-community":undefined} aria-current={active(href) ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>)}</nav><AccountNavigation onNavigate={()=>setOpen(false)}/></div></header></>;
}
export function Footer() {
  const { copy: t } = useLanguage();
  const pathname = usePathname();
  const home = pathname === "/";
  const top = home ? "#home" : pathname === "/history" ? "#history-top" : pathname === "/culture" ? "#culture-top" : pathname === "/lungi-textile" ? "#textile-top" : pathname === "/institutions" ? "#institutions-top" : ["/people-stories", "/gallery", "/contribute"].includes(pathname) ? "#page-top" : "#main";
  return <footer><div className="container"><div className="footer-main"><div><Wordmark/><p className="footer-tagline">{t.tagline}</p><p>{t.footerNote}</p></div><nav aria-label={t.menu}>{t.nav.slice(1).map((name, i) => <Link href={destination(i + 1)} key={name}>{name}</Link>)}</nav></div><PolicyLinks/><InstallApp/><div className="footer-bottom"><span>{t.footerPlace}</span><span>{t.footerEnd}</span><a href={top}>{t.backTop} <SymbolIcon name="arrow-up"/></a></div><div className="developer-credit"><p>{t.community.developerPrefix}<a href="https://ibnesayad.netlify.app/" target="_blank" rel="noopener noreferrer">{t.community.developerName}</a></p><p>{t.community.developerCopyright}</p></div></div></footer>;
}

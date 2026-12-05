"use client";
import {facebookProfileUrl} from "@/lib/developer-credit";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { publicRoutes } from "@/lib/routes";
import { AccountNavigation } from "./account-navigation";
import { useLanguage } from "./language-provider";

const anchors = ["home", "history", "culture", "textile", "institutions", "stories", "gallery", "contribute"];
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
  const current = publicRoutes.findIndex(route => route === pathname);
  return <><header ref={header} className="site-header" onKeyDown={event => { if (event.key === "Escape") { setOpen(false); header.current?.querySelector<HTMLButtonElement>(".menu-button")?.focus(); } }}><div className="container header-inner"><Wordmark/>
    <nav aria-label={copy.menu} className="desktop-nav">{copy.nav.map((label, i) => <Link key={anchors[i]} href={destination(i)} aria-current={i === current ? "page" : undefined} className={i === current ? "current" : i === 7 ? "nav-contribute" : ""}>{label}</Link>)}</nav>
    <div className="header-actions"><div className="language-switch" role="group" aria-label={copy.language}><button lang="en" aria-pressed={locale === "en"} onClick={() => setLocale("en")}>EN</button><span aria-hidden="true">/</span><button lang="bn" aria-pressed={locale === "bn"} onClick={() => setLocale("bn")}>বাংলা</button></div><button className="menu-button" aria-label={open ? copy.close : copy.menu} aria-expanded={open} aria-controls="header-panel" onClick={() => setOpen(!open)}><span className="menu-label">{open ? copy.close : copy.menu}</span><span aria-hidden="true">{open ? "×" : "☰"}</span></button></div>

  </div><div id="header-panel" className="header-panel" data-open={open}>    <nav id="mobile-nav" aria-label={copy.menu} className="mobile-nav" hidden={!open} onKeyDown={event => { if (event.key === "Escape") { setOpen(false); document.querySelector<HTMLButtonElement>(".menu-button")?.focus(); } }}>{copy.nav.map((label, i) => <Link key={anchors[i]} href={destination(i)} aria-current={i === current ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>)}</nav><AccountNavigation onNavigate={()=>setOpen(false)}/></div></header></>;
}
export function Footer() {
  const { copy: t } = useLanguage();
  const pathname = usePathname();
  const developerUrl=facebookProfileUrl(process.env.NEXT_PUBLIC_DEVELOPER_FACEBOOK_URL);
  const home = pathname === "/";
  const top = home ? "#home" : pathname === "/history" ? "#history-top" : pathname === "/culture" ? "#culture-top" : pathname === "/lungi-textile" ? "#textile-top" : pathname === "/institutions" ? "#institutions-top" : ["/people-stories", "/gallery", "/contribute"].includes(pathname) ? "#page-top" : "#main";
  return <footer><div className="container"><div className="footer-main"><div><Wordmark/><p className="footer-tagline">{t.tagline}</p><p>{t.footerNote}</p></div><nav aria-label={t.menu}>{t.nav.slice(1).map((name, i) => <Link href={destination(i + 1)} key={name}>{name}</Link>)}</nav></div><div className="footer-bottom"><span>{t.footerPlace}</span><span>{t.footerEnd}</span><a href={top}>{t.backTop} ↑</a></div><p className="developer-credit">{t.community.developerPrefix}{developerUrl?<a href={developerUrl} target="_blank" rel="noopener noreferrer">{t.community.developerName}</a>:<span>{t.community.developerName}</span>}</p></div></footer>;
}

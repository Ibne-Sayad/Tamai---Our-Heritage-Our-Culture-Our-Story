"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "./language-provider";
import { Arrow, Icon, SymbolIcon } from "./icon";
import Link from "next/link";
import Image from "next/image";
import {textileReferences} from "@/content/textile";
import {institutionNames} from "@/content/institutions";
import {editorialImages,homepageGalleryImages} from "@/content/editorial";
import {optimizedEditorialMedia} from "@/content/editorial-media";
import { Header, Footer } from "./site-shell";
import {FeaturedCommunity} from "./featured-community";
import type {FeaturedCommunityResult} from "@/lib/featured-community";
import {AnnouncementFeed} from "./announcements-public";
import { SectionHeading } from "./section-heading";

const villageLandmark=optimizedEditorialMedia.landmark;
export function Home({community}:{community?:FeaturedCommunityResult}={}) {
  const { copy: t, locale } = useLanguage();
  const [contributionOpen, setContributionOpen] = useState(false);
  useEffect(() => {
    const openContribution = () => { if (window.location.hash === "#contribution-info") setContributionOpen(true); };
    openContribution();
    window.addEventListener("hashchange", openContribution);
    return () => window.removeEventListener("hashchange", openContribution);
  }, []);
  const institutionCategories=["education","religion","commerce","culture"] as const;
  const educationNames=new Set(["Pravakar Vidyaniketan","Sunflower Academy, Tamai","Holytouch Ideal School"]);
  const galleryImages=homepageGalleryImages.filter(image=>image.publication==="published"&&["display_authorized","cleared"].includes(image.permission.status)&&!!image.permission.reference?.trim());
  const categoryAnchors = ["history", "culture", "textile", "institutions", "stories", "gallery"];
  return <><a className="skip-link" href="#main">{t.skip}</a><Header /><main id="main">
    <section className="hero container" id="home"><div className="hero-copy"><p className="eyebrow location"><span aria-hidden="true"><SymbolIcon name="diamond"/></span> {t.location}</p><p className="hero-kicker">{t.eyebrow}</p><h1>{t.name}<span>.</span></h1><h2>{t.tagline}</h2><p className="hero-description">{t.intro}</p><div className="hero-buttons"><a className="button button-green" href="#explore">{t.explore}<span aria-hidden="true"><SymbolIcon name="arrow-down"/></span></a><Link className="text-link" href="/contribute">{t.share}<Arrow /></Link></div></div>
      <figure className="hero-art hero-memorial"><Image src={villageLandmark} alt={editorialImages[0].description[locale]} sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1279px) calc((100vw - 92px) / 2), 700px" preload placeholder="blur"/><figcaption><span className="hero-tagline"><span className="small-diamond" aria-hidden="true"><SymbolIcon name="asterisk"/></span><span>{t.motifCaption}</span></span></figcaption></figure>
    </section>

    <AnnouncementFeed compact/>
    <FeaturedCommunity result={community}/>
    <div className="values-strip"><div className="container">{t.strip.map((text, i) => <span key={text}><span aria-hidden="true">{i === 0 ? <SymbolIcon name="asterisk"/> : i === 1 ? <SymbolIcon name="weave"/> : <SymbolIcon name="diamond"/>}</span>{text}</span>)}</div></div>
    <section className="container section about" aria-labelledby="about-title"><div><p className="eyebrow">{t.aboutLabel}</p><h2 id="about-title">{t.aboutTitle}</h2></div><div className="about-copy"><p>{t.about}</p><p>{t.aboutMore}</p></div></section>
    <section className="archive-section section" id="explore"><div className="container"><SectionHeading eyebrow={t.exploreLabel} title={t.exploreTitle} text={t.exploreText}/><div className="category-grid">{t.categories.map((item, i) => <article id={[0,1,4].includes(i) ? categoryAnchors[i] : undefined} className="category-card" key={item.title}><div className="card-top"><Icon kind={i}/><span className="card-number">{new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 }).format(i + 1)}</span></div><h3>{item.title}</h3><p>{item.description}</p><Link href={i === 0 ? "/history" : i === 1 ? "/culture" : i === 2 ? "/lungi-textile" : i === 3 ? "/institutions" : i === 4 ? "/people-stories" : "/gallery"} className="card-link" aria-label={item.title}><Arrow /></Link></article>)}</div></div></section>
    <section className="textile-section" id="textile"><div className="container textile-inner"><figure className="textile-figure"><div className="swatch-mat"><div className="plaid-swatch" aria-hidden="true"/></div><figcaption><span>{t.swatch}</span><span>{t.swatchNote}</span></figcaption></figure><div className="textile-copy"><p className="eyebrow">{t.textileLabel}</p><h2>{t.textileTitle}</h2><p>{t.textileText}</p><p>{t.textileMore}</p><dl className="home-textile-highlights">{[3,0].map((statIndex,i)=><div key={statIndex}><dt>{t.homeTextileLabels[i]}</dt><dd>{t.textile.statistics[statIndex].value}</dd></div>)}</dl><p className="home-textile-estimates">{t.homeTextileEstimateNote} {(["prothom","jago"] as const).map((id,i)=><a key={id} href={textileReferences[id].href} target="_blank" rel="noopener noreferrer">{t.homeTextileSourceNames[i]}</a>)}</p><Link className="text-link" href="/lungi-textile">{t.textileExplore}<Arrow /></Link></div></div></section>
    <section className="container section institutions" id="institutions"><SectionHeading eyebrow={t.institutionsLabel} title={t.institutionsTitle} text={t.institutionsText}/><div className="institution-grid">{t.institutions.map((name, i) => <article key={name}><Icon kind={[0,3,2,4][i]}/><h3><Link href={"/institutions#category-"+institutionCategories[i]}>{name}</Link></h3><p>{institutionNames[institutionCategories[i]]?.filter(item=>i!==0||educationNames.has(item.en)).map(item=>item[locale]).join(" / ")}</p></article>)}</div><Link className="text-link mt-7" href="/institutions">{t.institutionPage.title}<Arrow/></Link></section>
    <section className="contribute-section container" id="contribute"><div className="contribute-decoration" aria-hidden="true"><SymbolIcon name="asterisk"/></div><div><p className="eyebrow">{t.contributeLabel}</p><h2>{t.contributeTitle}</h2><p>{t.contributeText}</p></div><div className="contribute-actions"><ul>{t.contributions.map(item => <li key={item}><span aria-hidden="true"><SymbolIcon name="plus"/></span>{item}</li>)}</ul><Link className="button button-green" href="/contribute">{t.contributeButton}<Arrow /></Link><Link className="text-link home-contribution-archive" href="/archive">{t.community.viewArchive}<Arrow/></Link><details id="contribution-info" open={contributionOpen} onToggle={event => setContributionOpen(event.currentTarget.open)}><summary>{t.community.connectionLabel}</summary><p>{t.community.liveNotice}</p></details></div></section>
    <section className="container section gallery" id="gallery"><SectionHeading eyebrow={t.galleryLabel} title={t.galleryTitle} text={t.galleryText}/><div className="gallery-grid">{galleryImages.map((image, i) => <figure key={image.id} aria-describedby="home-gallery-provenance" className={`gallery-item gallery-item-${i}`}><div className="photo-placeholder home-gallery-visual"><Image src={image.src} alt={image.description[locale]} placeholder="blur" blurDataURL={image.blurDataURL} fill sizes={i===0?"(max-width: 700px) calc(100vw - 40px), (max-width: 1340px) 36vw, 472px":"(max-width: 380px) calc(100vw - 40px), (max-width: 700px) calc((100vw - 54px) / 2), (max-width: 1340px) 28vw, 362px"} style={{objectFit:image.fit,objectPosition:image.position}}/></div><figcaption><div><strong>{image.title[locale]}</strong><p className="home-gallery-caption">{image.caption[locale]}</p></div><span aria-hidden="true">{new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 }).format(i + 1)}</span></figcaption></figure>)}</div><p id="home-gallery-provenance" className="gallery-note">{t.galleryNote} {t.galleryImageDisclosure}</p><Link className="text-link" href="/gallery">{t.public.gallery.title}<Arrow/></Link></section>
  </main><Footer/></>;
}

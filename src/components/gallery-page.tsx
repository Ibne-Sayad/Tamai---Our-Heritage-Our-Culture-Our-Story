"use client";
import {useState} from "react";
import Link from "next/link";
import {PublishedSection} from "./published-archive";
import {useLanguage} from "./language-provider";
import {PublicShell,PublicHero} from "./public-shared";
import {SectionHeading} from "./section-heading";
import {Arrow} from "./icon";
import {galleryCategories,type GalleryCategory} from "@/types/archive";
import {publicEditorialPhotographs,editorialTranslations} from "@/content/editorial";
import {EditorialPhotograph} from "./editorial-photograph";
export function GalleryPage(){
 const{copy,locale}=useLanguage();const t=copy.public.gallery,c=copy.public.common,e=editorialTranslations[locale];
 const[filter,setFilter]=useState<GalleryCategory|"all">("all");
 const visible=publicEditorialPhotographs("gallery").filter(image=>filter==="all"||image.category===filter);
 return <PublicShell><PublicHero {...t} target="#gallery-collection"/>
  <section className="public-intro"><div className="container public-columns"><SectionHeading eyebrow={t.introLabel} title={t.introTitle}/><p>{t.intro}</p></div></section>
  <section className="container section" id="gallery-collection"><SectionHeading eyebrow={t.collectionLabel} title={t.collectionTitle}/>
   <p className="public-notice">{e.illustrationNote}</p>
   <div className="gallery-filters" role="group" aria-label={t.filter}><button aria-pressed={filter==="all"} onClick={()=>setFilter("all")}>{c.all}</button>{galleryCategories.map((category,i)=><button key={category} aria-pressed={filter===category} onClick={()=>setFilter(category)}>{t.categories[i]}</button>)}</div>
   <p className="gallery-result-count" aria-live="polite">{t.count}: {new Intl.NumberFormat(locale).format(visible.length)}</p>
   {visible.length?<div className="public-gallery-grid">{visible.map(image=><EditorialPhotograph key={image.id} image={image}/>)}</div>:<p className="public-notice">{e.empty}</p>}
  </section>
  <PublishedSection category="photo"/>
  <section className="public-tinted section"><div className="container public-columns"><SectionHeading eyebrow={t.wantedLabel} title={t.wantedTitle}/><div><p>{t.wantedText}</p><ul className="public-topic-list">{t.wantedItems.map(item=><li key={item}>{item}</li>)}</ul><Link className="button button-green gallery-contribute-link" href="/contribute">{t.cta}<Arrow/></Link></div></div></section>
 </PublicShell>;
}

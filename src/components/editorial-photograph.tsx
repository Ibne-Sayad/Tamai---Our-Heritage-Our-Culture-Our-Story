"use client";
import {useLanguage} from "./language-provider";
import {ArchiveVisual} from "./public-shared";
import {editorialTranslations,isPublicEditorialPhotograph,type EditorialImage} from "@/content/editorial";
// Static editorial photographs only. Community files continue through their existing proxy.
export function EditorialPhotograph({image}:{image:EditorialImage}){
 const{locale}=useLanguage();const t=editorialTranslations[locale];
 if(!isPublicEditorialPhotograph(image))return null;
 return <figure className={`archive-frame archive-frame-${image.category}`}>
  <ArchiveVisual image={{src:image.src,alt:image.description[locale]}} label={image.title[locale]} contain dimensions={{width:image.width,height:image.height}} sizes="(max-width: 540px) calc(100vw - 66px), (max-width: 800px) 45vw, 800px"/>
  <figcaption><h3>{image.title[locale]}</h3><p>{image.caption[locale]}</p><dl className="public-facts">
   <div><dt>{t.photographer}</dt><dd>{image.photographer??t.unknown}</dd></div>
   <div><dt>{t.source}</dt><dd>{image.source?.href?<a href={image.source.href} target="_blank" rel="noopener noreferrer">{image.source.title[locale]}</a>:image.source?.title[locale]??t.unknown}</dd></div>
   <div><dt>{t.permission}</dt><dd>{t.cleared}</dd></div>
   <div><dt>{t.date}</dt><dd>{image.date??t.unknown}</dd></div>
   <div><dt>{t.authenticity}</dt><dd>{t.original}</dd></div>
  </dl></figcaption>
 </figure>;
}

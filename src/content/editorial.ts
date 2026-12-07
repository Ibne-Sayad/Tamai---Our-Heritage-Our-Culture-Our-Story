import {optimizedEditorialMedia} from "./editorial-media";
import type {Locale} from "./translations";
import {historyReferences,historyTimeline,historyTranslations} from "./history";
import {textileReferences,textileTranslations} from "./textile";
import {institutionNames} from "./institutions";
import {communityTranslations} from "./community";

export type Bilingual=Record<Locale,string>;
export type EditorialPage="history"|"institutions"|"textile"|"culture"|"people"|"gallery"|"home";
export interface EditorialSource {title:Bilingual;href:string|null;}
export interface EditorialContent {
 id:string;page:EditorialPage;title:Bilingual;description:Bilingual|null;caption:Bilingual|null;
 sources:EditorialSource[];date:string|null;authenticity:"sourced_summary"|"supplied_name"|"research_pending";
 contentModule:string;
}
export interface EditorialImage {
 id:string;pages:EditorialPage[];category:"historical"|"textile"|"village"|"institutions"|"culture"|"people"|"documents";
 src:string;blurDataURL?:string;originalSrc?:string;fit?:"cover"|"contain";position?:string;width:number;height:number;title:Bilingual;description:Bilingual;caption:Bilingual;
 photographer:string|null;source:EditorialSource|null;date:string|null;
 authenticity:"original_photograph"|"ai_assisted_illustration"|"illustration"|"ai_modified_image"|"unknown";
 permission:{status:"pending"|"cleared"|"project_approved_illustration"|"display_authorized";reference:string|null};
 publication:"draft"|"published";
}
const sources=(refs:Record<string,{en:string;bn:string;href:string}>):EditorialSource[]=>
 Object.values(refs).map(r=>({title:{en:r.en,bn:r.bn},href:r.href}));
export const editorialContent:EditorialContent[]=[
 ...historyTimeline.map(item=>({id:"history-"+item.id,page:"history" as const,
 title:{en:historyTranslations.en.timeline[item.id].title,bn:historyTranslations.bn.timeline[item.id].title},
 description:{en:historyTranslations.en.timeline[item.id].text,bn:historyTranslations.bn.timeline[item.id].text},
 caption:null,date:null,authenticity:item.status==="review"?"research_pending" as const:"sourced_summary" as const,contentModule:"src/content/history.ts",
 sources:sources(Object.fromEntries(item.sources.map(id=>[id,historyReferences[id]])))})),
 {id:"textile-narrative",page:"textile",title:{en:textileTranslations.en.title,bn:textileTranslations.bn.title},
 description:{en:textileTranslations.en.introText,bn:textileTranslations.bn.introText},
 caption:null,date:null,authenticity:"sourced_summary",contentModule:"src/content/textile.ts",sources:sources(textileReferences)},
 ...Object.entries(institutionNames).flatMap(([category,names])=>(names??[]).map((name,i)=>({
 id:"institution-"+category+"-"+i,page:"institutions" as const,title:{en:name.en,bn:name.bn},
 description:null,caption:null,date:null,authenticity:"supplied_name" as const,contentModule:"src/content/institutions.ts",
 sources:[{title:{en:"Project owner supplied institution name",bn:"প্রকল্পের মালিকের সরবরাহ করা প্রতিষ্ঠানের নাম"},href:name.href??null}]}))),
];
// Supplied edited images are authorized for homepage display, not documentary verification.
// Creator and capture date remain unknown; original filenames are preserved.
export const homepageGalleryImages:EditorialImage[]=[
 {
  "id": "homepage-old-tamai",
  "category": "historical",
  "src": optimizedEditorialMedia.oldTamai.src,
  "blurDataURL": optimizedEditorialMedia.oldTamai.blurDataURL,
  "originalSrc": "/Old Tamai Flood Heritage Montage.png",
  "width": 1254,
  "height": 1254,
  "title": {
   "en": "Old Tamai",
   "bn": "পুরোনো তামাই"
  },
  "description": {
   "en": "Old Tamai heritage montage showing flooded homes, boat journeys, a father holding a child and community cooking.",
   "bn": "বন্যাকবলিত ঘরবাড়ি, নৌযাত্রা, শিশুকে কোলে নেওয়া বাবা ও সমবেত রান্নার দৃশ্যসহ পুরোনো তামাইয়ের ঐতিহ্য কোলাজ।"
  },
  "caption": {
   "en": "A community-supplied collage of flood-time memories and everyday village life in earlier years.",
   "bn": "সম্প্রদায়ের সরবরাহ করা কোলাজে বন্যার সময়ের স্মৃতি ও আগের দিনের গ্রামীণ জীবন ধরা আছে।"
  },
  "fit": "cover",
  "position": "50% 50%",
  "pages": [
   "home",
   "history"
  ],
  "photographer": null,
  "source": {
   "title": {
    "en": "Project owner supplied heritage montage; original photographic sources unverified",
    "bn": "প্রকল্পের মালিকের সরবরাহ করা ঐতিহ্য কোলাজ; মূল আলোকচিত্রের উৎস যাচাই করা হয়নি"
   },
   "href": null
  },
  "date": null,
  "authenticity": "ai_assisted_illustration",
  "permission": {
   "status": "display_authorized",
   "reference": "Project owner requested homepage display; original photographer/source details not supplied."
  },
  "publication": "published"
 },
 {
  "id": "homepage-weaving-looms",
  "category": "textile",
  "src": optimizedEditorialMedia.weaving.src,
  "blurDataURL": optimizedEditorialMedia.weaving.blurDataURL,
  "originalSrc": "/Traditional Powerloom Factory Aisle.png",
  "width": 1542,
  "height": 1020,
  "title": {
   "en": "Weaving & Looms",
   "bn": "বয়ন ও তাঁত"
  },
  "description": {
   "en": "Powerlooms and colorful fabric on both sides of a workshop aisle.",
   "bn": "কারখানার চলার পথের দুই পাশে পাওয়ারলুম ও রঙিন কাপড়।"
  },
  "caption": {
   "en": "Powerlooms and colorful fabric along a workshop aisle.",
   "bn": "কারখানার চলার পথজুড়ে পাওয়ারলুম ও রঙিন কাপড়।"
  },
  "fit": "cover",
  "position": "50% 50%",
  "pages": [
   "home"
  ],
  "photographer": null,
  "source": {
   "title": {
    "en": "User-supplied edited image",
    "bn": "ব্যবহারকারীর সরবরাহ করা সম্পাদিত ছবি"
   },
   "href": null
  },
  "date": null,
  "authenticity": "ai_modified_image",
  "permission": {
   "status": "display_authorized",
   "reference": "Project owner requested homepage display; original photographer/source details not supplied."
  },
  "publication": "published"
 },
 {
  "id": "homepage-village-life",
  "category": "village",
  "src": optimizedEditorialMedia.village.src,
  "blurDataURL": optimizedEditorialMedia.village.blurDataURL,
  "originalSrc": "/Vibrant Yarn Drying in a Bangladeshi Village.png",
  "width": 1448,
  "height": 1086,
  "title": {
   "en": "Village Life",
   "bn": "গ্রামীণ জীবন"
  },
  "description": {
   "en": "Light and dark blue yarn drying on bamboo rails beside village homes and green fields.",
   "bn": "গ্রামের ঘরবাড়ি ও সবুজ মাঠের পাশে বাঁশের বেড়ায় শুকাতে দেওয়া হালকা ও গাঢ় নীল সুতা।"
  },
  "caption": {
   "en": "Rows of yarn drying beside homes and green fields.",
   "bn": "ঘরবাড়ি ও সবুজ মাঠের পাশে সারি সারি সুতা শুকানো হচ্ছে।"
  },
  "fit": "cover",
  "position": "50% 55%",
  "pages": [
   "home"
  ],
  "photographer": null,
  "source": {
   "title": {
    "en": "User-supplied edited image",
    "bn": "ব্যবহারকারীর সরবরাহ করা সম্পাদিত ছবি"
   },
   "href": null
  },
  "date": null,
  "authenticity": "ai_modified_image",
  "permission": {
   "status": "display_authorized",
   "reference": "Project owner requested homepage display; original photographer/source details not supplied."
  },
  "publication": "published"
 },
 {
  "id": "homepage-institutions",
  "category": "institutions",
  "src": optimizedEditorialMedia.institutions.src,
  "blurDataURL": optimizedEditorialMedia.institutions.blurDataURL,
  "originalSrc": "/tamai-qawmi-madrasa-institutions.webp",
  "width": 960,
  "height": 541,
  "title": {
   "en": "Institutions",
   "bn": "প্রতিষ্ঠান"
  },
  "description": {
   "en": "Edited view of a madrasa courtyard with trees and surrounding buildings.",
   "bn": "গাছপালা ও আশপাশের ভবনসহ মাদ্রাসা প্রাঙ্গণের সম্পাদিত দৃশ্য।"
  },
  "caption": {
   "en": "An edited view of a madrasa courtyard and its buildings.",
   "bn": "সম্পাদিত দৃশ্যে মাদ্রাসার প্রাঙ্গণ ও ভবন।"
  },
  "fit": "cover",
  "position": "55% 54%",
  "pages": [
   "home"
  ],
  "photographer": null,
  "source": {
   "title": {
    "en": "User-supplied edited image",
    "bn": "ব্যবহারকারীর সরবরাহ করা সম্পাদিত ছবি"
   },
   "href": null
  },
  "date": null,
  "authenticity": "ai_modified_image",
  "permission": {
   "status": "display_authorized",
   "reference": "Project owner requested homepage display; original photographer/source details not supplied."
  },
  "publication": "published"
 },
 {
  "id": "homepage-cultural-events",
  "category": "culture",
  "src": optimizedEditorialMedia.culture.src,
  "blurDataURL": optimizedEditorialMedia.culture.blurDataURL,
  "originalSrc": "/Vibrant School Cultural Festival प्रदर्शन.png",
  "width": 1448,
  "height": 1086,
  "title": {
   "en": "Cultural Events",
   "bn": "সাংস্কৃতিক অনুষ্ঠান"
  },
  "description": {
   "en": "Schoolchildren performing with colorful fabric ribbons on a field beside a decorated stage.",
   "bn": "সাজানো মঞ্চের পাশে মাঠে রঙিন কাপড়ের ফিতা নিয়ে স্কুলশিক্ষার্থীদের পরিবেশনা।"
  },
  "caption": {
   "en": "Schoolchildren performing together on an outdoor field.",
   "bn": "খোলা মাঠে স্কুলশিক্ষার্থীদের সম্মিলিত পরিবেশনা।"
  },
  "fit": "cover",
  "position": "50% 65%",
  "pages": [
   "home"
  ],
  "photographer": null,
  "source": {
   "title": {
    "en": "User-supplied edited image",
    "bn": "ব্যবহারকারীর সরবরাহ করা সম্পাদিত ছবি"
   },
   "href": null
  },
  "date": null,
  "authenticity": "ai_modified_image",
  "permission": {
   "status": "display_authorized",
   "reference": "Project owner requested homepage display; original photographer/source details not supplied."
  },
  "publication": "published"
 }
];
export const editorialImages:EditorialImage[]=[{
 id:"tamai-landmark-collage",pages:["home"],category:"village",
 src:optimizedEditorialMedia.landmark.src,originalSrc:"/Tamai Landmark Vintage Textile Collage.png",width:1536,height:1024,
 title:{en:communityTranslations.en.landmarkTitle,bn:communityTranslations.bn.landmarkTitle},
 description:{en:communityTranslations.en.landmarkAlt+" "+communityTranslations.en.landmarkDisclosure,bn:communityTranslations.bn.landmarkAlt+" "+communityTranslations.bn.landmarkDisclosure},
 caption:{en:communityTranslations.en.landmarkDisclosure,bn:communityTranslations.bn.landmarkDisclosure},
 photographer:null,source:{title:{en:"Project owner supplied approved collage",bn:"প্রকল্পের মালিকের সরবরাহ করা অনুমোদিত কোলাজ"},href:null},
 date:null,authenticity:"ai_assisted_illustration",
 permission:{status:"project_approved_illustration",reference:"Approved homepage collage; not licensed as archival photography."},
 publication:"published",
}];
export function isPublicEditorialPhotograph(image:EditorialImage){
 return /^\/editorial\/(?!.*\.\.)[^?#]+$/.test(image.src)&&image.width>0&&image.height>0&&image.publication==="published"&&image.authenticity==="original_photograph"&&
 image.permission.status==="cleared"&&!!image.permission.reference?.trim()&&!!image.source&&
 !!image.source.title.en.trim()&&!!image.source.title.bn.trim();
}
export function publicEditorialPhotographs(page:EditorialPage){
 return editorialImages.filter(image=>image.pages.includes(page)&&isPublicEditorialPhotograph(image));
}
export const editorialTranslations={"en":{"photographer":"Photographer","source":"Source","permission":"Permission","date":"Date","authenticity":"Authenticity","unknown":"Not supplied","cleared":"Permission cleared for publication","original":"Original photograph","empty":"No permission-cleared editorial photographs have been supplied yet. See published community images below.","illustrationNote":"The homepage landmark collage is an AI-assisted illustration, not an archival photograph or historical evidence."},"bn":{"photographer":"আলোকচিত্রী","source":"উৎস","permission":"অনুমতি","date":"তারিখ","authenticity":"ছবির প্রকৃতি","unknown":"সরবরাহ করা হয়নি","cleared":"প্রকাশের অনুমতি নিশ্চিত","original":"মূল আলোকচিত্র","empty":"প্রকাশের অনুমতিসহ সম্পাদকীয় আলোকচিত্র এখনো সরবরাহ করা হয়নি। নিচে প্রকাশিত কমিউনিটির ছবি দেখুন।","illustrationNote":"হোমপেজের স্মৃতিসৌধ কোলাজটি এআই-সহায়তায় নির্মিত অলংকরণ; এটি আর্কাইভের আলোকচিত্র বা ঐতিহাসিক প্রমাণ নয়."}};

// Rights and original retention confirmed by the project owner; no private paths are published.
export const historyFloodMemory={
 imageId:"homepage-old-tamai",
 permission:{status:"confirmed" as "confirmed"|"pending",reference:"Project owner confirmed publication rights for montage and source photographs." as string|null},
 originalsRetainedPrivately:true,
 dateEvidence:{year:"1988",scope:"one_source_photograph",basis:"contributor_reported_marking",independentlyVerified:false,originalInspected:false},
};
export function historyFloodMemoryImage(){
 if(historyFloodMemory.permission.status!=="confirmed"||!historyFloodMemory.permission.reference?.trim())return null;
 const image=homepageGalleryImages.find(item=>item.id===historyFloodMemory.imageId);
 return image?.pages.includes("history")&&image.publication==="published"&&image.authenticity==="ai_assisted_illustration"&&
 ["cleared","display_authorized"].includes(image.permission.status)&&!!image.permission.reference?.trim()?image:null;
}

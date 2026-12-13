// Database identifiers are stable. This is the shared source for public routing and UI names.
export const contributionCategories={
 history:{label:{en:"History & Heritage",bn:"ইতিহাস ও ঐতিহ্য"},route:"/history",page:{en:"History",bn:"ইতিহাস"},section:{en:"Community History & Heritage",bn:"কমিউনিটির ইতিহাস ও ঐতিহ্য"},imagesOnly:false},
 story:{label:{en:"People & Memories",bn:"মানুষ ও স্মৃতিচারণ"},route:"/people-stories",page:{en:"People & Stories",bn:"মানুষ ও গল্প"},section:{en:"Community Stories & Memories",bn:"কমিউনিটির গল্প ও স্মৃতিচারণ"},imagesOnly:false},
 institution:{label:{en:"Institutions",bn:"প্রতিষ্ঠান"},route:"/institutions",page:{en:"Institutions",bn:"প্রতিষ্ঠান"},section:{en:"Community Institution Contributions",bn:"প্রতিষ্ঠান নিয়ে কমিউনিটির অবদান"},imagesOnly:false},
 photo:{label:{en:"Historical Photographs",bn:"পুরোনো আলোকচিত্র"},route:"/gallery",page:{en:"Gallery",bn:"ছবিঘর"},section:{en:"Community Historical Photographs",bn:"কমিউনিটির পুরোনো আলোকচিত্র"},imagesOnly:true},
 textile:{label:{en:"Lungi & Textile Heritage",bn:"লুঙ্গি ও তাঁতশিল্প"},route:"/lungi-textile",page:{en:"Lungi & Textile",bn:"লুঙ্গি ও তাঁতশিল্প"},section:{en:"Community Lungi & Textile Heritage",bn:"কমিউনিটির লুঙ্গি ও তাঁতশিল্পের ঐতিহ্য"},imagesOnly:false},
 culture:{label:{en:"Culture & Traditions",bn:"সংস্কৃতি ও ঐতিহ্য"},route:"/culture",page:{en:"Culture",bn:"সংস্কৃতি"},section:{en:"Community Culture & Traditions",bn:"কমিউনিটির সংস্কৃতি ও ঐতিহ্য"},imagesOnly:false},
 correction:{label:{en:"Suggest a Correction",bn:"তথ্য সংশোধনের প্রস্তাব"},route:null,page:{en:"Private review",bn:"ব্যক্তিগত পর্যালোচনা"},section:{en:"",bn:""},imagesOnly:false},
 other:{label:{en:"Other Contributions",bn:"অন্যান্য অবদান"},route:"/archive",page:{en:"Community Archive",bn:"কমিউনিটি আর্কাইভ"},section:{en:"Other Community Contributions",bn:"কমিউনিটির অন্যান্য অবদান"},imagesOnly:false}
} as const;
export type ContributionCategory=keyof typeof contributionCategories;
export type PublicContributionCategory=Exclude<ContributionCategory,"correction">;
export const contributionCategoryIds=Object.keys(contributionCategories) as ContributionCategory[];
export const publicContributionCategories=contributionCategoryIds.filter((id):id is PublicContributionCategory=>id!=="correction");
export function isPublicContribution(entry:{contribution_type:string;status?:string;deleted_at?:string|null}){
 return publicContributionCategories.some(id=>id===entry.contribution_type)&&(!entry.status||entry.status==="published")&&!entry.deleted_at;
}
export const contributionCategoryUi={en:{privateCorrection:"Correction suggestions stay private for staff review and are not published as posts.",breadcrumb:"Contribution navigation"},bn:{privateCorrection:"তথ্য সংশোধনের প্রস্তাব কর্মীদের পর্যালোচনার জন্য ব্যক্তিগত থাকে; পোস্ট হিসেবে প্রকাশিত হয় না।",breadcrumb:"অবদানের পথনির্দেশ"}};

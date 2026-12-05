import type {Para} from "@/types/community";
export function sortedParas(paras:Para[],locale:"en"|"bn"){
 const key=locale==="bn"?"name_bn":"name_en";
 const collator=new Intl.Collator(locale,{sensitivity:"base"});
 return paras.filter(p=>p.active).sort((a,b)=>collator.compare(a[key],b[key])||a.id.localeCompare(b.id));
}

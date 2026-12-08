import {contactTopics} from "@/types/contact";
// Only known public record paths: no arbitrary origins, query tokens or private dashboard links.
export function contactReference(value:string):string|null{
 if(!value.trim())return "";
 try{const u=new URL(value.trim(),"https://tamai-heritage.vercel.app");if(u.origin!=="https://tamai-heritage.vercel.app"||u.search||u.hash||u.username||u.password)return null;return /^\/(?:archive\/[0-9a-f-]{36}|announcements\/[0-9a-f-]{36}|community\/[0-9a-f]{32}|history|culture|lungi-textile|institutions|people-stories|gallery|announcements|archive|community)?$/i.test(u.pathname)?u.pathname:null;}catch{return null;}
}
export function validContact(data:unknown):data is {topic:typeof contactTopics[number];message:string;reply_email:string;reference:string;confirmed:boolean;website:string}{
 if(!data||typeof data!=="object")return false;const d=data as Record<string,unknown>;
 return contactTopics.includes(d.topic as typeof contactTopics[number])&&typeof d.message==="string"&&Array.from(d.message.trim()).length>=10&&Array.from(d.message).length<=2000&&typeof d.reply_email==="string"&&d.reply_email.length<=254&&(!d.reply_email.trim()||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.reply_email.trim()))&&typeof d.reference==="string"&&d.reference.length<=500&&contactReference(d.reference)!==null&&d.confirmed===true&&typeof d.website==="string";
}

export const optionalTextFields=["biography","university","organization","years_in_tamai","skills_interests","facebook_url","linkedin_url","website_url","contribution_interests"] as const;
export type OptionalTextField=typeof optionalTextFields[number];
export type OptionalProfileInfo=Partial<Record<OptionalTextField,string>>&{birth_year?:number|null};
export type PublicProfileInfo=Partial<Record<OptionalTextField,string>>;
export const optionalLimits:Record<OptionalTextField,number>={biography:500,university:160,organization:160,years_in_tamai:120,skills_interests:500,facebook_url:500,linkedin_url:500,website_url:500,contribution_interests:500};
export function safeProfileUrl(value:string,kind:OptionalTextField="website_url"):string|null{
 if(!value)return "";
 if(value.length>500||/[\s\\]/u.test(value))return null;
 try{
  const url=new URL(value);
  if(!["https:","http:"].includes(url.protocol)||url.username||url.password||url.href.length>500)return null;
  if(kind==="facebook_url"&&!["facebook.com","www.facebook.com","m.facebook.com"].includes(url.hostname))return null;
  if(kind==="linkedin_url"&&!["linkedin.com","www.linkedin.com"].includes(url.hostname))return null;
  return url.href;
 }catch{return null;}
}
export function validatedProfileInfo(info:OptionalProfileInfo):OptionalProfileInfo{
 const result:OptionalProfileInfo={};
 for(const field of optionalTextFields){
  const value=info[field];if(value===undefined)continue;
  if(typeof value!=="string"||Array.from(value).length>optionalLimits[field])throw Error("optional_profile");
  const trimmed=value.trim();
  if(field.endsWith("_url")){const url=safeProfileUrl(trimmed,field);if(url===null)throw Error("optional_profile");result[field]=url;}else result[field]=trimmed;
 }
 const year=info.birth_year;
 if(year!==undefined&&year!==null&&(!Number.isInteger(year)||year<1||year>new Date().getFullYear()))throw Error("optional_profile");
 if(year!==undefined)result.birth_year=year;
 return result;
}

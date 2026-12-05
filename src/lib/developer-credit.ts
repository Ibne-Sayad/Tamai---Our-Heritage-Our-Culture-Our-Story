export function facebookProfileUrl(value:string|undefined):string|null{
 if(!value?.trim())return null;
 try{const url=new URL(value.trim());return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&["facebook.com","www.facebook.com","m.facebook.com"].includes(url.hostname)&&url.pathname!=="/"?url.href:null;}catch{return null;}
}

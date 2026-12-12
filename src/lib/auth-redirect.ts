export function safeNext(value:string|null|undefined){
 return value&&/^\/(?:dashboard(?:\/admin-application|\/announcements(?:\/(?:new|[0-9a-f-]{36}))?|\/profile|\/contributions\/(?:new|[0-9a-f-]{36}))?|contribute|admin(?:\/announcements(?:\/(?:[0-9a-f-]{36}|removal-requests))?|\/(?:contact-requests|manage-admins)|\/[0-9a-f-]{36})?)$/i.test(value)?value:"/dashboard";
}

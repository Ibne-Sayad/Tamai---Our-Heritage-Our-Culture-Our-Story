const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,deps){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>{if(id==='@/lib/roles')return require('./fixture-modules.js').roles;if(id==='@/content/admin-management')return require('./fixture-modules.js').adminUi;assert(id in deps,id);return deps[id];},Response,URL,process,Intl});return exports;}
(async()=>{
 const id='11111111-1111-4111-8111-111111111111',record={id,status:'published',title:'Updated',published_at:'2026-01-01T00:00:00Z'};
 let authenticated=true,result={data:record,error:null},rpcCalls=0,invalidated=[];
 const client={auth:{getUser:async()=>({data:{user:authenticated?{id:'admin'}:null},error:null})},rpc:(name,args)=>{rpcCalls++;assert.equal(name,'save_announcement');assert.equal(args.p_id,id);return {single:async()=>result};}};
 const action=load('src/app/announcements/actions.ts',{'@/lib/announcement-cache':load('src/lib/announcement-cache.ts',{'next/cache':{revalidatePath:path=>invalidated.push(path)}}),'@/lib/supabase/server':{serverSupabase:async()=>client}}).saveAnnouncement;
 authenticated=false;assert.equal((await action(id,{},false)).ok,false);assert.equal(rpcCalls,0);assert.equal(invalidated.length,0);
 authenticated=true;result={data:null,error:{message:'PRIVATE DATABASE DETAILS'}};assert.equal((await action(id,{},false)).ok,false);assert.equal(invalidated.length,0,'Unauthorized/failed writes cannot invalidate caches');
 result={data:null,error:{message:'stale_edit'}};assert.equal((await action(id,{},false)).stale,true);
 result={data:record,error:null};assert.equal((await action(id,{title:'Updated'},false,'old version')).record,record);
 assert.deepEqual(invalidated,['/','/announcements','/announcements/'+id,'/dashboard/announcements','/dashboard/announcements/'+id,'/admin/announcements','/admin/announcements/'+id,'/admin/announcements/removal-requests']);
 const translations=load('src/content/announcements.ts',{}).announcementTranslations;
 for(const locale of ['en','bn']){
  let user={id:'trusted'},profile={id:'trusted',role:'admin'},loading=false;
  const Component=load('src/components/announcement-edit-link.tsx',{'@/content/announcement-lifecycle':load('src/content/announcement-lifecycle.ts',{}),'react/jsx-runtime':jsx,'next/link':{default:({prefetch,...props})=>jsx.jsx('a',props)},'./auth-provider':{useAuth:()=>({user,profile,loading})},'./language-provider':{useLanguage:()=>({locale})},'@/content/announcements':{announcementTranslations:translations}}).AnnouncementEditLink;
  const render=()=>renderToStaticMarkup(jsx.jsx(Component,{id}));assert(render().includes(translations[locale].editAnnouncement));assert(render().includes('/admin/announcements/'+id));
  for(const role of ['user','moderator']){profile.role=role;assert.equal(render(),'');}
  profile.role='admin';profile.id='wrong user';assert.equal(render(),'');profile.id=user.id;loading=true;assert.equal(render(),'');loading=false;user=null;assert.equal(render(),'');
 }
 const secretBefore=process.env.COMMUNITY_AVATAR_PROXY_SECRET;process.env.COMMUNITY_AVATAR_PROXY_SECRET='test-proxy-secret-'.repeat(3);
 try{
  let linked=true,downloads=0,headersSeen;
  const photoClient={
   rpc:async(name,args)=>{assert.equal(name,'resolve_announcement_photo');assert.equal(args.p_id,id);return {data:linked?'PRIVATE/OBJECT/PATH.webp':null,error:null};},
   storage:{from:bucket=>{assert.equal(bucket,'announcement-images');return {download:async()=>{downloads++;return {data:new Blob(['valid'],{type:'image/webp'}),error:null};}};}}
  };
  const route=load('src/app/api/community/announcements/[id]/photo/route.ts',{
   '@/lib/supabase/server':{serverSupabase:async headers=>{headersSeen=headers;return photoClient;}},
   '@/lib/image-thumbnail':{thumbnailWidth:()=>320,imageThumbnail:async(blob,width)=>{assert.equal(width,320);return blob;}}
  }).GET;
  const get=key=>route(new Request('http://localhost/photo'),{params:Promise.resolve({id:key})});
  assert.equal((await get('bad')).status,404);assert.equal(downloads,0);
  linked=false;assert.equal((await get(id)).status,404);assert.equal(downloads,0);
  linked=true;const response=await get(id);assert.equal(response.status,200);assert(response.headers.get('cache-control').includes('no-store'));assert.equal(response.headers.get('x-content-type-options'),'nosniff');assert.equal(headersSeen['x-tamai-avatar-proxy'],process.env.COMMUNITY_AVATAR_PROXY_SECRET);assert.equal(await response.text(),'valid');
 }finally{if(secretBefore===undefined)delete process.env.COMMUNITY_AVATAR_PROXY_SECRET;else process.env.COMMUNITY_AVATAR_PROXY_SECRET=secretBefore;}
 console.log('PASS announcement editing actions/proxy/UI: authenticated RPC boundary, no invalidation on errors, exact cache paths, EN/BN authorized edit links, published-photo authorization before download and private no-store responses.');
})().catch(error=>{console.error(error);process.exit(1);});

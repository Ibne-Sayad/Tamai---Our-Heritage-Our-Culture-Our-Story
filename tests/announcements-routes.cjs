const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime');
function load(file,dependencies){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>{if(id==='react/jsx-runtime')return jsx;assert(id in dependencies,'Unexpected dependency: '+id);return dependencies[id];}});return exports.default;}
(async()=>{
 const Feed=()=>null,Detail=()=>null;
 const index=load('src/app/announcements/page.tsx',{'@/components/announcements-public':{AnnouncementFeed:Feed},'@/lib/seo':{publicPageMetadata:()=>({})},'@/lib/public-discovery':{publicAnnouncements:async()=>({state:'ready',rows:[]})}});
 assert.equal((await index()).type,Feed,'List route renders without authentication or notFound');
 const id='11111111-1111-4111-8111-111111111111';let result,configured=true,throwQuery=false,calls=0;
 const detail=load('src/app/announcements/[id]/page.tsx',{'next/navigation':{notFound(){throw Error('NOT_FOUND');}},'@/components/announcements-public':{AnnouncementDetail:Detail},'@/lib/site':{pageMetadata:()=>({})},'@/lib/seo':{seoLocale:async()=>'bn'},'@/content/seo':{publicSeo:{}},'@/lib/public-discovery':{publicAnnouncementInformation:async()=>null,publicAnnouncements:async key=>{calls++;assert.equal(key,id);if(!configured)return {state:'setup',rows:[]};if(throwQuery||result.error)return {state:'error',rows:[]};return {state:'ready',rows:result.data?[result.data]:[]};}}});
 const visit=value=>detail({params:Promise.resolve({id:value})});
 await assert.rejects(()=>visit('invalid'),/NOT_FOUND/);assert.equal(calls,0);
 result={data:{id,title:'Published fixture',body:'Original language content'},error:null};
 assert.equal((await visit(id)).props.entry,result.data,'Published RPC response reaches detail view');
 result={data:null,error:null};await assert.rejects(()=>visit(id),/NOT_FOUND/);
 result={data:null,error:{message:'PRIVATE_ERROR'}};assert.equal((await visit(id)).props.state,'error');
 throwQuery=true;assert.equal((await visit(id)).props.state,'error');
 configured=false;assert.equal((await visit(id)).props.state,'setup');
 const routes=[['dashboard/announcements',false],['dashboard/announcements/new',false],['admin/announcements',true]];
 for(const [route,staff] of routes){let state='ready',checked=false;const Editor=()=>null,Manager=()=>null,Gate=()=>null;
  const page=load('src/app/'+route+'/page.tsx',{'@/lib/supabase/guards':{requireAccount:async(path,review=false)=>{assert.equal(path,'/'+route);assert.equal(review,staff);checked=true;return {state,profile:{role:staff?'admin':'user'},user:{id:'owner'}};}},'@/components/community-shared':{CommunityGate:Gate},'@/components/announcements-manage':{AnnouncementEditor:Editor,AnnouncementManager:Manager}});
  assert.equal((await page()).type,route.endsWith('/new')?Editor:Manager);assert(checked);
  for(state of ['forbidden','error','setup'])assert.equal((await page()).type,Gate);
 }
 const origin=process.argv[2];if(origin){
  const t=require('../src/content/announcements.ts');
  for(const locale of ['bn','en']){
   const headers={cookie:'tamai-language='+locale};
   const response=await fetch(origin+'/announcements',{headers});assert.equal(response.status,200);const html=await response.text();
   assert(html.includes('lang="'+locale+'"'));assert(html.includes(t.announcementTranslations[locale].title.replaceAll('&','&amp;')));
   assert.equal((await fetch(origin+'/announcements/not-a-uuid',{headers})).status,404);
   for(const route of ['/dashboard/announcements','/dashboard/announcements/new','/dashboard/announcements/'+id,'/admin/announcements','/admin/announcements/'+id]){
    const r=await fetch(origin+route,{headers,redirect:'manual'});assert.equal(r.status,307,route);const location=new URL(r.headers.get('location'),origin);assert.equal(location.pathname,'/auth/sign-in');assert.equal(location.searchParams.get('next'),route);
   }
  }
 }
 console.log('PASS announcement routes: list, published/missing/error detail, UUID validation, protected submission/admin guards'+(origin?', EN/BN HTTP responses and guest redirects':'')+'.');
})().catch(error=>{console.error(error);process.exit(1);});

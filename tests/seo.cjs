const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime');let locale='bn',pathname='/',configured=true,failed=false,calls=[];
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
let rows=[{id,contribution_type:'history',title:'Original <title>',description:'Original story text',published_at:'2026-12-01T00:00:00Z',image_id:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}],announcements=[];
const cache=new Map();
function load(file,env={}){
 file=path.resolve(file);if(cache.has(file))return cache.get(file);const exports={};cache.set(file,exports);
 const req=name=>{
  if(name==='react')return {cache:fn=>fn};
  if(name==='react/jsx-runtime')return jsx;
  if(name==='next/headers')return {cookies:async()=>({get:()=>({value:locale})})};
  if(name==='next/navigation')return {usePathname:()=>pathname,notFound(){throw Error('NOT_FOUND');}};
  if(name==='./language-provider')return {useLanguage:()=>({locale})};
  const target=name.startsWith('@/')?path.resolve('src',name.slice(2)):name.startsWith('.')?path.resolve(path.dirname(file),name):null;
  if(target===path.resolve('src/lib/supabase/server'))return {serverSupabase:async()=>configured?{rpc:async(name,args)=>{
   calls.push({name,args});assert(['published_archive','announcement_feed'].includes(name),'Only public projection RPCs allowed');
   if(failed)return {data:null,error:{message:'PRIVATE_DATABASE_ERROR'}};
   let data=name==='published_archive'?rows:announcements;
   if(args.p_id)data=data.filter(item=>item.id===args.p_id);
   if(args.p_type)data=data.filter(item=>item.contribution_type===args.p_type);
   if(args.p_images_only)data=data.filter(item=>item.image_id);
   return {data,error:null};
  }}:null};
  if(name==='@/components/published-archive')return {PublishedDetail:()=>null};
  if(name==='@/components/announcements-public')return {AnnouncementDetail:()=>null};
  if(name==='@/components/community-shared')return {CommunityGate:()=>null};
  if(target)return load(fs.existsSync(target+'.tsx')?target+'.tsx':target+'.ts',env);
  return require(name);
 };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:req,process:{env},URL,Intl});return exports;
}
(async()=>{
 for(const origin of [undefined,'http://localhost:3000','http://127.0.0.1:3000','https://tamai-heritage.vercel.app']){
  cache.clear();assert.equal(load('src/lib/site.ts',{NEXT_PUBLIC_SITE_URL:origin}).siteUrl.origin,'https://tamai-heritage.vercel.app');
 }
 cache.clear();assert.throws(()=>load('src/lib/site.ts',{NEXT_PUBLIC_SITE_URL:'https://example.test/invalid-path'}),/origin/);cache.clear();
 const {publicSeo}=load('src/content/seo.ts'),{publicPageMetadata}=load('src/lib/seo.ts'),site=load('src/lib/site.ts');
 for(locale of ['bn','en'])for(const [route,copy]of Object.entries(publicSeo)){
  const m=await publicPageMetadata(route);assert.equal(m.title,copy[locale].title);assert.equal(m.description,copy[locale].description);assert.equal(String(m.alternates.canonical),'https://tamai-heritage.vercel.app'+(route==='/'?'/':route));assert.equal(m.openGraph.locale,locale==='bn'?'bn_BD':'en_US');assert.equal(m.openGraph.title,m.title);assert.equal(m.twitter.title,m.title);assert(!m.alternates.languages,'No invented hreflang URLs');assert(m.openGraph.images[0].url.toString().startsWith(site.siteUrl.origin));
 }
 const archive=load('src/app/archive/[id]/page.tsx');
 let metadata=await archive.generateMetadata({params:Promise.resolve({id})});assert.equal(metadata.title,'Original <title> | History & Heritage | Tamai');assert.equal(metadata.robots.index,true);assert.equal(new URL(metadata.alternates.canonical).pathname,'/archive/'+id);
 rows=[{...rows[0],contribution_type:'correction',title:'PRIVATE_CORRECTION_FIXTURE'}];metadata=await archive.generateMetadata({params:Promise.resolve({id})});assert.equal(metadata.robots.index,false);assert(!JSON.stringify(metadata).includes('PRIVATE_CORRECTION_FIXTURE'));await assert.rejects(()=>archive.default({params:Promise.resolve({id})}),/NOT_FOUND/);
 rows=[];metadata=await archive.generateMetadata({params:Promise.resolve({id})});assert.equal(metadata.robots.index,false);await assert.rejects(()=>archive.default({params:Promise.resolve({id})}),/NOT_FOUND/);
 for(const route of ['/archive','/announcements','/gallery','/people-stories'])assert.equal((await publicPageMetadata(route)).robots.index,false,'Empty collection '+route);
 failed=true;assert.equal((await publicPageMetadata('/archive')).robots.index,false);failed=false;
 const newsDetail=load('src/app/announcements/[id]/page.tsx');announcements=[{id,title:'PUBLIC_NEWS_FIXTURE',body:'Public announcement content',status:'archived'}];
 metadata=await newsDetail.generateMetadata({params:Promise.resolve({id})});assert.equal(metadata.title,'PUBLIC_NEWS_FIXTURE | Tamai');
 announcements=[];metadata=await newsDetail.generateMetadata({params:Promise.resolve({id})});assert(!JSON.stringify(metadata).includes('PUBLIC_NEWS_FIXTURE'));await assert.rejects(()=>newsDetail.default({params:Promise.resolve({id})}),/NOT_FOUND/);
 configured=false;assert.equal((await publicPageMetadata('/archive')).robots.index,false);configured=true;
 rows=Array.from({length:13},(_,i)=>({id:'aaaaaaaa-aaaa-4aaa-8aaa-'+String(i).padStart(12,'0'),contribution_type:i===0?'story':'history',image_id:i===0?'image':null,title:'Published '+i,description:'Published text'}));
 announcements=[{id,title:'Public announcement',body:'Public text'}];const map=load('src/app/sitemap.ts').default;calls=[];
 const sitemap=await map();assert.equal(calls.length,4,'Bounded sitemap work');assert(calls.every(c=>!c.args.p_page));assert.equal(sitemap.filter(item=>item.url.includes('/archive/')).length,12);assert(sitemap.some(item=>item.url.endsWith('/announcements')));assert(!sitemap.some(item=>item.url.endsWith('/gallery')),'An image on a story must not index an otherwise empty photo gallery');assert(sitemap.every(item=>!/^\/(?:auth|admin|dashboard|api|community\/)/.test(new URL(item.url).pathname)));
 rows=[];announcements=[];const empty=await map();for(const route of ['/archive','/announcements','/gallery','/people-stories'])assert(!empty.some(item=>new URL(item.url).pathname===route));
 const robots=load('src/app/robots.ts').default();assert.equal(robots.sitemap,'https://tamai-heritage.vercel.app/sitemap.xml');assert.equal(robots.rules.allow,'/');for(const prefix of ['/dashboard','/admin','/auth','/api/'])assert(robots.rules.disallow.includes(prefix));
 const {SiteStructuredData}=load('src/components/site-structured-data.tsx');
 for(locale of ['bn','en']){
  pathname='/';let data=JSON.parse(SiteStructuredData().props.dangerouslySetInnerHTML.__html);assert.equal(data['@context'],'https://schema.org');assert(data['@graph'].some(n=>n['@type']==='WebSite'));assert(data['@graph'].some(n=>n['@type']==='Organization'));assert(!JSON.stringify(data).includes('foundingDate'));
  for(pathname of ['/history','/culture','/lungi-textile','/institutions','/people-stories','/gallery','/contribute']){data=JSON.parse(SiteStructuredData().props.dangerouslySetInnerHTML.__html);const crumbs=data['@graph'][0].itemListElement;assert.equal(crumbs.length,2);assert.equal(crumbs[1].position,2);assert.equal(crumbs[1].name,publicSeo[pathname][locale].label);assert.equal(new URL(crumbs[1].item).pathname,pathname);}
  for(pathname of ['/dashboard','/admin','/auth/sign-in','/community/'+id])assert.equal(SiteStructuredData(),null);
 }
 pathname='/';const old=publicSeo['/'][locale].description;publicSeo['/'][locale].description='</script><script>unsafe</script>';assert(!SiteStructuredData().props.dangerouslySetInnerHTML.__html.includes('</script>'));publicSeo['/'][locale].description=old;
 const config=load('next.config.ts').default;for(const prefix of ['/dashboard/:path*','/admin/:path*','/auth/:path*','/api/:path*'])assert((await config.headers()).some(rule=>rule.source===prefix&&rule.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex'))));
 console.log('PASS SEO: production canonicals, EN/BN metadata/OG, no fake hreflang, published-only detail metadata, empty/error noindex, bounded sitemap, robots/private headers, accurate JSON-LD breadcrumbs and script escaping.');
})().catch(error=>{console.error(error);process.exit(1);});

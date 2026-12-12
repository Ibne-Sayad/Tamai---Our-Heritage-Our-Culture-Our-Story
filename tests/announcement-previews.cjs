const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime');
const id='11111111-1111-4111-8111-111111111111',path='/api/community/announcements/'+id+'/photo';
function load(file,deps){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:name=>{assert(name in deps,name);return deps[name];},Intl});return exports;}
const translations=load('src/content/announcements.ts',{}).announcementTranslations;
(async()=>{
 for(const locale of ['en','bn']){
  let state='',effect,activeCleanup,result,calls=0;
  const module=load('src/components/announcements-public.tsx',{'react/jsx-runtime':jsx,'react':{useState:()=>[state,v=>state=v],useEffect:fn=>{effect=fn;}},'next/link':{default:()=>null},'next/image':{default:()=>null},'./announcement-edit-link':{},'@/content/announcement-lifecycle':{announcementLifecycleTranslations:{[locale]:{archived:'Archived'}}},'@/lib/supabase/client':{browserSupabase:()=>({rpc:(name,args)=>{calls++;assert.equal(name,'public_announcement_information');assert.equal(args.p_id,id);return {maybeSingle:async()=>result};}})},'@/types/announcements':{},'@/content/announcements':{announcementTranslations:translations},'./language-provider':{useLanguage:()=>({locale})},'./community-shared':{}});
  async function thumbnail(data,error=null){state='';result={data,error};module.AnnouncementThumbnail({id,title:'Original title'});activeCleanup=effect();await new Promise(r=>setImmediate(r));return module.AnnouncementThumbnail({id,title:'Original title'});}
  for(const photo_url of [null,'https://private.example/path','/api/community/announcements/other/photo',path+'?token=private']){assert.equal(await thumbnail({photo_url}),null);activeCleanup();}
  assert.equal(await thumbnail(null),null,'No photograph gives text-only layout');
  assert.equal(await thumbnail({photo_url:path},{}),null,'Failed authorization must not show a photograph');
  for(const photo_url of [path,path+'?v='+'a'.repeat(32)]){
   const tree=await thumbnail({photo_url});assert.equal(tree.props.className,'announcement-thumbnail');const img=tree.props.children;assert.equal(img.props.src,photo_url+(photo_url.includes('?')?'&':'?')+'w=640');assert.equal(img.props.loading,'lazy');assert.equal(img.props.unoptimized,true,'Do not put revocable photos in Next optimizer cache');assert.equal(img.props.alt,'Original title');img.props.onError();assert.equal(state,'','Revoked/removed image errors collapse the thumbnail');activeCleanup();
  }
  state='';result={data:{photo_url:path},error:null};module.AnnouncementThumbnail({id,title:'Old'});effect()();await new Promise(r=>setImmediate(r));assert.equal(state,'','Ignore stale async metadata after unmount');
  const row={id,title:'Title',category:'event',published_at:'2026-01-01',excerpt:'Original content'};
  const card=module.AnnouncementCards({rows:[row]}).props.children[0].props.children;
  assert.equal(card.props.href,'/announcements/'+id);assert.equal(card.props['aria-label'],translations[locale].read+': Title');assert(card.props.children.some(n=>n?.type==='h3'));assert(card.props.children.some(n=>n?.type==='time'));assert(card.props.children.some(n=>n?.props?.className==='announcement-excerpt'));assert(!card.props.children.some(n=>n?.props?.href),'Single native link covers the whole card without nested links');assert(calls>0);
 }
 const css=fs.readFileSync('src/app/announcements.css','utf8');assert(css.includes('aspect-ratio:16/9'));assert(css.includes('object-fit:cover'));assert(css.includes('-webkit-line-clamp:2'));assert(css.includes('a:focus-visible'));
 console.log('PASS EN/BN photo/text-only cards, safe proxy URLs, lazy bounded previews, stale/error removal, full-card link accessibility and responsive ratio/excerpt CSS.');
})().catch(error=>{console.error(error);process.exit(1);});

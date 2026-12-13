const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,deps={},globals={}){
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>(id==='@/content/contribution-categories'||id==='./contribution-categories')?require('./fixture-modules.js').contributionCategories:id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:deps[id]??require(id),Intl,URL,...globals});return exports;
}
const domain=load('src/types/community.ts'),{communityTranslations}=load('src/content/community.ts');
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',image='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const entry={id,contribution_type:'history',title:'Original title',description:'Original \u09a4\u09be\u09ae\u09be\u0987 story',published_at:'2026-12-06T12:00:00Z',contributor_name:'',image_id:image,approximate_year:'1971',location_text:'Tamai',source_information:'Source'};
function dependencies(locale,react=React){return {
 react,'next/link':{default:({children,...props})=>React.createElement('a',props,children)},
 'next/image':{default:({src,alt})=>React.createElement('img',{src,alt})},
 '@/lib/site':{siteUrl:new URL('https://tamai-heritage.vercel.app')},'@/types/community':domain,'./community-shared':{CommunityPage:({title,children})=>React.createElement('main',null,React.createElement('h1',null,title),children),Pagination:'pagination'},
 './language-provider':{useLanguage:()=>({locale,copy:{community:communityTranslations[locale],nav:['Home'],public:{contribution:{types:domain.contributionTypes}}}})},
 './section-heading':{SectionHeading:()=>null},'./icon':{Arrow:()=>null},
 '@/lib/supabase/client':{browserSupabase:()=>null},
};}
function mount(locale,component='PublishedArchive',props={}){
 const state=[],deps=[],cleanups=[],pending=[],calls=[];let cursor=0,tree;
 const data=Array.from({length:28},(_,i)=>({...entry,id:String(i),title:'Title '+i,contribution_type:i<15?'history':'culture'}));
 const react={useState(value){const n=cursor++;if(!(n in state))state[n]=value;return[state[n],next=>{state[n]=typeof next==='function'?next(state[n]):next;}];},useEffect(effect,values){const n=cursor++;if(JSON.stringify(values)!==JSON.stringify(deps[n])){deps[n]=values;pending.push(()=>{cleanups[n]?.();cleanups[n]=effect();});}}};
 const injected=dependencies(locale,react);injected['next/link']={default:'a'};
 injected['react/jsx-runtime']={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
 injected['@/lib/supabase/client']={browserSupabase:()=>({rpc:async(name,args)=>{
  assert.equal(name,'published_archive');calls.push(args);
  const rows=data.filter(row=>(!args.p_type||row.contribution_type===args.p_type)&&(!args.p_search||row.title.includes(args.p_search)));
  return{data:rows.slice(args.p_page*12,args.p_page*12+13),error:null};
 }})};
 const exports=load('src/components/published-archive.tsx',injected);
 function render(){cursor=0;tree=exports[component](props);}
 function nodes(n){if(!n||typeof n!=='object')return[];if(Array.isArray(n))return n.flatMap(nodes);return[n,...nodes(n.props?.children)];}
 const find=fn=>nodes(tree).find(fn);
 async function flush(){for(let i=0;i<3;i++){while(pending.length)pending.shift()();await Promise.resolve();await Promise.resolve();render();}}
 render();return{render,flush,find,calls};
}
(async()=>{
 for(const locale of ['en','bn']){
  const app=mount(locale);await app.flush();
  assert.equal(app.find(n=>n.type?.name==='PublishedCards').props.rows.length,12);
  app.find(n=>n.type==='pagination').props.onChange(1);app.render();await app.flush();assert.equal(app.calls.at(-1).p_page,1);
  app.find(n=>n.type==='select').props.onChange({target:{value:'culture'}});app.render();await app.flush();
  assert.equal(app.calls.at(-1).p_type,'culture');assert.equal(app.calls.at(-1).p_page,0);
  app.find(n=>n.type==='input').props.onChange({target:{value:'Title 27'}});app.render();
  app.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});app.render();await app.flush();
  assert.equal(app.calls.at(-1).p_search,'Title 27');assert.equal(app.find(n=>n.type?.name==='PublishedCards').props.rows[0].title,'Title 27');
  for(const category of ['history','culture','story','textile','institution','photo']){const section=mount(locale,'PublishedSection',{category});await section.flush();assert.equal(section.calls[0].p_type,category);}
  const gallery=mount(locale,'PublishedSection',{category:'photo'});await gallery.flush();assert.equal(gallery.calls[0].p_images_only,true);
  const actual=load('src/components/published-archive.tsx',dependencies(locale));
  for(const component of ['PublishedCards','PublishedDetail']){
   const html=renderToStaticMarkup(React.createElement(actual[component],component==='PublishedCards'?{rows:[entry]}:{entry}));
   assert(html.includes(entry.description));assert(html.includes(communityTranslations[locale].communityContributor));
   assert(html.includes(`/api/community/contributions/${id}/images/${image}`));assert(!html.includes('.webp'));assert(!html.includes('storage/v1'));
   assert(html.includes('<time dateTime="2026-12-06T12:00:00Z"')||html.includes('<time datetime="2026-12-06T12:00:00Z"'));
  }
 }
 for(const [page,category] of [['history-page','history'],['culture-page','culture'],['people-stories-page','story'],['textile-heritage','textile']]){
  const source=fs.readFileSync('src/components/'+page+'.tsx','utf8');assert.equal(source.split(`<PublishedSection category="${category}"/>`).length,2);
 }
 assert(fs.readFileSync('src/components/gallery-page.tsx','utf8').includes('<PublishedSection category="photo"/>'));
 const css=fs.readFileSync('src/app/community.css','utf8');assert(css.includes('repeat(3,minmax(0,1fr))'));assert(css.includes('@media(max-width:600px){.published-contribution-grid{grid-template-columns:minmax(0,1fr)'));

 // Image proxy returns bytes only and fails closed for missing/unpublished references.
 let path='private-owner/contribution/image.webp',rpcError=null,blob=new Blob(['image bytes'],{type:'image/webp'}),calls=0;
 const secret='test-only-archive-server-secret-at-least-32-characters',env={COMMUNITY_AVATAR_PROXY_SECRET:secret};
 const route=load('src/app/api/community/contributions/[id]/images/[image]/route.ts',{
  '@/lib/image-thumbnail':{thumbnailWidth:()=>undefined,imageThumbnail:()=>{throw Error('Unexpected thumbnail');}},
  '@/lib/supabase/server':{serverSupabase:async headers=>{
   calls++;assert.equal(headers['x-tamai-avatar-proxy'],secret);
   return{rpc:async(name,args)=>{assert.equal(name,'resolve_published_image');assert.deepEqual(JSON.parse(JSON.stringify(args)),{p_contribution:id,p_image:image});return{data:path,error:rpcError};},storage:{from:bucket=>{assert.equal(bucket,'contribution-images');return{download:async original=>{assert.equal(original,path);return{data:blob,error:null};}};}}};
  }},
 },{process:{env},Response});
 const get=(values={id,image})=>route.GET(new Request('https://example.invalid'),{params:Promise.resolve(values)});
 let r=await get();assert.equal(r.status,200);assert.equal(await r.text(),'image bytes');assert.equal(r.headers.get('Location'),null);assert.match(r.headers.get('Cache-Control'),/no-store/);
 const before=calls;assert.equal((await get({id:'../secret',image})).status,404);assert.equal(calls,before);
 path=null;assert.equal((await get()).status,404);path='private-owner/contribution/image.webp';
 rpcError={message:path};r=await get();assert.equal(r.status,404);assert.equal(await r.text(),'');rpcError=null;
 blob=new Blob(['<svg/>'],{type:'image/svg+xml'});assert.equal((await get()).status,404);
 blob=new Blob([new Uint8Array(5*1024*1024+1)],{type:'image/webp'});assert.equal((await get()).status,404);
 delete env.COMMUNITY_AVATAR_PROXY_SECRET;assert.equal((await get()).status,503);

 // Detail route exclusively uses the public published-only projection, including for staff.
 let detail=entry;
 const server=load('src/app/archive/[id]/page.tsx',{
  'next/navigation':{notFound(){throw Error('not_found');}},
  '@/lib/public-discovery':{publicArchive:async key=>{assert.equal(key,id);return {state:'ready',rows:detail?[detail]:[]};}},'@/lib/site':{pageMetadata:()=>({})},'@/lib/seo':{seoLocale:async()=>'bn'},'@/content/seo':{publicSeo:{}},
  '@/components/community-shared':{CommunityGate:()=>null},'@/components/published-archive':{PublishedDetail:()=>null},
 });
 const page=await server.default({params:Promise.resolve({id})});assert.equal(page.props.entry,entry);
 detail=null;await assert.rejects(()=>server.default({params:Promise.resolve({id})}),/not_found/);
 await assert.rejects(()=>server.default({params:Promise.resolve({id:'invalid'})}),/not_found/);
 console.log('PASS: bilingual archive search/filter/pagination, category placement, original content/detail metadata, responsive rules, published-only detail and private image proxy failure handling.');
})().catch(error=>{console.error(error);process.exit(1);});

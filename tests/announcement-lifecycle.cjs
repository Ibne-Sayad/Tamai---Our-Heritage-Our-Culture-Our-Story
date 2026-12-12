const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,deps={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>{if(id==='@/lib/roles')return require('./fixture-modules.js').roles;if(id==='@/content/admin-management')return require('./fixture-modules.js').adminUi;assert(id in deps,id);return deps[id];},Intl,URL,URLSearchParams,Date,Error,process,...globals});return exports;}
function nodes(tree){return !tree||typeof tree!=='object'?[]:Array.isArray(tree)?tree.flatMap(nodes):[tree,...nodes(tree.props?.children)];}
const lifecycle=load('src/content/announcement-lifecycle.ts'),ann=load('src/content/announcements.ts').announcementTranslations,community=load('src/content/community.ts').communityTranslations;
const id='11111111-1111-4111-8111-111111111111';
const record={id,status:'published',title:'Original title',body:'Original body',category:'village_news',updated_at:'2026-01-01T00:00:00Z',published_at:'2026-01-01T00:00:00Z'};
function harness(file,locale,extra={}){
 const state=[],effects=[],deps=[],cleanups=[],timers=[];let cursor=0,effectCursor=0;
 const hooks={useState:initial=>{const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],value=>state[i]=typeof value==='function'?value(state[i]):value];},useRef:()=>({current:null}),useEffect:(fn,next)=>{const i=effectCursor++;if(!deps[i]||next.some((v,j)=>v!==deps[i][j])){deps[i]=next;effects.push(()=>{cleanups[i]?.();cleanups[i]=fn();});}}};
 const browser={visibilityState:'visible',addEventListener(){},removeEventListener(){}};
 const api=load(file,{'react':hooks,'react/jsx-runtime':jsx,'next/navigation':{useRouter:()=>({refresh(){}})},'next/link':{default:({prefetch,...props})=>jsx.jsx('a',props)},'next/image':{default:props=>jsx.jsx('img',props)},'./announcement-edit-link':{AnnouncementEditLink:()=>null},'@/content/announcement-lifecycle':lifecycle,'@/content/announcements':{announcementTranslations:ann},'@/types/announcements':{announcementCategories:['death','good_news','event','village_news','urgent']},'./language-provider':{useLanguage:()=>({locale,copy:{community:community[locale]}})},'./community-shared':{CommunityPage:({title,children})=>jsx.jsxs('main',{className:'public-page container community-page section',children:[jsx.jsx('h1',{children:title}),children]}),Pagination:()=>null},...extra},{location:{search:''},document:browser,window:browser,setInterval:fn=>{timers.push(fn);return timers.length;},clearInterval(){}});
 return {api,timers,render(fn){cursor=0;effectCursor=0;const tree=fn(api);while(effects.length)effects.shift()();return tree;},async settle(){await new Promise(r=>setImmediate(r));},cleanup(){cleanups.forEach(fn=>fn?.());}};
}
(async()=>{
 let role='admin',signedIn=true,fail=false,calls=[],invalidated=[],seenHeaders,hash;
 const client={auth:{getUser:async()=>({data:{user:signedIn?{id:'trusted'}:null},error:null})},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role},error:null})})})}),rpc:(name,args)=>{calls.push({name,args});hash=args.p_client_hash;return name==='request_announcement_removal'?Promise.resolve({error:fail?{}:null}):{single:async()=>({data:fail?null:{...record,announcement_id:id},error:fail?{}:null})};}};
 const requestClient=load('src/lib/private-request-client.ts',{'node:crypto':require('node:crypto'),'node:net':require('node:net'),'next/headers':{headers:async()=>new Headers({'x-forwarded-for':'203.0.113.8'})},'./supabase/server':{serverSupabase:async headers=>{seenHeaders=headers;return client;}}});
 const actions=load('src/app/announcements/lifecycle-actions.ts',{'@/lib/private-request-client':requestClient,'node:crypto':require('node:crypto'),'node:net':require('node:net'),'next/headers':{headers:async()=>new Headers({'x-forwarded-for':'203.0.113.8'})},'@/lib/supabase/server':{serverSupabase:async headers=>{seenHeaders=headers;return client;}},'@/lib/announcement-cache':load('src/lib/announcement-cache.ts',{'next/cache':{revalidatePath:path=>invalidated.push(path)}})});
 for(const r of ['user','moderator']){role=r;assert.equal((await actions.changeAnnouncementState(id,'unpublish','Private reason',false)).ok,false);assert.equal((await actions.configureAnnouncement(id,'old',{})).ok,false);assert.equal((await actions.reviewRemovalRequest(id,'review','')).ok,false);}
 signedIn=false;assert.equal((await actions.changeAnnouncementState(id,'archive','',false)).ok,false);assert.equal(calls.length,0);assert.equal(invalidated.length,0);
 signedIn=true;role='admin';fail=true;assert.equal((await actions.changeAnnouncementState(id,'archive','',false)).ok,false);assert.equal(invalidated.length,0);
 fail=false;assert.equal((await actions.changeAnnouncementState(id,'unpublish','Private reason',false)).ok,true);assert(invalidated.includes('/'));assert(invalidated.includes('/announcements/'+id));assert(invalidated.includes('/admin/announcements/removal-requests'));
 assert.equal((await actions.reviewRemovalRequest(id,'unpublish','Verified concern')).ok,true);
 const secretBefore=process.env.COMMUNITY_AVATAR_PROXY_SECRET;
 try{
  process.env.COMMUNITY_AVATAR_PROXY_SECRET='fixture-secret-only-'.repeat(3);signedIn=false;
  const data={relationship:'affected',reason:'Minimal private concern',contact:'',confirmed:true,website:''};
  const before=calls.length;assert.equal((await actions.submitRemovalRequest(id,{...data,confirmed:false})).ok,false);assert.equal(calls.length,before);
  assert.equal((await actions.submitRemovalRequest(id,data)).ok,true);assert.match(hash,/^[a-f0-9]{64}$/);assert(!JSON.stringify(calls).includes('203.0.113.8'));assert(seenHeaders['x-tamai-avatar-proxy']);assert(!JSON.stringify(calls).includes(process.env.COMMUNITY_AVATAR_PROXY_SECRET));
  const previous=hash;await actions.submitRemovalRequest(id,data);assert.equal(hash,previous);assert.equal((await actions.submitRemovalRequest(id,{...data,website:'bot'})).ok,true);
 }finally{if(secretBefore===undefined)delete process.env.COMMUNITY_AVATAR_PROXY_SECRET;else process.env.COMMUNITY_AVATAR_PROXY_SECRET=secretBefore;}
 for(const locale of ['en','bn']){
  const t=lifecycle.announcementLifecycleTranslations[locale];assert.deepEqual(Object.keys(t).sort(),Object.keys(lifecycle.announcementLifecycleTranslations.en).sort());
  for(const [status,expected]of [['published',['archive','unpublish']],['archived',['restore','unpublish']],['unpublished',['republish']],['draft',[]]]){
   let actionCall,changed=false;const h=harness('src/components/announcement-lifecycle.tsx',locale,{'@/app/announcements/lifecycle-actions':{changeAnnouncementState:async(...args)=>{actionCall=args;return {ok:true,record:{...record,status:'unpublished'}};},configureAnnouncement:async()=>({ok:true,record})}});
   const render=()=>h.render(m=>m.AnnouncementLifecycleControls({record:{...record,status},onChange:()=>{changed=true;}}));let tree=render(),all=nodes(tree);
   const buttons=nodes(all.find(n=>n.props?.className==='community-actions')).filter(n=>n.type==='button');assert.deepEqual(buttons.map(n=>n.props.children),expected.map(k=>t[k]));
   if(expected.length){buttons.find(n=>n.props.children===t[expected.at(-1)]).props.onClick();tree=render();all=nodes(tree);const action=expected.at(-1);assert.equal(all.find(n=>n.type==='textarea').props.required,action==='unpublish');if(action==='republish'||action==='restore')assert(all.some(n=>n.props?.type==='checkbox'&&n.props.required));all.find(n=>n.type==='textarea').props.onChange({target:{value:'Private reason'}});tree=render();if(status==='published'&&process.argv.includes('--fixtures'))fs.writeFileSync('.qa/announcement-lifecycle-'+locale+'.html','<main class="public-page container community-page section">'+renderToStaticMarkup(tree)+'</main>');await nodes(tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});assert.equal(actionCall[1],action);assert(changed);}
   h.cleanup();
  }
  const removal=harness('src/components/announcement-removal.tsx',locale,{'@/app/announcements/lifecycle-actions':{submitRemovalRequest:async()=>({ok:true}),reviewRemovalRequest:async()=>({ok:true})},'@/lib/supabase/client':{browserSupabase:()=>null}});
  const form=removal.render(m=>m.AnnouncementRemovalForm({id})),html=renderToStaticMarkup(form);assert(html.includes(t.contact));assert(html.includes(t.requestConsent));assert(!html.includes('type="file"'));assert(nodes(form).some(n=>n.type==='textarea'&&n.props.maxLength===2000));
  if(process.argv.includes('--fixtures'))fs.writeFileSync('.qa/announcement-removal-'+locale+'.html',html);
  // Mounted public detail drops text and media on revoked/error responses, not just on navigation.
  let visible=true;const publicView=harness('src/components/announcements-public.tsx',locale,{'@/lib/supabase/client':{browserSupabase:()=>({rpc:name=>name==='announcement_feed'?Promise.resolve({data:visible?[record]:[],error:null}):{maybeSingle:async()=>({data:null,error:null})}})}});
  const detail=()=>publicView.render(m=>m.AnnouncementDetail({entry:record}));assert(renderToStaticMarkup(detail()).includes('Original body'));await publicView.settle();visible=false;publicView.timers[0]();await publicView.settle();assert(!renderToStaticMarkup(detail()).includes('Original body'));publicView.cleanup();
 }
 // Private removal administration is guarded server-side; direct links cannot grant privileges.
 let accountRole='moderator';const page=load('src/app/admin/announcements/removal-requests/page.tsx',{'react/jsx-runtime':jsx,'@/lib/supabase/guards':{requireAccount:async()=>({state:'ready',profile:{role:accountRole}})},'@/components/community-shared':{CommunityGate:()=>null},'@/components/announcement-removal':{AnnouncementRemovalQueue:()=>null}});
 assert.equal((await page.default()).props.state,'forbidden');accountRole='admin';assert.equal((await page.default()).props.state,undefined);assert.equal(page.metadata.robots.index,false);
 console.log('PASS lifecycle EN/BN: actual controls/dialog constraints, state actions, admin server guards, private intake hashing and consent, cache invalidation, mounted-page revocation and protected request queue.');
})().catch(error=>{console.error(error);process.exit(1);});

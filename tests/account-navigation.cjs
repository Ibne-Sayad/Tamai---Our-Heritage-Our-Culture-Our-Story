const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(path,requires,globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:requires[id],...globals});return exports;}
const {communityTranslations}=load('src/content/community.ts',{});
function mount(locale,role=null){
 const state=[],effects=[],pending=[],listeners={};let cursor=0,effectCursor=0,tree,fail=false,loading=false;
 const auth={user:role?{id:'private-owner-id',email:'private@example.invalid'}:null,profile:role?{id:'private-owner-id',role,full_name:'Member Name',current_address:'PRIVATE ADDRESS',avatar_url:'private-owner-id/avatar.webp'}:null};
 const calls=[];const document={activeElement:null,addEventListener:(name,fn)=>{listeners[name]=fn;},removeEventListener:name=>{delete listeners[name];}};
 function nodes(node){if(!node||typeof node!=='object')return[];if(Array.isArray(node))return node.flatMap(nodes);return[node,...nodes(node.props?.children)];}
 const react={
  useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value;}];},
  useRef(initial){const i=cursor++;if(!(i in state))state[i]={current:initial};return state[i];},useId:()=> 'account-test',
  useEffect(fn,deps){const i=effectCursor++;if(!effects[i]||deps.some((d,j)=>d!==effects[i].deps[j])){effects[i]?.cleanup?.();effects[i]={deps};pending.push(()=>{effects[i].cleanup=fn();});}}
 };
 const jsx=(type,props)=>({type,props});
 const {AccountNavigation}=load('src/components/account-navigation.tsx',{'./admin-badge':{AdminBadge:()=>null},'@/content/community-feature':load('src/content/community-feature.ts',{}),
  react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{default:'a'},
  'next/navigation':{usePathname:()=>'/community',useRouter:()=>({replace:path=>calls.push(path),refresh:()=>calls.push('router.refresh')})},
  './language-provider':{useLanguage:()=>({copy:{community:communityTranslations[locale]},locale})},
  './auth-provider':{useAuth:()=>({...auth,loading,refresh:async()=>calls.push('auth.refresh')})},
  '@/types/community':{isReviewer:r=>r==='admin'||r==='moderator'},
  '@/lib/supabase/client':{browserSupabase:()=>({auth:{signOut:async()=>{calls.push('signOut');return{error:fail?new Error('offline'):null};}}})}
 },{document});
 function render(){
  cursor=0;effectCursor=0;tree=AccountNavigation({onNavigate:()=>calls.push('navigate')});
  for(const node of nodes(tree)){node.dom={focus:()=>{document.activeElement=node.dom;},contains:target=>nodes(node).some(n=>n.dom===target),querySelectorAll:()=>nodes(node).filter(n=>n.type==='a'||(n.type==='button'&&!n.props.disabled)).map(n=>n.dom)};}
  for(const node of nodes(tree))if(node.props?.ref)node.props.ref.current=node.dom;
  while(pending.length)pending.shift()();return tree;
 }
 const find=fn=>nodes(tree).find(fn),trigger=()=>find(n=>n.props?.className==='utility-trigger'),panel=()=>find(n=>n.props?.className==='utility-popover'),root=()=>find(n=>n.props?.className==='utility-account');
 const links=()=>nodes(panel()).filter(n=>n.type==='a');
 function key(key,target=trigger().dom){const event={key,target,preventDefault(){},stopPropagation(){}};root().props.onKeyDown(event);render();}
 render();
 return{render,find,trigger,panel,links,key,calls,document,listeners,root,fail:()=>{fail=true;},setLoading:()=>{loading=true;},text:()=>{function text(n){if(typeof n==='string')return n;if(Array.isArray(n))return n.map(text).join(' ');return n&&typeof n==='object'?text(n.props?.children):'';}return text(tree);}};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale];
  for(const role of [null,'user','moderator','admin']){
   const app=mount(locale,role);assert.equal(app.trigger().props['aria-expanded'],false);assert.equal(app.panel().props.hidden,true);
   app.trigger().props.onClick();app.render();assert.equal(app.trigger().props['aria-expanded'],true);assert.equal(app.trigger().props['aria-controls'],app.panel().props.id);
   assert(app.links().some(n=>n.props.href===(role?'/dashboard':'/auth/sign-in')));
   if(role){assert(app.text().includes('Member Name'));assert(app.text().includes(t.myProfile));assert(app.text().includes(t.myContributions));}
   else assert(app.text().includes(t.joinCommunity));
   assert.equal(app.links().some(n=>n.props.href==='/admin'),role==='admin'||role==='moderator');
   for(const secret of ['private@example.invalid','PRIVATE ADDRESS','private-owner-id'])assert(!app.text().includes(secret));
   const returnFocus=app.trigger().dom;app.key('Escape');assert.equal(app.panel().props.hidden,true);assert.equal(app.document.activeElement,returnFocus);
   app.key('ArrowDown');assert.equal(app.panel().props.hidden,false);
   assert.equal(app.document.activeElement,app.links()[0].dom,'ArrowDown opens and focuses the first item');
   const nextFocus=app.links()[1].dom;app.key('ArrowDown',app.links()[0].dom);assert.equal(app.document.activeElement,nextFocus);
   const firstFocus=app.links()[0].dom;app.key('Home',app.links()[1].dom);assert.equal(app.document.activeElement,firstFocus);
   app.listeners.pointerdown({target:app.trigger().dom});app.render();assert.equal(app.panel().props.hidden,false,'Inside interaction keeps the menu open');
   app.listeners.pointerdown({target:{}});app.render();assert.equal(app.panel().props.hidden,true,'Outside click closes');
   app.trigger().props.onClick();app.render();app.links()[0].props.onClick();app.render();assert.equal(app.panel().props.hidden,true);assert(app.calls.includes('navigate'));
   app.trigger().props.onClick();app.render();app.root().props.onBlur({currentTarget:app.root().dom,relatedTarget:{}});app.render();assert.equal(app.panel().props.hidden,true,'Tab/focus leaving closes');
  }
  const signout=mount(locale,'user');signout.trigger().props.onClick();signout.render();
  await signout.find(n=>n.props?.className==='utility-signout').props.onClick();signout.render();
  assert.deepEqual(signout.calls,['signOut','auth.refresh','navigate','/auth/sign-in','router.refresh']);
  const failure=mount(locale,'user');failure.fail();failure.trigger().props.onClick();failure.render();
  await failure.find(n=>n.props?.className==='utility-signout').props.onClick();failure.render();
  assert(failure.find(n=>n.props?.role==='alert'));assert(!failure.calls.includes('/auth/sign-in'));
  const loading=mount(locale);loading.setLoading();loading.render();assert.equal(loading.trigger().props.disabled,true);
 }
 console.log('PASS: EN/BN signed-out/member/staff controls, private-field exclusion, disclosure ARIA, arrow/Escape/outside/link dismissal, loading and sign-out success/failure (mocked auth/DOM).');
})().catch(error=>{console.error(error);process.exit(1);});

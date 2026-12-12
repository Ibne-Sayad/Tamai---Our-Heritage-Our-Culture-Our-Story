const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');const jsx=require('react/jsx-runtime');
function load(path,requires={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>requires[id],...globals});return exports;}
const lang=load('src/lib/language.ts');
function environment(cookie='',saved=null,{blockedCookie=false,blockedStorage=false,blockedCookieRead=false,initialLocale='bn'}={}){
 const rules=[];let currentCookie=cookie,stored=saved;const writes=[];const document={documentElement:{lang:initialLocale},getElementById:id=>{assert.equal(id,lang.languageGuardId);return {sheet:{cssRules:rules,insertRule:rule=>rules.push(rule),deleteRule:i=>rules.splice(i,1)}};}};
 Object.defineProperty(document,'cookie',{get:()=>{if(blockedCookieRead)throw Error('Cookie read blocked');return currentCookie;},set:value=>{if(blockedCookie)throw Error('Cookies blocked');writes.push(value);currentCookie='tamai-language='+value.split(';')[0].split('=')[1];}});
 const localStorage={getItem:key=>{assert.equal(key,lang.languageKey);if(blockedStorage)throw Error('Storage blocked');return stored;},setItem:(key,value)=>{if(blockedStorage)throw Error('Storage blocked');assert.equal(key,lang.languageKey);stored=value;}};
 return {document,localStorage,location:{protocol:'https:'},rules,writes,cookie:()=>currentCookie,saved:()=>stored};
}
function mount(env,initialLocale='bn'){
 const states=[],refs=[],deps=[];let cursor=0,refCursor=0,effectCursor=0,tree,changed=false;const effects=[];
 const hooks={createContext:value=>({Provider:'language-provider',value}),useContext:context=>context.value,useState:initial=>{const i=cursor++;if(!(i in states))states[i]=initial;return [states[i],value=>{if(states[i]!==value)changed=true;states[i]=value;}];},useRef:initial=>refs[refCursor++]??(refs[refCursor-1]={current:initial}),useLayoutEffect:(fn,next)=>{const i=effectCursor++;if(!deps[i]||next.some((v,j)=>v!==deps[i][j])){deps[i]=next;effects.push(fn);}}};
 const mod=load('src/components/language-provider.tsx',{'react':hooks,'react/jsx-runtime':jsx,'@/content/translations':{translations:{en:{marker:'en'},bn:{marker:'bn'}}},'@/lib/language':lang},env);
 function render(){cursor=0;refCursor=0;effectCursor=0;tree=mod.LanguageProvider({initialLocale,children:null});return tree.props.value;}
 function flush(strict=false){let count=0;do{changed=false;while(effects.length){const fn=effects.shift();fn();if(strict)fn();}if(changed)render();if(count++>5)throw Error('Language effect loop');}while(changed||effects.length);return tree.props.value;}
 return {render,flush,current:()=>tree.props.value,defaults:()=>mod.useLanguage()};
}
(async()=>{
 for(const val of ['bn','en'])assert.equal(lang.savedLocale(val),val);for(const val of ['',null,'fr','en<script>'])assert.equal(lang.savedLocale(val),undefined);
 for(const test of [
  {cookie:'',saved:null,initial:'bn',expected:'bn',guard:false},
  {cookie:'other=x; tamai-language=en',saved:'bn',initial:'en',expected:'en',guard:false},
  {cookie:'other=x; tamai-language=bn',saved:'en',initial:'bn',expected:'bn',guard:false},
  {cookie:'',saved:'en',initial:'bn',expected:'en',guard:true},
  {cookie:'',saved:'bn',initial:'bn',expected:'bn',guard:false},
  {cookie:'tamai-language=invalid',saved:'en',initial:'bn',expected:'en',guard:true},
  {cookie:'',saved:'invalid',initial:'bn',expected:'bn',guard:false},
  {cookie:'',saved:'en',initial:'bn',expected:'en',guard:true,blockedCookie:true},
  {cookie:'',saved:'en',initial:'bn',expected:'en',guard:true,blockedCookie:true,blockedCookieRead:true},
  {cookie:'tamai-language=en',saved:null,initial:'en',expected:'en',guard:false,blockedStorage:true},
  {cookie:'',saved:null,initial:'bn',expected:'bn',guard:false,blockedCookie:true,blockedStorage:true}
 ]){
  const env=environment(test.cookie,test.saved,{...test,initialLocale:test.initial});vm.runInNewContext(lang.languageBootstrap,env);assert.equal(env.rules.length>0,test.guard,'Pre-paint guard: '+JSON.stringify(test));
  const app=mount(env,test.initial);assert.equal(app.render().locale,test.initial,'First hydration render matches server');const value=app.flush(true);assert.equal(value.locale,test.expected);assert.equal(value.copy.marker,test.expected);assert.equal(env.document.documentElement.lang,test.expected);assert.equal(env.rules.length,0,'Guard cleared only after desired locale commit');
  for(const locale of ['en','bn']){app.current().setLocale(locale);app.render();app.flush();assert.equal(app.current().locale,locale);assert.equal(env.document.documentElement.lang,locale);if(!test.blockedCookie){assert(env.cookie().includes('='+locale));assert(env.writes.at(-1).includes('SameSite=Lax'));assert(env.writes.at(-1).includes('Secure'));}if(!test.blockedStorage)assert.equal(env.saved(),locale);}
 }
 const provider=()=>null;const auth=()=>null;const Script=()=>null;
 for(const cookie of [undefined,'invalid','bn','en']){
  const layout=load('src/app/layout.tsx',{'@/components/site-structured-data':{SiteStructuredData:()=>null},'react/jsx-runtime':jsx,'next/script':{default:Script},'next/headers':{cookies:async()=>({get:()=>cookie?{value:cookie}:undefined})},'@/lib/language':lang,'@/lib/site':{pageMetadata:()=>({}),siteName:'Tamai'},'next/font/google':{Cormorant_Garamond:()=>({variable:'heading'}),Inter:()=>({variable:'body'}),Hind_Siliguri:()=>({variable:'bn'})},'@/components/auth-provider':{AuthProvider:auth},'@/components/language-provider':{LanguageProvider:provider}}).default;
  const html=await layout({children:null});const expected=cookie==='en'?'en':'bn';assert.equal(html.props.lang,expected);const body=html.props.children.find(n=>n.type==='body');assert.equal(body.props.children.props.initialLocale,expected);assert(!html.props.suppressHydrationWarning,'Do not mask root hydration errors');const head=html.props.children.find(n=>n.type==='head');assert(!head.props.children.some(n=>n.type==='script'),'Never render a raw executable layout script');const bootstrap=head.props.children.find(n=>n.type===Script);assert.equal(bootstrap.props.strategy,'beforeInteractive');assert.equal(bootstrap.props.id,'tamai-language-bootstrap');assert.equal(bootstrap.props.dangerouslySetInnerHTML.__html,lang.languageBootstrap);
 }
 console.log('PASS language: Bangla server/client defaults, valid cookie preference, pre-paint legacy migration, blocked-storage fallback, strict-mode initialization, EN/BN persistence and synchronized HTML lang.');
})().catch(error=>{console.error(error);process.exit(1);});

const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),sharp=require('sharp');
function load(file,deps={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>deps[id],...globals});return exports;}
const {pwaTranslations}=load('src/content/pwa.ts');
function mount(locale,{standalone=false,iosStandalone=false}={}){
 const state=[],refs=[],listeners={},display={matches:standalone,addEventListener:(n,fn)=>listeners.display=fn,removeEventListener:()=>delete listeners.display};let cursor=0,refCursor=0,tree,cleanup,focused=false;
 const react={useId:()=> 'install-help',useRef:init=>{const i=refCursor++;return refs[i]??(refs[i]={current:init});},useState:init=>{const i=cursor++;if(!(i in state))state[i]=init;return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];},useEffect:fn=>{if(!cleanup)cleanup=fn();}};
 const jsx=(type,props)=>({type,props});const {InstallApp}=load('src/components/install-app.tsx',{react,'react/jsx-runtime':{jsx,jsxs:jsx},'@/content/pwa':{pwaTranslations},'./language-provider':{useLanguage:()=>({locale})}},{window:{matchMedia:()=>display,addEventListener:(n,f)=>listeners[n]=f,removeEventListener:n=>delete listeners[n]},navigator:{standalone:iosStandalone}});
 const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
 function render(){cursor=0;refCursor=0;tree=InstallApp();for(const n of nodes(tree))if(n.props?.ref)n.props.ref.current={focus:()=>focused=true};}
 render();render();return{render,listeners,display,nodes:()=>nodes(tree),button:()=>nodes(tree).find(n=>n.type==='button'),help:()=>nodes(tree).find(n=>n.props?.id==='install-help'),tree:()=>tree,unmount:()=>cleanup(),focused:()=>focused};
}
(async()=>{
 const m=load('src/app/manifest.ts').default();assert.equal(m.name,'Tamai Heritage');assert.equal(m.short_name,'Tamai');assert.equal(m.start_url,'/');assert.equal(m.scope,'/');assert.equal(m.display,'standalone');assert.equal(m.id,'/');assert.equal(m.theme_color,'#24483c');assert.equal(m.background_color,'#f8f5ed');assert.equal(m.prefer_related_applications,false);
 for(const icon of [...m.icons,{src:'/pwa/apple-touch-icon-v1.png',sizes:'180x180'}]){const data=await sharp('public'+icon.src).metadata();const size=Number(icon.sizes.split('x')[0]);assert.equal(data.width,size);assert.equal(data.height,size);assert.equal(data.format,'png');}
 const mask=m.icons.find(i=>i.purpose==='maskable');assert(mask);const {data,info}=await sharp('public'+mask.src).removeAlpha().raw().toBuffer({resolveWithObject:true});for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*info.channels;if(data[i]!==248||data[i+1]!==245||data[i+2]!==237)assert(Math.hypot(x-255.5,y-255.5)<=512*.4,'Maskable artwork stays inside safe circle');}
 for(const locale of ['en','bn']){
  const app=mount(locale),t=pwaTranslations[locale];assert.equal(app.button().props.children,t.install);assert.equal(app.button().props['aria-controls'],'install-help');assert.equal(app.help().props.hidden,true,'No unsolicited instructions');
  await app.button().props.onClick();app.render();assert.equal(app.help().props.hidden,false);assert(app.nodes().some(n=>n.type==='p'&&n.props.children===t.ios));assert(t.ios.includes('Safari')&&t.ios.includes('Add to Home Screen'));
  app.tree().props.onKeyDown({key:'Escape',currentTarget:{querySelector:()=>({focus(){}})}});app.render();assert.equal(app.help().props.hidden,true);
  await app.button().props.onClick();app.render();app.nodes().filter(n=>n.type==='button')[1].props.onClick();app.render();assert(app.focused());assert.equal(app.help().props.hidden,true);
  let prompted=0,prevented=false;app.listeners.beforeinstallprompt({preventDefault:()=>prevented=true,prompt:async()=>prompted++,userChoice:Promise.resolve({outcome:'dismissed'})});app.render();await app.button().props.onClick();await new Promise(r=>setImmediate(r));app.render();assert(prevented);assert.equal(prompted,1);assert.equal(app.button().props.disabled,false);await app.button().props.onClick();app.render();assert.equal(app.help().props.hidden,false,'One-use prompt consumed; fallback remains available');
  app.listeners.beforeinstallprompt({preventDefault(){},prompt:async()=>{throw Error('Unavailable');},userChoice:Promise.resolve({outcome:'dismissed'})});app.render();await app.button().props.onClick();await new Promise(r=>setImmediate(r));app.render();assert.equal(app.help().props.hidden,false,'Failures provide instructions');
  app.listeners.appinstalled();app.render();assert.equal(app.tree(),null);app.unmount();assert.equal(Object.keys(app.listeners).length,0);
  assert.equal(mount(locale,{standalone:true}).tree(),null);assert.equal(mount(locale,{iosStandalone:true}).tree(),null);
  const changed=mount(locale);changed.display.matches=true;changed.listeners.display();changed.render();assert.equal(changed.tree(),null);
 }
 const component=fs.readFileSync('src/components/install-app.tsx','utf8');assert(!/serviceWorker\.register|caches\.|localStorage|fetch\(|supabase|Notification\./.test(component));assert(!fs.existsSync('public/sw.js'));assert(!fs.existsSync('public/service-worker.js'));
 const layout=fs.readFileSync('src/app/layout.tsx','utf8');assert(layout.includes('appleWebApp:{capable:true'));assert(layout.includes('apple-touch-icon-v1.png'));assert(layout.includes('themeColor:"#24483c"'));assert(fs.readFileSync('src/components/site-shell.tsx','utf8').includes('<PolicyLinks/><InstallApp/>'));
 console.log('PASS PWA: manifest, 4 PNG dimensions, maskable safe area, EN/BN instructions, native prompt/dismissal/failure, standalone detection, cleanup, focus and no added caching/auth changes.');
})().catch(error=>{console.error(error);process.exit(1);});

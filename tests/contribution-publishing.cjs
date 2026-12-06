const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(path,requires={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>requires[id]});return exports;}
const domain=load('src/types/community.ts'),{communityTranslations}=load('src/content/community.ts');
function mount(locale,status='under_review',own=false,forbidden=false){
 const state=[],calls=[];let cursor=0,tree;
 const initial={id:'review-id',user_id:'owner-id',title:'Review fixture',status,contribution_type:'history',description:'Source story'};
 const react={useState(value){const i=cursor++;if(!(i in state))state[i]=value;return[state[i],next=>{state[i]=next;}];}};
 const jsx=(type,props)=>({type,props});
 const {ReviewPanel}=load('src/components/review-panel.tsx',{
  react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{default:'a'},'next/navigation':{useRouter:()=>({refresh:()=>calls.push('refresh')})},
  './icon':{SymbolIcon:'svg'},'@/types/community':domain,'./community-shared':{},'./language-provider':{useLanguage:()=>({copy:{community:communityTranslations[locale],public:{contribution:{types:['History']}}}})},
  '@/lib/supabase/client':{browserSupabase:()=>({rpc:(name,args)=>({single:async()=>{
   calls.push({name,args});return forbidden?{error:{message:'forbidden'}}:{data:{...initial,status:args.p_status},error:null};
  }})})}
 });
 function render(){cursor=0;tree=ReviewPanel({initial,media:[],contributor:'Fixture author',events:[{id:1,from_status:'submitted',to_status:'under_review',notes:'Original history'}],reviewerId:own?'owner-id':'reviewer-id'});}
 function nodes(n){if(!n||typeof n!=='object')return[];if(Array.isArray(n))return n.flatMap(nodes);return[n,...nodes(n.props?.children)];}
 const find=fn=>nodes(tree).find(fn),options=()=>nodes(tree).filter(n=>n.type==='option').map(n=>n.props.value);
 async function submit(){await find(n=>n.type==='form').props.onSubmit({preventDefault(){}});render();}
 render();return{find,options,submit,calls,render};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale],app=mount(locale);
  assert.equal(app.find(n=>n.type==='select').props.value,'approved');assert(!app.options().includes('published'),'Approval cannot be skipped');
  assert(app.find(n=>n.props?.children===t.approveBeforePublish));assert(app.find(n=>n.type==='button'&&n.props.children===t.approveForPublishing));
  await app.submit();assert.equal(app.calls[0].args.p_status,'approved');
  assert.equal(app.find(n=>n.type==='select').props.value,'published');assert(app.options().includes('published'));
  assert(app.find(n=>n.type==='button'&&n.props.children===t.publishToArchive));assert(app.find(n=>n.props?.children===t.readyToPublish));
  await app.submit();assert.equal(app.calls[2].args.p_status,'published');
  assert(app.find(n=>n.props?.className==='community-status'&&n.props.children===t.statuses.published));
  assert(app.find(n=>n.type==='a'&&n.props.href==='/archive'));assert(!app.find(n=>n.type==='form'),'Published is terminal');
  assert(app.find(n=>n.type==='p'&&n.props.children==='Original history'),'Existing history retained');
  const reopened=mount(locale,'approved');assert.equal(reopened.find(n=>n.type==='select').props.value,'published');
  const owner=mount(locale,'approved',true);assert(!owner.find(n=>n.type==='form'));assert(owner.find(n=>n.props?.children===t.noSelfReview));
  const denied=mount(locale,'approved',false,true);await denied.submit();assert(denied.find(n=>n.props?.className==='community-status'&&n.props.children===t.statuses.approved));assert(!denied.find(n=>n.type==='a'&&n.props.href==='/archive'));
 }
 assert.deepEqual(Array.from(domain.reviewTransitions('published')),[]);
 console.log('PASS: EN/BN explicit approve-then-publish actions, correct RPC order, reopened approval, final Published/archive link, history retention and forbidden/self-review handling (mocked UI transport).');
})().catch(error=>{console.error(error);process.exit(1);});

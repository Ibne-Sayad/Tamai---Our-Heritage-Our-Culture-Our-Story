// Component fixtures exercise interactions without a browser or hosted database.
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(path,requires){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:requires[id],Intl});return exports;}
const translations=load('src/content/community.ts',{}).communityTranslations;
function nodes(tree){if(!tree||typeof tree!=='object')return [];if(Array.isArray(tree))return tree.flatMap(nodes);return [tree,...nodes(tree.props?.children)];}
(async()=>{
 for(const locale of ['en','bn']){
  const t=translations[locale],state=[],deps=[],cleanups=[],pending=[];let cursor=0,effectCursor=0,tree;
  const calls=[],requests=[],badgeCalls=[];
  const badge=load('src/components/admin-badge.tsx',{'react/jsx-runtime':jsx,'./language-provider':{useLanguage:()=>({locale})},'@/content/community-feature':load('src/content/community-feature.ts',{})});
  const client={from:table=>{assert.equal(table,'paras','Never fetch member tables');return {select:()=>({eq:()=>({order:async()=>({data:[],error:null})})})};},rpc:(name,args)=>{if(name==='public_member_role_badges'){badgeCalls.push(args.p_member_keys);return Promise.resolve({data:[{member_key:'0'.repeat(32),badge:'super_admin'},{member_key:'1'.padStart(32,'0'),badge:'invalid'},{member_key:'f'.repeat(32),badge:'super_admin'}],error:null});}assert.equal(name,'community_directory');calls.push(args);return new Promise((resolve,reject)=>requests.push({resolve,reject}));}};
  const hooks={useState:initial=>{const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],value=>state[i]=typeof value==='function'?value(state[i]):value];},useEffect:(fn,next)=>{const i=effectCursor++;if(!deps[i]||next.some((v,j)=>v!==deps[i][j])){deps[i]=next;pending.push(()=>{cleanups[i]?.();cleanups[i]=fn();});}}};
  const shared={CommunityPage:({children})=>jsx.jsx('main',{children}),Pagination:()=>null,PublicAvatar:({fallback})=>fallback};
  const Component=load('src/components/community-directory.tsx',{'./admin-badge':badge,'@/lib/member-badges':load('src/lib/member-badges.ts',{}),'react':hooks,'react/jsx-runtime':jsx,'next/link':{default:({children,prefetch,...props})=>jsx.jsx('a',{...props,children})},'@/lib/member-initials':load('src/lib/member-initials.ts',{}),'@/lib/supabase/client':{browserSupabase:()=>client},'@/types/community':{relationships:['born','family','lived','current','connected']},'@/lib/paras':{sortedParas:p=>p},'./language-provider':{useLanguage:()=>({copy:{community:t},locale})},'./community-shared':shared}).CommunityDirectory;
  function render(){cursor=0;effectCursor=0;tree=Component();while(pending.length)pending.shift()();return nodes(tree);}
  async function settle(){await new Promise(resolve=>setImmediate(resolve));return render();}
  let all=render();assert(all.some(n=>n.props?.role==='status'&&n.props.children===t.loading));
  const member=i=>({member_key:String(i).padStart(32,'0'),role:'admin',badge:'super_admin',full_name:locale==='bn'?'\u09b0\u09b9\u09bf\u09ae \u0986\u09b2\u09c0':'Fixture Member '+i,avatar_url:null,para:'Fixture Para',para_bn:'\u09aa\u09be\u09dc\u09be',school:'Fixture School',current_city:'Fixture City',current_country:'Fixture Country',relationship_to_tamai:'born',join_year:2026});
  requests.shift().resolve({data:Array.from({length:13},(_,i)=>member(i)),error:null});all=await settle();
  assert.equal(all.filter(n=>n.type==='article').length,12);assert.equal(all.filter(n=>n.props?.className==='directory-profile-link').length,12);assert(all.find(n=>n.type===shared.Pagination).props.hasNext);
  assert.equal(all.filter(n=>n.props?.className==='directory-initials').length,12,'Initials appear without avatar');
  assert.equal(badgeCalls[0].length,12,'Do not look up the pagination sentinel');
  const articles=all.filter(n=>n.type==='article');
  articles.forEach((article,i)=>assert.equal((renderToStaticMarkup(article).match(/class="community-admin-badge"/g)||[]).length,i===0?1:0,'Only the verified RPC boolean grants a badge'));
  const html=renderToStaticMarkup(tree);assert(html.includes(t.currentLocation));assert(!html.includes('undefined'));assert(!html.includes('PRIVATE'));
  const toggle=all.find(n=>n.props?.['aria-controls']==='member-filter-options');assert.equal(toggle.props['aria-expanded'],false);toggle.props.onClick();all=render();assert.equal(all.find(n=>n.props?.id==='member-filter-options').props.hidden,false);
  for(const [field,value] of [['school','Fixture'],['city','City'],['country','Country']]){
   const label=t[field==='school'?'schoolFilter':field==='city'?'cityFilter':'countryFilter'];
   const wrapper=all.find(n=>n.type==='label'&&n.props.children[0]===label);
   wrapper.props.children[1].props.onChange({target:{value}});all=render();
  }
  all.find(n=>n.props?.type==='search').props.onChange({target:{value:'Fixture'}});all=render();
  all.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});render();
  assert.equal(calls.at(-1).p_page,0);assert.equal(calls.at(-1).p_city,'City');assert.equal(calls.at(-1).p_school,'Fixture');assert.equal(calls.at(-1).p_country,'Country');assert.equal(calls.at(-1).p_search,'Fixture');
  requests.shift().resolve({data:Array.from({length:13},(_,i)=>member(i)),error:null});all=await settle();
  all.find(n=>n.type===shared.Pagination).props.onChange(1);render();assert.equal(calls.at(-1).p_page,1);
  requests.shift().reject(Error('private transport error'));all=await settle();assert(all.some(n=>n.props?.role==='alert'));assert(!renderToStaticMarkup(tree).includes('private transport error'));
  all.find(n=>n.type==='button'&&n.props.children===t.refresh).props.onClick();render();requests.shift().resolve({data:[],error:null});all=await settle();assert(all.some(n=>n.props?.children===t.noMembers));
  all.find(n=>n.type==='button'&&n.props.children===t.clearFilters).props.onClick();render();assert.equal(calls.at(-1).p_page,0);assert.equal(calls.at(-1).p_city,'');
  // An old request cannot overwrite results after a new filter submission.
  const obsolete=requests.shift();all=render();all.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});render();
  requests.shift().resolve({data:[member(99)],error:null});await settle();obsolete.resolve({data:Array.from({length:13},(_,i)=>member(i)),error:null});all=await settle();assert.equal(all.filter(n=>n.type==='article').length,1);
  cleanups.forEach(fn=>fn?.());
 }
 console.log('PASS directory EN/BN fixtures: bounded cards, initials, filter controls, server parameters, page reset, transport error/retry, empty state and stale response isolation. Browser layout remains a separate check.');
})().catch(error=>{console.error(error);process.exit(1);});

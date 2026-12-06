const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function load(path,requires){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>requires[id],Intl});return exports;}
(async()=>{
 const key='a'.repeat(32),member={member_key:key,full_name:'Test <Member>',avatar_url:null,para:'Test Para',para_bn:'\u09aa\u09be\u09dc\u09be',school:'Test School',current_city:'Test City',current_country:'Test Country',relationship_to_tamai:'born',join_year:2026};
 const content=load('src/content/community.ts',{}).communityTranslations;
 const shared={CommunityPage:({title,children})=>jsx.jsxs('main',{children:[jsx.jsx('h1',{children:title}),children]}),PublicAvatar:({fallback})=>fallback};
 for(const locale of ['en','bn']){
  const t=content[locale];
  const Component=load('src/components/public-member-profile.tsx',{'react/jsx-runtime':jsx,'next/link':{default:({children,prefetch,...props})=>jsx.jsx('a',{...props,children})},'@/lib/member-initials':load('src/lib/member-initials.ts',{}),'@/lib/profile-details':load('src/lib/profile-details.ts',{}),'./language-provider':{useLanguage:()=>({copy:{community:t},locale})},'./community-shared':shared}).PublicMemberProfile;
  const render=props=>renderToStaticMarkup(jsx.jsx(Component,props));
  let html=render({member});assert(html.includes('Test &lt;Member&gt;'));assert(html.includes('href="/community"'));assert(html.includes(t.backToCommunity));assert(html.includes(t.joined));assert(html.includes(new Intl.NumberFormat(locale,{useGrouping:false}).format(2026)));assert(html.includes(locale==='bn'?member.para_bn:member.para));assert(html.includes('directory-initials'));
  html=render({member:{...member,school:'',para:'',para_bn:'',current_city:'',current_country:'',email:'PRIVATE EMAIL',current_address:'PRIVATE ADDRESS',profession:'PRIVATE PROFESSION'}});assert(!html.includes(t.schoolFilter));assert(!html.includes('PRIVATE'));
  for(const state of ['missing','setup','error']){html=render({state});assert(html.includes(state==='missing'?t.profileUnavailable:t[state]));assert(html.includes(t.backToCommunity));assert(!html.includes(member.full_name));}
 }
 let client,calls=0;
 function Profile(){}
 const route=load('src/app/community/[id]/page.tsx',{'react/jsx-runtime':jsx,'next/navigation':{notFound:()=>{throw Error('NOT_FOUND');}},'@/lib/supabase/server':{serverSupabase:async()=>client},'@/components/public-member-profile':{PublicMemberProfile:Profile}});
 assert.equal(route.dynamic,'force-dynamic');assert.equal(route.metadata.robots.index,false);
 const get=id=>route.default({params:Promise.resolve({id})});
 for(const id of ['bad','a'.repeat(31),'A'.repeat(32),'11111111-1111-4111-8111-111111111111',"' OR true --"]){await assert.rejects(()=>get(id),/NOT_FOUND/);}
 assert.equal((await get(key)).props.state,'setup');
 let result={data:member,error:null};
 client={rpc:(name,args)=>{calls++;assert.equal(name,'public_member_profile_details');assert.equal(args.p_member_key,key);return {maybeSingle:async()=>result};}};
 const page=await get(key);assert.equal(page.type,Profile);assert.equal(page.props.member,member);assert.equal(calls,1);
 result={data:null,error:null};await assert.rejects(()=>get(key),/NOT_FOUND/);
 result={data:member,error:{message:'PRIVATE DATABASE DETAILS'}};assert.equal((await get(key)).props.state,'error');assert.equal((await get(key)).props.member,undefined);
 client={rpc:()=>{throw Error('PRIVATE TRANSPORT DETAILS');}};assert.equal((await get(key)).props.state,'error');
 const missing=load('src/app/community/[id]/not-found.tsx',{'react/jsx-runtime':jsx,'@/components/public-member-profile':{PublicMemberProfile:Profile}}).default();assert.equal(missing.props.state,'missing');
 console.log('PASS public profile route and EN/BN fixtures: valid/invalid opaque IDs, 404 privacy, setup/error states, server-only lookup, dynamic rendering, escaped names, initials, optional fields and back links.');
})().catch(error=>{console.error(error);process.exit(1);});

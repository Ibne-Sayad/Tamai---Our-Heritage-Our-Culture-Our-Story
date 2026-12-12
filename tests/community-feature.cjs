const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:id in deps?deps[id]:require(id),Intl});return exports;}
(async()=>{
 const feature=load('src/content/community-feature.ts').communityFeatureTranslations,community=load('src/content/community.ts').communityTranslations,initials=load('src/lib/member-initials.ts');
 const members=Array.from({length:6},(_,i)=>({member_key:String(i).repeat(32),full_name:'Admin <fixture> '+i,para:'Test Para',para_bn:'পরীক্ষার পাড়া',avatar_url:null,is_admin:i===0,role:'admin',email:'PRIVATE EMAIL',current_address:'PRIVATE ADDRESS'}));
 for(const locale of ['en','bn']){
  let user=null,loading=false;
  const language={useLanguage:()=>({locale,copy:{community:community[locale]}})};
  const badge=load('src/components/admin-badge.tsx',{'react/jsx-runtime':jsx,'./language-provider':language,'@/content/community-feature':{communityFeatureTranslations:feature}});
  const html=props=>renderToStaticMarkup(jsx.jsx(badge.AdminBadge,props));
  assert(html({verified:true}).includes(feature[locale].admin));assert(html({verified:true}).includes(feature[locale].verifiedAdmin));
  for(const verified of [false,undefined,'true','admin',1])assert.equal(html({verified}),'');
  const deps={'react/jsx-runtime':jsx,'react':React,'next/link':{default:({children,prefetch,...props})=>jsx.jsx('a',{...props,children})},'./language-provider':language,'./auth-provider':{useAuth:()=>({user,loading,profile:null})},'./community-shared':{PublicAvatar:({fallback})=>fallback},'./admin-badge':badge,'@/lib/member-initials':initials,'@/content/community-feature':{communityFeatureTranslations:feature}};
  const {FeaturedCommunity}=load('src/components/featured-community.tsx',deps),render=result=>renderToStaticMarkup(jsx.jsx(FeaturedCommunity,{result}));
  let output=render({state:'ready',members});if(process.argv.includes('--fixtures')){fs.mkdirSync('.qa',{recursive:true});fs.writeFileSync('.qa/community-feature-'+locale+'.html',output);}
  assert.equal((output.match(/<article/g)||[]).length,4);assert.equal((output.match(/class="community-admin-badge"/g)||[]).length,1);assert(output.includes('Admin &lt;fixture&gt;'));assert(!output.includes('PRIVATE'));assert(output.includes(feature[locale].heading));assert(output.includes('href="/auth/sign-up"'));for(const m of members.slice(0,4))assert(output.includes('href="/community/'+m.member_key+'"'));
  assert(render({state:'ready',members:[]}).includes(feature[locale].empty));for(const state of ['error','setup'])assert(render({state,members:[]}).includes(community[locale][state]));
  user={id:'trusted-owner'};assert(!render({state:'ready',members}).includes('href="/auth/sign-up"'));assert(render({state:'ready',members}).includes('href="/community"'));
  for(const role of ['user','moderator','admin']){
   let profile={id:user.id,role,full_name:'Admin',current_address:'PRIVATE ADDRESS'};
   const Account=load('src/components/account-navigation.tsx',{...deps,'next/navigation':{useRouter:()=>({}),usePathname:()=>'/community'},'./auth-provider':{useAuth:()=>({user,profile,loading:false,refresh:async()=>{}})},'@/types/community':{isReviewer:r=>r==='admin'||r==='moderator'},'@/lib/supabase/client':{browserSupabase:()=>null}}).AccountNavigation;
   output=renderToStaticMarkup(jsx.jsx(Account,{}));assert.equal(output.includes('class="community-admin-badge"'),role==='admin');assert(!output.includes('PRIVATE'));
   if(role==='admin'){profile.id='wrong-owner';assert(!renderToStaticMarkup(jsx.jsx(Account,{})).includes('class="community-admin-badge"'));}
  }
 }
 const {publicAdminKeys}=load('src/lib/member-badges.ts');let calls=0;
 const client={rpc:async(name,args)=>{calls++;assert.equal(name,'public_member_badges');assert(args.p_member_keys.length<=13);return {data:[{member_key:members[0].member_key,is_admin:true},{member_key:members[1].member_key,is_admin:'true'},{member_key:'f'.repeat(32),is_admin:true}],error:null};}};
 const keys=await publicAdminKeys(client,members.slice(0,4).map(m=>m.member_key));assert.deepEqual([...keys],[members[0].member_key]);await publicAdminKeys(client,Array.from({length:20},(_,i)=>i.toString(16).padStart(32,'0')));assert.equal((await publicAdminKeys(client,['invalid'])).size,0);assert.equal(calls,2);assert.equal((await publicAdminKeys({rpc:async()=>{throw Error('PRIVATE ERROR');}},[members[0].member_key])).size,0);
 let result={data:members,error:null},configured=true;
 const server=load('src/lib/featured-community.ts',{'./member-badges':load('src/lib/member-badges.ts'),'react':{cache:fn=>fn},'./supabase/server':{serverSupabase:async()=>configured?{rpc:async name=>{if(name==='public_member_role_badges')return{data:[{member_key:members[0].member_key,badge:'super_admin'}],error:null};assert.equal(name,'featured_community_members');return result;}}:null}});
 assert.equal((await server.featuredCommunity()).members.length,4);result={data:null,error:{message:'PRIVATE ERROR'}};assert.equal((await server.featuredCommunity()).state,'error');configured=false;assert.equal((await server.featuredCommunity()).state,'setup');
 const home=fs.readFileSync('src/components/home.tsx','utf8');assert(home.indexOf('<AnnouncementFeed compact/>')<home.indexOf('<FeaturedCommunity result={community}/>'));assert(home.indexOf('<FeaturedCommunity result={community}/>')<home.indexOf('aria-labelledby="about-title"'));
 console.log('PASS community promotion EN/BN: strict verified badges, account DB-role/owner checks, bounded cards and lookups, escaped text, private-field exclusion, real profile links, signed-in/out actions, empty/error/setup states and unchanged homepage section order.');
})().catch(error=>{console.error(error);process.exit(1);});

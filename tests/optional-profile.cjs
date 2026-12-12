const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function load(path,requires){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:id==='./policy-links'?{PolicyLinks:()=>null}:requires[id],Intl,URL,Error});return exports;}
function nodes(tree){if(!tree||typeof tree!=='object')return [];if(Array.isArray(tree))return tree.flatMap(nodes);return [tree,...nodes(tree.props?.children)];}
const details=load('src/lib/profile-details.ts',{}),translations=load('src/content/community.ts',{}).communityTranslations;
(async()=>{
 for(const value of ['javascript:alert(1)','data:text/html,test','//evil.test','https://user:pass@example.org','https://example.org\\@evil.test','https://example.org/ bad','ftp://example.org'])assert.equal(details.safeProfileUrl(value),null);
 assert.equal(details.safeProfileUrl('https://facebook.com.evil.test/a','facebook_url'),null);
 assert.equal(details.safeProfileUrl('https://www.facebook.com/example','facebook_url'),'https://www.facebook.com/example');
 assert.equal(details.safeProfileUrl('https://www.linkedin.com/in/example','linkedin_url'),'https://www.linkedin.com/in/example');
 assert.equal(details.safeProfileUrl('https://example.org'), 'https://example.org/');
 assert.throws(()=>details.validatedProfileInfo({biography:'x'.repeat(501)}),/optional_profile/);
 assert.throws(()=>details.validatedProfileInfo({birth_year:new Date().getFullYear()+1}),/optional_profile/);
 assert.throws(()=>details.validatedProfileInfo({birth_year:1988.5}),/optional_profile/);
 assert.equal(details.validatedProfileInfo({biography:'x'.repeat(500)}).biography.length,500);
 for(const locale of ['en','bn']){
  const t=translations[locale],state=[];let cursor=0,tree,refreshes=0,rpcCalls=0,saved;
  const initial={id:'11111111-1111-4111-8111-111111111111',full_name:'Initial member',relationship_to_tamai:'born',para:'other',para_other:'',profession:'Private profession',current_address:'PRIVATE ADDRESS',school:'Initial School',current_city:'City',current_country:'Country',avatar_url:null,public_profile:true,role:'user',optional_info:{},public_fields:[]};
  const hooks={useState:value=>{const i=cursor++;if(!(i in state))state[i]=value;return [state[i],value=>state[i]=typeof value==='function'?value(state[i]):value];},useEffect:()=>{}};
  const client={rpc:(name,args)=>{assert.equal(name,'save_profile');rpcCalls++;saved=args.p_data;return {single:async()=>({data:{...initial,...saved},error:null})};}};
  const shared={CommunityPage:({title,children})=>jsx.jsxs('main',{children:[jsx.jsx('h1',{children:title}),children]}),PrivateMedia:()=>null};
  const SchoolSelect=load('src/components/school-select.tsx',{react:hooks,'react/jsx-runtime':jsx,'@/content/institutions':load('src/content/institutions.ts',{}),'./language-provider':{useLanguage:()=>({locale,copy:{community:t}})}}).SchoolSelect;
  const Component=load('src/components/profile-form.tsx',{'react':hooks,'react/jsx-runtime':jsx,'next/navigation':{useRouter:()=>({refresh:()=>refreshes++})},'@/lib/profile-details':details,'@/types/community':{relationships:['born','family','lived','current','connected']},'@/lib/supabase/client':{browserSupabase:()=>client},'@/lib/supabase/uploads':{uploadObject:async()=>initial.id+'/new-avatar.webp'},'@/lib/paras':{sortedParas:p=>p},'./language-provider':{useLanguage:()=>({copy:{community:t},locale})},'./auth-provider':{useAuth:()=>({refresh:async()=>{}})},'./school-select':{SchoolSelect},'./avatar-upload':{AvatarUpload:()=>null},'./community-shared':shared}).ProfileForm;
  function render(){cursor=0;tree=Component({initial});return nodes(tree);}
  let all=render();const sections=all.filter(n=>n.type==='details');assert.equal(sections.length,3);assert.equal(sections[0].props.open,true);
  for(const heading of [t.basicInformation,t.aboutMe,t.socialPrivacy])assert(all.some(n=>n.type==='summary'&&n.props.children===heading));
  assert.equal(all.filter(n=>n.props?.className==='profile-optional-field').length,9);
  assert(all.filter(n=>n.props?.className==='profile-optional-field').every(n=>!n.props.children[1].props.children[0].props.checked),'No optional sharing defaults');
  assert(renderToStaticMarkup(tree).includes(t.birthYearPrivacy));
  const setField=(field,value)=>{const label=all.find(n=>n.type==='label'&&n.props.children[0]===t.profileFields[field]);label.props.children[1].props.onChange({target:{value}});all=render();};
  setField('biography','Biography <script>alert(1)</script>');setField('university','University');setField('website_url','https://example.org');
  all.find(n=>n.props?.type==='number').props.onChange({target:{value:'1988'}});all=render();
  const biography=all.find(n=>n.props?.className==='profile-optional-field'&&n.props.children[0].props.children[0]===t.profileFields.biography);
  biography.props.children[1].props.children[0].props.onChange({target:{checked:true}});all=render();
  all.find(n=>n.type==='input'&&n.props.value==='Initial member').props.onChange({target:{value:'Edited member'}});all=render();
  all.find(n=>n.type===SchoolSelect&&n.props.value==='Initial School').props.onChange('Edited School');all=render();
  all.find(n=>n.type==='select'&&n.props.value==='born').props.onChange({target:{value:'lived'}});all=render();
  await all.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});all=render();
  assert.equal(saved.full_name,'Edited member');assert.equal(saved.school,'Edited School');assert.equal(saved.relationship_to_tamai,'lived');assert.equal(saved.current_address,'PRIVATE ADDRESS');assert.equal(saved.optional_info.birth_year,1988);assert.equal(saved.optional_info.website_url,'https://example.org/');assert.deepEqual(Array.from(saved.public_fields),['biography']);assert.equal(refreshes,1);assert(renderToStaticMarkup(tree).includes(t.profileSaved));
  setField('biography','x'.repeat(501));await all.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});all=render();assert.equal(rpcCalls,1);assert(renderToStaticMarkup(tree).includes(t.invalidOptional));
  setField('biography','Valid');setField('website_url','javascript:alert(1)');await all.find(n=>n.type==='form').props.onSubmit({preventDefault(){}});all=render();assert.equal(rpcCalls,1);assert(renderToStaticMarkup(tree).includes(t.invalidOptional));
  const collapsed={open:false};all.find(n=>n.type==='form').props.onInvalidCapture({target:{closest:()=>collapsed}});assert.equal(collapsed.open,true,'Invalid field section opens for accessible correction');
  const badge=load('src/components/admin-badge.tsx',{'react/jsx-runtime':jsx,'./language-provider':{useLanguage:()=>({locale})},'@/content/community-feature':load('src/content/community-feature.ts',{})});
  const Public=load('src/components/public-member-profile.tsx',{'./admin-badge':badge,'react/jsx-runtime':jsx,'next/link':{default:({children,...props})=>jsx.jsx('a',{...props,children})},'@/lib/profile-details':details,'@/lib/member-initials':load('src/lib/member-initials.ts',{}),'./language-provider':{useLanguage:()=>({copy:{community:t},locale})},'./community-shared':{...shared,PublicAvatar:({fallback})=>fallback}}).PublicMemberProfile;
  const member={member_key:'a'.repeat(32),full_name:'Member',avatar_url:null,para:'Para',para_bn:'Para',school:'School',current_city:'City',current_country:'Country',join_year:2026,optional_info:{biography:'Biography <script>alert(1)</script>',website_url:'https://example.org',facebook_url:'javascript:alert(1)',birth_year:1988,email:'PRIVATE EMAIL'}};
  const html=renderToStaticMarkup(jsx.jsx(Public,{member}));assert(html.includes('Biography &lt;script&gt;'));assert(!html.includes('<script>'));assert(html.includes('href="https://example.org/"'));assert(html.includes('noopener noreferrer nofollow ugc'));assert(!html.includes('javascript:'));assert(!html.includes('1988'));assert(!html.includes('PRIVATE EMAIL'));assert(html.includes(t.profileFields.biography));assert(!html.includes('class="community-admin-badge"'));assert(renderToStaticMarkup(jsx.jsx(Public,{member,isAdmin:true})).includes('class="community-admin-badge"'));
 }
 console.log('PASS optional profile EN/BN fixtures: native accessible sections, optional defaults, existing edits, birth-year privacy, per-field controls, URL/text/year validation and escaped public text/safe external links.');
})().catch(error=>{console.error(error);process.exit(1);});

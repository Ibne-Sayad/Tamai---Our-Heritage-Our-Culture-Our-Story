const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 (select jsonb_agg(jsonb_build_object('name',oid::regprocedure::text,'owner',proowner,'acl',proacl)) from pg_proc where oid in ('public.save_profile(jsonb)'::regprocedure,'private.handle_new_user()'::regprocedure)) as function_security,
 pg_get_functiondef('public.public_member_profile(text)'::regprocedure) as legacy_detail,
 pg_get_functiondef('public.community_directory(text,text,text,text,text,integer,text)'::regprocedure) as directory,
 pg_get_functiondef('private.handle_new_user()'::regprocedure) as signup`)).rows);
 const before=await snapshot(),sql=fs.readFileSync('supabase/migrations/202612060007_optional_profile_information.sql','utf8');
 const baseline=(await db.query("select pg_get_functiondef('public.save_profile(jsonb)'::regprocedure) as body")).rows[0].body;
 await db.exec(baseline.replace('if auth.uid() is null','if auth.uid() is null or false'));
 await assert.rejects(()=>db.exec(sql),/Unverified save_profile/);await db.exec('rollback;');await db.exec(baseline);
 await db.exec(sql);
 const security=(await db.query("select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid='public.public_member_profile_details(text)'::regprocedure")).rows[0];
 assert.equal(security.owner,'postgres');assert.equal(security.prosecdef,true);assert(security.proconfig.includes('search_path=""'));
 assert.equal((await db.query("select count(*)::int as n from pg_proc p,aclexplode(p.proacl) a where p.oid='public.public_member_profile_details(text)'::regprocedure and a.grantee=0")).rows[0].n,0,'No PUBLIC execute on extended public lookup');
 assert.equal(await snapshot(),before,'Preserve RLS/table grants, save owner/grants, signup and legacy public projections');
 await db.exec(`insert into auth.users(id,raw_user_meta_data) select md5('optional-profile-'||i)::uuid,jsonb_build_object('full_name','Optional fixture '||i,'optional_info',jsonb_build_object('biography','Untrusted metadata'),'public_fields',jsonb_build_array('biography')) from generate_series(1,2) i;`);
 const ids=(await db.query("select id::text,md5(id::text) as key,optional_info,public_fields from public.profiles where id in(select md5('optional-profile-'||i)::uuid from generate_series(1,2) i) order by full_name")).rows;
 assert.deepEqual(ids[0].optional_info,{});assert.deepEqual(ids[0].public_fields,[],'Signup metadata cannot set optional information or sharing consent');
 const base={full_name:'Optional fixture 1',relationship_to_tamai:'born',para:'other',school:'School',current_city:'City',current_country:'Country',public_profile:true,profession:'PRIVATE PROFESSION',current_address:'PRIVATE ADDRESS'};
 const info={biography:'Biography <script>text only</script>',birth_year:1988,university:'University',organization:'Workplace',years_in_tamai:'1990–2010',skills_interests:'Weaving',facebook_url:'https://www.facebook.com/example',linkedin_url:'https://www.linkedin.com/in/example',website_url:'https://example.org/',contribution_interests:'History'};
 const fields=Object.keys(info).filter(k=>k!=='birth_year');
 const save=async data=>(await db.query('select * from public.save_profile($1)',[JSON.stringify(data)])).rows[0];
 const get=async key=>(await db.query('select * from public.public_member_profile_details($1)',[key])).rows;
 await as('authenticated',ids[0].id);let own=await save({...base,optional_info:info});assert.deepEqual(own.optional_info,info);assert.deepEqual(own.public_fields,[]);
 await as('anon');assert.deepEqual((await get(ids[0].key))[0].optional_info,{},'All new fields default to private');
 await assert.rejects(()=>save(base),e=>e.code==='42501');
 await as('authenticated',ids[0].id);
 await save({...base,public_fields:fields});
 for(const field of fields){
  await save({...base,public_fields:[field]});
  await as('anon');assert.deepEqual((await get(ids[0].key))[0].optional_info,{[field]:info[field]},'Each field needs explicit consent: '+field);
  await as('authenticated',ids[0].id);
 }
 await save({...base,public_fields:fields});
 await as('anon');
 assert(!('optional_info' in (await db.query('select * from public.public_member_profile($1)',[ids[0].key])).rows[0]),'Legacy public responses do not grow private fields');
 let published=(await get(ids[0].key))[0];assert.deepEqual(published.optional_info,Object.fromEntries(fields.map(f=>[f,info[f]])));assert(!JSON.stringify(published).includes('1988'));assert(!JSON.stringify(published).includes('PRIVATE'));assert(!('public_fields' in published));
 await as('authenticated',ids[0].id);own=await save({...base,full_name:'Legacy client edit'});assert.deepEqual(own.optional_info,info);assert.deepEqual(own.public_fields,fields,'Old clients preserve new information and consent');
 const denied=async data=>assert.rejects(()=>save({...base,...data}));
 for(const optional_info of [{biography:'x'.repeat(501)},{university:'x'.repeat(161)},{organization:'x'.repeat(161)},{years_in_tamai:'x'.repeat(121)},{skills_interests:'x'.repeat(501)},{contribution_interests:'x'.repeat(501)},{birth_year:new Date().getFullYear()+1},{birth_year:1988.5},{birth_year:'1988'},{email:'hidden'},{biography:false},null,[]])await denied({optional_info});
 for(const url of ['javascript:alert(1)','data:text/html,test','//evil.test','https://user:pass@example.org','https://example.org\\@evil.test','https://example.org/ bad','ftp://example.org','https://example.org/\nfoo'])await denied({optional_info:{website_url:url}});
 for(const [field,url] of [['facebook_url','https://facebook.com.evil.test/a'],['facebook_url','https://evil.test/facebook.com'],['linkedin_url','https://evil.test/in/name']])await denied({optional_info:{[field]:url}});
 for(const public_fields of [['birth_year'],['email'],['profession'],['biography',null],['unknown']])await denied({public_fields});
 assert.deepEqual((await save({...base,optional_info:{biography:'x'.repeat(500),birth_year:null}})).optional_info,{biography:'x'.repeat(500),birth_year:null});
 await save({...base,optional_info:info,public_fields:fields});
 await as('authenticated',ids[1].id);await save({...base,full_name:'Optional fixture 2',id:ids[0].id,role:'admin',optional_info:{biography:'Other owner'},public_fields:[]});
 assert.equal((await db.query('select role from public.profiles where id=$1',[ids[1].id])).rows[0].role,'user');
 await assert.rejects(()=>db.query('update public.profiles set optional_info=$1 where id=$2',[JSON.stringify({biography:'Attack'}),ids[0].id]),e=>e.code==='42501');
 assert.equal((await db.query('select * from public.profiles where id=$1',[ids[0].id])).rows.length,0);
 await as('anon');assert.equal((await get(ids[0].key))[0].optional_info.biography,info.biography,'Cannot edit another member through supplied IDs');
 await as('authenticated',ids[0].id);await save({...base,public_fields:[]});await as('anon');assert.deepEqual((await get(ids[0].key))[0].optional_info,{},'Consent withdrawal hides data immediately');
 await as('authenticated',ids[0].id);await save({...base,public_profile:false,public_fields:fields});await as('anon');assert.equal((await get(ids[0].key)).length,0,'Global opt-out overrides all field consent');
 for(const key of [ids[1].id,'bad','f'.repeat(32)])assert.equal((await get(key)).length,0);
 await db.exec('reset role');await db.query('delete from auth.users where id=any($1::uuid[])',[ids.map(r=>r.id)]);
 console.log('PASS optional profiles: compatible owner editing, metadata defaults, each explicit consent, birth-year exclusion, opt-out, URL/length/year validation, escalation rejection and unchanged auth/RLS/grants.');
};

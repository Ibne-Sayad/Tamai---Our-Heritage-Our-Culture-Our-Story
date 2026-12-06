const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 pg_get_functiondef('public.community_members(text,text,text,text,text,integer)'::regprocedure) as legacy,
 pg_get_functiondef('public.resolve_community_avatar(text)'::regprocedure) as avatar`)).rows);
 const before=await snapshot();
 await db.exec(fs.readFileSync('supabase/migrations/202612060005_community_directory.sql','utf8'));
 assert.equal(await snapshot(),before,'Directory must not alter existing functions, policies or table grants');
 const sig='public.community_directory(text,text,text,text,text,integer,text)';
 const security=(await db.query('select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid=$1::regprocedure',[sig])).rows[0];
 assert.equal(security.owner,'postgres');assert.equal(security.prosecdef,true);assert(security.proconfig.includes('search_path=""'));
 assert.equal((await db.query(`select has_function_privilege('anon',$1,'EXECUTE') as anon,has_function_privilege('authenticated',$1,'EXECUTE') as authenticated`,[sig])).rows[0].anon,true);
 assert.equal((await db.query(`select count(*)::int as n from pg_proc p,aclexplode(p.proacl) a where p.oid=$1::regprocedure and a.grantee=0`,[sig])).rows[0].n,0,'No PUBLIC execute grant');
 await db.exec(`insert into auth.users(id,raw_user_meta_data)
 select md5('directory-test-'||i)::uuid,jsonb_build_object('full_name','Directory fixture') from generate_series(1,2000) i;
 update public.profiles set full_name='Directory fixture',public_profile=(id in(select md5('directory-test-'||i)::uuid from generate_series(1,200) i)),
 school='Fixture School',current_city='Fixture City',current_country='Fixture Country',para='other',para_other='Fixture Para',relationship_to_tamai='born',current_address='PRIVATE ADDRESS',profession='PRIVATE PROFESSION',
 avatar_url=id::text||'/fixture.webp' where id in(select md5('directory-test-'||i)::uuid from generate_series(1,2000) i);`);
 const expected=(await db.query("select md5(id::text) as key from public.profiles where full_name='Directory fixture' and public_profile order by full_name,id")).rows.map(r=>r.key);
 const query=async(args={})=>(await db.query('select * from public.community_directory($1,$2,$3,$4,$5,$6,$7)',[args.name??'Directory fixture',args.para??'',args.school??'',args.country??'',args.relationship??'',args.page??0,args.city??''])).rows;
 for(const role of ['anon','authenticated']){
  await as(role);
  const first=await query();assert.equal(first.length,13);
  assert.deepEqual((await query()).map(r=>r.member_key),first.map(r=>r.member_key),'Stable ordering for repeated requests');
  for(const field of ['name','para','school','city','country','relationship'])assert.equal((await query({[field]:'no-match'})).length,0,field+' filter is applied server-side');
  assert.equal((await query({school:'fixture sch',city:'fixture ci',country:'fixture cou',relationship:'born',para:'other'})).length,13,'Combined case-insensitive filters');
  const seen=[];
  for(let page=0;page<17;page++){
   const rows=await query({page});assert(rows.length<=13,'Bounded response regardless of database size');
   for(const row of rows){
    assert.deepEqual(Object.keys(row).sort(),['member_key','full_name','avatar_url','para','para_bn','school','current_city','current_country','relationship_to_tamai','join_year'].sort());
    assert.match(row.avatar_url,/^\/api\/community\/avatars\/[a-f0-9]{32}$/);
    assert(!JSON.stringify(row).includes('PRIVATE'));assert(!JSON.stringify(row).includes('.webp'));
   }
   seen.push(...rows.slice(0,12).map(r=>r.member_key));
  }
  assert.deepEqual(seen,expected,'All 200 opt-in members paginated once; 1800 private members excluded');
  assert.deepEqual(await query({page:-1}),first,'Negative page is bounded');
  assert.equal((await query({page:2147483647})).length,0,'Large page is bounded without integer overflow');
  assert.equal((await query({name:"' OR true --"})).length,0,'Search cannot become SQL');
  if(role==='anon')await assert.rejects(()=>db.query('select * from public.profiles'),e=>e.code==='42501');
  else assert.equal((await db.query('select * from public.profiles')).rows.length,0,'Unidentified sessions cannot read raw profiles');
 }
 await db.exec('reset role');
 await db.query('update public.profiles set public_profile=false where md5(id::text)=$1',[expected[0]]);
 await as('anon');assert(!(await query()).some(r=>r.member_key===expected[0]),'Opt-out removes member immediately');
 await db.exec('reset role');
 await db.exec("delete from auth.users where id in(select md5('directory-test-'||i)::uuid from generate_series(1,2000) i)");
 console.log('PASS directory: name/para/school/city/country filters, stable 12+1 pagination across 2000 profiles, opt-in/out, whitelisted projection, opaque avatars and unchanged RLS/grants.');
};

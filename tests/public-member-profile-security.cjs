const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 (select relrowsecurity from pg_class where oid='public.profiles'::regclass) as rls,
 pg_get_functiondef('public.community_members(text,text,text,text,text,integer)'::regprocedure) as legacy,
 pg_get_functiondef('public.community_directory(text,text,text,text,text,integer,text)'::regprocedure) as directory,
 pg_get_functiondef('public.resolve_community_avatar(text)'::regprocedure) as avatar`)).rows);
 const before=await snapshot();
 await db.exec(fs.readFileSync('supabase/migrations/202612060006_public_member_profile.sql','utf8'));
 assert.equal(await snapshot(),before,'Preserve directory RPCs, avatar security, RLS and table grants');
 const security=(await db.query(`select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid='public.public_member_profile(text)'::regprocedure`)).rows[0];
 assert.equal(security.owner,'postgres');assert.equal(security.prosecdef,true);assert(security.proconfig.includes('search_path=""'));
 assert.equal((await db.query(`select count(*)::int as n from pg_proc p,aclexplode(p.proacl) a where p.oid='public.public_member_profile(text)'::regprocedure and a.grantee=0`)).rows[0].n,0,'No PUBLIC execute');
 await db.exec(`insert into auth.users(id,raw_user_meta_data) select md5('public-detail-'||i)::uuid,jsonb_build_object('full_name','Public detail fixture '||i) from generate_series(1,3) i;
 update public.profiles set public_profile=true,avatar_url=id::text||'/fixture.webp',school='Fixture School',para_other='Fixture Para',current_city='Fixture City',current_country='Fixture Country',profession='PRIVATE PROFESSION',current_address='PRIVATE ADDRESS' where id=md5('public-detail-1')::uuid;
 update public.profiles set role='admin' where id=md5('public-detail-3')::uuid;`);
 const ids=(await db.query("select id::text,md5(id::text) as key from public.profiles where id in(select md5('public-detail-'||i)::uuid from generate_series(1,3) i) order by full_name")).rows;
 const get=async key=>(await db.query('select * from public.public_member_profile($1)',[key])).rows;
 for(const [role,id] of [['anon',''],['authenticated',ids[0].id],['authenticated',ids[1].id],['authenticated',ids[2].id]]){
  await as(role,id);
  const rows=await get(ids[0].key);assert.equal(rows.length,1);const row=rows[0];
  assert.deepEqual(Object.keys(row).sort(),['member_key','full_name','avatar_url','para','para_bn','school','current_city','current_country','relationship_to_tamai','join_year'].sort());
  assert.equal(row.full_name,'Public detail fixture 1');assert.equal(row.school,'Fixture School');assert.equal(row.para,'Fixture Para');assert.equal(typeof row.join_year,'number');
  assert.equal(row.avatar_url,'/api/community/avatars/'+ids[0].key);assert(!JSON.stringify(row).includes(ids[0].id));assert(!JSON.stringify(row).includes('PRIVATE'));
  for(const key of [ids[1].key,ids[2].key,ids[0].id,'invalid','',null,'a'.repeat(31),'a'.repeat(33),"' OR true --",'f'.repeat(32),ids[0].key.toUpperCase()])assert.equal((await get(key)).length,0,'Private, missing and malformed keys share empty result, even for owners/admins');
 }
 await db.exec('reset role;create role member_detail_outsider;set role member_detail_outsider;');
 await assert.rejects(()=>get(ids[0].key),e=>e.code==='42501','Unapproved database roles cannot execute RPC');
 await db.exec('reset role');
 await db.query('update public.profiles set public_profile=false where id=$1',[ids[0].id]);
 await as('anon');assert.equal((await get(ids[0].key)).length,0,'Direct URLs stop returning data after opt-out');
 await db.exec('reset role');await db.query('delete from auth.users where id=any($1::uuid[])',[ids.map(r=>r.id)]);
 console.log('PASS public profiles: exact opaque keys, public-only lookup, private/owner/admin isolation, invalid IDs, opt-out, least-privilege RPC, unchanged RLS/grants and no private fields.');
};

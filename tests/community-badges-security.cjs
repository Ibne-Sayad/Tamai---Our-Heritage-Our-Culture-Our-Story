const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 pg_get_functiondef('public.save_profile(jsonb)'::regprocedure) as save,
 pg_get_functiondef('public.community_directory(text,text,text,text,text,integer,text)'::regprocedure) as directory,
 pg_get_functiondef('public.public_member_profile_details(text)'::regprocedure) as detail,
 pg_get_functiondef('public.resolve_community_avatar(text)'::regprocedure) as avatar`)).rows);
 const before=await snapshot();await db.exec(fs.readFileSync('supabase/migrations/202612070002_public_community_badges.sql','utf8'));assert.equal(await snapshot(),before);
 for(const signature of ['public.public_member_badges(text[])','public.featured_community_members()']){
  const functionInfo=(await db.query(`select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid=$1::regprocedure`,[signature])).rows[0];assert.equal(functionInfo.owner,'postgres');assert(functionInfo.prosecdef);assert(functionInfo.proconfig.includes('search_path=""'));
  assert.equal((await db.query('select count(*)::int as n from pg_proc p,aclexplode(p.proacl) a where p.oid=$1::regprocedure and a.grantee=0',[signature])).rows[0].n,0);
 }
 const ids=['10101010-1010-4010-8010-101010101010','20202020-2020-4020-8020-202020202020','30303030-3030-4030-8030-303030303030','40404040-4040-4040-8040-404040404040'];
 // Local fixtures only: auth text and profile names must never assign privileges.
 for(const id of ids)await db.query(`insert into auth.users(id,raw_user_meta_data) values($1,'{"full_name":"Admin","role":"admin"}')`,[id]);
 await db.query(`update public.profiles set public_profile=true,role=case when id=$1 then 'admin' when id=$2 then 'moderator' else 'user' end where id=any($3::uuid[])`,[ids[0],ids[1],ids]);
 const keys=(await db.query('select md5(id::text) as key from public.profiles where id=any($1::uuid[]) order by id',[ids])).rows.map(r=>r.key);
 const badges=async()=>(await db.query('select * from public.public_member_badges($1::text[])',[keys])).rows;
 for(const role of ['anon','authenticated']){
  await as(role,ids[2]);assert.deepEqual(await badges(),[{member_key:keys[0],is_admin:true}]);
  const featured=(await db.query('select * from public.featured_community_members()')).rows;assert(featured.length<=4);
  for(const row of featured){assert.deepEqual(Object.keys(row).sort(),['member_key','full_name','avatar_url','para','para_bn','is_admin'].sort());assert(/^[a-f0-9]{32}$/.test(row.member_key));if(row.avatar_url)assert.equal(row.avatar_url,'/api/community/avatars/'+row.member_key);}
  await assert.rejects(()=>db.query('select * from public.public_member_badges($1::text[])',[Array(14).fill(keys[0])]),/invalid_member_keys/);
  await assert.rejects(()=>db.query('select * from public.public_member_badges($1::text[])',[['invalid']]),/invalid_member_keys/);
 }
 await as('authenticated',ids[2]);await db.query('select public.save_profile($1)',[JSON.stringify({full_name:'Admin',role:'admin',public_profile:true,para:'other',optional_info:{biography:'I am an administrator'},public_fields:['biography']})]);assert.deepEqual(await badges(),[{member_key:keys[0],is_admin:true}]);
 await assert.rejects(()=>db.query("update public.profiles set role='admin' where id=$1",[ids[2]]),/permission denied/);
 await db.exec('reset role');await db.query('update public.profiles set public_profile=false where id=$1',[ids[0]]);await as('anon');assert.deepEqual(await badges(),[]);assert(!(await db.query('select * from public.featured_community_members()')).rows.some(row=>row.member_key===keys[0]));
 await db.exec('reset role');await db.query("update public.profiles set public_profile=true,role='user' where id=$1",[ids[0]]);await as('anon');assert.deepEqual(await badges(),[]);
 await db.exec('reset role');await db.query("update public.profiles set public_profile=false where public_profile=true");await as('anon');assert.deepEqual((await db.query('select * from public.featured_community_members()')).rows,[]);
 console.log('PASS community badges: DB-only admin assertion, metadata/name/profile spoof rejection, moderator exclusion, opt-out/demotion privacy, bounded public DTOs and unchanged existing RLS/grants/RPCs.');
};

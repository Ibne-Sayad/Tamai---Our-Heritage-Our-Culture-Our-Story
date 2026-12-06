const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as,A,M,payload})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 pg_get_functiondef('public.review_contribution(uuid,text,text)'::regprocedure) as normal_review`)).rows);
 const before=await snapshot();
 await db.exec(fs.readFileSync('supabase/migrations/202612060003_admin_publishing.sql','utf8'));
 assert.equal(await snapshot(),before,'Admin publishing preserves RLS, table grants and ordinary self-review protection');
 const security=(await db.query(`select prosecdef,proconfig,pg_get_userbyid(proowner) as owner,
 has_function_privilege('anon',oid,'EXECUTE') as anon_exec,has_function_privilege('authenticated',oid,'EXECUTE') as auth_exec
 from pg_proc where oid='public.admin_publish_contribution(uuid,text)'::regprocedure`)).rows[0];
 assert.equal(security.owner,'postgres');assert(security.prosecdef);assert(security.proconfig.includes('search_path=""'));assert(!security.anon_exec);assert(security.auth_exec);
 const admin='77777777-7777-4777-8777-777777777777';
 await db.query('insert into auth.users(id,raw_user_meta_data) values($1,$2)',[admin,JSON.stringify({full_name:'Admin fixture'})]);
 await db.query("update public.profiles set role='admin' where id=$1",[admin]);
 async function deny(sql,params){await assert.rejects(()=>db.query(sql,params));}
 const publish='select * from public.admin_publish_contribution($1,$2)';
 for(const status of ['submitted','under_review','approved']){
  await as('authenticated',admin);
  const record=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify(payload)])).rows[0];
  const path=admin+'/'+record.id+'/11111111-aaaa-4111-8111-111111111111.webp';
  await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[path]);
  const media=(await db.query("select * from public.register_media($1,'contribution-images',$2,'fixture.webp')",[record.id,path])).rows[0];
  await db.query('select public.save_contribution($1,$2,true)',[record.id,JSON.stringify(payload)]);
  // The shared review RPC still forbids admin self-review; only the new action grants the exception.
  await deny("select public.review_contribution($1,'under_review','')",[record.id]);
  await as('authenticated',M);
  if(status!=='submitted')await db.query("select public.review_contribution($1,'under_review','')",[record.id]);
  if(status==='approved')await db.query("select public.review_contribution($1,'approved','Checked')",[record.id]);
  const eventsBefore=(await db.query('select count(*)::int as n from public.review_events where contribution_id=$1',[record.id])).rows[0].n;
  await deny(publish,[record.id,'Moderator cannot use admin action']);
  await as('authenticated',A);await deny(publish,[record.id,'Contributor cannot publish']);
  await as('anon');await deny(publish,[record.id,'']);
  assert.equal((await db.query('select * from public.published_archive($1,$2,0,$3)', ['','',record.id])).rows.length,0);
  await as('authenticated',admin);await deny(publish,[record.id,'x'.repeat(4001)]);
  const final=(await db.query(publish,[record.id,'Admin publish action'])).rows[0];
  assert.equal(final.status,'published');assert(final.published_at);assert.equal(final.user_id,admin);
  for(const key of ['title','description','source_information','created_at'])assert.deepEqual(final[key],record[key]);
  const events=(await db.query('select * from public.review_events where contribution_id=$1 order by id desc',[record.id])).rows;
  assert.equal(events.length,eventsBefore+1);assert.equal(events[0].reviewer_id,admin);assert.equal(events[0].from_status,status);assert.equal(events[0].to_status,'published');assert(events[0].created_at);assert.deepEqual(events[0].created_at,final.published_at);
  assert.equal((await db.query('select id from public.contribution_media where id=$1',[media.id])).rows.length,1);
  await deny(publish,[record.id,'Duplicate action']);
  assert.deepEqual((await db.query('select published_at from public.contributions where id=$1',[record.id])).rows[0].published_at,final.published_at);
  assert.equal((await db.query('delete from storage.objects where name=$1 returning *',[path])).rows.length,0,'Publishing keeps evidence locked');
  await as('anon');assert.equal((await db.query('select * from public.published_archive($1,$2,0,$3)',['','',record.id])).rows.length,1);
 }
 await as('authenticated',M);
 const ownModerator=(await db.query('select * from public.save_contribution(null,$1,true)',[JSON.stringify(payload)])).rows[0];
 await deny(publish,[ownModerator.id,'No moderator self-publishing']);
 await deny("select public.review_contribution($1,'under_review','')",[ownModerator.id]);
 await db.exec('reset role');await db.query("update auth.users set raw_user_meta_data=raw_user_meta_data||'{\"role\":\"admin\"}'::jsonb where id=$1",[M]);
 await as('authenticated',M);await deny(publish,[ownModerator.id,'Auth metadata does not grant admin']);
 await as('authenticated',A);
 const other=(await db.query('select * from public.save_contribution(null,$1,true)',[JSON.stringify(payload)])).rows[0];
 await deny(publish,[other.id,'Contributor self-publishing denied']);
 await db.exec('reset role');await db.query("update public.profiles set role='user' where id=$1",[admin]);
 await as('authenticated',admin);await deny(publish,[other.id,'Demoted admin denied']);
 await db.exec('reset role');await db.query("update public.profiles set role='admin' where id=$1",[admin]);
 await as('authenticated',admin);
 assert.equal((await db.query(publish,[other.id,'Admin publishes another author'])).rows[0].user_id,A);
 for(const status of ['draft','needs_changes','rejected']){
  await as('authenticated',admin);
  const record=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify(payload)])).rows[0];
  if(status!=='draft'){
   await db.query('select public.save_contribution($1,$2,true)',[record.id,JSON.stringify(payload)]);
   await as('authenticated',M);await db.query('select public.review_contribution($1,$2,$3)',[record.id,status,'Explain decision']);
  }
  await as('authenticated',admin);await deny(publish,[record.id,'Ineligible']);
 }
 for(const [column,value] of [['title',''],['description',''],['source_information',''],['good_faith',false]]){
  await as('authenticated',admin);
  const record=(await db.query('select * from public.save_contribution(null,$1,true)',[JSON.stringify(payload)])).rows[0];
  await db.exec('reset role');await db.query('update public.contributions set '+column+'=$1 where id=$2',[value,record.id]);
  await as('authenticated',admin);await deny(publish,[record.id,'Incomplete legacy submission']);
 }
 await as('authenticated',admin);
 const rights=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify(payload)])).rows[0];
 const rightsPath=admin+'/'+rights.id+'/11111111-aaaa-4111-8111-111111111111.webp';
 await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[rightsPath]);
 await db.query("select public.register_media($1,'contribution-images',$2,'fixture.webp')",[rights.id,rightsPath]);
 await db.query('select public.save_contribution($1,$2,true)',[rights.id,JSON.stringify(payload)]);
 await db.exec('reset role');await db.query('update public.contributions set rights_confirmed=false where id=$1',[rights.id]);
 await as('authenticated',admin);await deny(publish,[rights.id,'Missing attachment rights']);
 await deny(publish,['99999999-9999-4999-8999-999999999999','Missing']);
 console.log('PASS: database-role-only admin self/other publishing, audited transitions/timestamps, moderator/contributor/anon/demotion rejection, eligible states, duplicate prevention, unchanged RLS and preserved attachments.');
};

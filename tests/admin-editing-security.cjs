const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as,A,M,payload})=>{
 await db.exec('reset role');
 const funcs=['public.save_contribution(uuid,jsonb,boolean)','public.review_contribution(uuid,text,text)','public.register_media(uuid,text,text,text)','public.remove_media(uuid)','private.can_read_object(text,text)'];
 const snapshot=async()=>JSON.stringify((await db.query(`select oid,prosrc,proacl,proowner from pg_proc where oid=any($1::regprocedure[]) order by oid`,[funcs])).rows);
 const before=await snapshot();
 await db.exec(fs.readFileSync('supabase/migrations/202612060004_admin_editing.sql','utf8'));
 assert.equal(await snapshot(),before,'Ordinary editing, review and privacy functions/grants unchanged');
 const admin='88888888-8888-4888-8888-888888888888';
 await db.query('insert into auth.users(id) values($1)',[admin]);await db.query("update public.profiles set role='admin' where id=$1",[admin]);
 const edit='select * from public.admin_edit_contribution($1,$2,$3)';
 const save=async(rec,data)=> (await db.query(edit,[rec.id,JSON.stringify(data),rec.updated_at])).rows[0];
 const deny=async(sql,args=[])=>assert.rejects(()=>db.query(sql,args));
 for(const signature of ['public.admin_edit_contribution(uuid,jsonb,timestamptz)','public.admin_register_media(uuid,text,text,text)','public.admin_remove_media(uuid)']){
  const s=(await db.query(`select prosecdef,proconfig,pg_get_userbyid(proowner) owner,has_function_privilege('anon',oid,'execute') anon from pg_proc where oid=$1::regprocedure`,[signature])).rows[0];
  assert.equal(s.owner,'postgres');assert(s.prosecdef);assert(s.proconfig.includes('search_path=""'));assert(!s.anon);
 }
 for(const owner of [admin,A])for(const status of ['submitted','under_review','approved']){
  await as('authenticated',owner);let rec=(await db.query('select * from public.save_contribution(null,$1,true)',[JSON.stringify(payload)])).rows[0];
  await db.exec('reset role');await db.query('update public.contributions set status=$1 where id=$2',[status,rec.id]);rec.status=status;
  for(const id of [A,M]){await as('authenticated',id);await deny(edit,[rec.id,JSON.stringify(payload),rec.updated_at]);}
  await as('anon');await deny(edit,[rec.id,JSON.stringify(payload),rec.updated_at]);
  await as('authenticated',admin);
  for(const bad of [{...payload,title:''},{...payload,contribution_type:'invalid'},{...payload,description:'x'.repeat(30001)}])await deny(edit,[rec.id,JSON.stringify(bad),rec.updated_at]);
  const changed={...payload,title:'Edited title',description:'Original language story',contribution_type:'culture',approximate_year:'Around 1980',location_text:'Village field',additional_notes:'Private editorial note',user_id:admin,status:'published',rights_confirmed:false};
  const updated=await save(rec,changed);assert.equal(updated.user_id,owner);assert.equal(updated.status,status);assert.equal(updated.rights_confirmed,true);assert.equal(updated.published_at,null);
  assert.equal(updated.title,changed.title);await deny(edit,[rec.id,JSON.stringify(changed),rec.updated_at]);
  const audit=(await db.query('select * from public.contribution_edits where contribution_id=$1',[rec.id])).rows;
  assert.equal(audit.length,1);assert.equal(audit[0].admin_id,admin);assert(audit[0].created_at);assert.equal(audit[0].changes.title.before,payload.title);assert.equal(audit[0].changes.title.after,changed.title);assert(!audit[0].changes.user_id);assert(!audit[0].changes.status);
  await deny('update public.contribution_edits set changes=$1',[JSON.stringify({})]);await deny('delete from public.contribution_edits');
  const path=owner+'/'+rec.id+'/11111111-aaaa-4111-8111-111111111111.webp';
  assert((await db.query("select private.can_write_object('contribution-images',$1) ok",[path])).rows[0].ok);
  await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[path]);
  assert.equal((await db.query('select name from storage.objects where name=$1',[path])).rows.length,1,'Admin can recover pending upload');
  await deny("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[(owner===admin?A:admin)+'/'+rec.id+'/wrong.webp']);
  const media=(await db.query("select * from public.admin_register_media($1,'contribution-images',$2,'photo.webp')",[rec.id,path])).rows[0];assert.equal(media.user_id,owner);
  await as('authenticated',M);await deny('select public.admin_remove_media($1)',[media.id]);await deny("select public.admin_register_media($1,'contribution-images',$2,'photo.webp')",[rec.id,path]);
  assert.equal((await db.query('delete from storage.objects where name=$1 returning *',[path])).rows.length,0);
  await as('authenticated',A);assert.equal((await db.query('select * from public.contribution_edits where contribution_id=$1',[rec.id])).rows.length,0);
  await as('anon');assert.equal((await db.query('select name from storage.objects where name=$1',[path])).rows.length,0);await deny('select * from public.contribution_edits');
  await as('authenticated',admin);
  assert.equal((await db.query('delete from storage.objects where name=$1 returning *',[path])).rows.length,0,'Registered files require audited metadata removal first');
  await db.query('select public.admin_remove_media($1)',[media.id]);
  assert.equal((await db.query('delete from storage.objects where name=$1 returning *',[path])).rows.length,1);
  const events=(await db.query('select changes from public.contribution_edits where contribution_id=$1',[rec.id])).rows;
  assert.equal(events.length,3);assert(!JSON.stringify(events).includes(path));
  const pdfPath=owner+'/'+rec.id+'/22222222-aaaa-4111-8111-111111111111.pdf';
  await db.query("insert into storage.objects(bucket_id,name) values('contribution-documents',$1)",[pdfPath]);
  await db.query("select public.admin_register_media($1,'contribution-documents',$2,'source.pdf')",[rec.id,pdfPath]);
  await db.query("select public.admin_publish_contribution($1,'Edited and verified')",[rec.id]);
  await deny(edit,[rec.id,JSON.stringify(payload),updated.updated_at]);
  await deny("select public.admin_register_media($1,'contribution-documents',$2,'source.pdf')",[rec.id,pdfPath]);
  assert.equal((await db.query('delete from storage.objects where name=$1 returning *',[pdfPath])).rows.length,0);
  await as('anon');const publicEntry=(await db.query('select * from public.published_archive($1,$2,0,$3)',['','',rec.id])).rows[0];assert.equal(publicEntry.title,changed.title);assert.equal(publicEntry.description,changed.description);assert(!('additional_notes' in publicEntry));
 }
 await as('authenticated',A);let capped=(await db.query('select * from public.save_contribution(null,$1,true)',[JSON.stringify(payload)])).rows[0];
 await as('authenticated',admin);
 for(let i=0;i<8;i++){
  const path=A+'/'+capped.id+'/'+i+'.pdf';await db.query("insert into storage.objects(bucket_id,name) values('contribution-documents',$1)",[path]);
  const args=[capped.id,path];const sql="select public.admin_register_media($1,'contribution-documents',$2,'source.pdf')";
  if(i<7)await db.query(sql,args);else await deny(sql,args);
 }
 await deny("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[A+'/'+capped.id+'/invalid.svg']);
 await db.exec('reset role');await db.query('update public.contributions set rights_confirmed=false where id=$1',[capped.id]);
 await as('authenticated',admin);await deny("select public.admin_register_media($1,'contribution-documents',$2,'source.pdf')",[capped.id,A+'/'+capped.id+'/7.pdf']);
 await as('authenticated',admin);const draft=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify(payload)])).rows[0];await deny(edit,[draft.id,JSON.stringify(payload),draft.updated_at]);
 await db.exec('reset role');await db.query("update public.profiles set role='moderator' where id=$1",[admin]);await as('authenticated',admin);await deny(edit,[draft.id,JSON.stringify(payload),draft.updated_at]);
 console.log('PASS: admin own/other edits, field validation, stale-edit rejection, preserved ownership/consent/status, append-only private audit, attachment authorization/privacy and publishing edited content.');
};

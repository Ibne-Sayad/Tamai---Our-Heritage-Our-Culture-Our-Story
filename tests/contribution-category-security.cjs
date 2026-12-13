const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as,proxyHeaders})=>{
 await db.exec('reset role');const people=(await db.query("select id,role from public.profiles where role in ('admin','super_admin','user')")).rows,admin=people.find(p=>p.role==='admin').id,member=people.find(p=>p.role==='user').id;
 const records={};const payload={title:'Local category fixture',description:'Original text',source_information:'',good_faith:true,rights_confirmed:true};
 await as('authenticated',admin);
 // Include a legacy published correction BEFORE applying the new safeguard.
 for(const type of ['history','story','institution','photo','textile','culture','correction','other'])records[type]=(await db.query('select * from public.finalize_contribution(null,$1,true)',[JSON.stringify({...payload,contribution_type:type})])).rows[0];
 const paths={},images={};await db.exec('reset role');for(const [type,c]of Object.entries(records)){const mid=(await db.query("select md5($1)::uuid id",['category-'+type])).rows[0].id,path=admin+'/'+c.id+'/'+mid+'.webp';await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[path]);await db.query("insert into public.contribution_media(id,contribution_id,user_id,bucket,path,original_name) values($1,$2,$3,'contribution-images',$4,'fixture.webp')",[mid,c.id,admin,path]);paths[type]=path;images[type]=mid;}
 const signatures=['public.published_archive(text,text,integer,uuid,boolean)','public.published_contributions(integer)','public.resolve_published_image(uuid,uuid)','private.can_read_object(text,text)'];
 const snapshot=async()=>JSON.stringify((await db.query('select oid,proacl,proowner,prosecdef,proconfig from pg_proc where oid=any($1::regprocedure[]) order by oid',[signatures])).rows),before=await snapshot(),dataBefore=JSON.stringify((await db.query('select * from public.contributions where id=any($1::uuid[]) order by id',[Object.values(records).map(r=>r.id)])).rows);
 await db.exec(fs.readFileSync('supabase/migrations/202612130001_contribution_category_privacy.sql','utf8'));assert.equal(await snapshot(),before);assert.equal(JSON.stringify((await db.query('select * from public.contributions where id=any($1::uuid[]) order by id',[Object.values(records).map(r=>r.id)])).rows),dataBefore,'Never rewrite existing records');
 await as('anon');await proxyHeaders();
 for(const [type,c]of Object.entries(records)){
  const found=(await db.query('select * from public.published_archive(p_type=>$1,p_id=>$2,p_images_only=>true)',[type,c.id])).rows;assert.equal(found.length,type==='correction'?0:1,type+' detail/filter visibility');
  const image=(await db.query('select public.resolve_published_image($1,$2) path',[c.id,images[type]])).rows[0].path;assert.equal(image,type==='correction'?null:paths[type]);
  assert.equal((await db.query('select private.can_read_object($1,$2) allowed',['contribution-images',paths[type]])).rows[0].allowed===true,type!=='correction');
 }
 assert(!(await db.query('select * from public.published_archive(p_type=>\'correction\')')).rows.length);
 assert(!(await db.query('select * from public.published_contributions(0)')).rows.some(r=>r.contribution_type==='correction'));
 for(const who of [admin,member]){await as('authenticated',who);const c=(await db.query('select * from public.finalize_contribution(null,$1,false)',[JSON.stringify({...payload,contribution_type:'correction'})])).rows[0];assert.equal(c.status,'submitted');if(who===admin)await assert.rejects(()=>db.query('select * from public.admin_publish_contribution($1)',[c.id]),/correction_private/);}
 await as('authenticated',admin);await assert.rejects(()=>db.query('select * from public.finalize_contribution(null,$1,true)',[JSON.stringify({...payload,contribution_type:'correction'})]),/correction_private/);
 const superAdmin=people.find(p=>p.role==='super_admin').id;
 for(const [type,c]of Object.entries(records)){
  await as('authenticated',admin);const draft=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify({...payload,contribution_type:type})])).rows[0];await as('anon');assert.equal((await db.query('select * from public.published_archive(p_id=>$1)',[draft.id])).rows.length,0,'Draft is private: '+type);
  if(type==='correction')continue;
  for(const action of ['archive','unpublish']){await as('authenticated',admin);await db.query('select public.admin_contribution_lifecycle($1,$2,$3)',[c.id,action,'Local isolation test']);await as('anon');await proxyHeaders();assert.equal((await db.query('select * from public.published_archive(p_id=>$1)',[c.id])).rows.length,0,action+' private: '+type);assert.equal((await db.query('select public.resolve_published_image($1,$2) path',[c.id,images[type]])).rows[0].path,null);}
  await as('authenticated',superAdmin);await db.query("select public.delete_post('contribution',$1)",[c.id]);await as('anon');assert.equal((await db.query('select * from public.published_archive(p_id=>$1)',[c.id])).rows.length,0,'Deleted private: '+type);
 }
 console.log('PASS all eight category SQL matrix: stable identifiers/data/security attributes, exact filters/detail/images, private legacy/new corrections, blocked admin publication and unpublished-media isolation.');
};

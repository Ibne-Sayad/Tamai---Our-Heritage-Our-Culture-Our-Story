const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as,A,M,payload,proxyHeaders})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage')) as grants,
 pg_get_functiondef('public.published_contributions(integer)'::regprocedure) as legacy_archive,
 pg_get_functiondef('private.can_read_object(text,text)'::regprocedure) as storage_read`)).rows);
 const before=await snapshot();
 await db.exec(fs.readFileSync('supabase/migrations/202612060002_archive_discovery.sql','utf8'));
 assert.equal(await snapshot(),before,'Discovery preserves existing RLS, grants, archive RPC and Storage rules');
 const signature='public.published_archive(text,text,integer,uuid,boolean)';
 const security=(await db.query(`select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid=$1::regprocedure`,[signature])).rows[0];
 assert.equal(security.owner,'postgres');assert.equal(security.prosecdef,true);assert(security.proconfig.includes('search_path=""'));
 await as('anon');
 const existing=(await db.query('select * from public.published_archive()')).rows;
 assert.equal(existing.length,3);assert(existing.every(row=>row.contributor_name===''),'Private profile names are not publication metadata');
 for(const row of existing)for(const key of ['user_id','reviewer_id','role','email','path','bucket','additional_notes','reviewer_notes','current_address'])assert(!(key in row));
 const created=[],types=['culture','story','textile','photo','institution','correction','other'];
 let photo,image,path;
 for(let i=0;i<25;i++){
  const type=i<18?'history':types[i-18];
  const data={...payload,contribution_type:type,title:'Archive entry '+i,description:type==='story'?'Body-only needle \u09a4\u09be\u09ae\u09be\u0987':'Original '+type+' content'};
  await as('authenticated',A);
  const record=(await db.query('select * from public.save_contribution(null,$1,false)',[JSON.stringify(data)])).rows[0];
  if(type==='photo'){
   photo=record.id;path=A+'/'+photo+'/11111111-aaaa-4111-8111-111111111111.webp';
   await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[path]);
   image=(await db.query("select * from public.register_media($1,'contribution-images',$2,'fixture.webp')",[photo,path])).rows[0].id;
   const second=A+'/'+photo+'/22222222-aaaa-4111-8111-111111111111.webp';
   await db.query("insert into storage.objects(bucket_id,name) values('contribution-images',$1)",[second]);
   await db.query("select * from public.register_media($1,'contribution-images',$2,'second.webp')",[photo,second]);
  }
  await db.query('select public.save_contribution($1,$2,true)',[record.id,JSON.stringify(data)]);
  await as('authenticated',M);await db.query("select public.review_contribution($1,'under_review','')",[record.id]);
  await db.query("select public.review_contribution($1,'published','Reviewed')",[record.id]);
  created.push({...record,...data});
 }
 await as('anon');
 const search=(q='',type='',page=0,id=null,images=false)=>db.query('select * from public.published_archive($1,$2,$3,$4,$5)',[q,type,page,id,images]);
 assert.equal((await search('Archive entry 17','history')).rows.length,1);
 const body=(await search('body-ONLY NEEDLE')).rows;assert.equal(body.length,1);assert.equal(body[0].contribution_type,'story');assert.equal(body[0].description,'Body-only needle \u09a4\u09be\u09ae\u09be\u0987');
 assert.equal((await search('%')).rows.length,0,'Search metacharacters are literal, not wildcards');
 for(const type of types)assert((await search('',type)).rows.every(row=>row.contribution_type===type));
 const first=(await search('','history',0)).rows,second=(await search('','history',1)).rows;
 assert.equal(first.length,13);assert.equal(second.length,9);
 const displayed=[...first.slice(0,12),...second];assert.equal(new Set(displayed.map(row=>row.id)).size,21,'Filtering occurs before stable pagination, without duplicate displayed rows');
 assert.equal((await search('','missing')).rows.length,0);
 const photos=(await search('','',0,null,true)).rows;
 assert.equal(photos.length,2);assert.equal(new Set(photos.map(row=>row.id)).size,2);const photoRow=photos.find(row=>row.id===photo);assert(photoRow.image_id,'One image reference per contribution, without duplicate join records');
 assert(!JSON.stringify(photos).includes(A));assert(!JSON.stringify(photos).includes('.webp'));
 image=photoRow.image_id;
 assert.equal((await db.query('select public.resolve_published_image($1,$2) as path',[photo,image])).rows[0].path,null,'Public key alone cannot resolve paths');
 await proxyHeaders('wrong-secret');assert.equal((await db.query('select public.resolve_published_image($1,$2) as path',[photo,image])).rows[0].path,null);
 await proxyHeaders();assert((await db.query('select public.resolve_published_image($1,$2) as path',[photo,image])).rows[0].path.endsWith('.webp'));
 assert.equal((await db.query('select public.resolve_published_image($1,$2) as path',[created[0].id,image])).rows[0].path,null,'Cannot substitute another contribution');
 await db.exec('reset role');await db.query('update public.profiles set public_profile=true where id=$1',[A]);
 await as('anon');assert((await search()).rows.every(row=>row.contributor_name==='Test A'));
 // Every unpublished state is hidden, including from staff calling the public RPC.
 for(const status of ['draft','submitted','under_review','needs_changes','approved','rejected']){
  await db.exec('reset role');await db.query('update public.contributions set status=$1 where id=$2',[status,photo]);
  for(const [role,id] of [['anon',''],['authenticated',M]]){
   await as(role,id);assert.equal((await search('','',0,photo)).rows.length,0);
   await proxyHeaders();assert.equal((await db.query('select public.resolve_published_image($1,$2) as path',[photo,image])).rows[0].path,null);
  }
 }
 console.log('PASS: archive filters/search/body language, pagination, opted-in attribution, published-only detail/gallery, proxy authorization, no duplicate records/paths and unchanged RLS.');
};

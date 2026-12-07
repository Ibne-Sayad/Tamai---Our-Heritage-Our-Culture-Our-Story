const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as})=>{
 await db.exec('reset role');
 const snapshot=async()=>JSON.stringify((await db.query(`select
 (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname in ('public','storage') and tablename not in ('announcements','announcement_events')) as policies,
 (select jsonb_agg(to_jsonb(g)) from information_schema.table_privileges g where table_schema in ('public','storage') and table_name not in ('announcements','announcement_events')) as grants,
 pg_get_functiondef('public.save_contribution(uuid,jsonb,boolean)'::regprocedure) as save_contribution,
 pg_get_functiondef('public.public_member_profile_details(text)'::regprocedure) as public_profile`)).rows);
 const before=await snapshot();await db.exec(fs.readFileSync('supabase/migrations/202612070001_announcements.sql','utf8'));assert.equal(await snapshot(),before,'Existing schema security and RPCs unchanged');
 for(const table of ['announcements','announcement_events'])assert.equal((await db.query('select relrowsecurity from pg_class where oid=$1::regclass',['public.'+table])).rows[0].relrowsecurity,true);
 for(const signature of ['public.save_announcement(uuid,jsonb,boolean,timestamptz)','public.review_announcement(uuid,text,text)','public.pin_announcement(uuid,boolean)','public.public_announcements(integer,uuid,integer,text,boolean)']){
  const fn=(await db.query('select prosecdef,proconfig,pg_get_userbyid(proowner) as owner from pg_proc where oid=$1::regprocedure',[signature])).rows[0];assert.equal(fn.owner,'postgres');assert.equal(fn.prosecdef,true);assert(fn.proconfig.includes('search_path=""'));
  assert.equal((await db.query('select count(*)::int as n from pg_proc p,aclexplode(p.proacl) a where p.oid=$1::regprocedure and a.grantee=0',[signature])).rows[0].n,0,'No PUBLIC execute grants');
 }
 await db.exec(`insert into auth.users(id,raw_user_meta_data) select md5('announcement-test-'||i)::uuid,jsonb_build_object('full_name','Announcement fixture '||i,'role','admin') from generate_series(1,4) i;
 update public.profiles set role='moderator' where id=md5('announcement-test-3')::uuid;
 update public.profiles set role='admin' where id=md5('announcement-test-4')::uuid;`);
 const ids=(await db.query("select id::text from public.profiles where id in(select md5('announcement-test-'||i)::uuid from generate_series(1,4) i) order by full_name")).rows.map(r=>r.id);
 const [owner,other,mod,admin]=ids;
 const payload={category:'village_news',title:'Fixture announcement',body:'Original language body <script>text only</script>',source_information:'PRIVATE SOURCE',permission_basis:'PRIVATE CONSENT BASIS',permission_confirmed:true,family_authorized:false};
 const save=async(data=payload,submit=false,previous=null)=>(await db.query('select * from public.save_announcement($1,$2,$3,$4)',[previous?.id??null,JSON.stringify(data),submit,previous?.updated_at??null])).rows[0];
 const review=async(id,status,notes='')=>(await db.query('select * from public.review_announcement($1,$2,$3)',[id,status,notes])).rows[0];
 const feed=async(args={})=>(await db.query('select * from public.public_announcements($1,$2,$3,$4,$5)',[args.page??0,args.id??null,args.limit??12,args.category??'',args.pinned??false])).rows;
 await as('anon');assert.equal((await feed()).length,0,'Honest empty feed');await assert.rejects(()=>save(),e=>e.code==='42501');await assert.rejects(()=>db.query('select * from public.announcements'),e=>e.code==='42501');
 await as('authenticated',owner);
 let draft=await save({category:'death',title:''});assert.equal(draft.status,'draft');
 await assert.rejects(()=>save({...payload,category:'death'},true),/consent_or_information_required/);
 await assert.rejects(()=>save({...payload,permission_confirmed:false},true),/consent_or_information_required/);
 await assert.rejects(()=>save({...payload,permission_basis:''},true),/consent_or_information_required/);
 await assert.rejects(()=>save({...payload,source_information:''},true),/consent_or_information_required/);
 await assert.rejects(()=>save({...payload,category:'bad'},true));await assert.rejects(()=>save({...payload,title:'x'.repeat(201)}));
 let submitted=await save({...payload,category:'death',family_authorized:true},true,draft);assert.equal(submitted.status,'submitted');
 await assert.rejects(()=>review(submitted.id,'published'),/forbidden/);
 await as('authenticated',other);await assert.rejects(()=>save(payload,false,submitted),/forbidden/);assert.equal((await db.query('select * from public.announcements where id=$1',[submitted.id])).rows.length,0);await assert.rejects(()=>db.query("update public.announcements set status='published' where id=$1",[submitted.id]),e=>e.code==='42501');
 await as('authenticated',mod);assert.equal((await db.query('select * from public.announcements where id=$1',[submitted.id])).rows.length,1);await assert.rejects(()=>review(submitted.id,'published'),/invalid_transition/);
 await assert.rejects(()=>review(submitted.id,'needs_changes'),/notes_required/);await review(submitted.id,'needs_changes','Verify consent source');
 await as('authenticated',owner);submitted=(await db.query('select * from public.announcements where id=$1',[submitted.id])).rows[0];
 const changed=await save({...payload,category:'death',family_authorized:true},false,submitted);await assert.rejects(()=>save(payload,false,submitted),/stale_edit/);
 submitted=await save({...payload,category:'death',family_authorized:true},true,changed);
 await as('authenticated',mod);await review(submitted.id,'under_review');let published=await review(submitted.id,'published','Consent verified');assert(published.published_at);
 await assert.rejects(()=>review(submitted.id,'published'),/invalid_transition/);await assert.rejects(()=>db.query('select public.pin_announcement($1,true)',[published.id]),/forbidden/);
 const self=await save(payload,true);await assert.rejects(()=>review(self.id,'under_review'),/self_review/);await assert.rejects(()=>review(self.id,'published'),/self_review/);
 await as('authenticated',admin);const ownDraft=await save(payload,false);const own=await review(ownDraft.id,'published');assert(own.published_at);
 const incomplete=await save({category:'event'},false);await assert.rejects(()=>review(incomplete.id,'published'),/consent_or_information_required/);
 await as('authenticated',owner);await assert.rejects(()=>save(payload,false,published),/read_only/);const privateDraft=await save(payload,false);const reject=await save(payload,true);
 await as('authenticated',mod);assert.equal((await db.query('select * from public.announcements where id=$1',[privateDraft.id])).rows.length,0);await review(reject.id,'rejected','Not verified');
 await as('authenticated',admin);await assert.rejects(()=>review(privateDraft.id,'published'),/forbidden/);
 const publishedIds=[published.id,own.id];
 for(let i=0;i<26;i++){await as('authenticated',owner);const a=await save({...payload,category:i%2?'good_news':'event',title:'Fixture news '+i},true);await as('authenticated',admin);publishedIds.push((await review(a.id,'published')).id);}
 await db.query('select public.pin_announcement($1,true)',[published.id]);
 const audits=(await db.query("select * from public.announcement_events where announcement_id=$1 order by id",[published.id])).rows;const pinnedEvent=audits.at(-1);assert.equal(pinnedEvent.actor_id,admin);assert.equal(pinnedEvent.from_status,'published');assert.equal(pinnedEvent.to_status,'published');assert.equal(pinnedEvent.before_values.is_pinned,false);assert.equal(pinnedEvent.after_values.is_pinned,true);assert(audits.some(e=>e.from_status==='under_review'&&e.to_status==='published'&&e.actor_id===mod));
 await assert.rejects(()=>db.query('delete from public.announcement_events where announcement_id=$1',[published.id]),e=>e.code==='42501');
 await as('anon');const expected=[...publishedIds].reverse();const all=[];
 for(let page=0;page<3;page++){const rows=await feed({page});assert(rows.length<=13);all.push(...rows.slice(0,12).map(r=>r.id));for(const row of rows){assert.deepEqual(Object.keys(row).sort(),['id','category','title','excerpt','body','published_at','is_pinned'].sort());assert.equal(row.body,'');assert(!JSON.stringify(row).includes('PRIVATE'));}}
 assert.deepEqual(all,expected,'Newest-first ordering and stable 12+1 pagination; pins do not reorder dates');
 assert.equal((await feed({limit:4})).length,5,'Homepage fetches at most four plus sentinel');assert.equal((await feed({limit:2147483647})).length,13);
 assert.equal((await feed({pinned:true})).length,1);assert.equal((await feed({pinned:true}))[0].id,published.id);
 assert((await feed({category:'event'})).every(r=>r.category==='event'));assert.equal((await feed({category:'invalid'})).length,0);
 const detail=(await feed({id:published.id}))[0];assert.equal(detail.body,'Original language body <script>text only</script>');
 for(const id of [self.id,privateDraft.id,reject.id,incomplete.id])assert.equal((await feed({id})).length,0,'All unpublished direct IDs are private');
 await assert.rejects(()=>db.query('select public.pin_announcement($1,true)',[published.id]),e=>e.code==='42501');
 await as('authenticated',other);assert.equal((await db.query('select * from public.announcement_events where announcement_id=$1',[published.id])).rows.length,0);
 console.log('PASS announcements: consent/death authorization, drafts/edits/resubmission, strict reviewer/admin transitions, private direct URLs, scoped audit, admin-only pinning, published projection, newest-first filters and bounded pagination.');
};

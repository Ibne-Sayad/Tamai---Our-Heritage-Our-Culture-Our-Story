const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async({db,as,proxyHeaders})=>{
 await db.exec('reset role');await db.exec(fs.readFileSync('supabase/migrations/202612070005_private_contact.sql','utf8'));
 const users=(await db.query("select md5('announcement-test-'||i)::uuid as id from generate_series(1,4) i order by i")).rows.map(r=>r.id),[owner,other,mod,admin]=users;
 const request=(topic='general',hash='1'.repeat(64),reference='/history',message='Private request needing review',email='private@example.org')=>db.query('select public.submit_contact_request($1,$2,$3,$4,$5)',[topic,message,email,reference,hash]);
 await as('anon');await assert.rejects(()=>request(),/forbidden/);await proxyHeaders();
 for(const [topic,ref,message,email]of [['bad','/history','Valid message',''],['general','/dashboard','Valid message',''],['general','https://evil.test','Valid message',''],['general','/history?token=private','Valid message',''],['general','/history','short',''],['general','/history','Valid message','invalid']])await assert.rejects(()=>request(topic,'1'.repeat(64),ref,message,email),/invalid/);
 await request();await request('privacy');await request('account_deletion');await assert.rejects(()=>request(),/rate_limited/);
 await assert.rejects(()=>db.query('select * from public.contact_requests'),e=>e.code==='42501');await assert.rejects(()=>db.query('select * from public.contact_events'),e=>e.code==='42501');
 for(const actor of [owner,other,mod]){await as('authenticated',actor);assert.equal((await db.query('select * from public.contact_requests')).rows.length,0);assert.equal((await db.query('select * from public.contact_events')).rows.length,0);await assert.rejects(()=>db.query("select public.review_contact_request(gen_random_uuid(),'resolve','')"),/forbidden/);await assert.rejects(()=>db.query("insert into public.contact_requests(topic,message) values('general','PRIVATE DIRECT INSERT')"),e=>e.code==='42501');}
 await as('authenticated',owner);await proxyHeaders();await request('data_export','3'.repeat(64),'','Private account export request','');
 await db.exec('reset role');await db.query("insert into private.announcement_removal_limits(client_hash,created_at) select $1,now()-interval '2 hours' from generate_series(1,10)",['2'.repeat(64)]);
 await as('anon');await proxyHeaders();await assert.rejects(()=>request('general','2'.repeat(64)),/rate_limited/);
 // Contact and announcement removal share the same anti-abuse budget.
 await assert.rejects(()=>db.query("select public.request_announcement_removal(gen_random_uuid(),'affected','Private removal concern','','"+'1'.repeat(64)+"')"),/rate_limited/);
 await as('authenticated',admin);const rows=(await db.query('select * from public.contact_requests order by created_at,id')).rows;assert.equal(rows.length,4);assert(rows.some(r=>r.requester_id===owner&&r.topic==='data_export'));assert(rows.some(r=>r.requester_id===null));const id=rows[0].id;
 await assert.rejects(()=>db.query('update public.contact_requests set status=\'resolved\' where id=$1',[id]),e=>e.code==='42501');await assert.rejects(()=>db.query("select public.review_contact_request($1,'reject','')",[id]),/invalid/);
 await db.query("select public.review_contact_request($1,'review','Investigating')",[id]);await db.query("select public.review_contact_request($1,'reject','Authority not established')",[id]);await assert.rejects(()=>db.query("select public.review_contact_request($1,'resolve','')",[id]),/invalid_transition/);
 const events=(await db.query('select * from public.contact_events where request_id=$1 order by id',[id])).rows;assert.equal(events.length,3);assert.equal(events[2].actor_id,admin);assert.equal(events[2].before_values.status,'under_review');assert.equal(events[2].after_values.status,'rejected');assert.equal(events[2].after_values.review_notes,'Authority not established');await assert.rejects(()=>db.query('delete from public.contact_events'),e=>e.code==='42501');
 await as('anon');await assert.rejects(()=>db.query("select public.review_contact_request($1,'resolve','')",[id]),e=>e.code==='42501');
 console.log('PASS private contact SQL: secret-gated guest intake, validated topics/text/reference/email, shared hourly/daily rate limits, authenticated identity, admin-only RLS/decisions, append-only private audit and no direct writes.');
};

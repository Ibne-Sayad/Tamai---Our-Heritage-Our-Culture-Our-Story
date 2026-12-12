const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const file='src/app/api/community/avatars/[key]/route.ts';
const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
(async()=>{
 const sharp=require('sharp'),helper={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/image-thumbnail.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports:helper,require:id=>require(id),Buffer,Blob,Uint8Array,URL});
 const key='a'.repeat(32),secret='test-only-server-secret-at-least-32-characters';
 let calls=0,path='private-owner-uuid/original.webp',rpcError=null,downloadError=null,blob=new Blob([await sharp({create:{width:1024,height:512,channels:3,background:'#24483c'}}).webp().toBuffer()],{type:'image/webp'}),throwError=false;
 const env={COMMUNITY_AVATAR_PROXY_SECRET:secret};
 const exports={};
 vm.runInNewContext(code,{exports,process:{env},Response,require:id=>{
  if(id==='@/lib/image-thumbnail')return helper;
  assert.equal(id,'@/lib/supabase/server');
  return {serverSupabase:async headers=>{
   calls++;assert.equal(headers['x-tamai-avatar-proxy'],secret);
   if(throwError)throw Error('private data must never reach response');
   return {rpc:async(name,args)=>{assert.equal(name,'resolve_community_avatar');assert.equal(args.p_member_key,key);return {data:path,error:rpcError};},
    storage:{from:bucket=>{assert.equal(bucket,'avatars');return {download:async original=>{assert.equal(original,path);return {data:blob,error:downloadError};}};}}};
  }};
 }});
 const get=(id=key,query='')=>exports.GET(new Request('https://example.invalid'+query),{params:Promise.resolve({key:id})});
 let r=await get();assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/webp');
 assert.match(r.headers.get('Cache-Control'),/no-store/);assert.equal(r.headers.get('Location'),null);
 assert.equal((await sharp(Buffer.from(await r.arrayBuffer())).metadata()).width,320);assert(!JSON.stringify([...r.headers]).includes(path));
 r=await get(key,'?w=960');assert.equal(r.status,200);assert.equal((await sharp(Buffer.from(await r.arrayBuffer())).metadata()).width,960);
 assert.equal((await get(key,'?w=10000')).status,404);assert.equal((await get(key,'?w=320&w=960')).status,404);
 const original=blob;blob=new Blob(['malformed bytes'],{type:'image/webp'});assert.equal((await get()).status,404);blob=original;
 const before=calls;for(const id of ['../secret','a'.repeat(31),'a'.repeat(33),'uuid/path'])assert.equal((await get(id)).status,404);assert.equal(calls,before);
 delete env.COMMUNITY_AVATAR_PROXY_SECRET;assert.equal((await get()).status,503);env.COMMUNITY_AVATAR_PROXY_SECRET=secret;
 path=null;assert.equal((await get()).status,404);path='private-owner-uuid/original.webp';
 rpcError={message:path};r=await get();assert.equal(r.status,404);assert.equal(await r.text(),'');rpcError=null;
 downloadError={message:path};assert.equal((await get()).status,404);downloadError=null;
 blob=new Blob(['<svg/>'],{type:'image/svg+xml'});assert.equal((await get()).status,404);
 blob=new Blob([new Uint8Array(2*1024*1024+1)],{type:'image/webp'});assert.equal((await get()).status,404);
 throwError=true;r=await get();assert.equal(r.status,404);assert.equal(await r.text(),'');
 console.log('PASS: avatar proxy validates references, hides paths/secrets/errors, forbids redirects and caching, and fails closed.');
})().catch(error=>{console.error(error);process.exit(1);});

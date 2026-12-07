const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),crypto=require('node:crypto'),sharp=require('sharp');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,require:id=>id in deps?deps[id]:require(id),process:{env:{}},Request,Response,Blob,Buffer,URL,Uint8Array});return exports;}
(async()=>{
 const config=load('next.config.ts').default,{hasLocalMatch}=require('next/dist/shared/lib/match-local-pattern');
 const match=url=>hasLocalMatch(config.images.localPatterns,url);
 for(const url of ['/media/test.123456789abc.webp','/editorial/cleared.webp','/_next/static/media/test.123.png','/Old%20Tamai%20Flood%20Heritage%20Montage.png'])assert(match(url),url);
 for(const url of ['/api/community/avatars/'+ 'a'.repeat(32),'/api/community/contributions/id/images/id','/dashboard/private.png','/editorial/cleared.webp?token=secret'])assert(!match(url),url);
 assert.deepEqual(Array.from(config.images.formats),['image/avif','image/webp']);assert.equal(config.images.minimumCacheTTL,3600);
 const media=load('src/content/editorial-media.ts').optimizedEditorialMedia;let originalBytes=0,optimizedBytes=0;
 const inputs={landmark:'Tamai Landmark Vintage Textile Collage.png',oldTamai:'Old Tamai Flood Heritage Montage.png',weaving:'tamai-weaving-looms.webp',village:'tamai-village-yarn-drying.webp',institutions:'tamai-qawmi-madrasa-institutions.webp',culture:'tamai-school-cultural-festival.webp'};
 for(const [id,asset]of Object.entries(media)){
  const bytes=fs.readFileSync('public'+asset.src),metadata=await sharp(bytes).metadata(),original=await sharp('public/'+inputs[id]).metadata();
  assert(asset.src.includes(crypto.createHash('sha256').update(bytes).digest('hex').slice(0,12)));assert.equal(metadata.width,asset.width);assert.equal(metadata.height,asset.height);assert.equal(metadata.width/metadata.height,original.width/original.height);assert(asset.blurDataURL.length<1500);originalBytes+=fs.statSync('public/'+inputs[id]).size;optimizedBytes+=bytes.length;
 }
 assert(optimizedBytes<originalBytes/3);
 const helper=load('src/lib/image-thumbnail.ts');
 for(const w of [320,640,960])assert.equal(helper.thumbnailWidth(new Request('https://local/image?w='+w)),w);
 assert.equal(helper.thumbnailWidth(new Request('https://local/image')),undefined);
 for(const query of ['w=10000','w=-1','w=640&w=960','w=640.0','w=','w=../private'])assert.throws(()=>helper.thumbnailWidth(new Request('https://local/image?'+query)));
 const png=await sharp({create:{width:1600,height:1000,channels:3,background:'#24483c'}}).png().toBuffer(),file=new Blob([png],{type:'image/png'});
 for(const width of [320,640,960]){const output=await helper.imageThumbnail(file,width),m=await sharp(Buffer.from(await output.arrayBuffer())).metadata();assert.equal(m.format,'webp');assert.equal(m.width,width);assert.equal(m.height,width*1000/1600);}
 await assert.rejects(()=>helper.imageThumbnail(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'],{type:'image/png'}),320));
 const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',image='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';let allowed=true,rpcCalls=0,transforms=0;
 // The loader normally isolates env; inject only this non-secret fixture in the route VM.
 const source=fs.readFileSync('src/app/api/community/contributions/[id]/images/[image]/route.ts','utf8'),exports={};
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Response,process:{env:{COMMUNITY_AVATAR_PROXY_SECRET:'test-only-server-secret-at-least-32-characters'}},require:name=>{
  if(name==='@/lib/image-thumbnail')return {...helper,imageThumbnail:async(...args)=>{transforms++;assert(allowed);return helper.imageThumbnail(...args);}};
  assert.equal(name,'@/lib/supabase/server');return {serverSupabase:async()=>({rpc:async()=>{rpcCalls++;return {data:allowed?'private-owner/path.png':null,error:null};},storage:{from:()=>({download:async()=>({data:file,error:null})})}})};
 }});
 const get=query=>exports.GET(new Request('https://local/image'+query),{params:Promise.resolve({id,image})});
 let r=await get('?w=320');assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/webp');assert.match(r.headers.get('Cache-Control'),/private, no-store/);assert(!JSON.stringify([...r.headers]).includes('private-owner'));assert.equal(transforms,1);
 const before=rpcCalls;assert.equal((await get('?w=10000')).status,404);assert.equal(rpcCalls,before);
 allowed=false;r=await get('?w=320');assert.equal(r.status,404);assert.equal(transforms,1);assert.match(r.headers.get('Cache-Control'),/no-store/);
 const origin=process.argv[2];if(origin){
  for(const [src,pattern]of [[media.landmark.src,/max-age=31536000.*immutable/],['/Old%20Tamai%20Flood%20Heritage%20Montage.png',/max-age=3600/]]){const response=await fetch(origin+src,{method:'HEAD'});assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),pattern);}
  for(const type of ['image/webp','image/avif']){const url=origin+'/_next/image?url='+encodeURIComponent(media.landmark.src)+'&w=640&q=75';const response=await fetch(url,{headers:{accept:type}});assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),type);assert.match(response.headers.get('vary'),/Accept/i);assert((await response.arrayBuffer()).byteLength<100000);}
  for(const src of ['/api/community/avatars/invalid','/api/community/contributions/invalid/images/invalid']){const response=await fetch(origin+src);assert.equal(response.status,404);assert.match(response.headers.get('cache-control'),/no-store/);const blocked=await fetch(origin+'/_next/image?url='+encodeURIComponent(src)+'&w=640&q=75');assert.equal(blocked.status,400);}
  const response=await fetch(origin+'/dashboard',{redirect:'manual'});assert.equal(response.status,307);assert.match(response.headers.get('cache-control'),/private.*no-store/);
 }
 console.log(`PASS media: ${Math.round((1-optimizedBytes/originalBytes)*100)}% smaller editorial delivery assets; preserved ratios/originals, hash invalidation, placeholders, bounded thumbnails, authorization before transform, optimizer/private-cache isolation${origin?', real AVIF/WebP and Cache-Control headers':''}.`);
})().catch(error=>{console.error(error);process.exit(1);});

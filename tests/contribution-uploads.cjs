// Local validation/transport checks; no hosted requests or browser codec claims.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const {File}=require('node:buffer');
const {webcrypto}=require('node:crypto');
let width=3200,height=1600,closed=0,uploaded,transportError=null,configured=true;
const canvas={width:0,height:0,getContext:()=>({drawImage(){}}),toBlob:callback=>callback(new Blob(['encoded'],{type:'image/webp'}))};
const client={storage:{from:bucket=>({upload:async(path,file,options)=>{
 uploaded={bucket,path,file,options};return {error:transportError};
}})}};
const exportsObject={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/supabase/uploads.ts','utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,{
 exports:exportsObject,require:()=>({browserSupabase:()=>configured?client:null}),
 Uint8Array,TextDecoder,Blob,Error,crypto:webcrypto,
 createImageBitmap:async()=>({width,height,close(){closed++;}}),
 document:{createElement:()=>canvas}
});
const {prepareUpload,uploadObject}=exportsObject;
const pdf=new File(['%PDF-1.7\nfixture'], 'source.pdf',{type:'application/pdf'});
const image=(bytes,type)=>new File([new Uint8Array(bytes)],'source',{type});
(async()=>{
 assert.equal((await prepareUpload(pdf)).file,pdf);
 assert.equal((await prepareUpload(pdf)).extension,'pdf');
 for(const file of [new File([],'empty.pdf',{type:'application/pdf'}),new File(['fake'],'fake.pdf',{type:'application/pdf'}),new File(['text'],'text.txt',{type:'text/plain'}),image([1,2,3],'image/jpeg'),new File([new Uint8Array(10*1024*1024+1)],'large.pdf',{type:'application/pdf'}),new File([new Uint8Array(5*1024*1024+1)],'large.jpg',{type:'image/jpeg'})]){
  await assert.rejects(()=>prepareUpload(file),/^Error: file$/);
 }
 for(const [bytes,type] of [[[255,216,255],'image/jpeg'],[[137,80,78,71],'image/png'],[[82,73,70,70,0,0,0,0,87,69,66,80],'image/webp']]){
  assert.equal((await prepareUpload(image(bytes,type))).extension,'webp');
  assert.equal(canvas.width,1600);assert.equal(canvas.height,800);
 }
 assert.equal(closed,3);
 width=10000;height=5000;
 await assert.rejects(()=>prepareUpload(image([255,216,255],'image/jpeg')),/^Error: file$/);
 assert.equal(closed,4,'Oversized decoded images release their bitmap');
 const path=await uploadObject('contribution-documents','owner/contribution',pdf);
 assert.match(path,/^owner\/contribution\/[0-9a-f-]{36}\.pdf$/);
 assert.equal(uploaded.bucket,'contribution-documents');assert.equal(uploaded.file,pdf);
 assert.equal(uploaded.options.upsert,false);assert.equal(uploaded.options.contentType,'application/pdf');
 transportError=new Error('upload unavailable');
 await assert.rejects(()=>uploadObject('contribution-documents','owner/contribution',pdf),/upload unavailable/);
 transportError={statusCode:'409',message:'Duplicate'};
 assert.equal(await uploadObject('contribution-documents','owner/contribution',pdf,false,{id:'stable-id',prepared:{file:pdf,extension:'pdf'}}),'owner/contribution/stable-id.pdf');
 assert.equal(uploaded.options.upsert,false,'Retries must never overwrite stored evidence');
 await assert.rejects(()=>uploadObject('contribution-documents','owner/contribution',pdf),error=>error.statusCode==='409','Ordinary avatar/uploads must not silently accept duplicates');
 configured=false;await assert.rejects(()=>uploadObject('contribution-documents','owner/contribution',pdf),/setup/);
 console.log('PASS: contribution image/PDF validation, resizing, bitmap cleanup, private owner paths and upload error propagation (mocked transport/codecs).');
})().catch(error=>{console.error(error);process.exit(1);});

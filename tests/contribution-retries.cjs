const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
let uploads=0,registrations=0,registered=null,failUpload=false,failRegister=false,loseResponse=false;
const paths=[];
const exportsObject={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/contribution-attachments.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{
 exports:exportsObject,require:()=>({uploadObject:async(bucket,folder,file,avatar,retry)=>{
  uploads++;const path=folder+'/'+retry.id+'.pdf';paths.push(path);if(failUpload){failUpload=false;throw new Error('interrupted upload');}return path;
 }})
});
const client={from:()=>({select(){return this;},eq(){return this;},maybeSingle:async()=>({data:registered,error:null})}),rpc:()=>({single:async()=>{
 registrations++;if(failRegister)return{error:new Error('offline')};registered={id:'media',bucket:'contribution-documents',path:paths.at(-1)};
 return loseResponse?{error:new Error('lost registration response')}:{data:registered,error:null};
}})};
const item=()=>({id:'stable-uuid',file:{type:'application/pdf',name:'source.pdf'},prepared:{file:{},extension:'pdf'},preview:''});
(async()=>{
 const attachment=item();failUpload=true;
 await assert.rejects(()=>exportsObject.attachPending(client,'draft','owner',attachment),/interrupted/);
 failRegister=true;await assert.rejects(()=>exportsObject.attachPending(client,'draft','owner',attachment),/offline/);
 failRegister=false;loseResponse=true;
 const result=await exportsObject.attachPending(client,'draft','owner',attachment);assert.equal(result.id,'media');
 assert.equal(uploads,2,'Successful Storage upload is retained after registration failure');
 assert.equal(new Set(paths).size,1,'Unknown upload outcome retries the same immutable object path');
 assert.equal(registrations,2,'Lost registration response is recovered via existing metadata');
 await exportsObject.attachPending(client,'draft','owner',attachment);
 assert.equal(uploads,2);assert.equal(registrations,2,'Known media is never registered twice');
 console.log('PASS: interrupted transfers, stable object identities, retained uploads, lost RPC responses and duplicate-free retries.');
})().catch(error=>{console.error(error);process.exit(1);});

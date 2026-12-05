// Exercise actual editor handlers with local hooks and Supabase transport doubles.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function load(path,requires){
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>requires[id],Error});return exports;
}
const {communityTranslations}=load('src/content/community.ts',{});
function mount(locale,initial,initialMedia=[]){
 const state=[],effects=[],pending=[];let cursor=0,effectCursor=0,tree;
 const calls=[],routes=[];let media=initialMedia,registrationError=false,cleanupThrows=false,uploadFails=false;
 const react={
  useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value;}];},
  useEffect(fn,deps){const i=effectCursor++;if(!effects[i]||deps.some((d,j)=>d!==effects[i].deps[j])){effects[i]?.cleanup?.();effects[i]={deps};pending.push(()=>{effects[i].cleanup=fn();});}}
 };
 const record={id:'contribution-id',status:'draft',title:'Saved draft',description:'Original text',source_information:'Source',good_faith:true,rights_confirmed:true,contribution_type:'history'};
 const client={
  from(){return{select(){return this;},eq(){return this;},order:async()=>({data:[...media],error:null})};},
  rpc(name,args){calls.push({name,args});const result=name==='save_contribution'?{data:{...record,...args.p_data,status:args.p_submit?'submitted':'draft'},error:null}:name==='register_media'?{data:{id:'media-id',bucket:args.p_bucket,path:args.p_path,original_name:args.p_name},error:registrationError?new Error('registration failed'):null}:{error:null};return name==='remove_media'?Promise.resolve(result):{single:async()=>result};},
  storage:{from:bucket=>({remove:async paths=>{calls.push({name:'storage.remove',bucket,paths});if(cleanupThrows)throw new Error('cleanup offline');return{error:null};}})}
 };
 const PrivateMedia=()=>null;
 const jsx=(type,props)=>({type,props});
 const {ContributionEditor}=load('src/components/contribution-editor.tsx',{
  react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{},'next/navigation':{useRouter:()=>({replace:path=>routes.push(path)})},
  '@/lib/supabase/client':{browserSupabase:()=>client},
  '@/lib/supabase/uploads':{uploadObject:async(bucket,folder,file)=>{calls.push({name:'upload',bucket,folder,file});if(uploadFails)throw new Error('file');return folder+'/random.'+(file.type==='application/pdf'?'pdf':'webp');}},
  '@/types/community':{contributionTypes:['history']},'./language-provider':{useLanguage:()=>({copy:{community:communityTranslations[locale],public:{contribution:{types:['History']}}}})},
  './auth-provider':{useAuth:()=>({user:{id:'owner-id'},loading:false})},'./community-shared':{PrivateMedia}
 });
 function render(){cursor=0;effectCursor=0;tree=ContributionEditor({initial});while(pending.length)pending.shift()();return tree;}
 function nodes(node){if(!node||typeof node!=='object')return[];if(Array.isArray(node))return node.flatMap(n=>nodes(n));return[node,...nodes(node.props?.children)];}
 const find=predicate=>nodes(tree).find(predicate);
 const fileInput=()=>find(n=>n.type==='input'&&n.props.type==='file');
 const status=()=>find(n=>n.props?.role==='status')?.props.children;
 async function select(type){return fileInput().props.onChange({target:{files:[{type,name:type==='application/pdf'?'source.pdf':'image.jpg'}],value:'selected'}});}
 render();
 return{render,find,fileInput,status,select,calls,routes,PrivateMedia,record,setMedia:value=>{media=value;},failRegistration:()=>{registrationError=true;cleanupThrows=true;},failUpload:()=>{uploadFails=true;}};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale],app=mount(locale);
  assert.equal(app.fileInput().props.disabled,true,'Unsaved contributions cannot upload');
  app.find(n=>n.type==='button'&&n.props.children===t.saveDraft).props.onClick();
  await tick();app.render();await tick();app.render();
  assert.equal(app.fileInput().props.disabled,false,'Saving a draft enables upload');
  assert.deepEqual(app.routes,['/dashboard/contributions/contribution-id']);
  for(const type of ['image/jpeg','application/pdf']){
   const operation=app.select(type);app.render();
   assert.equal(app.status(),t.uploading);assert.equal(app.fileInput().props.disabled,true);
   await operation;app.render();assert.equal(app.status(),t.uploaded);
   const upload=app.calls.filter(c=>c.name==='upload').at(-1);
   assert.equal(upload.folder,'owner-id/contribution-id');
   assert.equal(upload.bucket,type==='application/pdf'?'contribution-documents':'contribution-images');
  }
  assert(app.find(n=>n.type===app.PrivateMedia&&n.props.image),'Image thumbnail uses private signed preview');
  assert(app.find(n=>n.type===app.PrivateMedia&&n.props.bucket==='contribution-documents'&&!n.props.image),'PDF has private open/preview link');
  await app.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();app.render();
  assert(app.calls.some(c=>c.name==='remove_media'));assert(app.calls.some(c=>c.name==='storage.remove'));
  app.failRegistration();await assert.doesNotReject(()=>app.select('application/pdf'));app.render();
  assert.equal(app.status(),t.uploadError,'Cleanup failure must not swallow original upload error');
  assert.equal(app.fileInput().props.disabled,false,'A failed upload permits retry');
  const invalid=mount(locale,{...app.record});await tick();invalid.render();invalid.failUpload();
  await invalid.select('image/jpeg');invalid.render();assert.equal(invalid.status(),t.fileError);
  const reopened=mount(locale,{...app.record},[{id:'persisted',bucket:'contribution-documents',path:'owner-id/contribution-id/saved.pdf',original_name:'saved.pdf'}]);
  // Remount performs a fresh owner-scoped attachment query, as the route does.
  await tick();reopened.render();
  assert(reopened.find(n=>n.type===reopened.PrivateMedia&&n.props.label==='saved.pdf'),'Reopening loads saved attachments');
  const locked=mount(locale,{...app.record,status:'submitted'});await tick();locked.render();
  assert.equal(locked.fileInput().props.disabled,true);assert(!locked.find(n=>n.type==='button'&&n.props.children===t.remove));
 }
 console.log('PASS: EN/BN save-to-upload, progress/success, image/PDF previews, removal, failure/retry and submitted-state locking (mocked transport).');
})().catch(error=>{console.error(error);process.exit(1);});

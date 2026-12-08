// Exercise actual editor handlers with local hooks and Supabase transport doubles.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function load(path,requires){
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>id==='./policy-links'?{PolicyLinks:()=>null}:requires[id],Error,window:{addEventListener(){},removeEventListener(){}},URL:{createObjectURL:()=>"blob:preview",revokeObjectURL(){}},crypto:{randomUUID:()=>"file-"+Math.random()}});return exports;
}
const {communityTranslations}=load('src/content/community.ts',{});
function mount(locale,initial,initialMedia=[],adminMode=false){
 const state=[],effects=[],pending=[];let cursor=0,effectCursor=0,tree;
 const calls=[],routes=[];let media=initialMedia,registrationError=false,cleanupThrows=false,uploadFails=false,serial=0;
 const react={
  useRef(initial){const i=cursor++;if(!(i in state))state[i]={current:initial};return state[i];},
  useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return[state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value;}];},
  useEffect(fn,deps){const i=effectCursor++;if(!effects[i]||deps.some((d,j)=>d!==effects[i].deps[j])){effects[i]?.cleanup?.();effects[i]={deps};pending.push(()=>{effects[i].cleanup=fn();});}}
 };
 const record={id:'contribution-id',status:'draft',title:'Saved draft',description:'Original text',source_information:'Source',good_faith:true,rights_confirmed:true,contribution_type:'history'};
 const client={
  from(){return{select(){return this;},eq(){return this;},order:async()=>({data:[...media],error:null})};},
  rpc(name,args){calls.push({name,args});const result=['save_contribution','admin_edit_contribution'].includes(name)?{data:{...record,...args.p_data,status:adminMode?initial.status:args.p_submit?'submitted':'draft'},error:null}:name==='register_media'?{data:{id:'media-id',bucket:args.p_bucket,path:args.p_path,original_name:args.p_name},error:registrationError?new Error('registration failed'):null}:{error:null};return ['remove_media','admin_remove_media'].includes(name)?Promise.resolve(result):{single:async()=>result};},
  storage:{from:bucket=>({remove:async paths=>{calls.push({name:'storage.remove',bucket,paths});if(cleanupThrows)throw new Error('cleanup offline');return{error:null};}})}
 };
 const PrivateMedia=()=>null;
 const jsx=(type,props)=>({type,props});
 const {ContributionEditor}=load('src/components/contribution-editor.tsx',{
  react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{},'next/navigation':{useRouter:()=>({replace:path=>routes.push(path),push:path=>routes.push(path),refresh:()=>routes.push('refresh')})},
  '@/lib/supabase/client':{browserSupabase:()=>client},
  '@/lib/supabase/uploads':{prepareUpload:async file=>{if(file.type==='bad')throw new Error('file');return{file,extension:file.type==='application/pdf'?'pdf':'webp'};}},
  '@/lib/contribution-attachments':{attachPending:async(c,id,owner,item,admin)=>{calls.push({name:'upload',admin,bucket:item.file.type==='application/pdf'?'contribution-documents':'contribution-images',folder:owner+'/'+id});if(registrationError)throw new Error('interrupted');return{id:'media-'+(++serial),bucket:item.file.type==='application/pdf'?'contribution-documents':'contribution-images',path:owner+'/'+id+'/'+item.id,original_name:item.file.name};}},
  '@/types/community':{contributionTypes:['history']},'./language-provider':{useLanguage:()=>({copy:{community:communityTranslations[locale],public:{contribution:{types:['History']}}}})},
  './auth-provider':{useAuth:()=>({user:{id:'owner-id'},loading:false})},'./community-shared':{PrivateMedia}
 });
 function render(){cursor=0;effectCursor=0;tree=ContributionEditor({initial,adminMode});while(pending.length)pending.shift()();return tree;}
 function nodes(node){if(!node||typeof node!=='object')return[];if(Array.isArray(node))return node.flatMap(n=>nodes(n));return[node,...nodes(node.props?.children)];}
 const find=predicate=>nodes(tree).find(predicate);
 const fileInput=()=>find(n=>n.type==='input'&&n.props.type==='file');
 const status=()=>{const value=find(n=>n.props?.role==='status')?.props.children;return Array.isArray(value)?value.filter(v=>typeof v==='string').join(''):value;};
 async function select(type){fileInput().props.onChange({target:{files:[{type,name:type==='application/pdf'?'source.pdf':'image.jpg',size:10,lastModified:1}],value:'selected'}});await tick();render();}
 async function save(submit=false){if(submit)find(n=>n.type==='form').props.onSubmit({preventDefault(){}});else find(n=>n.type==='button'&&n.props.children===(adminMode?communityTranslations[locale].saveChanges:communityTranslations[locale].saveDraft)).props.onClick();await tick();render();}
 function fill(){for(const n of nodes(tree)){if(n.type==='input'&&n.props.required)n.props.onChange({target:{value:'Title'}});if(n.type==='textarea'&&n.props.required)n.props.onChange({target:{value:'Source and story'}});if(n.type==='input'&&n.props.type==='checkbox')n.props.onChange({target:{checked:true}});}render();}

 render();
 return{render,find,fileInput,status,select,save,fill,calls,routes,PrivateMedia,record,setMedia:value=>{media=value;},failRegistration:()=>{registrationError=true;cleanupThrows=true;},failUpload:()=>{uploadFails=true;}};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale],app=mount(locale);
  for(const owner of ['owner-id','other-author'])for(const status of ['submitted','under_review','approved']){
   const initial={id:'contribution-id',user_id:owner,status,title:'Title',description:'Original text',source_information:'Source',good_faith:true,rights_confirmed:true,contribution_type:'history',updated_at:'2026-12-06T00:00:00Z'};
   const item={id:'persisted',bucket:'contribution-documents',path:owner+'/contribution-id/saved.pdf',original_name:'saved.pdf'};
   const admin=mount(locale,initial,[item],true);await tick();admin.render();
   assert.equal(admin.fileInput().props.disabled,false);
   assert(admin.find(n=>n.type==='button'&&n.props.children===t.cancel));
   assert(!admin.find(n=>n.type==='button'&&n.props.children===t.submitReview));
   assert(admin.find(n=>n.type==='input'&&n.props.type==='checkbox').props.disabled);
   await admin.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();admin.render();
   assert.equal(admin.calls.length,0,'Removal is queued until Save Changes');
   await admin.select('image/jpeg');await admin.select('application/pdf');
   assert.equal(admin.calls.length,0,'Admin selection remains local until save');
   await admin.save();assert.equal(admin.status(),t.changesSaved);
   assert.equal(admin.calls[0].name,'admin_edit_contribution');assert.equal(admin.calls[0].args.p_updated_at,initial.updated_at);
   assert(!admin.calls.some(c=>c.name==='save_contribution'));
   const removalIndex=admin.calls.findIndex(c=>c.name==='admin_remove_media'),deleteIndex=admin.calls.findIndex(c=>c.name==='storage.remove');assert(removalIndex>=0&&removalIndex<deleteIndex);
   assert(admin.calls.filter(c=>c.name==='upload').every(c=>c.folder===owner+'/contribution-id'&&c.admin===true));
   assert(admin.routes.includes('refresh'));
   const cancel=mount(locale,initial,[item],true);await tick();cancel.render();await cancel.select('image/jpeg');
   cancel.find(n=>n.type==='button'&&n.props.children===t.cancel).props.onClick();assert.equal(cancel.calls.length,0);assert.equal(cancel.routes[0],'/admin/contribution-id');
  }
  const published=mount(locale,{...app.record,status:'published'},[],true);await tick();published.render();assert.equal(published.fileInput().props.disabled,true);await published.save();assert.equal(published.calls.length,0);

  assert.equal(app.fileInput().props.disabled,false,'New contributions can select files');
  await app.select('image/jpeg');await app.select('application/pdf');
  assert.equal(app.calls.length,0,'Selection does not upload before saving');
  assert(app.find(n=>n.type==='img'&&n.props.src==='blob:preview'));
  app.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();await tick();app.render();
  assert.equal(app.calls.length,0,'Unsaved files can be removed locally');
  await app.select('image/jpeg');
  await app.save(true);assert.equal(app.status(),t.confirmRequired);assert.equal(app.calls.length,0);
  app.fill();await app.save();
  assert.equal(app.calls[0].name,'save_contribution');assert.equal(app.calls[0].args.p_submit,false);
  assert.equal(app.calls.filter(c=>c.name==='upload').length,2);
  assert.equal(app.status(),t.draftSaved);assert.equal(app.routes.length,1);
  assert(app.find(n=>n.type===app.PrivateMedia&&n.props.image));
  assert(app.find(n=>n.type===app.PrivateMedia&&n.props.bucket==='contribution-documents'));
  await app.save(true);assert.equal(app.status(),t.submitted);
  assert.equal(app.calls.filter(c=>c.name==='upload').length,2,'Retry/save does not reupload completed files');
  assert.equal(app.calls.at(-1).args.p_submit,true);assert.equal(app.fileInput().props.disabled,true);
  const failure=mount(locale);failure.fill();await failure.select('application/pdf');failure.failRegistration();
  await failure.save(true);assert.equal(failure.status(),t.uploadError);
  assert(!failure.calls.some(c=>c.name==='save_contribution'&&c.args.p_submit),'Failed attachments prevent submission');
  assert.equal(failure.routes.length,0,'Failures do not navigate away and discard pending files');
  const invalid=mount(locale);await invalid.select('bad');assert.equal(invalid.status(),t.fileError);
  const reopened=mount(locale,{...app.record},[{id:'persisted',bucket:'contribution-documents',path:'owner-id/contribution-id/saved.pdf',original_name:'saved.pdf'}]);
  await tick();reopened.render();assert(reopened.find(n=>n.type===reopened.PrivateMedia&&n.props.label==='saved.pdf'));
  await reopened.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();reopened.render();
  assert(reopened.calls.some(c=>c.name==='remove_media'));assert(reopened.calls.some(c=>c.name==='storage.remove'));
  const full=mount(locale,{...app.record},Array.from({length:7},(_,i)=>({id:String(i),bucket:'contribution-documents'})));await tick();full.render();await full.select('application/pdf');assert.equal(full.status(),t.limit);
 }
 console.log('PASS: EN/BN admin own/other save/cancel, queued removals, preserved owner upload paths and published read-only; contributor selection before saving, local preview/removal, save-upload-submit order, validation, failed-upload retention, no repeat completed uploads, reopen/remove and seven-file limit.');
})().catch(error=>{console.error(error);process.exit(1);});

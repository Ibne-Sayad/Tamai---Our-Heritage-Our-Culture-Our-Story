// Exercise actual editor handlers with local hooks and Supabase transport doubles.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function load(path,requires){
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:id=>(id==='@/content/contribution-categories'||id==='./contribution-categories')?require('./fixture-modules.js').contributionCategories:id==='@/content/consent'?load('src/content/consent.ts',{}):id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:id==='@/content/publishing'?load('src/content/publishing.ts',{}):id==='./policy-links'?{PolicyLinks:()=>null}:requires[id],Error,window:{addEventListener(){},removeEventListener(){}},URL:{createObjectURL:()=>"blob:preview",revokeObjectURL(){}},crypto:{randomUUID:()=>"file-"+Math.random()}});return exports;
}
const {communityTranslations}=load('src/content/community.ts',{});
function mount(locale,initial,initialMedia=[],adminMode=false,role='user'){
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
  '@/app/contribution-actions':{refreshContribution:async()=>{},finalizeContribution:async(id,data,publish)=>{calls.push({name:'finalize_contribution',args:{p_id:id,p_data:data,p_publish:publish}});return{ok:true,record:{...record,...data,status:publish?'published':'submitted'}};}},'@/lib/supabase/client':{browserSupabase:()=>client},
  '@/lib/supabase/uploads':{prepareUpload:async file=>{if(file.type==='bad')throw new Error('file');return{file,extension:file.type==='application/pdf'?'pdf':'webp'};}},
  '@/lib/contribution-attachments':{attachPending:async(c,id,owner,item,admin)=>{calls.push({name:'upload',admin,bucket:item.file.type==='application/pdf'?'contribution-documents':'contribution-images',folder:owner+'/'+id});if(registrationError)throw new Error('interrupted');return{id:'media-'+(++serial),bucket:item.file.type==='application/pdf'?'contribution-documents':'contribution-images',path:owner+'/'+id+'/'+item.id,original_name:item.file.name};}},
  '@/types/community':{contributionTypes:['history']},'./language-provider':{useLanguage:()=>({locale,copy:{community:communityTranslations[locale],public:{contribution:{types:['History']}}}})},
  './auth-provider':{useAuth:()=>({user:{id:'owner-id'},profile:{id:'owner-id',role},loading:false})},'./community-shared':{PrivateMedia}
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
 return{nodes:()=>nodes(tree),render,find,fileInput,status,select,save,fill,calls,routes,PrivateMedia,record,setMedia:value=>{media=value;},recover:()=>{registrationError=false;cleanupThrows=false;},failRegistration:()=>{registrationError=true;cleanupThrows=true;},failUpload:()=>{uploadFails=true;}};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale],p=load('src/content/publishing.ts',{}).publishingUi[locale];
  for(const owner of ['owner-id','other-author'])for(const status of ['submitted','under_review','approved','published','archived','unpublished']){
   const initial={id:'contribution-id',user_id:owner,status,title:'Title',description:'Original text',source_information:'Source',good_faith:true,rights_confirmed:true,contribution_type:'history',updated_at:'2026-12-06T00:00:00Z'};
   const item={id:'persisted',bucket:'contribution-documents',path:owner+'/contribution-id/saved.pdf',original_name:'saved.pdf'};
   const admin=mount(locale,initial,[item],true);await tick();admin.render();assert.equal(admin.fileInput().props.disabled,false);
   await admin.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();admin.render();await admin.select('image/jpeg');assert.equal(admin.calls.length,0,'Admin edits/uploads remain staged until Save Changes');await admin.save();assert.equal(admin.status(),t.changesSaved);
   assert.equal(admin.calls[0].name,'admin_edit_contribution');assert.equal(admin.calls[0].args.p_updated_at,initial.updated_at);assert(!admin.calls.some(c=>c.name==='save_contribution'));
   assert(admin.calls.findIndex(c=>c.name==='admin_remove_media')<admin.calls.findIndex(c=>c.name==='storage.remove'));
   assert(admin.calls.filter(c=>c.name==='upload').every(c=>c.folder===owner+'/contribution-id'&&c.admin));
   const cancel=mount(locale,initial,[item],true);await tick();cancel.render();await cancel.select('image/jpeg');cancel.find(n=>n.type==='button'&&n.props.children===t.cancel).props.onClick();assert.equal(cancel.calls.length,0);assert.equal(cancel.routes[0],'/admin/contribution-id');
  }
  for(const role of ['user','admin']){
   const app=mount(locale,undefined,[],false,role);assert.equal(app.fileInput().props.disabled,false);const box=app.find(n=>n.type==='input'&&n.props.type==='checkbox');const ordered=app.nodes();const publish=app.find(n=>n.type==='button'&&n.props.type==='submit');assert(ordered.indexOf(app.fileInput())<ordered.indexOf(box),'Upload must precede consent');assert(ordered.indexOf(box)<ordered.indexOf(publish),'Publishing must follow consent');assert.equal(box.props.checked,false);assert.equal(app.find(n=>n.type==='details'&&n.props.className==='consent-details').props.open,undefined);await app.save(true);assert.equal(app.calls.length,0,'Unchecked consent must prevent submission');
   await app.select('image/jpeg');assert.equal(app.calls[0].name,'save_contribution');assert(app.calls.some(c=>c.name==='upload'));assert(!app.calls.some(c=>c.name==='finalize_contribution'),'Choosing a file never publishes');assert.equal(app.routes.length,0,'Background draft does not interrupt the editor');
   app.fill();await app.select('application/pdf');assert(app.nodes().filter(n=>n.type==='button'&&n.props.children===t.remove).every(n=>n.props.type==='button'),'Removing an attachment must never submit the form');assert(app.find(n=>n.type===app.PrivateMedia&&n.props.image));const count=app.calls.filter(c=>c.name==='upload').length;
   await app.save(true);assert.equal(app.calls.at(-1).name,'finalize_contribution');assert.equal(app.calls.at(-1).args.p_publish,role==='admin');assert.equal(app.calls.filter(c=>c.name==='upload').length,count);assert.equal(app.status(),role==='admin'?p.success:p.ready);assert.equal(app.fileInput().props.disabled,true);
  }
  const correction=mount(locale,undefined,[],false,'admin');correction.find(n=>n.type==='select').props.onChange({target:{value:'correction'}});correction.render();correction.fill();await correction.save(true);assert.equal(correction.calls.at(-1).args.p_publish,false,'Admin corrections are submitted privately');assert.equal(correction.status(),p.ready);
  const failure=mount(locale);failure.fill();failure.failRegistration();await failure.select('application/pdf');assert.equal(failure.status(),t.uploadError);await failure.save(true);assert(!failure.calls.some(c=>c.name==='finalize_contribution'));assert.equal(failure.routes.length,0);failure.recover();await failure.save(true);assert.equal(failure.calls.at(-1).name,'finalize_contribution');
  const invalid=mount(locale);await invalid.select('bad');assert.equal(invalid.status(),t.fileError);assert.equal(invalid.calls.length,0);
  const reopened=mount(locale,{...failure.record},[{id:'persisted',bucket:'contribution-documents',path:'owner-id/contribution-id/saved.pdf',original_name:'saved.pdf'}]);await tick();reopened.render();await reopened.find(n=>n.type==='button'&&n.props.children===t.remove).props.onClick();reopened.render();assert(reopened.calls.some(c=>c.name==='remove_media'));assert(reopened.calls.some(c=>c.name==='storage.remove'));
  const full=mount(locale,{...failure.record},Array.from({length:7},(_,i)=>({id:String(i),bucket:'contribution-documents'})));await tick();full.render();await full.select('application/pdf');assert.equal(full.status(),t.limit);
  const owner=mount(locale,{...failure.record,status:'published'});await tick();owner.render();assert.equal(owner.fileInput().props.disabled,true);
 }
 console.log('PASS EN/BN contribution editor: initial private upload/preview, admin one-click publish, member one-click submission, no repeated upload, upload-failure retry, file limits/removal, audited admin edit/cancel and regular-owner published read-only.');
})().catch(error=>{console.error(error);process.exit(1);});

const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict');
function load(path, requires = {}) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022}}).outputText, {exports, require:id=>(id==='@/content/contribution-categories'||id==='./contribution-categories')?require('./fixture-modules.js').contributionCategories:id==='@/lib/roles'?require('./fixture-modules.js').roles:id==='@/content/admin-management'?require('./fixture-modules.js').adminUi:id==='@/content/publishing'?load('src/content/publishing.ts'):requires[id]});
 return exports;
}
const domain = load('src/types/community.ts'), {communityTranslations} = load('src/content/community.ts');
function mount(locale, status = 'under_review', own = false, forbidden = false, historyFails = false, isAdmin = false, category='history') {
 const state = [], calls = []; let cursor = 0, tree;
 const initial = {id: 'review-id', user_id: 'owner-id', title: 'Review fixture', status, contribution_type: category, description: 'Source story'};
 const original = {id: 1, contribution_id: initial.id, from_status: 'submitted', to_status: 'under_review', notes: 'Original history'};
 let stored = initial, storedEvents = [original];async function publish(id,notes){calls.push({name:'publish_reviewed_contribution',args:{p_id:id,p_notes:notes}});if(forbidden)return{ok:false};storedEvents=[{id:2,from_status:stored.status,to_status:'published',notes},...storedEvents];stored={...stored,status:'published'};return{ok:true,record:stored};}
 const react = {useEffect() {}, useState(value) {const i = cursor++; if (!(i in state)) state[i] = value; return [state[i], next => {state[i] = next;}];}};
 const jsx = (type, props) => ({type, props});
 const {ReviewPanel} = load('src/components/review-panel.tsx', {
  react, 'react/jsx-runtime': {jsx, jsxs: jsx}, 'next/link': {default: 'a'}, 'next/navigation': {useRouter: () => ({refresh: () => calls.push('refresh')})},
  '@/app/contribution-actions':{publishReviewedContribution:publish,contributionLifecycle:async()=>({ok:false})},'./icon': {SymbolIcon: 'svg'}, '@/types/community': domain, './community-shared': {},
  './language-provider': {useLanguage: () => ({locale,copy: {community: communityTranslations[locale], public: {contribution: {types: ['History']}}}})},
  '@/lib/supabase/client': {browserSupabase: () => ({
   rpc: (name, args) => ({single: async () => {
    calls.push({name, args});
    if (forbidden) return {error: {message: 'forbidden'}};
    storedEvents = [{id: storedEvents.length + 1, contribution_id: initial.id, from_status: stored.status, to_status: name === 'admin_publish_contribution' ? 'published' : args.p_status, notes: args.p_notes}, ...storedEvents];
    stored = {...stored, status: name === 'admin_publish_contribution' ? 'published' : args.p_status}; return {data: stored, error: null};
   }}),
   from(table) {
    assert.equal(table, 'review_events');
    const query = {select(fields) {assert.equal(fields, '*'); return query;}, eq(field, id) {assert.equal(field, 'contribution_id'); assert.equal(id, initial.id); calls.push('history'); return query;}, order() {return query;}, then(resolve, reject) {return Promise.resolve(historyFails ? {error: {message: 'history unavailable'}} : {data: storedEvents, error: null}).then(resolve, reject);}};
    return query;
   },
  })},
 });
 function render() {cursor = 0; tree = ReviewPanel({initial, media: [], contributor: 'Fixture author', events: [original], reviewerId: own ? 'owner-id' : 'reviewer-id', isAdmin});}
 function nodes(n) {if (!n || typeof n !== 'object') return []; if (Array.isArray(n)) return n.flatMap(nodes); return [n, ...nodes(n.props?.children)];}
 const find = fn => nodes(tree).find(fn), options = () => nodes(tree).filter(n => n.type === 'option').map(n => n.props.value);
 async function submit() {await find(n => n.type === 'form').props.onSubmit({preventDefault() {}}); render();}
 function choose(value) {find(n => n.type === 'select').props.onChange({target: {value}}); render();}
 function notes(value) {find(n => n.type === 'textarea').props.onChange({target: {value}}); render();}
 render(); return {find, options, submit, choose, notes, calls, render};
}
(async()=>{
 for(const locale of ['en','bn']){
  const t=communityTranslations[locale],p=load('src/content/publishing.ts').publishingUi[locale];
  for(const status of ['submitted','under_review','approved'])for(const own of [false,true])for(const isAdmin of [false,true]){
   const app=mount(locale,status,own,false,false,isAdmin),button=app.find(n=>n.type==='button'&&n.props.children===p.approve);
   assert.equal(!!button,!own||isAdmin);assert(!app.find(n=>n.type==='select'),'No internal workflow dropdown');
   if(button){await button.props.onClick();app.render();assert.equal(app.calls[0].name,'publish_reviewed_contribution');assert(app.calls.includes('history'));assert(app.calls.includes('refresh'));assert(app.find(n=>n.props?.role==='status'&&n.props.children===p.success));assert(app.find(n=>n.props?.href==='/archive/review-id'));}
  }
  const correction=mount(locale,'submitted',false,false,false,true,'correction');assert(!correction.find(n=>n.type==='button'&&n.props.children===p.approve),'Corrections have no publish action');const legacyCorrection=mount(locale,'published',false,false,false,true,'correction');assert(!legacyCorrection.find(n=>n.props?.href==='/archive/review-id'),'Private corrections have no public detail link');
  const denied=mount(locale,'submitted',false,true);await denied.find(n=>n.type==='button'&&n.props.children===p.approve).props.onClick();denied.render();assert(denied.find(n=>n.props?.children===t.error));assert(!denied.calls.includes('history'));
  const unavailable=mount(locale,'under_review',false,false,true);await unavailable.find(n=>n.type==='button'&&n.props.children===p.approve).props.onClick();unavailable.render();assert(unavailable.find(n=>n.props?.children===p.success));assert(unavailable.find(n=>n.props?.role==='alert'&&n.props.children===t.historyRefreshError));
  const changes=mount(locale,'submitted');changes.notes('Correction needed');await changes.submit();assert.equal(changes.calls[0].args.p_status,'needs_changes');
  for(const status of ['published','archived','unpublished']){const app=mount(locale,status,false,false,false,true);assert(app.find(n=>n.props?.href==='/admin/review-id/edit'));assert(!app.find(n=>n.props?.children===p.approve));}
 }
 console.log('PASS EN/BN one-click review publication, no workflow dropdown, admin self-publish, moderator self-review restriction, request changes, immediate history, failure handling and lifecycle/edit controls.');
})().catch(error=>{console.error(error);process.exit(1);});

const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript'), assert = require('node:assert/strict');
function load(path, requires = {}) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022}}).outputText, {exports, require: id => requires[id]});
 return exports;
}
const domain = load('src/types/community.ts'), {communityTranslations} = load('src/content/community.ts');
function mount(locale, status = 'under_review', own = false, forbidden = false, historyFails = false) {
 const state = [], calls = []; let cursor = 0, tree;
 const initial = {id: 'review-id', user_id: 'owner-id', title: 'Review fixture', status, contribution_type: 'history', description: 'Source story'};
 const original = {id: 1, contribution_id: initial.id, from_status: 'submitted', to_status: 'under_review', notes: 'Original history'};
 let stored = initial, storedEvents = [original];
 const react = {useEffect() {}, useState(value) {const i = cursor++; if (!(i in state)) state[i] = value; return [state[i], next => {state[i] = next;}];}};
 const jsx = (type, props) => ({type, props});
 const {ReviewPanel} = load('src/components/review-panel.tsx', {
  react, 'react/jsx-runtime': {jsx, jsxs: jsx}, 'next/link': {default: 'a'}, 'next/navigation': {useRouter: () => ({refresh: () => calls.push('refresh')})},
  './icon': {SymbolIcon: 'svg'}, '@/types/community': domain, './community-shared': {},
  './language-provider': {useLanguage: () => ({copy: {community: communityTranslations[locale], public: {contribution: {types: ['History']}}}})},
  '@/lib/supabase/client': {browserSupabase: () => ({
   rpc: (name, args) => ({single: async () => {
    calls.push({name, args});
    if (forbidden) return {error: {message: 'forbidden'}};
    storedEvents = [{id: storedEvents.length + 1, contribution_id: initial.id, from_status: stored.status, to_status: args.p_status, notes: args.p_notes}, ...storedEvents];
    stored = {...stored, status: args.p_status}; return {data: stored, error: null};
   }}),
   from(table) {
    assert.equal(table, 'review_events');
    const query = {select(fields) {assert.equal(fields, '*'); return query;}, eq(field, id) {assert.equal(field, 'contribution_id'); assert.equal(id, initial.id); calls.push('history'); return query;}, order() {return query;}, then(resolve, reject) {return Promise.resolve(historyFails ? {error: {message: 'history unavailable'}} : {data: storedEvents, error: null}).then(resolve, reject);}};
    return query;
   },
  })},
 });
 function render() {cursor = 0; tree = ReviewPanel({initial, media: [], contributor: 'Fixture author', events: [original], reviewerId: own ? 'owner-id' : 'reviewer-id'});}
 function nodes(n) {if (!n || typeof n !== 'object') return []; if (Array.isArray(n)) return n.flatMap(nodes); return [n, ...nodes(n.props?.children)];}
 const find = fn => nodes(tree).find(fn), options = () => nodes(tree).filter(n => n.type === 'option').map(n => n.props.value);
 async function submit() {await find(n => n.type === 'form').props.onSubmit({preventDefault() {}}); render();}
 function choose(value) {find(n => n.type === 'select').props.onChange({target: {value}}); render();}
 function notes(value) {find(n => n.type === 'textarea').props.onChange({target: {value}}); render();}
 render(); return {find, options, submit, choose, notes, calls};
}
(async () => {
 for (const locale of ['en', 'bn']) {
  const t = communityTranslations[locale], app = mount(locale);
  assert.equal(app.find(n => n.type === 'select').props.value, 'published');
  assert(app.options().includes('published')); assert(!app.options().includes('approved'));
  assert(app.find(n => n.type === 'option' && n.props.value === 'published' && n.props.children === t.publish));
  assert(app.find(n => n.props?.children === t.publishWhenReviewed));
  await app.submit();
  assert.equal(app.calls[0].args.p_status, 'published');
  assert(app.calls.includes('history')); assert(app.calls.includes('refresh'));
  assert(app.find(n => n.props?.className === 'community-status' && n.props.children === t.statuses.published));
  assert(app.find(n => n.props?.role === 'status' && n.props.children === t.publishSuccess));
  assert(app.find(n => n.type === 'a' && n.props.href === '/archive'));
  assert(!app.find(n => n.type === 'form'));
  assert(app.find(n => n.type === 'li' && Array.isArray(n.props.children[0]?.props?.children) && n.props.children[0].props.children.includes(t.statuses.published)), 'Published audit event appears immediately');
  assert(app.find(n => n.type === 'p' && n.props.children === 'Original history'));
  const submitted = mount(locale, 'submitted');
  assert.deepEqual(submitted.options(), ['', 'under_review', 'needs_changes', 'rejected']);
  submitted.choose('under_review'); submitted.notes('New review event'); await submitted.submit();
  assert.equal(submitted.find(n => n.type === 'select').props.value, 'published');
  assert(submitted.find(n => n.type === 'p' && n.props.children === 'New review event'), 'Saved event appears immediately');
  await submitted.submit(); assert(submitted.find(n => n.props?.children === t.publishSuccess));
  const reopened = mount(locale, 'approved'); await reopened.submit(); assert.equal(reopened.calls[0].args.p_status, 'published');
  const owner = mount(locale, 'under_review', true); assert(!owner.find(n => n.type === 'form'));
  const denied = mount(locale, 'under_review', false, true); await denied.submit();
  assert(denied.find(n => n.props?.children === t.error)); assert(!denied.calls.includes('history')); assert(!denied.find(n => n.type === 'a' && n.props.href === '/archive'));
  const historyError = mount(locale, 'under_review', false, false, true); await historyError.submit();
  assert(historyError.find(n => n.props?.children === t.publishSuccess)); assert(historyError.find(n => n.props?.role === 'alert' && n.props.children === t.historyRefreshError));
  for (const action of ['needs_changes', 'rejected']) {
   const review = mount(locale); review.choose(action); await review.submit();
   assert.equal(review.calls.length, 0); assert(review.find(n => n.props?.children === t.notesRequired));
   review.notes('Explain decision'); await review.submit(); assert.equal(review.calls[0].args.p_status, action);
  }
 }
 assert.deepEqual(Array.from(domain.reviewTransitions('published')), []);
 console.log('PASS: EN/BN permitted Publish action, submitted-review-publish workflow, immediate status/history and success, legacy approval, denied/self-review, required notes and history-fetch failure handling.');
})().catch(error => {console.error(error); process.exit(1);});

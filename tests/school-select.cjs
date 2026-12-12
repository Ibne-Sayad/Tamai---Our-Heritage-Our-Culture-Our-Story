const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),jsx=require('react/jsx-runtime'),{renderToStaticMarkup}=require('react-dom/server');
function read(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>deps[id]});return exports;}
const institutions=read('src/content/institutions.ts'),community=read('src/content/community.ts').communityTranslations;
function nodes(t){return !t||typeof t!=='object'?[]:Array.isArray(t)?t.flatMap(nodes):[t,...nodes(t.props?.children)];}
for(const initialLocale of ['en','bn']){
 let locale=initialLocale,value='',other=false;const changes=[];
 const School=read('src/components/school-select.tsx',{react:{useState:()=>[other,v=>other=v]},'react/jsx-runtime':jsx,'@/content/institutions':institutions,'./language-provider':{useLanguage:()=>({locale,copy:{community:community[locale]}})}}).SchoolSelect;
 const render=()=>School({value,onChange:v=>{value=v;changes.push(v);}}),select=()=>nodes(render()).find(n=>n.type==='select');
 let all=nodes(render());assert.equal(select().props.value,'');assert(!select().props.required);assert.equal(all.filter(n=>n.type==='option').length,institutions.institutionNames.education.length+2);
 for(const school of institutions.institutionNames.education)assert(all.some(n=>n.type==='option'&&n.props.value===school.en&&n.props.children===school[locale]));
 select().props.onChange({target:{value:'Pravakar Vidyaniketan'}});assert.equal(value,'Pravakar Vidyaniketan');locale=locale==='en'?'bn':'en';assert.equal(select().props.value,value);assert(renderToStaticMarkup(render()).includes(institutions.institutionNames.education[2][locale]));
 value=institutions.institutionNames.education[2].bn;assert.equal(select().props.value,value);assert(nodes(render()).some(n=>n.type==='option'&&n.props.value===value));assert.equal(changes.length,1,'Language changes/rendering must not rewrite stored names');
 value='Previously saved school outside Tamai';assert.equal(select().props.value,'__other_school__');let input=nodes(render()).find(n=>n.type==='input');assert.equal(input.props.value,value);assert.equal(input.props.maxLength,160);assert(!input.props.required);input.props.onChange({target:{value:'Updated school'}});assert.equal(value,'Updated school');
 select().props.onChange({target:{value:''}});assert.equal(value,'');assert(!nodes(render()).some(n=>n.type==='input'));select().props.onChange({target:{value:'__other_school__'}});assert.equal(value,'');assert(nodes(render()).some(n=>n.type==='input'));select().props.onChange({target:{value:institutions.institutionNames.education[0].en}});assert.equal(value,institutions.institutionNames.education[0].en);assert(!nodes(render()).some(n=>n.type==='input'));
}
console.log('PASS school selection: existing institution source, bilingual options, canonical new selections, saved English/Bangla/custom preservation, optional clearing, Other input and 160-character limit.');

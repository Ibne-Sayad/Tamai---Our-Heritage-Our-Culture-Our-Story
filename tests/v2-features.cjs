const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(path,requires={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>requires[id],Intl,URL,...globals});return exports;}
const {sortedParas}=load('src/lib/paras.ts');
const paras=[{id:'z',name_en:'Zulu',name_bn:'\u0995',active:true},{id:'a',name_en:'Alpha',name_bn:'\u0986',active:true},{id:'hidden',name_en:'A',name_bn:'A',active:false}];
assert.deepEqual(Array.from(sortedParas(paras,'en'),p=>p.id),['a','z']);
assert.deepEqual(Array.from(sortedParas(paras,'bn'),p=>p.id),['a','z']);assert.equal(paras[0].id,'z','Sorting must not mutate fetched data or selected IDs');
const {communityTranslations}=load('src/content/community.ts');
for(const locale of ['en','bn']){
 let visible=false;const jsx=(type,props)=>({type,props});
 const {PasswordInput}=load('src/components/password-input.tsx',{
  react:{useState:()=>[visible,value=>{visible=typeof value==='function'?value(visible):value;}]},
  'react/jsx-runtime':{jsx,jsxs:jsx},'./language-provider':{useLanguage:()=>({copy:{community:communityTranslations[locale]}})}
 });
 const props={name:'password',value:'unchanged',required:true,minLength:8,autoComplete:'new-password'};
 let children=PasswordInput(props).props.children;assert.equal(children[0].props.type,'password');
 assert.equal(children[1].props['aria-label'],communityTranslations[locale].showPassword);assert.equal(children[1].props.type,'button');
 children[1].props.onClick();children=PasswordInput(props).props.children;
 assert.equal(children[0].props.type,'text');assert.equal(children[0].props.value,'unchanged');assert.equal(children[0].props.minLength,8);
 assert.equal(children[1].props['aria-label'],communityTranslations[locale].hidePassword);assert.equal(children[1].props['aria-pressed'],true);
 children[1].props.onClick();assert.equal(PasswordInput(props).props.children[0].props.type,'password');
}
const {facebookProfileUrl}=load('src/lib/developer-credit.ts');
for(const value of [undefined,'','javascript:alert(1)','http://facebook.com/example','https://facebook.com.evil.invalid/example','https://name:password@facebook.com/example','https://facebook.com/'])assert.equal(facebookProfileUrl(value),null);
assert.equal(facebookProfileUrl('https://www.facebook.com/example'),'https://www.facebook.com/example');
assert.equal(facebookProfileUrl('https://www.facebook.com/profile.php?id=123'),'https://www.facebook.com/profile.php?id=123');
console.log('PASS: password hidden/toggle/value/validation/accessibility in both languages; active para collation; optional Facebook URL validation.');

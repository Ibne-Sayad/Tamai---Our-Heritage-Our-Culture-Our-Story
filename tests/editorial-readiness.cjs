const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const cache={};let locale='en',translations;
function load(file){
 file=path.resolve(file);if(cache[file])return cache[file];const exports={};cache[file]=exports;
 const req=id=>{
  if(id==='./language-provider')return{useLanguage:()=>({locale,copy:translations[locale]})};
  if(id==='./site-shell')return{Header:()=>null,Footer:()=>null};
  if(id==='@/lib/supabase/client')return{browserSupabase:()=>null};
  if(id==='next/link')return{default:({children,...props})=>React.createElement('a',props,children)};
  if(id==='next/image')return{default:({src,alt,sizes})=>React.createElement('img',{src:typeof src==='string'?src:src.src,alt,sizes})};
  if(id.endsWith('.png'))return{default:{src:'/Tamai Landmark Vintage Textile Collage.png',width:1536,height:1024}};
  if(id.startsWith('@/')||id.startsWith('.')){
   const target=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(file),id);
   return load(fs.existsSync(target+'.tsx')?target+'.tsx':target+'.ts');
  }
  return require(id);
 };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:req,Intl,URL});return exports;
}
translations=load('src/content/translations.ts').translations;
const registry=load('src/content/editorial.ts');
assert.equal(registry.publicEditorialPhotographs('gallery').length,0,'No photographs invented to fill empty collections');
assert(registry.editorialImages.every(i=>i.authenticity!=='original_photograph'));
assert.equal(registry.homepageGalleryImages.length,5);
for(const image of registry.homepageGalleryImages){
 assert.equal(image.authenticity,'ai_modified_image');assert.equal(image.permission.status,'display_authorized');
 assert(fs.existsSync(path.join('public',image.src)));assert(fs.existsSync(path.join('public',image.originalSrc)));
 const data=fs.readFileSync(path.join('public',image.src));assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 for(const locale of ['en','bn'])assert(image.title[locale]&&image.caption[locale]&&image.description[locale]);
 assert(!registry.isPublicEditorialPhotograph(image));
}
const fixture={id:'fixture',pages:['gallery'],category:'village',src:'/editorial/test.webp',width:1200,height:800,title:{en:'Fixture',bn:'Fixture'},description:{en:'Alt',bn:'Alt'},caption:{en:'Caption',bn:'Caption'},photographer:null,source:{title:{en:'Test source',bn:'Test source'},href:null},date:null,authenticity:'original_photograph',permission:{status:'cleared',reference:'Test permission'},publication:'published'};
assert(registry.isPublicEditorialPhotograph(fixture));
for(const override of [{publication:'draft'},{authenticity:'ai_assisted_illustration'},{authenticity:'unknown'},{permission:{status:'pending',reference:null}},{permission:{status:'cleared',reference:' '}},{source:null},{src:'/api/private/path'},{src:'/editorial/../private.webp'}])assert(!registry.isPublicEditorialPhotograph({...fixture,...override}));
const {EditorialPhotograph}=load('src/components/editorial-photograph.tsx');
for(locale of ['en','bn']){
 const t=translations[locale];
 const render=(file,name)=>renderToStaticMarkup(React.createElement(load('src/components/'+file+'.tsx')[name]));
 const home=render('home','Home');assert(home.includes(t.institutionPage.categories.education.title)||home.includes(t.institutions[0]));assert(home.includes(load('src/content/institutions.ts').institutionNames.commerce[0][locale]));assert(!home.includes('Directory coming soon'));assert.equal((home.match(/src="\/Tamai Landmark Vintage Textile Collage.png"/g)||[]).length,1);
 const homeGallery=home.slice(home.indexOf('id="gallery"'));assert.equal((homeGallery.match(/home-gallery-visual/g)||[]).length,5);
 for(const image of registry.homepageGalleryImages){assert(homeGallery.includes('src="'+image.src+'"'));assert(homeGallery.includes(image.caption[locale]));assert(homeGallery.includes(image.description[locale]));}
 assert(!homeGallery.includes('AI-'));assert(!homeGallery.includes('Awaiting community photographs'));
 const institutions=render('institutions-page','InstitutionsPage');for(const id of ['education','religion','commerce','culture','services','community'])assert(institutions.includes('id="category-'+id+'"'));assert(!institutions.includes('id="example-record"'));assert(!institutions.includes('<fieldset disabled'));
 const people=render('people-stories-page','PeopleStoriesPage');assert(!people.includes('class="story-record'));assert(!people.includes('<fieldset disabled'));assert(people.includes('href="/archive"'));
 const gallery=render('gallery-page','GalleryPage');assert(gallery.includes(registry.editorialTranslations[locale].empty));assert(!gallery.includes('class="archive-frame'));
 const image=renderToStaticMarkup(React.createElement(EditorialPhotograph,{image:fixture}));assert(image.includes('object-fit:contain'));assert(image.includes(registry.editorialTranslations[locale].unknown));assert(image.includes('alt="Alt"'));
 assert.equal(renderToStaticMarkup(React.createElement(EditorialPhotograph,{image:registry.editorialImages[0]})),'');
 const archive=render('published-archive','PublishedArchive');assert(archive.includes(t.community.archiveSearchButton));assert(!archive.includes('>Search members<'));
 for(const [file,name]of [['history-page','HistoryPage'],['textile-heritage','TextileHeritage'],['culture-page','CulturePage']])assert(render(file,name).includes('id="main"'));
 assert(!/not open yet|not available yet|nothing is stored or transmitted/i.test([t.history.contributeNote,t.textile.archiveNote,t.institutionPage.contributeNote,t.public.contribution.formNotice].join(' ')));
}
console.log('PASS: EN/BN public rendering, real institution names/six categories, removed fictional examples/disabled previews, archive wording, provenance/permission gates, illustration exclusion, alt text and uncropped image styles. Browser layout checks are separate.');

const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const cache={};let locale='en',translations;
function load(file){
 file=path.resolve(file);if(cache[file])return cache[file];const exports={};cache[file]=exports;
 const req=id=>{
  if(id==='./auth-provider')return {useAuth:()=>({user:null,loading:false})};
  if(id==='./language-provider')return{useLanguage:()=>({locale,copy:translations[locale]})};
  if(id==='./site-shell')return{Header:()=>null,Footer:()=>null};
  if(id==='@/lib/supabase/client')return{browserSupabase:()=>null};
  if(id==='next/link')return{default:({children,...props})=>React.createElement('a',props,children)};
  if(id==='next/image')return{default:({src,alt,sizes,style})=>React.createElement('img',{src:typeof src==='string'?src:src.src,alt,sizes,style})};
  if(id.endsWith('.png'))return{default:{src:'/Tamai Landmark Vintage Textile Collage.png',width:1536,height:1024}};
  if(id.startsWith('@/')||id.startsWith('.')){
   const target=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(file),id);
   return load(fs.existsSync(target+'.tsx')?target+'.tsx':target+'.ts');
  }
  return require(id);
 };
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:req,Intl,URL,process:{env:{}}});return exports;
}
translations=load('src/content/translations.ts').translations;
const registry=load('src/content/editorial.ts');
assert.equal(registry.publicEditorialPhotographs('gallery').length,0,'No photographs invented to fill empty collections');
assert(registry.editorialImages.every(i=>i.authenticity!=='original_photograph'));
assert.equal(registry.homepageGalleryImages.length,5);
for(const image of registry.homepageGalleryImages){
 assert.equal(image.fit,'cover');assert(image.position);assert.equal(image.authenticity,image.id==='homepage-old-tamai'?'ai_assisted_illustration':'ai_modified_image');assert.equal(image.permission.status,'display_authorized');
 assert(fs.existsSync(path.join('public',image.src)));assert(fs.existsSync(path.join('public',image.originalSrc)));
 const data=fs.readFileSync(path.join('public',image.src));assert.match(image.src,/^\/media\/[a-z]+\.[a-f0-9]{12}\.webp$/);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');if(image.id==='homepage-old-tamai'){assert.equal(image.originalSrc,'/Old Tamai Flood Heritage Montage.png');const original=fs.readFileSync(path.join('public',image.originalSrc));assert.equal(original.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(original.readUInt32BE(16),image.width);assert.equal(original.readUInt32BE(20),image.height);}
 for(const locale of ['en','bn'])assert(image.title[locale]&&image.caption[locale]&&image.description[locale]);
 assert(!registry.isPublicEditorialPhotograph(image));
}
assert.equal(registry.historyFloodMemory.dateEvidence.year,'1988');
assert.equal(registry.historyFloodMemory.dateEvidence.scope,'one_source_photograph');
assert.equal(registry.historyFloodMemory.dateEvidence.independentlyVerified,false);
assert.equal(registry.historyFloodMemory.dateEvidence.originalInspected,false);
assert.equal(registry.historyFloodMemory.originalsRetainedPrivately,true);
assert.equal(registry.historyFloodMemoryImage().date,null,'The collage is not assigned the date of a single source');
const historyPermission=registry.historyFloodMemory.permission;
registry.historyFloodMemory.permission={status:'pending',reference:null};assert.equal(registry.historyFloodMemoryImage(),null);registry.historyFloodMemory.permission=historyPermission;
const fixture={id:'fixture',pages:['gallery'],category:'village',src:'/editorial/test.webp',width:1200,height:800,title:{en:'Fixture',bn:'Fixture'},description:{en:'Alt',bn:'Alt'},caption:{en:'Caption',bn:'Caption'},photographer:null,source:{title:{en:'Test source',bn:'Test source'},href:null},date:null,authenticity:'original_photograph',permission:{status:'cleared',reference:'Test permission'},publication:'published'};
assert(registry.isPublicEditorialPhotograph(fixture));
for(const override of [{publication:'draft'},{authenticity:'ai_assisted_illustration'},{authenticity:'unknown'},{permission:{status:'pending',reference:null}},{permission:{status:'cleared',reference:' '}},{source:null},{src:'/api/private/path'},{src:'/editorial/../private.webp'}])assert(!registry.isPublicEditorialPhotograph({...fixture,...override}));
const {EditorialPhotograph}=load('src/components/editorial-photograph.tsx');
for(locale of ['en','bn']){
 const t=translations[locale];
 const render=(file,name)=>renderToStaticMarkup(React.createElement(load('src/components/'+file+'.tsx')[name]));
 const home=render('home','Home');assert(home.includes(t.institutionPage.categories.education.title)||home.includes(t.institutions[0]));assert(home.includes(load('src/content/institutions.ts').institutionNames.commerce[0][locale]));assert(!home.includes('Directory coming soon'));assert.equal(home.split('src="'+registry.editorialImages[0].src+'"').length-1,1);
 const homeGallery=home.slice(home.indexOf('id="gallery"'));assert.equal((homeGallery.match(/home-gallery-visual/g)||[]).length,5);
 for(const image of registry.homepageGalleryImages){assert(homeGallery.includes('src="'+image.src+'"'));assert(homeGallery.includes(image.caption[locale]));assert(homeGallery.includes(image.description[locale]));}
 assert.equal(homeGallery.split(t.galleryImageDisclosure).length-1,1);assert.equal((homeGallery.match(/object-fit:cover/g)||[]).length,5);assert.equal((homeGallery.match(/aria-describedby="home-gallery-provenance"/g)||[]).length,5);assert(!homeGallery.includes("home-gallery-image-note"));assert(!homeGallery.includes('Awaiting community photographs'));
 assert(home.includes(t.about));assert(home.includes(t.aboutMore));assert(home.includes(t.contributeText));
 assert(home.includes(t.homeTextileEstimateNote));for(const i of [3,0])assert(home.includes(t.textile.statistics[i].value));
 for(const source of ['prothom','jago'])assert(home.includes(load('src/content/textile.ts').textileReferences[source].href));
 for(const id of ['education','religion','commerce','culture'])assert(home.includes('href="/institutions#category-'+id+'"'));
 for(const name of load('src/content/institutions.ts').institutionNames.education.filter(n=>['Pravakar Vidyaniketan','Sunflower Academy, Tamai','Holytouch Ideal School'].includes(n.en)))assert(home.includes(name[locale]));
 assert(home.includes('class="text-link home-contribution-archive" href="/archive"'));
 const permission=registry.homepageGalleryImages[0].permission;registry.homepageGalleryImages[0].permission={status:'pending',reference:null};
 const gated=render('home','Home');assert.equal((gated.match(/home-gallery-visual/g)||[]).length,4);registry.homepageGalleryImages[0].permission=permission;
 const institutions=render('institutions-page','InstitutionsPage');for(const id of ['education','religion','commerce','culture','services','community'])assert(institutions.includes('id="category-'+id+'"'));assert(!institutions.includes('id="example-record"'));assert(!institutions.includes('<fieldset disabled'));
 const people=render('people-stories-page','PeopleStoriesPage');assert(!people.includes('class="story-record'));assert(!people.includes('<fieldset disabled'));assert(people.includes('href="/archive"'));
 const gallery=render('gallery-page','GalleryPage');assert(gallery.includes(registry.editorialTranslations[locale].empty));assert(!gallery.includes('class="archive-frame'));
 const image=renderToStaticMarkup(React.createElement(EditorialPhotograph,{image:fixture}));assert(image.includes('object-fit:contain'));assert(image.includes(registry.editorialTranslations[locale].unknown));assert(image.includes('alt="Alt"'));
 assert.equal(renderToStaticMarkup(React.createElement(EditorialPhotograph,{image:registry.editorialImages[0]})),'');
 const archive=render('published-archive','PublishedArchive');assert(archive.includes(t.community.archiveSearchButton));assert(!archive.includes('>Search members<'));
 const history=render('history-page','HistoryPage');const memorySection=history.slice(history.indexOf('id="history-photographic-memories"')).split('id="history-sources"')[0];
 assert(memorySection.includes(t.history.memories.title));assert(memorySection.includes(t.history.memories.context));assert(memorySection.includes(t.history.memories.reconstructionLabel));assert(memorySection.includes(t.history.memories.markedYear));assert(memorySection.includes(t.history.memories.yearScope));assert(memorySection.includes(t.history.memories.originals));assert(memorySection.includes('/Old Tamai Flood Heritage Montage.png'));assert(memorySection.includes('object-fit:contain'));assert(!memorySection.includes('<time'));
 registry.historyFloodMemory.permission={status:'pending',reference:null};const withheld=render('history-page','HistoryPage');assert(withheld.includes(t.history.memories.permissionPending));assert(!withheld.includes('/Old Tamai Flood Heritage Montage.png'));registry.historyFloodMemory.permission=historyPermission;
 for(const [file,name]of [['history-page','HistoryPage'],['textile-heritage','TextileHeritage'],['culture-page','CulturePage']])assert(render(file,name).includes('id="main"'));
 assert(!/not open yet|not available yet|nothing is stored or transmitted/i.test([t.history.contributeNote,t.textile.archiveNote,t.institutionPage.contributeNote,t.public.contribution.formNotice].join(' ')));
}
console.log('PASS: EN/BN History flood montage, confirmed/pending rights, AI disclosure, one-photo unverified 1988 attribution and private-original retention; public rendering, real institution names/six categories, removed fictional examples/disabled previews, archive wording, provenance/permission gates, illustration exclusion, alt text and uncropped image styles. Browser layout checks are separate.');

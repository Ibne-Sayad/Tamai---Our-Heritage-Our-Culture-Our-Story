const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
// Regression for vercel/next.js#99114: valid WOFF2 URLs can lack extensions.
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tamai-font-'));
 const fixture=path.join(dir,'google-font-response.cjs');
 const prior=process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES;
 const cssUrl='https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&display=swap';
 const assetUrl='https://fonts.gstatic.com/l/font?kit=fixture&skey=fixture&v=v1';
 const css="/* latin */\n@font-face {\n font-family: 'Cormorant Garamond';\n font-style: normal;\n font-weight: 500 600;\n src: url("+assetUrl+") format('woff2');\n}";
 fs.writeFileSync(fixture,'module.exports='+JSON.stringify({[cssUrl]:css})+';');
 process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES=fixture;
 try{
  const loader=require('next/dist/compiled/@next/font/dist/google/loader').default;
  let emitted=0;
  const result=await loader({functionName:'Cormorant_Garamond',data:[{subsets:['latin'],weight:['500','600'],display:'swap',variable:'--font-heading'}],isDev:false,isServer:true,
   emitFontFile:(buffer,extension)=>{emitted++;assert.equal(extension,'woff2');assert(buffer.length>0);return '/_next/static/media/font-regression.woff2';}});
  assert.equal(emitted,1);assert(result.css.includes('/_next/static/media/font-regression.woff2'));assert(!result.css.includes(assetUrl));
  console.log('PASS: Google font URLs with query parameters and no extension emit self-hosted WOFF2 correctly.');
 }finally{
  if(prior===undefined)delete process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES;else process.env.NEXT_FONT_GOOGLE_MOCKED_RESPONSES=prior;
  fs.unlinkSync(fixture);fs.rmdirSync(dir);
 }
})().catch(error=>{console.error(error.message);process.exit(1);});

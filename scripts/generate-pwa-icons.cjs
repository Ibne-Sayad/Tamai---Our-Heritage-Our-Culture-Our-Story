// Deterministic rasterization of the existing woven logo; no external service.
const sharp=require('sharp'),path=require('node:path');
(async()=>{for(const[name,size,scale]of [['icon-192-v1.png',192,.9],['icon-512-v1.png',512,.9],['maskable-512-v1.png',512,.66],['apple-touch-icon-v1.png',180,.9]]){
 const mark=await sharp('public/pwa/tamai-mark.svg',{density:600}).resize(Math.round(size*scale)).png().toBuffer();
 await sharp({create:{width:size,height:size,channels:3,background:'#f8f5ed'}}).composite([{input:mark,gravity:'centre'}]).png().toFile(path.join('public/pwa',name));
}console.log('Generated 4 Tamai PWA icons.');})().catch(error=>{console.error(error.message);process.exit(1);});

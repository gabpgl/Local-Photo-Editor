const {chromium}=require('../qa/node_modules/playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
const page=await browser.newPage();
await page.addScriptTag({path:'local.js'});
const results=await page.evaluate(async data=>{
const img=document.createElement('img');img.src='data:image/png;base64,'+data;await img.decode();
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const src=canvas(1200,800);src.getContext('2d').drawImage(img,0,0,1200,800);
const strokes=[{size:11,opacity:100,hardness:82,points:[[.217,.51],[.24,.49],[.27,.51]]},{size:10,opacity:100,hardness:65,points:[[.16,.83]]}];
const cleaned=Local.apply(src,'heal',{strokes});
const out=canvas(920,480),cx=out.getContext('2d');cx.drawImage(src,0,320,460,480,0,0,460,480);cx.drawImage(cleaned,0,320,460,480,460,0,460,480);return out.toDataURL('image/jpeg',.95).split(',')[1];
},require('fs').readFileSync('Dolomites.png').toString('base64'));
require('fs').writeFileSync('../qa/retouch.jpg', Buffer.from(results,'base64'));
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})

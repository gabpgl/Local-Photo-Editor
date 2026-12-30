const {chromium}=require('../qa/node_modules/playwright-core');
const {pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,timeout:60000});
try {
const p=await browser.newPage({viewport:{width:1376,height:900}});
p.setDefaultTimeout(25000);
p.on('pageerror',err=>console.error('Page error',err.message,err.stack));
p.on('console',m=>{if(m.type()==='error')console.error('Console',m.text().slice(0,200))});
await p.goto(pathToFileURL(require('node:path').resolve('Luma.html')).href,{timeout:60000});
await p.locator('#dimensions').filter({hasText:'px'}).waitFor({timeout:60000});
const shot=()=>p.evaluate(()=>{const c=document.querySelector('#photo'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 let checksum=0;for(let i=0;i<d.length;i+=404)checksum+=d[i]+d[i+1]+d[i+2];
 return {size:document.querySelector('#dimensions').textContent,checksum,center:[...c.getContext('2d').getImageData(c.width/2|0,c.height/2|0,1,1).data].slice(0,3),layers:[...document.querySelectorAll('.layer')].map(e=>e.innerText)}});
const stamp=async name=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))); const s=await shot();console.log(name,JSON.stringify(s));return s};
const click=selector=>p.locator(selector).first().click();
const nav=n=>click('[data-nav="'+n+'"]');
const act=n=>click('[data-do="'+n+'"]');
const section=async t=>{if(!await p.locator('#group-'+t+' .gbody').count())await act('section:'+t)};
const slider=async(key,fraction)=>{const a=p.locator('#slider-'+key);await a.scrollIntoViewIfNeeded();const box=await a.boundingBox();await p.mouse.click(box.x+box.width*fraction,box.y+box.height/2)};
const paint=async(x,y,x2=x,y2=y)=>{const box=await p.locator('#paper').boundingBox();
 await p.mouse.move(box.x+x*box.width,box.y+y*box.height);await p.mouse.down();await p.mouse.move(box.x+x2*box.width,box.y+y2*box.height,{steps:4});await p.mouse.up()};
const guard=async(name,fn)=>{try{await fn()}catch(err){console.error('Failure',name,err.message,await p.locator('aside').innerText());}};
await stamp('Initial');
await guard('advanced',async()=>{
 await slider('brightness',.70);await stamp('Brightened');await nav('Crop');await section('crop');
 const grip=await p.locator('[data-grip=se]').boundingBox();const box=await p.locator('#paper').boundingBox();
 console.log('Grips',grip,box);
 await p.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width*.83,box.y+box.height*.72,{steps:5});await p.mouse.up();
 await stamp('Freeform resized');console.log('Crop box',await p.locator('.cropbox').boundingBox());
 await act('applyCrop');await stamp('Freeform dimensions');await act('rotate:90');await stamp('Final dimensions');
 await click('#edits');await click('[data-do^="mask:"]');await stamp('Mask preceding geometry');await paint(.5,.5,.75,.75);await stamp('Mask painted');
 await act('invert');await act('clearMask');await stamp('Mask clear');console.log('Invert button classes',await p.locator('[data-do=invert]').getAttribute('class'));
 await paint(.4,.4,.7,.7);await act('applyMask');await stamp('Reapply subsequent geometry');
 await click('[data-do^="mask:"]');await act('cancelMask');await stamp('Cancel preserves mask');
 await act('clear');await stamp('Clear all');await click('#undo');await stamp('Undo clear all');
});
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})

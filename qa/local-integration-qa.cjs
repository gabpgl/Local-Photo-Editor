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
await guard('crop',async()=>{
 await nav('Crop');await section('crop');await p.locator('[data-select=ratio]').selectOption({label:'4:5'});await stamp('Crop preview');await paint(.5,.5,.56,.5);await act('applyCrop');await stamp('Crop applied');
 await act('rotate:90');await stamp('Rotate right');await act('toggle:flipX');await stamp('Flip');await slider('vertical',.62);await stamp('Tilt');
 await section('expand');await p.locator('[data-select=fill]').selectOption({label:'Blur'});await slider('left',.12);await stamp('Expand');
});
await guard('retouch',async()=>{
 await nav('Retouch');await section('heal');await paint(.5,.5,.53,.52);await stamp('Heal');
 await act('popStroke');await stamp('Undo stroke');await paint(.5,.5);await stamp('Single heal');
 await section('brush');await p.locator('[data-select=mode]').selectOption({label:'Burn'});await paint(.5,.5,.63,.62);await stamp('Burn');
 await act('pen:erase');await paint(.5,.5,.63,.62);await stamp('Erase');await act('popStroke');await stamp('Undo erase');
 await section('selective');await paint(.5,.5);await slider('brightness',.83);await stamp('Selective');
 await paint(.2,.2);await stamp('Two points');await act('deletePoint');await stamp('Remove point');
});
await guard('stack',async()=>{
 await click('#edits');await stamp('Stack');
 await click('[data-do^="hide:"]');await stamp('Hide top');await click('[data-do^="hide:"]');await stamp('Show top');
 await click('[data-do^="down:"]');await stamp('Move earlier');await click('[data-do^="up:"]');await stamp('Move later');
 await click('[data-do^="mask:"]');await stamp('Start mask');await paint(.5,.5,.6,.7);await stamp('Paint mask');await act('applyMask');await stamp('Mask applied');
 await click('[data-do^="mask:"]');await act('invert');await act('applyMask');await stamp('Mask inverted');
 await click('[data-do^="mask:"]');await act('unmask');await stamp('Unmasked');await click('[data-do^="remove:"]');await stamp('Removed');await click('#undo');await stamp('Undo');await click('#redo');await stamp('Redo');
 await p.locator('.layer').filter({hasText:'Crop'}).first().click();await p.locator('[data-select=ratio]').selectOption({label:'1:1'});await act('applyCrop');await stamp('Re-edit crop');await click('#edits');await stamp('Final stack');
});
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})

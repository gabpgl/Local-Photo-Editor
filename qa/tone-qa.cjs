const {chromium}=require('../qa/node_modules/playwright-core');
const path=require('path'),fs=require('fs');
const {pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try {
 const p=await b.newPage({viewport:{width:1460,height:960}});p.setDefaultTimeout(7500);
 p.on('pageerror',err=>console.error('pageerror',err));p.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
 const l=s=>p.locator(s).first(),btn=sel=>l('[data-do="'+sel+'"]').click(), nav=tab=>l('[data-nav="'+tab+'"]').click();
 const adj=async(i=0,ratio=.7)=>{const a=p.locator('#options input[type=range]').nth(i);await a.scrollIntoViewIfNeeded();const box=await a.boundingBox();await a.click({position:{x:box.width*ratio,y:box.height*.5}})};
 const wait=async()=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 const checkpoint=async(label,check=true)=>{
  await wait();
  const data=await p.evaluate(()=>{
    let c=document.querySelector('#photo'),d=document.createElement('canvas');d.width=120;d.height=80;const ctx=d.getContext('2d');ctx.drawImage(c,0,0,120,80);
    return [ctx.getImageData(0,0,120,80).data.reduce((s,n)=>((s<<5)-s+n)>>>0,0),Array.from(document.querySelectorAll('#options output'),n=>n.textContent).join('/'),document.querySelector('#toast').hidden?'':document.querySelector('#toast').innerText]
  });
  const result=check&&last===data[0]?'NO CHANGE':'';
  console.log(label,...data,result);last=data[0]
 };
 const drag=async(selector,x1=.5,y1=.5,x2=.31,y2=.54)=>{const c=l(selector);await c.scrollIntoViewIfNeeded();const box=await c.boundingBox();await p.mouse.move(box.x+box.width*x1,box.y+box.height*y1);await p.mouse.down();await p.mouse.move(box.x+box.width*x2,box.y+box.height*y2,{steps:2});await p.mouse.up()};
 let last;
 try{
 await p.goto(pathToFileURL(path.resolve('Luma.html')).href);
 await p.waitForFunction(()=>document.querySelector('#photo').width>300);
 await checkpoint('base');
 
 
 await btn('section:balance');
 await btn('pick');await drag('#photo');await checkpoint('Picker');
 await btn('section:curves');await btn('sCurve');await checkpoint('S-curve');
 await btn('channel:r');await drag('canvas.curve');await checkpoint('Red');
 await btn('section:details');await adj(0,.78);await adj(3,.51);await checkpoint('Details');
 await nav('Looks');await l('#options [data-look="Dusk"]').click();await checkpoint('Dusk');
 await adj(0,.52);await checkpoint('Dusk 52%');
 await l('#options [data-look="B&W"]').click();await checkpoint('B&W');
 await l('#options [data-look="Original"]').click();await checkpoint('Original');
 await p.reload();await p.waitForFunction(()=>document.querySelector('#photo').width>300);await nav('Effects');await btn('portrait');await checkpoint('Portrait');
 await drag('#photo');await checkpoint('Move light');
 await btn('section:blur');await adj();await checkpoint('Blur');
 await drag('#photo');await checkpoint('Move blur');
 await btn('section:vignette');await adj(0,.13);await checkpoint('Vignette');
 await p.reload();await p.waitForFunction(()=>document.querySelector('#photo').width>300);await nav('Text'); await l('textarea').fill('Testing\nLuma');await checkpoint('Text');
 await l('[data-select="font"]').selectOption('Georgia');await btn('toggle:bold');await btn('toggle:italic');await btn('toggle:shadow');await checkpoint('Text styling');
 await drag('#photo');await checkpoint('Move text');
 await btn('fresh'); await l('textarea').fill('Text Layer 2');await checkpoint('Second text');
 await nav('Overlay');
 const [file]=await Promise.all([p.waitForEvent('filechooser'),btn('overlay')]);await file.setFiles(path.resolve('../qa/looks.jpg'));
 await l('[data-select="blend"]').waitFor();await checkpoint('Overlay');
 await l('[data-select="blend"]').selectOption('Soft light');await checkpoint('Soft light');
 await adj(1,.19);await checkpoint('Shrink overlay');
 await drag('#photo');await checkpoint('Move overlay');
 await nav('Frames');await btn('frame:Instant');await checkpoint('Instant');
 await btn('frame:Double');await checkpoint('Double');
 await l('#edits').click();console.log('Stack',await l('#options').innerText());
 await p.screenshot({path:'../qa/integrated-tone.png'});
 } catch(e){console.error(e);console.log(await l('#options').innerText());await p.screenshot({path:'../qa/tone-error.png'})}
 }finally{await b.close()}
})().catch(err=>console.log(err));

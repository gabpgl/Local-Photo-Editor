const {chromium}=require('../qa/node_modules/playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
const page=await browser.newPage();
page.on('pageerror',e=>console.error(e.message));
await page.addScriptTag({path:'local.js'});
const results=await page.evaluate(()=>{
const rows=[];
const assert=(ok,label,value)=>{rows.push([label,ok,value]); if(!ok) console.error('Fail '+label,value)};
const picture=(w,h,color='#808080')=>{const c=document.createElement('canvas');c.width=w;c.height=h; const ctx=c.getContext('2d',{willReadFrequently:true}); ctx.fillStyle=color;ctx.fillRect(0,0,w,h); return c};
const rgba=(c,x=0,y=0)=>[...c.getContext('2d').getImageData(x,y,1,1).data];
const all=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const checkOpaque=(c)=>{let d=all(c);for(let i=3;i<d.length;i+=4) if(d[i]<255)return false; return true};
const run=(c,type,params)=>Local.apply(c,type,params);
const sw=127,sh=101;
const src=picture(sw,sh,'#922885'),ctx=src.getContext('2d');
ctx.fillStyle='#ff0000';ctx.fillRect(0,0,65,52);
ctx.fillStyle='#00ff00';ctx.fillRect(65,0,62,52);
ctx.fillStyle='#0000ff';ctx.fillRect(0,52,65,49);
const original=all(src);
for(let rotate=0;rotate<360;rotate+=90){
 for(const flipX of [false,true])for(const flipY of [false,true]){
   const p={rotate,flipX,flipY},out=run(src,'transform',p),out2=run(src,'transform',{...p,horizontal:0.00001});
   const expected=[[0,0],[0,sh-1],[sw-1,sh-1],[sw-1,0]][rotate/90];
   const [x,y]=[flipX?out.width-1:0,flipY?out.height-1:0];
   assert(out.width===(rotate%180?sh:sw)&&out.height===(rotate%180?sw:sh)&&rgba(out,x,y).join()===rgba(src,...expected).join()&&checkOpaque(out),JSON.stringify(p));
   assert(all(out).every((v,i)=>Math.abs(v-allCached(i))<2),'affine equivalence');
   function allCached(i){if(!allCached.arr)allCached.arr=all(out2); return allCached.arr[i]}
 }
}
for(const angle of [1.5,-45,30])for(const warp of [0,100,-100]){
 const out=run(src,'transform',{angle,rotate:90,flipX:true,horizontal:warp,vertical:warp,distortion:warp});
 assert(checkOpaque(out),'No gaps '+angle+' '+warp,[rgba(out,0,0),rgba(out,out.width-1,out.height-1)]);
}
for(const fill of ['Mirror','Stretch','Blur','Transparent','Color']){
 const out=run(src,'expand',{left:12,right:16,top:21,bottom:3,fill,color:'#224466'});
 const n=rgba(out,0,0);
 assert(out.width===162 && out.height===125,fill+' expansion size',[out.width,out.height]);
 assert(fill==='Transparent'?n[3]===0:checkOpaque(out),fill+' fill coverage',n);
 assert(rgba(out,15,21).join()===rgba(src).join(),fill+' expansion center unchanged');
}
const base=picture(100,100,'#776655'),st={size:16,opacity:100,hardness:100,points:[[.2,.2],[.5,.5],[.8,.8]]};
const mask=Local.paintMask(base,{strokes:[st]});
assert(rgba(mask,20,20)[3]===255&&rgba(mask,56,56)[3]===255&&rgba(mask,50,5)[3]===0,'mask stroke path');
const half={...st,opacity:50,points:st.points.concat(st.points)};
const halfM=Local.paintMask(base,{strokes:[half]});
assert(Math.abs(rgba(halfM,50,50)[3]-128)<=1,'half opacity no buildup',rgba(halfM,50,50));
const erased={...st,erase:true};
const eM=Local.paintMask(base,{strokes:[st,erased]});
assert(rgba(eM,50,50)[3]===0,'mask erase');
const bright=picture(100,100,'#ffffff');
for(const invert of [true,false]){
 const result=Local.mask(base,bright,{strokes:[st],invert});
 const inside=rgba(result,50,50),outside=rgba(result);
 assert(inside.join()===rgba(invert?base:bright).join()&&outside.join()===rgba(invert?bright:base).join(),'mask invert '+invert,[inside,outside]);
}
for(const mode of ['Exposure','Dodge','Burn','Temperature','Saturation']){
 const out=run(base,'brush',{mode,amount:50,strokes:[st]});
 assert(rgba(out,50,50).join()!==rgba(base,50,50).join()&&rgba(out).join()===rgba(base).join(),mode+' selective stroke',rgba(out,50,50));
}
const selective=run(base,'selective',{points:[{x:.5,y:.5,radius:14,brightness:45,contrast:10,saturation:22}]});
assert(rgba(selective,50,50)[0]>140&&rgba(selective)[0]===119,'selective point',rgba(selective,50,50));
const dirty=picture(100,100,'#776655');const dirt=dirty.getContext('2d');
dirt.fillStyle='black';dirt.fillRect(46,46,8,8);
const cleaned=run(dirty,'heal',{strokes:[{...st,points:[[.5,.5]]}]});
assert(rgba(cleaned,50,50).join()===rgba(base).join(),'heal spot',rgba(cleaned,50,50));
const scratch=picture(100,100,'#ffffff');const sc=scratch.getContext('2d');
sc.fillStyle='#000000';sc.fillRect(0,50,100,50);
sc.fillStyle='red';sc.fillRect(49,0,3,100);
const restored=run(scratch,'heal',{strokes:[{...st,points:[[.5,0],[.5,1]]}]});
assert(rgba(restored,50,49)[1]>=245&&rgba(restored,50,50)[0]<12,'heal across edge',[rgba(restored,50,49),rgba(restored,50,50)]);
assert(all(src).every((v,i)=>v===original[i]),'input immutable');
const large=picture(1400,800,'#808080');
for(const [type,p]of [['brush',{mode:'Exposure',amount:40,strokes:[st]}],['heal',{strokes:[st]}],['transform',{vertical:30,horizontal:40,distortion:30,rotate:90,angle:10}],['selective',{points:[{x:.5,y:.5,radius:40,brightness:30}]}],['expand',{left:4,bottom:4,fill:'Blur'}]]){
 let elapsed=Infinity;
 for(let i=0;i<3;i++){const start=performance.now();const image=run(large,type,p);rgba(image);elapsed=Math.min(elapsed,performance.now()-start)}
 rows.push([type+' @ 1.12MP',true,elapsed.toFixed(1)+'ms']);
}
return rows;
});
console.log(results.length+' checks',results.filter(x=>!x[1]).length+' failures');console.log(results.filter(x=>!x[1]||x[2]));
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)})

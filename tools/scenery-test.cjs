'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards');
const P=require('../dist/lobby/profile');
const read=file=>fs.readFileSync('dist/'+file,'utf8');
const noop=()=>{}, callbacks={},labels=[],sounds=[],particles=[],visuals=[];
function node(id){
 return {style:{setProperty:noop},classList:{add:noop,remove:noop,contains:()=>false},setAttribute(k,v){labels.push([id,v])},
  getBoundingClientRect:()=>({left:12,top:100,width:100}),firstElementChild:{getBoundingClientRect:()=>({left:12,top:100,width:60,height:40}),getAnimations:()=>[],animate:noop},
  closest:()=>nodes[id],addEventListener(k,v){callbacks[k]=v},querySelector:s=>nodes[s.slice(1)],
  append:el=>particles.push(el.className),replaceChildren:noop,animate:()=>({}),hidden:true}
}
const nodes=Object.fromEntries(['west','shrine','cache','east-action','scenery','scenic-fx','shade'].map(k=>[k,node(k)]));
let t=0,rect={top:0,height:810},resize;
const world={getBoundingClientRect:()=>rect};
class ResizeObserver{
 constructor(callback){resize=callback}
 observe(el){assert.equal(el,world)}
}
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
const prefs={motion:true},c=vm.runInNewContext(read('citadel.js')+'\n'+read('guardians.js')+'\n'+read('transmission.js')+'\n'+read('scenery.js').replace('return {select,paint,react}', 'return {select,paint,react,sandLevel,flight,response}')+';Scenery',{
 Image:class{naturalWidth=1672},Path2D:class{moveTo(){}lineTo(){}arc(){}closePath(){}},ResizeObserver,document:{querySelector:selector=>selector===".world"?world:null,addEventListener:noop,body:node("body"),getElementById:id=>nodes[id],createElement:()=>({...node('sprite'),getContext:()=>context})},prefs,
 performance:{now:()=>t},innerWidth:400,innerHeight:810,setTimeout:fn=>fn(),
 Fields:{browsing:false},audio:{shrineBell:()=>visuals.push("bell"),start:noop,play:name=>sounds.push(name)},
 VFX:{burst:()=>visuals.push('burst'),bolt:()=>visuals.push('bolt')}
});
function click(id){t+=500;callbacks.click({type:'click',detail:0,target:nodes[id],stopPropagation:noop})}
const stages=[...P.FIELDS,...P.MODE_FIELDS];
for(const f of stages){
 c.select(f.id);const before=particles.length;
 c.react([85,400],false);
 assert(c.response(t/1000+.125,false)>0&&c.response(t/1000+.125,true)===0);
 assert.equal(c.response(t/1000+2.3,false),0);
 c.paint(context,1280,720,t/1000+.54,noop,false);

 click('shrine');click('shrine');click('shrine');click('cache');click('east-action');
 assert(particles.length>before);
 for(const [w,h] of [[390,844],[820,950],[1280,720]]){
  let count=0;
  c.paint(context,w,h,t/1000,(g,x,y,r)=>{assert([x,y,r].every(Number.isFinite));count++},false);
  if(f.id!=='network')assert(count>0);
 }
}
// The lower reservoir fills over 23 seconds. Reversals must continue from
// the same level, including a second tap before the return stroke ends.
c.select('singularity');t+=11000;
const sand=()=>c.sandLevel(t/1000);
assert.equal(sand().reverse,false);assert(sand().amount>.47&&sand().amount<.49);
click('east-action');assert(sand().reverse);assert(Math.abs(sand().amount-.5)<.001);
click('east-action');assert(sand().reverse);assert(Math.abs(sand().amount-.25)<.001);
t+=500;assert.equal(sand().amount,0);assert(!sand().reverse);
t+=23000;assert.equal(sand().amount,1);assert(sand().reverse);
t+=2000;assert.equal(sand().amount,0);
c.select('drowned');click('east-action');
const scales=[];context.scale=(x,y)=>scales.push([x,y]);
function shellAt(offset){
 scales.length=0;c.paint(context,844,390,t/1000+offset,noop,false);
 return scales.some(([x,y])=>x>.9&&x<1&&y<.3)
}
assert(shellAt(.14)&&shellAt(.6));assert(!shellAt(1.6));
delete context.scale;
// Check a complete flight against a phone viewport, including the two
// offscreen turns, the smaller inbound ship, and switching away mid-turn.
c.select('harbor');
const ship=nodes['east-action'],flightAt=seconds=>{
 const draws=[];
 context.drawImage=(image,...args)=>{if(image.src==='atelier/airship.webp')draws.push(args)};
 const transforms=[];
 context.scale=(x,y)=>transforms.push([x,y]);
 rect={top:0,height:390};
 c.paint(context,844,390,t/1000+seconds,noop,false);
 assert.equal(draws.length,ship.hidden?0:1);
 const pose=c.flight(seconds);
 if(!ship.hidden){
  assert(transforms.some(([x,y])=>Math.sign(x)===pose.dir&&Math.abs(x)===y));
  const dx=Number(ship.style.transform.split('(')[1].split('px')[0]);
  assert(Math.abs(dx-844*.23*(pose.x-.5))<.01);
 }
 return pose
};
const start=flightAt(0);assert(!ship.hidden&&start.dir===1);
assert(flightAt(2).x>start.x);
flightAt(6);assert(ship.hidden);
const back=flightAt(12);assert(!ship.hidden&&back.dir===-1&&back.size<start.size&&back.y<start.y);
flightAt(18);assert(ship.hidden);
assert.equal(flightAt(24).x,start.x);
flightAt(30);assert(ship.hidden);
c.select('network');assert(!ship.hidden);
delete context.drawImage;delete context.scale;
// The animated eye and wheel must stay registered with the painted table
// after gallery changes and resizes, even at the same window dimensions.
c.select('network');
const shifts=[];
context.translate=(x,y)=>shifts.push([x,y]);
function checkScene(w,h,top,height,gallery,west,east){
 rect={top,height};shifts.length=0;
 c.paint(context,w,h,t/1000,noop,gallery);
 for(const [x,y] of [[0,top],[w*west*.183,height*.751],[w*(1-east+east*.72),height*.455]]){
  assert(shifts.some(([a,b])=>Math.abs(a-x)<.01&&Math.abs(b-y)<.01),'missing landmark origin '+[x,y]);
 }
}
checkScene(390,844,213,351,false,.82,.27);
checkScene(390,844,89,219,true,1,.33);
checkScene(390,844,213,351,false,.82,.27);
resize();
checkScene(390,844,200,377,false,.82,.27);
checkScene(844,390,0,390,false,.82,.30);
checkScene(844,390,0,390,true,1,.33);
checkScene(1366,768,0,768,false,.82,.30);
for(const id of ['shrine','east-action','cache']){
 const titles=labels.filter(([key])=>key===id).map(([,v])=>v);
 assert.equal(new Set(titles).size,id==='cache'?3:stages.length);
 assert(titles.every(v=>!/cannon|treasure/i.test(v)));
}
assert(particles.includes('lantern')&&particles.includes('seal-card')&&particles.includes('note'));
for(const id of ['e1','ft','rw'])assert(fs.existsSync('dist/lobby/reliquary-'+id+'.webp'));
assert.equal(visuals.filter(x=>x==='bolt').length,stages.length-1);
assert.equal(visuals.filter(x=>x==='bell').length,3);
for(const name of new Set(sounds))assert(fs.existsSync('dist/audio/'+name+'.mp3'));
for(const key of ['shrine','caldera','eclipse-table','east','armatures','regalia','airship',...stages.map(f=>f.id)])assert.equal(fs.readFileSync('dist/atelier/'+key+'.webp').toString('ascii',8,12),'WEBP');
const before=particles.length;prefs.motion=false;click('shrine');click('cache');click('east-action');assert.equal(particles.length,before);
c.paint(context,400,810,t/1000,()=>assert.fail('reduced motion'),false);
const initial=sounds.length;nodes.shade.hidden=false;click('cache');assert.equal(sounds.length,initial);
console.log('Verified 11 landmark pairs, three-step effects, distinct east interactions, relic boxes, audio paths, modal and reduced motion handling.');

// Inspect the same clock, profile and bearing centres used in the live pass.
const gearSource=read('transmission.js').replace('return {engage,frame,reset}', 'return {engage,frame,reset,pose,drive,train}');
let mounted=0,removed=0,drawsCount=0;
const gc=new Proxy({...context,drawImage(){drawsCount++}},{get:(o,k)=>o[k]||noop});
const gears=vm.runInNewContext(gearSource+';Transmission',{
 Path2D:class{moveTo(){}lineTo(){}arc(){}closePath(){}},
 document:{createElement:()=>({getContext:()=>gc,clientWidth:253,clientHeight:390,remove(){removed++}}),
 getElementById:id=>{assert.equal(id,'east');return {append(){mounted++}}}}
});
const {train}=gears;
assert.deepEqual(Array.from(train,g=>g.teeth),[36,16,12]);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b);
for(const time of [0,1.15,1.77,2.19,4.95,5000]){
 const before=gears.drive(time);gears.engage(time);
 near(before.angle,gears.drive(time).angle);near(before.rate,gears.drive(time).rate);
 for(let tick=0;tick<180;tick++){
  const angles=gears.pose(time+tick/60);
  for(let k=1;k<train.length;k++){
   const a=train[k-1],b=train[k],line=Math.atan2(b.y-a.y,b.x-a.x);
   near(Math.hypot(b.x-a.x,b.y-a.y),a.r+b.r);
   near(a.r*a.ratio,-b.r*b.ratio);
   const phase=a.teeth*(line-angles[k-1])+b.teeth*(line+Math.PI-angles[k]);
   near(Math.cos(phase),-1);
  }
 }
}
gears.reset();
gears.frame(100,noop,true,844,390,2,false);
assert(drawsCount>0);
const firstDraws=drawsCount;
gears.frame(109,noop,true,844,390,2,false);assert.equal(drawsCount,firstDraws);
gears.frame(117,noop,true,844,390,2,false);assert(drawsCount>firstDraws);
gears.frame(120,noop,false,844,390,2,false);
const still=drawsCount;
gears.frame(180,noop,false,844,390,2,false);assert.equal(drawsCount,still);
gears.frame(200,noop,false,960,540,2,true);assert(drawsCount>still);
gears.reset();assert.equal(mounted,1);assert.equal(removed,1);
console.log('Verified two tooth contacts across 1,080 frames, repeated overdrive, static mode, resize and cleanup.');

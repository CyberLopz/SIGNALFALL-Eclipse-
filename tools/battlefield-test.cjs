'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../dist/cards.js');
const P=require('../dist/lobby/profile.js'),source=fs.readFileSync('dist/battlefield.js','utf8');
let now=0,draws=0,calls=0,sounds=0,refreshes=0,mounts=0,damage;
function draw(...args){
 calls++;
 for(const v of args)if(typeof v==='number')assert(Number.isFinite(v));
}
const grad={addColorStop:draw};
const ctx=new Proxy({drawImage(){assert.fail('No bitmap mask composites on the game canvas')},createLinearGradient:()=>grad,createRadialGradient:()=>grad},
 {get:(o,k)=>o[k]??draw});
const env={performance:{now:()=>now},innerWidth:844,innerHeight:390,
 document:{
  querySelector(s){
   assert.equal(s,'.cast-table');
   return {lastElementChild:'right',insertBefore(el,before){assert.equal(before,'right');mounts++;damage=el}}
  },
  createElement(tag){
   assert.equal(tag,'div');
   const style=new Proxy({},{set(o,k,v){if(k==='maskImage')draws++;o[k]=v;return true}});
   return {style,children:[],append(child){this.children.push(child)},setAttribute(){}}
  }
 },
 VFX:{refresh(){refreshes++}},audio:{play(){sounds++}},Guardians:{notice(){}},Scenery:{react(){}}};
const field=vm.runInNewContext(source+';Battlefield',env);
const fresh=()=>({sides:[0,1].map(()=>({turn:1,core:30,field:[{uid:1}],grave:[]}))});
const paint=(time,on=true)=>field.paint(ctx,844,390,time,draw,on);
const names=new Set();
let id=0;
for(const f of [...P.FIELDS,...P.MODE_FIELDS]){
 const b=fresh();now+=20000;
 const resolve=(hits=[],action={},before=[30,30],motion=true)=>field.resolve(b,action,{},0,before,hits,()=>.37,motion);
 field.sync(b,++id,f.id);
 assert.equal(field.history(),'');
 const old=draws;
 resolve([{side:1,uid:1,hpDelta:0,shieldLost:20}]);paint(now/1000);
 assert.equal(draws,old);
 if(damage)assert(damage.children.every(el=>el.style.display==='none'));
 resolve([{side:1,uid:1,hpDelta:-10}]);paint(now/1000+.6);assert.equal(draws,old+1);
 assert.equal(damage.children.length,2);
 const [lower,upper]=damage.children;
 assert.equal(upper.style.display,'block');assert.notEqual(lower.style.display,'block');
 assert.match(upper.style.backgroundImage,/^url\("atelier\/fracture.webp"\),url\("data:image\/svg/);
 assert.match(upper.style.maskImage,/radial-gradient.*rgba\(255,255,255,/);
 assert.equal(upper.style.webkitMaskImage,upper.style.maskImage);
 assert(!/NaN|Infinity/.test(upper.style.maskImage));
 paint(now/1000+2);assert.equal(draws,old+1);
 b.sides[1].core=10;
 const snapshot=JSON.stringify(b);
 resolve([],{},[30,30]);assert(field.history().includes('Core below half'));
 names.add(field.history());const was=calls;
 for(let i=0;i<75;i++)paint(now/1000+i/10);
 assert(calls-was>500);
 assert.equal(JSON.stringify(b),snapshot);
 field.sync(b,id,f.id);
 assert(field.history().includes('Core below half'));
 field.sync(fresh(),++id,f.id);assert.equal(field.history(),'');
}
assert.equal(names.size,11);assert.equal(sounds,11);assert.equal(mounts,1);
const b=fresh();
field.sync(b,++id,'harbor');
const trigger=(a,c={},hits=[])=>field.resolve(b,a,c,0,[30,30],hits,()=>.5,false);
b.sides[0].turn=3;trigger({type:'end'});assert.match(field.history(),/Storm warning/);
for(const [a,d,label] of [[{type:'play'},{r:'L'},'Legendary arrival'],[{type:'fracture'}, {},'Relic fractured'],[{type:'attack',overclock:true},{},'Overclock']]){
 now+=10000;trigger(a,d);assert(field.history().includes(label))
}
now+=10000;trigger({type:'attack'},{},[2,3].map(uid=>({uid,side:1,destroyed:true})));
assert.match(field.history(),/Double knockout/);
const prev=draws;paint(now/1000,false);assert.equal(draws,prev+1);assert.equal(sounds,11);
assert.equal(damage.children[1].style.display,'block');
assert(!source.includes('source-in'));assert(fs.existsSync('dist/atelier/fracture.webp'));
assert(!source.includes("fillRect(0,0,w,h)"),'Weather cannot shade the whole board');
const log=field.history();b.over=true;now+=10000;trigger({type:'fracture'});assert.equal(field.history(),log);
assert(refreshes>0);
const next=fresh();field.sync(next,++id,'citadel');
assert(damage.children.every(el=>el.style.display==='none'));
next.sides[0].core=15;
field.resolve(next,{type:'attack'},{},1,[30,30],[],()=>.5,true);
paint(now/1000+.06);
const size=()=>parseFloat(damage.children[0].style.maskImage.match(/ellipse ([0-9.]+)/)[1]);
const early=size();paint(now/1000+.55);assert(size()>early);
assert.equal(damage.children[1].style.display,'none');
assert.equal(damage.children[0].style.display,'block');
assert.equal(mounts,1);
console.log('All 11 storms, shield absorption, progressive damage, log, idle cache, reduced motion, cleanup and state isolation verified.');

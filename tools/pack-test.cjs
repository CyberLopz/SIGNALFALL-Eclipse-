'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
require('../dist/cards.js');
const profile=require('../dist/lobby/profile.js');
const CARD=Object.fromEntries(SF_CARDS.map(d=>[d.n,d]));
const api=vm.runInNewContext(fs.readFileSync('dist/lobby/foil.js','utf8')+'\nEclipsePack',{CARD,SF_SECRET});
for(const d of [SF_SECRET,...SF_CARDS])for(const v of ['std','fa','holo','secret']){
 assert.equal(api.isLegend({n:d.n,v}),d.r==='L'&&!d.secret)
}
let seed=1346;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
let leg=0,god=0,rare=0;
for(const [product,key] of [[undefined,'packCount'],['ft','packCountFt'],['rw','packCountRw']]){
 const p=profile.fresh();p[key]=1000;
 for(let i=0;i<1000;i++){
  const shards=p.shards,pack=profile.open(p,random,product),cards=pack.slice().sort((a,b)=>api.rank(a)-api.rank(b));
  assert.equal(p[key],999-i);assert.equal(pack.length,6);
  assert.equal(p.shards-shards,pack.reduce((n,a)=>n+(a.shards||0),0));
  let hit=false;
  if(pack.god)god++;
  for(const card of cards){
   if(api.isLegend(card)){hit=true;leg++}else assert(!hit);
   if(CARD[card.n]?.r==='R'){rare++;assert(!api.isLegend(card))}
  }
 }
 assert.throws(()=>profile.open(p,random,product));
}
assert(god&&leg&&rare);
console.log({packs:3000,leg,god,rare});

// Replay every seal against its own captured entropy to check that the
// selected pack is independent of its neighbours and spends exactly one.
const Covers=require('../dist/lobby/covers.js');
const textures=new Set(), portraits=new Set();
for(const [key,edition] of Object.entries(Covers.series)){
 assert.equal(edition.ids.length,5);
 for(const [index,id] of edition.ids.entries()){
  const name=Covers.src(key,index);
  assert(CARD[id]&&fs.existsSync('dist/lobby/'+name));
  assert.equal(fs.readFileSync('dist/lobby/'+name).toString('ascii',8,12),'WEBP');
  portraits.add(id);textures.add(name);
 }
}
assert.equal(textures.size,15);assert.equal(portraits.size,15);
const box=vm.runInNewContext(fs.readFileSync('dist/lobby/relic.js','utf8')+'\nRelicBox',{Covers});
let boxes=0;
for(const [product,key] of [[undefined,'packCount'],['ft','packCountFt'],['rw','packCountRw']]){
 const player=profile.fresh(); player[key]=500;
 for(let i=0;i<500;i++){
  const tapes=[],before=structuredClone(player);
  const items=box.deal(arr=>{
   for(let j=0;j<arr.length;j++)arr[j]=Math.floor(random()*4294967296);
   tapes.push(arr);return arr
  });
  assert.equal(new Set(items.map(a=>a.name)).size,5);
  assert.deepEqual(player,before);
  const selected=i%5;
  for(let j=0;j<5;j++)if(j!==selected)items[j].random();
  let k=0;
  const expected=profile.open(before,()=>tapes[selected][k++]/4294967296,product);
  const actual=profile.open(player,items[selected].random,product);
  assert.deepEqual(actual,expected);assert.deepEqual(player,before);
  assert.equal(player[key],499-i);boxes++;
 }
}
console.log({boxes,positions:5,sets:3});

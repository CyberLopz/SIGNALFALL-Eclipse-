'use strict';
const assert=require('node:assert/strict');
require('../dist/cards.js');require('../dist/lobby/profile.js');require('../dist/friends.js');
const E=require('../dist/engine.js'),decks=Object.values(SF_DECKS).map(x=>x.cards);
const looks=[Friends.style({core:'aurora'},decks[0]),Friends.style({core:'ember'},decks[1])];
assert.equal(Friends.cleanName('<Sam>&'),'Sam');
assert.equal(Friends.style({core:'corona',frame:'gold',prints:{1234:'fa'}},decks[0],{wins:0}).core,'relay');
assert.deepEqual(Friends.style({prints:{1234:'fa'}},decks[0]).prints,{});
let moves=0;
function pair(seed,fail=()=>assert.fail('sync lost')){
 const engines=[0,1].map(()=>E.create({seed,first:seed%2,decks:[decks[seed%4],decks[(seed>>2)%4]],fractureEnabled:true}));
 const rooms=engines.map((engine,me)=>Friends.create({engine,me,looks,send:p=>rooms[1-me].receive(structuredClone(p)),fail}));
 const views=rooms.map(r=>r.view);
 rooms[1].ready(()=>{});rooms[1].hand([1]);rooms[0].ready(()=>{});rooms[0].hand([0,3]);
 assert.deepEqual(rooms[0].roll,rooms[1].roll.slice().reverse());
 assert.equal(rooms[1].looks[0].core,'ember');
 return {engines,rooms,views}
}
for(let seed=1;seed<=60;seed++){
 const {engines,rooms,views}=pair(seed);
 while(!engines[0].state.over){
  const actor=engines[0].state.active,other=1-actor;
  const a=seed===1?{type:'concede'}:engines[actor].chooseAI(actor)||{type:'end'};
  const x=views[actor].dispatch(0,a,2);assert(x.ok,x.error);
  const p=rooms[other].take();assert.equal(p.seat,2);
  const y=views[other].dispatch(p.i,p.a,p.seat,p);assert(y.ok);
  assert.deepEqual(x.events.flatMap(e=>e.impacts||[]).map(i=>i.side),y.events.flatMap(e=>e.impacts||[]).map(i=>1-i.side));
  assert.deepEqual(engines[0].snapshot(),engines[1].snapshot());
  assert.deepEqual(views[0].state.sides,views[1].state.sides.slice().reverse());
  assert.equal(views[0].state.active,1-views[1].state.active);
  assert(++moves<50000)
 }
 assert.equal(views[0].state.winner,views[1].state.winner===-1?-1:1-views[1].state.winner)
}
let errors=0;
const {rooms,views}=pair(2,()=>errors++);
views[0].dispatch(0,{type:'end'});
const bad=rooms[1].take();bad.h++;
assert(!views[1].dispatch(bad.i,bad.a,bad.seat,bad).ok);assert.equal(errors,1);
const test=pair(4);
test.views[1].dispatch(0,{type:'concede'});
for(const i of [0,1]){const p=test.rooms[i].take();assert(test.views[i].dispatch(p.i,p.a,p.seat,p).ok);assert.equal(test.views[i].state.winner,i)}
console.log('60 synchronized friend duels, '+moves+' moves, mismatch and off-turn concession checks passed');

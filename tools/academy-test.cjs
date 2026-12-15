'use strict';
const assert=require('node:assert/strict');
require('../dist/cards.js');
require('../dist/engine.js');
require('../dist/lobby/profile.js');
const api=require('../dist/lobby/academy.js');
const store=new Map();
global.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
let count=0;
for(const c of api.chapters){
 for(const [index,s] of c.steps.entries()){
  const engine=api.create(c.id,index);
  assert(api.persist(engine.snapshot()));
  assert.deepEqual(api.restore()?.state.academy,engine.state.academy,c.id);
  const path=s.solution||[s.action];
  for(const action of path){
   const move=engine.legalActions(0).find(a=>Object.keys(action).every(k=>a[k]===action[k]));
   assert(move,'No legal move for '+c.id+' / '+index+' '+JSON.stringify(action));
   const result=engine.dispatch(0,move);
   assert(result.ok,result.error);
   api.after(engine,move,result.events);
   assert(api.persist(engine.snapshot()));
  }
  const status=engine.state.academy;
  assert(status.passed,c.id+' / '+index);
  assert.equal(status.finished,index===c.steps.length-1);
  if(status.finished)assert.equal(api.restore(),null);
  count++
 }
}
assert.equal(count,21);
assert.equal(api.read().completed.length,8);
assert.equal(Object.values(api.read().trials).filter(t=>t.hints===0).length,4);
const fail=api.create('tactics',0),end={type:'end'};
api.after(fail,end,fail.dispatch(0,end).events);
assert(fail.state.academy.failed);
api.persist(fail.snapshot());assert.equal(api.restore(),null);
assert.deepEqual([...store.keys()],['signalfall_academy_v1']);
console.log('Passed 21 exercises, 8 chapter completions, 4 clean clears, trial failure, save isolation and resume.');

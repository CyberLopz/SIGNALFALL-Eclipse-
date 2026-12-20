'use strict';
const assert=require('node:assert/strict');
require('../dist/cards.js');require('../dist/breach.js');
const P=require('../dist/lobby/profile.js');
const {start,end,restore,ready,earn,claim,settle,equip,premium}=Season;
const old=P.fresh();delete old.season;old.breach.cores=['ruin'];
const p=P.migrate(old);
assert.deepEqual(p.season,restore());assert.deepEqual(p.breach.cores,['ruin']);
assert.equal(earn(p,'win',start-1),0);assert.equal(earn(p,'win',end),0);
assert.equal(premium(p,end),false);assert.deepEqual(ready(p.season,start-1),[]);
assert.deepEqual(ready(p.season,start).map(r=>r.id),['f1']);
assert.deepEqual(claim(p,'p1',start),[]);
assert.throws(()=>equip(p,'back','sunfall'));
assert.equal(claim(p,'all',start).length,1);
assert.throws(()=>equip(p,'back','sunfall'),/Locked/);
p.packsOpened=10;equip(p,'back','sunfall');
assert.equal(P.migrate(p).season.back,'sunfall');
for(const [mode,type] of [['academy','play'],['fields','play'],['friend','attack'],['career','concede']]){
 assert.equal(settle(p,{over:true,winner:1,log:[]},mode,{type},start),0)
}
const bout={over:true,winner:0,log:[]};
assert.equal(settle(p,bout,'career',{},start),100);
assert.equal(settle(p,bout,'career',{},start),0);
assert.equal(settle(p,{over:true,winner:-1,log:[]},'free',{},start),60);
assert.equal(settle(p,{over:true,winner:1,log:[]},'breach',{},start),185);
assert.equal(earn(p,'raid-win',start),325);assert.equal(p.season.xp,670);
assert.equal(earn(p,'win',start),100);assert.equal(earn(p,'win',start),100);
assert.equal(earn(p,'win',end-1),30);
assert.equal(p.season.xp,900);
const before={...p};
assert.equal(claim(p,'all',start).length,9);
assert.equal(premium(p,start),true);assert.equal(premium(p,start),false);
assert.equal(claim(p,'all',end+1).length,10);assert.equal(claim(p,'all',end+1).length,0);
assert.equal(p.credits,before.credits+280);assert.equal(p.shards,before.shards+65);
for(const [key,amount] of [['packCount',1],['packCountFt',4],['packCountRw',6]])assert.equal(p[key],(before[key]||0)+amount);
assert.throws(()=>equip(p,'back','umbra'),/Locked/);
p.crafts=5;
for(const [k,v] of Object.entries({core:'penumbra',avatar:'heliodor',field:'hollow',back:'umbra',emote:'rise'})){
 equip(p,k,v);const saved=P.migrate(JSON.parse(JSON.stringify(p)));
 assert.equal(saved.season[k]||saved.identity[k],v);
 assert.equal(ready(saved.season,end).length,0)
}
equip(p,'emote','rise');assert.equal(p.season.emote,'');
const bad=restore({...p.season,xp:-1,premium:1,claimed:['f1','f1','p1','p8','f10','invalid']});
assert.deepEqual(bad.claimed,['f1']);assert.equal(bad.back,'');
const q=P.fresh();q.packCount=4;
const now=Date.now;
try{
 Date.now=()=>start;
 for(let i=0;i<4;i++)P.open(q);
 assert.equal(q.season.xp,175);
 for(const task of P.quests()){
  assert.equal(P.progress(q,task.id,task.goal),true);
  assert.equal(P.progress(q,task.id,task.goal),false)
 }
 assert.equal(q.season.xp,425)
}finally{Date.now=now}
console.log('Hollow Sun rewards, XP, objectives, expiry, retroactive claims, cosmetics, equipment and old saves passed.');

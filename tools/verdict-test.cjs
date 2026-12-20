'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards.js');
require('../dist/breach.js');
const P=require('../dist/lobby/profile.js');
const {describe}=vm.runInNewContext(fs.readFileSync('dist/verdict.js','utf8')+'\nVerdict');
const line=(winner,a,b,me=0,log=[])=>describe({winner,sides:[{core:a},{core:b}],log},me);
assert.match(line(0,1,-5),/One Core HP/);
assert.match(line(0,1,-5,1),/held at 1 HP/);
assert.match(line(1,0,30,1),/full power/);
assert.match(line(1,0,30),/dark/);
assert.match(line(1,16,18,0,['Relay conceded.']),/You conceded/);
assert.match(line(-1,-2,0),/Both Cores/);
assert.match(line(-1,7,8),/round limit/);
const p=P.fresh();
assert.equal(p.identity.core,'relay');
assert.throws(()=>P.setIdentity(p,{core:'corona'}),/locked/);
assert.throws(()=>P.setIdentity(p,{core:'missing'}),/Unknown/);
delete p.identity.core;
assert.equal(P.migrate(p).identity.core,'relay');
p.identity.core='lotus';
assert.equal(P.migrate(p).identity.core,'relay');
p.matchesPlayed=9;
const first=P.result(p,{won:true});
assert.deepEqual(first.cores,['Ember','Rift']);
assert.equal(P.result(p,{won:true}).cores,undefined);
P.setIdentity(p,{core:'ember'});
assert.equal(P.migrate(p).identity.core,'ember');
p.packsOpened=2;p.packsOpenedFt=1;p.packsOpenedRw=2;
p.campaignClears=1;p.wins=25;
const funds=p.credits;
assert.throws(()=>P.setIdentity(p,{core:'ruin'}),/locked/);
p.breach.cores=['ruin','echo','abyss'];
p.season.xp=900;p.season.premium=true;p.season.claimed=['p8'];
for(const style of P.CORES){
 P.setIdentity(p,{core:style.id});
 assert.equal(P.migrate(p).identity.core,style.id)
}
assert.equal(p.credits,funds);
console.log('Verified win, loss, draw and concession text, simultaneous Core rewards, all Core styles, locked equipment and save migration.');
const vmContext={URL,location:{href:'https://example.test/sf/game.html'}};
const api=vm.runInNewContext(fs.readFileSync('dist/verdict.js','utf8')+';Verdict',vmContext);
const stub={querySelector(){return this},focus(){},insertAdjacentHTML(){},classList:{add(){}}};
for(const {id} of [...P.FIELDS,...P.MODE_FIELDS])for(const winner of [0,1,-1]){
 const b={winner,sides:[{core:5,hand:[],turn:4},{core:1}]};
 api.show(stub,{b,field:id,reward:'+45',primary:'',home:'',motion:winner!==1});
 assert(stub.innerHTML.includes('/sf/atelier/'+id+'.webp'));
 assert.equal(stub.innerHTML.includes('class="vr-dust')&&stub.innerHTML.includes('--speed:'),winner!==1);
 assert(fs.existsSync('dist/atelier/'+id+'.webp'))
}

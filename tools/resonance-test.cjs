'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards.js');
require('../dist/breach.js');
require('../dist/lobby/profile.js');
require('../dist/resonance.js');
require('../dist/friends.js');
const R=Resonance, catalog=SFProfile.catalog, counts=[1,5,12,25,50], skies=new Set();
for(const {n} of catalog){
 const d={xp:{}};
 const hits=[];
 for(let i=1;i<=51;i++){
  const p=R.play(d,n);
  assert.equal(p.xp,i);
  if(p.unlocked)hits.push(i);
  assert.equal(p.level,counts.filter(m=>m<=i).length);
  if(i<50)assert(!R.equip(d,n,5));
  if(i===5)assert.equal(p.equipped,2);
  if(i===12)assert(R.equip(d,n,-3))
 }
 assert.deepEqual(hits,counts);
 assert.equal(R.state(d,n).equipped,-3);
 for(const code of [0,1,2,3,-3,4,-4,5,-5]){
  assert(R.equip(d,n,code));assert.equal(R.state(d,n).equipped,code)
 }
 skies.add(R.frame(n,5));
 assert.equal(R.state(R.backup(d,catalog),n).equipped,-5);
}
assert.equal(skies.size,154);
const legacy={xp:{0:7,1:25},alt:{0:true}};
const migrated=R.backup(legacy,catalog);
assert.equal(R.state(migrated,0).equipped,2);
assert.equal(R.state(migrated,1).level,4);
assert(migrated.alt[0]);
assert(R.equip(migrated,0,0));
assert.equal(R.state(R.backup(migrated,catalog),0).equipped,0);
const bad=R.backup({xp:{1:-1,2:2,3:'50',4:25},resonance:{1:-5,2:5,4:'bad'}},catalog);
assert.deepEqual(bad.resonance,{});
assert.deepEqual(Friends.style({resonance:{1:-4,2:'4',3:99,4:5}},[1,2,3]).resonance,{1:-4});
// Run the real Vault against in-memory storage. Switching the simulator to a real
// inventory must never transfer a single simulated play or finish.
const store=new Map(),calls={};
const dlg={addEventListener(k,fn){calls[k]=fn},querySelector(){return {style:{setProperty(){}}}},setAttribute(){},showModal(){},dataset:{}};
const profile=SFProfile.fresh();SFProfile.choose(profile,'bulwark');
const ctx={Breach,queueBackup(){},PROFILE:SFProfile,Resonance,SF_SECRET,SF_ART:{},CARD:Object.fromEntries(catalog.map(d=>[d.n,d])),
 document:{createElement:()=>dlg,body:{append(){}}},$:()=>({classList:{add(){}}}),matchMedia:()=>({addEventListener(){}}),
 S:{settings:{mute:true}},SFUI:{prefs:{}},onlineUser:null,currentScreen:'title',esc:String,
 preferredPrint:()=>'std',ownedCount:n=>SFProfile.count(profile,n),
 localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
const code=fs.readFileSync('dist/lobby/archive.js','utf8');
const archive=vm.runInNewContext(code+'\nArchive',ctx);
const click=ac=>calls.click({target:{closest:()=>({dataset:{ac}})}});
archive.forge(13,true);click('attune');click('solar');click('attune');
assert.equal(store.size,0);assert.equal(archive.resonance(13).xp,0);
click('real');click('phase:5');click('attune');assert.equal(store.size,0);
assert.equal(archive.play(1).unlocked,'Ignition');
archive.forge(1);click('attune');assert.equal(archive.equipped(1),1);
assert.equal(archive.play(153),undefined);
ctx.onlineUser={username:'Account2'};assert.equal(archive.equipped(1),0);
ctx.onlineUser=null;assert.equal(archive.equipped(1),1);
const hub=fs.readFileSync('dist/lobby/hub.js','utf8');
const commit=vm.runInNewContext('(mode,friend,practice)=>({resonance:{},prints:{},engine:{state:{}},'+hub.slice(hub.indexOf('  commit(actor'),hub.indexOf('  sync(p)'))+'})',
 {Archive:{play:archive.play,finish:archive.finish,saveMatch(){}},logMatchAction(){},applyLocalEvents(){}});
for(const mode of ['draft','fields','friend','career','gauntlet','free']){
 const bridge=commit(mode,mode==='friend',false),before=archive.resonance(1).xp;
 bridge.commit(1,{type:'play'},{},1);bridge.commit(0,{type:'attack'},{},1);
 assert.equal(archive.resonance(1).xp,before);
 bridge.commit(0,{type:'play'},{},1);
 assert.equal(archive.resonance(1).xp,before+Number(['career','gauntlet','free'].includes(mode)))
}
console.log('All 154 cards, five unlocks, two polarities, preview isolation, saves, friend styles and eligible plays verified.');
// Prestige milestones share historical play counts but never replace chosen foil finishes.
for(const {n} of catalog){
 const item={xp:{},resonance:{}};
 for(const [i,count] of [25,75,150,300,500].entries()){
  item.xp[n]=count-1;
  const code=11+i;
  assert(!R.equip(item,n,code));
  assert(!R.equip(item,n,-code));
  const reward=R.play(item,n);
  assert.equal(reward.mastery,i+1);
  assert(reward.unlocked.includes(R.title(code)));
  assert(R.equip(item,n,code));
  assert.equal(R.state(R.backup(item,[{n}]),n).equipped,code);
  assert(R.frame(n,code).includes('rsPrestige m'+(i+1)));
  assert.equal(R.frame(n,code).includes('rsBlackSun'),count===500);
 }
 assert(R.equip(item,n,-5));
 assert.equal(R.state(item,n).equipped,-5)
}
assert(!R.valid(16));assert(!R.valid(10));
assert.deepEqual(Friends.style({resonance:{1:15,2:16}},[1,2]).resonance,{1:15});
const strike={type:'attack',actor:0,n:1,impacts:[{side:1,destroyed:true},{side:1,destroyed:true},{side:0,destroyed:true}]};
const rec={xp:{1:20}};
assert(!R.strike(rec,1,{...strike,actor:1}));assert(R.strike(rec,1,strike));
assert.deepEqual(R.backup(rec,catalog).combat,{1:{attacks:1,kos:2}});
const xp=archive.resonance(1).xp;
archive.forge(1,true);click('track');click('phase:15');click('attune');
assert(dlg.innerHTML.includes('rsBlackSun'));assert.equal(archive.resonance(1).xp,xp);
archive.forge(1);click('track');click('phase:15');click('attune');
assert.notEqual(archive.equipped(1),15);
while(archive.resonance(1).xp<25)archive.play(1);
click('phase:11');click('attune');assert.equal(archive.equipped(1),11);
click('track');click('phase:3');click('lunar');click('attune');assert.equal(archive.equipped(1),-3);
console.log('Mastery locks, prestige art, card records, backups and Vault switching verified.');

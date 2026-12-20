'use strict';
const assert=require('node:assert/strict');
require('../dist/cards');
require('../dist/engine');
require('../dist/breach');
const profile=require('../dist/lobby/profile');
const R=Breach,deck=SF_DECKS.bulwark.cards;
const monday=Date.UTC(2026,11,14);
assert.equal(R.week(monday-1),-1);
assert.equal(R.week(monday),0);
assert.equal(R.boss(-1).n,61);
assert.deepEqual([1000,651,650,301,300,1].map(R.phase),[1,1,2,2,3,3]);
assert.equal(R.attack(651,18),0);
const act=(e,i,a)=>{
 const result=e.dispatch(i,a);
 assert(result.ok,result.error);
 return result.events
};
const keep=e=>[0,1].forEach(i=>act(e,i,{type:'mulligan',indices:[]}));
const round=(week,hp=1000)=>{
 const s=R.restore(null,R.reset(week)-1);
 s.hp=hp;
 const e=R.start(s,deck,22);
 keep(e);
 return {s,e,b:e.state}
};
const p=profile.migrate(profile.fresh());
const regular=SFEngine.create({decks:[deck,deck],seed:4});
p.battle=regular.snapshot();
const e=R.start(p.breach,deck,789);
e.state.initiative=[6,4];e.state.rollPending=false;
assert(R.commit(p.breach,e));
const q=profile.migrate(JSON.parse(JSON.stringify(p)));
assert.deepEqual(q.battle.sides,p.battle.sides);
const resumed=R.start(q.breach,[],999);
assert.deepEqual(resumed.state.initiative,[6,4]);
assert.deepEqual(resumed.state.sides,e.state.sides);
assert.equal(q.breach.attempts,1);
assert.equal(regular.state.sides[0].core,30);
assert.equal(regular.state.roundLimit,40);
const end={type:'end'},play={type:'play',handIndex:0};
for(const [week,hp,damage] of [[0,1000,12],[1,650,18],[2,300,24]]){
 const {b,e}=round(week,hp);
 const [me,boss]=b.sides;
 me.signal=1;boss.turn=2;
 const hit=act(e,0,end).find(x=>x.type==='bossStrike');
 assert.equal(hit.amount,damage);assert.equal(me.core,90-damage);
 assert.equal(me.signal,week===1?0:1);
 assert.equal(boss.signal,week===1?2:week===2?1:0);
 assert.equal(b.stats[1].core,damage)
}
{
 const {s,e,b}=round(0);
 const [me,boss]=b.sides;
 me.hand=[1];act(e,0,play);act(e,0,end);
 boss.hand=[1];act(e,1,play);act(e,1,end);
 boss.field[0].hp=1;
 act(e,0,{type:'attack',uid:me.field[0].uid,targetUid:boss.field[0].uid});
 assert.equal(boss.core,985);assert.equal(b.breach.guard,6);
 assert.equal(b.stats[0].core,15);
 boss.turn=2;
 act(e,0,end);
 assert.equal(me.core,84);assert.equal(b.breach.guard,0);
 act(e,0,{type:'concede'});assert(R.commit(s,e));
 assert.equal(s.active,null);assert.equal(s.last,15);
 const retry=R.start(s,deck,14);
 assert.equal(retry.state.sides[1].core,985);assert.equal(retry.state.sides[0].core,90);
 assert(!R.commit(s,e));
 const broken=structuredClone(s);broken.active.seed='bad';
 assert.equal(R.restore(broken,monday).active,null);
 assert.equal(R.restore(broken,monday).hp,985);
 const next=R.restore(s,R.reset(0));
 assert.equal(next.active,null);assert.equal(next.attempts,0);assert.equal(next.hp,1000)
}
{
 const {e,b}=round(2,240);
 const [me,boss]=b.sides;
 act(e,0,end);boss.hand=[1];act(e,1,play);act(e,1,end);
 boss.turn=2;act(e,0,end);
 assert.equal(boss.field[0].tbuff,5);assert.equal(boss.field[0].shield,5);
 act(e,1,end);assert.equal(boss.field[0].tbuff,0);
 b.breach.guard=24;boss.turn=5;
 const before=me.core;
 act(e,0,end);assert.equal(me.core,before);assert.equal(boss.field[0].shield,5);
 act(e,1,end);boss.turn=12;act(e,0,end);
 assert.equal(b.winner,-1);assert.equal(boss.turn,12)
}
// Exercise actual boss AI, serializing between moves, through each rotation.
let s;
for(let id=0;id<3;id++){
 const now=R.reset(id)-1234;
 s=R.restore(s,now);
 while(s.hp){
  assert(s.attempts<22);
  let e=R.start(s,deck,4504+s.attempts*271);
  keep(e);
  while(!e.state.over){
   const i=e.state.active;
   act(e,i,e.chooseAI(i));
   const prev=s.hp;
   assert(R.commit(s,e));
   assert(s.hp<=prev);
   if(!e.state.over){
    s=R.restore(JSON.parse(JSON.stringify(s)),now);
    assert(s.active,'lost a valid attempt');
    e=R.start(s,[],777)
   }
  }
 }
 assert.throws(()=>R.start(s,deck,22),/defeated/);
 assert.equal(s.cores.length,id+1);
 const d=R.boss(id);
 assert.equal(R.edition(d.n,d.skin),d);
 assert.equal(R.edition(1,d.skin),undefined);
 assert.equal(R.restore(s,now).hp,0)
}
p.breach=R.restore(s);
for(const key of ['ruin','echo','abyss']){
 profile.setIdentity(p,{core:key});
 assert.equal(profile.migrate(p).identity.core,key)
}
console.log('BREACH verified weekly reset, all boss clears, KOs, phase strikes, persistent HP, retries, save isolation and permanent cosmetics.');

// Old clears had only the Core. Restore exactly one playable print even
// after rotation, including saves with a normal Griever already equipped.
for(const original of [0,1,2]){
 const legacy=profile.fresh();
 legacy.breach={id:-3,hp:0,cores:['ruin']};
 if(original){profile.grant(legacy,153,'std',original);legacy.prints[153]='std'}
 const restored=profile.migrate(legacy);
 assert.equal(restored.collection[153].ruin,1);
 assert.equal(restored.prints[153],'ruin');
 assert.equal(profile.count(restored,153),original+1);
 const deckWithGriever=deck.slice();
 deckWithGriever[deckWithGriever.indexOf(13)===-1?0:deckWithGriever.indexOf(13)]=153;
 for(const n of deckWithGriever)if(n!==153)profile.grant(restored,n);
 assert.deepEqual(SFEngine.validateDeck(deckWithGriever,restored.collection),[]);
 if(original)restored.prints[153]='std';
 const saved=profile.migrate(JSON.parse(JSON.stringify(restored)));
 assert.equal(saved.prints[153],original?'std':'ruin');
 assert.equal(saved.collection[153].ruin,1);assert.equal(profile.grantFoils(saved).length,0);
}
const missing=profile.fresh();
missing.collection[153]={ruin:7};missing.prints[153]='ruin';
assert.equal(profile.count(profile.migrate(missing),153),0);
assert.equal(profile.migrate(missing).prints[153],undefined);
const clear=profile.fresh();
assert.equal(profile.grantFoils(clear).length,0);
clear.breach.cores=['echo','abyss'];
assert.deepEqual(profile.grantFoils(clear),[135,61]);
clear.breach.cores.push('ruin');
assert.equal(profile.grantFoils(clear).length,1);assert.equal(profile.grantFoils(clear).length,0);
assert.equal(clear.prints[153],'ruin');assert.equal(clear.collection[153].ruin,1);
const fs=require('node:fs');
assert(fs.statSync('dist/art/153-ruin.webp').size>50000);
assert.match(R.foilArt(R.boss(0),true),/burning/);assert.doesNotMatch(R.foilArt(R.boss(0),false),/burning/);
console.log('Ruin Foil verified for new and prior clears, deck ownership, rotations and print selection.');

// Verify the same persistence hook the arena calls, including repeat callbacks.
const hallText=fs.readFileSync('dist/lobby/breach-hall.js','utf8');
const persistCode=hallText.slice(hallText.indexOf(' function persist()'),hallText.indexOf(' function countdown()'));
const pilot=profile.fresh();
pilot.breach=R.restore(null,monday);
const session={engine:R.start(pilot.breach,deck,123)};
let stored;
const persist=require('node:vm').runInNewContext(persistCode+';persist',{
 Breach:{...R,week:()=>0},S:pilot,PROFILE:profile,session,save(){stored=structuredClone(pilot)}
});
assert(persist());assert(!stored.collection[153]?.ruin);
session.engine.state.sides[1].core=0;
session.engine.state.over=true;
assert(persist());assert.equal(session.earnedFoil,153);
assert.equal(stored.collection[153].ruin,1);assert.equal(stored.prints[153],'ruin');
assert(!persist());assert.equal(profile.migrate(stored).collection[153].ruin,1);
for(const b of R.bosses){
 const {n,skin}=b;
 for(const q of [0,1,2]){
  const original=profile.fresh();original.breach.cores=[skin];
  if(q){profile.grant(original,n,'std',q);original.prints[n]='std'}
  const migrated=profile.migrate(original);
  assert.equal(migrated.prints[n],skin);assert.equal(profile.count(migrated,n),q+1);
  if(q)migrated.prints[n]='std';
  const again=profile.migrate(migrated);
  assert.equal(again.prints[n],q?'std':skin);
  assert.equal(again.collection[n][skin],1);
  assert.equal(profile.grantFoils(again).length,0);
  again.breach.cores=[];
  assert(!profile.migrate(again).collection[n][skin]);
 }
 assert(fs.statSync('dist/'+R.poster(b)).size>50000);
 const S=profile.fresh(),week=R.bosses.indexOf(b);
 S.breach=R.restore(null,monday+week*604800000);
 const session={engine:R.start(S.breach,deck,935)};
 session.engine.state.sides[1].core=0;session.engine.state.over=true;
 const persist=require('node:vm').runInNewContext(persistCode+';persist',{Breach:{...R,week:()=>week},S,PROFILE:profile,session,save(){}});
 assert(persist());assert.equal(session.earnedFoil,n);
 assert.equal(S.collection[n][skin],1);assert(!persist());
}
console.log('All three Breach editions verified.');

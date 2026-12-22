'use strict';
const assert = require('node:assert/strict');
require('../dist/cards.js');
const E = require('../dist/engine.js'), P = require('../dist/lobby/profile.js');
const academy = require('../dist/lobby/academy.js');
const hands = {bulwark:[1,24,11,4], requiem:[29,47,37,25], deep:[52,72,50,61], choir:[79,110,92,85]};
for (const [starter, hand] of Object.entries(hands)) {
  const cards = SF_DECKS[starter].cards;
  const opts = {decks:[cards,SF_DECKS.deep.cards], aiDeckId:'deep', seed:2026};
  const ordinary = E.create(opts).state, game = E.create({...opts,starter}).state;
  const [player, rival] = game.sides;
  assert.deepEqual(player.hand,hand);
  assert.deepEqual([...player.hand,...player.pile].sort(), [...cards].sort());
  assert.deepEqual(rival,ordinary.sides[1]);
  assert.match(game.starterGuide,/Signal/);
  const profile = P.fresh();
  P.choose(profile,starter);
  delete profile.starterRevision;
  delete profile.collection[hand[1]];
  P.grant(profile,0,'secret');
  const updated = P.migrate(profile);
  assert.deepEqual(updated.grantedDecks,[starter]);
  assert.equal(P.count(updated,0),1);
  for (const id of cards) assert(P.count(updated,id) >= cards.filter(n=>n===id).length);
  assert.deepEqual(P.migrate(updated).collection,updated.collection);
  assert.equal(P.distinctOwned(updated),new Set([...cards,0]).size);
}
assert.equal(new Set(P.catalog.map(d=>d.n)).size,154);
function attack(n,hp,shield=0,attacker=1,signal=0){
  const game = academy.create('basics',2);
  const [own,rival] = game.state.sides;
  own.field[0].n=attacker;
  own.signal=signal;
  Object.assign(rival.field[0],{n,hp,shield});
  assert(game.dispatch(0,{type:'attack',uid:901,targetUid:911}).ok);
  return game.state;
}
const mite=attack(26,7);
assert.match(mite.log.join(' '),/MIRROR MITE fizzles.*0 Signal/);
assert.equal(mite.stats[0].dmg,7);
assert.match(mite.log[0],/for 7\./);
const stolen=attack(26,7,0,1,1);
assert.equal(stolen.sides[1].signal,1);
assert.doesNotMatch(stolen.log.join(' '),/fizzles/);
for(const shield of [6,20]){
  const state=attack(4,50,shield);
  const amount=Math.max(0,15-5-shield);
  assert.equal(state.stats[0].dmg,amount);
  assert(state.log[0].endsWith('for '+amount+'.'));
}
const double=attack(26,1,0,34);
assert.equal(double.stats[0].dmg,1);
assert.equal(double.log.filter(line=>line.includes('hits MIRROR MITE')).length,1);
for(const step of [3,4]){
  const game=academy.create('basics',step);
  assert.equal(game.state.sides[1].field.length,0);
  assert(game.dispatch(0,{type:'attack',uid:901,overclock:step===3}).ok);
  const amount=step===3?70:30;
  assert.equal(game.state.stats[0].core,amount);
  assert(game.state.log.some(line=>line.includes('Core for '+amount+'.')));
}
console.log('Verified starter hands and upgrades, catalog, steals, blocks, armor, overkill, double hits and Academy Core damage.');

// Confirming an abandonment must only discard the selected save slot.
const source = require('node:fs').readFileSync(require.resolve('../dist/lobby/game.js'),'utf8');
const abandon = source.slice(source.indexOf('function abandonBattle('),source.indexOf('function updateLobby('));
for(const free of [false,true]){
  let removed=false,saved=false;
  const S={battle:{seed:1},battleLog:{},wins:5,collection:{0:{secret:1}}};
  const env={networkMatch:null,S,confirm:()=>false,$:()=>({textContent:'Resume Gauntlet'}),
    B:{},engine:{},matchLog:{},battleToken:0,save(){saved=true},updateLobby(){},toast(){},
    localStorage:{removeItem(k){assert.equal(k,'eclipse2-match');removed=true}}};
  const discard=require('node:vm').runInNewContext(abandon+'\nabandonBattle',env);
  discard(free);
  assert(S.battle&&S.battleLog&&!saved&&!removed);
  env.confirm=()=>true;
  discard(free);
  assert.equal(saved,!free);
  assert.equal(removed,free);
  assert.equal(!!S.battle,free);
  assert.equal(!!S.battleLog,free);
  assert.equal(S.wins,5);
  assert.equal(S.collection[0].secret,1);
}
console.log('Verified confirmation, cancellation and isolated save-slot removal.');

// A Core emptied at the start of a turn is lost before Spare Core or The First Word can repair it.
{
  const E=require('../dist/engine.js'),deck=SF_DECKS.bulwark.cards,relic=fx=>SF_CARDS.find(c=>c.fx===fx);
  const table=()=>{const g=E.create({decks:[deck,deck],seed:9});for(const i of [0,1])g.dispatch(i,{type:'mulligan',indices:[]});return g};
  const g=table(),me=g.state.active,foe=g.state.sides[1-me];
  foe.core=1;foe.pile=[];foe.fatigue=0;foe.relics.spareCore=relic('spareCore');
  g.dispatch(me,{type:'end'});
  assert.equal(g.state.over,true);assert.equal(g.state.winner,me);
  // Backup Drive never lifts a 20 HP token above its maximum.
  const h=table(),a=h.state.active,s=h.state.sides[a],t=h.state.sides[1-a];
  const unit=(n,uid,hp)=>({uid,n,hp,maxhp:hp,corr:0,shield:0,depth:0,sick:false,attacked:false,quar:false,usedOc:false,buffNext:0,debuff:0,amp:false,tbuff:0,pbuff:0,errata:0});
  s.field=[unit(13,900,80)];t.field=[unit(25,901,20)];t.relics.backupDrive=relic('backupDrive');
  assert(h.dispatch(a,{type:'attack',uid:900,targetUid:901}).ok);
  assert.equal(t.field[0].hp,20);
}
// Revision 2 swaps four starter cards. Claimed starters gain the new ones and keep the old ones.
for(const [id,out,add] of [['bulwark',[17],[5]],['requiem',[48],[35]],['choir',[88,88],[81,78]]]){
  const owner=P.fresh();P.choose(owner,id);
  for(const n of add)delete owner.collection[n];
  for(const n of out)P.grant(owner,n,'std');
  owner.starterRevision=1;
  const moved=P.migrate(owner),cards=SF_DECKS[id].cards;
  assert.equal(moved.starterRevision,2);
  for(const n of cards)assert(P.count(moved,n)>=cards.filter(c=>c===n).length);
  for(const n of out)assert(P.count(moved,n)>0);
  assert.deepEqual(P.migrate(moved).collection,moved.collection);
}
console.log('Verified lethal turn starts and Backup Drive limits.');

// The corruption trial only teaches its rule while an ignored Lattice Stag is exactly lethal.
{
  const trial=academy.chapters.find(c=>c.steps.some(s=>s.title==='Glitch them out')),step=trial.steps.findIndex(s=>s.title==='Glitch them out');
  const g=academy.create(trial.id,step),stag=SF_CARDS.find(c=>c.n===4);
  assert.equal(g.state.sides[0].core,stag.atk);
  const end=g.dispatch(0,{type:'end'});academy.after(g,{type:'end'},end.events);
  assert.equal(g.state.winner,1);assert.match(g.state.academy.failed,new RegExp('for '+stag.atk+'\\.'));
  const h=academy.create(trial.id,step),play=trial.steps[step].solution[0],r=h.dispatch(0,play);
  assert(r.ok);academy.after(h,play,r.events);assert.equal(h.state.academy.passed,true);
}
console.log('Verified the corruption trial against Lattice Stag.');

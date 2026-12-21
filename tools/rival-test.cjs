'use strict';
const assert=require('node:assert/strict');
require('../dist/cards.js');
const E=require('../dist/engine.js');
const decks=Object.keys(SF_DECKS);
function start(a,b,seed){
 const g=E.create({decks:[a,b].map(k=>SF_DECKS[k].cards),aiDeckId:b,seed,first:1,fractureEnabled:true});
 for(const actor of [0,1])assert(g.dispatch(actor,{type:'mulligan',indices:[]}).ok);
 return g
}
// A 15 ATK Sentipup and Power Surge can win immediately if the order is right.
const g=start('deep','bulwark',33),me=g.state.sides[1];
me.hand=[1,112];me.bw=6;
assert(g.dispatch(1,{type:'play',handIndex:0}).ok);
me.field[0].sick=false;
const before=g.snapshot();
assert.equal(g.chooseAI(1,'standard').type,'attack');
const first=g.chooseAI(1,'expert');
assert.deepEqual(g.snapshot(),before);
assert.equal(first.type,'play');
assert(g.dispatch(1,first).ok);
assert(g.dispatch(1,g.chooseAI(1,'expert')).ok);
assert.equal(g.state.winner,1);
let actions=0;
for(const [i,id] of decks.entries()){
 const match=start(decks[(i+1)%decks.length],id,i+121);
 while(!match.state.over&&match.state.actionCount<800){
  const actor=match.state.active;
  const move=match.chooseAI(actor,'expert');
  const copy=match.snapshot();
  copy.seed=9183;copy.sides[1-actor].hand.fill(24);
  copy.sides.forEach(s=>s.pile.reverse());
  assert.deepEqual(E.create({state:copy}).chooseAI(actor,'expert'),move);
  assert(match.dispatch(actor,move).ok);
  actions++;
 }
 assert(match.state.over)
}
console.log('Expert combos, legal plays, hidden-card independence and match completion:',actions,'actions');

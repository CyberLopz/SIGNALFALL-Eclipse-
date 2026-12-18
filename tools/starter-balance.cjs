'use strict';
// Each shuffle plays twice with opposite initiative. Rotate which deck sits in seat zero.
const assert=require('node:assert/strict');
require('../dist/cards.js');
const engine=require('../dist/engine.js'),ids=Object.keys(SF_DECKS);
const count=Number(process.argv[2]||100);
assert(count>=4&&count%4===0);
for(const arena of [false,true]){
 const totals=ids.map(()=>0);
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
  let points=0;
  for(let k=0;k<count;k++){
   const seat=k>>1&1, pair=seat?[j,i]:[i,j];
   const game=engine.create({decks:pair.map(key=>SF_DECKS[ids[key]].cards),first:k%2,
    seed:Math.imul(62735+(k>>2),0x9e3779b1)>>>0,
    ...(arena?{aiDeckId:ids[pair[1]],fractureEnabled:true}:{})});
   const act=p=>assert(game.dispatch(p,game.chooseAI(p)).ok);
   act(0);act(1);
   while(!game.state.over){assert(game.state.actionCount<500);act(game.state.active)}
   points+=game.state.winner===seat?1:game.state.winner===-1?.5:0
  }
  console.log(arena?'Eclipse':'Standard',ids[i],ids[j],points,count-points);
  totals[i]+=points;totals[j]+=count-points
 }
 console.log('Win %',totals.map(n=>(100*n/(count*3)).toFixed(1)))
}

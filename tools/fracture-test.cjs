'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
require('../dist/cards.js');
const E=require('../dist/engine.js'),run=require('../dist/lobby/draft.js');
const defs=[...SF_CARDS,SF_SECRET],deck=SF_DECKS.bulwark.cards;
for(const d of defs.filter(d=>d.t==='R')){
 const g=E.create({decks:[deck,deck],fractureEnabled:true}),s=g.state.sides[0],a={type:'fracture',n:d.n};
 assert(E.fractureText(d.n));
 assert(g.legal(0,a));
 for(const i of [0,1])assert(g.dispatch(i,{type:'mulligan',indices:[]}).ok);
 assert(g.legal(0,a));
 s.relics[d.fx]=d;
 assert(g.legal(1,a));
 s.hand=[1];s.bw=1;assert(g.dispatch(0,{type:'play',handIndex:0}).ok);
 const c=s.field[0];c.corr=1;
 if(d.n===23||d.n===96)assert(g.legal(0,a));
 s.core=18;s.grave.push({...c,n:13,uid:22});
 const before=g.snapshot(),preview=g.preview(0,a);
 assert.deepEqual(g.snapshot(),before);
 assert(g.legalActions(0).find(x=>x.type==='fracture'));
 assert(g.dispatch(0,a).ok);
 assert.equal(s.core,preview.sides[0].core);
 assert(!s.relics[d.fx]);assert.equal(s.fractured,d.n);
 if(d.n===96)assert.equal(s.core,26);
 if(d.n===120){assert.equal(s.bw,3);assert.equal(s.signal,before.sides[0].signal+2)}
 if(d.n===23){assert.equal(s.field[1].n,13);assert(s.field[1].sick);assert.equal(s.field[1].hp,s.field[1].maxhp);assert(!s.grave.length)}
 if(d.n===22){assert.equal(c.shield,25);assert.equal(c.corr,0)}
 if(d.n===46)assert.equal(s.hand.length,2);
 s.relics[d.fx]=d;
 assert(!E.create({state:g.snapshot()}).dispatch(0,a).ok);
}
let count=0,fractures=0;
for(let i=0;i<120;i++){
 const r=run.start();assert.equal(new Set(r.packs.flat()).size,30);
 for(let j=0;j<5;j++){
  r.open=true;r.selected=r.packs[j].slice(0,3);assert(!run.lock(r));
  r.selected=r.packs[j].filter((_,k)=>k!==i%6&&k!==(i+1)%6);assert(run.lock(r))
 }
 assert.deepEqual(E.validateDeck(r.cards),[]);
 assert(r.cards.some(n=>SF_CARDS.find(c=>c.n===n).t==='R'));
 for(let wins=0;wins<3;wins++){
  const temp=structuredClone({...r,wins});let e=run.game(temp);
  while(!e.state.over){
   const j=e.state.phase==='mulligan'?+e.state.mulligans[0]:e.state.active;
   const a=e.chooseAI(j);assert(a);if(a.type==='fracture')fractures++;
   const res=e.dispatch(j,a);assert(res.ok,res.error);
   assert(e.state.actionCount<500);
   if(!e.state.over&&e.state.actionCount%8===0){
    run.update(temp,e);const restored=run.game(JSON.parse(JSON.stringify(temp)));assert.deepEqual(e.snapshot(),restored.snapshot());e=restored
   }
  }
  run.update(temp,e);
  if(e.state.winner===0&&wins<2)assert.equal(temp.wins,wins+1);
  else {assert(temp.result);assert(!temp.cards.length);assert(!temp.packs.length)}
  count++
 }
}
const legend=JSON.parse(fs.readFileSync('dist/legends.js','utf8').split('= ')[1].trim().slice(0,-1));
const glyphs=new Set();
for(const d of defs.filter(d=>d.r==='L')){
 assert(legend[d.n]);glyphs.add(legend[d.n][1]);
 for(const stem of ['summon','finish'])assert(fs.statSync('dist/audio/'+stem+'-'+d.n+'.mp3').size>10000)
}
assert.equal(glyphs.size,19);assert(fractures);
console.log({matches:count,fractures,relics:21,glyphs:glyphs.size})

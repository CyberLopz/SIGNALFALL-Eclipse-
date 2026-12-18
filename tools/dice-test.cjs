'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
require('../dist/cards.js');
const engine=require('../dist/engine.js');
const {roll,orient,mesh}=vm.runInNewContext(fs.readFileSync('dist/dice.js','utf8')+'\nInitiative');
const outcomes=new Map(),wins=[0,0];
for(let v=0;v<240;v++){
 const [a,b]=roll(()=>v);
 assert(a>=1&&a<=6&&b>=1&&b<=6&&a!==b);
 wins[+(b>a)]++;
 const pair=a+','+b;
 outcomes.set(pair,(outcomes.get(pair)||0)+1);
}
assert.equal(outcomes.size,30);
assert([...outcomes.values()].every(n=>n===8));
assert.deepEqual(wins,[120,120]);
let seq=[255,240,29];assert.deepEqual([...roll(()=>seq.shift())],[6,5]);
assert.equal(mesh.length,26);
for(const side of [-1,1])for(let n=1;n<=6;n++){
 const rotate=orient(n,side,0),faces=mesh.filter(p=>p.i).sort((a,b)=>rotate(b.n)[2]-rotate(a.n)[2]);
 assert.equal(faces[0].i,n);
}
const code=fs.readFileSync('dist/arena.js','utf8');
const enter=code.slice(code.indexOf('async function enterMatch()'),code.indexOf('function mulligan()'));
(async()=>{
 for(const first of [1,0]){
  const e=engine.create({decks:[SF_DECKS.bulwark.cards,SF_DECKS.requiem.cards],aiDeckId:'requiem'});
  const B=e.state,events=[],dice=first?[2,6]:[5,4];
  B.rollPending=true;
  const run=vm.runInNewContext(enter+'\nenterMatch',{B,matchID:5,busy:false,$:()=>({}),prefs:{},document:{body:{classList:{add(){},remove(){}}}},
   Initiative:{ready(){events.push('ready')},roll(){events.push('roll');return dice},show(d){assert.equal(d,dice);events.push('show')}},
   enemy:()=>'Rival',bridge:{saveInitiative(){assert.equal(B.active,first);events.push('save')}},persist(){},render(){},mulligan(){events.push('hand')}});
  await Promise.all([run(),run()]);await run();
  assert.deepEqual(events,['ready','roll','save','show','hand','hand']);
  const game=engine.create({state:e.snapshot()});
  assert.deepEqual(game.state.initiative,dice);
  for(const i of [0,1])assert(game.dispatch(i,{type:'mulligan',indices:[]}).ok);
  assert.equal(game.state.active,first);
  assert.equal(game.state.sides[first].turn,1);
  assert.equal(game.state.sides[1-first].turn,0);
 }
 console.log('Verified 30 fair dice outcomes, all landing faces, arena gating, save, resume and both first turns.');
})().catch(e=>{console.error(e);process.exitCode=1});

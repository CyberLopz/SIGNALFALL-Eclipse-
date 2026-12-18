'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards.js');
const engine=require('../dist/engine.js'),profile=require('../dist/lobby/profile.js');
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const arena=read('arena'),noop=()=>{};
const gradient=()=>({addColorStop:noop});
let strokes=0;
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,stroke(){strokes++},globalAlpha:1},{get:(t,k)=>t[k]??noop});
const canvas=()=>({clientWidth:250,getContext:()=>ctx});
const sockets=[0,1].map(()=>{const c=canvas();return {querySelector:()=>c,setAttribute:noop}});
const env={devicePixelRatio:1,performance:{now:()=>100},window:{addEventListener:noop},requestAnimationFrame:()=>1,
 document:{getElementById:id=>sockets[+id.slice(-1)],createElement:canvas,addEventListener:noop}};
const [core,fx]=vm.runInNewContext(read('foundation')+'\n'+read('finisher')+'\n;[Cores,CoreBreak]',env);
assert.deepEqual(Object.keys(fx.styles),['void',...profile.coreSets.map(c=>c.id)]);
assert.equal(fx.phase(0).zoom,0);
assert.equal(fx.phase(1.25).spread,1);
assert.equal(fx.phase(fx.hit).pull,1);
assert.equal(fx.phase(fx.duration).zoom,0);
const audio=new Set();
for(const [key,spec] of Object.entries(fx.styles)){
 audio.add(spec.hz);
 for(const side of [0,1]){
  const skins=[null,null];skins[side]=key;
  core.update([{core:1},{core:30}],key+side,true,noop,skins);
  const lens=core.closeup(side,1000);
  assert.equal(lens.style,key);
  const before=strokes;
  for(const t of [0,.36,.9,1.28,1.6,1.75,fx.hit,2.02,2.65])fx.paint(ctx,lens,t,312);
  assert(strokes>before+80)
 }
}
assert.equal(audio.size,1+profile.coreSets.length);
const cut=(from,to)=>arena.slice(arena.indexOf(from),arena.indexOf(to,arena.indexOf(from)));
const actionGate=vm.runInNewContext('(B,a,academy,move,prefs)=>{'+cut(' const destroyed=B.over',' const deploy=out.events')+'return closeup}');
const b={over:true,sides:[{core:-4},{core:25}]};
assert(actionGate(b,{type:'attack'},false,true,{movies:true}));
assert(actionGate(b,{type:'play'},false,true,{movies:true}));
for(const [state,type,academy,move,movies] of [
 [b,'concede',false,true,true],[{...b,over:false},'attack',false,true,true],
 [{over:true,sides:[{core:1},{core:4}]},'end',false,true,true],
 [b,'attack',true,true,true],[b,'attack',false,false,true],[b,'play',false,true,false]
])assert(!actionGate(state,{type},academy,move,{movies}));
const fixture=read('finisher');
const play=fixture.slice(fixture.indexOf(' function startDemo()'),fixture.indexOf(' return {phase,paint'));
for(const targetSide of [0,1]){
 const writes=[];
 const fixtureEnv={career:false,SFEngine:engine,SF_DECKS,SF_CARDS,SF_SECRET,targetSide,URLSearchParams,location:{search:'?finishers'},
 localStorage:{setItem:(...args)=>writes.push(args)},setTimeout:f=>f(),clearTimeout:noop,document:{body:{classList:{remove:noop}}},
 $:()=>({replaceChildren:noop}),$$:()=>[],audio:{resumeBattle:noop},clearVerdict:noop,tools:noop,render:noop};
 const test=vm.runInNewContext('const'+cut(' D=Object.fromEntries','const icons=')+cut('let game, B','let prefs=')+
 cut('const enemy=','function tools()')+cut('const persist=','let toastTimer')+play+
 `function execute(a){const out=game.dispatch(B.active,a);persist();write('record',[]);return out}
 startDemo();[B.over,B.winner,B.sides[targetSide].core]`,fixtureEnv);
 assert(test[0]);assert.equal(test[1],1-targetSide);assert(test[2]<=0);assert.equal(writes.length,0)
}
console.log('Tested all thirteen finishes on both sides, lethal gating, reduced motion, and both preview outcomes without save writes.');

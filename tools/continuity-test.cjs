'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards.js');require('../dist/breach.js');require('../dist/resonance.js');
const E=require('../dist/engine.js'),P=require('../dist/lobby/profile.js'),R=require('../dist/lobby/draft.js');
const files=name=>fs.readFileSync('dist/lobby/'+name+'.js','utf8');
for(const first of [0,1])for(const id of Object.keys(SF_DECKS))for(const campaign of [false,true]){
 const seed=321+first,myDeck=SF_DECKS[id].cards,foeDeck=SF_DECKS.deep.cards;
 const start={rules:E.RULES_VERSION,first,aiDeckId:'deep',starter:campaign?null:id,...(campaign?{campaignNode:'final-boss',modifier:'final-boss',plusCycle:1,boons:['shield','signal']}: {})};
 const game=E.create({...start,seed,decks:[myDeck,foeDeck],fractureEnabled:true}),b=game.state,actions=[];
 function act(actor){const a=game.chooseAI(actor);actions.push({actor,a});assert(game.dispatch(actor,a).ok)}
 act(0);act(1);while(!b.over){assert(actions.length<500);act(b.active)}
 const entry={seed,mode:campaign?'campaign':'ai',replayable:true,start,actions,foe:'Deep',myDeck,foeDeck,at:Date.now(),turns:b.sides[0].turn,result:b.winner===0?'W':b.winner===1?'L':'D',final:{digest:E.finalDigest(b),dv:E.DIGEST_VERSION,cores:b.sides.map(s=>Math.max(0,s.core))}};
 const migrated=P.sanitizeHistory([entry])[0];
 const frames=P.replay(migrated);assert.equal(frames?.length,actions.length+1);
 assert.equal(P.replay({...entry,mode:'p2p'}),null);
 assert.equal(P.replay({...entry,final:{...entry.final,digest:'badbad00'}}),null);
 assert.equal(P.replay({...entry,actions:actions.slice(1)}),null);
 if(!campaign){delete entry.start.starter;assert(P.replay(entry))}
}
const run=R.start();run.open=true;run.selected=run.packs[0].slice(0,2);
assert.deepEqual(R.restore(run),run);
assert.throws(()=>R.restore({...run,selected:[999]}));
while(run.step<5){run.open=true;run.selected=run.packs[run.step].slice(0,4);assert(R.lock(run))}
const g=R.game(run);g.dispatch(0,{type:'mulligan',indices:[]});g.dispatch(1,{type:'mulligan',indices:[]});R.update(run,g);
assert.deepEqual(R.game(R.restore(run)).snapshot(),g.snapshot());
const a=files('archive'),source=a.slice(a.indexOf('  backup(){'),a.indexOf('  install(next)'));
const pilot=P.fresh();P.grant(pilot,61);
const data={run,pins:[61,null,null],theme:3,clears:2,xp:{61:12},resonance:{61:3},alt:{}};
const archive=vm.runInNewContext('({'+source+'})',{PROFILE:P,data,skin:['a','b','c','d'],load(){},all:P.catalog,Resonance,RelicRun:R});
const copy=JSON.parse(JSON.stringify(archive.backup()));
assert.deepEqual(JSON.parse(JSON.stringify(archive.prepareRestore(copy,pilot))),data);
assert.equal(archive.prepareRestore({xp:{}},pilot).clears,2);
assert.throws(()=>archive.prepareRestore({...copy,theme:22},pilot));
console.log('Verified 16 match replays, tampered/incomplete recording rejection, Vault, Draft picks, live run and legacy saves.');

// Exercise the production writer against an in-memory user-selected file.
async function testMirror(){
 const game=files('game'),mirrorCode=game.slice(game.indexOf('var saveMirror;'),game.indexOf('function installBackups()'));
 const env={clearTimeout,setTimeout,onlineUser:null,Archive:archive,S:pilot,deckStats:{},$:()=>({}),toast(){}};
 const mirror=vm.runInNewContext(mirrorCode+';({link:link=>saveMirror=link,current:()=>saveMirror,writeBackup})',env);
 let text='';
 const link={handle:{name:'save.json',
  async getFile(){return {size:text.length,text:async()=>text}},
  async createWritable(){let next;return {async write(s){next=s},async close(){text=next},async abort(){}}}
 },last:'',pending:true};
 mirror.link(link);await mirror.writeBackup(link);
 assert.equal(JSON.parse(text).resonance.clears,2);
 pilot.wins=9;link.pending=true;await mirror.writeBackup(link);
 assert.equal(JSON.parse(text).profile.wins,9);
 text='external';link.pending=true;await mirror.writeBackup(link);
 assert.equal(mirror.current(),null);assert.equal(text,'external');
 console.log('Linked backup updates and external change protection passed.')
}
testMirror().catch(error=>{console.error(error);process.exitCode=1});

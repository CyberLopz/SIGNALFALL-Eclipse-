'use strict';
// Exercise the same dynamic paths used by the arena and the Vault.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
require('../dist/cards.js');
const D=Object.fromEntries([...SF_CARDS,SF_SECRET].map(d=>[d.n,d]));
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const loaded=[],played=[];
const stub={addEventListener(){}};
const context={window:stub,document:stub,D,prefs:{sound:true},fetch:async path=>{
 loaded.push(path);
 return {ok:true,arrayBuffer:async()=>fs.readFileSync('dist/'+path)};
}};
const src=read('sound');
const bank=vm.runInNewContext(src.replace('let ctx,mix','let ctx={decodeAudioData:async b=>b},mix')+';audio',context);
const vault=read('lobby/archive');
const player=vm.runInNewContext(`let voice;${vault.slice(vault.indexOf('function playClip'),vault.indexOf("dlg.addEventListener('click'"))}
 (n)=>{switch('voice'){${vault.match(/case 'voice':[^\n]+/)[0]}}}`,{
 def:n=>D[n],S:{settings:{sfx:100}},Audio:class{constructor(path){played.push(path)}play(){return Promise.resolve()} pause(){}}
});
for(const [n,clip] of [[135,'sable-v3'],[153,'griever-v3'],[13,'summon-13'],[0,'summon-0']]){
 const file='audio/'+clip+'.mp3';
 bank.prepare('summon-'+n);
 assert.equal(loaded.at(-1),file);
 player(n);assert.equal(played.at(-1),'../'+file);
 assert.deepEqual(fs.readFileSync('dist/'+file),fs.readFileSync('dist/audio/summon-'+n+'.mp3'));
 bank.prepare('finish-'+n);assert.equal(loaded.at(-1),'audio/finish-'+n+'.mp3');
}
console.log('Arena, Vault and legacy voice paths match. Finishers and unmodified characters retain their cues.');

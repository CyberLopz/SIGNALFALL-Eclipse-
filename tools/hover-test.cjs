'use strict';
// Exercise the pack mixer with a virtual clock and tracked Web Audio nodes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const started=[],decoded=[],settings={sfx:70,mute:false};
class AudioContext{
 currentTime=1;
 createGain(){return {gain:{setTargetAtTime(){}},connect(){return this},disconnect(){}}}
 createStereoPanner(){return {...this.createGain(),pan:{value:0}}}
 createBufferSource(){
  const source={playbackRate:{},connect(){},start(){started.push(source)},stop(at){source.stopAt=at}};
  return source
 }
 async decodeAudioData(path){assert(fs.statSync(path).size>0);decoded.push(path);return path}
}
const sandbox={AudioContext,window:{AudioContext},S:{settings},save(){},applyMusicVol(){},
 document:{querySelector:()=>({volume:1,play:async()=>{}})},
 fetch:async url=>({arrayBuffer:async()=>url.replace('../','dist/')})};
const code=fs.readFileSync('dist/lobby/foil.js','utf8').replace('return {open,isLegend,rank}','return {mixer}');
const mixer=vm.runInNewContext(code+'\nEclipsePack.mixer',sandbox);
(async()=>{
 const m=mixer();
 const first=await m.play('hover-e1');
 assert(first.buffer.endsWith('hover-e1.mp3'));
 const second=await m.play('hover-ft');
 assert(first.stopAt>1&&first.stopAt<=1.06);
 assert(second.buffer.endsWith('hover-ft.mp3'));
 const stale=m.play('hover-e1'),newest=m.play('hover-rw');
 assert.equal(await stale,undefined);
 const third=await newest;
 assert(third.buffer.endsWith('hover-rw.mp3'));
 assert(second.stopAt);
 await m.play('pick');
 assert(third.stopAt);
 assert.equal(started.length,4);
 m.toggle();
 await m.play('hover-rw');assert.equal(started.length,4);
 m.toggle();
 const pending=m.play('hover-ft');m.close();await pending;
 assert.equal(started.length,4);
 assert(!decoded.some(f=>f.includes('foil-mark')));
 console.log('Pass: three hover voices, crossfade, stale triggers, pack selection, mute and exit');
})().catch(e=>{console.error(e);process.exitCode=1});

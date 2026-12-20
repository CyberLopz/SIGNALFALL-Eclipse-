'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let t=0;
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const s=vm.runInNewContext(read('citadel').replace('return {paint,reset,light,release,strike}', 'return {reset,light,release,strike,oscillation,position,lights,glow,wind}')+';Citadel',{performance:{now:()=>t*1000}});
assert.equal(s.oscillation(1),0);
s.strike(-1);
assert(s.oscillation(.28)<-.1);
assert(s.oscillation(.94)>0);
assert(Math.abs(s.oscillation(6))<.002);
t=.53;
const before=s.oscillation(t);
s.strike(1);
assert.equal(s.oscillation(t),before);
assert(s.oscillation(t+.3)>.1);
s.reset();
assert.equal(s.oscillation(t),0);
assert.equal(s.lights.length,15);
for(const l of s.lights){
 t+=4.5;
 const [x,y]=s.position(l,t);
 assert(Math.abs(Math.hypot(x-l.x,y-l.pivot)-(l.y-l.pivot))<1e-6);
 s.light(x,y,true);
 assert.equal(s.glow(l,t+5),1);
 assert.equal(s.lights.filter(k=>s.glow(k,t)>0).length,1);
 t+=5;s.release();
 assert(s.glow(l,t+1)<.32&&s.glow(l,t+1)>.14);
 assert.equal(s.glow(l,t+4.2),0)
}
s.light(185,268,true);s.reset();
assert(s.lights.every(l=>s.glow(l,t)===0));
// Exercise the actual ringing code with a recording Web Audio graph.
const modes=[],out={},prefs={sound:true,fx:80};
const ctx={
 currentTime:8,
 createStereoPanner(){return {pan:{},connect:bus=>assert.equal(bus,out)}},
 createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(level){assert(level>0)},exponentialRampToValueAtTime(v){assert(v>0)}},connect(){}}},
 createOscillator(){
  const n={frequency:{},connect:x=>x,start(at){n.startTime=at},stop(at){n.stopTime=at}};
  modes.push(n);return n
 }
};
const noop=()=>{};
const audio=vm.runInNewContext(read('sound').replace('return {shrineBell,scene','ctx=mock;fx=output;return {shrineBell,scene')+';audio',{
 mock:ctx,output:out,prefs,window:{addEventListener:noop},document:{addEventListener:noop},fetch:async()=>({arrayBuffer:noop})
});
prefs.sound=false;audio.shrineBell(-.6);assert.equal(modes.length,0);
prefs.sound=true;prefs.fx=0;audio.shrineBell(-.6);assert.equal(modes.length,0);
prefs.fx=80;audio.shrineBell(-.6);
assert(modes.length>=8);
assert(modes.every(n=>n.startTime===8.127&&n.stopTime>n.startTime&&n.frequency.value>0));
assert(modes[0].stopTime>12);
console.log('Verified bell decay, repeated strikes, lantern suspension, individual hold and fade, audio timing and mute controls.');
const delays=[],cuts=[];
const bus=()=>({connect:n=>n});
const roomMock={currentTime:1,createBiquadFilter:()=>({...bus(),Q:{},frequency:{setTargetAtTime:v=>cuts.push(v)}}),
 createDelay:()=>({...bus(),delayTime:{setTargetAtTime:v=>delays.push(v)}}),
 createStereoPanner:()=>({...bus(),pan:{}}),createGain:()=>({...bus(),gain:{setTargetAtTime:noop}})};
const space=vm.runInNewContext(read('sound').replace('return {shrineBell,scene','ctx=roomMock;fx=output;return {shrineBell,scene')+';audio',{
 roomMock,output:out,prefs,window:{addEventListener:noop},document:{addEventListener:noop},fetch:async()=>({arrayBuffer:noop})
});
for(const id of ['network','frozen','drowned','citadel','hollow','athenaeum','grove','singularity','riftgate','celestial','harbor'])space.scene('citadel',id);
assert.equal(new Set(cuts).size,11);assert.equal(delays.length,22);assert(delays.every(d=>d>0&&d<.5));

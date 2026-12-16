'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const read=path=>fs.readFileSync('dist/'+path+'.js','utf8');
const fail=new Set(),requests=[];
const A=vm.runInNewContext(read('adaptive')+';Adaptive',{
 AbortController,
 fetch:async(path,{signal})=>{
  requests.push({path,signal});assert(fs.existsSync('dist/'+path),path);
  return {ok:!fail.has(path),arrayBuffer:async()=>path}
 }
});
assert.deepEqual([30,21,20,11,10,6,5,1].map(A.section),[0,0,1,1,2,2,3,3]);
const B={sides:[{core:30},{core:60,maxCore:60}]},history=[];
const pulse=vm.runInNewContext(read('pulse')+';pulse',{Adaptive:A,B,audio:{danger:n=>history.push(n)},Cores:{update(){}},matchID:7,prefs:{},finisherDemo:false,bridge:null});
for(const [mine,theirs] of [[30,60],[20,60],[10,60],[5,60],[27,20],[30,10],[30,60]]){
 B.sides[0].core=mine;B.sides[1].core=theirs;pulse.impact()
}
assert.deepEqual(history,[0,1,2,3,2,3,0]);
const starts=[],status=[];
function node(){return {connect(other){this.next=other;return other},disconnect(){}}}
const ctx={
 currentTime:0,
 async decodeAudioData(path){return {path,duration:durations.get(path)||13.7}},
 createGain(){return {...node(),gain:{cancelScheduledValues(){},setTargetAtTime(v,t){this.target=v;this.at=t}}}},
 createBufferSource(){return {...node(),playbackRate:{},start(t=0,offset=0){this.t=t;this.offset=offset;starts.push(this)},stop(){this.stopped=true}}}
};
const durations=new Map(),out=node(),ending=node(),score=A.create(ctx,out,'audio/',v=>status.push(v));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 for(const [id,[bpm,bars]] of Object.entries(A.charts)){
  for(const stem of ['mist','drive','metal','heart','win']){
   const file='audio/score/'+id+'-'+stem+'.mp3';
   const raw=execFileSync('ffmpeg',['-v','error','-i','dist/'+file,'-ac','1','-ar','44100','-f','s16le','-'],{maxBuffer:5000000});
   const duration=raw.length/88200;
   assert(Math.abs(duration-(stem==='win'?9*60/bpm+2.5:4*bars*60/bpm))<.001,file);
   assert(new Int16Array(raw.buffer,raw.byteOffset,raw.length/2).some(v=>v>4000),file);
   durations.set(file,duration)
  }
  const anchor=ctx.currentTime;
  score.change(0);score.cue(id);ctx.currentTime+=.338;await flush();
  assert.equal(status.at(-1),'ready');
  const loops=starts.slice(-6);
  const layer=n=>loops.find(s=>s.buffer.path.endsWith('-'+n+'.mp3')).next.gain;
  for(const s of loops){
   assert(s.loop);assert(Math.abs((s.t-anchor)-s.offset/s.playbackRate.value)<1e-6);
   assert(s.next.next===out)
  }
  assert(layer('mist').target>1);assert.equal(layer('metal').target,0);
  const count=starts.length;
  for(const n of [1,2,3,0]){
   ctx.currentTime+=.263;
   score.change(n);
   const times=loops.map(s=>s.next.gain.at);
   assert.equal(new Set(times).size,1);
   assert(times[0]>=ctx.currentTime&&times[0]-ctx.currentTime<=30/bpm+.001);
   assert.equal(layer('drive').target>0,n>=1);assert.equal(layer('metal').target>0,n>=2);assert.equal(layer('heart').target>0,n===3)
  }
  assert.equal(starts.length,count);
  assert(await score.resolve(ending,()=>true));
  assert.equal(starts.at(-1).buffer.path,'audio/score/'+id+'-win.mp3');
  assert.equal(starts.at(-1).next.next,ending);
  score.silence();assert(starts.at(-1).stopped);
  score.stop();assert(loops.every(s=>s.stopped))
 }
 const n=starts.length;score.cue('network');score.cue('frozen');await flush();
 assert.equal(starts.length,n+6);assert(requests.at(-8).signal.aborted);
 fail.add('audio/score/citadel-mist.mp3');score.cue('citadel');await flush();
 assert.equal(status.at(-1),'partial');assert(starts.findLast(s=>s.buffer.path==='audio/collapse.mp3').next.gain.target>0);
 score.stop();
 console.log('30 audio renders decoded. Verified duration, thresholds, both Cores, healing, synchronized gain changes, victory, cancellation and fallback.')
})().catch(e=>{console.error(e);process.exitCode=1})

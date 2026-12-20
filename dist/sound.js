'use strict';
const audio=(()=>{
 let ctx,mix,analyser,music,fx,duck,tracks={},adaptive,ending;
 let level=0,ended=false,arena='citadel',generation=0;
 function danger(next){
  level=next;
  adaptive?.change(next)
 }
 // Acoustic response of the arena. Each pair of early reflections
 // follows the strike from the target side to the opposite wall.
 const spaces={
  harbor:[.096,1180,.13],citadel:[.143,1950,.17],network:[.061,2780,.16],
  frozen:[.159,3150,.15],celestial:[.208,2450,.15],drowned:[.118,510,.23],
  singularity:[.235,980,.2],hollow:[.103,870,.17],riftgate:[.073,1540,.21],
  grove:[.087,740,.12],athenaeum:[.172,1830,.19]
 };
 let space='harbor',room;
 function acoustic(){
  if(!ctx||!ctx.createDelay)return;
  const [time,hz,amount]=spaces[space],now=ctx.currentTime;
  if(!room){
   const entry=ctx.createBiquadFilter(),send=ctx.createGain();
   entry.type='lowpass';entry.Q.value=.35;entry.connect(send);
   const taps=[-1,1].map((side,j)=>{
    const delay=ctx.createDelay(1),pan=ctx.createStereoPanner(),gain=ctx.createGain();
    gain.gain.value=j?.57:1;pan.pan.value=side*.74;
    send.connect(delay).connect(pan).connect(gain).connect(fx);return delay
   });
   room={entry,send,taps}
  }
  room.entry.frequency.setTargetAtTime(hz,now,.045);
  room.send.gain.setTargetAtTime(amount,now,.036);
  room.taps.forEach((tap,j)=>tap.delayTime.setTargetAtTime(time*(1+j*.69),now,.035))
 }
 function scene(id,board=id){
  if(board!==space&&spaces[board]){space=board;acoustic()}
  if(arena===id)return;
  arena=id;adaptive?.cue(id)
 }
 const names='tap draw select heal turn deploy strike blast break rush charge victory defeat deny magic rift vortex pierce shatter nova slice fracture dice-hit dice-lock'.split(' ');
 const files=Object.fromEntries(names.map(n=>[n,fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)]));
 function volumes(){
  if(!ctx)return;
  for(const [node,v] of [[mix,prefs.sound?1:0],[music,ended?0:prefs.music*.0072],[ending,prefs.music*.008],[fx,prefs.fx*.0125]])node.gain.setTargetAtTime(v,ctx.currentTime,.035);
 }
 function start(){
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return;
  ctx=new AudioContext();mix=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();duck=ctx.createGain();
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=5;limiter.ratio.value=7;limiter.attack.value=.003;
  ending=ctx.createGain();ending.connect(mix);music.connect(duck).connect(mix);fx.connect(mix);mix.connect(limiter).connect(ctx.destination);
  if(document.getElementById('field-gallery')){
   analyser=ctx.createAnalyser();analyser.fftSize=512;limiter.connect(analyser)
  }
  volumes();acoustic();
  if(prefs.sound&&prefs.motion&&prefs.movies!==false)breakTrack(ctx);
  for(const n of names)tracks[n]=files[n].then(b=>b&&ctx.decodeAudioData(b)).catch(()=>null);
  adaptive=Adaptive.create(ctx,music,'audio/',status=>document.dispatchEvent(new CustomEvent('scorestate',{detail:status})));
  adaptive.change(level);adaptive.cue(arena);
 }
 function prepare(n){
  if(!ctx||!prefs.sound)return;
  if(tracks[n]||!/^(summon|finish)-[0-9]+$/.test(n))return;
  const clip=(n.startsWith('summon-')&&D[Number(n.slice(7))]?.voiceClip)||n;
  tracks[n]=fetch('audio/'+clip+'.mp3').then(r=>{
   if(!r.ok)throw Error('Missing cue '+clip);
   return r.arrayBuffer()
  }).then(b=>ctx.decodeAudioData(b)).catch(()=>{delete tracks[n];return null});
 }
 function releaseVoice(){
  if(!ctx)return;
  duck.gain.cancelScheduledValues(ctx.currentTime);duck.gain.setTargetAtTime(1,ctx.currentTime,.08)
 }
 async function play(n,pan=0,rate=1,volume=1,token){
  if(!ctx||!prefs.sound)return;
  prepare(n);
  const buf=await tracks[n];if(!buf||!prefs.sound||token?.cancelled)return;
  const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();g.gain.value=volume;p.pan.value=Math.max(-1,Math.min(1,pan));
  src.buffer=buf;src.playbackRate.value=rate*(n.startsWith('summon-')?1:.976+Math.random()*.048);src.connect(g).connect(p).connect(fx);
  if(room&&['deploy','pierce','rift','strike','vortex','shatter','nova','blast'].includes(n)){
   p.connect(room.entry);
   // The nearby reflection arrives first. The far wall answers later.
   const dt=spaces[space][0];
   room.taps.forEach((tap,j)=>tap.delayTime.setTargetAtTime(dt*(1.26+(j?-1:1)*p.pan.value*.45+j*.13),ctx.currentTime,.025))
  }
  src.start();
  if(n.startsWith('summon-')||['rift','vortex','pierce','nova','blast','victory','defeat','strike','charge','deploy'].includes(n)){
   let t=ctx.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(n.startsWith('summon-')?.26:.62,t,.026);duck.gain.setTargetAtTime(1,t+(n.startsWith('summon-')?1.93:n==='charge'?.75:.23),.26);
  }
  return src;
 }
 window.addEventListener('pointerdown',start,true);window.addEventListener('keydown',start,true);
 document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})});
 async function result(winner,playOnce=true){
  const mark=++generation;
  ended=true;volumes();
  if(!playOnce||!ctx||!prefs.sound)return;
  if(winner===0&&prefs.music>0){
   if(await adaptive.resolve(ending,()=>mark===generation&&ended&&prefs.sound))return
  }
  play(winner===0?'victory':winner===1?'defeat':'turn',0,1,.86);
  try{Verdict.chord(ctx,fx,winner)}catch{}
 }
 function resumeBattle(){generation++;adaptive?.silence();ended=false;volumes()}
 // Inharmonic bronze modes, with a slightly detuned pair for the slow
 // beating of the rim. First contact is 127 ms into the bell's swing.
 function shrineBell(pan){
  if(!ctx||!prefs.sound||!prefs.fx)return;
  const out=ctx.createStereoPanner();out.pan.value=pan;out.connect(fx);
  const start=ctx.currentTime+.127;
  const modes=[[196,.135,4.6],[197.3,.068,3.8],[391,.065,3.4],[466,.047,2.8],
   [587,.038,2.3],[797,.045,1.83],[1047,.026,1.33],[1394,.018,.67],[2258,.012,.21],[3288,.013,.084]];
  for(const [hz,level,duration] of modes){
   const osc=ctx.createOscillator(),envelope=ctx.createGain();
   osc.frequency.value=hz;
   const gain=envelope.gain;
   gain.setValueAtTime(0,start);gain.linearRampToValueAtTime(level,start+.005);
   gain.exponentialRampToValueAtTime(.0001,start+duration);
   osc.connect(envelope).connect(out);
   osc.start(start);osc.stop(start+duration+.01)
  }
 }
 // A pitched intake, individual crystal partials and a low transient share
 // the animation clock. Everything passes through the existing effects bus.
 function collapse(style,hit,lead){
  if(ctx&&prefs.sound)return coreSound(ctx,fx,duck,style,hit,lead)
 }
 // A descending, ragged throat tone and a separate breath layer share the FX mixer.
 function roar(){
  if(!ctx||!prefs.sound||!prefs.fx)return;
  const sr=ctx.sampleRate,b=ctx.createBuffer(1,Math.floor(sr*1.64),sr),v=b.getChannelData(0);
  let phase=0,noise=0;
  for(let j=0;j<v.length;j++){
   const t=j/sr,f=49+66*Math.exp(-2.6*t)+5*Math.sin(18*t)+2*Math.sin(41*t);
   phase+=2*Math.PI*f/sr;
   noise=noise*.81+(Math.random()-.5)*.32;
   const growl=Math.sin(phase)+.56*Math.sin(2.03*phase)+.32*Math.sin(3.96*phase);
   v[j]=Math.min(1,t*15)*Math.pow(1-t/1.64,1.2)*(.19*Math.tanh(growl*1.7+noise*3)+noise*.47)
  }
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=2000;filter.frequency.exponentialRampToValueAtTime(380,ctx.currentTime+1.5);
  src.buffer=b;src.connect(filter).connect(fx);src.start()
 }
 return {shrineBell,scene,roar,spectrum:bytes=>analyser?.getByteFrequencyData(bytes),playing:()=>ctx?.state==="running",play,prepare,releaseVoice,volumes,start,danger,result,resumeBattle,collapse}
})();

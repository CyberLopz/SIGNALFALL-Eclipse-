'use strict';
const audio=(()=>{
 let ctx,mix,music,fx,duck,tracks={},live=false;
 const layers={};
 let level=0,ended=false;
 function danger(next){
  const changed=next>level;level=next;
  if(!ctx)return;
  if(!ended&&changed&&level>=2)play('siren',0,level===3?1.15:1,.54);
  for(const [k,g] of Object.entries(layers))g.gain.setTargetAtTime(k==='peril'?(level>=2?.65:0):(level>=3?.7:0),ctx.currentTime,.16);
 }
 const names='tap draw select heal turn deploy strike blast break rush charge victory defeat deny magic collapse rift vortex pierce shatter nova slice critical peril siren fracture implode dice-hit dice-lock'.split(' ');
 const files=Object.fromEntries(names.map(n=>[n,fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)]));
 function volumes(){
  if(!ctx)return;
  for(const [node,v] of [[mix,prefs.sound?1:0],[music,ended?0:prefs.music*.0072],[fx,prefs.fx*.0125]])node.gain.setTargetAtTime(v,ctx.currentTime,.035);
 }
 function start(){
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return;
  ctx=new AudioContext();mix=ctx.createGain();music=ctx.createGain();fx=ctx.createGain();duck=ctx.createGain();
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=5;limiter.ratio.value=7;limiter.attack.value=.003;
  music.connect(duck).connect(mix);fx.connect(mix);mix.connect(limiter).connect(ctx.destination);volumes();
  for(const n of names)tracks[n]=files[n].then(b=>b&&ctx.decodeAudioData(b)).catch(()=>null);
  Promise.all([tracks.collapse,tracks.peril,tracks.critical]).then(buffers=>{
   if(live)return;live=true;
   const when=ctx.currentTime+.05;
   buffers.forEach((b,i)=>{
    if(!b)return;
    const s=ctx.createBufferSource();s.buffer=b;s.loop=true;
    if(i){
     const g=layers[i===1?'peril':'critical']=ctx.createGain();g.gain.value=0;
     s.connect(g).connect(i===1?music:fx);
    }else s.connect(music);
    s.start(when)
   });
   danger(level)
  });
 }
 async function play(n,pan=0,rate=1,volume=1){
  if(!ctx||!prefs.sound)return;
  if(!tracks[n]&&/^(summon|finish)-[0-9]+$/.test(n))tracks[n]=fetch('audio/'+n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(()=>null);
  const buf=await tracks[n];if(!buf||!prefs.sound)return;
  const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();g.gain.value=volume;p.pan.value=Math.max(-1,Math.min(1,pan));
  src.buffer=buf;src.playbackRate.value=rate*(.976+Math.random()*.048);src.connect(g).connect(p).connect(fx);src.start();
  if(n.startsWith('summon-')||['rift','vortex','pierce','nova','blast','victory','defeat','strike','charge','deploy'].includes(n)){
   let t=ctx.currentTime;duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(n.startsWith('summon-')?.26:.62,t,.026);duck.gain.setTargetAtTime(1,t+(n.startsWith('summon-')?1.93:n==='charge'?.75:.23),.26);
  }
  return src;
 }
 window.addEventListener('pointerdown',start,true);window.addEventListener('keydown',start,true);
 document.addEventListener('visibilitychange',()=>{if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})});
 function result(winner,playOnce=true){
  ended=true;danger(0);volumes();
  if(!playOnce||!ctx||!prefs.sound)return;
  play(winner===0?'victory':winner===1?'defeat':'turn',0,1,.86);
  try{Verdict.chord(ctx,fx,winner)}catch{}
 }
 function resumeBattle(){ended=false;volumes()}
 return {play,volumes,start,danger,result,resumeBattle}
})();

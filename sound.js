'use strict';
const audio=(()=>{
 let ctx,mix,analyser,music,fx,duck,tracks={},adaptive,ending;
 let level=0,ended=false,arena='citadel',generation=0;
 function danger(next){
  level=next;
  adaptive?.change(next)
 }
 function scene(id){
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
  volumes();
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
  src.buffer=buf;src.playbackRate.value=rate*(n.startsWith('summon-')?1:.976+Math.random()*.048);src.connect(g).connect(p).connect(fx);src.start();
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
 // A pitched intake, individual crystal partials and a low transient share
 // the animation clock. Everything passes through the existing effects bus.
 function collapse({hz,harmonics,voice},hit){
  if(!ctx||!prefs.sound)return;
  const start=ctx.currentTime,group=ctx.createGain(),filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=2600;group.connect(filter).connect(fx);
  duck.gain.cancelScheduledValues(start);duck.gain.setTargetAtTime(.13,start,.06);
  const sources=[];
  function note(at,type,from,to,len,peak,attack,pan=0){
   const t=start+at,o=ctx.createOscillator(),env=ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(peak,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(env);
   if(ctx.createStereoPanner){const pos=ctx.createStereoPanner();pos.pan.value=pan;env.connect(pos).connect(group)}else env.connect(group);
   o.start(t);o.stop(t+len+.015);sources.push(o)
  }
  note(.01,'sine',112,29,.84,.6,.017);
  note(.14,'triangle',hz*.42,hz*2.01,hit-.2,.17,hit- .44);
  harmonics.forEach((k,j)=>{
   const freq=hz*k,side=j%2?-.48:.48;
   note(.34+.153*j,voice,freq*2,freq*1.91,1.01,voice==='sine'?.12:.061,.024,side);
   note(.55+.137*j,'sine',freq*5,freq*5.08,.56,.068,.006,-side);
   note(hit+.024*j,'triangle',freq*2,freq*.88,.89,.14,.008,side)
  });
  note(hit,'sine',171,35,.93,.85,.014);note(hit,'triangle',92,26,1,.43,.02);
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0);
  let seed=hz;
  for(let j=0;j<data.length;j++){seed=16807*seed%2147483647;data[j]=seed/1073741824-1}
  for(const [at,length,power,attack] of [[.21,.6,.15,.005],[hit-.78,.74,.22,.66],[hit,.98,.73,.012]]){
   const t=start+at,noise=ctx.createBufferSource(),amp=ctx.createGain();
   noise.buffer=buffer;noise.connect(amp).connect(group);
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(power,t+attack);amp.gain.exponentialRampToValueAtTime(.0001,t+length);
   noise.start(t);noise.stop(t+length);sources.push(noise)
  }
  return ()=>{
   const now=ctx.currentTime;
   duck.gain.setTargetAtTime(1,now,.09);group.gain.setTargetAtTime(0,now,.01);
   sources.forEach(source=>source.stop(now+.055))
  }
 }
 return {scene,spectrum:bytes=>analyser?.getByteFrequencyData(bytes),playing:()=>ctx?.state==="running",play,prepare,releaseVoice,volumes,start,danger,result,resumeBattle,collapse}
})();

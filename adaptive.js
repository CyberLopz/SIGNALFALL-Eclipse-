'use strict';
// Beats, bars in each stem and bars in the original recording.
const Adaptive=(()=>{
 const charts={
  citadel:[148,16,48],network:[154,8,24],frozen:[124,8,24],
  celestial:[136,8,24],drowned:[108,8,24],singularity:[172,8,24]
 };
 const section=hp=>hp<=5?3:hp<=10?2:hp<=20?1:0;
 const levels=sides=>sides.map(s=>section(30*s.core/(s.maxCore||30)));
 const gains={
  mist:[1.18,.62,.34,.22],drive:[0,.83,.41,.24],
  metal:[0,0,.94,.83],heart:[0,0,0,1.08],
  theme:[0,.73,.68,.57],air:[.34,.25,.16,.1]
 };
 function create(ctx,bus,root='audio/',notify=()=>{}){
  let session,level=0,finale;
  function target(part){
   // Keep the original score audible if the device is missing a stem.
   if(part==='theme'){
    const mix=session.id==='citadel'?[0,.22,.63,.54]:gains.theme;
    return session.loops.has('mist')?mix[level]:Math.max(.76,mix[level])
   }
   return gains[part][level]
  }
  function fade(node,value,when,tau){
   const p=node.gain;
   p.cancelScheduledValues(ctx.currentTime);
   p.setTargetAtTime(value,when,tau)
  }
  function mix(){
   if(!session)return;
   const now=ctx.currentTime,step=session.beat/2;
   const next=session.origin+Math.ceil((now-session.origin)/step)*step;
   for(const [part,{gain}] of session.loops)fade(gain,target(part),next,.105)
  }
  // A low answering beat joins the recorded heartbeat below one-sixth HP.
  // Schedule once per transition, against the score's beat clock.
  function accent(){
   if(!session||!ctx.createOscillator)return;
   const {origin,beat}=session,now=ctx.currentTime;
   const at=origin+Math.ceil((now-origin+.03)/beat)*beat;
   const tone=ctx.createOscillator(),amp=ctx.createGain();
   amp.gain.value=0;tone.connect(amp).connect(bus);
   for(const [time,peak] of [[at,.15],[at+.37*beat,.09]]){
    tone.frequency.setValueAtTime(132,time);tone.frequency.exponentialRampToValueAtTime(53,time+.1);
    amp.gain.setValueAtTime(0,time);amp.gain.linearRampToValueAtTime(peak,time+.009);
    amp.gain.exponentialRampToValueAtTime(.0001,time+.115)
   }
   tone.onended=()=>{tone.disconnect();amp.disconnect()};
   tone.start(at);tone.stop(at+beat);session.accent=tone
  }
  function change(n){
   if(n===level)return;
   level=n;mix();
   if(session?.accent){session.accent.stop();session.accent=null}
   if(level===3)accent()
  }
  function silence(){
   if(finale){fade(finale.gain,0,ctx.currentTime,.027);finale.src.stop(ctx.currentTime+.16);finale=null}
  }
  function stop(){
   silence();
   if(!session)return;
   session.accent?.stop();session.controller.abort();
   for(const {src,gain} of session.loops.values()){
    fade(gain,0,ctx.currentTime,.065);src.stop(ctx.currentTime+.4)
   }
   session=null
  }
  function source(buffer,output=bus){
   const src=ctx.createBufferSource(),gain=ctx.createGain();
   src.buffer=buffer;gain.gain.value=0;src.connect(gain).connect(output);
   src.onended=()=>{src.disconnect();gain.disconnect()};
   return {src,gain}
  }
  function cue(id){
   if(session?.id===id)return;
   stop();
   const [bpm,bars,full]=charts[id],beat=60/bpm;
   const state=session={controller:new AbortController(),id,beat,origin:ctx.currentTime,loops:new Map()};
   const {signal}=state.controller;
   async function read(file){
    const res=await fetch(root+file+'.mp3',{signal});
    if(!res.ok)throw Error(file);
    const data=await res.arrayBuffer();
    if(signal.aborted)return;
    return ctx.decodeAudioData(data)
   }
   async function load(part){
    const path=part==='air'?'air-'+id:part==='theme'?(id==='citadel'?'collapse':id):'score/'+id+'-'+part;
    try{
     const buffer=await read(path);
     if(signal.aborted)return;
     const pair=source(buffer),{src,gain}=pair;
     src.loop=true;
     // Join the running musical clock, even when downloads finish out of order.
     // Compensate for decoder padding and browser sample-rate rounding.
     const length=part==='air'?16:beat*4*(part==='theme'?full:bars);
     const rate=buffer.duration/length,start=ctx.currentTime+.035;
     src.playbackRate.value=rate;
     const offset=((start-state.origin)%length)*rate;
     state.loops.set(part,pair);
     src.start(start,offset);fade(gain,target(part),start,.11);
     if(part==='mist'&&state.loops.has('theme'))mix()
    }catch{if(!signal.aborted)state.missing=true}
   }
   notify('loading');
   state.win=read('score/'+id+'-win').catch(()=>{state.missing=true;return null});
   Promise.all([...Object.keys(gains).map(load),state.win]).then(()=>{
    if(!signal.aborted)notify(state.missing?'partial':'ready')
   });
  }
  // The victory phrase bypasses battle ducking and the fading music bus.
  async function resolve(output,valid){
   const state=session;
   if(!state)return false;
   const buffer=await state.win;
   if(state!==session||!valid())return true;
   if(!buffer)return false;
   silence();finale=source(buffer,output);
   finale.gain.gain.value=1;finale.src.start();return true
  }
  return {cue,change,stop,resolve,silence}
 }
 return {create,section,levels,charts}
})();

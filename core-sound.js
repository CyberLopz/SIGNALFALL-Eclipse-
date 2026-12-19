'use strict';
// Only the stereo track is used. The animated scene has no video dependency.
const breakTrack=(()=>{
 const path=typeof document!=='undefined'&&document.currentScript?.src?
  new URL('audio/core-break.mp3',document.currentScript.src):'audio/core-break.mp3';
 let buffer;
 return ctx=>{
  if(!buffer)buffer=fetch(path).then(r=>{
   if(!r.ok)throw Error('Missing impact audio');
   return r.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{buffer=null;return null});
  return buffer
 }
})();
// One synthesizer for both battle impacts and the Foundry audition.
function coreSound(ctx,fx,duck,{hz,harmonics,voice},hit,lead){
  const start=ctx.currentTime,group=ctx.createGain(),filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=2600;group.connect(filter).connect(fx);
  duck.gain.cancelScheduledValues(start);duck.gain.setTargetAtTime(.13,start,.06);
  const sources=[];
  let stopped=false;
  const backing=ctx.createGain();
  if(lead!=null){
   // Keep the chosen harmonic signature, with the recorded impact in front.
   backing.connect(fx);
   breakTrack(ctx).then(buffer=>{
    if(stopped||!buffer)return;
    const cue=start+lead,now=ctx.currentTime,offset=Math.max(0,now-cue);
    if(offset>=buffer.duration)return;
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.connect(backing);
    source.start(Math.max(now,cue),offset);sources.push(source);
    group.gain.setTargetAtTime(.23,Math.max(now,cue),.05)
   }).catch(()=>{})
  }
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
  // Give boss trophies a distinctive attack and decay, separate from the light pattern.
  if(hz===65){
   for(const offset of [0,.13,.27])note(hit+offset,'sawtooth',130,28,.43,.13,.004)
  }else if(hz===165){
   for(let k=0;k<4;k++)note(hit-.5+.14*k,'triangle',110*2**k,1320,.36,.22,.18,k%2?.72:-.72)
  }else if(hz===73){
   for(let k=0;k<3;k++)note(hit+.19*k,'sine',730,584,.59,.21/(1+k),.02,k%2?.48:-.48)
  }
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
   stopped=true;
   const now=ctx.currentTime;
   backing.gain.setTargetAtTime(0,now,.012);
   group.gain.cancelScheduledValues(now);
   duck.gain.setTargetAtTime(1,now,.09);group.gain.setTargetAtTime(0,now,.01);
   sources.forEach(source=>source.stop(now+.055))
  }
 }

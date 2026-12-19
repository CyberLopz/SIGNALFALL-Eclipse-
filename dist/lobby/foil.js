'use strict';
const EclipsePack = (()=>{
 const PI=Math.PI,TAU=PI*2,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
 const emblem='<svg viewBox="0 0 100 120" fill="currentColor"><path d="m50 1 41 58-41 60L9 59zm0 6L14 59l36 53 36-53Z" fill-rule="evenodd"/><path d="m50 15 12 18-12-6-12 6zm-32 42 12-15 20-10 21 10 10 15-20-9-11 7-11-7zM23 62l18-7 9-8 18 7-19 6-8 26-8-26Z"/><path d="M7 35 0 59l23 30L6 59zm86 0 7 24-23 30 17-30z"/></svg>';
 const cardOf=p=>p.n===0?SF_SECRET:CARD[p.n];
 // Secret Rares share the L combat code but are a distinct pack rarity.
 const isLegend=p=>cardOf(p).r==='L'&&!cardOf(p).secret;
 const rarity=p=>cardOf(p).secret?'Secret Rare':RAR_NAME[cardOf(p).r];
 const variant=p=>p.v==='fa'?'Full art':p.v==='holo'?'Holo':'';
 const rank=p=>isLegend(p)?5:cardOf(p).secret?4:({C:0,U:1,R:2}[cardOf(p).r]??3);
 function caption(p){
  const d=cardOf(p);
  const stats=['Cost '+d.cost,...(d.t==='C'?['ATK '+d.atk,'HP '+d.hp]:[d.t==='R'?'Relic':'Protocol'])];
  return '<span class="v-caption"><b>'+esc(d.name)+'</b><small>'+rarity(p)+' · '+d.f+'</small><strong>'+stats.map(v=>'<i>'+v+'</i>').join('')+'</strong></span>'
 }
 function hue(c,x,y,r,col,a=1){
  if(r<.01)return;
  const v=c.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,col);v.addColorStop(1,col.slice(0,7)+'00');
  c.save();c.globalAlpha*=clamp(a);c.fillStyle=v;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 // Render the laminate as textured cross sections with a scalloped tear line.
 function wrapper(cv,img){
  const c=cv.getContext('2d'),N=146;
  const rip=Array.from({length:N+1},(_,j)=>.125+.006*Math.sin(j*.085)+.003*Math.sin(j*.57)+.003*(Math.random()-.5)+.0023*(j%2));
  let w=0,h=0;
  function fit(){
   w=Math.min(850,Math.round(cv.parentElement.clientWidth*Math.min(devicePixelRatio||1,2)));h=Math.round(w*1501/910);
   cv.width=Math.round(w*2.2);cv.height=Math.round(h*2.2);c.translate(w*.6,h*.6)
  }
  fit();
  function draw(p,release,dir,clock,tilt){
   if(!w||!img.naturalWidth)return;
   const iw=img.naturalWidth,ih=img.naturalHeight,sw=iw/N,dw=w/N;
   c.clearRect(-w*.6,-h*.6,w*2.2,h*2.2);
   const fly=ease(release),tension=Math.sin(p*PI);
   c.save();c.translate(w/2+dir*w*.06*fly,h/2+h*.65*release**2);
   c.rotate(dir*(.18*release-.024*tension));c.translate(-w/2,-h/2);
   if(!p)c.drawImage(img,0,0,w,h);
   else for(let j=0;j<N;j++){
    const x=j*dw,u=dir>0?j/N:1-j/N,a=p-u,stretch=Math.exp(-Math.abs(a)*18)*tension;
    const split=rip[j],cut=split*h,edge=cut+stretch*h*.024+Math.max(a,0)*h*.015;
    const crimp=Math.sin(u*126+p*4)*stretch;
    c.drawImage(img,j*sw,ih*split,sw,ih*(1-split),x,edge,dw+.55,h-edge-h*.009*crimp);
    if(a>0){
     c.fillStyle=j%3?'#ede8cd':'#8194b7';c.fillRect(x,edge-1,dw+.6,1.8+2.2*Math.abs(crimp));
     c.fillStyle='#151527';c.fillRect(x,edge+1.5,dw+.7,1.1);
     if(stretch>.015){
      c.fillStyle=crimp>0?'#fff5d6':'#000912';c.globalAlpha=.44*Math.abs(crimp);
      c.fillRect(x,edge+2,dw+.6,h*(.04+.05*stretch));c.globalAlpha=1
     }
    }
   }
   c.globalCompositeOperation='source-atop';
   let sweep=(Math.sin(clock*.0014)*.78+.41+tilt*.56)*w,grad=c.createLinearGradient(sweep-w*.38,0,sweep+w*.15,h*.105);
   grad.addColorStop(0,'#d3edff00');grad.addColorStop(.36,'#7be6ff09');grad.addColorStop(.45,'#ff9cc915');
   grad.addColorStop(.53,'#fff8df55');grad.addColorStop(.57,'#ffebaf1f');grad.addColorStop(.65,'#66ffec19');
   grad.addColorStop(.74,'#9c81ff0e');grad.addColorStop(1,'#d6eaff00');
   c.fillStyle=grad;c.fillRect(-5,-4,w+12,h+16);c.restore();
   if(!p)return;
   c.save();c.translate(w*.5+dir*fly*w*.85,h*.06-fly*h*.52);c.rotate(dir*release*1.23);c.translate(-w*.5,-h*.06);
   for(let j=0;j<N;j++){
    const x=j*dw,u=dir>0?j/N:1-j/N,a=Math.max(0,p-u),fold=Math.sin(a*8)*Math.min(1,a*4);
    const lift=h*(.027*fold+.19*a**1.2+.022*Math.sin(20*a)*a),cut=rip[j]*h;
    const edge=cut-lift,top=edge-cut*(1-.28*fold);
    c.drawImage(img,j*sw,0,sw,ih*rip[j],x,top,dw+.6,edge-top+.65);
    if(a>0){
     c.globalAlpha=Math.min(.86,Math.abs(fold)*.73);
     c.fillStyle=fold>0?'#d8eaff':'#080315';c.fillRect(x,top,dw+.65,edge-top);c.globalAlpha=1;
     c.fillStyle=j%4?'#c7d2de':'#fff';c.fillRect(x,edge-1,dw+.5,2.7);
     const curl=Math.max(0,Math.sin(13*a))*cut*.25;
     if(curl){c.fillStyle='hsl(210 27% '+(53+35*Math.cos(a*23))+'%)';c.fillRect(x,edge-curl,dw+.5,curl)}
    }
   }
   c.restore();
   if(p<1){
    const x=(dir>0?p:1-p)*w,y=h*.126;
    c.globalCompositeOperation='lighter';hue(c,x,y,w*.13,'#67edff',.75);hue(c,x,y,w*.045,'#ffffff');
    c.globalCompositeOperation='source-over'
   }
  }
  return {draw,fit}
 }
 function environment(canvas){
  const c=canvas.getContext('2d'),seeds=Array.from({length:158},(_,j)=>[j*2.39996,Math.random(),Math.random(),Math.random()]);
  let W,H,R,X,Y;
  function fit(){
   const d=Math.min(1.6,devicePixelRatio||1),rect=canvas.parentElement.querySelector('.v-object').getBoundingClientRect();
   W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*d;canvas.height=H*d;c.scale(d,d);
   R=rect.height*.65;X=W/2;Y=rect.top+rect.height/2
  }
  fit();
  function orbit(r,a,b,width,color){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
  }
  function render(t,gold,age,burst,charge){
   c.clearRect(0,0,W,H);c.save();c.translate(X,Y);c.globalCompositeOperation='lighter';
   const light=gold?'#ffae38':'#44dafb',core=gold?'#ffe49c':'#9aefff',glow=gold?'#f28521':'#1475cd';
   hue(c,0,0,R*1.62,glow,gold?.54:.31);
   c.save();c.scale(1,.097);hue(c,0,0,R*1.86,light,.76);c.restore();
   c.save();c.rotate(t*.000066);
   for(let j=0;j<4;j++){
    let a=j*PI/2;
    orbit(R*.91,a,a+1.29,1,light+'6b');orbit(R*.925,a,a+.36,2.7,core+'ca');
    orbit(R*1.12,a+.44,a+1.54,1,core+'36')
   }
   for(let j=0;j<144;j++){
    c.rotate(TAU/144);c.fillStyle=j%6?core+'46':core+'aa';c.fillRect(-.75,R*.94,1.5,R*(j%6?.013:.03))
   }c.restore();
   c.save();c.rotate(-t*.00014);
   for(let j=0;j<3;j++){
    const a=TAU*j/3;
    orbit(.84*R,a,a+1.74,1.6,light+'86');
    hue(c,Math.cos(a)*R*.84,Math.sin(a)*R*.84,R*.084,light,.8)
   }c.restore();
   for(let [a,b,l,d] of seeds){
    const x=(b-.5)*W,y=((l+1-(t*(.000012+d*.00003))%1)%1-.46)*H;
    c.globalAlpha=(.4+.34*Math.sin(a+t*.002))*d;
    c.fillStyle=core;c.fillRect(x,y,1+2*d,1+2*d);
    if(d>.65)hue(c,x,y,7,light,.68)
   }
   c.globalAlpha=1;
   if(charge>0){
    for(const [a,b,l] of seeds.slice(0,70)){
     c.save();c.rotate(a);c.fillStyle='#ffe6ac';c.globalAlpha=charge;
     c.fillRect(R*(.26+(1-charge)*1.4*b),0,R*(.02+l*.32),1+l*2);c.restore()
    }
    hue(c,0,0,R*1.56,'#ffac39',charge)
   }
   if(gold){
    const z=clamp(age/1490),ex=1-(1-z)**4;
    for(const [a,b,l,d] of seeds.slice(0,99)){
     c.save();c.rotate(a+.00005*t);
     const radius=R*(.34+ex*(.22+l*1.45)),length=R*(.068+.14*d);
     c.globalAlpha=(.72+.26*Math.sin(t*.004+a))*(.25+.75*(1-z));
     c.fillStyle=d>.45?'#ffc646':'#fff3db';
     c.beginPath();c.moveTo(radius,-1);c.lineTo(radius+length,0);c.lineTo(radius,R*.016*d);c.fill();
     if(l>.57)hue(c,radius,0,R*.044,light,.85);c.restore()
    }
    orbit(R*(.43+ex*1.36),0,TAU,4*(1-z)+.1,'#fff1a399');
    hue(c,0,0,R*1.62,'#ffdc84',.92*(1-z)**3)
   }
   if(burst>=0&&burst<1){
    c.save();c.translate(0,-R*.55);c.globalAlpha=(1-burst)**1.5;
    for(const [a,b,l,d] of seeds.slice(0,76)){
     c.save();c.translate(Math.cos(a)*R*(.34+b)*burst**.56,R*(Math.sin(a)*l*burst**.62+burst*burst*.86));c.rotate(burst*14+a);
     c.fillStyle=d>.56?'#ffe4a0':'#aff4ff';c.fillRect(0,0,2+d*4,1+8*l);c.restore()
    }
    c.scale(1,.2);hue(c,0,0,R*1.75,'#a8faff');c.restore()
   }
   c.restore()
  }
  return {render,fit}
 }
 let context,buffers;
 function mixer(){
  if(!context&&window.AudioContext){
   try{
    context=new AudioContext();
    buffers=Object.fromEntries(['grip','tension','rip','release','legend','unlock','pick','hover-e1','hover-ft','hover-rw'].map(k=>[k,fetch('../audio/foil-'+k+'.mp3').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b)).catch(()=>null)]))
   }catch{}
  }
  let muted=S.settings.mute,closed=false,channel=null,ducked=false;
  const bgm=document.querySelector('#bgm');
  if(context){channel=context.createGain();channel.connect(context.destination)}
  function refresh(){
   if(channel)channel.gain.setTargetAtTime(muted?0:S.settings.sfx*.0106,context.currentTime,.018);
   applyMusicVol();if(!closed)bgm.volume*=ducked?.2:.58
  }
  function resume(){if(context?.state==='suspended')context.resume().catch(()=>{})}
  resume();refresh();
  // A sweep across five wrappers should leave only one short, fading tail.
  let hovering=null,revision=0;
  function fadeHover(){
   revision++;
   if(!hovering)return;
   const {src,g}=hovering,t=context.currentTime;
   hovering=null;
   g.gain.setTargetAtTime(0,t,.009);src.stop(t+.05)
  }
  async function play(key,rate=1,pan=0,volume=1){
   if(key==='pick'||key==='grip'||key==='rip')fadeHover();
   if(!channel||closed||document.hidden||muted)return;
   const hover=key.startsWith('hover-'),request=hover?++revision:0;
   const data=await buffers[key];
   if(closed||!data||muted||document.hidden||(hover&&request!==revision))return;
   const src=context.createBufferSource(),g=context.createGain();src.buffer=data;src.playbackRate.value=rate;g.gain.value=volume;src.connect(g);
   if(context.createStereoPanner){const pos=context.createStereoPanner();pos.pan.value=pan;g.connect(pos).connect(channel)}else g.connect(channel);
   if(hover){
    fadeHover();hovering={src,g};
    src.onended=()=>{if(hovering?.src===src)hovering=null}
   }
   src.start();return src
  }
  return {play,resume,duck(on){ducked=on;refresh()},toggle(){fadeHover();muted=!muted;S.settings.mute=muted;save();refresh();if(!muted)bgm.play().catch(()=>{})},
   close(){closed=true;fadeHover();channel?.disconnect();applyMusicVol()}}
 }
 function open(id,claim,opener){
  const dlg=document.getElementById('pack-cine');if(dlg.open)return;
  const get=sel=>dlg.querySelector(sel),stage=get('.vault'),pack=get('.v-pack'),canvas=get('.v-pack canvas'),
   copy=get('.v-copy'),main=get('.v-main'),turn=get('.v-turn'),stack=get('.v-stack'),count=get('.v-count'),recap=get('.v-recap'),grid=get('.v-grid'),
   seam=get('.v-seam'),legend=get('.v-legend'),back=get('.v-prev'),again=get('.r-again'),exit=get('.v-exit'),sound=get('.v-sound');
  const skip=get('.v-skip');
  const calm=SFUI.prefs.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const abort=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
  const audio=mixer(),seen=new Set();
  let sequence=0,skipRequested=false,legendSound;
  let phase='box',chosen,drag=null,dir=1,p=0,flight=0,tilt=0,active=true,last=0,anim,fx,mesh,
      burst=-Infinity,shine=-Infinity,charge=null,idx=-1,results,ordered,fromRecap=false,crinkle,crank=0;
  const wait=ms=>new Promise(done=>setTimeout(done,calm?0:ms));
  function speaker(){
   sound.innerHTML=document.getElementById('e-audio').innerHTML;
   sound.setAttribute('aria-label',S.settings.mute?'Enable audio':'Mute audio')
  }
  function setup(){
   stage.className='vault in-box'+(calm?' calm':'');
   get('.v-title b').textContent=({ft:'First Transmission',rw:'The Rewritten'})[id]||'Edition 1';
   count.textContent='6 cards';count.removeAttribute('aria-label');
   stage.dataset.case=id||'e1';
   exit.hidden=false;pack.hidden=seam.hidden=main.hidden=true;
   skip.hidden=true;skip.disabled=false;
   get('.r-heading small').textContent=get('.v-title b').textContent;
   get('.relic').hidden=false;
   turn.hidden=recap.hidden=legend.hidden=again.hidden=back.hidden=canvas.hidden=true;
   stack.innerHTML=grid.innerHTML=turn.innerHTML='';turn.style.cssText=pack.style.cssText='';
   copy.innerHTML='<strong>Break the seal</strong><span>Drag across the seam or tap the pack</span>';
   exit.setAttribute('aria-label','Back to packs');main.textContent='Tear open';exit.disabled=main.disabled=pack.disabled=false;
   speaker();dlg.showModal();exit.focus({preventScroll:true});
   fx=environment(get('.atmos'));
   RelicBox.start({stage,audio,on,calm,opener,signal:abort.signal,
    ready(failed){
     if(failed){phase='failed';close();toast('The relic box could not load. Try again.');return}
     phase='choosing'
    },
    select(seal,texture){
     chosen=seal;phase='sealed';stage.classList.add('sealed');stage.classList.remove('in-box');
     pack.setAttribute('aria-label','Rip open '+seal.name+' pack, '+seal.cover+' cover');
     pack.hidden=false;
     mesh=wrapper(canvas,texture);mesh.draw(0,0,1,0,0);
     seam.hidden=canvas.hidden=main.hidden=false;
     count.textContent=seal.name+' seal · 6 cards';
     main.focus({preventScroll:true});last=-Infinity
    }
   });
   on(window,'resize',()=>{fx.fit();mesh?.fit();last=-Infinity});
   on(document,'visibilitychange',()=>{if(document.hidden)context?.suspend().catch(()=>{});else {audio.resume();audio.duck(!legend.hidden)}});
   anim=requestAnimationFrame(loop)
  }
  function loop(now){
   if(!active)return;
   anim=requestAnimationFrame(loop);
   if(document.hidden||stage.classList.contains('in-box'))return;
   if(now-last<(calm?150:phase==='sealed'&&!drag||phase==='summary'||phase==='card'&&now-shine>1600?32:15))return;
   last=now;
   fx.render(calm?0:now,!legend.hidden,calm?3000:now-shine,calm?-1:(now-burst)/835,calm||charge===null?0:clamp((now-charge)/660));
   if(!pack.hidden&&mesh){
    canvas.hidden=false;mesh.draw(p,flight,dir,calm?0:now,tilt)
   }
  }
  function close(){
   if(!active||phase==='opening'||phase==='turning')return;
   active=false;abort.abort();cancelAnimationFrame(anim);audio.close();dlg.close();
   grid.innerHTML=stack.innerHTML=turn.innerHTML='';renderPacks();flushAchvToasts();
   const focus=opener.disabled?document.getElementById('btn-home'):opener;
   focus?.focus({preventScroll:true});kickVideos()
  }
  function gallery(list){
   const shelf=document.getElementById('pack-reveal');
   const heading=document.createElement('h3');
   heading.style.cssText='grid-column:1/-1;color:var(--aqua);font:18px Space';
   heading.textContent='Last pack · '+Covers.series[id||'e1'].title;
   shelf.replaceChildren(heading);
   list.forEach(p=>{
    const tile=document.createElement('button');
    tile.innerHTML=cardFace(cardOf(p),{variant:p.v,still:true})+caption(p)+(p.shards?'<span>+'+p.shards+' shards</span>':'');
    tile.onclick=()=>openInspect(p.n,tile);shelf.append(tile)
   })
  }
  function pile(number){
   stack.innerHTML=Array.from({length:number},(_,i)=>'<div class="v-back" style="transform:translate('+(number-i-1)*1.5+'%,'+(number-i-1)*.38+'%) rotate('+(number-i-1)*1.45+'deg)">'+emblem+'</div>').join('')
  }
  function tween(ms,step){
   if(calm){step(1);return Promise.resolve()}
   return new Promise(done=>{
    const start=performance.now(),run=sequence;
    function frame(t){
     if(!active||run!==sequence)return done();
     const f=clamp((t-start)/ms);step(f);if(f<1)requestAnimationFrame(frame);else done()
    }
    requestAnimationFrame(frame)
   })
  }
  async function tear(){
   if(phase!=='sealed')return;
   phase='opening';stage.classList.remove('sealed');drag=null;audio.resume();crinkle?.stop();
   pack.disabled=main.disabled=exit.disabled=seam.hidden=true;
   pack.style.transform='';copy.textContent='';main.textContent='Opening…';
   const start=p,remaining=1-start;
   // Lock input before the only inventory transaction for this opening.
   const draw=claim(chosen.random);
   skip.hidden=false;
   if(!p){audio.play('grip',1,dir*-.3);await wait(140)}
   if(!skipRequested){
    audio.play('rip',1+start*.85,dir*.18);
    if(!calm)haptic(16);
    await tween(530/(1+start*.85),f=>p=start+remaining*(.15*f+.85*f**1.4))
   }
   results=await draw;
   if(!results?.length){phase='failed';close();return}
   ordered=results.slice().sort((a,b)=>rank(a)-rank(b));
   for(const pull of ordered){
    const pic=new Image(),d=cardOf(pull);
    pic.src=pull.v==='fa'&&SF_ART[d.art+'-fa']||SF_ART[d.art]
   }
   checkUnlocks(true);gallery(ordered);
   if(skipRequested)return summary();
   const run=sequence;
   burst=performance.now();audio.play('release');if(!calm)haptic([24,35,17]);
   pile(ordered.length);
   await tween(690,v=>{
    flight=v;
    const lift=Math.sin(v*PI);
    stack.style.transform='translateY('+(6-6*v-21*lift)+'%) scale('+(.71+.29*ease(v))+') rotate('+(-6*lift*dir)+'deg)';
    pack.style.transform='translateY('+(v**2*102)+'%) rotate('+dir*v*9+'deg)';
    pack.style.opacity=String(1-clamp((v-.47)*2))
   });
   if(run!==sequence)return;
   pack.hidden=true;pack.style.opacity='';stack.style.transform='';
   await wait(155);if(run===sequence)await reveal(0)
  }
  function progress(n){
   count.innerHTML=ordered.map((_,j)=>'<i class="'+(j===n?'current':j<n?'lit':'')+'"></i>').join('');
   count.setAttribute('aria-label','Card '+(n+1)+' of '+ordered.length)
  }
  async function reveal(next){
   const run=sequence;
   phase='turning';again.hidden=true;main.disabled=true;back.hidden=true;exit.disabled=true;
   exit.setAttribute('aria-label','View pack summary');
   main.textContent='Revealing…';copy.textContent='';legend.hidden=true;audio.duck(false);
   stage.classList.remove('gold');charge=null;
   if(idx>=0&&!turn.hidden&&!calm){
    const sign=next>idx?-1:1;
    await turn.animate([{transform:'none'},{transform:'translate3d('+sign*135+'%,-8%,100px) rotateZ('+sign*18+'deg) rotateY('+sign*36+'deg)',opacity:0}],{duration:280,easing:'cubic-bezier(.44,0,.86,.52)'}).finished.catch(()=>{})
     if(run!==sequence)return;
   }
   idx=next;
   const pull=ordered[idx],def=cardOf(pull),special=isLegend(pull),debut=special&&!seen.has(idx);
   pile(fromRecap?0:ordered.length-idx-1);
   turn.innerHTML='<div class="v-body"><div class="v-reverse">'+emblem+'</div>'+cardFace(def,{variant:pull.v,still:calm||!special||pull.v==='fa'&&SF_ART[def.art+'-fa']})+'<div class="v-sheen"></div></div>';
   turn.querySelectorAll('img').forEach(el=>el.loading='eager');
   turn.hidden=false;turn.style.cssText='transform:rotateY(-180deg)';
   if(debut){
    seen.add(idx);charge=performance.now();audio.duck(true);legendSound=audio.play('legend');
    if(!calm)await tween(485,f=>{turn.style.transform='rotateY(-180deg) translateZ('+(-135*f)+'px) rotateZ('+Math.sin(f*42)*f*2+'deg)'})
    if(run!==sequence)return;
   }
   if(!calm)await tween(235,f=>{
    turn.style.transform='translateZ('+((debut?-135:0)*(1-f)+110*f)+'px) rotateY('+(-180+90*f*f)+'deg) rotateZ('+(-7*f)+'deg)'
   });
   if(run!==sequence)return;
   progress(next);
   // Swap labels at the same midpoint as the face, even during the longer Legendary animation.
   const tags=[rarity(pull),variant(pull),pull.shards?'Duplicate · +'+pull.shards+' shards':''].filter(Boolean);
   copy.innerHTML='<strong>'+esc(def.name)+'</strong><em>'+tags.join(' · ')+'</em>';
   main.textContent=fromRecap?'Back to summary':next===ordered.length-1?'View pack':'Next card · '+(next+2)+' / '+ordered.length;
   turn.setAttribute('aria-label',def.name+'. '+main.textContent);
   if(special){
    stage.classList.add('gold');legend.hidden=false;charge=null;shine=debut&&!calm?performance.now():-Infinity;
    if(debut&&!calm)haptic([24,44,65])
   }
   kickVideos();
   await tween(debut?533:325,f=>{
    turn.style.transform='translateZ('+(110*(1-f)+(debut?95:24)*Math.sin(f*PI*1.4))+'px) rotateY('+(-90*(1-f)**3+7*Math.sin(f*PI))+'deg) rotateZ('+(-7*(1-f)**2)+'deg)'
   });
   if(run!==sequence)return;
   turn.style.transform='';
   phase='card';main.disabled=exit.disabled=false;back.hidden=idx===0||fromRecap;
   if(!dlg.contains(document.activeElement)||document.activeElement===dlg)main.focus({preventScroll:true})
  }
  function summary(){
   // Retire pending flips before another card can be inspected from the grid.
   sequence++;skip.hidden=pack.hidden=true;exit.hidden=exit.disabled=false;
   turn.getAnimations().forEach(animation=>animation.cancel());
   stack.style.transform='';turn.style.cssText='';charge=null;burst=-Infinity;
   legendSound?.then(source=>source?.stop());legendSound=null;
   phase='summary';audio.duck(false);turn.hidden=legend.hidden=back.hidden=true;turn.innerHTML=stack.innerHTML='';
   stage.classList.remove('gold');recap.hidden=false;exit.setAttribute('aria-label','Return to packs');
   if(!fromRecap)recap.scrollTop=0;
   count.removeAttribute('aria-label');count.textContent=chosen.name+' seal · '+ordered.length+' cards';
   get('.v-recap h2').textContent=results.god?'God pack':'Pack opened';
   grid.innerHTML=ordered.map((p,j)=>'<button class="'+(isLegend(p)?'v-hit':'')+'" aria-label="View '+esc(cardOf(p).name)+'" data-card="'+j+'">'+cardFace(cardOf(p),{variant:p.v,still:true})+caption(p)+'<span class="v-meta">'+(p.shards?'+'+p.shards+' shards':variant(p))+'</span></button>').join('');
   grid.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{fromRecap=true;recap.hidden=true;reveal(j)});
   const shards=results.reduce((total,p)=>total+(p.shards||0),0);
   copy.innerHTML='<strong>Collection updated</strong><span>Saved'+(shards?' · +'+shards+' shards':'')+' · Select any card to view it</span>';
   again.hidden=!(id==='ft'?S.packCountFt:id==='rw'?S.packCountRw:S.packCount);
   main.textContent='Done';main.disabled=false;main.focus({preventScroll:true})
  }
  function advance(){
   audio.resume();
   if(phase==='sealed')return tear();
   if(phase==='summary')return close();
   if(phase!=='card')return;
   if(fromRecap||idx===ordered.length-1)return summary();
   reveal(idx+1)
  }
  function escape(){
   if(phase==='card')summary();else if(['box','choosing','sealed','summary'].includes(phase))close()
  }
  setup();
  on(skip,'click',()=>{
   if(skip.hidden||skipRequested)return;
   // A slow save must finish before we display its actual pulls.
   if(!ordered){skipRequested=true;skip.disabled=true;sequence++;return}
   summary()
  });
  on(sound,'click',()=>{audio.resume();audio.toggle();speaker()});
  on(main,'click',advance);on(turn,'click',advance);on(exit,'click',escape);
  on(again,'click',()=>{
   if(phase!=='summary'||again.hidden)return;
   close();opener.click()
  });
  on(back,'click',()=>{if(phase==='card'&&idx>0)reveal(idx-1)});
  on(dlg,'cancel',e=>{e.preventDefault();escape()});
  on(dlg,'keydown',e=>{
   if(e.repeat&&['Enter',' ','ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();return}
   if(e.key==='ArrowRight'&&phase==='card'){e.preventDefault();advance()}
   if(e.key==='ArrowLeft'&&phase==='card'&&!back.hidden){e.preventDefault();reveal(idx-1)}
   if((e.key==='Enter'||e.key===' ')&&e.target===dlg){e.preventDefault();advance()}
  });
  on(pack,'click',e=>{if(!e.detail)tear()});
  on(pack,'pointerdown',e=>{
   if(phase!=='sealed'||drag||e.button!==0)return;
   audio.resume();audio.play('grip',.97+Math.random()*.18,0,.74);
   const box=pack.getBoundingClientRect();
   if(!p)dir=e.clientX<box.left+box.width/2?1:-1;
   drag={id:e.pointerId,x:e.clientX,w:box.width,start:p,moved:false};
   pack.setPointerCapture(e.pointerId)
  });
  on(pack,'pointermove',e=>{
   if(phase!=='sealed'||calm&&!drag)return;
   if(!drag){
    const box=pack.getBoundingClientRect();tilt=(e.clientX-box.left)/box.width-.5;
    pack.style.transform='rotateY('+tilt*12+'deg) rotateX('+(.5-(e.clientY-box.top)/box.height)*9+'deg)';return
   }
   if(e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x;
   if(!drag.moved&&Math.abs(dx)<6)return;
   if(!drag.moved&&!p)dir=Math.sign(dx);
   drag.moved=true;
   const value=clamp(drag.start+dir*dx/drag.w);
   if(value<=p)return;
   p=value;seam.hidden=true;
   if(!calm)pack.style.transform='rotateY('+dir*7*Math.sin(p*PI)+'deg) rotateZ('+dir*3*p+'deg)';
   if(performance.now()-crank>105){
    crank=performance.now();audio.play('tension',1+Math.random()*.32,dir*(p-.5),.76).then(src=>{
     crinkle?.stop();crinkle=src;if(!drag||phase!=='sealed')src?.stop()
    })
   }
   if(p>=.94)tear()
  });
  on(pack,'pointerleave',()=>{if(!drag){pack.style.transform='';tilt=0}});
  function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const tap=!drag.moved;drag=null;crinkle?.stop();pack.style.transform='';
   if(e.type==='pointerup'&&(tap||p>=.63))tear();
   else if(p){copy.innerHTML='<strong>Finish the tear</strong><span>Keep pulling or tap to open</span>';main.textContent='Finish tear'}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(pack,event,release);
  let swipe;
  on(turn,'pointerdown',e=>{if(phase==='card'){swipe=e.clientX;turn.setPointerCapture(e.pointerId)}});
  on(turn,'pointermove',e=>{
   if(phase!=='card'||calm)return;
   const b=turn.getBoundingClientRect(),u=(e.clientX-b.left)/b.width-.5,v=(e.clientY-b.top)/b.height-.5;
   turn.style.cssText='--rx:'+(-v*14)+'deg;--ry:'+u*18+'deg;--shine:'+(50-u*100)+'%';
  });
  on(turn,'pointerleave',()=>{if(phase==='card')turn.style.cssText=''});
  on(turn,'pointerup',e=>{
   if(phase!=='card'||swipe==null)return;
   const dx=e.clientX-swipe;swipe=null;
   if(dx>44&&!back.hidden)reveal(idx-1);
   else if(dx< -44)advance()
  })
 }
 return {open,isLegend,rank}
})();

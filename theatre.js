'use strict';
// Presentation only. No calls to dispatch, game RNG or profile storage.
const Theatre=(()=>{
 const pairs=[
  [135,153,'I remember the man beneath that armor.','Then remember why he put it on.'],
  [15,38,'Your last note dies at dawn.','I wrote the silence that follows.'],
  [13,61,'This wall held back the sea.','My roots are already underneath it.'],
  [85,133,'Every word returns to me.','Even the one that made you?'],
  [14,39,'No one crosses this line.','You drew it through a graveyard.'],
  [37,87,'One flicker and your choir goes dark.','We learned to sing without light.'],
  [62,63,'You call this depth?','I call it a beginning.'],
  [0,121,'They stole a day from us.','I kept every second.'],
  [134,141,'Two lives for the price of one.','I paid for both of you.'],
  [86,38,'I know how your song ends.','Then sing it with me.']
 ];
 const played=new Set();
 let match,scars,layout='',lineTimer;
 function motion(){return prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches}
 function sync(){
  if(B!==match){
   match=B;played.clear();layout='';document.querySelector('.sfExchange')?.remove()
  }
  if(!scars){
   scars=document.createElement('canvas');scars.className='sfScars';scars.setAttribute('aria-hidden','true');
   $('#board').before(scars);
   window.addEventListener('resize',()=>{layout='';if(match===B)sync()})
  }
  const fractions=B.sides.map(s=>Math.max(0,s.core)/(s.maxCore||30));
  const tiers=fractions.map(f=>f<=.17?3:f<=.34?2:f<=.67?1:0);
  document.body.classList.toggle('sfCritical',tiers.includes(3)&&!B.over&&motion());
  const key=tiers.join()+Fields.current+innerWidth+'x'+innerHeight;
  if(layout===key)return;
  layout=key;
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,1.6,1700/w);
  scars.width=w*r;scars.height=h*r;
  const c=scars.getContext('2d');c.scale(r,r);
  tiers.forEach((stage,i)=>{
   const socket=$('#reactor'+i),rect=socket.getBoundingClientRect();
   if(!stage||!rect.width)return;
   const light=i?'#ff6aa5':'#47dcff',radius=rect.width*.47;
   c.save();c.translate(rect.left+rect.width/2,rect.top+rect.height/2);c.scale(1,i?1:-1);
   const halo=c.createRadialGradient(0,0,radius,0,0,radius*2.6);
   halo.addColorStop(0,light+(stage===3?'97':'55'));halo.addColorStop(1,light+'00');
   c.fillStyle=halo;c.fillRect(-3*radius,-radius,radius*6,radius*4);
   // Each fracture begins beneath the socket lip. Higher tiers extend the
   // same branching paths. Repair takes the cracks back a stage.
   for(let j=0;j<3+stage*2;j++){
    let seed=1971+17*j+109*i;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let a=.41+2.29*((j*.618+.21)%1),x=Math.cos(a)*radius,y=Math.sin(a)*radius;
    const path=new Path2D();path.moveTo(x,y);
    for(let k=0;k<5+stage*4;k++){
     const ang=a+(rnd()-.5)*1.5,len=radius*(.085+.19*rnd());
     x+=Math.cos(ang)*len;y+=Math.sin(ang)*len;path.lineTo(x,y);
     if(k%4===2){
      const b=a+(rnd()>.5?1:-1);
      path.lineTo(x+Math.cos(b)*len,y+Math.sin(b)*len);
      path.lineTo(x+Math.cos(b+.56)*len*1.6,y+Math.sin(b+.56)*len*1.6);path.moveTo(x,y)
     }
     c.fillStyle='#06112099';c.fillRect(x+5*rnd(),y+4*rnd(),len*.16,len*.18)
    }
    c.lineJoin='round';c.lineWidth=Math.max(1.8,h*.004);c.strokeStyle='#010613bf';c.stroke(path);
    c.translate(.6,-.75);c.lineWidth=Math.max(.65,h*.0013);c.strokeStyle=stage===3?light+'d0':'#acc6d37d';c.stroke(path);c.translate(-.6,.75)
   }
   c.restore()
  })
 }
 function exchange(n,i){
  if(B.over||!prefs.movies||prefs.summons==='off'||!motion())return;
  const pair=pairs.find(p=>!played.has(p)&&p.slice(0,2).includes(n)&&B.sides[1-i].field.some(u=>u.n===(n===p[0]?p[1]:p[0])));
  if(!pair)return;
  played.add(pair);clearTimeout(lineTimer);document.querySelector('.sfExchange')?.remove();
  const el=document.createElement('div');el.className='sfExchange';el.setAttribute('role','status');
  for(const j of [0,1]){
   const side=pair[j]===n?i:1-i,foil=Breach.edition(pair[j],battlePrint(pair[j],side));
   const line=document.createElement('div');
   line.style.setProperty('--ink',paint(side));
   const image=document.createElement('img');image.alt='';image.src=foil?Breach.poster(foil):art(pair[j]);
   const words=document.createElement('span'),name=document.createElement('b');
   name.textContent=D[pair[j]].name.split(',')[0];words.append(name,pair[2+j]);line.append(image,words);el.append(line)
  }
  document.body.append(el);lineTimer=setTimeout(()=>el.remove(),4600)
 }
 function portraits(before){
  if(B.over)document.querySelector('.sfExchange')?.remove();
  if(!motion())return;
  for(let i=0;i<2;i++){
   const hit=B.sides[i].core<before[i],lost=B.over&&B.winner===1-i,won=B.over&&B.winner===i;
   const bust=$('#core'+i+' .bust');
   if(!bust||!(won||lost||hit))continue;
   const frames=lost?[{filter:'brightness(2)'},{filter:'grayscale(1) brightness(.42)',translate:'0 7%'}]:
    won?[{scale:'1'},{scale:'1.22',filter:'brightness(1.6) drop-shadow(0 0 10px #ffd96f)'},{scale:'1.07',filter:'drop-shadow(0 0 7px #ffbc52)'}]:
    [{translate:'0 0'},{translate:'-7% 3%',filter:'sepia(1) saturate(6) brightness(1.6)'},{translate:'5% 0'},{translate:'0 0'}];
   bust.animate(frames,{duration:won||lost?530:330,fill:B.over?'forwards':'none',easing:'ease-out'});
   if(hit){
    const p=center($('#reactor'+i));if(p)VFX.burst(p,paint(i),.82)
   }
  }
 }
 // The killer's signature collapses onto the target, then releases the
 // original equipped Core shatter. Both can be skipped independently.
 function finish(n,i,side,foil){
  const base=Summons.byId[n];
  if(!base||!motion()||!prefs.movies||document.hidden)return;
  const spec=foil?{...base,kind:'breach-'+foil.skin,light:foil.color}:base;
  const layer=document.createElement('section');layer.className='sfFatal';layer.setAttribute('aria-label','Legendary finisher');
  layer.style.setProperty('--ink',spec.light);layer.style.setProperty('--face','url('+(foil?Breach.poster(foil):art(n))+')');
  layer.innerHTML='<div></div><canvas></canvas><article><small></small><b></b></article><button class="small">Skip</button>';
  layer.querySelector('small').textContent=D[n].name+'  /  FINAL BLOW';
  layer.querySelector('b').textContent=D[n].an;
  document.body.append(layer);
  const canvas=layer.querySelector('canvas'),w=innerWidth,h=innerHeight,r=Math.min(1.5,devicePixelRatio,1600/w);
  canvas.width=w*r;canvas.height=h*r;
  const c=canvas.getContext('2d'),p=center($('#reactor'+side))||[w*.5,h*.5],ms=prefs.speed===2?760:1320;
  audio.play('charge',0,.82,.68);
  return new Promise(resolve=>{
   let raf,timer,ended=false,hit=false;
   function end(){
    if(ended)return;ended=true;cancelAnimationFrame(raf);clearTimeout(timer);
    document.removeEventListener('visibilitychange',end);layer.remove();resolve()
   }
   const start=performance.now();
   function draw(now){
    const t=Math.min(1,(now-start)/ms),u=Math.min(1,Math.max(0,(t-.52)/.26))**2;
    const x=w*.69+(p[0]-w*.69)*u,y=h*.46+(p[1]-h*.46)*u;
    c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    const z=h/740*(.62+.46*Math.sin(Math.PI*t)-.68*u);
    c.scale(z,z);Summons.signature(c,spec,1.7*t);c.restore();
    if(u===1&&!hit){hit=true;audio.play('pierce',0,.83,.82)}
    if(hit){
     c.globalAlpha=Math.max(0,(1-t)*4);
     c.strokeStyle=spec.gold;c.lineWidth=2;
     for(let j=0;j<58;j++){
      const a=j*2.4,len=(t-.78)*h*(1+j%9/3);
      c.beginPath();c.moveTo(x+len*.65*Math.cos(a),y+len*.65*Math.sin(a));c.lineTo(x+len*Math.cos(a),y+len*Math.sin(a));c.stroke()
     }
    }
    if(t===1)end();else raf=requestAnimationFrame(draw)
   }
   layer.querySelector('button').onclick=end;document.addEventListener('visibilitychange',end);
   timer=setTimeout(end,ms+100);raf=requestAnimationFrame(draw)
  })
 }
 return {sync,exchange,portraits,finish,motion}
})();

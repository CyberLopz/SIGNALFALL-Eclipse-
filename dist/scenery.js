'use strict';
// Each interaction lives on the board only. No engine actions, rewards, or
// game RNG. Animation nodes live only for the duration of an interaction.
const Scenery=(()=>{
 // Normalized focal points on the continuous field painting, measured from
 // the left/top edges. The same points locate the light, touch target and FX.
 // Shrine, lid and bore are followed by the field's effect and sound.
 const themes={
  citadel:[[17,71],[86,15.4],[69.7,42.2],'Ring the shrine bells','petal','#ff86df','heal',1.19],
  network:[[18.1,75.1],[84.5,14.2],[68.6,44.3],'Trigger the sentinel scan','scan','#ff3f42','rift',.84],
  frozen:[[18.6,74],[86.8,16.6],[71.4,43.1],'Wake the frost dragon','shard','#9eeaff','shatter',.8],
  celestial:[[14.8,69.1],[87.6,13.8],[69.9,42.1],'Spin the solar orrery','sun','#ffcb5d','charge',1.15],
  drowned:[[11.6,63.3],[86,13.5],[69.4,42.8],'Stir the deep one','droplet','#46ffe3','vortex',.65],
  singularity:[[13.4,73],[86.2,17.8],[69.8,45.2],'Collapse the singularity','vortex','#dc77ff','vortex',1.12],
  hollow:[[18.2,58.3],[87.4,15.4],[70,42],'Rekindle the phoenix','ember','#ff9439','rush',.76]
 };
 const layer=document.getElementById('scenery'),art=document.getElementById('scenic-fx');
 const shrine=layer.querySelector('#shrine'),cache=layer.querySelector('#cache'),gun=layer.querySelector('#artillery');
 let current,theme,pulses=0,last=-Infinity;
 const rnd=()=>Math.random();
 function select(id){
  if(current===id)return;
  current=id;theme=themes[id];pulses=0;
  const [hero,lid,bore,name,,color]=theme;
  shrine.setAttribute('aria-label',name);shrine.title=name;
  function anchor(button,[x,y],glow){
   button.style.cssText='--x:'+x+'%;--y:'+y+'%;--glow:'+glow
  }
  anchor(shrine,hero,color);anchor(cache,lid,'#ffc451');anchor(gun,bore,color);
  art.replaceChildren()
 }
 function sprite(css,x,y,w,h,frames,duration,delay=0){
  if(art.childElementCount>=60)return;
  const el=document.createElement('i');el.className=css;
  el.style.cssText='left:'+(x-w/2)+'px;top:'+(y-h/2)+'px;width:'+w+'px;height:'+h+'px';
  art.append(el);
  const anim=el.animate(frames,{duration,delay,fill:'both',easing:'ease-out'});
  anim.onfinish=anim.oncancel=()=>el.remove()
 }
 const ping=(x,y,w,k=1)=>sprite('flash-ring',x,y,w,w,[{transform:'scale(.1)',opacity:.96},{transform:'scale('+k+')',opacity:0}],750);
 function shower(kind,x,y,w,n){
  for(let i=0;i<n;i++){
   const a=Math.PI*2*(i+rnd())/n,far=w*(.38+.52*rnd()),dx=Math.cos(a)*far,dy=Math.sin(a)*far;
   const size=Math.max(3,w*(.027+rnd()*.055));
   const fall=['petal','coin','shard'].includes(kind);
   const end=fall?dy*.35+w*.43:kind==='ember'||kind==='droplet'?-Math.abs(dy)-w*.3:dy;
   const spin=kind==='coin'?' rotateY(680deg)':' rotate(310deg)';
   const start=kind==='vortex'?'translate('+dx+'px,'+dy+'px)':'scale(.25)';
   sprite(kind==='vortex'?'droplet':kind,x,y,size,kind==='shard'?size*1.85:size,[
    {transform:start,opacity:0},{opacity:1,offset:.1},
    {transform:'translate('+dx*.61+'px,'+(fall?-Math.abs(dy)*.68:dy*.46)+'px) rotate(100deg)',opacity:1,offset:.48},
    {transform:kind==='vortex'?'scale(.1)':'translate('+dx+'px,'+end+'px)'+spin,opacity:0}
   ],740+rnd()*600,i*7)
  }
 }
 function effect(button){
  const focal=node=>{
   const rect=node.firstElementChild.getBoundingClientRect();
   return [rect.left+rect.width/2,rect.top+rect.height/2]
  };
  const [x,y]=focal(button),[u,v]=focal(shrine);
  const w=Math.min(button.getBoundingClientRect().width,innerHeight*.25);
  const [,,,,kind,color,sound,rate]=theme;
  const isShrine=button===shrine,isGun=button===gun;
  const pan=x/innerWidth*1.6-.8;
  audio.start();
  audio.play(isShrine?sound:isGun?'blast':'deploy',pan,isShrine?rate:isGun ? .84 : 1.21,.51);
  button.classList.add('flash');setTimeout(()=>button.classList.remove('flash'),350);
  if(!prefs.motion)return;
  // Light spreads from the carved features while the architecture stays fixed.
  const flare=button.firstElementChild;
  flare.getAnimations().forEach(a=>a.cancel());
  flare.animate([{opacity:1,scale:'.42'},{opacity:1,scale:isGun?'2.3':'1.6',offset:.18},
    {opacity:0,scale:'1'}],{duration:620,easing:'ease-out'});
  if(isGun){
   const sx=x,sy=y,field=current;
   const len=Math.hypot(sx-u,sy-v),angle=Math.atan2(v-sy,u-sx),beam=Math.min(125,len*.4);
   const at=f=>'translate('+(u-sx)*f+'px,'+(v-sy)*f+'px) rotate('+angle+'rad)';
   sprite('arc',sx-beam/2,sy,beam,5,[{transform:at(0),opacity:0},{opacity:1,offset:.16},{transform:at(1),opacity:1}],290);
   ping(sx,sy,w*.86);
   setTimeout(()=>{if(current===field&&!Fields.browsing&&prefs.motion){VFX.burst([u,v],color,.85);ping(u,v,w*.72);audio.play('strike',-.52,1.24,.3)}},290);
   return
  }
  if(!isShrine){
   sprite('gilt',x,y-w*.22,w,w*.55,[{opacity:0,scale:'.3'},{opacity:1,offset:.16},{opacity:0,scale:'1.3'}],860);
   ping(x,y,w);shower('coin',x,y,w,13);audio.play('heal',pan,1.44,.35);return
  }
  const crescendo=++pulses%3===0;
  ping(u,v,w,crescendo?2:1.14);
  if(kind==='shard'||kind==='ember'){
   // The breath plume follows the direction of the creature's gaze.
   for(let j=0;j<9;j++){
    const h=w*(.17+rnd()*.14);
    sprite('breath',u,v,h,h,[{opacity:.8,transform:'scale(.2)'},
     {opacity:0,transform:'translate('+w*(.55+rnd()*.53)+'px,'+w*(rnd()*.42-.23)+'px) scale(1.9)'}],590,j*44)
   }
  }else if(kind==='scan'){
   sprite('scan',u,v-w*.67,w,1.34*w,[{opacity:0,transform:'rotate(18deg)'},{opacity:1,offset:.28},{opacity:0,transform:'rotate(130deg)'}],1080)
  }else if(kind==='vortex'){
   sprite('vortex',u,v,w*2,w*2,[{transform:'rotate(0) scale(1)'},{transform:'rotate(330deg) scale(.1)'}],1300)
  }else if(kind==='sun'){
   for(let i=0;i<10;i++)sprite('arc',u-w*.32,v,w*.64,2,[{opacity:.88,transform:'rotate('+i*36+'deg) scale(.2)'},{opacity:0,transform:'rotate('+(i*36+90)+'deg) scale(1.25)'}],970)
  }
  shower(kind==='scan'||kind==='sun'?'ember':kind,u,v,w,crescendo?28:17);
  if(crescendo){
   audio.play('nova',pan,1.21,.42);
   VFX.burst([u,v],color,1.13);
   VFX.bolt([u,v],[innerWidth*.5,innerHeight*.46],color)
  }
 }
 layer.addEventListener('click',e=>{
  const target=e.target.closest('.landmark');
  if(!target)return;
  e.stopPropagation();
  const now=performance.now();
  if(now-last<380||document.hidden||!document.getElementById('shade').hidden||Fields.browsing)return;
  last=now;effect(target)
 });
 return {select}
})();

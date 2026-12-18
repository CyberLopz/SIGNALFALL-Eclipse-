'use strict';
// Each interaction lives on the board only. No engine actions, rewards, or
// game RNG. Animation nodes live only for the duration of an interaction.
const Scenery=(()=>{
 const themes={
  citadel:[0,'Ring the shrine bells','petal','#ff86df',53,25,'heal',1.19],
  network:[1,'Trigger the sentinel scan','scan','#ff3f42',41,36,'rift',.84],
  frozen:[2,'Wake the frost dragon','shard','#9eeaff',47,36,'shatter',.8],
  celestial:[3,'Spin the solar orrery','sun','#ffcb5d',54,21,'charge',1.15],
  drowned:[4,'Stir the deep one','droplet','#46ffe3',55,23,'vortex',.65],
  singularity:[5,'Collapse the singularity','vortex','#dc77ff',55,27,'vortex',1.12],
  hollow:[6,'Rekindle the phoenix','ember','#ff9439',49,25,'rush',.76]
 };
 const layer=document.getElementById('scenery'),art=document.getElementById('scenic-fx');
 const shrine=layer.querySelector('#shrine'),cache=layer.querySelector('#cache'),gun=layer.querySelector('#artillery');
 let current,theme,pulses=0,last=-Infinity;
 const rnd=()=>Math.random();
 function select(id){
  if(current===id)return;
  current=id;theme=themes[id];pulses=0;
  const [i,name,,color,x,y]=theme;
  shrine.setAttribute('aria-label',name);shrine.title=name;
  shrine.style.cssText='--pos:'+(i%3)*50+'% '+Math.floor(i/3)*50+'%;--glow:'+color+';--hotX:'+x+'%;--hotY:'+y+'%';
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
  const rect=button.getBoundingClientRect(),w=rect.width,x=rect.left+w*.5,y=rect.top+w*.45;
  const [, ,kind,color,hx,hy,sound,rate]=theme;
  const isShrine=button===shrine,isGun=button===gun;
  const aim=shrine.getBoundingClientRect(),u=aim.left+aim.width*hx/100,v=aim.top+aim.height*hy/100;
  const pan=x/innerWidth*1.6-.8;
  audio.start();
  audio.play(isShrine?sound:isGun?'blast':'deploy',pan,isShrine?rate:isGun ? .84 : 1.21,.51);
  button.classList.add('flash');setTimeout(()=>button.classList.remove('flash'),350);
  if(!prefs.motion)return;
  const piece=button.firstElementChild;
  piece.getAnimations().forEach(a=>a.cancel());
  piece.animate([{transform:'none'},{transform:isGun?'translate(-6%,4%) rotate(-6deg)':'translateY(-5%) scale(1.055)',offset:.18},{transform:'none'}],{duration:510,easing:'ease-out'});
  if(isGun){
   const sx=rect.left+w*.11,sy=rect.top+w*.15;
   const len=Math.hypot(sx-u,sy-v),angle=Math.atan2(v-sy,u-sx),beam=Math.min(125,len*.4);
   const at=f=>'translate('+(u-sx)*f+'px,'+(v-sy)*f+'px) rotate('+angle+'rad)';
   sprite('arc',sx-beam/2,sy,beam,5,[{transform:at(0),opacity:0},{opacity:1,offset:.16},{transform:at(1),opacity:1}],290);
   ping(sx,sy,w*.86);
   setTimeout(()=>{if(!Fields.browsing&&prefs.motion){VFX.burst([u,v],color,.85);ping(u,v,aim.width);audio.play('strike',-.52,1.24,.3)}},290);
   return
  }
  if(!isShrine){
   ping(x,y,w);shower('coin',x,y,w,13);audio.play('heal',pan,1.44,.35);return
  }
  const crescendo=++pulses%3===0;
  ping(u,v,w,crescendo?2:1.14);
  if(kind==='scan'){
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

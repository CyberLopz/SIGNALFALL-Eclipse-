'use strict';
// Each interaction lives on the board only. No engine actions, rewards, or
// game RNG. Animation nodes live only for the duration of an interaction.
const Scenery=(()=>{
 // West landmarks use board coordinates. East landmarks use local coordinates
 // within a 4 x 2 relief atlas, shared by the gallery and the battle.
 const themes={
  harbor:[[63.4,20.2],-1,[50,30],'Sweep the harbor beacon','droplet','#66edff','heal',.97,'Boost the airship engines','e1','rush'],
  riftgate:[[51,41],-1,[55,37],'Discharge the rift','ember','#ff364e','rift',.78,'Ignite the skull furnace','ft','strike'],
  grove:[[52.7,47.5],-1,[53.6,34],'Awaken the heartwood','droplet','#87ffbf','heal',1.08,'Charge the crystal falls','rw','magic'],
  athenaeum:[[51.7,51],-1,[50.5,37],'Read the astral codex','note','#e0a1ff','magic',1.16,'Spin the astral rings','e1','charge'],
  citadel:[[17,71],0,[70,43],'Ring the temple bell','petal','#ff86df','heal',1.19,'Brighten the sky lanterns','ft','magic'],
  network:[[18.3,75.1],1,[72,45.5],'Trigger the sentinel scan','scan','#ff3f42','rift',.84,'Overdrive the flywheel','ft','charge'],
  frozen:[[18.6,74],2,[66,45],'Wake the frost dragon','shard','#9eeaff','shatter',.8,'Split the ice spires','rw','shatter'],
  celestial:[[14.8,69.1],3,[69,43],'Spin the solar orrery','sun','#ffcb5d','charge',1.15,'Play the sky harp','e1','heal'],
  drowned:[[11.6,63.6],4,[70,47],'Stir the deep one','droplet','#46ffe3','vortex',.65,'Snap the pearl clam shut','rw','vortex'],
  singularity:[[13.4,73],5,[72,38],'Collapse the singularity','vortex','#dc77ff','vortex',1.12,'Reverse the hourglass','ft','implode'],
  hollow:[[18.2,58.3],6,[64,42],'Rekindle the phoenix','ember','#ff9439','rush',.76,'Strike the sunforge','e1','strike']
 };
 const relics={e1:['Edition One','#ffc456'],ft:['First Transmission','#ff469e'],rw:['The Rewritten','#66fff1']};
 const layer=document.getElementById('scenery'),art=document.getElementById('scenic-fx');
 const shrine=layer.querySelector('#shrine'),cache=layer.querySelector('#cache'),east=layer.querySelector('#east-action');
 let current,theme,pulses=0,last=-Infinity,westTime=-Infinity,eastTime=-Infinity;
 const rnd=()=>Math.random();
 function select(id){
  if(current===id)return;
  east.hidden=false;
  if(current==='network')Transmission.reset();
  current=id;resetArt();Guardians.select(id);Citadel.reset();finger=null;theme=themes[id];pulses=0;
  const [hero,index,[x,y],name,,color,,,action,box]=theme;
  westTime=eastTime=last=-Infinity;echo=null;
  const [label,glow]=relics[box];
  const style=document.body.style;
  style.setProperty('--col',index%4*100/3+'%');
  style.setProperty('--row',Math.floor(index/4)*100+'%');
  style.setProperty('--feature-x',x+'%');style.setProperty('--feature-y',y+'%');

  function anchor(button,[x,y],glow,title){
   button.classList.remove('flash');
   button.setAttribute('aria-label',title);button.title=title;
   button.style.cssText='--x:'+x+'%;--y:'+y+'%;--glow:'+glow
  }
  anchor(shrine,hero,color,name);
  anchor(cache,[76,15],glow,'Light the '+label+' relic box');
  cache.style.setProperty('--box','url(lobby/reliquary-'+box+'.webp)');
  anchor(east,[67+.33*x,y],color,action);
  if(id==='harbor'){
   sceneryArt.airship=new Image();
   sceneryArt.airship.src='atelier/airship.webp';
   flightStart=performance.now()/1000
  }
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
   const fall=kind==='petal'||kind==='shard';
   const end=fall?dy*.35+w*.43:['ember','droplet','note'].includes(kind)?-Math.abs(dy)-w*.3:dy;
   const spin=' rotate(310deg)';
   const start=kind==='vortex'?'translate('+dx+'px,'+dy+'px)':'scale(.25)';
   sprite(kind==='vortex'?'droplet':kind,x,y,size,kind==='shard'?size*1.85:size,[
    {transform:start,opacity:0},{opacity:1,offset:.1},
    {transform:'translate('+dx*.61+'px,'+(fall?-Math.abs(dy)*.68:dy*.46)+'px) rotate(100deg)',opacity:1,offset:.48},
    {transform:kind==='vortex'?'scale(.1)':'translate('+dx+'px,'+end+'px)'+spin,opacity:0}
   ],740+rnd()*600,i*7)
  }
 }
 function available(){
  return !document.hidden&&document.getElementById('shade').hidden&&!Fields.browsing
 }
 function illuminate(e,hold){
  if(current!=='citadel'||!available())return;
  const rect=layer.getBoundingClientRect();
  const span=rect.width/innerHeight<=.8 ? .27 : rect.width>=innerHeight ? .30 : .33;
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  const keyboard=e.type==='click'&&!e.detail;
  const u=keyboard?185:313.5*(x/rect.width-1+span)/span,v=keyboard?268:627*y/rect.height;
  const box=east.getBoundingClientRect();
  east.style.setProperty('--lit-x',keyboard?'50%':(e.clientX-box.left)+'px');
  east.style.setProperty('--lit-y',keyboard?'50%':(e.clientY-box.top)+'px');
  Citadel.light(u,v,hold)
 }
 let finger=null;
 east.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.isPrimary===false||current!=='citadel'||!available())return;
  finger=e.pointerId;east.setPointerCapture?.(finger);illuminate(e,true)
 });
 east.addEventListener('pointermove',e=>{
  if(e.pointerId===finger&&e.buttons)illuminate(e,true)
 });
 function release(e){
  if(e.pointerId===finger){Citadel.release();finger=null}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,release,true);
 function effect(button,event){
  const focal=node=>{
   const rect=node.firstElementChild.getBoundingClientRect();
   return [rect.left+rect.width/2,rect.top+rect.height/2]
  };
  const [x,y]=focal(button),[u,v]=focal(shrine);
  const w=Math.min(button.getBoundingClientRect().width,innerHeight*.25);
  const [,,,,kind,color,sound,rate]=theme;
  const isShrine=button===shrine,isEast=button===east;
  const pan=x/innerWidth*1.6-.8;
  audio.start();
  if(current==='citadel'&&isShrine){
   audio.shrineBell(pan);
   if(prefs.motion)Citadel.strike(event.clientX>x?1:-1);
   return
  }
  if(current==='citadel'&&isEast){
   illuminate(event,false);
   audio.play('magic',pan,1.17,.24);
   button.classList.add('flash');setTimeout(()=>button.classList.remove('flash'),350);
   if(prefs.motion)for(let j=0;j<3;j++){
    const size=w*(.085+j*.013);
    sprite('lantern',event.detail?event.clientX:x,event.detail?event.clientY:y,size,size*1.22,[
     {opacity:0,transform:'scale(.2)'},{opacity:.97,offset:.18},
     {opacity:0,transform:'translate('+(j-1)*w*.31+'px,'+(-w*.85)+'px) rotate(12deg) scale(.66)'}
    ],1470,j*130)
   }
   return
  }
  audio.play(isShrine?sound:isEast?theme[10]:'foil-unlock',pan,isShrine?rate:1,.51);
  button.classList.add('flash');setTimeout(()=>button.classList.remove('flash'),350);
  if(!prefs.motion)return;
  if(current==='network'&&isEast){
   Transmission.engage(performance.now()/1000);
   return
  }
  // Light spreads from the carved features while the architecture stays fixed.
  const flare=button.firstElementChild;
  flare.getAnimations().forEach(a=>a.cancel());
  flare.animate([{opacity:1,scale:'.42'},{opacity:1,scale:isEast?'2.3':'1.6',offset:.18},
    {opacity:0,scale:'1'}],{duration:620,easing:'ease-out'});
  if(isEast){
   eastTime=performance.now()/1000;
   if(current==='singularity'){
    const {amount}=sandLevel(eastTime);
    reverseUntil=eastTime+amount*2;
    hourStart=reverseUntil
   }
   ping(x,y,w);
   const particle={harbor:'ember',riftgate:'ember',grove:'droplet',athenaeum:'note',frozen:'shard',celestial:'note',drowned:'droplet',singularity:'vortex',hollow:'ember'}[current];
   shower(particle,x,y,w,19);
   if(current==='hollow'||current==='frozen')VFX.burst([x,y],color,.75);
   if(current==='celestial'){
    const field=current;
    for(let j=1;j<=4;j++)setTimeout(()=>{
     if(current===field&&!Fields.browsing&&prefs.motion&&!document.hidden)audio.play('heal',pan,1+j*.16,.21)
    },j*95)
   }
   return
  }
  if(!isShrine){
   sprite('gilt',x,y-w*.22,w,w*.55,[{opacity:0,scale:'.3'},{opacity:1,offset:.16},{opacity:0,scale:'1.3'}],860);
   ping(x,y,w);
   for(let i=-1;i<=1;i++)sprite('seal-card',x,y,w*.13,w*.18,[
    {opacity:0,transform:'scale(.2)'},{opacity:1,offset:.22},
    {opacity:0,transform:'translate('+i*w*.37+'px,'+(-w*.53)+'px) rotate('+i*32+'deg)'}],910,75*(i+1));
   return
  }
  westTime=performance.now()/1000;
  const crescendo=++pulses%3===0;
  ping(u,v,w,crescendo?2:1.14);
  if(kind==='shard'){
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
  if(!available())return;
  if(current==='citadel'&&target===east){effect(target,e);return}
  if(now-last<380)return;
  last=now;effect(target,e)
 });
 // Use the arena's single capped render loop. Coordinates stay in each
 // painting's original pixels so eyes, fire, strings and water stay registered.
 const {sin,cos,PI}=Math,tau=2*PI;
 // Read the scene once per resize or gallery transition, never per frame.
 const world=document.querySelector('.world');
 let bounds;
 function invalidateBounds(){bounds=null}
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(invalidateBounds).observe(world);
 let haze;
 function mist(c,w,h,t,compact){
  if(!haze){
   haze=document.createElement('canvas');haze.width=320;haze.height=94;
   const g=haze.getContext('2d');
   for(let j=0;j<43;j++){
    const u=(j*.618)%1,r=9+21*sin(u*PI),x=32+u*255,y=48+9*sin(19*j);
    const cloud=g.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,'#b5caff49');cloud.addColorStop(1,'#8499ba00');
    g.fillStyle=cloud;g.fillRect(x-r,y-r,2*r,2*r)
   }
  }
  for(let j=0;j<7;j++){
   const edge=j%2,phase=(j*.32+t*(.022+.002*j))%1;
   const x=(edge?1-phase*.4:phase*.4)*w,y=(.32+.29*(j%3))*h;
   c.globalAlpha=sin(PI*phase)*(compact?.2:.36);
   c.drawImage(haze,x-w*.21,y+h*(.025*cos(t*.5+j)-.057),w*.42,h*(compact?.06:.118))
  }
  c.globalAlpha=1
 }
 // Work in the native coordinates of each side. Cache only this pair of
 // paintings and its cutouts. Switching fields drops all the old textures.
 let sceneryArt,parts,hourStart,reverseUntil;
 function resetArt(){
  sceneryArt={};parts=new Map();hourStart=performance.now()/1000;reverseUntil=-Infinity
 }
 function texture(right){
  const name=right?'east':current;
  if(!sceneryArt[name]){
   const img=new Image();img.src='atelier/'+name+'.webp';sceneryArt[name]=img
  }
  const art=sceneryArt[name];
  if(!art.naturalWidth)return null;
  if(!right)return art;
  if(!parts.has('east')){
   const index=theme[1],tile=surface(314,627);
   tile.getContext('2d').drawImage(art,-313.5*(index%4),-627*Math.floor(index/4));
   parts.set('east',tile)
  }
  return parts.get('east')
 }
 function surface(w,h){
  const tile=document.createElement('canvas');tile.width=w;tile.height=h;return tile
 }
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 // Mask once, then flex the cloth or limb in narrow bands. At the anchor
 // the displacement is zero. The trailing end lags behind the root.
 function wave(c,img,key,x,y,w,h,path,t,amp,horizontal=false){
  if(!parts.has(key)){
   const tile=surface(w,h),g=tile.getContext('2d');
   g.drawImage(img,-x,-y);g.globalCompositeOperation='destination-in';
   g.translate(-x,-y);g.filter='blur(4px)';g.fill(new Path2D(path));parts.set(key,tile)
  }
  const tile=parts.get(key),span=horizontal?w:h;
  c.save();c.globalCompositeOperation='source-over';
  for(let i=0;i<span;i+=4){
   const f=i/span,move=amp*f*(sin(t-5*f)+.34*sin(t*1.77-10*f));
   if(horizontal)c.drawImage(tile,i,0,5,h,x+i,y+move,5,h);
   else c.drawImage(tile,0,i,w,5,x+move,y+i,w,5)
  }
  c.restore()
 }
 // Each fall follows a separate lip, bend, chute and plunge pool.
 const cascades={
  citadel:[[[252,141,15,7,84],[342,272,22,9,99]],[[225,439,36,-13,60],[247,511,52,-12,61],[208,575,20,-4,20]]],
  frozen:[[[191,258,16,9,68],[280,259,45,15,95],[358,275,42,13,133],[404,215,16,-13,60]],[[259,433,23,-18,143],[164,495,41,12,63],[157,551,15,6,37]]],
  celestial:[[[352,269,9,-7,49],[326,351,22,-11,85],[302,349,8,-5,65],[295,162,6,-2,29]],[[201,137,6,-1,28]]],
  drowned:[[[222,138,18,-11,59],[266,146,9,10,70]],[]],
  network:[[[287,372,15,14,98]],[[143,540,14,2,51]]],
  hollow:[[[397,144,36,-6,69],[334,214,28,-2,22],[320,261,29,15,110],[344,268,13,6,99],[336,421,14,3,68]],
   [[190,128,12,14,68],[204,201,13,8,35],[246,409,32,-8,122],[284,407,15,-6,110],[210,541,24,-12,51],[89,456,6,5,54],[118,520,8,2,63],[139,472,7,4,109]]]
 };
 function falls(c,t,right,flare){
  const fire=current==='network'||current==='hollow',pink=current==='citadel'&&right;
  const tone=fire?'#ff9c21':pink?'#eba8ff':'#95eaff';
  c.save();c.lineCap='round';
  for(const [x,y,w,dx,h] of cascades[current]?.[+right]||[]){
   const speed=(fire?47:127)/h;
   for(let i=0;i<w*.58+5;i++){
    const a=i*.618%1-.5,f=(t*speed*(.7+i%5*.14)+i*.382)%1;
    const q=f*(.35+.65*f),r=Math.min(1,q+.11+.13*f);
    const px=x+w*a+dx*(1-(1-q)**4)+sin(t*4+i+f*5)*q;
    c.globalAlpha=sin(PI*f)*.89;c.strokeStyle=i%4?tone+'a8':'#fff6dbdc';c.lineWidth=1.55+i%3;
    c.beginPath();c.moveTo(px,y+q*h);c.lineTo(px+dx*((1-q)**4-(1-r)**4),y+r*h);c.stroke()
   }
   for(let i=0;i<4;i++){
    const f=(t*.86+i*.25)%1;c.globalAlpha=.47*sin(f*PI);
    flare(c,x+dx+w*sin(i*7)*.6,y+h-f*12,9+w*.53*f,tone+'a8')
   }
  }
  c.restore()
 }
 // Arc-length parameterization keeps fluid velocity continuous around
 // elbows. The moving highlights stay inside the glass and below the cuffs.
 const pipes=[
  [0,261,28,291,61,348,83,370,124,395,140,416,145,430],
  [0,312,28,339,68,370,98,398,115,425,122,449],
  [109,463,122,493,127,513,120,536],
  [128,457,148,484,156,510],[154,449,163,477,183,499,217,518],[170,452,186,479,213,500,256,517],
  [0,670,31,646,71,590,96,568,145,537],[14,693,55,664,84,621,123,580],
  [68,717,94,698,128,640],[0,865,37,853,76,820,98,797],[0,891,36,875,69,850,109,808],[0,917,42,900,87,862,126,817],
  [413,468,383,497,345,521]
 ];
 function stream(c,path,t,fire=false){
  let length=0;
  c.save();c.lineCap='round';
  for(let k=2;k<path.length;k+=2){
   const x=path[k-2],y=path[k-1],dx=path[k]-x,dy=path[k+1]-y,r=Math.hypot(dx,dy);
   for(let i=0;i<r;i+=3){
    const f=(length+i-t*72)%49;
    const power=.5+.5*cos(f*tau/49);
    c.globalAlpha=.08+.91*power**3;
    c.strokeStyle=fire?'#ffae26':power>.95?'#ffb990':'#ff3819';c.lineWidth=fire?4:3.2;
    const u=Math.min(i+3,r);
    c.beginPath();c.moveTo(x+dx*i/r,y+dy*i/r);c.lineTo(x+dx*u/r,y+dy*u/r);c.stroke()
   }
   length+=r
  }
  c.restore()
 }
 function weather(c,t,right){
  const gold=current==='celestial',storm=current==='singularity',hot=current==='hollow'||current==='network';
  const clusters={
   citadel:[[[235,91,286],[277,222,186],[318,351,155]],[[207,79,176],[227,397,160]]],
   frozen:[[[322,236,180],[313,447,208]],[[205,548,223]]],
   celestial:[[[314,184,227],[207,310,397],[300,390,191]],[[185,48,212],[197,162,220],[217,440,224],[176,556,285]]],
   network:[[[312,149,281],[304,465,215]],[[197,536,231],[182,604,253]]],
   hollow:[[[342,196,188],[306,373,248],[241,499,323],[305,799,158]],[[162,71,245],[197,231,205],[197,375,243],[196,539,223]]],
   singularity:[[[146,261,316],[223,387,356],[276,444,222]],[[167,109,201],[174,366,194],[191,543,252]]]
  };
  c.save();
  for(const [x,y,w] of clusters[current]?.[+right]||[]){
   for(let j=0;j<6;j++){
    const f=(t*(hot?.19:.103)*(1+.08*j)+.618*j+y*.017)%1;
    const k=w*(.3+.27*f),px=x+(f-.5)*w*(hot?.43:.97)+13*sin(j+t),py=y+sin(t+j)*9-(hot?69:12)*f;
    c.globalAlpha=sin(f*PI)*(hot?.62:gold?.67:.59);
    if(hot){c.globalCompositeOperation='source-over';c.drawImage(haze,px-k*.5,py-k*.24,k,k*.48)}
    else c.drawImage(haze,px-k*.5,py-k*.14,k,k*.29)
   }
  }
  c.restore()
 }
 function wind(c,t,right){
  const n=right?314:454,height=right?627:941;
  c.save();c.strokeStyle='#d7fbff';
  for(let i=0;i<48;i++){
   const f=(t*(.41+.032*(i%9))+i*.618)%1,x=n*f,y=height*((.133*i+.14*f)%1)+11*sin(t*2+i);
   c.globalAlpha=sin(f*PI)*(.16+.38*(.5+.5*cos(t*1.8+i)));c.lineWidth=.9+(i%3)*.55;
   c.beginPath();c.moveTo(x,y);c.lineTo(x-8-i%5*6,y-2-i%5*1.6);c.stroke()
  }
  c.restore()
 }
 function tentacles(c,img,t,power){
  const u=t*1.28+power*2,reach=1+power*.63;
  wave(c,img,'arch',176,349,238,182,'M181 404Q331 330 390 409L405 475L355 505L308 496L298 525L265 513L299 451L336 453L290 420L222 470Z',u,15*reach,true);
  wave(c,img,'spire',278,83,175,220,'M299 275Q291 182 366 190Q348 87 440 99L443 137L400 154L407 222L340 244L322 277Z',u+.75,11*reach);
  wave(c,img,'curl',307,494,156,134,'M313 613Q326 490 408 500Q470 520 454 597L411 608L422 557Q375 530 368 618Z',u+3,12*reach,true);
  wave(c,img,'front',0,627,373,208,'M0 744Q85 614 215 652Q298 679 366 758L356 820L282 823Q165 681 125 783L75 747L0 783Z',u+2.15,17*reach,true)
 }
 // The hinge sits in the coral immediately below the pearl. Keep the
 // scalloped outer lip in silhouette as the valve folds over the pearl.
 function clam(c,img,t,age,flare){
  const shut=smooth(age/.125)*(1-smooth((age-.65)/.83));
  if(shut>0){
   const shell=new Path2D('M175 322L146 297Q111 290 125 264Q112 248 132 237Q127 222 148 215Q147 194 170 194Q174 166 195 173Q210 156 229 170Q249 154 263 181Q293 177 295 209Q317 209 306 240Q320 263 300 280L257 326Z');
   c.save();c.globalCompositeOperation='source-over';
   if(!parts.has('lagoon')){
    // Expose the submerged arches from the far side of this same mural.
    const tile=surface(314,340),g=tile.getContext('2d'),water=texture(false);
    if(water){
     g.drawImage(water,1338,578,248,188,82,139,248,188);
     g.globalCompositeOperation='destination-in';g.filter='blur(6px)';
     g.fill(new Path2D('M92 230Q112 170 190 142L237 136L325 160L345 291L268 311L193 325L99 301Z'));
     parts.set('lagoon',tile)
    }
   }
   if(parts.has('lagoon')){
    c.globalAlpha=smooth(shut*6);c.drawImage(parts.get('lagoon'),0,0);c.globalAlpha=1
   }
   c.translate(218,325);c.scale(1-.085*shut,1-.76*shut);c.translate(-218,-325);
   c.clip(shell);c.drawImage(img,0,0);
   c.fillStyle='rgba(38,16,58,'+shut*.65+')';c.fillRect(114,156,206,178);
   for(let i=-6;i<=6;i++){
    c.beginPath();c.moveTo(218+i*6,321);c.quadraticCurveTo(218+i*16,250,218+i*22,171);
    c.lineWidth=4;c.strokeStyle='rgba(255,213,169,'+shut*.32+')';c.stroke()
   }
   c.restore()
  }
  flare(c,218,295,(1-shut)*(34+7*sin(t*2))+2,'#fff3d995');
  c.save();
  for(let i=0;i<3;i++){
   const f=(t*.39+i/3)%1;c.globalAlpha=(1-f)*.72;
   c.strokeStyle='#9dffef';c.lineWidth=1.35;c.beginPath();c.ellipse(218,323,31+f*84,7+f*16,0,0,tau);c.stroke()
  }
  c.restore()
 }
 function lightning(c,t,right,flare){
  const phase=(t+Number(right)*.23)%6.42;
  if(phase>.64)return;
  const light=Math.exp(-phase*7)+.62*Math.exp(-Math.abs(phase-.29)*19);
  c.save();c.globalAlpha=light;
  const strike=right?[[253,1],[202,30],[181,89],[145,134],[56,203],[87,274]]:[[285,0],[315,22],[346,25],[359,61],[381,77],[361,133],[333,159]];
  for(let j=1;j<strike.length;j++){
   const [x,y]=strike[j-1],[u,v]=strike[j];flare(c,x,y,88,'#b982ff95');
   c.beginPath();c.moveTo(x,y);
   for(let i=1;i<9;i++)c.lineTo(x+(u-x)*i/9+4*sin(i*31+j*7),y+(v-y)*i/9+4*cos(i*7+j*13));
   c.lineTo(u,v);
   c.strokeStyle='#bd6eff83';c.lineWidth=5;c.stroke();c.strokeStyle='#fcedff';c.lineWidth=1.6;c.stroke()
  }
  c.restore()
 }
 function vortex(c,img,t,boost,flare){
  // Nested annuli have higher angular velocity near the event horizon.
  c.save();c.translate(218,690);c.scale(1,.88);c.globalCompositeOperation='source-over';
  for(let j=0;j<4;j++){
   const r=149-j*21;
   if(!parts.has(j)){
    const tile=surface(320,320),g=tile.getContext('2d');
    g.drawImage(img,-58,160-690/.88,1672,941/.88);
    const edge=g.createRadialGradient(160,160,r-23,160,160,r);
    edge.addColorStop(0,'black');edge.addColorStop(1,'transparent');g.globalCompositeOperation='destination-in';
    g.fillStyle=edge;g.fillRect(0,0,320,320);parts.set(j,tile)
   }
   c.save();c.rotate(-t*(.31+j*.118)+boost*PI*2);c.drawImage(parts.get(j),-160,-160);c.restore()
  }
  c.globalCompositeOperation='lighter';
  for(let i=0;i<114;i++){
   const f=(t*.19+i*.618)%1,a=i*125-6*f-4*f*f,r=149-90*f;
   c.globalAlpha=sin(f*PI);c.strokeStyle=i%3?'#ff87faad':'#fff1f9bd';c.lineWidth=1+i%2;
   c.beginPath();c.arc(0,0,r,a,a+.046);c.stroke()
  }
  c.restore()
 }
 const rocks=[
  [170,93,20,'M157 83L171 73L184 89L171 113L163 107Z'],[278,74,29,'M258 70L299 48L284 98L277 101Z'],
  [131,207,25,'M111 206L146 187L141 222L130 230Z'],[87,281,25,'M69 259L106 274L93 305L78 295Z'],
  [163,381,19,'M148 374L160 365L179 376L171 399Z'],[280,393,32,'M251 395L303 367L296 407L275 418Z'],
  [220,446,34,'M190 432L254 420L220 479Z'],[224,561,21,'M207 562L240 543L225 584Z']
 ];
 // A tap returns only the sand that has already accumulated. Repeated
 // taps during the return stroke preserve the current level.
 function sandLevel(t){
  if(t<reverseUntil)return {amount:(reverseUntil-t)/2,reverse:true};
  const cycle=Math.max(0,t-hourStart)%25;
  return {amount:cycle<23?cycle/23:1-(cycle-23)/2,reverse:cycle>=23}
 }
 function hourglass(c,img,t,flare){
  c.save();c.globalCompositeOperation='source-over';
  for(const [x,y,r,path] of rocks){
   const phase=t*.93+x,mask=new Path2D(path);
   c.save();c.clip(mask);
   const bg=c.createLinearGradient(x-r,y-r,x+r,y+r);
   bg.addColorStop(0,y<300?'#6e3595':'#b773df');bg.addColorStop(1,y<300?'#391957':'#5f3989');
   c.fillStyle=bg;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
   c.save();c.translate(x+4*cos(phase*.83),y+8*sin(phase));c.rotate(.13*cos(phase));c.translate(-x,-y);
   c.clip(mask);c.drawImage(img,0,0);c.restore()
  }
  const {amount,reverse}=sandLevel(t);
  const upper=new Path2D('M189 172Q225 153 264 172Q265 201 227 238Q183 209 189 172Z');
  const lower=new Path2D('M227 238Q269 274 264 309Q232 331 189 309Q185 274 227 238Z');
  for(const [mask,top] of [[upper,true],[lower,false]]){
   c.save();c.clip(mask);
   c.fillStyle='#1c0b3cbb';c.fillRect(184,157,90,171);
   const y=top?183+52*(1-Math.sqrt(1-amount)):321-48*amount;
   const sand=c.createLinearGradient(0,y-8,0,y+23);
   sand.addColorStop(0,'#fff2b9');sand.addColorStop(.28,'#ffb951');sand.addColorStop(.8,'#e14d32');sand.addColorStop(1,'#8a2c52');
   c.fillStyle=sand;c.beginPath();c.moveTo(183,y);c.quadraticCurveTo(225,y+(top?5:-19),270,y);
   c.lineTo(270,330);c.lineTo(183,330);c.fill();
   c.fillStyle='#fff6b1';
   for(let i=0;i<56;i++)c.fillRect(191+72*((i*.618)%1),y+3+18*(i*.77%1),1.2,1.3);
   c.restore()
  }
  c.globalCompositeOperation='lighter';
  const height=77-48*amount;
  for(let i=0;i<47;i++){
   const f=(t*1.57+i*.618)%1,h=reverse?1-f:f;
   c.fillStyle=i%3?'#ffa539':'#fffad6';c.fillRect(226+sin(53*i)*(1+h*2),235+height*h,1.6,2.8)
  }
  flare(c,227,235+height,13+2*sin(t*9),'#ffae5ee0');c.restore()
 }
 function terrain(c,t,right,boost,flare){
  const img=current==='network'&&right?null:texture(right);
  falls(c,t,right,flare);
  if(img){
   if(current==='frozen'&&!right)wave(c,img,'ice',87,126,99,258,'M110 147L161 135L161 321L134 371L106 317Z',t*3.85,14);
   if(current==='celestial'){
    if(right){
     wave(c,img,'high',42,0,108,133,'M79 0H139L133 79L54 120Z',t*2.28,9);
     wave(c,img,'small',43,223,116,150,'M49 244L98 233L147 345L89 308L88 363L52 327Z',t*2.8,8);
     wave(c,img,'low',78,422,75,144,'M89 428L135 438L140 554L90 529Z',t*2.3,10)
    }else wave(c,img,'sun',79,35,120,353,'M99 65L171 39L179 321L146 371L102 342Z',t*2.75,16)
   }
   if(current==='drowned'){
    if(right)clam(c,img,t,t-eastTime,flare);else tentacles(c,img,t,boost)
   }
   if(current==='singularity'){
    if(right)hourglass(c,img,t,flare);else vortex(c,img,t,boost,flare)
   }
  }
  if(current==='singularity')lightning(c,t,right,flare);
  if(current==='frozen')wind(c,t,right);
  if(current==='network'&&!right){
   for(const path of pipes)stream(c,path,t);
   stream(c,[154,300,193,314,204,334,250,348,261,366,293,377],t,true);
   stream(c,[0,489,18,512,46,516,67,540],t,true)
  }
  if(current==='hollow'){
   for(const path of right?[[174,125,193,133,203,194,214,207,217,234],[310,401,253,407,238,532,208,540,195,588],[60,448,92,461,96,510,117,524,120,579],[262,37,249,57,237,70]]:[[459,104,422,141,381,145,376,204,330,215,321,232],[249,226,286,249,323,267,334,365],[152,859,195,843,219,825],[249,879,301,895,341,909,396,927]])stream(c,path,t*.58,true)
  }
  if(current!=='hollow'||right)weather(c,t,right)
 }
 function westLife(c,t,boost,flare,cx,cy){
  switch(current){
   case 'network':case 'drowned':case 'hollow':
    Guardians.paint(c,t,cx,cy,boost,flare);
    if(current==='drowned')for(let i=0;i<12;i++){
     const f=(i*.57+t*.13)%1;
     c.strokeStyle='#a5fffb88';c.lineWidth=1.6;c.beginPath();
     c.arc(63+98*sin(i*17)+9*cos(t*2+i),167-340*f,2+5*f,0,tau);c.stroke()
    }
    break;
   case 'frozen':Guardians.paint(c,t,cx,cy,boost,flare);break;
   case 'citadel':Citadel.paint(c,t,false,flare);break;
   case 'celestial':{
    c.rotate(t*.28);
    for(let j=0;j<18;j++){
     c.rotate(tau/18);const r=75+19*cos(t+j*5.4);
     c.strokeStyle='#fff6bca4';c.lineWidth=j%3?1:2.5;
     c.beginPath();c.arc(0,0,r,0,.11+boost*.4);c.stroke();
     flare(c,r,0,7+boost*6,'#ffe789a6')
    }
   }
  }
 }
 function eastLife(c,t,boost,flare){
  switch(current){
   case 'citadel':Citadel.paint(c,t,true,flare);break;
   case 'frozen':
    for(let i=-2;i<=2;i++)flare(c,i*29,25+43*sin(t*1.4+i),19+8*cos(t*2+i),'#8defff8c');
    break;
   case 'celestial':
    c.strokeStyle='#ffd373ba';c.lineWidth=1.6;
    for(let i=0;i<8;i++){
     const x=(i-3.5)*8;
     c.beginPath();c.moveTo(x,-56);c.quadraticCurveTo(x+(1+boost*7)*sin(t*19+i),0,x,41);c.stroke();
     flare(c,x,44-96*((i*.127+t*.38)%1),9,'#fff7a7b8')
    }break;
   case 'hollow':
    for(let i=0;i<8;i++){
     const x=-66+((i/8+t*.22)%1)*130;
     flare(c,x,1-.66*x,16+7*cos(i+t*4),'#ff662485')
    }break
  }
 }
 // The ship turns beyond the edges of the harbor, behind the table rim
 // on the west and completely offscreen on the east. Slow near mid-pass.
 let flightStart;
 function flight(elapsed){
  const leg=(elapsed+6)%24,dir=leg<12?1:-1,u=(leg%12-6)/6;
  const depth=(1-cos(elapsed*PI/12))/2;
  return {
   x:.5+dir*1.11*(u-.45*sin(PI*u)/PI),
   y:.3-.045*depth+.009*sin(elapsed*1.43)-.016*dir*u,
   size:1-.24*depth,dir,roll:.027*sin(elapsed*1.43-.6)
  }
 }
 function airship(c,w,h,t,boost,flare){
  const ship=sceneryArt.airship;
  const pose=flight(Math.max(0,t-flightStart));
  const x=w*pose.x,y=h*pose.y,d=Math.min(.92*w,.39*h)*pose.size;
  // Keep the hit area on the visible ship, even during a resize or return pass.
  const visible=ship.naturalWidth&&x+d/2>0&&x-d/2<w;
  east.hidden=!visible;
  if(!visible)return;
  east.style.setProperty('--ship-hit',Math.min(.92*w,.39*h)*.72+'px');
  const offset=x-w/2;
  east.style.transform='translate('+offset+'px,'+(y-h*.3)+'px) scale('+pose.size+')';
  east.style.setProperty('--cutoff',Math.max(0,.36*d-x)/pose.size+'px');
  c.save();
  c.translate(x,y);c.scale(pose.dir*d/400,d/400);c.rotate(pose.roll);
  c.globalCompositeOperation='source-over';
  c.drawImage(ship,-200,-200,400,400);
  c.globalCompositeOperation='lighter';
  flare(c,104,-58,49+12*sin(t*2)+70*boost,'#ff972595');
  flare(c,-20,140,31+8*sin(t*6)+85*boost,'#ffab42cc');
  // The wake trails the stern on either heading.
  for(let i=0;i<14;i++){
   const u=(i/14+t*.51)%1;
   c.globalAlpha=sin(PI*u);
   const dx=-119-u*150,dy=112+u*42+i*1.4;
   c.strokeStyle='#ffcf81ca';c.lineWidth=1.8;
   c.beginPath();c.moveTo(dx,dy);c.lineTo(dx-11-boost*44,dy+3);c.stroke()
  }
  c.restore()
 }
 // Twin panels are painted in 418 x 941 local coordinates. All motion is
 // time-based and uses the shared sky pass, including its frame limit.
 function panel(c,t,right,boost,flare){
  const glow=(x,y,r,col)=>flare(c,x,y,r,col);
  function stroke(x,y,u,v,color,width){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function ellipse(x,y,rx,ry,color,a=0,start=0,span=tau){
   c.strokeStyle=color;c.lineWidth=2.4;c.beginPath();c.ellipse(x,y,rx,ry,a,start,start+span);c.stroke()
  }
  function stream(x,y,width,h,col){
   for(let i=0;i<32;i++){
    const q=(i*.619+t*(.53+i%6*.042))%1,dx=width*sin(i*18.3)*.48,py=y+h*q*q;
    c.globalAlpha=.7*sin(q*PI);
    stroke(x+dx,py,x+dx+sin(i+q*23)*2,py+6+q*h*.12,col,1+i%4)
   }
   c.globalAlpha=1;glow(x,y+h,width*.9+9*sin(t*4),col+'82')
  }
  function ripples(x,y,w,col){
   for(let j=0;j<4;j++){
    const u=(j*.25+t*.32)%1;
    c.globalAlpha=(1-u)*.85;
    ellipse(x,y,5+w*u,3+w*u*.14,col,0,t+j,4.98)
   }
   c.globalAlpha=1
  }
  function sparks(x,y,w,h,col,n){
   c.fillStyle=col;
   for(let i=0;i<n;i++){
    const q=(i*.618+t*(.17+i%5*.027))%1,dx=x+w*(.42*sin(i*28)+.09*sin(t*2+i+q*5));
    c.globalAlpha=sin(PI*q);
    c.fillRect(dx,y-h*q,2+i%3,3+i%6);
    if(i%4===0)glow(dx,y-h*q,11,col+'b0')
   }
   c.globalAlpha=1
  }
  function orbit(x,y,rx,ry,tilt,angle,col){
   c.save();c.translate(x,y);c.rotate(tilt);
   ellipse(0,0,rx,ry,col+'9c',0,angle-1.8,1.8);
   const u=rx*cos(angle),v=ry*sin(angle);
   glow(u,v,22,col);glow(u,v,8,'#ffffff');c.restore()
  }
  if(current==='harbor'){
   if(!right){
    // The rotating Fresnel lens casts opposed beams over the headland.
    const phase=t*1.04-boost*tau;
    for(const side of [-1,1]){
     const length=side*510*cos(phase),dy=side*110*sin(phase);
     const g=c.createLinearGradient(265,190,265+length,190+dy);
     g.addColorStop(0,'#afffffba');g.addColorStop(1,'#02bcff00');
     c.fillStyle=g;c.beginPath();c.moveTo(265,184);c.lineTo(265+length,118+dy);
     c.lineTo(265+length,262+dy);c.lineTo(265,196);c.fill()
    }
    glow(265,190,50+boost*96+82*Math.pow(sin(phase),10),'#59edffed');
    for(let i=0;i<5;i++){
     const q=(t*.044+i*.201)%1,x=490-550*q,y=88+34*sin(q*7+i)+i*18;
     const wing=7*sin(t*4+i*1.6);
     c.beginPath();c.moveTo(x-17,y-wing);c.quadraticCurveTo(x-5,y-5,x,y+2);
     c.quadraticCurveTo(x+5,y-5,x+17,y-wing);c.lineWidth=2.5;c.strokeStyle='#ffeac3';c.stroke()
    }
    // Breakers rise on the rocks, spray follows a ballistic arc.
    const swell=(t*.35)%1;
    glow(314,636,50+80*sin(swell*PI),'#5bffff85');
    for(let i=0;i<52;i++){
     const age=(swell*2+i*.009)%1;
     c.globalAlpha=sin(PI*age)*.86;
     const x=316+50*sin(i*3.8)+age*(98*cos(i)+22),y=625-95*age*(1+sin(i*8)*.38)+115*age*age;
     c.fillStyle='#c8ffff';c.fillRect(x,y,2+i%4,4+i%3)
    }
    c.globalAlpha=1;
    for(let j=0;j<8;j++)ellipse(355+24*sin(t+j),693+j*11+6*cos(t*2+j),53,10,'#b0fffc8a',-.21,t+j,2.4)
   }else{
    // Sunset on the water.
    for(let i=0;i<34;i++){
     const y=494+i*4.4,x=44+sin(i*37+t*.87)*(23+i);
     c.globalAlpha=.47+.43*sin(i+t*2.4);
     stroke(x,y,x+8+10*sin(i*.5+t),y-1,'#ffdc88',2.4)
    }
    c.globalAlpha=1;glow(47,396,71+9*sin(t),'#ffce8a78')
   }
  }else if(current==='riftgate'){
   if(!right){
    orbit(147,34,75,19,.08,-t*2+boost*tau,'#ff2448');
    const flash=Math.pow(Math.max(0,cos(t*2.13)),17);
    glow(213,316,90+flash*86+100*boost,'#ff124ea8');
    c.globalAlpha=.26+.6*flash;
    for(let j=0;j<3;j++){
     c.beginPath();c.moveTo(171,46);
     for(let k=1;k<52;k++){
      let x=171+k*1.47+30*sin(k*.11)+12*sin(17*k+j+t*7)+8*cos(k*t*.55+j);
      c.lineTo(x,k*16+46)
     }
     c.strokeStyle=j?'#ff3451':'#ffdbed';c.lineWidth=j?4:2;c.stroke()
    }
    c.globalAlpha=1;sparks(225,759,208,558,'#f94770',33)
   }else{
    for(const x of [173,291])glow(x,288,29+boost*48+12*sin(t*3),'#ff1422');
    stream(235,423,57,329,'#ff810b');sparks(238,772,243,314,'#ff8833',49);
    glow(227,423,65+sin(t*6)*12+86*boost,'#ff450aaf');
    ripples(206,819,165,'#ff7520')
   }
  }else if(current==='grove'){
   if(!right){
    glow(221,448,87+sin(t*1.7)*24+boost*106,'#58ff69af');
    for(let i=-1;i<=1;i++)orbit(220,447,94,37,i*1.02,t*(1+i*.23)+i*2-boost*tau,'#adff71');
    for(let j=0;j<6;j++){
     const x=200+159*cos(t*.43+j*2),y=461+290*sin(t*.56+j*5);
     glow(x,y,19,'#bcff7eb8');
     c.fillStyle='#edffe0';
     for(const side of [-1,1]){
      c.beginPath();c.ellipse(x+side*4,y,1+3*Math.abs(sin(8*t+j)),8,.52*side,0,tau);c.fill()
     }
    }
   }else{
    stream(336,494,42,124,'#acffff');stream(116,555,29,66,'#c1ffff');
    orbit(222,262,90,24,-.15,t*1.46-boost*tau,'#ffe970');
    glow(224,469,31+8*sin(3*t)+46*boost,'#51ff98');
    stroke(224,456,224,644,'#91ffb1bb',2+boost*7);
    glow(224,641,75+16*sin(t*4),'#39ffb4ae');
    ripples(224,648,148,'#baffdf')
   }
  }else if(current==='athenaeum'){
   if(!right){
    glow(228,509,70+15*sin(t*2)+boost*89,'#fc75ffac');
    for(let j=0;j<48;j++){
     const u=(t*.24+j*.618)%1,theta=u*11+t*2;
     const x=218+u*136*cos(theta),y=519-330*u+14*sin(theta);
     c.globalAlpha=sin(PI*u);glow(x,y,4+j%6,j%3?'#ffd483':'#e28cff');
     if(j%9===0){
      stroke(x-5,y,x+5,y,'#fff8b8',2);stroke(x,y-8,x,y+8,'#fff8b8',2)
     }
    }
    c.globalAlpha=1
   }else{
    orbit(212,338,210,206,.1,t*.52-boost*tau,'#ffce6b');
    orbit(211,362,250,92,-.62,-t*.8+boost*tau,'#db9aff');
    for(let i=0;i<5;i++)glow(211+104*cos(i*tau/5-PI/2),346+103*sin(i*tau/5-PI/2),22+19*sin(2*t+i)+boost*36,'#9e72ffba');
    sparks(210,746,197,217,'#e9afff',17)
   }
   const candles=right?[[89,684],[118,668],[149,713],[281,694],[330,629],[365,621]]:[[34,755],[72,731],[125,830],[344,643],[384,702]];
   candles.forEach(([x,y],i)=>glow(x+2*sin(t*8+i),y,31+5*sin(t*9+i*5)+4*cos(t*13+i),'#ffad47b6'))
  }
 }
 // A pressure wave reaches the nearer edge first. Nothing here consumes a
 // landmark tap, advances the hourglass or affects a player's next action.
 let echo=null;
 function react(point,heavy){
  if(!prefs.motion||!point||Fields.browsing||!theme)return;
  const x=Math.max(0,Math.min(1,point[0]/innerWidth)),y=point[1]/innerHeight;
  echo={x,y,at:performance.now()/1000,k:heavy?1:.56};
  if(heavy&&current==='network')Transmission.engage(echo.at);
  if(current==='citadel')Citadel.strike((x>.5?1:-1)*echo.k*.58)
 }
 function response(t,right){
  if(!echo)return 0;
  const age=t-echo.at-.33*(right?1-echo.x:echo.x);
  return age>0&&age<1.8?echo.k*sin(PI*age/1.8)*Math.exp(-age*1.28)*2.55:0
 }
 // Natural motion in the two margins, behind cards and touch targets.
 function wake(c,w,h,t,right,flare){
  const strength=response(t,right);
  if(!strength)return;
  const age=t-echo.at-.33*(right?1-echo.x:echo.x),col=theme[5],side=right?1:-1;
  c.save();c.translate(right?w:0,0);
  const origin=h*(.24+echo.y*.52),span=Math.min(w*.2,h*.41);
  c.globalCompositeOperation='lighter';
  c.globalAlpha=strength*.52;
  flare(c,-side*span*.45,origin,span*.8,col+'68');
  for(let j=0;j<23;j++){
   const seed=j*2.39996,f=(j*.618)%1,r=span*(.008+.014*f);
   const u=1-Math.exp(-age*(.65+f)),x=-side*span*(.88-u*(.39+.58*f));
   const y=origin+span*(sin(seed)*(.38+u*.46)-age*.26);
   c.save();c.translate(x,y);c.globalAlpha=strength*(.38+.52*f);
   c.strokeStyle=col;c.fillStyle=col;c.lineWidth=Math.max(.75,r*.33);
   c.beginPath();
   switch(current){
    case 'harbor': case 'drowned':
     if(current==='harbor'){
      c.ellipse(0,(h*.8-origin)*.73,r*(2+age*3),r*.68,0,0,PI)
     }else{
      c.arc(0,-age*span*.35,r*1.63,0,tau);
      flare(c,-r,-age*span*.35-r,r,'#deffff')
     }break;
    case 'grove': case 'citadel':
     c.rotate(seed+age*3);c.ellipse(0,0,r*2,r*(.55+.4*cos(age*7+seed)),0,0,tau);c.fill();break;
    case 'celestial': case 'athenaeum':
     c.rotate(seed+age*.6);c.moveTo(0,-3*r);c.lineTo(0,3*r);c.moveTo(-2*r,0);c.lineTo(2*r,0);
     flare(c,0,0,r*3,'#fffaa8');break;
    case 'singularity':
     c.rotate(seed+age*4);c.ellipse(0,0,r*4,r*2,0,0,PI*1.4);break;
    case 'frozen':
     c.moveTo(-span*.13,3*r);c.quadraticCurveTo(0,0,span*.12,-2*r);break;
    default:
     c.moveTo(0,0);c.lineTo(side*r*1.55,-r*4);flare(c,side*r*1.55,-4*r,3*r,'#ffac54')
   }
   c.stroke();c.restore()
  }
  c.restore()
 }
 function paint(c,w,h,t,flare,browsing){
  if(!theme||typeof prefs==="undefined")return;
  if(!prefs.motion){
   if(current==='harbor')east.hidden=false;
   return
  }
  const portrait=w/h<=.8,compact=!browsing&&portrait,[[x,y],,[u,v]]=theme;
  if(!bounds||bounds.w!==w||bounds.h!==h||bounds.gallery!==browsing){
   const rect=world.getBoundingClientRect();
   bounds={w,h,gallery:browsing,top:rect.top,height:rect.height}
  }
  const table=!browsing&&w>=h&&!document.body.classList.contains('drill');
  const westWidth=(compact||table) ? .82 : 1, eastWidth=compact ? .27 : table ? .30 : .33;
  c.save();c.translate(0,bounds.top);h=bounds.height;
  c.beginPath();c.rect(0,0,w,h);c.clip();
  const heat=(time,right=false)=>Math.max(response(t,right),1-Math.max(0,t-time)/1.65);
  if(echo&&!browsing){
   if(t-echo.at>2.2)echo=null;
   else for(const right of [false,true])wake(c,w,h,t,right,flare)
  }
  mist(c,w,h,t,compact);
  if(theme[1]===-1){
   const width=w*(table?.23:.26);
   for(const right of [false,true]){
    c.save();c.translate(right?w-width:0,0);
    c.beginPath();c.rect(0,0,width,h);c.clip();
    const boost=heat(right?eastTime:westTime,right);
    c.save();c.scale(width/418,h/941);
    panel(c,t,right,boost,flare);c.restore();
    if(right&&current==='harbor')airship(c,width,h,t,boost,flare);
    c.restore()
   }
   c.restore();return
  }
  c.save();c.translate(w*westWidth*x/100,h*y/100);
  c.scale(w*westWidth/1672,h/941);
  c.save();c.translate(-1672*x/100,-941*y/100);
  terrain(c,t,false,heat(westTime),flare);c.restore();
  westLife(c,t,heat(westTime),flare,westWidth*x/100,(bounds.top+h*y/100)/bounds.h);c.restore();
  if(current==='hollow'){
   c.save();c.scale(w*westWidth/1672,h/941);weather(c,t,false);c.restore()
  }
  c.save();c.translate(w*(1-eastWidth+eastWidth*u/100),h*v/100);
  c.scale(w*eastWidth/313.5,h/627);
  c.save();c.translate(-313.5*u/100,-627*v/100);
  terrain(c,t,true,heat(eastTime,true),flare);c.restore();
  eastLife(c,t,heat(eastTime,true),flare);c.restore();
  c.restore()
 }
 return {select,paint,react}
})();

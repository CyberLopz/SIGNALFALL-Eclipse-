'use strict';
// Each interaction lives on the board only. No engine actions, rewards, or
// game RNG. Animation nodes live only for the duration of an interaction.
const Scenery=(()=>{
 // West landmarks use board coordinates. East landmarks use local coordinates
 // within a 4 x 2 relief atlas, shared by the gallery and the battle.
 const themes={
  citadel:[[17,71],0,[70,43],'Ring the shrine bells','petal','#ff86df','heal',1.19,'Release the sky lanterns','ft','magic'],
  network:[[18.3,75.1],1,[72,45.5],'Trigger the sentinel scan','scan','#ff3f42','rift',.84,'Overdrive the flywheel','ft','charge'],
  frozen:[[18.6,74],2,[66,45],'Wake the frost dragon','shard','#9eeaff','shatter',.8,'Split the ice spires','rw','shatter'],
  celestial:[[14.8,69.1],3,[69,43],'Spin the solar orrery','sun','#ffcb5d','charge',1.15,'Play the sky harp','e1','heal'],
  drowned:[[11.6,63.6],4,[70,47],'Stir the deep one','droplet','#46ffe3','vortex',.65,'Wake the tide pearl','rw','vortex'],
  singularity:[[13.4,73],5,[72,38],'Collapse the singularity','vortex','#dc77ff','vortex',1.12,'Reverse the hourglass','ft','implode'],
  hollow:[[18.2,58.3],6,[64,42],'Rekindle the phoenix','ember','#ff9439','rush',.76,'Strike the sunforge','e1','strike']
 };
 const relics={e1:['Edition One','#ffc456'],ft:['First Transmission','#ff469e'],rw:['The Rewritten','#66fff1']};
 const layer=document.getElementById('scenery'),art=document.getElementById('scenic-fx');
 const shrine=layer.querySelector('#shrine'),cache=layer.querySelector('#cache'),east=layer.querySelector('#east-action');
 let current,theme,pulses=0,last=-Infinity,westTime=-Infinity,eastTime=-Infinity;
 let gaze=.5;
 document.addEventListener('pointermove',e=>{gaze=Math.min(1,Math.max(0,e.clientX/innerWidth))});

 const rnd=()=>Math.random();
 function select(id){
  if(current===id)return;
  current=id;theme=themes[id];pulses=0;
  const [hero,index,[x,y],name,,color,,,action,box]=theme;
  westTime=eastTime=last=-Infinity;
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
   const size=Math.max(3,w*(.027+rnd()*.055))*(kind==='lantern'?1.6:1);
   const fall=kind==='petal'||kind==='shard';
   const end=fall?dy*.35+w*.43:['ember','droplet','lantern','note'].includes(kind)?-Math.abs(dy)-w*.3:dy;
   const spin=kind==='lantern'?' rotate(15deg)':' rotate(310deg)';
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
  const isShrine=button===shrine,isEast=button===east;
  const pan=x/innerWidth*1.6-.8;
  audio.start();
  audio.play(isShrine?sound:isEast?theme[10]:'foil-unlock',pan,isShrine?rate:1,.51);
  button.classList.add('flash');setTimeout(()=>button.classList.remove('flash'),350);
  if(!prefs.motion)return;
  // Light spreads from the carved features while the architecture stays fixed.
  const flare=button.firstElementChild;
  flare.getAnimations().forEach(a=>a.cancel());
  flare.animate([{opacity:1,scale:'.42'},{opacity:1,scale:isEast?'2.3':'1.6',offset:.18},
    {opacity:0,scale:'1'}],{duration:620,easing:'ease-out'});
  if(isEast){
   eastTime=performance.now()/1000;
   ping(x,y,w);
   const particle={citadel:'lantern',network:'ember',frozen:'shard',celestial:'note',drowned:'droplet',singularity:'vortex',hollow:'ember'}[current];
   shower(particle,x,y,w,particle==='lantern'?7:19);
   if(current==='hollow'||current==='network'||current==='frozen')VFX.burst([x,y],color,.75);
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
 // Use the arena's single capped render loop. Coordinates stay in each
 // painting's original pixels so eyes, fire, strings and water stay registered.
 const {sin,cos,PI,pow}=Math,tau=2*PI;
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
 function watch(c,t,green,power){
  // An iris with radial fibres and independently moving eyelids.
  c.save();c.globalCompositeOperation='source-over';
  if(green){c.rotate(.47);c.scale(.31,.29)}else c.rotate(-.14);
  const blink=pow(Math.max(0,cos(t*1.09+.5)),135);
  const open=1-.985*blink;
  c.beginPath();c.moveTo(-105,0);
  c.bezierCurveTo(-59,-82,58,-76,77,-32);
  c.bezierCurveTo(91,45,-3,102,-105,0);c.clip();
  c.fillStyle=green?'#031813':'#230502';c.fillRect(-120,-88,230,176);
  c.scale(1,open);
  const x=14*sin(t*.94)+8*sin(t*.47)+(gaze-.5)*23,y=6*cos(t*1.33);
  c.translate(x,y);
  const iris=c.createRadialGradient(0,0,6,0,0,104);
  [green?'#eaff74':'#ffed83',green?'#6bff1b':'#ff6422',green?'#11a836':'#d80e04',green?'#033c1d':'#640104','#07020a'].forEach((v,i)=>iris.addColorStop(i/4,v));
  c.fillStyle=iris;c.fillRect(-150,-85,280,170);
  for(let i=0;i<88;i++){
   const a=i*tau/88,r=18+12*(sin(i*43)+1);
   c.strokeStyle=i%3?'#20021469':'#ffff8766';c.lineWidth=1+(i%2);
   c.beginPath();c.moveTo(r*cos(a),r*sin(a));c.lineTo(84*cos(a+.03),84*sin(a+.03));c.stroke()
  }
  c.strokeStyle='#fff19885';c.lineWidth=1.3;
  for(const r of [29,43,60]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  const width=20+4*sin(2*t)+power*12;
  c.fillStyle='#080212';c.beginPath();c.moveTo(0,-52);c.quadraticCurveTo(width,0,0,49);c.quadraticCurveTo(-width,0,0,-52);c.fill();
  c.fillStyle='#fff9';c.beginPath();c.ellipse(15,-21,11,5,-.4,0,tau);c.fill();
  c.restore()
 }
 function firebird(c,t,power,flare){
  // Each bank of feathers emits its own curling stream of hot gas.
  const beat=sin(t*2.4),wind=sin(t*.7);
  for(const side of [-1,1])for(let j=0;j<20;j++){
   const f=j/19,x=-50+side*(26+f*(side>0?118:166)),y=160-157*f*f-23*f;
   const phase=t*4+j*1.5+side,reach=(18+f*34)*(1+.22*sin(phase)+power*.84);
   const dx=side*(10+f*18)+5*wind,dy=-reach+beat*f*12;
   const bend=10*sin(phase);
   c.fillStyle=j%3?'#fa541244':'#ffac313d';
   c.beginPath();c.moveTo(x-5,y+5);
   c.bezierCurveTo(x+dx*.4+bend,y+dy*.55,x+dx-bend,y+dy*.7,x+dx+5*cos(phase),y+dy);
   c.bezierCurveTo(x+dx-bend+5,y+dy*.7,x+dx*.4+bend+9,y+dy*.55,x+4,y+4);c.fill();
   flare(c,x,y,19+6*cos(phase),'#ff65094c')
  }
  flare(c,-27,97,56+10*beat,'#ff831d99');flare(c,-21,38,54+7*beat,'#ff890454');
  for(let i=0;i<29;i++){
   const f=(t*.33+i*.618)%1;
   c.fillStyle=i%3?'#ffaf4477':'#ffe392bb';
   c.fillRect(-230+i*12+9*sin(t*2+i*4),146-f*310,2,3+4*f)
  }
 }
 function westLife(c,t,boost,flare){
  switch(current){
   case 'network':case 'drowned':
    watch(c,t,current==='drowned',boost);
    if(current==='drowned')for(let i=0;i<12;i++){
     const f=(i*.57+t*.13)%1;
     c.strokeStyle='#a5fffb88';c.lineWidth=1.6;c.beginPath();
     c.arc(63+98*sin(i*17)+9*cos(t*2+i),167-340*f,2+5*f,0,tau);c.stroke()
    }
    break;
   case 'hollow':firebird(c,t,boost,flare);break;
   case 'frozen':
    flare(c,-26,-83,16+5*sin(t*2),'#4dcaffbc');
    for(let j=0;j<9;j++){
     const u=(t*.74+j/9)%1;
     flare(c,3+u*(137+110*boost),-3+u*29+sin(7*u+t*2)*14,12+u*47,'#7ed9fa28')
    }break;
   case 'citadel':
    for(let j=0;j<18;j++){
     const f=(j*.612+t*.1)%1;
     c.save();c.translate(-250+j*19+46*sin(f*5+j),-480+f*681);c.rotate(j+f*9);
     c.fillStyle='#ff94c7b3';c.beginPath();c.ellipse(0,0,5,2.7,0,0,tau);c.fill();c.restore()
    }
    flare(c,0,12,76+14*sin(t*2.5),'#ff77986c');break;
   case 'celestial':case 'singularity':{
    const solar=current==='celestial';
    c.rotate(t*(solar?.28:-.74));
    for(let j=0;j<18;j++){
     c.rotate(tau/18);const r=75+19*cos(t+j*5.4);
     c.strokeStyle=solar?'#fff6bca4':'#ffa6ffad';c.lineWidth=j%3?1:2.5;
     c.beginPath();c.arc(0,0,r,0,.11+boost*.4);c.stroke();
     flare(c,r,0,7+boost*6,solar?'#ffe789a6':'#f997ff98')
    }
   }
  }
 }
 function eastLife(c,t,boost,flare){
  switch(current){
   case 'citadel':
    for(const x of [-34,44]){
     flare(c,x,5,43+8*sin(2*t+x),'#ff712992');
     flare(c,x,7,18+7*cos(4*t+x),'#ffd13b9a')
    }break;
   case 'network':
    c.scale(.86,1);c.rotate(t*.42-boost*3.4);
    for(let i=0;i<12;i++){
     c.rotate(PI/6);c.strokeStyle=i%2?'#ff4611bb':'#ffbbb478';c.lineWidth=3;
     c.beginPath();c.arc(0,0,73,0,.27);c.stroke();flare(c,83,0,9,'#ff380fa3')
    }break;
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
   case 'drowned':
    flare(c,0,0,36+10*sin(t*2),'#99f6ff88');
    for(let j=0;j<3;j++){
     const f=(t*.39+j/3)%1;
     c.strokeStyle='rgba(154,253,255,'+(.75*(1-f))+')';c.lineWidth=1.4;
     c.beginPath();c.ellipse(0,12,28+f*91,7+f*23,0,0,tau);c.stroke()
    }break;
   case 'singularity':
    for(let j=0;j<33;j++){
     const f=(t*.62+j*.618)%1-.5;
     c.fillStyle='#fa9cffcf';c.fillRect(60*f*sin(j*23),f*112*(boost>.05?-1:1),1.7,3)
    }break;
   case 'hollow':
    for(let i=0;i<8;i++){
     const x=-66+((i/8+t*.22)%1)*130;
     flare(c,x,1-.66*x,16+7*cos(i+t*4),'#ff662485')
    }break
  }
 }
 function paint(c,w,h,t,flare,browsing){
  if(!prefs.motion||!theme)return;
  const portrait=w/h<=.8,compact=!browsing&&portrait,[[x,y],,[u,v]]=theme;
  if(!bounds||bounds.w!==w||bounds.h!==h||bounds.gallery!==browsing){
   const rect=world.getBoundingClientRect();
   bounds={w,h,gallery:browsing,top:rect.top,height:rect.height}
  }
  const table=!browsing&&w>=h&&!document.body.classList.contains('drill');
  const westWidth=(compact||table) ? .82 : 1, eastWidth=compact ? .27 : table ? .30 : .33;
  c.save();c.translate(0,bounds.top);h=bounds.height;
  c.beginPath();c.rect(0,0,w,h);c.clip();
  const heat=time=>Math.max(0,1-Math.max(0,t-time)/1.65);
  mist(c,w,h,t,compact);
  c.save();c.translate(w*westWidth*x/100,h*y/100);
  c.scale(w*westWidth/1672,h/941);
  westLife(c,t,heat(westTime),flare);c.restore();
  c.save();c.translate(w*(1-eastWidth+eastWidth*u/100),h*v/100);
  c.scale(w*eastWidth/313.5,h/627);
  eastLife(c,t,heat(eastTime),flare);c.restore();
  c.restore()
 }
 return {select,paint}
})();

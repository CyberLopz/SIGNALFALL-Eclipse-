'use strict';
// Per-arena visual state only. Work in normalized viewport coordinates until
// projecting the gaze onto the local axes of the eye or the phoenix.
const Guardians=(()=>{
 const {abs,cos,sin,exp,PI}=Math,tau=2*PI;
 const clamp=(x,min=-1,max=1)=>Math.max(min,Math.min(x,max));
 const ease=x=>{const f=clamp(x,0,1);return f*f*(3-2*f)};
 const clock=()=>performance.now()/1000;
 let field,attention,last,stimulus=-Infinity,impact=0,bird;
 function select(id){
  field=['network','hollow','drowned','frozen'].includes(id)?id:null;
  attention=null;last=null;stimulus=-Infinity;impact=0
 }
 function notice(point,strength=0,hold=1.9){
  if(!field||!prefs.motion||!point||!Number.isFinite(point[0]+point[1]))return;
  const now=clock();
  attention={x:clamp(point[0]/innerWidth,0,1),y:clamp(point[1]/innerHeight,0,1),until:now+hold};
  if(strength){stimulus=now;impact=strength}
 }
 const follow=e=>{
  if(!field||e.isPrimary===false||!prefs.motion||!document.getElementById('shade').hidden)return;
  notice([e.clientX,e.clientY],e.type==='pointerdown' ? .18 : 0,e.buttons?2.8:1.85)
 };
 for(const type of ['pointerdown','pointermove','pointerup'])document.addEventListener(type,follow,{passive:true,capture:true});
 document.addEventListener('focusin',e=>{
  if(!field||!prefs.motion||!document.getElementById('shade').hidden||!e.target.matches?.('button:focus-visible'))return;
  const rect=e.target.getBoundingClientRect();
  notice([rect.left+rect.width/2,rect.top+rect.height/2])
 });
 // Vary the duration of each idle fixation.
 const glances=[[.9,-.38,2.8],[-.32,.05,1.15],[.42,.63,2.24],[.12,-.72,1.83],[.96,.14,2.6],[-.58,-.25,1.27],[.43,.36,2.32]];
 const cycle=glances.reduce((total,a)=>total+a[2],0);
 function blink(t){
  const phase=t%18.7;
  let closed=0;
  for(const start of [2.25,6.58,6.94,12.42,16.01]){
   const a=phase-start;
   if(a>=0&&a<.245)closed=Math.max(closed,ease(a/.078)*(1-ease((a-.10)/.145)))
  }
  return closed
 }
 function pose(t,cx,cy){
  const dt=last?clamp(t-last.time,0,.08):1/30;
  let phase=t%cycle,g=glances[0];
  for(const candidate of glances){g=candidate;if(phase<g[2])break;phase-=g[2]}
  const active=attention&&attention.until>=t;
  const x=active?clamp((attention.x-cx)/(attention.x<cx ? cx : 1-cx)):g[0];
  const y=active?clamp((attention.y-cy)*1.94):g[1];
  const a=Math.max(0,t-stimulus),startle=impact*ease(a/.09)*exp(-a*2.8);
  const alarm=field==='hollow'&&document.body?.classList.contains('sfCritical');
  const beat=t*(alarm?3.42:1.89)+.16*sin(.82*t);
  const breath=.5-.5*cos(beat+.21*sin(beat)); // shorter inhale, lingering exhale
  const p=last||{x,y,turn:x,nod:y,plume:y};
  const chase=(v,goal,rate)=>v+(goal-v)*(1-exp(-dt*rate));
  // The eyes lead. The neck catches up and the crest follows the skull.
  const eyeX=chase(p.x,x,20),eyeY=chase(p.y,y,20);
  const turn=chase(p.turn,eyeX,6.5),nod=chase(p.nod,eyeY,7.8);
  last={time:t,x:eyeX,y:eyeY,turn,nod,plume:chase(p.plume,nod,4.2)};
  return {...last,breath,beat,startle,blink:blink(t),alert:!!active}
 }
 // Cache the fine iris fibres. Only the iris moves behind the lids, leaving
 // the rim, lid shadows and the reflections on the curved cornea in place.
 const irises=[];
 function iris(green){
  const index=Number(green);
  if(irises[index])return irises[index];
  const tile=document.createElement('canvas');tile.width=tile.height=240;
  const c=tile.getContext('2d');c.translate(120,120);
  const gradient=c.createRadialGradient(0,0,1,0,0,116);
  const colors=green?['#fffbc1','#afff43','#53e414','#08731a','#012c11','#011406']:
   ['#fffcc2','#ffbb31','#ff4b08','#b10a04','#5d0409','#230109'];
  colors.forEach((v,i)=>gradient.addColorStop([0,.19,.41,.68,.86,1][i],v));
  c.fillStyle=gradient;c.fillRect(-120,-120,240,240);
  for(let i=0;i<235;i++){
   const a=i*tau/235,r=11+12*(1+sin(71*i)),b=77+28*cos(43*i);
   c.lineWidth=.6+(i%4)*.48;c.strokeStyle=i%3?'#27010a62':'#ffff946b';
   c.beginPath();c.moveTo(r*cos(a),r*sin(a));c.quadraticCurveTo(42*cos(a+.06),42*sin(a+.06),b*cos(a),b*sin(a));c.stroke()
  }
  if(!green)for(const radius of [24,42,48,70,81]){
   c.strokeStyle=radius===48?'#ffeb8bbd':'#ffb77f7a';c.lineWidth=1.3;
   c.beginPath();c.arc(0,0,radius,0,tau);c.stroke()
  }
  // Soften the limbus where the iris rolls away from the viewer.
  const rim=c.createRadialGradient(0,0,79,0,0,118);
  rim.addColorStop(0,'black');rim.addColorStop(1,'transparent');
  c.globalCompositeOperation='destination-in';
  c.fillStyle=rim;c.fillRect(-120,-120,240,240);
  return irises[index]=tile
 }
 function eye(c,t,p,green,power){
  c.save();c.globalCompositeOperation='source-over';
  // Both contours follow the existing sockets, including the angled sea eye.
  const angle=green ? .42 : -.22;
  if(green){c.translate(-1,1);c.rotate(angle);c.scale(.315,.29)}
  else c.rotate(angle);
  const dx=cos(angle)*p.x+sin(angle)*p.y,dy=cos(angle)*p.y-sin(angle)*p.x;
  const ox=clamp(dx)*43+1.35*sin(6.3*t),oy=clamp(dy)*23+.85*cos(4.7*t);
  const shut=p.blink;
  const wide=1.2*p.startle+.25*power;
  const rest=4*(p.breath-.5)-(p.alert?2:0);
  const lid=(up,low)=>{
   c.beginPath();c.moveTo(-145,-3);
   c.bezierCurveTo(-88,up,-3,up-4,83,-27*(1-shut));
   c.bezierCurveTo(76,low,-37,low+10,-145,-3);c.closePath()
  };
  // Fixed mask covers the painted pupil throughout even a full blink.
  c.beginPath();c.moveTo(-146,-2);c.bezierCurveTo(-70,-59,28,-67,84,-30);
  c.bezierCurveTo(80,58,-40,86,-146,-2);c.closePath();c.clip();
  const shell=c.createLinearGradient(0,-62,0,64);
  [green?'#415634':'#693024','#10080d',green?'#24422a':'#4b1e18','#06040a'].forEach((v,i)=>shell.addColorStop(i/3,v));
  c.fillStyle=shell;c.fillRect(-150,-75,250,160);
  const lift=1-shut;
  lid((-66+rest-12*wide)*lift,73*lift);
  c.lineWidth=5;c.strokeStyle='#090309';c.stroke();
  if(shut>.93){c.restore();return}
  c.clip();
  c.fillStyle=green?'#052914':'#500407';c.fillRect(-150,-80,250,160);
  c.save();c.translate(ox,oy);c.scale(1-.12*abs(dx),1-.08*abs(dy));
  c.drawImage(iris(green),-120,-120);
  const pupil=17+5*p.breath+15*power-11*p.startle+(p.alert?-3:3);
  c.rotate(.18-.08*dx);
  c.fillStyle='#100311';c.strokeStyle=green?'#ddff62':'#ffaf32';c.lineWidth=1.8;
  c.beginPath();c.moveTo(0,-57);c.quadraticCurveTo(pupil,0,0,57);c.quadraticCurveTo(-pupil,0,0,-57);
  c.fill();c.stroke();c.restore();
  const shade=c.createLinearGradient(0,-54*lift,0,52*lift);
  shade.addColorStop(0,'#00000af5');shade.addColorStop(.41,'#00000008');shade.addColorStop(.74,'#ffaf3708');shade.addColorStop(1,'#170310e8');
  c.fillStyle=shade;c.fillRect(-150,-90,260,180);
  c.fillStyle='#fff9';c.beginPath();c.ellipse(19+ox*.23,-23+oy*.12,14,5,-.3,0,tau);c.fill();
  c.fillStyle='#fff9cd';c.beginPath();c.arc(4+ox*.25,-14+oy*.16,2.7,0,tau);c.fill();
  c.restore()
 }
 // The phoenix is drawn in the 510 x 680 region beginning at (0,260)
 // of Solar Grave. Bake the articulated parts once, only for this map.
 function loadBird(){
  const art=new Image(),plate=new Image();
  bird={art,plate};
  art.src='atelier/hollow.webp';plate.src='atelier/caldera.webp'
 }
 function makeBird({art,plate}){
  function part(x,y,w,h,outline){
   const tile=document.createElement('canvas');tile.width=w;tile.height=h;
   const c=tile.getContext('2d');c.translate(-x,-y);c.clip(new Path2D(outline));
   c.drawImage(art,0,-260);
   return g=>g.drawImage(tile,x,y)
  }
  // Feather the replacement sky into the painting above the perch. This
  // prevents old beaks or wing tips showing through when the bird turns.
  const sky=document.createElement('canvas');sky.width=460;sky.height=484;
  const g=sky.getContext('2d');g.drawImage(plate,0,0,510,680);
  g.globalCompositeOperation='destination-in';
  function fade(x,y,stops){
   const ramp=g.createLinearGradient(0,0,x,y);
   for(const [at,a] of stops)ramp.addColorStop(at,'rgba(0,0,0,'+a+')');
   g.fillStyle=ramp;g.fillRect(0,0,460,484)
  }
  fade(0,484,[[0,0],[.12,1],[.94,1],[1,0]]);
  fade(460,0,[[0,1],[.93,1],[1,0]]);
  // Keep the roots of the tail, the rock and the talons attached to the map.
  g.globalCompositeOperation='destination-out';
  g.filter='blur(5px)';
  g.fillStyle='black';g.fill(new Path2D('M0 484V443L76 447L147 432L197 406L248 448L297 484Z'));
  return {
   sky,
   left:part(0,42,251,412,'M0 65 Q17 97 53 145 Q34 95 68 52 Q42 115 102 173 Q83 132 116 104 Q92 149 140 205 Q179 275 172 303 Q182 347 237 362 L245 399 L187 432 L184 414 L146 441 L156 423 L107 449 L127 422 L88 432 L99 416 L50 432 L71 394 L16 399 L45 379 L0 383Z'),
   right:part(231,209,218,273,'M240 407L296 378 Q315 370 332 343 Q369 325 377 252 L386 288 L408 217 L414 270 L444 227 L414 311 L438 287 L405 347 L425 335 L384 389 L401 385 L358 421 L374 421 L344 443 L344 462 L325 455 L315 473 L303 454 L293 478 L284 453 L249 470Z'),
   breast:part(151,328,172,152,'M155 456 Q183 426 209 397 L195 344 L230 358 L267 333 L298 372 L314 376 Q300 420 276 443 L233 475 L245 450 L203 474 L211 456 L183 473Z'),
   neck:part(207,274,104,154,'M208 393 L235 352 L226 354 Q247 336 247 301 L273 275 L291 299 Q275 324 293 356 L304 398 L285 425 L275 396 L249 374 L224 378Z'),
   crest:part(171,238,121,108,'M277 313Q232 340 202 326 Q219 330 238 313 Q184 331 174 290 Q190 321 217 302 Q174 303 182 267 Q191 292 218 284 Q202 268 191 244 Q212 277 251 273 L253 247 L285 277Z'),
   skull:part(218,245,104,98,'M222 331L246 302L220 307L253 286L232 280 L257 279 Q244 269 238 254 Q254 276 280 270 L265 257 Q283 259 295 276 Q316 263 319 285 Q311 276 306 280 L286 294 L277 310 L265 301 L243 329 L245 315Z'),
   jaw:part(274,283,42,32,'M276 295 L294 289 L291 294 Q308 295 312 308 Q296 300 283 312Z')
  }
 }
 function pivot(c,x,y,angle){
  c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
 }
 function phoenix(c,t,p,power,flare){
  if(!bird)loadBird();
  if(!bird.parts){
   if(!bird.art.naturalWidth||!bird.plate.naturalWidth)return;
   bird.parts=makeBird(bird)
  }
  const parts=bird.parts;
  const breath=p.breath,wind=sin(t*.89)+.35*sin(t*2.23);
  const stretch=exp(-(((t%9.7)-5.2)**2)/.46);
  const lift=breath*8+stretch*4-5*p.startle+7*power;
  const lean=breath*3+p.turn*4;
  c.save();c.globalCompositeOperation='source-over';
  c.translate(-1672*.182,260-941*.583);
  c.drawImage(parts.sky,0,0);
  c.globalCompositeOperation='lighter';
  flare(c,211,352-lift,226+14*breath,'#ff4a0a60');
  // The far shoulder lifts first. A slower flight-feather fan travels along
  // the wings, with a wider mantle stretch after a strike or shrine touch.
  for(const side of [1,-1]){
   const far=side>0;
   const reach=.044*cos(p.beat-(far ? .2 : .45))-.14*stretch-.126*power+.095*p.startle;
   const angle=side*(reach+.012*sin(3.1*t+side));
   c.save();c.translate(0,-lift*.78);
   if(far){
    c.translate(lean*.55,0);
    pivot(c,289,387,angle)
   }else{
    // Long outer primaries continue past the left edge of the painting.
    // Keep that edge covered while the shoulder flexes at the body.
    c.translate(0,-215*sin(angle));
    c.transform(1+lean*.0025,sin(angle),0,1,0,0)
   }
   c.globalCompositeOperation='source-over';
   (far?parts.right:parts.left)(c);
   c.globalCompositeOperation='lighter';
   for(let j=0;j<17;j++){
    const f=j/16,phase=t*4.7-j*.83+side;
    const x=far?294+121*f:195-188*f,y=far?395-99*f*f:367-213*f*f;
    const dx=side*(13+f*21)+wind*6,dy=-(15+f*34)*(1+.3*sin(phase)+power);
    const sway=7*sin(phase);
    c.fillStyle=j%3?'#ff630b48':'#ffb63853';
    c.beginPath();c.moveTo(x-6,y+6);
    c.bezierCurveTo(x+dx*.3+sway,y+dy*.45,x+dx-sway,y+dy*.74,x+dx,y+dy);
    c.bezierCurveTo(x+dx-sway+5,y+dy*.69,x+dx*.3+sway+7,y+dy*.47,x+5,y+6);c.fill()
   }
   c.restore()
  }
  c.globalCompositeOperation='source-over';
  c.save();
  // The sternum rises around the fixed hips. The neck hinges at its base,
  // then the skull pitches independently so the bill can follow a card.
  c.translate(lean*.4,-lift*.5);
  pivot(c,207,461,-.04*breath+.03*p.turn);
  parts.breast(c);c.restore();
  c.save();c.translate(lean,-lift);
  pivot(c,268,365,.22*p.turn+.12*p.nod-.08*power);
  parts.neck(c);
  const pitch=.49*p.nod+.18-.14*p.turn+.08*cos(p.beat-.3)-.27*power-.13*p.startle;
  pivot(c,270,305,pitch);
  c.save();pivot(c,265,282,.26*(p.plume-p.nod)+.05*wind);parts.crest(c);c.restore();
  c.fillStyle='#531314';c.beginPath();c.moveTo(278,287);c.lineTo(304,280);c.lineTo(288,296);c.lineTo(305,302);c.lineTo(276,305);c.fill();
  c.save();pivot(c,282,294,-.45+.103*breath+.42*power+.17*p.startle);parts.jaw(c);c.restore();
  parts.skull(c);
  c.fillStyle='#841c05';c.beginPath();c.ellipse(281,285,6.1,3.9,-.5,0,tau);c.fill();
  if(p.blink<.91){
   c.fillStyle='#fff59a';c.beginPath();c.ellipse(282,284,4.3,3.2*(1-p.blink),-.43,0,tau);c.fill();
   c.fillStyle='#351014';c.beginPath();c.arc(282+p.x*1.6,284+p.y*1.2,1.8*(1-p.blink),0,tau);c.fill()
  }
  c.globalCompositeOperation='lighter';
  // The flame curls off the moving bill on exhale and rises in the draft.
  const exhale=Math.max(0,-sin(p.beat))**2;
  if(exhale||power)for(let j=0;j<9;j++){
   const u=(t*1.6+j/9)%1;
   c.globalAlpha=(.29*exhale+.86*power)*sin(PI*u);
   flare(c,310+u*(42+power*71),287-24*u*u+sin(9*u+t*4)*4,5+u*17,'#ff9222ad')
  }
  c.restore();
  c.globalCompositeOperation='lighter';
  flare(c,268+lean,388-lift,51+24*breath,'#ff841d80');
  for(let i=0;i<32;i++){
   const f=(t*(.27+.013*(i%7))+i*.618)%1;
   c.globalAlpha=sin(PI*f);c.fillStyle=i%3?'#ffaf4488':'#ffe392d0';
   c.fillRect(12+i*13+11*sin(t*2+i*4),436-f*322,2,3+4*f)
  }
  c.restore()
 }
 // Rig the dragon around the neck and mandible in Frozen Protocol's
 // original coordinates. A soft margin of mist travels with the outline.
 let frost;
 function makeFrost(art){
  function cut(path,w,h,x,y,blur){
   const tile=document.createElement('canvas');tile.width=w;tile.height=h;
   const g=tile.getContext('2d');g.translate(-x,-y);
   g.drawImage(art,0,0);g.globalCompositeOperation='destination-in';
   g.filter='blur('+blur+'px)';g.fill(new Path2D(path));
   return c=>c.drawImage(tile,x,y)
  }
  return {
   head:cut('M-20 436L103 475L106 360L237 437L365 557L405 602L405 707L373 830L313 856L191 789L119 756L-20 717Z',427,534,0,340,11),
   jaw:cut('M220 690L268 681L294 687L309 709L337 735L360 728L356 790L329 838L285 783L212 760L163 718Z',212,172,155,673,3)
  }
 }
 function dragon(c,t,p,power,flare){
  if(!frost){
   const art=new Image();art.src='atelier/frozen.webp';frost={art}
  }
  if(!frost.art.naturalWidth)return;
  const parts=frost.parts||(frost.parts=makeFrost(frost.art));
  const exhale=Math.max(0,-sin(p.beat))**2,roar=power+.28*p.startle;
  const pitch=.116*p.nod-.029*p.turn-.04*roar+.022*cos(p.beat);
  const lift=p.breath*9+roar*7;
  c.save();c.globalCompositeOperation='source-over';c.translate(-.186*1672,-.74*941);
  // Flex towards the cursor from the base. The neck is fixed at the left edge.
  c.translate(0,-lift);c.transform(1+.027*p.turn,pitch,0,1,0,-150*pitch);
  parts.head(c);
  c.save();pivot(c,234,689,-.105+.096*exhale+.15*roar+.018*sin(t*2.1));
  parts.jaw(c);c.restore();
  c.save();c.translate(282,611);c.rotate(.31);
  c.beginPath();c.moveTo(-21,-2);c.quadraticCurveTo(0,-14,19,0);c.quadraticCurveTo(-1,18,-21,-2);
  c.fillStyle='#14304e';c.fill();c.clip();
  c.scale(1,Math.max(.02,1-p.blink));
  c.fillStyle='#09bffc';c.beginPath();c.ellipse(0,1,22,11,0,0,tau);c.fill();
  const x=p.x*9+3,y=p.y*4;
  flare(c,x,y,15,'#ffffff');c.fillStyle='#0d4269';
  c.beginPath();c.ellipse(x,y,2.6,8,-.36,0,tau);c.fill();
  flare(c,x-2,y-3,3.7,'#ffffff');c.restore();
  c.globalCompositeOperation='lighter';c.globalAlpha=1-p.blink;
  flare(c,282,611,28+4*p.breath,'#50e6ff8c');
  c.globalAlpha=.32+.42*exhale+.25*power;flare(c,323,693,55,'#82eeffe8');
  for(let j=0;j<23;j++){
   const u=(t*1.29+.618*j)%1,dist=u*(126+103*power);
   c.globalAlpha=(.14+.59*exhale+.24*power)*sin(PI*u);
   flare(c,332+dist,695+u*(19+sin(j*43+t)*32)-u*u*32,9+38*u,'#82dfff45')
  }
  c.restore()
 }
 function paint(c,t,cx,cy,power,flare){
  if(!field)return;
  const p=pose(t,cx,cy);
  if(field==='hollow'&&document.body?.classList.contains('sfCritical'))power=Math.max(power,.48+.36*sin(t*5));
  if(field==='frozen')dragon(c,t,p,Math.max(power,p.startle),flare);
  else if(field==='hollow')phoenix(c,t,p,power,flare);
  else eye(c,t,p,field==='drowned',power)
 }
 return {select,notice,paint}
})();

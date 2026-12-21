'use strict';
// Visual simulation only. Nothing here writes to engine state, saves or match RNG.
const Battlefield=(()=>{
 const {PI,sin,cos,min,max,exp}=Math,tau=PI*2;
 const clamp=x=>max(0,min(1,x)),fract=x=>x-Math.floor(x);
 const climate={
  harbor:['Storm warning','#87eaff','rush'],
  citadel:['Blossom gale','#ff9bd8','heal'],
  network:['Reactor overload','#ff4935','charge'],
  frozen:['Whiteout','#b9f8ff','shatter'],
  celestial:['Solar convergence','#ffdb87','heal'],
  drowned:['Abyssal surge','#49ffee','vortex'],
  singularity:['Gravity shear','#c28aff','implode'],
  hollow:['Phoenix firestorm','#ff983b','rush'],
  riftgate:['Rift eruption','#ff2956','rift'],
  grove:['Heartwood bloom','#8aff9a','magic'],
  athenaeum:['Astral alignment','#daacff','charge']
 };
 // The slate is always underneath. The transparent fault illustration remains
 // visible while the WebP loads, or if the device cannot decode the texture.
 let halves,match,field,storm,round,redraw;
 let marks=[],vents=[],bursts=[],chronicle=[],lastSound=-Infinity;
 function faultArt(){
  const seams='M10 390l61 15 26-14 40 16 47-9 33-34 38 7 47-34 74-24 22-47 26-13 17-36 73-42 54 6 37 33 38-7 24 32 75 50 50 20 61 56 94 46 M184 398l16 59 40 54 60 15 57-5 47 60 102-22 27-31 39 47 17 60 44 19 27 45 95 29 66-31 36-32 75-15 65-53 M533 528l-28-41 13-41-16-29 38-40 65-163 M792 309l-33 62-38 23-34 80 22 43-28 39-48 98 M357 521l-8-54-55-51 8-79 M41 748l70-37 32-45 36 6 55-39 47-18 44-51 32-43 M234 633l26 90 115 11 29-20 69-8 34-40 82-31 M755 728l30 48 -32 103 M71 405l37-94-38-34-9-56 M137 407l48-120 62-27 22-52 M932 650l-52-68-40-9-41-68 38-85 16-55';
  const veins='M137 407l47-9 33-34 M302 337l74-24 22-47 M441 217l73-42 54 6 M792 309l61 56 M179 672l55-39 47-18 M540 377l-38 40 16 29 M404 714l69-8 34-40 M589 635l44 19 27 45 M755 728l66-31';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none" stroke-linejoin="bevel">'+
   '<path d="'+seams+'" transform="translate(2 3)" stroke="#ffdcbb" stroke-opacity=".65" stroke-width="5"/>'+
   '<path d="'+seams+'" stroke="#21182e" stroke-width="7"/>'+
   '<path d="'+veins+'" stroke="#b54eff" stroke-width="16" stroke-opacity=".42"/>'+
   '<path d="'+veins+'" stroke="#e8adff" stroke-width="3"/></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
 }
 function prepare(){
  if(halves)return;
  const table=document.querySelector('.cast-table');
  if(!table)return;
  const surface=document.createElement('div');
  surface.setAttribute('aria-hidden','true');
  surface.className='battle-damage';
  surface.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;clip-path:polygon(2.8% 15%,10% 13.5%,17% 15.1%,27% 14%,37% 16.3%,50% 21.4%,63% 16.3%,73% 14%,83% 15.1%,90% 13.5%,97.2% 15%,97.2% 85%,90% 86.5%,83% 84.9%,73% 86%,63% 83.7%,50% 78.6%,37% 83.7%,27% 86%,17% 84.9%,10% 86.5%,2.8% 85%)';
  const art='url("atelier/fracture.webp"),'+faultArt();
  halves=[0,1].map(i=>{
   const el=document.createElement('div');
   el.style.cssText='position:absolute;inset:0;display:none;background-size:100% 100%;background-repeat:no-repeat;clip-path:inset('+(i?'0 0 50%':'50% 0 0')+')';
   el.style.backgroundImage=art;
   surface.append(el);
   return el
  });
  // Keep the center slice second and the right rail last in the table grid.
  table.insertBefore(surface,table.lastElementChild)
 }
 function scar(key,x,y,r,power,at){
  const mark=marks.find(m=>m.key===key);
  if(mark){
   if(mark.r>=r&&mark.power>=power)return;
   Object.assign(mark,{prev:mark.r,r:max(mark.r,r),power:max(mark.power,power),at})
  }else marks.push({key,x,y,r,power,at,prev:0});
  redraw=true
 }
 function breach(i,loss,t){
  if(loss<=0)return;
  const y=i ? .25 : .75;
  scar('core'+i,.5,y,.22+.44*loss,.96,t);
  // Lateral stress fans out towards both rails as the socket collapses.
  if(loss>.25)for(const x of [.12,.88]){
   scar('rail'+i+x,x,i?.32:.68,.29*loss,.91,t)
  }
 }
 const cap=s=>s.maxCore||30;
 const distress=(b,i)=>clamp(max(cap(b.sides[i])-b.sides[i].core,b.stats?.[1-i]?.core||0)/cap(b.sides[i]));
 function sync(b,id,map){
  if(id===match&&field===map)return;
  match=id;field=map;marks=[];vents=[];bursts=[];storm=null;chronicle=[];lastSound=-Infinity;
  redraw=false;
  if(halves)for(const el of halves)el.style.display='none';
  round=max(...b.sides.map(s=>s.turn));
  for(const [i,s] of b.sides.entries()){
   breach(i,distress(b,i),-Infinity);
   for(const c of s.grave||[]){
    const slot=c.seat??c.uid%3;
    scar('lane'+i+slot,.5+(slot-1)*.24,i ? .345 : .655,.19,.85,-Infinity)
   }
  }
  if(marks.length)prepare();
  VFX.refresh()
 }
 function settle(t,motion){
  if(!redraw||!halves)return;
  redraw=false;
  const masks=[[],[]];
  for(const m of marks){
   const f=motion?clamp((t-m.at)*2.25):1;
   if(f<1)redraw=true;
   const r=m.prev+(m.r-m.prev)*(1-(1-f)**3);
   if(!(r>0))continue;
   const pct=(100*r).toFixed(2)+'%';
   const alpha='rgba(255,255,255,'+m.power.toFixed(2)+')';
   masks[m.y<.5?1:0].push('radial-gradient(ellipse '+pct+' '+pct+' at '+(m.x*100)+'% '+(m.y*100)+'%, '+alpha+' 0%, '+alpha+' 63%, transparent 100%)')
  }
  // Alpha gradients only control visibility. No solid fill is ever painted
  // onto the play surface, even if a browser drops a compositing operation.
  halves.forEach((el,i)=>{
   const mask=masks[i].join(',');
   if(!mask){el.style.display='none';return}
   el.style.webkitMaskImage=mask;
   el.style.maskImage=mask;
   el.style.display='block'
  });
  // Fissure coordinates on the 1254px slate. Recalculate exposure only while
  // the mask changes. Sparks originate on actual glowing minerals.
  vents=[];
  for(const [x,y] of [[81,503],[177,511],[261,452],[311,422],[430,387],[469,364],[525,297],[577,272],[660,207],[726,250],[867,277],[908,301],[965,372],[1059,430],[1108,466],[1181,520],
   [135,1039],[218,957],[326,951],[408,871],[487,837],[533,793],[625,699],[729,809],[754,856],[790,935],[872,887],[959,911],[1004,866],[1068,843],[1144,810],[1195,735]]){
   const u=x/1254,v=y/1254;
   const intensity=max(0,...marks.map(m=>((m.y<.5)===(v<.5))?clamp((1-Math.hypot(u-m.x,v-m.y)/m.r)*2)*m.power:0));
   if(intensity>.18)vents.push([u,v,intensity,x<230&&y>900])
  }
 }
 function impact(x,y,k,t){
  bursts.push({x:.23+x*.54,y,k,t});
  if(bursts.length>6)bursts.shift()
 }
 function resolve(b,action,card,actor,before,hits,locate,motion){
  if(b.over||!climate[field]||action.type==='concede')return;
  const t=performance.now()/1000,turn=max(...b.sides.map(s=>s.turn));
  let cause='',power=.76,focus=actor,ko=0;
  if(turn>round&&turn%3===0)cause='Round change';
  round=turn;
  if(action.type==='play'&&card?.r==='L')cause='Legendary arrival';
  if(action.type==='fracture')cause='Relic fractured';
  if(action.overclock)cause='Overclock';
  for(const hit of hits){
   if(hit.uid==null)continue;
   const loss=-(hit.hpDelta??(hit.kind==='damage'?-hit.amount:0)),i=hit.side;
   const dead=hit.destroyed||loss>0&&!b.sides[i].field.some(c=>c.uid===hit.uid);
   if(!dead&&!(loss>0))continue; // shields absorb cleanly
   const x=clamp((locate(hit.uid)-.23)/.54),y=i ? .345 : .655;
   const lane=x<.39?0:x>.61?2:1,k=dead?1:min(.78,loss/65);
   const key='lane'+i+lane,old=marks.find(m=>m.key===key);
   scar(key,x,y,min(.31,max(.175+.075*k,(old?.r||0)+.04)),.70+.27*k,t);
   if(motion)impact(x,y,k,t);
   if(dead){ko++;focus=i}
  }
  if(ko>=2){cause='Double knockout';power=1}
  for(const [i,s] of b.sides.entries())if(s.core<before[i]){
   const loss=distress(b,i);
   breach(i,loss,t);
   if(motion)impact(.5,i ? .245 : .755,1.25,t);
   cause=before[i]>.5*cap(s)&&s.core<=.5*cap(s)?'Core below half':'Core hit';
   power=1;focus=i
  }
  if(marks.length)prepare();
  if(cause&&(!storm||t-storm.start>4.3||power>storm.power)){
   storm={start:t,power,focus};
   const [name,,sound]=climate[field];
   chronicle.unshift({name,cause,turn});chronicle.length=min(chronicle.length,8);
   if(motion){
    if(t-lastSound>5){audio.play(sound,focus ? -.28 : .28,.78,.28);lastSound=t}
    const point=[innerWidth*.5,innerHeight*(focus ? .26 : .74)];
    Scenery.react(point,true);Guardians.notice(point,1.15,2.2)
   }
  }
  VFX.refresh()
 }
 function history(){
  return chronicle.map(e=>'<p><b>'+e.name+'</b> · Turn '+e.turn+' · '+e.cause+'</p>').join('')
 }
 // Ballistic fragments, shadow separation, then a short second bounce.
 function debris(c,w,h,t,flare){
  bursts=bursts.filter(b=>t-b.t<1.35);
  for(const b of bursts){
   const age=max(0,t-b.t),span=h*b.k;
   c.save();c.translate(b.x*w,b.y*h);
   c.globalAlpha=exp(-5*age);flare(c,0,0,.26*span,'#bb6bffcb');
   c.globalCompositeOperation='source-over';
   for(let j=0;j<22;j++){
    const a=j*2.4,q=fract(j*.75488),life=.46+q*.34,u=age/life;
    if(u>1.62)continue;
    const flight=u<1?4*u*(1-u):max(0,(u-1)*(1.46-u)*3);
    const d=(.045+q*.17)*span*(1-exp(-3*u)),x=cos(a)*d,y=sin(a)*d*.69;
    const z=flight*span*(.032+.056*fract(j*.382)),r=(.0018+.005*q)*span;
    c.globalAlpha=clamp(2.7-u*1.7);
    c.fillStyle='#0a041688';c.beginPath();c.ellipse(x,y,r*1.2,r*.58,0,0,tau);c.fill();
    c.save();c.translate(x,y-z);c.rotate(a+min(u,1.46)*(4+j%5));
    c.fillStyle='#302533';c.beginPath();c.moveTo(-r,-r*.44);c.lineTo(.4*r,-r);c.lineTo(r,.22*r);c.lineTo(-r*.31,r);c.fill();
    c.fillStyle=j%4?'#cab5ae':'#eba8ff';c.beginPath();c.moveTo(-r,-.44*r);c.lineTo(.4*r,-r);c.lineTo(0,0);c.fill();c.restore()
   }
   c.restore()
  }
 }
 // Two independent light sources anchored to the landmarks in each painting.
 const anchors={
  harbor:[.146,.202,.883,.70],network:[.15,.616,.916,.455],
  citadel:[.14,.71,.91,.43],celestial:[.121,.69,.907,.43],
  frozen:[.153,.74,.898,.45],drowned:[.095,.636,.91,.47],
  singularity:[.11,.73,.916,.38],hollow:[.149,.583,.892,.42],
  riftgate:[.117,.34,.899,.445],athenaeum:[.12,.54,.89,.37],grove:[.121,.475,.893,.34]
 };
 function stroke(c,x,y,u,v,color,r){
  c.strokeStyle=color;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function ribbon(c,x,y,dx,dy,width,col){
  const g=c.createLinearGradient(x,y,x+dx,y+dy);
  g.addColorStop(0,col+'ab');g.addColorStop(.38,col+'51');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.beginPath();c.moveTo(x,y);
  c.lineTo(x+dx+dy*width,y+dy-dx*width);c.lineTo(x+dx-dy*width,y+dy+dx*width);c.fill()
 }
 function tempest(c,w,h,t,flare,age,force){
  const [,tone]=climate[field],a=anchors[field];
  const k=h/800,high=storm.focus===1;
  // Never draw weather shadows across the playing surface.
  c.save();c.globalCompositeOperation='source-over';c.globalAlpha=force;
  for(const edge of [0,1]){
   const x=edge?w:0,span=w*.223*(edge?-1:1);
   const shade=c.createLinearGradient(x,0,x+span,0);
   shade.addColorStop(0,'rgba(3,5,23,.42)');shade.addColorStop(1,'rgba(3,5,23,0)');
   c.fillStyle=shade;c.fillRect(x,0,span,h)
  }
  c.restore();
  for(let side=0;side<2;side++){
   const dir=side?-1:1,x=w*a[2*side],y=h*a[2*side+1];
   const local=age-(high===!!side ? .28 : 0);
   if(local<0)continue;
   c.save();c.globalAlpha=force*clamp(local*4);
   flare(c,x,y,h*(.19+.028*sin(t*4)),tone+'73');
   if(field==='harbor'){
    if(!side){
     const angle=.4+.69*sin(age*1.66-.65);
     ribbon(c,x,y,w*.42*cos(angle),w*.42*sin(angle),.095,'#aefaff');
     ribbon(c,x,y,w*.35*cos(angle),w*.35*sin(angle),.024,'#ffffff');
     flare(c,x,y,.085*h,'#ecffff')
    }
   }else if(field==='celestial'||field==='frozen'){
    // Shafts of light or folded sheets of aurora, with a traveling wave.
    for(let j=0;j<21;j++){
     const u=j/20,dx=w*dir*(.02+.27*u),p=t*1.4+u*7;
     if(field==='celestial'){
      ribbon(c,x,y,dx*1.52,-h*(.55+.55*sin(.6+p*.35)),.012+.02*cos(p)**4,j%3?'#ffc459':'#fffde4')
     }else{
      const top=h*(.16+.075*sin(p)+.04*sin(2*p));
      ribbon(c,x+dx-dir*w*.12,top,dir*w*.06,-top*1.36,.095,j<13?'#47ffdb':'#a289ff')
     }
    }
   }else if(field==='network'||field==='riftgate'){
    // Arcs crawl over the copper outside the rail, terminating at the flywheel or skull.
    const tick=Math.floor(t*4);
    for(let j=0;j<3;j++){
     const dx=w*dir*(.02+.064*sin(tick+j*9)),dy=h*((j?1:-1)*.23+.08*sin(tick*2.2));
     let lateral=0;
     c.beginPath();c.moveTo(x,y);
     for(let l=1;l<=23;l++){
      const u=l/23,s=sin(PI*u);
      lateral=lateral*.78+.018*sin(l*17.31+j*2+tick*2+l*l*.95);
      const px=x+dx*u+s*h*lateral,py=y+dy*u+h*.005*cos(18*l+tick)*s;
      c.lineTo(px,py);
      if(l===7||l===13){
       c.lineTo(px+dir*h*.011,py+dy*.055);
       c.lineTo(px+dir*h*.017,py+dy*.047);
       c.lineTo(px+dir*h*.042,py+dy*.13);
       c.moveTo(px,py)
      }
     }
     c.strokeStyle=tone+'60';c.lineWidth=6*k;c.stroke();c.strokeStyle='#ffcfad';c.lineWidth=1.1*k;c.stroke()
    }
    if(field==='network'){
     const sweep=y+.24*h*sin(t*2);
     ribbon(c,x,y,dir*.22*w,sweep-y,.07,'#ff3838')
    }
   }else if(field==='athenaeum'||field==='singularity'){
    c.save();c.translate(x,y);c.rotate(side ? .4 : -.56);c.scale(1,field==='athenaeum' ? .77 : .38);
    for(let j=0;j<5;j++){
     let r=h*(.08+j*.044),angle=t*dir*(j*.36+.96);
     c.beginPath();c.arc(0,0,r,angle,angle+PI*1.38);
     c.strokeStyle=j%2?'#c26dffa4':'#a9e8ffa3';c.lineWidth=k*(.8+j*.4);c.stroke();
     flare(c,r*cos(angle),r*sin(angle),k*17,tone)
    }
    c.restore()
   }else if(field==='drowned'){
    for(let j=0;j<5;j++){
     const u=fract(local*.43+j*.2);
     c.beginPath();c.ellipse(x,y,h*u*.38,h*u*.095,0,0,tau);
     c.strokeStyle='#84fffab3';c.lineWidth=k*(1-u)*4;c.stroke()
    }
   }else if(field==='grove'||field==='citadel'){
    // Light the heartwood and lantern chains in sequence.
    for(let j=0;j<7;j++){
     const u=fract(local*.17+j/7);
     const q=x+dir*h*.108*sin(j*2.4+u*3),v=y-u*h*.39;
     flare(c,q,v,h*.052,(field==='grove'?'#caff61':'#ff6227')+'87');
     flare(c,q,v,h*.012,'#ffefc6')
    }
   }else if(field==='hollow'){
    for(let j=0;j<11;j++){
     const u=fract(j*.347+local*.53);
     flare(c,x+sin(u*6+j)*h*.068,y+h*(.12-.44*u),h*(.13-.11*u),'#ff55003a')
    }
   }
   c.restore()
  }
  // Layered weather. Speeds, depth and rotation vary per fragment, independently of FPS.
  for(let j=0;j<(w<960?92:152);j++){
   const seed=fract(j*.618034),depth=fract(j*.4142),speed=.47+depth*.8;
   const u=fract(age*speed*.42+j*.75487),r=k*(.8+depth**3*3.4);
   let x=w*seed,y=h*u;
   c.globalAlpha=force*(.46+.48*depth)*sin(PI*u);
   if(field==='harbor'||field==='frozen'){
    const ice=field==='frozen';
    x=w*fract(seed+(ice?1.57:-.23)*u);
    y=h*fract(u*(ice ? .55 : 2.35)+j*.37);
    if(x>.23*w&&x<.77*w)c.globalAlpha*=.34;
    stroke(c,x,y,x+r*(ice?6:2),y+r*(ice?1:-10),ice?'#c3f8ff':'#a8d8ff',max(.55,k*depth*1.36))
   }else if(field==='citadel'||field==='grove'){
    const pink=field==='citadel';
    x=w*fract(seed+u*.63+.034*sin(t*2+seed*32));
    y+=h*.055*sin(age*3+j);
    c.save();c.translate(x,y);c.rotate(j+age*speed*3);
    c.globalCompositeOperation='source-over';
    c.fillStyle=pink?(j%3?'#ff86b6':'#ffd5d4'):(j%3?'#78cb39':'#def981');
    c.beginPath();c.ellipse(0,0,r*2.15,r*(.2+Math.abs(sin(j+age*4))),0,0,tau);c.fill();
    stroke(c,-r,0,r*1.7,0,pink?'#fff1f6':'#faffab',r*.34);c.restore()
   }else if(field==='drowned'){
    x+=.04*w*sin(t*2+j);y=h*(1-u);
    const size=r*(.8+u*1.95);
    c.strokeStyle='#86ecec94';c.lineWidth=k;c.beginPath();c.arc(x,y,size,0,tau);c.stroke();
    flare(c,x-size*.48,y-size*.56,r*.85,'#deffff')
   }else if(field==='athenaeum'||field==='singularity'){
    const vortex=field==='singularity',l=j%2,angle=j*5.49+u*(vortex?5.8:1.7);
    const rad=h*(vortex ? .54*(1-u):.34*u);
    x=w*a[l*2]+cos(angle)*rad;y=h*a[l*2+1]+sin(angle)*rad*.7;
    if(vortex)stroke(c,x,y,x+rad*.083*sin(angle),y-rad*.058*cos(angle),tone,r*.62);
    else{stroke(c,x-r*1.7,y,x+r*1.7,y,'#ffddab',k);stroke(c,x,y-r*2.4,x,y+r*2.4,'#fffada',k)}
    flare(c,x,y,r*3,tone)
   }else{
    const lava=field==='hollow'||field==='riftgate';
    if(lava){
     const dx=cos(j*12.38)*.23*u;
     x=w*(a[j%2*2]+dx);y=h*(a[j%2*2+1]-u*(.72+depth)+u*u*1.13);
     flare(c,x,y,r*4,'#ff6900b8');
     stroke(c,x,y,x-w*dx*.028,y+h*.015*(.72+depth-u*2.26),'#ffdf81',r*.73)
    }else if(field==='network'){
     x=w*(j%2 ? .79+seed*.21:seed*.21);
     stroke(c,x,y,x,y-r*12,'#ff1d22',r*.68);flare(c,x,y,r*3,'#ff5c3c')
    }else{
     x+=h*.06*cos(t*2+j);c.fillStyle='#ffdc7e';c.beginPath();
     c.ellipse(x,y,r*.45,r*2.1,t*speed+j,0,tau);c.fill();
     flare(c,x,y,r*3,'#ffe1859c')
    }
   }
  }
 }
 function embers(c,w,h,t,flare){
  for(const [u,v,strength,hot] of vents){
   const x=w*(.23+.54*u),y=h*v,phase=u*417+v*783;
   c.globalAlpha=strength*(.47+.25*sin(t*2.9+phase)+.18*sin(t*5+phase*3));
   flare(c,x,y,h*.024,hot?'#ff591d':'#b534ff');
   flare(c,x,y,h*.006,hot?'#ffdb89':'#f8afff');
   for(let i=0;i<2;i++){
    const age=fract(t*(.43+u*.27)+phase+i*.51);
    c.globalAlpha=strength*sin(PI*age)**2;
    const dx=x+h*age*.023*sin(phase+i+age*2),dy=y-h*age*(.04+v*.047);
    flare(c,dx,dy,h*.004,hot?'#ff8b3c':i?'#69fff7':'#f5acff')
   }
  }
 }
 function paint(c,w,h,t,flare,motion){
  settle(t,motion);
  if(!motion){bursts=[];storm=null;return}
  if(!climate[field])return;
  c.save();c.globalCompositeOperation='lighter';
  if(vents.length)embers(c,w,h,t,flare);
  if(bursts.length)debris(c,w,h,t,flare);
  if(storm){
   const age=max(0,t-storm.start);
   if(age>=6.5)storm=null;
   else tempest(c,w,h,t,flare,age,storm.power*clamp(age*2.4)*clamp((6.5-age)*.46))
  }
  c.restore()
 }
 return {sync,resolve,paint,history}
})();

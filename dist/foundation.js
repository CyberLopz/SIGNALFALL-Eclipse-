'use strict';
// Coordinates are anchored to arena.webp. The horizon, city and rails are never part of the mesh.
const Foundation=(()=>{
 const W=1672,H=941,mid=434;
 const clamp=v=>Math.min(1,Math.max(0,v));
 const smooth=v=>(v=clamp(v),v*v*(3-2*v));
 function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 function damage(hp){
  if(hp>20)return 0;
  if(hp>10)return .29+.022*(20-hp);
  if(hp>5)return .62+.032*(10-hp);
  return .84+.032*(5-Math.max(0,hp))
 }
 // The major breaks start at different structural weak points on each deck.
 const sites=[
  [[432,699,305,205,0],[1230,550,282,178,.33],[1024,747,254,170,.6],[694,508,258,119,.67]],
  [[1148,231,240,186,0],[512,323,218,156,.33],[718,144,228,144,.6],[976,364,215,105,.67]]
 ];
 function plateBoundary(i){
  return i?[[451,0],[1221,0],[1379,413],[292,413]]:[[288,456],[1384,456],[1550,H],[122,H]]
 }
 // Intersect with the half-plane closer to this seed. Neighbouring plates share their edges.
 function bisect(poly,point,other){
  const dx=other[0]-point[0],dy=other[1]-point[1],mx=point[0]+dx/2,my=point[1]+dy/2;
  const signed=p=>(p[0]-mx)*dx+(p[1]-my)*dy;
  const out=[];let a=poly.at(-1),u=signed(a);
  for(const b of poly){
   const v=signed(b);
   if((u<=0)!==(v<=0)){
    const t=u/(u-v);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
   }
   if(v<=0)out.push(b);
   a=b;u=v
  }
  return out
 }
 // Displace a shared edge identically from either winding, preserving the fit at rest.
 function tear(a,b){
  const reverse=a[0]>b[0]||(a[0]===b[0]&&a[1]>b[1]);
  if(reverse)[a,b]=[b,a];
  const rand=random(Math.round(a[0]*11)*397+Math.round(b[1]*13)*61+Math.round(b[0]*19));
  function split(p,q){
   const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);
   if(l<10)return [];
   const t=.36+rand()*.28,k=(rand()-.5)*Math.min(.41,14/l);
   const m=[p[0]+dx*t+dy*k,p[1]+dy*t-dx*k];
   return [...split(p,m),m,...split(m,q)]
  }
  const parts=split(a,b);return reverse?parts.reverse():parts
 }
 function mesh(i){
  const rand=random(97231+i*5441),seeds=[],pieces=[];
  for(let y=i?16:483;y<(i?427:960);y+=83)
   for(let x=162;x<1560;x+=107)seeds.push([x+rand()*85,y+rand()*67-28]);
  for(const [x,y,w,h] of sites[i]){
   for(let j=0;j<32;j++){
    const a=j*2.39996,r=.06+.82*Math.pow(j/32,1.27);
    const p=[x+Math.cos(a)*w*r,y+Math.sin(a)*h*r];
    if(seeds.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>14))seeds.push(p)
   }
  }
  for(const p of seeds){
   let poly=plateBoundary(i);
   for(const q of seeds){
    if(q!==p)poly=bisect(poly,p,q);
    if(poly.length<3)break
   }
   if(poly.length<3)continue;
   const mean=k=>poly.reduce((s,p)=>s+p[k],0)/poly.length;
   const x=mean(0),y=mean(1);
   const points=poly.flatMap((v,k)=>[v,...tear(v,poly[(k+1)%poly.length])]);
   const influences=sites[i].map(([a,b,w,h,on])=>{
    const dx=x-a,dy=y-b,dist=Math.hypot(dx/w,dy/h),theta=Math.atan2(dy,dx);
    const jag=1+Math.sin(5*theta+x*.005)*.16+Math.cos(theta*9)*.12;
    return {dist:dist*jag,on,theta}
   });
   pieces.push({points,x,y,influences,bias:rand(),roll:rand()-.5,lean:rand()-.5,grain:rand()})
  }
  return pieces.sort((a,b)=>a.y-b.y)
 }
 if(typeof document==='undefined')return {mesh,damage,plateBoundary,sites,pose};
 const surface=document.querySelector('#foundation'),c=surface.getContext('2d');
 const photo=new Image(),parts=[],under=[],limits=[];
 function polygon(points){
  const path=new Path2D();path.moveTo(...points[0]);
  for(let k=1;k<points.length;k++)path.lineTo(...points[k]);
  path.closePath();return path
 }
 // Recessed transverse trusses, cable runs and cold work lights below the surface.
 function structure(i){
  const grid=document.createElement('canvas');grid.width=W;grid.height=i?mid:H-mid;
  const g=grid.getContext('2d'),rand=random(496+i),accent=i?'#b383ff':'#6ee5ff';
  g.translate(0,i?0:-mid);
  g.fillStyle='#01040b';g.fillRect(0,0,W,H);
  for(const [x,y,w] of sites[i]){
   const glow=g.createRadialGradient(x,y,4,x,y,w*.63);
   glow.addColorStop(0,i?'#502567':'#134058');glow.addColorStop(.6,i?'#211537':'#0a1c2b');glow.addColorStop(1,'#01040b00');
   g.fillStyle=glow;g.fillRect(x-w,y-w,w*2,w*2)
  }
  function bar(x,y,angle,l,w){
   g.save();g.translate(x,y);g.rotate(angle);
   const v=g.createLinearGradient(0,0,0,w);
   for(const [t,col] of [[0,'#44546a'],[.1,'#172434'],[.33,'#080f18'],[.75,'#03060d'],[1,'#192334']])v.addColorStop(t,col);
   g.fillStyle=v;g.fillRect(0,0,l,w);g.fillStyle='#02050b';
   for(let j=9;j<l;j+=23)g.fillRect(j,2,4,3);
   g.restore()
  }
  for(let y=0;y<H;y+=66)bar(0,y,0,W,10);
  for(let x=90;x<W;x+=121){
   const slope=(x-W/2)*.00034;
   bar(x,0,Math.PI/2-slope,H*1.3,21);
   for(let y=0;y<H;y+=92){
    bar(x+y*slope,y,.66,150,9);
    const px=x+y*slope-28;
    g.fillStyle=accent;g.shadowColor=accent;g.shadowBlur=10;
    g.fillRect(px,y+14,3,19);g.fillRect(px+4,y+14,1,19);g.shadowBlur=0;
    for(let k=0;k<6;k++){
     g.fillStyle=rand()>.73?'#ffaf60':'#435975';g.fillRect(px+48+k*6,y+29,3,2)
    }
   }
  }
  for(const [x,y] of sites[i]){
   for(let j=0;j<5;j++){
    const dy=rand()*40;
    g.beginPath();g.moveTo(x-130,y-34+j*6);g.bezierCurveTo(x-45,y+dy,x+52,y+54+dy,x+155,y-38);
    g.strokeStyle='#00040b';g.lineWidth=6;g.stroke();
    g.strokeStyle=j===2?accent:'#4b6177';g.lineWidth=j===2?1.2:2;g.stroke()
   }
  }
  for(const [x,y] of sites[i]){
   g.save();g.translate(x,y);g.rotate(-.29);
   bar(-163,-17,.0,326,20);
   g.shadowColor=accent;g.shadowBlur=8;g.fillStyle=accent;
   for(let j=-7;j<=7;j++)g.fillRect(j*22,-12,16,2.5);
   g.restore()
  }
  return grid
 }
 function prepare(i){
  if(parts[i])return;
  limits[i]=polygon(plateBoundary(i));under[i]=structure(i);
  parts[i]=mesh(i).map(p=>{
   const xs=p.points.map(v=>v[0]),ys=p.points.map(v=>v[1]);
   const x=Math.floor(Math.min(...xs))-2,y=Math.floor(Math.min(...ys))-2;
   return {...p,path:polygon(p.points),bounds:[x,y,Math.ceil(Math.max(...xs))-x+2,Math.ceil(Math.max(...ys))-y+2]}
  })
 }
 function pose(p,amount){
  let power=0,angle=0,depth=0,radius=0;
  for(const {dist,on,theta} of p.influences){
   const u=clamp((amount-on)/(1-on)),reach=.38+u*.92;
   const weight=smooth((reach-dist)/.66)*smooth(u*5);
   if(weight>power){power=weight;angle=theta;depth=u;radius=dist}
  }
  const s=power*(.48+depth*.52);
  const gap=s*(.055+.093*p.bias);
  const drop=smooth((s-.4-.38*p.bias-radius*.59)/.16);
  const lift=s*(p.lean*32+4)-drop*55;
  const travel=s*(6+10*p.grain);
  const tilt=s*p.roll*.24,scale=1-gap-drop*.43;
  const a=scale,b=tilt,c=-tilt*.63,d=scale+s*p.lean*.25;
  const dx=Math.cos(angle)*travel,dy=Math.sin(angle)*travel*.75-lift;
  return {s,drop,lift,a,b,c,d,tx:p.x+dx-a*p.x-c*p.y,ty:p.y+dy-b*p.x-d*p.y}
 }
 function drawHalf(i,amount){
  if(amount<=0)return;
  prepare(i);
  c.save();c.clip(limits[i]);
  const active=[];
  for(const p of parts[i]){
   const q=pose(p,amount);
   if(q.s>.009)active.push({p,q})
  }
  // Only excavate the footprint of separated plates. Leave neighbouring artwork untouched.
  const cut=new Path2D();
  for(const {p} of active)cut.addPath(p.path);
  c.save();c.clip(cut);c.drawImage(under[i],0,i?0:mid);c.restore();
  for(const {p,q} of active){
   c.save();c.translate(4*q.s,9*q.s);c.fillStyle='rgba(0,2,9,'+q.s*.73+')';c.fill(p.path);c.restore()
  }
  active.sort((a,b)=>a.q.lift-b.q.lift||a.p.y-b.p.y);
  for(const {p,q} of active){
   if(q.drop>.97)continue;
   const {a,b,c:xy,d,tx,ty,s}=q;
   c.save();c.globalAlpha=1-q.drop;c.transform(a,b,xy,d,tx,ty);
   // Each polygon has a sheared metal edge, a lit bevel and the original deck texture on top.
   if(s>.08){
    const thick=2+13*s;
    for(let j=0;j<p.points.length;j++){
     const [x,y]=p.points[j],[u,v]=p.points[(j+1)%p.points.length];
     if(u>=x)continue;
     const light=(v-y)/Math.hypot(u-x,v-y);
     c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineTo(u+1,v+thick);c.lineTo(x+1,y+thick);c.closePath();
     c.fillStyle='hsl('+(i?256:208)+' 28% '+(11+light*6+p.grain*6)+'%)';c.fill()
    }
   }
   c.save();c.clip(p.path);
   c.drawImage(photo,...p.bounds,...p.bounds);
   const tilt=p.lean*2;
   c.fillStyle=tilt>0?'rgba('+(i?'145,128,184,':'130,169,196,')+tilt*s*.36+')':'rgba(0,1,8,'+(-tilt)*s*.82+')';
   c.fill(p.path);
   c.strokeStyle='rgba(0,0,6,'+Math.min(1,s*3)+')';c.lineWidth=5*s;c.stroke(p.path);
   c.restore();
   const rim=c.createLinearGradient(p.x-42,p.y-27,p.x+42,p.y+27);
   rim.addColorStop(0,i?'#e2d6ff':'#dcfaff');rim.addColorStop(.47,i?'#78618c':'#57718a');rim.addColorStop(1,'#0b0f17');
   c.globalAlpha=(1-q.drop)*Math.min(.95,s*1.7);c.strokeStyle=rim;c.lineWidth=.6+1.3*s;c.stroke(p.path);
   c.restore()
  }
  c.restore()
 }
 let target=[0,0],start=[0,0],shown=[0,0],match,animation=0,clock=0,chips=[];
 function paint(){
  if(!photo.naturalWidth)return;
  c.clearRect(0,0,W,H);
  shown.forEach((value,i)=>drawHalf(i,value))
 }
 function frame(now){
  const t=clamp((now-clock)/680);
  shown=target.map((value,i)=>start[i]+(value-start[i])*smooth(t*1.35));
  paint();
  for(const p of chips){
   const age=t-p.delay;if(age<0||age>.78)continue;
   c.save();c.clip(limits[p.i]);c.translate(p.x+p.dx*age,p.y+p.dy*age+340*age*age);
   c.rotate(p.spin*age);c.globalAlpha=1-smooth((age-.37)/.41);c.fillStyle=p.color;
   c.beginPath();c.moveTo(0,0);c.lineTo(p.size,1);c.lineTo(-p.size*.4,p.size*.6);c.fill();c.restore()
  }
  animation=t<1?requestAnimationFrame(frame):0
 }
 function update(hp,id,motion){
  const next=hp.map(damage),fresh=id!==match;
  if(!fresh&&next.every((v,i)=>v===target[i])&&(motion||!animation))return;
  cancelAnimationFrame(animation);animation=0;match=id;start=shown.slice();target=next;chips=[];
  if(fresh||!motion||!photo.naturalWidth){shown=target.slice();paint();return}
  const rand=random(245+Math.round(next[0]*100+next[1]*500));
  next.forEach((v,i)=>{
   if(v<=start[i])return;
   for(const [x,y,w,h,on] of sites[i]){
    if(v<=on)continue;
    for(let j=0;j<24;j++)chips.push({i,x:x+(rand()-.5)*w*.55,y:y+(rand()-.5)*h*.43,dx:(rand()-.5)*290,dy:-130-rand()*156,spin:rand()*22,size:1+rand()*9,delay:rand()*.16,color:['#718697','#111a29','#d8eeff','#29394a','#ffb869'][j%5]})
   }
  });
  clock=performance.now();animation=requestAnimationFrame(frame)
 }
 photo.onload=paint;photo.src='arena.webp';
 return {update}
})();


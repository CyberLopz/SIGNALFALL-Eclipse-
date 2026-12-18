'use strict';
// A small software 3D renderer shared by both sides. No GPU context or model
// download needed. World Y points down, Z toward the camera. Units are local.
const Cores=(()=>{
 const {cos,sin,abs,min,max,sqrt,PI}=Math, TAU=PI*2,clamp=x=>max(0,min(x,1));
 const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=clamp(t),t*t*(3-2*t));
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],scale=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>scale(a,1/(sqrt(dot(a,a))||1)),mean=a=>scale(a.reduce(add,[0,0,0]),1/a.length);
 const project=([x,y,z])=>[x*490/(490-z),y*490/(490-z)];
 const turn=(p,angle,tilt,roll)=>{
  let [x,y,z]=p,X=x*cos(angle)+z*sin(angle),Z=z*cos(angle)-x*sin(angle),Y=y*cos(tilt)+Z*sin(tilt);
  return [X*cos(roll)-Y*sin(roll),X*sin(roll)+Y*cos(roll),Z*cos(tilt)-y*sin(tilt)]
 };
 // Bisect a convex solid and wind a new polygon over the exposed cut.
 function clip(faces,n,h){
  const next=[],cap=[];
  for(const f of faces){
   const v=[],p=f.v;
   for(let j=0;j<p.length;j++){
    const a=p[j],b=p[(j+1)%p.length],u=dot(a,n)-h,w=dot(b,n)-h;
    if(u<=0)v.push(a);
    if((u<=0)!==(w<=0)){
     const q=add(a,scale(sub(b,a),u/(u-w)));
     v.push(q);
     if(!cap.some(c=>dot(sub(c,q),sub(c,q))<1e-8))cap.push(q)
    }
   }
   if(v.length>=3)next.push({...f,v})
  }
  if(cap.length>=3){
   const c=mean(cap),x=unit(sub(cap[0],c)),y=cross(n,x),angle=p=>Math.atan2(dot(sub(p,c),y),dot(sub(p,c),x));
   cap.sort((a,b)=>angle(a)-angle(b));next.push({v:cap,n,cut:true})
  }
  return next
 }
 function crystal(){
  const faces=[];
  const facet=(id,...v)=>{
   let n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
   if(dot(n,mean(v))<0)n=scale(n,-1);
   faces.push({id,v,n})
  };
  const pt=(j,r,y)=>[r*cos(j*TAU/8),y,r*sin(j*TAU/8)];
  for(let j=0;j<8;j++){
   const a=pt(j,26,-18),b=pt(j+1,26,-18),c=pt(j+.5,32,7),d=pt(j-.5,32,7);
   facet(j,[0,-61,0],a,b);facet(8+j,a,b,c);facet(16+j,a,c,d);facet(24+j,d,c,[0,52,0])
  }
  return faces
 }
 // Convex, lathed cuts. Every facet gets its own normal for the glass shader.
 // Layout: sides, width, depth, and [height, radius] steps between the two tips.
 const cuts={
  penumbra:[12,1,1,[[-54,0],[-24,37],[18,37],[52,0]]],
  ion:[6,1,1,[[-58,0],[-38,31],[33,31],[54,0]]],
  nova:[5,1,1,[[-46,0],[-17,45],[8,44],[51,0]]],
  ember:[4,1,.82,[[-63,0],[15,41],[55,0]]],
  aurora:[7,1,1,[[-55,0],[-31,24],[0,35],[29,27],[53,0]]],
  rift:[4,1,1,[[-53,0],[-26,34],[42,34],[49,0]]],
  lotus:[9,1,1,[[-63,0],[0,35],[21,36],[41,24],[49,0]]],
  corona:[8,1,1,[[-45,0],[-33,31],[-2,46],[33,30],[46,0]]],
  ruin:[4,1.3,.62,[[-59,0],[-31,34],[14,31],[55,0]]],
  echo:[3,1,.93,[[-61,0],[-10,45],[55,0]]],
  abyss:[10,1,1,[[-45,0],[-40,21],[-21,40],[0,45],[21,40],[40,21],[45,0]]]
 };
 function gem([count,xScale,zScale,steps]){
  const faces=[];
  const point=([y,r],j)=>[r*xScale*cos(j*TAU/count),y,r*zScale*sin(j*TAU/count)];
  for(let i=1;i<steps.length;i++)for(let j=0;j<count;j++){
   const a=steps[i-1],b=steps[i],v=[point(a,j)];
   if(a[1])v.push(point(a,j+1));
   v.push(point(b,j+1));
   if(b[1])v.push(point(b,j));
   let n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));
   if(dot(n,mean(v))<0)n=scale(n,-1);
   faces.push({id:faces.length,n,v})
  }
  return faces
 }
 // Stable 3D Voronoi cells ensure the same pieces slot back into the same
 // sockets on repair, rematch and restore. Neither side consumes gameplay RNG.
 const seeds=[[2,-44,1],[-9,-24,6],[10,-25,-7],[7,-16,14],[-12,-11,-11],
  [-16,4,11],[18,1,6],[4,-1,-17],[-2,4,1],[4,11,20],[-14,14,-9],
  [16,16,-10],[-4,25,7],[2,38,-1]];
 const cache=new Map();
 function model(id){
  if(!Object.hasOwn(cuts,id))id='relay';
  if(cache.has(id))return cache.get(id);
  const solid=id==='relay'?crystal():gem(cuts[id]);
  const chunks=seeds.map((s,j)=>{
  let faces=solid;
  for(const other of seeds)if(s!==other){
   const n=unit(sub(other,s));
   faces=clip(faces,n,dot(n,scale(add(s,other),.5)))
  }
  if(!faces.length)return null;
  const c=mean(faces.flatMap(f=>f.v)),dir=unit([c[0],c[1]*.53,c[2]]);
  return {faces,c,dir,j,at:[.42,.08,.6,.27,.53,.01,.32,.14,.9,.16,.69,.04,.49,.23][j]}
  }).filter(Boolean);
  const mesh={solid,chunks,tip:cuts[id]?.[3][0][0]??-61};
  cache.set(id,mesh);return mesh
 }
 const {solid,chunks}=model('relay');
 function pose(chunk,d,clock,burst=0,death=0){
  const {c,dir,j,at}=chunk;
  const loose=smooth((d-at)/.42),shed=smooth((d-.47-at*.64)/.38);
  const spread=loose*(3+d*10+2*sin(clock*2+j))+shed*10+burst*6+death*76;
  const spin=loose*(.25+.14*sin(clock*1.8+j))+shed*.75+death*3;
  const local=add(c,scale(dir,spread));
  const size=(1-shed*.79)*(1-death);
  const rotate=p=>turn(p,spin*sin(j*7),spin*cos(j*4),spin*cos(j*5));
  return {size,loose,rotate,point:p=>add(local,scale(rotate(sub(p,c)),size))}
 }
 const colors=[
  ['#061447','#0a399d','#007bff','#00dcff','#81ffff','#f4ffff'],
  ['#1d063e','#471791','#9837ff','#f04eff','#ffb4fc','#fff7ff']
 ];
 // The socket stays fixed while the crystal, alloy and energy change.
 const finishes={
  relay:colors[0],
  ember:['#390524','#8c1233','#fa3422','#ff8019','#ffe696','#ffffe8'],
  aurora:['#041e3f','#055862','#00bf92','#2dffb3','#aaffeb','#f0fff8'],
  rift:['#10083c','#361599','#4c3bff','#8a77ff','#d4ceff','#f5f5ff'],
  lotus:['#430e40','#8d154a','#ef1980','#ff6fa8','#ffd8e7','#fffbfa'],
  ruin:['#150410','#580321','#ed1233','#ff5931','#ffcc9c','#fff4ea'],
  echo:['#120836','#491092','#963fff','#ee82ff','#ffcbfe','#fff6ff'],
  abyss:['#031b29','#065360','#00a6af','#25ebda','#bdfff6','#ffffff'],
  corona:['#43220a','#9e5214','#ed9911','#ffd43a','#fff2a7','#fffffc'],
  ion:['#101931','#305479','#829dc7','#c0e4fa','#e2ffff','#ffffff'],
  nova:['#200638','#542d99','#942fe7','#ba76ff','#efdfff','#fff8ff'],
  penumbra:['#190721','#631c45','#d44a19','#ffc349','#fff5b4','#feffff']
 };
 // Cut and polish each surround once, behind the crystal.
 function filigree(ctx,p,housing){
  if(housing==='relay'||housing==='void')return;
  ctx.save();ctx.translate(0,-5);
  const index=Object.keys(finishes).indexOf(housing);
  const count=[0,8,6,4,10,7,5,12,24,3,16,8][index];
  for(let j=0;j<count;j++){
   ctx.save();ctx.rotate(j*TAU/count);
   const bevel=index===1||index===8?'#ffe19a':'#c3f5ff';
   const inlay=grad(ctx.createLinearGradient(-9,-78,9,-67),p[0],p[3],p[5],p[2],p[0]);
   if(index===11){
    const metal=grad(ctx.createLinearGradient(-30,-84,32,-78),...gold);
    poly(ctx,[[-25,-72],[-20,-86],[0,-99],[20,-86],[25,-72],[0,-80]],metal,p[4]);
    poly(ctx,[[-12,-80],[0,-94],[12,-80],[0,-68]],inlay,p[5]);
    poly(ctx,[[-6,-80],[0,-89],[6,-80],[0,-73]],p[0],p[4])
   }else if(index===9){
    const metal=grad(ctx.createLinearGradient(-45,-60,45,-75),...steel);
    ctx.beginPath();ctx.arc(0,0,84,-2.48,-.66);ctx.strokeStyle=metal;ctx.lineWidth=9;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,83,-2.42,-.72);ctx.strokeStyle=p[4];ctx.lineWidth=1.6;ctx.stroke();
    poly(ctx,[[-13,-89],[0,-101],[13,-89],[0,-75]],metal,bevel);
    poly(ctx,[[-6,-89],[0,-95],[6,-89],[0,-81]],inlay,p[4])
   }else if(index===10){
    poly(ctx,[[-13,-66],[-21,-87],[0,-86],[9,-67]],inlay,bevel);
    poly(ctx,[[-9,-70],[-16,-83],[-4,-82],[1,-71]],p[0],p[2]);
    poly(ctx,[[-5,-67],[5,-67],[13,-81]],'#97a7c3',p[5])
   }else if(index===1){
    poly(ctx,[[-13,-61],[-10,-77],[12,-93],[3,-72],[11,-63],[0,-54]],inlay,bevel,1);
    poly(ctx,[[-10,-73],[9,-89],[-1,-69],[-6,-61]],p[1],p[3]);
   }else if(index===2){
    for(const side of [-1,1]){
     ctx.save();ctx.scale(side,1);
     poly(ctx,[[0,-59],[4,-78],[28,-90],[19,-72]],inlay,bevel,1.2);
     poly(ctx,[[0,-59],[8,-75],[24,-87]],p[1]);ctx.restore()
    }
   }else if(index===3){
    poly(ctx,[[-44,-61],[-31,-76],[31,-76],[44,-61],[25,-67],[-25,-67]],inlay,p[4],1.4);
    poly(ctx,[[0,-98],[14,-74],[0,-57],[-14,-74]],p[0],bevel,1.6);
    poly(ctx,[[0,-91],[8,-74],[0,-64],[-8,-74]],inlay,p[3])
   }else if(index===4){
    poly(ctx,[[0,-94],[13,-78],[11,-65],[0,-57],[-11,-65],[-13,-78]],inlay,bevel,1);
    poly(ctx,[[0,-89],[0,-59],[-8,-72]],p[1],p[4])
   }else if(index===5){
    poly(ctx,[[-16,-58],[-24,-76],[-4,-68],[11,-102],[15,-75],[0,-55]],inlay,p[3],1.3);
    poly(ctx,[[-13,-63],[6,-85],[0,-64]],p[0],p[4])
   }else if(index===6){
    for(const y of [-66,-81])poly(ctx,[[-29,y+9],[0,y-7],[29,y+9],[0,y]],inlay,p[4])
   }else if(index===7){
    poly(ctx,[[-9,-61],[-10,-81],[9,-92],[4,-77],[10,-62]],inlay,p[4])
   }else{
    poly(ctx,[[-7,-66],[0,j%3?-81:-100],[7,-66],[0,-58]],inlay,bevel,1);
    if(!(j%3))poly(ctx,[[0,-90],[4,-68],[0,-62]],p[1])
   }
   ctx.restore()
  }
  ctx.restore()
 }
 function grad(g,...stops){
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
 }
 function poly(ctx,v,fill,stroke,width=.65){
  ctx.beginPath();ctx.moveTo(...v[0]);
  for(let i=1;i<v.length;i++)ctx.lineTo(...v[i]);
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
 }
 function light(ctx,x,y,r,col,a=1,aspect=1){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(x,y);ctx.scale(1,aspect);
  ctx.globalAlpha*=a;ctx.fillStyle=grad(ctx.createRadialGradient(0,0,0,0,0,r),col,col+'59',col+'12',col+'00');
  ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
 }
 const steel=['#071126','#2a3550','#90abc2','#edf9ff','#374867','#0b1026','#50668a','#10162d','#92b1ce','#28364c','#050815'];
 const gold=['#442520','#d09656','#ffefba','#a56941','#51261e','#ffe7ab','#b17545','#fff1ce','#684125'];
 // Lathed stepped socket, metal knurling, inset light pipes and engraved
 // astrolabe. Its stationary surfaces are rasterized only on resize.
 function mount(ctx,p,front,housing){
  const metal=(w,trim=false)=>grad(ctx.createLinearGradient(-w,-5,w,9),...(trim?gold:steel));
  const ellipse=(r,y,h,fill,stroke,lw=1)=>{
   ctx.beginPath();ctx.ellipse(0,y,r,h,0,0,TAU);
   if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}
  };
  const arc=(r,y,q,a,b,color,w)=>{
   ctx.beginPath();ctx.ellipse(0,y,r,q*r,0,a,b);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
  };
  if(!front){
   ellipse(103,66,36,grad(ctx.createRadialGradient(0,65,25,0,65,97),'#01000cef','#01000aaa','#01000b00'));
   light(ctx,0,63,103,p[2],.83,.34);light(ctx,0,4,106,p[2],.34);
   for(let i=0;i<60;i++)arc(81,58,.335,i*TAU/60,(i+.52)*TAU/60,i%5?p[3]+'ad':p[4],i%5?1:2.8);
   for(let i=0;i<8;i++)arc(87,58,.34,i*PI/4+.05,(i+1)*PI/4-.05,p[3]+'6f',.7);
   for(const [r,y,h,c] of [[69,60,23,'#04071b'],[69,57,23,metal(69)],[68,54,23,'#070d22'],[66,52,23,p[3]],[67,50,23,'#07132a'],[66,48,22,metal(66)],[64,44,22,'#12172e'],[61,43,20,metal(61,true)],[58,43,19,'#050e24'],[49,43,16,metal(49)],[46,43,15,'#080a25'],[37,43,12,p[2]],[34,43,11,p[4]],[31,43,10,'#172868']])ellipse(r,y,h,c);
   for(let i=0;i<32;i++){
    const a=TAU*i/32;
    arc(54,43,.33,a,a+.14,i%4===0?p[4]:'#43516a',i%4===0?2:1.2);
    if(i<16)arc(66,49,.34,a,a+.15,'#00091aba',3.4)
   }
   for(let i=0;i<6;i++){
    const a=i*PI/3+.06,b=(i+1)*PI/3-.06;
    arc(63,-5,1,a,b,'#06091d',6);arc(63,-5,1,a,b,metal(65,true),3.6);
    arc(59,-5,1,a+.03,b-.03,p[3],1.2);
    arc(68,-5,1,a+.05,b-.05,'#becdec77',.65)
   }
   for(let i=0;i<84;i++){
    const a=i*TAU/84;
    arc(66,-5,1,a,a+.012,i%7===0?'#ffedc8':p[4]+'88',i%7===0?5:1.5)
   }
   filigree(ctx,p,housing);
   light(ctx,0,44,59,p[3],.9,.35);
   return
  }
  for(const s of [-1,1]){
   ctx.save();ctx.scale(s,1);
   if(['ion','rift','echo','abyss'].includes(housing)){
    for(let j=0;j<3;j++){
     ctx.save();ctx.translate(45-j*11,56+j*8);ctx.rotate(-.22+j*.29);
     poly(ctx,[[1,-42],[15,-58],[20,-20],[9,3],[-6,4]],metal(25),'#91aacf');
     poly(ctx,[[2,-38],[11,-47],[11,-20],[0,-4]],'#061027',p[4]);
     poly(ctx,[[5,-29],[9,-37],[9,-20],[2,-10]],p[3],p[4]);
     ctx.restore()
    }
    ctx.restore();continue
   }
   if(['nova','ruin','ember'].includes(housing)){
    poly(ctx,[[20,73],[40,39],[57,18],[74,-24],[83,34],[52,70]],metal(84),'#8999b0');
    poly(ctx,[[29,68],[63,32],[72,1],[72,40],[50,64]],grad(ctx.createLinearGradient(52,0,62,62),p[1],p[3],p[0],p[1]),p[4]);
    poly(ctx,[[30,70],[64,44],[48,64]],p[3],p[5]);
    ctx.restore();continue
   }
   // Gilt ridges, dark interior and a polished outer bevel on each claw.
   for(const [x,y,f,t] of [[57,43,.88,.06],[34,70,.66,-.24]]){
    ctx.save();ctx.translate(x,y);ctx.rotate(t);ctx.scale(f,f);
    const a=[8,-86],b=[21,-43],c=[11,3],d=[-14,9],e=[0,-35],m=[10,-39];
    poly(ctx,[a,b,c,d,e],'#040717','#060d21',4);
    poly(ctx,[a,b,m],grad(ctx.createLinearGradient(8,-85,9,-40),'#fffbea','#9e865e','#342830','#d69b61'),'#ffe7b4');
    poly(ctx,[a,m,d,e],grad(ctx.createLinearGradient(0,-85,2,6),'#ccdbee','#456083','#101b38','#040923','#516488'),'#788eae');
    poly(ctx,[b,c,d,m],grad(ctx.createLinearGradient(6,-45,10,4),'#a3b7cf','#283550','#0a0c18','#6c4760','#f2d398'),'#aa8868');
    poly(ctx,[[7,-65],[6,-37],[-10,1],[1,-36]],p[3],p[4],1);
    poly(ctx,[[17,-37],[12,-14],[4,-6],[10,-29]],'#080c1e','#a1b2d0');
    light(ctx,4,-34,14,p[3],.51);ctx.restore()
   }
   ctx.restore()
  }
  poly(ctx,[[-19,63],[0,67],[19,63],[12,78],[0,86],[-12,78]],metal(20,true),'#080a20',1.5);
  poly(ctx,[[-13,65],[0,68],[13,65],[0,83]],'#090b21','#e2c59d');
  poly(ctx,[[0,66],[5,72],[0,80],[-5,72]],p[3],p[5]);
  light(ctx,0,73,17,p[3],.68)
 }
 // Only bake the housing when its finish, source or display resolution changes.
 // The moving glass and its damage geometry remain independent of the metal.
 const alloys={gold:[1,.82,.48],silver:[.86,.95,1],copper:[1,.51,.29],obsidian:[.41,.49,.66]};
 const frames={relay:0,void:2,ion:3,nova:1,ember:1,aurora:1,rift:3,lotus:0,ruin:2,echo:2,abyss:4,corona:3,penumbra:0};
 const images=[],waiting=new Set();
 if(typeof Image!=='undefined'){
  const base=new URL('atelier/',document.currentScript.src);
  for(const name of ['cradle','frames']){
   const img=new Image();images.push(img);
   img.onload=()=>{
    for(const s of waiting){
     if(s.canvas.isConnected&&s.canvas.width===s.back.width&&s.canvas._mount===s){
      buildMount(s,s.canvas.width);draw(s,s.paintedAt||0)
     }
    }
    if(images.every(a=>a.complete))waiting.clear()
   };
   img.src=new URL(name+'.webp',base)
  }
 }
 function jewelMount(ctx,p,housing,alloy){
  const frame=frames[housing]||0,source=images[+!!frame];
  const w=ctx.canvas.width;
  ctx.imageSmoothingQuality='high';
  if(frame){
   const i=frame-1;
   ctx.drawImage(source,(i%2)*627,Math.floor(i/2)*627,627,596,-100,-94,200,190)
  }else ctx.drawImage(source,-94,-94,188,190);
  const pixels=ctx.getImageData(0,0,w,w),data=pixels.data;
  const tint=[1,3,5].map(i=>parseInt(p[3].slice(i,i+2),16)/255);
  const metal=alloys[alloy]||alloys.gold;
  for(let i=0;i<data.length;i+=4){
   if(!data[i+3])continue;
   const r=data[i],g=data[i+1],b=data[i+2];
   if(b>r+18&&g>r+12){
    const minLight=r*.9,power=max(g,b)-minLight;
    for(let k=0;k<3;k++)data[i+k]=minLight+power*tint[k]
   }else if(alloy!=='gold'){
    const intensity=.43*r+.42*g+.15*b,white=max(0,(intensity-180)/75)**2;
    const ratio=clamp((r-b)/35+.32);
    for(let k=0;k<3;k++)data[i+k]=mix(data[i+k],intensity*mix(metal[k]*1.15,1.08,white),ratio)
   }
  }
  ctx.putImageData(pixels,0,0);
  light(ctx,0,61,54,p[3],.95,.19);light(ctx,0,61,28,'#ffffff',.85,.1);
  for(const side of [-1,1]){
   light(ctx,side*64,-15,15,p[3],.48,1.6);light(ctx,side*60,68,9,p[4],.8,.34)
  }
 }
 // Fine veins, foils and etched circuits refract beneath the three-dimensional
 // surface. Bake the etch plate once. Clip it to the projected unbroken facets.
 let plate;
 function refraction(ctx,visible,angle,t,d){
  if(!ctx.canvas||ctx.canvas.width<215||d>.88)return;
  if(!plate){
   plate=document.createElement('canvas');plate.width=600;plate.height=720;
   const g=plate.getContext('2d');
   let seed=230;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
   for(let i=0;i<290;i++){
    let x=rand()*600,y=rand()*720;
    g.beginPath();g.moveTo(x,y);
    g.strokeStyle=i%3?'#e4ffffa0':'#beeeff68';g.lineWidth=.6+rand()*1.7;
    for(let n=0;n<5;n++){
     const step=rand()*36;
     x+=n%2?(rand()>.5?step:-step):0;
     y+=n%2?step*(i%2?.7:0):step;g.lineTo(x,y)
    }
    g.stroke();if(i%3===0){g.fillStyle='#ffffffca';g.fillRect(x-2,y-2,4,4)}
   }
   for(let i=0;i<500;i++){
    const x=rand()*600,y=rand()*720;
    g.fillStyle=i%5?'#ddffff45':'#fcffff8a';
    g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*9,y-18-rand()*43);g.lineTo(x+rand()*9,y-8);g.fill()
   }
  }
  ctx.save();ctx.beginPath();
  for(const f of visible){
   if(f.cut||f.strength>.2)continue;
   ctx.moveTo(...f.v[0]);for(let j=1;j<f.v.length;j++)ctx.lineTo(...f.v[j]);ctx.closePath()
  }
  ctx.clip();ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.65*(1-d);
  ctx.drawImage(plate,-57+12*sin(angle),-65,114,130);
  ctx.globalAlpha=.38*(1-d);
  ctx.scale(-.75,1);ctx.drawImage(plate,-86+21*cos(angle),-82+9*sin(t),172,164);
  ctx.restore()
 }
 function glass(ctx,p,d,t,burst,death,breakup,shape='relay',yaw=0){
  const {solid,chunks,tip:top}=model(shape);
  const angle=t*.36+.35+yaw,tilt=.14+.045*sin(t),roll=.054*sin(t*1.31);
  const rotate=v=>turn(v,angle,tilt,roll);
  const view=[0,0,490],hot=d>.64?'#ff802d':p[3];
  const visible=[];
  function face(f,n,v,strength){
   if(dot(n,sub(view,v[0]))<=0)return;
   visible.push({v:v.map(project),n,id:f.id,cut:f.cut,depth:mean(v)[2],strength})
  }
  if(!d&&!burst&&!death&&!breakup){
   for(const f of solid)face(f,rotate(f.n),f.v.map(rotate),0)
  }else for(const chunk of chunks){
   const m=breakup?breakup(chunk):pose(chunk,d,t,burst,death);
   if(m.size<.01)continue;
   for(const f of chunk.faces){
    if(f.cut&&d<.015&&!burst&&!breakup)continue;
    face(f,rotate(m.rotate(f.n)),f.v.map(v=>rotate(m.point(v))),m.loose)
   }
  }
  // Paint back to front. All fragments are convex, with flat optical normals.
  visible.sort((a,b)=>a.depth-b.depth);
  const shine=clamp(1-death*1.5);
  light(ctx,0,0,64,hot,shine*.97,1.3);
  light(ctx,0,1,20,'#fff4cd',shine*(.6+d),2);
  for(const f of visible){
   const {v,n:[x,y,z],cut,id,strength}=f;
   const refl=sin(6*x+3*y+1.2*cos(t*.75)),fresnel=(1-z)**2;
   const band=clamp(.34+refl*.31-y*.36+fresnel*.37);
   let color,edge;
   if(cut){
    const g=ctx.createLinearGradient(...v[0],...v[Math.floor(v.length/2)]);
    color=grad(g,hot,p[1],p[0],p[2]);edge=strength>.4?hot:p[1]
   }else{
    const g=ctx.createLinearGradient(0,-62,x*30,52);
    color=grad(g,p[5],band>.64?p[4]:p[2],p[band>.76?4:band>.4?2:1],p[band>.56?3:0],p[band>.58?4:2],p[1],p[4]);
    edge=p[4]+'bb';
   }
   poly(ctx,v,color,cut?edge:color,1.04);
   if(!cut){
    // Reflection of a narrow light strip moving over each polished facet.
    const r=cos(x*5.2-y*3+t*.52),k=sin(id*8.1)*4;
    const gl=ctx.createLinearGradient(-27,-42,28,39);
    const u=.5+.31*r+k*.008;
    gl.addColorStop(0,'#ffffff00');gl.addColorStop(u-.11,'#ffffff00');gl.addColorStop(u,'#f5ffff99');gl.addColorStop(u+.024,'#dcffff28');gl.addColorStop(1,'#fffffe00');
    poly(ctx,v,gl);
    if(d===0||strength>.07||death)poly(ctx,v,null,edge,.77);
    if(r>.93)poly(ctx,v,'#ddffff'+Math.round(900*(r-.93)).toString(16).padStart(2,'0'))
   }
  }
  if(d>0&&d<.74){
   const seam=clamp(1-d*1.35);
   for(const f of solid){
    const q=f.v.map(rotate),n=rotate(f.n);
    if(dot(n,sub(view,q[0]))>0){
     ctx.globalAlpha=seam;poly(ctx,q.map(project),null,p[4],.65);ctx.globalAlpha=1
    }
   }
  }
  if(!breakup)refraction(ctx,visible,angle,t,d);
  const energy=shine*(.73+.15*sin(t*3));
  light(ctx,0,-1,36,p[3],energy,1.46);
  light(ctx,0,0,17,d>.63?'#ff9a4f':p[4],energy,1.7);
  light(ctx,0,0,6,'#ffffff',energy,3.4);
  light(ctx,0,-5,2.1,p[5],energy,26);
  light(ctx,0,0,49,p[5],energy*.8,.017);
  light(ctx,0,0,42,p[4],energy,.055);
  if(d>.38){
   light(ctx,0,0,27,hot,shine*clamp((d-.38)*1.6),1.3)
  }
  const tip=project(rotate([0,top,0]));
  light(ctx,...tip,19,p[3],shine);light(ctx,...tip,13,'#fffafa',energy,.09);
  light(ctx,...tip,6,'#ffffff',energy,1.6)
 }
 function sparks(ctx,p,progress,heal,dead){
  const col=heal?'#78ffac':p[4],k=dead?43:21;
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-progress;
  for(let j=0;j<k;j++){
   const a=j*2.39996,r=30+(54+35*sin(7*j))*(heal?1-progress:1-(1-progress)**3);
   ctx.save();ctx.translate(cos(a)*r,sin(a)*r+(!heal?45*progress*progress:0));ctx.rotate(a);
   if(j%3){
    ctx.fillStyle=j%2?col:'#fff';ctx.fillRect(0,0,3+14*(1-progress),.5+j%4*.42)
   }else{
    ctx.rotate(progress*(j%5+3));poly(ctx,[[0,-3],[11,0],[-5,4]],p[2],col,1)
   }
   ctx.restore()
  }
  const radius=18+(heal?1-progress:progress)*89;
  ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.lineWidth=2.2*(1-progress);ctx.strokeStyle=col;ctx.stroke();
  light(ctx,0,0,113,col,(1-progress)**3*1.5);ctx.restore()
 }
 function layer(size,p,front,housing,alloy='gold'){
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d');ctx.scale(size/240,size/240);ctx.translate(120,120);
  const img=images[+!!frames[housing]];
  if(img?.naturalWidth){
   if(front)jewelMount(ctx,p,housing,alloy);
   else{
    light(ctx,0,1,104,p[2],.54);
    if(housing!=='relay'&&housing!=='void')filigree(ctx,p,housing);
    light(ctx,0,66,112,p[2],.72,.28)
   }
  }else mount(ctx,p,front,housing);
  return c
 }
 function design(look,side=0){
  const fallback=side?'void':'relay';
  const valid=id=>Object.hasOwn(finishes,id)||id==='void'?id:fallback;
  const part=k=>valid(typeof look==='object'?look?.[k]:look);
  const energy=part('energy');
  return {alloy:Object.hasOwn(alloys,look?.alloy)?look.alloy:'gold',p:finishes[energy]||colors[1],housing:part('housing'),crystal:part('crystal'),
   particles:part('particles'),style:part('shatter'),sound:part('sound')}
 }
 function buildMount(s,size){
  s.back=layer(size,s.p,false,s.housing);s.front=layer(size,s.p,true,s.housing,s.alloy);
  if(images.length&&!images[+!!frames[s.housing]].complete){
   waiting.delete(s.canvas._mount);s.canvas._mount=s;waiting.add(s)
  }
 }
 const damage=(hp,total=30)=>1-clamp(hp/(total||30));
 function flux(ctx,p,t,d){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<3;j++){
   const a=t*(.7+j*.14)+j*2.15;
   ctx.beginPath();ctx.ellipse(0,45,88+j*6,17+j*2,0,a,a+2.1);
   ctx.strokeStyle=p[3]+'a1';ctx.lineWidth=.45+j*.13;ctx.stroke();
   light(ctx,(88+j*6)*cos(a),45+(17+j*2)*sin(a),5,p[4],1);
   for(let i=0;i<7;i++){
    const u=a+i*.26;
    ctx.fillStyle=p[4];ctx.fillRect((88+j*6)*cos(u),45+(17+j*2)*sin(u),.66,.66)
   }
  }
  if(d<.75)for(let j=0;j<4;j++){
   const x=(j%2?1:-1)*(42+9*sin(j*11+t)),y=-17+33*cos(j*8+t*.72);
   ctx.beginPath();ctx.moveTo(x,y);
   for(let i=1;i<=12;i++){
    const k=i/12,noise=sin(i*157+j*19+Math.floor(t*9));
    ctx.lineTo(mix(x,x*1.45,k)+noise*3,y+12*k+3*cos(i*91+k+t))
   }
   ctx.lineWidth=.46;ctx.strokeStyle=p[4]+'b9';ctx.stroke()
  }
  ctx.restore()
 }
 const states=[];
 let raf=0,enabled=true,last=-100;
 function draw(s,now){
  s.paintedAt=now;
  const {ctx,canvas,p,hit,from,to,side}=s;
  const time=enabled?now*.001:0,t=time+side*2.17,heal=to<from;
  const h=enabled?clamp((now-hit)/(to===1?900:heal?760:640)):1;
  const death=to===1?smooth((h-.14)/.82):0;
  const d=mix(from,to,smooth(h*1.6)),burst=heal?0:(1-h)**4;
  const dim=1-death*.66,alive=to<1||h<1;
  const size=canvas.width;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
  ctx.save();ctx.translate(size/2,size/2);ctx.scale(size/240,size/240);
  ctx.translate(sin(h*39)*burst*6,cos(h*47)*burst*4);
  ctx.globalAlpha=dim;ctx.drawImage(s.back,-120,-120,240,240);ctx.globalAlpha=1;
  if(alive){
   const critical=smooth((d-.62)*3);
   light(ctx,0,1,99,p[3],.18+.05*sin(2*t));
   if(critical)light(ctx,0,40,79,'#ff4623',critical*(.53+.3*cos(7*t)),.56);
   // The luminous inner ring drains clockwise with HP. Damage exposes
   // electrical filaments between the unstable center and the loose cells.
   ctx.beginPath();ctx.arc(0,-5,56,-PI/2,-PI/2+(1-d)*TAU);
   ctx.strokeStyle=p[4]+'b8';ctx.lineWidth=1.25;ctx.stroke();
   if(d>.24){
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let k=0;k<6;k++){
     const intensity=clamp((d-.24)*2)*(.52+.46*sin(t*5+k*13));
     const a=k*TAU/6-t*.36,reach=31+d*24;
     ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);
     for(let j=1;j<10;j++)ctx.lineTo(reach*j/10,5*sin(j*51+k*18+Math.floor(t*12)));
     ctx.lineTo(reach,0);ctx.globalAlpha=intensity;ctx.strokeStyle=p[3]+'66';ctx.lineWidth=3;ctx.stroke();
     ctx.lineWidth=.92;ctx.strokeStyle=critical>.65?'#ffb76d':p[4];ctx.stroke();ctx.restore()
    }
    ctx.restore()
   }
   particles(ctx,s.particles,p,t);
   ctx.save();ctx.translate(0,-9+sin(2*t)*2.6);ctx.scale(1.13,1.11);glass(ctx,p,d,t,burst,death,null,s.crystal,s.yaw);ctx.restore();
   if(critical)light(ctx,0,70,44,'#ff590f',critical*(.6+.36*cos(7*t)),.24)
  }
  ctx.globalAlpha=.56+.44*dim;ctx.drawImage(s.front,-120,-120,240,240);ctx.globalAlpha=1;
  if(alive)flux(ctx,p,t,d);
  if(h<1)sparks(ctx,p,h,heal,to===1);
  ctx.restore();s.still=!alive
 }
 function particles(ctx,id,p,t){
  ctx.save();ctx.globalCompositeOperation='lighter';
  const time=t;
  for(let j=0;j<23;j++){
    const u=(time*(.15+.035*(j%4))+.618*j)%1,x=sin(44*j+t*.6)*52;
    ctx.fillStyle=j%4?p[4]:'#ffcb74';ctx.globalAlpha=sin(u*PI)**2;
    const a=u*TAU+j*2.4,r=68+14*sin(j*39+t);
    const y=53-136*u,xx=cos(a)*r,yy=sin(a)*r;
    ctx.strokeStyle=p[4];ctx.lineWidth=.95;
    switch(id){
     case 'ion':ctx.beginPath();ctx.ellipse(xx,yy*.47+sin(t+j)*18,2,2,0,0,TAU);ctx.fill();break;
     case 'nova':ctx.fillRect(xx-4,yy,8,.9);ctx.fillRect(xx,yy-4,.9,8);break;
     case 'ember':ctx.fillStyle=j%2?p[3]:'#ffaa45';ctx.fillRect(x,y,1.5,4+6*u);break;
     case 'aurora':light(ctx,xx,yy,7,p[4],.95);break;
     case 'rift':ctx.fillRect(xx,yy,11,1.4);ctx.fillRect(xx+6,yy+3,6,1);break;
     case 'lotus':ctx.beginPath();ctx.ellipse(xx,yy,1.7,4,a,0,TAU);ctx.fill();break;
     case 'corona':ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx*1.18,yy*1.18);ctx.stroke();break;
     case 'ruin':poly(ctx,[[xx-2,yy],[xx+6,yy-8],[xx+1,yy+3]],p[3],p[4]);break;
     case 'echo':ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4,y+4);ctx.lineTo(x+8,y);ctx.stroke();break;
     case 'penumbra':ctx.beginPath();ctx.arc(0,-6,77+9*sin(j),a,a+.12);ctx.lineWidth=1.7;ctx.stroke();break;
     case 'abyss':ctx.beginPath();ctx.arc(x,y,1.2+3*u,0,TAU);ctx.stroke();break;
     default:ctx.fillRect(x,y,1.2,1.6+(j%4===0?3:0))
    }
  }
  ctx.restore()
 }
 function resize(){
  for(const s of states){
   const size=max(246,min(720,Math.round(s.canvas.clientWidth*max(2,devicePixelRatio))));
   if(size===s.canvas.width&&s.back)continue;
   s.canvas.width=s.canvas.height=size;
   buildMount(s,size);
   draw(s,performance.now())
  }
 }
 function tick(now){
  raf=0;
  if(!enabled||document.hidden)return;
  const active=states.some(s=>now-s.hit<920);
  if(document.body?.classList.contains('showing-verdict')||document.body?.classList.contains('core-breaking')||document.body?.classList.contains('core-browsing')||document.body?.classList.contains('summoning')||document.getElementById('movie')?.hidden===false){raf=requestAnimationFrame(tick);return}
  if(now-last>(active?12:30)){
   last=now;
   for(const s of states)if(!s.still)draw(s,now)
  }
  if(active||states.some(s=>s.to!==1))raf=requestAnimationFrame(tick)
 }
 function run(){if(enabled&&!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 function update(sides,id,motion,sound,finish){
  const now=performance.now(),init=!states.length;
  enabled=!!motion;
  sides.forEach(({core,maxCore=30},side)=>{
   const el=document.getElementById('reactor'+side),canvas=el.querySelector('canvas');
   const skin=Array.isArray(finish)?finish[side]:side?null:finish;
   const spec=design(skin,side);
   const s=states[side]??={side,el,canvas,ctx:canvas.getContext('2d')};
   const changed=s.p!==spec.p||s.housing!==spec.housing||s.alloy!==spec.alloy;
   Object.assign(s,spec);
   if(changed&&s.back)buildMount(s,canvas.width);
   const to=damage(core,maxCore),fresh=s.id!==id;
   if(fresh||!enabled||s.to!==to){
    s.from=fresh||!enabled?to:s.to;
    s.hit=fresh||!enabled?-Infinity:now;
    if(!fresh&&s.to!==to)sound(side,to-s.to,to===1);
    s.id=id;s.to=to
   }
   el.setAttribute('aria-label',(side?'Enemy':'Your')+' Core, '+max(0,core)+' of '+maxCore+' HP');
   if(s.back&&(fresh||changed||s.hit===now||!enabled))draw(s,now)
  });
  if(init){
   resize();window.addEventListener('resize',resize);
   if(window.ResizeObserver){const observer=new ResizeObserver(resize);states.forEach(s=>observer.observe(s.el))}
   document.addEventListener('visibilitychange',()=>{states.forEach(s=>draw(s,performance.now()));run()})
  }
  run()
 }
 function sample(canvas,id,size=224){
  canvas.width=canvas.height=size;
  const s={...design(id),side:0,ctx:canvas.getContext('2d'),canvas,from:0,to:0,hit:-Infinity,yaw:0};
  buildMount(s,size);
  return {
   paint(now,d=0,yaw=0){s.yaw=yaw;s.from=s.to=d;draw(s,now)},
   lens:now=>capture(s,now)
  }
 }
 function preview(canvas,id,animate=false){
  const view=sample(canvas,id,animate?520:224);
  view.paint(0);
  if(!animate)return;
  let last=0;
  function paint(now){
   if(!canvas.isConnected||canvas.closest('.hidden'))return;
   if(now-last>45){
    const r=canvas.getBoundingClientRect();
    if(r.bottom>0&&r.top<innerHeight&&!document.querySelector('#foundry[open]'))view.paint(now);
    last=now
   }
   requestAnimationFrame(paint)
  }
  requestAnimationFrame(paint)
 }
 // Capture the actual last visible HP and rotation before the engine updates the
 // socket. Each cell keeps its existing position and spin until the impact.
 function closeup(side,now){
  return capture(states[side],now)
 }
 function capture({p,side,housing,alloy,crystal,style,sound,to:d,yaw},now){
  const clock=now*.001+side*2.17;
  const back=layer(760,p,false,housing),front=layer(760,p,true,housing,alloy);
  return {
   p,style,sound,
   mount(ctx,near){ctx.drawImage(near?front:back,-120,-120,240,240)},
   pieces(ctx,seconds,spread,pull,twist){
    const t=clock+seconds*.18,turns=spread*.38+pull*twist;
    const breakup=chunk=>{
     const {j,c,dir}=chunk,m=pose(chunk,d,t);
     const dist=spread*(38+18*sin(j*7)),k=1-pull;
     const at=scale(turn(add(m.point(c),scale(dir,dist)),turns,.25*spread,turns*.52),k);
     const size=(m.size+(1-m.size)*spread*.24)*k;
     const rotate=v=>turn(m.rotate(v),turns+spread*sin(j*11),spread*cos(j*4),turns*.52);
     return {size,loose:max(m.loose,spread),rotate,point:v=>add(at,scale(rotate(sub(v,c)),size))}
    };
    ctx.save();ctx.translate(0,-9+sin(2*t)*2.6);ctx.scale(1.13,1.11);
    glass(ctx,p,d*(1-spread*.55),t,0,pull,breakup,crystal,yaw);ctx.restore()
   }
  }
 }
 function cutIcon(ctx,look){
  const {crystal,p}=design(look);
  ctx.save();ctx.scale(1.17,1.17);glass(ctx,p,0,0,0,0,null,crystal);ctx.restore()
 }
 function particleIcon(ctx,id,p){
  ctx.save();ctx.scale(.95,.95);ctx.shadowBlur=5;ctx.shadowColor=p[3];
  for(const t of [1,1.12,1.25])particles(ctx,id,p,t);
  ctx.restore()
 }
 return {update,damage,pose,solid,chunks,preview,closeup,sample,design,model,cutIcon,particleIcon}
})();

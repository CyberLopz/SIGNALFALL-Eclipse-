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
   const a=pt(j,31,-9.5),b=pt(j+1,31,-9.5),c=pt(j+.5,31,.5),d=pt(j-.5,31,.5);
   facet(j,[0,-61,0],a,b);facet(8+j,a,b,c);facet(16+j,a,c,d);facet(24+j,d,c,[0,52,0])
  }
  return faces
 }
 // Convex, lathed cuts. Every facet gets its own normal for the glass shader.
 // Layout: sides, width, depth, and [height, radius] steps between the two tips.
 const cuts={
  penumbra:[12,1,1,[[-54,0],[-24,37],[18,37],[52,0]]],
  ion:[6,1,1,[[-58,0],[-38,18],[33,18],[54,0]]],
  nova:[8,1,1,[[-61,0],[-21,31],[0,45],[21,31],[61,0]]],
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
 // Only bake the housing when its finish, source or display resolution changes.
 // The moving glass and its damage geometry remain independent of the metal.
 const alloys={gold:[1,.82,.48],silver:[.86,.95,1],copper:[1,.51,.29],obsidian:[.41,.49,.66]};
 // The stage is 240 units square. All rims fit one concentric 208-unit
 // seat. The free radius varies with the prongs on each housing.
 const rim=104;
 const frames={
  relay:[0,0,55],ion:[0,1,51],nova:[0,2,55],void:[0,3,57],
  aurora:[1,0,46],abyss:[1,1,46],corona:[1,2,46],
  ember:[1,3,46],rift:[1,4,48],lotus:[1,5,48],
  ruin:[1,6,46],echo:[1,7,46],penumbra:[1,8,46]
 };
 function suspension(housing,crystal,t){
  const radius=frames[housing][2];
  const top=model(crystal).tip,bottom=cuts[crystal]?.[3].at(-1)[0]??52;
  const k=(radius-3)/((bottom-top)/2);
  return {radius,k,center:(top+bottom)/2,y:1.55*sin(2*t)}
 }
 function suspend(ctx,housing,crystal,t){
  const {k,y,center}=suspension(housing,crystal,t);
  ctx.translate(0,y);
  if(crystal==='relay')ctx.rotate(PI/2);
  ctx.scale(k,k);ctx.translate(0,-center)
 }
 const images=[],waiting=new Set();
 const sourceFor=housing=>images[frames[housing][0]];
 if(typeof Image!=='undefined'){
  const base=new URL('atelier/',document.currentScript.src);
  for(const name of ['armatures','regalia']){
   const img=new Image();images.push(img);
   img.onload=img.onerror=()=>{
    for(const s of waiting){
     if(sourceFor(s.housing)!==img)continue;
     waiting.delete(s);
     if(img.naturalWidth&&s.canvas.isConnected&&s.canvas.width===s.back.width&&s.canvas._mount===s){
      buildMount(s,s.canvas.width);draw(s,s.paintedAt||0)
     }
    }
   };
   img.src=new URL(name+'.webp',base)
  }
 }
 function jewelMount(ctx,p,housing,alloy){
  const [sheet,i]=frames[housing],source=images[sheet];
  const w=ctx.canvas.width,cols=sheet?3:2,cell=source.naturalWidth/cols;
  const inset=sheet?cell*.036:0;
  ctx.imageSmoothingQuality='high';
  ctx.save();ctx.beginPath();ctx.arc(0,0,rim,0,TAU);ctx.clip();
  if(housing==='nova')ctx.rotate(PI/4);
  ctx.drawImage(source,(i%cols)*cell+inset,Math.floor(i/cols)*cell+inset,
    cell-2*inset,cell-2*inset,-rim,-rim,2*rim,2*rim);
  ctx.restore();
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
  // A circular bevel and contact shadow lock the metal against the board.
  ctx.beginPath();ctx.arc(0,0,rim-.9,0,TAU);
  ctx.strokeStyle=grad(ctx.createLinearGradient(0,-104,0,104),'#fff3cf','#977448','#493520','#ffe2ae','#4b3017');
  ctx.lineWidth=1.65;ctx.stroke();
  const r=frames[housing][2];
  light(ctx,0,0,r+13,p[1],.67);
  // Reflected light and dust in the recess stay behind the cut.
  for(let j=0;j<113;j++){
   const a=j*2.39996,d=r*sqrt((j+.5)/113);
   ctx.fillStyle=p[4]+(j%4?'58':'ad');
   ctx.fillRect(d*cos(a),d*sin(a),j%4 ? .45 : .73,.68)
  }
  for(let j=0;j<8;j++){
   const angle=j*PI/4;
   light(ctx,77*cos(angle),77*sin(angle),10,p[3],.48)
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
  // The Star's pointed waist is sculpted after the convex fracture pass.
  const rotate=v=>turn(v,angle,tilt,roll);
  const point=shape==='nova'?([x,y,z])=>{
   const waist=1-.5*Math.min(1,abs(y)/21);
   return rotate([x*waist,y,z*waist])
  }:rotate;
  const view=[0,0,490],hot=d>.64?'#ff802d':p[3];
  const visible=[];
  function face(f,n,v,strength){
   if(dot(n,sub(view,v[0]))<=0)return;
   visible.push({v:v.map(project),n,id:f.id,cut:f.cut,depth:mean(v)[2],strength})
  }
  if(!d&&!burst&&!death&&!breakup){
   for(const f of solid)face(f,rotate(f.n),f.v.map(point),0)
  }else for(const chunk of chunks){
   const m=breakup?breakup(chunk):pose(chunk,d,t,burst,death);
   if(m.size<.01)continue;
   for(const f of chunk.faces){
    if(f.cut&&d<.015&&!burst&&!breakup)continue;
    face(f,rotate(m.rotate(f.n)),f.v.map(v=>point(m.point(v))),m.loose)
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
    const q=f.v.map(point),n=rotate(f.n);
    if(dot(n,sub(view,q[0]))>0){
     ctx.globalAlpha=seam;poly(ctx,q.map(project),null,p[4],.65);ctx.globalAlpha=1
    }
   }
  }
  if(!breakup)refraction(ctx,visible,angle,t,d);
  if(!breakup&&d>.22&&!death){
   // Illuminate exposed seams in the actual projected cut faces.
   const {beat,red,load}=stress(d,t);
   ctx.save();ctx.globalAlpha=load*(.43+.53*beat);
   for(const face of visible)if(face.cut&&face.strength>.03){
    poly(ctx,face.v,null,'#190d29',2.6);
    poly(ctx,face.v,null,red>.45?'#ffb773':p[5],.87+beat*.42)
   }
   ctx.restore()
  }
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
  if(front){
   if(sourceFor(housing)?.naturalWidth)jewelMount(ctx,p,housing,alloy)
  }else{
   ctx.beginPath();ctx.arc(0,0,rim,0,TAU);
   ctx.fillStyle=grad(ctx.createRadialGradient(0,0,0,0,0,rim),p[0],'#030711','#010109');ctx.fill();
   ctx.strokeStyle='#060408';ctx.lineWidth=2;ctx.stroke();
   light(ctx,0,0,118,p[2],.36)
  }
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
  waiting.delete(s.canvas._mount);
  s.canvas._mount=s;
  const image=sourceFor(s.housing);
  if(image&&!image.complete)waiting.add(s)
 }
 const damage=(hp,total=30)=>1-clamp(hp/(total||30));
 // Use the same normalized thresholds as the HUD and score. A double
 // pulse accelerates near collapse and unwinds when the Core is healed.
 function stress(d,t){
  const load=smooth((d-.25)/.58),red=smooth((d-.62)/.22);
  const phase=t*(.73+.54*red)%1;
  const beat=expPulse(phase,.16)+.57*expPulse(phase,.39);
  return {load,red,beat:load*beat,count:Math.floor(load*6.99)}
 }
 const expPulse=(x,c)=>Math.exp(-(((x-c)*14)**2));
 function leakage(ctx,p,t,d,heal){
  const {load,red,beat,count}=stress(d,t);
  if(!count)return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<count;i++){
   const a=i*2.39996+.17,bend=sin(17*i)*.21;
   const reach=42+28*load+beat*6,hot=red>.5?'#ff8736':p[3];
   ctx.save();ctx.rotate(a);
   // Branches terminate at fixed clips on the inside of the housing.
   ctx.beginPath();ctx.moveTo(13,0);
   for(let j=1;j<=9;j++){
    const u=j/9,x=13+u*(reach-13);
    const y=sin(i*7+j*17)*4+sin(u*PI)*(bend*40+sin(t*9+i+j)*2);
    ctx.lineTo(x,y);
    if(j===5){ctx.lineTo(x+3,y-6);ctx.lineTo(x+12,y-8);ctx.moveTo(x,y)}
   }
   ctx.globalAlpha=.24+.39*load+.32*beat;
   ctx.strokeStyle=hot+'66';ctx.lineWidth=4;ctx.stroke();
   ctx.lineWidth=.85+beat;ctx.strokeStyle=heal?'#adffda':p[5];ctx.stroke();
   light(ctx,reach,0,9+10*beat,hot,.66);
   for(let k=0;k<3;k++){
    const f=(i*.37+k/3+t*(.42+.36*red))%1;
    light(ctx,reach+(heal?-1:1)*f*22,sin(i+f*3)*7,1.5+f*2,hot,sin(PI*f))
   }
   ctx.restore()
  }
  ctx.restore()
 }
 function flux(ctx,p,t,d){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let j=0;j<3;j++){
   const a=t*(.46+j*.12)+j*TAU/3,r=77+j*5;
   ctx.beginPath();ctx.arc(0,0,r,a-.77,a);
   ctx.strokeStyle=p[3]+'86';ctx.lineWidth=.68;ctx.stroke();
   light(ctx,r*cos(a),r*sin(a),6,p[4],.89);
   light(ctx,r*cos(a),r*sin(a),2,p[5],.95)
  }
  for(let j=0;j<8;j++){
   const a=j*TAU/8,r=75+1.2*sin(t+j);
   const strength=.56+.4*sin(t*2-j*.78);
   light(ctx,r*cos(a),r*sin(a),8,d>.75?'#ff4512':p[3],strength);
   light(ctx,r*cos(a),r*sin(a),2.5,p[5],strength)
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

  ctx.globalAlpha=dim;ctx.drawImage(s.back,-120,-120,240,240);ctx.globalAlpha=1;
  // Keep the ring seated even when a hit throws the crystal sideways.
  ctx.globalAlpha=.56+.44*dim;ctx.drawImage(s.front,-120,-120,240,240);ctx.globalAlpha=1;
  if(alive){
   ctx.translate(sin(h*39)*burst*5,cos(h*47)*burst*4);
   const critical=smooth((d-.62)*3);
   light(ctx,0,1,99,p[3],.18+.05*sin(2*t));
   if(critical)light(ctx,0,40,79,'#ff4623',critical*(.53+.3*cos(7*t)),.56);
   // Keep the aperture clear. HP is visible in the fracture and the HUD.
   if(d>.24)leakage(ctx,p,t,d,heal&&h<1);
   if(heal&&h<1){
    ctx.save();ctx.strokeStyle='#a3ffe0';ctx.globalAlpha=sin(h*PI);
    ctx.beginPath();ctx.arc(0,0,76*(1-h)+3,0,TAU);ctx.lineWidth=2;ctx.stroke();ctx.restore()
   }
   particles(ctx,s.particles,p,t);
   ctx.save();suspend(ctx,s.housing,s.crystal,t);glass(ctx,p,d,t,burst,death,null,s.crystal,s.yaw);ctx.restore();
   if(critical)light(ctx,0,70,44,'#ff590f',critical*(.6+.36*cos(7*t)),.24)
  }
  if(alive)flux(ctx,p,t,d);
  if(h<1)sparks(ctx,p,h,heal,to===1);
  ctx.restore();s.still=!alive
 }
 // Particle portraits share their paths and phase with the field inside
 // the socket. All randomness is indexed, independent of battle RNG.
 const brushes=new Map(),amber=['#501512','#ad2109','#ff3808','#ff7932','#ffda91','#fffbea'];
 function brush(p){
  if(brushes.has(p[3]))return brushes.get(p[3]);
  function stamp(size,draw){
   const tile=document.createElement('canvas');tile.width=tile.height=size;
   const g=tile.getContext('2d');g.translate(size/2,size/2);g.scale(size/100,size/100);draw(g);return tile
  }
  const glow=stamp(72,g=>{
   const f=g.createRadialGradient(0,0,0,0,0,50);
   for(const [a,v] of [[0,p[5]],[.06,p[4]],[.14,p[3]+'ce'],[.34,p[2]+'68'],[.62,p[2]+'21'],[1,p[2]+'00']])f.addColorStop(a,v);
   g.fillStyle=f;g.fillRect(-50,-50,100,100)
  });
  const dust=stamp(92,g=>{
   for(let i=0;i<105;i++){
    const r=47*((i*.618)%1)**1.5;
    g.fillStyle=i%5?p[3]:p[5];g.globalAlpha=.2+(i%7)*.105;
    g.fillRect(cos(i*41)*r,sin(i*41)*r,1.2+i%3,1+i%2)
   }
  });
  const glass=stamp(128,g=>{
   const r=g.createRadialGradient(0,0,0,0,0,47);
   for(const [at,tint] of [[0,'#00000000'],[.55,p[2]+'28'],[.84,'#96bdf329'],[.94,p[3]+'bf'],[.98,'#fff4da'],[1,'#00000000']])r.addColorStop(at,tint);
   g.fillStyle=r;g.fillRect(-50,-50,100,100);
   for(const [a,b,col,width] of [[3.8,5,'#b7cffa',5],[4.1,4.65,'white',3],[.9,2,p[3],6],[1.3,1.9,'white',2],[2.5,3.2,p[4],1]]){
    g.lineWidth=width;g.strokeStyle=col;g.beginPath();g.arc(0,0,41,a,b);g.stroke()
   }
   for(const [x,y,w] of [[-18,-29,58],[24,15,49],[-3,36,32],[7,-8,22],[-27,12,15]])g.drawImage(glow,x-w/2,y-w/2,w,w)
  });
  const set={glow,dust,glass};brushes.set(p[3],set);return set
 }
 const runes=[
  [[-25,-21],[25,18],[25,-19],[-25,21],[-25,-21]], [[-30,-10],[0,15],[30,-10]], [[-24,20],[0,-12],[23,19]],
  [[-23,3],[0,-17],[25,4]], [[-25,15],[-25,-8],[0,4],[25,-8],[25,15]], [[-19,-14],[18,10],[-13,16],[14,-17]]
 ];
 function field(g,id,p,t,large){
  const {glow,dust,glass}=brush(p),n=large?1:.36;
  const seed=i=>i*0.61803398875%1,phase=i=>t*(.12+.036*(i%7))+seed(i*71.534);
  function stamp(tile,x,y,w,h=w,a=1){
   g.globalAlpha=clamp(a);g.drawImage(tile,x-w/2,y-h/2,w,h)
  }
  const sun=(x,y,w,a=1)=>stamp(glow,x,y,w,w,a);
  function beam(x,y,u,v,width,a,color=p[3]){
   g.globalAlpha=clamp(a);g.strokeStyle=color;g.lineWidth=width;
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
  // Loose embers pass both behind and in front of the main silhouette.
  for(let i=0;i<(large?95:19);i++){
   const f=phase(i)%1,x=155*sin(i*17.1)+8*cos(i+t),y=224-f*443;
   sun(x,y,3+10*seed(i*33),sin(PI*f)*.68)
  }
  if(id==='ion'||id==='penumbra'){
   const tilt=id==='ion';
   if(tilt)g.rotate(-.615);
   for(let j=0;j<(tilt?5:3);j++){
    const rx=tilt?91+35*j:131+6*cos(t+j),ry=tilt?30+12*j:25;
    const y=tilt?0:(j-1)*86,a=t*(1.19-.14*j)+j*8.65;
    for(let k=0;k<2;k++){
     g.globalAlpha=k?.66:.24;g.lineWidth=k?1.65:9;g.strokeStyle=k?p[3]:p[2];
     g.beginPath();g.ellipse(0,y,rx,ry,0,0,TAU);g.stroke()
    }
    for(let i=0;i<106*n;i++){
     const b=i*2.4+a*.54,x=rx*cos(b),v=y+ry*sin(b);
     stamp(dust,x,v,15+i%24,8+i%19,.84);
     if(i%4===0)sun(x,v,12+5*sin(i+t),.9);
     if(large&&i%2===0)stamp(dust,x+8*cos(13*i),v+8*sin(17*i+t),36,29,.5)
    }
    for(let k=0;k<13;k++){
     const b=a-.043*k;sun(rx*cos(b),y+ry*sin(b),k?23:55,1-k/13)
    }
   }
  }else if(id==='aurora'){
   for(let i=0;i<12;i++){
    const a=t*(.63+.031*i)+i*4.2,rx=61+71*seed(i*7),y=113*sin(i*53+t*.53),ry=35+15*sin(i*71);
    let x=rx*cos(a),v=y+ry*sin(a*2);
    const w=47+72*(.5+.5*cos(i*14+t*2));
    sun(x,v,w,1);sun(x,v,w*.45);
    for(let j=1;j<24*n;j++){
     const b=a-.062*j,u=rx*cos(b),h=y+ry*sin(b*2);
     beam(x,v,u,h,1.7,(1-j/(24*n))*.62);x=u;v=h
    }
   }
  }else if(id==='nova'){
   for(let i=0;i<265*n;i++){
    const f=phase(i)%1,u=2*f-1,x=-30+156*u,y=2-104*u-56*u*u;
    const dx=sin(i*43)*(10+63*seed(i*13)),dy=cos(i*11)*(13+74*seed(i*19)),r=20+61*seed(i*61);
    stamp(dust,x+dx,y+dy,r,r,.72*sin(PI*f));
    stamp(dust,x,y,59,52,.91*sin(PI*f));
    if(i%4===1)sun(x,y,59,.21*sin(PI*f));
    if(i%5===0)sun(x+dx,y+dy,i%15?14:38,sin(PI*f))
   }
  }else if(id==='relay'||id==='rift'){
   const rift=id==='rift';
   if(rift)g.rotate(.32);
   for(let j=0;j<(rift?3:5);j++){
    const offset=rift?(j-1)*65:0,half=rift&&j!==1?160:236;
    let prev;
    for(let i=0;i<=64;i++){
     const y=half*(i/32-1),f=sin(i*PI/64),q=y*.061+t*4+j*13;
     const x=offset+(rift?y*(1-j)*.19+8*sin(q*.35):19*sin(y*.032+t*3)+20*sin(q*.93)+19*sin(q*1.4+j))+
       (rift?3:10)*sin(q*2.2+i*137)+5*sin(i*96+j+t*6);
     if(prev){
      beam(...prev,x,y,rift?9:3,.38*f,p[2]);
      beam(...prev,x,y,(rift?2.8:1.5)*(.45+f),.34+f*.65,p[4])
     }
     if(large||i%3===0){
      stamp(dust,x+36*sin(i*21+q),y,74,75,.85*f);
      sun(x,y,27+40*seed(i*7+j),f*.69);
      if(i%6===0){
       const dx=(15+35*seed(17*i))*sin(7*i+j);
       beam(x,y,x+dx,y-25,1.9,.7*f);beam(x+dx,y-25,x+dx*1.6,y-34,1,.56*f)
      }
     }
     prev=[x,y]
    }
   }
  }else if(id==='ember'){
   for(let j=0;j<4;j++){
    for(let k=0;k<31;k++){
     const u=k/31,y=197-u*410,x=19*sin(18*u-3*t+j)+12*cos(29*u-4*t+j*3)+40*(1-u)**2*sin(27*j);
     stamp(glow,x,y,37-19*u,91-38*u,.35*(1-u))
    }
   }
   for(let i=0;i<179*n;i++){
    const f=(phase(i)+.23*t)%1,y=203-453*f,x=(1-f)**2*95*sin(i*41.34)+16*sin(f*19-t*4+i%3)+9*sin(i*34);
    const w=9+32*(1-f);
    stamp(glow,x,y,w,4*w,.24*(1-f));stamp(dust,x,y,w*2.4,w*2.1,.84*(1-f));
    if(i%2===0)beam(x,y,x+9*cos(i+t),y-19*(1-f),2,(1-f)*.72)
   }
  }else if(id==='corona'||id==='ruin'){
   const shrapnel=id==='ruin';
   for(let i=0;i<166*n;i++){
    const f=(phase(i)+t*.29)%1,a=shrapnel?1.04+1.14*sin(i*19)*seed(i*3)**2:1.51*sin(i*32.22)*(.63+seed(i*3)*.4);
    const r=f*(215+237*seed(i*17)),dx=sin(a),dy=-cos(a);
    const x=(shrapnel?-115:0)+dx*r,y=(shrapnel?81:160)+dy*r,len=shrapnel?25:r;
    beam(x,y,x-len*dx,y-len*dy,4+i%9,.39*(1-f),p[2]);
    beam(x,y,x-len*dx,y-len*dy,1.8,.94*(1-f));
    stamp(dust,x,y,55,54,1-f);sun(x,y,10+seed(i*7)*27,1-f);
    if(shrapnel&&i%8===1){
     g.save();g.translate(x,y);g.rotate(a+f*7);g.globalAlpha=sin(f*PI);
     g.globalCompositeOperation='source-over';
     poly(g,[[-6,4],[0,-23],[8,13]],p[1],p[4]);poly(g,[[0,-23],[8,13],[1,6]],p[3],p[5]);g.restore()
    }
   }
   sun(shrapnel?-115:0,shrapnel?81:160,107)
  }else if(id==='echo'){
   for(let j=0;j<7;j++){
    const y=((j*63.5+t*23)%445)-222,x=20*sin(.012*y+t);
    const path=j===3||j===6?null:runes[j>3?j-1:j];
    for(let k=0;k<48*n;k++){
     const f=k/(48*n),u=f*(path?path.length-1:1),l=Math.floor(u);
     const pt=axis=>mix(path[l][axis],path[l+1][axis],u-l);
     const h=x+(path?pt(0):24*cos(f*TAU)),v=y+(path?pt(1):24*sin(f*TAU));
     sun(h,v,16,.95);stamp(dust,h,v,52,52,.58+.33*sin(j+t*3))
    }
    sun(x,y,23);stamp(dust,x,y,117,112,.74)
   }
  }else if(id==='abyss'||id==='lotus'){
   const bubbles=id==='abyss';
   for(let i=0;i<(bubbles?28:17);i++){
    const f=(seed(i)+t*(.103+.01*(i%4)))%1;
    const x=83*sin(26*i)+28*sin(8*f+i),y=(bubbles?-1:1)*(f-.5)*510;
    const r=bubbles?(i%6===0?63+50*seed(i*11):7+16*seed(i*17)):34+69*seed(i*23);
    if(bubbles){stamp(glass,x,y,r,r);continue}
    g.save();g.translate(x,y);g.rotate(sin(f*9+i)*1.14);g.scale(r/80,r/80*(.63+.67*cos(i*13+f*7)));
    const fill=g.createLinearGradient(-35,-10,32,12);
    [p[3],p[2]+'47',p[3],p[5],p[2]].forEach((v,k)=>fill.addColorStop(k*.25,v));
    g.fillStyle=fill;g.strokeStyle=p[3];g.globalAlpha=.96;g.lineWidth=1.6;
    g.beginPath();g.moveTo(-43,-15);g.bezierCurveTo(-21,-1,-21,16,42,-14);
    g.bezierCurveTo(14,28,-23,30,-43,-15);g.fill();g.stroke();
    sun(5,9,78,.94);stamp(dust,0,4,85,38,.6);g.restore()
   }
  }
  g.restore()
 }
 function particles(ctx,id,p,t){
  ctx.save();ctx.beginPath();ctx.arc(0,0,83,0,TAU);ctx.clip();ctx.scale(.46,.39);
  field(ctx,id,p,t,false);ctx.restore()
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
    ctx.save();suspend(ctx,housing,crystal,t);
    glass(ctx,p,d*(1-spread*.55),t,0,pull,breakup,crystal,yaw);ctx.restore()
   }
  }
 }
 function cutIcon(ctx,look){
  const {crystal,p}=design(look);
  ctx.save();if(crystal==='relay')ctx.rotate(PI/2);ctx.scale(1.17,1.17);glass(ctx,p,0,0,0,0,null,crystal);ctx.restore()
 }
 function particleIcon(ctx,id,t,scale=1){
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,300,500);
  ctx.translate(150,209);field(ctx,id,amber,t,true)
 }
 return {update,damage,stress,suspension,pose,solid,chunks,preview,closeup,sample,design,model,cutIcon,particleIcon}
})();

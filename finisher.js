'use strict';
// All distances on the stage are in the Core renderer's 240-unit local space.
// A single clock drives the lens, shock front, fracture, flight and audio.
const CoreBreak=(()=>{
 const {PI,cos,sin,max,min,hypot}=Math,tau=PI*2;
 const clamp=x=>max(0,min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k;

 const styles={
  void:   {name:'Void',   count:3, spin:-3.4, hz:98, harmonics:[1,.75,.51], voice:'triangle'},
  relay:  {name:'Relay',  count:8, spin:.65,  hz:147,harmonics:[1,1.5,2],  voice:'triangle'},
  ion:    {name:'Ion',count:9,spin:1.85,hz:330,harmonics:[1,1.51,2.01,2.71,3.8],voice:'sine'},
  nova:   {name:'Nova',count:6,spin:-3.1,hz:55,harmonics:[1,.5,1.06,1.51],voice:'triangle'},
  ember:  {name:'Ember',  count:14,spin:1.8,  hz:82, harmonics:[1,1.06,.5],voice:'sawtooth'},
  aurora: {name:'Aurora', count:5, spin:-1.6, hz:220,harmonics:[1,1.25,1.5,2],voice:'sine'},
  rift:   {name:'Rift',   count:4, spin:2.7,  hz:116,harmonics:[1,1.41,.71],voice:'square'},
  lotus:  {name:'Lotus',  count:10,spin:1.05, hz:294,harmonics:[2,1.5,1.25,1],voice:'sine'},
  corona: {name:'Corona', count:24,spin:.32,  hz:196,harmonics:[.5,1,1.5,2,3],voice:'triangle'},
  ruin:   {name:'Ruin',   count:7, spin:-2.2, hz:65,harmonics:[1,.51,1.04,2],voice:'sawtooth'},
  echo:   {name:'Echo',   count:5, spin:2.2,  hz:165,harmonics:[1,1.41,2,3],voice:'triangle'},
  abyss:  {name:'Abyss',  count:12,spin:-1.3, hz:73,harmonics:[.5,1,1.5,2],voice:'sine'},
  penumbra:{name:'Penumbra',count:16,spin:-1.6,hz:110,harmonics:[1,1.25,1.875,2,3.75],voice:'triangle'}
 };
 function glow(c,x,y,r,color,power,aspect=1){
  if(power<=0||r<=0)return;
  c.save();c.translate(x,y);c.scale(1,aspect);c.globalCompositeOperation='lighter';
  c.globalAlpha*=clamp(power);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(.18,color+'a5');g.addColorStop(.48,color+'34');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 function ring(c,r,color,width,aspect=1){
  c.beginPath();c.ellipse(0,0,r,r*aspect,0,0,tau);
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 // The surrounds shed their own geometry. Paths are deterministic so
 // different refresh rates and reduced render resolutions keep the same beat.
 function signature(c,id,p,t,r,energy){
  const {count,spin}=styles[id];
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=clamp(energy);
  c.rotate(spin*t*.27);c.scale(r/100,r/100);
  const fill=c.createLinearGradient(0,30,0,145);
  fill.addColorStop(0,p[1]+'00');fill.addColorStop(.54,p[2]+'35');fill.addColorStop(.8,p[3]+'aa');fill.addColorStop(1,p[4]+'00');
  c.lineJoin='round';c.fillStyle=fill;c.strokeStyle=p[4]+'bf';c.lineWidth=.6;
  for(let j=0;j<count;j++){
   c.rotate(tau/count);c.beginPath();
   switch(id){
    case 'relay':
     c.moveTo(0,27);
     for(let k=1;k<14;k++)c.lineTo(7*sin(71*k+j*47+Math.floor(t*16))*(k/14),27+7*k);
     c.lineTo(7,104);c.lineTo(0,136);c.lineTo(-5,104);break;
    case 'ember':
     c.moveTo(-7,54);c.quadraticCurveTo(-20,109,27,118+22*sin(j*48+t*7));
     c.quadraticCurveTo(5,110,11,75);c.lineTo(0,91);break;
    case 'aurora':
     for(let k=0;k<=5;k++){
      c.moveTo(0,49);c.bezierCurveTo(-88-k*7,105,31,158-k*3,85,42);
     }break;
    case 'rift':
     c.moveTo(-52,67);c.lineTo(-40,93);c.lineTo(40,93);c.lineTo(52,67);
     c.moveTo(0,47);c.lineTo(-18,92);c.lineTo(0,140);c.lineTo(18,92);c.closePath();break;
    case 'lotus':
     c.moveTo(0,26);c.quadraticCurveTo(47,86,0,133);c.quadraticCurveTo(-47,86,0,26);break;
    case 'corona':
     c.moveTo(-5,77);c.lineTo(0,j%3?103:155);c.lineTo(5,77);c.lineTo(0,57);c.closePath();break;
    case 'ion':
     c.moveTo(-3,44);c.lineTo(-14,112);c.lineTo(0,88);c.lineTo(18,142);c.lineTo(7,58);break;
    case 'nova':
     c.moveTo(-9,34);c.bezierCurveTo(-98,114,48,172,96,55);
     c.bezierCurveTo(25,121,-54,109,4,34);break;
    case 'ruin':
     c.moveTo(-19,42);c.lineTo(-24,105);c.lineTo(-8,89);c.lineTo(12,160);c.lineTo(25,72);c.lineTo(4,91);break;
    case 'echo':
     for(let k=0;k<4;k++){
      c.moveTo(-44,41+k*17);c.lineTo(0,74+k*17);c.lineTo(44,41+k*17);
      c.lineTo(0,54+k*17);c.closePath()
     }break;
    case 'abyss':
     c.moveTo(0,28);c.bezierCurveTo(66,64,-39,117,29,142);
     c.bezierCurveTo(-68,111,42,66,0,28);break;
    case 'penumbra':
     c.moveTo(-17,72);c.lineTo(0,j%2?102:146);c.lineTo(17,72);c.lineTo(0,86);c.closePath();
     c.moveTo(-12,63);c.lineTo(0,46);c.lineTo(12,63);c.lineTo(0,78);c.closePath();break;
    case 'void':
     c.moveTo(0,31);c.bezierCurveTo(-164,88,7,215,98,49);c.bezierCurveTo(4,166,-71,81,0,31);break;
   }
   c.fill();c.stroke()
  }
  c.restore()
 }
 function wave(c,p,r,energy){
  c.save();c.globalAlpha=clamp(energy);c.globalCompositeOperation='lighter';
  const g=c.createRadialGradient(0,0,r*.67,0,0,r*1.09);
  for(const [u,v] of [[0,p[2]+'00'],[.6,p[2]+'42'],[.75,p[3]+'bb'],[.79,p[5]],[.82,p[3]+'69'],[1,p[2]+'00']])g.addColorStop(u,v);
  c.fillStyle=g;c.fillRect(-1.1*r,-1.1*r,2.2*r,2.2*r);
  ring(c,r*1.04,p[4],.75);ring(c,r*.87,p[3],.9);ring(c,r*.81,p[4]+'80',.38);
  c.restore()
 }
 // Times in the sound recording are measured from the initial flare.
 // Give the camera a short move out of the actual socket before that cue.
 const lead=.54,hit=lead+.79,duration=lead+15.45;
 function phase(t){
  const age=t-hit;
  const zoom=ease(t/lead),flash=ease((t-.18)/.36);
  const shock=clamp((t-lead)/.64),fade=ease((age-9.9)/4.76);
  // Dolly back at ignition, through the fragments, then out of the cloud.
  const approach=ease(age/3.7),retreat=ease((age-4.25)/6.6);
  const camera=1-.23*ease((t-lead)/.75)+.19*approach-.5*retreat-.12*fade;
  return {zoom,flash,shock,age,fade,camera}
 }
 // Static seeds leave gameplay RNG untouched and trajectories independent of FPS.
 const rand=n=>{const v=sin(n*78.233+16.71)*43758.5453;return v-Math.floor(v)};
 let vapor,haze;
 // Soft light and smoke have no sharp edges. Composite them at a fixed
 // resolution, independently of the device pixel ratio or camera distance.
 function layer(w,h){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el
 }
 function smokeTile(){
  if(vapor)return vapor;
  const size=160,tile=layer(size,size);
  const g=tile.getContext('2d');
  if(!g.createImageData)return null;
  const image=g.createImageData(size,size);
  if(!image)return null;
  function noise(x,y){
   const u=Math.floor(x),v=Math.floor(y),i=u+v*313,a=ease(x-u);
   return mix(mix(rand(i),rand(i+1),a),mix(rand(i+313),rand(i+314),a),ease(y-v))
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const i=4*(y*size+x),r=hypot(x-size/2,y-size/2)*2/size;
   let f=0;
   for(let k=1;k<=32;k*=2)f+=noise((x+31)*k/45,y*k/45)/k;
   image.data.set([145,181,218,255*clamp((f-.77)*1.8)*(1-ease(r))],i)
  }
  g.putImageData(image,0,0);vapor=tile;return tile
 }
 function mist(target,t,age,light){
  const puff=smokeTile();
  if(!puff||light<=.01)return;
  haze??=layer(304,200);
  const c=haze.getContext("2d");
  c.setTransform(.52,0,0,.52,152,100);c.clearRect(-300,-200,600,400);
  c.save();c.globalCompositeOperation='lighter';
  for(let j=0;j<22;j++){
   const a=j*2.4+sin(j*4)*t*.05;
   const r=(26+rand(j)*90)*(1+.26*ease(age/1.83));
   const size=65+rand(j*3)*89+2*max(age,0);
   c.save();c.globalAlpha=light*(.19+.54*rand(j*17));
   c.translate(r*cos(a),r*sin(a)*.74);c.rotate(a+t*cos(83*j)*.14);
   c.drawImage(puff,-size,-size,size*2,size*2);c.restore()
  }
  c.restore();
  target.save();target.globalCompositeOperation='lighter';
  target.drawImage(haze,-292,-192,584,384);target.restore()
 }
 // Rotate the two in-plane axes and the thickness vector of a rigid body.
 function axes(yaw,tilt,roll){
  const a=cos(yaw),b=sin(yaw),d=cos(tilt),e=sin(tilt),f=cos(roll),g=sin(roll);
  return [[a*f-b*e*g,a*g+b*e*f,-b*d],[-d*g,d*f,e],[b*d*f+e*g,b*d*g-e*f,a*d]]
 }
 function panel(c,v,fill,stroke,width=.38){
  c.beginPath();c.moveTo(v[0][0],v[0][1]);
  for(let i=1;i<v.length;i++)c.lineTo(v[i][0],v[i][1]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 // Split each rail just once per Core. Each piece still has its own
 // depth, rotation, edge lighting and motion on every frame.
 const railFaces=new WeakMap();
 function rail(lens,j,lo,hi,mid,half,a){
  let cache=railFaces.get(lens);
  if(!cache){cache=[];railFaces.set(lens,cache)}
  if(cache[j])return cache[j];
  const el=layer(252,468),g=el.getContext('2d');
  g.translate(144,234);g.scale(3,3);g.translate(-mid,0);
  g.beginPath();g.arc(0,0,hi,-half,half);g.arc(0,0,lo,half,-half,true);g.closePath();
  g.clip();g.rotate(-a);lens.mount(g,true);
  return cache[j]=el
 }
 function segment(c,lens,j,spin,age){
  // Four arcs on each of two concentric rails. Clip the live alloy texture
  // to each face and extrude layered sidewalls along the rotated normal.
  const outer=j>=4,lo=outer?82:36,hi=outer?104:82,mid=outer?93:64;
  const a=(j%4+.5)*PI/2;
  const [u,v,n]=axes(spin*(rand(j+3)-.46)*2.9,spin*(rand(j+31)-.5)*2.4,a+spin*(rand(j+9)-.54)*1.63);
  const at=(r,b,z)=>{
   const x=r*cos(b)-mid,y=r*sin(b);
   return [x*u[0]+y*v[0]+z*n[0],x*u[1]+y*v[1]+z*n[1]]
  };
  const half=PI/4-.004,deep=outer?14:10;
  const metal=c.createLinearGradient(-35,-52,28,61);
  ['#161822','#d2ac71','#564537','#171927','#887c6d','#18141a'].forEach((v,i)=>metal.addColorStop(i/5,v));
  function surface(z,back){
   c.save();c.transform(u[0],u[1],v[0],v[1],n[0]*z,n[1]*z);
   if(back)c.globalAlpha*=.65;
   c.drawImage(rail(lens,j,lo,hi,mid,half,a),-48,-78,84,156);
   c.restore()
  }
  for(const r of [lo,hi]){
   const path=(z,reverse)=>Array.from({length:13},(_,k)=>at(r,half*(k/6-1)*(reverse?-1:1),z));
   for(const [z1,z2,col] of [[0,-2,metal],[-2,-deep+2,'#0e101c'],[-deep+2,-deep,metal]]){
    panel(c,[...path(z1,false),...path(z2,true)],col,'#92857d',.29)
   }
   if(r===hi){
    const color=j%3?lens.p[3]:'#ff743b';
    const steps=path(-deep*.53,false).slice(2,11);
    c.beginPath();steps.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));
    for(const [size,col] of [[5,color+'37'],[2.5,color],[.75,'#fff6e2']]){
     c.strokeStyle=col;c.lineWidth=size;c.stroke()
    }
   }
  }
  for(const b of [-half,half]){
   const plate=(l,r,h,d,color,line)=>panel(c,[at(l,b,h),at(r,b,h),at(r,b,d),at(l,b,d)],color,line);
   plate(lo,hi,0,-deep,'#0a0c13','#977951');
   for(let k=0;k<9;k++){
    const r=lo+(hi-lo)*k/9,w=(hi-lo)/9;
    const z=-deep*(.23+.34*rand(33*k+j));
    plate(r,r+w*.94,-1,z,metal,'#17151c');
    plate(r,r+w*.9,z-.48,-deep+.7,k%2?'#30313b':'#0f111c','#655945');
    if(k%3===0)plate(r+.4,r+w*.8,z-.74,z-1.36,lens.p[3])
   }
  }
  surface(n[2]>0?0:-deep,n[2]<0);
  if(age<2)glow(c,...at(hi,half,0),18,'#ff9a60',1-ease(age/2))
 }
 // Each splinter is a rotating two-ended polyhedron. Project its facets,
 // shade the internal planes and pick up reflections along the broken edges.
 function splinter(c,p,j,s,scale){
  const [u,v,n]=axes(j+s*cos(41*j),j*7+s*sin(17*j),s*.85+j*2.4);
  const spin=(x,y,z)=>[0,1,2].map(i=>(u[i]*x+v[i]*y+n[i]*z)*scale);
  const belt=Array.from({length:5},(_,k)=>spin(cos(k*tau/5),.24*sin(k*37+j),.82*sin(k*tau/5)));
  const up=spin(.28,-1.6-rand(j)*.8,0),down=spin(-.12,1.1,0);
  const fill=c.createLinearGradient(-scale,-scale,scale,scale);
  [p[4],p[1],p[2],p[4],p[3],p[0]].forEach((color,i)=>fill.addColorStop(i/5,color));
  const faces=[];
  for(let k=0;k<5;k++){
   const a=belt[k],b=belt[(k+1)%5];
   for(const tip of [up,down]){
    const area=(b[0]-a[0])*(tip[1]-a[1])-(b[1]-a[1])*(tip[0]-a[0]);
    if((tip===up)!==(area>0))continue;
    faces.push([a,b,tip])
   }
  }
  glow(c,0,0,3.6*scale,p[3],.19);
  for(const face of faces){
   const [a,b,d]=face,depth=(a[2]+b[2]+d[2])/scale;
   panel(c,face,fill,p[4]+'93',scale*.025);
   const bevel=a.map((x,i)=>.22*x+.28*b[i]+.50*d[i]);
   panel(c,[a,bevel,b],depth>0?p[1]+'ca':p[4]+'60');
   panel(c,[a,bevel,d],depth>.5?p[0]+'c1':p[5]+'22');
   const light=sin(depth*2.5+j);
   panel(c,face,light>.83?'#efffffaa':light<-.5?p[0]+'ad':p[3]+'3d')
  }
  glow(c,0,0,scale*1.48,p[3],.33);glow(c,...belt[1].slice(0,2),scale*.88,p[5],.41+.4*cos(s+j))
 }
 // Reuse angular samples for the smallest, distant facets. Nearby
 // crystals use full continuous 3D rotation and shading.
 const glints=new WeakMap();
 function glass(c,lens,j,s,size){
  if(size>9.4)return splinter(c,lens.p,j,s,size);
  let cache=glints.get(lens);
  if(!cache){cache=[];glints.set(lens,cache)}
  const step=Math.floor(24*((j*.618+s*.13)%1)),id=step+24*(j%3);
  if(!cache[id]){
   const el=layer(72,72),g=el.getContext('2d');
   g.translate(36,36);splinter(g,lens.p,j%3,3*sin(step*tau/24),11);
   cache[id]=el
  }
  c.rotate(j*2.4+s*.62);
  const r=size*36/11;
  c.drawImage(cache[id],-r,-r,2*r,2*r)
 }
 function debris(c,lens,age,range){
  const first=ease(age/.21),drift=Math.log1p(1.57*age),orbit=ease((age-.66)/6.1)*3.43;
  const roll=.56*ease((age-.37)/4.5)-1.21*ease((age-5)/5.8);
  c.rotate(roll);
  const out=[],joints=[];
  for(let j=0;j<8;j++){
   const outer=j>=4,mid=outer?93:64;
   const a=(j%4+.5)*PI/2+.19*drift*(rand(j+48)-.45)+.55*ease((age-.8)/4.3);
   const r=mid+drift*(outer?26:13)+age*rand(j+45)*5.3;
   const x=r*cos(a),z=drift*(rand(j+7)-.39)*129;
   const depth=z*cos(orbit)+x*sin(orbit),k=390/max(55,390-depth);
   const item={j,x:(x*cos(orbit)-z*sin(orbit))*k,y:r*sin(a)*k,k,depth};
   out.push(item);joints.push(item)
  }
  for(let j=8;j<118;j++){
   const a=j*2.39996+.07*drift*styles[lens.style].spin;
   const r=8+rand(4*j)*18+drift*(12+rand(5*j)*62)+age*2.3;
   const x=r*cos(a),z=drift*(rand(3*j)-.41)*179;
   const depth=z*cos(orbit)+x*sin(orbit);
   if(depth>347)continue;
   const k=390/(390-depth);
   out.push({j,x:(x*cos(orbit)-z*sin(orbit))*k,y:(r*sin(a)+sin(j*43)*11*drift)*k,k,depth})
  }
  out.sort((a,b)=>a.depth-b.depth);
  for(const {j,x,y,k,depth} of out){
   if(hypot(x,y)>range+k*(j<8?120:30)||j>=8&&age>13)continue;
   c.save();c.translate(x,y);c.scale(k,k);
   c.globalAlpha*=clamp(1+depth/600)*(j<8?1:first*(1-ease((age-6-rand(j)*3)/4)));
   if(j<8)segment(c,lens,j,drift*.16+age*.32+orbit*.48,age);
   else if(j<70)glass(c,lens,j,drift*1.7+age*.86,3.6+7.6*rand(7*j));
   else{
    c.rotate(j+drift*4);const size=.13+.56*rand(j);c.scale(size,size);
    panel(c,[[-6,1],[-2,-3],[3,-2],[4,1],[1,4]],'#242130','#bf945d');
    panel(c,[[-6,1],[-2,-3],[2,1],[1,4]],'#807970');
    c.fillStyle='#8d7853';c.fillRect(-2,-2,5,1)
   }
   c.restore()
  }
  // Lightning bridges moving contacts in short, forked discharges.
  if(age<1.68||age>13)return;
  const pulse=Math.floor(age*2.9),a=joints[pulse%8],b=joints[(pulse+3)%8];
  const energy=Math.pow(1-age*2.9%1,2);
  if(pulse%4===1||energy<.08)return;
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=energy;
  const jitter=k=>rand(k+Math.floor(age*26)*41)-.5;
  const edge=(x,y,X,Y,span)=>{
   if(span<2){c.lineTo(X,Y);return}
   const m=(x+X)/2+span*jitter(x+Y),n=(y+Y)/2+span*jitter(y+X);
   edge(x,y,m,n,span*.52);edge(m,n,X,Y,span*.52)
  };
  c.beginPath();c.moveTo(a.x,a.y);edge(a.x,a.y,b.x,b.y,37);
  const branch=[mix(a.x,b.x,.5)+jitter(a.x+b.y)*37,mix(a.y,b.y,.5)+jitter(a.y+b.x)*37];
  c.moveTo(...branch);edge(...branch,branch[0]+48*jitter(18),branch[1]+36*jitter(72),10);
  for(const [w,col] of [[15,'#166aff30'],[6,'#378aff77'],[2,'#75dfff'],[.75,'#fffaff']]){
   c.strokeStyle=col;c.lineWidth=w;c.stroke()
  }
  glow(c,a.x,a.y,30,'#7adeff',1);glow(c,b.x,b.y,26,'#519aff',1);c.restore()
 }
 function paint(c,lens,t,range){
  const {flash,shock,age,fade}=phase(t),{p,style}=lens;
  const power=flash*(1-ease((age+.03)/1.23));
  c.save();
  mist(c,t,age,flash*(1-fade)*(.14+.68*power+.25*ease(age/.6)*(1-ease((age-1.2)/1.7))));
  if(age<=0){
   lens.mount(c,false);lens.mount(c,true);
   lens.pieces(c,t,.08*flash,0,0);
   signature(c,style,p,t,74+flash*20,.28*flash*(1-shock));
   if(shock>0&&shock<1){
    wave(c,p,76+range*shock,.42*(1-shock));
    for(let j=0;j<70;j++){
     c.rotate(tau/70);
     glow(c,76+range*shock,0,28+rand(j)*25,'#b2eaff',.84*(1-shock),.38)
    }
   }
  }else{
   glow(c,0,0,120,'#62bcff',.73*(1-ease(age/4)));
   glow(c,0,0,29,p[4],.74*(1-ease(age/3.45)));glow(c,0,0,6,p[5],1-ease(age/3));
   c.save();c.globalAlpha=1-fade;debris(c,lens,age,range);c.restore()
  }
  const white='#efffff',axis=power*(1-ease(age/.57));
  glow(c,0,0,193,p[3],power*.53);glow(c,0,0,140,'#87dcff',power);
  glow(c,0,0,94,white,power);glow(c,0,0,72,white,power);
  glow(c,0,0,range*1.6,'#81daff',axis,.035);
  glow(c,0,0,range,white,axis,.014);
  c.save();c.rotate(PI/2);glow(c,0,0,220,'#91e8ff',axis*.86,.052);c.restore();
  const weld=ease((age+.23)/.19)*(1-ease(age/.8));
  for(const sign of [-1,1]){
   glow(c,sign*85,0,37,'#ff7a40',weld);
   glow(c,sign*85,0,52,'#fff6d7',weld,.16)
  }
  if(age>0){
   c.save();c.globalCompositeOperation='lighter';
   for(let j=0;j<590;j++){
    const late=j>=312;
    const life=late?age-rand(j)*12:age;
    if(life<0||life>1.85)continue;
    const a=2.39996*j,r=late?life*61:80+life*(75+167*rand(j)),len=(late?5:28)*rand(j*61)/(1+life*3);
    const x=r*cos(a)+(late?sin(j*61)*169:0),y=r*sin(a)+(late?cos(j*17)*121:0);
    c.globalAlpha=(1-ease(life/1.85))*(.6+.4*cos(j*9+t*29));
    c.strokeStyle=j%3?'#ffac74':'#fff4dc';c.lineWidth=.37+j%5*.17;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+len*cos(a),y+len*sin(a));c.stroke()
   }
   c.restore()
  }
  const ember=ease((age-12.95)/.64)*(1-ease((age-13.6)/.86));
  glow(c,0,0,60,'#128bff',ember);glow(c,0,0,13,'#b6ffff',ember);
  c.restore()
 }
 function play(side){
  const arena=$('#arena'),target=$('#reactor'+side);
  const lens=Cores.closeup(side,performance.now()),style=styles[lens.sound];
  const stage=document.createElement('div');
  stage.id='core-break';
  stage.innerHTML='<canvas aria-hidden="true"></canvas><button class="small" aria-label="Skip Core finisher">Skip</button>';
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),skip=stage.querySelector('button');
  if(!ctx)return;
  const savedOrigin=arena.style.transformOrigin,wasInert=arena.inert;
  const rect=target.getBoundingClientRect(),anchor=[(rect.x+rect.width/2)/innerWidth,(rect.y+rect.height/2)/innerHeight];
  const span=target.querySelector('canvas').getBoundingClientRect().width;
  let budget=870000,slow=0,last=0,w,h,scale,started,raf,timer,stopSound,done=false,shook=false;
  return new Promise(resolve=>{
   const finish=()=>{
    if(done)return;
    done=true;clearTimeout(timer);cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',visibility);
    stage.remove();arena.style.transform='';arena.style.transformOrigin=savedOrigin;arena.inert=wasInert;
    target.style.visibility='';document.body.classList.remove('core-breaking');
    stopSound?.();resolve()
   };
   function visibility(){if(document.hidden)finish()}
   function frame(now){
    if(done)return;
    try{
     if(started===undefined){
      started=now;
      try{stopSound=audio.collapse(style,hit,lead)}catch{}
     }
     const t=(now-started)/1000;
     // Reduce pixel fill only when the device misses consecutive frames.
     if(last&&now-last>45)slow++;else slow=max(0,slow-1);
     if(slow>=3&&budget>330000){budget*=.65;w=0;slow=0}
     last=now;
     if(t>=duration)return finish();
     if(w!==innerWidth||h!==innerHeight){
      w=innerWidth;h=innerHeight;scale=min(2,devicePixelRatio,Math.sqrt(budget/(w*h)));
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
     }
     const {zoom,age,fade,camera}=phase(t);
     const x0=anchor[0]*w,y0=anchor[1]*h,edge=min(w,h);
     const burst=age>=0?Math.exp(-age*7):0,shake=edge*.013*burst;
     const x=mix(x0,w*.5,zoom)+shake*cos(t*132),y=mix(y0,h*.5,zoom)+shake*sin(t*96);
     const diameter=mix(span,edge*1.14*camera,zoom),z=diameter/span;
     // Project the board and crystal about exactly the same point.
     if(zoom<1)arena.style.transform='translate3d('+(x-x0*z)+'px,'+(y-y0*z)+'px,0) scale('+z+')';
     ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
     ctx.fillStyle='#020511';ctx.globalAlpha=zoom;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
     ctx.save();ctx.translate(x,y);ctx.scale(diameter/240,diameter/240);
     paint(ctx,lens,t,hypot(max(x,w-x),max(y,h-y))*254/diameter);
     ctx.restore();
     if(t>=hit&&!shook){
      shook=true;if(prefs.haptics&&navigator.vibrate)navigator.vibrate([68,45,24])
     }
     if(fade>0){
      ctx.fillStyle='#020511';ctx.globalAlpha=fade*.34;ctx.fillRect(0,0,w,h)
     }
     raf=requestAnimationFrame(frame)
    }catch(e){console.warn('Core finisher interrupted',e);finish()}
   }
   smokeTile();document.body.classList.add('core-breaking');document.body.append(stage);
   arena.style.transformOrigin='0 0';arena.inert=true;target.style.visibility='hidden';
   skip.onclick=finish;skip.focus({preventScroll:true});
   document.addEventListener('visibilitychange',visibility);
   timer=setTimeout(finish,duration*1000+900);
   if(document.hidden)finish();else raf=requestAnimationFrame(frame)
  })
 }
 // This standalone sandbox runs an actual lethal action. No saves or rewards.
 let skin='relay',targetSide=1;
 function selection(){return targetSide?[null,skin]:[skin,null]}
 function menu(){
  clearVerdict();clearTimeout(aiTimer);audio.resumeBattle();busy=false;
  $('#shade').hidden=true;$('#modal').replaceChildren();$('#arena').inert=true;
  document.body.classList.add('core-browsing');
  $$('#board video').forEach(v=>v.pause());
  const box=document.createElement('section');box.id='break-preview';
  box.innerHTML='<div class="br-sheet"><div class="br-head"><a href="./" target="_top">‹ Home</a><span>SIGNALFALL &nbsp; / &nbsp; ECLIPSE</span><button class="br-audio"></button></div>'+
   '<h1>Core finishers</h1><p>Choose a Core to destroy. Preview battles don’t affect your progress.</p>'+
   '<div class="br-skins">'+Object.entries(styles).map(([id,s])=>'<button data-skin="'+id+'"><canvas aria-hidden="true"></canvas>'+s.name+'</button>').join('')+'</div>'+
   '<div class="br-side"><button>Victory</button><button>Defeat</button></div>'+
   (!prefs.motion?'<div class="br-opt"><label><input type="checkbox"> Enable motion for this preview</label></div>':'')+
   '<button class="primary br-go">Play final blow &nbsp; →</button></div>';
  document.body.append(box);
  const sides=box.querySelectorAll('.br-side button'),skins=box.querySelectorAll('[data-skin]'),sound=box.querySelector('.br-audio');
  function sync(){
   sound.textContent=prefs.sound?'Sound on':'Sound off';
   sound.setAttribute('aria-pressed',String(!!prefs.sound));
   sides.forEach((el,j)=>el.setAttribute('aria-pressed',String(j!==targetSide)));
   skins.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.skin===skin)))
  }
  sides.forEach((el,j)=>el.onclick=()=>{targetSide=1-j;sync()});
  skins.forEach(el=>{
   Cores.preview(el.querySelector('canvas'),el.dataset.skin);
   el.onclick=()=>{skin=el.dataset.skin;sync()}
  });
  sound.onclick=()=>{prefs.sound=!prefs.sound;audio.volumes();sync();if(prefs.sound)audio.play('select')};
  sync();
  const opt=box.querySelector('input');
  box.querySelector('.br-go').onclick=()=>{
   if(opt)prefs.motion=opt.checked;
   box.remove();startDemo()
  };
  box.querySelector('.br-go').focus({preventScroll:true})
 }
 function startDemo(){
  clearVerdict();clearTimeout(aiTimer);audio.resumeBattle();$('#shade').hidden=true;$('#modal').replaceChildren();
  document.body.classList.remove('core-browsing');
  opening();B.active=1-targetSide;
  B.sides[targetSide].field=[];B.sides[targetSide].core=15;
  const attacker=B.sides[B.active].field.find(c=>c.n===(targetSide?1:36));
  B.log=['Finisher preview'];B.stats.forEach(s=>{for(const key of Object.keys(s))s[key]=0});
  $('#arena').inert=true;tools();render();
  $$('#board video').forEach(v=>v.play().catch(()=>{}));
  busy=true;
  setTimeout(()=>{busy=false;execute({type:'attack',uid:attacker.uid})},300)
 }
 return {phase,paint,styles,hit,duration,lead,play,selection,menu,startDemo,signature}
})();

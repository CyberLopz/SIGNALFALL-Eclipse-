'use strict';
// The Black Network. All three spur gears share a pitch and a single shaft
// clock. The local plane is projected into the right-hand cathedral panel.
const Transmission=(()=>{
 const {PI,cos,sin}=Math,tau=2*PI,module=5;
 const train=[{teeth:36,r:90,x:0,y:0,phase:0,ratio:1}];
 function mesh(teeth,degrees){
  const prev=train[train.length-1],a=degrees*PI/180,r=module*teeth/2;
  const distance=prev.r+r,ratio=prev.teeth/teeth;
  // At the line of centres, a tooth on one wheel bisects the other's gap.
  const phase=a+PI+(a-prev.phase)*ratio-PI/teeth;
  train.push({teeth,r,x:prev.x+cos(a)*distance,y:prev.y+sin(a)*distance,
   phase:phase%tau,ratio:-prev.ratio*ratio,contact:[prev.x+prev.r*cos(a),prev.y+prev.r*sin(a)]})
 }
 mesh(16,140);mesh(12,42);
 let art,trigger=-Infinity,offset=0,initial=0,layer,last,view;
 function reset(){
  layer?.remove();layer=art=view=null;last=trigger=-Infinity;offset=initial=0
 }
 // Integrate the shaft's velocity in radians per second, so tapping again
 // starts from both the current angle and the current angular velocity.
 const rise=.52,fall=1.88,peak=1.68;
 const sweep=u=>u*u*(3-2*u);
 const integral=u=>u**3*(1-.5*u);
 function drive(t){
  const up=Math.max(0,Math.min(1,(t-trigger)/rise)),down=Math.max(0,Math.min(1,(t-trigger-rise)/fall));
  const rate=initial+(peak-initial)*sweep(up)-peak*sweep(down);
  const angle=offset+rise*(initial*up+(peak-initial)*integral(up))+fall*peak*(down-integral(down));
  return {angle,rate}
 }
 function engage(t){
  const {angle,rate}=drive(t);
  offset=angle;initial=rate;trigger=t
 }
 function pose(t){
  const spin=(.46*t+drive(t).angle)%(tau*4);
  return train.map(g=>g.phase+spin*g.ratio)
 }
 // Generate conjugate involute flanks at a 20 degree pressure angle.
 function outline(g){
  const alpha=PI/9,base=g.r*cos(alpha),root=g.r-1.24*module,tip=g.r+.96*module;
  const angle=r=>{
   const u=Math.acos(Math.min(1,base/r));
   return .468*PI/g.teeth+Math.tan(alpha)-alpha-(Math.tan(u)-u)
  };
  const path=new Path2D();
  for(let i=0;i<g.teeth;i++){
   const a=tau*i/g.teeth;
   for(const sign of [-1,1]){
    for(let j=0;j<=8;j++){
     const r=root+(tip-root)*(sign<0?j:8-j)/8;
     const theta=a+sign*angle(r);
     if(!i&&!j&&sign<0)path.moveTo(r*cos(theta),r*sin(theta));
     else path.lineTo(r*cos(theta),r*sin(theta))
    }
   }
  }
  path.closePath();return path
 }
 // Pre-render metalwork at 3x resolution only while this map is active.
 function plate(x,y,w,h,fn){
  const image=document.createElement('canvas');image.width=w*3;image.height=h*3;
  const c=image.getContext('2d');c.scale(3,3);c.translate(-x,-y);
  fn(c);return (ctx,dx=0,dy=0)=>ctx.drawImage(image,x+dx,y+dy,w,h)
 }
 function grad(c,r,colors,tilt=.48){
  const g=c.createLinearGradient(-tilt*r,-.86*r,tilt*r,.86*r);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
 }
 const bronze=['#331415','#f5b071','#864736','#47242a','#a46239','#e3a66d','#582615','#2a1012'];
 const steel=['#261c23','#ad8a77','#524044','#302330','#776363','#b08568','#423437','#19141c'];
 function ring(c,r,width,fill){
  c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=width;c.strokeStyle=fill;c.stroke()
 }
 function disc(c,r,fill){
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=fill;c.fill()
 }
 function repeat(c,n,fn){
  c.save();for(let j=0;j<n;j++){fn(j);c.rotate(tau/n)}c.restore()
 }
 function bolt(c,x,r){
  c.save();c.translate(x,0);
  disc(c,r*1.31,'#110910');disc(c,r,grad(c,r,['#ffedb7','#ce8b55','#642f1c','#130c16']));
  c.fillStyle='#2b1416';c.fillRect(-.64*r,-.14*r,r*1.28,.28*r);c.restore()
 }
 function mill(c,part,metal,width){
  c.lineJoin='round';c.lineWidth=width;c.strokeStyle='#0e080e';c.stroke(part);
  c.save();c.clip(part);c.fillStyle=metal;c.fill(part);
  c.lineWidth=width*1.5;c.strokeStyle='#1407119f';c.stroke(part);
  c.translate(.3,.65);c.lineWidth=width*.48;c.strokeStyle='#ffcf9299';c.stroke(part);c.restore()
 }
 function rotor(g){
  const r=g.r,big=r===90,l=r+7,shape=outline(g),arms=big?6:g.teeth===16?5:4;
  const rim=r-(big?17:12),hub=r*(big?.213:.29);
  // Cut real windows through the web. Light from the stationary coils
  // passes between the moving spokes. The near edge is lit from above.
  for(let j=0;j<arms;j++){
   const a=tau*j/arms,b=tau*(j+1)/arms;
   const inner=hub*.92,outer=rim,open=big?.088:.118,foot=big?.33:.40;
   shape.moveTo(inner*cos(a+foot),inner*sin(a+foot));
   shape.lineTo(outer*cos(a+open),outer*sin(a+open));
   shape.arc(0,0,outer,a+open,b-open);
   shape.lineTo(inner*cos(b-foot),inner*sin(b-foot));
   shape.arc(0,0,inner,b-foot,a+foot,true);shape.closePath()
  }
  const image=fn=>plate(-l,-l,2*l,2*l,fn);
  const side=image(c=>{
   c.fillStyle=grad(c,r,['#100b14','#562826','#1c0c0c','#6a2b16','#321110']);
   c.fill(shape,'evenodd')
  });
  const front=image(c=>{
   c.save();c.clip(shape,'evenodd');
   c.fillStyle=grad(c,r,steel);c.fillRect(-l,-l,2*l,2*l);
   c.lineJoin='round';c.lineWidth=3.4;c.strokeStyle='#160b13cf';c.stroke(shape);
   c.lineWidth=1.5;c.strokeStyle=grad(c,r,['#fff4ca','#b67651','#ffcd90','#50201a']);c.stroke(shape);
   repeat(c,g.teeth,()=>{
    c.fillStyle='#21131c99';c.fillRect(r-6.1,-3.15,9.4,1.23);
    c.fillStyle='#ffebc077';c.fillRect(r+1,-1.2,2.5,2.4)
   });
   ring(c,rim+2,5,'#190f14');
   ring(c,rim+3,big?6:3.5,grad(c,r,bronze));
   ring(c,rim+2,.8,'#fcd897bb');
   ring(c,r-6.4,1,'#f7cc968c');
   ring(c,r-7.6,1.3,'#12090e');
   repeat(c,big?36:arms*2,j=>bolt(c,rim+(big?5:3),big&&j%3===0?1.9:1.12));
   repeat(c,arms,()=>{
    const w=big?5.5:2.8;
    const spoke=new Path2D();
    spoke.moveTo(hub*.64,-w*.91);spoke.lineTo(rim-3,-w);spoke.lineTo(rim+3,0);
    spoke.lineTo(rim-3,w);spoke.lineTo(hub*.64,w*.91);spoke.closePath();
    mill(c,spoke,grad(c,w,['#f8d5a6','#926454','#4c3333','#25131d'],0),1.5);
    c.fillStyle='#150b15';c.fillRect(hub+1,-w*.33,rim-hub-7,w*.66);
    c.fillStyle=big?'#ee5b26':'#d48b53';c.fillRect(hub+2,-w*.13,rim-hub-10,w*.23);
    if(big){bolt(c,33,2.1);bolt(c,64,2.3)}
   });
   // A deterministic brushed surface, with wear following the machined part.
   let seed=g.teeth;
   const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let i=0;i<r*22;i++){
    const a=tau*noise(),d=l*Math.sqrt(noise());c.fillStyle=i%2?'#fffcdc40':'#10061775';
    c.fillRect(d*cos(a),d*sin(a),.4+1.8*noise(),.24+.8*noise())
   }
   c.restore();
   disc(c,hub+1.6,'#150c13');disc(c,hub,grad(c,hub,bronze));
   ring(c,hub*.84,1.7,'#36202a');
   repeat(c,arms,j=>bolt(c,hub*.82,big?1.54:.86));
   disc(c,hub*.66,'#140713');ring(c,hub*.62,1.1,'#ff9b58')
  });
  return {front,side}
 }
 // Fixed cathedral ironwork covers the original relief. The side panel
 // stretches with the viewport, while pitch circles use one screen scale.
 function mounting(c){
  const frame=new Path2D('M39 339 L52 303 L87 260 L102 210 L132 176 L158 162 L172 146 L201 141 L223 124 L244 142 L282 145 L329 187 L329 396 L281 418 L220 423 L206 447 L163 464 L109 437 L101 398 L61 389 Z');
  c.save();c.translate(191,289);
  const iron=grad(c,143,['#281f27','#695755','#2e2327','#191117','#3a2b32','#0c0913']);
  c.translate(-191,-289);
  mill(c,frame,iron,5);
  c.save();c.clip(frame);
  for(let x=36;x<333;x+=14){
   c.fillStyle='#080710';c.fillRect(x,127,10,340);
   c.fillStyle='#a97a5c';c.fillRect(x+1,120,.77,365);
   c.fillStyle='#3f1a20';c.fillRect(x+3,126,5,340);
   c.fillStyle='#e12619';c.fillRect(x+4,155,1.6,275);
   for(let y=139;y<460;y+=12){
    c.fillStyle='#0c0710af';c.fillRect(x+1,y,10,5)
   }
  }
  c.restore();
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle=iron;c.stroke(frame);
  c.lineWidth=1;c.strokeStyle='#bf8963';c.stroke(frame);
  for(const [x,y] of [[216,276],[95,341],[154,396]]){
   c.save();c.translate(x,y);const r=x===216?115:45;
   c.scale(1,1.14);
   disc(c,r,'#0b070f');ring(c,r,4,grad(c,r,steel));
   ring(c,r-4,1.7,'#8d5837');ring(c,r-7,2,'#50181d');
   repeat(c,x===216?44:16,j=>{
    c.fillStyle=j%2?'#281719':'#332529';c.fillRect(r*.64,-4,r*.28,8);
    c.fillStyle='#7f574e';c.fillRect(r*.64,-4,r*.28,.74);
    bolt(c,r-4.1,1.42)
   });
   c.restore()
  }
  c.restore()
 }
 function stator(c){
  for(const {x,y,r,teeth} of train){
   c.save();c.translate(x,y);
   const big=r===90;
   disc(c,r+14,'#100c14');
   ring(c,r+12,3.2,grad(c,r,steel));
   ring(c,r+9,.89,'#c28564');
   ring(c,r+7,1.34,'#500c16');
   const coil=r*(big?.665:.54);
   for(const [width,color] of [[.78,'#3d0b17'],[.57,'#77111c'],[.38,'#ad1a13'],[.2,'#ed2b14'],[.08,'#ff7b32']]){
    ring(c,coil,width*r,color)
   }
   if(big){
    for(const d of [33,38,75,79]){
     ring(c,d,2.9,'#22111e');ring(c,d,.86,'#ff906a')
    }
    repeat(c,108,j=>{
     c.fillStyle=j%9?'#2f05177f':'#170b13';c.fillRect(44,-.89,31,j%9?1.65:3.1);
     c.fillStyle='#ffbd8a95';c.fillRect(54,1.15,12,.69)
    });
    repeat(c,12,()=>{
     c.fillStyle='#150a12';c.fillRect(28,-3,48,6);c.fillStyle='#c46341';c.fillRect(31,-2,41,1);
     bolt(c,36,1.8)
    })
   }else repeat(c,teeth*2,()=>{c.fillStyle='#200614aa';c.fillRect(.25*r,-.73,.43*r,1.46)});
   repeat(c,teeth/2,()=>bolt(c,r+11,1.25));
   c.restore()
  }
 }
 function bearings(c){
  for(const {x,y,r} of train){
   c.save();c.translate(x,y);
   const hub=r===90?11.6:r*.17;
   disc(c,hub,grad(c,hub,bronze));ring(c,hub*.79,1.25,'#241220');
   disc(c,hub*.66,grad(c,hub,steel));ring(c,hub*.58,1.4,'#ffd395');
   disc(c,hub*.44,'#860e18');disc(c,hub*.31,'#ff5421');disc(c,hub*.15,'#ffffcb');
   c.restore()
  }
 }
 function paint(c,t,flare,aspect){
  if(!art)art={mount:plate(31,115,286,359,mounting),base:plate(-180,-112,310,285,stator),axles:plate(-128,-16,144,156,bearings),rotors:train.map(rotor)};
  const angles=pose(t),heat=t<trigger?0:Math.max(0,1-(t-trigger)/2.4);
  c.save();c.globalCompositeOperation='source-over';
  art.mount(c);
  const pitch=Math.min(.98,1.28/aspect);
  c.translate(216,276);c.scale(pitch,pitch*aspect);
  art.base(c);
  c.globalCompositeOperation='lighter';
  for(let k=0;k<3;k++){
   const a=k*tau/3-t*.71;
   flare(c,59*cos(a),59*sin(a),35+heat*13,'#ff280373')
  }
  c.globalCompositeOperation='source-over';
  // Project the thickness along one fixed world-space axis. All tooth
  // outlines share the same depth, including where two wheels mesh.
  for(const [dx,dy] of [[-3,5],[-1.5,2.5],[0,0]]){
   train.forEach(({x,y},i)=>{
    c.save();c.translate(x+dx,y+dy);c.rotate(angles[i]);
    (dy?art.rotors[i].side:art.rotors[i].front)(c);c.restore()
   })
  }
  art.axles(c);
  c.globalCompositeOperation='lighter';
  for(const [index,gear] of train.entries()){
   const {x,y,r,contact}=gear;
   flare(c,x,y,r*.36,'#fe44152e');
   if(heat>0)flare(c,x,y,r*(.21+.42*heat),'#ff4d14'+(16+Math.round(150*heat)).toString(16));
   // Each tooth picks up the same overhead light as it passes the top.
   const step=tau/gear.teeth,angle=angles[index]-Math.round((angles[index]+1.1)/step)*step;
   const light=Math.max(0,1-Math.abs(angle+1.1)*2/step);
   flare(c,x+cos(angle)*(r+2),y+sin(angle)*(r+2),3+r*.045,'#ffe4a7'+(40+Math.round(136*light)).toString(16));
   flare(c,x+.55*r,y-.78*r,r*.47,'#ffdeb64c');
   flare(c,x-.64*r,y+.7*r,r*.33,'#ff58312c');
   if(!contact)continue;
   const [u,v]=contact;
   const bite=.5+.5*cos(angles[0]*36);
   flare(c,u,v,6+bite*5+heat*13,'#ff4a136a');
   if(heat>0)for(let j=0;j<11;j++){
    const f=(j*.618+t*(1.14+j*.033))%1;
    const dx=(sin(j*7)*37-10)*f,dy=60*f*f-j*4*f;
    c.globalAlpha=heat*(1-f);c.strokeStyle=j%2?'#ff692a':'#ffd68f';c.lineWidth=1.3;
    c.beginPath();c.moveTo(u+dx,v+dy);c.lineTo(u+dx*1.1,v+dy+(120*f-j*4)*.06);c.stroke()
   }
   c.globalAlpha=1
  }
  c.restore()
 }
 // Share the battle clock and its visibility gates. Only this small
 // canvas runs at up to 60 Hz, leaving the atmosphere at its normal rate.
 function frame(now,flare,motion,w,h,scale,gallery){
  if(!layer){
   layer=document.createElement('canvas');
   document.getElementById('east').append(layer);
   last=-Infinity
  }
  const changed=!view||view.w!==w||view.h!==h||view.gallery!==gallery||view.scale!==scale||view.motion!==motion;
  if(!changed&&(!motion||now-last<15))return;
  if(changed){
   const width=layer.clientWidth,height=layer.clientHeight;
   if(!(width&&height))return;
   const ratio=Math.min(1260/height,Math.max(scale,Math.min(2,720/height)));
   layer.width=Math.round(width*ratio);layer.height=Math.round(height*ratio);
   const c=layer.getContext('2d');
   c.scale(layer.width/313.5,layer.height/627);
   c.imageSmoothingQuality='medium';
   view={w,h,gallery,scale,motion,c,aspect:2*width/height}
  }
  last=now;
  view.c.clearRect(0,0,313.5,627);
  paint(view.c,motion?now/1000:0,flare,view.aspect)
 }
 return {engage,frame,reset}
})();

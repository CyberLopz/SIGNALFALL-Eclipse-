'use strict';
const Initiative=(()=>{
 const pi=Math.PI,clamp=x=>Math.min(1,Math.max(0,x));
 // 30 equiprobable ordered, non-tied D6 outcomes. Reject the incomplete group of bytes.
 function roll(source=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
  let v;do{v=source()}while(v>=240);
  const a=1+Math.floor(v%30/5),b=1+v%5;
  return [a,b>=a?b+1:b]
 }
 const normals=[null,[0,0,1],[1,0,0],[0,1,0],[0,-1,0],[-1,0,0],[0,0,-1]];
 const faceOut=[null,[0,0],[0,-pi/2],[pi/2,0],[-pi/2,0],[0,pi/2],[0,pi]];
 function turn(x,y,z){
  const c=Math.cos(x),s=Math.sin(x),d=Math.cos(y),e=Math.sin(y),f=Math.cos(z),g=Math.sin(z);
  return ([X,Y,Z])=>{
   const h=c*Y-s*Z,k=s*Y+c*Z,u=d*X+e*k;
   return [u*f-h*g,u*g+h*f,k*d-X*e]
  }
 }
 function orient(face,side,spin){
  const basis=turn(...faceOut[face],0);
  // Settle face-on so the pips on an adjacent face cannot be read as part of the result.
  const tilt=Math.min(1,spin*18);
  const movement=turn(-.34*tilt+spin*3.9*pi,side*(.32*tilt+spin*3.2*pi),side*(.085+spin*2.2*pi));
  return p=>movement(basis(p))
 }
 // Six textured faces, twelve machined bevels and eight triangular corner caps.
 function solid(){
  const polygons=[],a=.84;
  for(let i=1;i<=6;i++){
   const n=normals[i],k=n.findIndex(Boolean),p=(k+1)%3,q=(k+2)%3;
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
    const v=n.slice();v[p]=x*a;v[q]=y*a*n[k];return v
   });
   polygons.push({n,corners,i})
  }
  for(let k=0;k<3;k++)for(const u of [-1,1])for(const v of [-1,1]){
   const p=(k+1)%3,q=(k+2)%3,n=[0,0,0];n[p]=u/Math.SQRT2;n[q]=v/Math.SQRT2;
   const at=(h,r,t)=>{const b=[];b[k]=h*a;b[p]=u*r;b[q]=v*t;return b};
   polygons.push({n,corners:[at(-1,1,a),at(1,1,a),at(1,a,1),at(-1,a,1)]})
  }
  for(let mask=0;mask<8;mask++){
   const signs=[0,1,2].map(k=>mask&(1<<k)?1:-1);
   polygons.push({n:signs.map(s=>s/Math.sqrt(3)),corners:[0,1,2].map(k=>signs.map((s,j)=>s*(j===k?1:a)))})
  }
  return polygons
 }
 const mesh=solid();
 if(typeof document==='undefined')return {roll,orient,mesh};
 const color=['#53efff','#ef8aff'],tint=['#104275','#562265'],textures=[[],[]];
 function faceTexture(i,n){
  const cv=document.createElement('canvas');cv.width=cv.height=384;
  const c=cv.getContext('2d'),glow=color[i];
  function grad(stops,x=0,y=0,w=360,h=384){
   const g=c.createLinearGradient(x,y,w,h);stops.forEach((s,j)=>g.addColorStop(j/(stops.length-1),s));return g
  }
  function plate(inset,cut,fill,border,width){
   const a=inset,b=384-a;
   c.beginPath();c.moveTo(a+cut,a);c.lineTo(b-cut,a);c.lineTo(b,a+cut);c.lineTo(b,b-cut);
   c.lineTo(b-cut,b);c.lineTo(a+cut,b);c.lineTo(a,b-cut);c.lineTo(a,a+cut);c.closePath();
   if(fill){c.fillStyle=fill;c.fill()}
   if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke()}
  }
  const alloy=grad(['#f6e7cd','#6a5140','#251c1e','#ad895c','#ffedc9','#77604b','#403630']);
  c.fillStyle=alloy;c.fillRect(0,0,384,384);
  plate(5,29,'#050914','#121924',5);
  plate(12,30,grad([tint[i],'#0a1428','#040914',tint[i]]),glow,4);
  plate(23,26,null,alloy,4);
  plate(32,31,grad([tint[i],'#0b1226','#101b37','#040813'],20,15,275,391),glow+'73',1.8);
  for(let j=0;j<4;j++){
   c.save();c.translate(192,192);c.rotate(j*pi/2);
   c.fillStyle=glow;c.shadowColor=glow;c.shadowBlur=9;
   for(let a=-1;a<=1;a++)c.fillRect(a*19-6,-176,12,5);
   c.fillStyle='#f3d8a9';c.beginPath();c.arc(-172,-172,5,0,2*pi);c.fill();c.restore()
  }
  const dots=[];
  if(n%2)dots.push([0,0]);
  if(n>=2)dots.push([-1,-1],[1,1]);
  if(n>=4)dots.push([-1,1],[1,-1]);
  if(n===6)dots.push([-1,0],[1,0]);
  for(const [u,v] of dots){
   const x=192+u*93,y=192+v*94,r=n===1?57:34;
   const ring=(radius,style)=>{c.fillStyle=style;c.beginPath();c.arc(x,y,radius,0,pi*2);c.fill()};
   ring(r+8,grad(['#030614','#43536d','#cde5fe'],x,y-r,x,y+r));
   ring(r+5,'#010314');
   c.shadowBlur=18;c.shadowColor=glow;ring(r-3,glow);c.shadowBlur=0;
   ring(r-6,grad(['#ffffff','#f3ffff',glow],x-r,y-r,x+r,y+r))
  }
  return cv
 }
 function shape(c,pts){
  c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath()
 }
 function cube(c,i,n,r,spin){
  const rotate=orient(n,i?-1:1,spin);
  for(const poly of mesh){
   const [x,y,z]=rotate(poly.n);if(z<=.0001)continue;
   const pts=poly.corners.map(p=>rotate(p).slice(0,2).map(a=>r*a));
   const light=.48-.29*x-.52*y+.19*z;
   const [p,q,,b]=pts;
   c.save();shape(c,pts);
   if(poly.i){
    const tex=textures[i][poly.i]??=faceTexture(i,poly.i);
    c.strokeStyle='#ccb282';c.lineWidth=1.1;c.stroke();
    c.transform((q[0]-p[0])/384,(q[1]-p[1])/384,(b[0]-p[0])/384,(b[1]-p[1])/384,p[0],p[1]);
    c.drawImage(tex,0,0);
    c.fillStyle='rgba(2,5,18,'+clamp((.91-z)*.78)+')';c.fillRect(0,0,384,384);
    const shine=c.createLinearGradient(0,0,300,384),u=.48+.4*Math.sin(5*x+6*y);
    shine.addColorStop(0,'#ffffff00');shine.addColorStop(u,'#d5f5ff2d');shine.addColorStop(Math.min(1,u+.11),'#ddf8ff00');
    c.fillStyle=shine;c.fillRect(0,0,384,384)
   }else{
    const end=pts[1],g=c.createLinearGradient(...p,...end),l=clamp(light)*61+11;
    const gold=k=>'hsl(37 40% '+Math.min(99,k)+'%)';
    g.addColorStop(0,gold(l+16));g.addColorStop(.36,gold(l-7));g.addColorStop(.62,gold(l+23));g.addColorStop(1,gold(l));
    c.fillStyle=g;c.fill();c.strokeStyle=gold(l+21);c.lineWidth=.85;c.stroke()
   }
   c.restore()
  }
 }
 function halo(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 const frames=()=>new Promise(r=>requestAnimationFrame(r));
 async function ready(){
  const bg=new Image();bg.src='arena.webp';
  await Promise.allSettled([bg.decode(),document.fonts.ready]);
  // A paint with the actual board and hands visible precedes both sampling and animation.
  await frames();await frames();
  await new Promise(r=>setTimeout(r,410));
  await frames()
 }
 async function show(dice,rival,prefs){
  const winner=dice[0]>dice[1]?0:1,root=document.createElement('section');
  root.id='initiative';root.setAttribute('role','dialog');root.setAttribute('aria-label','Turn order');
  root.innerHTML='<canvas aria-hidden="true"></canvas><div class="rollTitle" aria-live="polite"><small>TURN ORDER</small><strong>High roll wins</strong></div><div class="rollSide own">You <b></b></div><div class="rollSide rival"><span></span> <b></b></div><button class="small">Skip</button>';
  root.querySelector('.rival span').textContent=rival;
  root.style.setProperty('--winner',color[winner]);
  document.body.append(root);
  const cv=root.querySelector('canvas'),c=cv.getContext('2d'),skip=root.querySelector('button');
  const speed=prefs.speed===2?1.5:1,moving=prefs.motion;
  let w,h,U,raf,ended=false,revealed=false,time=0;
  const contacts=[[.48,.84,1.06,1.18],[.55,.93,1.16,1.29]];
  function resize(){
   w=innerWidth;h=innerHeight;U=Math.min(w*.202,h*.203);
   const scale=Math.min(2,devicePixelRatio);
   cv.width=w*scale;cv.height=h*scale;c.setTransform(scale,0,0,scale,0,0);
   root.style.setProperty('--die',U+'px')
  }
  function draw(t){
   c.clearRect(0,0,w,h);
   for(let i=0;i<2;i++){
    const dir=i?1:-1,times=contacts[i],end=times[3],f=clamp(t/end),spin=(1-f)**1.67;
    let air=0,prev=0;
    for(const hit of times){
     if(t<=hit){
      const p=(t-prev)/(hit-prev);
      air=prev===0?.85*(1-p*p):8.8*(t-prev)*(hit-t);
      break
     }
     prev=hit
    }
    const X=w*.5+dir*U*(.94+1.8*spin),Y=h*.47;
    const win=revealed&&i===winner;
    c.save();c.translate(X,Y);
    halo(c,0,0,U*1.36,color[i]+(win?'8c':'32'));
    c.save();c.scale(1,.36);halo(c,0,U*.96,U*.95,'#00000bf7');c.restore();
    if(win){
     c.strokeStyle=color[i]+'a8';c.lineWidth=1.3;
     for(let j=0;j<3;j++){
      c.beginPath();c.arc(0,0,U*.846,t+j*2*pi/3,t+j*2*pi/3+1.88);c.stroke()
     }
    }
    for(const hit of times){
     let a=(t-hit)*2.7;if(a<0||a>1||!moving)continue;
     c.save();c.globalAlpha=(1-a)**2;
     c.strokeStyle=color[i];c.lineWidth=1.8;c.beginPath();c.ellipse(0,U*.43,U*(.6+a*.75),U*(.07+a*.14),0,0,2*pi);c.stroke();
     for(let j=0;j<16;j++){
      const rad=j*2.4,x=Math.cos(rad)*U*(.4+a*.7),y=U*(.4-a*(j%4)*.23+a*a*.71);
      c.fillStyle=j%3?color[i]:'#fff';c.fillRect(x,y,2+j%3,2)
     }
     c.restore()
    }
    c.translate(0,-air*U);
    if(revealed&&!win)c.globalAlpha=.73;
    cube(c,i,dice[i],U*.5*(1+air*.24),revealed?0:spin);
    c.restore()
   }
  }
  function reveal(){
   if(revealed)return;
   revealed=true;root.classList.add('landed');
   root.querySelector('strong').textContent=(winner?'You go second':'You go first')+' · '+dice.join(' / ');
   root.querySelectorAll('b').forEach((el,i)=>{el.textContent=dice[i];if(i===winner)el.parentNode.classList.add('won')});
   skip.textContent='Continue';audio.play('dice-lock',winner?.2:-.2,1,.73)
  }
  resize();addEventListener('resize',resize);
  try{
   await new Promise((resolve,reject)=>{
    const finish=()=>{ended=true;resolve()};
    const advance=()=>{
     if(revealed)return finish();
     time=1.39;reveal();draw(time)
    };
    skip.onclick=advance;
    skip.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();advance()}};
    skip.focus({preventScroll:true});
    const t0=performance.now();let prev=t0;
    if(!moving){time=1.39;reveal()}
    else audio.play('slice',0,.84,.48);
    function step(now){
     if(ended)return;
     try{
      const last=time;
      time+=Math.min(100,Math.max(0,now-prev))*speed/1000;prev=now;
      if(!revealed){
       contacts.forEach((hits,i)=>hits.forEach((hit,j)=>{
        if(last<hit&&time>=hit)audio.play('dice-hit',i?.47:-.47,(i?1.09:.92)+j*.052,[1,.64,.42,.23][j])
       }));
       if(time>=1.34)reveal()
      }
      draw(moving?time:2);
      if(time>3.12)return finish();
      raf=requestAnimationFrame(step)
     }catch(err){reject(err)}
    }
    raf=requestAnimationFrame(step)
   })
  }finally{
   cancelAnimationFrame(raf);removeEventListener('resize',resize);root.remove()
  }
 }
 return {ready,show,roll}
})();

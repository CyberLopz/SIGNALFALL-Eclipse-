'use strict';
const VFX=(()=>{
 const sky=document.querySelector('#sky'),fx=document.querySelector('#fx'),s=sky?.getContext('2d'),g=fx.getContext('2d');
 let w,h,r,events=[],aim=null,stamp=-1,dirty=false;
 const tau=Math.PI*2, rnd=Math.random, dust=Array.from({length:160},()=>[rnd(),rnd(),rnd(),rnd()]);
 function fit(){w=innerWidth;h=innerHeight;r=Math.min(2,devicePixelRatio,Math.max(1,Math.sqrt(2600000/(w*h))));for(const c of [sky,fx]){if(!c)continue;c.width=w*r;c.height=h*r;c.getContext('2d').scale(r,r)}stamp=-1}
 fit();addEventListener('resize',fit);
 function line(c,ps,color,size=1,fill=false){
  c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=size;
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}c.stroke()
 }
 function flare(c,x,y,rad,color){
  const f=c.createRadialGradient(x,y,0,x,y,rad);f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=f;c.fillRect(x-rad,y-rad,rad*2,rad*2);
 }
 // A rotating bipyramid rendered from eight vertices in perspective. Draw back faces first.
 function prism(c,x,y,a,sz,angle){
  let rot=(X,Y,Z)=>{let py=Y*Math.cos(angle)-Z*Math.sin(angle),z=Y*Math.sin(angle)+Z*Math.cos(angle),p=sz*5/(5-z);return [x+X*p,y+py*p,z]};
  let pts=Array.from({length:6},(_,i)=>rot(.72*Math.cos(i*tau/6+a),0,.72*Math.sin(i*tau/6+a)));
  let faces=[];for(let sign of [-1,1])for(let j=0;j<6;j++)faces.push([pts[j],pts[(j+1)%6],rot(0,sign*1.18,0),sign]);
  const z=q=>q[0][2]+q[1][2]+q[2][2];
  faces.sort((l,m)=>z(l)-z(m)).forEach(([p,q,v,sign])=>{
   let shine=(p[2]-q[2]+1)/2,grad=c.createLinearGradient(p[0],p[1],v[0],v[1]);
   grad.addColorStop(0,'hsl('+(sign>0?188:283)+' 100% '+(40+shine*56)+'%)');grad.addColorStop(.62,'hsl('+(sign>0?207:265)+' 98% '+(13+shine*65)+'%)');grad.addColorStop(1,'#cffbff');
   line(c,[p,q,v],'#cafaff99',.65,grad);
  });
 }
 function idle(t){
  const table=w>=h&&!document.body.classList.contains('drill');
  const x=w/2,y=h*(table ? .5 : .46),k=Math.min(w*.022,h*(table ? .022 : .034));s.clearRect(0,0,w,h);s.save();s.globalCompositeOperation='lighter';
  Fields.paint(s,w,h,t,dust,flare);
  if(Fields.browsing){s.restore();return}
  if(table&&typeof prefs!=='undefined')Battlefield.paint(s,w,h,t,flare,prefs.motion);
  s.globalAlpha=table ? .48 : .8;flare(s,x,y,k*2.8,'#6f68ffce');
  for(let i=-1;i<2;i+=2){
   let loc=x+i*w*(table ? .24 : .29)*((t*.23)%1);flare(s,loc,y,k*.56,'#99dffffe');
   for(let m=0;m<3;m++){let pts=[];for(let j=0;j<(table?34:46);j++)pts.push([x+i*j*w*.0073,y+Math.sin(j*.4+t*3)*1.5+Math.sin(j*16+t*5+m)*2]);line(s,pts,i>0?'#80e9ff64':'#e692ff69',.6)}
  }
  s.restore();s.save();s.translate(x,y);s.beginPath();s.arc(0,0,k*1.4,0,tau);s.fillStyle='#050e28';s.fill();s.lineWidth=2;s.strokeStyle='#7483b7';s.stroke();
  for(let i=0;i<72;i++){s.rotate(tau/72);s.fillStyle=i<36?'#83faff':'#ff9bfa';s.fillRect(-.6,k*1.41,1.2,i%3?2:5)}
  for(let j=0;j<4;j++){s.beginPath();s.arc(0,0,k*1.23,t+j*tau/4,t+j*tau/4+1.14);s.strokeStyle=j%2?'#cb72ff':'#5af5ff';s.stroke()}
  s.restore();flare(s,x,y,k*1.35,'#3f7afdb3');prism(s,x,y,t*.95,k*.93,.28*Math.cos(t));
 }
 function burst(p,color='#54eeff',power=1){
  if(!p||!prefs.motion)return;
  enqueue({type:'burst',p,color,power,start:performance.now(),len:680,parts:Array.from({length:Math.round(40*power)},()=>[rnd()*tau,rnd(),rnd()])});
 }
 function bolt(p,q,color){if(p&&q&&(!sky||prefs.motion))enqueue({type:'bolt',p,q,color,start:performance.now(),len:330})}
 // Two independent phases keep contact, shockfront and sound locked together.
 function combat(type,p,q,color,faction,power,len){
  if(p&&q&&(!sky||prefs.motion))enqueue({type,p,q,color,faction,power,len,start:performance.now(),
   parts:Array.from({length:Math.round(54*power)},(_,j)=>[j*2.39996,rnd(),rnd(),rnd()])});
 }
 // Split one captured card face into a fan of contiguous polygons. Never
 // clone live videos or ask the browser to read GPU pixels back to the CPU.
 function shatter(el,p,from,color){
  const img=el.querySelector('video')?.readyState>=2?el.querySelector('video'):el.querySelector('img');
  if(!img||!(img.videoWidth||img.naturalWidth))return burst(p,color,.92);
  const size=el.offsetWidth,high=el.offsetHeight,texture=document.createElement('canvas');
  texture.width=240;texture.height=304;
  const ctx=texture.getContext('2d');ctx.drawImage(img,0,0,240,304);
  ctx.strokeStyle=color;ctx.lineWidth=8;ctx.strokeRect(0,0,240,304);
  const angle=from?Math.atan2(p[1]-from[1],p[0]-from[0]):-Math.PI/2;
  const edge=[[-.5,-.5],[-.17,-.5],[.5,-.5],[.5,-.09],[.5,.24],[.5,.5],[.03,.5],[-.5,.5],[-.5,.12],[-.5,-.29]];
  const pieces=edge.map(([x,y],j)=>{
   const [u,v]=edge[(j+1)%edge.length];
   return {x,y,u,v,dx:(x+u)*.55+Math.cos(angle)*.45,dy:(y+v)*.55+Math.sin(angle)*.45,spin:(j%2?-1:1)*(1+rnd()*3)}
  });
  enqueue({type:'shards',p,color,size,high,texture,pieces,start:performance.now()+55,len:510})
 }
 function debris(e,t){
  const {size:w,high:h,texture,pieces,p,color}=e,dist=t*(2-t);
  g.translate(...p);g.globalCompositeOperation='source-over';g.globalAlpha=Math.min(1,(1-t)*2);
  for(const {x,y,u,v,dx,dy,spin} of pieces){
   g.save();g.translate(dx*dist*w,dy*dist*h+h*.63*t*t);g.rotate(spin*t);
   g.scale(Math.cos(spin*t)*(.98-.4*t),1-.52*t);
   g.beginPath();g.moveTo(-.08*w,.04*h);g.lineTo(x*w,y*h);g.lineTo(u*w,v*h);g.closePath();
   g.clip();g.drawImage(texture,-w/2,-h/2,w,h);g.strokeStyle=color;g.lineWidth=2;g.stroke();g.restore()
  }
 }
 function wave(e,f){
  const {p:[x,y],q:[X,Y],power:k,color:c,faction:F}=e;
  const R=Math.min(w,h)*.165*k,theta=Math.atan2(Y-y,X-x);
  const pt=(a,d)=>[Math.cos(a)*d,Math.sin(a)*d],sweep=F==='DEEP',glitch=F==='GLITCH';
  function ring(rad,a,squash,color,width,segments=90){
   const pts=[];
   for(let j=0;j<=segments;j++){
    const [u,v]=pt(a+j*tau/segments,rad);pts.push([u,v*squash])
   }line(g,pts,color,width)
  }
  g.save();g.translate(x,y);
  if(e.type==='wind'){
   const t=Math.min(1,Math.max(0,(f-.5)*2))**2,charge=Math.sin(Math.PI*f);
   g.globalAlpha=charge;flare(g,0,0,R*1.7,c+'67');
   for(let j=0;j<3;j++){
    g.rotate(.44);ring(R*(1.05-.69*f+j*.11),f*3+j,.63,j===1?'#fff':c,1+j*.5,F==='FIREWALL'?6:68)
   }
   g.restore();g.save();g.translate(x,y);g.rotate(theta);
   g.globalAlpha=charge*.83;
   for(let [a,b,h,d] of e.parts){
    let r=R*(1.38+b)*(1-f)**1.25;
    line(g,[pt(a,r),pt(a,r+R*.28*d)],b<.42?'#ffffff':c,1+h)
   }
   if(t>0){
    const dist=Math.hypot(X-x,Y-y);g.globalAlpha=1;
    for(let j=-2;j<=2;j++){
     let path=[];
     for(let m=0;m<=24;m++){
      let u=t*m/24;path.push([dist*u,Math.sin(u*Math.PI)*(R*.19*j+(glitch?rnd()*30:0))])
     }
     line(g,path,c+'4c',j?8:32);line(g,path,j?c:'#ffffff',j?2.3:9)
    }
    flare(g,dist*t,0,R*.6,c);flare(g,dist*t,0,R*.25,'#ffffff')
   }
  }else{
   const u=1-(1-f)**3,fade=(1-f)**1.4;
   g.globalAlpha=fade;
   if(e.type==='guard'){
    g.rotate(theta);g.scale(.54,1);
    for(let j=0;j<3;j++)ring(R*(.66+.38*u+j*.13),0,1,j===0?'#fff':c,3*fade,6);
    flare(g,0,0,R*1.55,c+'80');g.restore();return
   }
   flare(g,0,0,R*1.65*(.52+u),c+'91');
   for(let j=0;j<3;j++){
    g.save();g.rotate(.16+j*.64+(sweep?2*f:0));
    let radius=R*(.25+u*(1.54-.27*j)),yScale=sweep?.4+j*.2:j===0?.85:.33;
    ring(radius,f*1.4,yScale,c+'55',14*fade,F==='FIREWALL'?6:90);
    ring(radius,f*1.4,yScale,j?c:'#fff',2.5*fade,F==='FIREWALL'?6:90);
    g.restore()
   }
   // Elliptical plasma trails and an expanding fan of perspective fragments.
   for(const [a,b,l,d] of e.parts){
    let reach=R*(.54+2*b)*u,angle=theta+Math.PI+(d>.22?Math.sin(a)*.97:a)+(sweep?f*1.2:0),[px,py]=pt(angle,reach);
    g.globalAlpha=fade*(.48+.52*d);
    if(glitch&&d<.45){g.fillStyle=b>.65?'#77ffff':c;g.fillRect(px-R*.32,py,R*l*.72,2+9*fade);continue}
    if(l>.79){
     g.save();g.translate(px,py+120*f*f);g.rotate(f*8+a);
     let depth=1/(1-.57*b*u);
     prism(g,0,0,a+f*10,R*.08*fade*depth*(.35+d),a+f*4);g.restore()
    }else{
     const tip=pt(angle,reach+R*(.19+.57*d)*fade);
     line(g,[[px,py],tip],d>.6?c:'#ffffff',.9+l*3*fade);
     if(l<.24)line(g,[[px,py],tip],c+'46',8*fade)
    }
   }
   g.globalAlpha=(1-f)**3;
   g.rotate(F==='CHOIR'?Math.PI/2:theta-.48);
   for(let j=0;j<(F==='CHOIR'?6:2);j++){
    g.rotate(j===0?0:F==='CHOIR'?tau/12:1.07);
    const len=R*(1.3+u*1.4);
    for(const [size,color] of [[R*.12,c+'77'],[R*.038,'#ffffff']]){
     line(g,[[-len,0],[0,size],[len,0],[0,-size]],color,1,color)
    }
   }
   flare(g,0,0,R*.88,'#ffffff')
  }
  g.restore()
 }
 // Only background work is throttled. Measure actual frame delivery
 // over sustained windows and ignore pauses when the app is hidden.
 function cadence(){
  let prev=-1,count=0,cost=0,slow=0,good=0,budget=32;
  return now=>{
   const dt=now-prev;prev=now;
   if(dt>150||dt<=0){cost=count=0;return budget}
   cost+=dt;
   if(++count>=42){
    slow=cost/count>24?slow+1:0;good=cost/count<19?good+1:0;
    if(slow>=2)budget=48;
    if(good>=3)budget=32;
    cost=count=0
   }
   return budget
  }
 }
 const background=cadence();
 let scheduled=false;
 function wake(){
  if(!scheduled&&!document.hidden&&(sky||events.length||dirty||aim)){
   scheduled=true;requestAnimationFrame(loop)
  }
 }
 function enqueue(effect){events.push(effect);wake()}
 document.addEventListener?.('visibilitychange',()=>{
  if(document.hidden){events.length=0;aim=null}
  else{stamp=-1;wake()}
 });
 function loop(now){
  scheduled=false;
  if(document.hidden)return;
  wake();
  if(sky&&(document.body?.classList.contains('showing-verdict')||document.body?.classList.contains('core-breaking')||document.body?.classList.contains('core-browsing')||document.body?.classList.contains('summoning')||!document.getElementById('movie').hidden))return;
  let motion=typeof prefs==='undefined'||prefs.motion;
  const budget=sky&&motion?background(now):32;
  if(sky&&Fields.current==='network')Transmission.frame(now,flare,motion,w,h,r,Fields.browsing);
  if(sky&&(stamp<0||motion&&now-stamp>budget)){idle(now/1000);stamp=now}
  if(!events.length&&!aim&&!dirty)return;
  g.clearRect(0,0,w,h);dirty=!!(aim||events.length);g.globalCompositeOperation='lighter';
  if(aim){line(g,[aim.p,aim.q],'#74faffaa',3);flare(g,...aim.q,26,'#8bfaff')}
  events=events.filter(e=>(now-e.start)<e.len);
  for(let e of events){
   let f=Math.max(0,(now-e.start)/e.len),[x,y]=e.p;g.save();g.globalAlpha=(1-f)**1.55;
   if(e.type==='landing'){g.translate(x,y);Summons.land(g,e.n,f,e.width)}else if(e.type==='shards'){if(now>=e.start)debris(e,f)}else if(e.type==='wind'||e.type==='contact'||e.type==='guard')wave(e,f);else if(e.type==='cast'){
    const rad=Math.min(w,h)*.17*(.4+Math.sin(f*Math.PI)*.66);g.globalAlpha=Math.sin(f*Math.PI);
    // Put the glow on each ring, not every tiny face of its satellites.
    g.shadowColor=e.color;
    for(let j=0;j<3;j++){
     let axis=(j-1)*.7+.25*Math.sin(f*tau),r=rad*(.9+j*.08),t=f*4*(j===1?-1:1),posts=[];
     const ca=Math.cos(axis),sa=Math.sin(axis);
     for(let k=0;k<=64;k++){
      let a=t+k*tau/64,z=.82*Math.sin(a),dist=4/(4-z),dx=Math.cos(a)*r*dist,dy=Math.sin(a)*.44*r*dist;
      let px=x+dx*ca-dy*sa,py=y+dx*sa+dy*ca;posts.push([px,py]);
      if(k<64&&!(k%16)){flare(g,px,py,Math.max(8,r/7),e.color);prism(g,px,py,a,Math.max(3,r/14),axis)}
     }
     g.shadowBlur=9;line(g,posts,j===1?'#fff':e.color,1.5);g.shadowBlur=0
    }
   }else if(e.type==='bolt'){
    const [a,b]=e.q;g.shadowColor=e.color;g.shadowBlur=14;
    for(let j=0;j<4;j++){let pts=[];for(let i=0;i<=16;i++){let m=i/16,n=Math.sin(Math.PI*m)*(rnd()-.5)*45;pts.push([x+(a-x)*m+n,y+(b-y)*m+n*.6])}line(g,pts,j?'#ffffff':e.color,j?1.5:8)}
   }else{
    const rad=Math.min(w,h)*.19*e.power;
    flare(g,x,y,rad*.95,e.color);flare(g,x,y,rad*.58,'#ffffff');g.strokeStyle=e.color;g.lineWidth=5*(1-f);
    g.beginPath();g.arc(x,y,rad*Math.sqrt(f),0,tau);g.stroke();
    for(let [a,b,d] of e.parts){let r=rad*(.6+b)*f**.63,X=Math.cos(a)*r,Y=Math.sin(a)*r+f*f*68;
     if(d>.84)prism(g,x+X,y+Y,a+f*12,4+b*8,.25);else line(g,[[x+X,y+Y],[x+X*1.22,y+Y*1.22]],b>.6?'#fff':e.color,1+d*2)}
   }g.restore();
  }
 }
 wake();return{refresh:()=>{stamp=-1},landing:(p,n,width)=>enqueue({type:'landing',p,n,width,start:performance.now(),len:560}),combat,shatter,burst,bolt,cast:(p,color)=>{if(p)enqueue({type:'cast',start:performance.now(),len:650,p,color})},aim:(p,q)=>{aim=p?{p,q}:null;wake()}}
})();

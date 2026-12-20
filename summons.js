'use strict';
// The portrait, sound motif, seal and caption all use the card number, including 0.
const Summons=(()=>{
 const profiles=[
  // Card, light, highlight, signature, focal height, title lines
  [13,'#35eaff','#ffde86','shield',.24,'Aegis Prime'],
  [14,'#66f4ff','#91c8ff','bastion',.16,'Primwall'],
  [15,'#ffb13a','#fff7ad','solar',.2,'Heliodor'],
  [37,'#d151ff','#ffa1f7','wings',.45,'Moth.exe'],
  [38,'#b779ff','#ff508b','dirge',.04,'Requiem Prime'],
  [39,'#ef38ef','#a37bff','scythe',.015,'Nullharvest'],
  [61,'#16e8bd','#ffce70','roots',.06,'The Drowned|Root'],
  [62,'#28cdff','#83ffef','current',.4,'Grandfathom'],
  [63,'#3af3ff','#b2f5ff','pressure',.1,'Pressure Saint'],
  [85,'#f5b642','#d39aff','echo',.105,'Mother of|Echoes'],
  [86,'#ffda74','#b3a2ff','organ',.26,'The First Hymn'],
  [87,'#ffcc56','#ecc0ff','signal',.012,'Saint Frequency'],
  [121,'#ffad48','#fff1b5','clock',.19,'Saint of|Small Hours'],
  [133,'#ffe08a','#bea0ff','constellation',.38,'The First Word'],
  [134,'#fa4999','#83ccff','twins',.13,'Duplex Wraith,|Twice-Born'],
  [135,'#8d73ff','#39f1ff','rewrite',.025,'Sable,|First Revision'],
  [141,'#2bd8ff','#a6bbff','surge',0,'Subject Zero'],
  [153,'#86a6ff','#ff944a','fall',.015,'Griever,|The Destroyer'],
  [0,'#ff633e','#ffda87','eclipse',.03,'The Eleventh|Day']
 ].map(([n,light,gold,kind,focus,title])=>({n,light,gold,kind,focus,title}));
 // Keep both the engine's card numbers and the ordinary gallery order stable.
 const voicePreview=new URLSearchParams(location.search).get('summons')==='voices';
 const byId=Object.fromEntries(profiles.map(d=>[d.n,d]));
 const gallery=voicePreview?[byId[135],byId[153],...profiles.filter(s=>s.n!==135&&s.n!==153)]:profiles;
 const {PI,min,max,abs,cos,sin}=Math,tau=PI*2;
 const sat=t=>min(1,max(0,t)),smooth=t=>(t=sat(t),t*t*(3-2*t));
 const widthFor=title=>Math.min(11.5,92/Math.max(...title.split('|').map(s=>s.length)));
 const length=(mode,n)=>mode==='quick'?Math.max(1580,legends[n][2]-190):3400;
 function glow(c,x,y,r,col,a=1,ratio=1){
  if(r<=0||a<=0)return;
  c.save();c.globalAlpha*=sat(a);c.translate(x,y);c.scale(1,ratio);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,col);g.addColorStop(.23,col+'86');g.addColorStop(.58,col+'22');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 function stroke(c,ink,width=1){
  c.lineWidth=width;c.strokeStyle=ink;c.stroke()
 }
 function arc(c,r,ink,width=1,a=0,b=tau,q=1){
  c.beginPath();c.ellipse(0,0,r,r*q,0,a,b);stroke(c,ink,width)
 }
 function path(c,points,ink,width){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
  stroke(c,ink,width)
 }
 function bolt(c,x,y,X,Y,t,col){
  const points=[x,y];
  for(let j=1;j<22;j++){
   const a=j/22,b=sin(j*743.9+Math.floor(t*12))*sin(a*PI);
   points.push(x+(X-x)*a+21*b,y+(Y-y)*a+14*b*cos(41*j))
  }
  points.push(X,Y);path(c,points,col+'47',7);path(c,points,col,1.5);path(c,points,'#fff',.5)
 }
 function bloom(c,n,r,f){
  for(let j=0;j<n;j++){
   c.save();c.rotate(tau*j/n);c.translate(0,-r);f(j);c.restore()
  }
 }
 // Local coordinates follow the focal point of each painting. These effects
 // animate continuously through the reveal and contract back into the card.
 function signature(c,{light:l,gold:g,kind},t){
  const beat=sin(t*4),spin=t*.26;
  c.save();c.lineJoin='round';
  switch(kind){
   case 'shield':
    for(const side of [-1,1]){
     c.save();c.scale(side,1);
     for(let j=0;j<7;j++){
      const h=73+j*21,w=338-j*22;
      const pts=[91,h-24,w,-177+35*j+beat*9,w-31,-120+34*j,99,h-11];
      path(c,pts,j%2?l:g,1.2);c.closePath();c.fillStyle=l+'22';c.fill();
      glow(c,w,-177+35*j,15,l,.7)
     }
     c.restore()
    }
    arc(c,139,g,1,PI,2*PI);arc(c,144,l+'91',2,PI,2*PI);break;
   case 'bastion':
    for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
     let x=i*51,y=j*59+(i%2)*29.5;
     if(abs(x)<130&&abs(y)<110)continue;
     c.save();c.translate(x,y);c.globalAlpha*=.1+.72*(.5+.5*cos(i-j*1.3+t*4))**3;
     const p=[];for(let k=0;k<7;k++)p.push(33*cos(k*PI/3),33*sin(k*PI/3));
     path(c,p,l,1.5);c.fillStyle=l+'25';c.fill();c.restore()
    }break;
   case 'solar':
    c.rotate(spin);arc(c,169,g,2);arc(c,163,l,5);
    bloom(c,48,178,j=>{let h=j%4?25:142+35*beat;path(c,[-6,0,0,-h,6,0],g+'ae',1.35);glow(c,0,0,j%4?7:24,l)});
    break;
   case 'wings':
    for(let j=0;j<56;j++){
     c.save();const s=j%2?-1:1,h=75+260*((j*.618+t*.27)%1);
     c.translate(s*h,sin(j*98+t)*h*.63-29);c.rotate(s*.63);
     c.scale(.34+.64*abs(cos(t*7+j)),1);c.fillStyle=j%3?l:g;
     c.beginPath();c.moveTo(0,5);c.lineTo(-9,-5);c.lineTo(-5,5);c.lineTo(0,1);c.lineTo(8,-6);c.lineTo(6,5);c.fill();c.restore()
    }break;
   case 'dirge':
    c.rotate(-.18);
    for(let j=0;j<6;j++){
     const y=86+j*32;c.save();c.translate(0,y);arc(c,194+sin(t*3+j)*38,j%2?l:g,1.1,spin+j,spin+j+4.8,.21);c.restore()
    }
    glow(c,0,108,320,g,.53,.025);break;
   case 'scythe':
    c.rotate(t*1.8);
    bloom(c,3,0,j=>{
     c.beginPath();c.moveTo(60,98);c.bezierCurveTo(264,79,198,-161,10,-242);c.bezierCurveTo(240,-100,135,51,60,98);
     c.fillStyle=l+'65';c.fill();stroke(c,j?g:l,2);glow(c,10,-242,24,l)
    });break;
   case 'roots':
    for(let j=0;j<21;j++){
     c.save();c.scale(j%2?1:-1,1);
     const x=103+(j*34)%197,y=-220+380*sin(j);
     c.beginPath();c.moveTo(127+j*5,420);c.bezierCurveTo(x-122,221,x+132,75,x+11*beat,y);
     stroke(c,l+'44',5);stroke(c,g+'aa',.84);glow(c,x+11*beat,y,10,l);c.restore()
    }break;
   case 'current':
    for(let j=0;j<24;j++){
     const y=110+8*j;c.beginPath();c.moveTo(-480,y);
     c.bezierCurveTo(-170,y+154*sin(t+j*.11),134,y-210,490,y+103*cos(j*.14+t));stroke(c,j%6?l+'64':g,1)
    }break;
   case 'pressure':
    for(let j=0;j<58;j++){
     const x=(j%2?-1:1)*(112+173*abs(cos(j*8))+12*sin(t*3+j)),y=357-((j*52+107*t)%600);
     const r=2+8*(.5+.5*cos(j*37));c.save();c.translate(x,y);
     arc(c,r,l+'82',.76);arc(c,r*.75,g,1.25,3.6,5.1);c.restore()
    }
    break;
   case 'echo':
    for(let j=0;j<5;j++){
     const u=(j*.2+t*.31)%1;c.save();c.globalAlpha*=1-u;
     arc(c,101+201*u,j%2?g:l,j%2?1.5:3);c.restore()
    }break;
   case 'organ':
    for(let j=-14;j<=14;j++){
     if(abs(j)<5)continue;
     const x=j*21,y=102-60*cos(j*3+t*3)-14*abs(j);
     glow(c,x,99,11,l,.57,26);path(c,[x,380,x,y],g,2);glow(c,x,y,13,l)
    }break;
   case 'signal':
    for(let j=-57;j<=57;j++){
     const x=j*7,h=4+abs(sin(x*.053+t*4)*cos(x*.11+t*5))*52;
     path(c,[x,91-h,x,91+h],j%5?l:g,1.4)
    }
    glow(c,0,91,365,l,.4,.045);break;
   case 'clock':
    c.rotate(-spin);
    arc(c,181,l,1.6);arc(c,192,l,.5);
    bloom(c,60,181,j=>{path(c,[0,0,0,j%5?7:21],g,j%5?1.2:3);if(!(j%5))glow(c,0,0,14,l)});
    c.rotate(t*1.7);path(c,[0,-126,0,-165],g,3);glow(c,0,-157,25,l);break;
   case 'constellation':
    c.rotate(spin);
    for(let j=0;j<12;j++){
     const a=j*PI/6,r=185+23*sin(t*2+j);
     path(c,[r*cos(a),r*sin(a),272*cos(a+.22),272*sin(a+.22),149*cos(a+.46),149*sin(a+.46)],g+'c9',1.3);
     glow(c,r*cos(a),r*sin(a),21,l);glow(c,r*cos(a),r*sin(a),37,g,.9,.06)
    }break;
   case 'twins':
    for(const s of [-1,1]){
     c.save();c.translate(79*s,0);c.rotate(s*spin);
     for(let j=0;j<4;j++)arc(c,148+9*j,s>0?l:g,j===0?3:.76,j*.8,j*.8+4.6);
     c.restore()
    }break;
   case 'rewrite':
    c.rotate(.7);
    for(let j=0;j<22;j++){
     const y=480-(t*370+j*129)%960,x=-305+j*30;
     path(c,[x,y,x,y-130],j%2?l:g,j%4?.9:3);glow(c,x,y,13,l)
    }break;
   case 'surge':
    for(const s of [-1,1]){
     bolt(c,s*314,-201,s*133,94,t,l);bolt(c,s*133,94,s*260,301,t+.35,g);glow(c,s*133,94,38,l)
    }break;
   case 'breach-echo':
    for(let j=0;j<18;j++){
     c.rotate(tau/18);
     const r=175+36*cos(j*5+t*4),x=r+50+30*sin(t*2+j);
     const points=[r,0,x,-34,x+36,14,r,0];
     c.beginPath();c.moveTo(r,0);c.lineTo(x,-34);c.lineTo(x+36,14);
     c.fillStyle='#b168ff46';c.fill();path(c,points,g,1.2);
     path(c,[r,0,x,1,x+36,14],l,2);glow(c,x,-34,24,l)
    }break;
   case 'breach-abyss':
    for(let j=0;j<12;j++){
     const side=j%2?1:-1,r=155+13*j;
     c.beginPath();c.moveTo(side*75,345);
     for(let k=1;k<=60;k++){
      const f=k/60,x=side*(70+(r-70)*sin(f*2.1)+18*sin(7*f+j+t*3)),y=345-f*(380+j*23);
      c.lineTo(x,y)
     }
     c.strokeStyle=l+'7a';c.lineWidth=7;c.stroke();c.strokeStyle=g;c.lineWidth=1;c.stroke();
     const q=(j*.324+t*.46)%1;
     glow(c,side*r,330-q*630,12,g,sin(PI*q))
    }break;
   case 'breach-ruin':
    // Two counter-rotating, broken solar rings shed burning fragments.
    for(const dir of [-1,1]){
     c.save();c.rotate(dir*t*.38);
     const radius=dir<0?252:224;
     for(let i=0;i<12;i++){
      c.rotate(tau/12);
      const r=radius+8*sin(i*7+t*3);
      arc(c,r,l,2,0,.39);arc(c,r+6,g,1,0,.26);
      glow(c,r,0,19,g,.9);
      path(c,[r,0,r+17,4,r+48+15*beat,23,r+6,12,r,0],g,1.8)
     }
     c.restore()
    }
    for(let j=0;j<42;j++){
     const q=(j*.618+t*.43)%1,x=(j%2?1:-1)*(117+j%13*17+sin(t*3+j)*18),y=327-q*670;
     glow(c,x,y,13*sin(PI*q),g);path(c,[x,y,x-4,y+22],l,1.8)
    }break;
   case 'fall':
    for(let j=0;j<53;j++){
     const x=sin(j*583)*335,y=(j*147+t*(j%3?377:550))%747-330;
     if(abs(x)<96&&y<145)continue;
     path(c,[x+9,y-62,x,y],j%4?l+'a3':g,1.1+j%3);glow(c,x,y,9,g)
    }break;
   case 'eclipse':
    c.rotate(-.24);arc(c,168,l,4);arc(c,172,g,1.3);arc(c,331,l,2,0,tau,.2);
    glow(c,-165,0,190,g,.8,.035);glow(c,163,0,210,l,1,.08);
    c.rotate(-t);bloom(c,11,168,()=>glow(c,0,0,24,l,.95));break
  }
  c.restore()
 }
 // Each seal has its own number of trails, winding, inclination and
 // release point. The same pattern regathers at its actual board seat.
 const arrivals={
  shield:[6,0,.82,.67],bastion:[4,.16,.68,.62],solar:[12,-.38,1,.56],
  wings:[2,1.25,.58,.62],dirge:[7,-.66,.47,.57],scythe:[3,-1.5,.81,.67],
  roots:[9,.3,.58,.56],current:[5,1.16,.36,.59],pressure:[8,-.66,.61,.65],
  echo:[3,.84,.46,.58],organ:[11,0,.5,.65],signal:[6,1,.85,.57],
  clock:[12,.25,.73,.64],constellation:[8,.43,.86,.57],twins:[2,-1.33,.74,.56],
  rewrite:[4,-1,.96,.64],surge:[7,1.25,.54,.58],fall:[5,.18,.64,.65],eclipse:[13,-.33,.98,.54]
 };
 function procession(c,s,k,center,dest,size){
  const [count,turn,tilt,start]=arrivals[byId[s.n].kind];
  if(k<start)return;
  const u=smooth((k-start)/(1-start)),travel=smooth((k-.8)/.19);
  const [x,y]=center.map((v,i)=>v+(dest[i]-v)*travel);
  const r=size*(.46-.32*u),angle=turn*tau*u;
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
  c.globalAlpha=sin(PI*u)*.84;
  for(let j=0;j<count;j++){
   const a=j*tau/count+angle,points=[];
   for(let m=0;m<=12;m++){
    const f=m/12,b=a-turn*f*1.18,d=r*(1+f*.35);
    points.push(d*cos(b),d*tilt*sin(b)-size*f*.12*(1-travel))
   }
   path(c,points,j%2?s.gold:s.light,size*.003);
   glow(c,points[0],points[1],size*.041,s.gold);
   glow(c,points[0],points[1],size*.013,'#ffffff')
  }
  c.restore()
 }
 function land(c,n,f,width){
  const spec=byId[n];if(!spec)return;
  const [count,turn,tilt]=arrivals[spec.kind],u=1-(1-f)**3;
  c.save();c.scale(width/600,width/600);
  c.globalAlpha=(1-f)**1.5*.88;c.rotate(turn*f*.43);
  signature(c,spec,3.4+f);
  c.scale(1,tilt);
  for(let j=0;j<count;j++){
   const a=tau*j/count+turn*u;
   arc(c,285+155*u,j%2?spec.light:spec.gold,5,a,a+tau/count*.72);
   glow(c,cos(a)*(285+155*u),sin(a)*(285+155*u),21,spec.light)
  }
  c.restore()
 }
 function atmosphere(c,s,k,t,w,h,x,y,size){
  c.save();
  c.translate(x,y);c.globalCompositeOperation='lighter';
  const light=s.light,edge=s.gold,build=smooth(k/.19),exit=smooth((k-.78)/.22);
  const pop=Math.exp(-(((k-.18)*18)**2)),collapse=Math.exp(-(((k-.85)*21)**2));
  const intensity=build*(1-exit);
  glow(c,0,0,size*(.8+pop),light,.07*intensity+pop*.65+collapse*.84);
  glow(c,0,0,w,edge,pop*.96+collapse,.017);
  c.save();
  const z=size/650*(.56+build*.44+pop*.24-exit*.51);
  c.scale(z,z);c.globalAlpha=intensity*.85;
  signature(c,s,t);c.restore();
  // Three layers of drifting debris and outward-moving streaks on the two transients.
  for(let i=0;i<98;i++){
   const a=i*2.39996,depth=(i%7+2)/8,ratio=i*.618034%1;
   const r=(.24+((ratio+t*.034+build*.2)%1))*(1-.76*exit);
   const X=cos(a)*r*w,Y=sin(a)*r*h-t*21*depth;
   c.globalAlpha=intensity*depth*(.56+.4*sin(i+t*4));
   const col=i%3?light:edge;
   if(i%7===0)glow(c,X,Y,6*depth,col);
   path(c,[X,Y,X+1+cos(a)*pop*89,Y+depth*4+sin(a)*pop*89],col,.45+depth*1.5)
  }
  c.restore()
 }
 let cancel=null;
 function play(n,side,source,target,mode){
  const foil=[61,135,153].includes(n)&&typeof battlePrint==='function'&&Breach.edition(n,battlePrint(n,side));
  const spec=foil?{...byId[n],kind:'breach-'+foil.skin,light:foil.color,gold:n===153?'#ffca57':n===135?'#ffe0ff':'#a3fff7',focus:.04}:byId[n],d=D[n],line=legends[n]?.[0];
  if(!spec||mode==='off'||document.hidden)return false;
  cancel?.();
  const ms=length(mode,n),motion=prefs.motion,quick=mode==='quick',stage=document.createElement('section');
  stage.id='summoning';stage.className=motion?'':'still';
  stage.setAttribute('role','dialog');stage.setAttribute('aria-label',d.name+' summoned');
  const poster=foil?Breach.poster(foil):art(n),name=spec.title.replace('|','<br>');
  stage.style.cssText='--light:'+spec.light+';--accent:'+spec.gold+';--art:url('+poster+');--focus:'+spec.focus*100+'%;--scale:'+widthFor(spec.title)+';--ms:'+ms+'ms';
  stage.innerHTML='<div class="sm-light"></div><div class="sm-scene"><div class="sm-wall"></div><div class="sm-art"><img src="'+poster+'" alt="">'+
   (!foil&&motion&&prefs.animated!==false?'<video muted playsinline preload="auto" poster="'+poster+'" src="art/summons/'+n+'.mp4"></video>':'')+
   '</div><div class="sm-fade"></div></div><canvas aria-hidden="true"></canvas>'+
   '<div class="sm-text"><div class="sm-seal"><svg viewBox="-5 -5 110 110"><path d="'+pulse.seal(n)+'"/></svg></div>'+
   '<div class="sm-rank">'+d.f+' <i></i> '+(foil?'Breach · '+foil.reward+' Foil':d.secret?'Secret Rare':'Legendary')+'</div><h1>'+name+'</h1>'+
   '<div class="sm-rule"></div><p>“'+line+'”</p></div><div class="sm-frame"></div>'+
   (motion?'<div class="sm-flight">'+card(n,null,true,false,side)+'</div>':'')+
   '<button type="button" class="small sm-skip" aria-label="Skip summon">Skip »</button>';
  const canvas=stage.querySelector('canvas'),c=canvas.getContext('2d'),skip=stage.querySelector('button'),video=stage.querySelector('video');
  const flight=stage.querySelector('.sm-flight'),arena=$('#arena'),prior=arena.inert;
  const paused=$$('#board video').filter(v=>!v.paused);
  const start=performance.now();
  let done=false,landing,raf,limit,voiceTimer,voice,flash=false;
  const token={cancelled:false};
  // Match the perceived level of the processed cast while preserving clean speech dynamics.
  const dialogue=!!d.voiceClip;
  return new Promise(resolve=>{
   function end(skipped=true){
    if(done)return;
    done=true;cancel=null;token.cancelled=true;
    clearTimeout(limit);clearTimeout(voiceTimer);cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange',visibility);
    if(skipped){voice?.then(src=>src?.stop()).catch(()=>{});audio.releaseVoice()}
    if(video){video.onplaying=video.onerror=null;video.pause();video.removeAttribute('src');video.load()}
    stage.remove();document.body.classList.remove('summoning');arena.inert=prior;
    for(const v of paused)if(v.isConnected&&!document.hidden)v.play().catch(()=>{});
    if(!skipped&&landing&&motion&&target?.isConnected)VFX.landing(center(target),n,target.offsetWidth);
    resolve(true)
   }
   function visibility(){if(document.hidden)end()}
   cancel=end;
   try{
    paused.forEach(v=>v.pause());arena.inert=true;
    document.body.classList.add('summoning');document.body.append(stage);
    skip.onclick=e=>{e.stopPropagation();end()};skip.focus({preventScroll:true});
    document.addEventListener('visibilitychange',visibility);
    limit=setTimeout(()=>end(false),ms+80);
    audio.prepare('summon-'+n);
    voiceTimer=setTimeout(()=>{voice=audio.play('summon-'+n,0,1,dialogue?1.6:1,token).catch(()=>null)},quick?0:dialogue?520:335);
    if(video){
     // Keep the painting visible until a decoded frame is ready, even on slow connections.
     video.muted=true;
     video.onplaying=()=>video.classList.add('ready');
     video.onerror=()=>video.remove();
     video.play().catch(()=>video.remove())
    }
    if(motion){
     const w=innerWidth,h=innerHeight,vertical=w/h<.84;
     const x=w*(vertical?.5:.705),y=h*(vertical?.315:.43),size=min(w*(vertical?1.02:.55),h*.93);
     const r=min(2.5,devicePixelRatio,Math.sqrt(2600000/(w*h)));
     canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
     // Paint the card at twice its base size so the flying text and foil stay crisp.
     const frame=(p,k,angle,alpha,offset)=>({transform:'translate3d('+p[0]+'px,'+p[1]+'px,0) translate(-50%,-50%) perspective(800px) rotateY('+angle+'deg) scale('+(k/2)+')',opacity:alpha,offset});
     const lift=[w*.5,h*.47],dest=target?center(target):lift;
     landing=true;
     const unit=target?2*target.getBoundingClientRect().width/flight.offsetWidth:1;
     flight.animate([frame(source,.84,side?108:-28,1,0),frame(lift,1.51,3,1,.112),frame(lift,2.63,-13,0,.19),
       frame([x,y],2.43,17,0,.784),frame([x,y],1.52,-5,1,.87),frame(dest,unit,0,1,.991),frame(dest,unit,0,1,1)],{duration:ms,fill:'both'});
     audio.play('draw',pan(source),.77,.63);
     function draw(now){
      if(done)return;
      try{
       const t=max(0,(now-start)/1000),k=sat(t*1000/ms);
       if(k>=1)return end(false);
       if(k>.17&&!flash){
        flash=true;
        if(prefs.haptics&&navigator.vibrate)navigator.vibrate(23)
       }
       if(c){
        c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);
        atmosphere(c,spec,k,t,w,h,x,y,size);
        procession(c,spec,k,[x,y],dest,size)
       }
       raf=requestAnimationFrame(draw)
      }catch(e){console.warn('Summon stopped',e);end()}
     }
     raf=requestAnimationFrame(draw)
    }
   }catch(e){console.warn('Summon unavailable',e);end()}
  })
 }
 function skip(){if(!cancel)return false;cancel();return true}
 // Interactive preview. Use the battle engine's normal play and seating logic.
 let selected=0,actor=0,pace='full',scroll=0;
 function menu(){
  clearTimeout(aiTimer);$('#sm-dock')?.remove();
  const root=document.createElement('main');root.id='summon-picker';
  root.innerHTML='<div class="sp-wrap"><header><a href="./" target="_top">‹ Home</a><span>SIGNALFALL &nbsp; / &nbsp; ECLIPSE</span><button id="sp-sound"></button></header>'+
   '<div class="sp-intro"><div><h1>Legendary summons</h1><p>'+(voicePreview?'Voice test 04 · Sable and Griever. Select a card to listen.':'Choose a card to see its entrance. Preview plays are never saved.')+'</p></div>'+
   '<div class="sp-switch"><button id="sp-side"></button><button id="sp-speed"></button></div></div>'+
   '<div class="sp-list">'+gallery.map((s,j)=>'<button data-show="'+j+'" style="--light:'+s.light+';--art:url('+art(s.n)+');--focus:'+s.focus*100+'%"><span>'+D[s.n].f+'</span><b>'+D[s.n].name+'</b></button>').join('')+'</div></div>';
  document.body.append(root);$('#arena').inert=true;document.body.classList.add('core-browsing');
  $$('#board video').forEach(v=>v.pause());
  function update(){
   $('#sp-side').textContent=actor?'Enemy side':'Your side';
   $('#sp-speed').textContent=pace==='full'?'Full length':'Quick';
   $('#sp-sound').textContent=prefs.sound?'Sound on':'Sound off'
  }
  $('#sp-speed').onclick=()=>{pace=pace==='full'?'quick':'full';update()};
  $('#sp-side').onclick=()=>{actor=1-actor;update()};
  $('#sp-sound').onclick=()=>{prefs.sound=!prefs.sound;audio.volumes();update();if(prefs.sound)audio.play('select')};
  update();root.scrollTop=scroll;
  root.onclick=e=>{
   e.stopPropagation();const tile=e.target.closest('[data-show]');if(!tile)return;
   scroll=root.scrollTop;root.remove();document.body.classList.remove('core-browsing');demo(+tile.dataset.show)
  }
 }
 function setup(n,i){
  opening();B.active=i;B.log=['Summon preview'];
  B.sides.forEach((s,j)=>{s.field=[];s.hand=j===i?[1,4,n,19,2]:[25,26,27,28];s.relics={};s.core=30;s.bw=5;s.turn=5});
  return {type:'play',handIndex:2}
 }
 async function demo(index){
  $('#sm-dock')?.remove();selected=index;const spec=gallery[index];
  const action=setup(spec.n,actor);
  prefs.summons=pace;$('#arena').inert=true;render();
  busy=true;audio.prepare('summon-'+spec.n);
  await wait(210);busy=false;
  await execute(action,1);
  const bar=document.createElement('div');bar.id='sm-dock';
  bar.innerHTML='<button>All summons</button><button>Replay</button><button>Next ›</button>';
  document.body.append(bar);
  bar.onclick=e=>{e.stopPropagation();const el=e.target.closest('button');if(!el)return;
   if(el===bar.firstElementChild)menu();else demo((selected+(el===bar.lastElementChild?1:0))%gallery.length)
  };
  bar.firstElementChild.focus({preventScroll:true})
 }
 return {profiles,gallery,byId,length,play,skip,menu,setup,signature,land,procession}
})();

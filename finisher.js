'use strict';
// All distances on the stage are in the Core renderer's 240-unit local space.
// A single clock drives the lens, fracture, compression, shock front and audio.
const CoreBreak=(()=>{
 const {PI,cos,sin,max,min,hypot}=Math,tau=PI*2;
 const clamp=x=>max(0,min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,k)=>a+(b-a)*k;
 const hit=1.78,duration=2.82;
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
 function phase(t){
  const release=clamp((t-hit)/1.04),zoom=ease(t/.72)*(1-ease(release/.78));
  return {zoom,spread:ease((t-.24)/.94),pull:ease((t-1.25)/.48)**2,release}
 }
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
 function paint(c,lens,t,range){
  const {spread,pull,release}=phase(t),{p,style}=lens,charge=spread*(1-pull);
  const radians=styles[style].spin;
  const shock=t>=hit,blast=shock?(1-release)**4:0;
  const r=shock?15+range*(1-(1-release)**3):1;
  c.save();c.globalAlpha=(1-.75*spread)*(1-.6*pull);
  lens.mount(c,false);c.restore();
  if(!shock){
   glow(c,0,0,135,p[2],.36+charge*.5);
   signature(c,style,p,t,(72+spread*21)*(1-.955*pull),charge);
   if(charge>.08){
    c.save();c.rotate(-t*.32);c.globalAlpha=charge*.88;
    const radius=101*(1-.95*pull);
    ring(c,radius,p[3],.37);ring(c,radius*.96,p[4]+'80',.52);
    for(let j=0;j<6;j++){
     c.rotate(tau/6);c.beginPath();c.arc(0,0,radius,0,.39);c.lineWidth=1;c.strokeStyle=p[4];c.stroke()
    }
    c.restore()
   }
   if(pull<1)lens.pieces(c,t,spread,pull,radians);
   const star=charge*ease((t-.52)/.54);
   glow(c,0,-1,60,p[3],star);glow(c,0,0,170,p[4],star,.023);
   glow(c,0,0,25,p[5],star,.45);
   if(t>1.06){
    const dark=ease((t-1.06)/.33),size=16*dark*(1-.9*pull);
    c.save();c.translate(0,-1);c.rotate(-.26);
    glow(c,0,0,size*2.4,p[4],dark);glow(c,0,0,6*size,p[3],dark,.085);
    c.fillStyle='#020211';c.beginPath();c.arc(0,0,size,0,tau);c.fill();
    ring(c,size,p[5],1.1);ring(c,size*1.14,p[4],.5);ring(c,size*2.5,p[5],.88,.12);c.restore()
   }
  }
  c.save();c.globalAlpha=1-.78*spread+.12*release;lens.mount(c,true);c.restore();
  if(shock){
   glow(c,0,0,186,p[2],blast);glow(c,0,0,105,p[4],blast);glow(c,0,0,360,p[5],blast,.042);
   signature(c,style,p,t,12+r*.95,blast);
   wave(c,p,r,1-ease((release-.19)/.63))
  }
  c.save();c.globalCompositeOperation='lighter';
  const wind=clamp((t-.13)/1.6);
  for(let j=0;j<122;j++){
   const speed=.5+.5*sin(j*347),f=(j*.61803+wind*(.51+speed*.58))%1;
   const dist=shock?r*(.24+speed*.86):mix(226,20,f)*(1-pull*.99);
   const a=j*2.39996+(shock?release*.52:f*.41+pull*.4)*radians;
   const x=cos(a)*dist,y=sin(a)*dist;
   const len=shock?(1-release)*(.04*r+8)*speed:1+5*wind+22*pull;
   c.globalAlpha=shock?(1-release)**2:sin(PI*f)**2*spread;
   c.strokeStyle=j%3?p[4]:p[3];c.lineWidth=.27+speed**5*1.3;
   c.beginPath();c.moveTo(x,y);c.lineTo(x+len*cos(a+.18*radians),y+len*sin(a+.18*radians));c.stroke();
  }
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
  const span=rect.width*1.56;
  let w,h,scale,started,raf,timer,stopSound,done=false,shook=false;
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
     if(!started){
      started=now;
      try{stopSound=audio.collapse(style,hit)}catch{}
     }
     const t=(now-started)/1000;
     if(t>=duration)return finish();
     if(w!==innerWidth||h!==innerHeight){
      w=innerWidth;h=innerHeight;scale=min(2,devicePixelRatio,Math.sqrt(1650000/(w*h)));
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
     }
     const {zoom,release}=phase(t);
     const x0=anchor[0]*w,y0=anchor[1]*h,edge=min(w,h);
     const burst=t>=hit?(1-release)**6:0,shake=edge*.013*burst;
     const x=mix(x0,w*.5,zoom)+shake*cos(t*132),y=mix(y0,h*.49,zoom)+shake*sin(t*96);
     const diameter=mix(span,edge*.92,zoom),z=diameter/span;
     // Project the board and crystal about exactly the same point.
     arena.style.transform='translate3d('+(x-x0*z)+'px,'+(y-y0*z)+'px,0) scale('+z+')';
     ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
     const v=ctx.createRadialGradient(x,y,0,x,y,edge*.81);
     v.addColorStop(0,'#01010bb0');v.addColorStop(.6,'#03061ae0');v.addColorStop(1,'#01020bf9');
     ctx.fillStyle=v;ctx.globalAlpha=.97*zoom;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
     ctx.save();ctx.translate(x,y);ctx.scale(diameter/240,diameter/240);
     paint(ctx,lens,t,hypot(max(x,w-x),max(y,h-y))*254/diameter);
     ctx.restore();
     if(t>=hit&&!shook){
      shook=true;if(prefs.haptics&&navigator.vibrate)navigator.vibrate([68,45,24])
     }
     if(release>.63){
      ctx.fillStyle='#030615';ctx.globalAlpha=ease((release-.63)/.37);ctx.fillRect(0,0,w,h)
     }
     raf=requestAnimationFrame(frame)
    }catch(e){console.warn('Core finisher interrupted',e);finish()}
   }
   document.body.classList.add('core-breaking');document.body.append(stage);
   arena.style.transformOrigin='0 0';arena.inert=true;target.style.visibility='hidden';
   skip.onclick=finish;skip.focus({preventScroll:true});
   document.addEventListener('visibilitychange',visibility);
   timer=setTimeout(finish,duration*1000+900);
   if(document.hidden)finish();else raf=requestAnimationFrame(frame)
  })
 }
 // This standalone sandbox runs an actual lethal action. No saves or rewards.
 let skin='void',targetSide=1;
 function selection(){return targetSide?[null,skin]:[skin,null]}
 function menu(){
  clearVerdict();clearTimeout(aiTimer);audio.resumeBattle();busy=false;
  $('#shade').hidden=true;$('#modal').replaceChildren();$('#arena').inert=true;
  document.body.classList.add('core-browsing');
  $$('#board video').forEach(v=>v.pause());
  const box=document.createElement('section');box.id='break-preview';
  box.innerHTML='<div class="br-sheet"><div class="br-head"><a href="./">‹ Home</a><span>SIGNALFALL &nbsp; / &nbsp; ECLIPSE</span><button class="br-audio"></button></div>'+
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
 return {phase,paint,styles,hit,duration,play,selection,menu,startDemo,signature}
})();

'use strict';
// Each seal carries its own independent sequence of rolls through to PROFILE.open.
// Keep the inventory transaction deferred until the wrapper has actually torn.
const RelicBox=(()=>{
 const seals=Covers.seals;
 function deal(entropy=arr=>crypto.getRandomValues(arr)){
  return seals.map(([name,color,path])=>{
   const values=entropy(new Uint32Array(64));let index=0;
   return {name,color,path,random(){
    if(index>=values.length)throw Error('Unexpected number of pack rolls');
    return values[index++]/4294967296
   }}
  })
 }
 function start({stage,audio,on,calm,signal,select,ready,opener}){
  const el=stage.querySelector('.relic'),chest=el.querySelector('.r-chest'),lid=el.querySelector('.r-lid');
  const hand=el.querySelector('.r-hand'),picks=deal();
  el.dataset.case=opener.closest('[data-case]').dataset.case;
  const palette=getComputedStyle(el);
  const energy=palette.getPropertyValue('--energy').trim(),aura=palette.getPropertyValue('--aura').trim();
  const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d');
  let state='arrival',epoch=0,focus=-1,frame,W,H,srcX,srcY,unit;
  const seeds=Array.from({length:156},(_,i)=>[i*2.4,Math.random(),Math.random(),Math.random()]);
  let buttons=[];
  const animate=(obj,frames,duration,delay=0,easing='cubic-bezier(.16,.8,.22,1)')=>{
   if(calm)return;
   return obj.animate(frames,{duration,delay,easing,fill:'backwards'})
  };
  function fit(){
   const d=Math.min(1.6,devicePixelRatio||1);
   W=el.clientWidth;H=el.clientHeight;canvas.width=W*d;canvas.height=H*d;ctx.scale(d,d);
   srcX=W*.5;srcY=chest.offsetTop+chest.offsetHeight*.13;unit=chest.offsetWidth;
  }
  function light(x,y,w,h,color,alpha){
   ctx.save();ctx.translate(x,y);ctx.scale(w,h);ctx.globalAlpha=alpha;
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,color);grad.addColorStop(1,color+'00');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  let last=-100;
  function particles(t){
   if(signal.aborted||state==='away')return;
   if(!calm)frame=requestAnimationFrame(particles);
   if(t-last<(state==='arrival'?15:32)||document.hidden)return;
   last=t;
   const age=calm?4000:t-epoch,delta=age-650,u=unit;
   const color=picks[focus]?.color||energy;
   ctx.clearRect(0,0,W,H);ctx.save();ctx.globalCompositeOperation='lighter';
   const bloom=Math.max(0,1-Math.abs(delta-80)/450),power=Math.min(1,Math.max(0,delta/370));
   light(srcX,srcY,u*.91,u*.67,aura,.24+.42*power);
   light(srcX,srcY,u*(.85+bloom),u*(.06+bloom*.19),color,.3+.68*power);
   if(delta>0){
    ctx.save();ctx.translate(srcX,srcY);
    const rays=ctx.createLinearGradient(0,0,0,-H*.55);
    rays.addColorStop(0,color+'91');rays.addColorStop(.52,color+'20');rays.addColorStop(1,color+'00');
    ctx.fillStyle=rays;
    for(let i=0;i<26;i++){
     const [a,b,l,d]=seeds[i],x=(b-.5)*u*.76,tip=x*2.25+Math.sin(a+age*.0006)*u*.08;
     ctx.globalAlpha=(.11+.35*l+.19*bloom)*power;
     ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(tip,-H*.58);ctx.lineTo(tip+u*(.012+d*.12),-H*.58);ctx.lineTo(x+u*.019,0);ctx.fill()
    }
    ctx.restore()
   }
   for(const [a,b,l,d] of seeds){
    const p=(l+age*.00012*(1+d))%1;
    let x=W*b,y=H*(1-p);
    if(b<.61&&delta>0){
     x=srcX+Math.sin(a+.21*p)*(.22+.74*p)*u*d;y=srcY-p*H*.63;
     if(delta<1450){const v=1-(1-delta/1450)**3;x=srcX+Math.cos(a)*u*.88*v*d;y=srcY-H*.75*l*v+H*.19*v*v}
    }
    ctx.globalAlpha=(.25+.7*d)*(.74+.26*Math.sin(a+age*.003));
    ctx.fillStyle=l>.53?'#e8faff':color;ctx.fillRect(x,y,1+2*d,1+2*d+bloom*12*d);
    if(d>.8)light(x,y,9,9,color,.43)
   }
   ctx.restore()
  }
  // All seals in the same set sound alike, regardless of their contents.
  // Pan by on-screen position so the two rows on phones sound right too.
  let lastHover=-Infinity;
  function mark(i){
   if(state!=='ready'||focus===i)return;
   focus=i;el.style.setProperty('--beam',picks[i]?.color||energy);
   buttons.forEach((b,j)=>b.classList.toggle('highlight',i===j));
   const now=performance.now();
   if(i<0||now-lastHover<90)return;
   lastHover=now;
   const rect=buttons[i].getBoundingClientRect();
   const pan=((rect.left+rect.width/2)/W-.5)*1.32;
   const edition=el.dataset.case;
   audio.resume();
   audio.play('hover-'+edition,.93+Math.random()*.055,pan,edition==='e1'?.54:.45)
  }
  function show(){
   state='ready';el.classList.add('ready');
   buttons.forEach(b=>b.disabled=false);ready()
  }
  async function choose(i){
   if(state!=='ready')return;
   state='taking';audio.resume();audio.play('pick',1,(i-2)*.16);
   el.classList.remove('ready');
   if(!calm)haptic(12);
   const picked=buttons[i],node=picked.querySelector('img');
   const box=node.getBoundingClientRect(),target=stage.querySelector('.v-object').getBoundingClientRect();
   for(const [j,b] of buttons.entries()){
    b.disabled=true;
    if(i===j)continue;
    const r=b.getBoundingClientRect();
    const drop=animate(b,[{opacity:1},{transform:'translate('+(srcX-r.left-r.width/2)+'px,'+(srcY-r.top)+'px) scale(.18) rotateY(75deg)',opacity:0}],365,0,'ease-in');
    if(drop)drop.onfinish=()=>b.style.visibility='hidden'
   }
   picked.style.visibility='hidden';
   const hero=el.querySelector('.r-hero');
   hero.replaceChildren(node);
   const x=box.left+box.width/2-W/2,y=box.top+box.height/2-target.top-target.height/2;
   const scale=picked.offsetWidth/target.width;
   const fly=animate(hero,[
    {transform:'translate('+x+'px,'+y+'px) rotate('+getComputedStyle(picked).getPropertyValue('--tilt')+') scale('+scale+')'},
    {transform:'translate('+x*.22+'px,'+(-.05*H)+'px) rotateY('+(i<2?28:-28)+'deg) scale(1.035)',offset:.68},
    {transform:'none'}],640,0,'cubic-bezier(.26,.04,.17,1)');
   el.classList.add('leaving');
   if(fly)await fly.finished.catch(()=>{});
   if(signal.aborted)return;
   state='away';cancelAnimationFrame(frame);el.hidden=true;
   select(picks[i],node)
  }
  async function run(){
   el.hidden=false;el.className='relic loading';el.style.removeProperty('--beam');hand.replaceChildren();
   el.querySelector('.r-hero').replaceChildren();
   const bg=new Image(),caseArt=new Image();bg.src='vault.webp';caseArt.src='reliquary-'+el.dataset.case+'.webp';
   const set=el.dataset.case;
   // Decode the selected edition only. Each original image follows its seal into the tear renderer.
   const prints=picks.map((seal,i)=>{
    const pic=new Image();pic.src=Covers.src(set,i);pic.alt='';pic.draggable=false;
    seal.cover=CARD[Covers.series[set].ids[i]].name;
    return pic
   });
   await Promise.all([...prints,caseArt,bg].map(pic=>pic.decode().catch(()=>null)));
   if(signal.aborted)return;
   if(prints.some(pic=>!pic.naturalWidth)||!caseArt.naturalWidth){ready(true);return}
   buttons=picks.map((seal,i)=>{
    const button=document.createElement('button');
    button.className='r-choice';button.disabled=true;
    button.setAttribute('aria-label','Choose '+seal.name+' pack, '+(i+1)+' of 5, '+seal.cover+' cover');
    button.style.cssText='--gem:'+seal.color+';--i:'+i;
    const wrap=document.createElement('span'),surface=document.createElement('span');
    surface.append(prints[i]);wrap.append(surface);button.append(wrap);hand.append(button);
    on(button,'pointerenter',e=>{if(e.pointerType!=='touch')mark(i)});
    on(button,'pointerleave',()=>{if(focus===i)mark(-1)});
    on(button,'focus',()=>mark(i));on(button,'blur',()=>{if(focus===i)mark(-1)});
    on(button,'click',()=>choose(i));
    return button
   });
   el.classList.remove('loading');
   fit();epoch=performance.now();particles(epoch);audio.play('unlock');
   if(calm){show();return}
   const rect=chest.getBoundingClientRect(),raise=H*.54-(rect.top+rect.height*.4);
   const pos='translateY('+raise+'px) scale('+Math.min(1.31,W*.94/unit)+')';
   animate(chest,[
    {transform:pos+' translateY(8%)',opacity:0},
    {transform:pos,opacity:1,offset:.24},
    {transform:pos+' translateY(-1.7%)',offset:.49},
    {transform:'translateY(1%) scale(.985)',offset:.85},
    {transform:'none'}],1310,0,'ease-in-out');
   animate(lid,[{transform:'none',opacity:1},{transform:'translateY(-6%)',opacity:1,offset:.24},{transform:'translateY(-40%) rotateX(50deg) scale(.88)',opacity:0}],535,463,'ease-in');
   animate(el.querySelector('.r-flash'),[{opacity:0},{opacity:1,offset:.18},{opacity:0}],590,584);
   const falls=buttons.map((b,i)=>{
    const r=b.getBoundingClientRect(),x=srcX-r.left-r.width/2,y=srcY-r.top-r.height*.43;
    return animate(b,[
     {opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.16) rotateY(75deg)'},
     {opacity:1,transform:'translate('+x*.72+'px,'+y*.44+'px) scale(.68) rotateY(38deg)',offset:.27},
     {transform:'translate(0,-5%) scale(1.04)',offset:.78},
     {transform:'none',opacity:1}],797,755+Math.abs(2-i)*85,'cubic-bezier(.22,.6,.23,1)')
   });
   await Promise.allSettled(falls.map(a=>a.finished));
   if(!signal.aborted)show()
  }
  on(window,'resize',()=>{if(!el.hidden){fit();if(calm){last=-100;particles(performance.now())}}});
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);el.getAnimations({subtree:true}).forEach(a=>a.cancel());hand.replaceChildren();el.querySelector('.r-hero').replaceChildren();el.hidden=true});
  on(stage,'keydown',e=>{
   if(state!=='ready'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   const dir=e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1;
   buttons[focus<0?2:(focus+dir+5)%5].focus({preventScroll:true})
  });
  run().catch(()=>{if(!signal.aborted)ready(true)})
 }
 return {start,deal}
})();

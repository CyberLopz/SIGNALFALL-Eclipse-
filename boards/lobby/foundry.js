'use strict';
// This workspace owns only a draft. The profile changes on Equip.
const Foundry=(()=>{
 const hall=document.createElement('dialog');
 hall.id='foundry';hall.setAttribute('aria-labelledby','fdTitle');document.body.append(hall);
 const find=q=>hall.querySelector(q);
 const slots=PROFILE.coreSlots,sets=PROFILE.coreSets;
 const labels=['Crystal','Energy','Housing','Particles','Shatter','Sound'];
 const titles=['Crystal cut','Energy color','Mechanical housing','Particle field','Destruction effect','Impact sound'];
 const icons=[
  'M12 2 4 11l8 11 8-11Z M4 11h16M12 2 9 11l3 11 3-11Z',
  'm14 2-10 12h7l-1 8 10-13h-7Z',
  'M8 3H5L2 9l4 11h12l4-11-3-6h-3M8 7l4-3 4 3v7l-4 3-4-3Z',
  'M9 2q0 8 7 8-7 0-7 8 0-8-7-8 7 0 7-8ZM18 13v8m-4-4h8M18 2v5m-2.5-2.5h5',
  'm3 2 8 6 4-5-1 8 8-1-6 4 3 8-8-6-5 5 1-7-5-2 6-2Z',
  'M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4',
  'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3c6 0 6-12 12-12h3m-4-4 4 4-4 4',
  'M6 8V6a6 6 0 1 1 12 0v2M4 9h16v13H4zM12 14v3',
  'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  'M5 5l14 14M19 5 5 19',
  'm4 13 5 5L20 6'
 ];
 const svg=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>';
 const part=id=>sets.find(s=>s.id===id);
 const ready=set=>!set.unlock||set.unlock.test(S);
 const locked=()=>[...new Set(slots.map(k=>part(kit[k])))].filter(c=>!ready(c));
 const current=()=>PROFILE.coreKit(S,identityOf().coreKit)||PROFILE.corePreset(identityOf().core||'relay');
 const same=()=>{const saved=current();return (kit.alloy||'gold')===(saved.alloy||'gold')&&slots.every(k=>kit[k]===saved[k])};
 const still=()=>SFUI.prefs.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
 let kit,tab,view,frame=0,previous=0,clock=0,yaw=0,drag,breaking,ctx,fx,duck,stopSound,timer;
 function silence(){
  clearTimeout(timer);stopSound?.();stopSound=null;
  if(hall.open)applyMusicVol()
 }
 function audition(full=false){
  silence();
  if(S.settings.mute||!S.settings.sfx||!window.AudioContext)return;
  if(!ctx||ctx.state==='closed'){
   ctx=new AudioContext();fx=ctx.createGain();duck=ctx.createGain();
   fx.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
  }
  ctx.resume().catch(()=>{});fx.gain.value=S.settings.sfx*.009;
  $('#bgm').volume*=.25;
  stopSound=coreSound(ctx,fx,duck,CoreBreak.styles[kit.sound],CoreBreak.hit,full?CoreBreak.lead:null);
  timer=setTimeout(silence,full?CoreBreak.duration*1000:3000)
 }
 function cancel(){
  breaking=null;silence();hall.classList.remove('shattering');
  find('.fdBreak').innerHTML=svg(4)+'Test break';
  find('#fdHp').disabled=false
 }
 function paint(){
  if(!view)return;
  const hp=Number(find('#fdHp').value);
  view.paint(clock,Cores.damage(hp),yaw)
 }
 let portraits=[],paintedAt=0,parity=0;
 function tick(now){
  if(!hall.open)return;
  frame=requestAnimationFrame(tick);
  if(document.hidden||drag)return;
  if(breaking){
   const t=(now-breaking.start)/1000;
   if(t>=CoreBreak.duration){cancel();paint();return}
   const canvas=find('.fdCore'),c=canvas.getContext('2d'),w=canvas.width;
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,w);
   c.save();c.translate(w/2,w/2);const k=w/253*CoreBreak.phase(t).camera;c.scale(k,k);
   CoreBreak.paint(c,breaking.lens,t,195);c.restore();previous=now;return
  }
  if(still())return;
  if(now-previous>32){
   clock+=Math.min(70,now-previous);previous=now;paint()
  }
  // Interleave the two halves of the picker to avoid twelve simultaneous
  // canvas uploads on phones. The selected core keeps its own frame rate.
  if(portraits.length&&now-paintedAt>15){
   const phase=(clock+now-previous)*.001;
   for(let i=parity;i<portraits.length;i+=2){
    const [g,id,scale]=portraits[i];Cores.particleIcon(g,id,phase,scale)
   }
   paintedAt=now;parity=1-parity
  }
 }
 function shatter(){
  drag=null;
  if(breaking){cancel();paint();return}
  audition(!still());
  if(still()){
   // Reduced motion keeps a still, with a brief look at the empty mount.
   view.paint(clock,1,yaw);clearTimeout(timer);
   timer=setTimeout(()=>{paint();silence()},2850);return
  }
  breaking={start:performance.now(),lens:view.lens(clock)};
  find('#fdHp').disabled=true;hall.classList.add('shattering');
  find('.fdBreak').innerHTML=svg(9)+'Stop test'
 }
 function stage(){
  cancel();
  const c=find('.fdCore');
  view=Cores.sample(c,kit,Math.max(540,Math.min(1060,Math.round(c.clientWidth*2.25))));
  const {p}=Cores.design(kit);
  hall.style.setProperty('--ion',p[3]);hall.style.setProperty('--deep',p[2]);paint()
 }
 function state(){
  const bad=locked(),active=part(kit[slots[tab]]),equipped=same();
  const issue=ready(active)?bad[0]:active;
  const muted=S.settings.mute||!S.settings.sfx;
  const note=muted?'Sound muted in Settings':tab===5?'Select a sound to listen':'Cosmetic only · Profile and battle';
  find('.fdStatus').innerHTML=issue?
   '<strong>'+svg(7)+' Preview only</strong><span>'+issue.unlock.rule+(bad.length>1?' · +'+(bad.length-1)+' more':'')+'</span>':
   '<strong>'+svg(10)+(equipped?'Equipped':'Ready to equip')+'</strong><span>'+note+'</span>';
  const apply=find('.fdApply');
  apply.disabled=!!issue||equipped;apply.textContent=equipped?'Equipped':'Equip Core';
  find('.fdReset').disabled=equipped;
  find('.fdPartName').textContent=titles[tab];
  find('.fdCount').textContent=sets.filter(ready).length+' / '+sets.length+' unlocked';
  hall.querySelectorAll('[data-slot]').forEach((button,i)=>{
   const set=part(kit[slots[i]]);
   button.setAttribute('aria-pressed',String(i===tab));button.querySelector('span').textContent=set.names[i];
   button.classList.toggle('fdLocked',!ready(set));button.title=labels[i]+' · '+set.names[i]
  });
  hall.querySelectorAll('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(kit[slots[tab]]===b.dataset.part)));
  hall.querySelectorAll('[data-alloy]').forEach(b=>b.setAttribute('aria-pressed',String((kit.alloy||'gold')===b.dataset.alloy)));
  find('.fdSignature').textContent=part(kit.energy).names[1]+' '+part(kit.crystal).names[0]
 }
 function options(){
  const box=find('.fdOptions');
  portraits=[];hall.classList.toggle('fdParticles',tab===3);
  box.innerHTML=sets.map(c=>{
   const name=c.names[tab],open=ready(c);
   return '<button data-part="'+c.id+'" aria-label="'+name+(open?'':', locked. '+c.unlock.rule)+'" title="'+(open?name:c.unlock.rule)+'">'+
    '<canvas aria-hidden="true"></canvas><span>'+name+'</span>'+(open?'':svg(7))+'</button>'
  }).join('');
  box.querySelectorAll('[data-part]').forEach((b,i)=>{
   const id=sets[i].id,c=b.querySelector('canvas');
   const example={...kit,[slots[tab]]:id};
   // Show one part at a time. Shatter and sound use the same signatures
   // and harmonic ratios as the actual battle finisher.
   const tone=CoreBreak.styles[id],p=Cores.design(id).p;
   if(tab===2){Cores.preview(c,example);return}
   if(tab===3){
    const scale=innerHeight<560?.5:.8;
    c.width=300*scale;c.height=500*scale;
    const g=c.getContext('2d');portraits.push([g,id,scale]);Cores.particleIcon(g,id,clock*.001,scale);return
   }
   c.width=220;c.height=168;
   const g=c.getContext('2d');g.translate(110,84);
   const swatch=tab===1?p:Cores.design(kit).p;
   g.strokeStyle=swatch[4];g.fillStyle=swatch[3];g.lineCap='round';
   if(tab===0)Cores.cutIcon(g,example);
   if(tab===1){
    const glow=g.createRadialGradient(0,0,20,0,0,90);
    glow.addColorStop(0,p[3]);glow.addColorStop(1,p[2]+'00');g.fillStyle=glow;g.fillRect(-95,-84,190,168);
    const fill=g.createRadialGradient(-19,-25,3,0,0,54);[p[5],p[4],p[3],p[2],p[1],p[3]].forEach((v,i)=>fill.addColorStop(i/5,v));
    g.beginPath();g.arc(0,0,54,0,Math.PI*2);g.fillStyle=fill;g.fill();g.stroke()
   }
   if(tab===4){
    g.scale(1.14,1.14);g.shadowBlur=7;g.shadowColor=swatch[3];
    for(let i=0;i<3;i++)CoreBreak.signature(g,id,swatch,1,48+i*.9,1);
    g.beginPath();g.arc(0,0,7,0,Math.PI*2);g.fillStyle=swatch[5];g.fill()
   }
   if(tab===5)for(let j=-10;j<=10;j++){
    const h=5+(1-Math.abs(j)/11)*(19+47*Math.abs(Math.sin(j*tone.harmonics[1]+tone.hz)));
    g.lineWidth=5;g.strokeStyle=j%3?swatch[3]:swatch[4];g.beginPath();g.moveTo(j*8,-h);g.lineTo(j*8,h);g.stroke()
   }
  });
  state()
 }
 function update(){stage();options()}
 function open(prefill,id){
  if(hall.open)return;
  kit=prefill?{...prefill}:id&&part(id)?PROFILE.corePreset(id):current();
  tab=0;clock=0;previous=0;yaw=.15;drag=null;
  hall.innerHTML=`<div class="fdShell">
    <div class="fdHead">
     <div class="fdSymbol">${svg(0)}</div>
     <div><small>SIGNALFALL &nbsp; / &nbsp; ECLIPSE</small><h2 id="fdTitle">Core <em>Foundry</em></h2></div>
     <button class="fdMix" aria-label="Mix all" title="Randomize unlocked components">${svg(6)}<span>Mix all</span></button>
     <button class="fdReset" aria-label="Reset to equipped design">${svg(8)}<span>Reset</span></button>
     <button class="fdExit" aria-label="Close Foundry">${svg(9)}</button>
    </div>
    <section class="fdStage" aria-label="Core preview">
      <div class="fdHero"><canvas class="fdCore" aria-label="Drag or use arrow keys to rotate the crystal" tabindex="0"></canvas></div>
      <div class="fdAlloy" role="group" aria-label="Metal finish">${['Gold','Silver','Copper','Obsidian'].map(n=>'<button data-alloy="'+n.toLowerCase()+'" title="'+n+'" aria-label="'+n+' finish"><i></i></button>').join('')}</div>
      <div class="fdName"><i></i><strong class="fdSignature"></strong><i></i></div>
      <div class="fdTools">
       <label for="fdHp">Core HP <output>30 / 30</output></label>
       <input type="range" min="1" max="30" value="30" id="fdHp" aria-label="Preview Core health">
       <button class="fdBreak"></button>
      </div>
    </section>
    <section class="fdParts" aria-label="Components">
     <div class="fdTabs">${labels.map((l,i)=>'<button data-slot="'+i+'">'+svg(i)+'<b>'+l+'</b><span></span></button>').join('')}</div>
     <div class="fdInfo"><strong class="fdPartName"></strong><span class="fdCount"></span></div>
     <div class="fdOptions"></div>
    </section>
    <div class="fdFoot"><div class="fdStatus" role="status"></div><button class="fdApply"></button></div>
   </div>`;
  hall.showModal();
  const canvas=find('.fdCore'),hp=find('#fdHp');
  hp.oninput=()=>{find('output').textContent=hp.value+' / 30';paint()};
  canvas.onpointerdown=e=>{
   if(breaking)return;
   drag={x:e.clientX,angle:yaw};canvas.setPointerCapture(e.pointerId)
  };
  canvas.onpointermove=e=>{if(drag){yaw=drag.angle+(e.clientX-drag.x)*.024;paint()}};
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)&&!breaking){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.35:.35;paint()}
  };
  find('.fdExit').onclick=()=>hall.close();
  find('.fdReset').onclick=()=>{kit=current();update()};
  find('.fdBreak').onclick=shatter;
  find('.fdAlloy').onclick=e=>{
   const finish=e.target.closest('button')?.dataset.alloy;
   if(!finish)return;
   if(finish==='gold')delete kit.alloy;else kit.alloy=finish;
   update();sfx('confirm')
  };
  find('.fdTabs').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   cancel();paint();tab=Number(btn.dataset.slot);options()
  };
  find('.fdMix').onclick=()=>{
   const pool=sets.filter(ready);
   for(const key of slots)kit[key]=pool[Math.floor(Math.random()*pool.length)].id;
   update();sfx('confirm')
  };
  find('.fdOptions').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   kit[slots[tab]]=btn.dataset.part;stage();state();
   if(tab===5)audition();else if(tab===4)shatter();else sfx('confirm')
  };
  find('.fdApply').onclick=async()=>{
   if(locked().length||same())return;
   if(await setIdentityUI({coreKit:{...kit}})){
    state();sfx('confirm');
    if(saveFailed)find('.fdStatus span').textContent='Storage unavailable · Session only'
   }
  };
  update();frame=requestAnimationFrame(tick)
 }
 hall.onclose=()=>{
  cancelAnimationFrame(frame);silence();applyMusicVol();ctx?.close().catch(()=>{});ctx=null;
  portraits=[];breaking=null;view=null;hall.classList.remove('shattering');hall.replaceChildren()
 };
 document.addEventListener('visibilitychange',()=>{
  if(hall.open&&document.hidden){cancel();paint()}
 });
 return {open}
})();
$('#m-foundry').onclick=()=>Foundry.open();
if(new URLSearchParams(location.search).has('foundry')){
 Foundry.open();
 if(new URLSearchParams(location.search).get('foundry')==='particles')document.querySelector('#foundry [data-slot="3"]').click()
}

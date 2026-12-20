'use strict';
const Fields=(()=>{
 const palette={
  harbor:['#55e5ff','Signal Collapse','citadel'],
  riftgate:['#ff5969','Blackout Sequence','network'],
  grove:['#62ffc7','Below the Signal','drowned'],
  athenaeum:['#c09aff','Event Horizon','singularity'],
  citadel:['#78fbff','Signal Collapse'],
  network:['#ff655a','Blackout Sequence'],
  frozen:['#7aeaff','White Silence'],
  celestial:['#ffcf76','Crown of Light'],
  drowned:['#5bffdd','Below the Signal'],
  singularity:['#ef9bff','Event Horizon'],
  hollow:['#ffba65','Crown of Light','celestial']
 };
 const soundtrack=()=>palette[current.id][2]||current.id;
 const all=[...SFProfile.FIELDS,...SFProfile.MODE_FIELDS].map(f=>({...f,color:palette[f.id][0],score:palette[f.id][1],image:'atelier/'+f.id+'.webp'}));
 let current=all[0],browsing=false;
 function select(id){
  current=all.find(f=>f.id===id)||all[0];
  const body=document.body;
  body.dataset.field=current.id;
  body.dataset.panels=current.mode||current.id==='harbor'?'paired':'classic';
  body.style.setProperty('--landscape','url('+current.image+')');
  body.style.setProperty('--tint',current.color);
  if(typeof Scenery!=="undefined")Scenery.select(current.id);
  audio.scene(soundtrack(),current.id);VFX.refresh()
 }
 // Share the arena's capped sky pass, including its pause and reduced motion rules.
 function paint(s,w,h,t,dust,flare){
  const {id,color}=current,twopi=Math.PI*2;
  if(typeof Scenery!=="undefined")Scenery.paint(s,w,h,t,flare,browsing);
  const ice=id==='frozen',grid=id==='drowned',net=id==='network',sun=id==='celestial',orbit=id==='singularity';
  s.save();s.fillStyle=s.strokeStyle=color;
  if(id==='hollow'){
   s.save();s.translate(w*.5,h*.48);
   for(let i=0;i<14;i++){
    const a=i*twopi/14+t*.075;
    s.beginPath();s.ellipse(0,0,w*.29,h*.36,0,a,a+.22);
    s.strokeStyle=i%3?'#ffb352':'#a5faff';s.globalAlpha=.31;s.lineWidth=1.5;s.stroke()
   }
   s.restore()
  }
  if(ice||grid||sun){
   for(let i=0;i<8;i++){
    const x=w*((i+.5)/8+.05*Math.sin(.28*t+i)),y=h*(ice?.22:.72),end=x+w*(sun?(x/w-.5)*.42:-.15);
    let beam=s.createLinearGradient(x,0,end,y);
    beam.addColorStop(0,ice?'#32ffda':color);beam.addColorStop(1,'transparent');
    s.globalAlpha=.1+.068*Math.sin(t*.7+i);s.fillStyle=beam;
    s.beginPath();s.moveTo(x,0);s.lineTo(x+w*.028,0);s.lineTo(end+w*.14,y);s.lineTo(end,y);s.fill()
   }
  }
  if(orbit||net){
   for(let i=0;i<5;i++){
    const a=i*2.4+t*(.17+i*.01);
    s.beginPath();s.globalAlpha=.18;
    s.ellipse(w*.5,h*.46,w*(.252+i*.006),h*(.348+i*.012),0,a,a+.44);s.stroke()
   }
  }
  for(let [a,b,c,d] of dust){
   const speed=(.016+.035*c),r=.55+c*1.65;
   let x=(a+.012*Math.sin(d*20+t))*w,y=h*((b+1-t*speed%1)%1);
   if(ice||net){
    y=h*((b+t*speed*(net?3:1.6))%1);
    x=net?Math.floor(a*85)*w/85:w*((a+t*.019+.027*Math.sin(t*.65+b*16)+1)%1)
   }else if(orbit){
    const theta=b*twopi+t*(.04+.1*d);
    x=w*(.5+(.18+.5*a)*Math.cos(theta));y=h*(.46+(.26+.57*a)*Math.sin(theta))
   }
   s.globalAlpha=(.48+.35*Math.sin(6*d+t*2.1))*(Math.abs(x/w-.5)<.25&&!browsing?.3:1)*Math.min(1,y*13/h,(h-y)*13/h);
   if(y<0||y>h)continue;
   s.fillStyle=id==='citadel'&&y<h*.46?'#f786ff':(c>.78?'#fff':color);
   if(net){
    s.fillRect(x,y,1.4,2+r*3);s.globalAlpha*=.28;s.fillRect(x,y-15*r,1,15*r)
   }else if(grid){
    s.beginPath();s.arc(x,y,r*1.65,0,twopi);s.stroke();s.fillRect(x-r*.8,y-r,1,1)
   }else if(sun){
    s.beginPath();s.ellipse(x,y,r*.58,r*2.3,Math.sin(a*22+t),0,twopi);s.fill()
   }else{
    s.beginPath();s.arc(x,y,r*.78,0,twopi);s.fill();
    if(c>.79)flare(s,x,y,r*4,color+'8a')
   }
  }
  s.restore()
 }
 // Test matches obey the same milestones as real matches. A standalone
 // preview has no trusted inventory and can only test the default.
 function canTest(){
  return !current.mode && (!current.goal || !!bridge?.fields?.some(f=>f.id===current.id&&f.open))
 }
 function menu(){
  browsing=true;VFX.refresh();
  document.body.classList.add('exploring');$('#arena').inert=true;
  const clips=$$('#board video,#hand video').filter(v=>!v.paused);
  clips.forEach(v=>v.pause());
  const pane=document.createElement('section');
  pane.id='field-gallery';pane.setAttribute('aria-label','Battlefields');
  pane.innerHTML=`
   <div class="fg-top"><button data-do="back">‹ &nbsp; Back</button><b>Battlefields</b><div class="fg-tabs" role="group" aria-label="Battlefield categories"><button data-do="homeFields">Home arenas</button><button data-do="modeFields">Mode exclusives</button></div><button data-do="sound"></button></div>
   <button class="fg-arrow prev" data-do="prev" aria-label="Previous battlefield">‹</button>
   <button class="fg-arrow next" data-do="next" aria-label="Next battlefield">›</button>
   <div class="fg-main">
    <div class="fg-info" aria-live="polite"><small></small><h1></h1><div class="fg-score"></div><div class="fg-unlock"></div></div>
    <div class="fg-actions"><button data-do="test">Test duel</button><button data-do="equip">Equip</button></div>
   </div>
   <div class="fg-strip">${all.map((f,i)=>`<button data-id="${f.id}" style="--art:url(${f.image});--edge:${f.color}"><i>${String(i+1).padStart(2,"0")}</i><span>${f.name}</span></button>`).join('')}</div>`;
  document.body.append(pane);
  const find=q=>pane.querySelector(q),equip=find('[data-do=equip]');
  const preview=scorePreview(pane,new URLSearchParams(location.search).has('score'));
  let saving=false;
  function labelSound(){
   find('[data-do=sound]').innerHTML=(prefs.sound&&audio.playing()?icon('sound')+' Mute':icon('mute')+' Listen')
  }
  function show(){
   const f=current,entry=bridge?.fields?.find(c=>c.id===f.id),equipped=f.id===bridge?.field;
   const group=all.filter(x=>!!x.mode===!!f.mode);
   find('small').textContent=f.mode?f.label+' exclusive':'Arena '+String(group.indexOf(f)+1).padStart(2,'0')+'   /   '+String(group.length).padStart(2,'0');
   find('.fg-strip').classList.toggle('modes',!!f.mode);
   find('[data-do=modeFields]').setAttribute('aria-pressed',!!f.mode);
   find('[data-do=homeFields]').setAttribute('aria-pressed',!f.mode);
   find('[data-do=test]').hidden=!canTest();
   find('h1').textContent=f.name;
   find('.fg-score').innerHTML='<i></i> '+f.score;
   find('.fg-unlock').textContent=f.mode?'Play '+f.label+' to fight here':!entry?(f.goal?f.rule+' to unlock':'Default battlefield'):equipped?'Equipped':entry.open?'Unlocked':f.rule+'  ·  '+entry.progress+' / '+f.goal;
   equip.hidden=!entry||!entry.open||equipped;equip.disabled=saving;
   pane.querySelectorAll('[data-id]').forEach(el=>{
    el.hidden=!group.some(x=>x.id===el.dataset.id);
    el.classList.toggle('locked',!f.mode&&el.dataset.id!==all[0].id&&!bridge?.fields?.some(a=>a.id===el.dataset.id&&a.open));
    el.setAttribute('aria-pressed',el.dataset.id===f.id);
    el.classList.toggle('equipped',el.dataset.id===bridge?.field)
   });
   labelSound();preview.refresh()
  }
  pane.onclick=async e=>{
   e.stopPropagation();
   const el=e.target.closest('button');if(!el)return;
   const action=el.dataset.do;
   if(action==='back')return leave();
   if(action==='sound'){
    prefs.sound=!(prefs.sound&&el.textContent.includes('Mute'));
    if(prefs.sound&&!prefs.music)prefs.music=82;
    audio.volumes()
   }
   audio.start();
   preview.action(action,el);
   if(action==='test'){
    if(!canTest())return;
    preview.dispose();
    browsing=false;pane.remove();document.body.classList.remove('exploring');$('#arena').inert=false;
    clips.forEach(v=>v.play().catch(()=>{}));VFX.refresh();schedule();return
   }
   if(action==='equip'&&!saving){
    saving=true;equip.disabled=true;
    const ok=await bridge.equipField(current.id);
    saving=false;show();if(!ok)find('.fg-unlock').textContent='Could not save battlefield';return
   }
   if(action==='modeFields'&&!current.mode)select(SFProfile.MODE_FIELDS[0].id);
   if(action==='homeFields'&&current.mode)select(bridge?.field);
   if(el.dataset.id)select(el.dataset.id);
   const group=all.filter(f=>!!f.mode===!!current.mode);
   if(action==='next'||action==='prev')select(group[(group.indexOf(current)+(action==='next'?1:-1)+group.length)%group.length].id);
   show();requestAnimationFrame(labelSound)
  };
  pane.onkeydown=e=>{
   if(e.target.matches('input'))return;
   if(e.key==='Escape')leave();
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();find(e.key==='ArrowLeft'?'.prev':'.next').click()}
  };
  show();find('.fg-strip [aria-pressed=true]').focus({preventScroll:true})
 }
 return {select,paint,menu,soundtrack,canTest,get current(){return current.id},get browsing(){return browsing}}
})();

'use strict';
const BattlePass=(()=>{
 const make=(id,title)=>{
  const el=document.createElement('dialog');
  el.id=id;el.setAttribute('aria-labelledby',title);document.body.append(el);return el
 };
 const hall=make('pass','passTitle'),info=make('passDetail','prTitle');
 const get=q=>hall.querySelector(q),test=!!globalThis.passStore;
 const names={back:'Card back',avatar:'Avatar',pack:'Booster pack',emote:'Emote',core:'Core set',field:'Arena',credits:'Currency',shards:'Currency'};
 const use={back:'Shown on your deck in solo battles.',avatar:'Wear this portrait in your profile and solo battles.',emote:'Tap your pilot in a solo battle to play this emote.',core:'Unlock all six Penumbra components in Core Foundry. Equip to apply the complete set.',field:'Set this as your home battlefield for solo play.',pack:'Open in Packs to add cards to your collection.',credits:'Spend credits on booster packs.',shards:'Craft cards with shards in Collection.'};
 const icons={
  rise:'M2 4l7 3 3 6 3-6 7-3-4 9-6 8-6-8Z M3 10l5 2m13-2-5 2M12 3v5',
  hold:'M3 6l9-4 9 4v6l-9 10-9-10Z M7 9l5-2 5 2-5 8Z',
  credits:'M12 1 22 7v10l-10 6-10-6V7Z M16 9l-4-2-5 3v4l5 3 4-2',
  shards:'M12 1 19 13 12 23 5 13Z M5 13l7-4 7 4M12 1v22',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M19 5 5 19',check:'M3 12l6 6L21 6'
 };
 const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
 const close='<button class="spClose" aria-label="Close" data-act="close">'+icon('close')+'</button>';
 const num=n=>String(n).padStart(2,'0');
 const label=r=>r.amount>1&&r.kind==='pack'?r.name+' ×'+r.amount:r.name;
 function equipped(r){
  const id=identityOf();
  if(r.kind==='core'&&id.coreKit)return !id.coreKit.alloy&&PROFILE.coreSlots.every(k=>id.coreKit[k]===r.key);
  return S.season[r.kind]===r.key||id[r.kind]===r.key
 }
 const owned=r=>S.season.claimed.includes(r.id);
 const claimable=r=>Season.ready(S.season).some(a=>a.id===r.id);
 let tab,selected,timer,railObserver;
 // Use equal-width whole tiers. Keep a logical tier across resizes and
 // rerenders, since a pixel offset belongs to the old screen geometry.
 function arrange(rail,first){
  const width=rail.clientWidth;
  if(!width)return;
  const slots=Math.min(Season.tiers.length,Math.max(1,Math.floor(width/150)));
  rail.style.setProperty('--slots',slots);
  rail.dataset.slots=slots;
  rail.scrollLeft=Math.round(Math.min(first,Season.tiers.length-slots)*width/slots);
  updateArrows(rail)
 }
 function position(rail){
  return Math.round(rail.scrollLeft*(+rail.dataset.slots||1)/(rail.clientWidth||1))
 }
 function updateArrows(rail){
  get('[data-act="left"]').disabled=rail.scrollLeft<=1;
  get('[data-act="right"]').disabled=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<=1
 }
 function art(r,preview=false){
  const {kind,key}=r;
  if(kind==='back')return '<span class="spArt sp-back"><span class="spSleeve">'+backArt(key,preview&&!SFUI.prefs.motion)+'</span></span>';
  const src=kind==='avatar'?'../art/'+(key==='heliodor'?15:38)+'.webp':kind==='field'?'../fields/hollow.svg':kind==='pack'?'pack-'+({packCount:'art',packCountFt:'ft',packCountRw:'rw'})[key]+'.webp':'';
  return '<span class="spArt sp-'+kind+'">'+(src?'<img src="'+src+'" alt="">':kind==='core'?'<canvas aria-hidden="true"></canvas>':icon(kind==='emote'?key:kind))+'</span>'
 }
 function card(r){
  const got=owned(r),available=claimable(r);
  const status=got?(equipped(r)?'Equipped':'Claimed'):available?'Claim':r.lane&&!S.season.premium?'Premium':'Tier '+r.tier;
  return '<button data-item="'+r.id+'" class="spTile '+(r.lane?'spGold ':'')+(got?'got':available?'ready':'locked')+'" aria-label="'+(r.lane?'Premium':'Free')+' tier '+r.tier+' · '+label(r)+' · '+names[r.kind]+' · '+status+'">'+art(r)+'<b>'+label(r)+'</b><small>'+(got?icon('check'):available?'':icon('lock'))+status+'</small></button>'
 }
 function track(lv){
  return '<div class="spLanes"><div class="spAxis"><span>Free</span><span class="spGold">Premium</span></div><div class="spTrack" tabindex="0" role="region" aria-label="Reward tiers">'+Season.tiers.map((_,i)=>'<div class="spTier"><strong class="'+(i===lv-1?'now':i<lv?'past':'')+'">'+num(i+1)+'</strong>'+Season.rewards.slice(i*2,i*2+2).map(card).join('')+'</div>').join('')+'</div></div>'
 }
 function missions(){
  return '<div class="spScroll"><div class="spTasks"><div><h3>Season missions</h3>'+Season.tasks.map(([key,title,n,xp])=>{
   const done=Math.min(n,S.season.counts[key]);
   return '<article><div>'+title+' <span>'+done+' / '+n+'</span></div><b>'+(done===n?'✓ Earned':'+'+xp+' XP')+'</b><i style="--pct:'+100*done/n+'%"></i></article>'
  }).join('')+'</div><div class="spHow"><h3>How to earn XP</h3><p>Solo battle · win <b>100 XP</b></p><p>Solo battle · loss or draw <b>60 XP</b></p><p>BREACH bonus <b>+25 XP</b></p><p>Daily objective <b>50 XP</b></p><p>Open a pack <b>25 XP</b></p>Mission bonuses apply automatically once per season. Academy, concessions and previews award no XP.'+(test&&Season.active()&&S.season.xp<Season.cap?'<button data-act="test">Test Tier 10 · Separate save</button>':'')+'</div></div></div>'
 }
 function story(lv){
  return '<div class="spScroll"><div class="spLore">'+Season.chapters.map((c,i)=>'<article style="--scene:url(../'+(i===3?'fields/hollow.svg':'art/'+c.art+'.webp')+')"><small>Transmission &nbsp; '+num(i+1)+'</small><h3>'+c.title+'</h3><p>'+(lv>=c.tier?c.text:'Unlock at Tier '+c.tier)+'</p></article>').join('')+'</div></div>'
 }
 function clock(){
  const now=Date.now(),left=(Season.end-now)/3600000;
  get('.spTime').textContent=now<Season.start?'Starts Dec 14 UTC':left<=0?'Season ended':(left<1?Math.ceil(left*60)+'m':Math.floor(left/24)+'d '+Math.floor(left%24)+'h')+' left'
 }
 function render(message='',jump=false){
  const s=S.season,lv=Season.level(s),n=Season.ready(s).length;
  const previous=get('.spTrack'),first=previous&&!jump?position(previous):lv-1,focus=document.activeElement?.dataset;
  railObserver?.disconnect();
  const max=s.xp===Season.cap,delta=s.xp%Season.step;
  hall.innerHTML=`<div class="spShell"><div class="spHero">
    ${close}<div class="spEyebrow">Season 01 &nbsp; / &nbsp; Battle Pass</div>
    <h2 id="passTitle">The Hollow <em>Sun</em></h2>
    <div class="spTime" title="Ends Jan 11, 2027 at 00:00 UTC"></div>
    <div class="spMeter"><strong>Tier ${num(lv)}</strong><span>${max?'Max tier':delta+' / '+Season.step+' XP'}</span><i style="--pct:${max?100:delta}%"></i></div>
    <button class="spPremium" data-act="premium" ${s.premium||!Season.active()?'disabled':''}>${s.premium?'✓ Premium active':Season.active()?'Try Premium · Free':'Premium closed'}</button>
   </div>
   <div class="spNav">${['Rewards','Missions','Story'].map(t=>'<button data-tab="'+t+'" aria-pressed="'+(tab===t)+'">'+t+'</button>').join('')}${tab==='Rewards'?'<button data-act="left" aria-label="Previous tiers">'+icon('left')+'</button><button data-act="right" aria-label="Next tiers">'+icon('right')+'</button>':''}</div>
   ${tab==='Rewards'?track(lv):tab==='Missions'?missions():story(lv)}
   <div class="spFoot"><div><small>${test?'Playtest · Separate save':'Season 01 · Ends Jan 11 UTC'}</small><div role="status">${saveFailed?'Storage unavailable. Export a backup.':message||(n?n+' reward'+(n===1?'':'s')+' ready':s.xp+' / '+Season.cap+' Season XP')}</div></div><button class="spPrimary" data-act="all" ${n?'':'disabled'}>Claim all${n?' ('+n+')':''}</button></div></div>`;
  clock();
  const rail=get('.spTrack');
  if(rail){
   Cores.preview(rail.querySelector('canvas'),'penumbra');
   arrange(rail,first);
   let current=position(rail),width=rail.clientWidth;
   rail.onscroll=()=>{
    if(!rail.isConnected||width!==rail.clientWidth)return;
    current=position(rail);updateArrows(rail)
   };
   if(window.ResizeObserver){
    railObserver=new ResizeObserver(()=>{
     if(!rail.isConnected||width===rail.clientWidth)return;
     width=rail.clientWidth;
     arrange(rail,current);current=position(rail)
    });
    railObserver.observe(rail)
   }
  }
  if(focus?.tab)get('[data-tab="'+tab+'"]').focus({preventScroll:true});
  if(focus?.act)get('[data-act="'+focus.act+'"]')?.focus({preventScroll:true})
 }
 function detail(r,message=''){
  selected=r;
  const got=owned(r),on=equipped(r),canRemove=['back','emote'].includes(r.kind);
  const back=r.kind==='back' && PROFILE.BACKS.find(b=>b.id===r.key);
  const gate=got && back && !back.test(S);
  const action=gate?'':got?(['back','emote','field','core','avatar'].includes(r.kind)&&(!on||canRemove)?'equip':''):claimable(r)?'claim':r.lane&&!S.season.premium&&Season.active()?'premium':'';
  const text=got?(on?'Equipped':'Claimed'):r.tier>Season.level(S.season)?'Unlock at Tier '+r.tier:claimable(r)?'Ready to claim':'Locked';
  info.innerHTML=close+'<div class="spEyebrow">'+(r.lane?'Premium':'Free')+' &nbsp; / &nbsp; Tier '+num(r.tier)+'</div>'+art(r,true)+'<small>'+names[r.kind]+'</small><h2 id="prTitle">'+label(r)+'</h2><p>'+(back?back.achievement.name+' · '+back.rule:use[r.kind])+'</p><div role="status">'+(saveFailed?'Storage unavailable':message||(gate?'Claimed · Achievement required to equip':text))+'</div>'+(action?'<button class="spPrimary" data-act="'+action+'">'+(action==='equip'?(on?'Unequip':'Equip'):action==='claim'?'Claim reward':'Try Premium · Free')+'</button>':'<button class="spPrimary" data-act="close">Done</button>');
  if(!info.open)info.showModal();
  if(r.kind==='core')Cores.preview(info.querySelector('canvas'),'penumbra',!SFUI.prefs.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches);
  info.querySelector('.spPrimary').focus({preventScroll:true})
 }
 function sync(message,jump=false){
  save();renderWallet();renderProfileBanner();render(message,jump);sfx('confirm')
 }
 function click(e){
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const {act,item,tab:t}=b.dataset;
  if(item)return detail(Season.rewards.find(r=>r.id===item));
  if(t){tab=t;return render()}
  if(act==='close')return e.currentTarget.close();
  if(act==='left'||act==='right'){
   const rail=get('.spTrack'),slots=+rail.dataset.slots;
   const target=Math.max(0,Math.min(Season.tiers.length-slots,position(rail)+(act==='left'?-slots:slots)));
   rail.scrollTo({left:Math.round(target*rail.clientWidth/slots),behavior:SFUI.prefs.motion||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return
  }
  if(act==='test'&&test&&Season.active()){
   S.season.xp=Season.cap;tab='Rewards';sync('Test Tier 10 unlocked',true);return
  }
  if(act==='premium'){
   const ok=Season.premium(S);
   sync(ok?'Premium active · No charge':'Premium closed');
   if(info.open)detail(selected);return
  }
  if(act==='equip'){
   Season.equip(S,selected.kind,selected.key);
   const message=equipped(selected)?'Equipped':'Unequipped';
   sync(message+' · '+selected.name);detail(selected,message);return
  }
  if(act==='all'||act==='claim'){
   const claimed=Season.claim(S,act==='all'?'all':selected.id);
   sync(claimed.length?claimed.length+' claimed · Tap to inspect':'No rewards ready');
   if(info.open)detail(selected)
  }
 }
 hall.onclick=info.onclick=click;
 info.onclose=()=>{info.replaceChildren();get('[data-item="'+selected.id+'"]')?.focus({preventScroll:true})};
 hall.onclose=()=>{railObserver?.disconnect();clearInterval(timer);hall.replaceChildren()};
 function open(){
  if(hall.open)return;
  tab='Rewards';hall.showModal();render();get('.spClose').focus({preventScroll:true});
  let live=Season.active();
  timer=setInterval(()=>{if(live!==Season.active()){live=Season.active();render();if(info.open)detail(selected)}else clock()},30000)
 }
 $('#m-pass').onclick=open;
 return {open}
})();
if(new URLSearchParams(location.search).has('pass'))BattlePass.open();

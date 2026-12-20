'use strict';
function refreshSpeaker(){
 const sound=$('#e-audio');
 sound.innerHTML='<svg stroke="currentColor" fill="none" viewBox="0 0 24 24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3Z'+(S.settings.mute?'m13 0 6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>';
 sound.title=sound.ariaLabel=S.settings.mute?'Enable sound':'Mute sound'
}
refreshSpeaker();
$('#e-audio').onclick=()=>{S.settings.mute=!S.settings.mute;applyMusicVol();save();if(!S.settings.mute)$('#bgm').play().catch(()=>{})};
$('#w-credits').onclick=$('#w-packs').onclick=()=>show('packs');
$('#w-shards').onclick=()=>show('collection');
$('#sandbox').onclick=()=>openEclipse('free');
$('#m-gauntlet').onclick=()=>{
 if(!S.grantedDecks.length){window.pickNext='gauntlet';show('decks');renderDecks();return}
 openEclipse('gauntlet')
};
$('#lab-open').onclick=()=>openEclipse('lab');
$('#guest-resume').onclick=()=>openEclipse('resume');
$('#objectives').onclick=()=>$('[data-lobby-panel=progress]').click();
const playTab=()=>document.querySelector('[data-lobby-panel=play]').click();
$('#btn-home').onclick=()=>{home();playTab()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&currentScreen==='title'&&!document.querySelector('dialog[open],.modal:not(.hidden)'))playTab()});
document.addEventListener('click',e=>{if(currentScreen==='title'&&e.target.closest('button')&&!window.eclipseView)sfx('tap')},true);
$('#field-open').onclick=()=>{$('#settings').classList.add('hidden');openEclipse('fields')};
function openEclipse(mode,practice,friend,board){
 if(window.eclipseView)return;
 clearTimeout(pollTimer);stopVictory();$('#bgm').pause();activeSounds.forEach(a=>a.pause());
 const frame=document.createElement('iframe');frame.id='playfield';frame.title='Eclipse battle';frame.allow='autoplay; fullscreen';
 // Installed games can lock natively. The rotated iframe handles browser
 // tabs, denied requests and iOS without resetting a duel on rotation.
 if(matchMedia('(any-pointer:coarse)').matches && (document.fullscreenElement || matchMedia('(display-mode: standalone)').matches)){
  try{screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch{}
 }
 const raid=mode==='breach'?Raid.session:null;
 window.eclipseView={
  back:PROFILE.backOf(S).id,seasonEmote:S.season.emote,
  raid,marks:practice||friend||mode==='draft'?[]:S.breach?.cores,
  claimed:S.grantedDecks.slice(),friend,field:raid?.boss.field||friend?.field||equippedArena(),
  fields:mode==='fields'?PROFILE.FIELDS.map(c=>({id:c.id,open:c.test(S),progress:c.cur(S)})):null,
  async equipField(id){
   if(mode!=='fields'||!PROFILE.FIELDS.some(c=>c.id===id&&c.test(S)))return false;
   if(!await setIdentityUI({field:id}))return false;
   this.field=id;return true
  },
  mode,core:PROFILE.coreKit(S,identityOf().coreKit)||PROFILE.CORES.find(c=>c.id===identityOf().core&&c.test(S))?.id||'relay',profileName:identityOf().name||'Relay',avatar:avatarDef(identityOf().avatar).n,
  resonance:mode==='draft'||practice||friend?{}:Object.fromEntries(PROFILE.catalog.map(d=>[d.n,Archive.equipped(d.n)])),
  prints:Object.fromEntries([...SF_CARDS,SF_SECRET].map(d=>[d.n,mode==='draft'?'std':Archive.finish(d.n)])),
  academy:practice?SFAcademy:null,engine:raid?.engine||friend?.view||practice|| (mode==='career'?engine:mode==='draft'?Archive.match():null),stage:Archive.stage(),deck:S.chosenDeck||'bulwark',
  settings:{...S.settings,motion:!SFUI.prefs.motion},
  saveInitiative(){
   if(raid)return Raid.persist();
   if(mode!=='career')return;
   if(matchLog)matchLog.first=B.active;
   persistBattle()
  },
  commit(actor,action,result,n,state){
   if(friend)return;
   if(mode==='fields')return;
   if(state?.over&&!practice){
    this.seasonXP=Season.settle(S,state,mode,action);
    if(mode!=='career'&&mode!=='breach')save()
   }
   if(mode==='breach')Raid.persist();
   if(practice){
    SFAcademy.after(this.engine,action,result.events);
    SFAcademy.persist(this.engine.snapshot());
    return
   }
   let gain;
   if(actor===0&&action.type==='play'&&mode!=='draft'&&mode!=='fields'&&!this.engine?.state.tutorial){
    gain=Archive.play(n);
    if(gain){this.resonance[n]=gain.equipped;this.prints[n]=Archive.finish(n)}
   }
   if(mode==='draft')return Archive.saveMatch(this.engine);
   if(mode!=='career')return gain;
   logMatchAction(actor,action,actor===1);
   applyLocalEvents(result.events,actor,action);
   if(state?.over&&this.seasonXP&&lastReward)lastReward.seasonXP=this.seasonXP;
   return gain
  },
  sync(p){
   if(mode==='fields')return;
   S.settings.music=p.music;S.settings.sfx=p.fx;S.settings.cine=p.movies;S.settings.summons=p.summons;S.settings.mute=!p.sound;S.settings.speed=p.speed;
   SFUI.set('motion',!p.motion);save();applyMusicVol()
  },
  detach(){
   frame.remove();document.body.classList.remove('playing');$('#app').inert=false;
   window.eclipseView=null;
  },
  leave(result=false,homeOnly=false){
   if(mode==='career')persistBattle();
   this.detach();
   if(friend&&!result){home();playTab();return}
   if(mode==='fields'){$('#bgm').play().catch(()=>{});return}
   if(practice){
    const state=this.engine.snapshot();
    SFAcademy.persist(state);
    $('#bgm').play().catch(()=>{});
    renderAcademy(state.academy.id);
    return
   }
   if(result&&(mode==='career'||friend)&&B?.over){show('battle');battleBusy=false;renderBattle();setMusic('menu')}
   else{show('title');playTab()}
   $('#bgm').play().catch(()=>{});
   if(raid&&!homeOnly)Raid.open();
   if(mode==='draft'&&!homeOnly)Archive.draft();
  }
 };
 if(mode==='career'||friend||raid)currentScreen='eclipse';
 $('#app').inert=true;document.body.classList.add('playing');frame.src=mode==='fields'?'../battle.html?v=c9918bbe&fields'+(board!=null?'='+encodeURIComponent(board)+'&play':''):'../battle.html?v=c9918bbe';document.body.append(frame);frame.focus()
}
(function atmosphere(){
 let cv=$('#flecks'),c=cv.getContext('2d'),p=Array.from({length:110},()=>[Math.random(),Math.random(),Math.random(),Math.random()]),last=-50;
 function loop(t){
  requestAnimationFrame(loop);if(document.hidden||currentScreen!=='title'||window.eclipseView||SFUI.prefs.motion||t-last<42)return;
  last=t;const w=innerWidth,h=innerHeight;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
  for(const [x,y,z,v] of p){
   c.globalAlpha=(.53+Math.sin(v*26+t*.002)*.39)*z;c.fillStyle=x>.62?'#ff9f69':'#69f3ff';
   c.shadowBlur=6;c.shadowColor=c.fillStyle;c.fillRect((x+Math.sin(t*.0005+y*35)*.02)*w,(1-(t*.000032*z+y)%1)*h,1+2*z,1+3*v)
  }
 }
 requestAnimationFrame(loop)
})();

// The vault's print viewer never rolls cards or touches inventory.
(()=>{
 const dialog=$('#cover-gallery'),surface=dialog.querySelector('.print-stage');
 const featured=surface.querySelector('img'),strip=dialog.querySelector('.print-strip');
 let index=2,set;
 function showCover(next){
  index=(next+5)%5;
  const name=CARD[Covers.series[set].ids[index]].name;
  featured.src=Covers.src(set,index);
  featured.alt=name+' booster cover';
  dialog.querySelector('h2').textContent=name;
  dialog.querySelector('.print-seal').textContent=Covers.seals[index][0]+' seal   ·   0'+(index+1)+' / 05';
  [...strip.children].forEach((button,j)=>button.setAttribute('aria-pressed',String(j===index)));
  resetAngle()
 }
 function resetAngle(){surface.style.cssText=''}
 for(const product of document.querySelectorAll('.pack-product[data-case]')){
  const key=product.dataset.case,button=product.querySelector('.view-prints');
  button.setAttribute('aria-label','View covers for '+Covers.series[key].title);
  button.onclick=()=>{
   dialog.dataset.case=set=key;
   dialog.querySelector('small').textContent=Covers.series[set].title;
   dialog.classList.toggle('calm',!!SFUI.prefs.motion);
   strip.replaceChildren(...Covers.series[set].ids.map((n,i)=>{
    const b=document.createElement('button'),thumb=new Image();
    thumb.src=Covers.src(set,i);thumb.alt=CARD[n].name;
    b.append(thumb);b.onclick=()=>showCover(i);return b
   }));
   showCover(2);dialog.showModal()
  };
 }
 dialog.querySelector('.print-x').onclick=()=>dialog.close();
 dialog.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();showCover(index+(e.key==='ArrowLeft'?-1:1));strip.children[index].focus()
 };
 surface.onpointermove=e=>{
  if(dialog.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const b=surface.getBoundingClientRect(),x=(e.clientX-b.x)/b.width,y=(e.clientY-b.y)/b.height;
  surface.style.setProperty('--pitch',(0.5-y)*21+'deg');
  surface.style.setProperty('--yaw',(x-.5)*29+'deg');
  surface.style.setProperty('--reflect',100-x*100+'%')
 };
 surface.onpointerleave=surface.onpointercancel=surface.onpointerup=resetAngle
})();

// These links open the same learning screens as the main menu.
const learnView=new URLSearchParams(location.search).get('learn');
if(learnView==='academy')renderAcademy();
if(learnView==='guide')openGuide();

if(new URLSearchParams(location.search).has('duel'))show('online');
const resonanceRoute=new URLSearchParams(location.search).get('resonance');
if(resonanceRoute!==null)Archive.forge(resonanceRoute==='preview'?13:undefined,resonanceRoute==='preview');

// Direct entry to an exhibition. Uses the equipped Core and the existing
// battlefield gallery's save-free duel, never an active battle.
const boardRoute=new URLSearchParams(location.search).get('board');
if(boardRoute!==null)openEclipse('fields',null,null,boardRoute);

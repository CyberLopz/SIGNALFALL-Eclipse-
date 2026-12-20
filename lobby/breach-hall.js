'use strict';
const Raid=(()=>{
 const hall=document.createElement('dialog');
 hall.id='breach';hall.setAttribute('aria-labelledby','brTitle');document.body.append(hall);
 let clock,session,selected;
 function persist(){
  if(!session||S.breach.id!==Breach.week())return false;
  if(Breach.commit(S.breach,session.engine)){
   if(PROFILE.grantFoils(S).length)session.earnedFoil=session.engine.state.breach.n;
   save();return true
  }
  return false
 }
 function countdown(){
  const t=Breach.reset(S.breach.id)-Date.now();
  if(t<=0)return open();
  const h=Math.floor(t/3600000),m=Math.floor(t/60000)%60;
  $('#brTime').textContent=Math.floor(h/24)+'d '+h%24+'h '+m+'m'
 }
 function open(){
  const reveal=session?.earnedFoil;
  clearInterval(clock);session=null;
  const s=S.breach=Breach.restore(S.breach);
  const earned=Breach.bosses.filter(b=>S.collection[b.n]?.[b.skin]);
  const d=Breach.boss(s.id),p=Breach.phase(s.hp),cleared=!s.hp,owned=s.cores.includes(d.skin);
  const decks=S.grantedDecks.map(key=>({...SF_DECKS[key],key,label:key[0].toUpperCase()+key.slice(1)}));
  for(const c of S.customDecks)if(!SFEngine.validateDeck(c.cards,S.collection).length)decks.push({...c,key:c.id});
  if(!decks.length)decks.push({...SF_DECKS.bulwark,key:'loan',name:'Bulwark · Loaner'});
  const index=decks.findIndex(x=>x.key===(selected||S.activeCustomDeckId||S.chosenDeck));
  hall.style.setProperty('--ember',d.color);
  hall.classList.toggle('still',SFUI.prefs.motion);
  hall.innerHTML=`<div class="brDeck">
    <div class="brView form${p}" style="background-image:url(../art/${d.n}.webp)"></div>
    <div class="brHalo"></div><div class="brDust">${Array.from({length:32},(_,i)=>'<i style="left:'+i*79%100+'%;bottom:'+i*31%85+'%;animation-delay:-'+i*.81+'s"></i>').join('')}</div>
    <div class="brTop"><strong id="brTitle">BREACH</strong><span>SOLO &nbsp; / &nbsp; WEEKLY BOSS</span><small>Resets in <b id="brTime"></b></small><button id="brClose" aria-label="Close Breach">×</button></div>
    <main class="brMain">
     <div class="brEyebrow">${cleared?'Boss defeated':d.epithet}</div>
     <h2 class="${d.short?'brLong':''}">${d.name}</h2>
     <div class="brReadout"><b>${cleared?'Cleared':'Phase '+['','I','II','III'][p]}</b><span>${s.hp.toLocaleString('en-US')} <em>/ 1,000 HP</em></span></div>
     <div class="brMeter"><div style="width:${s.hp/10}%"></div></div>
     <div class="brThresholds"><span>III · 300</span><span>II · 650</span><span>I · 1,000</span></div>
     <div class="brIntel">${cleared?'The breach is sealed. Your Core and foil are permanent. The next boss is <b>'+Breach.boss(s.id+1).name+'</b>.':`<b>${d.strike}</b> hits every third boss turn for <b>${Breach.attack(s.hp,s.active?.breach.guard)} damage</b>. ${d.effect} Each defender KO deals 15 to the boss and blocks 6 from the next strike.`}</div>
     <div class="brPhases" ${cleared?"hidden":""}><span class="${p>=2?'hot':''}">II &nbsp; +1 Signal per turn</span><span class="${p===3?'hot':''}">III &nbsp; +5 ATK for defenders</span></div>
     <div class="brStats"><span><b>${s.attempts}</b> Attempts</span><span><b>${s.last}</b> ${s.active?'Current':'Last'} damage</span><span><b>${s.best}</b> Best attempt</span></div>
    </main>
    <aside class="brLoot"><canvas aria-hidden="true"></canvas><div><small>${owned?'UNLOCKED':'CLEAR REWARD'}</small><strong>${d.reward} Core</strong><span>+ ${Breach.label(d)}</span></div></aside>
    ${earned.length?'<button id="brRuin">View '+(earned.length===1?Breach.label(earned[0]):"Breach foils · "+earned.length)+'</button>':''}
    <div class="brAction">
      <p>${cleared?Breach.label(d)+' in your collection.':'12 rounds per attempt · Damage carries over until reset.'}</p>
      ${cleared?`<button id="brEquip" ${!identityOf().coreKit&&identityOf().core===d.skin?'disabled':''}>${!identityOf().coreKit&&identityOf().core===d.skin?'Equipped':'Equip '+d.reward+' Core'}</button>`:
       `${s.active?'':`<select aria-label="Breach deck" id="brSelect">${decks.map((deck,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+esc(deck.label||deck.name)+'</option>').join('')}</select>`}<button id="brEnter">${s.active?'Resume attempt':s.attempts?'Try again':'Enter Breach'} <span>⟫</span></button>`}
    </div>
   </div>`;
  $('#brClose').onclick=()=>hall.close();
  if(cleared)$('#brEquip').onclick=async()=>{if(await setIdentityUI({core:d.skin}))open()};
  else $('#brEnter').onclick=()=>{
   if(Breach.week()!==s.id)return open();
   const deck=decks[Number($('#brSelect')?.value)||0];
   if(!s.active)selected=deck.key;
   session={engine:Breach.start(s,deck.cards,Math.floor(Math.random()*4294967295)),boss:d};
   save();hall.close();openEclipse('breach')
  };
  if(!hall.open)hall.showModal();
  if($('#brRuin'))$('#brRuin').onclick=()=>showFoil(earned,owned?d:earned[0]);
  if(reveal)showFoil(earned,Breach.edition(reveal));
  Cores.preview(hall.querySelector('canvas'),d.skin,!SFUI.prefs.motion);
  countdown();clock=setInterval(countdown,15000)
 }
 function showFoil(earned,boss){
  if(!earned.includes(boss))return;
  const dialog=document.createElement('dialog');
  dialog.id='ruin-reward';dialog.setAttribute('aria-labelledby','ruin-title');
  const motion=!SFUI.prefs.motion&&S.settings.animatedArt!==false;
  function display(b){
   const d=CARD[b.n],equipped=preferredPrint(b.n)===b.skin;
   dialog.dataset.print=b.skin;
   dialog.innerHTML=`<div class="ruinShow">
    <div class="ruinPrint">${Breach.foilArt(b,motion)}<strong>${b.short||b.name}</strong><small>BREACH &nbsp; / &nbsp; ${b.n} • ${b.reward}</small></div>
    <div><small>BREACH EXCLUSIVE &nbsp; / &nbsp; LEGENDARY</small>
    <h2 id="ruin-title">${b.short||b.name}<br><em>${b.reward} Foil</em></h2>
    <p>Added to your collection. Use this print in any deck that includes ${b.name}.</p>
    <b>${d.cost} Bandwidth &nbsp; · &nbsp; ${d.atk} ATK &nbsp; · &nbsp; ${d.hp} HP</b>
    <div><button class="equip" ${equipped?'disabled':''}>${equipped?'Equipped':'Equip foil'}</button>${earned.length>1?'<button class="next">Next</button>':''}<button class="close">Done</button></div></div></div>`;
   dialog.querySelector('.equip').onclick=()=>{S.prints[b.n]=b.skin;save();display(b)};
   const next=dialog.querySelector('.next');
   if(next)next.onclick=()=>{display(earned[(earned.indexOf(b)+1)%earned.length]);dialog.querySelector('.next').focus()};
   dialog.querySelector('.close').onclick=()=>dialog.close()
  }
  display(boss);dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal()
 }
 hall.onclose=()=>{clearInterval(clock);hall.replaceChildren()};
 $('#m-breach').onclick=open;
 return {open,persist,get session(){return session}}
})();
if(new URLSearchParams(location.search).has('breach'))Raid.open();

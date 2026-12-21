'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], D=Object.fromEntries([...SF_CARDS,SF_SECRET].map(x=>[x.n,x])), art=n=>'art/'+n+'.webp', vids=Object.values(D).filter(d=>d.r==="L").map(d=>d.n), deckKeys=Object.keys(SF_DECKS), leaders=[13,37,61,85], names=['Atlas','Nyx','Abyss','Echo'], faces=[10,38,63,85],rarity={C:'Common',U:'Uncommon',R:'Rare',L:'Legendary'},kind={C:'Creature',P:'Protocol',R:'Relic'};
const icons={
home:'<path d="M3 11 12 3l9 8v10h-6v-7H9v7H3Z"/>',
sword:'<path fill="currentColor" stroke="none" d="M20.3 2 22 2l-.9 6.1L11 18.3l2.1 2.2-1.8 1.8-3.8-3.8L4 22l-2-2 3.5-3.5-3.8-3.8 1.8-1.8L6 13 16.4 2.6z"/>',
heart:'<path fill="currentColor" stroke="none" d="M12 21.4 3.1 13C-4 5.7 6.1-1.6 12 5.4 18-1.6 28 5.7 21 13Z"/>',
signal:'<path stroke-width="3.3" d="M4 19v-3m5 3v-7m5 7V8m5 11V4"/>',
gem:'<path fill="currentColor" stroke="none" d="M12 1 21 12 12 23 3 12Z"/><path stroke="#fff" stroke-width="1.2" fill="none" d="m6 12 6-8v11L6 12l12 0"/>',
book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
sound:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q7 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
gear:'<path d="m9 4 1-2h4l1 2 2 1 2.4-.2L22 9l-1.8 2v2l1.8 2-2.6 4.2L17 19l-2 1-1 2h-4l-1-2-2-1-2.4.2L2 15l1.8-2v-2L2 9l2.6-4.2L7 5Z"/><circle cx="12" cy="12" r="3.4"/>',
log:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2"/>',
deck:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
bolt:'<path fill="currentColor" d="M14 2 5 14h6l-1 8 9-12h-6z"/>',
plus:'<path d="M4 12h16M12 4v16"/>',
close:'<path d="M5 5l14 14M19 5 5 19"/>',
duel:'<path d="m4 4 16 16m-6-1 5-5M4 9V4h5M20 4 4 20m6-1-5-5m15-5V4h-5"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
shield:'<path d="M3 6 12 2l9 4v5q0 6-9 11-9-5-9-11Z"/>'
};
const icon=id=>'<svg viewBox="0 0 24 24" class="icon '+id+'" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="none">'+icons[id]+'</svg>';
const button=(op,label,ic='',cls='')=>'<button data-op="'+op+'" class="'+cls+'">'+(ic?icon(ic):'')+label+'</button>';
let game, B, myDeck='bulwark',theirDeck='requiem', busy=false, sel=null, aiTimer, matchID=0, showcase=true;
const finisherDemo=new URLSearchParams(location.search).has('finishers');
const summonDemo=!finisherDemo&&new URLSearchParams(location.search).has('summons');
const fieldDemo=!finisherDemo&&!summonDemo&&['fields','score'].some(key=>new URLSearchParams(location.search).has(key));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('eclipse2-'+k))??f}catch{return f}},write=(k,v)=>{if(finisherDemo||summonDemo||fieldDemo||bridge?.exhibition)return;try{localStorage.setItem('eclipse2-'+k,JSON.stringify(v))}catch{}};
let prefs=read('preferences',{sound:true,fx:94,music:82,motion:true,movies:true,speed:1}),custom=read('deck',[]), record=read('record',[0,0,0]);
let bridge;
try{bridge=window.parent.friendPreview?.(window)||window.parent.eclipseView}catch{}
const friend=bridge?.friend,raid=bridge?.raid;
const academy=bridge?.academy;
// Faint mark in empty enemy slots.
const emblem='<svg viewBox="0 0 100 120" class="emblem" fill="currentColor"><path d="m50 1 41 58-41 60L9 59zm0 6L14 59l36 53 36-53Z" fill-rule="evenodd"/><path d="m50 15 12 18-12-6-12 6zm-32 42 12-15 20-10 21 10 10 15-20-9-11 7-11-7zM23 62l18-7 9 8 9-8 18 7-19 6-8 26-8-26Z"/><path d="M7 35 0 59l23 30L6 59zm86 0 7 24-23 30 17-30z"/></svg>';
const sleeve=seat=>backArt(friend?.looks[seat]?.back||(!seat?bridge?.back:'cyan'));
const isDraft=bridge?.mode==='draft',career=!!raid||!!friend||!!academy||isDraft||bridge?.mode==='career';
if(bridge){
 const p=bridge.settings;
 Object.assign(prefs,{sound:!p.mute,fx:p.sfx,music:p.music,motion:p.motion,movies:p.cine,summons:p.summons,speed:p.speed,fast:p.speed===2,animated:p.animatedArt,haptics:p.haptics})
}
if(!['full','quick','off'].includes(prefs.summons))prefs.summons=prefs.movies===false?'off':'full';
if(matchMedia('(prefers-reduced-motion:reduce)').matches)prefs.motion=false;
const leave=()=>bridge?bridge.leave(false):self.frameElement?.hasAttribute('data-standalone')?parent.location.assign('./'):location.assign('./');
Fields.select((fieldDemo&&new URLSearchParams(location.search).get('fields'))||bridge?.field);
const attackVideos=vids.filter(n=>![38,62,63,86,133].includes(n));
const circuit=['deep','choir','bulwark','requiem'];
const enemy=()=>typeof raid!=="undefined"&&raid?(raid.boss.short||raid.boss.name):typeof friend!=="undefined"&&friend?B.sides[1].name:names[deckKeys.indexOf(theirDeck)],deckOf=id=>id==='custom'?custom:SF_DECKS[id].cards;
function init(b,stage=-1,locked=null){
 game=SFEngine.create(b?{state:b}:{decks:[locked||deckOf(myDeck),deckOf(theirDeck)],modifier:stage===3?"final-boss":null,seed:Math.random()*4294967295,aiDeckId:theirDeck,names:['Relay',enemy()]});B=game.state;if(!b)B.stage=stage;matchID++;busy=false;sel=null;
}
function opening(){
 myDeck='bulwark';theirDeck='requiem';showcase=true;init();
 const fields=[[1,13],[35,37,36]],hands=[[4,19,10,16,12],[30,26,40,32]];
 B.sides.forEach((s,i)=>{s.hand=fields[i].slice();s.pile=[1]});
 game.dispatch(0,{type:'mulligan',indices:[]});game.dispatch(1,{type:'mulligan',indices:[]});
 B.sides.forEach((s,i)=>{
 B.active=i;s.hand=fields[i].slice();s.bw=12;fields[i].forEach(()=>game.dispatch(i,{type:'play',handIndex:0}));
 s.field.forEach(c=>c.sick=false);s.hand=hands[i].slice();s.pile=deckOf(i?theirDeck:myDeck).slice();for(let n of fields[i].concat(s.hand)){const at=s.pile.indexOf(n);if(at>=0)s.pile.splice(at,1)}
 for(let k=s.pile.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[s.pile[k],s.pile[j]]=[s.pile[j],s.pile[k]]}s.turn=i?4:5;s.bw=i?2:5;s.signal=i?2:3;s.core=i?25:28;delete s.fatigue;
 });
 B.sides[0].core=18;B.sides[0].pile.pop();B.sides[0].relics.echoBell=D[96];
 B.active=0;B.log=['Fracture Echo Bell to restore 8 Core HP, or keep its passive effect.', 'Eclipse encounter · Turn 5. Break through the enemy line and destroy the Core.'];B.sides[0].field[0].hp=35;B.sides[1].field[2].hp=45;
}
function tools(){
 $('#tools').innerHTML=[['home','home','Main menu'],['guide','book','How to play'],['sound',prefs.sound?'sound':'mute',prefs.sound?'Mute audio':'Enable audio'],['settings','gear','Settings']].map(([o,i,t])=>'<button data-op="'+o+'" aria-label="'+t+'" title="'+t+'">'+icon(i)+'</button>').join('');
 $('#foot').innerHTML=friend?button('duelists','Duelists','shield')+button('concede','Concede','duel'):fieldDemo?button('fields','Arenas','deck')+button('duel','New duel','duel'):career?button('home','Save & exit','home')+button('concede','Concede','duel'):button('lab','Deck lab','deck')+button('duel','New duel','duel');
}
function battlePrint(n,side){
 if(friend)return friend.looks[side].prints[n]||'std';
 if(side===0&&bridge&&!isDraft&&!academy&&!fieldDemo&&(career||Breach.prints.includes(bridge.prints?.[n])&&['free','gauntlet'].includes(bridge.mode)))return bridge.prints?.[n]||'std';
 return 'std'
}
function card(n,c=null,hand=false,loop=false,owner=c&&B.sides[1].field.includes(c)?1:0){
 const finish=battlePrint(n,owner);
 const resonance=friend?friend.looks[owner].resonance?.[n]:owner===0?bridge?.resonance?.[n]:0;
 const useAlt=finish==='fa'&&['the-eleventh-day','subject-zero','saint-of-small-hours','duplex-wraith-legendary','the-drowned-root'].includes(D[n].art);
 const d=D[n], name=d.name, stats=d.t==='C', atk=c?game.damage(B.sides[0].field.includes(c)?0:1,c,null):d.atk;
 const image=Breach.edition(n,finish)?Breach.foilArt(Breach.edition(n),prefs.motion&&prefs.animated!==false):
  '<img alt="" draggable="false" src="'+(useAlt?'lobby/'+d.art+'-fa.webp':art(n))+'">'+(loop&&!useAlt&&prefs.animated!==false&&vids.includes(n)&&prefs.motion?'<video autoplay muted loop playsinline preload="metadata" poster="'+art(n)+'" src="art/'+n+'.mp4"></video>':'');
 return '<div class="card print-'+finish+' '+(d.r==='L'?'legend ':'')+(hand?'handcard':'unit')+'"><div class="face">'+image+'<div class="trim"></div>'+Resonance.frame(n,resonance)+'<div class="cardname" style="font-size:'+Math.min(12.1,145/name.length)+'cqw">'+name+'</div><div class="stats">'+(stats?'<b>'+icon('sword')+atk+'</b><b>'+icon('heart')+(c?c.hp:d.hp)+'</b>':'<strong>'+kind[d.t]+'</strong>')+'</div></div>'+(hand?'<div class="cost">'+d.cost+'</div>':'')+(c?'<div class="effects">'+(c.shield?'<span>'+icon('shield')+c.shield+'</span>':'')+(c.corr?'<span class="corrupt">! '+c.corr+'</span>':'')+(c.depth?'<span>D '+c.depth+'</span>':'')+(c.quar?'<span>Lock</span>':'')+(c.sick?'<span>ZZ</span>':c.attacked?'<span>Used</span>':'')+'</div>':'')+'</div>';
}
// Physical slots are independent of engine field order, which determines some passive effects.
function seatField(s,preferred,uid){
 const slots=[null,null,null];
 for(const c of s.field)if(Number.isInteger(c.seat)&&!slots[c.seat])slots[c.seat]=c;
 for(const c of s.field)if(!slots.includes(c)){
  const k=c.uid===uid&&Number.isInteger(preferred)&&!slots[preferred]?preferred:slots.findIndex(x=>!x);
  c.seat=k;slots[k]=c;
 }
 return slots
}
// Keep both sides mounted. A surviving legendary must retain the same
// decoder, playback position and DOM node even when its stats change.
function refreshSide(s,i){
 const seats=seatField(s),col=i?'foe':'ally';
 let half=$('.half.'+col);
 if(!half){
  half=document.createElement('section');half.className='half '+col;
  half.innerHTML='<div class="line" id="row'+i+'"></div>';$('#board').append(half)
 }
 half.style.removeProperty('z-index');
 const row=half.querySelector('.line');
 const idx=deckKeys.indexOf(i?theirDeck:myDeck), face=raid&&i?raid.boss.n:friend?friend.looks[i].face:bridge&&!i&&!fieldDemo?(bridge.avatar??10):faces[idx]||10, Max=Math.max(s.bw,Math.min(5,s.turn));
 const pilot='<button id="core'+i+'" class="pilot" data-op="pilot:'+i+'"><div class="bust"><div style="background-image:url('+art(face)+')"></div></div><div class="meta"><div class="pilotname">'+s.name+(i&&!friend&&!raid?'<small>AI</small>':'')+'</div><div class="life">'+icon('heart')+Math.max(0,s.core)+' <small>/ '+(s.maxCore||30)+'</small></div><div class="hp"><i style="width:'+Math.max(0,s.core/(s.maxCore||30)*100)+'%"></i></div><div class="funds"><span class="band">'+icon('gem')+'Bandwidth <b>'+s.bw+'/'+Max+'</b></span><span class="charge">'+icon('signal')+'Signal <b>'+s.signal+'</b></span></div></div></button>';
 if(half.pilotMarkup!==pilot){
  half.querySelector('.pilot')?.remove();row.insertAdjacentHTML('beforebegin',pilot);half.pilotMarkup=pilot;
  if(friend){
   const look=friend.looks[i],bust=half.querySelector('.bust');
   if(look.color)bust.style.setProperty('--c',look.color);
   if(look.animated&&prefs.animated!==false&&prefs.motion&&vids.includes(face)){
    bust.firstChild.innerHTML='<video autoplay muted loop playsinline src="art/'+face+'.mp4"></video>'
   }
  }else if(career&&!i)$('#core0 .pilotname').textContent=bridge.profileName
 }
 for(let j=0;j<3;j++){
  const old=row.children[j],c=seats[j];
  if(old&&!c&&old.classList.contains('empty'))continue;
  const markup=c?'<button data-uid="'+c.uid+'" id="u'+c.uid+'" data-n="'+c.n+'" class="slot live '+(c.sick||c.attacked?'exhaust':'')+'" aria-label="'+D[c.n].name+'">'+card(c.n,c,false,true)+'</button>':'<button class="slot empty" data-slot="'+j+'" data-op="slot:'+i+'" aria-label="Empty '+(i?'enemy':'allied')+' slot">'+(i?emblem:icon('plus'))+'</button>';
  if(old&&c&&old.id==='u'+c.uid&&old.dataset.n===String(c.n)){
   old.style.removeProperty('z-index');
   if(old.slotMarkup===markup)continue;
   const scratch=document.createElement('template');scratch.innerHTML=markup;
   const fresh=scratch.content.firstElementChild;
   if(fresh.querySelector('video')?.getAttribute('src')===old.querySelector('video')?.getAttribute('src')&&
      fresh.querySelector('img')?.getAttribute('src')===old.querySelector('img')?.getAttribute('src')&&
      !!fresh.querySelector('.ruinArt.burning')===!!old.querySelector('.ruinArt.burning')){
    old.className=fresh.className;
    old.querySelector('.stats').innerHTML=fresh.querySelector('.stats').innerHTML;
    old.querySelector('.effects').replaceWith(fresh.querySelector('.effects'));
    old.slotMarkup=markup;continue
   }
  }
  if(old){old.insertAdjacentHTML('beforebegin',markup);old.remove()}else row.insertAdjacentHTML('beforeend',markup);
  row.children[j].slotMarkup=markup
 }
 if(half.deckCount!==s.pile.length||half.deckName!==s.name){
  half.querySelector('.stack')?.remove();half.insertAdjacentHTML('beforeend','<button data-op="stack:'+i+'" aria-label="'+s.name+' deck, '+s.pile.length+' cards" class="stack" style="--size:'+s.pile.length+'">'+s.pile.map((n,j)=>j===s.pile.length-1?'<div class="back">'+sleeve(i)+'</div>':'<i class="leaf" style="--i:'+j+'"></i>').join('')+'<b>'+s.pile.length+'</b></button>');
  half.deckCount=s.pile.length;half.deckName=s.name
 }
}
function updateHand(el,html){
 if(el.lastHand!==html){el.innerHTML=html;el.lastHand=html}
}
function animateDraws(old){
 B.sides.forEach((s,i)=>{
  const taken=Math.max(0,old[i]-s.pile.length);
  if(!taken)return;
  const stack=$(i?'.foe .stack':'.ally .stack'),from=center(stack.querySelector('.back')||stack);
  const targets=$$(i?'#enemyhand .back':'#hand .held').slice(-taken);
  if(!prefs.motion){audio.play('draw',pan(from));return}
  stack.animate([{filter:'drop-shadow(0 0 12px var(--c))'},{filter:'drop-shadow(0 10px 8px #000b)'}],380);
  targets.forEach((el,j)=>{
   const to=center(el),delay=j*74,len=i?335:435;
   const flying=document.createElement('div');flying.className='arrival drawFlight '+(i?'foe':'ally');
   flying.innerHTML='<div class="back">'+sleeve(i)+'</div>'+(!i?card(+el.dataset.n,null,true):'');
   document.body.append(flying);
   const key=(x,y,k,r,a)=>({transform:'translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0) perspective(640px) rotateZ('+a+'deg) rotateY('+r+'deg) scale('+k+')'});
   const endScale=el.offsetWidth/flying.offsetWidth;
   flying.animate([key(...from,.56,0,i?-10:10),key((from[0]+to[0])*.5,(from[1]+to[1])*.5+(i?42:-50),i?.61:1.02,i?35:99,i?17:-18),key(...to,endScale,i?0:180,parseFloat(el.style.getPropertyValue('--r'))||0)],{duration:len,delay,easing:'cubic-bezier(.22,.5,.45,1)',fill:'both'}).onfinish=()=>flying.remove();
   el.animate([{opacity:0},{opacity:0,offset:.82},{opacity:1}],delay+len);
   setTimeout(()=>audio.play('draw',.42,1+j*.04,taken>1?.48:.94),delay)
  })
 })
}
// Practice uses the same selections, forecasts, damage effects and inputs as a duel.
function guideMatch(){
 document.body.classList.add('drill','full-training');
 if(!$('#coach'))$('#arena').insertAdjacentHTML('beforeend','<aside id="coach" aria-live="polite"></aside>');
 const player=B.sides[0],legal=B.active||B.over?[]:game.legalActions(0);
 const play=legal.find(a=>a.type==='play'&&D[player.hand[a.handIndex]].t==='C');
 let tip='End your turn to refill Bandwidth and ready your creatures next turn.';
 if(B.active)tip='Watch which defenders the opponent targets. Your field protects the Core.';
 else if(sel)tip=sel.mode==='over'?'Choose a highlighted target or resolve the Overclock.':'Tap a highlighted target or the center command. Cancel to rethink the move.';
 else if(legal.some(a=>a.type==='clearCorruption'))tip='Select a creature with 3 Corruption to clear it. This uses its action.';
 else if(!B.lesson?.play&&play)tip='Deploy '+D[player.hand[play.handIndex]].name+' by dragging it to an empty slot.';
 else if(legal.some(a=>a.overclock))tip='Overclock is ready. Select a creature and choose Overclock to spend Signal.';
 else if(legal.some(a=>a.type==='attack'))tip=B.sides[1].field.length?'Tap a ready attacker to preview damage, then choose a defender.':'Their Core is exposed. Drag a ready creature to the enemy crystal.';
 else if(play)tip='You can deploy '+D[player.hand[play.handIndex]].name+'. It will be ready on your next turn.';
 else if(legal.some(a=>a.type==='play'))tip='You still have playable cards. Inspect their effects or end your turn.';
 $('#coach').innerHTML='<div class="instruction"><b>Training match &nbsp; / &nbsp; Turn '+player.turn+'</b><span>'+tip+'</span></div>'+button('guide','Rules','','coach-key')
}
function updateCoach(){
 if(B.tutorial&&!academy)return guideMatch();
 if(!academy)return;
 const info=B.academy,step=academy.step(B),chapter=academy.chapter(info.id);
 document.body.classList.add('drill');
 if(!$('#coach'))$('#arena').insertAdjacentHTML('beforeend','<aside id="coach" aria-live="polite"></aside>');
 $$('.cue').forEach(el=>el.classList.remove('cue'));
 const coach=$('#coach'),done=info.passed||info.failed;
 const cue=selector=>document.querySelectorAll(selector).forEach(el=>el.classList.add('cue'));
 let prompt=step.prompt,a=step.action;
 if(done)prompt=info.passed?step.success:info.failed;
 else if(a){
  if(a.type==='end')cue('#end');
  if(a.type==='fracture')cue('#fracture');
  if(a.type==='play'||a.type==='attack'){
   const target=a.type==='play'?'[data-idx="'+a.handIndex+'"]':'#u'+a.uid;
   if(!sel||!sel.el.matches(target))cue(target);
   else if(a.overclock&&sel.mode!=='over'){
    cue('[data-op=over]');prompt='Choose Overclock to spend 3 Signal.'
   }else if(a.targetUid!=null){
    const targetUnit=getUnit(a.targetUid);if(!targetUnit)return;cue('#u'+a.targetUid);prompt='Tap '+D[targetUnit.n].name+' to '+(a.type==='play'?'apply the effect.':a.overclock?'unleash Overclock.':'strike.')
   }else{
    if(a.type==='attack'){
     cue('#reactor1');cue('[data-op=resolve]');prompt='Tap the enemy crystal or choose Strike Core.'
    }else{
     cue('[data-op=resolve]');prompt='Tap '+($('#action [data-op=resolve]')?.textContent||'the highlighted command')+' to play your card.'
    }
   }
  }
 }
 const header=chapter.name+' &nbsp; / &nbsp; '+(info.step+1)+' of '+chapter.steps.length;
 const hint=step.free?['Hint','Hint 2','Solution','Review'][info.hints||0]:'Why?';
 coach.innerHTML='<div class="instruction"><b>'+header+'</b><span>'+prompt+'</span></div>'+
   (!done?button('reason',hint,'','coach-key'):button('progress',info.failed?'Retry':info.finished?'Finish':'Next ›','','coach-key proceed'));
 $('#foot').innerHTML=button('home','Academy','home')+button('retry','Restart','');
 $('#end').disabled=!!done||busy||!!(a&&a.type!=='end');
 $('#end').textContent='End turn';
 if(done){
  $('#fracture').hidden=true;
  if((info.finished||info.failed||B.over)&&$('#shade').hidden)reportExercise()
 }
}
function reportExercise(){
 clearTimeout(toastTimer);$('#toast').classList.remove('on');
 const info=B.academy,c=academy.chapter(info.id),step=academy.step(B);
 const clean=step.free&&info.passed?(info.hints?'Solved with hints':'Clean clear'):'';
 const title=info.failed?'Try again':info.finished?'Lesson complete':'Trial cleared';
 const advance=info.failed?'Retry':info.finished?'Next lesson':'Next trial';
 const last=info.finished&&c===academy.chapters.at(-1);
 const next=last?'':button('progress',advance,'','primary');
 openPanel(title,'<div class="coach-result"><div class="kicker">'+c.name+' &nbsp; / &nbsp; '+(info.step+1)+' of '+c.steps.length+'</div><h2>'+step.title+'</h2><p>'+(info.failed||step.success)+'</p><strong>'+clean+'</strong><div class="buttons">'+next+button('home','Academy','home','small')+'</div></div>','coach-summary')
}
function loadExercise(advance){
 const info=B.academy;
 let id=info.id,index=info.step;
 if(advance&&info.passed){
  if(info.finished){
   const c=academy.chapters[academy.chapters.indexOf(academy.chapter(id))+1];
   if(!c)return leave();
   id=c.id;index=0
  }else index++
 }
 clearTimeout(aiTimer);reset();closePanel();
 game=bridge.engine=academy.create(id,index);B=game.state;B.stage=-1;matchID++;
 academy.persist(game.snapshot());render();audio.play('draw')
}
function explainExercise(){
 const info=B.academy,step=academy.step(B);
 if(step.free){info.hints=Math.min(3,(info.hints||0)+1);academy.persist(game.snapshot());updateCoach()}
 const copy=step.free&&info.hints<3?step['hint'+info.hints]:step.why;
 openPanel(step.title,'<div class="kicker">'+(step.free?(info.hints===3?'Solution':'Hint '+info.hints):'Tactical briefing')+'</div><p>'+copy+'</p>'+button('close','Back to practice','','primary'),'coach-summary')
}
function acceptsExercise(a){
 const expected=academy.step(B).action;
 if(B.academy.passed||B.academy.failed)return false;
 if(!expected||Object.entries(expected).every(([k,v])=>a[k]===v))return true;
 audio.play('deny');say(expected.overclock?'Choose Overclock before you strike.':'Follow the highlighted action.');return false
}

function render(){
 Battlefield.sync(B,matchID,Fields.current);
 B.fractureEnabled=true;
 if(!summonDemo&&prefs.summons!=='off')for(const n of B.sides[0].hand)if(legends[n])audio.prepare('summon-'+n);
 B.sides.forEach(refreshSide);
 Theatre.sync();
 updateHand($('#enemyhand'),B.sides[1].hand.map((n,i,h)=>'<div class="back" style="--r:'+(i-(h.length-1)/2)*6+'deg;--x:'+(i-(h.length-1)/2)*Math.min(69,335/h.length)+'%">'+sleeve(1)+'</div>').join(''));
 updateHand($('#hand'),B.sides[0].hand.map((n,i,h)=>{let x=i-(h.length-1)/2,gap=Math.min(102,530/h.length);return '<button class="held" data-idx="'+i+'" data-n="'+n+'" aria-label="'+D[n].name+'" style="--r:'+x*Math.min(4,22/h.length)+'deg;--x:'+x*gap+'%;--y:'+Math.pow(x*gap/95,2)*1.55+'%">'+card(n,null,true)+'</button>'}).join(''));
 pulse.sync();
 if(raid)RaidFX.hud();
 $('#round').innerHTML=(isDraft?'Draft '+bridge.stage+'/3 · ':'')+(B.stage>=0?(B.stage===3?'Boss':'Duel '+(B.stage+1)+'/4')+' · ':'')+'Turn '+String(Math.max(...B.sides.map(s=>s.turn))).padStart(2,'0');
 $('#end').disabled=busy||B.active===1||B.over||B.phase!=='battle';$('#end').textContent=B.active?'Enemy turn':'End turn';
 if(!$('.history'))$('#arena').insertAdjacentHTML('beforeend',button('history','Battle log','log','history'));
 document.body.classList.toggle('calm',!prefs.motion);document.body.classList.toggle('champion',!!prefs.gilded);if(B.over){$('#end').disabled=false;$('#end').textContent='Results'}
 updateCoach()
}
const saved=finisherDemo||summonDemo||fieldDemo?null:read('match',null);
if(career){
 game=bridge.engine;B=game.state;myDeck=bridge.deck;theirDeck=B.aiDeckId;showcase=false;B.stage=-1;
 if(friend)B.rollPending=true;
 else{B.sides[0].name='Relay';B.sides[1].name=academy?'Trainer':enemy()||'Rival'}
}else if(saved?.state){myDeck=saved.myDeck;theirDeck=saved.theirDeck;showcase=saved.showcase;init(saved.state)}else opening();
tools();render();

const wait=ms=>new Promise(r=>setTimeout(r,ms)), getUnit=uid=>B.sides.flatMap(s=>s.field).find(u=>u.uid===uid);
const center=el=>{if(!el)return null;let b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]};
const paint=i=>i?'#fb66fc':'#4cdcfa',pan=p=>p?(p[0]/innerWidth-.5)*1.65:0;
const persist=()=>!career&&write('match',B.over&&!(B.winner===0&&B.stage>=0&&B.stage<3)?null:{myDeck,theirDeck,showcase,state:game.snapshot()});
let toastTimer=0,seen=new Set(),drag=null;
// Chrome can keep treating everything inside an element as inert after a panel closes, if that
// element was moved with element.animate(). Cards then ignore every tap. #arena and #board hold
// the buttons, so set their styles by hand, and never call animate() on them.
function sweep(el,prop,ms,at){
 const start=performance.now();
 const step=now=>{
  const t=(now-start)/ms;
  if(t>=1){el.style[prop]='';return}
  el.style[prop]=at(Math.max(0,t));requestAnimationFrame(step)
 };
 requestAnimationFrame(step)
}
const between=(t,stops)=>{
 const j=Math.max(1,stops.findIndex(s=>s[0]>=t)),[a,x]=stops[j-1],[b,y]=stops[j];
 return x+(y-x)*(t-a)/(b-a)
};
// Safety net, run as a finger lands. If the open board ignores touches, locking and unlocking it
// clears Chrome's copy in time for the same tap to reach the card.
function wakeBoard(){
 const arena=$('#arena'),slot=$('#board .slot');
 if(!slot||arena.inert||!$('#shade').hidden||!$('#movie').hidden||$('dialog[open],#summoning,#surge,#core-break,#field-gallery')||document.body.classList.contains('rolling'))return;
 const b=slot.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
 if(x<0||y<0||x>innerWidth||y>innerHeight||document.elementFromPoint(x,y)?.closest('#board'))return;
 arena.inert=true;document.elementFromPoint(x,y);arena.inert=false;
 return true
}
function say(text,ms=1550){
 clearTimeout(toastTimer);let el=$('#toast');el.textContent=text;el.classList.add('on');toastTimer=setTimeout(()=>el.classList.remove('on'),ms)
}
function reset(){
 sel=null;$('#action').innerHTML='';$('#tooltip').innerHTML='';
 $$('.marked,.valid').forEach(e=>e.classList.remove('marked','valid'));$$('.forecast').forEach(e=>e.remove());VFX.aim(null);
 if((academy||B.tutorial)&&!busy&&!B.over&&!B.academy?.passed)updateCoach();
}
function showStats(n,c){
 let d=D[n];return '<small class="kicker">'+d.f+'  /  '+(n===0?'SECRET RARE':rarity[d.r])+' '+kind[d.t]+'</small><h2>'+d.name+'</h2><p>'+d.ab+'</p>'+(d.t==='R'?'<p class="gold"><b>Fracture</b> · '+SFEngine.fractureText(n)+'</p>':'')+(d.oc?'<p class="gold">'+d.oc.t+(n===13?' Overrun only applies to the standard strike.':'')+'</p>':'')+(c?'<p>HP '+c.hp+' / '+c.maxhp+' &nbsp; · &nbsp; Shield '+c.shield+' &nbsp; · &nbsp; Corruption '+c.corr+'</p>':'')
}
function hoverInfo(el){
 if(!el||drag||busy||sel||!$('#shade').hidden||!matchMedia('(hover:hover)').matches)return;
 let n=+el.dataset.n,u=getUnit(+el.dataset.uid);
 $('#tooltip').innerHTML=showStats(n,u);
 $('#tooltip').style.top=el.closest('.foe')?'15%':'55%';
}
function recommend(opts,mode){
 return opts.filter(a=> mode==='over'?a.overclock:mode==='heal'?a.type==='heal':!a.overclock&&a.type!=='heal')
}
function selectCard(el,mode='basic',partial=null){
 reset();if(busy||B.active||B.phase!=='battle'||B.over||B.academy?.passed)return;
 let hand=el.dataset.idx!=null,uid=+el.dataset.uid,n=+el.dataset.n,idx=+el.dataset.idx,d=D[n],unit=getUnit(uid);
 const all=game.legalActions(0).filter(a=>hand?a.handIndex===idx:a.uid===uid);
 if(!all.length){
  let msg=game.legal(0,hand?{type:'play',handIndex:idx}:{type:'attack',uid});
  if(el.closest('.foe'))return inspect(n,unit);
  audio.play('deny');say(msg==='Choose a valid target.'?'No valid target on the field.':msg||'No actions available.');if(!drag)inspect(n,unit,msg);return;
 }
 let opts=recommend(all,mode);if(!opts.length){mode=all[0].overclock?'over':'heal';opts=recommend(all,mode)}
 let split=false;
 if(partial){
  if(partial.allyUid!=null)opts=opts.filter(a=>a.targetUid===partial.targetUid).map(a=>({...a,aim:a.allyUid}));
  else if(partial.targetUid2!=null)opts=opts.filter(a=>a.targetUid===partial.targetUid).map(a=>({...a,aim:a.targetUid2}));
  else{
   split=true;
   opts=[partial,...B.sides[1].field.filter(c=>c.uid!==partial.targetUid).map(c=>({...partial,targetUid2:c.uid})).filter(a=>!game.legal(0,a))].map(a=>({...a,aim:a.targetUid2??a.targetUid}));
  }
 }else opts=opts.map(a=>({...a,aim:a.targetUid}));
 sel={el,hand,uid,n,idx,all,opts,mode,partial};el.classList.add('marked');
 let a=opts[0],direct=a?.aim==null,core=!hand&&direct&&a.type==='attack'&&!B.sides[1].field.length;
 let title=partial?(split?'Choose second hit':'Choose second target'):direct?(hand?d.t==='C'?'Deploy':d.t==='R'?'Equip':'Cast':a.type==='clearCorruption'?'Clear corruption':core?'Strike Core':mode==='over'?'Overclock':d.an||'Attack'):(mode==='heal'?'Support an ally':'Choose target');
 if(d.fx==='undelete'){openPanel('Recover a creature','<p>Choose a Rewritten creature to bring back with 30 HP.</p><div class=buttons>'+opts.map((o,j)=>button('recover:'+j,D[B.sides[0].grave.find(t=>t.uid===o.targetUid).n].name,'','small')).join('')+'</div>','recover');return}
 let bar=button('inspect','', 'info','plain')+(direct?button('resolve',title,'','primary'):'<b>'+title+'</b>');
 if(!partial&&all.some(a=>a.overclock))bar+=button('over',mode==='over'?'Basic':'Overclock · '+d.oc.c+' Signal','bolt','gold');
 else if(!hand&&!partial&&d.oc&&B.sides[0].signal<d.oc.c)bar+='<small class="oc-cost">Overclock · '+d.oc.c+' Signal</small>';
 if(!partial&&all.some(a=>a.type==='heal'))bar+=button('heal',mode==='heal'?'Attack':'Support','heart');
 if(split)bar+=button('single','One target');
 $('#action').innerHTML=bar+button('cancel','','close','plain');$('#action .plain').ariaLabel='Inspect card';$('#action .plain:last-child').ariaLabel='Cancel';
 if(hand&&direct)$$('.ally .empty').forEach(e=>e.classList.add('valid'));
 if(core)for(const target of $$('#reactor1,#core1'))target.classList.add('valid');
 const unique=new Set();
 for(let opt of opts){
  if(unique.has(opt.aim)||opt.aim==null)continue;unique.add(opt.aim);
  let dest=$('#u'+opt.aim);dest?.classList.add('valid');
  if(!dest||!getUnit(opt.aim)||(!partial&&(opt.allyUid!=null||opt.targetUid2!=null)))continue;
  const pred=game.preview(0,opt);if(!pred.sides)continue;
  let old=getUnit(opt.aim);if(!old)continue;let now=pred.sides.flatMap(s=>s.field).find(x=>x.uid===old.uid),diff=now?now.hp-old.hp:0,sh=now?old.shield-now.shield:0;
  let str=!now?'KO':(diff?(diff>0?'+':'')+diff:'')+(sh?' ◈ '+(sh>0?'-':'+')+Math.abs(sh):'');
  let spill=pred.sides[1].coreDelta;if(spill<0)str+=' · '+spill+' Core';
  if(str)dest.insertAdjacentHTML('beforeend','<span class="forecast">'+str+'</span>');
 }
 updateCoach();
}
function chooseTarget(el,dropped=false){
 if(!sel)return false;
 let {opts,hand,mode,partial,n}=sel,uid=Number(el?.dataset.uid),a=opts.find(x=>x.aim===uid);
 if(!a&&opts[0]?.aim==null){
  if(hand&&el?.matches('.reactor'))return false;
  if(hand&&D[sel.n].t==='C'&&el?.closest('.foe'))return false;
  if(hand&&(el?.matches('.ally .empty')||dropped))a=opts[0];
  if(!hand&&(el?.closest('.foe')||el?.id==='reactor1'&&el.classList.contains('valid'))&&opts[0].type==='attack')a=opts[0];
 }
 if(!a)return false;
 if(!partial&&(a.allyUid!=null||a.targetUid2!=null||((D[n].fx==='splitHit'||(a.overclock&&D[n].oc?.k==='ocGriever'))&&a.targetUid!=null&&B.sides[1].field.length>1)))selectCard(sel.el,mode,a);
 else execute(a,el?.dataset.slot!=null?+el.dataset.slot:undefined);
 return true
}
// Contact is measured in screen space. Banking and recoil follow the
// incoming blow even when the enemy attacks diagonally across the board.
function strikePath(from,to,height,power){
 const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1;
 const reach=Math.max(0,len-height*.41),bank=dx/len,sign=Math.sign(dy);
 const key=(offset,d,z,tilt,roll,k,easing='linear')=>({
  offset,easing,transform:'translate3d('+dx*d/len+'px,'+dy*d/len+'px,'+z+'px) rotateX('+tilt+'deg) rotateZ('+roll+'deg) scale('+k+')'
 });
 return [key(0,0,0,9,0,1,'ease-out'),key(.27,-height*.14,64,sign*18,-bank*11,1.09,'cubic-bezier(.62,0,.9,.56)'),
  key(.58,reach,0,-sign*12,bank*8,.99),key(.644,reach,0,-sign*8,bank*6,.97,'cubic-bezier(.16,.74,.29,1)'),
  key(.9,-height*.034*power,18,sign*4,-bank*3,1.02,'ease-in-out'),key(1,0,0,9,0,1)]
}
function deflect(el,from,power,guard){
 const p=center(el);if(!p||!from||!prefs.motion||!el.classList.contains('slot'))return;
 const dx=p[0]-from[0],dy=p[1]-from[1],k=el.offsetHeight*(guard?.045:.105)*power/(Math.hypot(dx,dy)||1);
 const pose=m=>'translate3d('+dx*k*m+'px,'+dy*k*m+'px,0) rotateX('+(9+13*m*Math.sign(dy))+'deg) rotateZ('+dx*k*m*.45+'deg)';
 el.animate([{transform:pose(0)},{offset:.16,transform:pose(1)},{offset:.56,transform:pose(-.21)},{transform:pose(0)}],{duration:320,easing:'ease-out'})
}
function floating(el,text,color,from){
 let p=center(el);if(!p)return;let tag=document.createElement('div');tag.className='float';tag.textContent=text;
 const x=from?p[0]-from[0]:0,y=from?p[1]-from[1]:-1,len=Math.hypot(x,y)||1;
 const travel=Math.min(innerWidth,innerHeight)*.105,margin=Math.min(125,innerWidth*.125);
 const frame=(t,k,opacity,offset)=>{
  const px=Math.max(margin,Math.min(innerWidth-margin,p[0]+x/len*t*travel));
  const py=Math.max(innerHeight*.058,Math.min(innerHeight*.94,p[1]+(y/len*t-.32*Math.sin(t*Math.PI))*travel));
  return {transform:'translate('+px+'px,'+py+'px) translate(-50%,-50%) scale('+k+')',opacity,offset}
 };
 Object.assign(tag.style,{color,whiteSpace:'nowrap'});document.body.append(tag);
 const frames=prefs.motion?[frame(0,.6,0,0),frame(.38,1.24,1,.14),frame(.8,1,1,.68),frame(1,1,0,1)]:
  [frame(0,1,1,0),frame(0,1,1,.78),frame(0,1,0,1)];
 const anim=tag.animate(frames,{duration:810});anim.onfinish=anim.oncancel=()=>tag.remove()
}
async function cinematic(n,d,actor){
 let m=$('#movie');m.hidden=false;m.style.setProperty('--c',paint(actor));m.style.backgroundImage='linear-gradient(90deg,#040617e6,#0e1125aa,#040617f2),url('+art(n)+')';
 const foil=Breach.edition(n,battlePrint(n,actor));
 if(foil){
  m.style.backgroundImage='linear-gradient(90deg,#110404ed,#5c120984,#110404ed),url('+Breach.poster(foil)+')';
  m.innerHTML='<div class="ruinStrike '+foil.skin+'" >'+Breach.foilArt(foil,prefs.animated!==false)+'</div><div class="caption"><small>'+Breach.label(foil).toUpperCase()+'</small><h2>'+d.an+'</h2></div><button class="small">Skip</button>';
  audio.play('charge',0,.78);
  await new Promise(done=>{
   const timer=setTimeout(done,2150);
   m.querySelector('button').onclick=()=>{clearTimeout(timer);done()}
  });
  m.hidden=true;m.replaceChildren();return
 }
 m.innerHTML='<video muted playsinline preload="auto" poster="'+art(n)+'" src="art/'+(attackVideos.includes(n)?'hit':'')+n+'.mp4"></video><div class="caption"><small>'+d.name+'</small><h2>'+d.an+'</h2></div><button class="small">Skip</button>';
 audio.play('charge',0,actor?.8:1);let v=m.querySelector('video');await new Promise(done=>{
  let timer=setTimeout(done,3700);const finish=()=>{clearTimeout(timer);done()};
  m.querySelector('button').onclick=finish;v.onended=finish;v.onerror=finish;v.onloadedmetadata=()=>{v.playbackRate=Math.min(3.5,v.duration/2.65)};v.play().catch(finish)
 });
 v.pause();m.hidden=true;m.innerHTML='';
}
async function execute(a,preferred,packet){
 if(academy&&!acceptsExercise(a))return;
 if(busy||B.over)return;reset();let i=packet?packet.i:friend?0:a.type==='concede'?0:B.active;
 if(friend&&game.legal(i,a)){if(packet)friend.reject();else say(game.legal(i,a));return}
 let s=B.sides[i],n=a.type==='fracture'?a.n:a.type==='play'?s.hand[a.handIndex]:getUnit(a.uid)?.n,d=D[n],src=a.uid?$('#u'+a.uid):null;
 const isAtk=a.type==='attack',isPlay=a.type==='play',leg=isAtk&&d.r==='L',col=a.overclock?'#ffcb5f':paint(i),move=prefs.motion;
 const oldPhase=raid?Breach.phase(B.sides[1].core):0;
 const beforeHP=B.sides.map(side=>side.core);
 const oldPiles=B.sides.map(side=>side.pile.length);
 const out=game.dispatch(i,a,preferred,packet);if(!out.ok){say(out.error);return}
 const destroyed=B.over&&!academy&&a.type!=='concede'?B.sides.findIndex(side=>side.core<=0):-1;
 const closeup=destroyed>=0&&move&&prefs.movies!==false;
 const deploy=out.events.find(v=>v.type==='deploy');
 if(deploy)seatField(B.sides[i],preferred,deploy.uid);
 busy=true;const progress=bridge?.commit(i,a,out,n,B);$('#end').disabled=true;$('#fracture').hidden=true;persist();
 const impacts=out.events.flatMap(e=>e.impacts||[]),id=matchID;
 const terrain=()=>{
  if(academy||id!==matchID||Fields.browsing||closeup)return;
  Battlefield.resolve(B,a,d,i,beforeHP,impacts,uid=>(center($('#u'+uid))?.[0]??innerWidth/2)/innerWidth,move)
 };
 const strikes=out.events.find(e=>e.type==='attack')?.strikes;
 let source=center(src),victim=a.targetUid?$('#u'+a.targetUid):$('#reactor'+(1-i));
 try{
  const foil=Breach.edition(n,battlePrint(n,i)),movieKey=foil?foil.skin:n;
  if(!closeup&&leg&&vids.includes(n)&&prefs.movies&&move&&(!seen.has(movieKey)||a.overclock)){seen.add(movieKey);await cinematic(n,d,i)}
  if(isAtk){
   const strong=leg||a.overclock||B.over, power=strong?1.43:1, duration=closeup?610:strong?465:330;
   const p=center(victim)||[innerWidth/2,innerHeight*.46],v=impacts.length>1&&a.targetUid==null&&!impacts.some(imp=>imp.side!==i&&imp.uid==null)?[innerWidth/2,innerHeight*(i?.63:.29)]:p;
   const color=a.overclock?'#ffc14b':({FIREWALL:'#24daff',GLITCH:'#fd387f',DEEP:'#3b7cff',CHOIR:'#ffb947',REWRITTEN:'#b675ff'}[d.f]||col);
   Guardians.notice(source,.25);
   audio.play('slice',pan(source),strong?.82:1.11,.94);
   if(move&&src){
    const slab=document.createElement('div');slab.className='attackTitle'+(i?' rival':'');
    slab.style.setProperty('--beam',color);slab.style.setProperty('--art','url('+(foil?Breach.poster(foil):art(n))+')');
    slab.innerHTML='<small>'+(a.overclock?'OVERCLOCK  /  ':'')+d.name+'</small><b>'+(d.an||'Strike')+'</b>';
    document.body.append(slab);
    slab.animate([{transform:'translateX(-60%)',opacity:0},{transform:'translateX(0)',opacity:1,offset:.14},{transform:'translateX(4%)',opacity:1,offset:.73},{transform:'translateX(30%)',opacity:0}],duration+435).onfinish=()=>slab.remove();
    VFX.combat('wind',source,v,color,d.f,power,duration);
    src.closest('.half').style.zIndex=3;
    src.style.zIndex=10;
    src.animate(strikePath(source,v,src.offsetHeight,power),{duration:duration/.58});
    if(!matchMedia('(pointer:coarse)').matches)sweep($('#board'),'filter',duration*1.57,t=>'brightness('+between(t,[[0,1],[.4,.67],[.66,1.32],[1,1]])+') saturate('+between(t,[[0,1],[.4,1.35],[.66,1],[1,1]])+')');
    await wait(duration)
   }
   const impactSound=strong?'nova':({FIREWALL:'rift',GLITCH:'vortex',DEEP:'nova',CHOIR:'pierce',REWRITTEN:'vortex'}[d.f]||'rift');
   Guardians.notice(v,strong?1.35:.95);
   if(!closeup)Scenery.react(v,strong||impacts.some(hit=>hit.destroyed));
   terrain();
   if(!closeup)pulse.impact();
   audio.play(impactSound,pan(v),a.overclock?.88:1);
   if(strong)audio.play('strike',pan(v),.82,.55);
   if(move&&!closeup){
    const guard=impacts.some(hit=>hit.side!==i&&hit.uid===a.targetUid&&hit.shieldLost&&!hit.hpDelta);
    VFX.combat(guard?'guard':'contact',v,source,guard?'#66edff':color,d.f,power,strong?690:540);
    if(!strikes&&!impacts.some(hit=>hit.uid!=null&&hit.uid===a.targetUid&&hit.destroyed))deflect(victim,source,power,guard);
    if(prefs.haptics&&navigator.vibrate)navigator.vibrate(strong?[32,30,55]:22);
    const cam=$('#arena'),angle=Math.atan2(v[1]-source[1],v[0]-source[0]);
    cam.style.transformOrigin='50% 50%';
    sweep(cam,'transform',strong?345:245,t=>{
     const k=(1-t)**2*power*(guard?.45:1),push=Math.sin(t*16)*k*Math.min(innerHeight*.009,7);
     return 'translate('+Math.cos(angle)*push+'px,'+Math.sin(angle)*push+'px) scale('+(1+.023*k)+')'
    });
   }
   // Attacks twice: show each strike with its own lunge, impact and number.
   if(strikes){
    const at=st=>st.uid==null?$('#reactor'+st.side):$('#u'+st.uid);
    const tag=st=>st.amount?'−'+st.amount:st.shieldLost?'Shield −'+st.shieldLost:'0';
    deflect(at(strikes[0]),source,power,!strikes[0].amount);
    floating(at(strikes[0]),tag(strikes[0]),'#ffae86',source);
    for(const st of strikes.slice(1)){
     await wait(move?250:140);
     const el=at(st),p=center(el)||v;
     if(move&&src){
      src.animate(strikePath(source,p,src.offsetHeight,.85),{duration:270});
      await wait(157);
      deflect(el,source,.85,!st.amount);
      VFX.combat(st.amount?'contact':'guard',p,source,st.amount?color:'#66edff',d.f,power*.85,460)
     }
     audio.play(impactSound,pan(p),a.overclock?.94:1.08);
     if(!closeup)pulse.impact();
     if(move&&prefs.haptics&&navigator.vibrate)navigator.vibrate(18);
     floating(el,tag(st),'#ffae86',source)
    }
   }
  }else if(a.type==='fracture'){
   await pulse.sequence('fracture',n,i);
   say(s.name+' · '+d.name+' shattered',1250);
  }else if(isPlay){
   let field=d.t==='C';let t=field?$('#row'+i+' [data-slot="'+getUnit(deploy?.uid)?.seat+'"]'):a.targetUid?victim:$('#reactor'+(impacts.find(imp=>imp.uid==null)?.side??i)),pt=center(t)||[innerWidth/2,innerHeight*.46];
   const origin=center(i?$('#enemyhand'):$('[data-idx="'+a.handIndex+'"]'))||pt;
   Guardians.notice(origin,.18);
   const entrance=d.r==='L'&&await Summons.play(n,i,origin,t,prefs.summons);
   if(move&&!entrance){
    if(field)VFX.cast(pt,col);
    let splash=document.createElement('div');splash.className='arrival';splash.innerHTML=card(n,null,true,false,i);document.body.append(splash);
    let key=(p,k,rot)=>({transform:'translate(-50%,-50%) translate3d('+p[0]+'px,'+p[1]+'px,0) perspective(620px) rotateY('+rot+'deg) scale('+k+')'});
    splash.animate([key(origin,.72,i?95:8),key([innerWidth/2,innerHeight*.46],1.24,0),key(pt,field?1:.25,0)],{duration:i?660:355,easing:'ease-in-out',fill:'forwards'});
    audio.play('draw',pan(origin));await wait(i?650:350);splash.remove()
   }
   if(d.r==='L'&&field){
    Guardians.notice(pt,1,3.5);Theatre.exchange(n,i)
   }else Guardians.notice(pt,field ? .66 : .48);
   if(!field)say(s.name+'  ·  '+d.name,1020);
   audio.play(field?'deploy':'magic',pan(pt),d.r==='L'?.74:1);VFX.burst(entrance&&t?center(t):pt,entrance?Summons.byId[n].light:col,entrance?1.9:field?1.2:.85)
  }else if(a.type==='end'){
   audio.play('turn',0,i?1:.78);
   const counter=academy&&out.events.find(e=>e.type==='attack'&&e.actor===1);
   if(counter){
    const from=$('#u'+counter.uid),to=counter.targetUid?$('#u'+counter.targetUid):$('#reactor0');
    const begin=center(from),end=center(to);
    if(begin&&end&&move){
     Guardians.notice(end,.8);
     from.animate([{transform:'translateY(0)'},{transform:'translateY(-10%)'},{transform:'translateY(36%)'},{transform:'translateY(0)'}],{duration:440});
     await wait(175);VFX.bolt(begin,end,paint(1))
    }
    audio.play('slice',pan(begin),.96);await wait(move?235:60)
   }else if(!academy)say((i?'Your turn':enemy()+'’s turn')+'   ·   '+B.sides[1-i].turn,900)
  }
  else audio.play('heal');
  if(progress?.unlocked&&!B.over)say(d.name+' · '+progress.unlocked+' unlocked in the Vault',2350);
  if(raid){
   const hit=out.events.find(e=>e.type==='bossStrike');
   if(hit)await RaidFX.play('strike',hit.amount);
   if(!B.over&&Breach.phase(B.sides[1].core)>oldPhase)await RaidFX.play('phase')
  }
  Theatre.portraits(beforeHP);
  if(closeup){
   if(Theatre.motion()&&prefs.movies)await wait(prefs.speed===2?155:360);
   if(leg&&destroyed!==i&&B.winner===i)await Theatre.finish(n,i,destroyed,foil);
   if(Fields.current==='frozen'&&Theatre.motion()){
    Guardians.notice(center($('#reactor'+destroyed)),1,1.75);
    audio.roar();await wait(480)
   }
   await CoreBreak.play(destroyed);
   pulse.impact(true);
   return
  }
  if(!isAtk){terrain();pulse.impact()}
  let ko=false;
  for(let imp of impacts){
   let el=imp.uid==null?$('#reactor'+imp.side):$('#u'+imp.uid);if(!el)continue;
   const p=center(el),v=imp.hpDelta??(imp.kind==='damage'?-imp.amount:imp.kind==='heal'?imp.amount:0);
   const kill=imp.destroyed||(imp.uid!=null&&!getUnit(imp.uid));
   // Double strikes already showed their own numbers.
   const struck=strikes?.some(st=>st.side===imp.side&&st.uid===imp.uid);
   let msg=struck?(kill?'KO':''):(v?(v>0?'+':'')+v:imp.shieldLost?'Shield −'+imp.shieldLost:imp.kind||'')+(kill?' KO':'');
   const incoming=isAtk&&imp.side!==i?source:null;
   if(msg)floating(el,msg,kill||v<0?'#ffae86':imp.shieldLost?'#75eeff':'#99fff1',incoming);
   if(move&&incoming&&!struck&&imp.uid!==a.targetUid&&imp.uid!=null){
    VFX.combat('contact',p,source,col,d.f,.56,405);
    if(!kill)deflect(el,source,.8,!!imp.shieldLost)
   }
   if(move&&!incoming)VFX.burst(p,v>0?'#64ffb5':col,imp.uid==null?.54:.82);
   if(kill&&imp.uid!=null){
    ko=true;
    if(move){
     VFX.shatter(el,p,incoming,col);
     el.animate([{opacity:1},{filter:'brightness(2.6)',offset:.6},{opacity:0}],{duration:100,fill:'forwards'})
    }
   }
   else if(move&&v<0&&imp.uid!=null)el.animate([{filter:'brightness(3.2)'},{filter:'brightness(1)'}],{duration:420})
  }
  if(ko)setTimeout(()=>audio.play('shatter',0,1,.85),100);
  // A deploy already has an arrival animation. Let its nonlethal
  // sparks and numbers finish independently of the next input.
  if(isAtk||B.over||ko||(!isPlay&&impacts.length))await wait(move?(B.over&&B.sides.some(s=>s.core<=0)?940:leg||a.overclock?575:415):160);
  if(leg&&(impacts.some(imp=>imp.side!==i&&imp.uid!=null&&!getUnit(imp.uid))||B.over&&B.winner===i))await pulse.sequence('finish',n,i);
 }finally{
  if(id===matchID){busy=false;render();animateDraws(oldPiles);if(academy){if(B.academy.passed)audio.play(B.academy.finished?'victory':'select')}else if(B.over)finish();else schedule()}
 }
}
function drainFriend(){
 if(busy||B.over||B.phase!=='battle')return;
 if(openingPending){
  openingPending=false;closePanel();render();say(B.active?enemy()+' moves first':'Your turn');
  animateDraws(B.sides.map(s=>s.hand.length+s.pile.length))
 }
 const packet=friend.take();
 if(!packet)return;
 if(!$('#shade').hidden)closePanel();
 execute(packet.a,packet.seat,packet)
}
let openingPending=true;
// Training content and fixed runs have their own difficulty.
function adjustableAI(){
 return !friend&&!raid&&!academy&&!isDraft&&!B.trialDeck&&!B.tutorial&&!B.campaignNode&&!(B.stage>=0)
}
function aiLevel(){
 if(B.trialDeck||B.tutorial)return 'trial';
 if(!adjustableAI())return 'standard';
 if(career)return prefs.soloLevel==='expert'?'expert':'standard';
 return prefs.level||'standard'
}
function schedule(){
 if(friend){queueMicrotask(drainFriend);return}
 if(academy||summonDemo)return;
 clearTimeout(aiTimer);
 if(B.active===1&&!B.over&&B.phase==='battle'&&!busy&&$('#shade').hidden)aiTimer=setTimeout(()=>execute(game.chooseAI(1,aiLevel())||{type:'end'}),prefs.speed===2?160:620)
}
function finish(){
 if(career&&!raid&&!isDraft&&!bridge.exhibition){
  busy=true;bridge.leave(true);return
 }
 if(!raid&&!friend&&!isDraft&&!finisherDemo&&!summonDemo&&!fieldDemo){
  record[B.winner===0?0:B.winner===1?1:2]++;write('record',record);
  if(B.winner===0&&B.stage===3){prefs.gilded=true;prefs.unlocked=true;write('preferences',prefs)}
 }
 audio.result(B.winner);
 if(prefs.haptics&&navigator.vibrate)navigator.vibrate(B.winner===0?[40,65,110]:B.winner===1?[155,70,40]:40);
 results(true)
}
function results(intro=false){
 const won=B.winner===0,run=B.stage>=0,more=run&&won&&B.stage<3;
 const primary=raid?button('home',won?'View rewards':'Return to Breach'):friend?button('again','Play again'):finisherDemo?button('replayBreak','Replay'):isDraft?button('route',won&&bridge.stage<3?'Continue draft':'Draft results'):
  more?button('advance','Next duel'):button('repeat',run?'Restart run':won?'Rematch':'Try again');
 const summary=raid?RaidFX.report():isDraft?(won&&bridge.stage===3?'Draft champion · Showcase unlocked':(won?'Route':'Run ended')+' · '+(bridge.stage-(won?0:1))+' / 3 wins'):
  run?(won&&B.stage===3?'Gauntlet cleared · Gold back unlocked':(more?'Gauntlet':'Run ended')+' · '+(B.stage+(won?1:0))+' / 4 wins'):'';
 clearTimeout(toastTimer);$('#toast').classList.remove('on');
 $('#shade').hidden=false;$('#arena').inert=true;
 document.body.classList.add('showing-verdict');
 $$('#board video').forEach(v=>v.pause());
 const host=$('#modal');host.className='endcard';host.setAttribute('aria-label','Match result');
 Verdict.show(host,{b:B,field:Fields.current,mode:raid?'Breach · Attempt '+B.breach.attempt:friend?'Duel preview':fieldDemo?'Test duel':finisherDemo?'Preview':isDraft?'Relic Draft':run?'Eclipse Gauntlet':'Free Play',opponent:B.sides[1].name,
  primary,extra:raid||friend?'':fieldDemo?button('fields','Arenas'):finisherDemo?button('browseBreak','Choose Core'):isDraft?'':button('duel','New duel'),home:raid?'':button(isDraft?'draftHome':'home','Home','home'),
  summary:[summary,bridge?.seasonXP?'+'+bridge.seasonXP+' Season XP':''].filter(Boolean).join(' · '),details:raid||friend||fieldDemo||finisherDemo||isDraft?'':'<h2>Free Play record</h2><p>'+record[0]+' wins · '+record[1]+' losses · '+record[2]+' draws</p>',
  intro,motion:prefs.motion})
}
function clearVerdict(){
 if(!document.body.classList.contains('showing-verdict'))return;
 document.body.classList.remove('showing-verdict');
 $('#modal').removeAttribute('aria-label');$('#modal').className=''
}
let swaps=[],draft=[],labFilter='All',query='',detail=null;
function openPanel(title,html,cls=''){
 clearVerdict();
 clearTimeout(aiTimer);$('#tooltip').innerHTML='';
 $('#shade').hidden=false;$('#arena').inert=true;
 $('#modal').className=cls;$('#modal').innerHTML='<div class="modalhead"><h1>'+title+'</h1><button data-op="close" aria-label="Close">'+icon('close')+'</button></div>'+html;
 $('#modal').scrollTop=0;$('#modal .modalhead button').focus({preventScroll:true});
}
function closePanel(){
 clearVerdict();
 $('#shade').hidden=true;$('#modal').innerHTML='';$('#arena').inert=false;schedule();
}
function inspect(n,u,msg){
 openPanel('Card details','<div class="details">'+foilView(n,u)+'<div>'+showStats(n,u)+(msg?'<p class="notice">'+msg+'</p>':'')+button('close','Back to battle','','small')+'</div></div>','inspect')
}
function duel(){
 const line=(id,title,allow)=>'<label>'+title+'<select id="'+id+'">'+deckKeys.concat(allow&&!SFEngine.validateDeck(custom).length?['custom']:[]).map(k=>'<option value="'+k+'" '+(k===(allow?myDeck:theirDeck)?'selected':'')+'>'+(SF_DECKS[k]?.name||'CUSTOM DECK')+'</option>').join('')+'</select></label><div id="'+id+'Desc" class="desc"></div>';
 openPanel('New duel',line('player','Your deck',true)+line('enemy','AI opponent',false)+'<label>Difficulty<select id="level"><option value="standard">Standard</option><option value="trial">Training</option><option value="expert">Expert · plans combos</option></select></label><p>Starting a duel replaces the current match.</p><div class="buttons">'+button('start','Start duel','','primary')+button('intro','Turn 5 showcase','','small')+'</div><div class="run">'+button('runInfo','Eclipse Gauntlet','duel')+'<span>Win four duels to earn the gold card back.</span></div>');
 $('#level').value=prefs.level||'standard';
 for(const id of ['player','enemy']){
  let el=$('#'+id);el.onchange=()=>{let deck=SF_DECKS[el.value];$('#'+id+'Desc').innerHTML='<img src="'+art(deck?leaders[deckKeys.indexOf(el.value)]:custom[0])+'"><p>'+(deck?.desc||'Your 20-card Deck Lab build.')+'</p>'};el.onchange()
 }
}
function aboutRun(){
 const owned=bridge?.claimed||deckKeys, pick=$('#player')?.value||bridge?.deck;
 const allowed=deckKeys.filter(id=>owned.includes(id));
 if(custom.length&&!SFEngine.validateDeck(custom).length)allowed.push('custom');
 const options=allowed.map(id=>'<option value="'+id+'">'+(SF_DECKS[id]?.name||'CUSTOM DECK')+'</option>').join('');
 if(!allowed.length)return openPanel('Eclipse Gauntlet','<p>Choose a starter in the main menu to enter the Gauntlet.</p>'+button('home','Main menu','','primary'),'run-setup');
 openPanel('Eclipse Gauntlet','<p>Take one deck through four consecutive battles. Each victory restores your Core and reshuffles your deck. A loss or a draw ends the run.</p><div class="rivals">'+circuit.map(k=>'<div><img src="'+art(leaders[deckKeys.indexOf(k)])+'"><b>'+names[deckKeys.indexOf(k)]+'</b></div>').join('')+'</div><p>Nyx gains one Signal each turn and adds 10 Shield to her first creature every third turn. Defeat her to unlock a gold card back.</p><label>Your deck<select id="player">'+options+'</select></label><p>Standard difficulty · Replaces your Free Play match.</p><div class="buttons">'+button('circuit','Begin run','','primary')+button('home','Main menu','','small')+'</div>','run-setup');if(allowed.includes(pick))$('#player').value=pick
}
function start(intro=false,stage=-1,locked=null){
 clearTimeout(aiTimer);reset();seen.clear();swaps=[];
 audio.resumeBattle();
 if(intro)opening();else{showcase=false;if(stage>=0)theirDeck=circuit[stage];init(null,stage,locked)}
 if(!intro)B.rollPending=true;
 closePanel();persist();render();audio.play('turn');if(!intro)enterMatch();else say('Eclipse  ·  Turn 5')
}
async function enterMatch(){
 if(busy)return;
 if(B.initiative){B.active=B.initiative[0]>B.initiative[1]?0:1;B.rollPending=false;return mulligan()}
 if(!B.rollPending||B.tutorial||B.actionCount)return mulligan();
 const id=matchID;
 busy=true;$('#arena').inert=true;document.body.classList.add('rolling');
 try{
  await Initiative.ready();
  if(id!==matchID)return;
  // Persist before the first bounce so a reload cannot reroll the opening.
  const dice=Object.freeze(bridge?.friend?.roll||Initiative.roll());
  B.active=dice[0]>dice[1]?0:1;
  B.initiative=dice;B.rollPending=false;
  B.log.push('Turn order · You '+dice[0]+' / '+enemy()+' '+dice[1]+' · '+(B.active?enemy()+' goes first.':'You go first.'));
  bridge?.saveInitiative?.();persist();
  await Initiative.show(B.initiative,enemy(),prefs);
 }finally{
  document.body.classList.remove('rolling');
  if(id===matchID){busy=false;render();mulligan();bridge?.friend?.ready(schedule)}
 }
}
function duelists(){
 if(!friend)return '';
 return '<div class="roster">'+friend.looks.map((x,i)=>'<div style="--rim:'+(x.color||paint(i))+'"><img alt="" src="'+art(x.face)+'"><div><b>'+B.sides[i].name+'</b><strong>'+x.titleName+'</strong><span>'+x.coreName+' Core · '+x.frameName+'</span></div></div>').join('')+'</div>'
}
function mulligan(){
 if(friend?.locked)return openPanel('Hand locked',duelists()+'<p role="status">'+(bridge.exhibition?'Choose '+enemy()+'’s hand on the other board. On a phone, tap '+enemy()+' at the top.':'Waiting for '+enemy()+' to choose an opening hand.')+'</p>'+button('home','Leave duel','','small'),'wide required');
 const hint=(B.tutorial||B.starterGuide||(!friend&&!read('resource-hint',false)&&!fieldDemo))?
  '<div class="resource-tip"><b>Bandwidth</b> refills each turn and pays for cards. <strong>Signal</strong> comes from card effects and carries over. Spend it on Overclocks.'+(B.starterGuide?'<br>'+String(B.starterGuide).replaceAll('&','&amp;').replaceAll('<','&lt;'):'')+'</div>':'';
 openPanel('Opening hand',duelists()+hint+'<p>'+(B.initiative?'Dice · You '+B.initiative[0]+' / '+enemy()+' '+B.initiative[1]+' · ':'')+(B.active?enemy()+' moves first.':'You move first.')+(B.tutorial?' Keep Sentipup for a 1 BW opening and Aegis Prime for turn four.':' Choose cards to exchange or keep your hand. Draw one card at the start of your turn.')+'</p><div class="mull">'+B.sides[0].hand.map((n,i)=>'<button data-op="swap:'+i+'" class="'+(swaps.includes(i)?'picked':'')+'">'+card(n,null,true)+'</button>').join('')+'</div><div class="buttons">'+button('keep',swaps.length?'Exchange '+swaps.length:'Keep hand','','primary')+(career?button('home',friend?'Leave duel':'Main menu','','small'):button('duel','Change matchup','','small'))+'</div>','wide required')
}
function settings(){
 const range=(k,t)=>'<label>'+t+' <input type="range" data-key="'+k+'" min="0" max="100" value="'+prefs[k]+'"><output>'+prefs[k]+'</output></label>';
 const toggle=(k,t)=>'<label>'+t+'<input type="checkbox" data-key="'+k+'" '+(prefs[k]?'checked':'')+'></label>';
 const challenge=adjustableAI()?'<label>AI difficulty<select data-key="'+(career?'soloLevel':'level')+'">'+(career?'':'<option value="trial">Training</option>')+'<option value="standard">Standard</option><option value="expert">Expert · plans combos</option></select></label>':'';
 openPanel('Settings',challenge+toggle('sound','Audio')+range('music','Music')+range('fx','Sound effects')+toggle('movies','Attack & Core cinematics')+'<label>Legendary summons<select data-key="summons"><option value="full">Full</option><option value="quick">Quick</option><option value="off">Off</option></select></label>'+toggle('motion','Motion and particles')+toggle('fast','Fast AI turns')+(prefs.unlocked?toggle('gilded','Gold card back'):'')+'<div class="buttons">'+button('sample','Test impact','sound','small')+button('close','Done','','primary')+'</div><p class="note">Music · Collapse, 148 BPM in Drop C<br>Progress saves on this device.</p>');
 if(challenge)$('[data-key='+(career?'soloLevel':'level')+']').value=aiLevel();
 $('[data-key=summons]').value=prefs.summons;
 $$('[data-key]').forEach(el=>el.oninput=()=>{
  let key=el.dataset.key;prefs[key]=['summons','level','soloLevel'].includes(key)?el.value:el.type==='checkbox'?el.checked:+el.value;if(el.nextElementSibling)el.nextElementSibling.textContent=el.value;
  prefs.speed=prefs.fast?2:1;write('preferences',prefs);bridge?.sync(prefs);audio.volumes();tools();if(academy)updateCoach();if(key==='motion'||key==='gilded'){reset();render();VFX.refresh()}
 })
}
function guide(){
 clearTimeout(aiTimer);
 $('#tooltip').innerHTML='';
 EclipseLearn.open('guide',{close:schedule,sound:()=>audio.play('tap')})
}
function status(i,stack){
 let s=B.sides[i],list=Object.values(s.relics),pile=s.pile.slice().sort((a,b)=>a-b);
 const reaction=!stack&&!i&&!friend&&bridge?.seasonEmote?button('seasonEmote',bridge.seasonEmote==='rise'?'Emote · Rise again':'Emote · Hold the line','','small'):'';
 openPanel(s.name+(stack?' · Deck':' · Core'),(raid&&i?RaidFX.rules():'')+'<p>'+s.core+' Core HP · '+s.bw+' Bandwidth · '+s.signal+' Signal</p><p>'+pile.length+' cards left · '+s.hand.length+' in hand · '+s.grave.length+' destroyed</p><h3>Active relics · '+(s.fractured?'Fracture spent':'Fracture ready')+'</h3>'+(list.map(d=>'<p><b>'+d.name+'</b> · '+d.ab+'</p>').join('')||'<p>None equipped</p>')+(stack&&!i?'<h3>Remaining cards</h3><p>'+pile.map(n=>D[n].name).join(' · ')+'</p>':'')+(s.grave.length?'<h3>Graveyard</h3><p>'+s.grave.map(c=>D[c.n??c].name).join(' · ')+'</p>':'')+reaction+button('close','Back to battle','','primary'))
}
function lab(){
 openPanel('Deck Lab','<div class="deckbar"><select aria-label="Base deck" id="starter"><option value="">Load starter</option>'+deckKeys.map(k=>'<option value="'+k+'">'+SF_DECKS[k].name+'</option>').join('')+'</select><select aria-label="Filter by faction" id="faction">'+['All',...new Set(Object.values(D).map(d=>d.f)),'In deck'].map(k=>'<option>'+k+'</option>').join('')+'</select><input type="search" id="search" aria-label="Find cards" placeholder="Search cards"></div><div class="library"></div><div class="deckbar bottom"><b id="count"></b>'+button('clear','Clear','','small')+button('save','Save deck','','primary')+'</div>','lab');
 $('#starter').onchange=e=>{if(e.target.value){draft=deckOf(e.target.value).slice();$('#starter').value='';grid()}};
 $('#faction').value=labFilter;$('#faction').onchange=e=>{labFilter=e.target.value;grid()};
 $('#search').value=query;$('#search').oninput=e=>{query=e.target.value;grid()};grid()
}
function grid(){
 let cards=Object.values(D).filter(d=>(labFilter==='All'||d.f===labFilter||labFilter==='In deck'&&draft.includes(d.n))&&(d.name+' '+d.ab+' '+rarity[d.r]+' '+kind[d.t]).toLowerCase().includes(query.toLowerCase()));
 $('#count').textContent=draft.length+'/20 cards · '+draft.filter(n=>D[n].r==='L').length+'/2 Legendary';
 $('.library').innerHTML=cards.map(d=>'<div><button aria-label="Inspect '+d.name+'" class="thumb" data-op="detail:'+d.n+'">'+card(d.n,null,true)+'</button><div class="quantity">'+button('remove:'+d.n,'−')+draft.filter(n=>n===d.n).length+button('add:'+d.n,'+')+'</div></div>').join('')||'<p>No cards match.</p>';
}
function changeDeck(n,plus){
 if(plus){let err= draft.length>=20?'Remove a card first.':draft.filter(k=>k===n).length>=2?'Two copies per card.':D[n].r==='L'&&draft.filter(k=>D[k].r==='L').length>=2?'Two Legendaries per deck.':'';
 if(err)return say(err);draft.push(n)}else if(draft.includes(n))draft.splice(draft.indexOf(n),1);
 grid()
}
function operation(str){
 let [op,arg]=str.split(':'),i=+arg;
 if(op==='sound'){prefs.sound=!prefs.sound;write('preferences',prefs);bridge?.sync(prefs);audio.volumes();tools();if(academy)updateCoach();audio.play('select');return}
 if(busy)return;
 audio.play('tap');
 switch(op){
 case 'replayBreak':if(finisherDemo)CoreBreak.startDemo();return;
 case 'browseBreak':if(finisherDemo)CoreBreak.menu();return;
 case 'fracture':reset();return pulse.panel();
 case 'shatter':closePanel();return execute({type:'fracture',n:i});
 case 'recover':{let choice=sel.opts[i];closePanel();return execute(choice)}
 case 'flip':$('.solid').classList.toggle('turned');audio.play('draw');return;
 case 'guide':return guide();
 case 'retry':if(academy)loadExercise(false);return;
 case 'progress':if(academy)loadExercise(true);return;
 case 'reason':if(academy)explainExercise();return;
 case 'settings':return settings();
 case 'route':return bridge.leave(true);
 case 'draftHome':return bridge.leave(false,true);
 case 'fields':if(fieldDemo)location.replace('battle.html?fields='+Fields.current);return;
 case 'duelists':return openPanel('Duelists',duelists()+'<p>'+friend.arena+' · Host battlefield</p>'+button('close','Back to battle','','primary'),'wide');
 case 'again':return bridge.restart();
 case 'abandon':return leave();
 case 'home':
  if(!friend||bridge.exhibition||B.over)return leave();
  if(B.phase==='mulligan')return openPanel('Leave duel?','<p>This will disconnect both players. No result will be recorded.</p><div class="buttons">'+button('abandon','Leave duel')+button('close','Stay','','primary')+'</div>');
  return operation('concede');
 case 'concede':return openPanel('Concede match?','<p>'+(raid?'Damage to the boss carries over to your next attempt.':bridge?.exhibition?'End this practice duel without recording a result.':'This match will count as a loss.')+'</p><div class="buttons">'+button('giveup','Concede','','primary')+button('close','Keep playing','','small')+'</div>');
 case 'giveup':closePanel();clearTimeout(aiTimer);return execute({type:'concede'});
 case 'sample':audio.play('slice');return setTimeout(()=>audio.play('nova'),315);
 case 'duel':return duel();
 case 'repeat':return start(showcase,B.stage>=0?0:-1);
 case 'circuit':myDeck=$('#player').value;prefs.level='standard';write('preferences',prefs);return start(false,0);
 case 'advance':if(B.stage>=0&&B.stage<3&&B.winner===0)return start(false,B.stage+1,B.playerCards);return;
 case 'runInfo':return aboutRun();
 case 'start':myDeck=$('#player').value;theirDeck=$('#enemy').value;prefs.level=$('#level').value;write('preferences',prefs);return start();
 case 'intro':return start(true);
 case 'history':return openPanel('Battle log','<div class="logs">'+Battlefield.history()+B.log.slice().reverse().map(t=>'<p>'+t.replace(/<(?!\/?b>)[^>]*>/g,'')+'</p>').join('')+'</div>'+button('close','Close','','small'));
 case 'close':if($('#modal').classList.contains('run-setup'))return leave();if($('.recover'))reset();if($('#modal').classList.contains('required'))return friend?operation('home'):career?leave():duel();closePanel();if(B.phase==='mulligan')mulligan();return;
 case 'seasonEmote':{
  closePanel();if(!bridge?.seasonEmote)return;
  const tag=document.createElement('div');
  tag.className='sun-reaction '+bridge.seasonEmote;
  tag.textContent=bridge.seasonEmote==='rise'?'✦  RISE AGAIN':'⬡  HOLD THE LINE';
  document.querySelector('.sun-reaction')?.remove();document.body.append(tag);
  audio.play(bridge.seasonEmote==='rise'?'charge':'deploy',0,.85,.52);
  if(prefs.motion)tag.animate([{opacity:0,transform:'translate(-50%,8px) scale(.7)'},{opacity:1,transform:'translate(-50%,0) scale(1)'},{opacity:1,offset:.76},{opacity:0}],{duration:1800});
  setTimeout(()=>tag.remove(),1800);return
 }
 case 'pilot':case 'stack':return status(i,op==='stack');
 case 'swap':if(swaps.includes(i))swaps.splice(swaps.indexOf(i),1);else swaps.push(i);return mulligan();
 case 'keep':{
  if(friend){friend.hand(swaps.slice());if(B.phase==='mulligan')mulligan();return}
  write('resource-hint',true);
  for(const actor of [0,1])if(!B.mulligans[actor]){
   let a=actor?game.chooseAI(1):{type:'mulligan',indices:swaps},out=game.dispatch(actor,a);
   if(!out.ok)return say(out.error);bridge?.commit(actor,a,out)
  }
  closePanel();persist();render();say((B.active?enemy()+'’s turn':'Your turn')+'  ·  1');
  animateDraws(B.sides.map(s=>s.hand.length+s.pile.length));return
 }
 case 'lab':reset();draft=custom.length?custom.slice():deckOf(myDeck).slice();labFilter='All';query='';return lab();
 case 'clear':draft=[];return grid();
 case 'detail':detail=$('.library').scrollTop;return openPanel('Card details','<div class="details">'+foilView(i,null)+'<div>'+showStats(i)+button('backLab','Back to Deck Lab','','small')+'</div></div>','inspect cardDetail');
 case 'backLab':lab();$('.library').scrollTop=detail;return;
 case 'add':case 'remove':return changeDeck(i,op==='add');
 case 'save':{let errors=SFEngine.validateDeck(draft);if(errors.length)return say(errors[0]);custom=draft.slice();write('deck',custom);closePanel();say('Custom deck saved. Select it in New duel.');return}
 case 'end':if(academy&&(B.over||B.academy.passed))return;if(B.over)return results();if(!B.active&&!B.over&&B.phase==='battle')execute({type:'end'});return;
 case 'slot':if(sel)return say('Choose a highlighted target.');return say(i?'Enemy deployment slot':'Drag a creature here to deploy.');
 case 'cancel':return reset();
 case 'inspect':if(sel)inspect(sel.n,getUnit(sel.uid));return;
 case 'resolve':if(sel)execute(sel.opts[0]);return;
 case 'single':if(sel)execute(sel.partial);return;
 case 'over':case 'heal':if(sel)selectCard(sel.el,sel.mode===op?'basic':op);return;
 }
}
function press(el){
 if(busy)return;
 if(sel&&$('#shade').hidden&&chooseTarget(el))return;
 if(sel&&el?.id==='reactor1')return say('Choose a highlighted target.');
 if(el?.dataset.op){
  if(el.dataset.op==='close'&&$('.cardDetail'))return operation('backLab');
  return operation(el.dataset.op);
 }
 if(!el?.dataset.n){reset();return}
 if(sel?.el===el){reset();return}
 if(el.closest('.foe')||B.active||B.over){
  if(sel&&el.closest('.foe'))return say('Choose a highlighted target.');
  return inspect(+el.dataset.n,getUnit(+el.dataset.uid))
 }
 audio.play('select',pan(center(el)));selectCard(el)
}
let suppress=false;
document.addEventListener('click',e=>{
 if(suppress&&e.detail){suppress=false;return}
 if(e.target===$('#shade'))return press($('#modal [data-op=close]'));
 if(!$('#movie').hidden)return;
 let el=e.target.closest('button');
 if(!$('#shade').hidden&&!el)return;
 press(el)
});
document.addEventListener('contextmenu',e=>{let el=e.target.closest('[data-n]');if(el&&!busy){e.preventDefault();inspect(+el.dataset.n,getUnit(+el.dataset.uid))}});
document.addEventListener('pointerover',e=>{let el=e.target.closest('[data-n]');if(el&&!el.contains(e.relatedTarget))hoverInfo(el)});
document.addEventListener('pointerout',e=>{let el=e.target.closest('[data-n]');if(el&&!el.contains(e.relatedTarget))$('#tooltip').innerHTML=''});
document.addEventListener('pointerdown',e=>{
 suppress=false;if(busy||B.over)return;
 const target=wakeBoard()?document.elementFromPoint(e.clientX,e.clientY):e.target;
 if(B.active||e.button!==0||drag)return;
 let el=target?.closest('.held,.ally .live');if(!el||el.classList.contains('valid'))return;
 drag={id:e.pointerId,el,p:[e.clientX,e.clientY],start:center(el),hand:el.matches('.held'),active:false}
});
document.addEventListener('pointermove',e=>{
 let el=e.target.closest('[data-n]');
 if(e.pointerType!=='touch'&&el&&!drag&&prefs.motion){let b=el.getBoundingClientRect();el.style.setProperty('--tilt',((e.clientX-b.left)/b.width-.5)*18+'deg')}
 if(!drag||drag.id!==e.pointerId)return;
 let q=[e.clientX,e.clientY],a=drag;
 if(!a.active){
  if(Math.hypot(q[0]-a.p[0],q[1]-a.p[1])<8)return;
  if(sel?.el!==a.el)selectCard(a.el);
  if(!sel||!$('#shade').hidden){drag=null;return}
  a.active=true;audio.play('draw');
  if(a.el.isConnected&&a.el.hasPointerCapture(e.pointerId)===false){
   try{a.el.setPointerCapture(e.pointerId)}catch{cancelDrag(e);return}
  }
  if(a.hand){a.ghost=document.createElement('div');a.ghost.className='arrival ghost';a.ghost.innerHTML=card(sel.n,null,true);document.body.append(a.ghost)}
 }
 if(a.ghost)a.ghost.style.transform='translate(-50%,-50%) translate('+q[0]+'px,'+q[1]+'px) rotateZ(5deg)';
 else VFX.aim(a.start,q);
});
// Prefer an exact hit. Only help a fingertip in the empty gap beside a
// highlighted target, and leave an ambiguous gap unclaimed.
function nearbyTarget(x,y,targets){
 let choice,nearest=Math.min(14,innerHeight*.029),second=Infinity;
 for(const candidate of targets){
  const b=candidate.getBoundingClientRect();
  if(!b.width||!b.height)continue;
  const d=Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));
  if(d<nearest){second=choice?nearest:Infinity;nearest=d;choice=candidate}
  else second=Math.min(second,d)
 }
 return second-nearest>2?choice:null
}
function cancelDrag(e){
 if(!drag||e?.pointerId!=null&&drag.id!==e.pointerId)return;
 const a=drag;drag=null;
 if(!a.active)return;
 a.ghost?.remove();suppress=true;reset()
}
window.addEventListener('blur',cancelDrag);
window.addEventListener('orientationchange',cancelDrag);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag()});
document.addEventListener('lostpointercapture',e=>{if(e.target===drag?.el)cancelDrag(e)});
function drop(e){
 if(!drag||e.pointerId!==drag.id)return;let a=drag;drag=null;if(!a.active)return;
 suppress=true;a.ghost?.remove();VFX.aim(null);
 let dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
 if(!dest&&e.pointerType==='touch'&&e.type==='pointerup')
  dest=nearbyTarget(e.clientX,e.clientY,$('.slot.valid,.reactor.valid'));
 if(e.type!=='pointercancel'&&(dest?.id==='reactor1'&&!a.hand||e.clientY>innerHeight*.095&&e.clientY<innerHeight*.78)&&(!a.hand||!dest?.matches('.held'))&&chooseTarget(dest,a.hand))return;
 reset()
}
document.addEventListener('pointerup',drop);document.addEventListener('pointercancel',drop);
document.addEventListener('keydown',e=>{
 if(fieldDemo&&Fields.browsing)return;
 if($('#summoning')){if(e.key==='Escape')Summons.skip();return}
 if(summonDemo){if(e.key==='Escape'&&$('#sm-dock'))Summons.menu();return}
 if($('#core-break')){if(e.key==='Escape')$('#core-break button').click();return}
 if($('#break-preview'))return;
 if(document.body.classList.contains('showing-verdict')){if(e.key==='Escape'&&!isDraft)raid?leave():finisherDemo?CoreBreak.menu():closePanel();return}
 if(document.body.classList.contains('rolling')||$('.school[open]'))return;
 if(e.key==='Escape'){if($('#surge button'))return $('#surge button').click();if(!$('#movie').hidden)return $('#movie button').click();if(!$('#shade').hidden)return press($('#modal [data-op=close]'));return reset()}
 if(!$('#shade').hidden||busy||e.repeat||drag)return;
 if(e.key.toLowerCase()==='e')operation('end');
 if(/^[1-9]$/.test(e.key))press($('[data-idx="'+(+e.key-1)+'"]'));
});
if(fieldDemo&&(!Fields.canTest()||!new URLSearchParams(location.search).has('play')))Fields.menu();
else if(summonDemo)Summons.menu();
else if(finisherDemo){prefs.movies=true;CoreBreak.menu()}
else if(bridge?.mode==='gauntlet')aboutRun();
else if(bridge?.mode==='lab')operation('lab');
else if(!academy){if(B.phase==='mulligan'){if(raid&&B.rollPending)RaidFX.play('intro').then(enterMatch);else enterMatch()}else if(B.over){audio.result(B.winner,false);results()}else schedule()}
if(bridge&&prefs.sound&&!fieldDemo)audio.start();


function foilView(n,u){
 return '<div class="display"><button data-op="flip" class="relicview" aria-label="Turn card over"><div class="solid">'+card(n,u,true,true)+'<div class="back">'+sleeve(u&&B.sides[1].field.includes(u)?1:0)+'</div><span class="foil"></span></div></button></div>'
}
document.addEventListener('pointermove',e=>{
 const box=e.target.closest('.display');if(!box||!prefs.motion)return;
 const rect=box.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
 box.style.cssText='--rx:'+((.5-y)*34)+'deg;--ry:'+((x-.5)*46)+'deg;--shine:'+x*100+'%;--sy:'+y*100+'%';
});
document.addEventListener('pointerout',e=>{
 const box=e.target.closest('.display');if(box&&!box.contains(e.relatedTarget))box.style.cssText='';
});


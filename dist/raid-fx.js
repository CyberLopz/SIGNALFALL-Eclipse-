'use strict';
const RaidFX=(()=>{
 const numeral=['','I','II','III'];
 function hud(){
  const b=B.sides[1],d=raid.boss,h=$('.brand'),p=Breach.phase(b.core);
  h.classList.add('brHud');h.style.setProperty('--ember',d.color);
  document.body.dataset.bossPhase=p;
  document.body.style.setProperty('--brAccent',d.color);
  const amount=Breach.attack(b.core,B.breach.guard);
  h.innerHTML='<b>Phase '+numeral[p]+' · '+d.strike+'</b><em>'+(amount?amount+' DMG':'Blocked')+' · Boss turn '+(b.turn+3-b.turn%3)+'</em>'
 }
 function rules(){
  return '<p>Every third boss turn, '+raid.boss.strike+' deals '+Breach.attack(B.sides[1].core,B.breach.guard)+' damage at the current phase. '+raid.boss.effect+' Each defender KO deals 15 and blocks 6. At 650 HP the boss gains 1 Signal per turn. At 300 HP defenders also gain 5 ATK each boss turn.</p>'
 }
 function report(){
  if(B.breach.week!==Breach.week())return 'Weekly reset · Attempt expired';
  const hp=Math.max(0,B.sides[1].core);
  return hp?(B.breach.start-hp)+' damage saved · '+hp+' boss HP left':raid.boss.n===153?'Ruin Core + Griever · Ruin Foil unlocked':raid.boss.reward+' Core and signature foil unlocked'
 }
 async function play(kind,amount){
  const d=raid.boss,phase=Breach.phase(B.sides[1].core),intro=kind==='intro',strike=kind==='strike';
  const title=intro?d.name:strike?d.strike:'Phase '+numeral[phase];
  const sub=intro?B.sides[1].core+' HP   /   Phase '+numeral[phase]:strike?(amount?'−'+amount+' Core HP':'Strike blocked'):phase===2?'+1 Signal each turn':'+5 ATK to defenders';
  if(!prefs.motion||prefs.movies===false){say(title+' · '+sub,1600);return}
  const stage=document.createElement('div'),arena=$('#arena'),wasInert=arena.inert;
  const ms=(intro?3450:strike?1720:2030)*(prefs.fast?.68:1);
  stage.className='brFilm '+kind+' form'+phase;stage.style.setProperty('--ember',d.color);stage.style.setProperty('--length',ms+'ms');
  stage.innerHTML=`<video playsinline muted poster="art/${d.n}.webp" src="art/${strike?'hit':''}${d.n}.mp4"></video><div class="brShock"></div>
   <section><small>${intro?'WEEKLY BREACH':strike?d.name:'CORE FRACTURE'}</small><strong>${title}</strong><span>${sub}</span></section>
   <button>Skip ▸</button>`;
  arena.inert=true;document.body.append(stage);
  const v=stage.querySelector('video'),skip=stage.querySelector('button'),token={};
  if(strike)v.currentTime=3.6;
  v.play().catch(()=>{});
  audio.start();audio.play(intro?'rift':strike?'rush':'fracture',0,.83,.8,token);
  if(intro)audio.play('summon-'+d.n,0,1,1,token);
  const accent=setTimeout(()=>audio.play(strike?'blast':'nova',0,.76,.74,token),ms*.54);
  try{
   await new Promise(resolve=>{
    const timer=setTimeout(resolve,ms);
    skip.onclick=()=>{clearTimeout(timer);resolve()};
    skip.focus({preventScroll:true})
   })
  }finally{
   clearTimeout(accent);token.cancelled=true;v.pause();stage.remove();arena.inert=wasInert
  }
  if(strike){
   const start=center($('#reactor1')),end=center($('#reactor0'));
   if(start&&end){
    if(amount)VFX.bolt(start,end,d.color);
    VFX.burst(end,amount?d.color:'#6ef5ff',1.65);
    if(!amount)floating($('#reactor0'),'Blocked','#85fff3');
    audio.play(amount?'strike':'heal',0,.74);await wait(310)
   }
  }
 }
 return {hud,rules,report,play}
})();

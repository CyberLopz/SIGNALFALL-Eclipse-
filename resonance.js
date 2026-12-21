'use strict';
// Progress is per card number. Copies and prints share a single history.
globalThis.Resonance=(()=>{
 const phases=[
  [0,'Original','Your selected battle print, without a Resonance frame.'],
  [1,'Ignition','The first play lights a circuit around the card.'],
  [5,'Phase foil','A prismatic sheen refracts light across the artwork.'],
  [12,'Corona','Tune the Core to Solar or Lunar. Switch freely between the two.'],
  [25,'Orbit','A satellite traces the card’s own constellation.'],
  [50,'Total eclipse','An eclipsed star crowns the frame and sends light down both edges.']
 ];
 // A separate code range preserves legacy Solar and Lunar finishes.
 const tiers=[
  [25,'Awakened','A crystal crest ignites along the upper edge.'],
  [75,'Resonant','Twin ribbons of light run along the rails.'],
  [150,'Ascended','A pair of satellites circles the frame in opposite directions.'],
  [300,'Transcendent','A prismatic wave refracts through the art.'],
  [500,'Eclipsed','Prestige edition. A dark sun turns inside a radiant crown.']
 ];
 const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,999999999):0;
 const rank=x=>phases.reduce((r,[min],i)=>count(x)>=min?i:r,0);
 // Positive codes are Solar, negative codes are Lunar. Only Corona and above can change polarity.
 const mastery=x=>tiers.filter(([min])=>count(x)>=min).length;
 const isMaster=code=>Number.isInteger(code)&&code>=11&&code<=15;
 const allowed=(code,xp)=>valid(code)&&(isMaster(code)?code-10<=mastery(xp):Math.abs(code)<=rank(xp));
 const valid=code=>isMaster(code)||Number.isInteger(code)&&code>=-5&&code<=5&&(code>=0||code<=-3);
 const title=code=>isMaster(code)?tiers[code-11][1]:(Math.abs(code)>=3?(code<0?'Lunar ':'Solar '):'')+phases[Math.abs(code)][1];
 function state(data,n){
  const xp=count(data.xp?.[n]),level=rank(xp),choice=data.resonance?.[n];
  // Earlier Vault users keep their five-play foil. Upgrading further is a choice.
  const equipped=allowed(choice,xp)?choice:level>=2?2:0;
  return {xp,level,equipped,mastery:mastery(xp),attacks:count(data.combat?.[n]?.attacks),kos:count(data.combat?.[n]?.kos),next:phases[level+1]?.[0]??null}
 }
 function equip(data,n,code){
  if(!allowed(code,count(data.xp?.[n])))return false;
  (data.resonance??={})[n]=code;return true
 }
 function play(data,n){
  const before=state(data,n);
  data.xp[n]=Math.min(999999999,before.xp+1);
  const after=state(data,n);
  const rewards=[];
  if(after.level>before.level)rewards.push(phases[after.level][1]);
  if(after.mastery>before.mastery)rewards.push(tiers[after.mastery-1][1]);
  return {...after,unlocked:rewards.join(' + ')||null}
 }
 function strike(data,n,event){
  if(event?.type!=='attack'||event.actor!==0||event.n!==n)return false;
  const s=state(data,n),kos=event.impacts.filter(hit=>hit.side===1&&hit.destroyed).length;
  (data.combat??={})[n]={attacks:count(s.attacks+1),kos:count(s.kos+kos)};
  return true
 }
 function backup(data,catalog){
  const safe={xp:{},resonance:{},alt:{}};
  for(const {n} of catalog){
   if(count(data?.xp?.[n]))safe.xp[n]=count(data.xp[n]);
   if(typeof data?.alt?.[n]==='boolean')safe.alt[n]=data.alt[n];
   if(count(data?.combat?.[n]?.attacks)){
    const {attacks,kos}=state(data,n);
    (safe.combat??={})[n]={attacks,kos:Math.min(kos,3*attacks)}
   }
   equip(safe,n,data?.resonance?.[n])
  }
  return safe
 }
 function frame(n,code){
  if(!valid(code)||!code)return '';
  if(isMaster(code)){
   const m=code-10;
   const jewels=Array.from({length:m},()=>'<i></i>').join('');
   return '<span aria-hidden="true" class="rsFrame rsPrestige m'+m+'">'+
    '<span class="rsCrest">'+jewels+'</span>'+
    (m>=2?'<i class="rsRail"></i><i class="rsRail east"></i>':'')+
    (m>=3?'<i class="rsOrb"></i><i class="rsOrb reverse"></i>':'')+
    (m>=4?'<i class="rsGleam"></i>':'')+
    (m===5?'<i class="rsCrown"></i><i class="rsBlackSun"></i>':'')+'</span>'
  }
  const r=Math.abs(code);
  // A stable five-star pattern for each card. Never send the player's usage count to a peer.
  const points=Array.from({length:5},(_,i)=>[18+i*16,10+((Math.floor(n/13**(i%2))*7+i*17+n*i*i)%13)]);
  return '<span aria-hidden="true" class="rsFrame rs'+r+(code<0?' lunar':'')+'">'+
   (r>=2?'<i class="rsGleam"></i>':'')+
   (r>=3?'<i class="rsFlare"></i>':'')+
   (r>=4?'<svg class="rsStars" viewBox="0 0 100 40"><polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width=".45"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1" fill="white"/>').join('')+'</svg><i class="rsOrb"></i>':'')+
   (r===5?'<i class="rsSun"></i>':'')+'</span>'
 }
 return {tiers,mastery,isMaster,strike,phases,valid,title,state,rank,play,equip,backup,frame}
})();

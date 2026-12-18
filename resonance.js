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
 const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(x,999999999):0;
 const rank=x=>phases.reduce((r,[min],i)=>count(x)>=min?i:r,0);
 // Positive codes are Solar, negative codes are Lunar. Only Corona and above can change polarity.
 const valid=code=>Number.isInteger(code)&&code>=-5&&code<=5&&(code>=0||code<=-3);
 const title=code=>(Math.abs(code)>=3?(code<0?'Lunar ':'Solar '):'')+phases[Math.abs(code)][1];
 function state(data,n){
  const xp=count(data.xp?.[n]),level=rank(xp),choice=data.resonance?.[n];
  // Earlier Vault users keep their five-play foil. Upgrading further is a choice.
  const equipped=valid(choice)&&Math.abs(choice)<=level?choice:level>=2?2:0;
  return {xp,level,equipped,next:phases[level+1]?.[0]??null}
 }
 function equip(data,n,code){
  if(!valid(code)||Math.abs(code)>state(data,n).level)return false;
  (data.resonance??={})[n]=code;return true
 }
 function play(data,n){
  const before=state(data,n);
  data.xp[n]=Math.min(999999999,before.xp+1);
  const after=state(data,n);
  return {...after,unlocked:after.level>before.level?phases[after.level][1]:null}
 }
 function backup(data,catalog){
  const safe={xp:{},resonance:{},alt:{}};
  for(const {n} of catalog){
   if(count(data?.xp?.[n]))safe.xp[n]=count(data.xp[n]);
   if(typeof data?.alt?.[n]==='boolean')safe.alt[n]=data.alt[n];
   equip(safe,n,data?.resonance?.[n])
  }
  return safe
 }
 function frame(n,code){
  if(!valid(code)||!code)return '';
  const r=Math.abs(code);
  // A stable five-star pattern for each card. Never send the player's usage count to a peer.
  const points=Array.from({length:5},(_,i)=>[18+i*16,10+((Math.floor(n/13**(i%2))*7+i*17+n*i*i)%13)]);
  return '<span aria-hidden="true" class="rsFrame rs'+r+(code<0?' lunar':'')+'">'+
   (r>=2?'<i class="rsGleam"></i>':'')+
   (r>=3?'<i class="rsFlare"></i>':'')+
   (r>=4?'<svg class="rsStars" viewBox="0 0 100 40"><polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width=".45"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1" fill="white"/>').join('')+'</svg><i class="rsOrb"></i>':'')+
   (r===5?'<i class="rsSun"></i>':'')+'</span>'
 }
 return {phases,valid,title,state,rank,play,equip,backup,frame}
})();

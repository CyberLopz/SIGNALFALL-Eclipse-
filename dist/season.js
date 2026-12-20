'use strict';
// Release dates are UTC. Keep the event ledger when the season closes so
// previously earned rewards, story chapters and unclaimed tiers stay available.
globalThis.Season=(()=>{
 const start=Date.UTC(2026,11,14),end=Date.UTC(2027,0,11),step=100;
 const item=(kind,key,name,amount=1)=>({kind,key,name,amount});
 const pack=(key='packCount',amount=1)=>item('pack',key,({packCount:'Edition One',packCountFt:'Transmission',packCountRw:'Rewritten'})[key],amount);
 const credits=n=>item('credits','credits',n+' credits',n),shards=n=>item('shards','shards',n+' shards',n);
 const tiers=[
  [item('back','sunfall','Sunfall'),item('avatar','heliodor','Heliodor')],
  [pack(),pack('packCountFt')],
  [credits(60),item('emote','rise','Rise again')],
  [item('avatar','requiem','Requiem Prime'),shards(40)],
  [pack('packCountFt'),item('back','umbra','Umbra')],
  [shards(25),pack('packCountRw',2)],
  [item('emote','hold','Hold the line'),credits(120)],
  [pack('packCountRw'),item('core','penumbra','Penumbra')],
  [credits(100),pack('packCountFt',2)],
  [item('field','hollow','Solar Grave'),pack('packCountRw',3)]
 ];
 const rewards=tiers.flatMap((row,i)=>row.map((r,lane)=>({...r,tier:i+1,lane,id:(lane?'p':'f')+(i+1)})));
 const chapters=[
  {tier:1,art:15,title:'Six seconds of night',text:'At noon the sun goes dark for six seconds. When the light returns, every Core in the city is beating in time. Heliodor hears a voice inside his armor counting down from five.'},
  {tier:4,art:38,title:'A second pulse',text:'Requiem Prime catches a second transmission beneath the count. It carries the names of the first pilots, lost before the network went live. One of them is still asking for clearance to come home.'},
  {tier:7,art:135,title:'The empty address',text:'Sable finds a gate where the sun should be. The pilots have been holding it shut from the far side. Behind them, something is learning how to say their names.'},
  {tier:10,art:15,title:'Solar Grave',text:'Heliodor sends his own heartbeat through the gate. One by one the pilots cross, following its rhythm. He cuts the signal just before the last echo can answer. The sun comes back. His armor is silent.'}
 ];
 const tasks=[
  ['duels','Finish 3 solo battles',3,100],
  ['victories','Win 2 solo battles',2,100],
  ['packs','Open 4 booster packs',4,75],
  ['breaches','Complete 2 BREACH attempts',2,100],
  ['dailies','Complete 3 daily objectives',3,100]
 ];
 const cap=(tiers.length-1)*step;
 const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
 const active=(now=Date.now())=>now>=start&&now<end;
 const level=s=>1+Math.floor(s.xp/step);
 function restore(raw){
  const r=raw?.id==='hollow-sun'?raw:{};
  const s={id:'hollow-sun',xp:valid(r.xp,cap),premium:r.premium===true,claimed:[],counts:{},back:'',emote:''};
  for(const [key] of tasks)s.counts[key]=valid(r.counts?.[key],99999);
  if(Array.isArray(r.claimed))s.claimed=rewards.filter(x=>eligible(s,x)&&r.claimed.includes(x.id)).map(x=>x.id);
  for(const k of ['back','emote'])if(owns(s,k,r[k]))s[k]=r[k];
  return s
 }
 const owns=(s,kind,key)=>!!s&&rewards.some(x=>x.kind===kind&&x.key===key&&s.claimed.includes(x.id));
 const eligible=(s,r)=>r.tier<=level(s)&&(!r.lane||s.premium);
 const ready=(s,t=Date.now())=>rewards.filter(r=>t>=start&&eligible(s,r)&&!s.claimed.includes(r.id));
 function premium(p,t=Date.now()){
  if(!active(t)||p.season.premium)return false;
  p.season.premium=true;return true
 }
 function claim(p,id,t=Date.now()){
  const s=p.season,unlocked=ready(s,t).filter(r=>id==='all'||r.id===id);
  for(const r of unlocked){
   if(['pack','credits','shards'].includes(r.kind))p[r.key]=(p[r.key]||0)+r.amount;
   s.claimed.push(r.id)
  }
  return unlocked
 }
 function equip(p,kind,key){
  if(!owns(p.season,kind,key))throw Error('Claim this reward first.');
  if(kind==='back' && p.season.back!==key)SFProfile.setIdentity(p,{back:key});
  else if(kind==='emote'||kind==='back')p.season[kind]=p.season[kind]===key?'':key;
  else if(['core','field','avatar'].includes(kind))SFProfile.setIdentity(p,{[kind]:key})
 }
 // Objective bonuses are credited exactly as the corresponding counter crosses its threshold.
 function earn(p,event,t=Date.now()){
  if(!active(t))return 0;
  const s=p.season,before=s.xp;
  function add(key,points){
   const [, ,target,bonus]=tasks.find(([id])=>id===key);
   if(++s.counts[key]===target)points+=bonus;
   s.xp=Math.min(cap,s.xp+points)
  }
  if(event==='pack')add('packs',25);
  if(event==='daily')add('dailies',50);
  if(['win','finish','raid-win','raid-finish'].includes(event)){
   add('duels',60);
   if(event.endsWith('win'))add('victories',40);
   if(event.startsWith('raid-'))add('breaches',25)
  }
  return s.xp-before
 }
 function settle(p,b,mode,a,t=Date.now()){
  if(!b?.over||b.seasonPaid||b.tutorial||b.academy||a?.type==='concede'||!['career','breach','draft','free','gauntlet','lab','resume'].includes(mode))return 0;
  b.seasonPaid=true;
  const points=earn(p,(mode==='breach'?'raid-':'')+(b.winner===0?'win':'finish'),t);
  if(points)b.log.push('The Hollow Sun · +'+points+' Season XP');
  return points
 }
 return {start,end,active,tiers,rewards,chapters,tasks,level,cap,step,restore,owns,ready,premium,claim,equip,earn,settle}
})();

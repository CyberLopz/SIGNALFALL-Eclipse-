'use strict';
// A week is fixed in UTC. Old attempts expire, but a broken Core stays in the collection.
globalThis.Breach=(()=>{
 const weekMs=604800000,epoch=Date.UTC(2026,11,14);
 const bosses=[
  {n:153,name:'Griever',epithet:'The Destroyer',skin:'ruin',reward:'Ruin',field:'network',deck:'requiem',strike:'Hammerfall',effect:'',color:'#ff6446',
   cards:[142,142,143,143,144,145,146,146,147,148,149,138,153,136,139,150,152,110,47,40]},
  {n:135,name:'Sable',epithet:'First Revision',skin:'echo',reward:'Echo',field:'singularity',deck:'choir',strike:'Erasure',effect:'An unblocked hit steals 1 Signal.',color:'#c184ff',
   cards:[136,136,142,143,144,144,145,146,147,147,148,135,137,137,139,140,150,151,152,110]},
  {n:61,name:'The Drowned Root',short:'Root',epithet:'Below the grid',skin:'abyss',reward:'Abyss',field:'drowned',deck:'deep',strike:'Undertow',effect:'An unblocked hit gives defenders 5 shield.',color:'#40e9db'}
 ];
 const week=(time=Date.now())=>Math.floor((time-epoch)/weekMs);
 const boss=w=>bosses[(w%bosses.length+bosses.length)%bosses.length];
 const reset=w=>epoch+(w+1)*weekMs;
 const phase=hp=>hp<=300?3:hp<=650?2:1;
 const attack=(hp,guard=0)=>Math.max(0,6+phase(hp)*6-guard);
 const number=(v,max=100000)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
 function restore(raw,time=Date.now()){
  const id=week(time),d=boss(id),s={id,hp:1000,attempts:0,best:0,last:0,active:null,cores:bosses.filter(b=>Array.isArray(raw?.cores)&&raw.cores.includes(b.skin)).map(b=>b.skin)};
  if(raw?.id!==id)return s;
  s.attempts=number(raw.attempts);s.best=number(raw.best,1000);s.last=number(raw.last,1000);
  s.hp=number(raw.hp,1000)||(raw.hp===0&&s.cores.includes(d.skin)?0:1000);
  if(raw.active&&s.hp){
   try{
    const a=structuredClone(raw.active),r=a.breach;
    SFProfile.validateBattle(a);
    if(a.mode==='breach'&&a.roundLimit===12&&number(a.actionCount)===a.actionCount&&a.sides[0].core>0&&!a.over&&['battle','mulligan'].includes(a.phase)&&r?.week===id&&r.n===d.n&&
       r.attempt===s.attempts&&Number.isInteger(r.start)&&r.start>=s.hp&&r.start<=1000&&
       a.sides[1].core===s.hp&&a.sides[1].maxCore===1000&&a.sides[0].maxCore===90&&
       (!a.initiative||(Array.isArray(a.initiative)&&a.initiative.length===2&&a.initiative.every(x=>Number.isInteger(x)&&x>=1&&x<=6)&&a.initiative[0]!==a.initiative[1]))){
     a.breach={n:d.n,week:id,attempt:s.attempts,start:r.start,guard:number(r.guard,24),strike:d.strike};
     a.aiDeckId=d.deck;a.sides[1].name=d.short||d.name;a.log=Array.isArray(a.log)?a.log.filter(x=>typeof x==='string').slice(-100):[];
     s.active=a
    }
   }catch{} // The stored weekly HP survives an unreadable battle.
  }
  return s
 }
 function start(s,cards,seed){
  if(!s.hp)throw Error('Boss already defeated');
  if(s.active)return SFEngine.create({state:s.active});
  const d=boss(s.id);
  const e=SFEngine.create({mode:'breach',decks:[cards,d.cards||SF_DECKS[d.deck].cards],seed,aiDeckId:d.deck,
   names:['Relay',d.short||d.name],fractureEnabled:true});
  const b=e.state;
  b.roundLimit=12;b.rollPending=true;
  b.sides[0].core=b.sides[0].maxCore=90;
  b.sides[1].core=s.hp;b.sides[1].maxCore=1000;
  b.breach={n:d.n,week:s.id,attempt:++s.attempts,start:s.hp,guard:0,strike:d.strike};
  b.log.push('BREACH · Attempt '+s.attempts+' · '+s.hp+' boss HP left. Every defender KO deals 15 and blocks 6 from the next strike.');
  s.active=e.snapshot();return e
 }
 function commit(s,e){
  const b=e.state,r=b.breach;
  if(!s.active||!r||r.week!==s.id||r.attempt!==s.attempts||r.n!==boss(s.id).n||b.actionCount<s.active.actionCount)return false;
  s.hp=Math.max(0,b.sides[1].core);
  s.last=r.start-s.hp;s.best=Math.max(s.best,s.last);
  s.active=b.over?null:e.snapshot();
  if(!s.hp&&!s.cores.includes(boss(s.id).skin))s.cores.push(boss(s.id).skin);
  return true
 }
 const prints=bosses.map(b=>b.skin);
 const edition=(n,print)=>bosses.find(b=>b.n===n&&(print===undefined||b.skin===print));
 const label=b=>b.name+' · '+b.reward+' Foil';
 const poster=b=>'art/'+b.n+'-'+b.skin+'.webp';
 function foilArt(b,animated=true){
  return '<span aria-hidden="true" class="ruinArt '+b.skin+(animated?' burning':'')+'"><i class="ruinEye"></i><i class="ruinBlaze"></i><i class="ruinAsh"></i></span>'
 }
 return {foilArt,bosses,prints,edition,label,poster,week,boss,reset,phase,attack,restore,start,commit}
})();

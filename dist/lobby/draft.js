'use strict';
// A draft's entire pool is fixed before the first pick. No collection or shop calls.
const RelicRun=(()=>{
 const route=[
  ['bulwark','Atlas',13,'Firewall defenses'],
  ['deep','Abyss',61,'Starts with 2 extra Signal'],
  ['requiem','Nyx',38,'Starts first with +2 Signal. Gains Signal each turn and shields a creature every third turn.']
 ];
 const series=['Vanguard','Relics','Reinforcements','Protocols','Ascension'];
 function start(){
  const pool=SF_CARDS.slice();
  function take(tag){
   const options=pool.filter(d=>tag==='L'?d.r==='L':d.r!=='L'&&(tag==='v'?d.t==='C'&&d.cost<=2:d.t===tag));
   const card=options[Math.floor(Math.random()*options.length)];
   pool.splice(pool.indexOf(card),1);
   return card.n
  }
  const packs=['vvvvvv','RRRRCC','CCCCPP','PPPPCC','LLCCPP'].map(tags=>Array.from(tags,take));
  return {packs,cards:[],step:0,wins:0,open:false,selected:[],seed:Math.floor(Math.random()*4294967295)}
 }
 function lock(r){
  if(!r.open||r.selected.length!==4||new Set(r.selected).size!==4||!r.selected.every(n=>r.packs[r.step]?.includes(n)))return false;
  r.cards.push(...r.selected);r.selected=[];r.open=false;r.step++;return true
 }
 function game(r){
  if(r.snapshot)return SFEngine.create({state:r.snapshot});
  const [id,name]=route[r.wins];
  const e=SFEngine.create({decks:[r.cards,SF_DECKS[id].cards],names:['Relay',name],mode:'draft',aiDeckId:id,seed:r.seed+r.wins,first:r.wins===2?1:0,modifier:r.wins===2?'final-boss':null,fractureEnabled:true});
  if(r.wins)e.state.sides[1].signal+=2;
  return e
 }
 function update(r,e){
  if(!e.state.over){r.snapshot=e.snapshot();return}
  delete r.snapshot;
  if(e.state.winner===0){r.wins++;if(r.wins===route.length)r.result='Champion'}
  else r.result=e.state.winner===-1?'Stalemate':'Defeated';
  if(r.result){r.packs=[];r.cards=[];r.selected=[]}
 }
 // The five packs and locked selections travel together. Never grant a
 // drafted card to the permanent collection when restoring a run.
 function restore(raw){
  if(!raw)return;
  const invalid=()=>{throw Error('Invalid Relic Draft backup.')};
  const {step,seed,wins,result}=raw;
  if(!Number.isInteger(wins)||wins<0||wins>3)invalid();
  if(result){
   if(!['Defeated','Stalemate','Champion'].includes(result)||(wins===3)!==(result==='Champion'))invalid();
   return {wins,result,cards:[],packs:[],selected:[]}
  }
  if(!Number.isInteger(step)||step<0||step>5||!Number.isInteger(seed)||seed<0||seed>0xffffffff||wins===3||(step<5&&wins))invalid();
  const {packs,cards,selected}=raw;
  if(!Array.isArray(packs)||packs.length!==5||packs.some(p=>!Array.isArray(p)||p.length!==6)||
     new Set(packs.flat()).size!==30||packs.flat().some(n=>!SF_CARDS.some(c=>c.n===n)))invalid();
  if(!Array.isArray(cards)||cards.length!==step*4||new Set(cards).size!==cards.length||
     cards.some((n,i)=>!packs[i>>2].includes(n))||!Array.isArray(selected)||selected.length>4||
     new Set(selected).size!==selected.length||selected.some(n=>!raw.open||!packs[step]?.includes(n)))invalid();
  const r=structuredClone({step,seed,wins,packs,cards,selected,open:raw.open===true});
  if(raw.snapshot){
   const s=structuredClone(raw.snapshot);
   SFProfile.validateBattle(s);
   if(step!==5||s.over||s.mode!=='draft'||s.aiDeckId!==route[wins][0]||
    JSON.stringify(s.playerCards)!==JSON.stringify(cards)||!Array.isArray(s.log))invalid();
   s.log=s.log.filter(x=>typeof x==='string').slice(-100);
   r.snapshot=SFEngine.create({state:s}).snapshot()
  }
  return r
 }
 return {route,series,start,lock,game,update,restore}
})();
if(typeof module!=='undefined')module.exports=RelicRun;

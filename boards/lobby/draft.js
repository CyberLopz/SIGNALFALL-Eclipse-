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
 return {route,series,start,lock,game,update}
})();
if(typeof module!=='undefined')module.exports=RelicRun;

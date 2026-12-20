'use strict';
const assert=require('node:assert/strict'),fs=require('fs');
require('../dist/cards');require('../dist/breach.js');
const P=require('../dist/lobby/profile'),S=P.fresh(),names=P.TITLES.filter(t=>t.faction);
assert.equal(names.length,6);assert.equal(new Set(names.map(t=>t.id)).size,6);
assert.equal(P.FRAMES[0].id,'standard');
for(const [index,t] of names.entries()){
 assert(fs.existsSync('dist/art/'+t.art+'.webp'));assert.equal(P.deckFaction([t.art]),t.faction);
 S.mastery[t.faction]=9;assert.throws(()=>P.setIdentity(S,{title:t.id}),/locked/i);
 assert.equal(P.migrate({...S,identity:{...S.identity,title:t.id}}).identity.title,'operator');
 if(index<4)assert.throws(()=>P.setIdentity(S,{frame:'convergence'}),/locked/i);
 S.mastery[t.faction]=10;P.setIdentity(S,{title:t.id});
 assert.equal(P.migrate(S).identity.title,t.id);
 if(index>=3){P.setIdentity(S,{frame:'convergence'});assert.equal(P.migrate(S).identity.frame,'convergence')}
}
console.log('Six faction unlocks, frame eligibility, load and equip verified.');

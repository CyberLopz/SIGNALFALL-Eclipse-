'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards');require('../dist/breach');require('../dist/friends');
const P=require('../dist/lobby/profile'), base=P.migrate(P.fresh());
const art=vm.runInNewContext(fs.readFileSync('dist/backs.js','utf8')+';backArt',{SFProfile:P});
const backs=P.BACKS.filter(b=>!b.pass);
assert.equal(backs.length,19);
assert.equal(new Set(backs.map(b=>b.id)).size,19);
assert.equal(new Set(backs.slice(1).map(b=>b.achievement.id)).size,18);
assert.deepEqual(P.BACKS.filter(b=>b.test(base)).map(b=>b.id),['cyan']);
const css=fs.readFileSync('dist/backs.css','utf8');
const rewards=fs.readFileSync('dist/lobby/pass.js','utf8');
const prefs={motion:false};
const rewardArt=vm.runInNewContext(rewards.slice(rewards.indexOf('function art('),rewards.indexOf('function card('))+';art',{backArt:art,SFUI:{prefs}});
for(const key of ['sunfall','umbra']){
 const item={kind:'back',key};
 const asset='backs/'+key+'.webp';
 assert.equal(fs.readFileSync('dist/'+asset).toString('ascii',8,12),'WEBP');
 assert(css.includes('[data-sleeve='+key+']{background-image:url('+asset+')'));
 assert(rewardArt(item).includes(art(key,false)));
 assert(rewardArt(item,true).includes(art(key,true)));
 prefs.motion=true;
 assert(rewardArt(item,true).includes(art(key,false)));
 prefs.motion=false;
}
const saved=p=>P.migrate(JSON.parse(JSON.stringify(p)));
const qualify=(id,n)=>{
 const p=P.fresh();
 const stat={ruin:'wins',eclipse:'campaignClears',abyss:'plusBest',tempest:'wins',monarch:'pvpWins',verdant:'campaignClears',dune:'packsOpened',neon:'holosPulled',blood:'wins',chrono:'crafts'}[id];
 if(stat)p[stat]=n;
 else if(['starforge','frost','aurora'].includes(id)){
  const cards=SF_CARDS.filter(c=>id!=='starforge'||c.r==='L');
  for(const c of cards.slice(0,n))P.grant(p,c.n)
 }else if(id==='sakura')p.mastery={FIREWALL:3,DEEP:3,GLITCH:3,CHOIR:n};
 else p.mastery[{void:'DEEP',ossuary:'CHOIR',solar:'FIREWALL',venom:'GLITCH'}[id]]=n;
 return p
};
for(const b of backs){
 const {id,achievement:a}=b;
 assert(fs.statSync('dist/backs/'+id+'.webp').size>10000);
 assert(art(id).includes('data-sleeve="'+id+'"'));
 assert(art(id).includes('cb-orbit')&&!art(id,false).includes('cb-orbit'));
 if(!a)continue;
 const locked=qualify(id,a.goal-1);
 assert.throws(()=>P.setIdentity(locked,{back:id}),/Locked/);
 locked.identity.back=id;
 assert.equal(P.backOf(saved(locked)).id,'cyan');
 assert.equal(Friends.style(locked.identity,[],locked).back,'cyan');
 const p=saved(qualify(id,a.goal));
 assert(b.test(p),b.name);
 assert(P.evaluate(p).includes(a));assert.deepEqual(P.evaluate(p),[]);
 P.setIdentity(p,{back:id});
 assert.equal(P.backOf(saved(p)).id,id);
 assert.equal(Friends.style(p.identity,[],p).back,id);
 assert.equal(Friends.style({back:id},[]).back,id);
 p.collection={};assert.equal(P.backOf(saved(p)).id,id);
 P.setIdentity(p,{back:'cyan'});assert.equal(P.backOf(p).id,'cyan')
}
for(const id of ['__proto__','unknown','"onclick="',0,null]){
 assert.throws(()=>P.setIdentity(base,{back:id}),/Unknown/);
 assert.equal(art(id),art('cyan'));assert.equal(Friends.style({back:id},[]).back,'cyan')
}
const pass=P.fresh();Season.claim(pass,'f1',Season.start);
pass.packsOpened=10;Season.equip(pass,'back','sunfall');assert.equal(P.backOf(saved(pass)).id,'sunfall');
P.setIdentity(pass,{back:'cyan'});assert.equal(saved(pass).season.back,'');
assert.equal(P.backOf(saved(pass)).id,'cyan');
console.log('Card back artwork, exact thresholds, trading, persistence, friend styles and pass switching passed.');

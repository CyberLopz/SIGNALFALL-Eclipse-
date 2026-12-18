'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../dist/cards.js');
const P=require('../dist/lobby/profile.js');
const p=P.fresh();
assert.equal(p.identity.field,'citadel');
assert.equal(P.FIELDS.length,7);
for(const f of P.FIELDS.slice(1)){
 assert.throws(()=>P.setIdentity(p,{field:f.id}),/locked/);
 p.identity.field=f.id;
 assert.equal(P.migrate(p).identity.field,'citadel')
}
delete p.identity.field;
assert.equal(P.migrate(p).identity.field,'citadel');
assert(P.result(p,{won:false}).extras.includes('Battlefield unlocked — The Black Network'));
assert(!P.result(p,{won:true}).extras.some(line=>line.includes('The Black Network')));
p.matchesPlayed=9;p.wins=2;
const both=P.result(p,{won:true});
assert.equal(both.extras.filter(line=>line.startsWith('Battlefield unlocked')).length,2);
p.packsOpened=p.packsOpenedFt=p.packsOpenedRw=p.campaignClears=1;
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const effects=[],body={dataset:{},style:{setProperty(k,v){this[k]=v}}};
const fields=vm.runInNewContext(read('fields')+';Fields',{SFProfile:P,document:{body},audio:{scene:id=>effects.push(id)},VFX:{refresh(){}}});
const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
p.season.xp=900;p.season.claimed=['f10'];
for(const f of P.FIELDS){
 P.setIdentity(p,{field:f.id});assert.equal(P.migrate(p).identity.field,f.id);
 const sound=f.id==='hollow'?'celestial':f.id;fields.select(f.id);assert.equal(fields.soundtrack(),sound);assert.equal(effects.at(-1),sound);
 for(const path of [body.style['--landscape'].slice(4,-1),'audio/air-'+sound+'.mp3','audio/'+(f.id==='citadel'?'collapse':sound)+'.mp3'])assert(fs.statSync('dist/'+path).size>(path.endsWith('.svg')?2000:10000));
 fields.paint(ctx,390,844,5,[[.42,.19,.84,.43]],noop)
}
fields.select('bad');assert.equal(fields.current,'citadel');
const arena=read('arena'),writes=[];
const cut=(a,b)=>arena.slice(arena.indexOf(a),arena.indexOf(b,arena.indexOf(a)));
const source='const'+cut(' D=Object.fromEntries','const icons=')+cut('let game, B','let prefs=')+cut('const enemy=','function tools()')+cut('const persist=','let toastTimer')+';opening();persist();write("preferences",{});write("record",[]);B';
const b=vm.runInNewContext(source,{SFEngine:require('../dist/engine.js'),SF_CARDS,SF_DECKS,SF_SECRET,URLSearchParams,location:{search:'?fields=frozen'},D:Object.fromEntries(SF_CARDS.map(d=>[d.n,d])),career:false,localStorage:{setItem:(...a)=>writes.push(a)}});
assert.equal(b.active,0);assert.equal(b.sides[0].core,18);assert.deepEqual(writes,[]);
console.log('Verified all seven arenas, media, saves, unlocks, rendering and test duel isolation.');

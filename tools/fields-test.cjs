'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../dist/cards.js');
const P=require('../dist/lobby/profile.js');
const p=P.fresh();
assert.equal(p.identity.field,'harbor');
assert.equal(P.FIELDS.length,8);
assert.deepEqual(P.FIELDS.filter(f=>f.test(p)).map(f=>f.id),['harbor']);
assert.equal(P.matchField('career',null,'frozen'),'frozen');
assert.equal(P.matchField('career','sector-1','frozen'),'grove');
assert.equal(P.matchField('breach',null,'frozen'),'riftgate');
assert.equal(P.matchField('draft',null,'frozen'),'athenaeum');
for(const f of P.MODE_FIELDS){
 assert.throws(()=>P.setIdentity(p,{field:f.id}),/Unknown cosmetic/);
 assert.equal(P.matchField('free',null,f.id),'harbor');
 assert.equal(P.migrate({...p,identity:{field:f.id}}).identity.field,'harbor');
}
for(const f of P.FIELDS.slice(1)){
 assert.throws(()=>P.setIdentity(p,{field:f.id}),/locked/);
 p.identity.field=f.id;
 assert.equal(P.migrate(p).identity.field,'harbor')
}
delete p.identity.field;
assert.equal(P.migrate(p).identity.field,'harbor');
assert(P.result(p,{won:false}).extras.includes('Battlefield unlocked — The Black Network'));
assert(!P.result(p,{won:true}).extras.some(line=>line.includes('The Black Network')));
p.matchesPlayed=9;p.wins=2;
const both=P.result(p,{won:true});
assert.equal(both.extras.filter(line=>line.startsWith('Battlefield unlocked')).length,2);
p.packsOpened=p.packsOpenedFt=p.packsOpenedRw=p.campaignClears=1;
p.wins=4;assert(P.result(p,{won:true}).extras.includes('Battlefield unlocked — Eclipse Citadel'));
const read=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const effects=[],body={dataset:{},style:{setProperty(k,v){this[k]=v}}};
const bridge={fields:P.FIELDS.map(f=>({id:f.id,open:false}))};
const fields=vm.runInNewContext(read('fields')+';Fields',{SFProfile:P,bridge,document:{body},audio:{scene:id=>effects.push(id)},VFX:{refresh(){}}});
const noop=()=>{},ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
p.season.xp=900;p.season.claimed=['f10'];
for(const f of [...P.FIELDS,...P.MODE_FIELDS]){
 if(!f.mode){
 P.setIdentity(p,{field:f.id});assert.equal(P.migrate(p).identity.field,f.id);
 }
 const sound=({harbor:'citadel',hollow:'celestial',grove:'drowned',riftgate:'network',athenaeum:'singularity'})[f.id]||f.id;
 fields.select(f.id);assert.equal(fields.canTest(),f.id==='harbor');
 if(!f.mode)bridge.fields.find(x=>x.id===f.id).open=true;
 assert.equal(fields.canTest(),!f.mode);
 assert.equal(fields.soundtrack(),sound);assert.equal(effects.at(-1),sound);
 for(const path of [body.style['--landscape'].slice(4,-1),'audio/air-'+sound+'.mp3','audio/'+(sound==='citadel'?'collapse':sound)+'.mp3'])assert(fs.statSync('dist/'+path).size>(path.endsWith('.svg')?2000:10000));
 fields.paint(ctx,390,844,5,[[.42,.19,.84,.43]],noop)
}
fields.select('bad');assert.equal(fields.current,'harbor');
const arena=read('arena'),writes=[];
const cut=(a,b)=>arena.slice(arena.indexOf(a),arena.indexOf(b,arena.indexOf(a)));
const source='const'+cut(' D=Object.fromEntries','const icons=')+cut('let game, B','let prefs=')+cut('const enemy=','function tools()')+cut('const persist=','let toastTimer')+';opening();persist();write("preferences",{});write("record",[]);B';
const b=vm.runInNewContext(source,{SFEngine:require('../dist/engine.js'),SF_CARDS,SF_DECKS,SF_SECRET,URLSearchParams,location:{search:'?fields=frozen'},D:Object.fromEntries(SF_CARDS.map(d=>[d.n,d])),career:false,localStorage:{setItem:(...a)=>writes.push(a)}});
assert.equal(b.active,0);assert.equal(b.sides[0].core,18);assert.deepEqual(writes,[]);
console.log('Verified eight home and three exclusive arenas, media, saves, unlocks, rendering and test duel isolation.');

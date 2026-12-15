'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),cp=require('child_process');
require('../dist/cards.js');
const engine=require('../dist/engine.js'), types=Object.keys(SF_DECKS);
const defs=[SF_SECRET,...SF_CARDS];
assert.equal(defs.length,154);
const ui=fs.readFileSync('dist/arena.js','utf8');
const media=fs.readdirSync('dist/art');
for(const d of defs){
 assert(media.includes(d.n+'.webp'));
 if(d.r==='L'){
  assert(media.includes(d.n+'.mp4'));
  if(![38,62,63,86,133].includes(d.n))assert(media.includes('hit'+d.n+'.mp4'));
 }
}
for(const path of ['art','audio']){
 for(const f of fs.readdirSync('dist/'+path).filter(x=>x.match(/\.mp[34]$/))){
  const s=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-of','json','-show_entries','stream=codec_name,duration','dist/'+path+'/'+f]));
  assert(s.streams[0].duration>0);
 }
}
let n=0,t=0,results=[0,0,0],allMoves=new Set();
for(let a of types)for(let b of types)for(let k=0;k<12;k++){
 let E=engine.create({decks:[SF_DECKS[a].cards,SF_DECKS[b].cards],seed:31571+n,aiDeckId:b,modifier:k===11?'final-boss':null});
 for(let i=0;i<2;i++)assert(E.dispatch(i,E.chooseAI(i)).ok);
 while(!E.state.over&&E.state.actionCount<500){
  const i=E.state.active,A=E.chooseAI(i);assert(A);
  allMoves.add(A.type+(A.overclock?' overclock':''));
  const pr=E.preview(i,A);assert(!pr.error,pr.error);
  assert(E.dispatch(i,A).ok);
  if(t%13===0)E=engine.create({state:E.snapshot()});
  E.state.sides.forEach((s,j)=>{assert.equal(s.core,pr.sides[j].core);assert.deepEqual(s.field.map(c=>c.hp),pr.sides[j].field.map(c=>c.hp));assert(s.field.length<=3);assert(s.bw>=0)});
  t++
 }
 assert(E.state.over);results[E.state.winner+1]++;n++
}
console.log({matches:n,moves:t,results,allMoves,art:media.length});

const page=fs.readFileSync('dist/index.html','utf8');
const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
for(const action of ['profile','battle','campaign','tutorial','guide','trials','resume','collection','decks','packs','profile-menu','online','account','announce','gauntlet']){
 assert.equal(ids.filter(id=>id==='m-'+action).length,1,action);
}
for(const match of page.matchAll(/(?:src|href)="([^"]+)"/g)){
 let f=match[1];if(f==='./lobby/'||f.startsWith('#')||f.startsWith('http'))continue;
 assert(fs.existsSync('dist/lobby/'+f),f);
}
for(const track of ['eclipse','collapse','rift','vortex','slice','pierce','shatter','nova'])assert(fs.existsSync('dist/audio/'+track+'.mp3'));
for(const dir of ['dist','dist/lobby'])for(const file of fs.readdirSync(dir).filter(x=>x.endsWith('.js')))new Function(fs.readFileSync(dir+'/'+file,'utf8'));
console.log('Menu entries, local HTML assets, audio set and JavaScript syntax verified.');

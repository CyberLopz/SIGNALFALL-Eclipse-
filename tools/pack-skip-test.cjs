'use strict';
// Drive the real pack UI against a manual frame clock and a delayed save.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
require('../dist/cards');
const PROFILE=require('../dist/lobby/profile');
const src=fs.readFileSync('dist/backs.js','utf8')+'\n'+fs.readFileSync('dist/lobby/foil.js','utf8');
const CARD=Object.fromEntries(SF_CARDS.map(d=>[d.n,d]));
const noop=()=>{},settle=()=>new Promise(done=>setImmediate(done));
async function check(mode){
 let time=0,claims=0,unlock=0,finish,frames=[];
 const pending=new Promise(resolve=>finish=resolve);
 const nodes=new Map(),ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 function get(id){
  if(!nodes.has(id))nodes.set(id,{
   style:{},dataset:{},classList:{add:noop,remove:noop,contains:()=>true},parentElement:{clientWidth:150,querySelector:get},
   addEventListener(k,fn){this[k]=fn},getContext:()=>ctx,getBoundingClientRect:()=>({height:200,top:0}),
   showModal(){this.open=true},close(){this.open=false},contains:()=>true,focus:noop,append:noop,replaceChildren:noop,
   querySelector:get,querySelectorAll:()=>[],getAnimations:()=>[],setAttribute:noop,removeAttribute:noop
  });
  return nodes.get(id)
 }
 const sandbox={
  PROFILE,SFProfile:PROFILE,CARD,SF_SECRET,SF_ART:{},RAR_NAME:{},esc:s=>s,cardFace:d=>'[card:'+d.n+']',
  performance:{now:()=>time},setTimeout:fn=>fn(),requestAnimationFrame:fn=>frames.push(fn),cancelAnimationFrame:noop,
  devicePixelRatio:1,Image:class{},AbortController,window:get('window'),document:Object.assign(get('document'),{getElementById:get,createElement:get}),
  SFUI:{prefs:{motion:mode==='reduced'}},matchMedia:()=>({matches:false}),S:{settings:{mute:true},packCount:1},
  Covers:{series:{e1:{title:'Edition One'}}},applyMusicVol:noop,kickVideos:noop,checkUnlocks:()=>unlock++,haptic:noop,
  renderPacks:noop,flushAchvToasts:noop,
  RelicBox:{start({ready,select}){ready();select({name:'Nova',random:noop},{naturalWidth:0})}}
 };
 const pack=vm.runInNewContext(src+';EclipsePack',sandbox);
 async function tick(){
  time+=1000;
  const queue=frames;frames=[];queue.forEach(fn=>fn(time));await settle()
 }
 const pulls=[1,1,3,7,11,14].map((n,i)=>({n,v:'std',shards:i===1?12:0}));
 pack.open('',()=>{claims++;return pending},get('opener'));
 const skip=get('.v-skip'),main=get('.v-main'),grid=get('.v-grid');
 assert(skip.hidden);main.click();assert(!skip.hidden);
 if(mode==='pending'||mode==='failure'){skip.click();skip.click();assert(skip.disabled)}
 finish(mode==='failure'?null:pulls);
 await settle();
 if(mode==='failure'){assert(!get('pack-cine').open);assert.equal(unlock,0);return}
 if(mode==='launch'){await tick();skip.click()}
 if(mode==='flip'){await tick();await tick();assert.equal(main.textContent,'Revealing…');skip.click()}
 if(mode==='reduced'){await settle();assert.match(main.textContent,/Next card/);skip.click()}
 for(let j=0;j<6;j++)await tick();
 assert.equal(claims,1);assert.equal(unlock,1);assert(skip.hidden);
 assert.equal(main.textContent,'Done');assert(!main.disabled&&!get('.v-exit').disabled);
 assert(!get('.v-recap').hidden&&get('.v-turn').hidden);
 assert.match(get('.v-copy').innerHTML,/\+12 shards/);
 assert.deepEqual([...grid.innerHTML.matchAll(/\[card:(\d+)\]/g)].map(m=>+m[1]),
  pulls.slice().sort((a,b)=>pack.rank(a)-pack.rank(b)).map(p=>p.n))
}
(async()=>{
 for(const mode of ['pending','failure','launch','flip','reduced'])await check(mode);
 console.log('Pack Skip passed for delayed saves, failed saves, pack release, card flips and reduced motion.')
})().catch(error=>{console.error(error);process.exitCode=1});

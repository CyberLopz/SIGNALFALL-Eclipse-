'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards');
const P=require('../dist/lobby/profile');
const read=file=>fs.readFileSync('dist/'+file,'utf8');
const noop=()=>{}, callbacks={},labels=[],sounds=[],particles=[],visuals=[];
function node(id){
 return {style:{},classList:{add:noop,remove:noop},setAttribute(k,v){labels.push(v)},
  getBoundingClientRect:()=>({left:12,top:100,width:100}),firstElementChild:{getBoundingClientRect:()=>({left:12,top:100,width:60,height:40}),getAnimations:()=>[],animate:noop},
  closest:()=>nodes[id],addEventListener(k,v){callbacks[k]=v},querySelector:s=>nodes[s.slice(1)],
  append:el=>particles.push(el.className),replaceChildren:noop,animate:()=>({}),hidden:true}
}
const nodes=Object.fromEntries(['shrine','cache','artillery','scenery','scenic-fx','shade'].map(k=>[k,node(k)]));
let t=0;
const prefs={motion:true},c=vm.runInNewContext(read('scenery.js')+';Scenery',{
 document:{getElementById:id=>nodes[id],createElement:()=>node('sprite')},prefs,
 performance:{now:()=>t},innerWidth:400,innerHeight:810,setTimeout:fn=>fn(),
 Fields:{browsing:false},audio:{start:noop,play:name=>sounds.push(name)},
 VFX:{burst:()=>visuals.push('burst'),bolt:()=>visuals.push('bolt')}
});
function click(id){t+=500;callbacks.click({target:nodes[id],stopPropagation:noop})}
for(const f of P.FIELDS){
 c.select(f.id);const before=particles.length;
 click('shrine');click('shrine');click('shrine');click('cache');click('artillery');
 assert(particles.length>before);
}
assert.equal(new Set(labels).size,7);
assert.equal(visuals.filter(x=>x==='bolt').length,7);
for(const name of new Set(sounds))assert(fs.existsSync('dist/audio/'+name+'.mp3'));
for(const key of ['cradle','frames','wings','crowns',...P.FIELDS.map(f=>f.id)])assert.equal(fs.readFileSync('dist/atelier/'+key+'.webp').toString('ascii',8,12),'WEBP');
const before=particles.length;prefs.motion=false;click('shrine');click('cache');click('artillery');assert.equal(particles.length,before);
const initial=sounds.length;nodes.shade.hidden=false;click('cache');assert.equal(sounds.length,initial);
console.log('Verified 7 landmarks, three-step effects, cannon, chest, audio paths, modal and reduced motion handling.');

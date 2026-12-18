'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('../dist/cards');require('../dist/breach');
const P=require('../dist/lobby/profile');
const p=P.fresh();
const kit={crystal:'ion',energy:'nova',housing:'nova',particles:'ion',shatter:'ion',sound:'nova'};
const saved=raw=>P.migrate(JSON.parse(JSON.stringify(raw)));
assert.equal(P.coreSets.length,12);assert.equal(P.coreSlots.length,6);
assert.deepEqual(P.coreSets.filter(s=>!s.unlock||s.unlock.test(p)).map(s=>s.id),['relay','ion','nova']);
P.setIdentity(p,{coreKit:{...kit,other:'extra property'}});
assert.deepEqual(p.identity.coreKit,kit);
P.setIdentity(p,{name:'Operator'});
assert.deepEqual(saved(p).identity.coreKit,kit);
for(const key of P.coreSlots){
 for(const bad of [null,3,{},'__proto__','void','abyss','echo','ruin','corona']){
  const corrupt={...kit,[key]:bad};
  assert.throws(()=>P.setIdentity(p,{coreKit:corrupt}),/Unknown|Locked/);
  assert.deepEqual(p.identity.coreKit,kit);
  assert(!saved({...p,identity:{...p.identity,coreKit:corrupt}}).identity.coreKit)
 }
}
for(const alloy of ['silver','copper','obsidian']){
 P.setIdentity(p,{coreKit:{...kit,alloy}});
 assert.deepEqual(saved(p).identity.coreKit,{...kit,alloy})
}
assert.deepEqual(P.coreKit(p,{...kit,alloy:'__proto__'}),kit);
P.setIdentity(p,{core:'relay'});
assert(!p.identity.coreKit);
p.breach.cores=['ruin','echo','abyss'];
const trophies={...kit,crystal:'ruin',shatter:'echo',sound:'abyss'};
P.setIdentity(p,{coreKit:trophies});
p.breach.id--;
assert.deepEqual(saved(p).identity.coreKit,trophies);
const read=file=>fs.readFileSync('dist/'+file+'.js','utf8');
const noop=()=>{},grad=()=>({addColorStop:noop});
const ctx=new Proxy({createLinearGradient:grad,createRadialGradient:grad},{get:(t,k)=>t[k]??noop});
const canvas=()=>({getContext:()=>ctx});
const [c,fx,synth]=vm.runInNewContext(['foundation','finisher','core-sound'].map(read).join('\n')+'\n;[Cores,CoreBreak,coreSound]',{document:{createElement:canvas}});
const sample=c.sample(canvas(),trophies,480);sample.paint(56,.65,.71);
const lens=sample.lens(56);
assert.equal(lens.style,'echo');assert.equal(lens.sound,'abyss');
assert.equal(lens.p,c.design('nova').p);
for(const t of [0,.45,1,1.44,fx.hit,2.5])fx.paint(ctx,lens,t,195);
const value={setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop,cancelScheduledValues:noop,setTargetAtTime:noop};
const note=()=>({connect(n){return n},start:noop,stop:noop,gain:value,frequency:value,pan:value});
for(const set of P.coreSets){
 let pitches=[];
 const ac={sampleRate:8000,currentTime:0,createGain:note,createBiquadFilter:note,createStereoPanner:note,createBufferSource:note,
  createBuffer:()=>({getChannelData:()=>new Float32Array(8000)}),
  createOscillator:()=>({...note(),frequency:{...value,setValueAtTime:hz=>pitches.push(hz)}})};
 const style=fx.styles[set.id],stop=synth(ac,note(),note(),style,fx.hit);
 assert(pitches.includes(style.hz*.42));assert(pitches.every(hz=>Number.isFinite(hz)&&hz>0));stop()
}
console.log('Foundry unlocks, migration, invalid input, profile reset, independent components, animated fracture and 12 audio recipes passed.');
// Delayed images must bring back just the selected housing. No other frame
// should be painted, even while an atlas is loading or after a kit switch.
const atlases=[],draws=[];
class Atlas{
 constructor(){atlases.push(this);this.complete=false}
 load(){this.naturalWidth=this.naturalHeight=1254;this.complete=true;this.onload()}
}
const createCanvas=()=>{
 const canvas={isConnected:true};
 const context=new Proxy({canvas,createRadialGradient:grad,createLinearGradient:grad,
  getImageData:()=>({data:[]}),drawImage:(source,...args)=>{if(source instanceof Atlas)draws.push([String(source.src),...args.slice(0,2)])}},
  {get:(target,k)=>target[k]??noop});
 canvas.getContext=()=>context;
 return canvas
};
const library=vm.runInNewContext(read('foundation')+';Cores',{URL,Image:Atlas,
 document:{currentScript:{src:'https://example.org/game/foundation.js'},createElement:createCanvas}});
const target=createCanvas();
library.preview(target,'relay');
library.preview(target,'lotus');
assert.equal(draws.length,0);
atlases[0].load();assert.equal(draws.length,0);
atlases[2].load();assert.equal(draws.length,1);
assert(draws[0][0].endsWith('/atelier/wings.webp'));
atlases[1].load();atlases[3].load();
draws.length=0;
for(const id of [...P.coreSets.map(set=>set.id),'void'])library.preview(target,id);
assert.equal(draws.length,13);
assert.equal(new Set(draws.map(d=>d.join('/'))).size,13);
console.log('All 12 housing unlocks and the opponent use distinct sculpts. Delayed load and kit swap passed.');

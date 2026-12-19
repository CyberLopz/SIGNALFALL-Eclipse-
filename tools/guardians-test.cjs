'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const listeners={},prefs={motion:true},shade={hidden:true};
let t=0;
// Inspect timing in this sandbox without exporting animation internals in the game.
const source=fs.readFileSync('dist/guardians.js','utf8').replace('return {select,notice,paint}', 'return {select,notice,pose}');
const g=vm.runInNewContext(source+';Guardians',{
 prefs,performance:{now:()=>1000*t},innerWidth:844,innerHeight:390,
 document:{addEventListener:(event,fn)=>listeners[event]=fn,getElementById:()=>shade}
});
const sample=time=>g.pose(t=time,.15,.58);
const aim=(x,y,primary=true)=>listeners.pointermove({type:'pointermove',clientX:x,clientY:y,isPrimary:primary,buttons:1});
g.select('hollow');
aim(0,0);
const up=sample(0);
assert.equal(up.x,-1);assert.equal(up.y,-1);
aim(844,390);
const first=sample(1/30);
assert(first.y>first.nod&&first.nod>first.plume&&first.x>first.turn);
for(let i=2;i<30;i++)sample(i/30);
const down=sample(1);
assert(down.y>.8&&down.nod>.79&&down.turn>.99);
assert(down.breath>up.breath+.4);
aim(0,0,false);
assert(sample(1.04).x>.99);
assert(sample(2.34).blink>.99&&sample(2.51).blink===0);
assert.equal(sample(3).alert,false);
for(const id of ['network','drowned','frozen']){
 g.select(id);
 assert.equal(sample(4).alert,false);
 g.notice([760,35],1);
 const reaction=sample(4.1);
 assert(reaction.startle>.7&&reaction.x>.75&&reaction.y<-.6);
 sample(4.17);const locked=sample(4.24);
 assert(locked.x>.85&&locked.y<-.9);
 assert(sample(5.9).startle<.01);
 assert(!sample(6.1).alert);
}
for(const id of ['citadel','hollow']){
 g.select(id);
 prefs.motion=id==='citadel';
 aim(844,390);g.notice([300,400],1);
 assert(!sample(7).alert);
}
prefs.motion=true;shade.hidden=false;
aim(844,390);assert(!sample(7.2).alert);
shade.hidden=true;
listeners.focusin({target:{matches:()=>true,getBoundingClientRect:()=>({left:260,top:310,width:50,height:70})}});
assert(sample(7.4).alert);
console.log('Guardian tracking, joint lag, breathing, blinks, combat and motion settings passed.');

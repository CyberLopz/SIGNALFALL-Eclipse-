'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const code=fs.readFileSync('dist/arena.js','utf8');
const path=vm.runInNewContext(code.slice(code.indexOf('function strikePath'),code.indexOf('function deflect'))+';strikePath');
for(const h of [320,390,709,1080])for(const dx of [-.52,0,.52])for(const dy of [-.56,-.31,.31,.56]){
 const frames=path([0,0],[h*dx,h*dy],h*.24,1.43);
 const coords=f=>f.transform.match(/translate3d\(([-.\d]+)px,([-.\d]+)px/).slice(1).map(Number);
 const [x,y]=coords(frames[2]),[ux,uy]=coords(frames[1]);
 assert(ux*dx+uy*dy<0);assert(Math.abs(x*dy-y*dx)<.001);
 assert(Math.abs(Math.hypot(x-h*dx,y-h*dy)-h*.24*.41)<.001);
 assert.equal(frames[2].offset,.58);assert.equal(frames[0].transform,frames.at(-1).transform)
}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(t,k)=>t[k]||((...args)=>args.filter(x=>typeof x==='number').forEach(x=>assert(Number.isFinite(x))))});
const canvas={getContext:()=>ctx};let tick;
const fx=vm.runInNewContext(fs.readFileSync('dist/effects.js','utf8').replace('return{refresh:', 'return{pending:()=>events.length,refresh:')+';VFX',{
 document:{querySelector:q=>q==='#fx'?canvas:null,createElement:()=>canvas},innerWidth:844,innerHeight:390,devicePixelRatio:2,addEventListener(){},
 requestAnimationFrame:f=>tick=f,performance:{now:()=>0},prefs:{motion:true}});
for(const type of ['guard','wind','contact'])fx.combat(type,[520,240],[285,110],'#abcede','GLITCH',1.2,480);
fx.shatter({querySelector:()=>({naturalWidth:200}),offsetWidth:74,offsetHeight:98},[520,240],[285,110],'#ffffff');
assert.equal(fx.pending(),4);for(let t=0;t<800;t+=16)tick(t);assert.equal(fx.pending(),0);
console.log('Attack paths, contact gap, return pose, shield and fragment lifetime verified.');
const snap=vm.runInNewContext(code.slice(code.indexOf('function nearbyTarget'),code.indexOf('function cancelDrag'))+';nearbyTarget',{innerHeight:390});
const box=left=>({getBoundingClientRect:()=>({left,right:left+60,top:20,bottom:100,width:60,height:80})});
const l=box(15),r=box(89);
assert.equal(snap(78,50,[l,r]),l);assert.equal(snap(82,50,[l,r]),null);assert.equal(snap(85,50,[r,l]),r);assert(!snap(184,60,[r]));
const effects=fs.readFileSync('dist/effects.js','utf8');
const budget=vm.runInNewContext(effects.slice(effects.indexOf('function cadence'),effects.indexOf('const background=cadence'))+';cadence()');
let time=0;for(let i=0;i<90;i++)budget(time+=34);assert.equal(budget(time+=34),48);
assert.equal(budget(time+=9500),48);for(let i=0;i<170;i++)budget(time+=16);assert.equal(budget(time+=16),32);

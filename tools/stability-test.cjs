'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('dist/'+n+'.js','utf8');
const game=read('lobby/game'),vault=read('lobby/archive');
const store=new Map(),ctx={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
 SAVE_KEY:'save',RECOVERY_KEY:'backup',S:null,PROFILE:{evaluate(){},rollover(){},migrate(p){if(!p)throw Error();return p}},
 defaultProfile:()=>({id:1}),toast(){},restoreMatchHistory(){},save(){},queueBackup(){},key:()=>'vault',
 skin:['Polar','Ember','Void','Champion'],all:[{n:1}]};
vm.createContext(ctx);
vm.runInContext(read('resonance')+game.slice(game.indexOf('function load()'),game.indexOf('function questRollover()'))+';load()',ctx);
assert.equal(ctx.S.id,1);
store.set('backup','{"id":2}');
for(const bad of [null,'','{','null']){store.set('save',bad);ctx.load();assert.equal(ctx.S.id,2)}
vm.runInContext(vault.slice(vault.indexOf(' let storeKey'),vault.indexOf(' const btn='))+';load();data.xp[1]=73;save()',ctx);
for(const bad of [null,'{','{}','[]','true','{"xp":[]}']){
 store.set('vault',bad);assert.equal(vm.runInContext('storeKey=null;load();data.xp[1]',ctx),73)
}
let frames=[],visible;
const doc={querySelector:q=>q==='#fx'?{getContext:()=>({scale(){},clearRect(){}})}:null,addEventListener:(k,f)=>visible=f};
const fx=vm.runInNewContext(read('effects')+';VFX',{document:doc,performance:{now:()=>0},devicePixelRatio:2,
 innerWidth:844,innerHeight:390,addEventListener(){},requestAnimationFrame:f=>frames.push(f)});
assert.equal(frames.length,0);
for(let i=0;i<10;i++)fx.cast([1,1],'#fff');
assert.equal(frames.length,1);
for(let i=0;i<5&&frames.length;i++)frames.shift()(1000+i*16);
assert.equal(frames.length,0);
doc.hidden=true;visible();fx.cast([1,1],'#fff');assert.equal(frames.length,0);
doc.hidden=false;visible();assert.equal(frames.length,1);
console.log('Save fallback, Vault recovery, frame coalescing and idle sleep verified.');

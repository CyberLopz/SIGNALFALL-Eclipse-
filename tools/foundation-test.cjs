'use strict';
const assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('dist/foundation.js','utf8');
const f=vm.runInNewContext(source+'\nFoundation');
for(const i of [0,1]){
 const mesh=f.mesh(i),copy=f.mesh(i);
 assert.deepEqual(mesh,copy);
 let prev=0;
 for(let hp=30;hp>=0;hp--){
  let active=0,fallen=0;
  for(const p of mesh){
   const q=f.pose(p,f.damage(hp));
   assert(Object.values(q).every(Number.isFinite));
   assert(q.a*q.d-q.b*q.c>0,'inverted plate');
   if(q.s>.009)active++;
   if(q.drop>.97)fallen++;
   assert(p.points.every(a=>i?a[1]<434:a[1]>434),'crossed the horizon')
  }
  if(hp>20)assert.equal(active,0);
  else assert(active>0);
  if(hp===5)assert(fallen>0&&fallen<active/2);
  assert(active>=prev);
  prev=active;
  if([20,10,5,0].includes(hp))console.log({i,hp,active,fallen})
 }
}
assert(!/\.fault|alarmGrid|strobeGrid/.test(fs.readFileSync('dist/pulse.css','utf8')));

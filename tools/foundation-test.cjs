'use strict';
// Exercise the actual fracture geometry, health normalization and event lifecycle.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/foundation.js','utf8');
const fake=()=>{},labels=[],changes=[];
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:fake}),createLinearGradient:()=>({addColorStop:fake})},{get:(t,k)=>t[k]||fake});
const canvas=()=>({clientWidth:160,getContext:()=>ctx});
const nodes=[0,1].map(i=>{const c=canvas();return {querySelector:()=>c,setAttribute:(key,val)=>labels[i]=val}});
let now=100,anim;
const C=vm.runInNewContext(source+'\nCores',{performance:{now:()=>now},document:{getElementById:id=>nodes[+id.slice(-1)],createElement:canvas,addEventListener:fake},window:{addEventListener:fake},devicePixelRatio:1,requestAnimationFrame:cb=>{anim=cb;return 1}});
function volume(faces){
 let v=0;
 for(const {n,v:p} of faces)for(let j=2;j<p.length;j++){
  const [a,b,c]=p[0],[d,e,f]=p[j-1],[g,h,i]=p[j];
  const A=e*i-h*f,B=g*f-i*d,D=d*h-e*g;
  const z=(e-b)*(i-c)-(h-b)*(f-c),y=(f-c)*(g-a)-(i-c)*(d-a),x=(d-a)*(h-b)-(g-a)*(e-b);
  v+=(a*A+b*B+c*D)*Math.sign(z*n[0]+y*n[1]+x*n[2])/6
 }
 return v
}
require('../dist/cards');
const profile=require('../dist/lobby/profile');
for(const {id} of profile.coreSets){
 const mesh=C.model(id);
 assert.equal(mesh.chunks.length,14,id);
 assert.equal(mesh,C.model(id),'mesh should be cached');
 const volumes=mesh.chunks.map(c=>volume(c.faces));
 assert(volumes.every(n=>n>0),id);
 assert(Math.abs(volumes.reduce((a,b)=>a+b)-volume(mesh.solid))<1e-6,'fracture changed volume '+id);
 for(const chunk of mesh.chunks){
  for(const d of [0,.2,.63,1]){
   const pose=C.pose(chunk,d,1.5);
   for(const f of chunk.faces){
    assert(f.n.every(Number.isFinite));
    assert(f.v.every(x=>pose.point(x).every(Number.isFinite)));
   }
  }
 }
}
// The glass stays centered in every round housing even at hover extremes.
for(const housing of [...profile.coreSets.map(c=>c.id),'void']){
 for(const {id} of profile.coreSets){
  const vertices=C.model(id).solid.flatMap(f=>f.v);
  for(const t of [Math.PI/4,3*Math.PI/4]){
   const {radius,y,k,center}=C.suspension(housing,id,t);
   const top=(Math.min(...vertices.map(v=>v[1]))-center)*k;
   const bottom=(Math.max(...vertices.map(v=>v[1]))-center)*k;
   assert(Math.abs(top+bottom)<1e-6);
   assert(Math.abs(y)<=1.56);
   assert(top+y>-radius&&bottom+y<radius,housing+'/'+id+' rim collision');
  }
 }
}
assert.equal(C.chunks.length,14);
const sizes=C.chunks.map(c=>volume(c.faces));
assert(sizes.every(n=>n>0));
assert(Math.abs(sizes.reduce((a,b)=>a+b)-volume(C.solid))<1e-6,'fracture changed volume');
for(const hpMax of [30,40,60]){
 let loose=0;
 for(let hp=hpMax;hp>=0;hp--){
  const d=C.damage(hp,hpMax);
  const poses=C.chunks.map(c=>C.pose(c,d,1.5));
  const current=poses.reduce((n,m)=>n+m.loose,0);
  assert(current>=loose);loose=current;
  if(hp===hpMax)assert.equal(loose,0);
  if(hp===5)assert(poses.some(m=>m.size<.5));
  C.chunks.forEach((c,j)=>{
   for(const p of c.faces.flatMap(f=>f.v)){
    const q=poses[j].point(p);assert(q.every(Number.isFinite));
    if(hp===hpMax)assert(q.every((x,k)=>Math.abs(x-p[k])<1e-6))
   }
   assert.equal(C.pose(c,1,0,0,1).size,0)
  })
 }
}
assert.equal(C.damage(-20),1);assert.equal(C.damage(60,40),0);
const sync=(a,b,id=1,motion=true)=>C.update([{core:a},{core:b,maxCore:40}],id,motion,(...args)=>changes.push(args));
sync(30,40);sync(30,22);sync(30,22);
assert.equal(changes.length,1);assert.equal(changes[0][0],1);
assert(labels[1].includes('22 of 40'));
for(now=125;now<950;now+=30)anim(now);
sync(3,30,2);assert.equal(changes.length,1);
sync(11,30,2);assert(changes[1][1]<0);
sync(11,-4,2);assert.equal(changes[2][2],true);
for(;now<2000;now+=30)anim(now);
sync(15,15,3,false);assert.equal(changes.length,3);
assert(!fs.readFileSync('dist/battle.html','utf8').includes('id="foundation"'));
console.log('Verified solid volume, 14 fragments, HP scaling, overkill, healing, independent hits, motion settings and match resets.');
for(const total of [30,40,120]){
 const signals=[1,.67,.33,.15].map(p=>C.stress(C.damage(total*p,total),.13));
 assert.equal(signals[0].count,0);assert.equal(signals[3].count,6);
 assert(signals[3].red>signals[2].red);
 assert(signals[2].count>signals[1].count);
 assert.equal(C.stress(C.damage(total,total),99).beat,0)
}

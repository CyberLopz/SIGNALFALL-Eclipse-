'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const script=read('landscape.js');
for(const entry of ['index.html','landscape.html']){
 const html=read(entry),page=entry==='index.html'?'game.html':'battle.html';
 assert(html.includes('data-page="'+page+'"'));
 assert(html.includes('landscape.js')&&html.includes('landscape.css'));
 for(const touch of [true,false]){
  let resize,loads=0,locks=0,turned,url;
  const styles={},events={},frame={dataset:{page},style:{...styles,setProperty(k,v){styles[k]=v}},set src(value){loads++;url=value}};
  const view={clientWidth:390,clientHeight:844,querySelector:()=>frame,classList:{toggle(k,v){turned=v}}};
  const location=new URL('https://example.test/sub/'+entry+'?board=frozen&play#turn');
  const sandbox={location,URL,matchMedia:q=>({get matches(){return q.includes('pointer')?false:view.clientWidth<=1024||view.clientHeight<=500}}),
   navigator:{maxTouchPoints:touch?5:0},screen:{orientation:{lock(o){assert.equal(o,'landscape');locks++;return Promise.reject(Error('unavailable'))}}},
   document:{getElementById:()=>view,addEventListener:(k,f)=>events[k]=f},
   ResizeObserver:class{constructor(fn){resize=fn}observe(el){assert.equal(el,view)}},addEventListener:(k,f)=>events[k]=f};
  sandbox.window=sandbox;
  vm.runInNewContext(script,sandbox);
  assert.equal(url,'https://example.test/sub/'+page+location.search+location.hash);
  assert.equal(turned,true);
  const measure=(w,h)=>{
   view.clientWidth=w;view.clientHeight=h;resize();
   const width=parseFloat(frame.style.width),height=parseFloat(frame.style.height);
   const fit=styles['--fit'];
   assert.equal(turned,w<h);
   assert.equal(styles['--turn'],turned?'90deg':'0deg');
   assert(width>height && width>=719 && height>=319);
   assert(width*fit<=Math.max(w,h)+.01 && height*fit<=Math.min(w,h)+.01);
   return [width,height]
  };
  for(const [w,h] of [[320,568],[390,844],[412,915],[768,1024],[360,360],[291,829],[375,667],[707,771]]){
   assert.deepEqual(measure(w,h),measure(h,w));
  }
  if(touch)assert.deepEqual(measure(1032,1376),[1376,1032]);
  else assert.deepEqual(measure(1920,1080),[1920,1080]);
  events.fullscreenchange();events.visibilitychange();events.pageshow();
  assert.equal(locks,touch?3:0);
  assert.equal(loads,1,'orientation must never reload the app');
 }
}
assert(!read('lobby/hub.js').includes('orientation?.lock'));
assert(!read('game.html').includes('landscape.css'));
assert(read('game.html').includes('if(self===top)'));
console.log('Landscape launch, native lock denial, nested routes, safe sizing and state across rotation passed.');

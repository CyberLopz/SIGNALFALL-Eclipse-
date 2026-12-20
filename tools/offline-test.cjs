'use strict';
// Exercise the actual generated worker at the production subpath with an in-memory Cache API.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root='https://cyberlopz.github.io/SIGNALFALL-Eclipse-/', handlers={}, stores=new Map(), hits=new Map();
// Resolve the manifest relative to the lobby base, just as an installed app will.
const html=fs.readFileSync('dist/index.html','utf8');
const base=new URL(html.match(/<base href="([^"]+)"/)[1],root);
const link=rel=>new URL(html.match(new RegExp('<link rel="'+rel+'"[^>]* href="([^"]+)"'))[1],base);
const manifest=link('manifest');
assert.equal(manifest.href,root+'manifest.webmanifest');
const app=JSON.parse(fs.readFileSync('dist/manifest.webmanifest'));
for(const field of ['start_url','scope','id'])assert.equal(new URL(app[field],manifest).href,root);
assert.equal(app.display,'standalone');
assert.equal(app.orientation,'landscape');
for(const icon of [...app.icons,{src:link('apple-touch-icon').href,sizes:'180x180'}]){
 const url=new URL(icon.src,manifest);
 assert(url.href.startsWith(root));
 const file=fs.readFileSync('dist/'+url.href.slice(root.length));
 assert.equal(file.toString('ascii',1,4),'PNG');
 assert.equal(file.readUInt32BE(16)+'x'+file.readUInt32BE(20),icon.sizes);
}
const key=req=>req.url||req;
const caches={
 async open(name){
  if(!stores.has(name)){
   const files=new Map();
   stores.set(name,{
    match:async req=>files.get(key(req))?.clone(),
    put:async(req,res)=>files.set(key(req),res),
    keys:async()=>Array.from(files.keys(),url=>new Request(url))
   });
  }
  return stores.get(name)
 },
 keys:async()=>[...stores.keys()],
 delete:async name=>stores.delete(name),
 match:async(req,{cacheName})=>stores.get(cacheName)?.match(req)
};
let transient=0,online=true,corrupt=false,dropAt=Infinity;
let takeover=0;
const self={registration:{scope:root},skipWaiting:async()=>{takeover++},clients:{claim:async()=>{}},addEventListener:(name,fn)=>handlers[name]=fn};
async function fetch(req){
 const url=key(req).split("?")[0];
 assert(url.startsWith(root));
 if(!online||hits.size>=dropAt)throw Error('connection lost');
 hits.set(url,1+(hits.get(url)||0));
 if(url===root+'art/79.webp'&&!corrupt&&dropAt===Infinity&&transient++===0)throw Error('temporary interruption');
 const bytes=fs.readFileSync('dist/'+url.slice(root.length));
 return new Response(corrupt?'damaged':bytes)
}
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),{self,caches,URL,Response,fetch,setTimeout:fn=>fn(),crypto:require('node:crypto').webcrypto});
function run(name,fields={}){
 let task;
 handlers[name]({...fields,waitUntil:p=>task=p,respondWith:p=>task=p});
 return task
}
async function message(type){
 let last;
 await run('message',{data:{type},ports:[{postMessage:info=>last=info}]});
 return last
}
function get(path,range){
 return run('fetch',{request:new Request(new URL(path,root),range?{headers:{Range:range}}:{})})
}
(async()=>{
 await caches.open('unrelated');
 await run('install');assert.equal(takeover,1);await run('activate');
 assert(stores.has('unrelated'));
 for(const name of ['atelier/east.webp','atelier/drowned.webp','atelier/armatures.webp','atelier/regalia.webp','lobby/reliquary-ft.webp'])assert(hits.has(root+name));
 assert.equal((await message('status')).state,'available');
 corrupt=true;
 assert.equal((await message('download')).state,'error');
 corrupt=false;dropAt=hits.size+23;
 assert.equal((await message('download')).state,'error');
 const saved=new Map(hits);
 dropAt=Infinity;
 const result=await message('download');
 assert.equal(result.state,'ready');assert.equal(transient,2);assert.equal(hits.size,result.total);
 assert.equal((await message('status')).state,'ready');
 for(const [url,count] of saved)assert.equal(hits.get(url),count,'re-downloaded '+url);
 online=false;
 for(const [path,file] of [['?source=home','index.html'],['?resonance=preview','index.html'],['manifest.webmanifest','manifest.webmanifest'],['icons/eclipse-512.png','icons/eclipse-512.png'],['game.html?backs','game.html'],['landscape.js','landscape.js'],['battle.html','battle.html'],['art/38.webp','art/38.webp']]){
  assert.deepEqual(Buffer.from(await (await get(path)).arrayBuffer()),fs.readFileSync('dist/'+file))
 }
 for(const path of ['art/63.mp4','audio/core-break.mp3','audio/blast.mp3','audio/sable-v4.mp3','audio/griever-v4.mp3']){
  const data=fs.readFileSync('dist/'+path);
  for(const [range,a,b] of [['bytes=0-25',0,26],['bytes=-8',data.length-8,data.length],['bytes=12-',12,data.length]]){
   const res=await get(path,range);
   assert.equal(res.status,206);
   assert.equal(res.headers.get('Content-Range'),'bytes '+a+'-'+(b-1)+'/'+data.length);
   assert.deepEqual(Buffer.from(await res.arrayBuffer()),data.subarray(a,b))
  }
  assert.equal((await get(path,'bytes='+data.length+'-')).status,416)
 }
 assert.equal(get('https://other.example/'),undefined);
 // The badge compares the cached version.js with the live version.json.
 assert.equal(get('version.json?t=1'),undefined);
 assert.equal(await (await get('version.js')).text(),'window.SF_VERSION='+fs.readFileSync('dist/version.json','utf8').trim()+';\n');
 assert.equal(get('/other-game/index.html'),undefined);
 console.log('Verified integrity checks, interrupted download, resume, offline launch, media ranges and scope',result)
})().catch(e=>{console.error(e);process.exitCode=1});

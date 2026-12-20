// Paths, cache isolation and the build identifier are specific to this installation.
const root=self.registration.scope, prefix='eclipse-pwa:'+root+':',bucket=prefix+inventory.build;
const assets=new Map(inventory.index.map(([p,hash])=>[new URL(p,root).href,hash]));
const entry=new URL('index.html',root).href;
// Keep the full board, its working parts and Core atlas together across upgrades.
// The previous build can remain installed until every new layer is verified.
const shell=[...assets.keys()].filter(url=>/\/audio\/(sable|griever)-v4\.mp3$/.test(url)||/\.(?:js|css|html|webmanifest|ttf)$|\/(?:icons|atelier|backs)\/|\/lobby\/reliquary-(?:ft|rw|e1)\.webp$|\/lobby\/key\.webp$/.test(url));
const total=assets.size,bytes=inventory.bytes;
async function fetchAsset(url,retry=false){
 // Use the content revision on retry when an intermediary still holds an older build.
 const source=retry?url+'?v='+assets.get(url).slice(0,16):url;
 const response=await fetch(source,{cache:'no-cache',credentials:'same-origin'});
 if(!response.ok||response.status!==200||response.redirected)throw new Error('HTTP '+response.status);
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 const hex=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(hex!==assets.get(url))throw new Error('Build changed during download');
 return response
}
async function fill(list,cache,report=()=>{}){
 let pending=list.slice(),count=0;
 for(let attempt=0;attempt<3&&pending.length;attempt++){
  if(attempt)await new Promise(resolve=>setTimeout(resolve,650*attempt));
  const todo=pending,missed=[];
  let failure,consecutive=0;
  async function next(){
   while(todo.length&&consecutive<6){
    const url=todo.pop();
    try{
     if(!(await cache.match(url)))await cache.put(url,await fetchAsset(url,attempt>0));
     consecutive=0;report(++count)
    }catch(e){
     if(e.name==='QuotaExceededError')throw e;
     consecutive++;missed.push(url);
     failure=new Error(url.slice(root.length)+' ('+e.message+')')
    }
   }
  }
  await Promise.all(Array.from({length:attempt?2:4},next));
  pending=todo.concat(missed);
  if(pending.length&&attempt===2)throw failure
 }
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(bucket);
 await fill(shell,cache);
 // Phones keep old copies alive, so a waiting worker could hold an update back indefinitely.
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const cache=await caches.open(bucket);
 for(const name of await caches.keys()){
  if(!name.startsWith(prefix)||name===bucket)continue;
  const old=await caches.open(name);
  // Unchanged media can be reused after a small gameplay patch.
  for(const req of await old.keys()){
   if(!assets.has(req.url)||await cache.match(req))continue;
   const res=await old.match(req);if(!res)continue;
   const digest=await crypto.subtle.digest('SHA-256',await res.clone().arrayBuffer());
   if(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')===assets.get(req.url)){
    try{await cache.put(req,res)}catch{}
   }
  }
  await caches.delete(name)
 }
 await self.clients.claim()
})()));
let transfer;
const listeners=new Set();
function send(port,state,count=0,detail=''){port.postMessage({state,count,total,bytes,detail})}
self.addEventListener('message',e=>{
 const port=e.ports[0],type=e.data?.type;
 if(!port||!['download','status'].includes(type))return;
 e.waitUntil((async()=>{
  try{
   const cache=await caches.open(bucket);
   if(type==='status'&&!transfer){
    const stored=new Set((await cache.keys()).map(r=>r.url));
    return send(port,[...assets.keys()].every(u=>stored.has(u))?'ready':'available')
   }
   listeners.add(port);
   if(!transfer)transfer=fill([...assets.keys()],cache,n=>{for(const p of listeners)send(p,'progress',n)}).finally(()=>transfer=null);
   await transfer;send(port,'ready')
  }catch(e){send(port,'error',0,e.message)}finally{listeners.delete(port)}
 })())
});
// Mobile video and audio players request byte ranges, even for locally cached media.
async function rangeResponse(res,range){
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match||!match[1]&&!match[2])return res;
 const body=await res.arrayBuffer(),length=body.byteLength;
 const first=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
 const last=match[1]&&match[2]?Math.min(length-1,Number(match[2])):length-1;
 if(first>last||first>=length)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
 return new Response(body.slice(first,last+1),{status:206,headers:{
  'Content-Range':'bytes '+first+'-'+last+'/'+length,'Content-Type':res.headers.get('Content-Type')||'application/octet-stream',
  'Content-Length':String(last-first+1),'Accept-Ranges':'bytes'
 }})
}
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET')return;
 const u=new URL(req.url);u.search='';u.hash='';
 const key=u.href===root?entry:u.href;
 if(!assets.has(key))return;
 e.respondWith((async()=>{
  const res=await caches.match(key,{cacheName:bucket}).catch(()=>null);
  if(!res)return fetch(req);
  const range=req.headers.get('Range');return range?rangeResponse(res,range):res
 })())
});

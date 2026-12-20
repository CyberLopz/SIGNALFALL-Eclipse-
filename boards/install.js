'use strict';
(()=>{
 const host=window.frameElement?.id==='game-view'?window.parent:window;
 const get=id=>document.getElementById(id);
 const panel=get('install-panel'),button=get('native-install'),save=get('offline-save'),note=get('offline-note'),bar=get('offline-bar');
 // The lobby uses a <base> element. Resolve both worker and scope from the game entry point.
 const root=new URL('./',location.href);
 let promptEvent,worker,running=false;
 const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 function refresh(){
  get('home-steps').hidden=installed(); get('is-installed').hidden=!installed();
  button.hidden=!promptEvent||installed()
 }
 host.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh()});
 host.addEventListener('appinstalled',()=>{promptEvent=null;button.hidden=true;get('home-steps').textContent='Installed. Launch Eclipse from your home screen.'});
 button.onclick=async()=>{
  const current=promptEvent;if(!current)return;
  promptEvent=null;button.hidden=true;await current.prompt()
 };
 function ask(type){
  if(!worker||running)return;
  const channel=new MessageChannel();
  running=true;save.disabled=true;
  channel.port1.onmessage=({data})=>{
   const {total,count,bytes,state}=data;
   if(state==='progress'){
    bar.hidden=false;bar.max=total;bar.value=count;
    note.textContent=count+' of '+total+' files saved. Keep Eclipse open.';return
   }
   channel.port1.close();running=false;bar.hidden=true;
   save.disabled=state==='ready';
   save.textContent=state==='ready'?'Saved for offline play':state==='error'?'Retry download':'Download game · '+Math.ceil(bytes/1e6)+' MB';
   note.textContent=state==='ready'?'This version is ready for offline solo play.':state==='error'?('Download incomplete. Check your connection and free space, then retry. '+(data.detail||'')):''
  };
  worker.postMessage({type},[channel.port2])
 }
 get('install-game').onclick=()=>{refresh();panel.showModal();ask('status')};
 save.onclick=()=>ask('download');
 function failed(){
  save.disabled=true;
  note.textContent='Offline setup failed. Check your connection and available storage, then reload in Safari or Chrome over HTTPS.'
 }
 // Version badge. version.json is never cached, so it names the build on the live site.
 const tag=get('build-tag'),mine=window.SF_VERSION;
 let checked=0;
 function badge(state,text,detail){
  tag.hidden=false;tag.dataset.state=state;
  tag.innerHTML='<b>'+text+'</b><span>'+(detail||new Date(mine.date+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})+' · '+mine.build.slice(0,4))+'</span>'
 }
 async function checkVersion(){
  if(!mine||tag.dataset.state==='updating'||Date.now()-checked<3000)return;
  checked=Date.now();
  if(tag.hidden)badge('checking','Checking version');
  let state='unknown';
  try{
   const res=await fetch(new URL('version.json?t='+checked,root),{cache:'no-store',signal:AbortSignal.timeout?.(10000)});
   if(res.ok)state=(await res.json()).build===mine.build?'latest':'stale'
  }catch{}
  if(tag.dataset.state==='updating')return;
  if(state==='stale')badge(state,'New version','Tap to update');
  else badge(state,state==='latest'?'✓ Latest version':'Can’t check for updates')
 }
 async function update(){
  badge('updating','Updating','Keep Eclipse open');
  try{
   const reg=await navigator.serviceWorker?.getRegistration(root.href);
   await reg?.update();
   const next=reg?.installing||reg?.waiting;
   if(next)await new Promise(done=>{
    const look=()=>{if(['activated','redundant'].includes(next.state))done()};
    next.addEventListener('statechange',look);look();setTimeout(done,60000)
   })
  }catch{}
  host.location.reload()
 }
 tag.onclick=()=>tag.dataset.state==='stale'?update():checkVersion();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion()});
 checkVersion();
 if('serviceWorker' in navigator && window.isSecureContext){
  navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.href,updateViaCache:'none'})
   .then(async r=>{
    if(!r.active){
     const pending=r.installing||r.waiting;
     if(!pending||pending.state==='redundant')return failed();
     pending.addEventListener('statechange',()=>{if(pending.state==='redundant'&&!worker)failed()});
    }
    worker=(await navigator.serviceWorker.ready).active;
    if(panel.open)ask('status')
   }).catch(failed)
 }else failed()
})();

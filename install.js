'use strict';
(()=>{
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
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;refresh()});
 window.addEventListener('appinstalled',()=>{promptEvent=null;button.hidden=true;get('home-steps').textContent='Installed. Launch Eclipse from your home screen.'});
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

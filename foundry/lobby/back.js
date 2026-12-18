'use strict';
/* Phone back button. The lobby is one page, so without history entries of our
   own, back leaves the game from any screen. Keep one entry for being away from
   home and one more for an open popup: back closes the popup, then goes home.
   Entries are added during the tap that opens a screen, because Chrome skips
   over entries added without one. Home itself adds nothing, so back exits there. */
(()=>{
 const title=$('#screen-title');
 // Each popup's own dismiss button keeps its cleanup. #p2p-lost needs an answer, so back treats it as part of the duel.
 const dismiss={inspect:'#inspect-close',settings:'button[data-close-settings]',announce:'#ann-close',feedback:'#fb-cancel','academy-notes':'#coach-close'};
 const popup=()=>window.eclipseView?null:[...document.querySelectorAll('dialog[open]')].pop()||
  Object.keys(dismiss).map(id=>document.getElementById(id)).find(el=>!el.classList.contains('hidden'));
 const away=()=>!!window.eclipseView||title.classList.contains('hidden')||title.dataset.panel!=='play';
 const depth=()=>(away()?1:0)+(popup()?1:0);
 let held=history.state?.depth||0,returning=false;

 function closePopup(){
  const el=popup();if(!el)return true;
  if(el.matches('dialog')){
   // Same path as Escape. The pack opener ignores it while cards are moving.
   if(el.dispatchEvent(new Event('cancel',{cancelable:true})))el.close()
  }else el.querySelector(dismiss[el.id]).click();
  return popup()!==el
 }
 function goHome(){
  if(window.eclipseView?.friend){
   document.getElementById('playfield')?.contentDocument?.querySelector('[data-op="home"]')?.click();
   return
  }
  window.eclipseView?.leave(false,true);
  // Leaving an exercise reopens the Academy menu.
  closePopup();
  home();playTab()
 }
 // Match the history entries to what is on screen.
 function settle(){
  if(returning)return;
  const want=depth();
  if(want<held){returning=true;history.go(want-held);return}
  while(held<want)history.pushState({depth:++held},'')
 }
 window.addEventListener('popstate',e=>{
  const ours=returning;returning=false;held=e.state?.depth||0;
  if(!ours&&depth()>held&&closePopup()&&depth()>held)goHome();
  settle()
 });

 const watch=new MutationObserver(settle);
 watch.observe(document.body,{childList:true});
 watch.observe(title,{attributeFilter:['class','data-panel']});
 for(const el of document.querySelectorAll('.modal,dialog'))watch.observe(el,{attributeFilter:['class','open']});
 settle()
})();

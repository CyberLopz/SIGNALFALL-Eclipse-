'use strict';
// Keep one browsing context for the whole session. Resizing the frame changes
// layout and hit testing without interrupting a pack, a duel or a text field.
(()=>{
 const view=document.getElementById('viewport'),frame=view.querySelector('iframe');
 // A link inside the game can load this page into a game frame. The outer page already
 // rotates and fits, so load the framed page directly instead of nesting a second copy.
 if(window.top&&window.top!==window){
  const page=new URL(frame.dataset.page,location.href);
  page.search=location.search;page.hash=location.hash;
  location.replace(page.href);return
 }
 const visual=window.visualViewport;
 const touch=navigator.maxTouchPoints>0 || matchMedia('(any-pointer:coarse)').matches;
 const mobile=matchMedia('(max-width:1024px), (max-height:500px)');
 function layout(){
  // Android browser chrome, the navigation bar and the keyboard can reduce
  // the visible rectangle without changing the layout viewport. Keep native
  // pinch zoom intact and let CSS remove the device insets exactly once.
  if(visual){
   const actual=visual.scale===1;
   view.style.setProperty('--visible-w',actual?Math.floor(visual.width)+'px':'100dvw');
   view.style.setProperty('--visible-h',actual?Math.floor(visual.height)+'px':'100dvh');
  }
  const w=view.clientWidth,h=view.clientHeight;
  if(!w||!h)return;
  const handheld=touch||mobile.matches,turn=handheld&&h>w;
  const width=turn?h:w,height=turn?w:h;
  // Small phones get the compact landscape controls. Near-square foldables
  // keep an unobstructed board even when a hinge or notch takes up space.
  const usable=handheld?Math.min(height,width*.75):height;
  const fit=handheld?Math.min(1,width/720,usable/320):1;
  frame.style.width=Math.floor(width/fit)+'px';
  frame.style.height=Math.floor(usable/fit)+'px';
  frame.style.setProperty('--turn',turn?'90deg':'0deg');
  frame.style.setProperty('--fit',fit);
  view.classList.toggle('turned',turn)
 }
 function lock(){
  if(!touch||document.hidden)return;
  try{screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch{}
 }
 layout();
 if(window.ResizeObserver)new ResizeObserver(layout).observe(view);
 else window.addEventListener("resize",layout);
 visual?.addEventListener('resize',layout);
 window.addEventListener('pageshow',layout);
 document.addEventListener('visibilitychange',lock);
 document.addEventListener('fullscreenchange',lock);
 lock();
 // The outer page owns the URL and native install prompt. Only the page
 // named by this document is loaded, regardless of any query parameters.
 const page=new URL(frame.dataset.page,location.href);
 page.search=location.search;
 page.hash=location.hash;
 frame.src=page.href
})();

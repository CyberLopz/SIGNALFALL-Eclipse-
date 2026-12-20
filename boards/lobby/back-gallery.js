'use strict';
(()=>{
 const gallery=document.createElement('dialog');
 gallery.id='cbGallery';
 gallery.setAttribute('aria-labelledby','cbTitle');
 document.body.append(gallery);
 const lock='<path d="M6 10V7a6 6 0 1 1 12 0v3M4 10h16v12H4zM12 15v3"/>';
 const tick='<path d="m3 12 6 6L21 5"/>';
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2.3" fill="none" stroke-linejoin="round" stroke-linecap="round">'+d+'</svg>';
 const find=s=>gallery.querySelector(s);
 function open(){
  if(gallery.open)return;
  const cards=PROFILE.BACKS.filter(b=>!b.pass||Season.owns(S.season,'back',b.id));
  let selected=PROFILE.backOf(S),saving=false;
  gallery.classList.toggle('calm',!!SFUI.prefs.motion);
  gallery.innerHTML='<header><h2 id="cbTitle">Card <em>backs</em></h2><span class="cb-count"></span><button class="cb-close" aria-label="Close card backs">'+icon('<path d="M5 5l14 14M19 5 5 19"/>')+'</button></header>'+
    '<section class="cb-detail"><div class="cb-stage"></div><div class="cb-info" aria-live="polite"></div></section>'+
    '<div class="cb-list" role="group" aria-label="Preview a card back">'+cards.map((b,i)=>
     '<button class="cb-tile" style="--tint:'+b.tint+'" data-choice="'+i+'"><span class="cb-frame">'+backArt(b.id,false)+'<span class="cb-status"></span></span><span>'+b.name+'</span></button>').join('')+'</div>';
  const tiles=Array.from(gallery.querySelectorAll('.cb-tile'));
  function showChoice(){
   const b=selected,ac=b.achievement,equipped=PROFILE.backOf(S);
   const ready=b.test(S),active=b===equipped;
   const cur=ac?(ready?ac.goal:Math.min(ac.cur(S)||0,ac.goal)):0;
   gallery.style.setProperty('--tint',b.tint);
   find('.cb-count').textContent=cards.filter(x=>x.test(S)).length+' / '+cards.length+' unlocked';
   tiles.forEach((el,i)=>{
    const item=cards[i],status=item===equipped?'Equipped':item.test(S)?'Unlocked':'Locked';
    el.setAttribute('aria-label',item.name+', '+status);
    el.setAttribute('aria-pressed',item===b);
    el.dataset.state=status;
    el.querySelector('.cb-status').innerHTML=status==='Unlocked'?'':icon(status==='Equipped'?tick:lock)
   });
   find('.cb-stage').innerHTML='<div class="cb-large">'+backArt(b.id)+'</div>';
   const extra=b.id==='sakura'?' · '+['FIREWALL','GLITCH','DEEP','CHOIR'].filter(f=>S.mastery[f]>=3).length+'/4 factions':'';
   find('.cb-info').innerHTML='<h3>'+b.name+'</h3>'+
    (ac?'<strong>'+ac.name+'</strong><p>'+ac.desc+'</p>':'<strong>Default finish</strong>')+
    (!ready?'<div class="cb-goal"><progress value="'+cur+'" max="'+ac.goal+'"></progress><span>'+cur+' / '+ac.goal+extra+'</span></div>':'')+
    '<button class="cb-equip" '+(ready&&!active?'':'disabled')+'>'+(active?icon(tick)+'Equipped':ready?'Equip card back':icon(lock)+'Locked')+'</button>';
   find('.cb-equip').onclick=async e=>{
    if(saving||!b.test(S)||active)return;
    saving=true;e.currentTarget.disabled=true;
    try{
     await mutateProfile('identity',{patch:{back:b.id}});
     if(saveFailed||PROFILE.backOf(S)!==b)throw Error('Could not save this card back.');
     sfx('confirm')
    }catch(err){find('.cb-info p, .cb-info strong').textContent=err.message;find('.cb-equip').disabled=false;return}
    finally{saving=false}
    if(gallery.open){showChoice();tiles[cards.indexOf(b)].focus({preventScroll:true})}
   }
  }
  tiles.forEach((tile,i)=>tile.onclick=()=>{if(!saving){selected=cards[i];showChoice()}});
  find('.cb-close').onclick=()=>gallery.close();
  gallery.onclose=()=>{if(!gallery.open)gallery.replaceChildren()};
  showChoice();gallery.showModal();
  tiles[cards.indexOf(selected)].scrollIntoView({block:'nearest'})
 }
 $('#m-backs').onclick=open;
 if(new URLSearchParams(location.search).has('backs'))open()
})();

'use strict';
const Archive=(()=>{
 const all=PROFILE.catalog,def=n=>n===0?SF_SECRET:CARD[n],dlg=document.createElement('dialog');
 dlg.id='archive';document.body.append(dlg);
 const find=q=>dlg.querySelector(q);
 const key=()=>PROFILE.historyKey(onlineUser?.username)+'-eclipse-v1';
 let storeKey,data,failed=false,voice;
 function readVault(k){
  const raw=localStorage.getItem(k);
  if(raw==null)return null;
  let record;
  try{record=JSON.parse(raw)}catch{return null}
  if(!record||typeof record!=='object'||Array.isArray(record)||
     !record.xp||typeof record.xp!=='object'||Array.isArray(record.xp))return null;
  return record
 }
 let unreadable=false;
 function load(){
  if(storeKey===key())return;
  storeKey=key();data=null;unreadable=failed=false;
  try{data=readVault(storeKey)||readVault(storeKey+'-recovery')}catch{unreadable=failed=true}
  data||={};
  if(!Array.isArray(data.pins)||data.pins.length!==3)data.pins=[null,null,null];
  if(!Number.isSafeInteger(data.clears)||data.clears<0)data.clears=0;
  if(!Number.isInteger(data.theme)||!skin[data.theme]||data.theme===3&&!data.clears)data.theme=0;
  const safe=Resonance.backup(data,all);
  delete data.combat;
  Object.assign(data,safe)
 }
 function persist(k,value){
  const raw=JSON.stringify(value);
  localStorage.setItem(k,raw);
  try{localStorage.setItem(k+'-recovery',raw);failed=false}
  catch{failed=true;try{localStorage.removeItem(k+'-recovery')}catch{}}
 }
 function save(){
  if(unreadable)return;
  try{persist(storeKey,data);queueBackup()}catch{failed=true}
 }
 const btn=(cmd,name,style='',off=false)=>'<button class="acBtn '+style+'" data-ac="'+cmd+'" '+(off?'disabled':'')+'>'+name+'</button>';
 const reduced=()=>SFUI.prefs.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const art=n=>'../art/'+n+'.webp',kind={P:'Protocol',R:'Relic',C:'Creature'};
 const skin=['Polar','Ember','Void','Champion'];
 const altSource=d=>SF_ART[d.art+'-fa'];
 function finish(n){
  load();if(!ownedCount(n))return 'std';
  const print=preferredPrint(n);
  if(Breach.edition(n,print))return print;
  if(data.xp[n]>=5&&data.alt[n]&&altSource(def(n)))return 'fa';
  if(print==='fa'&&data.alt[n]===false)return 'holo';
  return Math.abs(equipped(n))===2&&print==='std'?'holo':print
 }
 function close(){voice?.pause();dlg.close()}
 dlg.oncancel=()=>voice?.pause();
 function view(mode,title,sub,html,toolbar=''){
  dlg.className=mode+(reduced()?' quiet':'');dlg.dataset.skin=data.theme;
  dlg.setAttribute('aria-label',title);
  dlg.innerHTML='<div class="acWrap"><div class="acHead"><div><small>SIGNALFALL &nbsp; / &nbsp; ECLIPSE &nbsp; • &nbsp; '+sub+'</small><h2>'+title+'</h2></div><nav>'+toolbar+btn('close','Close ×')+'</nav></div>'+html+(failed?'<p role="alert">Storage unavailable. Progress only lasts this session.</p>':'')+'</div>';
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0
 }
 function tile(n,cmd,tag='',vault=false){
  const d=def(n),have=!vault||ownedCount(n),print=vault?finish(n):'std';
  const src=print==='fa'&&altSource(d)||art(n);
  const image=Breach.edition(n,print)?Breach.foilArt(Breach.edition(n),!reduced()&&S.settings.animatedArt!==false):'<img draggable="false" src="'+src+'" alt="">';
  if(Breach.edition(n,print))tag='BREACH · '+print.toUpperCase()+' FOIL';
  return '<button data-ac="'+cmd+'" class="acCard '+(print!=='std'?'gloss ':'')+(have?'':'missing')+'" style="--metal:var(--r'+d.r+')" aria-label="'+esc(d.name)+'">'+image+(vault?Resonance.frame(n,equipped(n)):'')+'<span class="acCost">'+d.cost+'</span><b>'+esc(d.name)+'</b><small>'+(tag||(have?kind[d.t]+(d.t==='C'?' · '+d.atk+' / '+d.hp:''):'Locked'))+'</small></button>'
 }
 let page=0,filter='Owned',slot=-1,section='binder',touchX;
 const filters=['Owned','All','Legendary','Relics','Full art','Mastered'];
 const filtered=()=>all.filter(d=>[ownedCount(d.n),true,d.r==='L',d.t==='R',altSource(d),data.xp[d.n]>=5][filters.indexOf(filter)]);
 const phone=matchMedia('(max-width:680px) and (orientation:portrait)');
 function vault(dir=0){
  load();section='binder';voice?.pause();
  const cards=filtered(),perPage=phone.matches?4:8,pages=Math.max(1,Math.ceil(cards.length/perPage));
  page=Math.min(pages-1,Math.max(0,page));
  const leaf=(a,side)=>'<div class="acLeaf '+side+'">'+Array.from({length:4},(_,j)=>{
   const d=a[j];
   return d?tile(d.n,'detail:'+d.n,ownedCount(d.n)?(data.xp[d.n]?'✦ '+plays(data.xp[d.n]):RAR_NAME[d.r]+' · ×'+ownedCount(d.n)):'',true):'<div class="emptyPocket">◇</div>'
  }).join('')+'</div>';
  const spread=(p,which)=>leaf(cards.slice(p*perPage+which*4,p*perPage+which*4+4),which?'right':'left');
  view('binder','Collector’s Vault',all.filter(d=>ownedCount(d.n)).length+' / '+all.length+' collected',
   '<div class="filters">'+filters.map((s,i)=>btn('filter:'+i,s,s===filter?'chosen':'')).join('')+'</div>'+
   '<div class="spread">'+spread(page,0)+(perPage===8?spread(page,1):'')+'<div class="spine"></div></div>'+
   '<div class="acFoot">'+btn('prev','‹ Prev','',!page)+'<span>'+(cards.length?'Spread '+(page+1)+' / '+pages:'No cards here yet')+'</span>'+btn('next','Next ›','',page>=pages-1)+'</div>'+
   '<p class="acNote">'+(slot>=0?'Select an owned card to place in showcase slot '+(slot+1)+'.':'Every play brings an owned card closer to its next finish. Open Core Resonance to upgrade.')+'</p>',btn('forge','Core resonance','lit')+btn('show','Showcase'));
  if(!dir||reduced())return;
  if(phone.matches)return find('.acLeaf').animate([{transform:'perspective(800px) rotateY('+dir*68+'deg)',opacity:.2},{transform:'none',opacity:1}],300);
  const holder=find('.spread');
  holder.insertAdjacentHTML('beforeend',spread(page-dir,dir===1?1:0));
  const flip=holder.lastChild;
  flip.inert=true;flip.classList.add('flipping');
  flip.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(-dir*165)+'deg)',filter:'brightness(.35)'}],{duration:430,easing:'ease-in-out'}).onfinish=()=>flip.remove()
 }
 function showcase(){
  slot=-1;section='show';voice?.pause();
  view('showroom','Showcase',data.clears+' draft crowns','<div class="pedestals">'+data.pins.map((n,j)=>'<div><small>0'+(j+1)+'</small>'+(n!=null&&ownedCount(n)?tile(n,'detail:'+n,'',true):'<button data-ac="slot:'+j+'" class="emptyPocket">+ Add card</button>')+btn('slot:'+j,'Choose card')+'</div>').join('')+'</div><div class="filters">'+skin.map((s,j)=>btn('skin:'+j,s,j===data.theme?'chosen':'',j===3&&!data.clears)).join('')+'</div><p class="acNote">'+(data.clears?'Champion finish unlocked.':'Win all three draft battles to unlock the Champion finish.')+'</p>',btn('binder','Binder','lit'))
 }
 function detail(n){
  const d=def(n),have=ownedCount(n),xp=data.xp[n]||0,alt=altSource(d),canAlt=have&&alt&&(ownedCount(n,'fa')||xp>=5),useAlt=finish(n)==='fa',pinned=data.pins.indexOf(n);
  view('displayCase','Card study',d.f+' / '+RAR_NAME[d.r],'<div class="study"><div class="stand">'+tile(n,'turn',useAlt?'Alternate art':equipped(n)?Resonance.title(equipped(n)):RAR_NAME[d.r],true)+'</div><div><small>'+kind[d.t]+' · '+d.cost+' Bandwidth'+(d.t==='C'?' · '+d.atk+' ATK / '+d.hp+' HP':'')+'</small><h3>'+esc(d.name)+'</h3><p>'+esc(d.ab||d.an||'')+'</p>'+(d.t==='R'?'<p><strong>Fracture</strong> · '+SFEngine.fractureText(n)+'</p>':'')+
   (have?'<small>'+have+' owned · '+xp+(xp===1?' play':' plays')+' · '+Resonance.title(equipped(n))+'</small>':'<p>Uncollected</p>')+btn('tune:'+n,'Core resonance','lit')+
   '<div class="filters">'+(have?(slot>=0?btn('pin:'+n,'Place in slot '+(slot+1),'lit'):pinned>=0?btn('unpin:'+pinned,'Remove from showcase'):btn('pin:'+n,'Showcase','lit')):'')+
   (alt&&!Breach.edition(n,finish(n))?btn('alt:'+n,canAlt?(useAlt?'Original art':'Alternate art'):'Full art · Master to unlock','',!canAlt):'')+(d.r==='L'?btn('voice:'+n,'Play voice','',S.settings.mute):'')+'</div></div></div>',
   btn(section==='show'?'show':'back','‹ Back'));
  if(d.r==='L'&&!useAlt&&!Breach.edition(n,finish(n))&&!reduced()&&S.settings.animatedArt!==false)find('.stand button').insertAdjacentHTML('afterbegin','<video src="../art/'+n+'.mp4" autoplay muted loop playsinline></video>')
 }
 function draft(){
  load();const r=data.run;
  if(!r||r.result){
   const result=r?.result;
   view('draftHall','Relic Draft','Survival · Solo',
    '<div class="acIntro"><div><small>'+(result?result+' · '+r.wins+' / 3 wins':'Free entry · Temporary cards')+'</small><h3>'+(result==='Champion'?'The crown is yours.':result?'Run complete':'Build a deck. Survive three duels.')+'</h3><p>Open five packs and keep four cards from each. Take your 20-card deck through three opponents. One loss or draw ends the run.</p><p>'+(result==='Champion'?'Champion finish unlocked in your Collector’s Vault.':'Win all three to unlock the Champion showcase finish.')+' Draft cards disappear after the run. Your collection stays intact.</p>'+btn('start',result?'Draft again':'Begin draft','lit')+'</div><img src="reliquary-rw.webp" alt=""></div>',result==='Champion'?btn('show','Showcase'):'');return
  }
  let toolbar=(r.cards.length?btn('pool','Deck · '+r.cards.length):'')+btn('abort','Retire');
  if(r.step===5){
   view('draftHall','Relic Draft','Route · '+r.wins+' / 3 wins',
    '<div class="route">'+RelicRun.route.map((a,j)=>'<div class="'+(j===r.wins?'current':'')+'" style="--face:url('+art(a[2])+')"><small>0'+(j+1)+' / '+(j<r.wins?'Defeated':j===r.wins?'Next duel':'Locked')+'</small><h3>'+a[1]+'</h3><p>'+a[3]+'</p></div>').join('')+'</div><div class="acFoot">'+btn('fight',r.snapshot?'Resume battle':'Duel '+RelicRun.route[r.wins][1],'lit')+'</div>',toolbar);return
  }
  const group=RelicRun.series[r.step],label='Pack '+(r.step+1)+' / 5';
  if(!r.open){
   view('draftHall',group,label,'<div class="sealed"><button data-ac="open" aria-label="Open '+group+'"><img src="pack-'+['art','rw','ft','art','rw'][r.step]+'.webp" alt=""></button>'+btn('open','Open pack','lit')+'<p>Choose four of six · '+r.cards.length+' / 20 drafted</p></div>',toolbar);return
  }
  view('draftHall',group,label,'<div class="picks">'+r.packs[r.step].map(n=>tile(n,'pick:'+n)).join('')+'</div><div class="pickInfo" aria-live="polite">Choose four cards. Select again to undo.</div><div class="acFoot">'+btn('lock','Lock picks','lit',true)+'</div>',toolbar);
  markPicks()
 }
 function markPicks(n){
  const r=data.run,qty=r.selected.length,b=find('[data-ac=lock]');
  b.disabled=qty!==4;b.textContent='Lock picks · '+qty+' / 4';
  dlg.querySelectorAll('.picks button').forEach(el=>el.setAttribute('aria-pressed',r.selected.includes(+el.dataset.ac.split(':')[1])));
  if(n!=null){const d=def(n);find('.pickInfo').innerHTML=(qty===4&&!r.selected.includes(n)?'Deselect a card to swap. ':'')+'<strong>'+d.name+'</strong> · '+d.f+' · '+esc(d.ab||d.an||kind[d.t])+(d.t==='R'?' <strong>Fracture</strong> · '+SFEngine.fractureText(n):'')}
 }
 function match(){load();const e=RelicRun.game(data.run);saveMatch(e);return e}
 function saveMatch(e){
  if(data.run.result)return;
  RelicRun.update(data.run,e);
  if(data.run.result==='Champion')data.clears++;
  save()
 }
 // The preview has its own inventory and never writes to the Vault.
 let forging,master=false,preview=false,previewData,shown=0,fromStudy=false;
 const source=()=>preview?previewData:data;
 const plays=x=>x+(x===1?' play':' plays');
 const resonance=n=>{load();return Resonance.state(data,n)};
 const equipped=n=>ownedCount(n)?resonance(n).equipped:0;
 function forge(n,trial=false,back=false){
  load();voice?.pause();
  preview=trial;fromStudy=back;master=false;
  if(preview)previewData={xp:{},resonance:{}};
  const candidates=all.filter(d=>ownedCount(d.n)).sort((a,b)=>resonance(b.n).xp-resonance(a.n).xp);
  forging=def(n)?.n??candidates[0]?.n??13;
  chooseCard(forging)
 }
 function chooseCard(n){
  forging=n;
  if(preview&&previewData.xp[n]==null)previewData.xp[n]=500;
  const {level,equipped,mastery}=Resonance.state(source(),n);
  if(Resonance.isMaster(equipped))master=true;
  shown=preview?(previewData.resonance[n]??-5):Math.abs(equipped)===level?equipped:level;
  if(master)shown=Resonance.isMaster(equipped)?equipped:10+Math.max(1,mastery);
  forgeView()
 }
 function forgeView(pulse=false){
  const n=forging,d=def(n),s=Resonance.state(source(),n),r=Math.abs(shown);
  const path=master?Resonance.tiers:Resonance.phases,index=master?r-11:r;
  const [min,title,desc]=path[index],have=preview||ownedCount(n)>0,locked=!have||min>s.xp;
  const next=master?path[s.mastery]?.[0]:s.next;
  const progress=master?Math.max(0,s.mastery-1)*25:s.level*20;
  const solar=shown>0,active=s.equipped===shown;
  const choices=all.slice().sort((a,b)=>Number(!!ownedCount(b.n))-Number(!!ownedCount(a.n))||resonance(b.n).xp-resonance(a.n).xp||a.name.localeCompare(b.name));
  const picker='<select aria-label="Choose a card" id="rsPick">'+choices.map(c=>'<option value="'+c.n+'" '+(c.n===n?'selected':'')+'>'+esc(c.name)+(preview?'':ownedCount(c.n)?' · '+plays(resonance(c.n).xp):' · Unowned')+'</option>').join('')+'</select>';
  const track=path.map(([goal,name],i)=>'<button data-ac="phase:'+(master?i+11:i)+'" aria-pressed="'+(index===i)+'" class="'+(goal<=s.xp&&have?'earned':'')+'" aria-label="'+name+', '+plays(goal)+(s.xp<goal||!have?', locked':'')+'"><i></i><b>'+goal+'</b></button>').join('');
  const grade=preview?'Preview only · No saves':!have?'Unowned':plays(s.xp);
  const action=locked?have?(min-s.xp)+' more '+(min-s.xp===1?'play':'plays')+' needed':'Collect this card first':active?(preview?'Preview applied':'Equipped'):preview?'Try this finish':master?'Equip mastery':r>Math.abs(s.equipped)?'Upgrade card':'Equip finish';
  const artPath=!preview&&Breach.edition(n,finish(n))?'../'+Breach.poster(Breach.edition(n)):!preview&&finish(n)==='fa'&&altSource(d)||art(n);
  const panel='<div class="rsBench '+(shown<0?'isMoon':r>=3?'isSun':'')+(pulse?' rsForged':'')+'">'+
   '<div class="rsAltar"><div class="rsDial"></div><div class="rsRays"></div><div class="rsHero acCard" style="--metal:var(--aura)"><img src="'+artPath+'" alt="'+esc(d.name)+'">'+Resonance.frame(n,shown)+'<b>'+esc(d.name)+'</b><small>'+esc(d.f)+' &nbsp; / &nbsp; '+kind[d.t]+'</small></div></div>'+
   '<section class="rsControls"><div class="rsMeta"><small>'+grade+'</small><span>'+(preview?'All finishes open':next!=null?'Next at '+next+' plays':master?'Max mastery':'Max resonance')+'</span></div>'+picker+
   '<div class="rsTrack'+(master?' isMaster':'')+'" role="group" aria-label="Preview by play count" style="--progress:'+(have?progress:0)+'%">'+track+'</div>'+
   '<div class="rsStatus" aria-live="polite"><small>'+(master?'Mastery 0'+(index+1):'Phase 0'+r)+(locked?' &nbsp; / &nbsp; Locked preview':active?' &nbsp; / &nbsp; Equipped':' &nbsp; / &nbsp; Available')+'</small><h3>'+title+'</h3><p>'+desc+'</p></div>'+
   (!master&&r>=3?'<div class="rsTone">'+btn('solar','☀ &nbsp; Solar',solar?'chosen':'')+btn('lunar','☾ &nbsp; Lunar',!solar?'chosen':'')+'</div>':'')+
   (master&&!preview&&have?'<div class="rsRecord">'+(s.mastery?path[s.mastery-1][1]:'Unranked')+(d.t==='C'?' &nbsp; · &nbsp; '+s.attacks+' attacks &nbsp; · &nbsp; '+s.kos+' KOs':'')+'</div>':'')+
   '<button class="rsApply" data-ac="attune" '+(locked||active?'disabled':'')+'>'+action+'</button>'+
   '<div class="rsHelp">'+(preview?'Try any card here. Your collection and play counts stay unchanged.':'Play owned cards in Quick Battle, campaign, trials, Gauntlet or Free Play. All copies share progress. Upgrades are cosmetic.')+'</div></section></div>';
  view('forge',master?'Card mastery':'Core resonance',preview?'Simulation':'Collector’s Vault',panel,
   btn('track',master?'Resonance':'Mastery','lit')+btn(preview?'real':fromStudy?'study':'binder',preview?'My cards':fromStudy?'‹ Card study':'‹ Vault'));
  const hero=find('.rsHero');
  hero.style.setProperty('--nameSize',Math.min(10,146/d.name.length)+'cqw');
  if(pulse){
   playClip(shown<0?'resonance-lunar':'resonance-solar');
   if(S.settings.haptics)navigator.vibrate?.([20,35,45]);
  }
 }
 function attune(){
  if(!preview&&!ownedCount(forging))return;
  if(!Resonance.equip(source(),forging,shown))return;
  if(!preview){
   save();
   if(currentScreen==='profile')renderProfile();
   if(currentScreen==='collection')renderCollection();
  }
  forgeView(true)
 }
 dlg.addEventListener('change',e=>{
  if(e.target.id==='rsPick'&&def(+e.target.value))chooseCard(+e.target.value)
 });
 function playClip(name){
  voice?.pause();if(S.settings.mute)return;
  voice=new Audio('../audio/'+name+'.mp3');voice.volume=S.settings.sfx/100;voice.play().catch(()=>{})
 }
 dlg.addEventListener('click',e=>{
  const action=e.target.closest('[data-ac]')?.dataset.ac;if(!action)return;
  const [op,id]=action.split(':'),n=+id,r=data.run;
  switch(op){
   case 'close':return close();
   case 'forge':return forge();
   case 'real':return forge(ownedCount(forging)?forging:undefined);
   case 'tune':return forge(n,false,true);
   case 'study':return detail(forging);
   case 'track':{
    master=!master;
    const s=Resonance.state(source(),forging);
    shown=master?(Resonance.isMaster(s.equipped)?s.equipped:10+Math.max(1,s.mastery)):
     Resonance.isMaster(s.equipped)?s.level:s.equipped;
    return forgeView()
   }
   case 'phase':shown=!master&&n>=3&&shown<0?-n:n;return forgeView();
   case 'solar':if(master)return;shown=Math.abs(shown);return forgeView();
   case 'lunar':if(master)return;shown=-Math.abs(shown);return forgeView();
   case 'attune':return attune();
   case 'prev':case 'next':{const d=op==='prev'?-1:1;page+=d;sfx('draw');return vault(d)}
   case 'filter':filter=filters[n];page=0;return vault();
   case 'back':return vault();
   case 'binder':slot=-1;return vault();
   case 'show':return showcase();
   case 'skin':data.theme=n;save();return showcase();
   case 'slot':slot=n;filter='Owned';page=0;return vault();
   case 'detail':return detail(n);
   case 'turn':find('.stand').classList.toggle('reverse');sfx('flip');return;
   case 'voice':return playClip(def(n).voiceClip||'summon-'+n);
   case 'alt':data.alt[n]=finish(n)!=='fa';save();return detail(n);
   case 'unpin':data.pins[n]=null;save();return showcase();
   case 'pin':{
    const j=slot>=0?slot:data.pins.indexOf(null);
    if(j<0){find('.study .filters').innerHTML=data.pins.map((v,k)=>btn('replace:'+k+','+n,'Replace '+def(v).name)).join('');return}
    data.pins=data.pins.map((v,k)=>j===k?n:v===n?null:v);save();return showcase()
   }
   case 'replace':{const [k,v]=id.split(',').map(Number);data.pins[k]=v;save();return showcase()}
   case 'start':data.run=RelicRun.start();save();sfx('rift');return draft();
   case 'open':{
    if(r.open)return;
    const pack=find('.sealed img');
    r.open=true;save();playClip('foil-rip');
    if(reduced())return draft();
    pack.parentElement.append(pack.cloneNode());
    pack.parentElement.classList.add('tearing');
    for(const b of dlg.querySelectorAll('button'))b.disabled=true;
    setTimeout(()=>{if(dlg.open&&pack.isConnected)draft()},610);return
   }
   case 'pick':{
    const index=r.selected.indexOf(n);
    if(index>=0)r.selected.splice(index,1);else if(r.selected.length<4)r.selected.push(n);
    save();return markPicks(n)
   }
   case 'lock':if(RelicRun.lock(r)){save();sfx('confirm');draft()}return;
   case 'fight':close();return openEclipse('draft');
   case 'abort':return view('draftHall','Retire run?','Relic Draft','<div class="sealed"><p>All temporary cards and progress in this run will be lost.</p>'+btn('draft','Keep playing','lit')+btn('retire','Retire run')+'</div>');
   case 'retire':delete data.run;save();return draft();
   case 'draft':return draft();
   case 'pool':return view('draftHall','Your deck',r.cards.length+' / 20 cards','<div class="pool">'+r.cards.map(v=>'<div><img src="'+art(v)+'" alt=""><div><b>'+def(v).name+' · '+def(v).cost+'</b><p>'+esc(def(v).ab||def(v).an||kind[def(v).t])+'</p></div></div>').join('')+'</div>',btn('draft','‹ Back','lit'))
  }
 });
 dlg.onpointermove=e=>{
  if(reduced()||e.pointerType==='touch')return;
  const card=e.target.closest('.acCard');if(!card)return;
  const box=card.getBoundingClientRect(),x=(e.clientX-box.x)/box.width,y=(e.clientY-box.y)/box.height;
  card.style.setProperty('--ax',(x-.5)*22+'deg');card.style.setProperty('--ay',(.5-y)*21+'deg');card.style.setProperty('--spot',x*100+'% '+y*100+'%')
 };
 dlg.ontouchstart=e=>{touchX=e.target.closest('.spread')?e.touches[0].clientX:null};
 dlg.ontouchend=e=>{if(touchX!=null){const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>64)find('[data-ac='+(dx>0?'prev':'next')+']')?.click();touchX=null}};
 phone.addEventListener('change',e=>{if(dlg.open&&dlg.classList.contains('binder')){page=e.matches?page*2:Math.floor(page/2);vault()}});
 $('#m-draft').onclick=draft;
 $('#m-vault').onclick=()=>{slot=-1;$('#m-vault').classList.remove('resonance-ready');vault()};
 $('#open-resonance').onclick=()=>forge();
 return {draft,finish,forge,equipped,resonance,
  backup(){load();return {...Resonance.backup(data,all),pins:data.pins,theme:data.theme,clears:data.clears,run:data.run}},
  prepareRestore(raw,profile){
   load();
   // Legacy exports did not contain the Showcase or Draft. Preserve those local fields.
   const extra=raw?.pins!==undefined?raw:data;
   const clears=extra.clears;
   if(!Number.isSafeInteger(clears)||clears<0||!Array.isArray(extra.pins)||extra.pins.length!==3||
     !Number.isInteger(extra.theme)||!skin[extra.theme]||(extra.theme===3&&!clears))throw Error('Invalid Showcase.');
   const pins=extra.pins.map(n=>Number.isInteger(n)&&all.some(d=>d.n===n)&&PROFILE.count(profile,n)?n:null);
   return {...Resonance.backup(raw||data,all),pins,clears,theme:extra.theme,run:RelicRun.restore(extra.run)}
  },
  install(next){persist(key(),next);data=next;storeKey=key();unreadable=false},
  stage(){load();return (data.run?.wins||0)+1},match,saveMatch,
  strike(n,event){
   load();
   if(def(n)&&ownedCount(n)&&Resonance.strike(data,n,event))save()
  },
  play(n){
  load();if(def(n)&&ownedCount(n)){
   const progress=Resonance.play(data,n);save();
   if(progress.unlocked)$('#m-vault').classList.add('resonance-ready');
   return progress
  }
 }}
})();

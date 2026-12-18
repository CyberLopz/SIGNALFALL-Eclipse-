/* Shared by the lobby and the battle frame. All images are from this build. */
globalThis.EclipseLearn=(()=>{
 const base=new URL('.',document.currentScript.src);
 const art=n=>new URL('../art/'+n+'.webp',base).href;
 const image=f=>new URL(f,base).href;
 const colors=['#75f7ff','#5ee9ff','#ff68ad','#6daaff','#ffd383','#dd9bff','#ffcc79','#b99fff'];
 const artIDs=[13,14,37,61,85,135,120,134];
 const missions=[
  ['First contact','Learn the basics','Deploy Sentipup, unleash Aegis Prime’s Overclock and land the final blow on the enemy Core.',['Deploy','Ready','Attack','Overclock','Core']],
  ['Hold the line','Firewall','Protect your entire field with one Protocol. Watch the shield take the hit while Corruption slips through.',['Shield','Defend']],
  ['Break their rhythm','Glitch','Stack Corruption to shut down a threat, then use Zero-Day to punch through Armor.',['Corrupt','Exploit']],
  ['Build the pressure','Deep Packet','Charge Gulper to maximum Depth and turn a 10 damage attack into a knockout.',['Charge','Release']],
  ['Find the harmony','Gilded Choir','Deploy a second voice before you attack. A single ally can make the difference between a hit and a knockout.',['Summon','Resonate']],
  ['Refuse deletion','The Rewritten','Turn a hit into permanent attack power. Let No Entry take the blow and strike back.',['Survive','Retaliate']],
  ['Core Fracture','Relic tactics','Equip Golden Kernel, then sacrifice its discount for the resources you need right now.',['Equip','Shatter']],
  ['Tactical trials','Four puzzles','Find your own solution. Each puzzle has three levels of hints. Solve it unaided to record a clean clear.',['Breach','Survive','Disable','Sequence']]
 ];
 const topics=['Break the Core','Read a card','Play a turn','Five factions','Relics & Fracture','Packs & decks','Game modes','Keywords'];
 const topicArt=[13,13,1,37,120,14,135,86];
 const factions=[
  ['Firewall','Hold the line','Use Taunt to direct attacks, Armor to reduce them and shields to keep your defenders alive.','Primwall combines Taunt with Armor. Protect a fragile ally behind it.'],
  ['Glitch','Disrupt the enemy','At 3 Corruption a creature must spend its action clearing the counters before it can attack again.','Play Spoof on a target with 2 Corruption. Save Zero-Day for a corrupted enemy.'],
  ['Deep Packet','Store power','Gain 1 Depth at the start of your turn, up to 3. Each adds 5 damage to the next normal attack.','Gulper starts with 1 Depth. Crush Depth adds 2 more, taking its attack from 10 to 25.'],
  ['Gilded Choir','Build a chorus','Each other Choir ally adds 5 to a normal attack. Even an ally that just arrived counts.','Deploy your third voice before either of your ready creatures attacks. Both strikes get the bonus.'],
  ['The Rewritten','Survive deletion','Some creatures return after a knockout. Others grow stronger each time they survive damage.','No Entry draws attacks with Taunt and gains 5 attack each time it survives damage.']
 ];
 const glossary={
  'Armor':'Reduces each hit by 5 damage. A 20 damage hit lands for 15.',
  'Bandwidth (BW)':'Pays for cards. Your base supply resets to your turn number, up to 5.',
  'Core':'Your life total. In a standard match you start at 30 HP. At zero you lose.',
  'Core Fracture':'Sacrifice an installed relic for an immediate effect. Each pilot can do this once per Eclipse battle.',
  'Corruption':'At 3 or more counters, use Glitch out to spend a creature action clearing them before attacking again.',
  'Creature':'Occupies one of three slots. Most creatures must wait until your next turn to act.',
  'Depth':'Each stack adds 5 damage to the next normal attack. That attack spends all stacks. Maximum 3.',
  'Fatigue':'When your deck is empty, a failed draw costs 1 Core HP, then 2, then 3 and so on.',
  'Mulligan':'Before play begins, select opening cards to exchange once or keep the whole hand.',
  'Overclock':'Spend Signal instead of making a normal attack. You can use it on later turns if you can pay again. Fixed damage ignores attack bonuses.',
  'Overrun':'When a normal attack destroys a defender, excess damage hits the enemy Core.',
  'Protocol':'A single-use program. Some resolve immediately, others need a target.',
  'Quarantine':'Stops a creature from acting for its next turn, then expires.',
  'Relic':'A persistent effect on your side of the board. You cannot equip another copy of the same relic while it is active.',
  'Resonance':'Gain 5 normal attack damage per other Choir ally. Pipe Organ Core adds 5 more while another voice stands.',
  'Second Wind':'The second player receives 2 extra Bandwidth on their first turn.',
  'Shield':'Takes damage before HP. Some on-hit effects can still get through.',
  'Signal':'Earn it through card effects. Save it between turns and spend it on Overclocks.',
  'System':'Neutral cards that can support any faction.',
  'Taunt':'Target a Taunt creature before other defenders with a single-target attack. Area damage still hits the whole row.'
 };
 const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
 const paths=['M3 12h18M12 3v18M5 5l14 14M5 19 19 5','M6 3h12v18H6zM9 7h6M9 16h6','M3 12a9 9 0 1 0 3-7L3 8m0-6v6h6M12 6v6l4 2','M12 2 3 8l3 11h12l3-11zm0 0v13M3 8l9 7 9-7','M12 2 3 11l9 11 9-11zM12 2 9 10l6 3-3 9','M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 5 9-5M12 11v11','M4 4l16 16M4 20 20 4M4 4l1 5 4-4zM20 4l-5 1 4 4z','M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0'];
 const svg=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
 const pad=i=>String(i).padStart(2,'0');
 const btn=(cmd,txt,cls='',attr='')=>'<button type="button" class="'+cls+'" data-learn="'+cmd+'" '+attr+'>'+txt+'</button>';
 function open(mode,options={}){
  const ac=options.start?SFAcademy:null, progress=ac?.read(),saved=ac?.restore()?.state.academy;
  const dialog=document.createElement('dialog');
  dialog.className='school';dialog.setAttribute('aria-label','SignalFall Eclipse training and rules');
  const previous=document.activeElement;
  document.body.append(dialog);
  const find=s=>dialog.querySelector(s);
  let lesson=ac?ac.chapters.findIndex(c=>c.id===(options.id||saved?.id)):0;
  if(lesson<0)lesson=Math.max(0,ac.chapters.findIndex(c=>!progress.completed.includes(c.id)));
  let topic=0,sub=0,phase=0;
  function close(){
   dialog.close();dialog.remove();options.close?.();
   previous?.focus({preventScroll:true})
  }
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onpointerdown=e=>e.stopPropagation();
  function draw(){
   const academy=mode==='academy',idx=academy?lesson:topic;
   const nav=academy?missions.map((m,i)=>{
    const c=ac.chapters[i],done=progress.completed.includes(c.id);
    return btn('select:'+i,'<img src="'+art(artIDs[i])+'" alt=""><span><small>'+pad(i+1)+' &nbsp; '+m[1]+'</small><b>'+m[0]+'</b></span><em>'+(done?'✓':c.id===saved?.id?'▶':'')+'</em>','sc-item','aria-pressed="'+(idx===i)+'"'+(done?' aria-description="Completed"':''))
   }):topics.map((t,i)=>btn('select:'+i,svg(i)+'<b>'+t+'</b>','sc-item','aria-pressed="'+(idx===i)+'"'));
   dialog.innerHTML='<div class="sc-top"><div class="sc-brand"><img src="'+image('../icons/eclipse-180.png')+'" alt="">SIGNAL<span>FALL</span></div><div class="sc-tabs">'+
    (ac?btn('academy','Training Academy','','aria-pressed="'+academy+'"'):'')+btn('guide','How to Play','','aria-pressed="'+!academy+'"')+'</div>'+
    btn('close','<span>'+(ac?'Home':'Battle')+'</span> ×','sc-close','aria-label="'+(ac?'Back to menu':'Back to battle')+'"')+'</div>'+
    '<div class="sc-layout"><div class="sc-side"><div class="sc-heading"><span>'+(academy?'Lesson progress':'Field manual')+'</span><b>'+(academy?progress.completed.length:pad(topic+1))+' / 8</b></div><div class="sc-rail">'+nav.join('')+'</div>'+
    (ac?btn(academy?'match':'academy',academy?'Full training match':'Start training', 'sc-extra'):'')+'</div><section class="sc-stage"></section></div>';
   content();
   const active=find('.sc-item[aria-pressed=true]'),rail=find('.sc-rail');
   if(rail.scrollWidth>rail.clientWidth)rail.scrollLeft=active.offsetLeft-rail.offsetLeft-(rail.clientWidth-active.offsetWidth)/2;
   else if(rail.scrollHeight>rail.clientHeight)rail.scrollTop=active.offsetTop-rail.offsetTop-rail.clientHeight/3
  }
  function content(){
   const stage=find('.sc-stage'),academy=mode==='academy',idx=academy?lesson:topic;
   const hero=academy?artIDs[idx]:topic===3?artIDs[sub+1]:topicArt[idx];
   const cover=academy?idx===0:topic===0;
   stage.style.setProperty('--tint',colors[academy?idx:idx===3?sub+1:0]);
   stage.style.setProperty('--scene','url("'+(cover?image('key.webp'):art(hero))+'")');
   stage.className='sc-stage '+(cover?'sc-wide ':'')+(academy?'sc-mission':'sc-page sc-p'+topic);
   stage.innerHTML='<div class="sc-scene"></div>'+(academy?brief():page())+
    (!academy?'<div class="sc-bottom">'+btn('prev','‹ &nbsp; Previous','',''+(topic===0?'disabled':''))+'<span>'+pad(topic+1)+' &nbsp; / &nbsp; 08</span>'+btn('next',topic===7?'Back to start':topics[topic+1]+' &nbsp; ›')+'</div>':'');
   stage.scrollTop=0;
   if(!academy&&topic===7){
    const input=find('.sc-search');
    const filter=()=>{
     const q=input.value.trim().toLowerCase();
     const entries=Object.entries(glossary).filter(([name,desc])=>(name+' '+desc).toLowerCase().includes(q));
     find('.sc-terms').innerHTML=entries.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')||'<p>No matching terms. Try “shield” or “Signal”.</p>'
    };input.oninput=filter;filter()
   }
  }
  function brief(){
   const [title,type,copy,steps]=missions[lesson],c=ac.chapters[lesson],resume=saved?.id===c.id,done=progress.completed.includes(c.id);
   const clean=c.kind==='trial'?Object.values(progress.trials).filter(t=>t.hints===0).length:0;
   return '<div class="sc-caption"><span class="sc-badge">'+(done?'Completed':resume?'In progress':'Lesson '+pad(lesson+1))+'</span><span>'+(c.kind==='trial'?clean+' / 4 clean clears':steps.length+' exercises')+'</span></div>'+
    '<div class="sc-brief"><div class="sc-eyebrow">'+type+'</div><h1>'+title+'</h1><p>'+copy+'</p>'+
    '<ol class="sc-route">'+steps.map((name,i)=>'<li class="'+(resume&&i===saved.step?'now':'')+'">'+(done||resume&&(i<saved.step||i===saved.step&&saved.passed)?'✓ ':pad(i+1)+' ')+name+'</li>').join('')+'</ol>'+
    '<div class="sc-actions">'+btn(resume?'resume':'start',(resume?'Resume':done?'Replay':c.kind==='trial'?'Begin trials':'Begin lesson')+arrow,'sc-go')+(resume?btn('start','Restart','sc-ghost'):'')+btn('related','View rules','sc-ghost')+'</div></div>'
  }
  function choices(names){
   return '<div class="sc-choices">'+names.map((n,i)=>btn('sub:'+i,n,'','aria-pressed="'+(sub===i)+'"')).join('')+'</div>'
  }
  const tip=(k,v)=>'<div class="sc-tip"><strong>'+k+'</strong><p>'+v+'</p></div>';
  function page(){
   let title=topics[topic],body='',kick='Field manual &nbsp; / &nbsp; '+pad(topic+1);
   switch(topic){
   case 0:
    title='Break the Core';
    body='<p>Each Core starts with <b>30 HP</b>. Clear the defenders, then hit the exposed Core. The first Core to reach zero falls.</p>'+
     '<div class="sc-demo" data-phase="'+phase+'"><div class="sc-duel"><img src="'+art(1)+'" alt="Sentipup"><span>15 ATK</span>'+arrow+(phase===0?'<img src="'+art(28)+'" alt="Glitch Bat"><span>15 HP</span>':'')+'<i></i><strong>CORE<br>'+(phase===2?'0':'15')+' HP</strong></div>'+
     '<p role="status">'+['You have two ready Sentipups. Clear the last defender first.','The path is clear. Your second Sentipup can finish it.','Victory. The second strike took the Core to zero.'][phase]+'</p>'+
     btn('demo',['Attack defender','Strike Core','Replay example'][phase]+arrow,'sc-go')+'</div>';break;
   case 1:{
    const d=SF_CARDS.find(v=>v.n===[13,19,120][sub]);
    body=choices(['Creature','Protocol','Relic'])+'<div class="sc-anatomy"><div class="sc-print"><img src="'+art(d.n)+'" alt="'+d.name+'"><i>'+d.cost+'</i><strong>'+d.name+'</strong><span>'+(sub?['','PROTOCOL','RELIC'][sub]:d.atk+' ATK &nbsp; / &nbsp; '+d.hp+' HP')+'</span></div><div>'+
     tip(d.cost+' BW &nbsp; · &nbsp; '+d.f+' &nbsp; · &nbsp; '+({L:'Legendary',R:'Rare',C:'Common',U:'Uncommon'})[d.r],['Pay the number at the top to deploy. Attack is the damage you deal. HP is how much you can take.','Play once for an immediate effect. The card leaves your hand without taking a creature slot.','Play once for a persistent effect that stays beside your Core.'][sub])+
     tip(sub?'Effect':d.an,d.ab)+(d.oc?tip('Overclock',d.oc.t):'')+'</div></div>';break}
   case 2:
    body=choices(['Opening','Deploy','Attack','End turn'])+[
     tip('Roll for initiative','In a standard match, the dice decide who starts. Exchange unwanted opening cards once or keep the hand. Going second grants 2 extra Bandwidth on your first turn.')+tip('Draw & refill','Your Bandwidth resets to your turn number, up to 5. Each failed draw from an empty deck deals growing fatigue damage.'),
     tip('Spend Bandwidth','Drag a creature into one of three open slots, or tap the card and choose Deploy. A new creature usually waits until your next turn to attack.')+tip('Set up a combo','Play Protocols for immediate effects and install Relics for ongoing bonuses. Some cards also generate Signal.'),
     tip('Aim a strike','Tap a ready creature to preview damage. Tap the target to strike, or drag directly onto it. Hit Taunt defenders first. An empty field exposes the Core.')+tip('Spend Signal','Choose Overclock before selecting your target. It replaces the normal attack. You can use it on later turns if you have enough Signal.'),
     tip('Pass control','Check each ready creature before ending your turn. Unused base Bandwidth does not carry over. Your Signal does.')+tip('Round limit','If both Cores survive all 40 rounds, the battle ends in a draw.')
    ][sub]+btn('cycle',sub===3?'Review opening':'Next phase '+arrow,'sc-go');break;
   case 3:{
    const f=factions[sub];body=choices(factions.map(f=>f[0]))+tip(f[1],f[2])+tip('Try this',f[3]);break}
   case 4:body=tip('Keep the passive or spend it','Tap your portrait to see active relics. Once per local Eclipse match, choose Fracture on your turn. Read the cost and choose Shatter to give up the relic’s passive effect permanently.')+
    choices(['Golden Kernel','Pressure Valve','Black Index'])+tip('Passive',SF_CARDS.find(c=>c.n===[120,129,139][sub]).ab)+tip('Fracture',SFEngine.fractureText([120,129,139][sub]));break;
   case 5:body='<div class="sc-packs">'+['pack-art','pack-ft','pack-rw'].map((n,i)=>'<div><img src="'+image(n+'.webp')+'" alt=""><b>'+[SF_ECON.packCost,SF_ECON.ftPackCost,SF_ECON.rwPackCost][i]+' credits</b></div>').join('')+'</div>'+
    tip('From the vault','Pick one sealed pack from the relic box. Tear it open and reveal six cards individually. Cover art never changes the odds. Extra copies beyond two convert to crafting shards.')+
    tip('Build a legal deck','Use exactly 20 cards. Bring at most two of each card across all prints and two Legendary cards in total. A Secret Rare counts toward the Legendary limit.');break;
   case 6:body=choices(['Practice','Campaign','Challenges','Friends'])+[
    tip('Training Academy','Play guided exercises, solve tactical trials or try a full training match.')+tip('Quick Battle & Free Play','Quick Battle uses a starter or a saved deck. Free Play offers an unrestricted Deck Lab and a separate save.'),
    tip('Network Recovery','Fight through three sectors, choose upgrades and take down the Collapsed Root. Lose three lives and the run ends.')+tip('Recovery+','Clear Recovery to unlock a longer climb. The boss returns every fourth depth. From depth five, sectors stack two rules.'),
    tip('Faction Trials','Beat a faction pilot to earn their starter deck.')+tip('Relic Draft','Build a temporary deck from your picks and take it through three matches.')+tip('Eclipse Gauntlet','Lock in a single deck for four encounters.'),
    tip('Friend matches','Open Progress & Account and choose Friend matches & trading. Both players need a connection. Keep the game open while playing.')+tip('Local progress','Your profile is stored on this device. Use Account & sync for backup options. Free Play uses a separate save.')
   ][sub];break;
   case 7:body='<input class="sc-search" type="search" aria-label="Search keywords" placeholder="Search keywords or effects…" autocomplete="off"><dl class="sc-terms"></dl>';break
   }
   const practice=[0,0,0,sub+1,6][topic];
   return '<div class="sc-content"><div class="sc-eyebrow">'+kick+'</div><h1>'+title+'</h1>'+body+(ac&&practice!==undefined?btn('practice:'+practice,'Practice this lesson '+arrow,'sc-link'):'')+'</div>'
  }
  dialog.onclick=e=>{
   e.stopPropagation();
   const b=e.target.closest('[data-learn]');if(!b)return;
   options.sound?.();
   const [cmd,arg]=b.dataset.learn.split(':'),n=Number(arg);
   const redraw=()=>{draw();find('.sc-item[aria-pressed=true]').focus({preventScroll:true})};
   if(cmd==='close')return close();
   if(cmd==='match'){close();return options.match()}
   if(cmd==='resume'||cmd==='start'){close();return options.start(ac.chapters[lesson].id,0,cmd==='resume')}
   if(cmd==='demo'){phase=(phase+1)%3;content();find('[data-learn=demo]').focus({preventScroll:true});return}
   if(cmd==='sub'||cmd==='cycle'){sub=cmd==='sub'?n:(sub+1)%4;content();find('[data-learn="'+(cmd==='sub'?'sub:'+sub:'cycle')+'"]').focus({preventScroll:true});return}
   sub=phase=0;
   if(cmd==='practice'){mode='academy';lesson=n}
   if(cmd==='related'){mode='guide';topic=[2,3,3,3,3,3,4,0][lesson];if(topic===3)sub=lesson-1}
   if(cmd==='select'){if(mode==='guide')topic=n;else lesson=n}
   if(cmd==='next'||cmd==='prev')topic=(topic+(cmd==='next'?1:7))%8;
   if(cmd==='academy'||cmd==='guide')mode=cmd;
   redraw()
  };
  dialog.showModal();draw();find('.sc-tabs [aria-pressed=true]').focus({preventScroll:true});
 }
 return {open}
})();

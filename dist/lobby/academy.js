/* Deterministic, device-local practice. Uses the real rules; never grants inventory. */
(function(root) {
  'use strict';
  const KEY='signalfall_academy_v1';
  const unit=(n,extra={})=>({n,...extra});
  const chapters=[
    {id:'basics',faction:'SYSTEM',name:'First contact',tag:'START HERE',summary:'Deploy, ready, strike, Overclock.',steps:[
      {title:'Deploy your first creature',prompt:'Drag SENTIPUP onto your field.',why:'Bandwidth pays for cards. SENTIPUP costs 1 BW and generates 1 Signal when deployed. New creatures wait until your next turn to act.',hand:[1],own:[],enemy:[unit(28)],bw:1,action:{type:'play',handIndex:0},goal:b=>b.sides[0].field.some(c=>c.n===1)&&b.sides[0].signal===1,success:'Deployed. You spent 1 BW and gained 1 Signal.'},
      {title:'Ready your creature',prompt:'End your turn to ready SENTIPUP.',why:'A newly deployed creature cannot attack immediately. This practice opponent passes, so you can see your creature become ready on your next turn.',own:[unit(1,{sick:true})],enemy:[unit(28)],action:{type:'end'},goal:b=>!b.sides[0].field[0].sick&&b.active===0,success:'Ready. Bandwidth refilled and your creature can act.'},
      {title:'Clear a defender',prompt:'Select SENTIPUP, tap Attack in the command bar at the bottom, then tap the enemy — or drag SENTIPUP straight onto the enemy to attack with no confirm.',why:'Defenders protect their Core. SENTIPUP deals 15 damage; this damaged enemy has 15 HP. Your commands for a selected creature always appear in the command bar at the bottom of the screen — tap Attack there to preview the result before committing.',own:[unit(1)],enemy:[unit(28,{hp:15})],action:{type:'attack',uid:901,targetUid:911,overclock:false},goal:b=>b.sides[1].field.length===0,success:'Defender cleared. Its Core is now exposed.'},
      {title:'Unleash Overclock',prompt:'Select AEGIS PRIME, tap Overclock in the command bar at the bottom, then tap the enemy.',why:'Overclock replaces the normal attack. AEGIS PRIME spends 3 Signal to deal 70 damage and gains 2 Corruption. Each creature can Overclock once per deployment.',own:[unit(13)],enemy:[unit(28)],signal:3,action:{type:'attack',uid:901,targetUid:911,overclock:true},goal:b=>b.sides[0].field[0].usedOc&&b.sides[0].signal===0,success:'Overclock complete. Powerful effects have resource costs.'}
    ]},
    {id:'firewall',faction:'FIREWALL',name:'Hold the line',tag:'SHIELDS',summary:'Protect your board before a hit.',steps:[
      {title:'Raise a shield',prompt:'Drag FIREWALL SURGE onto your field.',why:'Shields absorb incoming damage before HP. FIREWALL SURGE gives every friendly creature a 20 shield for 1 BW.',hand:[19],own:[unit(1),unit(4)],enemy:[unit(25)],action:{type:'play',handIndex:0},goal:b=>b.sides[0].field.every(c=>c.shield===20),success:'Both creatures gained 20 shield.'},
      {title:'Weather the attack',prompt:'End turn and watch the shield absorb the hit.',why:'The opposing STATIC WISP deals 20 damage. Your 20 shield absorbs it, preserving all 50 HP. Its on-hit Corruption still applies.',own:[unit(1,{shield:20})],enemy:[unit(25)],counterattack:true,action:{type:'end'},goal:b=>b.sides[0].field[0]?.hp===50&&b.sides[0].field[0]?.shield===0,success:'50 HP preserved. Shield absorbed the entire hit.'}
    ]},
    {id:'glitch',faction:'GLITCH',name:'Break their rhythm',tag:'CORRUPTION',summary:'Disable an enemy, then exploit the opening.',steps:[
      {title:'Reach three Corruption',prompt:'Drag SPOOF onto the highlighted enemy.',why:'This enemy already has 2 Corruption. SPOOF adds 1. At 3, it must spend its creature action on Glitch out to clear Corruption before it can attack again.',hand:[40],own:[unit(36)],enemy:[unit(4,{corr:2})],action:{type:'play',handIndex:0,targetUid:911},goal:b=>b.sides[1].field[0].corr===3,success:'Three Corruption. The enemy must lose an action to cleanse.'},
      {title:'Exploit Corruption',prompt:'Select ZERO-DAY → Attack (command bar below) → the corrupted enemy.',why:'ZERO-DAY deals 35 instead of 25 against a Corrupted target. LATTICE STAG reduces damage by 5 with Armor, leaving exactly 30 damage for a KO.',own:[unit(36)],enemy:[unit(4,{corr:1,hp:30})],action:{type:'attack',uid:901,targetUid:911,overclock:false},goal:b=>b.sides[1].field.length===0,success:'Corruption enabled a KO through Armor.'}
    ]},
    {id:'deep',faction:'DEEP',name:'Build the pressure',tag:'DEPTH',summary:'Charge Depth, then spend it for a decisive strike.',steps:[
      {title:'Charge to maximum Depth',prompt:'Drag CRUSH DEPTH onto GULPER.',why:'Deep creatures gain Depth over time, up to 3. GULPER starts with 1 here; CRUSH DEPTH adds 2. Each Depth adds 5 to a normal attack.',hand:[64],own:[unit(52,{depth:1})],enemy:[unit(28)],action:{type:'play',handIndex:0,targetUid:901},goal:b=>b.sides[0].field[0].depth===3,success:'Three Depth charged: +15 normal attack damage.'},
      {title:'Release the pressure',prompt:'Select GULPER → Attack (command bar below) → the enemy.',why:'GULPER deals 10 base damage + 15 from three Depth. A normal attack consumes the Depth. Fixed-damage Overclocks use their printed damage instead.',own:[unit(52,{depth:3})],enemy:[unit(28,{hp:25})],action:{type:'attack',uid:901,targetUid:911,overclock:false},goal:b=>b.sides[1].field.length===0&&b.sides[0].field[0].depth===0,success:'25 damage. All three Depth were spent.'}
    ]},
    {id:'choir',faction:'CHOIR',name:'Find the harmony',tag:'RESONANCE',summary:'Build a Choir board to strengthen normal attacks.',steps:[
      {title:'Bring another voice',prompt:'Drag SERAPH DRONE onto your field.',why:'A Choir creature gains +5 normal attack damage for each other Choir ally, normally up to +10. Your newly summoned ally contributes even before it can act.',hand:[73],own:[unit(74)],enemy:[unit(28)],action:{type:'play',handIndex:0},goal:b=>b.sides[0].field.length===2,success:'Two Choir creatures: each gains +5 Resonance damage.'},
      {title:'Strike in harmony',prompt:'Select SERAPH DRONE → Attack (command bar below) → the enemy.',why:'SERAPH DRONE has 15 base attack. HYMN WEAVER adds +5 through Resonance — exactly enough to defeat this 20 HP enemy. Keep allies alive to preserve the bonus.',own:[unit(73),unit(74)],enemy:[unit(28,{hp:20})],action:{type:'attack',uid:901,targetUid:911,overclock:false},goal:b=>b.sides[1].field.length===0,success:'20 damage. Your ally made the difference.'}
    ]},
    {id:'tactics',kind:'trial',faction:'SYSTEM',name:'Tactical trials',tag:'PUZZLES',summary:'Free-form problems: win this turn, survive, disable, sequence.',steps:[
      {free:true,limit:8,title:'Through the wall',hint1:'Two attackers, two targets, one turn. Count exactly what each hit clears.',hint2:'The wall has 20 HP and the Core has 15. Send the attacker whose damage exactly clears each one \u2014 heavy hitter to the wall, light hitter to the Core.',prompt:'Win this turn. The enemy Core has 15 HP \u2014 but SIREN.SYS pulls every attack onto itself.',why:'Taunt: while SIREN.SYS stands, no attack may touch the Core. GATEKEEPER hits for 30 \u2014 enough to break her 20 HP. SENTIPUP hits for 15 \u2014 not enough for her, but exactly the Core\u2019s health. The heavy hitter clears the wall; the light one finishes.',own:[unit(9),unit(1)],enemy:[unit(59,{hp:20})],enemyCore:15,solution:[{type:'attack',uid:901,targetUid:911},{type:'attack',uid:902}],goal:b=>b.over&&b.winner===0,fail:(b,a)=>{
        if(a.type==='end')return 'You ended the turn with the Core still standing \u2014 the opening is gone. Both strikes had to land this turn.';
        if(b.sides[1].core>0&&b.sides[0].field.every(c=>c.attacked))return 'Both creatures have struck and the Core still stands. SENTIPUP\u2019s 15 could not break the 20 HP wall \u2014 that was GATEKEEPER\u2019s job.';
        return null;},success:'Exactly lethal, both times. A Taunt wall does not care how big your biggest attack is \u2014 only who is still standing to take the next one.'},
      {free:true,limit:8,counterattack:true,title:'Hold the line',hint1:'Do not think about healing. Think about what the Wisp is ALLOWED to hit.',hint2:'An empty field exposes your Core. Anything standing in front of it \u2014 even a 1-cost body \u2014 has to be hit instead.',prompt:'Survive the next attack. Your Core has 10 HP, your field is empty, and the STATIC WISP will strike for 20 when you end your turn.',why:'A Core can only be attacked while its field is EMPTY \u2014 any body on the field is a wall the Wisp must hit instead. The other two cards are traps: FIREWALL SURGE shields creatures you do not have, and EMERGENCY PATCH\u2019s +5 Core still leaves you dead at 15.',hand:[1,17,19],bw:2,own:[],ownCore:10,enemy:[unit(25)],solution:[{type:'play',handIndex:0},{type:'end'}],goal:b=>b.sides[0].turn>=4&&b.sides[0].core>0,fail:(b)=>{
        if(b.over&&b.winner===1)return 'The Wisp hit your empty Core for 20. Survival here was a targeting rule: give it a body it has to hit instead.';
        return null;},success:'The Wisp spent its 20 damage on a 50 HP body. Survival is a targeting rule before it is a numbers game.'},
      {free:true,limit:8,counterattack:true,title:'Glitch them out',hint1:'You do not need to kill it. You need it to waste its next action.',hint2:'It is carrying 2 Corruption. One more counter and it must spend its action on Glitch out instead of attacking.',prompt:'Neutralize the LATTICE STAG without killing it. It deals 30, your Core has 25 HP, and it already carries 2 Corruption.',why:'At 3 Corruption a creature must spend its action on Glitch out before it can attack again. SPOOF adds the third counter for 1 Bandwidth. The SENTIPUP in hand is a decoy: it eats one hit, and then the Stag is still armed.',hand:[40,1],bw:2,own:[],ownCore:25,enemy:[unit(4,{corr:2})],solution:[{type:'play',handIndex:0,targetUid:911}],goal:b=>b.sides[1].field[0]?.corr===3,fail:(b)=>{
        if(b.over&&b.winner===1)return 'The Stag reached your Core for 30. It never needed killing \u2014 it needed one more Corruption.';
        if(b.sides[0].turn>=4)return 'The Stag is still armed and your turn was spent. A blocker trades once; the third Corruption removes the attack entirely.';
        return null;},success:'Three Corruption. The Stag spends its next action clearing itself instead of killing you \u2014 a disable that costs 1 Bandwidth.'},
      {free:true,limit:8,title:'Sequence the choir',hint1:'Your damage total is not fixed \u2014 it depends on who is standing when each attack lands.',hint2:'Deploy the third voice before anyone strikes: with her on the field both attackers gain Resonance, and the total reaches exactly 55.',prompt:'Break the 55 HP ZERO-DAY this turn. Raw, your two attackers deal 45 \u2014 not enough.',why:'Resonance: a Choir attacker gains +5 for every OTHER Choir ally standing when it strikes. HYMN WEAVER in hand is a third voice \u2014 deploy her first and both attacks grow. AMPLIFY adds +10 to everyone already on the field. Buffs only count if they are standing when the attack lands: sequence first, strike second.',hand:[74,88],bw:2,own:[unit(73),unit(79)],enemy:[unit(36,{hp:55})],solution:[{type:'play',handIndex:0},{type:'attack',uid:901,targetUid:911},{type:'attack',uid:902,targetUid:911}],goal:b=>b.sides[1].field.length===0,fail:(b,a)=>{
        if(a.type==='end')return 'The ZERO-DAY still stands and the turn is gone. The damage was always there \u2014 it had to be assembled before anyone struck.';
        if(b.sides[1].field.length&&b.sides[0].field.every(c=>c.attacked))return 'Both attacks are spent and the wall stands. Struck raw they deal 45; with the third voice deployed first they would have dealt 55.';
        return null;},success:'55 exactly. Nothing about the cards changed \u2014 only the order you played them in.'}
    ]}
  ];
  const chapter=id=>chapters.find(c=>c.id===id);
  function step(b) {const c=chapter(b?.academy?.id);return c?.steps[b.academy.step] || null;}
  function create(id,index=0) {
    const c=chapter(id),s=c?.steps[index];if(!s)throw Error('Unknown training exercise.');
    const e=root.SFEngine.create({decks:[root.SF_DECKS.bulwark.cards,root.SF_DECKS.requiem.cards],first:0,seed:7123});
    const b=e.snapshot();b.mode='academy';b.phase='battle';b.mulligans=[true,true];b.active=0;b.uidSeq=1000;
    b.academy={id,step:index,passed:false,finished:false,attempts:0,hints:0};
    const inst=(v,uid)=>{const d=root.SF_CARDS.find(c=>c.n===v.n);return {uid,n:v.n,hp:d.hp,maxhp:d.hp,shield:0,corr:0,depth:0,sick:false,quar:false,usedOc:false,buffNext:0,debuff:0,amp:false,tbuff:0,attacked:false,...v};};
    b.sides.forEach((side,i)=>{side.name=i?'TRAINING RIVAL':'YOU';side.core=i?(s.enemyCore??30):(s.ownCore??30);side.turn=3;side.bw=i?3:s.bw??3;side.signal=i?0:s.signal??0;side.hand=i?[]:s.hand?.slice()||[];side.field=(i?s.enemy:s.own).map((v,k)=>inst(v,(i?911:901)+k));side.grave=[];side.relics={};});
    return root.SFEngine.create({state:b});
  }
  function after(engine,action,events) {
    const b=engine.state,s=step(b);if(!s||b.academy.passed)return;
    b.academy.attempts++;
    // Scripted rival responses still dispatch through the same legality and rules engine.
    if(action.type==='end'&&!b.over&&b.active===1) {
      if(s.counterattack) {const a=engine.legalActions(1).find(a=>a.type==='attack'&&!a.overclock);if(a){const r=engine.dispatch(1,a);events.push(...r.events);}}
      if(!b.over&&b.active===1){const r=engine.dispatch(1,{type:'end'});events.push(...r.events);}
    }
    if(s.free) {
      // Tactical trials: any line is legal. Fail states are checked before
      // the goal so a lethal mistake reports its reason, and an action cap
      // guarantees a soft-locked board still ends with an explanation.
      if(s.fail) {const reason=s.fail(b,action);if(reason) {b.academy.failed=reason;b.over=true;b.winner=1;return;}}
      if(s.goal(b)) {b.academy.passed=true;b.academy.finished=b.academy.step===chapter(b.academy.id).steps.length-1;return;}
      if(s.limit&&b.academy.attempts>=s.limit) {b.academy.failed='Out of actions \u2014 the window has closed. Reset and rethink the sequence.';b.over=true;b.winner=1;}
      return;
    }
    const expected=s.action;
    const matches=Object.keys(expected).every(k=>action[k]===expected[k]);
    if(matches&&s.goal(b)) {b.academy.passed=true;b.academy.finished=b.academy.step===chapter(b.academy.id).steps.length-1;}
  }
  function read() {
    try {const raw=JSON.parse(root.localStorage.getItem(KEY)||'{}');return {completed:chapters.filter(c=>raw.completed?.includes(c.id)).map(c=>c.id),trials:(raw.trials&&typeof raw.trials==='object')?raw.trials:{},battle:raw.battle||null};}catch{return {completed:[],trials:{},battle:null};}
  }
  function persist(b) {
    try {const data=read();if(b.academy.finished&&!data.completed.includes(b.academy.id))data.completed.push(b.academy.id);
    // Trial record: the fewest hints a puzzle was ever solved with, so a
    // clean clear stays distinguishable from an explained one.
    if(b.academy.passed&&chapter(b.academy.id)?.kind==='trial') {const key=b.academy.id+':'+b.academy.step,h=b.academy.hints||0;if(!data.trials[key]||h<data.trials[key].hints)data.trials[key]={hints:h};}
    data.battle=b;root.localStorage.setItem(KEY,JSON.stringify(data));return true;}catch{return false;}
  }
  function restore() {
    const b=read().battle;if(!b||b.mode!=='academy'||!step(b)||b.academy.finished)return null;
    try {root.SFProfile.validateBattle(b);return root.SFEngine.create({state:b});}catch{return null;}
  }
  root.SFAcademy={chapters,chapter,step,create,after,read,persist,restore};
  if(typeof module!=='undefined')module.exports=root.SFAcademy;
})(globalThis);

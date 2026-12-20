'use strict';
// Shared presentation only. Match rewards, run state and rematches belong to the host.
const Verdict=(()=>{
 const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const icon=(name)=>{
  const paths={
   home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
   arrow:'M3 12h17m-7-7 7 7-7 7',
   detail:'M4 3h16v18H4z M8 8h8M8 12h8M8 16h4',
   back:'M21 12H4m7-7-7 7 7 7',
   core:'M12 2 4 12l8 10 8-10zM4 12h16M12 2v20',
   shield:'M12 2 3 5v7q1 6 9 10 8-4 9-10V5z M8 12l3 3 5-6',
   swords:'M3 3l5 1 11 12-3 3L4 8z M16 4l5-1-1 5-5 5M9 13l-5 5M3 16l5 5m8 0 5-5M17 17l5 5M7 17l-5 5',
   coin:'M12 2 3 7v10l9 5 9-5V7zM12 6 7 12l5 6 5-6z',
   heart:'M3 11C-1 4 8 1 12 7c4-6 13-3 9 4l-9 10z'
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>'
 };
 // A pair of etched wings around an intact or severed crystal.
 function crest(broken){
  let wings='';
  for(const side of [-1,1]){
   wings+='<g transform="translate(160 52) scale('+side+' 1) rotate('+(broken?18:0)+')"><path d="M26 -5 66 -22 151 -30 105 -18 40 0 30 13Z M32 17 48 3 114 -14 86 2 55 10 24 32Z M26 35 58 14 77 9 43 35Z" fill="url(#vrMetal)"/><path d="M26 -11 64 -28 132 -34M21 39 47 39 65 25" fill="none" stroke="currentColor" stroke-width="1.6"/></g>'
  }
  return '<svg class="vr-crest" viewBox="0 0 320 106" aria-hidden="true"><defs><linearGradient id="vrMetal" x2="0" y2="1"><stop stop-color="#fffbe4"/><stop offset=".45" stop-color="currentColor"/><stop offset=".69" stop-color="var(--vr-dim)"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>'+wings+
   '<g transform="translate(160 50)" stroke="currentColor" fill="none"><path d="M-28 -11 0 -47 28 -11M-24 23 0 52 24 23" stroke-width="2"/>'+
   (broken?'<path fill="url(#vrMetal)" d="M-4 -38 -26 -4 -10 4 3 -10 -2 -12 9 -18Z M25 7 6 42 -4 17 10 3 2 2 15 -10Z M-21 3 -14 14 -8 9Z"/>':
    '<path d="M0-38 24 0 0 41-24 0Z" fill="url(#vrMetal)"/><path d="M0-32 17 0 0 31-17 0Z" fill="#101a2a"/><path d="M0-22 11 0 0 22-11 0Z" fill="currentColor"/><path d="M0-22V0H-11Z" fill="white"/><path d="M0 22V0H11Z" fill="var(--vr-dim)"/>')+'</g></svg>'
 }
 const hp=s=>Math.max(0,s.core);
 function describe(b,i){
  const mine=hp(b.sides[i]),other=hp(b.sides[1-i]),won=b.winner===i;
  if(b.winner===-1)return !mine&&!other?'Both Cores fell on the same turn.':'The round limit ended the duel.';
  if(mine&&other&&b.log?.some(l=>/ conceded\.$/.test(l)))return won?'Your opponent conceded.':'You conceded the duel.';
  if(won){
   if(other>0)return 'The duel is yours.';
   if(mine===1)return 'One Core HP left. You held the line.';
   if(mine<=5)return 'You held on with just '+mine+' Core HP.';
   if(mine===(b.sides[i].maxCore||30))return 'Enemy Core shattered. Yours stands at full power.';
   return 'Enemy Core shattered. Your signal holds.'
  }
  if(mine>0)return 'Your opponent claimed the duel.';
  if(other<=5&&other>0)return 'So close. The enemy Core held at '+other+' HP.';
  return 'Your Core shattered. The signal went dark.'
 }
 // Only catalog entries may contribute an image URL or CSS tokens.
 const stages={
  harbor:['#7feeff','spray'],citadel:['#ff9cc5','petals'],network:['#ff654b','embers'],
  frozen:['#beedff','ice'],celestial:['#ffdc79','stars'],drowned:['#55ffda','spray'],
  singularity:['#ce97ff','stars'],hollow:['#ffab56','embers'],riftgate:['#fa345f','embers'],
  grove:['#8bffc1','petals'],athenaeum:['#d6aaff','stars']
 };
 function show(root,{b,me=0,mode,field='harbor',opponent,primary,extra='',home,details='',summary='',reward='',motion=true,intro=true}){
  const win=b.winner===me,draw=b.winner===-1,loss=!draw&&!win;
  const word=draw?'Draw':win?'Victory':'Defeat',left=b.sides[me],right=b.sides[1-me],stats=b.stats||[{},{}],own=stats[me],foe=stats[1-me];
  const compare=[['Creature damage','dmg'],['Core damage','core'],['Healing','heal'],['Shield absorbed','absorbed']];
  const vs=compare.map(([label,key])=>'<tr><th scope="row">'+label+'</th><td>'+safe(own[key]||0)+'</td><td>'+safe(foe[key]||0)+'</td></tr>').join('');
  const numbers=[['core','Core HP',hp(left),hp(right)],['swords','Core damage',own.core||0],['shield','Blocked',own.absorbed||0],reward?['coin','Credits',reward]:['heart','Healed',own.heal||0]];
  const metrics=numbers.map(([symbol,name,value,other])=>'<div>'+icon(symbol)+'<span>'+name+'</span><b>'+safe(value)+(other!=null?'<small> vs </small><em>'+other+'</em>':'')+'</b></div>').join('');
  const log=(b.log||[]).map(l=>'<p>'+safe(l.replace(/<\/?b>/g,''))+'</p>').join('');
  if(!Object.hasOwn(stages,field))field='harbor';
  const [tint,style]=stages[field];
  let motes='';
  if(motion)for(let j=0;j<38;j++)motes+='<i style="left:'+((j*37.3)%99)+'%;top:'+((j*61.57)%94)+'%;--speed:'+(4+j%6)+'s;--delay:-'+(j*.63)+'s;--size:'+(1+j%4)+'px"></i>';
  root.innerHTML='<section class="verdict vr-'+word.toLowerCase()+(!motion?' vr-still':!intro?' vr-return':'')+'" aria-label="Match result">'+
   '<div class="vr-scene" aria-hidden="true"><div class="vr-hero"></div><div class="vr-terrain" style="background-image:url('+new URL('atelier/'+field+'.webp',location.href).href+')"></div><div class="vr-light"></div><div class="vr-dust vr-'+style+'" style="--stage:'+tint+'">'+motes+'</div></div>'+
   '<div class="vr-bar"><div class="vr-brand"><svg viewBox="0 0 48 50" aria-hidden="true"><path fill="currentColor" d="M4 37 21 5h24l-5 9H26l-4 7h14L20 47l3-17H17l-4 7Z"/></svg><div>SIGNAL<span>FALL</span><small>ECLIPSE</small></div></div><span>'+safe(mode)+' <i></i> Turn '+Math.max(left.turn,right.turn)+'</span></div>'+
   '<div class="vr-stage"><div class="vr-main">'+crest(loss)+'<h1 tabindex="-1">'+word+'</h1><div class="vr-ray"></div><p>'+describe(b,me)+'</p>'+
    (summary?'<strong>'+safe(summary)+'</strong>':'')+'</div></div>'+
   '<div class="vr-bottom"><div class="vr-metrics">'+metrics+'</div>'+
   '<div class="vr-controls">'+primary+'<button type="button" class="vr-review">'+icon('detail')+'Match details</button>'+extra+home+'</div></div>'+
   '<section class="vr-sheet" hidden aria-label="Match details"><div class="vr-detail-head"><button type="button" class="vr-back">'+icon('back')+'Back to result</button><b>'+word+'</b></div>'+
   '<div class="vr-columns"><div><h2>Match summary</h2><table><thead><tr><th>Turn '+left.turn+'</th><th>You</th><th>'+safe(opponent||'Rival')+'</th></tr></thead><tbody>'+vs+'</tbody></table><p class="vr-reserve">'+left.signal+' Signal left &nbsp; · &nbsp; '+left.hand.length+' in hand</p>'+details+'</div>'+
   '<div><h2>Battle log</h2><div class="vr-log">'+(log||'<p>No moves recorded.</p>')+'</div></div></div></section></section>';
  const view=root.querySelector('.verdict'),sheet=view.querySelector('.vr-sheet'),review=view.querySelector('.vr-review'),back=view.querySelector('.vr-back');
  // Only the first arrival plays the reward reveal. Reopening details
  // cannot replay the celebration or change the credited amount.
  if(intro&&motion&&reward){
   const earned=view.querySelector('.vr-metrics > div:last-child');
   earned?.classList.add('vr-earned')
  }
  const toggle=open=>{
   sheet.hidden=!open;
   for(const area of view.querySelectorAll('.vr-bar,.vr-stage,.vr-bottom'))area.inert=open;
   if(open)sheet.scrollTop=0;
   (open?back:review).focus({preventScroll:true})
  };
  review.onclick=()=>toggle(true);back.onclick=()=>toggle(false);
  view.onkeydown=e=>{if(e.key==='Escape'&&!sheet.hidden){e.preventDefault();e.stopPropagation();toggle(false)}};
  const action=view.querySelector('.vr-controls > button');
  if(action)action.insertAdjacentHTML('beforeend',icon('arrow'));
  if(intro)view.querySelector('h1').focus({preventScroll:true})
 }
 // A tuned low brass bloom under the existing cue. The two envelopes
 // resolve upwards on a win and fall a tritone on a loss.
 function chord(ctx,bus,outcome,volume=1){
  if(!ctx||ctx.state!=='running'||!volume)return;
  const start=ctx.currentTime,voices=outcome===0?[[0,73.42,.82],[0,110,.61],[.24,220,.44],[.52,293.66,.45],[.78,369.99,.4],[1.04,440,.27]]:
   outcome===1?[[0,73.42,.95],[0,110,.48],[.15,174.61,.35],[.46,146.83,.4],[.86,103.83,.54]]:[[0,110,.48],[.36,220,.35]];
  const wave=ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.41,.25,.15,.08,.045]));
  for(const [at,hz,amp] of voices){
   const t=start+at,env=ctx.createGain(),tone=ctx.createOscillator();
   tone.setPeriodicWave(wave);tone.frequency.setValueAtTime(hz*(outcome===1?1.035:.989),t);
   tone.frequency.exponentialRampToValueAtTime(hz,t+.13);
   if(outcome===1)tone.frequency.exponentialRampToValueAtTime(hz*.78,t+2.9);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.18*amp*volume,t+.095);env.gain.exponentialRampToValueAtTime(.0001,t+3.5);
   tone.connect(env).connect(bus);tone.start(t);tone.stop(t+3.55)
  }
 }
 return {show,chord,describe}
})();

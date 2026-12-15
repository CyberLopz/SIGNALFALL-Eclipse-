'use strict';
const pulse=(()=>{
 const palette={FIREWALL:'#56eeff',GLITCH:'#ff458d',DEEP:'#53acff',REWRITTEN:'#bb8aff',CHOIR:'#ffd78b',SYSTEM:'#a9ffef'};
 const level=hp=>hp<=5?3:hp<=10?2:hp<=20?1:0;
 function impact(){
  Cores.update(B.sides,matchID,prefs.motion,(i,loss,dead)=>{
   const pos=i?-.42:.56;
   if(loss>0){
    audio.play('shatter',pos,dead?.72:1.22-Math.min(loss,.8)*.46,dead?.97:.52);
    audio.play('break',pos,.78,dead?.72:.38)
   }else audio.play('heal',pos,1.32,.36)
  },bridge?.core)
 }
 function sync(){
  const levels=B.sides.map(s=>level(30*s.core/(s.maxCore||30)));
  audio.danger(B.over?0:Math.max(...levels));
  impact();
  levels.forEach((k,i)=>{if(k)$('#core'+i).dataset.alert=['','Unstable','Breach','Critical'][k]});
  $('#fracture').hidden=!!(B.over||B.active||B.phase!=='battle'||B.sides[0].fractured||!Object.keys(B.sides[0].relics).length)
 }
 function panel(){
  openPanel('Core Fracture','<p>Once per battle. Shattering a relic removes its passive effect immediately.</p>'+Object.values(B.sides[0].relics).map(d=>{
   const error=game.legal(0,{type:'fracture',n:d.n});
   return '<div class="fractRow"><img src="'+art(d.n)+'" alt=""><div><b>'+d.name+'</b><p>'+SFEngine.fractureText(d.n)+'</p><small>Lose · '+d.ab+'</small></div>'+(error?'<strong>'+error+'</strong>':button('shatter:'+d.n,'Shatter','bolt','primary'))+'</div>'
  }).join(''),'wide')
 }
 const sigil=[
  'M50 4 88 20 80 65 50 96 20 65 12 20Z M25 28 50 40 75 28 50 83Z',
  'M12 86V24L45 5V86ZM55 86V5L88 24V86ZM4 50H96',
  'M50 0 57 38 93 24 62 50 93 76 57 62 50 100 43 62 7 76 38 50 7 24 43 38Z',
  'M50 70Q-18 30 9 10Q50 24 50 60Q50 24 91 10Q118 30 50 70L80 55 76 92 50 70 24 92 20 55Z',
  'M11 25Q50 60 89 25L50 93ZM50 4V93M28 15V60M72 15V60',
  'M4 85Q10 -12 96 14Q25 20 4 85ZM51 22 89 96',
  'M50 2V55L19 98 25 75 6 77 37 58 10 40 50 55 90 40 63 58 94 77 75 75 81 98 50 55V94',
  'M8 58Q28 4 60 50T94 36M8 74Q28 20 60 66T94 52M8 42Q28 -12 60 34T94 20',
  'M50 5Q-29 91 50 94Q129 91 50 5ZM9 48Q50 28 91 48Q50 68 9 48Z',
  'M43 9Q-17 50 43 91M57 9Q117 50 57 91M43 22Q4 50 43 78M57 22Q96 50 57 78M50 27V73',
  'M10 75 50 5 90 75ZM10 25 50 95 90 25Z',
  'M1 50H20L30 31 40 75 50 4 60 96 70 26 80 50H99',
  'M50 7A43 43 0 1 0 93 50H50V7ZM50 50 26 30',
  'M6 50Q50 -20 94 50Q50 120 6 50ZM50 16 65 50 50 84 35 50Z',
  'M5 50 33 12 61 50 33 88ZM39 50 67 12 95 50 67 88Z',
  'M20 90Q110 70 56 5Q66 44 25 48ZM20 90 55 46',
  'M32 14 4 50 32 86M68 14 96 50 68 86M62 6 38 94',
  'M8 4 50 60 92 4 50 96ZM25 3 50 29 75 3',
  'M45 4A46 46 0 1 0 96 55Q25 80 45 4ZM58 8V45M74 8V45'
 ];
 async function sequence(kind,n,i){
  const summon=kind==='summon',finish=kind==='finish',breaks=kind==='fracture',impl=kind==='implode',d=D[n];
  const [line,j,ms]=legends[n]||[],tint=impl?'#ff602a':palette[d.f];
  if(!prefs.movies&&(summon||finish))return;
  const sound=audio.play(line?kind+'-'+n:kind,0,1,finish?.68:1);
  const title=impl?'Core collapse':d.name,sub=impl?(i?'Enemy':'Your')+' core · 0 HP':breaks?'Core Fracture':finish?d.an+' · Finisher':d.f+' / Legendary';
  if(!prefs.motion){say(title+(summon?' · “'+line+'”':''),ms||1100);return}
  const stage=document.createElement('div');stage.id='surge';stage.className=kind;
  const dur=summon?Math.max(ms,2120):finish?1050:1630;
  stage.style.cssText='--tint:'+tint+';--span:'+dur+'ms;--scene:url('+(impl?'arena.webp':art(n))+')';
  const mark=line?'<svg viewBox="0 0 100 100"><path pathLength="1" d="'+sigil[j]+'"/></svg>':'';
  stage.innerHTML='<div class="aura"></div><div class="lens">'+mark+'</div>'+(line?'<video autoplay muted playsinline loop poster="'+art(n)+'" src="art/'+(finish&&attackVideos.includes(n)?'hit':'')+n+'.mp4"></video>':'')+'<div class="rune">'+mark+'</div><div class="nameplate"><small>'+sub+'</small><b>'+title+'</b>'+(summon?'<span>“'+line+'”</span>':breaks?'<span>'+SFEngine.fractureText(n)+'</span>':'')+'</div><button class="small">Skip</button>';
  document.body.append(stage);
  const btn=stage.querySelector('button');btn.focus({preventScroll:true});
  if(line){
   const a=(j%2?1:-1)*(24+j*4);
   stage.querySelector('video').animate([{transform:'perspective(900px) translateX('+a+'%) rotateY('+a+'deg) scale(1.6)',opacity:0},{transform:'scale(1)',opacity:1,offset:.28},{transform:'scale(1.12)',opacity:1,offset:.84},{transform:'scale(1.5)',opacity:0}],{duration:dur,fill:'both'})
  }
  if(impl){
   let [x,y]=center($('#reactor'+i));
   stage.querySelector('.lens').animate([{transform:'translate('+(x-innerWidth/2)+'px,'+(y-innerHeight/2)+'px) scale(.18)'},{transform:'scale(1.2)',offset:.34},{transform:'scale(.02)',offset:.48},{transform:'scale(5)',opacity:0}],{duration:dur,fill:'both'})
  }
  if(breaks)for(let k=0;k<24;k++){
   let el=document.createElement('i'),x=k%4*25,y=Math.floor(k/4)*100/6;
   el.style.clipPath='polygon('+x+'% '+y+'%,'+(x+25)+'% '+y+'%,'+(x+25)+'% '+(y+17)+'%,'+x+'% '+(y+17)+'%)';
   stage.append(el);
   el.animate([{transform:'scale(.72) rotateY(60deg)'},{transform:'scale(1)',offset:.21},{filter:'brightness(2)',transform:'scale(1)',offset:.44},{transform:'translate('+((x-38)*1.6)+'vw,'+((y-42)*1.25)+'vh) rotate('+k*22+'deg)',opacity:0}],{duration:dur,fill:'both'})
  }
  for(let k=0;k<44;k++){
   const mote=document.createElement('em'),r=k*2.4;
   stage.append(mote);
   mote.animate([{opacity:0},{transform:'rotate('+r+'rad) scale(1)',opacity:1,offset:impl||breaks?.45:finish?.25:.14},{transform:'translate('+Math.cos(r)*75+'vw,'+Math.sin(r)*77+'vh) rotate('+r+'rad) scaleX(8)',opacity:0}],{duration:dur,fill:'both',delay:k*2})
  }
  await new Promise(done=>{const timer=setTimeout(done,dur);btn.onclick=()=>{clearTimeout(timer);sound.then(src=>src?.stop());done()}});
  stage.remove()
 }
 return {sync,panel,sequence,impact}
})();

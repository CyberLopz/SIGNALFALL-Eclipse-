'use strict';
// A local audition uses the real battle mix and never changes the match state.
function scorePreview(pane,initial){
 const find=q=>pane.querySelector(q),main=find('.fg-main');
 const labels=['Tension','Drive','Metal','Critical','Victory'],hits=[30,20,10,5,0];
 const panel=document.createElement('div');
 panel.className='score-panel';
 panel.innerHTML=`<div class="score-readout"><strong></strong><canvas width="400" height="54" aria-hidden="true"></canvas><span role="status"></span></div>
 <input type="range" aria-label="Core HP" min="1" max="30" value="30">
 <div class="score-scenes">${labels.map((v,i)=>`<button data-do="part" data-part="${i}"><b>${v}</b><small>${['30–21','20–11','10–6','5–1','Win'][i]}</small></button>`).join('')}</div>`;
 main.insertBefore(panel,find('.fg-actions'));
 const actions=find('.fg-actions');
 actions.insertAdjacentHTML('afterend','<button class="score-switch" data-do="score">Adaptive soundtrack ›</button>');
 actions.insertAdjacentHTML('afterbegin','<button data-do="demo">Play demo</button>');
 const slider=panel.querySelector('input'),demo=find('[data-do=demo]'),canvas=panel.querySelector('canvas'),g=canvas.getContext('2d');
 let active=false,hp=30,state='idle',auto=false,timer,raf,stamp=-100;
 const bars=new Uint8Array(256);
 const onHidden=()=>{if(document.hidden&&auto){stop();setHP(30)}};
 function meter(now){
  if(!active)return;
  raf=requestAnimationFrame(meter);
  if(now-stamp<48)return;
  stamp=now;audio.spectrum(bars);g.clearRect(0,0,400,54);
  g.fillStyle=getComputedStyle(document.body).getPropertyValue('--tint');
  for(let j=0;j<50;j++){
   const h=3+48*(bars[Math.floor(1+170*(j/50)**2)]/255)**2;
   g.fillRect(j*8,(54-h)/2,5,h)
  }
 }
 function update(){
  const part=hp?Adaptive.section(hp):4;
  find('.score-readout strong').textContent=hp?hp+' HP':'Victory';
  find('.score-readout span').textContent=state==='loading'?'Loading…':state==='partial'?'Missing audio':Adaptive.charts[Fields.soundtrack()][0]+' BPM';
  slider.value=hp||1;
  panel.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',part===i));
  demo.textContent=auto?'Stop demo':'Play demo'
 }
 function stop(){
  clearTimeout(timer);auto=false
 }
 function enable(){
  audio.start();prefs.sound=true;
  if(!prefs.music)prefs.music=82;
  audio.volumes()
 }
 function setHP(value){
  hp=value;
  if(hp){audio.resumeBattle();audio.danger(Adaptive.section(hp))}
  else audio.result(0);
  update()
 }
 function step(index){
  if(!auto||!active)return;
  if(index===hits.length){stop();setHP(30);return}
  setHP(hits[index]);
  const beat=60000/Adaptive.charts[Fields.soundtrack()][0];
  timer=setTimeout(()=>step(index+1),hp?16*beat:9*beat+2600)
 }
 function loaded(event){
  state=event.detail;
  if(active){update();if(auto&&state!=='loading')step(0)}
 }
 function open(on){
  active=on;stop();
  pane.classList.toggle('mixing',on);
  find('.fg-top b').textContent=on?'Soundtrack':'Battlefields';
  find('.score-switch').textContent=on?'‹ Battlefields':'Adaptive soundtrack ›';
  panel.hidden=demo.hidden=!on;
  cancelAnimationFrame(raf);
  if(on&&prefs.motion)raf=requestAnimationFrame(meter);
  setHP(30)
 }
 function action(op,el){
  if(op==='score'){open(!active);return}
  if(!active)return;
  if(op==='demo'){
   if(auto){stop();setHP(30);return}
   enable();auto=true;update();
   if(state!=='loading')step(0)
  }else if(op==='part'){
   stop();enable();setHP(hits[+el.dataset.part])
  }else if(op==='sound'){
   if(!prefs.sound){stop();update()}
  }else if(op==='next'||op==='prev'||el.dataset.id){
   stop();setHP(hp||30)
  }
 }
 slider.oninput=()=>{
  stop();enable();setHP(+slider.value);
  find('[data-do=sound]').innerHTML=icon('sound')+' Mute'
 };
 document.addEventListener('scorestate',loaded);
 document.addEventListener('visibilitychange',onHidden);
 open(initial);
 return {action,refresh:update,dispose(){
  stop();active=false;cancelAnimationFrame(raf);
  document.removeEventListener('visibilitychange',onHidden);
  document.removeEventListener('scorestate',loaded);audio.resumeBattle();pulse.sync()
 }}
}

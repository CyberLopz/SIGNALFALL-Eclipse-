'use strict';
// One host-first rules engine per device. Only the presentation uses seat zero for "you".
globalThis.Friends=(()=>{
 const cleanName=(n,fallback='Operator')=>String(n||'').replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,20)||fallback;
 const colors={bronze:'#ffad85',silver:'#d1e5ff',gold:'#ffc44f',choir:'#ffec92',glitch:'#ff418c',deep:'#8298ff',prismatic:'#fc82ff',rootframe:'#66ffc9',godframe:'#fff69f'};
 function style(raw,deck,owner){
  const look={prints:{},resonance:{}};
  for(const key of ['avatar','frame','title','core','field']){
   const items=SFProfile[key.toUpperCase()+'S'];
   look[key]=(items.find(x=>x.id===raw?.[key]&&(!owner||x.test(owner)))||items[0]).id
  }
  look.back=owner?SFProfile.backOf(owner).id:SFProfile.BACKS.find(b=>b.id===raw?.back)?.id||'cyan';
  for(const n of deck){
   const print=raw?.prints?.[n],code=raw?.resonance?.[n];
   if(code&&globalThis.Resonance?.valid(code))look.resonance[n]=code;
   if(['holo','fa','secret'].includes(print)||(print&&globalThis.Breach?.edition(n,print)&&(!owner||owner.collection?.[n]?.[print])))look.prints[n]=print
  }
  return look
 }
 function badge(look){
  const item=k=>SFProfile[k.toUpperCase()+'S'].find(x=>x.id===look[k]);
  return {...look,face:item('avatar').n,animated:item('avatar').anim,color:colors[look.frame],
   titleName:item('title').name,frameName:item('frame').name,coreName:item('core').name,arena:item('field').name}
 }
 function dice(seed,first){
  const n=(seed>>>0)%30,a=1+n%6,b=1+Math.floor(n/6);
  const pair=[a,b>=a?b+1:b].sort((x,y)=>y-x);
  return first?pair.reverse():pair
 }
 function digest(state){
  const data=JSON.stringify(state);let h=2166136261;
  for(let i=0;i<data.length;i++)h=Math.imul(h^data.charCodeAt(i),16777619);
  return h>>>0
 }
 function action(a){
  if(!a||!['play','attack','end','fracture','heal','clearCorruption','concede'].includes(a.type))return null;
  const out={type:a.type};
  for(const k of ['uid','n','handIndex','targetUid','targetUid2','allyUid']){
   if(a[k]==null)continue;
   if(!Number.isSafeInteger(a[k]))return null;
   out[k]=a[k]
  }
  if(a.overclock===true)out.overclock=true;
  return out
 }
 const slot=n=>Number.isInteger(n)&&n>=0&&n<3?n:undefined;
 function create({engine,me,looks,send,commit=()=>{},fail}){
  const base=engine.state,local=i=>(i===0||i===1)?i^me:i;
  const pair=xs=>[xs[me],xs[1-me]],roll=pair(dice(base.seed,base.active));
  const state={stage:-1},queue=[],hands=[];
  let wake,started=false,stopped=false,offered=false;
  function halt(){
   if(!stopped){stopped=true;queue.length=0;fail()}
   return {ok:false,error:'Duel out of sync'}
  }
  function project(){
   const seats=new Map(state.sides?.flatMap(s=>s.field.map(c=>[c.uid,c.seat])));
   const clone=engine.snapshot();
   for(const k of ['sides','stats','mulligans'])clone[k]=pair(clone[k]);
   for(const side of clone.sides)for(const c of side.field)c.seat=seats.get(c.uid);
   Object.assign(state,clone,{active:local(base.active),winner:local(base.winner)})
  }
  project();
  // Wait for both choices. Even if the guest locks first, draws consume RNG in host order.
  function open(){
   if(!wake||started||stopped||!hands[0]||!hands[1])return;
   for(const i of [0,1]){
    const out=engine.dispatch(i,hands[i]);
    if(!out.ok)return halt();
    commit(i,hands[i],out)
   }
   project();started=true;wake()
  }
  function hand(indices,remote=false){
   const actor=remote?1-me:me,a={type:'mulligan',indices};
   if(stopped||hands[actor]||!Array.isArray(indices)||indices.length>4||engine.legal(actor,a))return halt();
   hands[actor]=a;
   if(!remote)send({kind:'hand',indices});
   open()
  }
  function receive(p){
   if(stopped||base.over)return;
   if(p?.kind==='hand')return hand(p.indices,true);
   if(!hands[1-me]||queue.length>64)return halt();
   if(p?.kind==='resign')queue.push({i:1,a:{type:'concede'},accept:true});
   else if(p?.kind==='accepted'&&offered)queue.push({i:0,a:{type:'concede'},h:p.h});
   else if(p?.kind==='move'&&action(p.a)&&Number.isInteger(p.h))
    queue.push({i:1,a:action(p.a),seat:slot(p.seat),h:p.h});
   else return halt();
   if(started)wake()
  }
  function dispatch(i,input,seat,packet){
   const a=action(input),actor=local(i);
   if(!packet&&offered)return {ok:false,error:'Confirming surrender…'};
   if(stopped||!started||!a||(!packet&&i))return halt();
   const err=engine.legal(actor,a);
   if(err)return packet?halt():{ok:false,error:err};
   // On the other player's turn let their in-flight moves finish before a surrender.
   if(!packet&&a.type==='concede'&&state.active){
    offered=true;send({kind:'resign'});return {ok:false,error:'Confirming surrender…'}
   }
   const out=engine.dispatch(actor,a);
   if(!out.ok)return halt();
   project();
   const h=digest(base);
   if(packet?.accept)send({kind:'accepted',h});
   else if(packet){if(h!==packet.h)return halt()}
   else send({kind:'move',a,seat:slot(seat),h});
   commit(actor,a,out);
   return {...out,events:out.events.map(e=>({...e,actor:local(e.actor),
    impacts:e.impacts?.map(hit=>({...hit,side:local(hit.side)}))}))}
  }
  const view={state,dispatch,legal:(i,a)=>engine.legal(local(i),a),legalActions:i=>engine.legalActions(local(i)),
   damage:(i,c,t)=>engine.damage(local(i),c,t),
   preview(i,a){const r=engine.preview(local(i),a);if(r.sides)r.sides=pair(r.sides);return r}};
  return {view,roll,reject:halt,looks:pair(looks.map(badge)),arena:badge(looks[0]).arena,field:looks[0].field,receive,hand,
   ready(fn){wake=fn;open()},take:()=>started&&!stopped&&queue.shift(),get locked(){return !!hands[me]}}
 }
 return {style,cleanName,create,dice,protocol:1}
})();

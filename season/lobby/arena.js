/* Phone arena gestures and bounded combat presentation. Never dispatches rules. */
globalThis.SFArena = (() => {
  let expanded = false, drag = null, udrag = null, attackSession = null, suppressClickUntil = 0, suppressTargets = null;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!globalThis.SFUI?.prefs.motion;
  const point = el => { const r = el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; };
  function cancelDrag() {
    if (!drag) return;
    const old = drag; drag = null;
    old.layer?.remove();
    old.card.classList.remove('dragging');
    document.querySelectorAll('.drop-zone,.drop-hover').forEach(el => el.classList.remove('drop-zone','drop-hover'));
    if (old.root.hasPointerCapture?.(old.id)) old.root.releasePointerCapture(old.id);
  }
  function cancelUnitDrag() {
    if (!udrag) return;
    const old = udrag; udrag = null;
    old.layer?.remove();
    old.el.classList.remove('dragging');
    document.querySelectorAll('.drop-zone,.drop-hover').forEach(el => el.classList.remove('drop-zone','drop-hover'));
    if (old.root.hasPointerCapture?.(old.id)) old.root.releasePointerCapture(old.id);
  }
  function cancel() { cancelDrag(); cancelUnitDrag(); attackSession?.finish(); }
  function reset() { cancel(); expanded = false; suppressClickUntil = 0; suppressTargets = null; }
  function applyRack(root) {
    root.dataset.handExpanded = String(expanded);
    const toggle = root.querySelector('#hand-toggle');
    if (toggle) { toggle.setAttribute('aria-expanded',String(expanded)); toggle.textContent = expanded ? 'Compact hand' : 'Expand hand'; }
  }
  function bind(root, options) {
    applyRack(root);
    root.ondragstart = e => { if (e.target.closest('[data-hand]')) e.preventDefault(); };
    const toggle = root.querySelector('#hand-toggle');
    if (toggle) toggle.onclick = () => { cancelDrag(); expanded = !expanded; applyRack(root); };
    // Capture the post-drag synthetic click before the card's inspect handler.
    // Scoped to the gesture's OWN elements — the dragged card/unit and its
    // drop target. The old blanket 450ms window ate ANY battlefield tap, so
    // a fast follow-up tap (the second target of a two-target play, chosen
    // right after the drop) was silently swallowed; CI caught it as a
    // commit timeout that local timing never reproduced.
    if (!root._arenaClickGuard) {
      root.addEventListener('click', e => {
        if (!suppressTargets || performance.now() >= suppressClickUntil) return;
        const hand = e.target.closest('[data-hand]'), unit = e.target.closest('[data-unit]');
        const hit = (hand && suppressTargets.hand != null && +hand.dataset.hand === suppressTargets.hand)
          || (unit && suppressTargets.units.includes(+unit.dataset.unit));
        if (hit) { suppressTargets = null; e.preventDefault(); e.stopImmediatePropagation(); }
      }, true);
      root._arenaClickGuard = true;
    }
    root.onpointerdown = e => {
      if (e.button !== 0 || !e.isPrimary || !options.canInteract()) return;
      const card = e.target.closest('.hand-card[data-hand]');
      if (card) {
        const index = +card.dataset.hand, actions = options.actions(index);
        if (!actions.length) return;
        cancelDrag(); cancelUnitDrag();
        drag = {root,card,index,actions,id:e.pointerId,x:e.clientX,y:e.clientY,started:false,options};
        return;
      }
      // Field-creature drag-to-attack (v22): drag a ready creature onto an
      // enemy (or its Core) and the attack fires on release — no confirm.
      const unit = e.target.closest('[data-unit]');
      if (!unit || !options.unitActions) return;
      const uid = +unit.dataset.unit, acts = options.unitActions(uid);
      if (!acts.length) return;
      cancelDrag(); cancelUnitDrag();
      udrag = {root,el:unit,uid,actions:acts,id:e.pointerId,x:e.clientX,y:e.clientY,started:false,options};
    };
    // v98: the drag ghost is a clone of the card FACE at its natural
    // rendered size. The old fixed 92x164 box squished the face to about
    // half size — the "card only loads halfway" report.
    function makeGhost(sourceEl) {
      const face = sourceEl.querySelector('.sfcard') || sourceEl;
      const r = face.getBoundingClientRect();
      const ghost = face.cloneNode(true);
      ghost.removeAttribute('data-unit'); ghost.removeAttribute('data-enemy'); ghost.removeAttribute('data-hand');
      ghost.removeAttribute('role'); ghost.removeAttribute('tabindex'); ghost.removeAttribute('aria-label'); ghost.tabIndex = -1;
      ghost.className += ' drag-card';
      ghost.querySelectorAll('video').forEach(v => { const img = document.createElement('img'); img.src = v.poster || ''; v.replaceWith(img); });
      ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
      return {ghost, w: r.width, h: r.height};
    }
    function placeGhost(d, e) {
      d.ghost.style.left = Math.max(4, Math.min(innerWidth - d.gw - 4, e.clientX - d.gw / 2)) + 'px';
      d.ghost.style.top = Math.max(4, Math.min(innerHeight - d.gh - 4, e.clientY - d.gh * 0.7)) + 'px';
    }
    function pickUnit(x,y) {
      const el = document.elementFromPoint(x,y)?.closest('[data-unit],[data-enemy-core]');
      if (!el || !udrag) return null;
      if (el.hasAttribute('data-enemy-core')) return udrag.actions.some(a => a.targetUid == null) ? {el,uid:null} : null;
      const uid = +el.dataset.unit;
      return udrag.actions.some(a => a.targetUid === uid) ? {el,uid} : null;
    }
    function moveUnitDrag(e) {
      if (!udrag || e.pointerId !== udrag.id) return;
      const dx = e.clientX-udrag.x, dy = e.clientY-udrag.y;
      if (!udrag.started) {
        const adx = Math.abs(dx), ady = Math.abs(dy);
        // v98 forgiving start: early off-axis movement no longer kills the
        // gesture outright. Desktop mice rarely travel in a clean vertical
        // line, and the old 12px instant-cancel made PC drags feel broken.
        // Start on a clear upward pull; cancel only on a decisive sideways
        // (not rising) or downward gesture.
        if (dy <= -10 && ady >= adx * 0.3) { /* start */ }
        else if (dy > 30 && ady > adx) { cancelUnitDrag(); return; }
        else return;
        udrag.started = true;
        root.setPointerCapture(e.pointerId);
        udrag.el.classList.add('dragging');
        const layer = document.createElement('div'); layer.className='arena-drag-layer'; layer.setAttribute('aria-hidden','true');
        const made = makeGhost(udrag.el);
        layer.append(made.ghost); document.body.append(layer); udrag.layer = layer; udrag.ghost = made.ghost; udrag.gw = made.w; udrag.gh = made.h;
        root.querySelectorAll('[data-unit]').forEach(el2 => { if (udrag.actions.some(a => a.targetUid === +el2.dataset.unit)) el2.classList.add('drop-zone'); });
        if (udrag.actions.some(a => a.targetUid == null)) root.querySelector('[data-enemy-core]')?.classList.add('drop-zone');
        const hint = document.createElement('div'); hint.className='drag-instruction'; hint.textContent='Release on a highlighted enemy to attack · release elsewhere to cancel'; layer.append(hint);
      }
      e.preventDefault();
      placeGhost(udrag, e);
      root.querySelectorAll('.drop-hover').forEach(el2 => el2.classList.remove('drop-hover'));
      const target = pickUnit(e.clientX,e.clientY); target?.el.classList.add('drop-hover');
      udrag.ghost.classList.toggle('valid-drop',!!target);
    }
    function pick(x,y) {
      const el = document.elementFromPoint(x,y)?.closest('[data-unit],[data-enemy-core],[data-field-side]');
      if (!el || !drag) return null;
      const uid = el.hasAttribute('data-unit') ? +el.dataset.unit : null;
      if (uid != null && drag.actions.some(a => a.targetUid === uid)) return {el,uid};
      const field = el.closest('[data-field-side]');
      if (field && +field.dataset.fieldSide === options.viewer && drag.actions.some(a => a.targetUid == null)) return {el:field,uid:null};
      return null;
    }
    root.onpointermove = e => {
      if (udrag) { moveUnitDrag(e); return; }
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
      if (!drag.started) {
        const adx = Math.abs(dx), ady = Math.abs(dy);
        // v98 forgiving start, same reasoning as the unit drag above.
        if (dy <= -10 && ady >= adx * 0.6) { /* start */ }
        else if (dy > 30 && ady > adx) { cancelDrag(); return; }
        else return;
        drag.started = true;
        root.setPointerCapture(e.pointerId);
        drag.card.classList.add('dragging');
        const layer = document.createElement('div'); layer.className='arena-drag-layer'; layer.setAttribute('aria-hidden','true');
        const made=makeGhost(drag.card);
        layer.append(made.ghost); document.body.append(layer); drag.layer=layer; drag.ghost=made.ghost; drag.gw=made.w; drag.gh=made.h;
        root.querySelectorAll('[data-unit]').forEach(el => { if(drag.actions.some(a=>a.targetUid===+el.dataset.unit)) el.classList.add('drop-zone'); });
        if(drag.actions.some(a=>a.targetUid==null)) root.querySelector(`[data-field-side="${options.viewer}"]`)?.classList.add('drop-zone');
        const hint=document.createElement('div'); hint.className='drag-instruction'; hint.textContent='Drop on a highlighted area to review · release elsewhere to cancel'; layer.append(hint);
      }
      e.preventDefault();
      placeGhost(drag, e);
      root.querySelectorAll('.drop-hover').forEach(el=>el.classList.remove('drop-hover'));
      const target=pick(e.clientX,e.clientY); target?.el.classList.add('drop-hover');
      drag.ghost.classList.toggle('valid-drop',!!target);
    };
    root.onpointerup = e => {
      if (udrag) {
        if (e.pointerId !== udrag.id) return;
        const old = udrag, target = old.started ? pickUnit(e.clientX,e.clientY) : null;
        if (old.started) { suppressClickUntil = performance.now()+450; suppressTargets = { hand: null, units: [old.uid, target?.uid].filter(v => v != null) }; }
        cancelUnitDrag();
        if (target && old.options.canInteract()) old.options.unitDrop(old.uid, target.uid);
        return;
      }
      if (!drag || e.pointerId!==drag.id) return;
      const old=drag, target=old.started ? pick(e.clientX,e.clientY) : null;
      if (old.started) { suppressClickUntil=performance.now()+450; suppressTargets = { hand: old.index, units: [target?.uid].filter(v => v != null) }; }
      cancelDrag();
      if(target && options.canInteract()) options.drop(old.index,target.uid);
    };
    root.onpointercancel = e => { if (drag?.id === e.pointerId) cancelDrag(); if (udrag?.id === e.pointerId) cancelUnitDrag(); };
    root.addEventListener('dragstart', e => e.preventDefault()); // v55: native drag (mouse on card art) must never start — it cancels the pointer drag
    // Touch starts with implicit capture on the card. Its bubbling capture-loss
    // event is expected when capture transfers to the arena for a drag.
    root.onlostpointercapture = e => { if (e.target === root && drag?.id === e.pointerId) cancelDrag(); if (e.target === root && udrag?.id === e.pointerId) cancelUnitDrag(); };
    root.querySelector('.mobile-hand')?.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      const cards=[...root.querySelectorAll('[data-hand]')], i=cards.indexOf(document.activeElement);
      if(i<0)return;
      e.preventDefault();
      const next=e.key==='Home'?0:e.key==='End'?cards.length-1:Math.max(0,Math.min(cards.length-1,i+(e.key==='ArrowRight'?1:-1)));
      cards[next].focus(); cards[next].scrollIntoView({block:'nearest',inline:'nearest'});
    });
  }
  async function attack(event, {reveal,sound=()=>{},speed=1,lunge=true}={}) {
    attackSession?.finish();
    if(document.hidden) { reveal(); return; }
    const layer=document.createElement('div'); layer.className='arena-impact-layer'; layer.setAttribute('aria-hidden','true'); document.body.append(layer);
    const animations=new Set(), timers=new Set(), rate=speed===2?2:1;
    let release, stopped=false, revealed=false;
    const ended=new Promise(r=>release=r);
    const show=()=>{if(!revealed){revealed=true;reveal();}};
    const session={finish(){if(stopped)return;stopped=true;show();animations.forEach(a=>a.cancel());timers.forEach(clearTimeout);layer.remove();if(attackSession===session)attackSession=null;release();}};
    attackSession=session;
    const later=ms=>Promise.race([ended,new Promise(r=>{const t=setTimeout(()=>{timers.delete(t);r();},ms/rate);timers.add(t);})]);
    function animate(el,frames,ms) {
      if(stopped)return Promise.resolve();
      const a=el.animate(frames,{duration:ms/rate,easing:'cubic-bezier(.2,.7,.2,1)',fill:'forwards'});animations.add(a);
      return Promise.race([ended,a.finished.catch(()=>{}),later(ms+80)]);
    }
    const locate=impact=>impact.uid==null?document.querySelector(`[data-hud-side="${impact.side}"] .core-orb`):document.querySelector(`[data-unit="${impact.uid}"]`);
    const impacts=(event.impacts||[]).map(impact=>({impact,el:locate(impact)})).filter(x=>x.el).map(x=>({...x,p:point(x.el),rect:x.el.getBoundingClientRect()}));
    const source=document.querySelector(`[data-unit="${event.uid}"]`), target=impacts.find(x=>x.impact.side!==event.actor);
    const srcPoint=source?point(source):null;
    const card=definition(event.n),color=event.overclock?'#ffb742':({FIREWALL:'#24daff',GLITCH:'#fd387f',DEEP:'#3b7cff',CHOIR:'#ffb947'}[card.f]||'#b675ff'),heavy=event.overclock||card.r==='L';
    const surge=(hit)=>{
      if(!target||!srcPoint||reduced())return;
      const p=[srcPoint.x,srcPoint.y],q=[target.p.x,target.p.y];
      VFX.combat(hit?'contact':'wind',hit?q:p,hit?p:q,color,card.f,heavy?1.4:1,(hit?740:260)/rate)
    };
    function ghost(el, rect) {
      const r=rect || el.getBoundingClientRect(), copy=el.cloneNode(true); copy.className+=' attack-ghost'; copy.removeAttribute('data-unit'); copy.removeAttribute('role'); copy.removeAttribute('tabindex');
      copy.querySelectorAll('button').forEach(b=>b.remove());
      copy.querySelectorAll('video').forEach(v=>{const img=document.createElement('img');img.src=v.poster;v.replaceWith(img);});
      Object.assign(copy.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});layer.append(copy);return copy;
    }
    const watchdog=setTimeout(()=>session.finish(),1800);timers.add(watchdog);
    try {
      if(!reduced() && lunge && source && target) {
        surge(false);sfx('slice');
        const from=point(source), dx=(target.p.x-from.x)*.65,dy=(target.p.y-from.y)*.65, copy=ghost(source);
        animate(source,[{transform:'scale(1)'},{transform:'scale(1.07)',offset:.35},{transform:'scale(1)'}],260);
        await animate(copy,[{transform:'translate(0,0)'},{transform:`translate(${-dx*.08}px,${-dy*.08}px) scale(1.04)`,offset:.35},{transform:`translate(${dx}px,${dy}px) scale(.96)`}],260);
        if(stopped)return;copy.remove();
      }
      if(stopped)return;
      surge(true);sound(); show(); if(!reduced()) await later(60);
      for(const {impact,p,el,rect} of impacts) {
        const label=document.createElement('div'); label.className='arena-hit '+(impact.hpDelta>0?'healing':'');
        const words=[];
        if(impact.shieldLost) words.push(impact.shieldBroken?'SHIELD BREAK':'SHIELD −'+impact.shieldLost);
        if(impact.hpDelta) words.push((impact.hpDelta>0?'+':'−')+Math.abs(impact.hpDelta));
        if(impact.destroyed) words.push('DESTROYED');
        label.textContent=words.join(' · '); if(!label.textContent)continue;
        label.style.left=Math.max(65,Math.min(innerWidth-65,p.x))+'px';label.style.top=Math.max(65,Math.min(innerHeight-80,p.y))+'px';layer.append(label);
        if(!reduced()) {
          animate(label,[{opacity:0,transform:'translate(-50%,0) scale(.8)'},{opacity:1,transform:'translate(-50%,-12px) scale(1.06)',offset:.25},{opacity:1,transform:'translate(-50%,-22px)',offset:.7},{opacity:0,transform:'translate(-50%,-32px)'}],570);
          const ring=document.createElement('div');ring.className='arena-hit-ring';ring.style.left=p.x+'px';ring.style.top=p.y+'px';layer.append(ring);
          animate(ring,[{opacity:1,transform:'translate(-50%,-50%) scale(.3)'},{opacity:0,transform:'translate(-50%,-50%) scale(1.5)'}],330);
          if(impact.destroyed) {const copy=ghost(el,rect);animate(copy,[{opacity:.8,filter:'brightness(1.8)',transform:'scale(1)'},{opacity:0,filter:'brightness(.5)',transform:'scale(.7) translateY(15px)'}],330);}
          if(impact.hpDelta<0 || impact.shieldLost) {
            const live=locate(impact);
            if(live) {
              const cardEl=live.classList.contains('sfcard')?live:live.querySelector('.sfcard');
              if(cardEl){cardEl.classList.add('hit');const ht=setTimeout(()=>cardEl.classList.remove('hit'),520);timers.add(ht);}
              if(impact.uid==null) animate(live,[{transform:'scale(1)'},{transform:'scale(1.14)',offset:.3},{transform:'scale(1)'}],300);
              else {const dir=srcPoint&&p.x<srcPoint.x?-1:1;animate(live,[{transform:'translate(0,0)'},{transform:`translate(${dir*9}px,2px)`,offset:.3},{transform:`translate(${dir*-3}px,0)`,offset:.65},{transform:'translate(0,0)'}],300);}
            }
            for(let k=0;k<5;k++){
              const spark=document.createElement('div');spark.className='arena-spark';spark.style.left=p.x+'px';spark.style.top=p.y+'px';layer.append(spark);
              const ang=Math.random()*Math.PI*2,dist=20+Math.random()*30;
              animate(spark,[{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(${Math.cos(ang)*dist}px,${Math.sin(ang)*dist}px) scale(.35)`,opacity:0}],300+Math.random()*140);
            }
          }
        }
      }
      await later(reduced()?160:590);
    } finally {session.finish();}
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelDrag();cancelUnitDrag();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  window.addEventListener('resize',cancel);
  return {bind,attack,cancel,cancelDrag,reset,get active(){return !!attackSession;},get dragging(){return !!drag?.started;}};
})();

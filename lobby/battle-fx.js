/* Short, cancellable board effects. Rules and Legendary movies remain independent. */
globalThis.SFBattleFX = (function battleFXFactory() {
  let current = null;
  let supportLayer = null;
  const colors = { FIREWALL: "#5de4ff", GLITCH: "#f773ed", DEEP: "#4ff0d1", CHOIR: "#ffdb7b", SYSTEM: "#c4b7ff", REWRITTEN: "#39d5ff" };
  const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  function cancel() { current?.finish(); supportLayer?.remove(); supportLayer = null; }
  // Everyday-effect feedback (P6): floating numbers + pulses for heals,
  // cleanses and status changes that are not card plays or attacks — the
  // engine reports them as "support" impacts in the card-play vocabulary.
  async function impacts(list, options = {}) {
    if (!list?.length || document.hidden) return;
    cancel();
    const rate = options.speed === 2 ? 2 : 1;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || !!globalThis.SFUI?.prefs.motion;
    const layer = document.createElement("div");
    layer.className = "battle-fx fx-support";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    supportLayer = layer;
    const words = { heal: "+", damage: "\u2212", shield: "SHIELD", corrupt: "CORRUPTION", cleanse: "CLEANSED", lock: "LOCKED", boost: "AMPLIFIED", relic: "ANCHORED", signal: "RESOLVED" };
    let shown = 0;
    for (const impact of list) {
      const el = impact.uid == null
        ? document.querySelector(`[data-hud-side="${impact.side}"] .core-orb`)
        : document.querySelector(`[data-unit="${impact.uid}"]`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const point = { x: Math.max(35, Math.min(innerWidth - 35, r.left + r.width / 2)), y: Math.max(70, Math.min(innerHeight - 70, r.top + r.height / 2)) };
      const ring = document.createElement("div");
      ring.className = "fx-ring " + impact.kind;
      ring.style.left = point.x + "px";
      ring.style.top = point.y + "px";
      layer.append(ring);
      ring.animate(reduced
        ? [{ transform: "translate(-50%,-50%)", opacity: .9 }, { transform: "translate(-50%,-50%)", opacity: 0 }]
        : [{ transform: "translate(-50%,-50%) scale(.2)", opacity: .9 }, { transform: "translate(-50%,-50%) scale(1.6)", opacity: 0 }], { duration: 520 / rate, easing: "cubic-bezier(.2,.75,.25,1)", fill: "forwards" });
      const label = document.createElement("div");
      label.className = "fx-impact-label " + impact.kind;
      label.style.left = point.x + "px";
      label.style.top = point.y + "px";
      label.textContent = impact.amount ? (words[impact.kind] || "") + impact.amount : (words[impact.kind] || "");
      layer.append(label);
      label.animate(reduced
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ transform: "translate(-50%,-20%)", opacity: 1 }, { transform: "translate(-50%,-150%)", opacity: 0 }],
        { duration: 600 / rate, easing: "cubic-bezier(.2,.75,.25,1)", fill: "forwards" });
      shown++;
    }
    if (!shown) { layer.remove(); if (supportLayer === layer) supportLayer = null; return; }
    await new Promise((resolve) => setTimeout(resolve, 620 / rate));
    if (supportLayer === layer) { layer.remove(); supportLayer = null; }
  }
  async function play(event, options) {
    cancel();
    if (document.hidden) { options.reveal(); return; }
    const { card, face, origin, speed = 1, reveal, sound = () => {} } = options;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || !!globalThis.SFUI?.prefs.motion;
    const rate = speed === 2 ? 2 : 1;
    const layer = document.createElement("div");
    layer.className = `battle-fx fx-${card.t.toLowerCase()}`;
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--fx-color", colors[card.f] || colors.SYSTEM);
    document.body.append(layer);
    const animations = new Set(), timers = new Set();
    let stopped = false, revealed = false, release;
    const showBoard = () => { if (!revealed) { revealed = true; reveal(); } };
    const ended = new Promise((resolve) => { release = resolve; });
    const session = {
      finish() {
        if (stopped) return;
        stopped = true;
        animations.forEach((a) => a.cancel());
        timers.forEach(clearTimeout);
        layer.remove();
        document.removeEventListener("visibilitychange", onVisibility);
        if (current === session) current = null;
        release();
      },
    };
    current = session;
    function onVisibility() { if (document.hidden) session.finish(); }
    document.addEventListener("visibilitychange", onVisibility);
    function later(ms) {
      return Promise.race([ended, new Promise((resolve) => {
        const id = setTimeout(() => { timers.delete(id); resolve(); }, ms / rate);
        timers.add(id);
      })]);
    }
    function animate(node, frames, ms, easing = "cubic-bezier(.2,.75,.25,1)") {
      if (stopped || !node?.animate) return Promise.resolve();
      const a = node.animate(frames, { duration: ms / rate, easing, fill: "forwards" });
      animations.add(a);
      return Promise.race([ended, later(ms + 100), a.finished.catch(() => {})]).finally(() => {
        animations.delete(a);
        a.cancel();
      });
    }
    function node(cls, point, text) {
      const el = document.createElement("div");
      el.className = cls;
      if (point) { el.style.left = point.x + "px"; el.style.top = point.y + "px"; }
      if (text) el.textContent = text;
      layer.append(el);
      return el;
    }
    function pulse(point, kind = "impact") {
      const ring = node("fx-ring " + kind, point);
      animate(ring, [{ transform: "translate(-50%,-50%) scale(.2)", opacity: .9 }, { transform: "translate(-50%,-50%) scale(1.6)", opacity: 0 }], 520);
      for (let i = 0; i < 10; i++) {
        const spark = node("fx-spark", point), angle = i * Math.PI / 5;
        animate(spark, [{ transform: "translate(-50%,-50%)", opacity: 1 }, { transform: `translate(${Math.cos(angle) * 74}px,${Math.sin(angle) * 58}px) scale(.2)`, opacity: 0 }], 400 + i * 9);
      }
    }
    function beam(from, to) {
      const el = node("fx-beam", from);
      el.style.width = Math.hypot(to.x - from.x, to.y - from.y) + "px";
      el.style.rotate = Math.atan2(to.y - from.y, to.x - from.x) + "rad";
      animate(el, [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(1)", opacity: .95, offset: .4 }, { transform: "scaleX(1)", opacity: 0 }], 400);
    }
    const field = document.querySelector(`[data-field-side="${event.actor}"]`);
    const hud = document.querySelector(`[data-hud-side="${event.actor}"]`);
    // Relic strip can be empty/zero-height before its first installation.
    const landing = card.t === "C" ? field?.querySelector(".combat-empty") || field :
      card.t === "R" ? hud :
      event.targetUid != null ? document.querySelector(`[data-unit="${event.targetUid}"]`) || field : field;
    const clampPoint = (p) => ({ x: Math.max(35, Math.min(innerWidth - 35, p.x)), y: Math.max(70, Math.min(innerHeight - 70, p.y)) });
    const watchdog = setTimeout(() => { showBoard(); session.finish(); }, 2200);
    timers.add(watchdog);
    try {
      if (landing && !reduced) landing.scrollIntoView({ block: "nearest", behavior: "instant" });
      const destination = clampPoint(landing ? center(landing.getBoundingClientRect()) : { x: innerWidth / 2, y: innerHeight * .4 });
      const from = origin ? clampPoint(center(origin)) : clampPoint({ x: innerWidth / 2, y: event.actor === options.viewer ? innerHeight - 100 : 100 });
      const stage = { x: innerWidth / 2, y: Math.max(135, Math.min(innerHeight - 135, destination.y + (card.t === "C" ? 60 : 0))) };
      const status = node("fx-announcement", { x: innerWidth / 2, y: Math.max(48, stage.y - 126) }, `${options.viewer === event.actor ? "" : "OPPONENT · "}${card.t === "C" ? "DEPLOY" : card.t === "P" ? "PROTOCOL" : "RELIC ONLINE"} · ${card.name}`);
      if (reduced) {
        showBoard();
        await later(140);
        return;
      }
      const ghost = node("fx-card hand-card r" + card.r);
      ghost.style.setProperty("--card-accent", colors[card.f] || colors.SYSTEM);
      ghost.innerHTML = face;
      const place = (p, scale = 1, angle = 0) => `translate(${p.x - 58}px,${p.y - 102}px) rotate(${angle}deg) scale(${scale})`;
      ghost.style.transform = place(stage);
      await animate(ghost, [{ transform: place(from, .75, -9), opacity: .5 }, { transform: place(stage, 1.06, 2), opacity: 1, offset: .8 }, { transform: place(stage), opacity: 1 }], 310);
      if (stopped) return;
      sound(card.t === "P" ? "beam" : "deploy");
      if (card.t === "C") {
        await animate(ghost, [{ transform: place(stage) }, { transform: place(destination, .55, -3), opacity: .85 }], 250);
        if (stopped) return;
        ghost.remove();
        showBoard();
        pulse(destination);
        const unit = document.querySelector(`[data-unit="${event.uid}"]`);
        if (unit) animate(unit, [{ transform: "scale(.86)", filter: "brightness(1.7)" }, { transform: "scale(1.04)", filter: "brightness(1.2)", offset: .45 }, { transform: "scale(1)", filter: "brightness(1)" }], 360);
        // Query again after reveal: renderBattle replaces the field DOM.
        const newField = document.querySelector(`[data-field-side="${event.actor}"]`);
        if (newField) animate(newField, [{ transform: "translateY(0)" }, { transform: "translateY(3px)", offset: .25 }, { transform: "translateY(-1px)", offset: .55 }, { transform: "translateY(0)" }], 230);
      } else {
        const targets = (event.impacts || []).map((impact) => ({
          impact,
          el: impact.uid == null ? document.querySelector(`[data-hud-side="${impact.side}"] .core-orb`) : document.querySelector(`[data-unit="${impact.uid}"]`),
        })).filter((x) => x.el);
        const points = targets.map(({ impact, el }) => ({ impact, point: clampPoint(center(el.getBoundingClientRect())) }));
        if (!points.length) points.push({ impact: { kind: card.t === "R" ? "relic" : "signal" }, point: destination });
        const sigil = node("fx-sigil", stage, card.t === "R" ? "⬡" : "✧");
        animate(sigil, [{ transform: "translate(-50%,-50%) rotate(-50deg) scale(.5)", opacity: 0 }, { transform: "translate(-50%,-50%) rotate(35deg) scale(1.5)", opacity: .85 }, { transform: "translate(-50%,-50%) rotate(70deg) scale(1.8)", opacity: 0 }], 600);
        points.forEach(({ point }) => beam(stage, point));
        await animate(ghost, [{ transform: place(stage), opacity: 1 }, { transform: place(card.t === "R" ? destination : stage, card.t === "R" ? .25 : 1.13), opacity: 0, filter: "brightness(2)" }], 320);
        if (stopped) return;
        ghost.remove();
        showBoard();
        for (const { impact, point } of points) {
          pulse(point, impact.kind);
          const words = { heal: "+", damage: "−", shield: "SHIELD", corrupt: "CORRUPTION", cleanse: "CLEANSED", lock: "LOCKED", boost: "AMPLIFIED", relic: "ANCHORED", signal: "RESOLVED" };
          const label = node("fx-impact-label " + impact.kind, point, impact.amount ? words[impact.kind] + impact.amount : words[impact.kind]);
          animate(label, [{ transform: "translate(-50%,-20%)", opacity: 1 }, { transform: "translate(-50%,-150%)", opacity: 0 }], 600);
        }
      }
      await later(430);
      status.remove();
    } finally {
      if (!stopped) showBoard();
      session.finish();
    }
  }
  return { play, cancel, impacts, get active() { return !!current; } };
})();

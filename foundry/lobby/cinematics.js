/* One cinematic player, retained across renders. Direct media URLs preserve range
 * requests and browser caching; no unreleased object URLs or full-video blob fetches.
 *
 * Legendary attacks play the attacker's own cinematic attack scene, whatever
 * the target — with the attacker's signature sound. (v106, Ryan's call: the
 * pre-rendered Legendary-vs-Legendary clash films and the staged-duel scene
 * were removed; the per-Legendary attack scenes are the only cinematics.) */
(function (root) {
  "use strict";
  let active = null;
  function keyOf(card) {
    return card.n === 0 ? "the-eleventh-day" : card.art;
  }
  const SIG = {
    "aegis-prime": "sigAegis", "primwall": "sigPrimwall", "heliodor": "sigHeliodor",
    "moth-exe": "sigMoth", "requiem-prime": "sigRequiem", "nullharvest": "sigNullharvest",
    "the-drowned-root": "sigRoot", "grandfathom": "sigGrandfathom", "pressure-saint": "sigPressure",
    "mother-of-echoes": "sigEchoes", "the-first-hymn": "sigFirstHymn", "saint-frequency": "sigSaintFreq",
    "the-eleventh-day": "sigEleventh", "saint-of-small-hours": "sigSaint",
  };
  function sigName(card) { return SIG[keyOf(card)] || null; }
  const FACTION_COLOR = { FIREWALL: "#f5c544", GLITCH: "#ff4fd8", DEEP: "#39d5ff", CHOIR: "#b78cff", SYSTEM: "#e8e8f2" };
  const FACTION_HIT = { FIREWALL: "slam", GLITCH: "bolt", DEEP: "wave", CHOIR: "beam", SYSTEM: "hitBig" };
  function playSfx(name) { try { root.sfx?.(name); } catch { /* audio is garnish */ } }
  function plan(attacker, target) {
    const atkUrl = root.SF_ATK?.[keyOf(attacker)] || null;
    if (atkUrl)
      return { clash: false, kind: "solo", beats: [{ url: atkUrl, from: 0, to: Infinity, label: attacker.name + " — " + (attacker.an || "ATTACK") }] };
    const legacy = root.SF_CLASH?.[keyOf(attacker)] || null;
    if (legacy)
      return { clash: false, kind: "solo", beats: [{ url: legacy, from: 0, to: Infinity, label: attacker.name + " — " + (attacker.an || "ATTACK") }] };
    return { clash: false, kind: "none", beats: [] };
  }
  function source(attacker, target) {
    const p = plan(attacker, target);
    return { url: p.beats[0]?.url || null, clash: p.clash };
  }
  function cancel() {
    if (active) active.finish("cancelled");
  }
  function play(attacker, target, { enabled = true, speed = 1 } = {}) {
    const media = plan(attacker, target);
    if (!enabled || !(attacker.r === "L" || attacker.secret))
      return Promise.resolve("disabled");
    if (!media.beats.length) return Promise.resolve("disabled");
    const sig = sigName(attacker);
    if (sig) playSfx(sig);
    cancel();
    return new Promise((resolve) => {
      const box = document.querySelector("#cine"),
        v = document.querySelector("#cine-video"),
        poster = document.querySelector("#cine-poster"),
        banner = document.querySelector("#cine-banner"),
        retry = document.querySelector("#cine-retry"),
        status = document.querySelector("#cine-status"),
        skip = document.querySelector("#cine-skip");
      const prior = document.activeElement;
      let timer,
        beatTimer,
        flashTimer,
        finished = false,
        beatIndex = 0;
      function finish(reason) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        clearInterval(beatTimer);
        clearTimeout(flashTimer);
        v.pause();
        v.removeAttribute("src");
        v.load();
        v.onended = v.onerror = v.onplaying = v.onwaiting = v.onloadedmetadata = null;
        v.style.filter = "";
        retry.onclick = null;
        skip.onclick = null;
        box.classList.add("hidden");
        active = null;
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("visibilitychange", onVisibility);
        if (prior?.isConnected) prior.focus?.();
        resolve(reason);
      }
      function onKey(e) {
        if (e.key === "Escape") finish("skipped");
        if (e.key === "Tab") {
          e.preventDefault();
          (document.activeElement === skip && !retry.hidden
            ? retry
            : skip
          ).focus();
        }
      }
      function stalled(message) {
        status.textContent = message;
        retry.hidden = false;
      }
      function onVisibility() {
        if (!document.hidden || finished) return;
        v.pause();
        clearTimeout(timer);
        box.classList.remove("playing");
        stalled("Animation paused while you were away. Tap Play animation or Skip.");
      }
      function kick() {
        if (document.hidden) { onVisibility(); return; }
        retry.hidden = true;
        status.textContent = "Loading Legendary attack…";
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.playbackRate = speed;
        let p;
        try {
          p = v.play();
        } catch {
          stalled("Tap Play animation to allow video playback.");
          return;
        }
        p?.catch(() => {
          if (!finished)
            stalled("Your browser paused the video. Tap Play animation.");
        });
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (!finished)
            stalled(
              "Video is taking longer to load. Retry or skip to continue.",
            );
        }, 12000);
      }
      function flash() {
        v.style.filter = "brightness(1.8) saturate(1.25)";
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => { v.style.filter = ""; }, 110);
      }
      function watchBeat() {
        clearInterval(beatTimer);
        const beat = media.beats[beatIndex];
        if (!isFinite(beat.to)) return; // plays to the 'ended' event
        beatTimer = setInterval(() => {
          if (finished) return;
          if (v.currentTime >= beat.to) advance();
        }, 80);
      }
      function advance() {
        clearInterval(beatTimer);
        if (beatIndex + 1 >= media.beats.length) { finish("ended"); return; }
        beatIndex++;
        flash();
        loadBeat();
      }
      function loadBeat() {
        const beat = media.beats[beatIndex];
        banner.textContent = media.clash
          ? "LEGENDARY CLASH — " + beat.label
          : beat.label;
        box.classList.remove("playing");
        v.onloadedmetadata = () => {
          if (finished) return;
          const dur = v.duration || 0;
          if (dur > 0) {
            if (beat.from >= dur) beat.from = Math.max(0, dur * 0.4);
            if (isFinite(beat.to) && beat.to > dur) beat.to = dur;
            if (beat !== media.beats[beatIndex]) return;
          }
          try { v.currentTime = beat.from; } catch { /* seek is best-effort */ }
          kick();
          watchBeat();
        };
        v.preload = "auto";
        v.src = beat.url;
        v.load();
      }
      active = { finish };
      box.classList.remove("hidden");
      poster.src = root.SF_ART?.[attacker.art] || "";
      retry.hidden = true;
      skip.onclick = () => finish("skipped");
      retry.onclick = () => {
        if (v.error) v.load();
        kick();
      };
      v.onplaying = () => {
        if (document.hidden) { onVisibility(); return; }
        clearTimeout(timer);
        status.textContent = "";
        retry.hidden = true;
        box.classList.add("playing");
      };
      v.onended = () => {
        if (beatIndex + 1 < media.beats.length) advance();
        else {
          box.classList.remove("playing");
          finish("ended");
        }
      };
      v.onerror = () => {
        box.classList.remove("playing");
        stalled(
          "This animation could not load. Retry, or skip to keep playing.",
        );
      };
      v.onwaiting = () => {
        status.textContent = "Buffering…";
      };
      document.addEventListener("keydown", onKey);
      document.addEventListener("visibilitychange", onVisibility);
      skip.focus();
      loadBeat();
    });
  }
  root.SFCinematics = { source, plan, play, cancel, sigName };
  if (typeof module !== "undefined") module.exports = root.SFCinematics;
})(globalThis);

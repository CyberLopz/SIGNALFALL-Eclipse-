/* SIGNALFALL — standalone repo build. Vanilla JS, localStorage saves.
   Economy/rules mirror the live game's verified constants (see cards.js). */
"use strict";
const $ = (s) => document.querySelector(s);
const OPTIC =
  '<svg class="optic" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.8"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2v3.2M12 18.8V22M2 12h3.2M18.8 12H22"/></svg>';
const $$ = (s) => [...document.querySelectorAll(s)];
const CARD = {};
SF_CARDS.forEach((c) => (CARD[c.n] = c));
const RAR_NAME = {
  C: "Common",
  U: "Uncommon",
  R: "Rare",
  L: "Legendary",
  SR: "Secret Rare",
};
const FAC_ICON = {
  FIREWALL: "🛡",
  GLITCH: "🦋",
  DEEP: "🌊",
  CHOIR: "🔔",
  SYSTEM: "⚙",
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rnd(arr.length)];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function esc(s) {
  return String(s).replace(
    /[&<>"]/g,
    (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m],
  );
}
function toast(msg, ms = 2600) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), ms);
}

/* ================= PROFILE (local adapter for the 11 actions) ================= */
const SAVE_KEY = "eclipse_pilot_v1";
const RECOVERY_KEY = "eclipse_pilot_backup";
let S = null,
  onlineUser = null,
  saveTimer = null,
  saveFailed = false,
  preferencesDirty = false,
  onlineAvailable = false;
const PROFILE = globalThis.SFProfile, catalog=PROFILE.catalog;
function defaultProfile() {
  // Route creation through migrate so launch grants (e.g. the two First
  // Transmission welcome packs) land on brand-new profiles too.
  return PROFILE.migrate(PROFILE.fresh());
}
function save() {
  try {
    if (!onlineUser) {
      const serialized = JSON.stringify(S);
      localStorage.setItem(SAVE_KEY, serialized);
      localStorage.setItem(RECOVERY_KEY, serialized);
      queueBackup();
    }
    saveFailed = false;
  } catch (e) {
    if (!saveFailed) {
      saveFailed = true;
      toast("Storage is unavailable. Export a backup before closing.", 8000);
    }
  }
  if (onlineUser) {
    preferencesDirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(
      () =>
        flushPreferences().catch((e) =>
          toast("Could not sync preferences: " + e.message),
        ),
      500,
    );
  }
}
async function flushPreferences() {
  if (!onlineUser || !preferencesDirty) return;
  clearTimeout(saveTimer);
  const prefs = {
    settings: clone(S.settings),
    customDecks: clone(S.customDecks),
    activeCustomDeckId: S.activeCustomDeckId,
    prints: clone(S.prints),
  };
  preferencesDirty = false;
  try {
    await api("/profile/preferences", prefs);
  } catch (e) {
    preferencesDirty = true;
    throw e;
  }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null && localStorage.getItem(RECOVERY_KEY) === null) S = defaultProfile();
    else S = PROFILE.migrate(JSON.parse(raw));
  } catch (e) {
    try {
      S = PROFILE.migrate(JSON.parse(localStorage.getItem(RECOVERY_KEY)));
      toast("Recovered your previous valid save.", 6000);
    } catch {
      // save() below overwrites both slots, so set the unreadable data aside first.
      try {
        const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(RECOVERY_KEY);
        if (raw) localStorage.setItem("eclipse_pilot_damaged", raw);
      } catch {}
      S = defaultProfile();
      toast(
        "Save could not be read. A copy is in Settings. Import a backup to recover progress.",
        8000,
      );
    }
  }
  PROFILE.evaluate(S);
  PROFILE.rollover(S);
  restoreMatchHistory();
  save();
}
function questRollover() {
  PROFILE.rollover(S);
}
function questProgress(id, by, deferSave=false) {
  if (PROFILE.progress(S, id, by)) {
    const q = (PROFILE.quests(S.questDate) || []).find((x) => x.id === id);
    battleQuests.push(q ? q.name : id);
    if (matchLog && Array.isArray(matchLog.quests)) matchLog.quests.push(q ? q.name : id);
    toast("Quest complete \u2014 +30 credits");
    sfx("confirm");
  }
  if(!deferSave)save();
  renderWallet();
}
function ownedCount(n, v) {
  return v ? S.collection[n]?.[v] || 0 : PROFILE.count(S, n);
}
function grantCard(n, v) {
  PROFILE.grant(S, n, v);
}
function grantDeck(id) {
  PROFILE.starter(S, id);
}
async function mutateProfile(action, payload = {}, packRandom = Math.random) {
  if (onlineUser) {
    await flushPreferences();
    const r = await api("/profile/action", { action, ...payload });
    if (action === "open") PROFILE.validatePulls(payload.product, r.result);
    adoptServerProfile(r.profile);
    renderWallet();
    return r.result;
  }
  let result;
  if (action === "choose") PROFILE.choose(S, payload.id);
  if (action === "buy") PROFILE.buy(S, payload.product);
  if (action === "open") result = PROFILE.open(S, packRandom, payload.product);
  if (action === "craft") PROFILE.craft(S, payload.n);
  if (action === "newRun") PROFILE.newRun(S);
  if (action === "newPlusRun") PROFILE.newPlusRun(S);
  if (action === "upgrade") PROFILE.upgrade(S, payload.id);
  if (action === "identity") PROFILE.setIdentity(S, payload.patch);
  save();
  renderWallet();
  return result;
}
async function chooseDeck(id) {
  await mutateProfile("choose", { id });
}
function activeDeckList() {
  const d = S.customDecks.find((d) => d.id === S.activeCustomDeckId);
  if (d && !SFEngine.validateDeck(d.cards, S.collection).length)
    return { name: d.name, cards: d.cards.slice(), custom: true };
  if (S.chosenDeck)
    return {
      ...SF_DECKS[S.chosenDeck],
      cards: SF_DECKS[S.chosenDeck].cards.slice(),
      custom: false,
    };
  return null;
}
async function buyPack(product) {
  try {
    await mutateProfile("buy", { product });
    return true;
  } catch (e) {
    toast(e.message);
    return false;
  }
}
async function openPack(product, packRandom) {
  try {
    const aurora = PROFILE.CORES.find(c => c.id === "aurora"), had = aurora.test(S);
    const pulls = await mutateProfile("open", { product }, packRandom);
    if (!had && aurora.test(S)) toast("Aurora Core unlocked • Equip it in Player Profile");
    return pulls;
  } catch (e) {
    toast(e.message);
    return null;
  }
}
async function craftCard(n) {
  try {
    await mutateProfile("craft", { n });
    checkUnlocks();
    return true;
  } catch (e) {
    toast(e.message);
    return false;
  }
}
/* ---- match history + diagnostics (v75) ----
   Every real match (not lessons, not the tutorial) leaves a record in
   S.matchHistory: result, mode, decks/factions, turns, the corrected
   end-of-match statistics and the full action sequence. A record exports
   as a "Report a problem" JSON: build version, seed and actions — with no
   names, credentials or opponent identity (a friend's deck list is never
   exported; faction only). */
let matchLog = null, lastReport = null, buildPromise = null;
function captureBuild() {
  if (!buildPromise)
    buildPromise = Promise.resolve("eclipse-2");
  return buildPromise;
}
function beginMatchLog(seed, matchId = null, first = null) {
  matchLog = { seed: seed ?? null, matchId, first, build: null, recorded: false, quests: [], actions: [] };
  lastReport = null;
  battleQuests = [];
  lastReward = null;
  networkReward = null;
  captureBuild().then((v) => { if (matchLog && !matchLog.build) matchLog.build = v; });
}
/* v79: restore the match log that persistBattle stored next to a battle
   snapshot. A snapshot with no usable log (a pre-v79 save, or a log whose
   seed was lost) resumes with an explicitly INCOMPLETE log: the match
   still finishes and is recorded, but its report is marked
   non-replayable rather than claiming a recording that lacks its start. */
function restoreBattleLog() {
  const bl = S.battleLog;
  if (bl && Number.isSafeInteger(bl.seed) && Array.isArray(bl.actions) && !bl.incomplete) {
    matchLog = {
      seed: bl.seed,
      matchId: null,
      first: bl.first ?? null,
      build: bl.build || null,
      recorded: false,
      quests: Array.isArray(bl.quests) ? bl.quests.slice() : [],
      actions: bl.actions.slice(),
    };
    battleQuests = matchLog.quests.slice();
    if (!matchLog.build)
      captureBuild().then((v) => { if (matchLog && !matchLog.build) matchLog.build = v; });
  } else {
    matchLog = { seed: null, matchId: null, first: null, build: null, recorded: false, quests: [], actions: [], incomplete: true };
  }
}
/* v79: match history gets its own local store, keyed to the account
   identity and kept OUT of the profile/preference sync path. While
   signed in, save() writes no local profile at all and server profile
   responses replace S wholesale — history recorded only in S was lost on
   reload and could be erased by any later profile response. The store is
   authoritative for history; S.matchHistory mirrors it while playing. */
function persistMatchHistory() {
  try {
    localStorage.setItem(
      PROFILE.historyKey(onlineUser?.username),
      JSON.stringify(PROFILE.sanitizeHistory(S.matchHistory || [])),
    );
  } catch {}
}
let deckStats = {};
function saveDeckStats() {
  try {
    localStorage.setItem(PROFILE.deckStatsKey(onlineUser?.username), JSON.stringify(deckStats));
  } catch {}
}
function restoreMatchHistory() {
  if (!S) return;
  try {
    const raw = localStorage.getItem(PROFILE.historyKey(onlineUser?.username));
    const stored = raw ? JSON.parse(raw) : [];
    S.matchHistory = PROFILE.mergeHistory(stored, S.matchHistory || []);
  } catch {
    S.matchHistory = PROFILE.sanitizeHistory(S.matchHistory || []);
  }
  try {
    const statsKey = PROFILE.deckStatsKey(onlineUser?.username);
    const rawStats = localStorage.getItem(statsKey);
    if (rawStats == null) {
      /* v85 one-time backfill: persistent totals began at v84, so a
         device upgrading with recorded history would show an empty
         all-time panel beside a full recent one. Fold the recorded
         history in once; the store existing at all marks it done. */
      deckStats = PROFILE.backfillDeckStats(S.matchHistory || [], S.customDecks || []);
      saveDeckStats();
    } else deckStats = PROFILE.sanitizeDeckStats(JSON.parse(rawStats || "{}"));
  } catch {
    deckStats = {};
  }
}
/* v80: EVERY server profile replacement goes through here. Server
   profiles carry no match history (it lives in its own local store), so
   any bare `S = serverProfile` — a buy, a craft, a trade, a sign-in —
   emptied the in-memory history until the next reload. Adopting the
   profile and restoring history is one indivisible step. */
function adoptServerProfile(profile) {
  S = profile;
  restoreMatchHistory();
  return S;
}
function logMatchAction(actor, a, ai = false) {
  if (!matchLog || !B || B.academy) return;
  if (!a) { matchLog.actions.push({ actor, ai: true }); return; }
  const clean = { type: a.type };
  for (const k of ["handIndex", "n", "uid", "targetUid", "targetUid2", "allyUid", "overclock", "indices"]) if (a[k] !== undefined) clean[k] = a[k];
  // Local AI actions are logged IN FULL (flagged ai) — without them a local
  // report could never replay its own match. Bare {ai:true} markers remain
  // only for server turns the client never saw.
  matchLog.actions.push(ai ? { actor, ai: true, a: clean } : { actor, a: clean });
}
/* The match-start record both the history entry and a mid-battle problem
   report are built from — one definition, so a partial report describes
   the same match the finished entry will. */
function matchStartRecord() {
  return {
    v: 1,
    first: matchLog?.first ?? null,
    build: matchLog?.build || "unknown",
    rules: SFEngine.RULES_VERSION,
    campaignNode: B.campaignNode || null,
    modifier: B.modifier || null,
    modifier2: B.modifier2 || null,
    plusCycle: B.plusCycle || 0,
    trialDeck: !!B.trialDeck,
    starter:B.starter||null,
    aiDeckId: B.aiDeckId || null,
    boons: B.boons ? B.boons.slice() : [],
  };
}
/* The LOCAL player's starting deck, from the one source that is correct
   for the mode being recorded. B.playerCards is the engine's decks[0] —
   in a friend duel that is the HOST's list on both clients, so a guest
   was credited with the host's deck (a GLITCH guest recorded as
   FIREWALL). The server strips playerCards from its match view entirely
   and returns the authenticated player's own list separately. */
function localDeckCards() {
  if (networkMatch?.kind === "p2p") return (p2p?.myCards || []).slice();
  if (networkMatch) return (networkMatch.myDeck || []).slice();
  return (B?.playerCards || []).slice();
}
function pushMatchHistory() {
  if (!B || B.academy || B.tutorial) return;
  S.matchHistory ||= [];
  const pvp = networkMatch?.kind === "p2p";
  const server = !!networkMatch && !pvp;
  const myCards = localDeckCards();
  const mode = B.campaignNode ? "campaign" : pvp ? "p2p" : server ? "server" : "ai";
  const entry = {
    at: Date.now(),
    mode,
    result: B.winner === -1 ? "D" : B.winner === meIndex ? "W" : "L",
    turns: B.sides[meIndex].turn,
    myFaction: PROFILE.deckFaction(myCards) || "SYSTEM",
    myDeck: myCards.slice(),
    foe: pvp ? "Friend duel" : server ? "Server match" : SF_DECKS[B.aiDeckId]?.name || "AI opponent",
    foeFaction: pvp ? PROFILE.deckFaction(p2p?.foeCards) || null : null,
    foeDeck: !pvp && !server && SF_DECKS[B.aiDeckId] ? SF_DECKS[B.aiDeckId].cards.slice() : null,
    stats: B.stats ? [{ ...B.stats[meIndex] }, { ...B.stats[1 - meIndex] }] : null,
    seed: matchLog?.seed ?? null,
    start: matchStartRecord(),
    // v79: the recorded final state — a replay must reproduce THIS, not
    // just the winner and turn count, before it may claim REPRODUCED.
    final: B.sides && B.stats
      ? (() => {
          const digest = SFEngine.finalDigest(B);
          return digest
            ? { cores: [Math.max(0, B.sides[0].core), Math.max(0, B.sides[1].core)], digest, dv: SFEngine.DIGEST_VERSION }
            : null;
        })()
      : null,
    // A recording is replayable only if its log is complete from the
    // match start: a resumed battle whose log was lost (pre-v79 save)
    // records its result but never claims to be replayable.
    replayable:
      (mode === "ai" || mode === "campaign") &&
      !!matchLog &&
      Number.isSafeInteger(matchLog.seed) &&
      !matchLog.incomplete &&
      (matchLog.actions?.length || 0) <= PROFILE.ACTIONS_LIMIT,
    incomplete:
      !!matchLog?.incomplete ||
      (matchLog?.actions?.length || 0) > PROFILE.ACTIONS_LIMIT,
    actions: matchLog ? matchLog.actions.slice() : [],
  };
  S.matchHistory.unshift(entry);
  if (S.matchHistory.length > 20) S.matchHistory.length = 20;
  lastReport = entry;
  persistMatchHistory();
  save();
  deckStats = PROFILE.recordDeckStat(deckStats, entry, S.customDecks || []);
  saveDeckStats();
}
async function buildMatchReport(entry) {
  return {
    kind: "SIGNALFALL match report", build: entry.start?.build || (await captureBuild()), exportedAt: new Date().toISOString(),
    mode: entry.mode, result: entry.result, turns: entry.turns, seed: entry.seed,
    start: entry.start || null, replayable: entry.replayable === true,
    myFaction: entry.myFaction, myDeck: entry.myDeck,
    foe: entry.foe, foeFaction: entry.foeFaction, foeDeck: entry.foeDeck,
    stats: entry.stats, final: entry.final || null, actions: entry.actions, client: navigator.userAgent,
  };
}
/* v81: the same report shape for a match still in progress — the log so
   far, a snapshot of the live state, and honest flags (partial, never
   replayable). A problem that happens mid-battle no longer has to wait
   for the match to end to be reportable. */
function partialMatchReport() {
  if (!B) return null;
  const pvp = networkMatch?.kind === "p2p";
  const server = !!networkMatch && !pvp;
  const myCards = localDeckCards();
  return {
    kind: "SIGNALFALL match report",
    build: matchLog?.build || "unknown",
    exportedAt: new Date().toISOString(),
    mode: B.campaignNode ? "campaign" : pvp ? "p2p" : server ? "server" : "ai",
    result: null,
    partial: true,
    incomplete: true,
    replayable: false,
    turns: B.sides[meIndex].turn,
    seed: matchLog?.seed ?? null,
    start: matchStartRecord(),
    myFaction: PROFILE.deckFaction(myCards) || "SYSTEM",
    myDeck: myCards.slice(),
    foe: pvp ? "Friend duel" : server ? "Server match" : SF_DECKS[B.aiDeckId]?.name || "AI opponent",
    foeFaction: pvp ? PROFILE.deckFaction(p2p?.foeCards) || null : null,
    foeDeck: !pvp && !server && SF_DECKS[B.aiDeckId] ? SF_DECKS[B.aiDeckId].cards.slice() : null,
    stats: B.stats ? [{ ...B.stats[meIndex] }, { ...B.stats[1 - meIndex] }] : null,
    final: null,
    state: {
      phase: B.phase,
      active: B.active,
      cores: [Math.max(0, B.sides[0].core), Math.max(0, B.sides[1].core)],
      digest: SFEngine.finalDigest(B),
      dv: SFEngine.DIGEST_VERSION,
    },
    actions: matchLog ? matchLog.actions.slice() : [],
    client: navigator.userAgent,
  };
}
/* v81: the feedback shortcut — one modal, reachable from the battle
   toolbar and the results screen. Downloads a problem bundle: the
   player's words, the build, and the match report (finished entry or
   live partial) already attached. */
let feedbackWhere = null, feedbackBoard = null, feedbackReport = null;
/* A readable snapshot of the board, captured the moment Report is
   opened — the situation the player is describing, frozen before any
   later AI action can change it. The foe's hand stays a count: their
   cards are not the reporter's to share. */
function boardSnapshot() {
  if (!B) return null;
  const nameOf = (n) => (n === 0 ? SF_SECRET : SF_CARDS.find((c) => c.n === n))?.name || "card " + n;
  const unit = (u) => ({ name: nameOf(u.n), hp: u.hp, maxhp: u.maxhp, corr: u.corr || 0, shield: u.shield || 0, depth: u.depth || 0, sick: !!u.sick, quar: !!u.quar });
  const side = (i, mine) => ({
    core: Math.max(0, B.sides[i].core),
    turn: B.sides[i].turn,
    signal: B.sides[i].signal,
    bw: B.sides[i].bw,
    hand: mine ? B.sides[i].hand.map(nameOf) : B.sides[i].hand.length,
    field: B.sides[i].field.map(unit),
  });
  return { mine: side(meIndex, true), foe: side(1 - meIndex, false) };
}
function openFeedback(where) {
  feedbackWhere = where;
  feedbackBoard = where === "battle" ? boardSnapshot() : null;
  /* v84: the partial report is captured NOW, in the same moment as the
     board — previously the board froze at open while the recording was
     built at send, so the two could describe different positions. */
  feedbackReport = null;
  if (where === "battle") {
    feedbackReport = partialMatchReport();
    if (feedbackReport && feedbackBoard) feedbackReport.board = feedbackBoard;
  }
  $("#fb-text").value = "";
  $("#fb-context").textContent =
    where === "battle" && B
      ? `This battle, turn ${B.sides[meIndex].turn} — the recording and board from the moment you tapped Report will be attached.`
      : "The finished match's recording and final state will be attached.";
  $("#feedback").classList.remove("hidden");
  $("#fb-text").focus({ preventScroll: true });
}
function closeFeedback() {
  $("#feedback").classList.add("hidden");
  feedbackWhere = null;
  feedbackBoard = null;
  feedbackReport = null;
}
async function sendFeedback() {
  const description = $("#fb-text").value.trim().slice(0, 500);
  const match =
    feedbackWhere === "battle"
      ? feedbackReport
      : lastReport
        ? await buildMatchReport(lastReport)
        : null;
  const bundle = {
    kind: "SIGNALFALL problem report",
    build: await captureBuild(),
    exportedAt: new Date().toISOString(),
    where: feedbackWhere || "results",
    description,
    match,
    client: navigator.userAgent,
  };
  const text = JSON.stringify(bundle, null, 1);
  try { await navigator.clipboard.writeText(text); } catch {}
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = "signalfall-problem-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  closeFeedback();
  toast("Problem report downloaded (and copied to clipboard). Send the file with your message.");
}
async function exportMatchReport(entry) {
  if (!entry) return;
  const report = await buildMatchReport(entry);
  const text = JSON.stringify(report, null, 1);
  try { await navigator.clipboard.writeText(text); } catch {}
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = "signalfall-match-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast("Match report downloaded (and copied to clipboard). Send it with your bug report.");
}
let lastReward = null, networkReward = null, battleQuests = [];
function recordMatch(won, trial, extra = {}) {
  lastReward = PROFILE.result(S, { won, trial, ...extra });
  if (lastReward) lastReward.quests = [...(lastReward.quests || []), ...battleQuests];
  save();
  renderWallet();
  const got = checkUnlocks();
  if (lastReward && got && got.length) lastReward.unlocks = got.map((a) => a.name);
}
function preferredPrint(n) {
  const v = S.prints[n];
  if (v && ownedCount(n, v)) return v;
  const foil=Breach.edition(n);
  if (foil && ownedCount(n,foil.skin)) return foil.skin;
  if (ownedCount(n, "fa")) return "fa";
  if (ownedCount(n, "holo")) return "holo";
  if (ownedCount(n, "secret")) return "secret";
  return n === 0 ? "secret" : "std";
}

/* ================= AUDIO ================= */
const AUD = "../audio/";
let bgmMode = "", lobbyScore, victoryMusic;
function equippedArena(){
  return PROFILE.FIELDS.find(c=>c.id===identityOf().field&&c.test(S))?.id||'harbor'
}
function arenaMusic(){
  const id=equippedArena();
  return id==="harbor"?"citadel":id==="hollow"?"celestial":id
}
function stopVictory(){
  if(!victoryMusic)return;
  const clip=victoryMusic;victoryMusic=null;clip.pause();applyMusicVol()
}
// The friend board runs in this window. Local battles own a separate audio
// context inside their frame and hand the career verdict back to the lobby.
function syncLobbyScore(){
  if(!window.AudioContext||!B||B.over||window.eclipseView||currentScreen!=='battle')return;
  if(!lobbyScore){
    const ctx=new AudioContext(),bus=ctx.createGain();
    bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    lobbyScore={ctx,bus,player:Adaptive.create(ctx,bus,AUD)}
  }
  lobbyScore.player.change(Math.max(...Adaptive.levels(B.sides)));
  lobbyScore.player.cue(arenaMusic());
  if(!document.hidden&&lobbyScore.ctx.state==='suspended')lobbyScore.ctx.resume().catch(()=>{})
}
function stopLobbyScore(){
  if(!lobbyScore)return;
  lobbyScore.player.stop();lobbyScore.ctx.close().catch(()=>{});lobbyScore=null
}
const activeSounds = new Set();
function setMusic(mode) {
  if(mode==='battle'&&B?.over)mode='menu';
  if(mode==='battle'){stopVictory();syncLobbyScore()}
  else stopLobbyScore();
  const bgm = $("#bgm");
  if (bgmMode === mode) {
    applyMusicVol();
    return;
  }
  bgmMode = mode;
  if(lobbyScore){bgm.pause();applyMusicVol();return}
  bgm.src = AUD + (mode === "battle" ? "collapse.mp3" : "eclipse.mp3");
  applyMusicVol();
  if (!document.hidden && !S.settings.mute) bgm.play().catch(() => {});
}
function applyMusicVol() {
  const bgm = $("#bgm");
  window.refreshSpeaker?.();
  if(lobbyScore)lobbyScore.bus.gain.setTargetAtTime(S.settings.mute?0:S.settings.music*.0072,lobbyScore.ctx.currentTime,.035);
  if(victoryMusic)victoryMusic.volume=S.settings.mute?0:S.settings.music*.008;
  bgm.volume = S.settings.mute ? 0 : (S.settings.music / 100) * (bgmMode==="battle" ? .75 : .58);
  if(document.querySelector('#battle-root .verdict'))bgm.volume*=.24;
  bgm.muted = !!(S.settings.mute||lobbyScore||victoryMusic);
}
function sfx(name) {
  if(S.settings.mute || document.hidden || window.eclipseView) return;
  const fx=['victory','defeat','slice','rift','vortex','pierce','nova','shatter'].includes(name)?name:/^sig/.test(name)?'charge':/ko|lose/i.test(name)?'shatter':/hitbig|slam|core|legend/i.test(name)?'nova':/hit|bolt|beam/i.test(name)?'rift':/flip|open|draw|card/i.test(name)?'draw':/summon|deploy/i.test(name)?'deploy':/heal|clean/i.test(name)?'heal':/win/i.test(name)?'victory':/turn/i.test(name)?'turn':/confirm|rare/i.test(name)?'select':'tap';
  const a=new Audio(AUD + fx + '.mp3');
  if (activeSounds.size >= 8) {
    const oldest = activeSounds.values().next().value;
    oldest.pause(); activeSounds.delete(oldest);
  }
  activeSounds.add(a);
  a.onended = a.onerror = () => activeSounds.delete(a);
  a.volume = Math.min(1, S.settings.sfx / 100);
  a.play().catch(() => activeSounds.delete(a));
}
document.addEventListener("pointerdown", function once() {
  document.removeEventListener("pointerdown", once);
  if(window.eclipseView)return; if (!bgmMode) setMusic("menu");
  else
    $("#bgm")
      .play()
      .catch(() => {});
});

/* Phone browsers often ignore the autoplay attribute on videos injected via
   innerHTML, and the muted attribute alone doesn't always set the muted
   property — so kick every card video explicitly, and re-kick on every tap.
   The cinematic player manages itself and is skipped. */
function kickVideos() {
  // Priority: the player's field first, then the enemy field, then the
  // hand, then anything else — simultaneous decoders stay capped (4, or
  // 6 while a battle is on screen so both full fields can animate).
  const rank = (v) => {
    const slot = v.closest(".combat-slot");
    if (slot) return slot.dataset.enemy === "1" ? 1 : 0;
    if (v.closest(".hand-card")) return 2;
    return 3;
  };
  if (document.hidden || window.eclipseView || !S?.settings.animatedArt) {
    for (const v of $$("video")) if (v.id !== "cine-video" && !v.paused) v.pause();
    return;
  }
  const inBattle = !!document.querySelector(".combat-slot");
  const cap = inBattle ? 6 : 4;
  let playing = 0;
  $$("video")
    .filter((v) => v.id !== "cine-video")
    .sort((a, b) => rank(a) - rank(b))
    .forEach((v) => {
      const rect = v.getBoundingClientRect();
      const visible =
        !document.hidden &&
        !v.closest(".hidden") &&
        rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
      if (!visible || playing >= cap) {
        v.pause();
        return;
      }
      playing++;
      v.muted = true;
      v.playsInline = true;
      if (v.paused) v.play()?.catch(() => {});
    });
}
document.addEventListener("visibilitychange", kickVideos);
/* Haptics (v113): navigator.vibrate patterns fired from presentation
 * moments only — pack tear/reveal, committed plays and Overclocks, attack
 * impacts scaled by damage, and the battle result. Guarded everywhere:
 * no setting, no API (iOS Safari, desktop), no buzz. */
function haptic(pattern) {
  try {
    if (S?.settings?.haptics !== false && navigator.vibrate) navigator.vibrate(pattern);
  } catch {}
}
document.addEventListener("pointerdown", kickVideos, { passive: true });
let videoScrollTimer;
document.addEventListener(
  "scroll",
  () => {
    clearTimeout(videoScrollTimer);
    videoScrollTimer = setTimeout(kickVideos, 100);
  },
  { passive: true, capture: true },
);

/* ================= CARD FACE ================= */
function artHTML(def, opts = {}) {
  if (opts.variant && Breach.edition(def.n,opts.variant))
    return Breach.foilArt(Breach.edition(def.n), S.settings.animatedArt !== false && !SFUI.prefs.motion);
  // Full Art prints may carry their own painting + loop under "<art>-fa".
  const artKey =
    opts.variant === "fa" && window.SF_ART && SF_ART[def.art + "-fa"]
      ? def.art + "-fa"
      : def.art;
  const loop =
    window.SF_LOOP &&
    (SF_LOOP[artKey] || SF_LOOP[def.art] || (def.secret && SF_LOOP["the-eleventh-day"]));
  if (
    (def.r === "L" || def.secret) &&
    loop &&
    !opts.still &&
    S.settings.animatedArt
  ) {
    return `<video src="${loop}" autoplay muted loop playsinline poster="${SF_ART[artKey] || ""}"></video>`;
  }
  const kb = def.r === "L" || def.secret ? " kb" : "";
  return `<img class="${kb.trim()}" src="${SF_ART[artKey] || ""}" alt="" loading="lazy">`;
}
/* Rules-text auto-fit (v23): the framed card's text panel is fixed-height,
   and 23 of 120 cards stack taller than it — their rules text was sliced
   mid-line. Each card now measures its own text load and steps down through
   size tiers (fit2..fit5) until the stack fits the panel. Short cards keep
   the original sizes untouched. Estimator is deliberately conservative
   (0.5em average glyph width) so borderline cards land in the safer tier. */
const FIT_TIERS = [null,
  { cab: [3.9, 1.32], coc: [3.4, 1.25], atk: 5.6, stats: 4.0 },
  { cab: [3.55, 1.24], coc: [3.15, 1.2], atk: 5.3, stats: 3.9 },
  { cab: [3.25, 1.2], coc: [2.9, 1.16], atk: 5.0, stats: 3.75 },
  { cab: [2.95, 1.16], coc: [2.65, 1.13], atk: 4.7, stats: 3.6 },
  { cab: [2.7, 1.14], coc: [2.45, 1.12], atk: 4.3, stats: 3.2 },
];
function fitClassFor(def) {
  const ab = def.ab || "", oc = def.oc ? def.oc.t : "";
  const lines = (t, fs) => Math.max(1, Math.ceil(t.length / (59 / (0.5 * fs))));
  for (let i = 1; i <= 5; i++) {
    const T = FIT_TIERS[i];
    const h = T.stats + (def.t === "C" ? T.atk : 0) + 1.0 +
      (ab ? lines(ab, T.cab[0]) * T.cab[0] * T.cab[1] : 0) +
      (oc ? lines(oc, T.coc[0]) * T.coc[0] * T.coc[1] + 1.0 : 0);
    if (h <= 25.2) return i === 1 ? "" : "fit" + i;
  }
  return "fit5";
}
function cardFace(def, opts = {}) {
  // opts: variant, inst (battle instance), count, notowned
  const v = opts.variant || "std";
  const inst = opts.inst;
  const typeWord =
    def.t === "C" ? "CREATURE" : def.t === "P" ? "PROTOCOL" : "RELIC";
  const hp = inst ? inst.hp : def.hp;
  let status = "";
  if (inst) {
    const chips = [];
    if (inst.corr > 0)
      chips.push(`<span class="chip corr">CORR ${inst.corr}</span>`);
    if (inst.depth > 0)
      chips.push(`<span class="chip depth">DEPTH ${inst.depth}</span>`);
    if (inst.shield > 0)
      chips.push(`<span class="chip shield">🛡 ${inst.shield}</span>`);
    if (inst.sick) chips.push(`<span class="chip sick">SUMMONED</span>`);
    if (inst.buffNext > 0 || inst.tbuff > 0)
      chips.push(
        `<span class="chip buff">+${(inst.buffNext || 0) + (inst.tbuff || 0)} ATK</span>`,
      );
    if (chips.length) status = `<div class="status">${chips.join("")}</div>`;
  }
  // Full Art prints carry no floating flag: the art IS the card, and a pill
  // over it covers the painting (Ryan, 2026-11-07). The print is named in
  // the footer strip instead (see cnum below).
  const flag =
    v === "holo" ? `<span class="var-flag holo">HOLO</span>` : "";
  const num = def.secret ? def.sr || "SR-01" : String(def.n).padStart(3, "0");
  const stats =
    def.t === "C"
      ? `COST <b>${def.cost}</b> \u2022 ATK <b>${def.atk}</b> \u2022 HP <b>${hp}${inst ? "/" + def.hp : ""}</b>`
      : `COST <b>${def.cost}</b> \u2022 ${typeWord}`;
  return `<div class="${["sfcard", "r" + def.r, "fac-" + def.f, def.secret ? "rSR" : "", v === "holo" ? "holo" : "", Breach.prints.includes(v) ? "fa ruin" : v === "fa" ? "fa" : "", fitClassFor(def), def.name.length >= 18 ? "longname" : "", opts.notowned ? "notowned" : "", opts.cls || ""].filter(Boolean).join(" ")}"
      style="--fac:var(--f${def.f})" data-num="${def.n}">
    ${Resonance.frame(def.n,opts.resonance)}<img class="frameimg" src="frame-gold.png" alt="">
    <div class="chead"><span class="cname">${esc(def.name)}</span></div>
    <div class="crarity"><i>\u25c6</i>${RAR_NAME[def.r].toUpperCase()} \u2022 ${def.f}${def.secret ? " \u2022 \u2605 SECRET" : ""}</div>
    <div class="cart">${artHTML(def, opts)}${flag}${status}${opts.count != null ? `<span class="own-count">\u00d7${opts.count}</span>` : ""}<div class="dmgflash"></div></div>
    <div class="cbody">
      <div class="cstats">${stats}</div>
      ${def.t === "C" ? `<div class="catk">${esc(def.an || "Attack")}</div>` : ""}
      ${def.ab ? `<div class="cab">${esc(def.ab)}</div>` : ""}
      ${def.oc ? `<div class="coc">${esc(def.oc.t)}</div>` : ""}
    </div>
    <div class="cfoot">
      <span class="cbrand">SIGNALFALL</span>
      <span class="cnum">${RAR_NAME[def.r].toUpperCase()} \u00b7 SF-${num}${Breach.prints.includes(v) ? " · "+v.toUpperCase()+" FOIL" : v === "fa" ? " \u00b7 FULL ART" : ""}</span>
      <span class="ced">${def.ed === "FT" ? "FT" : def.ed === "RW" ? "RW" : "ED. 1"}</span>
    </div>
  </div>`;
}

/* ================= NAV / WALLET ================= */
const SCREENS = [
  "title",
  "decks",
  "setup",
  "battle",
  "packs",
  "collection",
  "builder",
  "campaign",
  "account",
  "online",
  "academy",
  "profile",
];
let currentScreen = "title";
function show(name) {
  if(name!=='battle'){
    stopVictory();
    if(lobbyScore)setMusic('menu')
  }
  if(name!=='battle'&&document.querySelector('#battle-root .verdict')){
    $('#battle-root').replaceChildren();$('#battle-root').classList.remove('result-mode');
    applyMusicVol()
  }
  if (name !== "battle" && B?.over && networkMatch?.kind === "p2p" && !p2pDead) p2pTeardown();
  if (name !== "battle") { SFCinematics.cancel(); SFBattleFX.cancel(); SFArena.cancel(); }
  if (name !== "battle" && B?.academy) {
    persistBattle(); battleToken++; battleBusy=false;
    if (practiceReturn) ({B,engine,networkMatch,meIndex}=practiceReturn);
    else {B=null;engine=null;networkMatch=null;meIndex=0;}
    practiceReturn=null;
  }
  currentScreen = name;
  SFUI.page(name);
  document.body.classList.toggle("in-battle", name === "battle");
  for (const s of SCREENS)
    $("#screen-" + s).classList.toggle("hidden", s !== name);
  window.scrollTo(0, 0);
  if (name === "title") {
    window.pickNext=null;renderTitle();
    setMusic("menu");
    checkAnnouncements();
  }
  if (name === "collection") renderCollection();
  if (name === "packs") renderPacks();
  if (name === "builder") enterBuilder();
  if (name === "campaign") renderCampaign();
  if (name === "account") renderAccount();
  if (name === "online") renderOnline();
  if (name === "academy") renderAcademy();
  if (name === "profile") renderProfile();
  kickVideos();
}
function renderWallet() {
  $("#m-pass i").hidden=!Season.ready(S.season).length;
  $("#w-credits").textContent = S.credits;
  $("#w-shards").textContent = S.shards;
  $("#w-packs").textContent = (S.packCount + (S.packCountFt || 0) + (S.packCountRw || 0));
}

/* ================= TITLE ================= */
/* v85: the next-unlock goal, compact, where play actually happens.
   Mastery goals show the Holo card's art and a Play button that routes
   to a deck of that faction; achievements link to the profile. */
function nextUnlockStripHTML() {
  const n = PROFILE.nextUnlock(S);
  if (!n) return "";
  const art = n.kind === "mastery" && n.cardN != null ? (SF_ART[(SF_CARDS.find((c) => c.n === n.cardN) || {}).art] || "") : "";
  const action = n.kind === "mastery"
    ? `<button class="mini-btn primary" data-next-play="${esc(n.faction)}">Play ${esc(n.faction)}</button>`
    : `<button class="mini-btn" data-next-profile="1">View in profile</button>`;
  return `<div class="nu-strip">${art ? `<img class="nu-art" src="${art}" alt="">` : `<span class="nu-art nu-trophy">${SFUI.icon("trophy")}</span>`}<div class="nu-body"><small>NEXT UNLOCK \u00b7 ${n.cur}/${n.goal}</small><b>${esc(n.label)}</b><span>${esc(n.text)}</span><div class="nu-bar"><i style="width:${Math.round((n.cur / n.goal) * 100)}%"></i></div></div>${action}</div>`;
}
function wireNextUnlock(root) {
  root.querySelectorAll("[data-next-play]").forEach((b) => (b.onclick = () => {
    const f = b.dataset.nextPlay;
    const d = activeDeckList();
    if (d && PROFILE.deckFaction(d.cards) === f) startSetup();
    else { show("decks"); renderDecks(); toast("Pick a " + f + " deck to work on this mastery."); }
  }));
  root.querySelectorAll("[data-next-profile]").forEach((b) => (b.onclick = () => show("profile")));
}
function abandonBattle(free){
  if(!free && (networkMatch||!S.battle))return;
  const label=free?($("#guest-resume").textContent.includes("Gauntlet")?"Gauntlet run":"Free Play battle"):"saved battle";
  if(!confirm("Abandon this "+label+"? This removes its saved progress. Your deck, collection and record stay intact."))return;
  if(free){
    try{localStorage.removeItem("eclipse2-match")}catch{return toast("Could not remove this save.")}
  }else{
    S.battle=S.battleLog=null;
    if(!networkMatch){B=engine=matchLog=null;battleToken++}
    save();
  }
  updateLobby();toast("Battle abandoned.")
}
function updateLobby() {
  const d = activeDeckList(), f = d ? PROFILE.deckFaction(d.cards) || "SYSTEM" : "SYSTEM";
  $("#deck-hint").textContent=d?d.name:'Choose a starter';
  $("#q-total").textContent=S.quests.claimed.length+'/3';
  let freeSave;
  try{freeSave=JSON.parse(localStorage.getItem('eclipse2-match'))}catch{}
  $("#guest-resume").hidden=!freeSave?.state;
  $("#guest-resume").lastChild.textContent=freeSave?.state?.stage>=0?'Resume Gauntlet':'Resume Free Play';
  $("#m-resume").hidden=!S.battle&&!networkMatch&&$("#guest-resume").hidden;
  $("#m-resume").onclick=S.battle||networkMatch?resumeBattle:()=>openEclipse('resume');
  $("#resume-row").hidden=$("#m-resume").hidden;
  $("#abandon").hidden=!!networkMatch;
  $("#abandon").onclick=()=>abandonBattle(!S.battle);
  $("#guest-abandon").hidden=$("#guest-resume").hidden;
  $("#guest-abandon").onclick=()=>abandonBattle(true);
  $("#active-loadout").style.setProperty("--loadout-accent", `var(--f${f})`);
  $("#active-loadout").innerHTML = `<span class="loadout-icon">${SFUI.icon("deck")}</span><div><small>ACTIVE LOADOUT</small><b>${esc(d?.name || "Choose your first deck")}</b><span>${d ? `${esc(f)} · ${d.cards.length} cards · ${d.custom ? "Custom" : "Starter"}` : "Four factions. Four ways to fight."}</span></div><button class="mini-btn" id="loadout-edit">Manage</button>`;
  $("#loadout-edit").onclick = () => $("#m-trials").click();
  const strip = $("#next-unlock-strip");
  if (strip) { strip.innerHTML = nextUnlockStripHTML(); wireNextUnlock(strip); }
  $("#save-status").textContent = onlineUser ? "Account save · " + onlineUser.username : "Guest save · this device";
}
function renderTitle() {
  renderWallet();
  renderProfileBanner();
  $("#m-resume").hidden = !S.battle && !networkMatch;
  $("#mastery-line").textContent =
    Object.entries(S.mastery)
      .map(
        ([f, w]) =>
          f +
          ": " +
          w +
          " wins" +
          (w >= 10 ? " · Master" : w >= 3 ? " · Holo earned" : " · Holo at 3"),
      )
      .join(" / ") ||
    "Faction mastery: win 3 battles with a faction to earn its starter Holo. Master title at 10.";
  const owned = PROFILE.distinctOwned(S);
  $("#col-count").textContent = owned + " / " + catalog.length + " cards";
  const unopenedTotal = S.packCount + (S.packCountFt || 0) + (S.packCountRw || 0);
  $("#pack-badge").textContent = unopenedTotal + (unopenedTotal === 1 ? " pack ready" : " packs ready");
  updateLobby();
  $("#record-line").textContent =
    `${S.wins} W — ${S.losses} L — ${S.draws || 0} D · ${S.matchesPlayed} matches · Collection ${owned}/${catalog.length}` +
    (ownedCount(0, "secret") || ownedCount(121, "secret") ? " · ★ Secret Rare owned" : "");
  questRollover();
  $("#quest-list").innerHTML = PROFILE.quests(S.questDate)
    .map((q) => {
      const done = S.quests.claimed.includes(q.id);
      const cur = S.quests[q.id];
      return `<div class="quest"><div class="q-name">${q.name}
      <div class="qbar"><i style="width:${Math.min(100, (cur / q.goal) * 100)}%"></i></div></div>
      ${done ? `<span class="q-done">CLAIMED ✓</span>` : `<span class="q-prog">${cur} / ${q.goal}</span>`}</div>`;
    })
    .join("");
}

/* ================= DECKS / TRIALS ================= */
let decksMode = "pick"; // or "manage"
function renderDecks() {
  $("#decks-title").textContent = S.chosenDeck
    ? "YOUR DECKS & TRIALS"
    : "CHOOSE YOUR STARTER DECK";
  $("#decks-sub").textContent = S.chosenDeck
    ? "Your ACTIVE deck goes into battle. Win a Trial against a locked deck to unlock it."
    : "Pick one deck to start — its cards are added to your collection. Unlock the rest by winning Trial battles against them.";
  $("#deck-grid").innerHTML = Object.entries(SF_DECKS)
    .map(([id, d]) => {
      const owned = S.grantedDecks.includes(id);
      const isChosen = S.chosenDeck === id;
      const isActiveCustom = !!S.activeCustomDeckId;
      const state =
        isChosen && !isActiveCustom ? "ACTIVE" : owned ? "OWNED" : "LOCKED";
      let btn = "";
      if (!S.chosenDeck)
        btn = `<button class="mini-btn primary" data-choose="${id}">Choose & claim</button>`;
      else if (!owned)
        btn = `<button class="mini-btn primary" data-trial="${id}">⚔ Trial battle</button>`;
      else if (!isChosen || isActiveCustom)
        btn = `<button class="mini-btn" data-choose="${id}">Make my deck</button>`;
      else btn = `<button class="mini-btn" disabled>Your deck</button>`;
      const legDef = SF_CARDS.find((c) => c.name === d.legendary);
      const legArt = legDef ? SF_ART[legDef.art] || "" : "";
      const prevDefs = [];
      for (const n of [legDef ? legDef.n : -1, ...d.cards]) { const cd = SF_CARDS.find((c) => c.n === n); if (cd && cd.t === "C" && !prevDefs.includes(cd)) prevDefs.push(cd); if (prevDefs.length >= 3) break; }
      const previews = prevDefs.map((cd) => `<span class="d-prev"><img src="${SF_ART[cd.art] || ""}" alt=""><small>${esc(cd.name)}</small></span>`).join("");
      const styleLabel = { bulwark: "CONTROL", requiem: "AGGRESSION", deep: "SCALING", choir: "SYNERGY" }[id] || "";
      const emblem = { FIREWALL: "\u2b21", GLITCH: "\u2301", DEEP: "\u224b", CHOIR: "\u25ce" }[d.faction] || "\u25c6";
      return `<div class="deck-card fac-${d.faction.toLowerCase()}" style="--fac:var(--f${d.faction})">
      <div class="d-portrait">${legArt ? `<img src="${legArt}" alt="">` : ""}<span class="d-emblem" aria-hidden="true">${emblem}</span><span class="d-state ${state === "OWNED" ? "owned" : state === "ACTIVE" ? "active" : ""}">${state}</span></div>
      <div class="d-fac">${d.faction} <span class="d-style">${styleLabel}</span></div><h4>${d.name}</h4>
      <p>${esc(d.desc)}</p>
      <div class="d-previews">${previews}</div>
      <div class="d-leg">★ ${d.legendary}</div>${btn}</div>`;
    })
    .join("");
  $$("#deck-grid [data-choose]").forEach(
    (b) =>
      (b.onclick = async () => {
        const firstPick = !S.chosenDeck;
        await chooseDeck(b.dataset.choose);
        sfx("confirm");
        toast(
          SF_DECKS[b.dataset.choose].name +
            " claimed — cards added to your collection.",
        );
        if (firstPick) { const go=window.pickNext;window.pickNext=null;if(go==="setup")startSetup();else if(go==="gauntlet"){show("title");openEclipse("gauntlet")}else if(go)show(go);else show("title"); }
        else {
          renderDecks();
          renderWallet();
        }
      }),
  );
  $$("#deck-grid [data-trial]").forEach(
    (b) =>
      (b.onclick = () => {
        startSetup({ trial: b.dataset.trial });
      }),
  );
}

/* ================= COLLECTION ================= */
let colFilter = "ALL",
  colQuery = "";
function renderCollection() {
  const grid = $("#col-grid");
  const list = catalog.filter((c) => {
    if (colFilter === "OWNED" && ownedCount(c.n) <= 0) return false;
    if (["FIREWALL","GLITCH","DEEP","CHOIR","SYSTEM","REWRITTEN"].includes(colFilter) && c.f !== colFilter) return false;
    if (colFilter === "FT" && c.ed !== "FT") return false;
    if (colFilter === "RW" && c.ed !== "RW") return false;
    if (colFilter === "L" && !["L","SR"].includes(c.r)) return false;
    if (colQuery && ![c.name,c.ab,c.an,c.f,c.oc?.t,Breach.edition(c.n)&&ownedCount(c.n,Breach.edition(c.n).skin)?"Breach "+Breach.edition(c.n).reward+" Foil":""].filter(Boolean).join(" ").toLowerCase().includes(colQuery)) return false;
    return true;
  });
  const order = $("#col-sort").value, rank = { C:0,U:1,R:2,L:3,SR:4 };
  list.sort((a,b) => order === "plays" ? Archive.resonance(b.n).xp-Archive.resonance(a.n).xp || a.n-b.n : order === "cost" ? a.cost-b.cost || a.n-b.n : order === "name" ? a.name.localeCompare(b.name) : order === "rarity" ? rank[b.r]-rank[a.r] || a.n-b.n : a.n-b.n);
  grid.innerHTML = list.length ? list.map((c) => {
    const total = ownedCount(c.n);
    const variant = Archive.finish(c.n);
    return `<button class="collection-card" data-inspect="${c.n}" aria-label="Inspect ${esc(c.name)}, ${total} owned">${cardFace(c,{variant,resonance:Archive.equipped(c.n),still:true,count:total || null,notowned:!total})}</button>`;
  }).join("") : '<div class="empty-state"><b>No cards match this search.</b><p>Try an ability, faction or card name.</p><button class="mini-btn" id="col-reset">Clear search and filters</button></div>';
  const ownedN = PROFILE.distinctOwned(S), faN = catalog.filter((c)=>ownedCount(c.n,"fa")>0).length, ftN = SF_CARDS.filter((c)=>c.ed==="FT" && ownedCount(c.n)>0).length, rwN = SF_CARDS.filter((c)=>c.ed==="RW" && ownedCount(c.n)>0).length;
  $("#col-progress").textContent = `${list.length} results · Collection ${ownedN} / ${catalog.length} · First Transmission ${ftN} / ${SF_CARDS.filter((c) => c.ed === "FT").length} · The Rewritten ${rwN} / ${SF_CARDS.filter((c) => c.ed === "RW").length} · Full Art ${faN} · Secret Rare ${(ownedCount(0) ? 1 : 0) + (ownedCount(121) ? 1 : 0)} / 2`;
  $$("#col-grid [data-inspect]").forEach((el)=>el.onclick=()=>openInspect(+el.dataset.inspect,el));
  if ($("#col-reset")) $("#col-reset").onclick=()=>{
    $("#col-search").value=""; colQuery=""; colFilter="ALL";
    $$("#col-filters .cf").forEach((el)=>el.classList.toggle("on",el.dataset.f==="ALL"));
    renderCollection(); $("#col-search").focus();
  };
}
let inspectNum = null;
function openInspect(num, anchorEl) {
  inspectNum = num;
  const def = num === 0 ? SF_SECRET : CARD[num];
  const box = $("#inspect-card");
  const variant = preferredPrint(num);
  box.innerHTML = cardFace(def, { variant:Archive.finish(num),resonance:Archive.equipped(num) });
  const stats=Archive.resonance(num);
  $("#inspect-resonance").textContent="Core resonance · "+stats.xp+(stats.xp===1?" play":" plays");
  $("#inspect-resonance").onclick=()=>{$("#inspect-close").click();Archive.forge(num)};
  kickVideos();
  const card = box.querySelector(".sfcard");
  // tilt
  const move = (e) => {
    if (e.pointerType !== "mouse" || SFUI.prefs.motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(700px) rotateY(${x * 16}deg) rotateX(${-y * 14}deg)`;
  };
  card.onpointermove = move;
  card.onpointerleave = () => (card.style.transform = "");
  const e = S.collection[num] || { std: 0, holo: 0, fa: 0, secret: 0 };
  $("#inspect-meta").innerHTML =
    `<div class="im-row"><b>${esc(def.name)}</b></div>
     <div class="im-row">${RAR_NAME[def.r]} · ${def.f} · ${def.t === "C" ? "Creature" : def.t === "P" ? "Protocol" : "Relic"}</div>
     <div class="im-row">${Breach.edition(num)&&e[Breach.edition(num).skin] ? "Breach · "+Breach.edition(num).reward+" Foil ×1 · " : ""}Standard ×${e.std || 0} · Holo ×${e.holo || 0}${def.r === "L" ? ` · Full Art ×${e.fa || 0}` : ""}${def.secret ? ` · Secret ×${e.secret || 0}` : ""}</div>`;
  const craftBtn = $("#btn-craft");
  if (def.secret) {
    $("#inspect-note").textContent =
      num === 0
        ? "Secret Rare ★ SR-01 — THE ELEVENTH DAY, a true Legendary: the day the Core falsified its own logs, given a face. Pull-only: the 1% Secret roll lands on SR-01 or SR-02. Counts toward the two-Legendary deck limit. Never craftable; duplicate Secrets yield 50 shards."
        : "Secret Rare ★ SR-02 — SAINT OF SMALL HOURS, a true Legendary who gives her own light away. Pull-only: the 1% Secret roll lands on SR-01 or SR-02, and 1 in 5 of her pulls is the Full Art print — the rarest pull in Edition 1. Never craftable; duplicates yield 50 shards.";
    craftBtn.style.display = "none";
  } else if (def.r === "SR") {
    craftBtn.style.display = "none";
  } else {
    const cost = SF_ECON.craftCost[def.r];
    craftBtn.style.display = "";
    if (def.ed === "FT" && Date.now() < SF_ECON.ftCraftOpens) {
      craftBtn.textContent = `Crafting opens ${new Date(SF_ECON.ftCraftOpens).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
      craftBtn.disabled = true;
    } else {
      craftBtn.textContent = `Craft — ${cost} ◆`;
      craftBtn.disabled = S.shards < cost || ownedCount(num) >= 2;
    }
    $("#inspect-note").textContent =
      ownedCount(num) >= 2
        ? "You own a playable pair across all prints."
        : `Craft a standard copy for ${cost} ◆. You have ${S.shards} ◆.`;
  }
  $("#inspect").classList.remove("hidden");
  $("#inspect-rules").textContent =
    (def.ab || "") + (def.oc ? " " + def.oc.t : "") + (def.t==="R" ? " Fracture · "+SFEngine.fractureText(def.n) : "");
  $("#inspect-keywords").innerHTML = SFUI.keywordHTML($("#inspect-rules").textContent);
  const printSelect = $("#inspect-print");
  printSelect.innerHTML = [...Breach.prints, "std", "holo", "fa", "secret"]
    .filter((v) => ownedCount(num, v))
    .map(
      (v) =>
        `<option value="${v}" ${v === variant ? "selected" : ""}>${{ ruin: "Breach · Ruin Foil", echo: "Breach · Echo Foil", abyss: "Breach · Abyss Foil", std: "Standard", holo: "Holo", fa: "Full Art", secret: "Secret Rare" }[v]}</option>`,
    )
    .join("");
  printSelect.disabled = !ownedCount(num);
  printSelect.onchange = () => {
    S.prints[num] = printSelect.value;
    save();
    renderCollection();
    openInspect(num);
  };
  $("#inspect-play").hidden = true;
  $("#inspect-use").hidden = true;
  const printLabel = $("#inspect-print")?.closest("label");
  if (printLabel) printLabel.style.display = "";
  if (Breach.edition(num) && ownedCount(num)) printSelect.focus();
  else $("#inspect-close").focus();
  kickVideos();
}
$("#btn-craft").onclick = async () => {
  if (inspectNum == null || inspectNum === 0) return;
  if (await craftCard(inspectNum)) {
    sfx("confirm");
    toast(CARD[inspectNum].name + " crafted.");
    openInspect(inspectNum);
    renderCollection();
  }
};
$$("[data-close-inspect]").forEach(
  (el) =>
    (el.onclick = () => {
      $("#inspect").classList.add("hidden");
      refreshCoach();
    }),
);

/* ================= ANNOUNCEMENTS =================
   Boot transmissions: data-driven announcements shown once on the title
   screen (newest unseen first). Seen ids persist in localStorage; the
   TRANSMISSIONS menu button reopens the latest one at any time. To post
   a new announcement, append an entry — no other wiring needed. */
const SF_ANNOUNCE = [
  {
    id: "rw-drop-1",
    kicker: "UNSCHEDULED TRANSMISSION — RECOVERED FILE",
    title: "THE REWRITTEN",
    art: "pack-rw.webp",
    body: "A deleted record surfaced in the archive: a fifth faction the Core tried to erase — the Rewritten, its failed experiment, crawling back out of the discard. All 19 of their cards are loose in a new pack on the shelf, and one pack has already been credited to your account. The records lie. Pull, and see what they hid.",
    cta: "OPEN YOUR PACK",
    go: "packs",
  },
  {
    id: "griever-1",
    kicker: "RECOVERED FILE — ADDENDUM",
    title: "GRIEVER, THE DESTROYER",
    art: "pack-rw.webp",
    body: "One name in the Rewritten rolls was never struck through. A wall with a hammer, written into the record by a friend's hand and never deleted — and now he stands in the Rewritten pack. Three Legendaries hunt in that pack now. The records lie, but some names refuse to.",
    cta: "OPEN THE PACK",
    go: "packs",
  },
  {
    id: "legendary-cap-1",
    kicker: "CORE DIRECTIVE — DECK REGULATION",
    title: "TWO LEGENDARIES. NO MORE.",
    art: "pack-rw.webp",
    body: "New regulation, effective immediately: a battle deck may run at most TWO Legendary cards. Decks carrying more can no longer enter battle — if yours is over the limit, open the Deck Builder and trim it before your next match. Starter decks already comply. The Core counts every Legendary. So do we.",
    cta: "OPEN THE DECK BUILDER",
    go: "builder",
  },
  {
    id: "bond-1",
    kicker: "RECOVERED FILE — BOND REGISTRY",
    title: "THE WALL GUARDS THE BLADE",
    art: "pack-rw.webp",
    body: "The registry keeps one bond legible: while GRIEVER, THE DESTROYER stands on your field, your SABLE cannot be targeted by the opponent — no attacks, no effects, no executions. The wall guards the blade. The rest of the registry is still redacted. Some names were written together; the record is not finished with them.",
    cta: "SEE THE BOND",
    go: "collection",
  },
  {
    id: "keywords-1",
    kicker: "RECOVERED FILE — COMBAT DOCTRINES",
    title: "TWO NEW DOCTRINES",
    art: "pack-rw.webp",
    body: "Two marks enter the registry. OVERRUN: when a marked creature's attack destroys an enemy creature, the excess damage spills into the enemy Core — Armor and shields eat first, so stack them on your walls. SIPHON: marked creatures repair your Core as they deal damage, 1 for every 10 dealt. Deep's crushers carry the first mark. The Choir, the leeches and the harvesters carry the second. Look for the marks in your collection.",
    cta: "SEE THE MARKED",
    go: "collection",
  },
  {
    id: "eleventh-day-1",
    kicker: "RECOVERED FILE — REGISTRY CORRECTION",
    title: "THE RECORD CHANGES",
    art: "pack-rw.webp",
    body: "The SR-01 registry entry was falsified. What the record called a Seraph print was never the card — the true SR-01 is THE ELEVENTH DAY, the day the Core rewrote its own logs, given a face. A standalone Legendary (5 BW, 35/135): once per battle its FALSIFIED RECORD rewrites a lethal Core result — your Core survives at 1 and the creature that struck it is erased — and its REWRITE Overclock swaps the current HP of any two creatures on the field. Pulled Secret Rares convert in place; the pull rate has not changed. The little drone keeps its post in the Choir. The records lie. Now they lie for you.",
    cta: "SEE THE RECORD",
    go: "collection",
  },
];
function seenAnnouncements() {
  try {
    return JSON.parse(localStorage.getItem("sf_announce_seen") || "[]");
  } catch {
    return [];
  }
}
function markAnnouncementSeen(id) {
  const seen = new Set(seenAnnouncements());
  seen.add(id);
  try {
    localStorage.setItem("sf_announce_seen", JSON.stringify([...seen]));
  } catch {}
  updateAnnounceBadge();
}
function updateAnnounceBadge() {
  const badge = $("#announce-badge");
  if (badge)
    badge.textContent = SF_ANNOUNCE.some(
      (a) => !seenAnnouncements().includes(a.id),
    )
      ? "●"
      : "";
}
function showAnnouncement(a) {
  $("#ann-kicker").textContent = a.kicker;
  $("#ann-art").src = a.art;
  $("#ann-title").textContent = a.title;
  $("#ann-body").textContent = a.body;
  $("#ann-cta").textContent = a.cta;
  $("#announce").classList.remove("hidden");
  $("#ann-cta").onclick = () => {
    markAnnouncementSeen(a.id);
    $("#announce").classList.add("hidden");
    if (a.go) show(a.go);
  };
  $("#ann-close").onclick = () => {
    markAnnouncementSeen(a.id);
    $("#announce").classList.add("hidden");
  };
}
let announceChecked = true;
function checkAnnouncements() {
  updateAnnounceBadge();
  if (announceChecked) return;
  announceChecked = true;
  const a = [...SF_ANNOUNCE]
    .reverse()
    .find((x) => !seenAnnouncements().includes(x.id));
  if (a)
    setTimeout(() => {
      // Never drop a transmission over a battle in progress — if the
      // player has already moved off the title screen, the announcement
      // waits for their next visit instead of interrupting.
      if (currentScreen !== "title") {
        announceChecked = false;
        return;
      }
      showAnnouncement(a);
    }, 700);
}
$("#m-announce").onclick = () => {
  const a = SF_ANNOUNCE[SF_ANNOUNCE.length - 1];
  if (a) showAnnouncement(a);
};

/* ================= PACKS ================= */
function renderPacks() {
  const E = SF_ECON,
    ft = S.packCountFt || 0,
    rw = S.packCountRw || 0;
  function packInfo(suffix,unopened){
    const opened=S["packsOpened"+suffix]||0,since=S["packsSinceLegendary"+suffix]||0;
    const first=S["legendaryEver"+suffix]?"Met":Math.min(opened,E.pityFirstTen)+" / "+E.pityFirstTen+" · guaranteed by pack "+E.pityFirstTen;
    return `Unopened <b>${unopened}</b> · Credits <b>${S.credits} ⬡</b> · Opened ${opened}`+
      (!suffix&&S.godPacks?' · God packs '+S.godPacks:'')+
      `<br><b>First Legendary</b> · ${first}<br><b>Repeat guarantee</b> · ${S["legendaryEver"+suffix]?since+" / "+E.pityHard+" packs since last Legendary":"Within "+E.pityHard+" packs after each Legendary"}`;
  }
  $("#pack-info").innerHTML=packInfo("",S.packCount);
  $("#pack-info-ft").innerHTML=packInfo("Ft",ft);
  $("#btn-buy-pack").disabled = S.credits < E.packCost;
  $("#btn-open-pack").disabled = S.packCount <= 0;
  $("#btn-open-pack").textContent =
    S.packCount > 0 ? `OPEN RELIC BOX (${S.packCount})` : "OPEN RELIC BOX";
  $("#pack-info-rw").innerHTML=packInfo("Rw",rw);
  $("#btn-buy-pack-rw").disabled = S.credits < E.rwPackCost;
  $("#btn-open-pack-rw").disabled = rw <= 0;
  $("#btn-open-pack-rw").textContent = rw > 0 ? `OPEN RELIC BOX (${rw})` : "OPEN RELIC BOX";
  $("#btn-buy-pack-ft").disabled = S.credits < E.ftPackCost;
  $("#btn-open-pack-ft").disabled = ft <= 0;
  $("#btn-open-pack-ft").textContent = ft > 0 ? `OPEN RELIC BOX (${ft})` : "OPEN RELIC BOX";
}
$("#btn-buy-pack").onclick = async () => {
  if (await buyPack()) {
    sfx("confirm");
    renderPacks();
  }
};
$("#btn-buy-pack-ft").onclick = async () => {
  if (await buyPack("ft")) {
    sfx("confirm");
    renderPacks();
  }
};
$("#btn-buy-pack-rw").onclick = async () => {
  if (await buyPack("rw")) {
    sfx("confirm");
    renderPacks();
  }
};
/* Inventory and progression stay in the profile engine. */
for (const id of ['', 'ft', 'rw']) {
  const suffix = id ? '-'+id : '';
  const button = $('#btn-open-pack'+suffix);
  const launch = () => {
    if (button.disabled || $('#pack-cine').open) return;
    EclipsePack.open(id, random => openPack(id || undefined, random), button);
  };
  button.onclick = launch;
  $('#pack-visual'+suffix).onclick = launch;
}

/* ================= DECK BUILDER ================= */
let bDeckId = "",
  bCards = [],
  bName = "";
function builderOwnedList() {
  const out = [];
  for (const c of SF_CARDS) {
    const t = ownedCount(c.n);
    if (t > 0) out.push({ def: c, total: t });
  }
  if (ownedCount(0, "secret") > 0)
    out.push({ def: SF_SECRET, total: ownedCount(0, "secret"), secret: true });
  return out;
}
function newBuilderDeck() {
  const id = "cd" + Date.now().toString(36);
  const name = "NEW DECK " + (S.customDecks.length + 1);
  S.customDecks.push({ id, name, cards: [] });
  bDeckId = id;
  bCards = [];
  bName = name;
  save();
}
function ensureBuilderDeck() {
  if (bDeckId) return;
  const empty = S.customDecks.find((d) => d.cards.length === 0);
  if (empty) {
    bDeckId = empty.id;
    bCards = [];
    bName = empty.name;
    return;
  }
  if (S.customDecks.length >= SF_ECON.maxCustomDecks) {
    $("#builder-msg").textContent =
      "You already have 12 custom decks (the max). Pick one above to edit it, or delete one to start fresh.";
    return;
  }
  newBuilderDeck();
}
function enterBuilder() {
  ensureBuilderDeck();
  renderBuilder();
}
function renderBuilder() {
  const sel = $("#builder-select");
  sel.innerHTML =
    `<option value="">+ New deck (blank template)</option>` +
    S.customDecks
      .map(
        (d) =>
          `<option value="${d.id}" ${d.id === bDeckId ? "selected" : ""}>${esc(d.name)} (${d.cards.length})${S.activeCustomDeckId === d.id ? " · ACTIVE" : ""}</option>`,
      )
      .join("");
  $("#builder-name").value = bName;
  $("#builder-count").textContent = bCards.length + " / 20";
  const curve = [0, 0, 0, 0, 0];
  for (const n of bCards) {
    const d = n === 0 ? SF_SECRET : CARD[n];
    curve[Math.max(0, Math.min(4, d.cost - 1))]++;
  }
  $("#builder-curve").innerHTML = '<span class="curve-label">BANDWIDTH CURVE</span><div class="curve-bars" role="img" aria-label="' + curve.map((v,i) => (i+1) + ' Bandwidth: ' + v + ' cards').join(', ') + '">' + curve.map((v,i) => '<span><b>' + v + '</b><i style="height:' + (4 + 40 * v / Math.max(1,...curve)) + 'px"></i><small>' + (i+1) + '</small></span>').join('') + '</div>';
  $("#builder-composition").innerHTML = [["C","Creatures"],["P","Protocols"],["R","Relics"]].map(([t,label]) => '<span><b>' + bCards.filter((n) => definition(n).t === t).length + '</b> ' + label + '</span>').join("");
  const counts = {};
  bCards.forEach((n) => (counts[n] = (counts[n] || 0) + 1));
  $("#builder-deck").innerHTML = bCards.length
    ? [...new Set(bCards)]
        .sort((a, b) => a - b)
        .map((n) => {
          const d = n === 0 ? SF_SECRET : CARD[n];
          return `<div class="b-row"><button class="b-view" data-view="${n}" aria-label="View ${esc(d.name)}">${OPTIC}</button><button class="b-main" data-remove="${n}" aria-label="Remove ${esc(d.name)}"><img src="${Breach.edition(n,preferredPrint(n)) ? "../"+Breach.poster(Breach.edition(n)) : SF_ART[d.art] || ""}" alt="">
      <span class="b-name">${esc(d.name)}</span><span class="b-meta">×${counts[n]} · ${RAR_NAME[d.r]} · ⚡${d.cost}</span></button></div>`;
        })
        .join("")
    : `<p class="pack-info">Empty — add cards from your collection below.</p>`;
  $$("#builder-deck [data-remove]").forEach(
    (el) =>
      (el.onclick = () => {
        const i = bCards.indexOf(+el.dataset.remove);
        if (i >= 0) bCards.splice(i, 1);
        persistBuilder();
        renderBuilder();
      }),
  );
  const q = ($("#builder-search").value || "").toLowerCase();
  $("#builder-pool").innerHTML = builderOwnedList()
    .filter(({ def }) => !q || def.name.toLowerCase().includes(q))
    .map(({ def, total, secret }) => {
      const n = secret ? 0 : def.n;
      const inD = counts[n] || 0;
      const groupN = n === 0 ? 73 : n;
      const grouped = bCards.filter(
        (x) => (x === 0 ? 73 : x) === groupN,
      ).length;
      const maxed = inD >= total || grouped >= 2;
      return `<div class="b-row ${maxed ? "maxed" : ""}"><button class="b-view" data-view="${n}" aria-label="View ${esc(def.name)}">${OPTIC}</button><button class="b-main" data-add="${n}" ${maxed ? "disabled" : ""} aria-label="Add ${esc(def.name)}"><img src="${Breach.edition(n,preferredPrint(n)) ? "../"+Breach.poster(Breach.edition(n)) : SF_ART[def.art] || ""}" alt="">
        <span class="b-name">${esc(def.name)}</span><span class="b-meta">${inD}/${total} · ${RAR_NAME[def.r]} · ⚡${def.cost}${def.t === "C" ? ` · ${def.atk}⚔` : ""}</span></button></div>`;
    })
    .join("");
  $$("#builder-pool [data-add]").forEach(
    (el) =>
      (el.onclick = () => {
        if (!bDeckId) {
          $("#builder-msg").textContent =
            "You're at the 12-deck max. Delete a deck or pick one above to edit it.";
          return;
        }
        const n = +el.dataset.add;
        const total = n === 0 ? ownedCount(0, "secret") : ownedCount(n);
        if (bCards.filter((x) => x === n).length >= total) {
          $("#builder-msg").textContent =
            "You don't own more copies of that card.";
          return;
        }
        if (
          bCards.filter((x) => (x === 0 ? 73 : x) === (n === 0 ? 73 : n))
            .length >= 2
        ) {
          $("#builder-msg").textContent =
            "Two copies maximum across all prints.";
          return;
        }
        if (bCards.length >= 20) {
          $("#builder-msg").textContent = "Deck is full at 20 cards.";
          return;
        }
        bCards.push(n);
        sfx("tap");
        persistBuilder();
        renderBuilder();
      }),
  );
  $$("#builder-deck [data-view], #builder-pool [data-view]").forEach(
    (el) =>
      (el.onclick = (e) => {
        e.stopPropagation();
        openInspect(+el.dataset.view, el);
      }),
  );
  const errors = SFEngine.validateDeck(bCards, S.collection);
  $("#builder-legality").dataset.valid = String(!errors.length);
  $("#btn-deck-activate").disabled = !bDeckId || !!errors.length;
  $("#builder-legality").textContent =
    errors.join(" ") ||
    "Legal deck — 20 cards, at most 2 copies across all prints, at most 2 Legendaries.";
}
function persistBuilder() {
  if (!bDeckId) return;
  const d = S.customDecks.find((x) => x.id === bDeckId);
  if (!d) return;
  d.name = bName || d.name;
  d.cards = bCards.slice();
  save();
}
/* Deck sharing (v71): what a player still needs to make a list playable,
   priced at the game's own crafting rates. Secret prints are pull-only. */
function deckGaps(cards) {
  const counts = {};
  cards.forEach((n) => (counts[n] = (counts[n] || 0) + 1));
  const out = [];
  for (const [ns, cnt] of Object.entries(counts)) {
    const n = +ns, missing = Math.max(0, cnt - ownedCount(n));
    if (!missing) continue;
    const def = n === 0 ? SF_SECRET : definition(n);
    const craftable = !(def.secret || def.r === "SR");
    out.push({ def, label: n === 0 ? def.name + " (Secret print)" : def.name, missing, cost: craftable ? SF_ECON.craftCost[def.r] : null });
  }
  return out;
}
let pendingImport = null;
function clearImportPreview() {
  pendingImport = null;
  const box = $("#import-preview");
  if (box) { box.classList.add("hidden"); box.innerHTML = ""; }
}
/* Import is two-step since v73: decode and PREVIEW first (composition,
   legality, gaps, crafting cost), save only on explicit confirmation — a
   pasted code can no longer fill a deck slot by accident. */
function importDeckCode() {
  const report = $("#import-report");
  clearImportPreview();
  let cards;
  try {
    cards = SFDeckCode.decode($("#deck-code-in").value);
  } catch (e) {
    report.textContent = e.message;
    return;
  }
  if (cards.some((n) => n !== 0 && !SF_CARDS.find((c) => c.n === n))) {
    report.textContent = "That code contains cards that don't exist in this edition.";
    return;
  }
  report.textContent = "";
  const groups = {};
  for (const n of cards) { const d = n === 0 ? SF_SECRET : definition(n); const key = d.fa || d.n; groups[key] = (groups[key] || 0) + 1; }
  // Legality defers to the engine (COPY_LIMIT + validateDeck): SF_ECON has
  // no copyLimit field, so the old comparison silently never fired.
  const over = Object.entries(groups).filter(([, c]) => c > SFEngine.COPY_LIMIT).map(([k, c]) => definition(+k).name + " \u00d7" + c);
  const factions = {}, costs = {};
  for (const n of cards) { const d = n === 0 ? SF_SECRET : definition(n); factions[d.f] = (factions[d.f] || 0) + 1; costs[d.cost] = (costs[d.cost] || 0) + 1; }
  const gaps = deckGaps(cards);
  const total = gaps.reduce((t, g) => t + (g.cost ? g.cost * g.missing : 0), 0);
  pendingImport = { cards: cards.slice(), gaps, total };
  const mix = (obj, pre) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, c]) => pre + k + " \u00d7" + c).join(" \u00b7 ");
  const legal = cards.length === 20
    ? (SFEngine.validateDeck(cards).length ? SFEngine.validateDeck(cards).join(" ") : "Legal: exactly 20 cards, copy limits respected, at most 2 Legendaries.")
    : over.length ? "Over the copy limit: " + over.join(", ") + " (max " + SFEngine.COPY_LIMIT + " across all prints) \u2014 it can't be set ACTIVE like this."
    : "Only " + cards.length + " cards \u2014 a playable deck needs exactly 20.";
  const missing = gaps.length
    ? "<b>You're missing:</b><br>" + gaps.map((g) => esc(g.label) + " \u00d7" + g.missing + (g.cost ? " \u2014 " + g.cost * g.missing + " \u25c6 to craft" : " \u2014 pull-only, can't be crafted")).join("<br>") + (total ? "<br>Total crafting cost: " + total + " \u25c6 (you have " + S.shards + " \u25c6)." : "")
    : "<b>You own every card in this deck.</b>";
  const box = $("#import-preview");
  box.innerHTML = "<b>IMPORT PREVIEW \u2014 " + cards.length + " cards</b>" +
    "<span>" + mix(factions, "") + "</span>" +
    "<span>Cost curve: " + mix(costs, "BW ") + "</span>" +
    "<span>" + legal + "</span><span>" + missing + "</span>" +
    "<span class=\"ip-actions\"><button class=\"m-btn primary\" id=\"btn-import-save\">Save this deck</button><button class=\"m-btn\" id=\"btn-import-discard\">Discard</button></span>";
  box.classList.remove("hidden");
  $("#btn-import-save").onclick = confirmImportDeck;
  $("#btn-import-discard").onclick = () => { clearImportPreview(); report.textContent = "Import discarded \u2014 nothing was saved."; };
}
function confirmImportDeck() {
  if (!pendingImport) return;
  const report = $("#import-report");
  const { cards, gaps, total } = pendingImport;
  if (S.customDecks.length >= SF_ECON.maxCustomDecks) {
    report.textContent = "You already have " + SF_ECON.maxCustomDecks + " custom decks (the max). Delete one to import this deck.";
    return;
  }
  const id = "cd" + Date.now().toString(36);
  S.customDecks.push({ id, name: "IMPORTED DECK", cards: cards.slice() });
  bDeckId = id;
  bCards = cards.slice();
  bName = "IMPORTED DECK";
  persistBuilder();
  clearImportPreview();
  renderBuilder();
  $("#deck-code-in").value = "";
  if (!gaps.length) {
    report.textContent = "Imported all " + cards.length + " cards \u2014 you own everything in this deck." + (cards.length === 20 ? " Set it ACTIVE to play it." : " It needs exactly 20 cards to play.");
    return;
  }
  const parts = gaps.map((g) => g.label + " \u00d7" + g.missing + (g.cost ? " \u2014 " + g.cost * g.missing + " \u25c6 to craft" : " \u2014 pull-only, can't be crafted"));
  report.textContent = "Imported and saved. You're missing:\n" + parts.join("\n") + (total ? "\nTotal crafting cost: " + total + " \u25c6 (you have " + S.shards + " \u25c6)." : "") + "\nCraft or pull the missing cards and the deck becomes playable.";
}
$("#btn-deck-code").onclick = async () => {
  const out = $("#deck-code-out");
  try {
    out.value = SFDeckCode.encode(bCards);
  } catch (e) {
    $("#builder-msg").textContent = e.message;
    return;
  }
  out.select();
  let copied = false;
  try {
    await navigator.clipboard.writeText(out.value);
    copied = true;
  } catch {}
  $("#builder-msg").textContent = copied ? "Deck code copied — paste it anywhere to share this deck." : "Deck code is in the box — long-press it to copy.";
};
$("#btn-deck-import").onclick = importDeckCode;
$("#builder-select").onchange = (e) => {
  bDeckId = e.target.value;
  if (!bDeckId) {
    ensureBuilderDeck();
    $("#builder-msg").textContent = "";
    renderBuilder();
    return;
  }
  const d = S.customDecks.find((x) => x.id === bDeckId);
  bCards = d ? d.cards.slice() : [];
  bName = d ? d.name : "";
  $("#builder-msg").textContent = "";
  renderBuilder();
};
$("#builder-name").oninput = (e) => {
  bName = e.target.value;
  persistBuilder();
};
$("#builder-search").oninput = () => renderBuilder();
$("#btn-deck-new").onclick = () => {
  if (S.customDecks.length >= SF_ECON.maxCustomDecks) {
    $("#builder-msg").textContent =
      "You already have 12 custom decks (the max).";
    return;
  }
  newBuilderDeck();
  sfx("confirm");
  renderBuilder();
};
$("#btn-deck-dup").onclick = () => {
  if (!bDeckId) return;
  if (S.customDecks.length >= SF_ECON.maxCustomDecks) {
    $("#builder-msg").textContent = "Deck limit reached (12).";
    return;
  }
  const src = S.customDecks.find((x) => x.id === bDeckId);
  const id = "cd" + Date.now().toString(36);
  S.customDecks.push({
    id,
    name: src.name + " COPY",
    cards: src.cards.slice(),
  });
  bDeckId = id;
  bCards = src.cards.slice();
  bName = src.name + " COPY";
  save();
  renderBuilder();
};
$("#btn-deck-del").onclick = () => {
  if (!bDeckId) return;
  S.customDecks = S.customDecks.filter((x) => x.id !== bDeckId);
  if (S.activeCustomDeckId === bDeckId) S.activeCustomDeckId = "";
  bDeckId = "";
  bCards = [];
  bName = "";
  save();
  toast("Deck deleted.");
  enterBuilder();
};
$("#btn-deck-template").onclick = () => {
  if (!bDeckId) {
    $("#builder-msg").textContent = "Create or select a custom deck first.";
    return;
  }
  const srcId = S.chosenDeck || "bulwark";
  const want = SF_DECKS[srcId].cards;
  const have = {};
  const out = [];
  let short = 0;
  for (const n of want) {
    have[n] = (have[n] || 0) + 1;
    if (have[n] <= ownedCount(n)) out.push(n);
    else short++;
  }
  bCards = out;
  persistBuilder();
  $("#builder-msg").textContent = short
    ? `Template loaded with ${short} card(s) missing — you don't own those copies yet.`
    : "Template loaded — full 20-card starter.";
  renderBuilder();
};
$("#btn-deck-activate").onclick = () => {
  if (!bDeckId || SFEngine.validateDeck(bCards, S.collection).length) return;
  persistBuilder();
  S.activeCustomDeckId = bDeckId;
  save();
  sfx("confirm");
  toast("ACTIVE deck set: " + bName);
  renderBuilder();
  renderTitle();
};

/* ================= SHARED ENGINE / MOBILE BATTLE ================= */
let engine = null,
  B = null,
  battleBusy = false,
  battleToken = 0,
  introArmed = false, // One result cue per completed battle
  dockSig = "",
  selected = null,
  mulliganSelection = new Set(),
  networkMatch = null,
  meIndex = 0,
  pollTimer = null,
  lastEvents = [],
  setupState = { trial: null };
const definition = (n) => (n === 0 ? SF_SECRET : CARD[n]);
const me = () => B.sides[meIndex],
  foe = () => B.sides[1 - meIndex];
const AI_PILOTS = {
  bulwark: "WARDEN-9",
  requiem: "MOTHBALL",
  deep: "THE QUIET PRESSURE",
  choir: "CANTOR PRIME",
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let practiceReturn=null;
function startAcademy(id,index=0,resume=false) {
  const practice=(resume&&SFAcademy.restore())||SFAcademy.create(id,index);
  SFAcademy.persist(practice.snapshot());
  openEclipse('academy',practice);
}
function renderAcademy(id) {
  EclipseLearn.open('academy',{id,start:startAcademy,match:()=>startBattle(SF_DECKS.bulwark.cards,'requiem',{tutorial:true}),sound:()=>sfx('tap')});
}
function coachPhase() {
  // One interaction at a time (P4): an academy step is a chain — pick the
  // source, choose the command, pick the target, confirm — and the coach
  // names and highlights only the NEXT link, derived from selection state.
  const step=SFAcademy.step(B);
  if(!step||B.academy.passed||battleBusy)return null;
  const a=step.action;
  if(!a)return{phase:'source',text:step.prompt,step};
  if(selected?.confirm)return{phase:'confirm',text:'Now tap CONFIRM to commit.',step};
  if(selected?.targets)return{phase:'target',text:'Now tap the highlighted target.',step};
  if(a.type==='attack'&&selected?.uid===a.uid)
    return{phase:'command',text:a.overclock?'Now tap Overclock in the command bar.':'Now tap Attack in the command bar.',step};
  if(a.type==='play'){
    const handNum=B.sides[meIndex]?.hand[a.handIndex];
    const playBtn=$('#inspect-play');
    if(handNum!=null&&inspectNum===handNum&&!$('#inspect')?.classList.contains('hidden')&&playBtn&&!playBtn.hidden)
      return{phase:'command',text:'Now tap PLAY CARD.',step};
  }
  return{phase:'source',text:step.prompt,step};
}
function coachHTML() {
  const step=SFAcademy.step(B);
  const cp=step&&!B.academy.passed?coachPhase():null;
  let text=step?(B.academy.passed?step.success:cp?cp.text:step.prompt):B.tutorial?tutorialText():B.modifier?PROFILE.sectors.find(s=>s.id===B.modifier)?.rule:'';
  if(!step&&!B.tutorial&&B.modifier){const ex=[];if(B.modifier2)ex.push('STACKED: '+(PROFILE.sectors.find(s=>s.id===B.modifier2)?.rule||''));if(B.plusCycle)ex.push('RECOVERY+ CYCLE '+(B.plusCycle+1)+' — enemy starts +'+B.plusCycle+' Signal, +'+(3*B.plusCycle)+' Core.');if(ex.length)text=(text?text+' ':'')+ex.join(' ');}
  if(!text)return '';
  const label=step?`${B.academy.passed?'✓':'LEARN'} ${B.academy.step+1}/${SFAcademy.chapter(B.academy.id).steps.length}`:B.tutorial?'TRAINING':'SECTOR';
  return `<aside class="battle-coach" aria-live="polite"><span><b>${label}</b><span>${esc(text)}</span></span><button data-coach-notes aria-label="Open lesson details">?</button></aside>`;
}
let coachPrior=null;
/* Tactical Trials hints are progressive: the lesson-details panel shows
   only what the player has unlocked with the HINT button — a nudge, a
   stronger nudge, then (level 3) the full explanation. Regular lessons
   keep their always-open explanation. */
function trialHintText(step) {
  if (!step) return B.tutorial ? tutorialText() : PROFILE.sectors.find((s) => s.id === B.modifier)?.rule || "";
  if (SFAcademy.chapter(B.academy?.id)?.kind !== "trial") return step.why || "";
  const lvl = B.academy?.hints || 0;
  if (lvl >= 3) return step.why || "";
  if (lvl === 2) return step.hint2 || step.why || "";
  if (lvl === 1) return step.hint1 || "";
  return "No hint taken yet. Tap HINT during the trial for a nudge — the full explanation stays hidden until you ask for it, and solving without it is recorded as a clean clear.";
}
function openCoachNotes() {
  coachPrior=document.activeElement;
  const step=SFAcademy.step(B);
  $('#coach-title').textContent=step?.title || (B.tutorial?'Guided encounter':'Sector rule');
  $('#coach-explanation').textContent = trialHintText(step);
  $('#coach-reset').hidden=!step;
  $('#coach-reset').onclick=()=>{closeCoachNotes();startAcademy(B.academy.id,B.academy.step);};
  $('#academy-notes').classList.remove('hidden');$('#coach-close').focus();
}
function closeCoachNotes() {$('#academy-notes').classList.add('hidden');if(coachPrior?.isConnected)coachPrior.focus();}
function refreshCoach() {
  const root=$('#battle-root');
  if(!root||!B)return;
  document.querySelectorAll('.coach-highlight').forEach(el=>el.classList.remove('coach-highlight'));
  const cp=coachPhase();
  const span=root.querySelector('.battle-coach>span>span');
  if(span&&cp)span.textContent=cp.text;
  decorateCoach(root);
}
function decorateCoach(root) {
  // Single writer of .coach-highlight: clear first so a highlight never
  // lingers on a persistent element (e.g. #inspect-play lives outside the
  // re-rendered battle root) after the guidance has moved on.
  document.querySelectorAll('.coach-highlight').forEach(el=>el.classList.remove('coach-highlight'));
  const btn=label=>[...root.querySelectorAll('#battle-actions button')].find(b=>b.textContent.trim()===label);
  const cp=coachPhase();
  if(cp){
    const a=cp.step.action;
    if(!a)return; // free-form trials: the coach advises, it does not point
    if(cp.phase==='confirm')btn('CONFIRM')?.classList.add('coach-highlight');
    else if(cp.phase==='target'){
      if(a.targetUid)root.querySelector(`[data-unit="${a.targetUid}"]`)?.classList.add('coach-highlight');
      else root.querySelector('[data-enemy-core]')?.classList.add('coach-highlight');
    }
    else if(cp.phase==='command'){
      if(a.type==='attack')btn(a.overclock?'Overclock':'Attack')?.classList.add('coach-highlight');
      else $('#inspect-play')?.classList.add('coach-highlight');
    }
    else{
      let el=a.type==='play'?root.querySelector(`[data-hand="${a.handIndex}"]`):a.uid?root.querySelector(`[data-unit="${a.uid}"]`):null;
      if(a.type==='end')el=btn('END TURN');
      el?.classList.add('coach-highlight');
      if(a.type==='play'&&a.targetUid)root.querySelector(`[data-unit="${a.targetUid}"]`)?.classList.add('coach-highlight');
    }
    return;
  }
  // Guided encounter: the same stepping for its attack lesson — once a
  // creature is selected, guidance moves to Attack, then to CONFIRM.
  if(B?.tutorial&&!B.lesson?.attack&&B.phase==='battle'&&!battleBusy){
    if(selected?.confirm)btn('CONFIRM')?.classList.add('coach-highlight');
    else if(selected?.uid&&!selected?.targets)btn('Attack')?.classList.add('coach-highlight');
  }
}
function legalActions() {
  if (B?.academy?.passed) return [];
  return networkMatch
    ? networkMatch.actions || []
    : engine?.legalActions(meIndex) || [];
}
function persistBattle() {
  if (B?.academy && engine) {
    if (!SFAcademy.persist(engine.snapshot())) toast("Practice could not save on this device.");
    return;
  }
  if (!onlineUser && engine && networkMatch?.kind !== "p2p") {
    S.battle = B.over ? null : engine.snapshot();
    // v79: the match log persists WITH the snapshot, so resuming a battle
    // restores its replay context (seed, start record, actions so far)
    // instead of finishing a match whose recording lost its first half.
    S.battleLog = !B.over && matchLog ? clone(matchLog) : null;
    save();
  }
}
function handFace(d) {
  return cardFace(d, {variant:preferredPrint(d.n)});
}
function battleCard(c, enemy) {
  const d = definition(c.n),
    v = enemy ? "std" : preferredPrint(c.n);
  const target = selected?.targets?.some((a) => a.targetUid === c.uid || (selected.splitSecond && a.targetUid2 === c.uid)),
    active = selected?.uid === c.uid;
  const ready = !enemy && !battleBusy && B.active === meIndex && legalActions().some((a) => a.uid === c.uid);
  const status = c.quar ? "LOCKED" : c.corr >= 3 ? "CORRUPTED" : c.sick ? "NEW" : c.attacked ? "USED" : ready ? "READY" : "WAITING";
  const bonded = c.n === 135 && (enemy ? foe() : me()).field.some((x) => x.n === 153);
  const kwChips = (d.kw || []).map((k) => ` <span class="kw-label ${k}">${k === "overrun" ? "\u00bb OVERRUN" : "SIPHON"}</span>`).join("");
  const attacks = networkMatch
    ? null
    : engine.damage(enemy ? 1 - meIndex : meIndex, c, null);
  return `<div class="combat-slot ${v === "holo" ? "foil-print" : v === "fa" ? "fullart-print" : ""} ${target ? "targetable" : ""} ${active ? "selected" : ""}" data-ready="${ready}" data-unit="${c.uid}" data-enemy="${enemy ? 1 : 0}" role="button" tabindex="0" aria-label="${esc(d.name)}, ${c.hp} HP${target ? ", valid target" : ""}">
   ${cardFace(d, { variant: v, inst: { hp: c.hp, corr: c.corr, depth: c.depth, shield: c.shield, sick: c.sick, buffNext: c.buffNext || 0, tbuff: c.tbuff || 0 } })}
   <div class="combat-state" data-state="${status}">\u2665 ${c.hp} \u00b7 ${status}${attacks != null ? ` \u00b7 \u2694 ${attacks}` : ""}${target ? ' <span class="target-label">\u25ce TARGET</span>' : ""}${bonded ? ' <span class="bond-label">\u26e8 BONDED</span>' : ""}${kwChips}</div>
   <button class="unit-info" data-info="${c.uid}" title="View card" aria-label="View ${esc(d.name)}">${OPTIC}</button></div>`;
}
function sideFaction(enemy) {
  if (enemy) {
    if (B.aiDeckId && SF_DECKS[B.aiDeckId]) return SF_DECKS[B.aiDeckId].faction;
    if (typeof p2p !== "undefined" && p2p && p2p.foeCards) return PROFILE.deckFaction(p2p.foeCards);
    return null;
  }
  const list = B.playerCards || (typeof networkMatch !== "undefined" && networkMatch ? networkMatch.myDeck : null) || (typeof p2p !== "undefined" && p2p ? p2p.myCards : null);
  return list ? PROFILE.deckFaction(list) : null;
}
function hud(s, enemy) {
  const fac = sideFaction(enemy);
  const capacity = Math.min(5, Math.max(1, s.turn));
  const isTarget = enemy && selected?.targets?.some((a) => a.targetUid == null);
  return `<div class="compact-hud ${enemy ? "hud-enemy" : "hud-player"}${fac ? " fac-" + fac.toLowerCase() : ""}" data-hud-side="${enemy ? 1 - meIndex : meIndex}"${fac ? ` style="--fac:var(--f${fac})"` : ""}>
    <div class="core-orb ${enemy ? "foe" : "me"} ${isTarget ? "targetable" : ""}" ${enemy ? 'data-enemy-core role="button" tabindex="0"' : 'role="img"'} aria-label="${enemy ? "Enemy" : "Your"} Core ${s.core} of 30"><b>${s.core}</b><small>CORE</small></div>
    <div class="hud-main"><b>${esc(s.name)}</b><div class="core-meter" role="meter" aria-label="${enemy ? "Enemy" : "Your"} Core health" aria-valuemin="0" aria-valuemax="30" aria-valuenow="${Math.max(0,s.core)}"><i style="width:${Math.max(0,Math.min(100,s.core/30*100))}%"></i></div><span>Turn ${s.turn} · Deck ${s.pile.length}<i class="hudDepth" style="--n:${s.pile.length}"></i>· Hand ${s.hand.length}</span>
    <div class="relic-strip">${Object.values(s.relics).map((d) => `<button data-inspect-relic="${d.n}" title="${esc(d.ab)}">${esc(d.name)}</button>`).join("")}</div></div>
    <div class="resources"><div class="bandwidth" aria-label="Bandwidth ${s.bw} of ${capacity}"><b>${s.bw}<small> / ${capacity} BW</small></b><span class="resource-pips" aria-hidden="true">${Array.from({length:5},(_,i)=>`<i class="${i < s.bw ? "charged" : i < capacity ? "spent" : "future"}"></i>`).join("")}</span></div><b class="signal-value">⬡ ${s.signal}<small> SIGNAL</small></b></div>
  </div>`;
}
function tutorialText() {
  if (!B.tutorial) return "";
  const steps = B.lesson || {};
  if (B.phase === "mulligan")
    return "1 / 6 · Your opening hand: tap cards to replace, then lock it. Training gives you a guaranteed low-cost opening.";
  if (!steps.play)
    return "2 / 6 · Tap a card in your hand to read it, then choose Play. Bandwidth pays its cost. Start with a creature.";
  if (!steps.end)
    return "3 / 6 · Your new creature needs a turn to prepare. Tap End turn. Bandwidth grows each turn, up to 5.";
  if (!steps.attack) {
    if (selected?.confirm) return "4 / 6 · Tap CONFIRM to strike.";
    if (selected?.targets) return "4 / 6 · Now tap the enemy you want to hit. A preview shows the result.";
    if (selected?.uid) return "4 / 6 · Now tap Attack in the command bar.";
    return "4 / 6 · Tap a ready creature, then Attack. Defenders protect the Core; Taunt limits targets.";
  }
  if (!steps.overclock)
    return "5 / 6 · Build Signal with SENTIPUP or SIGNAL BATTERY. Deploy AEGIS PRIME when you have 4 Bandwidth; next turn, select Overclock with 3 Signal. At 3 Corruption a creature loses an action.";
  return "6 / 6 · Finish the battle by reducing the enemy Core to zero. Firewall controls with shields; Deep builds Depth; Choir gains Resonance; Glitch spreads Corruption.";
}
function readySummary(actions) {
  if (B.phase !== "battle" || battleBusy || B.active !== meIndex) return "";
  const units = new Set(actions.filter((a) => a.uid != null).map((a) => a.uid)).size;
  const cards = new Set(actions.filter((a) => a.type === "play").map((a) => a.handIndex)).size;
  return `<div class="readiness" aria-label="Available actions"><span><b>${units}</b> creature${units === 1 ? "" : "s"} ready</span><span><b>${cards}</b> card${cards === 1 ? "" : "s"} playable</span></div>`;
}
function requestEndTurn() {
  const ready = new Set(legalActions().filter((a) => a.uid != null).map((a) => a.uid)).size;
  if (ready) {
    selected = { confirm: { type: "end" }, prompt: `${ready} creature${ready === 1 ? " still has" : "s still have"} an action. End your turn anyway?` };
    renderBattle();
  } else perform({ type: "end" });
}
let endAudio;
function scoreMatch(outcome){
  if(document.hidden||S.settings.mute)return;
  if(outcome===0&&S.settings.music>0){
    stopVictory();
    const clip=victoryMusic=new Audio(AUD+'score/'+arenaMusic()+'-win.mp3');
    applyMusicVol();
    clip.onended=()=>{if(victoryMusic===clip)stopVictory()};
    clip.play().catch(()=>{if(victoryMusic===clip){stopVictory();sfx('victory')}});
    return
  }
  sfx(outcome===0?'victory':outcome===1?'defeat':'turn');
  try{
    if(window.AudioContext){
      endAudio??=new AudioContext();
      Verdict.chord(endAudio,endAudio.destination,outcome,S.settings.sfx/100)
    }
  }catch{} // The recorded cue also works without Web Audio.
}
function renderBattle() {
  requestAnimationFrame(() => kickVideos());
  if (!B) return;
  if(lobbyScore){
    if(B.over)setMusic("menu");
    else syncLobbyScore()
  }
  SFArena.cancelDrag();
  const root = $("#battle-root"),
    handScroll = root.querySelector(".mobile-hand")?.scrollLeft || 0,
    keep = new Map(
      [...root.querySelectorAll("[data-unit] video")].map((v) => [
        v.closest("[data-unit]").dataset.unit,
        v,
      ]),
    );
  root.classList.toggle("arena", !B.over && !B.academy?.finished);
  root.classList.toggle("result-mode", !!B.over || !!B.academy?.finished);
  root.setAttribute("aria-busy", String(battleBusy));
  if (B.academy && (B.academy.finished || B.over)) {
    // passed is the step verdict; finished means the whole chapter is done.
    // A trial can pass mid-chapter WITH the battle over (its goal was lethal),
    // which is neither a chapter completion nor a failure.
    const c=SFAcademy.chapter(B.academy.id), passed=B.academy.passed, finished=B.academy.finished, stepNow=c.steps[B.academy.step];
    const hintLine = c.kind === "trial" && passed ? (B.academy.hints ? " Solved with " + B.academy.hints + " hint" + (B.academy.hints > 1 ? "s" : "") + " — your best on record counts the fewest." : " Solved without a single hint — clean clear.") : "";
    root.innerHTML=`<div class="academy-result"><span class="academy-emblem">${SFUI.icon(passed?'trophy':'training')}</span><p class="eyebrow">${passed?(finished?'LESSON COMPLETE':'TRIAL CLEARED'):'TRY ANOTHER APPROACH'}</p><h2>${esc(c.name)}</h2><p>${passed?esc(finished?c.steps.at(-1).success:stepNow.success)+hintLine:B.academy.failed?esc(B.academy.failed)+' No cards or currency lost.':'No cards or currency lost. Reset the exercise and try again.'}</p><p class="fineprint">Loaned cards · practice progress saved on this device</p><button class="m-btn primary" id="academy-return">${passed?(finished?'Choose next lesson':'Next trial'):'Back to training'}</button><button class="m-btn" id="academy-replay">${passed?(finished?'Replay lesson':'Replay trial'):'Retry exercise'}</button></div>`;
    $('#academy-return').onclick=()=>{ if(passed&&!finished) startAcademy(c.id,B.academy.step+1); else show('academy'); };
    $('#academy-replay').onclick=()=>startAcademy(c.id,finished?0:B.academy.step);
    return;
  }

  root.dataset.turn = battleBusy ? "resolving" : B.active === meIndex ? "player" : "opponent";
  if (B.over) {
    const draw = B.winner === -1,
      won = B.winner === meIndex;
    const intro=introArmed||!root.querySelector('.verdict');
    introArmed=false;
    const foeLabel = networkMatch?.kind==='p2p'?p2p?.foeName:B.sides[1-meIndex].name;
    const canReplay = !networkMatch && !B.campaignNode && !B.trialDeck && !B.tutorial && B.playerCards?.length;
    const canRematch = networkMatch?.kind === "p2p" && p2p && !p2pDead;
    const rematchBtn = canRematch ? `<button class="m-btn${p2p.rematchOffered && !p2p.rematchWant ? " primary" : ""}" id="r-rematch" ${p2p.rematchWant ? "disabled" : ""}>${p2p.rematchWant ? (p2p.rematchOffered ? "Starting rematch\u2026" : "Rematch requested \u2014 waiting for your friend\u2026") : p2p.rematchOffered ? esc(p2p.foeName || "Your friend") + " wants a rematch \u2014 tap to accept" : "Rematch friend"}</button>` : "";
    const canEdit = !!S.activeCustomDeckId && !B.campaignNode && !B.trialDeck && !B.tutorial;
    const mode=B.campaignNode?'Network Recovery':B.trialDeck?'Faction Trial':B.tutorial?'Training match':networkMatch?'Friend duel':'Quick Battle';
    const btn=(id,label)=>'<button id="r-'+id+'">'+label+'</button>';
    const primary=B.campaignNode?btn('campaign','Continue recovery'):canReplay?btn('again',won?'Play again':'Try again'):
      rematchBtn||btn('home','Return home');
    const extra=(lastReport&&!B.tutorial?btn('report','Report a problem'):'')+(canEdit?btn('edit','Edit this deck'):'');
    const bd=networkMatch?networkReward:lastReward;
    const earned=(networkMatch?.kind==='p2p'?lastReward:bd)?.cores;
    const credits=networkMatch?.kind==='p2p'||!bd?0:(bd.total||0)+(bd.quests?.length||0)*30;
    const summary=B.trialDeck&&won?'Unlocked · '+SF_DECKS[B.trialDeck].name:
      earned?.length?'Core unlocked · '+earned.join(' + '):bd?.packs?'+'+bd.packs+' booster pack'+(bd.packs===1?'':'s'):bd?.unlocks?.[0]?'Unlocked · '+bd.unlocks[0]:'';
    const details=rewardLineHTML()+(earned?.length?'<div class="vr-extra"><button data-next-profile>View Core showcase</button></div>':'')+nextUnlockResultsHTML()+(extra?'<div class="vr-extra">'+extra+'</div>':'');
    Verdict.show(root,{b:B,field:PROFILE.matchField("career",B.campaignNode,networkMatch?.field||equippedArena()),me:meIndex,mode,opponent:foeLabel,primary,home:primary.includes('id="r-home"')?'':btn('home','Home'),
      summary:[summary,bd?.seasonXP?'+'+bd.seasonXP+' Season XP':''].filter(Boolean).join(' · '),details,reward:credits?'+'+credits:'',intro,motion:!SFUI.prefs.motion});
    if(intro){scoreMatch(draw?-1:won?0:1);haptic(draw?40:won?[40,65,110]:[155,70,40]);applyMusicVol()}
    $("#r-home").onclick = () => {home();playTab()};
    if ($("#r-campaign")) $("#r-campaign").onclick = () => show("campaign");
    if ($("#r-again")) $("#r-again").onclick = () => startBattle(B.playerCards.slice(), B.aiDeckId);
    if ($("#r-rematch")) $("#r-rematch").onclick = requestRematch;
    if ($("#r-report")) $("#r-report").onclick = () => openFeedback("results");
    if ($("#r-edit")) $("#r-edit").onclick = () => { const d = S.customDecks.find((x) => x.id === S.activeCustomDeckId); if (!d) return; bDeckId = d.id; bCards = d.cards.slice(); bName = d.name; show("builder"); };
    wireNextUnlock(root);
    return;
  }
  const myTurn = B.active === meIndex && !battleBusy,
    actions = legalActions();
  const fields = (s) => {
    const mine = s === me();
    return (
      s.field.map((c) => battleCard(c, !mine)).join("") +
      Array.from(
        { length: 3 - s.field.length },
        () => `<div class="combat-empty ${mine ? "mine" : "foe"}">${mine ? "<span>DEPLOY</span>" : ""}</div>`,
      ).join("")
    );
  };
  const mulligan = B.phase === "mulligan";
  root.innerHTML = `<div class="arena-header">
   <div class="battle-toolbar"><button class="arena-home" aria-label="Home">${SFUI.icon("home")}</button><span class="turn-state" role="status">${networkMatch?.kind === "pvp" ? '<span id="turn-clock"></span> · ' : ""}${mulligan ? "OPENING HAND" : battleBusy ? "RESOLVING ACTION" : myTurn ? "YOUR TURN" : "OPPONENT TURN"}</span><details class="battle-history"><summary aria-label="Open battle log">Log</summary><div>${B.log.map((m) => `<p>${m}</p>`).join("") || "No actions yet."}<h4>INSTALLED RELICS</h4>${B.sides.map((side,i)=>`<p>${i===meIndex?"YOUR":"RIVAL"} RELICS</p>`+Object.values(side.relics).map(d=>`<button class="mini-btn" data-inspect-relic="${d.n}">${esc(d.name)}</button>`).join("")).join("")}</div></details><button id="battle-report" aria-label="Report a problem">Report</button><button id="battle-concede">${B.academy?'Exit':'Concede'}</button><button class="arena-settings" aria-label="Settings">⚙</button></div></div>
   <div class="arena-board">${hud(foe(), true)}<div class="combat-field${sideFaction(true) ? " fac-" + sideFaction(true).toLowerCase() : ""}" data-field-side="${1 - meIndex}" aria-label="Opponent creatures"${sideFaction(true) ? ` style="--fac:var(--f${sideFaction(true)})"` : ""}>${fields(foe())}</div>
   <div class="combat-field${sideFaction(false) ? " fac-" + sideFaction(false).toLowerCase() : ""}" data-field-side="${meIndex}" aria-label="Your creatures"${sideFaction(false) ? ` style="--fac:var(--f${sideFaction(false)})"` : ""}>${fields(me())}</div>${hud(me(), false)}</div>
   <section class="arena-hand" aria-label="Your hand"><div class="hand-toolbar"><div class="hand-label">YOUR HAND · ${me().hand.length}<small>${mulligan ? "Tap cards to replace" : "Tap to inspect · drop to play"}</small></div><button id="hand-toggle" aria-expanded="false" aria-controls="battle-hand">Expand hand</button></div>
   ${readySummary(actions)}
   <div class="mobile-hand" id="battle-hand">${me()
     .hand.map((n, i) => {
       const d = definition(n),
         can = actions.some((a) => a.type === "play" && a.handIndex === i);
       return `<button class="hand-card r${d.r} ${can ? "playable" : ""} ${mulliganSelection.has(i) ? "replace" : ""}" style="--card-accent:var(--f${d.f})" data-hand="${i}" aria-label="${esc(d.name)}, ${d.t === "C" ? "creature" : d.t === "P" ? "protocol" : "relic"}, cost ${d.cost}${mulliganSelection.has(i) ? ", selected for replacement" : ""}">${handFace(d)}${mulliganSelection.has(i) ? "<em>REPLACE</em>" : ""}</button>`;
     })
     .join("")}</div></section>
   <div class="battle-dock">${coachHTML()}<div id="battle-prompt" role="status">${esc(selected?.prompt || (mulligan ? "Replace any cards once, or keep your hand." : battleBusy ? "Resolving action…" : myTurn ? "Tap a card or creature to choose an action." : "Your opponent is playing."))}</div><div id="battle-actions"></div></div>`;
  root.querySelector(".mobile-hand").scrollLeft = handScroll;
  for (const v of root.querySelectorAll("[data-unit] video")) {
    const old = keep.get(v.closest("[data-unit]").dataset.unit);
    if (old && old.getAttribute("src") === v.getAttribute("src"))
      v.replaceWith(old);
  }
  root.querySelectorAll("[data-hand]").forEach(
    (el) =>
      (el.onclick = () => {
        const i = +el.dataset.hand;
        if (mulligan) {
          if (B.mulligans[meIndex] || battleBusy) return;
          mulliganSelection.has(i)
            ? mulliganSelection.delete(i)
            : mulliganSelection.add(i);
          renderBattle();
        } else inspectHand(i);
      }),
  );
  root.querySelectorAll("[data-unit]").forEach((el) => {
    const activate = () =>
      clickUnit(+el.dataset.unit, el.dataset.enemy === "1");
    el.onclick = activate;
    el.onkeydown = (e) => {
      if (e.target === el && ["Enter", " "].includes(e.key)) {
        e.preventDefault();
        activate();
      }
    };
  });
  root.querySelectorAll("[data-info]").forEach(
    (el) =>
      (el.onclick = (e) => {
        e.stopPropagation();
        const c = B.sides
          .flatMap((s) => s.field)
          .find((c) => c.uid === +el.dataset.info);
        inspectCreature(c);
      }),
  );
  root
    .querySelectorAll("[data-inspect-relic]")
    .forEach(
      (el) => (el.onclick = () => openInspect(+el.dataset.inspectRelic)),
    );
  const core = root.querySelector("[data-enemy-core]");
  core.onclick = () => {
    const a = selected?.targets?.find((a) => a.targetUid == null);
    if (a) confirmAction(a);
  };
  core.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) core.click();
  };
  $("#battle-report").onclick = () => openFeedback("battle");
  $("#battle-concede").onclick = () => {
    if (B.academy) {home();return;}
    if (!battleBusy && confirm("Concede this battle?"))
      perform({ type: "concede" });
  };
  root.querySelector('.arena-home').onclick=home;
  root.querySelector('.arena-settings').onclick=()=>$('#btn-settings').click();
  root.querySelector('[data-coach-notes]')?.addEventListener('click',openCoachNotes);
  const controls = $("#battle-actions");
  function button(text, action, disabled = false) {
    const b = document.createElement("button");
    b.className = "m-btn" + (["CONFIRM", "END TURN", "Keep hand", "Attack"].includes(text) ? " primary" : "");
    b.textContent = text;
    b.disabled = disabled;
    b.onclick = action;
    controls.appendChild(b);
  }
  if (B.academy?.passed) {
    button("NEXT EXERCISE",()=>startAcademy(B.academy.id,B.academy.step+1),battleBusy);
  } else if (mulligan) {
    button(
      B.mulligans[meIndex]
        ? "Waiting for opponent…"
        : mulliganSelection.size
          ? "Replace " + mulliganSelection.size + " & lock hand"
          : "Keep hand",
      () => perform({ type: "mulligan", indices: [...mulliganSelection] }),
      battleBusy || B.mulligans[meIndex],
    );
  } else if (selected?.confirm) {
    button("CONFIRM", () => perform(selected.confirm), battleBusy);
    button("Cancel", () => {
      selected = null;
      renderBattle();
    });
  } else if (selected?.uid && !selected.targets) {
    const available = actions.filter((a) => a.uid === selected.uid);
    for (const [label, predicate] of [
      ["Attack", (a) => a.type === "attack" && !a.overclock],
      ["Overclock", (a) => a.type === "attack" && a.overclock],
      ["Heal / cleanse", (a) => a.type === "heal"],
      ["Glitch out", (a) => a.type === "clearCorruption"],
    ]) {
      const group = available.filter(predicate);
      if (group.length) button(label, () => chooseTargets(group));
    }
    if (!available.length) button("No available action", () => {}, true);
    button("Cancel", () => {
      selected = null;
      renderBattle();
    });
  } else if (selected?.targets) {
    button("Cancel targeting", () => {
      selected = null;
      renderBattle();
    });
  } else
    button(
      myTurn ? "END TURN" : "WAITING…",
      requestEndTurn,
      !myTurn,
    );
  if (B.academy?.attempts && !B.academy.passed) button("Retry exercise",()=>startAcademy(B.academy.id,B.academy.step),battleBusy);
  if (B.academy && !B.academy.passed && !B.over && SFAcademy.chapter(B.academy.id)?.kind === "trial" && (B.academy.hints || 0) < 3) {
    const lvl = B.academy.hints || 0;
    button(lvl === 0 ? "HINT" : lvl === 1 ? "STRONGER HINT" : "EXPLAIN SOLUTION", () => {
      B.academy.hints = lvl + 1;
      persistBattle();
      openCoachNotes();
      renderBattle();
    }, battleBusy);
  }
  // Spotlight the command bar whenever a fresh selection lands commands in it,
  // so new players learn to look down (playtest feedback, Oct 22).
  const dockKind = B.academy?.passed ? "P" : mulligan ? "M" : selected ? (selected.targets ? "T" : selected.confirm ? "C" : "U") : "N";
  const dockSigNow = battleToken + "|" + dockKind;
  if (dockSigNow !== dockSig) {
    if (dockKind === "U" || dockKind === "T" || dockKind === "C") {
      const dock = root.querySelector(".battle-dock");
      if (dock) dock.classList.add("dock-pulse");
    }
    dockSig = dockSigNow;
  }
  SFArena.bind(root, {
    viewer: meIndex,
    canInteract: () => !battleBusy && !document.hidden && B.phase === "battle" && B.active === meIndex && currentScreen === "battle",
    actions: i => legalActions().filter(a => a.type === "play" && a.handIndex === i),
    drop: (i, uid) => {
      const available = legalActions().filter(a => a.type === "play" && a.handIndex === i);
      if (!available.length) return;
      const candidates=available.filter(a=>a.targetUid===uid || (uid==null && a.targetUid==null));
      if (!candidates.length) return;
      if (definition(me().hand[i]).fx === 'overwrite') {
        selected={fromDrag:true,prompt:"Choose your creature for the HP swap.",targets:candidates.map(a=>({...a,targetUid:a.allyUid,_enemy:uid}))};
        renderBattle();
      } else perform(candidates[0]);
    },
    unitActions: uid => legalActions().filter(a => a.type === "attack" && a.uid === uid),
    unitDrop: (uid, targetUid) => {
      const a = legalActions().find(a => a.type === "attack" && a.uid === uid && a.targetUid === targetUid);
      if (a) perform(a);
    },
  });
  decorateCoach(root);
  updateTurnClock();
  kickVideos();
}
function updateTurnClock() {
  const el = $("#turn-clock");
  if (!el || !networkMatch?.deadline) return;
  const seconds = Math.max(
    0,
    Math.ceil((networkMatch.deadline - Date.now()) / 1000),
  );
  el.textContent =
    Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
setInterval(updateTurnClock, 1000);
function inspectCreature(c) {
  if (!c) return;
  openInspect(c.n);
  // Battle mode: strip the collection furniture (crafting, print picker,
  // ownership counts) and show the unit's live state instead — this view is
  // for reading the card you already played, mid-battle.
  const d = definition(c.n);
  const sideIndex = B.sides.findIndex((s) => s.field.includes(c));
  const enemy = sideIndex !== meIndex;
  $("#btn-craft").style.display = "none";
  const printLabel = $("#inspect-print")?.closest("label");
  if (printLabel) printLabel.style.display = "none";
  const status = c.quar ? "LOCKED" : c.corr >= 3 ? "CORRUPTED" : c.sick ? "NEW" : c.attacked ? "USED" : sideIndex === B.active && !battleBusy && legalActions().some((a) => a.uid === c.uid) ? "READY" : "WAITING";
  const effAtk = networkMatch ? null : engine.damage(sideIndex, c, null);
  const chips = [];
  if (c.corr > 0) chips.push(`Corruption ${c.corr}/3`);
  if (c.depth > 0) chips.push(`Depth ${c.depth}`);
  if (c.amp) chips.push("Amplified");
  if (c.tbuff) chips.push(`Attack +${c.tbuff}`);
  if (c.buffNext) chips.push(`Buff pending +${c.buffNext}`);
  if (c.debuff) chips.push(`Weakened \u2212${c.debuff}`);
  $("#inspect-meta").innerHTML =
    `<div class="im-row"><b>${esc(d.name)}</b></div>
     <div class="im-row">${enemy ? "ENEMY" : "YOUR"} CREATURE \u00b7 ON THE FIELD \u00b7 ${status}</div>
     <div class="im-row">\u2665 HP ${c.hp}/${c.maxhp}${effAtk != null ? ` \u00b7 \u2694 ATK ${effAtk}` : ` \u00b7 \u2694 ATK ${d.atk}`}${c.shield ? ` \u00b7 Shield ${c.shield}` : ""}</div>
     ${chips.length ? `<div class="im-row">${chips.join(" \u00b7 ")}</div>` : ""}`;
  $("#inspect-note").textContent = c.quar
    ? "Quarantined until the end of the turn."
    : c.corr >= 3
      ? "Three Corruption: on its turn it must glitch out \u2014 clear the Corruption and lose the action \u2014 unless it is cleansed first."
      : c.sick
        ? "Just deployed: it can act from its controller's next turn."
        : c.attacked
          ? "It has already acted this turn."
          : enemy
            ? "Enemy creature \u2014 its printed text is public. Stats above are its current state."
            : "Ready. Close this view and tap the creature to give it an order.";
}
function inspectHand(i) {
  const n = me().hand[i];
  if (n === undefined) return;
  openInspect(n);
  // Battle mode: same strip as inspectCreature — no craft button, no print
  // picker, no ownership counts. In a fight the meta speaks battle, not
  // collection; a first-time player needs the card and the Play button.
  const d = definition(n);
  $("#btn-craft").style.display = "none";
  const handPrintLabel = $("#inspect-print")?.closest("label");
  if (handPrintLabel) handPrintLabel.style.display = "none";
  $("#inspect-meta").innerHTML =
    `<div class="im-row"><b>${esc(d.name)}</b></div>
     <div class="im-row">${RAR_NAME[d.r]} \u00b7 ${d.f} \u00b7 ${d.t === "C" ? "Creature" : d.t === "P" ? "Protocol" : "Relic"}</div>
     <div class="im-row">IN YOUR HAND \u00b7 COST ${d.cost} BW</div>`;
  const play = $("#inspect-play");
  play.hidden = false;
  const available = legalActions().filter(
    (a) => a.type === "play" && a.handIndex === i,
  );
  play.disabled = battleBusy || !available.length;
  play.textContent = battleBusy ? "RESOLVING…" : available.length ? "PLAY CARD" : "UNAVAILABLE";
  if (!available.length)
    $("#inspect-note").textContent =
      B.active !== meIndex
        ? "Wait for your turn."
        : "Check Bandwidth, field space, relic duplicates, and valid targets.";
  else $("#inspect-note").textContent = `Ready \u2014 ${d.cost} BW to play.`;
  play.onclick = () => {
    $("#inspect").classList.add("hidden");
    chooseTargets(available);
  };
  refreshCoach();
}
function clickUnit(uid, enemy) {
  if (battleBusy) return;
  if (selected?.targets) {
    if (selected.splitSecond) {
      const second = selected.targets.filter((a) => a.targetUid2 === uid);
      if (second.length) { confirmAction(second[0]); return; }
    }
    const candidates = selected.targets.filter((a) => a.targetUid === uid);
    if (candidates.length) {
      if (
        !candidates[0]._enemy &&
        candidates[0].type === "play" &&
        definition(me().hand[candidates[0].handIndex]).fx === "overwrite"
      ) {
        selected = {
          fromDrag: !!selected.fromDrag,
          prompt: "Choose your creature for the HP swap.",
          targets: candidates.map((a) => ({
            ...a,
            targetUid: a.allyUid,
            _enemy: uid,
          })),
        };
        renderBattle();
        return;
      }
      // REWRITE (v121): an Eleventh Day Overclock action set with several
      // targetUid2 variants means the first tap picked one creature of the
      // pair — move to the second-pick step with exactly those variants.
      if (
        candidates.length > 1 &&
        candidates[0].type === "attack" &&
        candidates[0].overclock &&
        candidates[0].targetUid2 !== undefined &&
        !selected.splitSecond
      ) {
        const atk = me().field.find((c) => c.uid === candidates[0].uid);
        if (atk && definition(atk.n).oc?.k === "ocRewrite") {
          selected = {
            targets: candidates,
            splitSecond: true,
            prompt: "REWRITE: tap the second creature — the two swap current HP.",
          };
          renderBattle();
          return;
        }
      }
      let a = candidates[0];
      if (a._enemy) {
        a = { ...a, targetUid: a._enemy };
        delete a._enemy;
      }
      // TWICE-BORN (v99): a split striker picking a creature target gets a
      // second step — where does the other strike land?
      if (a.type === "attack" && a.targetUid != null && a.targetUid2 === undefined) {
        const attacker = me().field.find((c) => c.uid === a.uid);
        const adef = attacker && definition(attacker.n);
        if (attacker && (adef.fx === "splitHit" || (a.overclock && adef.oc && adef.oc.k === "ocGriever"))) {
          const options2 = [...new Set(legalActions().filter((x) => x.type === "attack" && x.uid === a.uid && !!x.overclock === !!a.overclock).map((x) => x.targetUid).filter((t) => t != null))];
          if (options2.some((t) => t !== a.targetUid)) {
            selected = {
              targets: options2.map((t2) => ({ ...a, targetUid2: t2 })),
              splitSecond: true,
              prompt: adef.fx === "splitHit" ? "Second strike: tap where it lands — tap the same target and both strikes land there." : "DOUBLE END: tap the second enemy — tap the same target and the second face finds the strongest other enemy.",
            };
            renderBattle();
            return;
          }
        }
      }
      confirmAction(a);
      return;
    }
  }
  const c = (enemy ? foe() : me()).field.find((c) => c.uid === uid);
  if (!c) return;
  if (enemy || B.active !== meIndex) {
    inspectCreature(c);
    return;
  }
  const reason = c.sick
    ? "Just deployed: ready next turn."
    : c.attacked
      ? "Already acted this turn."
      : c.quar
        ? "Quarantined until turn end."
        : c.corr >= 3
          ? "Three Corruption: choose Glitch out to clear it and lose this action."
          : "Choose an action.";
  selected = { uid, prompt: definition(c.n).name + " — " + reason };
  renderBattle();
}
function chooseTargets(actions) {
  if (!actions.length) return;
  const distinct = actions.filter(
    (a, i) =>
      actions.findIndex((b) => JSON.stringify(b) === JSON.stringify(a)) === i,
  );
  // Non-targeting effects have equivalent target permutations; use the null target.
  const support = distinct.find(
    (a) =>
      a.type === "attack" &&
      a.overclock &&
      ["ocPressure", "ocFirstHymn", "ocSaintFreq"].includes(
        definition(me().field.find((c) => c.uid === a.uid)?.n)?.oc?.k,
      ),
  );
  if (support) {
    confirmAction({ ...support, targetUid: null });
    return;
  }
  const untargeted = distinct.find((a) => a.targetUid == null);
  if (untargeted) {
    confirmAction(untargeted);
    return;
  }
  selected = {
    targets: distinct,
    prompt: "Tap a highlighted target. Tap ⓘ to inspect without acting.",
  };
  renderBattle();
}
function confirmAction(a) {
  if (selected?.fromDrag) {perform(a);return;}
  let prompt = "Confirm this action?";
  if (engine && !networkMatch) {
    const p = engine.preview(meIndex, a);
    if (p.error) {
      toast(p.error);
      return;
    }
    const enemy = p.sides[1 - meIndex],
      ally = p.sides[meIndex];
    const target =
      foe().field.find((c) => c.uid === a.targetUid) ||
      me().field.find((c) => c.uid === a.targetUid);
    if (target) {
      const after = p.sides
        .flatMap((s) => s.field)
        .find((c) => c.uid === target.uid);
      prompt =
        definition(target.n).name +
        ": " +
        (after
          ? `${target.hp} → ${after.hp} HP · shield ${target.shield} → ${after.shield}`
          : "KO");
    } else if (enemy.coreDelta)
      prompt = `Enemy Core ${foe().core} → ${enemy.core}.`;
    else if (ally.coreDelta) prompt = `Your Core ${me().core} → ${ally.core}.`;
    else prompt = "Confirm " + (a.overclock ? "Overclock" : a.type) + "?";
  } else if (networkMatch) {
    prompt =
      "Confirm action? The server validates targets, costs, and effects.";
  }
  const actionCard = a.type === "play" ? definition(me().hand[a.handIndex]) : a.uid ? definition(me().field.find((c) => c.uid === a.uid)?.n) : null;
  if (actionCard) prompt = actionCard.name + (a.type === "play" ? " · " + actionCard.cost + " BW" : a.overclock ? " · OVERCLOCK" : "") + " — " + prompt;
  selected = { confirm: a, prompt };
  renderBattle();
}
/* v84: the results screen itemizes what the match actually paid. The
   breakdown comes from SFProfile.result() (local) or the server match
   view (networkReward); quest completions during the battle ride along.
   Before this, the screen hardcoded the base 40/15 and hid campaign
   bonuses, packs, mastery grants and quest credits entirely. */
function nextUnlockResultsHTML() {
  const html = nextUnlockStripHTML();
  return html ? `<div class="result-next">${html}</div>` : "";
}
function SF_Cards_FirstCommon(faction) { return SF_CARDS.find((c) => c.f === faction && c.r === "C"); }
function rewardLineHTML() {
  if (networkMatch?.kind === "p2p")
    return `<p>Friend duel \u00b7 result recorded on this device \u00b7 unranked, no currency.</p>`;
  const bd = networkMatch ? networkReward : lastReward;
  if (!bd || !((bd.lines || []).length || (bd.extras || []).length || (bd.quests || []).length))
    return `<p>${networkMatch ? "Rewards and collection saved by the server." : "Progress saved."}</p>`;
  const rows = [
    ...(bd.lines || []).map((l) => `<div class="rw-row"><span class="rw-label"><i class="rw-ico coin" aria-hidden="true">\u2b21</i>${esc(l.label)}</span><b>+${l.credits}</b></div>`),
    ...(bd.quests || []).map((q) => `<div class="rw-row"><span class="rw-label"><i class="rw-ico quest" aria-hidden="true">\u2713</i>Quest complete \u2014 ${esc(q)}</span><b>+30</b></div>`),
    ...(bd.mastery ? [`<div class="rw-row"><span class="rw-label">${bd.mastery.granted && SF_Cards_FirstCommon(bd.mastery.faction) ? `<img class="rw-thumb" src="${SF_ART[SF_Cards_FirstCommon(bd.mastery.faction).art] || ""}" alt="">` : ""}${esc(bd.mastery.faction)} mastery${bd.mastery.granted ? " \u2014 Holo unlocked" : ""}</span><b>${Math.min(bd.mastery.wins, 3)}/3</b></div>`] : []),
    ...(bd.extras || []).map((x) => `<div class="rw-row"><span class="rw-label">${esc(x)}</span><b></b></div>`),
    ...(bd.unlocks || []).map((x) => `<div class="rw-row"><span class="rw-label"><i class="rw-ico trophy" aria-hidden="true">\u{1F3C6}</i>Achievement \u2014 ${esc(x)}</span><b></b></div>`),
    ...(bd.packs ? [`<div class="rw-row rw-packrow"><span class="rw-label"><img class="rw-packimg" src="pack-art.webp" alt="">Booster pack${bd.packs > 1 ? "s" : ""}</span><b>\u00d7${bd.packs}</b></div>`] : []),
  ];
  const total = (bd.total || 0) + (bd.quests || []).length * 30;
  return `<div class="result-rewards"><div class="rw-head">REWARDS</div>${rows.join("")}<div class="rw-row rw-total"><span>Total</span><b>+${total} credits</b></div></div>`;
}
function applyLocalEvents(events, actor, a) {
  if (B.academy) {SFAcademy.after(engine,a,events);persistBattle();return;}
  for (const e of events)
    if (e.type === "quest" && e.actor === 0 && networkMatch?.kind !== "p2p") questProgress(e.id, e.by || 1, !onlineUser);
  if (B.tutorial && actor === 0) {
    B.lesson ||= {};
    B.lesson[a.type] = true;
    if (a.overclock) B.lesson.overclock = true;
  }
  if (B.over && !B.rewarded) {
    B.rewarded = true;
    if (networkMatch?.kind === "p2p")
      recordMatch(B.winner === meIndex, null, {
        draw: B.winner === -1,
        pvp: true,
        eligible: false,
      });
    else
      recordMatch(B.winner === 0, B.winner === 0 ? B.trialDeck : null, {
        draw: B.winner === -1,
        campaignNode: B.campaignNode,
        runId: B.runId,
        tutorial: B.tutorial,
        faction: PROFILE.deckFaction(B.playerCards),
        eligible: B.winner === 0 || B.sides[0].turn >= 3,
      });
    pushMatchHistory();
  }
  persistBattle();
}
async function playEvents(events, origin = null) {
  const token = battleToken;
  const hasAttack = events.some(e => e.type === "attack");
  for (const e of events) {
    if (token !== battleToken || document.hidden || currentScreen !== "battle") return;
    if (e.type === "card-play") {
      const card = definition(e.n);
      if ((card.r === "L" || card.secret) && globalThis.SFCinematics?.sigName)
        sfx(SFCinematics.sigName(card));
      try {
        await SFBattleFX.play(e, {
          card, face: handFace(card), origin, viewer: meIndex,
          speed: S.settings.speed, sound: sfx,
          reveal: () => { if (token === battleToken && currentScreen === "battle") renderBattle(); },
        });
      } catch (error) { console.warn("Card presentation skipped:", error); }
    }
    if (e.type === "support") {
      try {
        await SFBattleFX.impacts(e.impacts, { speed: S.settings.speed });
      } catch (error) { console.warn("Support presentation skipped:", error); }
    }
    if (e.type === "attack") {
      const imps = e.impacts || [];
      const maxDmg = imps.reduce((m, i) => Math.max(m, -(i.hpDelta || 0)), 0);
      if (imps.some((i) => i.destroyed)) haptic([30, 40, 45]);
      else if (imps.some((i) => i.uid == null && (i.hpDelta || 0) < 0)) haptic(45);
      else if (maxDmg >= 40) haptic(32);
      else if (maxDmg >= 25) haptic(20);
      else if (maxDmg > 0) haptic(12);
      else if (imps.length) haptic(8);
      await SFCinematics.play(
        definition(e.n),
        e.target == null ? null : definition(e.target),
        { enabled: S.settings.cine, speed: S.settings.speed },
      );
      if (token !== battleToken || currentScreen !== "battle") return;
      await SFArena.attack(e, {
        speed:S.settings.speed,
        lunge:!(S.settings.cine && (definition(e.n).r === "L" || definition(e.n).secret)),
        sound:() => {
          const d=definition(e.n);
          sfx(e.overclock||d.r==='L'?'nova':({DEEP:'nova',GLITCH:'vortex',CHOIR:'pierce'}[d.f]||'rift'));
          if(imps.some(i=>i.destroyed))sfx('shatter')
        },
        reveal:() => { if(token === battleToken && currentScreen === "battle") renderBattle(); },
      });
    }
    if (e.type === "sound" && !hasAttack) sfx(e.name);
  }
}
async function perform(a, { actor = meIndex, ai = false, remote = false, hash = null } = {}) {
  if (p2pDead) return; // disconnected duel: frozen, nothing commits
  if (remote && battleBusy) {
    remoteQueue.push({ a, hash });
    return;
  }
  if (battleBusy || (!remote && document.hidden) || !B || B.over || B.academy?.passed) return;
  if (!networkMatch || networkMatch.kind === "p2p") {
    const error = engine.legal(actor, a);
    if (error) {
      if (!remote) toast(error);
      return;
    }
  }
  const originEl = actor === meIndex && a?.type === "play"
    ? document.querySelector(`[data-hand="${a.handIndex}"]`) : null;
  const origin = originEl?.getBoundingClientRect();
  battleBusy = true;
  const logMark = matchLog ? matchLog.actions.length : 0;
  logMatchAction(actor, a, ai);
  const token = battleToken;
  const matchId = networkMatch?.id;
  selected = null;
  mulliganSelection.clear();
  renderBattle(); // Show the busy state before any network wait.
  try {
    let events = [];
    if (networkMatch && networkMatch.kind !== "p2p") {
      const r = await api(
        "/matches/" + networkMatch.id + (ai ? "/ai" : "/action"),
        ai
          ? { revision: networkMatch.revision }
          : { action: a, revision: networkMatch.revision },
      );
      if (token !== battleToken || networkMatch?.id !== matchId) return;
      applyNetwork(r);
      events = r.events || [];
    } else {
      const r = engine.dispatch(actor, a);
      if (!r.ok) throw Error(r.error);
      events = r.events;
      if (actor === meIndex && !ai) {
        if (a.type === "play") haptic(10);
        else if (a.type === "attack" && a.overclock) haptic(22);
      }
      applyLocalEvents(events, actor, a);
      if (networkMatch?.kind === "p2p" && actor === meIndex && !remote)
        p2pSend({ t: "act", a, h: stateHash() });
    }
    // This call begins synchronously inside the tap handler for local Legendary attacks.
    await playEvents(events, origin);
    if (token !== battleToken) return;
  } catch (e) {
    if (matchLog) matchLog.actions.length = logMark;
    if (token !== battleToken) return;
    toast(e.message, 5000);
    if (networkMatch && networkMatch.kind !== "p2p") await refreshMatch(true).catch(() => {});
  } finally {
    if (token === battleToken) {
      battleBusy = false;
      renderBattle();
      if (B.over) setMusic("menu");
      else if (currentScreen === "battle") scheduleOpponent();
      if (remote && hash && stateHash() !== hash)
        toast("\u26a0 Duel sync warning \u2014 the boards may disagree. If they do, restart the duel.", 6000);
      if (remoteQueue.length && !battleBusy && B && !B.over) {
        const nxt = remoteQueue.shift();
        perform(nxt.a, { actor: 1 - meIndex, remote: true, hash: nxt.hash });
      }
    }
  }
}
function scheduleOpponent() {
  clearTimeout(pollTimer);
  if (!B || B.over || B.academy || battleBusy || document.hidden || currentScreen !== "battle") return;
  if (networkMatch?.kind === "p2p") return;
  if (networkMatch && networkMatch.kind === "pvp") {
    pollTimer = setTimeout(refreshMatch, 1500);
    return;
  }
  const needsAI = B.phase === "mulligan" ? !B.mulligans[1] : B.active === 1;
  if (needsAI)
    pollTimer = setTimeout(
      () => {
        if (battleBusy || document.hidden || currentScreen !== "battle") return;
        if (networkMatch) perform(null, { ai: true, actor: 1 });
        else {
          const a = engine.chooseAI(
            1,
            B.trialDeck || B.tutorial ? "trial" : "standard",
          );
          if (a) perform(a, { actor: 1 });
        }
      },
      450 / (S.settings.speed || 1),
    );
}

async function startBattle(playerCards, aiDeckId, opts = {}) {
  const errors = SFEngine.validateDeck(
    playerCards,
    opts.tutorial ? undefined : S.collection,
  );
  if (errors.length) {
    toast(errors.join(" "));
    return;
  }
  introArmed = true;
  if (S.battle && !opts.resume && !confirm("Replace your unfinished battle?"))
    return;
  battleToken++;
  SFArena.reset();
  clearTimeout(pollTimer);
  SFCinematics.cancel();
  SFBattleFX.cancel();
  battleBusy = false;
  selected = null;
  meIndex = 0;
  clearTimeout($("#toast")._h);
  $("#toast").classList.remove("show");
  if (onlineUser) {
    try {
      await flushPreferences();
      const r = await api("/matches", {
        cards: playerCards,
        aiDeckId,
        trial: opts.trial || null,
        campaignNode: opts.campaignNode || null,
        tutorial: !!opts.tutorial,
      });
      applyNetwork(r);
    } catch (e) {
      toast(e.message);
      return;
    }
  } else {
    networkMatch = null;
    const localSeed = crypto.getRandomValues(new Uint32Array(1))[0];
    const localFirst = opts.tutorial ? 0 : null; // Random initiative is rolled on the mounted board.
    beginMatchLog(localSeed, null, localFirst);
    engine = SFEngine.create({
      decks: [playerCards, SF_DECKS[aiDeckId].cards],
      seed: localSeed,
      first: localFirst,
      starter:opts.starter,
      aiDeckId,
      aiPilot: AI_PILOTS[aiDeckId],
      names: ["YOU", AI_PILOTS[aiDeckId]],
      trialDeck: opts.trial,
      tutorial: opts.tutorial,
      modifier: opts.campaignNode,
      modifier2: opts.modifier2 || null,
      plusCycle: opts.plusCycle || 0,
      campaignNode: opts.campaignNode,
      runId: S.campaign?.id,
      boons: opts.campaignNode ? S.campaign.boons : [],
    });
    B = engine.state;
    B.rollPending = !opts.tutorial;
    persistBattle();
  }
  if (!onlineUser && !networkMatch) {
    openEclipse("career");
    return;
  }
  show("battle");
  renderBattle();
  setMusic("battle");
  scheduleOpponent();
}
async function resumeBattle() {
  try {
    battleToken++;
    introArmed = true;
    battleBusy = false;
    selected = null;
    if (networkMatch) {
      await refreshMatch();
    } else if (S.battle) {
      PROFILE.validateBattle(S.battle);
      engine = SFEngine.create({ state: S.battle });
      B = engine.state;
      meIndex = 0;
      restoreBattleLog();
    } else return;
    if(!networkMatch && !onlineUser){openEclipse("career");return}
    show("battle");
    renderBattle();
    setMusic("battle");
    scheduleOpponent();
  } catch (e) {
    toast(e.message);
  }
}
function startSetup(opts = {}) {
  setupState = { trial: opts.trial || null };
  show("setup");
  renderSetup();
}
function renderSetup() {
  const active = activeDeckList();
  $("#setup-yours").textContent = active
    ? "Your deck: " +
      active.name +
      " · 20 cards · higher dice roll goes first."
    : "Choose a starter first.";
  $("#opp-grid").innerHTML = Object.entries(SF_DECKS)
    .filter(([id]) => !setupState.trial || setupState.trial === id)
    .map(
      ([id, d]) =>
        `<div class="deck-card fac-${d.faction.toLowerCase()}" style="--fac:var(--f${d.faction})"><div class="d-portrait"><img alt="" src="${SF_ART[SF_CARDS.find(c=>c.name===d.legendary).art]}"></div><div class="d-fac">${d.faction}</div><h4>${d.name}</h4><p>${esc(d.desc)}</p><button class="mini-btn primary" data-opponent="${id}" ${active ? "" : "disabled"}>${setupState.trial ? "Starter Trial · easier pilot" : "Battle · standard pilot"}</button></div>`,
    )
    .join("");
  $$("#opp-grid [data-opponent]").forEach(
    (b) =>
      (b.onclick = () =>
        startBattle(active.cards, b.dataset.opponent, {
          trial: setupState.trial,
          starter: !setupState.trial&&!active.custom&&!S.matchesPlayed?S.chosenDeck:null,
        })),
  );
}
function renderCampaign() {
  const el = $("#campaign-content"),
    r = S.campaign;
  if (!r || r.complete || r.lives <= 0) {
    const plusPanel =
      S.campaignClears > 0
        ? `<div class="panel"><h3>RECOVERY+</h3><p>The endless ladder past the Collapsed Root. The boss returns every fourth depth, stronger each cycle (+1 starting Signal, +3 Core). From Depth 5, every sector carries a second, stacked rule. Clear a cycle: +1 pack, +1 life (max 5).</p><p>Best depth: ${S.plusBest || 0}.</p><button class="m-btn primary" id="campaign-plus">START RECOVERY+</button></div>`
        : `<div class="panel"><h3>RECOVERY+</h3><p>The endless ladder past the Collapsed Root. Complete a recovery to unlock it.</p></div>`;
    el.innerHTML = `<div class="panel"><h3>${r?.complete ? "NETWORK RECOVERED" : r?.plus ? "RECOVERY+ ENDED" : r ? "RUN ENDED" : "NETWORK RECOVERY"}</h3><p>Choose a route through three sectors, then face the Collapsed Root. Three lives. Earn one temporary upgrade after each sector; victory at the final boss awards two packs.</p><p>Sector wins: +25 bonus credits. Completed recoveries: ${S.campaignClears}.</p><button class="m-btn primary" id="campaign-new">START RECOVERY RUN</button></div>` + plusPanel;
    $("#campaign-new").onclick = async () => {
      if (!activeDeckList()) {
        toast("Choose a starter first.");
        return;
      }
      try {
        await mutateProfile("newRun");
        renderCampaign();
      } catch (e) {
        toast(e.message);
      }
    };
    const plusBtn = $("#campaign-plus");
    if (plusBtn)
      plusBtn.onclick = async () => {
        if (!activeDeckList()) {
          toast("Choose a starter first.");
          return;
        }
        try {
          await mutateProfile("newPlusRun");
          renderCampaign();
        } catch (e) {
          toast(e.message);
        }
      };
    return;
  }
  el.innerHTML = `<div class="run-status">${r.plus ? `RECOVERY+ · DEPTH ${r.stage + 1} · CYCLE ${Math.floor(r.stage / 4) + 1} · ${r.lives} LIVES · BEST ${S.plusBest || 0}` : `SECTOR ${r.stage + 1} / 4 · ${r.lives} LIVES`}</div><p>Upgrades: ${r.boons.map((id) => PROFILE.boons.find((b) => b.id === id)?.name).join(", ") || "None yet"}</p>`;
  if (r.awaitingUpgrade) {
    el.innerHTML +=
      "<h3>CHOOSE AN UPGRADE</h3>" +
      PROFILE.boons
        .filter((b) => !r.boons.includes(b.id))
        .map(
          (b) =>
            `<button class="route-card" data-boon="${b.id}"><b>${b.name}</b><p>${b.text}</p></button>`,
        )
        .join("");
    $$("[data-boon]").forEach(
      (b) =>
        (b.onclick = async () => {
          try {
            await mutateProfile("upgrade", { id: b.dataset.boon });
            renderCampaign();
          } catch (e) {
            toast(e.message);
          }
        }),
    );
    return;
  }
  const stacked = PROFILE.stackedRule(S),
    cyc = Math.floor(r.stage / 4);
  el.innerHTML += PROFILE.routes(S)
    .map(
      (n) =>
        `<button class="route-card" data-sector="${n.id}"><span>${n.id === "final-boss" ? "BOSS" : "ROUTE"}</span><b>${n.name}</b><p>${n.rule}</p><small>${SF_DECKS[n.deck].name}</small>${n.id === "final-boss" && r.plus && cyc > 0 ? `<small>ESCALATED · +${cyc} Signal · +${3 * cyc} Core</small>` : ""}${stacked && n.id !== "final-boss" ? `<small>+ STACKED RULE — ${stacked.name}: ${stacked.rule}</small>` : ""}</button>`,
    )
    .join("");
  $$("[data-sector]").forEach(
    (b) =>
      (b.onclick = () => {
        const n = PROFILE.sectors.find((n) => n.id === b.dataset.sector),
          d = activeDeckList();
        if (d)
          startBattle(d.cards, n.deck, {
            campaignNode: n.id,
            modifier2: stacked?.id || null,
            plusCycle: r.plus ? cyc : 0,
          });
      }),
  );
}
/* ================= ACCOUNTS / OPTIONAL SERVER ================= */
async function api(path, body) {
  const r = await fetch("/api" + path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
  });
  let data;
  try {
    data = await r.json();
  } catch {
    throw Error(
      "Online services are not running on this host. Guest play and backups still work.",
    );
  }
  if (!r.ok) throw Error(data.error || "Server request failed.");
  return data;
}
function applyNetwork(r) {
  if (r.id && matchLog?.matchId !== r.id) beginMatchLog(null, r.id);
  if (r.profile) {
    const prefs = preferencesDirty
      ? {
          settings: S.settings,
          customDecks: S.customDecks,
          matchHistory: S.matchHistory,
          activeCustomDeckId: S.activeCustomDeckId,
          prints: S.prints,
        }
      : {};
    adoptServerProfile({ ...r.profile, ...prefs });
    // v79: whatever the server profile carried, the account's local
    // history rides along via adoptServerProfile — a profile response never erases it.
  }
  if (r.match) {
    networkMatch = {
      id: r.id,
      revision: r.revision,
      actions: r.actions,
      kind: r.kind,
      deadline: r.deadline,
      myDeck: Array.isArray(r.myDeck) ? r.myDeck.slice() : networkMatch?.myDeck || null,
    };
    if (r.reward) networkReward = r.reward;
    B = r.match;
    meIndex = r.playerIndex;
    engine = null;
  }
  // Server matches never pass through the local event recorder: record a
  // completed one here, exactly once per match id. Server reports are
  // marked non-replayable — the server is authoritative, not this log.
  if (B?.over && networkMatch && matchLog?.matchId === networkMatch.id && !matchLog.recorded) {
    matchLog.recorded = true;
    pushMatchHistory();
  }
  renderWallet();
}
let refreshInFlight = false;
async function refreshMatch(force = false) {
  if (!networkMatch || refreshInFlight || (battleBusy && !force)) return;
  refreshInFlight = true;
  const token = battleToken, matchId = networkMatch.id;
  try {
    const r = await api(
        "/matches/" + networkMatch.id + "?after=" + networkMatch.revision,
      );
    if (token !== battleToken || networkMatch?.id !== matchId) return;
    if (r.revision < networkMatch.revision || (battleBusy && !force)) return;
    const changed = r.revision !== networkMatch.revision;
    applyNetwork(r);
    if (changed) {
      battleBusy = true;
      await playEvents(r.events || []);
      if (token !== battleToken || networkMatch?.id !== matchId) return;
      battleBusy = false;
      if (currentScreen === "battle") renderBattle();
    }
  } catch (e) {
    if (token !== battleToken || networkMatch?.id !== matchId) return;
    battleBusy = false;
    toast("Connection interrupted. Retrying; your match is saved.", 4000);
  } finally {
    refreshInFlight = false;
  }
  scheduleOpponent();
}
function renderAccount() {
  $("#account-status").textContent = onlineUser
    ? "Signed in as " +
      onlineUser.username +
      ". Server collections sync across devices. Guest progress stays separate."
    : "Guest play saves on this device. Accounts require the optional SIGNALFALL server; guest collections cannot be imported into competitive accounts.";
  $("#auth-form").hidden = !!onlineUser || !onlineAvailable;
  // The password note only applies next to the sign-in form.
  $("#screen-account .fineprint").hidden = $("#auth-form").hidden;
  if (!onlineUser && !onlineAvailable)
    $("#account-status").textContent =
      "Your Eclipse profile saves on this device. Cloud sync and trading require the SIGNALFALL account server. Use a backup to transfer your collection and campaign.";
  if(!$('#save-tools')){$('#account-status').insertAdjacentHTML('afterend','<button class="mini-btn" id="save-tools">Backup &amp; restore</button>');$('#save-tools').onclick=()=>$('#btn-settings').click()}
  $("#account-logout").hidden = !onlineUser;
  $("#account-resume-online").hidden = !onlineUser;
}

/* ================= MULTIPLAYER \u2014 LIVE FRIEND DUELS (v43) =================
   Peer-to-peer over WebRTC (PeerJS cloud broker handles signaling only).
   Both clients run the same seeded engine and mirror every action;
   each action carries a state hash so a desync is announced, not silent. */
let p2p = null;
let p2pLink = null;
let p2pDead = false;
// Rules-version handshake (P5): bump ONLY when engine rules change. Peers
// must match exactly or the duel never starts — a silent rules skew would
// desync the shared simulation.
// The fingerprint of engine.js and cards.js catches rule fixes that keep RULES_VERSION,
// so saved battles survive them but two different rule sets never share a duel.
// version.js is deferred, so read it when a duel starts rather than at load.
const p2pRules = () => "SF-LANDED-RULES-" + (globalThis.SFEngine?.RULES_VERSION ?? "x") +
  (globalThis.SF_VERSION?.rules ? "-" + SF_VERSION.rules : "");
let remoteQueue = [];
const P2P_LOCAL = new URLSearchParams(location.search).has("p2ptest");
function stateHash() {
  if (!B) return "";
  const s = JSON.stringify(B);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}
function p2pSetStatus(text) {
  // Plain text only. Status strings can be influenced by the remote peer
  // (error messages, version tags), so they must never reach innerHTML.
  if (p2p) { p2p.status = String(text ?? ""); p2p.statusHTML = ""; }
  const el = $("#p2p-status");
  if (el) el.textContent = String(text ?? "");
}
function p2pSetStatusHTML(html) {
  // Trusted LOCAL markup only (the duel-code banner). Never pass peer data.
  if (p2p) { p2p.statusHTML = html; p2p.status = ""; }
  const el = $("#p2p-status");
  if (el) el.innerHTML = html;
}
function p2pCleanName(x, fallback) {
  return String(x || fallback).replace(/[<>]/g, "").slice(0, 20) || fallback;
}
function p2pSend(obj) {
  try {
    p2pLink?.send(obj);
  } catch {}
}
function p2pTeardown() {
  if (p2pLink) {
    const link=p2pLink; p2pLink=null;
    try { link.close(); } catch {}
  }
  if (window._p2pPeer) {
    try { window._p2pPeer.destroy(); } catch {}
    window._p2pPeer = null;
  }
  if (networkMatch?.kind === "p2p") {networkMatch=null; B=engine=null;meIndex=0;}
  p2p = null;
  p2pDead = false;
  remoteQueue = [];
}
function p2pFail(msg) {
  p2pSetStatus(msg);
  toast(msg, 5000);
}
function myDuelStyle(cards) {
  const prints=Object.fromEntries([...new Set(cards)].map(n=>[n,Archive.finish(n)]));
  const resonance=Object.fromEntries([...new Set(cards)].map(n=>[n,Archive.equipped(n)]));
  return Friends.style({...identityOf(),prints,resonance},cards,S);
}
function p2pPanelHTML() {
  return `<div class="panel p2p-panel"><h3>LIVE FRIEND DUEL \u2014 NO ACCOUNT NEEDED</h3>
  <p class="fineprint">Bring your equipped Core, portrait and card finishes. Both players fight on the host’s battlefield. Create a duel and share the six-character code. Both players keep this page open. Unranked: wins and losses count toward your profile, titles and achievements \u2014 no currency or mastery.</p>
  <a href="../duel.html" class="duel-preview">Try both sides · Practice preview ↗</a>
  ${activeDeckList()?'':'<button class="m-btn primary" id="duel-deck">CHOOSE STARTER DECK</button>'}
  <button class="m-btn primary" id="p2p-create">CREATE DUEL</button>
  <label class="pf-label">FRIEND'S CODE<input id="p2p-code" maxlength="6" autocomplete="off" placeholder="6-character code"></label>
  <button class="m-btn" id="p2p-join">JOIN DUEL</button>
  <div id="p2p-status" class="p2p-status" role="status">${p2p?.statusHTML || esc(p2p?.status || "")}</div></div>`;
}
function bindP2PPanel() {
  if($("#duel-deck")) $("#duel-deck").onclick=()=>{window.pickNext="online";show("decks");renderDecks()};
  const c = $("#p2p-create"), j = $("#p2p-join");
  if (c) c.onclick = createDuel;
  if (j) j.onclick = joinDuel;
}
function p2pCode() {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (const x of crypto.getRandomValues(new Uint8Array(6))) s += A[x % A.length];
  return s;
}
function createDuel() {
  const d = activeDeckList();
  if (!d) { toast("Choose a deck first."); return; }
  p2pTeardown();
  const code = p2pCode();
  p2p = { code, host: true, myCards: d.cards, myName: Friends.cleanName(identityOf().name,"HOST"), look:myDuelStyle(d.cards), started: false, status: "" };
  p2pSetStatusHTML(`Your duel code is <b class="p2p-code">${code}</b><br>Share it with your friend and keep this page open. Waiting for them to join\u2026`);
  if (P2P_LOCAL) { p2pLocalTransport(code, true); return; }
  if (typeof Peer === "undefined") { p2pFail("The multiplayer service could not load. Check your connection, reload, and try again."); return; }
  const peer = new Peer("signalfall-duel-" + code);
  window._p2pPeer = peer;
  peer.on("error", (e) => {
    if (e.type === "unavailable-id") p2pFail("That duel code was just taken \u2014 create a new one.");
    else p2pFail("Connection problem (" + e.type + "). Try again.");
  });
  peer.on("connection", (conn) => {
    // One opponent only. Once a link exists (or a duel is running), any
    // further connection is closed on open and never receives a data path —
    // knowing the code must not let a third party hijack or spoof the duel.
    let link = null;
    conn.on("open", () => {
      if (p2pLink || p2p?.started) { try { conn.close(); } catch {} return; }
      link = { send: (o) => conn.send(o), close: () => conn.close() };
      p2pLink = link;
    });
    conn.on("data", (o) => { if (link && p2pLink === link) p2pOnData(o, true); });
    conn.on("close", () => { if (link && p2pLink === link) p2pOnClose(); });
  });
}
function joinDuel() {
  const d = activeDeckList();
  if (!d) { toast("Choose a deck first."); return; }
  const code = ($("#p2p-code").value || "").trim().toUpperCase();
  if (code.length !== 6) { toast("Enter the 6-character code."); return; }
  p2pTeardown();
  p2p = { code, host: false, myCards: d.cards, myName: Friends.cleanName(identityOf().name,"GUEST"), look:myDuelStyle(d.cards), started: false, status: "" };
  p2pSetStatus("Connecting to duel " + code + "\u2026");
  if (P2P_LOCAL) { p2pLocalTransport(code, false); p2pSendHello(); return; }
  if (typeof Peer === "undefined") { p2pFail("The multiplayer service could not load. Check your connection, reload, and try again."); return; }
  const peer = new Peer();
  window._p2pPeer = peer;
  peer.on("error", (e) => {
    if (e.type === "peer-unavailable") p2pFail("No duel found with that code. Check the code and that your friend is still waiting.");
    else p2pFail("Connection problem (" + e.type + "). Try again.");
  });
  peer.on("open", () => p2pGuestDial());
  setTimeout(() => {
    if (p2p && !p2p.started && !p2pLink)
      p2pSetStatus("Still connecting\u2026 if nothing happens, check the code and that both devices are online.");
  }, 12000);
}
function p2pLocalTransport(code, host) {
  if (window._p2pChannel) { try { window._p2pChannel.close(); } catch {} }
  const ch = new BroadcastChannel("sfp2p-" + code);
  window._p2pChannel = ch;
  p2pLink = { send: (o) => ch.postMessage({ from: host ? "host" : "guest", o }), close: () => ch.close() };
  ch.onmessage = (e) => {
    if (e.data?.from !== (host ? "host" : "guest")) p2pOnData(e.data.o, host);
  };
}
function p2pGuestDial() {
  const peer = window._p2pPeer;
  if (!peer || !p2p) return;
  const conn = peer.connect("signalfall-duel-" + p2p.code, { reliable: true });
  let link = null;
  conn.on("open", () => {
    link = { send: (o) => conn.send(o), close: () => conn.close() };
    p2pLink = link;
    p2pSendHello();
  });
  conn.on("data", (o) => { if (link && p2pLink === link) p2pOnData(o, false); });
  conn.on("close", () => { if (link && p2pLink === link) p2pOnClose(); });
}
function p2pSendHello() {
  p2pSend({ t: "hello", eclipse:Friends.protocol, look:p2p.look, rules: p2pRules(), name: p2p.myName, cards: p2p.myCards });
  p2pSetStatus("Connected \u2014 waiting for the host to start the duel\u2026");
}
function p2pOnData(o, host) {
  if (!o || typeof o !== "object" || typeof o.t !== "string" || !p2p) return;
  if (o.t === "hello" && host && !p2p.started) {
    if (o.rules !== p2pRules()) {
      p2pSend({ t: "error", msg: "Version mismatch — you are on rules " + (o.rules || "(pre-versioning)") + ", the host is on " + p2pRules() + ". Both players should reload the game so you're on the same build, then rejoin." });
      p2pFail("Your friend is on a different game version (rules " + (o.rules || "pre-versioning") + " vs your " + p2pRules() + "). The duel was not started — both players should reload the game and try again.");
      return;
    }
    if ((currentScreen === "battle" || window.eclipseView) && !p2p.awaiting) {
      p2pSend({ t: "error", msg: "The host is in another battle right now." });
      return;
    }
    const errs = SFEngine.validateDeck(o.cards || []);
    if (errs.length) {
      p2pSend({ t: "error", msg: "Your deck was rejected: " + errs[0] });
      return;
    }
    p2p.eclipse=o.eclipse===Friends.protocol;
    p2p.foeLook=Friends.style(o.look,o.cards);
    p2p.foeName = p2p.eclipse?Friends.cleanName(o.name,"RIVAL"):p2pCleanName(o.name, "RIVAL");
    p2p.foeCards = o.cards;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const first = Math.random() < 0.5 ? 0 : 1;
    p2pSend({ t: "start", eclipse:p2p.eclipse?Friends.protocol:0, look:p2p.look, rules: p2pRules(), seed, first, hostCards: p2p.myCards, guestCards: o.cards, hostName: p2p.myName, guestName: p2p.foeName });
    startP2PBattle({ seed, first, side0: p2p.myCards, side1: o.cards, names: [p2p.myName, p2p.foeName], host: true });
  } else if (o.t === "start" && !host && (!p2p.started || (o.rematch && B && B.over && p2p.rematchWant))) {
    if (o.rules !== p2pRules()) {
      p2pSend({ t: "error", msg: "Version mismatch — the guest is on rules " + p2pRules() + ", you are on " + (o.rules || "(pre-versioning)") + ". Both players should reload the game, then rejoin." });
      p2pFail("The host is on a different game version (rules " + (o.rules || "pre-versioning") + " vs your " + p2pRules() + "). The duel was not started — both players should reload the game and try again.");
      return;
    }
    if (!Number.isFinite(o.seed) || !(o.first === 0 || o.first === 1) || SFEngine.validateDeck(o.hostCards).length || SFEngine.validateDeck(o.guestCards).length) {
      p2pFail("The host sent an invalid duel setup, so the duel was not started.");
      return;
    }
    if (JSON.stringify(o.guestCards)!==JSON.stringify(p2p.myCards)) return p2pFail("Deck mismatch. Create a new duel.");
    p2p.eclipse=o.eclipse===Friends.protocol;
    if(p2p.eclipse){
      o.hostName=Friends.cleanName(o.hostName,"OPERATOR");o.guestName=p2p.myName;
      p2p.foeLook=Friends.style(o.look,o.hostCards)
    }
    p2p.foeName=p2pCleanName(o.hostName,"OPERATOR");
    p2p.foeCards = o.hostCards.slice();
    startP2PBattle({ seed: o.seed, first: o.first, side0: o.hostCards, side1: o.guestCards, names: [p2pCleanName(o.hostName, "OPERATOR"), p2pCleanName(o.guestName, "RIVAL")], host: false });
  } else if (o.t === "rematch") {
    // A faster peer may finish while the last strike is still queued here.
    if (!B || (!B.over && !window.eclipseView?.friend) || networkMatch?.kind !== "p2p" || p2pDead) return;
    p2p.rematchOffered = true;
    if(window.eclipseView?.friend)return;
    if (host && p2p.rematchWant) hostStartRematch();
    else {
      toast((p2p.foeName || "Your friend") + " wants a rematch!");
      renderBattle();
    }
  } else if (o.t === "eclipse") {
    if(!p2pDead && p2p.eclipse && p2p.round===o.round)p2p.duel?.receive(o.packet);
  } else if (o.t === "act") {
    if(p2p.eclipse)return;
    if (p2pDead || !B || B.over) return;
    if (!o.a || typeof o.a !== "object" || typeof o.a.type !== "string") return;
    perform(o.a, { actor: 1 - meIndex, remote: true, hash: o.h || null });
  } else if (o.t === "error") {
    p2pFail(typeof o.msg === "string" && o.msg ? o.msg.slice(0, 300) : "The host rejected this duel.");
  }
}
function p2pOnClose(desync=false) {
  if (B && (!B.over||desync) && networkMatch?.kind === "p2p" && p2p?.started) {
    // DISCONNECTED STATE (P5): freeze the duel exactly where it stands.
    // networkMatch deliberately STAYS in place — clearing it was the old
    // bug: the local AI scheduler and the result recorder both key off it,
    // so a cleared flag let the AI finish the abandoned duel and record a
    // fabricated result. While p2pDead, perform() refuses every action
    // (local and remote) and nothing can be recorded.
    p2pDead = true;
    battleToken++;
    clearTimeout(pollTimer);
    SFCinematics.cancel();
    SFBattleFX.cancel();
    selected = null;
    const old=p2pLink;p2pLink=null;
    if(desync)try{old?.close()}catch{}
    if(window.eclipseView?.friend){window.eclipseView.detach();show("online")}
    showP2PLost(false);
    if(desync)$("#p2p-lost-text").textContent="The two boards disagree. The duel stopped without recording a result here. Restart to play a fresh match.";
    if(!p2p.eclipse)renderBattle();
    return;
  }
  if (p2p && !p2p.started) p2pSetStatus("Your friend disconnected before the duel started.");
  if (networkMatch?.kind === "p2p" && B?.over){
    p2pDead=true;
    if(!window.eclipseView?.friend&&currentScreen==="battle")renderBattle()
  }
  p2pLink = null;
}
function showP2PLost(reconnecting) {
  const box = $("#p2p-lost");
  if (!box) return;
  $("#p2p-lost-text").textContent = reconnecting
    ? p2p?.host
      ? "Restarting\u2026 keep this screen open. When your friend rejoins with code " + p2p.code + ", a fresh duel starts \u2014 the frozen one is discarded, no result recorded."
      : "Restarting duel " + p2p?.code + "\u2026 a fresh duel will start when the host accepts. The frozen duel is discarded, no result recorded."
    : "Your friend disconnected. The duel is frozen \u2014 no moves can be made and no result will be recorded. Restart a fresh duel with the same code, or leave.";
  $("#p2p-reconnect").hidden = !!reconnecting;
  box.classList.remove("hidden");
}
function hideP2PLost() {
  $("#p2p-lost")?.classList.add("hidden");
}
function p2pReconnect() {
  if (!p2p || !p2pDead) return;
  p2pDead = false;
  p2p.started = false;
  p2p.awaiting = true;
  p2pLink = null;
  showP2PLost(true);
  if (P2P_LOCAL) {
    // Local test transport has no Peer to redial — reopen the channel.
    p2pLocalTransport(p2p.code, p2p.host);
    if (!p2p.host) p2pSendHello();
  } else if (!p2p.host) p2pGuestDial();
  // The host simply listens: its peer still accepts connections under the
  // same code, and the guest's fresh hello restarts the handshake.
}
function p2pLeaveDuel() {
  hideP2PLost();
  p2pDead = false;
  home();
}
function requestRematch() {
  if (!p2p || p2pDead || !B?.over) return;
  p2p.rematchWant = true;
  p2pSend({ t: "rematch" });
  if (p2p.host && p2p.rematchOffered) hostStartRematch();
  else renderBattle();
}
function hostStartRematch() {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const first = p2p.lastFirst === 0 ? 1 : 0;
  p2pSend({ t: "start", eclipse:p2p.eclipse?Friends.protocol:0, look:p2p.look, rules: p2pRules(), seed, first, hostCards: p2p.myCards, guestCards: p2p.foeCards, hostName: p2p.myName, guestName: p2p.foeName, rematch: true });
  startP2PBattle({ seed, first, side0: p2p.myCards, side1: p2p.foeCards, names: [p2p.myName, p2p.foeName], host: true });
}
function startP2PBattle({ seed, first, side0, side1, names, host }) {
  beginMatchLog(seed, p2p.code, first);
  p2p.started = true;
  p2p.rematchWant = false;
  p2p.rematchOffered = false;
  p2p.lastFirst = first;
  p2p.awaiting = false;
  p2pDead = false;
  hideP2PLost();
  battleToken++;
  SFArena.reset();
  clearTimeout(pollTimer);
  SFCinematics.cancel();
  SFBattleFX.cancel();
  battleBusy = false;
  selected = null;
  remoteQueue = [];
  engine = SFEngine.create({ decks: [side0, side1], seed, first, names, fractureEnabled:!!p2p.eclipse });
  B = engine.state;
  meIndex = host ? 0 : 1;
  networkMatch = { kind: "p2p", id: p2p.code };
  if(p2p.eclipse){
    introArmed=true;
    p2p.round=seed;
    const looks=host?[p2p.look,p2p.foeLook]:[p2p.foeLook,p2p.look];
    p2p.duel=Friends.create({engine,me:meIndex,looks,
      send:packet=>p2pSend({t:"eclipse",round:seed,packet}),
      commit(actor,a,out){logMatchAction(actor,a,false);applyLocalEvents(out.events,actor,a)},
      fail:()=>p2pOnClose(true)});
    return openEclipse("friend",null,p2p.duel)
  }
  show("battle");
  renderBattle();
  setMusic("battle");
  toast(host ? "Duel started \u2014 good luck, host." : "Duel started \u2014 good luck!");
}

function renderOnline() {
  const serverHTML = onlineUser
    ? `<p>Friend matches validate decks, actions, and ownership. These unranked matches record wins and losses but award no currency or mastery. Share a room code with a friend on this site.</p><button class="m-btn primary" id="room-create">CREATE FRIEND ROOM</button><label>Room code<input id="room-code" maxlength="12" autocomplete="off"></label><button class="m-btn" id="room-join">JOIN ROOM</button><div id="room-status" role="status"></div><hr><h3>TRADE CARDS</h3><p>Both players confirm the exact cards. Standard copies only; accepting transfers both sides atomically.</p><label>Partner username<input id="trade-partner" maxlength="24"></label><label>Your card number (1–120)<input id="trade-give" type="number" min="1" max="120"></label><label>Their card number (1–120)<input id="trade-want" type="number" min="1" max="120"></label><button class="m-btn" id="trade-offer">REVIEW TRADE</button><div id="trade-list"></div>`
    : '<p class="fineprint">Server accounts (cross-device collection sync and card trading) are not connected on this site yet. Direct duels require a reachable PeerJS connection and two players with game access.</p>';
  $("#online-content").innerHTML = p2pPanelHTML() + serverHTML;
  bindP2PPanel();
  if (!onlineUser) return;
  $("#room-create").onclick = async () => {
    try {
      const d = activeDeckList();
      if (!d) throw Error("Choose a deck first.");
      const r = await api("/rooms", { cards: d.cards });
      $("#room-status").textContent =
        "Room code: " + r.code + " · waiting for your friend";
      pollRoom(r.code);
    } catch (e) {
      toast(e.message);
    }
  };
  $("#room-join").onclick = async () => {
    try {
      const d = activeDeckList();
      const r = await api("/rooms/join", {
        code: $("#room-code").value.trim().toUpperCase(),
        cards: d?.cards,
      });
      applyNetwork(r);
      battleToken++;
      show("battle");
      renderBattle();
      setMusic("battle");
      scheduleOpponent();
    } catch (e) {
      toast(e.message);
    }
  };
  $("#trade-offer").onclick = async () => {
    const give = +$("#trade-give").value,
      want = +$("#trade-want").value,
      partner = $("#trade-partner").value.trim();
    if (!CARD[give] || !CARD[want]) {
      toast("Choose valid card numbers.");
      return;
    }
    if (
      !confirm(
        "Offer " +
          CARD[give].name +
          " to " +
          partner +
          " in exchange for " +
          CARD[want].name +
          "?",
      )
    )
      return;
    try {
      await api("/trades", { partner, give, want });
      toast("Trade offer created.");
      refreshTrades();
    } catch (e) {
      toast(e.message);
    }
  };
  refreshTrades();
}
let roomTimer;
async function pollRoom(code) {
  clearTimeout(roomTimer);
  if (currentScreen !== "online" || !onlineUser) return;
  try {
    const r = await api("/rooms/" + code);
    if (r.id) {
      applyNetwork(r);
      show("battle");
      renderBattle();
      scheduleOpponent();
      return;
    }
    roomTimer = setTimeout(() => pollRoom(code), 2000);
  } catch (e) {
    toast(e.message);
  }
}
async function refreshTrades() {
  try {
    const r = await api("/trades");
    if (!$("#trade-list")) return;
    $("#trade-list").innerHTML =
      r.trades
        .map(
          (t) =>
            `<div class="panel"><b>${esc(t.from)} → ${esc(t.to)}</b><p>${esc(CARD[t.give].name)} ↔ ${esc(CARD[t.want].name)}</p><span>${esc(t.status)}</span>${t.status === "pending" ? `<button data-trade="${t.id}" data-kind="${t.to === onlineUser.username ? "accept" : "cancel"}">${t.to === onlineUser.username ? "Accept exact trade" : "Cancel offer"}</button>` : ""}</div>`,
        )
        .join("") || "<p>No trade offers.</p>";
    $$("[data-trade]").forEach(
      (b) =>
        (b.onclick = async () => {
          if (
            b.dataset.kind === "accept" &&
            !confirm(
              "Confirm this exchange? Both standard cards transfer immediately.",
            )
          )
            return;
          try {
            const r = await api("/trades/" + b.dataset.trade, {
              action: b.dataset.kind,
            });
            adoptServerProfile(r.profile);
            renderWallet();
            refreshTrades();
          } catch (e) {
            toast(e.message);
          }
        }),
    );
  } catch (e) {
    toast(e.message);
  }
}
/* ================= BACKUPS / HELP / BOOT ================= */
// The file stays in a location selected by the player. A changed file stops
// mirroring until the player imports it or explicitly chooses a fresh file.
var saveMirror;
function backupText(){
  return JSON.stringify({format:'SIGNALFALL',version:3,exportedAt:new Date().toISOString(),
    profile:S,resonance:Archive.backup(),deckStats});
}
function backupFile(){
  return new File([backupText()],'SIGNALFALL-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
}
function exportSave(){
  const file=backupFile(),a=document.createElement('a');
  a.href=URL.createObjectURL(file);a.download=file.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function mirrorStatus(msg){
  $('#sf-copy-state').textContent=msg;
  $('#sf-copy').textContent=saveMirror?'Stop file backup':'Link backup file'
}
function stopMirror(message){
  clearTimeout(saveMirror?.timer);saveMirror=null;mirrorStatus(message)
}
function queueBackup(){
  const link=saveMirror;
  if(!link||onlineUser)return;
  link.pending=true;clearTimeout(link.timer);
  link.timer=setTimeout(()=>writeBackup(link),450)
}
async function writeBackup(link){
  if(link!==saveMirror||link.writing||!link.pending||onlineUser)return;
  link.writing=true;link.pending=false;
  let out;
  try{
    const next=backupText();
    out=await link.handle.createWritable({keepExistingData:false,mode:'exclusive'});
    const file=await link.handle.getFile();
    if(link!==saveMirror||onlineUser){await out.abort();return}
    if(file.size>8000000||await file.text()!==link.last)throw Error('File changed elsewhere. Import it or link a new file.');
    await out.write(next);
    if(link!==saveMirror){await out.abort();return}
    await out.close();link.last=next;
    if(link===saveMirror)mirrorStatus('Saved to '+link.handle.name+' · '+new Date().toLocaleTimeString()+' · Linked until reload.')
  }catch(e){
    try{await out?.abort()}catch{}
    if(link===saveMirror){
      stopMirror(e.message||'File backup paused.');toast('File backup stopped. Check Settings.',5500)
    }
  }finally{link.writing=false;if(link.pending&&link===saveMirror)queueBackup()}
}
function installBackups(){
  const anchor=$('#btn-import');
  anchor.insertAdjacentHTML('afterend','<button class="mini-btn" id="sf-copy" hidden>Link backup file</button><button class="mini-btn" id="sf-share" hidden>Share backup</button><p class="fineprint" role="status" id="sf-copy-state">Export to Files or your cloud drive. Import on the other device to continue.</p>');
  if(window.showSaveFilePicker){
    $('#sf-copy').hidden=false;
    mirrorStatus('Link a new file for automatic backups until reload. Choose a synced folder to transfer saves, then import on your other device.');
    $('#sf-copy').onclick=async()=>{
      if(saveMirror)return stopMirror('File unlinked. Your last copy is still in the selected folder.');
      if(onlineUser)return toast('Guest saves only.');
      try{
        const handle=await window.showSaveFilePicker({suggestedName:'SIGNALFALL-'+Date.now()+'.json',types:[{description:'Eclipse save',accept:{'application/json':['.json']}}]});
        if((await handle.getFile()).size)return mirrorStatus('Select a new, empty file to protect your existing backup.');
        saveMirror={handle,last:'',pending:true};await writeBackup(saveMirror)
      }catch(e){if(e.name!=='AbortError')mirrorStatus('File access unavailable. Use Export backup.')}
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveMirror)writeBackup(saveMirror)})
  }
  if(navigator.canShare?.({files:[new File(['{}'],'backup.json',{type:'application/json'})]})){
    $('#sf-share').hidden=false;
    $('#sf-share').onclick=async()=>{try{await navigator.share({files:[backupFile()]})}catch(e){if(e.name!=='AbortError')toast('Use Export backup to save a copy.')}}
  }
}
function bindSettings() {
  $$("[data-display]").forEach((el) => {
    el.checked = SFUI.prefs[el.dataset.display];
    el.onchange = () => {
      if (!SFUI.set(el.dataset.display, el.checked)) toast("Display preference applies now but could not be saved.");
    };
  });
  for (const [id, k] of [
    ["set-music", "music"],
    ["set-sfx", "sfx"],
  ]) {
    const e = $("#" + id);
    e.value = S.settings[k];
    e.oninput = () => {
      S.settings[k] = +e.value;
      save();
      applyMusicVol();
    };
  }
  for (const [id, k] of [
    ["set-mute", "mute"],
    ["set-cine", "cine"],
    ["set-art", "animatedArt"],
    ["set-haptics", "haptics"],
  ]) {
    const e = $("#" + id);
    e.checked = S.settings[k];
    e.onchange = () => {
      S.settings[k] = e.checked;
      save();
      applyMusicVol();
      kickVideos();
      if (B && currentScreen === "battle") renderBattle();
    };
  }
  $("#set-haptics").onchange = (e) => {
    S.settings.haptics = e.target.checked;
    save();
    if (e.target.checked) haptic(25);
  };
  $("#set-summons").value = S.settings.summons ?? (S.settings.cine ? "full" : "off");
  $("#set-summons").onchange = e => {S.settings.summons = e.target.value; save()};
  $("#set-speed").value = S.settings.speed;
  $("#set-speed").onchange = (e) => {
    S.settings.speed = +e.target.value;
    save();
  };
  $("#btn-import").disabled = !!onlineUser;
  $("#btn-wipe").disabled = !!onlineUser;
}
$("#btn-settings").onclick = () => {
  bindSettings();
  $("#settings").classList.remove("hidden");
  $("#set-music").focus();
};
$$("[data-close-settings]").forEach(
  (b) => (b.onclick = () => $("#settings").classList.add("hidden")),
);
installBackups();
$("#btn-export").onclick = exportSave;
$("#btn-damaged").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([localStorage.getItem("eclipse_pilot_damaged") || ""], { type: "text/plain" }));
  a.download = "signalfall-damaged-save.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$("#btn-import").onclick = () => $("#save-import").click();
$("#save-import").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  if (onlineUser) {
    toast("Sign out to restore a guest backup.");
    return;
  }
  if (f.size > 8000000) {
    toast("Backup is too large.");
    return;
  }
  try {
    const data=JSON.parse(await f.text()),raw=data.profile||data;
    if(!raw?.collection||Array.isArray(raw.collection)||(data.format&&data.format!=='SIGNALFALL')||data.version>3&&data.profile)throw Error('Unsupported Eclipse backup.');
    const profile=PROFILE.migrate(raw),archive=Archive.prepareRestore(data.resonance,profile);
    const stats=PROFILE.sanitizeDeckStats(data.deckStats||{});
    if (
      !confirm(
        `Restore ${Object.keys(profile.collection).length} card entries and ${archive.clears} Draft crowns${archive.run&&!archive.run.result?" with a Draft in progress":""}? This replaces guest progress and stops linked backups. Export first to keep both.`,
      )
    )
      return;
    battleToken++;
    clearTimeout(pollTimer);
    SFCinematics.cancel();
  SFBattleFX.cancel();
    if(saveMirror)stopMirror('File unlinked after restore.');
    const previous=localStorage.getItem(SAVE_KEY);
    localStorage.setItem(SAVE_KEY,JSON.stringify(profile));
    try{Archive.install(archive)}catch(err){
      if(previous===null)localStorage.removeItem(SAVE_KEY);else localStorage.setItem(SAVE_KEY,previous);
      throw err
    }
    S = profile;
    try {
      localStorage.setItem(
        PROFILE.historyKey(onlineUser?.username),
        JSON.stringify(PROFILE.sanitizeHistory(profile.matchHistory || [])),
      );
    } catch {}
    deckStats = stats;
    saveDeckStats();
    B = null;
    engine = null;
    save();
    $("#settings").classList.add("hidden");
    show("title");
    toast(saveFailed?"Restored, but browser storage is full. Keep your backup.":"Backup restored.");
  } catch (e) {
    toast("Backup was not changed: " + e.message, 6000);
  }
};
$("#btn-wipe").onclick = () => {
  if (
    !onlineUser &&
    confirm("Erase guest progress on this device? Export a backup first.")
  ) {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(RECOVERY_KEY);
    localStorage.removeItem("eclipse_pilot_damaged");
    localStorage.removeItem(PROFILE.historyKey(null));
    const vaultKey = PROFILE.historyKey(null) + "-eclipse-v1";
    localStorage.removeItem(vaultKey);
    localStorage.removeItem(vaultKey + "-recovery");
    localStorage.removeItem(PROFILE.deckStatsKey(null));
    location.reload();
  }
};
function home() {
  p2pTeardown();
  clearTimeout(pollTimer);
  persistBattle();
  show("title");
}
$("#btn-home").onclick = home;
$$("[data-back]").forEach((b) => (b.onclick = home));
$("#m-battle").onclick = () => {
  if (activeDeckList()) startSetup();
  else {
    window.pickNext="setup";
    show("decks");
    renderDecks();
  }
};
$("#m-resume").onclick = resumeBattle;
$$("[data-hub]").forEach((el) => el.onclick = () => {
  const id = el.dataset.hub;
  if (id === "home") home();
  else $("#m-" + id).click();
});
$('#coach-close').onclick=closeCoachNotes;
$('#p2p-reconnect').onclick=p2pReconnect;
$('#p2p-leave').onclick=p2pLeaveDuel;
$$('[data-lobby-panel]').forEach(b=>b.onclick=()=>{
  $('#screen-title').dataset.panel=b.dataset.lobbyPanel;
  $$('[data-lobby-panel]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
});
$("#m-tutorial").onclick = () => renderAcademy();
$("#m-campaign").onclick = () => { if(activeDeckList()) show("campaign");else{window.pickNext="campaign";show("decks");renderDecks()} };
$("#m-account").onclick = () => show("account");
$("#m-online").onclick = () => show("online");
$("#m-packs").onclick = () => show("packs");
$("#m-collection").onclick = () => show("collection");
$("#m-decks").onclick = () => {
  if(!activeDeckList()){window.pickNext="builder";show("decks");renderDecks();return}
  if (!bDeckId && S.customDecks.length) {
    const d = S.customDecks[0];
    bDeckId = d.id;
    bCards = d.cards.slice();
    bName = d.name;
  }
  show("builder");
};
$("#m-trials").onclick = () => {
  window.pickNext=null;
  show("decks");
  renderDecks();
};
$("#col-sort").onchange = renderCollection;
$("#col-search").oninput = (e) => {
  colQuery = e.target.value.toLowerCase();
  renderCollection();
};
$$("#col-filters .cf").forEach(
  (b) =>
    (b.onclick = () => {
      colFilter = b.dataset.f;
      $$("#col-filters .cf").forEach((x) => x.classList.toggle("on", x === b));
      renderCollection();
    }),
);
$("#auth-form").onsubmit = async (e) => {
  e.preventDefault();
  const action = e.submitter?.value || "login";
  try {
    const r = await api("/auth/" + action, {
      username: $("#auth-name").value.trim(),
      password: $("#auth-password").value,
    });
    $("#auth-password").value = "";
    onlineUser = r.user;
    adoptServerProfile(r.profile);
    B = null;
    engine = null;
    bDeckId = "";
    networkMatch = null;
    renderAccount();
    renderWallet();
    if (!S.chosenDeck) {
      show("decks");
      renderDecks();
    }
  } catch (e) {
    $("#account-status").textContent = e.message;
  }
};
$("#account-logout").onclick = async () => {
  try {
    await api("/auth/logout", {});
    clearTimeout(saveTimer);
    clearTimeout(pollTimer);
    preferencesDirty = false;
    battleToken++;
    SFCinematics.cancel();
  SFBattleFX.cancel();
    onlineUser = null;
    networkMatch = null;
    B = null;
    engine = null;
    load();
    renderAccount();
    renderWallet();
  } catch (e) {
    toast(e.message);
  }
};
$("#account-resume-online").onclick = async () => {
  try {
    const r = await api("/matches/active");
    if (!r.id) {
      toast("No unfinished server match.");
      return;
    }
    applyNetwork(r);
    if(!networkMatch && !onlineUser){openEclipse("career");return}
    show("battle");
    renderBattle();
    setMusic("battle");
    scheduleOpponent();
  } catch (e) {
    toast(e.message);
  }
};

/* ================= PLAYER PROFILE (v42) ================= */
let achvToastQueue = [];
function checkUnlocks(silent = false) {
  const got = PROFILE.evaluate(S);
  if (got.length) {
    save();
    achvToastQueue.push(...got);
  }
  if (!silent) flushAchvToasts();
  return got;
}
function flushAchvToasts() {
  const q = achvToastQueue.splice(0);
  q.forEach((a, i) =>
    setTimeout(() => toast(`\u{1F3C6} Achievement unlocked \u2014 ${a.name} (+${a.pts} pts)${a.reward?' · '+a.reward+' card back':''}`), 300 * (i + 1)),
  );
}
let pfFavSlot = 0;
let pfCreateAvatar = "aegis";
function identityOf() {
  return S.identity || { name: "", avatar: "aegis", frame: "standard", title: "operator", favorites: [] };
}
function avatarDef(id) {
  return PROFILE.AVATARS.find((a) => a.id === id) || PROFILE.AVATARS[0];
}
function avatarHTML(a, frameId, px) {
  const loop = window.SF_LOOP && SF_LOOP[a.loopArt || a.art];
  const artPath = [15,38].includes(a.n)?"../art/"+a.n+".webp":SF_ART[a.art] || "";
  const media =
    ((a.anim || a.loopArt) && loop) || /\.mp4($|\?)/.test(artPath)
      ? `<video src="${loop || artPath}" autoplay muted loop playsinline poster="${/\.mp4($|\?)/.test(artPath) ? "" : artPath}"></video>`
      : `<img src="${artPath}" alt="">`;
  return `<span class="pf-avatar fr-${frameId}" style="width:${px}px;height:${px}px">${media}</span>`;
}
function masteryTitle(t){
  if(!t?.faction||!t.test(S))return esc(t?.faction?"OPERATOR":t?.name||"OPERATOR");
  return '<span class="pf-gilded" style="--metal:'+t.tint+'">'+esc(t.name)+'</span>'
}
function masteryDisplay(){
  const titles=PROFILE.TITLES.filter(t=>t.faction),earned=titles.filter(t=>t.test(S)).length;
  return '<section class="panel pf-sec pf-mastery"><h3>FACTION MASTERY</h3><div class="pf-insignia">'+titles.map(t=>{
   const wins=S.mastery?.[t.faction]||0,open=t.test(S),active=identityOf().title===t.id;
   return '<button data-cos="title:'+t.id+'" style="--metal:'+t.tint+';--portrait:url(../art/'+t.art+'.webp)" aria-pressed="'+active+'" '+(open?'':'disabled')+'>'+
    '<span>'+esc(t.faction)+'</span><b>'+esc(t.name)+'</b><small>'+(active?'Equipped':open?'Equip title':wins+' / 10 wins')+'</small>'+
    '<i style="width:'+Math.min(wins*10,100)+'%"></i></button>'
  }).join('')+'</div><p class="fineprint">'+(earned>=4?'Convergence unlocked · Equip it in Border Frames.':'Master four factions to unlock the Convergence frame. '+earned+' / 4 mastered.')+'</p></section>'
}
function renderProfileBanner() {
  const el = $("#m-profile");
  if (!el) return;
  const idn = identityOf();
  const t = PROFILE.TITLES.find((x) => x.id === idn.title);
  el.innerHTML=avatarHTML(avatarDef(idn.avatar),idn.frame,46)+'<span class="profile-name"><b>'+esc(idn.name||"Relay")+'</b><small>'+masteryTitle(t)+'</small></span>';
  kickVideos();
}
async function setIdentityUI(patch) {
  try {
    await mutateProfile("identity", { patch });
  } catch (e) {
    toast(e.message);
    return false;
  }
  renderProfile();
  renderProfileBanner();
  return true;
}
/* v82: DECK PERFORMANCE panel — per-deck records from match history,
   split by mode and opposing faction. Counts lead; a win rate is shown
   only once a deck has 10+ recorded matches, and the footnote says why:
   small samples must not read as balance verdicts. */
function deckStatsHTML() {
  const rows = PROFILE.deckStatsGroups(deckStats, SFEngine.RULES_VERSION);
  if (!rows.length) return "";
  const rec = (r) => `${r.w}W \u00b7 ${r.l}L${r.d ? ` \u00b7 ${r.d}D` : ""}`;
  const games = (r) => (r ? r.w + r.l + r.d : 0);
  const pct = (r) => (games(r) >= 10 && r.w + r.l ? ` \u00b7 ${Math.round((r.w / (r.w + r.l)) * 100)}% wins` : "");
  const modeName = { ai: "AI", campaign: "Campaign", friend: "Friend duels", server: "Server" };
  return `<div class="panel pf-sec"><h3>DECK RECORD \u2014 ALL TIME</h3>${rows.map((g) => `<div class="dp-group"><div class="dp-head"><b>${esc(g.name)}</b><span>${g.cur ? rec(g.cur) + pct(g.cur) : "no matches under current rules"}</span></div>${g.cur ? `<div class="dp-sub">${Object.entries(g.cur.modes).map(([m, r]) => `${modeName[m] || esc(m)} ${rec(r)}`).join(" \u00b7 ")}</div><div class="dp-sub">${Object.entries(g.cur.vs).sort().map(([f, r]) => `vs ${esc(f)} ${rec(r)}`).join(" \u00b7 ")}</div>` : ""}${g.older ? `<div class="dp-sub">+ ${g.older} match${g.older === 1 ? "" : "es"} under earlier rules (kept separate)</div>` : ""}</div>`).join("")}<p class="fineprint">All-time totals on this device (your recorded history was folded in when tracking began), kept apart from the recent-match window and split by rules version \u2014 a record earned under different rules is never merged into the current one.</p></div>`;
}
function nextUnlockHTML() {
  const n = PROFILE.nextUnlock(S);
  if (!n) return "";
  return `<div class="panel pf-sec next-unlock"><h3>NEXT UNLOCK</h3><p><b>${esc(n.label)}</b> \u2014 ${esc(n.text)}</p><div class="nu-bar"><i style="width:${Math.round((n.cur / n.goal) * 100)}%"></i></div><p class="fineprint">${n.cur}/${n.goal} \u00b7 ${esc(n.detail)}</p></div>`;
}
function deckPerfHTML() {
  const groups = PROFILE.deckPerformance(S.matchHistory || [], S.customDecks || []);
  if (!groups.length) return "";
  const rec = (r) => `${r.w}W · ${r.l}L${r.d ? ` · ${r.d}D` : ""}`;
  const games = (r) => r.w + r.l + r.d;
  const pct = (r) => (games(r) >= 10 && r.w + r.l ? ` · ${Math.round((r.w / (r.w + r.l)) * 100)}% wins` : "");
  const modeName = { ai: "AI", campaign: "Campaign", friend: "Friend duels", server: "Server" };
  return `<div class="panel pf-sec"><h3>DECK PERFORMANCE</h3>${groups.map((g) => `<div class="dp-group"><div class="dp-head"><b>${esc(g.name)}</b><span>${rec(g.total)}${pct(g.total)}</span></div><div class="dp-sub">${Object.entries(g.modes).map(([m, r]) => `${modeName[m] || esc(m)} ${rec(r)}`).join(" · ")}</div><div class="dp-sub">${Object.entries(g.vs).sort().map(([f, r]) => `vs ${esc(f)} ${rec(r)}`).join(" · ")}</div></div>`).join("")}<p class="fineprint">From your recorded match history (last 20 kept). Win rates appear at 10+ matches with a deck — small samples swing wildly and prove nothing about balance.</p></div>`;
}
function mountCoreShowcase(root) {
  const kit=PROFILE.coreKit(S,identityOf().coreKit);
  const styles=PROFILE.CORES, equipped=kit?{name:'Custom',id:'custom',test:()=>true}:styles.find(c=>c.id===identityOf().core&&c.test(S)) || styles[0];
  const box=root.querySelector(".core-gallery");
  const unlocked=styles.filter(c=>c.test(S)).length;
  box.innerHTML=`<div class="core-display"></div><div class="core-selector">
    <div class="core-caption">Core collection <span>${unlocked} / ${styles.length}</span></div>
    <div class="core-choices">${styles.map(c=>`<button type="button" data-finish="${c.id}" aria-label="Preview ${c.name}, ${c===equipped?'equipped':c.test(S)?'unlocked':c.rule}" class="${c===equipped?'worn':''}">
    <canvas aria-hidden="true"></canvas><b>${c.name}</b>${c===equipped?'<i>✓</i>':c.test(S)?'':'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2M3 7h10v8H3Z" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>'}</button>`).join("")}</div></div>`;
  const display=box.querySelector(".core-display"), buttons=box.querySelectorAll("[data-finish]");
  function select(c) {
    const on=c===equipped, ready=c.test(S);
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.finish===c.id)));
    display.innerHTML=`<canvas aria-hidden="true"></canvas><div aria-live="polite">
      <small>${on?'Equipped Core':ready?'Core preview':'Locked Core'}</small><h3>${c.name}</h3>
      ${on?'<p>On display and active in battle</p>':ready?'<button type="button">Equip Core</button>':
      `<p>${c.rule} · ${c.cur(S)} / ${c.goal}</p><progress value="${c.cur(S)}" max="${c.goal}" aria-label="${c.rule}"></progress>`}
      <button class="open-foundry" type="button">Core Foundry</button></div>`;
    display.querySelector(".open-foundry").onclick=()=>Foundry.open(on?kit:null,c.id);
    Cores.preview(display.querySelector("canvas"),on&&kit?kit:c.id,!SFUI.prefs.motion);
    if(ready&&!on)display.querySelector("button").onclick=async()=>{
      if(await setIdentityUI({core:c.id})){
        root.querySelector(".core-choices .worn")?.focus({preventScroll:true});
        toast(c.name+" Core equipped")
      }
    }
  }
  buttons.forEach((button,i)=>{
    Cores.preview(button.querySelector("canvas"),styles[i].id);
    button.onclick=()=>select(styles[i])
  });
  select(equipped);
}
function watchMatch(entry){
  const frames=PROFILE.replay(entry);
  if(!frames)return toast("This recording could not be verified. Its match report is still available.",5000);
  const pane=document.createElement('dialog');
  pane.id='sfReplay';pane.setAttribute('aria-label','Match replay');
  pane.innerHTML=`<header><b>REPLAY</b><span></span><button>Close</button></header>
    <main></main><p aria-live="polite"></p>
    <footer><button data-step="-1" aria-label="Previous action">‹</button>
    <button data-play>Play</button><button data-step="1" aria-label="Next action">›</button>
    <input type="range" min="0" max="${frames.length-1}" value="0" aria-label="Replay position">
    <output></output><button data-speed>1×</button></footer>`;
  const get=q=>pane.querySelector(q),play=get('[data-play]'),slider=get('input');
  let pos=0,timer,speed=1;
  function draw(){
    const frame=frames[pos],last=pos===frames.length-1;
    slider.value=pos;
    get('header span').textContent='Turn '+frame.turn+' · '+entry.foe;
    get('output').textContent=pos+' / '+slider.max;
    get('main').innerHTML=[1,0].map(i=>{
      const s=frame.sides[i];
      return `<section><aside><b>${i?'Opponent':'You'}</b><strong>♥ ${s.core}</strong>
        <small>${s.bw} BW · ${s.signal} Signal</small></aside><div>${[0,1,2].map(k=>{
        const u=s.units[k];
        return u?`<figure style="background-image:url(../art/${u.n}.webp)">
          <figcaption>${esc((u.n===0?SF_SECRET:CARD[u.n]).name)}<b>⚔ ${u.atk}　♥ ${u.hp}${u.shield?'　◇ '+u.shield:''}</b></figcaption></figure>`:'<figure></figure>'
       }).join('')}</div><aside><small>Hand · ${s.hand.length}</small><div>${s.hand.map(n=>`<img src="../art/${n}.webp" alt="${esc((n===0?SF_SECRET:CARD[n]).name)}">`).join('')}</div></aside></section>`
    }).join('');
    get('p').textContent=(pos?(frame.actor?'Opponent':'You')+' · ':'')+frame.action+(last?' · '+({W:'Victory',L:'Defeat',D:'Draw'})[entry.result]:'');
    get('[data-step="-1"]').disabled=!pos;get('[data-step="1"]').disabled=last;
    if(last)pause()
  }
  function pause(){clearInterval(timer);timer=null;play.textContent=pos===frames.length-1?'Restart':'Play'}
  function resume(){
    if(pos===frames.length-1){pos=0;draw()}
    play.textContent='Pause';timer=setInterval(()=>{if(!document.hidden){pos++;draw()}},1550/speed)
  }
  play.onclick=()=>timer?pause():resume();
  slider.oninput=()=>{pos=+slider.value;pause();draw()};
  for(const b of pane.querySelectorAll('[data-step]'))b.onclick=()=>{pos+=Number(b.dataset.step);pause();draw()};
  get('[data-speed]').onclick=e=>{speed=speed===1?2:1;e.target.textContent=speed+'×';if(timer){pause();resume()}};
  get('header button').onclick=()=>pane.close();
  pane.onclose=()=>{pause();pane.remove()};
  document.body.append(pane);draw();pane.showModal()
}

function renderProfile() {
  PROFILE.evaluate(S);
  const idn = identityOf();
  const root = $("#profile-content");
  if (!idn.name) {
    const standards = PROFILE.AVATARS.filter((a) => a.test(S));
    root.innerHTML = `<div class="panel pf-create"><h3>CREATE YOUR PROFILE</h3>
      <p class="fineprint">Pick a username and a starting avatar. More avatars, Cores, border frames and titles unlock as you play \u2014 winning battles, clearing the story, pulling rare cards. The rarest cosmetics are animated.</p>
      <button class="mini-btn ghost" id="fresh-foundry">Core Foundry</button>
      <label class="pf-label">USERNAME<input id="pf-name" maxlength="20" autocomplete="off" placeholder="e.g. SignalRunner"></label>
      <div class="cos-grid">${standards.map((a) => `<button class="cos-tile ${a.id === pfCreateAvatar ? "equipped" : ""}" data-create-avatar="${a.id}">${avatarHTML(a, "standard", 56)}<b>${esc(a.name)}</b></button>`).join("")}</div>
      <button class="m-btn primary" id="pf-create">CREATE PROFILE</button></div>`;
    root.querySelectorAll("[data-create-avatar]").forEach((b) => (b.onclick = () => { pfCreateAvatar = b.dataset.createAvatar; renderProfile(); }));
    $("#fresh-foundry").onclick = () => Foundry.open();
    $("#pf-create").onclick = async () => {
      if (await setIdentityUI({ name: $("#pf-name").value, avatar: pfCreateAvatar }))
        toast("Profile created. Welcome, operator.");
    };
    kickVideos();
    return;
  }
  const a = avatarDef(idn.avatar);
  const titleDef = PROFILE.TITLES.find((x) => x.id === idn.title);
  const pts = PROFILE.achPoints(S);
  const achN = Object.keys(S.achv || {}).length;
  const favs = idn.favorites || [];
  const rarityRank = { SR: -1, L: 0, R: 1, U: 2, C: 3 };
  const pickerCards = SF_CARDS.filter((c) => ownedCount(c.n) > 0)
    .concat(ownedCount(0) > 0 ? [SF_SECRET] : [])
    .sort((x, y) => rarityRank[x.r] - rarityRank[y.r] || x.name.localeCompare(y.name));
  root.innerHTML = `
  <div class="panel pf-head">${avatarHTML(a, idn.frame, 96)}<div class="pf-head-text"><h3>${esc(idn.name)}</h3><p class="pf-title">${masteryTitle(titleDef)}</p><p class="fineprint">${S.wins} W \u2014 ${S.losses} L \u2014 ${S.draws || 0} D \u00b7 ${S.matchesPlayed} matches</p><p class="fineprint">\u{1F3C6} ${pts} achievement points \u00b7 ${achN}/${PROFILE.ACHIEVEMENTS.length} unlocked</p></div></div>
  ${masteryDisplay()}
  <button class="pf-field" id="pf-field"></button>
  <section class="core-gallery" aria-label="Core showcase"></section>
${nextUnlockHTML()}
  <div class="panel pf-sec"><h3>USERNAME</h3><div class="pf-rename"><input id="pf-rename" maxlength="20" value="${esc(idn.name)}"><button class="m-btn" id="pf-rename-btn">SAVE</button></div></div>
  <div class="panel pf-sec"><h3>SHOWCASE \u2014 TOP 3 FAVORITES</h3>
    <div class="fav-slots">${[0, 1, 2].map((i) => {
      const n = favs[i];
      if (n == null) return `<button class="fav-slot empty" data-fav-slot="${i}">\uFF0B<small>CHOOSE</small></button>`;
      const d = definition(n);
      return `<div class="fav-slot filled ${pfFavSlot === i ? "sel" : ""}" data-fav-slot="${i}"><div class="fav-card">${cardFace(d, { variant: Archive.finish(n), resonance: Archive.equipped(n), still: true })}</div><button class="mini-btn fav-clear" data-fav-clear="${i}">\u2715 CLEAR</button></div>`;
    }).join("")}</div>
    <p class="fineprint">Tap a slot, then tap one of your cards to place it.</p>
    <div class="fav-grid">${pickerCards.length ? pickerCards.map((d) => `<button class="fav-pick" data-fav-pick="${d.n}">${esc(d.name)}<small>${RAR_NAME[d.r]} \u00b7 \u00d7${ownedCount(d.n)}</small></button>`).join("") : '<p class="fineprint">No cards yet \u2014 open some packs.</p>'}</div></div>
  <div class="panel pf-sec"><h3>AVATARS</h3><div class="cos-grid">${PROFILE.AVATARS.map((av) => {
    const un = av.test(S), eq = idn.avatar === av.id;
    return `<button class="cos-tile ${eq ? "equipped" : ""}" data-cos="avatar:${av.id}" ${un ? "" : "disabled"}>${avatarHTML(av, "standard", 56)}<b>${esc(av.name)}${av.anim ? " \u00b7 ANIMATED" : ""}</b><small>${eq ? "EQUIPPED" : un ? "TAP TO EQUIP" : "\u{1F512} " + esc(av.rule)}</small></button>`;
  }).join("")}</div></div>
  <div class="panel pf-sec"><h3>BORDER FRAMES</h3><div class="cos-rows">${PROFILE.FRAMES.map((f) => {
    const un = f.test(S), eq = idn.frame === f.id;
    return `<button class="cos-row ${eq ? "equipped" : ""}" data-cos="frame:${f.id}" ${un ? "" : "disabled"}>${avatarHTML(a, f.id, 44)}<span class="cos-row-text"><b>${esc(f.name)}${f.anim ? " \u00b7 ANIMATED" : ""}</b><small>${eq ? "EQUIPPED" : un ? "TAP TO EQUIP" : "\u{1F512} " + esc(f.rule)}</small></span></button>`;
  }).join("")}</div></div>
  <div class="panel pf-sec"><h3>TITLES</h3><div class="title-chips">${PROFILE.TITLES.map((t) => {
    const un = t.test(S), eq = idn.title === t.id;
    return `<button class="title-chip ${eq ? "equipped" : ""}" data-cos="title:${t.id}" ${un ? "" : "disabled"}>${esc(t.name)}<small>${eq ? "EQUIPPED" : un ? "" : "\u{1F512} " + esc(t.rule)}</small></button>`;
  }).join("")}</div></div>
  <div class="panel pf-sec"><h3>ACHIEVEMENTS</h3>
    <div class="ach-bar"><span style="width:${Math.round((achN / PROFILE.ACHIEVEMENTS.length) * 100)}%"></span></div>
    <p class="fineprint">${achN}/${PROFILE.ACHIEVEMENTS.length} unlocked \u00b7 ${pts} points</p>
    ${PROFILE.ACHIEVEMENTS.map((ac) => {
      const un = !!S.achv?.[ac.id];
      const cur = Math.min(ac.goal, ac.cur(S));
      return `<div class="ach-row ${un ? "unlocked" : ""}"><span class="ach-ico">${un ? "\u{1F3C6}" : "\u{1F512}"}</span><span class="ach-text"><b>${esc(ac.name)}</b> <span class="ach-cat">${ac.cat}</span><small>${esc(ac.desc)}${ac.reward?' · '+ac.reward+' card back':''}</small>${un ? "" : `<span class="ach-bar sm"><span style="width:${Math.round((cur / ac.goal) * 100)}%"></span></span><small>${cur}/${ac.goal}</small>`}</span><span class="ach-pts">${ac.pts} PTS</span></div>`;
    }).join("")}</div>
  <div class="panel pf-sec"><h3>RECENT MATCHES</h3>${(S.matchHistory || []).length ? (S.matchHistory || []).slice(0, 10).map((h, i) => `<div class="mh-row"><b class="mh-${h.result}">${h.result}</b><span>${esc(h.foe)}${h.foeFaction ? " · " + esc(h.foeFaction) : ""}<small>${esc(h.myFaction)} · ${h.turns} turns · ${new Date(h.at).toLocaleDateString()}</small></span>${h.replayable&&!h.incomplete?'<button class="mini-btn" data-watch="'+i+'">Replay</button>':''}<button class="mini-btn" data-report="${i}">Report</button></div>`).join("") : '<p class="fineprint">No matches recorded yet. Finished matches land here with their statistics and a one-tap problem report.</p>'}<p class="fineprint">Replay complete solo recordings. Reports remain available for all matches.</p></div>${deckPerfHTML()}${deckStatsHTML()}`;
  root.querySelectorAll("[data-watch]").forEach(b=>b.onclick=()=>watchMatch(S.matchHistory[+b.dataset.watch]));
  root.querySelectorAll("[data-report]").forEach((b) => (b.onclick = () => exportMatchReport((S.matchHistory || [])[+b.dataset.report])));
  const field = PROFILE.FIELDS.find(c=>c.id===idn.field && c.test(S)) || PROFILE.FIELDS[0];
  const fieldButton = root.querySelector("#pf-field");
  fieldButton.style.backgroundImage = "linear-gradient(90deg,#050923b5,#05092370),url(../"+("atelier/"+field.id+".webp")+")";
  fieldButton.style.backgroundSize = "cover, 180% auto";
  fieldButton.style.backgroundPosition = "center, left 67%";
  fieldButton.innerHTML = `<span>Battlefields · ${PROFILE.FIELDS.filter(c=>c.test(S)).length} / ${PROFILE.FIELDS.length}<strong>${field.name}</strong></span><span>View arenas ›</span>`;
  fieldButton.onclick = () => openEclipse("fields");
  mountCoreShowcase(root);
  $("#pf-rename-btn").onclick = () => setIdentityUI({ name: $("#pf-rename").value });
  root.querySelectorAll("[data-fav-slot]").forEach((el) => (el.onclick = () => { pfFavSlot = +el.dataset.favSlot; renderProfile(); }));
  root.querySelectorAll("[data-fav-clear]").forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const favs2 = favs.slice();
    favs2.splice(+b.dataset.favClear, 1);
    setIdentityUI({ favorites: favs2 });
  }));
  root.querySelectorAll("[data-fav-pick]").forEach((b) => (b.onclick = () => {
    const n = +b.dataset.favPick;
    const favs2 = favs.slice();
    if (favs2.includes(n)) { toast("Already in your showcase."); return; }
    const slot = Math.min(pfFavSlot, favs2.length);
    if (slot === favs2.length) favs2.push(n); else favs2[slot] = n;
    pfFavSlot = slot;
    setIdentityUI({ favorites: favs2 });
  }));
  root.querySelectorAll("[data-cos]").forEach((b) => (b.onclick = () => {
    const [kind, id] = b.dataset.cos.split(":");
    setIdentityUI({ [kind]: id });
  }));
  kickVideos();
}

function openGuide() {
  EclipseLearn.open('guide',{start:startAcademy,match:()=>startBattle(SF_DECKS.bulwark.cards,'requiem',{tutorial:true}),sound:()=>sfx('tap')});
}
$("#help-open").onclick = openGuide;
$("#m-guide").onclick = openGuide;
$("#m-profile").onclick = () => show("profile");
$("#m-profile-menu").onclick = () => show("profile");
$("#fb-send").onclick = () => sendFeedback();
$("#fb-cancel").onclick = () => closeFeedback();
document.querySelector("[data-close-feedback]").onclick = () => closeFeedback();
document.addEventListener("keydown", (e) => {
  const modal = ["inspect", "settings", "academy-notes", "feedback"]
    .map((id) => $("#" + id))
    .find((el) => !el.classList.contains("hidden"));
  if (!modal) return;
  if (e.key === "Escape") {
    if (modal.id === "feedback") closeFeedback();
    else modal.classList.add("hidden");
    kickVideos();
    return;
  }
  if (e.key === "Tab") {
    const nodes = [
      ...modal.querySelectorAll(
        "button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])",
      ),
    ].filter((el) => !el.hidden && el.getClientRects().length);
    if (!nodes.length) return;
    const first = nodes[0],
      last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});
function handleAppVisibility() {
  if(window.eclipseView)return;
  if (document.hidden) {
    clearTimeout(pollTimer);
    persistBattle();
    SFArena.cancel(); SFBattleFX.cancel();
    $("#bgm").pause();
    lobbyScore?.ctx.suspend().catch(()=>{});
    stopVictory();
    activeSounds.forEach(a => a.pause()); activeSounds.clear();
    return;
  }
  kickVideos();
  if (!window.eclipseView && !lobbyScore && bgmMode && !S.settings.mute) $("#bgm").play().catch(() => {});
  if (currentScreen === "battle" && B && !battleBusy) {
    renderBattle();
    if (networkMatch) refreshMatch(); else scheduleOpponent();
  }
}
document.addEventListener("visibilitychange", handleAppVisibility);
document.addEventListener("pointerdown", () => {
  if(lobbyScore?.ctx.state==='suspended')lobbyScore.ctx.resume().catch(()=>{});
  if (!window.eclipseView && !lobbyScore && !document.hidden && bgmMode && !S.settings.mute && $("#bgm").paused) $("#bgm").play().catch(() => {});
}, {passive:true});
window.addEventListener("pagehide", () => { persistBattle(); clearTimeout(pollTimer); SFArena.cancel(); SFBattleFX.cancel(); });
window.addEventListener("pageshow", e => { if (e.persisted) handleAppVisibility(); });
load();
try { $("#btn-damaged").hidden = !localStorage.getItem("eclipse_pilot_damaged"); } catch {}
renderWallet();
applyMusicVol();
if(!localStorage.getItem('eclipse-mix-v2')){
 S.settings.music=82;S.settings.sfx=94;
 try{localStorage.setItem('eclipse-mix-v2','1')}catch{}save()
}
show("title");

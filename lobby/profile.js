/* Versioned collection/economy/campaign rules shared by guest play and the server. */
(function (root) {
  "use strict";
  if(!root.Season&&typeof module!=="undefined"&&module.exports)require("../season.js");
  const Season=root.Season;
  const clone = (o) => JSON.parse(JSON.stringify(o)),
    cards = root.SF_CARDS,
    catalog = Object.freeze([root.SF_SECRET,...cards]),
    byId = Object.fromEntries(cards.map((c) => [c.n, c]));
  const deckIds = Object.keys(root.SF_DECKS);
  const questPool = [
    { id: "matches", name: "Play 3 matches", goal: 3 },
    { id: "creatures", name: "Deploy 12 creatures", goal: 12 },
    { id: "overclocks", name: "Overclock 2 times", goal: 2 },
    { id: "protocols", name: "Play 6 Protocols", goal: 6 },
    { id: "attacks", name: "Make 15 attacks", goal: 15 },
  ];
  function today() {
    return new Date().toISOString().slice(0, 10);
  }
  function quests(day = today()) {
    let hash = [...day].reduce((a, c) => a + c.charCodeAt(0), 0);
    return [0, 1, 2].map((i) => questPool[(hash + i) % questPool.length]);
  }
  function fresh() {
    return {
      version: 2,
      chosenDeck: "",
      grantedDecks: [],
      starterRevision: 1,
      season: Season.restore(),
      breach: root.Breach?.restore(null),
      credits: 0,
      shards: 0,
      packCount: 2,
      packCountFt: 0,
      packsOpenedFt: 0,
      packsSinceLegendaryFt: 0,
      legendaryEverFt: false,
      ftWelcome: false,
      packCountRw: 0,
      packsOpenedRw: 0,
      packsSinceLegendaryRw: 0,
      legendaryEverRw: false,
      rwGiftGranted: false,
      packsOpened: 0,
      godPacks: 0,
      packsSinceLegendary: 0,
      legendaryEver: false,
      boostUsed: false,
      welcomeGranted: true,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      collection: {},
      customDecks: [],
      matchHistory: [],
      activeCustomDeckId: "",
      questDate: today(),
      quests: {
        matches: 0,
        creatures: 0,
        overclocks: 0,
        protocols: 0,
        attacks: 0,
        claimed: [],
      },
      settings: {
        music: 70,
        sfx: 80,
        mute: false,
        cine: true,
        summons: "full",
        speed: 1,
        animatedArt: true,
        haptics: true,
      },
      prints: {},
      mastery: {},
      campaign: null,
      campaignClears: 0,
      plusBest: 0,
      tutorialDone: false,
      identity: { back: "cyan", name: "", avatar: "aegis", frame: "standard", title: "operator", core: "relay", field: "harbor", favorites: [] },
      achv: {},
      pvpWins: 0,
      pvpPlayed: 0,
      crafts: 0,
      legendariesPulled: 0,
      fullArtsPulled: 0,
      secretsPulled: 0,
      holosPulled: 0,
      battle: null,
      battleLog: null,
    };
  }
  function count(p, n) {
    const e = p.collection?.[n] || {};
    return ["std", "holo", "fa", "secret", "ruin", "echo", "abyss"].reduce((s, k) => s + (e[k] || 0), 0);
  }
  function grant(p, n, v = "std", amount = 1) {
    const e =
      p.collection[n] ||
      (p.collection[n] = { std: 0, holo: 0, fa: 0, secret: 0 });
    e[v] += amount;
  }
  // One playable print per permanent Core. Ignore imported foil quantities.
  function grantFoils(p, previous) {
    const granted=[];
    for (const {n,skin} of root.Breach?.bosses || []) {
      if (!p.breach?.cores?.includes(skin) || p.collection[n]?.[skin]) continue;
      const e=p.collection[n] ||= {std:0,holo:0,fa:0,secret:0};
      e[skin]=1;
      if (!previous?.[n]?.[skin]) {
        p.prints[n]=skin;
        granted.push(n);
      }
    }
    return granted;
  }
  function supplyStarter(p,id){
    const counts={};
    for(const n of root.SF_DECKS[id].cards)counts[n]=(counts[n]||0)+1;
    for(const [n,need] of Object.entries(counts)){
      const missing=need-count(p,n);
      if(missing>0)grant(p,n,"std",missing)
    }
  }
  function starter(p, id) {
    if (!deckIds.includes(id)) throw Error("Unknown starter.");
    if (!p.grantedDecks.includes(id)) {
      p.grantedDecks.push(id);
      supplyStarter(p,id);
    }
  }
  function choose(p, id) {
    if (p.chosenDeck && !p.grantedDecks.includes(id))
      throw Error("Win that starter’s Trial to unlock it.");
    starter(p, id);
    p.chosenDeck = id;
    p.activeCustomDeckId = "";
  }
  function rollover(p) {
    if (p.questDate !== today()) {
      p.questDate = today();
      p.quests = {
        matches: 0,
        creatures: 0,
        overclocks: 0,
        protocols: 0,
        attacks: 0,
        claimed: [],
      };
    }
  }
  function progress(p, id, by = 1) {
    rollover(p);
    const q = quests(p.questDate).find((q) => q.id === id);
    if (!q || p.quests.claimed.includes(id)) return false;
    p.quests[id] = Math.min(q.goal, (p.quests[id] || 0) + by);
    if (p.quests[id] === q.goal) {
      p.quests.claimed.push(id);
      Season.earn(p,"daily");
      p.credits += 30;
      return true;
    }
    return false;
  }
  function craft(p, n) {
    const d = byId[n];
    if (!d) throw Error("That card cannot be crafted.");
    if (d.ed === "FT" && Date.now() < root.SF_ECON.ftCraftOpens)
      throw Error(
        "First Transmission crafting opens " +
          new Date(root.SF_ECON.ftCraftOpens).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }) +
          " — pull-only until then.",
      );
    if (count(p, n) >= 2)
      throw Error("You already own a playable pair across all prints.");
    const cost = root.SF_ECON.craftCost[d.r];
    if (p.shards < cost) throw Error("Not enough shards.");
    p.shards -= cost;
    grant(p, n);
    p.crafts = (p.crafts || 0) + 1;
  }
  // Seal membership at catalog load. An unclassified future expansion must
  // explicitly opt in, and cannot silently become part of Edition One.
  const productId = (product = "e1") => {
    if (product === "") return "e1";
    if (!["e1","ft","rw"].includes(product)) throw Error("Unknown relic box.");
    return product;
  };
  const editions = {
    e1: catalog.filter(c => c.n >= 0 && c.n <= 121 && c.ed == null),
    ft: catalog.filter(c => c.ed === "FT"),
    rw: catalog.filter(c => c.ed === "RW"),
  };
  const packPools = Object.fromEntries(Object.entries(editions).map(([key, list]) => {
    const pools = Object.fromEntries(["C","U","R","L","SR"].map(r => [
      r, list.filter(d => (d.secret ? "SR" : d.r) === r).map(d => d.n)
    ]));
    return [key, pools];
  }));
  function validatePulls(product, pulls) {
    const list=editions[productId(product)];
    if (!Array.isArray(pulls) || pulls.length !== 6 ||
        !pulls.every(pull => list.some(c => c.n === pull.n)))
      throw Error("Card set mismatch. This pack could not be opened.");
  }
  function buy(p, product) {
    product = productId(product);
    if (product === "ft") {
      if (p.credits < root.SF_ECON.ftPackCost)
        throw Error("Not enough credits.");
      p.credits -= root.SF_ECON.ftPackCost;
      p.packCountFt = (p.packCountFt || 0) + 1;
      return;
    }
    if (product === "rw") {
      if (p.credits < root.SF_ECON.rwPackCost)
        throw Error("Not enough credits.");
      p.credits -= root.SF_ECON.rwPackCost;
      p.packCountRw = (p.packCountRw || 0) + 1;
      return;
    }
    if (p.credits < 100) throw Error("Not enough credits.");
    p.credits -= 100;
    p.packCount++;
  }
  function open(p, random = Math.random, product) {
    product = productId(product);
    const FT=product==="ft", RW=product==="rw", original=product==="e1";
    const suffix=FT?"Ft":RW?"Rw":"", pools=packPools[product];
    if (!(p["packCount"+suffix] > 0)) throw Error("No unopened packs.");
    const first = !p["legendaryEver"+suffix] &&
      (p["packsOpened"+suffix]||0) >= root.SF_ECON.pityFirstTen-1;
    const pity = first || (p["packsSinceLegendary"+suffix]||0) >= root.SF_ECON.pityHard-1;
    const pick = a => a[Math.floor(random()*a.length)];
    const slot = (r,v="std") => ({n:pick(pools[r]),v});
    const rare = (boost, god, guarantee=false) => {
      const roll=random(), sr=original ? .01 : 0, fa=boost ? .10 : .05;
      const legend=boost ? .40 : (FT || (god && !original)) ? .16 : .15;
      if(roll<sr&&!guarantee){
        const pull=slot("SR","secret");
        if(random()<.2)pull.v="fa";
        return pull;
      }
      if(roll>=sr && roll<sr+fa)return slot("L","fa");
      return slot(guarantee||roll<sr+fa+legend?"L":"R");
    };
    const pulls=[], god=random()<.004;
    const boost=!god && original && p.matchesPlayed>0 && !p.boostUsed;
    if(god){
      pulls.god=true;
      for(let i=0;i<6;i++)pulls.push(rare(false,true));
      if(pity&&!pulls.some(x=>pools.L.includes(x.n)))pulls[5]=slot("L");
    }else{
      for(let i=0;i<3;i++)pulls.push(slot("C"));
      for(let i=0;i<2;i++)pulls.push(slot("U"));
      pulls.push(rare(boost,false,pity));
    }
    validatePulls(product,pulls);
    if(god)p.godPacks=(p.godPacks||0)+1;
    if (random() < 0.12) {
      const eligible = pulls.filter((p) => p.v === "std");
      if (eligible.length) pick(eligible).v = "holo";
    }
    let legendary = false;
    for (const pull of pulls) {
      const d = pull.n === 0 ? root.SF_SECRET : byId[pull.n];
      if (d.r === "L" && !d.secret) legendary = true;
      if (d.r === "L") p.legendariesPulled = (p.legendariesPulled || 0) + 1;
      if (pull.v === "fa") p.fullArtsPulled = (p.fullArtsPulled || 0) + 1;
      if (pull.v === "secret" || (pull.v === "fa" && d.secret))
        p.secretsPulled = (p.secretsPulled || 0) + 1;
      if (pull.v === "holo") p.holosPulled = (p.holosPulled || 0) + 1;
      const owned = p.collection[pull.n]?.[pull.v] || 0;
      if (
        (pull.v === "std" && count(p, pull.n) >= 2) ||
        (pull.v !== "std" && owned >= 1)
      ) {
        pull.shards =
          pull.v === "secret" || (pull.v === "fa" && d.secret)
            ? root.SF_ECON.dupShards.SR
            : root.SF_ECON.dupShards[d.r];
        p.shards += pull.shards;
      } else grant(p, pull.n, pull.v);
    }
    if (FT) {
      p.packCountFt--;
      p.packsOpenedFt = (p.packsOpenedFt || 0) + 1;
      p.packsSinceLegendaryFt = legendary ? 0 : (p.packsSinceLegendaryFt || 0) + 1;
      p.legendaryEverFt ||= legendary;
    } else if (RW) {
      p.packCountRw--;
      p.packsOpenedRw = (p.packsOpenedRw || 0) + 1;
      p.packsSinceLegendaryRw = legendary ? 0 : (p.packsSinceLegendaryRw || 0) + 1;
      p.legendaryEverRw ||= legendary;
    } else {
      p.packCount--;
      p.packsOpened++;
      p.packsSinceLegendary = legendary ? 0 : p.packsSinceLegendary + 1;
      p.legendaryEver ||= legendary;
    }
    if (boost) p.boostUsed = true;
    Season.earn(p,"pack");
    return pulls;
  }
  const sectors = [
    {
      id: "firewall-sector",
      name: "Broken Bastion",
      deck: "bulwark",
      rule: "At turn start, the first defender gains 5 shield.",
    },
    {
      id: "glitch-sector",
      name: "Static Catacombs",
      deck: "requiem",
      rule: "Every third personal turn adds 1 Corruption to both fields.",
    },
    {
      id: "deep-sector",
      name: "Submerged Servers",
      deck: "deep",
      rule: "Deep creatures gain an extra Depth at turn start.",
    },
    {
      id: "choir-sector",
      name: "Silent Cathedral",
      deck: "choir",
      rule: "Two Choir creatures together generate 1 Signal each turn.",
    },
    {
      id: "final-boss",
      name: "The Collapsed Root",
      deck: "deep",
      rule: "The boss gains 1 Signal each turn and 10 shield every third turn.",
    },
  ];
  const boons = [
    {
      id: "signal",
      name: "Signal Tap",
      text: "+1 Signal at the start of each of your turns.",
    },
    {
      id: "repair",
      name: "Repair Daemon",
      text: "Restore 1 Core at the start of your turns.",
    },
    {
      id: "shield",
      name: "Reserve Battery",
      text: "Start each encounter with 2 extra Signal.",
    },
  ];
  function newRun(p, seed = Date.now()) {
    p.campaign = {
      id: "run-" + seed,
      seed: seed >>> 0,
      stage: 0,
      lives: 3,
      boons: [],
      awaitingUpgrade: false,
      wonNodes: [],
      complete: false,
      plus: false,
    };
  }
  function newPlusRun(p, seed = Date.now()) {
    if (!(p.campaignClears > 0))
      throw Error("Complete a recovery to unlock RECOVERY+.");
    p.campaign = {
      id: "run-" + seed,
      seed: seed >>> 0,
      stage: 0,
      lives: 3,
      boons: [],
      awaitingUpgrade: false,
      wonNodes: [],
      complete: false,
      plus: true,
    };
  }
  function stackedRule(p) {
    const r = p.campaign;
    if (!r?.plus || r.complete || r.lives <= 0) return null;
    if (r.stage % 4 === 3) return null;
    if (Math.floor(r.stage / 4) < 1) return null;
    return sectors[(r.seed + r.stage + 2) % 4];
  }
  function routes(p) {
    const r = p.campaign;
    if (!r || r.complete || r.lives <= 0) return [];
    if (r.plus ? r.stage % 4 === 3 : r.stage === 3) return [sectors[4]];
    const k = (r.seed + r.stage) % 4;
    return [sectors[k], sectors[(k + 1) % 4]];
  }
  function upgrade(p, id) {
    const r = p.campaign;
    if (
      !r?.awaitingUpgrade ||
      !boons.some((b) => b.id === id) ||
      r.boons.includes(id)
    )
      throw Error("Choose an available upgrade.");
    r.boons.push(id);
    r.awaitingUpgrade = false;
  }
  function result(
    p,
    {
      won,
      draw = false,
      trial = null,
      campaignNode = null,
      runId = null,
      faction = null,
      tutorial = false,
      pvp = false,
      eligible = true,
    },
  ) {
    const lockedFields = FIELDS.filter(c => !c.test(p));
    const lockedCores = CORES.filter(c => !c.test(p));
    p.matchesPlayed++;
    p.wins += won ? 1 : 0;
    p.losses += !won && !draw ? 1 : 0;
    p.draws += draw ? 1 : 0;
    /* v84: result() also RETURNS an itemized breakdown of everything it
       granted. The results screen used to hardcode the base 40/15 and
       hide the rest — a first campaign victory pays 65 but displayed 40.
       Mutations below are unchanged; the breakdown only reports them. */
    const bd = { lines: [], total: 0, packs: 0, extras: [], mastery: null, quests: [] };
    const add = (label, credits) => { bd.lines.push({ label, credits }); bd.total += credits; };
    if (eligible) {
      p.credits += won ? 40 : 15;
      add(won ? "Victory" : draw ? "Draw" : "Defeat", won ? 40 : 15);
      /* v85: progress() here can COMPLETE the "Play N matches" quest and
         pay its +30 — that credit was missing from the breakdown, so the
         wallet and the itemization disagreed by exactly the quest bonus. */
      if (progress(p, "matches")) {
        const q = quests(p.questDate).find((x) => x.id === "matches");
        (bd.quests ||= []).push(q ? q.name : "Play matches");
      }
    }
    if (won && trial) { starter(p, trial); bd.extras.push("Starter deck unlocked"); }
    if (eligible && won && faction) {
      p.mastery[faction] = (p.mastery[faction] || 0) + 1;
      bd.mastery = { faction, wins: p.mastery[faction], granted: p.mastery[faction] === 3 };
      if (p.mastery[faction] === 3) {
        const c = cards.find((c) => c.f === faction && c.t === "C");
        if (c) { grant(p, c.n, "holo"); bd.extras.push("Mastery reward — Holo " + c.name); }
      }
    }
    if (tutorial && won) p.tutorialDone = true;
    if (pvp) {
      p.pvpPlayed = (p.pvpPlayed || 0) + 1;
      if (won) p.pvpWins = (p.pvpWins || 0) + 1;
    }
    const r = p.campaign;
    if (campaignNode && r && r.id === runId && !r.complete && r.lives > 0) {
      if (won) {
        r.wonNodes.push(campaignNode);
        r.stage++;
        p.credits += 25;
        add("Recovery node secured", 25);
        if (r.plus) {
          if (r.stage > (p.plusBest || 0)) p.plusBest = r.stage;
          if (campaignNode === "final-boss") {
            p.packCount += 1;
            bd.packs += 1;
            bd.extras.push("Final boss — +1 pack, +1 life");
            r.lives = Math.min(5, r.lives + 1);
          }
          if (boons.some((b) => !r.boons.includes(b.id)))
            r.awaitingUpgrade = true;
          else { p.credits += 25; add("All upgrades owned — bonus", 25); }
        } else if (r.stage >= 4) {
          r.complete = true;
          p.campaignClears++;
          p.packCount += 2;
          bd.packs += 2;
          bd.extras.push("Recovery run complete — +2 packs");
        } else r.awaitingUpgrade = true;
      } else if (!draw) r.lives--;
    }
    bd.extras.push(...lockedFields.filter(c => c.test(p)).map(c => "Battlefield unlocked — " + c.name));
    const earned = lockedCores.filter(c => c.test(p));
    if (earned.length) {
      bd.cores = earned.map(c => c.name);
      bd.extras.push(...earned.map(c => "Core unlocked — " + c.name));
    }
    return bd;
  }
  /* ---- match history validation / merge ----
     One validator for every path that touches history entries: migrate
     (local load, recovery, backup restore), the game's account-keyed
     history store (v79) and battle-log persistence. Entries are untrusted
     input wherever they come from, so they are rebuilt field by field. */
  const histStat = (s) =>
    s && typeof s === "object"
      ? Object.fromEntries(
          ["dmg", "core", "heal", "absorbed"].map((k) => [
            k,
            Number.isSafeInteger(s[k]) && s[k] >= 0 ? s[k] : 0,
          ]),
        )
      : null;
  const histIds = (v) =>
    (Array.isArray(v) ? v : [])
      .filter((n) => Number.isInteger(n) && (n === 0 || byId[n]))
      .slice(0, 20);
  /* v80: ONE action-recording limit, shared by history storage, the
     saved battle log and (via SFProfile) the game's recorder — imports
     and recovery already allowed 2000 while history storage silently
     cut recordings at 600 and still called them replayable. */
  const ACTIONS_LIMIT = 2000;
  function sanitizeActions(list, cap = ACTIONS_LIMIT) {
    return (Array.isArray(list) ? list : [])
      .slice(0, cap)
      .map((x) => {
        if (!x || typeof x !== "object") return null;
        const o = { actor: x.actor === 1 ? 1 : 0 };
        if (x.ai === true) o.ai = true;
        if (x.a && typeof x.a === "object" && typeof x.a.type === "string") {
          const a = { type: x.a.type.slice(0, 24) };
          for (const k of ["handIndex", "n", "uid", "targetUid", "targetUid2", "allyUid"])
            if (Number.isSafeInteger(x.a[k])) a[k] = x.a[k];
          if (typeof x.a.overclock === "boolean") a.overclock = x.a.overclock;
          if (Array.isArray(x.a.indices)) a.indices = x.a.indices.filter(Number.isSafeInteger).slice(0, 8);
          o.a = a;
        }
        return o.a || o.ai ? o : null;
      })
      .filter(Boolean);
  }
  function sanitizeHistoryEntry(h) {
    if (!h || typeof h !== "object") return null;
    if (!["ai", "campaign", "server", "p2p"].includes(h.mode)) return null;
    if (!["W", "L", "D"].includes(h.result)) return null;
    const truncated = Array.isArray(h.actions) && h.actions.length > ACTIONS_LIMIT;
    return {
      at: Number.isSafeInteger(h.at) ? h.at : 0,
      mode: h.mode,
      result: h.result,
      turns: Number.isSafeInteger(h.turns) && h.turns >= 0 && h.turns <= 100000 ? h.turns : 0,
      myFaction: String(h.myFaction || "").slice(0, 24),
      myDeck: histIds(h.myDeck),
      foe: String(h.foe || "").slice(0, 40),
      foeFaction: h.foeFaction ? String(h.foeFaction).slice(0, 24) : null,
      foeDeck: h.foeDeck ? histIds(h.foeDeck) : null,
      stats: Array.isArray(h.stats) ? [histStat(h.stats[0]), histStat(h.stats[1])] : null,
      seed: Number.isSafeInteger(h.seed) ? h.seed : null,
      start: (() => {
        const s = h.start && typeof h.start === "object" ? h.start : {};
        const cap = (v, n) => (v ? String(v).slice(0, n) : null);
        return {
          v: 1,
          first: s.first === 0 || s.first === 1 ? s.first : null,
          build: String(s.build || "").slice(0, 32),
          rules: Number.isSafeInteger(s.rules) ? s.rules : null,
          campaignNode: cap(s.campaignNode, 40),
          modifier: cap(s.modifier, 24),
          modifier2: cap(s.modifier2, 24),
          plusCycle: Number.isSafeInteger(s.plusCycle) && s.plusCycle >= 0 && s.plusCycle <= 99 ? s.plusCycle : 0,
          trialDeck: s.trialDeck === true,
          starter:deckIds.includes(s.starter)?s.starter:null,
          aiDeckId: cap(s.aiDeckId, 24),
          boons: (Array.isArray(s.boons) ? s.boons : []).filter((b) => typeof b === "string").map((b) => b.slice(0, 24)).slice(0, 12),
        };
      })(),
      // v79: the recorded final state a replay must match exactly.
      final: (() => {
        const f = h.final;
        if (!f || typeof f !== "object" || !Array.isArray(f.cores) || f.cores.length !== 2) return null;
        if (!f.cores.every((c) => Number.isSafeInteger(c) && c >= 0 && c <= 100000)) return null;
        if (typeof f.digest !== "string" || !/^[0-9a-f]{8}$/.test(f.digest)) return null;
        return { cores: [f.cores[0], f.cores[1]], digest: f.digest, dv: Number.isSafeInteger(f.dv) && f.dv > 0 && f.dv < 100 ? f.dv : null };
      })(),
      // v80: a recording cut short by the storage limit is marked
      // incomplete and is never presented as replayable.
      replayable: h.replayable === true && !truncated,
      incomplete: h.incomplete === true || truncated,
      actions: sanitizeActions(h.actions),
    };
  }
  // Reconstruct from input alone. Never use the active engine, progression
  // hooks or a new AI choice. Reject any replay that diverges at the end.
  function replay(raw) {
    const h=sanitizeHistoryEntry(raw), E=root.SFEngine;
    if(!h?.replayable||h.incomplete||!['ai','campaign'].includes(h.mode)||!h.foeDeck||
       h.start?.rules!==E.RULES_VERSION||h.final?.dv!==E.DIGEST_VERSION||
       !Number.isInteger(h.seed)||h.start.first==null||!h.actions.length)return null;
    const options={...h.start,decks:[h.myDeck,h.foeDeck],seed:h.seed,fractureEnabled:true};
    const attempt=starter=>{
      const game=E.create({...options,starter});
      const b=game.state,frames=[];
      function frame(action,actor,card){
        frames.push({action,actor,card,turn:Math.max(...b.sides.map(s=>s.turn)),sides:b.sides.map(s=>({
          core:s.core,bw:s.bw,signal:s.signal,hand:s.hand.slice(),
          units:s.field.map(c=>({n:c.n,hp:c.hp,shield:c.shield,atk:game.damage(b.sides.indexOf(s),c,null)}))
        }))});
      }
      frame('Opening deal',0);
      for(const {actor,a} of h.actions){
        if(!a||b.over)return null;
        const side=b.sides[actor];
        const n=a.type==='play'?side.hand[a.handIndex]:a.n??side.field.find(u=>u.uid===a.uid)?.n;
        const target=b.sides.flatMap(s=>s.field).find(u=>u.uid===a.targetUid)?.n;
        if(!game.dispatch(actor,a).ok)return null;
        const name=x=>x===0?root.SF_SECRET.name:byId[x]?.name;
        let action=({attack:a.overclock?'Overclock':'Attack',play:'Play',end:'End turn',mulligan:'Opening hand',fracture:'Fracture',concede:'Concede',mend:'Mend'})[a.type]||a.type;
        if(name(n))action+=' · '+name(n);
        if(a.type==='attack')action+=' → '+(name(target)||'Core');
        frame(action,actor,n)
      }
      return b.over&&E.finalDigest(b)===h.final.digest&&b.sides[0].turn===h.turns&&
        (b.winner===-1?'D':b.winner===0?'W':'L')===h.result?frames:null
    };
    try{
      const frames=attempt(h.start.starter);
      if(frames||h.start.starter)return frames;
      // Early builds dropped the first-match starter flag during migration.
      const id=deckIds.find(k=>JSON.stringify(root.SF_DECKS[k].cards)===JSON.stringify(h.myDeck));
      return id?attempt(id):null
    }catch{return null}
  }
  function sanitizeHistory(list) {
    return (Array.isArray(list) ? list : [])
      .slice(0, 20)
      .map(sanitizeHistoryEntry)
      .filter(Boolean);
  }
  /* v79: signed-in match history lives in its own local store, keyed to
     the account, outside the profile/preference sync path — a server
     profile response can no longer replace or erase it. */
  function historyKey(username) {
    return (
      "signalfall_history_v1:" +
      (username ? "u_" + String(username).toLowerCase() : "guest")
    );
  }
  /* v84: persistent deck statistics live in their own store too, keyed
     the same way — server profiles must never be able to erase them. */
  function deckStatsKey(username) {
    return (
      "signalfall_deckstats_v1:" +
      (username ? "u_" + String(username).toLowerCase() : "guest")
    );
  }
  function mergeHistory(primary, secondary) {
    const seen = new Set(),
      out = [];
    for (const h of [...sanitizeHistory(primary), ...sanitizeHistory(secondary)]) {
      const fp = [h.at, h.mode, h.seed ?? "", h.turns, h.result].join("|");
      if (seen.has(fp)) continue;
      seen.add(fp);
      out.push(h);
    }
    return out.sort((a, b) => b.at - a.at).slice(0, 20);
  }
  /* v82: deck performance over recorded history. Groups matches by the
     exact deck list played — named after the starter or saved custom
     deck it matches, else its recorded faction — and splits each deck's
     record by mode and by opposing faction (derived from the opposing
     deck list for local matches, the recorded faction for friend duels,
     SERVER when the opponent's deck was never shared). Counts only:
     the UI decides how much a small sample is allowed to claim. */
  const deckKeyOf = (cards) => (Array.isArray(cards) ? cards : []).slice().sort((a, b) => a - b).join(",");
  function deckNameFor(cards, customDecks, faction) {
    const key = deckKeyOf(cards);
    for (const d of Object.values(root.SF_DECKS || {})) if (deckKeyOf(d.cards) === key) return d.name;
    for (const d of customDecks || []) if (d && deckKeyOf(d.cards) === key) return String(d.name || "Deck").slice(0, 24);
    return faction ? faction + " deck" : "Custom deck";
  }
  function deckPerformance(history, customDecks) {
    const blank = () => ({ w: 0, l: 0, d: 0 });
    const bump = (rec, result) => { if (result === "W") rec.w++; else if (result === "L") rec.l++; else rec.d++; };
    const keyOf = deckKeyOf;
    const named = new Map();
    for (const d of Object.values(root.SF_DECKS || {})) named.set(keyOf(d.cards), d.name);
    for (const d of customDecks || []) if (d && !named.has(keyOf(d.cards))) named.set(keyOf(d.cards), String(d.name || "Deck").slice(0, 24));
    const groups = new Map();
    for (const h of sanitizeHistory(history)) {
      if (!h.myDeck?.length) continue;
      const key = keyOf(h.myDeck);
      if (!groups.has(key))
        groups.set(key, {
          name: named.get(key) || (h.myFaction ? h.myFaction + " deck" : "Custom deck"),
          faction: h.myFaction || null,
          total: blank(),
          modes: {},
          vs: {},
        });
      const g = groups.get(key);
      bump(g.total, h.result);
      const mode = h.mode === "p2p" ? "friend" : h.mode;
      bump((g.modes[mode] ||= blank()), h.result);
      const foeF =
        h.mode === "server" ? "SERVER"
        : h.foeFaction || deckFaction(h.foeDeck) || (h.mode === "p2p" ? "FRIEND" : "UNKNOWN");
      bump((g.vs[foeF] ||= blank()), h.result);
    }
    const games = (r) => r.w + r.l + r.d;
    return [...groups.values()].sort((a, b) => games(b.total) - games(a.total));
  }

  /* ---- persistent deck statistics (v84) ----
     Compact all-time totals, stored apart from the 20-match history so a
     deck's record does not evaporate as its matches age out of the
     window. Totals are bucketed by RULES VERSION: a record earned under
     different rules is a different record and is never merged into the
     current one. Groups are capped; the smallest is evicted first. */
  const DECK_STATS_CAP = 60;
  function recordDeckStat(stats, entry, customDecks) {
    const out = sanitizeDeckStats(stats);
    if (!entry || !Array.isArray(entry.myDeck) || !entry.myDeck.length || !["W", "L", "D"].includes(entry.result)) return out;
    const key = deckKeyOf(entry.myDeck);
    const bump = (rec) => { if (entry.result === "W") rec.w++; else if (entry.result === "L") rec.l++; else rec.d++; };
    const g = (out[key] ||= { name: deckNameFor(entry.myDeck, customDecks, entry.myFaction), faction: entry.myFaction || null, rules: {} });
    const rv = Number.isSafeInteger(entry.start?.rules) && entry.start.rules > 0 ? entry.start.rules : 0;
    const r = (g.rules[rv] ||= { w: 0, l: 0, d: 0, modes: {}, vs: {} });
    bump(r);
    const mode = entry.mode === "p2p" ? "friend" : ["ai", "campaign", "server"].includes(entry.mode) ? entry.mode : "ai";
    bump((r.modes[mode] ||= { w: 0, l: 0, d: 0 }));
    const foeF = entry.mode === "server" ? "SERVER" : entry.foeFaction || deckFaction(entry.foeDeck) || (entry.mode === "p2p" ? "FRIEND" : "UNKNOWN");
    bump((r.vs[foeF] ||= { w: 0, l: 0, d: 0 }));
    const keys = Object.keys(out);
    if (keys.length > DECK_STATS_CAP) {
      const total = (g2) => Object.values(g2.rules).reduce((n, r2) => n + r2.w + r2.l + r2.d, 0);
      keys.sort((a, b) => total(out[a]) - total(out[b]));
      for (const k of keys.slice(0, keys.length - DECK_STATS_CAP)) if (k !== key) delete out[k];
    }
    return out;
  }
  function sanitizeDeckStats(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    const rec = (v) => {
      const o = { w: 0, l: 0, d: 0 };
      if (v && typeof v === "object") for (const k of ["w", "l", "d"]) o[k] = Number.isSafeInteger(v[k]) && v[k] >= 0 && v[k] <= 1e7 ? v[k] : 0;
      return o;
    };
    for (const [key, g] of Object.entries(raw).slice(0, DECK_STATS_CAP * 2)) {
      if (!/^\d+(,\d+)*$/.test(key) || !g || typeof g !== "object" || !g.rules || typeof g.rules !== "object") continue;
      const rules = {};
      for (const [rv, r] of Object.entries(g.rules).slice(0, 12)) {
        if (!/^\d+$/.test(rv) || !r || typeof r !== "object") continue;
        const modes = {}, vs = {};
        if (r.modes && typeof r.modes === "object") for (const [m, v] of Object.entries(r.modes).slice(0, 8)) if (["ai", "campaign", "friend", "server"].includes(m)) modes[m] = rec(v);
        if (r.vs && typeof r.vs === "object") for (const [f, v] of Object.entries(r.vs).slice(0, 10)) if (/^[A-Z ]{2,12}$/.test(f)) vs[f] = rec(v);
        rules[rv] = { ...rec(r), modes, vs };
      }
      if (Object.keys(rules).length)
        out[key] = { name: String(g.name || "Deck").slice(0, 24), faction: typeof g.faction === "string" ? g.faction.slice(0, 12) : null, rules };
    }
    return out;
  }
  function backfillDeckStats(history, customDecks) {
    let stats = {};
    for (const h of sanitizeHistory(history)) stats = recordDeckStat(stats, h, customDecks);
    return stats;
  }
  /* Panel-ready view: one row per deck under the CURRENT rules version,
     with older-rules matches counted separately, never merged. */
  function deckStatsGroups(stats, rulesVersion) {
    const clean = sanitizeDeckStats(stats);
    const rows = [];
    for (const g of Object.values(clean)) {
      const cur = g.rules[rulesVersion] || g.rules[String(rulesVersion)] || null;
      const older = Object.entries(g.rules).filter(([rv]) => Number(rv) !== rulesVersion).reduce((n, [, r]) => n + r.w + r.l + r.d, 0);
      if (!cur && !older) continue;
      rows.push({ name: g.name, faction: g.faction, cur, older });
    }
    const tot = (r) => (r ? r.w + r.l + r.d : 0);
    rows.sort((a, b) => tot(b.cur) - tot(a.cur) || a.name.localeCompare(b.name));
    return rows;
  }
  /* The next achievable unlock (v84): nearest achievement by progress,
     or the nearest faction-mastery Holo (3 wins). Deterministic:
     progress ratio, then fewest remaining, achievements before mastery. */
  function nextUnlock(p) {
    const cands = [];
    for (const a of ACHIEVEMENTS) {
      if (p.achv?.[a.id]) continue;
      const cur = Math.max(0, Math.min(a.goal, a.cur(p) || 0));
      if (cur >= a.goal) continue;
      cands.push({ kind: "achievement", label: a.name, detail: a.desc, cur, goal: a.goal, text: `${a.goal - cur} more \u2014 ${a.desc}` });
    }
    for (const f of ["FIREWALL", "GLITCH", "DEEP", "CHOIR"]) {
      const w = p.mastery?.[f] || 0;
      if (w >= 3) continue;
      const c = cards.find((x) => x.f === f && x.t === "C");
      cands.push({ kind: "mastery", faction: f, cardN: c ? c.n : null, label: f + " mastery", detail: "Win battles with a " + f + " deck", cur: w, goal: 3, text: `${3 - w} more ${f} win${3 - w === 1 ? "" : "s"} \u2014 unlocks Holo ${c ? c.name : "card"}` });
    }
    cands.sort((a, b) => b.cur / b.goal - a.cur / a.goal || (a.goal - a.cur) - (b.goal - b.cur) || (a.kind === b.kind ? 0 : a.kind === "achievement" ? -1 : 1));
    return cands[0] || null;
  }
  function migrate(input) {
    if (!input || typeof input !== "object" || Array.isArray(input))
      throw Error("Invalid save file.");
    const p = fresh();
    for (const k of [
      "credits",
      "shards",
      "packCount",
      "packCountFt",
      "packsOpenedFt",
      "packsSinceLegendaryFt",
      "packCountRw",
      "packsOpenedRw",
      "packsSinceLegendaryRw",
      "packsOpened",
      "packsSinceLegendary",
      "matchesPlayed",
      "wins",
      "losses",
      "draws",
      "campaignClears",
      "plusBest",
      "pvpWins",
      "pvpPlayed",
      "crafts",
      "legendariesPulled",
      "fullArtsPulled",
      "secretsPulled",
      "holosPulled",
    ]) {
      if (
        input[k] !== undefined &&
        (!Number.isSafeInteger(input[k]) ||
          input[k] < 0 ||
          input[k] > 100000000)
      )
        throw Error("Invalid " + k);
      p[k] = input[k] ?? p[k];
    }
    for (const k of [
      "legendaryEver",
      "legendaryEverFt",
      "ftWelcome",
      "legendaryEverRw",
      "rwGiftGranted",
      "boostUsed",
      "welcomeGranted",
      "tutorialDone",
    ])
      if (typeof input[k] === "boolean") p[k] = input[k];
    p.chosenDeck = deckIds.includes(input.chosenDeck) ? input.chosenDeck : "";
    p.grantedDecks = Array.isArray(input.grantedDecks)
      ? [...new Set(input.grantedDecks.filter((d) => deckIds.includes(d)))]
      : [];
    for (const [n, e] of Object.entries(input.collection || {})) {
      if (!(n === "0" || byId[n]) || !e || typeof e !== "object")
        throw Error("Invalid collection.");
      for (const v of ["std", "holo", "fa", "secret"])
        if (
          e[v] !== undefined &&
          (!Number.isSafeInteger(e[v]) || e[v] < 0 || e[v] > 100000)
        )
          throw Error("Invalid card count.");
      p.collection[n] = {
        std: e.std || 0,
        holo: e.holo || 0,
        fa: e.fa || 0,
        secret: e.secret || 0,
      };
    }
    if (root.Breach) p.breach = root.Breach.restore(input.breach);
    const newlyGranted = grantFoils(p,input.collection);
    p.matchHistory = sanitizeHistory(input.matchHistory);
    p.customDecks = (Array.isArray(input.customDecks) ? input.customDecks : [])
      .slice(0, 12)
      .map((d, i) => ({
        id: String(d.id || "deck-" + i)
          .replace(/[^a-zA-Z0-9_-]/g, "")
          .slice(0, 60),
        name: String(d.name || "Deck").slice(0, 24),
        cards: (Array.isArray(d.cards) ? d.cards : [])
          .filter((n) => Number.isInteger(n) && (n === 0 || byId[n]))
          .slice(0, 20),
      }));
    if (
      p.customDecks.some(
        (d) =>
          d.id === input.activeCustomDeckId &&
          !root.SFEngine.validateDeck(d.cards, p.collection).length,
      )
    )
      p.activeCustomDeckId = input.activeCustomDeckId;
    for (const k of ["music", "sfx"])
      if (Number.isFinite(input.settings?.[k]))
        p.settings[k] = Math.max(0, Math.min(100, input.settings[k]));
    for (const k of ["mute", "cine", "animatedArt", "haptics"])
      if (typeof input.settings?.[k] === "boolean")
        p.settings[k] = input.settings[k];
    p.settings.summons = ["full", "quick", "off"].includes(input.settings?.summons)
      ? input.settings.summons : p.settings.cine ? "full" : "off";
    if (input.settings?.speed === 2) p.settings.speed = 2;
    for (const [n, v] of Object.entries(input.prints || {}))
      if (
        ["std", "holo", "fa", "secret", "ruin", "echo", "abyss"].includes(v) &&
        p.collection[n]?.[v] > 0
      )
        p.prints[n] = v;
    // Equip once on legacy saves. Subsequent loads honor the selected print.
    for (const n of newlyGranted) p.prints[n]=root.Breach.edition(n).skin;
    for (const f of disciplines.map(d=>d.faction))
      if (Number.isSafeInteger(input.mastery?.[f]) && input.mastery[f] >= 0)
        p.mastery[f] = Math.min(100000, input.mastery[f]);
    if (input.questDate === today()) {
      p.questDate = input.questDate;
      for (const q of questPool)
        p.quests[q.id] = Math.min(
          q.goal,
          Math.max(
            0,
            Number.isFinite(input.quests?.[q.id]) ? input.quests[q.id] : 0,
          ),
        );
      p.quests.claimed = quests()
        .filter(
          (q) =>
            input.quests?.claimed?.includes(q.id) && p.quests[q.id] >= q.goal,
        )
        .map((q) => q.id);
    }
    const r = input.campaign;
    const plus = r?.plus === true;
    if (
      r &&
      typeof r.id === "string" &&
      Number.isInteger(r.stage) &&
      r.stage >= 0 &&
      r.stage <= (plus ? 999 : 4) &&
      Number.isInteger(r.lives) &&
      r.lives >= 0 &&
      r.lives <= (plus ? 5 : 3)
    ) {
      p.campaign = {
        id: r.id.slice(0, 80),
        seed: r.seed >>> 0,
        stage: r.stage,
        lives: r.lives,
        boons: (r.boons || [])
          .filter((id) => boons.some((b) => b.id === id))
          .slice(0, 3),
        awaitingUpgrade: !!r.awaitingUpgrade,
        wonNodes: (r.wonNodes || []).filter((id) =>
          sectors.some((s) => s.id === id),
        ),
        complete: plus ? false : r.stage >= 4,
        plus,
      };
    }
    p.season=Season.restore(input.season);

    const rawIdn = input.identity && typeof input.identity === "object" ? input.identity : {};
    p.identity = {
      name: String(rawIdn.name || "").replace(/[<>]/g, "").slice(0, 20),
      field: FIELDS.find(c => c.id === rawIdn.field && c.test(p))?.id || "harbor",
      core: CORES.find(c => c.id === rawIdn.core && c.test(p))?.id || "relay",
      avatar: AVATARS.some((a) => a.id === rawIdn.avatar && (![15,38].includes(a.n)||a.test(p))) ? rawIdn.avatar : "aegis",
      frame: FRAMES.some((f) => f.id === rawIdn.frame && (f.id!=="convergence"||f.test(p))) ? rawIdn.frame : "standard",
      title: TITLES.some((t) => t.id === rawIdn.title && (!t.faction||t.test(p))) ? rawIdn.title : "operator",
      favorites: [...new Set((Array.isArray(rawIdn.favorites) ? rawIdn.favorites : []).filter((n) => Number.isInteger(n) && (n === 0 || byId[n]) && count(p, n) > 0))].slice(0, 3),
    };
    const kit=coreKit(p,rawIdn.coreKit);
    if(kit)p.identity.coreKit=kit;
    if (input.achv && typeof input.achv === "object")
      for (const a of ACHIEVEMENTS)
        if (Number.isFinite(input.achv[a.id]) && input.achv[a.id] > 0)
          p.achv[a.id] = input.achv[a.id];
    p.identity.back = BACKS.find(b => !b.pass && b.id===rawIdn.back && b.test(p))?.id || "cyan";
    if (p.season.back && !backOf(p).pass) p.season.back="";
    // Battle snapshots are validated separately; an invalid battle never costs the collection.
    if (input.battle) {
      try {
        validateBattle(input.battle);
        p.battle = clone(input.battle);
        p.battle.log = [];
      } catch {
        p.battle = null;
      }
    }
    // v79: the in-progress match log rides alongside the battle snapshot,
    // so a mid-match reload restores the replay context (seed, start
    // record, actions so far) instead of orphaning the recording.
    if (input.battleLog && typeof input.battleLog === "object" && Array.isArray(input.battleLog.actions)) {
      p.battleLog = {
        seed: Number.isSafeInteger(input.battleLog.seed) ? input.battleLog.seed : null,
        first: input.battleLog.first === 0 || input.battleLog.first === 1 ? input.battleLog.first : null,
        build: input.battleLog.build ? String(input.battleLog.build).slice(0, 32) : null,
        incomplete: input.battleLog.incomplete === true,
        quests: (Array.isArray(input.battleLog.quests) ? input.battleLog.quests : [])
          .filter((q) => typeof q === "string")
          .map((q) => q.slice(0, 40))
          .slice(0, 8),
        actions: sanitizeActions(input.battleLog.actions, ACTIONS_LIMIT),
      };
    }
    // Rebuilt starters include the previous Choir refresh. Earlier claimers are
    // topped up with the new pieces (cards are only ever added).
    if(input.starterRevision!==1)for(const id of p.grantedDecks)supplyStarter(p,id);
    // FIRST TRANSMISSION launch grant: two FT packs the first time any
    // profile loads after release (existing players and new ones alike).
    if (!p.ftWelcome) {
      p.ftWelcome = true;
      p.packCountFt = (p.packCountFt || 0) + 2;
    }
    // THE REWRITTEN surprise-drop gift: one RW pack the first time any
    // profile loads after the drop (Ryan's release call, 2026-11-02).
    if (!p.rwGiftGranted) {
      p.rwGiftGranted = true;
      p.packCountRw = (p.packCountRw || 0) + 1;
    }
    return p;
  }
  function validateBattle(b) {
    if (
      !b ||
      b.rulesVersion !== 2 ||
      !Array.isArray(b.sides) ||
      b.sides.length !== 2 ||
      ![0, 1].includes(b.active) ||
      !["mulligan", "battle", "finished"].includes(b.phase)
    )
      throw Error("Invalid battle.");
    if (
      !Number.isInteger(b.uidSeq) ||
      !Number.isInteger(b.seed) ||
      !Array.isArray(b.mulligans) ||
      b.mulligans.length !== 2
    )
      throw Error("Invalid battle counters.");
    const ids = new Set();
    for (const s of b.sides) {
      for (const key of ["core", "signal", "bw", "turn"])
        if (!Number.isFinite(s[key]) || Math.abs(s[key]) > 100000)
          throw Error("Invalid resources.");
      for (const key of ["pile", "hand"])
        if (
          !Array.isArray(s[key]) ||
          s[key].length > 100 ||
          s[key].some((n) => !Number.isInteger(n) || !(n === 0 || byId[n]))
        )
          throw Error("Invalid cards.");
      if (
        !Array.isArray(s.field) ||
        s.field.length > 3 ||
        !Array.isArray(s.grave) ||
        s.grave.length > 100 ||
        !s.flags ||
        !s.relics
      )
        throw Error("Invalid field.");
      for (const c of [...s.field, ...s.grave]) {
        if (
          !Number.isInteger(c.uid) ||
          ids.has(c.uid) ||
          !(c.n === 0 || byId[c.n]?.t === "C")
        )
          throw Error("Invalid creature.");
        ids.add(c.uid);
        for (const k of [
          "hp",
          "maxhp",
          "shield",
          "corr",
          "depth",
          "buffNext",
          "debuff",
          "tbuff",
        ])
          if (!Number.isFinite(c[k]) || Math.abs(c[k]) > 100000)
            throw Error("Invalid creature stats.");
      }
      s.name = String(s.name).replace(/[<>]/g, "").slice(0, 40);
      for (const [fx, d] of Object.entries(s.relics)) {
        if (!byId[d?.n] || byId[d.n].fx !== fx || byId[d.n].t !== "R")
          throw Error("Invalid relic.");
        s.relics[fx] = clone(byId[d.n]);
      }
    }
    return true;
  }
  function deckFaction(deck) {
    const totals = {};
    for (const n of deck || []) {
      const c = n === 0 ? root.SF_SECRET : byId[n];
      if (c?.t === "C") totals[c.f] = (totals[c.f] || 0) + 1;
    }
    return (
      Object.entries(totals).sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      )[0]?.[0] || null
    );
  }

  /* ================= PLAYER IDENTITY (v42) ================= */
  const N = (art) => (art === "the-eleventh-day" ? 0 : cards.find((c) => c.art === art)?.n);
  function distinctOwned(p) {
    return catalog.filter(c => count(p,c.n)>0).length;
  }
  function legendaryDistinct(p) {
    return Object.keys(p.collection || {}).filter((n) => n !== "0" && byId[n]?.r === "L" && count(p, n) > 0).length;
  }
  function masteryMax(p) {
    return Math.max(0, ...Object.values(p.mastery || {}));
  }
  // Permanent milestones count existing saves. No inventory is spent to equip a Core.
  const FIELDS = [
    ["harbor", "Relay Harbor", "Standard issue", 0, () => 0],
    ["citadel", "Eclipse Citadel", "Win 5 battles", 5, p => p.wins],
    ["network", "The Black Network", "Play a match", 1, p => p.matchesPlayed],
    ["frozen", "Frozen Protocol", "Open 3 packs", 3, p => p.packsOpened + p.packsOpenedFt + p.packsOpenedRw],
    ["celestial", "Celestial Firewall", "Win 3 battles", 3, p => p.wins],
    ["drowned", "The Drowned Grid", "Play 10 matches", 10, p => p.matchesPlayed],
    ["singularity", "Singularity", "Clear Network Recovery", 1, p => p.campaignClears],
    ["hollow", "Solar Grave", "Claim Free tier 10 in The Hollow Sun", 1, p => +Season.owns(p.season,"field","hollow")],
  ].map(([id, name, rule, goal, cur]) => ({id, name, rule, goal, cur, test: p => cur(p) >= goal}));
  // Exclusive stages have no inventory entry. A mode can override the
  // equipped board for a battle without changing the player's home board.
  const MODE_FIELDS = [
    {id:"riftgate",name:"Rift Crucible",mode:"breach",label:"Breach"},
    {id:"grove",name:"Root of Memory",mode:"campaign",label:"Network Recovery"},
    {id:"athenaeum",name:"Astral Vault",mode:"draft",label:"Relic Draft"}
  ];
  function matchField(mode,campaignNode,home){
    const stage=MODE_FIELDS.find(f=>f.mode===(mode==="career"&&campaignNode?"campaign":mode));
    return stage?.id || FIELDS.find(f=>f.id===home)?.id || FIELDS[0].id
  }
  const CORES = [
    ["relay", "Relay", "Standard issue", 0, () => 0],
    ["ember", "Ember", "Win a battle", 1, p => p.wins],
    ["aurora", "Aurora", "Open 5 packs", 5, p => p.packsOpened + p.packsOpenedFt + p.packsOpenedRw],
    ["rift", "Rift", "Play 10 matches", 10, p => p.matchesPlayed],
    ["lotus", "Lotus", "Clear Network Recovery", 1, p => p.campaignClears],
    ["corona", "Corona", "Win 25 battles", 25, p => p.wins],
    ["ruin", "Ruin", "Defeat Griever in BREACH", 1, p => +!!p.breach?.cores?.includes("ruin")],
    ["echo", "Echo", "Defeat Sable in BREACH", 1, p => +!!p.breach?.cores?.includes("echo")],
    ["abyss", "Abyss", "Defeat the Drowned Root in BREACH", 1, p => +!!p.breach?.cores?.includes("abyss")],
    ["penumbra", "Penumbra", "Claim Premium tier 8 in The Hollow Sun", 1, p => +Season.owns(p.season,"core","penumbra")],
  ].map(([id, name, rule, goal, cur]) => ({id, name, rule, goal, cur, test: p => cur(p) >= goal}));
  // Parts inherit the original finish's unlock. Two free sets make mixing
  // possible before a pilot has earned their first match reward.
  const coreSlots = ["crystal","energy","housing","particles","shatter","sound"];
  const coreSets = [
    ["relay", "Shard","Cyan","Relay","Sparks","Lightning","Pulse"],
    ["ion", "Pillar","Frost","Gimbal","Orbit","Supernova","Glass"],
    ["nova", "Star","Ultraviolet","Turbine","Stardust","Implosion","Gravity"],
    ["ember", "Fang","Ember","Phoenix","Cinders","Wildfire","Inferno"],
    ["aurora", "Helix","Jade","Seraph","Fireflies","Aurora","Chorus"],
    ["rift", "Obelisk","Iris","Bastion","Rifts","Rupture","Distort"],
    ["lotus", "Bud","Rose","Lotus","Petals","Bloom","Chime"],
    ["corona", "Sol","Solar","Crown","Sun rays","Sunburst","Anthem"],
    ["ruin", "Cleaver","Ruin","Griever","Shrapnel","Hammerfall","Aftershock"],
    ["echo", "Cipher","Echo","Sable","Glyphs","Erasure","Rewind"],
    ["abyss", "Pearl","Abyss","Root","Bubbles","Undertow","Sonar"],
    ["penumbra", "Halo","Sunset","Solstice","Orbitals","Totality","Vesper"]
  ].map(([id,...names])=>({id,names,unlock:CORES.find(c=>c.id===id)}));
  const corePreset = id => Object.fromEntries(coreSlots.map(k=>[k,id]));
  function coreKit(p,raw,strict=false){
    if(!raw||typeof raw!=="object"){
      if(strict)throw Error("Choose a Core design.");
      return null;
    }
    const kit={};
    for(const key of coreSlots){
      const set=coreSets.find(s=>s.id===raw[key]);
      if(!set||set.unlock&&!set.unlock.test(p)){
        if(strict)throw Error(set?"Locked · "+set.unlock.rule:"Unknown Core component.");
        return null;
      }
      kit[key]=set.id;
    }
    if(["silver","copper","obsidian"].includes(raw.alloy))kit.alloy=raw.alloy;
    return kit;
  }
  const AVATARS = [
    { id: "aegis", name: "AEGIS PRIME", n: N("aegis-prime"), art: "aegis-prime", anim: false, rule: "Standard issue", test: () => true },
    { id: "gatekeeper", name: "GATEKEEPER", n: N("gatekeeper"), art: "gatekeeper", anim: false, rule: "Standard issue", test: () => true },
    { id: "seraph", name: "SERAPH DRONE", n: N("seraph-drone"), art: "seraph-drone", anim: false, rule: "Standard issue", test: () => true },
    { id: "sentipup", name: "SENTIPUP", n: N("sentipup"), art: "sentipup", anim: false, rule: "Standard issue", test: () => true },
    { id: "primwall", name: "PRIMWALL", n: N("primwall"), art: "primwall", anim: false, rule: "Pull PRIMWALL", test: (p) => count(p, N("primwall")) > 0 },
    { id: "moth", name: "MOTH.EXE", n: N("moth-exe"), art: "moth-exe", anim: false, rule: "Pull MOTH.EXE", test: (p) => count(p, N("moth-exe")) > 0 },
    { id: "root", name: "THE DROWNED ROOT", n: N("the-drowned-root"), art: "the-drowned-root", anim: false, rule: "Pull THE DROWNED ROOT", test: (p) => count(p, N("the-drowned-root")) > 0 },
    { id: "echoes", name: "MOTHER OF ECHOES", n: N("mother-of-echoes"), art: "mother-of-echoes", anim: false, rule: "Pull MOTHER OF ECHOES", test: (p) => count(p, N("mother-of-echoes")) > 0 },
    { id: "nullharvest", name: "NULLHARVEST", n: N("nullharvest"), art: "nullharvest", anim: false, rule: "Pull NULLHARVEST", test: (p) => count(p, N("nullharvest")) > 0 },
    { id: "saint", name: "SAINT OF SMALL HOURS", n: 121, art: "saint-of-small-hours", anim: false, rule: "Pull the Secret Rare SAINT", test: (p) => count(p, 121) > 0 },
    { id: "seraph-secret", name: "THE ELEVENTH DAY \u2605", n: 0, art: "the-eleventh-day", loopArt: "the-eleventh-day", anim: false, rule: "Pull the Secret Rare", test: (p) => (p.collection[0]?.secret || 0) > 0 },
    { id: "heliodor", name: "HELIODOR", n: 15, art: "heliodor", anim: false, rule: "The Hollow Sun · Premium tier 1", test: p => Season.owns(p.season,"avatar","heliodor") },
    { id: "requiem", name: "REQUIEM PRIME", n: 38, art: "requiem-prime", anim: false, rule: "The Hollow Sun · Free tier 4", test: p => Season.owns(p.season,"avatar","requiem") },
    { id: "aegis-anim", name: "AEGIS PRIME \u00b7 LIVING", n: N("aegis-prime"), art: "aegis-prime", anim: true, rule: "Win 25 battles", test: (p) => p.wins >= 25 },
    { id: "moth-anim", name: "MOTH.EXE \u00b7 LIVING", n: N("moth-exe"), art: "moth-exe", anim: true, rule: "Win 10 battles piloting Glitch", test: (p) => (p.mastery.GLITCH || 0) >= 10 },
    { id: "root-anim", name: "DROWNED ROOT \u00b7 LIVING", n: N("the-drowned-root"), art: "the-drowned-root", anim: true, rule: "Reach Recovery+ Depth 8", test: (p) => (p.plusBest || 0) >= 8 },
    { id: "echoes-anim", name: "MOTHER OF ECHOES \u00b7 LIVING", n: N("mother-of-echoes"), art: "mother-of-echoes", anim: true, rule: "Complete a Network Recovery", test: (p) => (p.campaignClears || 0) >= 1 },
    { id: "saint-anim", name: "SAINT \u00b7 LIVING", n: 121, art: "saint-of-small-hours", anim: true, rule: "Own both Secret Rares", test: (p) => count(p, 121) > 0 && (p.collection[0]?.secret || 0) > 0 },
    { id: "seraph-anim", name: "THE ELEVENTH DAY \u2605 LIVING", n: 0, art: "the-eleventh-day", loopArt: "the-eleventh-day", anim: true, rule: "Win 10 friend matches", test: (p) => (p.pvpWins || 0) >= 10 },
  ];
  const disciplines = [
    ["FIREWALL",13,"#5be8ff","AEGIS WARDEN"], ["GLITCH",37,"#ff70cb","VOID WEAVER"],
    ["DEEP",61,"#52f8cc","TIDE CALLER"], ["CHOIR",85,"#ffd47d","FIRST VOICE"],
    ["SYSTEM",100,"#b4deff","ARCHITECT"], ["REWRITTEN",135,"#bc99ff","REVISIONIST"]
  ].map(([faction,art,tint,name])=>({faction,art,tint,name,id:"ace-"+faction.toLowerCase()}));
  const FRAMES = [
    { id: "standard", name: "STANDARD ISSUE", anim: false, rule: "Standard issue", test: () => true },
    {id:"convergence",name:"CONVERGENCE",anim:true,rule:"Reach 10 mastery wins in four factions",test:p=>disciplines.filter(d=>p.mastery?.[d.faction]>=10).length>=4},
    { id: "bronze", name: "BRONZE CIRCUIT", anim: false, rule: "Win 10 battles", test: (p) => p.wins >= 10 },
    { id: "silver", name: "SILVER CIRCUIT", anim: false, rule: "Win 25 battles", test: (p) => p.wins >= 25 },
    { id: "gold", name: "GOLD CIRCUIT", anim: false, rule: "Win 50 battles", test: (p) => p.wins >= 50 },
    { id: "choir", name: "GILDED HALO", anim: false, rule: "Win 10 battles piloting Choir", test: (p) => (p.mastery.CHOIR || 0) >= 10 },
    { id: "glitch", name: "STATIC CORRUPTION", anim: false, rule: "Win 10 battles piloting Glitch", test: (p) => (p.mastery.GLITCH || 0) >= 10 },
    { id: "deep", name: "ABYSSAL RING", anim: false, rule: "Reach Recovery+ Depth 8", test: (p) => (p.plusBest || 0) >= 8 },
    { id: "prismatic", name: "PRISMATIC", anim: false, rule: "Pull a Secret Rare", test: (p) => (p.secretsPulled || 0) >= 1 },
    { id: "rootframe", name: "ROOTBOUND", anim: true, rule: "Complete 3 Network Recoveries", test: (p) => (p.campaignClears || 0) >= 3 },
    { id: "godframe", name: "GODFRAME", anim: true, rule: "Open a GOD PACK", test: (p) => (p.godPacks || 0) >= 1 },
  ];
  const TITLES = [
    { id: "operator", name: "OPERATOR", rule: "Standard issue", test: () => true },
    { id: "first-contact", name: "FIRST CONTACT", rule: "Finish the Training Academy path", test: (p) => !!p.tutorialDone },
    { id: "pack-rat", name: "PACK RAT", rule: "Open 25 packs", test: (p) => (p.packsOpened || 0) >= 25 },
    { id: "legend-keeper", name: "LEGEND KEEPER", rule: "Own 6 different Legendaries", test: (p) => legendaryDistinct(p) >= 6 },
    { id: "full-artist", name: "FULL ARTIST", rule: "Pull 3 Full Art cards", test: (p) => (p.fullArtsPulled || 0) >= 3 },
    { id: "rootbreaker", name: "ROOTBREAKER", rule: "Complete a Network Recovery", test: (p) => (p.campaignClears || 0) >= 1 },
    { id: "deep-delver", name: "DEEP DELVER", rule: "Reach Recovery+ Depth 12", test: (p) => (p.plusBest || 0) >= 12 },
    { id: "duelist", name: "DUELIST", rule: "Win 5 friend matches", test: (p) => (p.pvpWins || 0) >= 5 },
    { id: "grand-duelist", name: "GRAND DUELIST", rule: "Win 25 friend matches", test: (p) => (p.pvpWins || 0) >= 25 },
    { id: "god-roller", name: "GOD ROLLER", rule: "Open a GOD PACK", test: (p) => (p.godPacks || 0) >= 1 },
    { id: "master-crafter", name: "MASTER CRAFTER", rule: "Craft 10 cards", test: (p) => (p.crafts || 0) >= 10 },
    { id: "completionist", name: "COMPLETIONIST", rule: "Own 100 different cards", test: (p) => distinctOwned(p) >= 100 },
    ...disciplines.map(({faction,name,id,tint,art})=>({
      id,name,tint,art,faction,rule:"Win 10 battles piloting "+faction,
      test:p=>(p.mastery?.[faction]||0)>=10
    })),
    { id: "signal-saint", name: "SIGNAL SAINT", rule: "Win 100 battles", test: (p) => p.wins >= 100 },
  ];
  const ACHIEVEMENTS = [
    { id: "first-victory", cat: "BATTLE", name: "FIRST BLOOD", desc: "Win a battle.", pts: 10, goal: 1, cur: (p) => p.wins },
    { id: "wins-25", cat: "BATTLE", name: "VETERAN OPERATOR", desc: "Win 25 battles.", pts: 20, goal: 25, cur: (p) => p.wins },
    { id: "wins-100", cat: "BATTLE", name: "CENTURION", desc: "Win 100 battles.", pts: 50, goal: 100, cur: (p) => p.wins },
    { id: "matches-100", cat: "BATTLE", name: "GRIZZLED", desc: "Play 100 matches.", pts: 20, goal: 100, cur: (p) => p.matchesPlayed },
    { id: "pvp-first", cat: "DUELS", name: "FIRST DUEL", desc: "Win a friend match.", pts: 20, goal: 1, cur: (p) => p.pvpWins || 0 },
    { id: "pvp-10", cat: "DUELS", name: "DUELIST", desc: "Win 10 friend matches.", pts: 30, goal: 10, cur: (p) => p.pvpWins || 0 },
    { id: "pvp-25", cat: "DUELS", name: "GRAND DUELIST", desc: "Win 25 friend matches.", pts: 50, goal: 25, cur: (p) => p.pvpWins || 0 },
    { id: "distinct-30", cat: "COLLECTION", name: "CURATOR", desc: "Own 30 different cards.", pts: 10, goal: 30, cur: distinctOwned },
    { id: "distinct-60", cat: "COLLECTION", name: "ARCHIVIST", desc: "Own 60 different cards.", pts: 20, goal: 60, cur: distinctOwned },
    { id: "distinct-100", cat: "COLLECTION", name: "VAULT KEEPER", desc: "Own 100 different cards.", pts: 30, goal: 100, cur: distinctOwned },
    { id: "distinct-120", cat: "COLLECTION", name: "LIVING INDEX", desc: "Own 120 different cards.", pts: 50, goal: 120, cur: distinctOwned },
    { id: "legend-1", cat: "COLLECTION", name: "LEGEND FOUND", desc: "Own a Legendary.", pts: 10, goal: 1, cur: legendaryDistinct },
    { id: "legend-6", cat: "COLLECTION", name: "PANTHEON", desc: "Own 6 different Legendaries.", pts: 30, goal: 6, cur: legendaryDistinct },
    { id: "legend-12", cat: "COLLECTION", name: "FULL PANTHEON", desc: "Own all 12 Legendaries.", pts: 50, goal: 12, cur: legendaryDistinct },
    { id: "fa-first", cat: "COLLECTION", name: "FULL ARTIST", desc: "Pull a Full Art card.", pts: 20, goal: 1, cur: (p) => p.fullArtsPulled || 0 },
    { id: "secret-first", cat: "COLLECTION", name: "SECRET KEEPER", desc: "Pull a Secret Rare.", pts: 50, goal: 1, cur: (p) => p.secretsPulled || 0 },
    { id: "holo-10", cat: "COLLECTION", name: "FOIL HOUND", desc: "Pull 10 Holo cards.", pts: 20, goal: 10, cur: (p) => p.holosPulled || 0 },
    { id: "packs-10", cat: "PACKS", name: "REGULAR", desc: "Open 10 packs.", pts: 10, goal: 10, cur: (p) => p.packsOpened },
    { id: "packs-50", cat: "PACKS", name: "PACK FIEND", desc: "Open 50 packs.", pts: 30, goal: 50, cur: (p) => p.packsOpened },
    { id: "godpack", cat: "PACKS", name: "TOUCHED BY THE MACHINE", desc: "Open a GOD PACK.", pts: 50, goal: 1, cur: (p) => p.godPacks || 0 },
    { id: "campaign-1", cat: "STORY", name: "ROOTBREAKER", desc: "Complete a Network Recovery.", pts: 30, goal: 1, cur: (p) => p.campaignClears || 0 },
    { id: "campaign-3", cat: "STORY", name: "RECOVERY SPECIALIST", desc: "Complete 3 Network Recoveries.", pts: 50, goal: 3, cur: (p) => p.campaignClears || 0 },
    { id: "plus-8", cat: "STORY", name: "DEEP DELVER", desc: "Reach Recovery+ Depth 8.", pts: 30, goal: 8, cur: (p) => p.plusBest || 0 },
    { id: "plus-16", cat: "STORY", name: "ABYSS WALKER", desc: "Reach Recovery+ Depth 16.", pts: 50, goal: 16, cur: (p) => p.plusBest || 0 },
    { id: "craft-5", cat: "FEATS", name: "FABRICATOR", desc: "Craft 5 cards.", pts: 20, goal: 5, cur: (p) => p.crafts || 0 },
    { id: "mastery-3", cat: "FEATS", name: "FACTION LOYALIST", desc: "Reach 3 wins piloting one faction.", pts: 10, goal: 3, cur: masteryMax },
    { id: "mastery-all", cat: "FEATS", name: "FOURFOLD PATH", desc: "Reach 3 wins piloting every faction.", pts: 40, goal: 3, cur: (p) => Math.min(...["FIREWALL", "GLITCH", "DEEP", "CHOIR"].map((f) => p.mastery?.[f] || 0)) },
    { id: "tutorial", cat: "FEATS", name: "TRAINED", desc: "Finish the Training Academy path.", pts: 10, goal: 1, cur: (p) => (p.tutorialDone ? 1 : 0) },
  ];
  // Award the finish permanently, even if a card is subsequently traded away.
  for (const faction of ["FIREWALL", "GLITCH", "DEEP", "CHOIR"]) {
    ACHIEVEMENTS.push({ id: "pilot-"+faction, cat: "BATTLE", name: faction+" ACE",
      desc: "Win 10 battles with a "+faction+" deck.", pts: 25, goal: 10, cur: p => p.mastery?.[faction] || 0 });
  }
  ACHIEVEMENTS.push(
    { id: "wins-12", cat: "BATTLE", name: "BREACH THE LINE", desc: "Win 12 battles.", pts: 15, goal: 12, cur: p => p.wins },
    { id: "wins-50", cat: "BATTLE", name: "RED HORIZON", desc: "Win 50 battles.", pts: 35, goal: 50, cur: p => p.wins },
    { id: "craft-10", cat: "FEATS", name: "CLOCKMAKER", desc: "Craft 10 cards.", pts: 30, goal: 10, cur: p => p.crafts || 0 },
    { id: "packs-25", cat: "PACKS", name: "RELIC HUNTER", desc: "Open 25 packs.", pts: 20, goal: 25, cur: p => p.packsOpened }
  );
  const BACKS = [
    ["cyan", "Cyan Shard", "#55edff"],
    ["ruin", "Ruin", "#ff622f", "wins-12"],
    ["void", "Void Requiem", "#bb78ff", "pilot-DEEP"],
    ["eclipse", "Eclipse", "#ffcc6b", "campaign-3"],
    ["sakura", "Sakura Lantern", "#ff869e", "mastery-all"],
    ["frost", "Frostfall", "#b6e2ff", "distinct-60"],
    ["venom", "Venom Circuit", "#99ff39", "pilot-GLITCH"],
    ["solar", "Solar Crown", "#ffbd54", "pilot-FIREWALL"],
    ["abyss", "Abyss", "#3eeed8", "plus-8"],
    ["tempest", "Tempest", "#ffe3a1", "wins-25"],
    ["monarch", "Monarch", "#89aeff", "pvp-10"],
    ["ossuary", "Ossuary", "#cdffe5", "pilot-CHOIR"],
    ["verdant", "Verdant Ruin", "#62ff92", "campaign-1"],
    ["dune", "Dune", "#ffa853", "packs-25"],
    ["neon", "Neon Grid", "#ff56cd", "holo-10"],
    ["starforge", "Starforge", "#b8baff", "legend-6"],
    ["blood", "Blood Moon", "#ff5446", "wins-50"],
    ["chrono", "Chrono Gear", "#ffb04d", "craft-10"],
    ["aurora", "Aurora Veil", "#9effef", "distinct-100"],
    ["sunfall", "Sunfall", "#ffd475", "packs-10", "Free tier 1"],
    ["umbra", "Umbra", "#bd94ff", "craft-5", "Premium tier 5"]
  ].map(([id,name,tint,key,pass]) => {
    const achievement=ACHIEVEMENTS.find(a => a.id===key);
    if(key && !achievement)throw Error("Missing back achievement: "+key);
    if(achievement)achievement.reward=name;
    const test=p => (!pass || Season.owns(p.season,"back",id)) &&
      (!achievement || !!p.achv?.[key] || achievement.cur(p)>=achievement.goal);
    return {id,name,tint,pass,achievement,test,rule:achievement?.desc};
  });
  function backOf(p) {
    const key=p.season?.back || p.identity?.back;
    return BACKS.find(b => b.id===key && b.test(p)) || BACKS[0];
  }
  function evaluate(p) {
    p.achv = p.achv && typeof p.achv === "object" ? p.achv : {};
    const got = [];
    for (const a of ACHIEVEMENTS) {
      if (!p.achv[a.id] && a.cur(p) >= a.goal) {
        p.achv[a.id] = Date.now();
        got.push(a);
      }
    }
    return got;
  }
  function achPoints(p) {
    return ACHIEVEMENTS.reduce((s, a) => s + (p.achv?.[a.id] ? a.pts : 0), 0);
  }
  function setIdentity(p, patch = {}) {
    p.identity = p.identity && typeof p.identity === "object" ? p.identity : { name: "", avatar: "aegis", frame: "standard", title: "operator", core: "relay", field: "harbor", favorites: [] };
    const kit="coreKit" in patch ? coreKit(p,patch.coreKit,true) : null;
    if ("name" in patch) {
      const nm = String(patch.name || "").replace(/[<>]/g, "").trim().slice(0, 20);
      if (!nm) throw Error("Enter a username.");
      p.identity.name = nm;
    }
    for (const [key, catalog] of [["field", FIELDS], ["core", CORES], ["avatar", AVATARS], ["frame", FRAMES], ["title", TITLES]]) {
      if (key in patch) {
        const def = catalog.find((x) => x.id === patch[key]);
        if (!def) throw Error("Unknown cosmetic.");
        if (!def.test(p)) throw Error("That is still locked: " + def.rule);
        p.identity[key] = def.id;
      }
    }
    if ("back" in patch) {
      const back=BACKS.find(b => b.id===patch.back);
      if (!back) throw Error("Unknown card back.");
      if (!back.test(p)) throw Error("Locked card back. "+back.rule);
      if (back.pass) p.season.back=back.id;
      else { p.identity.back=back.id; p.season.back=""; }
    }
    if(kit)p.identity.coreKit=kit;
    else if("core" in patch)delete p.identity.coreKit;
    if ("favorites" in patch) {
      const favs = patch.favorites;
      if (!Array.isArray(favs) || favs.length > 3) throw Error("Showcase holds at most 3 cards.");
      if (new Set(favs).size !== favs.length) throw Error("Duplicate showcase card.");
      for (const n of favs)
        if (!Number.isInteger(n) || !(n === 0 || byId[n]) || count(p, n) < 1)
          throw Error("You can only showcase cards you own.");
      p.identity.favorites = favs.slice();
    }
    return p.identity;
  }

  const api = {
    deckFaction,
    fresh,
    migrate,
    count,
    grant,
    grantFoils,
    starter,
    choose,
    quests,
    rollover,
    progress,
    craft,
    buy,
    validatePulls,
    open,
    result,
    newRun,
    newPlusRun,
    stackedRule,
    routes,
    upgrade,
    sectors,
    boons,
    validateBattle,
    sanitizeHistory,replay,
    sanitizeHistoryEntry,
    sanitizeActions,
    historyKey,
    deckStatsKey,
    mergeHistory,
    ACTIONS_LIMIT,
    deckKeyOf,
    deckNameFor,
    recordDeckStat,
    backfillDeckStats,
    sanitizeDeckStats,
    deckStatsGroups,
    nextUnlock,
    deckPerformance,
    FIELDS, MODE_FIELDS, matchField,
    CORES, coreSets, coreSlots, corePreset, coreKit,
    AVATARS,
    FRAMES,
    TITLES,
    BACKS, backOf, ACHIEVEMENTS,
    evaluate,
    achPoints,
    catalog,distinctOwned,
    legendaryDistinct,
    setIdentity,
  };
  root.SFProfile = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);

/* SIGNALFALL shared deterministic rules engine. No DOM, timers, network or storage.
 * Browser, server and simulator all load this module. Saves carry RULES_VERSION. */
(function (root) {
  "use strict";
  const RULES_VERSION = 2;
  const COPY_LIMIT = 2;
  const LEGENDARY_LIMIT = 2;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const all = root.SF_CARDS,
    CARD = Object.fromEntries(all.map((c) => [c.n, c]));
  const SF_SECRET = root.SF_SECRET;
  function validateDeck(cards, collection, opts = {}) {
    const errors = [];
    if (!Array.isArray(cards) || cards.length !== 20)
      return ["A deck must contain exactly 20 cards."];
    const counts = {};
    let legendaries = 0;
    for (const n of cards) {
      if (!Number.isInteger(n) || !(n === 0 || CARD[n])) {
        errors.push("Unknown card.");
        continue;
      }
      // v121: the Secret Rare (n0) is a standalone card — it counts as
      // itself (its own 2-copy pool, and toward the Legendary cap), no
      // longer as SERAPH DRONE (n73).
      const key = n;
      const kdef = n === 0 ? SF_SECRET : CARD[n];
      counts[key] = (counts[key] || 0) + 1;
      if (counts[key] > COPY_LIMIT)
        errors.push(
          "At most 2 copies of " + kdef.name + " across all prints.",
        );
      if (kdef.r === "L") legendaries++;
    }
    if (legendaries > LEGENDARY_LIMIT && !opts.legacy)
      errors.push(
        "At most " + LEGENDARY_LIMIT + " Legendary cards per deck — this deck has " + legendaries + ".",
      );
    if (collection)
      for (const n of new Set(cards)) {
        const e = collection[n] || {},
          have = ["std", "holo", "fa", "secret", "ruin", "echo", "abyss"].reduce(
            (v, k) => v + (e[k] || 0),
            0,
          );
        if (cards.filter((x) => x === n).length > have)
          errors.push(
            "You do not own enough copies of " +
              (n === 0 ? SF_SECRET : CARD[n]).name +
              ".",
          );
      }
    return [...new Set(errors)];
  }
  // Only local Eclipse tables enable the additional action.
  const fractureKinds = {mend:[96,116,115,95],surge:[120,24,118,47],revive:[23,48,71,119],ward:[22,70,94,117,129],scan:[46,72,139,151]};
  const fractureText = {
    mend: "Restore up to 8 Core HP.",
    surge: "Gain 3 Bandwidth this turn and 2 Signal.",
    revive: "Revive your last fallen creature at full health. It rests this turn.",
    ward: "Cleanse Corruption and give all your creatures 25 Shield.",
    scan: "Draw up to 2 cards and gain 1 Signal.",
  };
  function fractureKind(n) {
    return Object.keys(fractureKinds).find(k => fractureKinds[k].includes(n));
  }
  function create(options = {}) {
    let events = [],
      pendingAlly = null;
    let B = options.state
      ? clone(options.state)
      : {
          rulesVersion: RULES_VERSION,
          seed: options.seed >>> 0 || 123456789,
          uidSeq: 1,
          sides: [],
          log: [],
          active: options.first === 1 ? 1 : 0,
          phase: "mulligan",
          fractureEnabled: !!options.fractureEnabled,
          mulligans: [false, false],
          over: false,
          winner: null,
          actionCount: 0,
          roundLimit: 40,
          mode: options.mode || "practice",
          modifier: options.modifier || null,
          modifier2: options.modifier2 || null,
          plusCycle: options.plusCycle || 0,
          trialDeck: options.trialDeck || null,
          aiDeckId: options.aiDeckId || "bulwark",
          playerCards: options.decks?.[0]?.slice() || [],
          campaignNode: options.campaignNode || null,
          runId: options.runId || null,
          fairness: !!options.aiDeckId && !options.tutorial,
          fairnessApplied: false,
          tutorial: !!options.tutorial,
          aiPilot: options.aiPilot || "NETWORK PILOT",
        };
    if (B.rulesVersion !== RULES_VERSION)
      throw new Error(
        "This battle uses an older rules version. Your collection is safe; start a new battle.",
      );
    if (!Array.isArray(B.stats) || B.stats.length !== 2)
      B.stats = [
        { dmg: 0, core: 0, heal: 0, absorbed: 0 },
        { dmg: 0, core: 0, heal: 0, absorbed: 0 },
      ];
    const statIdxOf = (inst) =>
      inst ? B.sides.findIndex((sd) => sd.field.includes(inst)) : -1;
    const addStat = (idx, k, v) => {
      if (idx >= 0 && v > 0) B.stats[idx][k] += v;
    };
    let uidSeq = B.uidSeq;
    const rnd = (n) => {
      let x = B.seed;
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      B.seed = x >>> 0;
      return Math.floor((B.seed / 4294967296) * n);
    };
    const pick = (a) => a[rnd(a.length)];
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = rnd(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const defOf = (inst) => (inst.n === 0 ? SF_SECRET : CARD[inst.n]);
    function mkInst(n) {
      const d = n === 0 ? SF_SECRET : CARD[n];
      return {
        uid: uidSeq++,
        n,
        hp: d.hp,
        maxhp: d.hp,
        shield: 0,
        corr: 0,
        depth: 0,
        sick: true,
        quar: false,
        usedOc: false,
        buffNext: 0,
        debuff: 0,
        amp: false,
        tbuff: 0,
        pbuff: 0,
        errata: 0,
        attacked: false,
      };
    }
    function mkSide(name, deckCards, isAI) {
      return {
        name,
        isAI,
        core: 30,
        signal: 0,
        bw: 0,
        turn: 0,
        pile: shuffle(deckCards.slice()),
        hand: [],
        field: [],
        grave: [],
        relics: {},
        flags: {
          backupUsed: false,
          lastBackupUsed: false,
          badbackupUsed: false,
          batteryTurns: 0,
          sgUsed: false,
          ledgerTurn: -1,
        },
      };
    }
    function blog(msg) {
      B.log.push(msg);
      if (B.log.length > 100) B.log.shift();
    }
    function sfx(name) {
      events.push({ type: "sound", name });
    }
    function renderBattle() {}
    function questProgress(id, by) {
      events.push({ type: "quest", actor: 0, id, by });
    }
    const foeOf = (side) => B.sides[1 - B.sides.indexOf(side)];
    function hasRelic(side, fx) {
      return !!side.relics[fx];
    }
    function effCreatureCost(side, def) {
      let c = def.cost;
      if (hasRelic(side, "goldenKernel")) c = Math.max(1, c - 1);
      return c;
    }
    function drawCards(side, k) {
      for (let i = 0; i < k; i++) {
        if (side.pile.length) side.hand.push(side.pile.pop());
        else {
          side.fatigue = (side.fatigue || 0) + 1;
          side.core -= side.fatigue;
          blog(`${side.name} takes ${side.fatigue} fatigue damage.`);
        }
      }
    }
    // FALSIFIED RECORD (v121): THE ELEVENTH DAY rewrites a lethal result
    // once per copy. lastStriker is the creature whose attack resolution is
    // in flight (set in perform, cleared per dispatch) — the record erases
    // it. Closure state only; never serialized.
    let lastStriker = null;
    // Each blow of an attack, in order, so the board can show two strikes as two.
    let strikeLog = null;
    function falseRecordSave(side) {
      const ed = side.field.find(
        (c) => defOf(c).fx === "falseRecord" && !c.falseUsed,
      );
      if (!ed) return;
      ed.falseUsed = true;
      side.core = 1;
      blog(
        `📕 <b>THE ELEVENTH DAY</b> falsifies the record — ${side.name}'s Core survives at 1 HP.`,
      );
      sfx("overclock");
      if (
        lastStriker &&
        lastStriker.hp > 0 &&
        foeOf(side).field.includes(lastStriker)
      ) {
        const st = lastStriker;
        blog(
          `📕 The falsified record strikes back — <b>${defOf(st).name}</b> is erased.`,
        );
        st.hp = 0;
        checkKO(st, null);
      }
    }
    function checkWin() {
      if (B.over) return true;
      for (const s of B.sides) if (s.core <= 0) falseRecordSave(s);
      if (B.sides.every((s) => s.core <= 0)) return endBattle(-1);
      if (B.sides[1].core <= 0) return endBattle(0);
      if (B.sides[0].core <= 0) return endBattle(1);
      return false;
    }
    function endBattle(winnerIdx) {
      if (B.over) return true;
      B.over = true;
      B.winner = winnerIdx;
      B.phase = "finished";
      events.push({ type: "result", winner: winnerIdx });
      return true;
    }
    /* ---- damage pipeline (mirrors sim hit()) ---- */
    // Count only HP removed. Keep negative HP internally for Overrun and KO triggers.
    const landed = (hp, amount) => Math.max(0, Math.min(hp, amount));
    // Weekly bosses never repair. Ordinary matches retain their original repair ceiling.
    const repairCap = s => B.breach ? (s===B.sides[1]?s.core:s.maxCore) : 30;
    function hitCrystal(side, foe, amount) {
      const loss = landed(foe.core, amount);
      foe.core -= amount;
      addStat(B.sides.indexOf(side), "core", loss);
      return loss;
    }
    function dealHit(srcInst, tgtInst, dmg, srcSide = -1) {
      const tdef = defOf(tgtInst);
      if (tdef.fx === "armor" || tdef.fx === "tauntArmor")
        dmg = Math.max(0, dmg - 5);
      if (tdef.fx === "doorWard" && srcInst && defOf(srcInst).f === "GLITCH")
        dmg = Math.max(0, dmg - 5);
      const owner = B.sides.find((s) => s.field.includes(tgtInst));
      if (owner && hasRelic(owner, "stainedGlass") && !owner.flags.sgUsed) {
        owner.flags.sgUsed = true;
        dmg = Math.max(0, dmg - 10);
      }
      const srcIdx = srcSide >= 0 ? srcSide : statIdxOf(srcInst);
      const hpBefore = tgtInst.hp;
      if (tgtInst.shield > 0) {
        const a = Math.min(tgtInst.shield, dmg);
        tgtInst.shield -= a;
        dmg -= a;
        // Absorption is the DEFENDER's statistic: their shield ate the hit.
        if (owner) addStat(B.sides.indexOf(owner), "absorbed", a);
      }
      // MOTHER OF REVISIONS takes 10 of an ally's damage instead (after
      // the ally's own shield), soaked by her shield first like any hit.
      let mother = null,
        motherHpBefore = 0;
      if (dmg > 0 && owner) {
        mother =
          owner.field.find(
            (a) =>
              a !== tgtInst && defOf(a).fx === "motherRevisions" && a.hp > 0,
          ) || null;
        if (mother) {
          motherHpBefore = mother.hp;
          let moved = Math.min(10, dmg);
          dmg -= moved;
          if (mother.shield > 0) {
            const a2 = Math.min(mother.shield, moved);
            mother.shield -= a2;
            moved -= a2;
            if (a2) addStat(B.sides.indexOf(owner), "absorbed", a2);
          }
          mother.hp -= moved;
          if (moved > 0) {
            const redirected = landed(motherHpBefore, moved);
            addStat(srcIdx, "dmg", redirected);
            blog(
              `✋ <b>MOTHER OF REVISIONS</b> takes ${redirected} of the damage meant for ${tdef.name}.`,
            );
          }
        }
      }
      tgtInst.hp -= dmg;
      const loss = landed(hpBefore, dmg);
      addStat(srcIdx, "dmg", loss);
      // SIPHON counts only HP actually removed, never overkill.
      siphonHeal(srcIdx, srcInst, loss);
      // Survival triggers: NO ENTRY and the PALIMPSEST relic grow the ATK
      // of a creature that takes damage and lives through it.
      if (owner && tgtInst.hp > 0 && hpBefore - tgtInst.hp > 0) {
        if (tdef.fx === "noEntry") tgtInst.pbuff = (tgtInst.pbuff || 0) + 5;
        if (hasRelic(owner, "palimpsest"))
          tgtInst.pbuff = (tgtInst.pbuff || 0) + 5;
      }
      if (mother && mother.hp <= 0) checkKO(mother, srcInst);
      return loss;
    }
    function checkKO(inst, killer) {
      if (inst.hp > 0) return;
      const owner = B.sides.find((s) => s.field.includes(inst));
      if (!owner) return;
      const foe = foeOf(owner);
      const d = defOf(inst);
      // SABLE rewrites himself instead of being erased — once per copy.
      if (d.fx === "sableRewrite" && !inst.rewrittenUsed) {
        inst.rewrittenUsed = true;
        inst.hp = 25;
        inst.shield = 0;
        inst.corr = 0;
        inst.pbuff = (inst.pbuff || 0) + 10;
        blog(
          `✒ <b>SABLE</b> is rewritten instead of erased — back at 25 HP, +10 ATK!`,
        );
        sfx("overclock");
        return;
      }
      if (hasRelic(owner, "backupDrive") && !owner.flags.backupUsed) {
        owner.flags.backupUsed = true;
        inst.hp = Math.min(30, inst.maxhp);
        inst.shield = 0;
        inst.corr = 0;
        blog(`💾 <b>BACKUP DRIVE</b> saves ${d.name} at ${inst.hp} HP!`);
        return;
      }
      if (hasRelic(owner, "lastBackup") && !owner.flags.lastBackupUsed) {
        owner.flags.lastBackupUsed = true;
        inst.hp = 20;
        blog(`💾 <b>LAST BACKUP</b> restores ${d.name} at 20 HP!`);
        return;
      }
      // COPY OF A COPY reprints itself instead of reaching the discard.
      if (d.fx === "copyReturn" && !inst.copyUsed) {
        inst.copyUsed = true;
        inst.hp = Math.floor(inst.maxhp / 2);
        inst.shield = 0;
        blog(`⎘ <b>COPY OF A COPY</b> reprints itself at ${inst.hp} HP!`);
        return;
      }
      owner.field.splice(owner.field.indexOf(inst), 1);
      // HALF-ERASED slips back into its owner's hand instead of the
      // discard the first time it is KO'd in a battle.
      if (d.fx === "halfErased" && !owner.flags.halfErasedUsed) {
        owner.flags.halfErasedUsed = true;
        owner.hand.push(d.n);
        owner.signal++;
        blog(
          `✒ <b>HALF-ERASED</b> returns to ${owner.name}'s hand (+1 Signal).`,
        );
      } else owner.grave.push(inst);
      blog(`💥 <b>${d.name}</b> is KO'd.`);
      sfx("ko" + d.f);
      if (B.breach && owner===B.sides[1] && owner.core>0) {
        const loss=hitCrystal(foe,owner,15);
        B.breach.guard=Math.min(24,B.breach.guard+6);
        blog("BREACH · Defender lost. Boss takes "+loss+" Core damage. Strike guard "+B.breach.guard+".");
      }
      if (d.fx === "koDraw") {
        drawCards(owner, 1);
        blog(`📄 <b>PAPER GHOST</b> leaves a page behind — draw 1 card.`);
      }
      for (const a of owner.field)
        if (defOf(a).fx === "secondDraft") {
          a.pbuff = (a.pbuff || 0) + 10;
          blog(`✎ <b>SECOND DRAFT</b> sharpens on the loss (+10 ATK).`);
        }
      if (hasRelic(owner, "blackIndex") && !owner.flags.indexUsed) {
        owner.flags.indexUsed = true;
        owner.signal += 2;
        blog(`🗂 <b>THE BLACK INDEX</b> files the loss — +2 Signal.`);
      }
      if (d.fx === "trojanFoal") {
        if (killer && killer.hp > 0 && foe.field.includes(killer)) {
          const kBefore = killer.hp;
          killer.hp -= 25;
          addStat(B.sides.indexOf(owner), "dmg", landed(kBefore, 25));
          blog(`🎁 TROJAN FOAL deals ${landed(kBefore,25)} to ${defOf(killer).name}.`);
        }
        if (owner.field.length < 3) {
          const tok = mkInst(25);
          tok.hp = 20;
          tok.maxhp = 20;
          owner.field.push(tok);
          blog(`🎁 A 20 HP STATIC WISP slips out of the wreckage.`);
        }
      }
      if (d.fx === "koSignalSteal" || d.fx === "koSignalDrain") {
        const steal = d.fx === "koSignalSteal";
        if (!foe.signal) blog(`🪞 ${d.name} fizzles — 0 Signal available to ${steal ? "steal" : "drain"}.`);
        else {
          foe.signal--;
          if (steal) owner.signal++;
          blog(`🪞 ${d.name} ${steal ? "steals" : "drains"} 1 Signal.`);
        }
      }
      if (d.fx === "koCoreHeal5") {
        owner.core = Math.min(repairCap(owner), owner.core + 5);
      }
      if (d.fx === "koCoreHeal3") {
        owner.core = Math.min(repairCap(owner), owner.core + 3);
      }
      if (d.f === "CHOIR" && hasRelic(owner, "echoBell"))
        owner.core = Math.min(repairCap(owner), owner.core + 3);
      if (hasRelic(owner, "wreckedServer") && foe.hand.length) {
        const i = rnd(foe.hand.length);
        const dn = foe.hand.splice(i, 1)[0];
        blog(
          `🗑 WRECKED SERVER makes ${foe.name} discard ${dn === 0 ? SF_SECRET.name : CARD[dn].name}.`,
        );
      }
      if (killer && killer.hp <= 0) checkKO(killer, null);
      if (d.f === "GLITCH" && hasRelic(owner, "crackedMirror")) {
        blog(`🪞 CRACKED MIRROR shatters across the enemy field.`);
        for (const e of foe.field.slice()) {
          const eBefore = e.hp;
          e.hp -= 10;
          blog(`CRACKED MIRROR hits ${defOf(e).name} for ${landed(eBefore,10)}.`);
          addStat(B.sides.indexOf(owner), "dmg", landed(eBefore, 10));
        }
        for (const e of foe.field.slice()) checkKO(e, null);
      }
    }
    /* ---- attack computation (mirrors sim) ---- */
    function resonanceBonus(side, inst) {
      if (defOf(inst).f !== "CHOIR") return 0;
      const others = side.field.filter(
        (a) => a !== inst && defOf(a).f === "CHOIR",
      ).length;
      return (
        Math.min(10, 5 * others) +
        (others > 0 && hasRelic(side, "pipeOrgan") ? 5 : 0)
      );
    }
    function baseDamage(side, inst, tgt) {
      const d = defOf(inst);
      // ERRATA rewrites the printed ATK to 10; permanent growth (pbuff)
      // from Rewritten effects stacks on the printed value otherwise.
      let dmg = inst.errata > 0 ? 10 : d.atk + (inst.pbuff || 0);
      if (d.fx === "feedbackFiend" && inst.hp < inst.maxhp) dmg += 15;
      if (d.fx === "orphanPacket" && inst.corr > 0) dmg += 10;
      if (tgt) {
        if (d.fx === "zeroDay" && tgt.corr > 0) dmg = 35;
        if (d.fx === "bonusVsCorr10" && tgt.corr > 0) dmg += 10;
        if (d.fx === "hydra" && tgt) dmg += 5 * tgt.corr;
      }
      let bonus =
        resonanceBonus(side, inst) +
        (inst.amp ? 10 : 0) +
        inst.buffNext +
        inst.tbuff;
      if (d.f === "DEEP" && inst.depth > 0) bonus += 5 * inst.depth;
      return Math.max(0, dmg + bonus - inst.debuff);
    }
    function spendAttackResources(side, inst) {
      const d = defOf(inst);
      if (d.f === "DEEP" && inst.depth > 0) {
        inst.depth = 0;
        if (hasRelic(side, "sonarBuoy")) {
          side.signal++;
          blog(`📡 SONAR BUOY: +1 Signal.`);
        }
      }
      inst.buffNext = 0;
      inst.debuff = 0;
    }
    function afterHitEffects(side, inst, tgt) {
      const d = defOf(inst);
      const foe = foeOf(side);
      if (tgt) {
        if (d.fx === "onHitCorr") {
          tgt.corr++;
          blog(`☣ ${defOf(tgt).name} gains Corruption (${tgt.corr}).`);
        }
        if (d.fx === "onHitDebuff10") {
          tgt.debuff = 10;
        }
        if (d.fx === "onHitSignal" || d.fx === "sparkImp") {
          side.signal++;
        }
        if (d.fx === "onHitBuffAlly10") {
          const ally = side.field.find((a) => a !== inst);
          if (ally) ally.buffNext = 10;
        }
        if (d.fx === "scrambler") {
          const others = foe.field.filter((e) => e !== tgt);
          if (others.length) {
            const o = pick(others);
            const oBefore = o.hp;
            o.hp -= 10;
            addStat(B.sides.indexOf(side), "dmg", landed(oBefore, 10));
            o.corr++;
            blog(`🔀 SCRAMBLER splashes ${defOf(o).name} for ${landed(oBefore,10)} + Corruption.`);
            checkKO(o, inst);
          }
        }
      } else {
        // A Core hit is still a hit: effects that need no enemy creature fire.
        if (d.fx === "onHitSignal" || d.fx === "sparkImp") side.signal++;
        if (d.fx === "onHitBuffAlly10") {
          const ally = side.field.find((a) => a !== inst);
          if (ally) ally.buffNext = 10;
        }
      }
    }
    function resolveAttack(side, inst, tgt, oc, tgt2) {
      const foe = foeOf(side);
      const d = defOf(inst);
      const tgtDef = tgt ? defOf(tgt) : null;
      if (d.fx === "vaultShield") inst.shield += 20;
      if (d.fx === "attackSignal") {
        side.signal++;
        blog(`✎ <b>FOOTNOTE</b> annotates the attack — +1 Signal.`);
      }
      // Mother revive overclock replaces the attack
      if (
        oc &&
        d.oc &&
        d.oc.k === "ocMother" &&
        side.grave.length &&
        side.field.length < 3
      ) {
        side.signal -= d.oc.c;
        inst.usedOc = true;
        questIfPlayer(side, "overclocks");
        if (hasRelic(side, "echoArchive")) drawCards(side, 1);
        const dead = side.grave.pop();
        const rv = mkInst(dead.n);
        rv.hp = Math.floor(rv.maxhp / 2);
        rv.sick = true;
        side.field.push(rv);

        blog(
          `🔔 <b>MOTHER OF ECHOES</b> revives ${defOf(rv).name} at ${rv.hp} HP!`,
        );
        sfx("overclock");
        finishAttack(side, inst);
        return;
      }
      if (oc && d.oc) side.signal -= d.oc.c;
      if (oc && d.oc) {
        inst.usedOc = true;
        questIfPlayer(side, "overclocks");
        if (hasRelic(side, "echoArchive")) drawCards(side, 1);
      }
      const ocK = oc && d.oc ? d.oc.k : null;
      // REWRITE (v121): no damage — two creatures trade their current HP.
      if (ocK === "ocRewrite") {
        if (tgt && tgt2 && tgt !== tgt2) {
          const aHp = tgt.hp,
            bHp = tgt2.hp;
          tgt.hp = Math.min(tgt.maxhp, bHp);
          tgt2.hp = Math.min(tgt2.maxhp, aHp);
          blog(
            `📕 <b>${d.name}</b> REWRITES the record — ${tgtDef.name} and ${defOf(tgt2).name} swap their wounds (${aHp} \u2194 ${bHp}).`,
          );
          sfx("overclock");
        }
        return finishAttack(side, inst);
      }
      // Non-damaging overclocks
      if (ocK === "ocPressure") {
        for (const a of side.field) {
          const ab = a.hp;
          a.hp = Math.min(a.maxhp, a.hp + 20);
          addStat(B.sides.indexOf(side), "heal", a.hp - ab);
          a.corr = 0;
        }
        blog(`🕯 <b>PRESSURE SAINT</b> blesses the field (+20 HP, cleansed).`);
        sfx("heal");
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocFirstHymn") {
        for (const a of side.field) a.tbuff += 10;
        side.signal += 2;
        blog(
          `🎵 <b>THE FIRST HYMN</b>: +10 attack across the field, +2 Signal.`,
        );
        sfx("overclock");
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocFirstWord") {
        for (const a of side.field) if (defOf(a).f === "CHOIR") a.tbuff += 10;
        blog(`🔔 <b>THE FIRST WORD</b> speaks — Full Chorus: your Choir creatures gain +10 attack this turn.`);
        sfx("overclock");
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocSaintFreq") {
        drawCards(side, 2);
        for (const e of foe.field) e.debuff = 10;
        blog(
          `📻 <b>SAINT FREQUENCY</b> broadcasts interference — draw 2, enemies weakened.`,
        );
        sfx("overclock");
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocSmallHours") {
        const allies = side.field.filter((x) => x !== inst && x.hp < x.maxhp);
        if (allies.length) {
          allies.sort((x, y) => (y.maxhp - y.hp) - (x.maxhp - x.hp) || x.hp - y.hp);
          const t = allies[0], healed = t.maxhp - t.hp;
          t.hp = t.maxhp;
          addStat(B.sides.indexOf(side), "heal", healed);
          const cost = Math.ceil(healed / 2);
          inst.hp -= cost;
          blog(`🕯 <b>SAINT OF SMALL HOURS</b> pours her light into ${defOf(t).name} (+${healed} HP) and takes ${cost} herself.`);
          sfx("heal");
          if (inst.hp <= 0) checkKO(inst, inst);
        } else {
          const healed = Math.min(20, inst.maxhp - inst.hp);
          inst.hp += healed;
          addStat(B.sides.indexOf(side), "heal", healed);
          blog(`🕯 <b>SAINT OF SMALL HOURS</b> catches her breath (+${healed} HP).`);
          sfx("heal");
        }
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocTerminate") {
        if (tgt) {
          blog(`✕ <b>TERMINATE</b> — ${tgtDef.name} is deleted.`);
          tgt.hp = 0;
          checkKO(tgt, inst);
        }
        finishAttack(side, inst);
        return;
      }
      if (ocK === "ocPrimwall") {
        inst.shield += 30;
        if (tgt) {
          const loss = dealHit(inst, tgt, 30);
          blog(`🧱 <b>PRIMWALL</b> denies ${tgtDef.name} for ${loss}.`);
          checkKO(tgt, inst);
        } else {
          const loss = hitCrystal(side, foe, 30);
          blog(`🧱 <b>PRIMWALL</b> slams the Core for ${loss}.`);
          coreHitFx(side, inst);
        }
        finishAttack(side, inst);
        return;
      }

      const targetsHit = [];
      const hitCreature = (t, dmg) => {
        const shieldBefore = t.shield || 0;
        const loss = dealHit(inst, t, dmg);
        blog(`⚔ <b>${d.name}</b> hits ${defOf(t).name} for ${loss}.`);
        targetsHit.push(t);
        strikeLog?.push({ side: B.sides.indexOf(foe), uid: t.uid, amount: loss, shieldLost: Math.max(0, shieldBefore - (t.shield || 0)) });
      };
      const hitCore = (dmg) => {
        const loss = hitCrystal(side, foe, dmg);
        strikeLog?.push({ side: B.sides.indexOf(foe), uid: null, amount: loss });
        siphonHeal(B.sides.indexOf(side), inst, loss);
        blog(`💢 <b>${d.name}</b> hits the enemy Core for ${loss}.`);
        coreHitFx(side, inst);
      };
      if (d.fx === "mothWing") {
        const dmg = baseDamage(side, inst, null);
        for (const e of foe.field.slice()) {
          hitCreature(e, dmg);
          if (ocK === "ocMoth") e.corr++;
        }
        blog(
          `🦋 <b>Chaos Wing</b> sweeps the field.${ocK === "ocMoth" ? " Every enemy gains Corruption." : ""}`,
        );
        sfx("wave");
        if (ocK === "ocMoth") {
          if (hasRelic(side, "badBackup") && !side.flags.badbackupUsed) {
            side.flags.badbackupUsed = true;
            blog(`💾 BAD BACKUP absorbs MOTH.EXE's Corruption.`);
          } else inst.corr++;
        }
        if (!foe.field.length && !targetsHit.length) hitCore(dmg);
        for (const t of targetsHit) checkKO(t, inst);
      } else if (ocK === "ocRequiem") {
        for (const e of foe.field.slice()) {
          hitCreature(e, 25);
          e.corr++;
        }
        blog(
          `🎼 <b>REQUIEM PRIME</b>'s Dirge spreads Corruption.`,
        );
        sfx("wave");
        for (const t of targetsHit) checkKO(t, inst);
        if (!targetsHit.length) hitCore(25);
      } else if (ocK === "ocSable") {
        for (const e of foe.field.slice()) hitCreature(e, 15);
        blog(`⚡ <b>Static Arc</b> strikes every enemy.`);
        sfx("bolt");
        for (const t of targetsHit) checkKO(t, inst);
        if (!targetsHit.length) hitCore(15);
      } else if (ocK === "ocGriever") {
        // DOUBLE END: the chosen enemy takes one face of the hammer (40);
        // the other face lands on a second, different enemy — the player's
        // pick (targetUid2) or the strongest other defender, and a second
        // taunt wall still draws it first. Empty field: 40 to the Core.
        if (tgt) {
          hitCreature(tgt, 40);
          let second = tgt2 && tgt2 !== tgt && tgt2.hp > 0 ? tgt2 : null;
          if (!second) {
            const others = foe.field.filter((x) => x !== tgt && x.hp > 0 && !bondGuarded(foe, x));
            const taunters = others.filter((x) => ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(x).fx));
            second = (taunters.length ? taunters : others).sort((a2, b2) => b2.hp - a2.hp)[0] || null;
          }
          if (second) hitCreature(second, 40);
          blog(`🔨 <b>DOUBLE END</b> \u2014 both faces of the hammer fall${second ? " on two enemies" : ""}.`);
        } else hitCore(40);
        sfx("slam");
        for (const t of targetsHit) checkKO(t, inst);
        if (tgt) afterHitEffects(side, inst, tgt);
      } else if (d.fx === "aoe15") {
        const dmg = Math.max(0, 15 - inst.debuff);
        for (const e of foe.field.slice()) hitCreature(e, dmg);
        blog(`🎶 <b>Harmony Wave</b> rolls across the field.`);
        sfx("wave");
        for (const t of targetsHit) checkKO(t, inst);
        if (!targetsHit.length) hitCore(dmg);
      } else if (ocK === "ocGrandfathom") {
        if (tgt) {
          hitCreature(tgt, 40);
          for (const e of foe.field.filter((x) => x !== tgt))
            hitCreature(e, 15);
          blog(
            `🌊 <b>GRANDFATHOM</b> crushes ${tgtDef.name} with splash damage.`,
          );
        } else hitCore(40);
        sfx("slam");
        for (const t of targetsHit) checkKO(t, inst);
        if (tgt) afterHitEffects(side, inst, tgt);
      } else if (d.fx === "doubleHit") {
        if (tgt) {
          let over = 0;
          for (let i = 0; i < 2; i++) {
            if (tgt.hp <= 0) break;
            hitCreature(tgt, baseDamage(side, inst, tgt));
            over = -tgt.hp;
          }
          sfx("bolt");
          checkKO(tgt, inst);
          if (over > 0) overrunSpill(side, inst, tgt, over);
          afterHitEffects(side, inst, tgt);
        } else {
          hitCore(baseDamage(side, inst, null));
          if (inst.hp > 0) hitCore(baseDamage(side, inst, null));
        }
      } else if (d.fx === "splitHit") {
        // TWICE-BORN (v99): two strikes, and the second may split onto a
        // different target (a.targetUid2, validated in legal()). Without a
        // second target it behaves exactly like doubleHit. OVERLOOK: its
        // strikes also Corrupt, and the Overclock attack refunds the action.
        const corrupt = ocK === "ocOverlook" || !!inst.overlook;
        const strike = (victim) => {
          hitCreature(victim, baseDamage(side, inst, victim));
          const over = -victim.hp;
          if (corrupt && victim.hp > 0) {
            victim.corr++;
            blog(`☣ ${defOf(victim).name} gains Corruption (${victim.corr}).`);
          }
          return over;
        };
        if (tgt) {
          const second = tgt2 && tgt2 !== tgt ? tgt2 : null;
          const overA = strike(tgt);
          sfx("bolt");
          checkKO(tgt, inst);
          if (overA > 0) overrunSpill(side, inst, tgt, overA);
          if (second) {
            const overB = second.hp > 0 ? strike(second) : 0;
            checkKO(second, inst);
            if (overB > 0) overrunSpill(side, inst, second, overB);
          } else if (tgt.hp > 0) {
            const overC = strike(tgt);
            checkKO(tgt, inst);
            if (overC > 0) overrunSpill(side, inst, tgt, overC);
          }
          afterHitEffects(side, inst, tgt);
        } else {
          hitCore(baseDamage(side, inst, null));
          if (inst.hp > 0) hitCore(baseDamage(side, inst, null));
          if (corrupt) blog(`⚔ <b>${d.name}</b> overlooks the field — its strikes carry Corruption this turn.`);
        }
      } else {
        let dmg;
        if (ocK === "ocAegis") {
          dmg = 70;
          inst.corr += 2;
        } else if (ocK === "ocVault") {
          dmg = 50;
          inst.corr += 1;
        } else if (ocK === "ocRoot") {
          dmg = 40 + (tgt && tgt.hp <= tgt.maxhp / 2 ? 30 : 0);
        } else if (ocK === "ocNullharvest") dmg = 60;
        else if (ocK === "ocHeliodor") {
          dmg = 50;
          side.core = Math.min(repairCap(side), side.core + 5);
        } else if (ocK === "ocMother") dmg = 55;
        else dmg = baseDamage(side, inst, tgt);
        if (tgt) {
          const loss = dealHit(inst, tgt, dmg);
          const over = !ocK ? -tgt.hp : 0;
          blog(
            `⚔ <b>${d.name}</b> attacks ${tgtDef.name} for ${loss}${ocK ? " (Overclock)" : ""}.`,
          );
          sfx(dmg >= 40 ? "hitBig" : dmg >= 25 ? "slam" : "hitSmall");
          afterHitEffects(side, inst, tgt);
          checkKO(tgt, inst);
          if (over > 0) overrunSpill(side, inst, tgt, over);
        } else {
          hitCore(dmg);
          sfx("corehit");
          afterHitEffects(side, inst, null);
        }
      }
      if (ocK === "ocOverlook") inst.overlook = true;
      finishAttack(side, inst);
      if (ocK === "ocOverlook") {
        inst.attacked = false;
        blog(`👁 <b>${d.name}</b> OVERLOOKS the field — it may attack again this turn.`);
      }
    }
    function coreHitFx(side, inst) {
      const foe = foeOf(side);
      if (hasRelic(foe, "honeypot")) {
        const loss = landed(inst.hp, 15);
        inst.hp -= 15;
        addStat(B.sides.indexOf(foe), "dmg", loss);
        blog(`🍯 HONEYPOT stings ${defOf(inst).name} for ${loss}.`);
        checkKO(inst, null);
      }
    }
    function finishAttack(side, inst) {
      spendAttackResources(side, inst);
      inst.attacked = true;
      checkWin();
      renderBattle();
    }
    function questIfPlayer(side, id) {
      events.push({ type: "quest", actor: B.sides.indexOf(side), id, by: 1 });
    }
    /* ---- protocols (shared by player + AI) ---- */
    const PROTO_TARGET = {
      reboot: "ally",
      sysReboot: "ally",
      crushDepth: "ally",
      ballast: "ally",
      powerSurge: "ally",
      crescendoProtocol: "ally",
      quarantine: "enemy",
      timeDilation: "enemy",
      spoof: "enemy",
      deadAir: "enemy",
      signalRot: "enemy",
      sink: "enemy",
      nullRoute: "enemy",
      riptide: "enemy",
      silence: "any",
      silenceCarries: "enemy",
      overwrite: "enemyPair",
      errata: "enemy",
      strikethrough: "enemy",
      undelete: "grave",
    };
    function resolveProtocol(side, def, tgt) {
      const foe = foeOf(side);
      const fx = def.fx;
      const heal = (t, amt) => {
        const hb = t.hp;
        t.hp = Math.min(t.maxhp, t.hp + amt);
        addStat(B.sides.indexOf(side), "heal", t.hp - hb);
      };
      switch (fx) {
        case "reboot":
          heal(tgt, 40);
          tgt.corr = 0;
          blog(`↻ REBOOT restores ${defOf(tgt).name}.`);
          sfx("heal");
          break;
        case "sysReboot":
          heal(tgt, 25);
          tgt.corr = 0;
          sfx("heal");
          break;
        case "emergencyPatch":
          { const cb = side.core; side.core = Math.min(repairCap(side), side.core + 5); addStat(B.sides.indexOf(side), "heal", side.core - cb); }
          drawCards(side, 2);
          blog(B.breach&&side===B.sides[1]?"EMERGENCY PATCH · Boss repair blocked. Draw 2.":"🩹 EMERGENCY PATCH: Core +5, draw 2.");
          break;
        case "secondWind":
          { const cb = side.core; side.core = Math.min(repairCap(side), side.core + 3); addStat(B.sides.indexOf(side), "heal", side.core - cb); }
          drawCards(side, 1);
          break;
        case "firewallSurge":
          for (const a of side.field) a.shield += 20;
          sfx("shield");
          blog(`🛡 FIREWALL SURGE: shields up.`);
          break;
        case "bulwarkStance":
          for (const a of side.field) a.shield += 10;
          sfx("shield");
          break;
        case "firewallBloom":
          for (const a of side.field) a.shield += 15;
          sfx("shield");
          break;
        case "quarantine":
        case "timeDilation":
          tgt.quar = true;
          blog(`⛓ ${defOf(tgt).name} is locked down next turn.`);
          break;
        case "spoof":
          tgt.corr++;
          blog(`🎭 SPOOF: ${defOf(tgt).name} gains Corruption (${tgt.corr}).`);
          sfx("corrupt");
          break;
        case "deadAir":
          tgt.quar = true;
          tgt.corr++;
          sfx("corrupt");
          break;
        case "signalRot":
          tgt.corr += 2;
          blog(`☣ SIGNAL ROT: ${defOf(tgt).name} gains 2 Corruption.`);
          sfx("corrupt");
          break;
        case "phish": {
          const s = Math.min(2, foe.signal);
          foe.signal -= s;
          side.signal += s;
          drawCards(side, 1);
          blog(s ? `🎣 PHISH steals ${s} Signal.` : "🎣 PHISH steal fizzles — opponent has 0 Signal. Draw still resolves.");
          break;
        }
        case "falseUpdate":
          for (const e of foe.field) e.corr++;
          for (const a of side.field) a.corr = Math.max(0, a.corr - 1);
          blog(`⚠ FALSE UPDATE spreads Corruption.`);
          sfx("corrupt");
          break;
        case "staticBloom":
          for (const e of foe.field) e.corr++;
          blog(`🌸 STATIC BLOOM: Corruption blooms across the enemy field.`);
          sfx("corrupt");
          break;
        case "perimeterLitany": {
          for (const a of side.field) a.shield += 10;
          sfx("shield");
          const tauntHeld = side.field.some((a) =>
            ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(a).fx));
          if (tauntHeld) {
            drawCards(side, 1);
            blog(`🛡 PERIMETER LITANY: shields up, and the litany provides — draw 1.`);
          } else blog(`🛡 PERIMETER LITANY: shields up.`);
          break;
        }
        case "silenceCarries": {
          let spent = 0;
          for (const a of side.field) { spent += a.depth; a.depth = 0; }
          const dmg = 15 + 10 * spent;
          const loss = dealHit(null, tgt, dmg, B.sides.indexOf(side));
          blog(`🌊 WHAT THE SILENCE CARRIES hits ${defOf(tgt).name} for ${loss} (${spent} Depth spent).`);
          sfx("slam");
          checkKO(tgt, null);
          break;
        }
        case "overwrite": {
          const ally = side.field.find((a) => a.uid === pendingAlly);
          if (tgt && ally) {
            const hpct = tgt.hp / tgt.maxhp,
              lpct = ally.hp / ally.maxhp;
            tgt.hp = Math.max(1, Math.round(tgt.maxhp * lpct));
            ally.hp = Math.max(1, Math.round(ally.maxhp * hpct));
            blog(
              `🔀 OVERWRITE swaps the fortunes of ${defOf(tgt).name} and ${defOf(ally).name}.`,
            );
          }
          break;
        }
        case "crushDepth":
          tgt.depth = Math.min(3, tgt.depth + 2);
          blog(`🌊 ${defOf(tgt).name} gains 2 Depth.`);
          break;
        case "deepCall":
          for (const a of side.field)
            if (defOf(a).f === "DEEP") a.depth = Math.min(3, a.depth + 1);
          break;
        case "sink":
        case "nullRoute": {
          foe.field.splice(foe.field.indexOf(tgt), 1);
          foe.hand.push(tgt.n);
          blog(`🕳 ${defOf(tgt).name} is returned to its owner's hand.`);
          break;
        }
        case "ballast":
          heal(tgt, 30);
          tgt.depth = Math.min(3, tgt.depth + 1);
          sfx("heal");
          break;
        case "blackout":
          for (const e of foe.field) e.debuff = 10;
          blog(`🌑 BLACKOUT CURRENT dims enemy attacks.`);
          break;
        case "riptide":
          if (tgt.hp <= 30) {
            foe.field.splice(foe.field.indexOf(tgt), 1);
            foe.hand.push(tgt.n);
            blog(`🌊 RIPTIDE drags ${defOf(tgt).name} back to hand.`);
          } else {
            const loss = dealHit(null, tgt, 20, B.sides.indexOf(side));
            blog(`🌊 RIPTIDE hits ${defOf(tgt).name} for ${loss}.`);
            checkKO(tgt, null);
          }
          break;
        case "amplify":
          for (const a of side.field) a.amp = true;
          blog(`🔊 AMPLIFY: the choir swells.`);
          break;
        case "staticCrown":
          for (const a of side.field) a.tbuff += 5;
          break;
        case "powerSurge":
          tgt.tbuff += 15;
          blog(`⚡ POWER SURGE charges ${defOf(tgt).name}.`);
          break;
        case "crescendoProtocol":
          tgt.tbuff += 15;
          if (defOf(tgt).f === "CHOIR") heal(tgt, 10);
          break;
        case "goldenHour":
          if (side.field.length >= 3) {
            side.signal += 2;
            blog(`🌅 GOLDEN HOUR: +2 Signal.`);
          } else blog(`🌅 GOLDEN HOUR fizzles — needs a full field.`);
          break;
        case "requiemReverse":
          for (const a of side.field) heal(a, 10);
          sfx("heal");
          break;
        case "morningLight":
          for (const a of side.field) heal(a, 15);
          sfx("heal");
          break;
        case "silence":
          tgt.corr = 0;
          tgt.buffNext = 0;
          tgt.tbuff = 0;
          tgt.amp = false;
          tgt.shield = 0;
          tgt.depth = 0;
          drawCards(side, 1);
          blog(`🤫 SILENCE falls on ${defOf(tgt).name}.`);
          break;
        case "cacheClear":
          for (const a of side.field) a.corr = 0;
          drawCards(side, 1);
          break;
        case "deepScan":
          drawCards(side, 2);
          break;
        case "ocSurge":
          side.signal += 2;
          blog(`⚡ OVERCLOCK SURGE: +2 Signal.`);
          break;
        case "errata":
          tgt.errata = 2;
          drawCards(side, 1);
          blog(
            `✎ <b>ERRATA</b> rewrites ${defOf(tgt).name} — its ATK is 10 until the end of your next turn. Draw 1 card.`,
          );
          break;
        case "strikethrough":
          blog(`✕ <b>STRIKETHROUGH</b> deletes ${defOf(tgt).name}.`);
          tgt.hp = 0;
          checkKO(tgt, null);
          break;
        case "undelete": {
          const gi = side.grave.indexOf(tgt);
          if (gi >= 0) side.grave.splice(gi, 1);
          const rv = mkInst(tgt.n);
          rv.hp = 30;
          rv.sick = true;
          side.field.push(rv);
          blog(`↩ <b>UNDELETE</b> — ${defOf(rv).name} is restored at 30 HP!`);
          sfx("summon" + defOf(rv).f);
          questIfPlayer(side, "creatures");
          break;
        }
      }
      if (hasRelic(side, "ironLedger") && side.flags.ledgerTurn !== side.turn) {
        side.flags.ledgerTurn = side.turn;
        side.signal++;
      }
    }
    function summonCreature(side, inst) {
      side.field.push(inst);
      const d = defOf(inst);
      if (d.fx === "summonSignal" || d.fx === "sparkImp") {
        side.signal++;
        blog(`${d.name} gives ${side.name} 1 Signal.`);
      }
      if (d.fx === "nullSister") {
        for (const a of side.field) a.corr = 0;
        blog(`✦ NULL SISTER purges the field on arrival.`);
      }
      if (d.fx === "summonShield10" || d.fx === "summonShield15") {
        const amt = d.fx === "summonShield15" ? 15 : 10;
        const ally = side.field.find((a) => a !== inst);
        if (ally) ally.shield += amt;
      }
      if (d.fx === "summonDepth1") inst.depth = Math.min(3, inst.depth + 1);
      if (d.fx === "tauntSummonShield") inst.shield += 10;
      if (d.fx === "doorWard") inst.shield += 10;
      if (d.fx === "summonHeal15") {
        const wounded = side.field
          .filter((x) => x !== inst && x.hp < x.maxhp)
          .sort((x, y) => x.hp / x.maxhp - y.hp / y.maxhp)[0];
        if (wounded) {
          const amt = Math.min(15, wounded.maxhp - wounded.hp);
          wounded.hp += amt;
          addStat(B.sides.indexOf(side), "heal", amt);
          blog(
            `🧵 <b>SEAMWORKER</b> stitches ${defOf(wounded).name} (+${amt} HP).`,
          );
          sfx("heal");
        }
      }
      if (d.fx === "firstHarmonic") {
        const others = side.field.filter((a) => a !== inst && defOf(a).f === "CHOIR").length;
        if (others > 0 && side.core < repairCap(side)) {
          const amt = Math.min(repairCap(side) - side.core, 5 * others);
          side.core += amt;
          addStat(B.sides.indexOf(side), "heal", amt);
          blog(`🎵 FIRST HARMONIC resonates — Core +${amt}.`);
          sfx("heal");
        }
      }
      for (const a of side.field)
        if (a !== inst && defOf(a).fx === "answeringChorus" && d.f === "CHOIR") {
          const wounded = side.field
            .filter((x) => x !== a && x.hp < x.maxhp)
            .sort((x, y) => x.hp / x.maxhp - y.hp / y.maxhp)[0];
          if (wounded) {
            const amt = Math.min(10, wounded.maxhp - wounded.hp);
            wounded.hp += amt;
            addStat(B.sides.indexOf(side), "heal", amt);
            blog(`🎶 ANSWERING CHORUS answers the summon — ${defOf(wounded).name} +${amt} HP.`);
            sfx("heal");
          }
        }
      sfx("summon" + d.f);
      questIfPlayer(side, "creatures");
    }
    function startTurnEffects(side) {
      const foe = foeOf(side);
      side.turn++;
      side.bw = Math.min(5, side.turn);
      if (B.fairness && !B.fairnessApplied && side.turn === 1 && foe.turn >= 1) {
        side.bw += 2;
        B.fairnessApplied = true;
        blog(
          `🌊 <b>SECOND WIND:</b> ${side.name} moves second — +2 Bandwidth this turn.`,
        );
      }
      drawCards(side, 1);
      for (const a of side.field) {
        a.attacked = false;
        a.overlook = false;
      }
      for (const s of B.sides) {
        s.flags.sgUsed = false;
        s.flags.indexUsed = false;
      }
      if (hasRelic(foe, "ransomNote") && side.field.some((c) => c.corr > 0)) {
        const loss = hitCrystal(foe, side, 2);
        blog(`💸 RANSOM NOTE: ${side.name}'s Core takes ${loss}.`);
      }
      // Fatigue or Ransom Note can be lethal. Settle that before any relic or creature repairs the Core.
      if (checkWin()) return;
      for (const a of side.field)
        if (defOf(a).f === "DEEP") a.depth = Math.min(3, a.depth + 1);
      // SUBJECT ZERO's engine wounds him to feed his own surge.
      for (const a of side.field.slice())
        if (defOf(a).fx === "zeroEngine") {
          a.hp -= 10;
          a.pbuff = (a.pbuff || 0) + 10;
          blog(
            `⚠ <b>SUBJECT ZERO</b> burns 10 HP to feed the surge (+10 ATK, now ${baseDamage(side, a, null)}).`,
          );
          if (a.hp <= 0) checkKO(a, null);
        }
      for (const a of side.field)
        if (defOf(a).fx === "smallHours") {
          const allies = side.field.filter((x) => x !== a && x.hp < x.maxhp);
          if (allies.length) {
            allies.sort((x, y) => (y.maxhp - y.hp) - (x.maxhp - x.hp) || x.hp - y.hp);
            const t = allies[0], amt = Math.min(20, t.maxhp - t.hp);
            t.hp += amt;
            addStat(B.sides.indexOf(side), "heal", amt);
            blog(`🕯 <b>SAINT OF SMALL HOURS</b> tends ${defOf(t).name} (+${amt} HP).`);
            sfx("heal");
          }
        }
      if (hasRelic(side, "bathysphere") && side.field.length) {
        const t = side.field
          .slice()
          .sort((a, b) => defOf(b).atk - defOf(a).atk)[0];
        t.depth = Math.min(3, t.depth + 1);
      }
      if (hasRelic(side, "signalBattery") && side.field.length) {
        side.signal++;
        blog(`SIGNAL BATTERY gives ${side.name} 1 Signal.`);
        side.flags.batteryTurns++;
        if (side.flags.batteryTurns % 2 === 0 && side.field[0])
          side.field[0].corr++;
      }
      for (const a of side.field)
        if (defOf(a).fx === "firstWord") {
          const others = side.field.filter((x) => x !== a && defOf(x).f === "CHOIR").length;
          if (others > 0 && side.core < repairCap(side)) {
            const amt = Math.min(repairCap(side) - side.core, 2 * others);
            side.core += amt;
            addStat(B.sides.indexOf(side), "heal", amt);
            blog(`🔔 THE FIRST WORD sustains the Core (+${amt}).`);
            sfx("heal");
          }
        }
      if (hasRelic(side, "spareCore")) side.core = Math.min(repairCap(side), side.core + 1);
      if (hasRelic(side, "pressureValve") && side.field.some((a) => a.depth >= 2)) {
        side.signal++;
        blog(`⚙ PRESSURE VALVE vents the dive — +1 Signal.`);
      }
      if (hasRelic(side, "voidBattery")) {
        side.signal++;
        if (side.field.length) pick(side.field).corr++;
      }
      checkWin();
    }
    function endTurnCleanup(side) {
      // ERRATA counts down at the end of the CASTER's turns: it is cast
      // at 2, ticks to 1 as that turn ends, and expires as the caster's
      // next turn ends — so the victim swings weakened in between.
      for (const a of foeOf(side).field) if (a.errata > 0) a.errata--;
      for (const a of side.field) {
        a.amp = false;
        a.tbuff = 0;
        a.sick = false;
        a.quar = false;
      }
    }

    function start(side) {
      if(B.breach && side.turn>=B.roundLimit){
        endBattle(-1);
        blog("BREACH · 12 rounds complete. Boss damage saved.");
        return;
      }
      startTurnEffects(side);
      if(B.breach&&B.over)return;
      const idx = B.sides.indexOf(side);
      const applyMod = (m) => {
        if (m === "deep-sector")
          for (const c of side.field)
            if (defOf(c).f === "DEEP") c.depth = Math.min(3, c.depth + 1);
        if (m === "glitch-sector" && side.turn % 3 === 0)
          for (const s of B.sides) for (const c of s.field) c.corr++;
        if (m === "firewall-sector" && side.field.length)
          side.field[0].shield += 5;
        if (
          m === "choir-sector" &&
          side.field.filter((c) => defOf(c).f === "CHOIR").length >= 2
        )
          side.signal++;
        if (m === "final-boss" && idx === 1) {
          side.signal++;
          if (side.turn % 3 === 0 && side.field[0]) side.field[0].shield += 10;
        }
      };
      if(B.breach && idx===1 && side.core>0 && side.turn<=B.roundLimit){
        const phase=root.Breach.phase(side.core);
        if(phase>=2)side.signal++;
        if(phase===3)for(const c of side.field)c.tbuff+=5;
        if(side.turn%3===0){
          const amount=root.Breach.attack(side.core,B.breach.guard);
          const loss=hitCrystal(side,B.sides[0],amount);
          B.breach.guard=0;
          if(loss && B.breach.n===135 && B.sides[0].signal>0){
            B.sides[0].signal--;side.signal++;blog("Erasure steals 1 Signal.");
          }
          if(loss && B.breach.n===61 && side.field.length){
            for(const c of side.field)c.shield+=5;
            blog("Undertow gives each defender 5 shield.");
          }
          blog(B.breach.strike+(amount?" hits your Core for "+loss+".":" blocked by defender KOs."));
          events.push({type:"bossStrike",amount:loss});
        }
      }
      applyMod(B.modifier);
      if (B.modifier2 && B.modifier2 !== B.modifier) applyMod(B.modifier2);
      if (idx === 0 && B.boons?.includes("signal")) side.signal++;
      if (idx === 0 && B.boons?.includes("repair"))
        side.core = Math.min(side.maxCore || 30, side.core + 1);
      if(B.breach&&checkWin())return;
      if (side.turn > B.roundLimit) {
        endBattle(-1);
        blog("Round limit reached: draw.");
      }
      checkWin();
    }
    function target(side, uid) {
      return side.field.find((c) => c.uid === uid);
    }
    // Bond — THE WALL GUARDS THE BLADE (v115): while GRIEVER (153) stands
    // on a side, that side's SABLE (135) cannot be targeted by the opponent:
    // no attacks, no targeted Protocols, no executes, no second strikes.
    // Area effects still hit him; his own side can still target him.
    function bondGuarded(ownerSide, unit) {
      return (
        !!unit &&
        unit.n === 135 &&
        ownerSide.field.includes(unit) &&
        ownerSide.field.some((c) => c.n === 153 && c.hp > 0)
      );
    }
    // v119 keywords: OVERRUN (excess kill damage spills to the Core) and
    // SIPHON (damage dealt repairs the source's Core, 1 per full 10).
    function hasKw(inst, kw) {
      return !!inst && (defOf(inst).kw || []).includes(kw);
    }
    function siphonHeal(srcIdx, srcInst, dealt) {
      if (srcIdx < 0 || !hasKw(srcInst, "siphon")) return;
      const amt = Math.floor(dealt / 10);
      if (amt <= 0) return;
      const owner = B.sides[srcIdx];
      const cb = owner.core;
      owner.core = Math.min(repairCap(owner), owner.core + amt);
      if (owner.core > cb) {
        addStat(srcIdx, "heal", owner.core - cb);
        blog(`🩸 <b>${defOf(srcInst).name}</b>'s SIPHON repairs its Core (+${owner.core - cb}).`);
      }
    }
    // OVERRUN spill: `over` is the killing blow's overkill (-tgt.hp captured
    // right after the strike). Fires only if the target is still destroyed
    // after checkKO (a rewrite / backup-drive save means nothing was destroyed).
    function overrunSpill(side, inst, tgt, over) {
      if (over <= 0 || tgt.hp > 0 || !hasKw(inst, "overrun")) return;
      const foe = foeOf(side);
      const loss = hitCrystal(side, foe, over);
      blog(`💥 <b>${defOf(inst).name}</b>'s OVERRUN spills ${loss} into the enemy Core!`);
      coreHitFx(side, inst);
    }
    function protocolTargets(actor, fx) {
      const side = B.sides[actor],
        foe = B.sides[1 - actor],
        kind = PROTO_TARGET[fx];
      // UNDELETE targets the caster's own discard, not the field.
      if (kind === "grave")
        return side.grave.filter(
          (c) => defOf(c).f === "REWRITTEN" && defOf(c).t === "C",
        );
      let pool =
        kind === "ally"
          ? side.field
          : kind === "any"
            ? [...side.field, ...foe.field]
            : foe.field;
      if (kind !== "ally") pool = pool.filter((c) => !bondGuarded(foe, c));
      if (fx === "sink") pool = pool.filter((c) => defOf(c).cost <= 2);
      if (fx === "nullRoute") pool = pool.filter((c) => defOf(c).cost <= 3);
      if (fx === "strikethrough") pool = pool.filter((c) => c.hp <= 25);
      if (fx === "overwrite" && !side.field.length) pool = [];
      // MARGIN WALKER cannot be targeted by Protocols, by either side.
      pool = pool.filter((c) => defOf(c).fx !== "marginWalker");
      return kind ? pool : [];
    }
    function legal(actor, a) {
      if (B.over) return "The battle is finished.";
      if (actor !== 0 && actor !== 1) return "Invalid player.";
      const side = B.sides[actor],
        foe = B.sides[1 - actor];
      if (a.type === "concede") return null;
      if (B.phase === "mulligan") {
        if (a.type !== "mulligan" || B.mulligans[actor])
          return "Choose your opening hand first.";
        if (
          !Array.isArray(a.indices) ||
          a.indices.some(
            (i) => !Number.isInteger(i) || i < 0 || i >= side.hand.length,
          ) ||
          new Set(a.indices).size !== a.indices.length
        )
          return "Invalid opening hand selection.";
        return null;
      }
      if (actor !== B.active) return "Wait for your turn.";
      if (a.type === "fracture") {
        if (!B.fractureEnabled || side.fractured) return "Core Fracture unavailable.";
        const kind = fractureKind(a.n);
        if (!kind || side.relics[CARD[a.n].fx]?.n !== a.n) return "Equip that relic first.";
        if (kind === "revive" && !side.grave.length) return "No fallen creature.";
        if (kind === "revive" && side.field.length >= 3) return "Free a field slot.";
        if (kind === "mend" && (side.core >= (side.maxCore || 30) || (B.breach && actor===1))) return "Core at full health.";
        if (kind === "ward" && !side.field.length) return "Deploy a creature first.";
        if (kind === "scan" && !side.pile.length) return "Deck empty.";
        return null;
      }
      if (a.type === "end") return null;
      if (a.type === "play") {
        if (!Number.isInteger(a.handIndex)) return "Select a card.";
        const n = side.hand[a.handIndex],
          d = n === 0 ? SF_SECRET : CARD[n];
        if (!d) return "Card is not in hand.";
        if (side.bw < (d.t === "C" ? effCreatureCost(side, d) : d.cost))
          return "Not enough Bandwidth.";
        if (d.t === "C" && side.field.length >= 3)
          return "Your field has three creatures already.";
        if (d.t === "R" && side.relics[d.fx])
          return "That relic is already active.";
        if (
          d.t === "P" &&
          PROTO_TARGET[d.fx] &&
          !protocolTargets(actor, d.fx).some((c) => c.uid === a.targetUid)
        )
          return "Choose a valid target.";
        if (d.fx === "undelete" && side.field.length >= 3)
          return "Your field has three creatures already.";
        if (d.fx === "overwrite" && !target(side, a.allyUid))
          return "Choose your creature for the HP swap.";
        return null;
      }
      const inst = target(side, a.uid);
      if (!inst) return "Select one of your creatures.";
      if (inst.sick) return "Just deployed: this creature acts next turn.";
      if (inst.attacked) return "This creature has already acted.";
      if (inst.quar) return "Quarantined until the end of this turn.";
      if (inst.corr >= 3)
        return a.type === "clearCorruption"
          ? null
          : "Glitch out first: lose this action and clear Corruption.";
      if (a.type === "clearCorruption")
        return "This creature has fewer than 3 Corruption.";
      const d = defOf(inst);
      if (a.type === "heal") {
        if (
          ![
            "healInstead",
            "healInstead15",
            "healInstead10",
            "nullSister",
          ].includes(d.fx)
        )
          return "This creature has no healing action.";
        const t = target(side, a.targetUid);
        if (!t) return "Choose an allied creature.";
        if (d.fx === "nullSister" ? t.corr <= 0 : t.hp >= t.maxhp)
          return "That ally does not need this action.";
        return null;
      }
      if (a.type !== "attack") return "Unknown action.";
      if (a.overclock && (!d.oc || side.signal < d.oc.c))
        return "Overclock is unavailable: check the Signal cost.";
      const k = a.overclock && d.oc?.k;
      const support =
        ["ocPressure", "ocFirstHymn", "ocSaintFreq"].includes(k) ||
        (k === "ocMother" && side.grave.length && side.field.length < 3);
      if (
        support ||
        d.fx === "mothWing" ||
        d.fx === "aoe15" ||
        k === "ocRequiem" ||
        k === "ocSable"
      )
        return null;
      if (k === "ocRewrite") {
        const all = [...side.field, ...foe.field];
        const t1 = all.find((c) => c.uid === a.targetUid);
        const t2 = all.find((c) => c.uid === a.targetUid2);
        if (!t1 || !t2) return "REWRITE needs two creatures on the field.";
        if (t1 === t2) return "REWRITE needs two different creatures.";
        return null;
      }
      if (k === "ocTerminate" && !foe.field.length)
        return "TERMINATE needs a creature target.";
      if (!foe.field.length)
        return a.targetUid == null ? null : "No defender at that target.";
      const t = target(foe, a.targetUid);
      if (!t) return "Choose an enemy defender.";
      if (bondGuarded(foe, t))
        return "GRIEVER's bond shields SABLE — he cannot be targeted while GRIEVER stands.";
      if (
        foe.field.some((c) =>
          ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(c).fx)) &&
        !["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(t).fx)
      )
        return "Taunt protects the other defenders.";
      if (k === "ocTerminate" && t.hp > baseDamage(side, inst, t))
        return "TERMINATE deletes a target at or below his ATK.";
      if (a.targetUid2 != null) {
        if (d.fx !== "splitHit" && k !== "ocGriever")
          return "Only a split strike or DOUBLE END takes a second target.";
        const t2 = target(foe, a.targetUid2);
        if (!t2) return "Choose an enemy defender for the second strike.";
        if (bondGuarded(foe, t2))
          return "GRIEVER's bond shields SABLE — he cannot be targeted while GRIEVER stands.";
        if (
          foe.field.some((c) =>
            ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(c).fx)) &&
          !["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(t2).fx)
        )
          return "Taunt protects the other defenders.";
      }
      return null;
    }
    // Public board snapshots for presentation diffs (P6): everyday effects
    // (heals, cleanses, status changes) emit "support" events carrying these
    // impacts so the battle layer can show numbers and pulses for them, the
    // same vocabulary card plays already use.
    function snapSides() {
      return B.sides.map((s) => ({
        core: s.core,
        field: s.field.map((c) => ({ ...c })),
      }));
    }
    function diffImpacts(before) {
      const impacts = [];
      B.sides.forEach((s, sideIndex) => {
        const old = before[sideIndex];
        if (s.core !== old.core)
          impacts.push({ side: sideIndex, uid: null, kind: s.core > old.core ? "heal" : "damage", amount: Math.abs(s.core - old.core) });
        for (const c of old.field) {
          const next = s.field.find((v) => v.uid === c.uid);
          if (!next || next.hp !== c.hp)
            impacts.push({ side: sideIndex, uid: c.uid, kind: next && next.hp > c.hp ? "heal" : "damage", amount: Math.abs((next?.hp || 0) - c.hp) });
          if (next) for (const [key, kind] of [["shield", "shield"], ["corr", "corrupt"], ["quar", "lock"], ["amp", "boost"]]) {
            if (next[key] !== c[key])
              impacts.push({ side: sideIndex, uid: c.uid, kind: key === "corr" && next[key] < c[key] ? "cleanse" : kind });
          }
        }
      });
      return impacts;
    }
    function dispatch(actor, a) {
      events = [];
      const error = legal(actor, a);
      if (error) return { ok: false, error, events: [] };
      const side = B.sides[actor],
        foe = B.sides[1 - actor];
      lastStriker = null;
      if (a.type === "concede") {
        endBattle(1 - actor);
        blog(side.name + " conceded.");
      } else if (a.type === "fracture") {
        const before = snapSides(), d = CARD[a.n], kind = fractureKind(a.n);
        delete side.relics[d.fx];
        side.fractured = d.n;
        let revived = null;
        switch (kind) {
          case "mend": {
            const amount = Math.min(8, (side.maxCore || 30) - side.core);
            side.core += amount;
            addStat(actor, "heal", amount);
            break;
          }
          case "surge": side.bw += 3; side.signal += 2; break;
          case "ward": for (const c of side.field) { c.shield += 25; c.corr = 0; } break;
          case "scan": drawCards(side, Math.min(2, side.pile.length)); side.signal++; break;
          case "revive": {
            revived = mkInst(side.grave.pop().n);
            revived.sick = true;
            side.field.push(revived);
            break;
          }
        }
        blog(side.name + " fractured " + d.name + " · " + fractureText[kind]);
        events.push({ type: "fracture", actor, n: d.n, uid: revived?.uid, impacts: diffImpacts(before) });
      } else if (a.type === "mulligan") {
        const returned = a.indices.map((i) => side.hand[i]);
        side.hand = side.hand.filter((_, i) => !a.indices.includes(i));
        drawCards(side, returned.length);
        side.pile.push(...returned);
        shuffle(side.pile);
        B.mulligans[actor] = true;
        if (B.mulligans.every(Boolean)) {
          B.phase = "battle";
          start(B.sides[B.active]);
          blog("The opening hands are locked.");
        }
      } else if (a.type === "end") {
        const before = snapSides();
        endTurnCleanup(side);
        B.active = 1 - actor;
        start(foe);
        blog("— " + foe.name + " turn " + foe.turn + " —");
        const impacts = diffImpacts(before);
        if (impacts.length) events.push({ type: "support", actor: 1 - actor, impacts });
      } else if (a.type === "play") {
        const n = side.hand[a.handIndex],
          d = n === 0 ? SF_SECRET : CARD[n];
        // Animation metadata contains only public board state, never hand contents.
        const before = snapSides();
        let deployedUid = null;
        side.bw -= d.t === "C" ? effCreatureCost(side, d) : d.cost;
        side.hand.splice(a.handIndex, 1);
        if (d.t === "C") {
          const inst = mkInst(n);
          summonCreature(side, inst);
          deployedUid = inst.uid;
          events.push({ type: "deploy", actor, n, uid: inst.uid });
        }
        if (d.t === "R") {
          side.relics[d.fx] = d;
          sfx("deploy");
        }
        if (d.t === "P") {
          questIfPlayer(side, "protocols");
          pendingAlly = a.allyUid;
          resolveProtocol(
            side,
            d,
            protocolTargets(actor, d.fx).find((c) => c.uid === a.targetUid),
          );
        }
        blog(side.name + " plays <b>" + d.name + "</b>.");
        checkWin();
        const impacts = diffImpacts(before);
        events.unshift({ type: "card-play", actor, n, uid: deployedUid, targetUid: a.targetUid ?? null, allyUid: a.allyUid ?? null, impacts });
      } else {
        const c = target(side, a.uid),
          d = defOf(c);
        const supportBefore = snapSides();
        if (a.type === "clearCorruption") {
          c.corr = 0;
          c.attacked = true;
          blog(d.name + " glitches out; Corruption cleared.");
        }
        if (a.type === "heal") {
          const t = target(side, a.targetUid);
          if (d.fx === "nullSister") t.corr = 0;
          else {
            const hb = t.hp;
            t.hp = Math.min(
              t.maxhp,
              t.hp +
                { healInstead: 25, healInstead15: 20, healInstead10: 10 }[d.fx],
            );
            addStat(B.sides.indexOf(side), "heal", t.hp - hb);
          }
          c.attacked = true;
          blog(d.name + " supports " + defOf(t).name + ".");
        }
        if (a.type === "heal" || a.type === "clearCorruption") {
          const impacts = diffImpacts(supportBefore);
          if (impacts.length) events.push({ type: "support", actor, uid: c.uid, impacts });
        }
        if (a.type === "attack") {
          questIfPlayer(side, "attacks");
          const t = target(foe, a.targetUid);
          const before = B.sides.map(s => ({core:s.core, field:s.field.map(v => ({uid:v.uid,hp:v.hp,shield:v.shield}))}));
          const attackEvent = {
            type: "attack",
            actor,
            uid: c.uid,
            n: c.n,
            target: t?.n ?? null,
            targetUid: a.targetUid ?? null,
            overclock: !!a.overclock,
            impacts: [],
          };
          events.push(attackEvent);
          const hpBefore = t?.hp,
            coreBefore = foe.core;
          lastStriker = c;
          strikeLog = [];
          if (a.overclock && defOf(c).oc?.k === "ocRewrite") {
            const anyT = (uid) =>
              uid == null
                ? null
                : side.field.find((x) => x.uid === uid) || target(foe, uid);
            resolveAttack(side, c, anyT(a.targetUid), true, anyT(a.targetUid2));
          } else
            resolveAttack(side, c, t, !!a.overclock, a.targetUid2 != null ? target(foe, a.targetUid2) : null);
          if (["doubleHit", "splitHit"].includes(defOf(c).fx) && strikeLog.length > 1) attackEvent.strikes = strikeLog;
          strikeLog = null;
          // Public board deltas drive presentation, including shields, splash and KOs.
          B.sides.forEach((s, sideIndex) => {
            const old = before[sideIndex];
            if (s.core !== old.core) attackEvent.impacts.push({side:sideIndex,uid:null,hpDelta:s.core-old.core});
            for (const prior of old.field) {
              const next=s.field.find(v=>v.uid===prior.uid), hpDelta=Math.max(0,next?.hp || 0)-prior.hp;
              const shieldLost=Math.max(0,prior.shield-(next?.shield || 0));
              if(hpDelta || shieldLost || !next) attackEvent.impacts.push({side:sideIndex,uid:prior.uid,hpDelta,shieldLost,shieldBroken:prior.shield>0 && !(next?.shield>0),destroyed:!next});
            }
          });
          events.push({
            type: "damage",
            actor,
            target: a.targetUid ?? null,
            amount: t
              ? Math.max(0, hpBefore - t.hp)
              : Math.max(0, coreBefore - foe.core),
          });
        }
        if (a.type === "attack" && a.overclock) {
          // Non-damaging Overclocks (Pressure Saint's blessing, the Saint's
          // full heal, Vaultback's shield) change the board without an
          // attack impact — surface their own-side effects as support.
          const impacts = diffImpacts(supportBefore).filter((i) => i.side === actor && i.kind !== "damage" && i.kind !== "corrupt");
          if (impacts.length) events.push({ type: "support", actor, uid: c.uid, impacts });
        }
      }
      if(B.breach)checkWin();
      if (B.tutorial && actor === 0) {
        B.lesson ||= {};
        B.lesson[a.type] = true;
        if (a.overclock) B.lesson.overclock = true;
      }
      B.actionCount++;
      B.uidSeq = uidSeq;
      return { ok: true, events: clone(events) };
    }
    function legalActions(actor) {
      const side = B.sides[actor];
      if (!side || B.over) return [];
      if (B.phase === "mulligan")
        return B.mulligans[actor] ? [] : [{ type: "mulligan", indices: [] }];
      if (actor !== B.active) return [];
      const actions = [{ type: "end" }];
      if (B.fractureEnabled && !side.fractured) {
        for (const relic of Object.values(side.relics)) {
          const a = { type: "fracture", n: relic.n };
          if (!legal(actor, a)) actions.push(a);
        }
      }
      side.hand.forEach((n, i) => {
        const d = n === 0 ? SF_SECRET : CARD[n];
        const pool =
          d.t === "P" && PROTO_TARGET[d.fx]
            ? protocolTargets(actor, d.fx)
            : [null];
        for (const t of pool) {
          const allies = d.fx === "overwrite" ? side.field : [null];
          for (const ally of allies) {
            const a = {
              type: "play",
              handIndex: i,
              targetUid: t?.uid ?? null,
              allyUid: ally?.uid ?? null,
            };
            if (!legal(actor, a)) actions.push(a);
          }
        }
      });
      for (const c of side.field) {
        const clear = { type: "clearCorruption", uid: c.uid };
        if (!legal(actor, clear)) actions.push(clear);
        for (const t of side.field) {
          const a = { type: "heal", uid: c.uid, targetUid: t.uid };
          if (!legal(actor, a)) actions.push(a);
        }
        for (const overclock of [false, true]) {
          if (overclock && defOf(c).oc?.k === "ocRewrite") {
            const all = [...side.field, ...B.sides[1 - actor].field];
            for (const t1 of all)
              for (const t2 of all) {
                if (t1 === t2) continue;
                const a = {
                  type: "attack",
                  uid: c.uid,
                  targetUid: t1.uid,
                  targetUid2: t2.uid,
                  overclock,
                };
                if (!legal(actor, a)) actions.push(a);
              }
            continue;
          }
          for (const t of [null, ...B.sides[1 - actor].field]) {
            const a = {
              type: "attack",
              uid: c.uid,
              targetUid: t?.uid ?? null,
              overclock,
            };
            if (!legal(actor, a)) actions.push(a);
          }
        }
      }
      return actions.filter(
        (a, i, arr) =>
          arr.findIndex((x) => JSON.stringify(x) === JSON.stringify(a)) === i,
      );
    }
    function chooseAI(actor, difficulty = "standard") {
      const side = B.sides[actor],
        foe = B.sides[1 - actor];
      if (B.phase === "mulligan")
        return {
          type: "mulligan",
          indices: side.hand
            .map((n, i) => ({ n, i }))
            .filter((x) => (x.n === 0 ? SF_SECRET : CARD[x.n]).cost >= 3)
            .map((x) => x.i),
        };
      const actions = legalActions(actor);
      if (!actions.length) return null;
      if (B.tutorial && actor === 1 && side.turn % 2 === 0)
        return { type: "end" };
      // Use the public starter identity, or infer a style from our own visible cards.
      const counts = {};
      for (const card of [...side.field, ...side.hand.map(n => ({ n }))]) {
        const f = defOf(card).f;
        counts[f] = (counts[f] || 0) + 1;
      }
      const style = (actor === 1 && B.fairness && root.SF_DECKS?.[B.aiDeckId]?.faction) ||
        Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
      function preference(a) {
        if (difficulty === "trial" || B.tutorial) return 0;
        const d = a.type === "play" ? defOf({ n: side.hand[a.handIndex] }) :
          a.type === "attack" ? defOf(target(side, a.uid)) : null;
        if (a.type === "heal" && ["CHOIR", "FIREWALL"].includes(style)) return 4;
        if (!d) return 0;
        const t = target(foe, a.targetUid);
        switch (style) {
          case "FIREWALL":
            if (/taunt|doorWard|vaultShield|summonShield/.test(d.fx)) return side.core <= 15 ? 12 : 5;
            return d.fx === "signalBattery" && side.field.length ? 8 : 0;
          case "GLITCH":
            if (t && /onHitCorr|scrambler/.test(d.fx)) return t.corr ? 2 : 7;
            return /doubleHit|koSignalSteal|onHitSignal/.test(d.fx) ? 5 : 0;
          case "DEEP":
            if (a.overclock && target(side, a.uid).depth) return 8;
            return /sonarBuoy|summonDepth1|crushDepth/.test(d.fx) ? 7 : 0;
          case "CHOIR":
            if (d.fx === "goldenHour" && side.field.length === 3) return 15;
            return /onHitBuffAlly|summonShield|koCoreHeal/.test(d.fx) && side.field.length ? 6 : 0;
          case "SYSTEM": return d.fx === "ocSurge" && side.signal < 3 ? 9 : 0;
          case "REWRITTEN": return /koDraw|attackSignal|noEntry/.test(d.fx) ? 5 : 0;
          default: return 0;
        }
      }
      const score = (a) => {
        if (a.type === "fracture") {
          const urgent = side.core <= 10;
          switch (fractureKind(a.n)) {
            case "mend": return urgent ? 95 : side.core <= 17 ? 19 : -1;
            case "revive": return urgent || !side.field.length ? 72 : 8;
            case "ward": return urgent || side.field.length === 3 ? 38 : -1;
            case "scan": return side.hand.length <= 1 ? 42 : -1;
            case "surge": return side.bw < 2 && side.hand.length && (urgent || side.turn >= 4) ? 32 : -1;
          }
        }
        if (a.type === "end") return 0;
        if (a.type === "clearCorruption") return 2;
        if (a.type === "heal") {
          const t = target(side, a.targetUid);
          return t.corr * 3 + (t.maxhp - t.hp) * 0.25;
        }
        if (a.type === "play") {
          const d =
            side.hand[a.handIndex] === 0
              ? SF_SECRET
              : CARD[side.hand[a.handIndex]];
          if (d.t === "C") return 15 + d.cost * 2;
          if (d.t === "R") return 3;
          const t = protocolTargets(actor, d.fx).find(
            (c) => c.uid === a.targetUid,
          );
          if (["reboot", "sysReboot", "ballast"].includes(d.fx))
            return t ? (t.maxhp - t.hp) * 0.4 + t.corr * 4 - 2 : -1;
          if (
            [
              "amplify",
              "staticCrown",
              "powerSurge",
              "crescendoProtocol",
            ].includes(d.fx)
          )
            return (
              side.field.filter((c) => !c.sick && !c.attacked).length * 9 - 1
            );
          if (["goldenHour"].includes(d.fx))
            return side.field.length === 3 ? 7 : -1;
          if (["emergencyPatch", "secondWind", "deepScan"].includes(d.fx))
            return side.hand.length < 4 ? 12 : 3;
          if (["requiemReverse", "morningLight"].includes(d.fx))
            return side.field.reduce((v, c) => v + c.maxhp - c.hp, 0) * 0.2 - 1;
          return 5;
        }
        const c = target(side, a.uid),
          t = target(foe, a.targetUid),
          d = defOf(c);
        if (a.overclock && d.oc?.k === "ocRewrite" && a.targetUid2 != null) {
          const all = [...side.field, ...foe.field];
          const x = all.find((u) => u.uid === a.targetUid),
            y = all.find((u) => u.uid === a.targetUid2);
          if (!x || !y) return -1;
          let net = 0;
          for (const [u, o] of [
            [x, y],
            [y, x],
          ]) {
            const delta = o.hp - u.hp;
            net += side.field.includes(u) ? delta : -delta;
          }
          return 18 + net * 0.45;
        }
        if (!t && !foe.field.length && !["aoe15"].includes(d.fx))
          return 100 + baseDamage(side, c, null);
        let v =
          10 +
          (t
            ? Math.min(baseDamage(side, c, t), t.hp) * 0.3
            : foe.field.length * 5);
        if (t) {
          const dmg = baseDamage(side, c, t),
            effHp = t.hp + t.shield,
            td = defOf(t);
          let threat = td.atk + (t.buffNext || 0) + (t.tbuff || 0);
          if (["healInstead10", "healInstead15", "smallHours"].includes(td.fx))
            threat += 18;
          if (td.fx === "aoe15") threat += 10;
          v += (Math.min(dmg, effHp) / effHp) * 8 + threat * 0.15;
          if (dmg >= effHp) v += 20 + threat * 0.5;
          if (dmg >= effHp && hasKw(c, "overrun"))
            v += Math.max(0, dmg - effHp) * 0.7;
          if (hasKw(c, "siphon") && side.core < repairCap(side))
            v += Math.floor(Math.min(dmg, effHp) / 10) * 1.5;
        }
        if (a.overclock) {
          v += 7;
          if (d.oc.k === "ocPressure")
            v = side.field.reduce(
              (n, x) => n + Math.min(20, x.maxhp - x.hp) + x.corr * 5,
              0,
            );
        }
        return v;
      };
      const ranked = actions
        .map((a) => ({ a, s: score(a) + preference(a) }))
        .sort((a, b) => b.s - a.s);
      // TWICE-BORN: when the chosen attack comes from the split striker,
      // send the second strike somewhere it is not wasted — a KO snipe, or
      // any live target when the primary would die to the first strike.
      const withSplit = (a) => {
        if (!a || a.type !== "attack" || a.targetUid == null) return a;
        const c = target(side, a.uid);
        if (!c || (defOf(c).fx !== "splitHit" && !(a.overclock && defOf(c).oc?.k === "ocGriever"))) return a;
        const primary = target(foe, a.targetUid);
        if (!primary) return a;
        const taunting = foe.field.some((x) => ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(x).fx));
        const others = foe.field.filter((x) => x !== primary && !bondGuarded(foe, x) && (!taunting || ["taunt", "tauntArmor", "doorWard", "tauntSummonShield", "noEntry"].includes(defOf(x).fx)));
        if (!others.length) return a;
        const dmg = a.overclock && defOf(c).oc?.k === "ocGriever" ? 40 : baseDamage(side, c, primary);
        const snipe = others.find((x) => (a.overclock && defOf(c).oc?.k === "ocGriever" ? 40 : baseDamage(side, c, x)) >= x.hp + x.shield);
        const pickTarget = snipe || (dmg >= primary.hp + primary.shield ? others.sort((x, y) => defOf(y).atk - defOf(x).atk)[0] : null);
        return pickTarget ? { ...a, targetUid2: pickTarget.uid } : a;
      };
      if (
        difficulty === "trial" &&
        ranked.length > 1 &&
        B.actionCount % 4 === 0
      )
        return withSplit(ranked[Math.min(2, ranked.length - 1)].a);
      // At most eight first moves and five continuations. Branches are disposable
      // copies with no access to the real shuffle, opponent hand or future RNG.
      function shortlist(limit) {
        const picks = ranked.filter(x => x.a.type !== "end");
        const list = [];
        const seen = new Set();
        for (const x of picks) {
          const key = x.a.type === "play" ? "play:" + side.hand[x.a.handIndex] :
            x.a.type + ":" + x.a.uid + ":" + !!x.a.overclock;
          if (!seen.has(key)) list.push(x);
          seen.add(key);
        }
        return [...list, ...picks.filter(x => !list.includes(x))].slice(0,limit)
          .map(x => ({ a: withSplit(x.a), s: x.s }));
      }
      if (options.forecast) return shortlist(5);
      if (difficulty !== "expert" || B.tutorial || ranked.length === 1)
        return withSplit(ranked[0].a);
      const view = {
        ...B, seed: 31973, log: [], playerCards: [], uidSeq,
        sides: B.sides.map((sd,i) => ({
          ...sd, hand: i === actor ? sd.hand : Array(sd.hand.length).fill(1),
          pile: Array(sd.pile.length).fill(1),
        })),
      };
      function value(sd) {
        return sd.core * 4 + sd.signal * 1.5 + sd.hand.length * 2 +
          Object.keys(sd.relics).length * 6 +
          sd.field.reduce((sum,c) => sum + 10 + c.hp * .22 + c.shield * .16 +
            (defOf(c).atk + c.pbuff + c.buffNext) * .45 + c.depth * 2 - c.corr * 3, 0);
      }
      function evaluate(state) {
        if (state.over) return state.winner === actor ? 10000 : state.winner == null ? 0 : -10000;
        return value(state.sides[actor]) - value(state.sides[1-actor]);
      }
      let best = ranked[0].a, high = evaluate(view);
      for (const first of shortlist(8)) {
        const sim = create({ state: view, forecast: true });
        if (!sim.dispatch(actor, first.a).ok) continue;
        const after = sim.state;
        if (after.over && after.winner === actor) return first.a;
        const bonus = Math.max(-3,Math.min(4,first.s * .14));
        let result = evaluate(after) + bonus;
        if (!after.over && after.active === actor) {
          const known = side.hand.length - Number(first.a.type === "play");
          for (const second of sim.chooseAI(actor)) {
            if (second.a.type === "play" && second.a.handIndex >= known) continue;
            const follow = create({ state: after });
            if (!follow.dispatch(actor, second.a).ok) continue;
            result = Math.max(result, evaluate(follow.state) + bonus + Math.min(2,second.s * .07));
          }
        }
        if (result > high) { high = result; best = first.a; }
      }
      return withSplit(best);
    }
    function preview(actor, action) {
      const error = legal(actor, action);
      if (error) return { error };
      const sim = create({ state: snapshot() });
      const before = clone(sim.state.sides);
      sim.dispatch(actor, action);
      return {
        sides: sim.state.sides.map((s, i) => ({
          core: s.core,
          coreDelta: s.core - before[i].core,
          field: s.field.map((c) => ({
            uid: c.uid,
            hp: c.hp,
            shield: c.shield,
          })),
          knockedOut: before[i].field
            .filter((c) => !s.field.some((t) => t.uid === c.uid))
            .map((c) => c.uid),
        })),
      };
    }
    function snapshot() {
      B.uidSeq = uidSeq;
      return clone(B);
    }
    if (!options.state) {
      if (!options.decks || options.decks.length !== 2)
        throw new Error("Two decks are required.");
      options.decks.forEach((d) => {
        const e = validateDeck(d, null, { legacy: !!options.legacyDecks });
        if (e.length) throw new Error(e.join(" "));
      });
      B.sides = options.decks.map((d, i) =>
        mkSide(options.names?.[i] || "Player " + (i + 1), d, i === 1),
      );
      B.boons = options.boons || [];
      B.sides.forEach((s) => drawCards(s, 4));
      // A first solo starter match only moves existing cards. Never change deck size,
      // the opponent, a player-built deck or any PvP shuffle.
      const lessons = {
        bulwark:[[1,24,11,4],"Deploy Sentipup for 1 Signal. Equip Signal Battery to charge Vaultback."],
        requiem:[[29,47,37,25],"Loop Leech earns Signal on hit. Fracture Ransom Note for 2 Signal to Overclock Moth.exe."],
        deep:[[52,72,50,61],"Equip Sonar Buoy, then spend Gulper’s Depth on an attack to earn Signal."],
        choir:[[79,110,92,85],"Overclock Surge grants 2 Signal. Play Golden Hour with three creatures to charge Mother of Echoes."]
      };
      const lesson=Object.hasOwn(lessons,options.starter)&&lessons[options.starter];
      if(lesson&&!B.tutorial&&options.aiDeckId&&!B.campaignNode&&!B.trialDeck){
        const side=B.sides[0],pool=[...side.pile,...side.hand];
        if(lesson[0].every(n=>pool.includes(n))){
          for(const n of lesson[0])pool.splice(pool.indexOf(n),1);
          side.hand=lesson[0].slice();side.pile=pool;
          B.starter=options.starter;B.starterGuide=lesson[1]
        }
      }
      if (B.tutorial) {
        const side = B.sides[0],
          all = [...side.hand, ...side.pile],
          opening = [1, 2, 24, 13];
        opening.forEach((n) => {
          const i = all.indexOf(n);
          if (i >= 0) all.splice(i, 1);
        });
        side.hand = opening;
        side.pile = all;
        B.active = 0;
      }
      if (B.boons.includes("shield")) {
        B.sides[0].signal += 2;
      }
      if (B.plusCycle > 0) {
        const foe = B.sides[1];
        foe.signal += B.plusCycle;
        foe.core += 3 * B.plusCycle;
        foe.maxCore = foe.core;
      }
    }
    return {
      state: B,
      dispatch,
      legal,
      legalActions,
      chooseAI,
      preview,
      snapshot,
      damage: (actor, c, t) => baseDamage(B.sides[actor], c, t),
      protocolTargets,
    };
  }
  /* Stable digest of a FINISHED match's final state. v2 (v80) covers ALL
   * gameplay-relevant state: winner, turn counts, Core health, Signal,
   * Bandwidth, fatigue, the tracked statistics, the exact board (field
   * units with uid/HP/max HP/Corruption/shield/Depth and every status and
   * buff flag), hand, pile and graveyard contents, active relics and the
   * once-per-game flags per side. (v1 omitted Signal, Bandwidth, relics,
   * graveyards and most unit state, so distinct end states could share a
   * digest.) The live game stamps digest + DIGEST_VERSION into the match
   * report; the replay tool recomputes it and only calls a report
   * REPRODUCED when the digests match — winner + turn count alone no
   * longer suffice. Pure function of the state; null on malformed input. */
  function finalDigest(state) {
    try {
      if (!state || !Array.isArray(state.sides) || state.sides.length !== 2)
        return null;
      const idOf = (x) =>
        typeof x === "number" ? x : x && typeof x.n === "number" ? x.n : -1;
      const statOf = (s) =>
        s ? [s.dmg | 0, s.core | 0, s.heal | 0, s.absorbed | 0] : [0, 0, 0, 0];
      const canon = {
        v: 2,
        over: !!state.over,
        winner: state.winner == null ? -2 : state.winner,
        sides: state.sides.map((s) => ({
          core: Math.max(0, s.core | 0),
          turn: s.turn | 0,
          signal: s.signal | 0,
          bw: s.bw | 0,
          fatigue: s.fatigue | 0,
          field: (s.field || []).map((u) => [
            u.uid | 0,
            u.n | 0,
            u.hp | 0,
            u.maxhp | 0,
            u.corr | 0,
            u.shield | 0,
            u.depth | 0,
            u.sick ? 1 : 0,
            u.attacked ? 1 : 0,
            u.quar ? 1 : 0,
            u.usedOc ? 1 : 0,
            u.buffNext | 0,
            u.debuff | 0,
            u.amp ? 1 : 0,
            u.tbuff | 0,
          ]),
          hand: (s.hand || []).map(idOf),
          pile: (s.pile || []).map(idOf),
          grave: (s.grave || []).map((g) => [g?.uid | 0, idOf(g)]),
          relics: Object.keys(s.relics || {}).sort(),
          flags: s.flags
            ? [
                s.flags.backupUsed ? 1 : 0,
                s.flags.lastBackupUsed ? 1 : 0,
                s.flags.badbackupUsed ? 1 : 0,
                s.flags.batteryTurns | 0,
                s.flags.sgUsed ? 1 : 0,
                s.flags.ledgerTurn | 0,
              ]
            : null,
        })),
        stats: [statOf(state.stats?.[0]), statOf(state.stats?.[1])],
      };
      const text = JSON.stringify(canon);
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      return h.toString(16).padStart(8, "0");
    } catch {
      return null;
    }
  }
  const DIGEST_VERSION = 2;
  const api = { fractureText: n => fractureText[fractureKind(n)], RULES_VERSION, DIGEST_VERSION, COPY_LIMIT, LEGENDARY_LIMIT, validateDeck, create, finalDigest };
  root.SFEngine = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);


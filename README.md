# SIGNALFALL Eclipse

<img src="dist/icons/eclipse-192.png" alt="Eclipse crest" width="96">

[Play SIGNALFALL Eclipse](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/)

## Interactive battlefields

[Try the sentinel](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?board=network) or [wake the phoenix](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?board=hollow). **Arenas** lets you try every battlefield. Tap the left landmark three times for a stronger reaction. The opposite wall has a sky lantern festival, flywheel, ice spires, harp, tide pearl, hourglass or sunforge. The three relic box designs come from Booster Packs. Tapping a box on the board gives a cosmetic preview and never opens a pack or changes your collection. Reduced motion and sound settings apply.

Both Cores sit in recessed board sockets. The renderer aligns each sculpt's foot to the same plane and adjusts the hovering crystal for the height of the stand. The same placement applies to the profile, Foundry, battle and shatter preview.

In **Core Foundry**, the four metal swatches select gold, silver, copper or obsidian independently of crystal energy. The same housing, metal finish and damage model appear in the profile, battle and shatter preview. Original designs default to gold.

## Relic box contents

Each of the five seals uses the same exclusive card list for its box. Edition One includes 122 cards (0–121, including both Secret Rares), First Transmission includes 13 (122–134), and The Rewritten includes 19 (135–153). The same limits apply to full art, holo, God Packs, first-match boosts and guaranteed Legendaries. Only a non-secret Legendary resets the guarantee for that product. Existing collections stay intact. Check with `node tools/pack-test.cjs`.

## Season 01 · The Hollow Sun

Select **Battle Pass** in the lobby or add `?pass` to the game URL. Season 01 runs from December 14, 2026 at 00:00 UTC through January 10, 2027 UTC. Tier 1 opens immediately. Each 100 XP unlocks another tier, up to Tier 10 at 900 XP. **Missions** tracks five automatic bonuses. **Story** unlocks transmissions at tiers 1, 4, 7 and 10.

Finish a solo battle for 60 XP or win for 100 XP. A completed BREACH attempt adds 25 XP. Each daily objective grants 50 XP and opening a pack grants 25 XP. Conceding grants no battle XP. Earned items remain claimable after the season ends. Use **Try Premium · Free** to test the second track, including earlier tiers, with no purchase or subscription. The client uses local dates and saves. Premium is simulated and has no payment integration.

Open a reward to inspect it, claim it or equip it. Equipped card backs appear on your solo deck. Tap your pilot in a solo battle to use your emote. Tier 8 Premium unlocks all six Penumbra parts. Free Tier 10 unlocks Solar Grave, which shares Crown of Light's adaptive score. Run `node tools/season-test.cjs` to check XP, claims, expiry and save compatibility.

## Core Foundry

Open **Progress & Account → Core Foundry** or use the button in **Player profile**. Choose a crystal cut, energy color, housing, particle field, destruction effect and impact sound independently. Drag the crystal to turn it. Adjust the HP slider and choose **Test break** to preview damage and the final shatter. Use **Mix all** for a combination of unlocked parts, **Reset** to restore the currently equipped design, and **Equip Core** to save it for the profile and solo arena. Choosing an original Core from the profile restores its complete set.

Relay, Ion and Nova parts are free. Eight more sets follow existing Core milestones. Penumbra comes from the Season 01 pass. A BREACH win grants all six parts from the matching boss, including past clears. Locked parts can be previewed. Components never change health, hit areas or battle stats. The equipped design travels with profile exports. Run `node tools/foundry-test.cjs` and `node tools/foundation-test.cjs` to verify customization, geometry and damage.

## BREACH · Weekly solo bosses

[Enter BREACH](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?breach) from Play. Bring a claimed starter or a legal custom deck. New pilots can borrow Bulwark until they have a deck. You start each attempt with 90 Core HP and have up to 12 rounds. The boss starts the week with 1,000 HP. Each defender you KO removes 15 boss HP and blocks 6 damage from the next strike. Damage carries across attempts, including concessions. Save & Exit keeps your current attempt separate from a saved Quick Battle.

Every third boss turn, the boss strikes for 12 damage. At 650 HP it gains 1 Signal per turn and strikes for 18. At 300 HP its defenders also gain 5 ATK at the start of its turns and the strike rises to 24. Block the entire strike to avoid Sable's Signal theft or the Drowned Root's shield.

Griever, Sable, and the Drowned Root rotate each Monday at 00:00 UTC. The previous fight expires at reset. Their Ruin, Echo and Abyss Core skins remain available in Player profile. The first clear for each boss grants a playable Legendary foil with its own art and summon animation. Griever awards Ruin, Sable awards Echo and the Drowned Root awards Abyss. A saved boss Core also unlocks the corresponding print retroactively. No base copy is required. Open Breach to see your rewards or select a Battle print in Collection. Test with `node tools/breach-test.cjs`.

## Battle reactions, replays and backups

Ten rival pairs exchange lines when they meet on opposing sides. The Core sockets crack in stages, pilot portraits react to hits and match outcomes, and a Legendary delivering the final strike gets a skippable finishing sequence. At critical health the phoenix becomes restless. The Black Network eye follows Legendary arrivals and the Frozen Protocol dragon roars as a Core breaks.

In **Player profile → Recent matches**, select **Replay** on a recorded solo battle. Play, pause, step, scrub or switch between normal and double speed. The viewer reconstructs the board from recorded actions and checks the final state before playback. Incomplete or incompatible recordings keep their match reports. Watching a replay never awards progress.

In **Settings**, use **Export backup** or **Share backup** where supported. For automatic guest backups in supported browsers, choose **Link backup file** and select a new, empty file. The link lasts until reload. If another app changes the file, the game stops writing. To transfer progress, save to a synced folder and choose **Import guest backup** on the destination device. This requires a manual import even when the folder syncs automatically. Run `node tools/continuity-test.cjs` to verify replays and backup recovery.

## Core Resonance

[Try the upgrade simulator](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?resonance=preview) or [open your own cards](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?resonance). The simulator gives every card a temporary 50 plays. Choose a card, select a milestone and try Solar or Lunar. Close it to discard the preview.

In Collection or Collector’s Vault, open **Core Resonance**. Each successful play of an owned card counts once in Quick Battle, campaign, trials, Gauntlet and Free Play. All copies share one count. AI plays, attacks, Fracture, friend duels, Draft, Academy, tutorials and arena previews give no progress. Choose **Most played** in Collection to find favorites.

| Plays | Unlock |
| ---: | --- |
| 1 | Ignition lights up the card’s circuit. |
| 5 | Phase foil preserves the previous Vault mastery reward. |
| 12 | Corona opens Solar and Lunar tuning. |
| 25 | Orbit draws a unique constellation for each card. |
| 50 | Total Eclipse adds a pulsing eclipse and illuminated edges. |

Pick **Upgrade card** to apply an earned finish. Switching finishes is free. **Original** removes the frame. Combat rules, stats and rarity stay the same. Friends see the equipped styles in your duel deck. Play counts stay on your device and in exported backups. Use the same browser and profile to continue a local save.

Run `node tools/resonance-test.cjs` for the unlocks, preview isolation, migration and duel styling. `python tools/resonance-audio.py` rebuilds both stereo upgrade cues with NumPy and FFmpeg.

## Battle and collection checks

On a first Quick Battle each starter opens with an early Signal source and a creature with Overclock. The cards come from the regular 20-card deck. A returning player keeps their collection and gets any missing cards from starters they already claimed. Existing saved battles keep their hands. Friend duels compare a fingerprint of the rules and cards. If the two builds differ, the game asks both players to reload instead of starting.

Run `node tools/clarity-test.cjs` to check opening hands, inventory migration, damage after defenses, zero-Signal steals and the training Core. Run `node tools/dice-test.cjs` to check simultaneous match entry, the displayed roll and the first turn.

Run `node tools/starter-balance.cjs 300` to compare all six matchups with alternating initiative and seats. Each column below covers 300 AI games per matchup. The numbers are wins for the first deck listed. Standard uses the base engine. Eclipse enables Fracture and the second-player bonus.

| Matchup | Standard before | Standard now | Eclipse before | Eclipse now |
| --- | ---: | ---: | ---: | ---: |
| Bulwark vs Requiem | 251 | 115 | 267 | 143 |
| Bulwark vs Deep | 145 | 157 | 126 | 136 |
| Bulwark vs Choir | 237 | 102 | 257 | 150 |
| Requiem vs Deep | 67 | 155 | 43 | 136 |
| Requiem vs Choir | 163 | 176 | 177 | 166 |
| Deep vs Choir | 202 | 111 | 257 | 121 |

These figures compare deck recipes under the same engine, seeds and AI. They do not predict human win rates.

The December 21 pass swaps four starter cards. Bulwark trades Emergency Patch for Wardhound. Requiem trades Bad Backup for a second Duplex Wraith. Choir trades both copies of Amplify for Glass Cantor and Psalm Weaver. Deep is unchanged. Players who already own a starter receive the new cards and keep the old ones. Lattice Stag moves from 30 ATK and 70 HP to 20 ATK and 80 HP, because Expert play used it to win races with Bulwark. The corruption trial in the Academy uses the new numbers.

A second pass measured every card in random custom decks at Standard and Expert, then changed the ATK and HP of 25 creatures. Abilities and costs stay the same. Creatures in play in a saved battle keep their HP.

| Weaker | Before | Now |
| --- | ---: | ---: |
| Twin Paradox | 25/65 | 20/65 |
| Nullharvest | 40/130 | 40/120 |
| Trench Hunter | 25/70 | 25/60 |
| Crushbehemoth | 25/120 | 20/115 |
| Grandfathom | 35/145 | 35/125 |
| Sandbox Golem | 25/95 | 20/90 |
| Archive Titan | 30/120 | 30/105 |

| Stronger | Before | Now |
| --- | ---: | ---: |
| Aegis Acolyte | 25/65 | 30/70 |
| Heliodor | 40/120 | 45/125 |
| Requiem Prime | 45/110 | 45/130 |
| Pressure Saint | 30/125 | 40/140 |
| Glass Saint | 20/55 | 25/65 |
| Vesper Knight | 30/85 | 30/95 |
| Saint Frequency | 30/115 | 40/135 |
| Kernel Bot | 10/50 | 15/55 |
| Cache Wraith | 20/60 | 25/65 |
| Rootkit Hydra | 25/100 | 30/100 |
| Low Band Pilgrim | 15/55 | 20/60 |
| First Harmonic | 25/70 | 25/90 |
| Answering Chorus | 25/75 | 25/90 |
| Sable, First Revision | 40/85 | 45/100 |
| Subject Zero | 55/70 | 60/130 |
| Seamworker | 20/50 | 25/55 |
| Margin Walker | 25/55 | 25/65 |
| Copy Of A Copy | 20/80 | 25/95 |

## Friend duels

[Practice both sides](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/duel.html) without changing your profile. Choose an opening hand for both Relay and Nyx. Relay goes first. On a phone, switch seats using the names at the top. Reset restarts the same deal.

[Play Together](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?duel) opens the live lobby. Both players need a deck. One chooses **Create Duel**, the other enters the six-character code and chooses **Join Duel**. Keep both pages open. The host supplies the battlefield. Open **Duelists** during play to see the equipped portraits, frames, titles and Core styles. Rematches alternate first player.

These are unranked, peer-to-peer games. Both peers receive the decks and run the same rules locally. Play with people you trust. The interface hides the opponent’s hand, but the client can reconstruct it. Cosmetics come from local profiles. The game records results on each device and awards no currency or mastery.

Run `node tools/friend-test.cjs` for synchronized matches, guest perspectives, damage and disconnect safeguards. To rehearse locally, open `?duel&p2ptest` in two tabs of the same browser. That mode substitutes BroadcastChannel for PeerJS and still records local results. Use the practice preview for a save-free test.

## Adaptive soundtrack

[Open the soundtrack preview](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/battle.html?score) or choose **Settings → Battlefields → Adaptive soundtrack**. Play demo cycles through a battle and its victory ending. Use the Core HP slider or tap a section to audition damage and recovery. Test duel restores the actual Core values. Preview HP and sound preferences stay local to the preview.

The lower remaining Core percentage controls both players’ musical intensity. Each arrangement follows its own tempo and key. The following values assume a 30 HP Core.

| HP | Section | Arrangement |
| --- | --- | --- |
| 30–21 | Tension | Atmospheric synths and fragments of the arena melody |
| 20–11 | Drive | Distorted bass and heavy percussion |
| 10–6 | Metal | Layered guitars, drums and brass |
| 5–1 | Critical | Heartbeat, alarm and synthesized choir |

Musical parts stay on one clock and crossfade at eighth-note boundaries. Victory restates the arena melody with a major-key ending. The Music slider controls the score and its ending. Existing defeat, draw and fallback cues use the effects slider.

Run `python -B tools/adaptive.py` to regenerate the 30 new recordings. Run `node tools/adaptive-test.cjs` to check audio, thresholds, phase alignment, recovery, cancellation and fallback. Rebuild the offline inventory after changing files.

## Dynamic battlefields

[Browse all eleven battlefields](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/battle.html?fields). Select Listen to start the music and ambient sound. Test duel starts a turn-five encounter on an unlocked home arena. Mode exclusives activate in their respective modes. Arenas returns to the gallery. Test matches leave saved games and progression untouched.

In the main game, open Settings → Battlefields or visit your profile. Equip an unlocked battlefield to use it in the Eclipse arena. Existing career progress counts. Direct friend duels use the host’s equipped battlefield.

| Battlefield | Unlock | Music |
| --- | --- | --- |
| Relay Harbor | Standard arena | Signal Collapse |
| Eclipse Citadel | Win five battles | Signal Collapse |
| The Black Network | Play one match | Blackout Sequence |
| Frozen Protocol | Open three packs | White Silence |
| Celestial Firewall | Win three battles | Crown of Light |
| The Drowned Grid | Play ten matches | Below the Signal |
| Singularity | Clear Network Recovery | Event Horizon |
| Solar Grave | Claim free tier 10 in The Hollow Sun | Crown of Light |
| Rift Crucible | Breach only | Blackout Sequence |
| Root of Memory | Network Recovery only | Below the Signal |
| Astral Vault | Relic Draft only | Event Horizon |

Run `node tools/fields-test.cjs` to verify arena unlocks, assets and preview saves. Run `python tools/fields.py` from the repo root to render the new audio with NumPy, SciPy and FFmpeg. Regenerate the offline inventory with `node tools/offline.cjs` after changing assets.

## Test Legendary summons

[Open the summon gallery](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/battle.html?summons) to try all 19 entrances from either side. Select a card, then use Replay, Next or All summons. Preview plays leave saves, progress and rewards untouched.

In the Eclipse arena, choose Full, Quick or Off under Legendary summons in Settings. Press Skip or Escape to return to the match early. Disabling motion keeps a still portrait and caption. Each duelist controls their own animation and audio settings. Run `node tools/summons-test.cjs` to check the roster, effects, media, settings and slot placement.

[Check Sable and Griever](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/battle.html?summons=voices) puts their two new male voices first. The gallery reads “Voice test 04” with this release. [Sable](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/audio/sable-v4.mp3) and [Griever](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/audio/griever-v4.mp3) use separate neural performances. Sable speaks American English. Griever delivers the last word in a low growl. The arena and Vault play the same MP3s. The older numbered filenames also contain the new audio. Summons use the first 3.5 seconds of the original animated footage at its native resolution. Run `python tools/summon-masters.py /path/to/SIGNALFALL` with FFmpeg to rebuild them from the original repo. The small card loops remain separate.

## Test a Core finisher

[Play the final blow](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/battle.html?finishers) in the arena. Pick the crystal that will break, choose Victory or Defeat and press Play final blow. Replay repeats the same ending. Choose Core returns to the picker. This preview ignores the suspended Free Play match, suppresses writes and grants no rewards. The violet enemy finish is called Void in the preview.

In a normal Eclipse arena duel, a lethal hit triggers a skippable close-up of the damaged Core. Cinematics and motion must both be enabled. Concessions, nonlethal outcomes and Academy exercises do not trigger this camera. Run `node tools/finisher-test.cjs` for the choreography, style and preview checks.

## Learn to play

Open [Training Academy](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?learn=academy) for 21 exercises on the Eclipse battlefield. First Contact takes you from your first deployment through the final Core strike. Guided exercises use loaned cards and save a checkpoint on this device. Tactical trials accept alternate solutions and record your best hint count.

[How to Play](https://cyberlopz.github.io/SIGNALFALL-Eclipse-/?learn=guide) includes a practice strike, card examples and a searchable keyword list. Open the book during a local match to pause the AI and review a rule.

## Core collection and match results

Open **Player profile → Core collection** to preview a finish. Choose **Equip Core** to display it on your profile and in the Eclipse arena. Relay is available immediately. Earn Ember with your first recorded win, Aurora by opening five packs across any sets, Rift at ten recorded matches, Lotus by completing Network Recovery and Corona with 25 recorded wins. Existing profile totals count. Free Play and Gauntlet have a separate record. Finishes do not change stats or hit areas.

Choose **Match details** after a duel to compare both pilots, review the battle log and see any rewards. Run `node tools/verdict-test.cjs` to check outcome text, unlocks and old saves.

## Install on a phone

**Moving an existing installation**  Open the new play link in the same browser and profile. If your old app still opens, export a backup in Settings before replacing its shortcut. Check your collection at the new address and import the backup if needed. Keep your browser data. Install from the new address and download the offline files there.

1. Open the play link directly in **Safari on iPhone** or **Chrome on Android**.
2. On iPhone, tap **Share → Add to Home Screen**. Enable **Open as Web App** if shown and tap **Add**. On Android, choose **Install app** or **Add to Home screen** in Chrome's menu.
3. Launch Eclipse from the new icon. For offline solo matches, open **Progress & Account → Install & offline play → Download game**. Keep it open on Wi-Fi until it says **Saved for offline play**. The download is about 130 MB. Use **Retry download** if the connection drops.

Progress stays in this browser or installed app. Install before starting a long campaign. Clearing site data can erase your saves. Friend matches require an internet connection.

## First playtest

Start with Quick Battle. Check that the dice roll begins on the battlefield, drag a card from your hand to deploy it, and try a Core attack. Visit Booster Packs, open a relic box, select the middle pack, and reveal the cards one at a time. When reporting a bug, include your phone model, browser, orientation and the action just before it happened.

A separate web edition of Ryan Lopez-Dunn's SIGNALFALL. The original card definitions, engine, paintings and motion footage are from CyberLopz/SIGNALFALL. The new arena, frontend, card treatments, particle renderer and music are specific to Eclipse. The source project remains independent.

## Play and develop

Run `python -m http.server 8000 --directory dist` from the project root and visit [localhost](http://localhost:8000/). For phone installs, use the HTTPS play link. Opening an HTML file directly from an extracted ZIP does not enable installation.

After changing any file in dist, run `node tools/offline.cjs` with Node 22 or later, then `node tools/offline-test.cjs`. Commit the generated dist/sw.js alongside the changes. Publish the contents of dist at the root of the gh-pages branch. Keep .nojekyll in the published build. The same command stamps dist/version.js and dist/version.json, so publish both. The badge on the home screen compares them to show Latest version or Tap to update. A new worker downloads while the game is open and takes over once it is ready. Reload or reopen Eclipse to see the update, and reopen the offline panel to check for new media.

The home screen in dist/index.html brings the original menu, player profiles, collection economy, crafting, campaigns, daily rewards, rulebook and Academy into Eclipse. Profile progress lives in browser storage. The Account & Sync screen points to the original backup tools. The static edition has no connected account or trading backend. Direct friend play requires two clients, PeerJS signaling and working WebRTC connectivity. No real-money checkout is connected.

Quick Battle, Faction Trials, full training and Network Recovery share a live engine through dist/lobby/hub.js with dist/battle.html. The host logs the moves, applies rewards and saves after actions. Scripted exercises run inside the local Eclipse arena with a separate practice engine. Direct friend duels use the Eclipse arena when both peers support it. Older peers and server rooms retain the original board.

Free Play has its own eclipse2- save and unrestricted Deck Lab. With no suspended duel it opens on an authored turn-five encounter. New duel starts a shuffled game with a mulligan. Eclipse Gauntlet locks one deck for four encounters and uses the Free Play save. The original career backup does not include the separate Free Play save.

## Controls

Drag to deploy or attack. When the rival has no defenders, drag a ready creature onto the violet crystal, or select your attacker and tap the crystal. The enemy portrait remains a shortcut. Tap your Core to inspect your status. Tap a card to show actions and target predictions. Use the info button or right-click to inspect a card. Select the enlarged card to flip it. E ends a turn, Escape cancels targeting and number keys select cards. Settings control music, effects, cinematics, animation and AI speed.

## Assets and checks

- dist/engine.js and dist/cards.js contain the shared rules and card database.
- dist/arena.js manages input, presentation, AI turns, deck editing and save state. Physical slot selection is independent of engine field order.
- dist/foundation.js renders both 3D crystals in the Eclipse arena. Each breaks into 14 Voronoi cells based on current HP relative to maximum HP. Repairs reverse that damage. Reduced motion shows the current state immediately. Run `node tools/foundation-test.cjs` to check the solids and damage transitions.
- dist/effects.js projects 3D facets and renders combat particles. dist/sound.js mixes the soundtrack and effects in Web Audio.
- Run `node tools/academy-test.cjs` to exercise the 21 solutions, saved checkpoints and clean clears.
- Run node tools/validate.cjs from this directory with FFprobe available. It checks art and media and simulates all starter pairings with snapshot restores and damage preview assertions.
- Run python tools/score.py with NumPy, SciPy and FFmpeg to regenerate the original menu music and effects. Run python tools/collapse.py for the 148 BPM combat theme and new attack sounds.
- All 19 Legendary cards have motion loops. Cards 38, 62, 63, 86 and 133 use the loop for their cinematic with the combat effects. The remaining 14 use dedicated attacks.
- Font licenses are in dist. Retain original artwork and motion asset rights notices when distributing.


## Fracture, Vault and Draft

In the local Eclipse arena, each pilot can shatter one equipped relic per match. The pilot loses that relic's passive effect. The Fracture panel describes the effect and any unmet conditions. Low Core HP drives visual and audio layers at 20, 10 and 5 HP. Legendary entrances and finishers use the existing cinema and reduced motion settings.

The Collector's Vault stores display choices, mastery counts, crowns and the current draft in browser storage alongside the profile. Version 3 career backups include play counts, Resonance finishes, alternate art choices, showcase pins and theme, crowns and active draft runs. Older backups leave the extra local Vault and Draft fields intact where possible. Five plays of an owned card outside Draft unlock a cosmetic foil. Five cards with alternate artwork also support switching the art. Draft cards expire at the end of a run. Scripted Academy exercises and friend matches retain the standard rules.

Run `node tools/fracture-test.cjs` for Fracture, draft persistence, deck and media checks. `python -B tools/legends.py` reuses the Sable and Griever masters and regenerates the rest of the synthetic voice bank, danger layers and cinematic cues with NumPy, SciPy and a Flite-enabled FFmpeg.

To render the two standalone lines, run `python tools/character-voices.py /path/to/models` with FFmpeg, SciPy and kokoro-onnx 0.6.1. Use [Kokoro v1.0](https://huggingface.co/hexgrad/Kokoro-82M) with [kokoro-v1.0.onnx and voices-v1.0.bin](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). The site ships the finished clips only. When recasting, change the version in the render script, card metadata and cue bank together and run `node tools/offline.cjs` after export.

## Booster covers

The three finishes have five illustrated prints each. The print gallery in Relic Vault can be browsed without an unopened pack. The featured art is cosmetic and has no influence on the six pulls. The selected image is reused for the flight from the case and the foil tear.

The cover catalog in dist/lobby/covers.js pairs each seal with a card number per edition. Run `node tools/print-covers.cjs` with @napi-rs/canvas and sharp installed to rebuild the fifteen WebP textures from the foil sheet, original character art and bundled fonts. Run `node tools/pack-test.cjs` and `node tools/hover-test.cjs` to verify the catalog, selection, economy and audio behavior.

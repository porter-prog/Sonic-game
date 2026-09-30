# PROGRESS

## Summary
A complete, playable low-poly 3D Sonic open-zone game ("Emerald Plains Zone") running in the browser via three.js.
The zone is ~2 km across and is **completely fixed**: terrain uses a constant seed (1991) + authored landmarks; every
object placement is authored or uses a fixed-seed generator. Nothing changes between sessions except your progress.
(The only use of `Math.random` is for cosmetic particle spray, which never affects gameplay or the world.)

## Architecture
| File | Role |
|---|---|
| `src/game/utils.ts` | fixed-seed RNG, value noise, math, segment/polygon helpers |
| `src/game/terrain.ts` | authored heightfield, exact triangle height sampling, terrain mesh, region names, map image |
| `src/game/layout.ts` | THE ZONE: every ring, spring, rail, loop, enemy, collectible, challenge, NPC |
| `src/game/world.ts` | colliders + spatial grid, rails/loops (`Path`), trees/rocks/flowers, decorations, sky |
| `src/game/models.ts` | low-poly procedural models (Sonic, badniks, NPCs, Chao, gimmicks) |
| `src/game/game.ts` | engine: physics, player states, entities, boss, cyloop, challenges, camera, HUD data, maps |
| `src/game/audio.ts` | WebAudio synth SFX + fixed chiptune |
| `src/game/input.ts` | keyboard / mouse / pointer-lock / gamepad |
| `src/game/save.ts` | save schema, migration, missions |
| `src/components/HUD.tsx`, `src/App.tsx` | UI overlay, menus |

## Zone landmarks
Emerald Plaza (hub, shrine, Chao garden, Tails) • Mt. Aurora (summit rail, Knuckles) • Sky Spire + sky islands •
Windy Mesas • Colossus Arena (boss) • Crystal Lake (water running, island emerald) • Pinball Meadow (bumpers, fans, balloons) •
Ancient Ruins (pillar climb) • Whispering Forest (blitz) • Sunset Coast (pier, coastal rail, Amy) • 4 Towers • secret ocean islet.

## Changelog
- v1.0 Foundation + all core systems + zone content.
- v1.1 Missions (20), ghost replays, speed lines, tutorial panel, ring milestones.
- v1.2 Light Speed Dash, sky dome + animated water, fireflies, grind SFX, idle animation, speedrun stat,
  bug fixes (homing bounce cut by jump release, rail endpoint re-attach loop, instanced-mesh culling, Ctrl+W hazard).
- v2.0 Alive Cast & Social Sandbox Update:
  - Added `src/game/social.ts` and `src/game/dialogDb.ts` with 12 playable/interactable Sonic characters (Tails, Knuckles, Amy, Shadow, Dr. Eggman, Rouge, Metal Sonic, Big & Froggy, Blaze, Silver, Vector, Cream & Cheese).
  - Built interactive branching dialogue & choice system (`[1-9]` keys or click), per-character affinity (`-100..+100`), dynamic titles, and Chronicles log.
  - Added live 3D Character Duels ("Beat their ass" mode) with Rival Boss HP bar, projectiles, knockouts, and win counters.
  - Added the Master Emerald & Altar at Mountain Base: trick Knuckles with 5 schemes or defeat him to steal the Master Emerald, carry it on Sonic's back for Master Overdrive, frame Rouge/Eggman, or fence it to Eggman/Rouge/Shadow.
  - Added Amy Marriage & Divorce arc (alimony, Chao custody), Sonadow Romance arc (Confess -> Boyfriends -> Chaos Husbands + Chaos Control `[G]`), and Eggman Empire Alliance (Badnik truce, 5 Imperial Ranks, Orbital Laser `[G]`, or betrayal).
  - Added 3D Companion follow/assist system, 3-way Companion Crossover Banter, 3D overhead speech bubbles, and live Zone Comms gossip.

- v3.0 Interactive RPG Update:
  - Replaced the flat one-line-after-another dialogue with a real **tree engine**. Options can nest into sub-choices, so
    characters can ask questions back ("Do you want to get punched into orbit?" → *Yes* → you get launched for real).
  - Added a compact **effect DSL** so authoring hundreds of *mechanical* actions is cheap. Tokens like
    `r+50 b sp sh iv L P q Z N F K B $ c tp W T M D S H E X R C G g Ge Gr Gs f !` map to real gameplay changes.
  - Authored 6 content packs (`actsA.ts` … `actsF.ts`) of branching actions for all 12 characters, plus the existing
    topic/flirt/roast pools — the dialog footer and pause menu show exact discovered/total counts at runtime.
  - Options are paged 7 at a time so the 9-slot layout is preserved (7 actions + More/Back + Close).
  - Added **AFFAIRS**: NPCs walk over to visit each other and hold two-sided conversations in the world.
  - Fixed: chatter repetition & readability, long-label clipping, fake "dialogs seen" counter, and the
    Master-Emerald-survives-death bug (it now drops back to the altar).

- v4.0 Combinatorial Content Engine:
  - `src/game/genActs.ts` deterministically generates content by crossing a 55-entry world SUBJECT database with
    hand-written per-character VOICE template sets — no randomness, identical every session.
  - Per character: ask-about trees (52 × 3 acts), 24 mechanical requests, 10 dare trees, 10 story chains,
    24 compliments, 15 insults → ~290 actions each, ~3,900 total (~2,800 mechanical), plus 528 generated
    NPC↔NPC banter exchanges and 30+ barks per character. Total unique line count ~10,200 (live-computed, shown in UI).
  - Root dialog menu reorganized into categories to keep the 9-slot layout usable; `[0]` is Back, `[8]` is More.
  - Night behavior: some characters sleep after dark, others become night owls.

- v4.1 Living-World RPG Update:
  - 12 quest chains with live objective tracking (region/speed/stat-delta checks), HUD tracker, rewards, missions.
  - Dynamic "Current events" dialogue topics generated from actual world state (emerald holder, marriages, factions,
    collection progress, latest headline) voiced per character.
  - 20 fixed-stance debates per character with agree/argue/bet branches (bets only pay against dissenters).
  - Physical night routines: sleepers walk home and lie down; Shadow & Rouge patrol at night.
  - Counters (live in pause menu): ~5,000 total actions, ~3,000 mechanical, ~12,000 unique lines.
  - Fixes: missions array truncation, Back/More key clash.

- v5.0 Mini-RPG Restructure:
  - Added a real inventory (22 item types) and a persistent buildable/raidable world (10 structure types with HP).
  - Dialogue options are now **requirement-gated**: item counts, ring counts, relationship thresholds, emerald ownership,
    existing structures, Tornado level, faction and war state. Unmet options are hidden; attempted ones fail with a reason.
  - Mini-snap lines are per-character and deliberately unequal — who gives rings, shields, gadgets, gems, shards,
    fish, charms, cores, cookies or flowers is unique to each character, and enemies refuse (with occasional gags).
  - Super actions now include construction, raiding, war declaration/truce, time reverts, Metal Sonic theft/reversion,
    the 3-level Tornado upgrade with flight and air-bombing, and every Master Emerald transfer.
  - Structures exist as real 3D buildings that can be smashed by stomping or bombed from the Tornado; hostile
    turrets shoot Sonic while at war.
  - HUD shows inventory and structure HP; 8 new missions track building, war and theft.

- v6.0 Dialogue Fix Pass + Mechanics:
  - Fixed the requirement system (recursive gating + selection-time checks with in-character refusals), the
    stale-menu bug, ring-less builds, unpersisted structures, the empty HUD inventory, duplicated chili-dog
    state, random robbery loot, and the fake time-revert.
  - Options are now colour-coded by what they do (quest / super action / receive / give / story / fight / gag /
    branch / talk / locked) with a legend under every conversation and the reason shown on locked options.
  - Added mood, loans & debt, barter, bribe/threaten, promises, persuasion checks, reputation, reactive greetings,
    structure perks, autonomous war escalation and a closed parts/core economy.

- v7.0 Autonomous Builders & the Egg War Machine:
  - Fixed the item-token parser that broke all trading, and made every exchange all-or-nothing.
  - Houses became real homes with interiors, furniture, resident routines, a shared stash and six activities.
  - The Tornado became an actual flyable aircraft with a chase camera, landing, bombing and air-mail contracts.
  - Tails and Eggman now build for themselves on their own schedule; third-party construction costs a contract fee.
  - Eggman mines parts, sells them, builds Eggmobiles/Walkers/Carriers and sends them at characters and their homes;
    victims fight back and friends rally when outnumbered.
  - Eggman declares war himself at −80 affinity, and Sonic can now demolish buildings and machines with his own moves.
  - Added a dozen new non-construction super actions (pacts, patrols, festival, bounty, heists, foresight, pleas).

- v9.0 Defence Doctrine & Living Island:
  - Eggman now garrisons before he attacks, prioritising Base → Factory → Mine → Turret, and rotates idle units
    to whichever installation is most damaged. Raids are blocked while troops are on defence.
  - Repair robots maintain his empire from Tier 2 bases; guard badniks can be posted at every installation.
  - Troop priorities (defend/patrol/hunt/withdraw) are controllable through Eggman dialogue.
  - Chaos Emeralds spawn at fixed-seed random dry-land positions, several guarded by characters who must be
    befriended or defeated first.
  - Characters roam the island, battle Egg machines, may find emeralds before Sonic, and dying costs Sonic all
    rings and emeralds before he respawns at Tails' home.
  - No construction on water/underwater; the Tornado lives on the Workshop runway and needs Tier 2 first.
  - The Workshop is a walkable hangar with furniture and a Tier 4 defence turret.

- v10.0 Emerald Economy & Low-Profile Empire:
  - Sonic carries emeralds for a stacking boost-regen bonus, or banks them with Tails at the workshop where
    Eggman must raze the whole building to reach them.
  - Eggman is observation-bound: he learns an emerald's location only when he or a robot is near its holder,
    then decides whether seizing it is worth the risk now or later.
  - His industry multiplies by 1.6 per captured emerald and ×6 with the Master Emerald, which floats visibly
    above his Eggmobile and provokes Knuckles and Rouge.
  - Low-profile mode suppresses all aggression and dismantles installations near character homes.
  - Base assembly is deliberately slow and tier-gated (T1 badniks, T2 Eggmobiles, T3 Walkers); factories and
    emeralds remain the real accelerators.
  - Machines carrying stolen emeralds show them visibly and drop them when destroyed.
  - Eggman is the only directly attackable character and now sleeps in his base (his villa is removed).
  - Characters follow personalities: homebodies, Rouge's/Knuckles' treasure hunts, night curfews and visits.

- v11.0 Bug-fix & Delivery Pass:
  - Recovered from a truncated game.ts and rebuilt the whole tail (entity updates, boss, cyloop, HUD, animation, camera, maps).
  - Character travel is now walk-based everywhere; teleporting is reserved for genuinely stuck actors.
  - Character-held emeralds: keep, walk to plaza, trade, or drop on defeat.
  - Eggman's emerald delivery is physical: a visible courier robot walks the gem to his base; shooting it down recovers it.
  - Observation replaces omniscience for Eggman, and his vault assault is gated behind real power.
  - Eggman sleeps at his base, and his villa is fully removed.

- v13.0 Posture, Patrol Squads & Workshop Access:
  - Tails now builds the Tornado himself once his runway tier exists (real construction job, parks on the apron).
  - Eggman switches to a defensive posture when starved: no raids, 2-unit patrol squads around Base/Factory.
  - Guard badniks are genuine perimeter defenders (pair per installation, chase only inside the post radius,
    replaced by a standing base).
  - Workshop hangar is enterable via [E], with interior prompts and an in-world Tails conversation.
  - Eggman's unbankable emeralds orbit him visibly with the 20% carry speed; destroying the courier reclaims them.
  - Puzzle seals and character guardians now raise Eggman's attack risk, so he waits instead of wasting machines.
  - New "retake the Master Emerald" super action: all friends march on the base, 60s ×2 damage assault with timer.

- v14.0 Warp Death Bug, Emerald Pedestal & Full Prompt Audit:
  - Menu warps no longer run the death routine; new penalty-free `warpTo()` with structure-aware safe landing.
  - Banked emeralds moved out of the workshop into a dedicated **Emerald Pedestal** structure that the workshop
    shields; the hangar must fall before the pedestal can be cracked, and cracking it scatters the gems.
  - Workshop interior is genuinely walkable (doorway + furniture colliders); duplicated vault-loot block removed.
  - Characters now fight Egg machines on sight in every state; Eggman auto-posts guard badniks during war.

### v14 audit of the standing design prompt
| Clause | Where it lives | State |
|---|---|---|
| Defend before attack; Base > Factory > Mine priority | `mustGuard` + `priority()` in `updateStructures` | done |
| Defend mines when short on resources / last mine | `mineList.length === 1 \|\| eggmanParts < 18` | done |
| Rotate troops, patrol groups, order to attack | `threatened` rotation, starving patrol squads, `ORDER:` tokens | done |
| Never build on water/underwater | `structSite` (y ≥ 4 + corner checks) + `buildStructure` re-validation | done |
| Tails/Eggman repair buildings personally | `queueRepairJob` → 24s walk-and-repair job | done |
| Repair robots from Base T2 fix buildings and robots | `repairRobots` picks damaged posts first, then wounded units | done |
| Small badniks guard his buildings | `postGuard` + `guardOf` perimeter AI (chase only inside 26u) | done |
| Emeralds in random (fixed-seed) places | `emeraldSpots()` seed 777 | done |
| Robots locate then capture emeralds | unit observation ≤75u → risk check → `hunt` order → visible courier | done |
| Some emeralds guarded / puzzle-sealed | `emeraldGuardId` (Shadow/Blaze/Silver walk to them), `puzzleLocked` glyph seals | done |
| Characters roam, beat robots, collect emeralds | unified roam + on-sight combat + claim logic | done |
| Death costs rings/emeralds, respawn at home | `respawn()` drops carried gems at the death spot, wakes at Tails' home | done |
| Characters rally against raids | rally on outnumbered **or** struggling victim | done |
| Tornado only on the runway; Tails builds it himself | `queueBuildJob("tails","tornado")` after runway tier | done |
| Final workshop tier has a defence turret | `workshopTurret` at T4, engages units within 70u | done |
| Workshop walkable with furniture | wall colliders + doorway, bench/cot solids, interior props | done |
| Homebodies stay home unless attacked | tails/big/knuckles/cream gate | done |
| Rouge roams her + Knuckles' area; hunts on theft | corridor anchor + `masterHunt` | done |
| Knuckles hunts the stolen Master Emerald | `masterHunt` + `updateMasterHunters` | done |
| Others roam, night curfew, visits/trades | `curfew`, visit targets, emerald hand-offs | done |
| Characters keep / bank / trade / lose emeralds | `npcEmeralds`, plaza banking, visit trades, KO drops | done |
| Eggman emerald boost per gem; sleeps in base; no house | `power` multiplier, base curfew, villa auto-removed | done |
| Eggman roams only desperate/confident, else sends robots | `eggmanRoam` gates | done |
| Knowledge only via observation, then risk decision | `emeraldSightings` + `eggmanEmeraldDecision` power-vs-risk | done |
| Sonic keeps emeralds (+regen) or banks at plaza | `carriedEmeralds` regen, pedestal banking | done |
| Eggman must destroy the workshop to reach them | pedestal shield while hangar stands | done |
| Base builds robots very slowly, tier-gated | `baseProduction` 260→190→155s, T1 badniks only | done |
| Eggman attackable without dialogue | `touchEnt` npc branch | done |
| Emeralds kept at base or carried (20% speed), visibly | `emeraldVault` rack, `eggmanPocket`, courier gems | done |
| Master Emerald: +500%, powers carrier cannon, very risky | ×6 power, green ×5 laser, Knuckles/Rouge/Sonic response | done |
| Low profile: no attacks, no builds near homes | `lowProfile` + 180u home exclusion | done |

## Status
- v12.0 Strategic Emerald War & NPC Mortality:
  - Eggman now keeps hard Base/Factory/Mine garrison reserves; only surplus troops attack. Per-building production
    timers create Motobugs/Eggmobiles/Walkers slowly at bases and heavy units faster at factories.
  - Scouts physically observe, evaluate risk, drive to an emerald, visibly carry it, and deliver it to a real base.
  - NPCs own/trade/bank visible emeralds, collect rings, lose all valuables on defeat and respawn at home.
  - Sonic's emeralds orbit visibly; his death drops only carried gems while Tails' bank remains safe.
  - Master Emerald power changes Egg Carrier laser visuals/damage; Knuckles and Rouge physically hunt holders.
  - Fixed direct Eggman attacks, vault target selection and real emerald puzzle cages.

- v8.0 Tiered Architecture & Egg Empire Simulation:
  - Every structure now has a unique procedural model. Workshop tiers visibly add hangar → runway → palms → lab;
    Egg installations gain command towers, drills, processors, assembly wings, foundries and twin guns.
  - Tails/Eggman have persistent private economies and physical travel/construction jobs. Eggman’s strict dependency
    graph is Base → Mines/resources → upgraded Base → Factory → heavy units/Carrier/Colossus.
  - Heavy “Carrier” renamed Egg Tank; true Egg Carrier is a unique huge flying fortress with one-instance limit and laser.
  - War reset fixed: beating Eggman or dismantling the campaign sets affinity/mood to 0 and forces truce.
  - HUD simulation data moved under minimap into quiet feed + closable Attacks/Buildings panels.
  - Dialogue now has dedicated Talk, Raid/Rob/Destroy and Egg Empire tabs with many new mechanical super actions.

All CORE systems implemented and building. EXPANSION systems listed in TASKS.md implemented.
Verified: production build passes. Runtime verified by code review (no browser available in the build environment).

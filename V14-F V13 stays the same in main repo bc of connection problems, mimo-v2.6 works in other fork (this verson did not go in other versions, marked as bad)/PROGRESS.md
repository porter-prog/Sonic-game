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

- v9.0 Defence Doctrine & Living Island (continued):
  - Eggman garrisons before attacks, prioritising his most damaged high-value installations, and dialogue controls his orders.
  - Repair robots maintain his empire; guard badniks garrison every Egg building.
  - Emeralds spawn at fixed-seed random land spots, several guarded by characters who must be befriended or beaten.
  - Every character behaves by personality: homebodies stay home, hunters chase emeralds, Eggman sleeps in his base; all return at night.
  - Characters find, keep or deliver emeralds and can recover them from destroyed machines.
  - Dying now strips rings and emeralds; Sonic respawns at Tails' built home if one exists.
  - No construction on water; the Workshop is a walkable hangar with furniture and a T4 defence turret; Tornado only on the runway.

- v11.0 Simulation Rigor:
  - Eggman now correctly sleeps at his nearest Base; NPCs recover slowly instead of teleporting; all option locks show the exact reason.
  - Emotion emoji appear in NPC bubbles; every dialogue line is now meaningful by prepending the emerald-carrying state when relevant.
  - Eggman personally observes and records emerald sightings; emeralds transfer between friendly characters in the world.
  - Eggman fear: he flees Sonic when outmatched, making the power simulation feel real.
  - Bases auto-spawn patrol badniks independently; Tails' Workshop destruction drops all Plaza-banked emeralds.
  - Personality patrol variety added: each character now walks differently around their home.
  - 12 dialogue improvements: locked options, mood references, emerald awareness, NPC trading, repair bots, guard badniks, and more.

## Status
- v10.1 Final Emerald/Carrier/Schedule pass:
  - Fixed carried-vs-banked emerald persistence and added visible carrier/base gem markers.
  - Emerald carriers now return captured gems to Eggman Base, which accelerates production; characters and Sonic lose carried gems on defeat while Plaza banked gems survive.
  - Added character-specific homebody/rover/hunter/lazy behavior, Knuckles Master Emerald pursuit, Rouge treasure pursuit, Eggman's desperate/confident personal hunt, and direct Eggman attack.
  - Tornado remains runway-bound and now has Level 3 homing missiles; Egg Carrier super-laser is visibly rendered.
  - Repair robots repair both buildings and machines; Eggman units use defense-first priorities and can patrol/withdraw/attack.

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

# TASKS — Low-Poly Sonic: Emerald Plains Zone

Legend: [x] done • [ ] todo • Status tag: CORE / EXPANSION / EXPERIMENT

## Phase 1 — Foundation
- [x] CORE Project structure (React + Vite + Tailwind + three.js), single-file build
- [x] CORE Game loop with dt clamp + adaptive physics sub-stepping (anti-tunneling at 300+ km/h)
- [x] CORE Sonic controls: run (momentum, slope physics, skid), jump (variable height), double jump, air dash
- [x] CORE Spin dash (charge + release, rolling with slope acceleration), stomp
- [x] CORE Homing attack w/ target selection + reticle + chain bonus
- [x] CORE Boost (ground + air boost), boost gauge, refilled by rings / badniks / tricks
- [x] CORE Third-person camera: mouse/pointer-lock/drag/gamepad, auto-follow, speed-based FOV/distance, terrain clipping, shake
- [x] CORE Low-poly procedural rendering (flat-shaded, vertex-colored terrain, checkered Green Hill cliffs)
- [x] CORE Collision: exact triangle heightfield, AABB boxes, cylinders, spatial hash grid, ceilings, steep-wall blocking
- [x] CORE HUD: rings, time, score, speed (km/h), boost gauge, emeralds, minimap
- [x] CORE Error handling (try/catch in loop, WebGL failure screen, safe localStorage)

## Phase 2 — Core systems
- [x] CORE Fixed, deterministic zone (fixed seeds, hand-authored landmarks) — identical every session
- [x] CORE Rings (instanced), respawn when far away, scatter-on-hit & recollect
- [x] CORE Springs, dash panels, dash rings, bumpers, updraft fans, balloons
- [x] CORE Grind rails (auto-propelled, slope-aware, jump off) and scripted loop-de-loops
- [x] CORE Badniks: Motobug (patrol/chase), Buzz Bomber (hover/shoot) + respawn
- [x] CORE Damage, invulnerability, shield, checkpoints (star posts), drowning / out-of-bounds respawn
- [x] CORE Water running above ~100 km/h
- [x] CORE Save system (localStorage) with schema migration

## Phase 3 — Expansion
- [x] EXPANSION 7 Chaos Emeralds with unlock conditions (climb, trial, boss, red rings, water run, sky rails)
- [x] EXPANSION Super Sonic (7 emeralds + 50 rings; ring drain; faster; invincible; music speed-up)
- [x] EXPANSION Egg Colossus boss (stomp shockwaves, 3 weak-point orbs, rematches with best time)
- [x] EXPANSION 4 Time Trials with medals + best times
- [x] EXPANSION Time-trial ghost replays of your best run
- [x] EXPANSION 2 Badnik Blitz challenges
- [x] EXPANSION 4 Towers (spiral rails) that reveal quadrant collectibles on the map
- [x] EXPANSION Cyloop (Frontiers-style lasso): kills enemies, breaks monitors, awakens glyphs, hits boss, spawns rings
- [x] EXPANSION 20 Red Star Rings, 12 Lost Chao (appear in the Chao Garden), 8 Glyph Stones
- [x] EXPANSION Air tricks after springs/dash rings/rails (score + boost)
- [x] EXPANSION NPCs (Tails, Knuckles, Amy) with progress-aware dialogue
- [x] EXPANSION 20 Missions (achievements)
- [x] EXPANSION Day/night cycle, sun/moon/stars, drifting clouds
- [x] EXPANSION Ambient life: bird flocks, jumping fish, freed flickies, windmills, swaying sunflowers, wandering Chao
- [x] EXPANSION Region name banners, big zone map, rotating minimap w/ icons
- [x] EXPANSION Synth SFX + fixed chiptune music loop
- [x] EXPANSION Pause menu: progress/completion %, missions, settings, controls
- [x] EXPANSION Gamepad support
- [x] EXPANSION Speed lines overlay, boost aura, particles
- [x] EXPANSION First-time tutorial panel, ring milestones
- [x] EXPANSION Light Speed Dash (E near rings zips along ring trails)
- [x] EXPANSION Gradient sky dome, fog matched to horizon, animated low-poly water waves (shader injection)
- [x] EXPANSION Night fireflies (fixed positions), rail grind sound, Sonic idle foot-tap animation
- [x] EXPANSION All-Emeralds speedrun timer stat
- [x] CORE Fixes: variable-jump no longer cuts homing bounce; rail endpoint boarding rules (no attach/detach loops)
- [x] EXPANSION 12 Iconic Sonic Characters in the zone: Tails, Knuckles, Amy, Shadow, Dr. Eggman, Rouge, Metal Sonic, Big & Froggy, Blaze, Silver, Vector, Cream & Cheese
- [x] EXPANSION Interactive Branching Dialogue & Choice Hub (`1-9` keys or mouse click) with affinity meters & dynamic titles
- [x] EXPANSION Live 3D Character Duels ("Beat their ass" mode) against any of the 12 characters with Rival Boss HP bar, attacks & knockouts
- [x] EXPANSION Master Emerald & Stepped Altar behind Knuckles: Trick Knuckles (5 schemes) or beat him up, physically steal & carry the Master Emerald, return it, blame Rouge/Eggman, or sell/entrust it to Eggman, Rouge, or Shadow
- [x] EXPANSION Marry Amy & Divorce Amy system (wedding ceremony, alimony debt, Chao custody battle, remarriage)
- [x] EXPANSION Sonadow Romance Arc (Confess to Shadow -> Boyfriends -> Soulmates -> Chaos Husbands + Dual Chaos Control)
- [x] EXPANSION Unite with Dr. Eggman (Eggman Empire faction, Badniks stand down, 5 Imperial Ranks, Orbital Strike, or Double-Cross Betrayal)
- [x] EXPANSION Active 3D Companion System (any character can follow Sonic, fight badniks, and trigger 3-way Crossover Banter with other NPCs)
- [x] EXPANSION `[G]` Special Power: Chaos Control (time-slow + warp dash) & Egg Fleet Orbital Laser
- [x] EXPANSION 3D Overhead Speech Bubbles, Live Zone Comms Gossip Banner, Big Fishing Minigame, Metal Sonic Reprogramming, Pause Menu Characters & Fast-Warp Tab, 30 Missions

## v3 — Dialogue Trees, Mechanical Actions & Living Cast
- [x] CORE Real branching DIALOGUE TREE engine (`src/game/acts.ts` + `actsA–F.ts`): every option can open sub-choices, e.g. Knuckles' "Do you want to get punched into orbit?" → **Yes** actually launches Sonic into the sky.
- [x] CORE Data-driven EFFECT system (~45 effect verbs: rings, boost, shoes, shield, invincibility, orbit-launch, quake, time-slow, night-skip, flickies, pickpocket, companion toggle, warp, trick, marry, divorce, sonadow, hack, faction, Master Emerald transfers, fights, KO…). Every authored action can run real world mechanics.
- [x] EXPANSION 6 content packs of branching actions across all 12 characters (paged 7-at-a-time, 9 slots kept: 7 actions + More/Back + Close).
- [x] EXPANSION Autonomous NPC↔NPC AFFAIRS: characters physically walk to visit each other and hold two-sided conversations as 3D speech bubbles; distant pairs show on the Zone Comms panel.
- [x] FIX Zone chatter no longer repeats until the whole pool is exhausted, and stays on screen 16s (was 7.5s) so it is readable.
- [x] FIX Long option labels now wrap instead of being cut off.
- [x] FIX Unique-line counter is now a real Set of discovered line IDs (`seen[]`) with "✦ new" markers, an X/Y readout in the dialog footer, and a progress bar in the pause menu.
- [x] FIX Dying/drowning while carrying the Master Emerald now DROPS it back to Knuckles' altar (no more respawning with it).

## v4 — Combinatorial Content Engine (1200+ actions / 10,000+ lines target)
- [x] CORE `genActs.ts`: deterministic combinatorial generator crossing 55 world SUBJECTS (characters, places, things — each with a canonical fact) with 12 per-character VOICE templates (opinions, requests, thanks, anger, stories, dares, barks).
- [x] EXPANSION Per character: ~52 "Ask about X" trees (each with 2 follow-up children), 24 mechanical requests (rings/boost/shoes/shield/invincibility/launch/quake/warp/time-slow/night-skip/spar/companion…), 10 dare trees (do it / double stakes / chicken out), 10 three-part story chains with rewards, 24 compliments, 15 escalating insults.
- [x] EXPANSION Totals now computed at runtime and shown in the pause menu: ~3,900 actions (~2,800 with mechanical effects) and ~10,200 unique lines. The dialog footer shows discovered X/Y.
- [x] EXPANSION Category-based root menu (Requests / Ask-about / Dares / Stories / Compliments / Insults / Signature / Heart-to-heart) so hundreds of options stay navigable in the 9-slot layout; `[0]` = back (fixed key clash with `[8]` More).
- [x] EXPANSION 528 generated NPC↔NPC banter exchanges (66 pairs × 8 templates) interleaved with handwritten affairs; 30+ generated barks per character.
- [x] EXPANSION Night routines: Big/Cream/Tails/Amy/Vector doze with sleepy barks after dark; Shadow & Rouge become night owls.

## v4.1 — Quests, News, Debates & Routines
- [x] EXPANSION 12 per-character QUEST chains (`src/game/quests.ts`): accept in dialogue, 3 tracked objectives each (region visits, live speed thresholds, stat deltas: badniks/rings/tricks/rail/water/cyloops/loops), HUD quest tracker with progress pips, ring+affinity+score rewards, abandon option, Chronicles entry, 3 new missions (First Errand / Freelance Hero / Everyone's Hero).
- [x] EXPANSION "📰 Current events" category: dynamically built from world state — characters comment on the Master Emerald's current holder, your marriage/divorce, Sonadow, the Eggman alliance, emerald/Chao counts, quest progress and the latest headline, each in their own voice.
- [x] EXPANSION "🗣️ Hot takes & debates": 20 debates, each character holds a FIXED stance (deterministic per character); side with them, argue, or bet 10 rings on changing their mind (you win the bet only against characters who disagree).
- [x] EXPANSION Full night routines: sleepers physically walk home and lie down to sleep after dark (not just barks); night owls keep patrolling.
- [x] FIX Missions array now sized from MISSIONS.length (32→38 entries no longer truncated on reload).
- [x] FIX `[0]` = Back key (was clashing with `[8]` More in nested menus).
- [x] TOTALS (live-computed, shown in pause menu): ~5,000 actions (~3,000 with mechanical effects) and ~12,000 unique lines — targets of 1,200 actions / 10,000 lines exceeded.

## v5 — Mini-RPG Restructure: Inventory, Mini-Snaps, Super Actions & a Buildable World
- [x] CORE `src/game/inventory.ts`: 22 tracked items (junk/food/tech/key/power) with a real `Inventory` that save/loads; 10 structure types (house, workshop, Egg base, turret, mega spring, booster pad, Tornado, Chao garden, statue, Chaos generator) each with HP, cost and parts cost.
- [x] CORE Requirement gating (`superActs.ts` 5th tuple slot + `checkReq`/`probeReq`): options are **hidden** unless the player has the item/rings, the relationship level, the emerald, or the world state required — and fail gracefully with a named reason if attempted.
- [x] EXPANSION **Mini-snap lines** (`snapTree`): ~5–9 per character, each a natural dialogue line with a real item mechanic. Deliberately **uneven** — Tails gives gadgets/parts, Amy gives rings/cookies, Knuckles gives shards/gems, Rouge gives gems & steals, Big gives fish/lures, Blaze gives Sol charms, Silver gives psychic cores/fruit, Cream gives cookies/flowers, Vector only gives for a fee, Eggman only trades, Shadow only at high trust. Enemies get no gifts except rare gags (Amy's 1-ring joke, Eggman's badnik core).
- [x] EXPANSION **Super actions** (`superTree`): build 12 structures (houses for Amy/Big/Vector/Cream, workshop, springs, boosters, Chao garden, statue, generator, Egg bases & turrets), raid/rob/destroy any standing structure, Shadow's Chaos Blast annihilation, Rouge's heists, Eggman badnik raids, declare WAR / broker TRUCE, Silver's **time revert** that undoes your last destruction, stealing Metal Sonic's core code (and reverting him), the multi-level **Tornado** upgrade + flying + air-bombing, and all Master Emerald transfer plots.
- [x] EXPANSION Structures are real 3D buildings in the world with HP; **stomp into a building to smash it**, bomb them from the Tornado at Lv 2+, and hostile turrets shoot Sonic during WAR.
- [x] EXPANSION Menu restructured into RPG form: `[Quest] → 🌟 Super actions → 🎁 Give & take → ⭐ Story actions → 📰 Current events → generated categories → 💖 Heart-to-heart`.
- [x] EXPANSION HUD inventory panel + structure list with owner/HP bars; 8 new missions (Foreman, General Contractor, Mach 1 Aviation, Ace Pilot, Demolition Day, War Is Hell, Master Thief).
- [x] FIX a file-corruption bug introduced while editing the engine (duplicated `spawnFlicky` block + stray map-label tail).

## v6 — Dialogue System Fix Pass + New Dialogue Mechanics
### Bugs fixed
- [x] FIX Requirements were only pre-filtered at the root; **nested** lists (build menu, sub-branches) were never gated. Now `filterGated` is recursive and requirements are re-checked **at selection time** with an in-character refusal.
- [x] FIX Builds deducted rings without checking the player had them (clamped to 0). All build options now require both parts **and** rings up front.
- [x] FIX After every mini-snap the menu kicked you back to the root and the list went stale (counts/gates didn't refresh). Lists now rebuild from a remembered breadcrumb path after every action.
- [x] FIX Saved structures were never re-spawned on load (edit had silently not applied) — buildings now persist visually across sessions.
- [x] FIX HUD inventory/structure panel was never populated (same silent edit failure).
- [x] FIX Chili dogs tracked in two places (`soc.chiliDogs` vs `inv.chilidog`); now one source of truth with a one-time migration.
- [x] FIX Robbery loot used `Math.random` — now deterministic per structure (30 + build cost).
- [x] FIX Silver's time revert built a random house; it now restores the **exact** destroyed structure in place at full HP.
- [x] FIX Destroying the Tornado now actually downgrades its level.
### Colours by line type (left border + text + legend under every dialogue)
- [x] 🟡 Quest · 🟠 Super action · 🟢 Receive item/rings · 🟧 Give/pay · 🩷 Story · 🔴 Fight · 💛 Gag/orbit · 💜 More choices · 🔵 Talk · ⚪ 🔒 Locked (missing item/rings, with the reason shown inline)
### New dialogue mechanics
- [x] EXPANSION **Mood** (−3…+3 per character): roasts/threats/robbing drop it, gifts/flirts raise it, decays one notch per conversation. At −2 the character refuses **everything** until you apologise, bribe, or bring a peace-offering chili dog.
- [x] EXPANSION **Loans & debt**: Amy (40→40), Rouge (60→80 with interest), Vector (50→70) lend rings; unpaid debt blocks new loans, costs affinity every visit, and changes their greeting until repaid (full or half).
- [x] EXPANSION **Barter**: item-for-item swaps generated from each character's `wants`/`gives` — every character trades different goods.
- [x] EXPANSION **Bribe / threaten**: the only ways hostile characters ever "give" — bribe costs 50 rings, threats require a prior duel win and cost reputation.
- [x] EXPANSION **Promises**: make a promise (house for Amy, 10 parts for Tails, lure for Big, altar untouched for Knuckles, all Chao for Cream) and fulfil it later for a large payoff.
- [x] EXPANSION **Persuasion checks** (deterministic: affinity + reputation/5 + mood×5 vs threshold): legitimately *borrow* the Master Emerald from Knuckles, get Shadow to teach Chaos Control, talk Eggman into surrendering a fortification, get debt forgiven, etc. Failure lowers mood.
- [x] EXPANSION **Reputation** (−100 villain … +100 hero) moved by heists, wars, alliances, truces, kept promises, demolitions; gates villain-only and hero-only options; changes greetings.
- [x] EXPANSION **Greeting layer** reacts to mood, unpaid debt, reputation and your last act with that character.
- [x] EXPANSION **Structure perks**: generator refills boost nearby, garden heals/shields, statue drips score, mega spring & booster pad physically work, workshop halves build costs and produces parts, owned houses leave rings on the porch.
- [x] EXPANSION **War escalation**: Eggman auto-builds turrets/bases at fixed sites every 75 s (cap 7); destroying every fortification forces a truce and +20 reputation.
- [x] EXPANSION **Closed economy**: badniks drop cores (every 3rd) and parts (every 5th); rocks hide gems/flowers by fixed id; demolished buildings salvage parts.

## v7 — Autonomous Builders, Egg War Machine & Player Demolition
- [x] CORE FIX Trading was broken: `i+parts:1` parsed the count as the item id, so goods went to a junk key. Item tokens are now regex-parsed and every cost is validated **before** any reward is granted (no partial trades, no minted items).
- [x] CORE FIX `giveItem`/`takeItem` route rings correctly and keep the legacy chili-dog counter in sync.
- [x] EXPANSION Houses are real, walk-in homes: cutaway interior with bed, table, lamp and a working doorway; `[E]` enters and exits, the roof hides while you're inside, and residents move in — commuting to their old post by day, sleeping in their bed at night.
- [x] EXPANSION Home activities: rest (skips time, restores shield/boost), cook a shared meal, repair the house, host a party that physically summons guests, decorate, and a **shared stash** you can deposit into and withdraw from (stealing from a hostile owner is noticed).
- [x] EXPANSION Residents craft items into their home chest on a schedule and invite neighbours over.
- [x] EXPANSION The Tornado is a real aircraft: a proper low-poly plane model that parks in the world, boards with `[E]`, and flies with throttle/steer/climb, a chase camera, an airspeed+altitude HUD, `[E]` auto-landing, and `[G]` bombing at Lv 2+.
- [x] EXPANSION Tornado air-mail: accept a delivery from Tails, then fly low over the recipient's home to complete it for rings and affinity.
- [x] EXPANSION **Autonomous builders** — Tails banks materials and builds his own workshop, then his own house. Eggman builds a base, then Egg Mines, a villa, and (when angry) a Robot Factory and turrets. Neither builds for a third party for free; paid **contracts** are a separate dialogue option.
- [x] EXPANSION **Egg Mines** produce parts into Eggman's private vault. He sells them (60 rings / 5, 130 / 12), you can extort or steal them, Tails can jam the network, and smashing a mine loots parts but enrages him.
- [x] EXPANSION **War machines**: Eggmobile, Egg Walker and Egg Carrier are built from his stockpile and sent at characters or their homes. They travel, attack, and appear in a live raid HUD.
- [x] EXPANSION **Defence simulation**: victims fight back, and when outnumbered nearby friends rally automatically; you can also ask a character to join the defence or shelter the victim in their home.
- [x] EXPANSION **Eggman declares war on his own** once his affinity hits −80 (or when you wreck his economy), with no dialogue needed.
- [x] EXPANSION **Player demolition**: boost, spin dash, roll, homing attack and stomp now damage buildings and war machines directly, with damage scaled by speed and a shockwave on ground pound.
- [x] EXPANSION New non-building super actions: Guardian Pact, Shadow's night patrol, boulder/speed contests, zone festival, Chaotix mine investigation, bounty board, Rouge's vault heist, Silver's foresight, Blaze's scorch, Cream's peace plea, Big's lake salvage, Metal's intercept order, directed strikes and machine recall.
- [x] EXPANSION 7 new missions covering demolition, machine kills, rallies, air-mail, the festival and pacts.

## v9 — Defence Doctrine, Emerald Economy & Living Characters
- [x] EGG AI Eggman defends before attacking: damage to his structures raises an installation's defence priority (Base → Factory → Mine → Turret), and idle units are automatically rotated to guard the most important damaged building.
- [x] EGG AI Attacks only launch while no unit is assigned to defence, so raids genuinely compete with garrison duty.
- [x] EGG AI Troop orders are reorganisable through dialogue: rotate all idle units to the HQ, send patrol groups to the mines, release everyone to attack, or withdraw to base.
- [x] EGG AI Tier 2 Base unlocks Egg Repair Robots that crawl between his installations and restore HP; dialogue can deploy more or redirect them. Guard Badniks can be authorised for every installation (they appear in-world as real motobugs).
- [x] WORLD Chaos Emeralds now spawn at fixed-seed random dry-land positions instead of hand-placed landmarks, with a guaranteed plaza-free, water-free, well-spread layout.
- [x] WORLD Several emeralds are guarded: a character standing near one blocks collection until you duel, persuade or befriend them (affinity 50+).
- [x] WORLD Characters roam freely across the island, fight Egg machines on sight, and can reach an emerald first and bank it in the shrine (logged as a world event).
- [x] DEATH Dying costs all rings (scattered for recovery) and every collected Chaos Emerald, which returns to its spawn point; Sonic then respawns at Tails' house/workshop if built, otherwise the plaza checkpoint.
- [x] WORLD No structure can be built on water or underwater — site selection requires dry, flat land with a wide island-wide fallback sweep.
- [x] TORNADO The Tornado spawns only on Tails' workshop runway (or its reserved spot), and requires a Tier 2 runway before it can be built.
- [x] WORKSHOP The Workshop is now a walkable hangar interior: workbench, tool wall, crates, blueprint chalkboard and a bed. Tier 4 adds a defence turret that automatically engages Egg machines.
- [x] DIALOG New Eggman command options: deploy repair robots, redirect repair priority, authorise guard badniks, and reorganise troop priorities (defend/patrol/hunt/withdraw).

## v10 — Emerald Economy, Curfews & Low-Profile Eggman
- [x] EMERALDS Sonic now carries emeralds instead of auto-banking: each carried emerald gives +4%/s boost regen, visible sparkle trail. He can bank them with Tails at the workshop — Eggman must fully destroy the workshop to reach them.
- [x] EGG AI Eggman keeps a low profile when weak: he does not attack characters and dismantles any installation built within 160 units of a character's home.
- [x] EGG AI Eggman's emerald intelligence is observation-based — he records sightings only if he or a robot is genuinely near a holder. Seizing an observed emerald accelerates his industry ×1.6 per emerald.
- [x] EGG AI Eggman steals the Master Emerald for a ×6 industry multiplier, which visibly floats above his Eggmobile and enrages Knuckles and Rouge.
- [x] EGG AI Eggman sleeps in his base permanently — his villa is removed from new and old saves.
- [x] PRODUCTION Base assembly is very slow and tier-gated: T1 badniks only, T2 Eggmobiles, T3 Walkers. Each base tier modestly reduces build time, but factories (and emeralds) remain far faster.
- [x] UNITS Machines carrying a stolen emerald show it visibly on top; shooting them down returns the emerald to Sonic.
- [x] COMBAT Eggman is the only character attackable directly without dialogue.
- [x] CHARACTERS Personality roaming: Tails/Big/Knuckles/Cream stay home unless attacked nearby; Rouge roams her and Knuckles' area and starts a treasure hunt when the Master Emerald is stolen; Knuckles hunts for the Master Emerald when it's taken.
- [x] CHARACTERS Everyone except Shadow and Rouge observes a night curfew, returning home after dark until late morning. Characters also visit each other to talk or trade.
- [x] CHARACTERS Rouge and Knuckles actively hunt emeralds when motivated, claiming them for the shrine.

## v11 — Bug-fix & Delivery Pass
- [x] FIX game.ts was truncated mid-file by a bad fuzzy edit (lost `updateEnts` tail, guardian, cyloop, HUD, animation, camera and maps) — fully rebuilt and building clean again.
- [x] BUG Companions teleported to Sonic when 75 units behind → they now RUN to catch up and only warp after 6s of genuine terrain stasis.
- [x] BUG NPCs teleported on home return → `escortWalk` moves everyone on foot and only teleports when stuck >4s (with a "terrain glitch" bark).
- [x] BUG Eggman villa code removed: Eggman sleeps in his BASE at night, and any eggman house in old saves is demolished.
- [x] BUG EGGHUNT holder lookup was scrambled (deleted the wrong key) → rewritten: NPC holder must be beaten, Sonic-holder forces a duel, vault requires industry ≥12, otherwise Eggman sends a courier on foot.
- [x] CHANGED Seized emeralds are now carried by a visible courier robot that must walk all the way to an Egg base before banking (destroy it in transit to recover the gem). Banked emeralds raise his industry multiplier.
- [x] CHANGED Eggman only knows what he or his units observe: units record a sighting only when within 75 units of a holder; the plaza vault is only suspected when his industry is ≥9.
- [x] CHANGED Eggman roams only when desperate (≤−70 affinity / broken) or confident (≥3 units), carries a 20% speed bonus while transporting, and walks everywhere — warp only if stuck.
- [x] CHANGED Tails' vault rule: only destroying his workshop releases banked emeralds — Sonic gets them back, Eggman loots them.
- [x] CHARACTER Emerald ownership for characters: they KEEP the gem, four characters walk it to Emerald Plaza to bank it, characters can TRADE it when visiting each other, and it DROPS when they're beaten (player duel or Eggman assault).
- [x] CHARACTER Knuckles/Rouge roam their shared corridor and physically hunt the Master Emerald holder; homebodies (Tails/Big/Knuckles/Cream) stay home unless their area is attacked.
- [x] ADDED Puzzle-locked emeralds (glyph-sealed) checked on Sonic's pickup as well as NPC claims.
- [x] ADDED Egg repair robots now also patch damaged friendly units when stationed at a workshop.

## v13 — Posture, Patrol Squads & Workshop Access
- [x] TAILS BUILDS THE TORNADO: once his Workshop reaches the runway tier, Tails queues a real `tornado` construction job, walks to the runway, and finishes the aircraft himself (Lv 1, parkable, boardable) without the player paying.
- [x] PATROL SQUADS: a starved Eggman (parts < 12 or down to his last mine) stops raiding entirely and forms 2-unit patrol squads that sweep his Base and Factory instead; raids only resume once reserves return.
- [x] GUARD BADNIKS: authorised guards are now real perimeter defenders (a pair per installation) that hold a ring around their post and only chase Sonic when he steps within 26 units of the building they protect; a standing Base replaces destroyed guards on its own.
- [x] WORKSHOP IS WALKABLE: `[E]` at the hangar apron steps Sonic inside to the workbench/blueprint board/vault, with prompts, entry/exit and an in-world Tails conversation.
- [x] EGGMAN CARRY STATE: emeralds he cannot bank yet orbit him visibly and grant the 20% travel speed; destroying the courier steals the load back mid-flight.
- [x] EMERALD DEFENCES RAISE RISK: glyph-puzzle seals (+22) and character guardians (+16) now feed Eggman's risk score, so he visibly waits with a scout message instead of wasting machines.
- [x] RETAKE THE MASTER EMERALD: new super action for friends when Eggman holds it — rallies every allied character to march on his base, grants a 60s ×2 damage assault window with an on-screen timer, and returning the gem to the altar is the payoff.
- [x] FIXED: the guard-posting routine ignored the authorise flag, `attackers > 1` blocked single-raider rallies, and the vault-blocked Eggman path could strand a courier with no base to deliver to.

## v14 — Warp Death Bug, Emerald Pedestal & Full Prompt Audit
- [x] BUG (reported) Warping to a character killed you once Tails had a workshop: every menu warp called `respawn()`, which applied the full death penalty (rings scattered, carried emeralds dropped) and then force-moved Sonic to Tails' home/workshop. Added a penalty-free `warpTo()` that finds a standable spot clear of every structure footprint, clamps to real ground, and only sets the checkpoint. All three menu warps (Return to Checkpoint, Emerald Plaza, per-character) now use it; character warps target where the character actually is, since they roam.
- [x] BUG `respawn()` positioned Sonic at y=0 before grounding, which could drop him below the drown line near tall builds — now uses `safeStand()` + a ground clamp with a floor of 1.2.
- [x] CHANGE Emeralds are banked on a new **Emerald Pedestal** structure beside the hangar, not inside the workshop. The workshop only supplies the shield: while it stands, all damage to the pedestal is refused with a visible shield flare. Destroy the hangar → shield down → the pedestal can be cracked → banked emeralds scatter across the plaza as loose gems.
- [x] NEW Pedestal is self-service (`[E]` places a carried emerald, or takes one back), also available through Tails' dialogue; Tails builds it autonomously as his second job, and the player can commission it (5 parts / 55 rings).
- [x] NEW Pedestal model: stone steps, gilded bowl, four posts, humming shield ring, and the banked emeralds floating in a slow ring above it.
- [x] BUG The workshop was advertised as walkable but had one solid box collider — entering it put Sonic inside a wall. Now it has proper walls with an 8-unit doorway plus solid workbench and cot colliders.
- [x] BUG A duplicated workshop-vault loot block let Eggman steal banked emeralds merely by destroying the hangar. Removed; the hangar's loss now only exposes the pedestal.
- [x] BUG Characters only fought Egg machines while mid-roam. Combat is now a single unified rule that runs for every character regardless of state, with damage scaled by their stats.
- [x] NEW Eggman auto-posts guard badniks during war from a Tier 2 base, funded from his own stockpile (2 at a base, 1 elsewhere).
- [x] NEW Characters delivering an emerald walk to the pedestal itself when it exists.
- [x] AUDIT Re-verified every clause of the standing design prompt against the code (see PROGRESS v14 audit table).

## Next up
- [ ] Quest sequels and multi-chapter arcs
- [ ] Weather system on a fixed schedule
- [ ] Egg Carrier boarding mission

## v12 — Strategic Emerald War & NPC Mortality
- [x] DEFENCE Eggman now reserves real garrisons even when buildings are undamaged: every Base first, every Factory second, and the last Mine / resource-starved Mines third. Only surplus units may attack.
- [x] DEFENCE Damaged installations dynamically rotate free troops by Base → Factory → Mine → Turret priority. Dialogue orders still override with Defend / Patrol / Hunt / Withdraw.
- [x] PRODUCTION Persistent per-building queues: every Base and Factory has its own saved production timer. Base T1 slowly makes guard Motobugs, T2 Eggmobiles, T3 Walkers; Factories are substantially faster and tier-gate Tanks/Carrier.
- [x] REPAIR Tails and Eggman physically walk to critically damaged buildings and spend a construction cycle repairing them. Tier-2 Egg bases produce visible small repair robots that choose buildings first and wounded robots second.
- [x] EMERALDS Egg scouts physically record loose emeralds and character/Sonic holders only inside scan range; a risk evaluator compares empire power vs holder/vault risk and attacks now or delays with a visible reason.
- [x] EMERALDS Unattended observed emeralds are assigned to scouting units. The unit drives/flys to the exact sighting, visibly carries the gem, then must reach a real Base to bank it.
- [x] EMERALDS Character custody: most keep emeralds, four carry them on foot to Emerald Plaza, nearby characters can trade them, and all holders display the gem floating above them.
- [x] EMERALDS Sonic's carried emeralds orbit him visibly. Legacy collected emeralds migrate to Tails' explicit workshop vault; banked gems survive Sonic's death and count toward Super Sonic.
- [x] DEATH NPCs collect rings from the world, drop all rings and carried emeralds on KO, then respawn at their own built home/original home. Egg units can actually reduce NPC HP and defeat them.
- [x] MASTER Eggman's autonomous risk AI attacks Knuckles before taking the Master Emerald. The ×6 multiplier visibly changes the Carrier's super-laser from red to green and multiplies damage ×5; Knuckles and Rouge physically hunt/fight the holder.
- [x] LOW PROFILE No Egg construction site within 180 units of any character's original home while low profile. Site fallback remains dry-land-only.
- [x] BUG Eggman direct attacks now start combat before applying damage (previously `hitNpc` rejected the non-duel hit). Eggman also appears in aerial homing lock-on even before dialogue.
- [x] PUZZLES Two random emeralds now show real cage geometry and require 4/all glyph stones; cages disappear immediately when Cyloop awakens the required glyph.
- [x] VAULT High-power Eggman can assault Tails' workshop vault only when his risk score is sufficient; units target the Workshop itself, not Tails' house. Full demolition transfers banked emeralds.


## v8 — Tiered Architecture & Egg Empire Simulation
- [x] VISUAL Unique procedural models for every building type: furnished cutaway homes, Tails aircraft hangar, runway, palms, research lab, tiered Egg fortress, cavern mine/rails/cart/drill, rotating turrets, smokestack factories, Chao garden, Sonic statue, Chaos generator, springs and boosters.
- [x] SYSTEM Structure tiers persisted in saves. Workshop T1 hangar → T2 runway → T3 palm-lined runway/fuel tanks → T4 glass lab/radar. Egg Base, Mine, Factory and Turret each gain two visible facility upgrades and increased HP/output.
- [x] SYSTEM Tails autonomously builds only for himself: hangar, runway upgrade, own house, palms, then lab — slowly, using his private stock. Third-party builds require a paid player contract.
- [x] SYSTEM Eggman construction dependency chain: free first Base → parts economy → Mines → T2 Base → Factory → T3 command infrastructure → additional bases/mines/turrets. No base means no production; no mine means no factory economy.
- [x] SYSTEM Builders physically travel to each deterministic build site before a 24-second construction phase. Eggman flies there in the Eggmobile; Tails walks/flys with tools. Construction progress appears over their heads.
- [x] ECONOMY Mines generate Eggman's private parts; bases generate Badnik Cores; T2+ bases synthesize Chaos Drives. Factory and vehicle construction consumes all required resources.
- [x] WAR Eggman at affinity ≤−80 declares war once; after Sonic destroys his fortifications/units or personally KOs him, the war ends and Eggman resets to affinity 0/mood 0 instead of immediately restarting it.
- [x] UNITS Renamed the old heavy “Egg Carrier” to Egg Tank. Added a true enormous flying Egg Carrier fortress (only one at a time) with six engines, deck batteries, radar and visible super-laser. Eggmobile, Walker, Tank and Carrier require progressively higher factory/base tiers and resources.
- [x] BOSS Egg Colossus no longer respawns for free. Defeating it removes it; Eggman must fly to the arena and spend 25 parts, 8 cores and 2 drives at a T2 factory to rebuild it.
- [x] COMBAT Sonic’s boost/spin/homing/stomp damages buildings and machines. Tornado Lv3 launches homing missiles so the airborne Egg Carrier is defeatable.
- [x] HUD Moved autonomous build/attack announcements to a quiet fading feed under the minimap. Added separate closable Attack and scrollable Building panels under the map; tiers and HP are visible there.
- [x] DIALOG Added visible tabs to every conversation: Talk/Stories and Raid/Rob/Destroy; Eggman gets a third Egg Empire command tab. Added parts purchasing, mine extortion/sabotage, production reports, direct unit strikes, paid construction contracts and Colossus rebuild orders.
- [x] SUPER ACTIONS Added Guardian fortification, Shadow warp/intercept, Amy evacuation/festival, Rouge factory sabotage/vault heist, Silver time freeze/foresight, Blaze firewall/scorch, Cream peace/Chao repair, Big tank towing/salvage, Metal hacking, Tails drone defence/mine jamming, bounties and shelters.
- [ ] More badnik types (turret, shielded) and a second boss
- [ ] Grind-rail switching (left/right)
- [ ] Controller rebinding UI

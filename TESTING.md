# TESTING

## Automated
- `npm run build` — must pass (verified after every major change).

## Manual test checklist
### Movement
- [ ] Start in Emerald Plaza, run with WASD; speed readout rises to ~168 km/h.
- [ ] Shift boost → ~300 km/h, aura + speed lines, gauge drains, refills from rings.
- [ ] Space: jump; hold for higher; tap again for double jump; third tap air dash.
- [ ] In air near badnik: reticle appears, Space homes in, bounce, chain counter.
- [ ] Hold C on ground → spin dash charge; release → rolling, badniks die on contact.
- [ ] C in air → stomp, shockwave breaks rocks/badniks.
- [ ] Run downhill → accelerate; uphill → decelerate; steep cliff at low speed blocks.

### Gimmicks
- [ ] Springs (hub diagonal spring lands on emerald platform).
- [ ] Dash panels on the 4 roads. East Road loop (enter at speed along road).
- [ ] Tower spiral rails reach top → "Tower activated" and map icons appear.
- [ ] Sky Spire rail → sky islands → purple emerald → long descending rail to hub.
- [ ] Pinball Meadow bumpers, fans lift, balloons bounce.
- [ ] Dash panels at Lakeshore → run on water to island emerald; slow down → splash & respawn.

### Systems
- [ ] Get hit with rings → rings scatter, recollectable; hit with 0 rings → checkpoint respawn.
- [ ] Monitors: rings / shield (magnet) / speed shoes / invincibility / boost.
- [ ] Star posts set checkpoint; pause → Return to Checkpoint.
- [ ] Time trial: E at yellow beam, pass gates, medal awarded, best saved; retry shows ghost.
- [ ] Blitz: E at red beam, defeat N badniks before timer.
- [ ] Egg Colossus: enter arena; jump over shockwaves; home into 3 orbs; Red emerald cage opens.
- [ ] Cyloop (hold F, run a circle) around badniks / glyph stone / Colossus.
- [ ] Tricks: R after spring → score + boost; landing toast.
- [ ] 7 emeralds + 50 rings → X → Super Sonic; rings drain; reverts at 0.
- [ ] Missions complete toasts; pause → Missions tab shows checkmarks.
- [ ] Reload page → progress retained (emeralds, red rings, chao, trials, settings).

### Latest additions
- [ ] Press E next to a ring line (not near an NPC/challenge) → Light Speed Dash chains through rings.
- [ ] Beat a time trial with a medal, restart it → translucent ghost ball follows your best route.
- [ ] Let the day pass to night (~6 min) → stars, moon, fireflies in forest/lake/ruins/plaza; sky dome & fog shift colors.
- [ ] Stand still 6 s → Sonic taps his foot.
- [ ] Ride a tower rail to the top → no re-attach loop at the rail end.
- [ ] Homing attack then release Space immediately → full bounce height is kept.
- [ ] Talk to any of the 12 characters (`[E]`) → interactive choice menu opens; press `1–9` or click options to talk, flirt, roast, duel, gift, or team up.
- [ ] Choose `[4] Beat Knuckles' ass!` or `[5] Trick Knuckles` → defeat or distract Knuckles, then press `[E]` on the Master Emerald altar to steal the Master Emerald.
- [ ] Talk to Amy → `[5] Propose & Marry Amy` (with 50 rings) → then talk again and choose `[5] Demand an immediate DIVORCE` → alimony & Chao custody event triggers.
- [ ] Talk to Shadow → `[5] Confess to Shadow (Sonadow Route)` across 4 stages → unlocks Chaos Control on `[G]` and Chaos Husbands status.
- [ ] Talk to Eggman → `[5] UNITE WITH EGGMAN` → Badniks stop hurting Sonic and `[G]` calls an Egg Fleet Orbital Strike.
- [ ] Pause (`Esc`) → `Characters` tab → inspect all 12 characters' titles/affinity and test `Warp ▶` to jump straight to any character.

### v3 — Dialogue trees, actions & living cast
- [ ] Talk to Knuckles → pick the "punched into orbit" option → choose **Yes** → Sonic is physically launched into the sky (press R for tricks).
- [ ] Any option with a `Choices ▸` tag opens a sub-menu; `↩ Back to main topics` returns to the root list.
- [ ] `📜 More options…` pages through that character's full action list (page X/Y shown bottom-right).
- [ ] Options marked `Action` visibly change the world (rings, boost, shield, shoes, quake, night skip, flickies, companions, warps…).
- [ ] New/undiscovered options show a `✦`; the footer shows `Unique lines discovered: X/Y` and the number left.
- [ ] Pause → Characters shows the same counter with a progress bar and the total authored action count.
- [ ] Wait ~15s in the open world → two characters hold a two-sided conversation (bubbles if nearby, Zone Comms panel if far).
- [ ] Zone Comms lines stay readable (~16s) and don't repeat until the pool cycles.
- [ ] Steal the Master Emerald, then die (drown or take a hit at 0 rings) → the emerald returns to the altar and Sonic respawns WITHOUT it.

### v4.1 — Quests, news, debates, routines
- [ ] Talk to any character → first slot offers `📜 [QUEST]`; accept → HUD tracker appears top-right with progress pips.
- [ ] Objectives advance from real play (visit region / hit speed / collect rings / smash badniks…); completion pays rings & affinity and logs to Chronicles.
- [ ] `📰 Current events` topics change after you marry/divorce, steal the emerald, join Eggman, or finish quests.
- [ ] `🗣️ Debates`: same character always holds the same stance; betting 10 rings only pays when they disagreed.
- [ ] After dark, Big/Cream/Tails/Amy/Vector physically walk home and lie down asleep; they get up at dawn.

### v4 — Generated content engine
- [ ] Talk to any character → root menu shows categories (⚡ Requests / 💬 Ask about / 🎲 Dares / 📖 Stories / 😊 Compliments / 💢 Insults / ⭐ Signature / 💖 Heart-to-heart).
- [ ] Enter "Ask about…" → ~50 subjects, each with 2 follow-ups; replies are in that character's voice.
- [ ] Enter "Requests" → all 24 options run real mechanics (rings, boost, launches, warps, time-slow, night skip, spars…).
- [ ] Dares offer Do it / Double stakes / Chicken out with different outcomes.
- [ ] Stories chain across 3 parts and pay a reward at the end.
- [ ] `[0]` goes back a level; `[8]` pages; both work by keyboard and click.
- [ ] Pause → Characters shows ~3,900 actions / ~10,200 lines and your discovered count.
- [ ] At night, Big/Cream/Tails/Amy/Vector show sleepy barks; Shadow/Rouge show night-owl lines.
- [ ] Reload → same subjects, same replies, same order (deterministic).

### v5 — Inventory, mini-snaps & super actions
- [ ] HUD bottom-left shows 🎒 Inventory; Sonic starts with 3 Spare Parts, 1 Chili Dog, 1 Flower.
- [ ] Talk to Tails → `🎁 Give & take` only shows options he'll actually allow at your current affinity.
- [ ] Options requiring items you lack are hidden entirely; `⚙️ Give Tails 4 spare parts` disappears until you have 4.
- [ ] `🌟 Super actions → 🏗️ Build something…` → build a house for Amy (needs 4 parts + 40 rings) → a 3D house appears near you and Amy's affinity rises.
- [ ] Build a Workshop, Mega Spring, Booster Pad, Chao Garden, statue and generator — each appears as a real building with an HP bar in the HUD.
- [ ] Ask Eggman → `🏭 Raise an Egg Base` / `🔫 Deploy an Egg Turret`, then `🚀 Declare WAR` → turrets start shooting you.
- [ ] Stomp (`C` in air) onto a building to smash it; hostile buildings pay rings, friendly ones anger their owner.
- [ ] Build the Tornado 3 times (10 parts + 100 rings each) → `✈️ Take the Tornado up` launches you; at Lv 2+ you can bomb hostile structures from the air.
- [ ] Destroy something, then ask Silver → `⏪ Undo: destroyed the …` → the timeline reverts and the log clears.
- [ ] Beat Metal Sonic, then ask him at affinity 40+ → `🤖 "Metal — leave Eggman."` flips him to your side; ask Tails/Eggman afterwards to revert him.
- [ ] Try to rob a friendly character's house → your affinity with them drops and they say so.

### v6 — dialogue fixes & mechanics
- [ ] Open any conversation: options show coloured left borders; legend at the bottom matches.
- [ ] `🌟 Super actions → 🏗️ Build something…` with fewer than 4 parts: house options are shown greyed with "🔒 needs 4× Spare Parts (have N)"; clicking one gives an in-character refusal, nothing is deducted.
- [ ] Give Tails a chili dog from `🎁 Give & take`, then look: you're still in the Give & take list and the chili-dog option is gone/locked immediately.
- [ ] Roast a character three times in a row → mood hits 😡; `🎁` and `🌟` now refuse; apologise or bribe to unlock.
- [ ] Borrow 40 rings from Amy → header shows "📝 you owe 40"; next visit her greeting is about the debt and affinity drops 2; repay half, then full.
- [ ] `🔁 Trade items…` with Rouge: trade a keycard for a gem; option locks once you have no keycard.
- [ ] Make Tails the 10-parts promise, collect 10 parts (badniks every 5th kill, rock salvage, workshop), return → `✅` option pays a blueprint + big affinity.
- [ ] Persuade Knuckles at affinity < 70 → fails, mood −1; raise affinity/reputation → succeeds and you carry the Master Emerald without a fight.
- [ ] Declare war via Eggman → within ~60 s a turret appears in the southeast; every 75 s another; demolish all → truce toast + reputation +20.
- [ ] Build a Chaos Generator, stand near it → boost refills; build a Mega Spring and walk on it → launch.
- [ ] Reload the page → all structures still standing; inventory intact; Master Emerald & Chaos Emeralds listed in the 🎒 panel.

### v7 — builders, war machines, demolition
- [ ] Talk to any character → `🔁 Trade items…` → swap an item; the correct item leaves and arrives, and the option locks when you run out.
- [ ] Attempt a trade you can't afford → nothing is deducted and nothing is granted.
- [ ] Wait ~30s intervals near Tails → he eventually builds his own Workshop, then his own House, unprompted.
- [ ] Wait near Eggman → he builds a Base, then Egg Mines; the 🎒 panel shows his growing vault.
- [ ] Ask Eggman to buy 5 parts for 60 rings; then try again with no rings → the option shows locked with the reason.
- [ ] Smash an Egg Mine by boosting/stomping into it → you loot parts, his affinity drops sharply, and he threatens you.
- [ ] Drive his affinity to −80 → he declares war on his own and starts sending machines.
- [ ] When a machine spawns → the raid HUD lists it; destroy it with a boost or stomp; the victim thanks you.
- [ ] Ask a nearby friend `🛡️ fight with me` during a raid → they join as companion and chip the machine down.
- [ ] Ask Tails for the Tornado → it appears as a plane; `[E]` boards, W/A/D/Space/C fly it, `[E]` auto-lands.
- [ ] Take an air-mail job, fly low over the recipient's home → delivery completes with a ring tip.
- [ ] Enter a built house with `[E]` → roof lifts, you can rest, cook, repair, stash items and host a party.

### v9 — defence doctrine, emeralds, living characters
- [ ] Damage an Egg Base → idle Egg units rotate to defend it before any new raid launches.
- [ ] Eggman dialogue `🚨 Reorganize troop priorities` → Defend / Patrol mines / Attack / Withdraw all change real unit behaviour.
- [ ] Build his Base to Tier 2, then `🤖 Deploy an Egg Repair Robot` → a robot crawls to damaged structures and restores HP.
- [ ] `🐜 Authorize guard badniks` → motobugs appear beside each Egg installation.
- [ ] Reload the game → emeralds are in different places than the old landmark spots but identical between sessions.
- [ ] Approach a guarded emerald with low affinity → collection blocked until you duel/persuade that character.
- [ ] Watch characters wander far from home; some fight machines, one may find an emerald first.
- [ ] Die with rings and emeralds → rings scatter, all emeralds drop at your death spot, and you wake at Tails' house/workshop.
- [ ] Try building near the coast/lake → never on or under water.
- [ ] Upgrade the Workshop → interior furniture visible; T2 unlocks the Tornado on the runway; T4 adds a defence turret that shoots Egg machines.

### v10 — emerald economy, curfews, low profile
- [ ] Pick up an emerald → HUD/tint shows you're carrying it; boost gauge visibly refills faster per emerald.
- [ ] Talk to Tails at his workshop → `💠 Bank your Chaos Emeralds` moves them into the vault.
- [ ] Eggman `📡 Launch an emerald scout sweep` while nothing is nearby → reports no sightings.
- [ ] Carry an emerald near an Egg unit, then have Eggman scout again → sighting recorded.
- [ ] `🥚 Order the robots to seize the observed emerald` → Eggman's economy multiplier rises and a machine visibly carries the gem.
- [ ] Shoot that machine down → the emerald returns to Sonic.
- [ ] Eggman `💎 STEAL THE MASTER EMERALD` → a green Master Emerald floats above the Eggmobile; Knuckles and Rouge hunt him.
- [ ] While weak, Eggman refuses to attack and demolishes structures near character homes.
- [ ] Build a base without a factory → robots appear very slowly, badniks first.
- [ ] Attack Eggman directly → he duels you with no dialogue needed.
- [ ] After dark, most characters walk home and stay; Shadow and Rouge remain outside.
- [ ] Steal the Master Emerald → Rouge and Knuckles leave their usual areas to hunt.

### v11 — deliveries, walking, emerald custody
- [ ] Never see a character warp: companions run to catch up; NPCs walk home after KO or at night; only a stuck actor blinks and says so.
- [ ] A character picks up an emerald → they visibly keep it; Silver/Cream/Vector/Tails walk it to the plaza to bank it.
- [ ] Two characters standing together trade an emerald (notice feed).
- [ ] Beat a gem-holding character (duel or Eggman assault) → the emerald drops on the ground for pickup.
- [ ] Eggman seizes a scanned emerald → a visible courier robot walks it to his base → banking raises his industry multiplier.
- [ ] Destroy that courier mid-route → the emerald returns to Sonic.
- [ ] Eggman cannot see unobserved emeralds; scouting only registers holders within ~75 units.
- [ ] Vault assault option is locked until his industry is high enough, then spawns a workshop raid unit.
- [ ] Destroy Tails' workshop with emeralds banked → Eggman loots them; Sonic smashes it → they come back to him.
- [ ] At night Eggman walks to his base and sleeps there (or at his arena spawn early on).
- [ ] Glyph-sealed emeralds refuse pickup until glyph stones are awakened.

### v13 — posture, squads, workshop
- [ ] Upgrade Tails' Workshop to the runway tier, wait → Tails queues a `tornado` job, walks to the apron, and the Tornado appears (Lv 1) with no payment.
- [ ] Starve Eggman (parts < 12 or one mine) → raids stop; patrol squads of 2 form around his Base/Factory.
- [ ] Authorise guards → a pair per installation orbits the building; they only chase when you come within ~26 units of it; a standing base replaces killed guards.
- [ ] `[E]` at the hangar apron → you are inside the workshop (workbench/chalkboard/vault visible); `[E]` again steps back onto the apron.
- [ ] Eggman seizes an emerald with no base → it orbits him, he moves 20% faster; kill the courier → the gem comes to you.
- [ ] Puzzle/guard-sealed emerald → Eggman delays with the "can't crack the glyph seal" notice instead of attacking.
- [ ] While Eggman holds the Master Emerald, a friend offers the retake action → allies march on the base, ×2 damage banner + 60s countdown; destroying the base frees the gem to the altar and boosts Knuckles.

### v14 — warp safety & the Emerald Pedestal
- [ ] Pause → Characters → `Warp ▶` to any character: you arrive beside them with rings, carried emeralds and boost intact (no death penalty), even after Tails built his workshop.
- [ ] `Return to Checkpoint` and `Warp to Emerald Plaza` behave the same way.
- [ ] Warp never leaves you inside a building, in water, or falling.
- [ ] Dying still costs everything: rings scatter, carried emeralds drop at the death spot, you wake at Tails' place.
- [ ] Watch Tails build: hangar → **Emerald Pedestal** beside it → runway → Tornado.
- [ ] `[E]` at the pedestal places a carried emerald; `[E]` again takes one back. Gems float above the bowl.
- [ ] Attack the pedestal while the hangar stands → shield flare, zero damage, refusal message.
- [ ] Destroy the hangar → "shield DOWN" notice; now the pedestal takes damage and, when broken, scatters the banked gems.
- [ ] Step inside the hangar through the doorway: the workbench and cot block you, the walls don't let you walk out sideways.
- [ ] Stand next to a character while an Egg machine approaches → they engage it even if they were idle at home.
- [ ] Declare war with a Tier 2 base → guard badniks appear at his buildings and stay near them.

### Determinism
### v12 — strategic emerald war
- [ ] With 1 Base, 1 Factory, 1 Mine and 3 machines: orders reserve one per priority before any raid leaves.
- [ ] Damage Base + Factory → units rotate to Base first; repair robots crawl there and restore it.
- [ ] T1 Base waits a long time and spawns a Motobug; T2 spawns Eggmobile; T3 Walker; Factory produces faster.
- [ ] Carry an emerald near a scouting unit → sighting feed; weak empire delays attack with risk/power reason.
- [ ] Strong empire assigns a scout to an unattended gem → it physically drives there, carries it visibly, returns to Base.
- [ ] Kill courier → gem joins Sonic's carried set; let it reach Base → visible gem appears in Base vault and speeds industry.
- [ ] Watch NPC collect rings/emerald; defeat them → rings and gem drop at KO spot; after timer NPC respawns at own home.
- [ ] Die as Sonic → carried gems drop around body; Tails-vault/plaza gems remain safe; Super count includes all controlled sets.
- [ ] Give Eggman Master Emerald → Carrier laser turns green and deals fivefold structural damage; Knuckles/Rouge chase holder.
- [ ] Try homing/boosting into Eggman before dialogue → duel begins and damage registers immediately.
- [ ] Glyph emerald cage remains until 4/all glyph stones awakened, then disappears instantly.
### v8 — tiers and Egg Empire
- [ ] Wait for Tails’ autonomous workshop: T1 is a hangar; after upgrades it visibly gains runway, palms, then lab/radar.
- [ ] Eggman cannot queue a Mine/Factory before a Base. First Base costs him nothing, but he physically flies to its site.
- [ ] Mines increase Egg parts; bases produce cores/drives; Factory only appears after prerequisites.
- [ ] Build/upgrade announcements are quiet entries under the minimap, not giant centre-screen banners.
- [ ] Open `⚔ Attacks` and `🏗 Buildings` under the map; close/reopen; building panel scrolls and shows tier + HP.
- [ ] Drive Eggman to −80 → one war starts; defeat him personally → affinity/mood become 0, truce persists.
- [ ] Let a Factory produce a heavy unit: “Egg Tank” appears (not Egg Carrier).
- [ ] Reach T3 Base + T3 Factory + 40 parts/15 cores/4 drives → true Egg Carrier appears as huge flying fortress; only one can exist.
- [ ] Defeat Egg Colossus → arena stays empty; Eggman must rebuild it with resources before a rematch.
- [ ] In dialogue switch between Talk / Raid-Rob-Destroy / Egg Empire tabs; actions in each tab change real simulation state.
- [ ] Reload twice: trees, rings, enemies and terrain are in identical positions.

### Performance
- [ ] 60 FPS on mid-range GPU at render scale 1.0; lower render scale / disable shadows in settings if needed.

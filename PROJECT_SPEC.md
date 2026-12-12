# SONIC OPEN ZONE — Standalone Project Plan / Mega-Prompt

> Give this entire document to an AI model as a single prompt. It describes WHAT
> the final game must be — not how any existing codebase implements it. Any
> tech choices below are recommendations, not requirements, unless marked MUST.

---

Build a **3D low-poly open-zone Sonic the Hedgehog fan game** that runs in the
browser as a single-page web app. One big island, free exploration, living NPCs
from the Sonic universe with a deep social simulation, and an autonomous
**Eggman RTS layer** that builds, produces robots and hunts Chaos Emeralds in
real time while the player plays. The player is Sonic.

Recommended stack: TypeScript + Three.js, any bundler. All 3D models are simple
procedural low-poly meshes (no external assets). The game MUST run fully
client-side with no server.

**Core design principle (MUST): no filler content.** Every dialog line, option
and quest is unique, hand-written and meaningful. Never generate grids of
templated interactions. Fewer, richer interactions always beat many shallow ones.

---

## 1. THE WORLD

- One island open zone: a central plaza with an ancient emerald altar, each
  character's themed house spread around the island, roads connecting them,
  beaches, hills, a mountain, water around and inside the island.
- Decorations and gameplay objects scattered across the world: rings and ring
  arcs, springs, dash rings, grind rails, loops, bumpers, item monitors
  (speed / shield / invincibility), checkpoints, red star rings, breakable
  rocks, little Chao wandering near water, hostile badniks (motobugs, buzzers)
  in the wild.
- Day/night cycle. At night most characters go home and stay there until late
  morning.

## 2. SONIC: MOVEMENT & COMBAT

- Fast run with acceleration, jump, spin/homing attack on nearby enemies,
  a **boost meter** (boost drains it, rings refill it). Add hysteresis so boost
  doesn't flicker on/off at the threshold.
- Springs launch along the surface normal. Field springs and ring arcs far from
  roads must be strong enough to feel spectacular.
- **Loops must be runnable in BOTH directions**, entered from either end, and
  must never trap the player in their collision.
- Grind rails with balance-free simple grinding.
- Taking a hit scatters rings; with zero rings you lose a life. On death the
  player (and any NPC that "dies") respawns at their home and drops carried
  rings/emeralds.

## 3. CHARACTERS

Twelve NPCs besides Sonic: **Tails, Knuckles, Amy, Shadow, Eggman, Rouge,
Metal Sonic, Big, Blaze, Silver, Vector, Cream.** Each has a home, a color
scheme, a personality and a distinct role:

- **Tails** — engineer. His workshop upgrades through 3 tiers: it gains a
  runway, interior furniture you can actually walk through, and a defense
  turret at max tier. The Tornado plane only ever spawns on the runway (or the
  spot where the runway will be). Tails can repair damaged buildings.
- **Knuckles** — guardian. The Master Emerald sits on its own shrine;
  **Knuckles patrols right next to it 90–95% of the time** and only leaves to
  hunt it down if it is stolen.
- **Rouge** — treasure hunter. Roams near her home and Knuckles' shrine. SHE is
  the one who goes hunting for Chaos Emeralds (not Knuckles). She can crack
  emerald seals (see §6).
- **Silver** — psychic. Can place a time-lock seal on an emerald, can FORESEE
  Eggman's actual current objective and tell the player about it by name in
  dialog, and can "rewind" (undo) recent world deeds — only human-readable
  deeds, presented as a list the player picks from.
- **Eggman** — the antagonist, but a social character too: you can talk, trade,
  scheme and even work for him. Runs the whole RTS layer (§5). Lives in a
  seaside villa (used by a story arc, §8).
- **Metal Sonic** — has his own hostile AI: hunts characters on sight. When
  beaten he breaks down and must be evacuated — Eggman or a repair robot comes
  to fetch him, or he limps home. Can be reprogrammed to your side via quests.
- **Big** — fisherman, homebody. **Blaze, Shadow, Vector, Amy, Cream** — free
  roamers with their own personalities (Vector runs a detective agency, Amy has
  a romance arc, etc.).
- Homebodies (Tails, Big, Knuckles) rarely leave home unless something is
  attacked nearby. Roamers wander but return home for the night.

**NPC behavior rules (MUST):**
- Characters roam freely, fight badniks they encounter, pick up emeralds they
  find, and rally to defend each other when Eggman attacks someone.
- A walking NPC that comes near Sonic **stops walking and greets him**; an NPC
  in conversation stands still.
- Ambient speech (greetings, gossip, seal hints) appears as **speech bubbles
  above heads**, with a natural 3–7 second pause between lines — never a wall
  of instantly-swapping text.
- Every character has **20+ unique greeting lines and 20+ unique refusal
  lines**. Characters have the right to REFUSE: to help, to give, to follow as
  companion — refusals are in-character and varied.
- NPCs gossip about **real recent world events** (who attacked whom, who found
  an emerald), not canned lines.
- When NPCs fight, they attack with **animated spin-jump attacks like Sonic's**,
  not by standing still while numbers happen.

## 4. SOCIAL SIMULATION & DIALOG

- Per-character relationship value and status ladder (stranger → friend → best
  friend → romance/marriage where appropriate; divorce, alimony, custody drama
  are allowed as comedic content). Reputation, promises, debts, gifts, pranks.
- A companion system: ask a character to travel with you (they may refuse).
- Dialog is a **tree of hand-written options**. Every option is colored by
  **semantic meaning**: green = friendly/agree, red = aggressive/refuse,
  yellow = neutral/question, purple-blue = special (schemes, psychic, shady),
  gold = money/deals. Keep this color language consistent everywhere.
- Options can be gated by conditions (relationship level, reputation, items,
  emeralds held, war state, buildings existing…). A gated option either hides
  or shows locked with an honest reason.
- Long unique story chains per character: wars and truces with Eggman, heists,
  construction contracts, deliveries, a wedding arc, rivalry arcs, crossover
  jokes. Each chain is multi-step with real world consequences.
- **Anti-spam rule:** any option that yields rewards goes on cooldown (~90s);
  characters call out begging.
- A small "hang out" node per character for casual unique interactions
  (questions, compliments, roasts, signature tricks). Do NOT pad it with
  generic templated stories/debates/games.

## 5. EGGMAN RTS LAYER (runs live while you play)

Eggman autonomously builds and wages war in real time; the player can watch,
interfere, sabotage or cooperate.

**Economy:**
- Buildings: main base (3 upgrade tiers), robot factories, resource mines
  (a mine looks like a big Eggman-branded drill), defense turrets. He CANNOT
  build on or under water.
- Resources: scrap/parts → cores → drives (tiered); mines produce, factories
  consume to build robots. Tier-2 base unlocks **repair robots** that fix his
  buildings and units; Eggman can also repair things personally.
- A late-game super-unit (a colossus robot) he builds when rich.

**Military doctrine (MUST):**
- Placement follows a **tactic: cluster / spread / remote**, and he SWITCHES
  tactic after losing ~3 buildings — not pure random, not fixed.
- Turrets are always placed next to his own buildings. Defense priority:
  base > factories > mines (he panics about his last mine).
- Attacks go out as **squads of 3–6**: one heavy lead unit plus small scout
  escorts. Units spawn at the edge of buildings, not inside them.
- **Silent launch:** the victim gets an attack alert only when a squad actually
  reaches them, not at launch time.
- Raid victims ROTATE between characters — never endlessly the same target.
- Orders system: defend / patrol / hunt; troops can be recalled and rallied.

**Emerald hunting (MUST, exact flow):**
- Scout units search for emeralds lying in the world. A scout that finds one
  **locks it in a cage on the spot** (it cannot carry it). Then **Eggman
  personally flies in and carries the WHOLE cage away under his Eggmobile**.
- Sonic's first hit on carrying-Eggman knocks the cage loose (no damage);
  the second hit starts a real fight. Regular badniks never touch emeralds.

## 6. CHAOS EMERALDS & MASTER EMERALD

- 7 Chaos Emeralds spawn in random spots across the island (plus occasional
  decoy fakes). Each emerald exists in exactly ONE copy at all times — pocket,
  altar, NPC hands, Eggman's vault, or ground; never duplicated.
- Characters, Eggman and the player all compete for them; rumors/sightings
  spread so everyone (including the player, via gossip) can hunt.
- Some emeralds are **sealed**: a slowly rotating magic ring around the gem
  with a floating hint bubble stating the unlock condition (a puzzle, a deed,
  a time lock). Rouge can crack seals; Silver can ADD a time-lock seal;
  **Eggman cracks a seal in a long 60-second channel that shoots a pillar of
  light into the sky** — visible from across the map so you can race to stop
  him.
- **The emerald bank is the ancient altar on the plaza** — the original one,
  not a new vault building. It has one pillar per emerald. Tails' workshop
  projects a protective shield over the altar; if the workshop falls, the
  shield drops and Eggman's units can steal from the altar (a courier robot
  physically carries the gem away — interceptable).
- Depositing: pressing the action key anywhere on the altar deposits ALL
  pocketed emeralds at once — **no menu**. Withdrawing: press the action key
  right at a specific pillar to take that one emerald. The HUD prompt is
  honest: it warns when the altar is unguarded (Knuckles too far).
- Collecting all 7 unlocks Super Sonic.
- The **Master Emerald** sits on its own shrine (see Knuckles, §3). Stealing it
  requires physically being there — no remote theft. If stolen, Knuckles hunts
  it and Rouge goes treasure-hunting.

## 7. QUESTS

- Quests are given through dialog and tracked in a quest HUD panel.
- Variety: fetch/deliveries with couriers that actually walk the world and can
  be robbed, construction contracts, bounties, sabotage missions for/against
  Eggman, festivals, war campaigns. Quest chains end with unique memorable
  finales, not "thanks, here's 50 rings".

## 8. STORY ARCS (multi-stage, timed, with endings)

Include at least one full arc as a template for more. The reference arc —
**"Eggman's Villa Scam"**:

1. Eggman announces he's building a luxury villa — but builds it in the wrong
   spot, scamming the contractor.
2. Vector investigates and uncovers the offshore "totally legal business".
3. Amy and Cream walk to the housewarming party → Eggman **blows up his own
   villa for the insurance money** — with guests nearby.
4. Three endings via persuasion checks with Eggman (harder after the
   explosion): forgive him / join the scam / expose him.

Arc rules: stages advance on timers and world conditions WHILE the player
plays; characters physically walk to scenes; stages are visible in the world
(construction, explosion, crowds), not just in text; multiple endings.

## 9. UI / UX

- HUD: rings, lives, boost meter, quest tracker, contextual action prompts.
- Speech bubbles in the 3D world above heads; dialog UI with the semantic
  color scheme (§4).
- Pause menu with save/load. **Save export/import works through a copy-paste
  text modal** (browser download/upload may be blocked in embedded iframes —
  do not rely on file downloads).
- Autosave. Save format must be versioned and migratable so old saves load
  after updates.

## 10. QUALITY BAR

- Everything above must coexist simultaneously in one running world: Sonic's
  platforming, 12 autonomous NPCs, the full Eggman RTS economy and the emerald
  war — all live, all the time.
- No dead options, no placeholder text, no systems that only pretend to exist.
- Performance: must stay smooth in a browser with all systems active.

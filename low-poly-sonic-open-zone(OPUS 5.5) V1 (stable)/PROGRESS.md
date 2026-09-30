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

## Status
All CORE systems implemented and building. EXPANSION systems listed in TASKS.md implemented.
Verified: production build passes. Runtime verified by code review (no browser available in the build environment).

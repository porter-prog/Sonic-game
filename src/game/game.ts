// CORE: main game engine
import * as THREE from "three";
import { audio } from "./audio";
import { Input } from "./input";
import { buildLayout, L } from "./layout";
import { heightAt, regionName, buildMapImage, HALF, WORLD_SIZE, LM } from "./terrain";
import { buildWorld, groundAt, pushOut, ceilingCheck, paths, grid, type Box, type Path, type WorldDecor } from "./world";
import * as M from "./models";
import { clamp, lerp, damp, angleDiff, segIntersect, pointInPoly, fmtTime } from "./utils";
import { loadSave, writeSave, defaultSave, MISSIONS, type SaveData } from "./save";
import { NPC_META, getDynamicTitle, addWorldEvent, type NPCId } from "./social";
import {
  GREETS, REFUSALS, getGreeting, buildChoices, TOPICS, FLIRTS, ROASTS, KNUCKLES_TRICKS,
  DUEL_START_BARKS, DUEL_WIN_BARKS, OVERHEAD_BARKS, getWorldGossip, getCrossoverBanter,
  type DialogView, type DialogChoice,
} from "./dialogDb";
import { ACTS, AFFAIRS, totalActs, totalMechanicActs, type Act } from "./acts";
import { genCategories, genAffair, genBarks, genStats, VOICE } from "./genActs";
import { QUESTS, questById } from "./quests";
import { STRUCTURES, ITEMS, UNITS, type ItemId, type Structure } from "./inventory";
import { snapTree, superTree, barterTree } from "./superActs";
import { moodLabel } from "./social";
import { DBG } from "./debug"; // DBG: modular debug layer (see debug.ts header)

const POOL_LINES = (Object.values(TOPICS) as [string, string][][]).reduce((s, l) => s + l.length, 0)
  + (Object.values(FLIRTS) as [string, string][][]).reduce((s, l) => s + l.length, 0)
  + (Object.values(ROASTS) as [string, string][][]).reduce((s, l) => s + l.length, 0);
// Display only authored, reachable dialogue; generated repetition is world chatter,
// not content counted toward the player's conversation collection.
// RESTORE v17 (deep audit v6→v7): v7 dropped the generated layer from the
// progress denominators — players could exceed the displayed totals.
const GEN = genStats();
export const TOTAL_ACTIONS = totalActs() + GEN.acts;
export const TOTAL_MECH_ACTIONS = totalMechanicActs() + GEN.mech;
export const TOTAL_LINES = totalActs() * 2 + GEN.strings + POOL_LINES * 2 + 12 * 6;

const GRAV = 52;
const JUMP = 22;
const RUN_MAX = 40;
const BOOST_MAX = 72;
const SUPER_MAX = 96;

type EntKind = "spring" | "panel" | "dashring" | "monitor" | "checkpoint" | "bumper" | "rock" | "balloon" | "redring" | "chao" | "glyph" | "emerald" | "trial" | "blitz" | "npc" | "motobug" | "buzzer" | "orb";
interface Ent {
  kind: EntKind; pos: THREE.Vector3; r: number; obj: THREE.Object3D; alive: boolean; timer: number; cd: number; id: number; phase: number;
  home?: THREE.Vector3; dir?: THREE.Vector3; power?: number; item?: string; cage?: THREE.Object3D; name?: string; shootT?: number; yaw?: number;
  npcId?: NPCId; hp?: number; maxHp?: number; dueling?: boolean; koTimer?: number; attackCd?: number; bark?: string; barkT?: number;
  guardOf?: number;   // structure id this badnik was posted to defend
  visitTarget?: THREE.Vector3 | null; visitT?: number;
  roamTarget?: { x: number; z: number } | null; roamT?: number;
  stuckT?: number;   // only a genuinely stuck character may teleport home
  greetCd?: number;  // пауза между приветствиями при подходе игрока
  barkPause?: number; // тишина между репликами над головой
  policySteerT?: number; // кадры, когда NPC ведёт emerald-политика (не патруль)
  spinAnimT?: number;    // атакующий спин-прыжок (битвы NPC)
  lungeX?: number; lungeZ?: number;
}
interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; size: number; c: THREE.Color; grav: number }
interface Spill { pos: THREE.Vector3; vel: THREE.Vector3; life: number; alive: boolean; lost: boolean }
interface Shot { mesh: THREE.Mesh; pos: THREE.Vector3; vel: THREE.Vector3; life: number }
interface Toast { id: number; text: string; color: string; t: number; big?: boolean }
export interface Challenge { type: "trial" | "blitz"; id: string; name: string; t: number; gate: number; gates: THREE.Vector3[]; kills: number; target: number; limit: number; medals?: [number, number, number]; center?: [number, number]; radius?: number }

export interface Hud {
  rings: number; score: number; time: number; speed: number; boost: number; super: boolean; canSuper: boolean;
  emeralds: boolean[]; redRings: number; chao: number; glyphs: number; towers: number;
  prompt: string; region: string; regionT: number; chain: number; chainT: number;
  challenge: null | { name: string; time: string; info: string; medals?: string };
  dialog: null | DialogView;
  rivalBoss: null | { name: string; title: string; hp: number; maxHp: number; color: string };
  bubbles: { id: string; name: string; text: string; color: string; x: number; y: number }[];
  worldComms: null | { aName: string; aColor: string; bName: string; bColor: string; lineA: string; lineB: string };
  companionName: string | null;
  faction: string;
  masterEmeraldState: string;
  specialReady: string | null;
  quest: null | { title: string; obj: string; step: number; total: number; giver: string; color: string };
  inventory: { id: string; name: string; icon: string; n: number }[];
  structures: { id: number; name: string; icon: string; owner: string; hp: number; max: number; hostile: boolean; tier: number }[];
  tornado: number;
  flying: boolean;
  flightSpeed: number;
  flightHeight: number;
  delivery: string | null;
  raidAlert: string | null;
  units: { name: string; icon: string; target: string; hp: number; max: number }[];
  eggmanParts: number;
  eggmanCores: number;
  eggmanDrives: number;
  assault: number;
  feed: { text: string; color: string; age: number }[];
  war: string;
  shield: boolean; shoes: number; invinc: number; boosting: boolean; tod: number; trick: number; trickT: number; fps: number;
  reticle: null | { x: number; y: number };
}

const EM_COLORS = ["#27e05a", "#2f7bff", "#ffe23a", "#ff3040", "#3ff0ff", "#b04cff", "#f2f6ff"];

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, 1, 0.3, 4000);
  input: Input;
  save: SaveData;
  decor!: WorldDecor;
  sun = new THREE.DirectionalLight("#fff4de", 1.8);
  hemi = new THREE.HemisphereLight("#cfe8ff", "#5a7a3a", 1.0);
  rig = M.buildSonic();
  running = false;
  paused = true;
  private raf = 0;
  private last = 0;
  private disposed = false;

  // player
  p = new THREE.Vector3(...L.start);
  vel = new THREE.Vector3();
  prevP = new THREE.Vector3();
  normal = new THREE.Vector3(0, 1, 0);
  facing = new THREE.Vector3(0, 0, -1);
  grounded = true;
  state: "normal" | "rail" | "loop" | "homing" | "dead" | "lsd" = "normal";
  ball = false; rolling = false; charging = false; spinCharge = 0; boosting = false; stomping = false;
  jumpCount = 0; controlLock = 0; invuln = 0; detachCd = 0; jumpHeld = false; springLaunch = false;
  rail: Path | null = null; railS = 0; railDir = 1; railSpeed = 0;
  homingTarget: Ent | null = null; homingT = 0;
  trickable = false; trickT = 0; tricks = 0;
  onWater = false; shield = false; shoes = 0; invinc = 0; super = false; superDrain = 0;
  rings = 0; score = 0; boost = 100; chain = 0; chainT = 0;
  inDir = new THREE.Vector3(); inMag = 0;
  checkpoint = new THREE.Vector3(...L.start); checkpointName = "Emerald Plaza";
  deadT = 0;
  animPhase = 0;
  playTime = 0;
  tod = 0.3;

  // camera
  camYaw = 0; camPitch = 0.28; camDist = 8; camShake = 0; fov = 70;
  private camPos = new THREE.Vector3();

  // entities
  ents: Ent[] = [];
  ringPos: THREE.Vector3[] = [];
  ringAlive: boolean[] = [];
  ringTimer: number[] = [];
  ringMesh!: THREE.InstancedMesh;
  spills: Spill[] = [];
  spillMesh!: THREE.InstancedMesh;
  particles: Particle[] = [];
  partMesh!: THREE.InstancedMesh;
  shots: Shot[] = [];
  flickies: { obj: THREE.Object3D; t: number; vel: THREE.Vector3 }[] = [];
  reticle!: THREE.Mesh;
  shrineEms: THREE.Object3D[] = [];
  gardenChao: { obj: THREE.Object3D; a: number; r: number; sp: number }[] = [];
  birds: { obj: THREE.Group; flock: number; off: number }[] = [];
  fish!: THREE.Mesh;
  gateMeshes: THREE.Object3D[] = [];
  challenge: Challenge | null = null;
  // guardian
  guardian = { obj: null as unknown as THREE.Group, pos: new THREE.Vector3(), home: new THREE.Vector3(), hp: 3, active: false, dead: false, state: "idle" as "idle" | "walk" | "stomp" | "stagger" | "dead", t: 0, cd: 2, wave: null as null | THREE.Mesh, waveR: 0, fightT: 0, yaw: 0, orbs: [] as Ent[] };
  // cyloop
  loopPts: THREE.Vector3[] = [];
  loopMesh!: THREE.Mesh;
  loopTimer = 0;
  loopFlash: THREE.Mesh | null = null; loopFlashT = 0;

  toasts: Toast[] = [];
  private toastId = 0;
  dialog: { npc: Ent; view: DialogView } | null = null;
  masterAltarObj!: THREE.Group;
  masterGemObj!: THREE.Object3D;
  carriedGemObj!: THREE.Object3D;
  sonicEmeraldVisuals: THREE.Object3D[] = [];
  timeSlowT = 0;
  specialCd = 0;
  gossipTimer = 14;
  gossipIdx = 0;
  gossipSeen = new Set<string>();          // (legacy, kept for saves; unused)
  gossipRecent: { line: string; t: number }[] = [];  // rolling 8-min no-repeat window
  gossipEventDone = new Set<string>();     // world events already gossiped about
  affairT = 9;
  affairIdx = 0;
  pendingReply: { ent: Ent; text: string; t: number } | null = null;
  worldFeed: { text: string; color: string; age: number }[] = [];
  notice(text: string, color = "#cfe6ff") {
    this.worldFeed.unshift({ text, color, age: 0 });
    if (this.worldFeed.length > 5) this.worldFeed.pop();
  }
  structs: { s: Structure; obj: THREE.Group; colliders: Box[] }[] = [];
  turretShots: { mesh: THREE.Mesh; pos: THREE.Vector3; vel: THREE.Vector3; life: number }[] = [];
  flyT = 0;
  flight: { st: { s: Structure; obj: THREE.Group; colliders: Box[] }; speed: number; yaw: number; vertical: number; boardT: number; landing: boolean } | null = null;
  planeBombs: { obj: THREE.Mesh; vel: THREE.Vector3; life: number; targetId?: number }[] = [];
  bombCooldown = 0;
  homeCooldown = 0;
  homeVisit: number | null = null;
  inventoryOpen = false;
  toggleInventory() {
    this.inventoryOpen = !this.inventoryOpen;
    if (this.inventoryOpen) { if (document.pointerLockElement) document.exitPointerLock(); this.toast("Inventory open. Click an item to use it; [I] to return to the game.", "#cfe6ff"); }
    else if (!this.paused && !this.dialog) this.input.requestLock();
  }

  // ---------- INVENTORY ----------
  get inv(): Record<string, number> { return this.save.social.inv; }
  itemCount(id: ItemId) { return this.inv[id] ?? 0; }
  giveItem(id: ItemId, n = 1) {
    if (id === "rings") { this.addRings(n); return; }
    if (!ITEMS[id] || !Number.isFinite(n) || n <= 0) return;
    this.inv[id] = (this.inv[id] ?? 0) + n;
    if (id === "chilidog") this.save.social.chiliDogs = this.itemCount("chilidog");
  }
  takeItem(id: ItemId, n = 1) {
    if (id === "rings") {
      if (this.rings < n) return false;
      this.rings -= n;
      return true;
    }
    if (!ITEMS[id] || !Number.isFinite(n) || n <= 0) return false;
    if ((this.inv[id] ?? 0) < n) return false;
    this.inv[id] = (this.inv[id] ?? 0) - n;
    if (this.inv[id]! <= 0) delete this.inv[id];
    if (id === "chilidog") this.save.social.chiliDogs = this.itemCount("chilidog");
    return true;
  }
  useItem(id: ItemId) {
    if (this.paused || this.dialog || this.flight || this.itemCount(id) < 1) return;
    if (id === "tool") {
      const nearby = this.structs.find((st) => Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < 14 && st.s.hp < STRUCTURES[st.s.kind].hp);
      if (!nearby) { this.toast("No damaged building nearby to repair.", "#ccc"); return; }
      nearby.s.hp = Math.min(STRUCTURES[nearby.s.kind].hp, nearby.s.hp + 35);
      this.burst(nearby.s.x, nearby.s.y + 3, nearby.s.z, 14, "#ffd23a", 6);
      this.toast(`🔧 Repaired ${STRUCTURES[nearby.s.kind].name} (+35 HP). Tool Kit stays in your bag.`, "#7dffb0");
      audio.play("checkpoint"); this.persist(); return;
    }
    const usable: Partial<Record<ItemId, () => string>> = {
      shield: () => { this.shield = true; return "Shield activated"; },
      shoes: () => { this.shoes = 22; return "Speed Shoes activated (22s)"; },
      invinc: () => { this.invinc = 15; return "Invincible (15s)"; },
      boosttank: () => { this.boost = 100; return "Boost tank emptied into your gauge"; },
      chaosdrive: () => { this.boost = 100; this.shoes = 12; return "Chaos Drive supercharged your speed"; },
      solcharm: () => { this.shield = true; this.invinc = 8; return "Sol Charm enveloped you in a shield"; },
      psychiccore: () => { this.timeSlowT = 6; return "Psychic Core slowed nearby time (6s)"; },
      chilidog: () => { this.boost = Math.min(100, this.boost + 45); this.invuln = 2; return "Chili dog gave you energy"; },
      fish: () => { this.boost = Math.min(100, this.boost + 20); return "Fresh fish restored some stamina"; },
      apple: () => { this.boost = Math.min(100, this.boost + 25); return "Apple restored stamina"; },
      cookie: () => { this.boost = Math.min(100, this.boost + 30); this.shield = true; return "Chao cookie restored boost and shield"; },
    };
    if (!usable[id]) { this.toast(`${ITEMS[id].name} is a key item. Trade or give it in conversation.`, "#cfe6ff"); return; }
    this.takeItem(id);
    this.toast(`${ITEMS[id].icon} ${usable[id]!()}`, "#7dffb0");
    audio.play("monitor"); this.persist();
  }

  // ---------- STRUCTURES ----------
  // RESTORE v17 (Б2): construction used to know nothing about the zone's gimmicks, so
  // Eggman happily dug mines under loop-de-loops. Precompute no-build circles around
  // every loop, rail, spring and bumper once and reject candidate sites inside them.
  private gimmickZones: { x: number; z: number; r: number }[] | null = null;
  private noBuildZones() {
    if (this.gimmickZones) return this.gimmickZones;
    const zones: { x: number; z: number; r: number }[] = [];
    for (const rail of L.rails) {
      if (rail.kind === "loop") {
        let cx = 0, cz = 0;
        for (const p of rail.pts) { cx += p[0]; cz += p[2]; }
        zones.push({ x: cx / rail.pts.length, z: cz / rail.pts.length, r: 26 });
      } else {
        for (let i = 0; i < rail.pts.length; i += 3) zones.push({ x: rail.pts[i][0], z: rail.pts[i][2], r: 12 });
      }
    }
    for (const s of L.springs) zones.push({ x: s.p[0], z: s.p[2], r: 10 });
    for (const b of L.bumpers) zones.push({ x: b[0], z: b[2], r: 10 });
    this.gimmickZones = zones;
    return zones;
  }
  private nearGimmick(x: number, z: number) {
    return this.noBuildZones().some((g) => Math.hypot(x - g.x, z - g.z) < g.r);
  }

  private structSite(kind: string, owner: string, anchor?: { x: number; z: number }) {
    const resident = this.ents.find((e) => e.npcId === owner);
    const near = anchor ?? (kind === "house" && resident?.home ? resident.home : this.p);
    const start = kind === "house" ? 0.4 : 0;
    for (let i = 0; i < 20; i++) {
      const a = start + i * 1.256637;
      const distance = (kind === "house" ? 17 : 24) + Math.floor(i / 5) * 12;
      const x = near.x + Math.cos(a) * distance;
      const z = near.z + Math.sin(a) * distance;
      const y = heightAt(x, z);
      // No building on water or underwater: require dry, reasonably flat land.
      if (y < 4 || Math.hypot(x, z) >= 980) continue;
      if (Math.hypot(x - this.p.x, z - this.p.z) < 8) continue;
      if (this.nearGimmick(x, z)) continue;
      if (owner === "eggman" && this.save.social.lowProfile && this.ents.some((e) => e.npcId && e.npcId !== "eggman" && e.home && Math.hypot(x - e.home.x, z - e.home.z) < 180)) continue;
      if (this.structs.some((st) => Math.hypot(x - st.s.x, z - st.s.z) < 28)) continue;
      const corner = 7;
      // RESTORE v17 (Г4): walkable interiors need genuinely flat pads, otherwise the
      // terrain pokes through the floor. Houses/workshop demand a much flatter site.
      const tol = kind === "house" || kind === "workshop" ? 2.2 : 5;
      if (Math.abs(heightAt(x + corner, z + corner) - y) > tol) continue;
      if (Math.abs(heightAt(x - corner, z - corner) - y) > tol) continue;
      if (heightAt(x, z - corner) < 3 || heightAt(x, z + corner) < 3) continue;
      return { x, y, z };
    }
    // Wider island-wide sweep so a site can always be found on dry land.
    for (let i = 0; i < 400; i++) {
      const a = i * 2.399963, d = 90 + (i % 40) * 22;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z);
      if (y < 4) continue;
      if (this.nearGimmick(x, z)) continue;
      if (this.structs.some((st) => Math.hypot(x - st.s.x, z - st.s.z) < 30)) continue;
      if (Math.abs(heightAt(x + 7, z + 7) - y) > 5) continue;
      return { x, y, z };
    }
    return { x: 0, y: heightAt(0, 0), z: 0 };
  }
  buildStructure(kind: string, owner: string) {
    const def = STRUCTURES[kind as keyof typeof STRUCTURES];
    if (!def) return;
    let site = this.structSite(kind, owner);
    // Hard guarantee: never on water or underwater.
    if (heightAt(site.x, site.z) < 3) {
      for (let attempt = 1; attempt <= 5 && heightAt(site.x, site.z) < 3; attempt++)
        site = this.structSite(kind, owner, { x: -720 + ((attempt * 397) % 1400), z: -720 + ((attempt * 523) % 1400) });
      if (heightAt(site.x, site.z) < 3) { this.toast("No dry land free for that build right now.", "#ff8080"); return; }
    }
    const s: Structure = { id: this.save.social.structSeq++, kind: def.kind, owner, x: site.x, y: site.y, z: site.z, hp: def.hp, built: true, tier: 1 };
    this.save.social.structures.push(s);
    this.spawnStructMesh(s);
    audio.play("tower");
    this.burst(site.x, site.y + 4, site.z, 45, "#ffd23a", 16);
    this.camShake = 0.5;
    this.toast(`${def.icon} ${def.name} built for ${NPC_META[owner as NPCId]?.name ?? owner}!`, "#7dffb0", true);
    if (owner !== "zone" && owner !== "eggman" && NPC_META[owner as NPCId]) {
      this.save.social.rel[owner as NPCId].affinity = clamp(this.save.social.rel[owner as NPCId].affinity + 22, -100, 100);
      const resident = this.ents.find((e) => e.npcId === owner);
      if (resident) { resident.visitTarget = new THREE.Vector3(site.x, site.y + 1, site.z); resident.visitT = 30; resident.bark = "A place of my own! Come visit, Sonic!"; resident.barkT = 9; }
    }
    addWorldEvent(this.save.social, `A ${def.name} was built${owner === "zone" ? "" : ` for ${NPC_META[owner as NPCId]?.name ?? owner}`}.`);
    this.persist();
  }
  private spawnStructMesh(s: Structure) {
    const def = STRUCTURES[s.kind as keyof typeof STRUCTURES];
    if (!def) return;
    if (s.kind === "tornado" && this.structs.some((st) => st.s.kind === "tornado")) return;
    if (s.kind === "house") {
      const home = M.buildHome(s.owner, def.color, NPC_META[s.owner as NPCId]?.color ?? def.roof, def.w, def.h, def.d);
      home.position.set(s.x, s.y, s.z);
      this.scene.add(home);
      const t = 0.55, w = def.w, d = def.d, h = def.h;
      const colliders = [
        grid.addBox(s.x - w / 2, s.y, s.z - d / 2, s.x - w / 2 + t, s.y + h, s.z + d / 2),
        grid.addBox(s.x + w / 2 - t, s.y, s.z - d / 2, s.x + w / 2, s.y + h, s.z + d / 2),
        grid.addBox(s.x - w / 2, s.y, s.z - d / 2, s.x + w / 2, s.y + h, s.z - d / 2 + t),
        grid.addBox(s.x - w / 2, s.y, s.z + d / 2 - t, s.x - 1.7, s.y + h, s.z + d / 2),
        grid.addBox(s.x + 1.7, s.y, s.z + d / 2 - t, s.x + w / 2, s.y + h, s.z + d / 2),
        grid.addBox(s.x - w / 2, s.y - 0.5, s.z - d / 2, s.x + w / 2, s.y + 0.35, s.z + d / 2),
      ];
      this.structs.push({ s, obj: home, colliders });
      return;
    }
    if (s.kind === "tornado") {
      const craft = M.buildTornado();
      craft.position.set(s.x, s.y, s.z);
      this.scene.add(craft);
      this.structs.push({ s, obj: craft, colliders: [] });
      return;
    }
    const g = M.buildStructureModel(s.kind, s.tier ?? 1, NPC_META[s.owner as NPCId]?.color ?? def.color);
    g.position.set(s.x, s.y, s.z);
    // RESTORE v17 (Г9): built pads lie flush with the slope too.
    if (s.kind === "booster" || s.kind === "spring") {
      const n9 = new THREE.Vector3(); heightAt(s.x, s.z, n9);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n9);
    }
    this.scene.add(g);
    // The hangar is walkable: walls with a wide doorway at the front, plus solid
    // furniture inside so the workbench and cot actually block you.
    if (s.kind === "workshop") {
      // RESTORE v17 (Г1/Г4): colliders finally match the VISUAL shell (19×17 — the
      // def used to say 16×14, putting every wall collider 1.5u inside the visible
      // wall), the doorway gap matches the 12.5-wide gate, and a walk-on floor slab
      // puts Sonic ON the hangar floor instead of belly-deep in it.
      const w = def.w, d = def.d, h = def.h, t = 0.7;
      const colliders = [
        grid.addBox(s.x - w / 2, s.y - 1, s.z - d / 2, s.x + w / 2, s.y + h, s.z - d / 2 + t),
        grid.addBox(s.x - w / 2, s.y - 1, s.z - d / 2, s.x - w / 2 + t, s.y + h, s.z + d / 2),
        grid.addBox(s.x + w / 2 - t, s.y - 1, s.z - d / 2, s.x + w / 2, s.y + h, s.z + d / 2),
        grid.addBox(s.x - w / 2, s.y - 1, s.z + d / 2 - t, s.x - 6.25, s.y + h, s.z + d / 2),
        grid.addBox(s.x + 6.25, s.y - 1, s.z + d / 2 - t, s.x + w / 2, s.y + h, s.z + d / 2),
        grid.addBox(s.x - w / 2, s.y - 1.5, s.z - d / 2, s.x + w / 2, s.y + 0.9, s.z + d / 2), // walk-on floor (+0.9)
        grid.addBox(s.x - 6.75, s.y - 1, s.z + d / 2, s.x + 6.75, s.y + 0.45, s.z + d / 2 + 2.4), // apron step
        grid.addBox(s.x - 6.2, s.y, s.z - 6.9, s.x + 0.2, s.y + 2.5, s.z - 4.1),   // workbench
        grid.addBox(s.x - 7.8, s.y, s.z + 3.0, s.x - 4.4, s.y + 2.3, s.z + 7.8),  // cot
      ];
      this.structs.push({ s, obj: g, colliders });
      return;
    }
    const colliders = s.kind === "spring" || s.kind === "booster" || s.kind === "garden" ? [] :
      [grid.addBox(s.x - def.w / 2, s.y - 1, s.z - def.d / 2, s.x + def.w / 2, s.y + def.h, s.z + def.d / 2)];
    this.structs.push({ s, obj: g, colliders });
  }

  structureMaxHp(s: { kind: string; tier?: number }) {
    const def = STRUCTURES[s.kind as keyof typeof STRUCTURES];
    return def ? Math.round(def.hp * (1 + ((s.tier ?? 1) - 1) * 0.42)) : 1;
  }

  maxStructureTier(kind: string) { return kind === "workshop" ? 4 : kind === "base" || kind === "mine" || kind === "factory" || kind === "turret" ? 3 : 1; }

  // Eggman's defence priority: base, then factory, then mines, then everything else.
  priority(s: { kind: string }) {
    switch (s.kind) {
      case "base": return 0;
      case "factory": return 1;
      case "mine": return 2;
      case "turret": return 3;
      default: return 4;
    }
  }

  upgradeStructure(st: { s: Structure; obj: THREE.Group; colliders: Box[] }, by: string) {
    const max = this.maxStructureTier(st.s.kind);
    const tier = st.s.tier ?? 1;
    if (tier >= max) return false;
    st.s.tier = tier + 1;
    st.s.hp = this.structureMaxHp(st.s);
    this.scene.remove(st.obj);
    st.colliders.forEach((c) => grid.remove(c));
    this.structs = this.structs.filter((x) => x !== st);
    this.spawnStructMesh(st.s);
    const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
    this.burst(st.s.x, st.s.y + def.h, st.s.z, 45, by === "eggman" ? "#ff4030" : "#5fe8ff", 15);
    this.notice(`${def.icon} ${NPC_META[by as NPCId]?.name ?? by} upgraded ${def.name} to Tier ${st.s.tier}.`, by === "eggman" ? "#ff8a65" : "#8fe8ff");
    addWorldEvent(this.save.social, `${NPC_META[by as NPCId]?.name ?? by} upgraded ${def.name} to Tier ${st.s.tier}.`);
    this.persist();
    return true;
  }
  damageStructure(st: { s: Structure; obj: THREE.Group; colliders: Box[] }, dmg: number, bySonic: boolean) {
    // RESTORE v17 (Б8): the vault/pedestal structure no longer exists — banked
    // emeralds sit on the plaza shrine, which cannot be "attacked"; Eggman must
    // level Tails' workshop (the shield) before his units dare snatch them.
    st.s.hp -= dmg;
    this.burst(st.s.x, st.s.y + 3, st.s.z, 22, "#ff9040", 14);
    audio.play("hit");
    if (st.s.hp > 0) return;
    // destroyed
    this.burst(st.s.x, st.s.y + 3, st.s.z, 70, "#ffd23a", 22);
    this.burst(st.s.x, st.s.y + 1, st.s.z, 40, "#8899aa", 18);
    this.camShake = 0.8;
    audio.play("boss");
    this.scene.remove(st.obj);
    st.colliders.forEach((c) => grid.remove(c));
    if (this.homeVisit === st.s.id) { this.homeVisit = null; this.dialog = null; }
    delete this.save.social.homeStashes[String(st.s.id)];
    this.structs = this.structs.filter((x) => x !== st);
    this.save.social.structures = this.save.social.structures.filter((x) => x.id !== st.s.id);
    const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
    this.save.social.lastDestroyed = { kind: st.s.kind, owner: st.s.owner, x: st.s.x, y: st.s.y, z: st.s.z };
    if (st.s.owner === "eggman" && ["base", "factory", "mine"].includes(st.s.kind)) this.save.social.tacticLosses++;
    // Smashing the base Eggman keeps the Master Emerald in frees the gem.
    if (st.s.kind === "base" && st.s.owner === "eggman" && this.save.social.masterEmerald === "eggman") {
      const soc2 = this.save.social;
      soc2.masterEmerald = "altar"; soc2.eggmanHasMaster = false;
      this.masterGemObj.visible = true;
      this.retakeT = 0;
      soc2.raidFlags = soc2.raidFlags.filter((f) => f !== "retake:master");
      soc2.rel.knuckles.affinity = clamp(soc2.rel.knuckles.affinity + 30, -100, 100);
      soc2.rel.knuckles.mood = 3;
      const knux = this.ents.find((e) => e.npcId === "knuckles");
      if (knux) { knux.bark = "MY EMERALD! Sonic... you actually did it. Thank you!"; knux.barkT = 14; }
      this.notice("💎 The Egg base collapsed and the Master Emerald is FREE — back to its altar!", "#18e858");
      addWorldEvent(soc2, "Sonic wrecked the Egg base and returned the Master Emerald to the altar.");
      audio.play("emerald"); this.score += 8000; this.persist();
    }
    if (st.s.kind === "base" && st.s.owner === "eggman" && this.save.social.eggmanEmeralds.length) {
      const vault = this.save.social.eggmanEmeralds.splice(0);
      for (const [i, emId] of vault.entries()) {
        const ent = this.ents.find((e) => e.kind === "emerald" && e.id === emId);
        if (!ent) continue;
        const a = i / Math.max(1, vault.length) * Math.PI * 2;
        ent.alive = true; ent.obj.visible = true;
        ent.pos.set(st.s.x + Math.cos(a) * 6, st.s.y + 2, st.s.z + Math.sin(a) * 6);
        ent.obj.position.copy(ent.pos);
      }
      this.notice(`💥 Egg base vault cracked — ${vault.length} Chaos Emerald(s) spilled into the ruins!`, "#ffd23a");
      addWorldEvent(this.save.social, "An Egg base fell and released its Chaos Emerald vault.");
    }
    if (st.s.kind === "tornado") { this.save.social.tornadoLevel = 0; if (this.flight?.st === st) this.exitTornado(); }
    // The workshop is the shrine's SHIELD, not its container: losing the hangar
    // exposes the banked emeralds but does not hand them to anyone.
    if (st.s.kind === "workshop" && st.s.owner === "tails" && (this.save.social.bankEmeralds?.length ?? 0) > 0) {
      this.notice(`🛡️ Tails' workshop fell — the plaza shrine's shield is DOWN (${this.save.social.bankEmeralds.length} emerald(s) exposed)!`, "#ff8080");
      addWorldEvent(this.save.social, "Tails' workshop was destroyed, exposing the plaza shrine.");
      audio.play("boss");
      this.persist();
    }
    if (bySonic) {
      this.score += 1500;
      this.addRings(30);
      this.giveItem("parts", Math.max(1, Math.floor(def.parts / 2)));
      this.spawnSpill(new THREE.Vector3(st.s.x, st.s.y + 2, st.s.z), 12, false);
      if (!def.hostile) {
        const socW = this.save.social;
        const wf = `wrecked the ${def.name}`;
        if (!socW.raidFlags.includes(wf)) socW.raidFlags.push(wf); // для отката Сильвером
      }
      if (def.hostile) {
        const soc = this.save.social;
        // RESTORE v17 (audit step 4): the "Demolition Day" achievement checks for a
        // "destroyed the Egg..." raid flag that v5 wrote but later versions dropped.
        const demoFlag = `destroyed the ${def.name}`;
        if (!soc.raidFlags.includes(demoFlag)) soc.raidFlags.push(demoFlag);
        // RESTORE v17 (audit step 8): "Strip Miner" checks worldEvents for "Egg Mine",
        // but no version ever logged a world event for demolishing a structure.
        addWorldEvent(soc, `Sonic demolished the ${def.name}.`);
        // Mines are his income: smashing one hurts far more than a turret.
        const sting = st.s.kind === "mine" ? 16 : st.s.kind === "factory" ? 14 : 7;
        if (st.s.kind === "mine") {
          const looted = 3 + Math.floor(soc.eggmanParts / 6);
          this.giveItem("parts", looted);
          soc.eggmanParts = Math.max(0, soc.eggmanParts - 10);
          this.toast(`⛏️ Egg Mine collapsed! Looted ${looted} spare parts from the carts.`, "#7dffb0", true);
        } else {
          this.toast(`${def.icon} ${def.name} DEMOLISHED! Salvaged ${Math.max(1, Math.floor(def.parts / 2))} parts.`, "#7dffb0", true);
        }
        soc.reputation = clamp(soc.reputation + 6, -100, 100);
        soc.rel.eggman.affinity = clamp(soc.rel.eggman.affinity - sting, -100, 100);
        soc.rel.eggman.mood = -3;
        soc.rel.eggman.lastAct = "destroy";
        const eg = this.ents.find((e) => e.npcId === "eggman");
        if (eg) {
          eg.bark = st.s.kind === "mine" ? "MY MINE! Do you know what those cost?!" : "You'll PAY for that, hedgehog!";
          eg.barkT = 11;
        }
        if (soc.rel.eggman.affinity <= -80 && soc.warState !== "war") {
          soc.warState = "war";
          this.warBuildT = 55;
          this.toast("🚨 That was the last straw. EGGMAN DECLARES WAR!", "#ff4040", true);
          addWorldEvent(soc, "Sonic's raids pushed Eggman past -80. He declared war.");
          audio.play("boss");
        }
      } else {
        this.toast(`${def.name} destroyed! ${NPC_META[st.s.owner as NPCId]?.name ?? "Someone"} is NOT happy.`, "#ff8080", true);
        const r = this.save.social.rel[st.s.owner as NPCId];
        if (r) { r.affinity = clamp(r.affinity - 40, -100, 100); r.mood = -3; r.lastAct = "destroy"; }
        const owner = this.ents.find((e) => e.npcId === st.s.owner);
        if (owner) {
          owner.bark = st.s.kind === "house" ? "Sonic?! That was my HOME! You owe me a new roof!" : "You smashed what we built together?!";
          owner.barkT = 12;
          owner.visitTarget = owner.home?.clone();
          owner.visitT = 25;
          if (owner.pos.distanceTo(this.p) < 32 && !owner.dueling) this.startNpcDuel(owner);
        }
        this.save.social.reputation = clamp(this.save.social.reputation - 15, -100, 100);
      }
      this.save.social.raidFlags.unshift(`destroyed the ${def.name}`);
      if (this.save.social.raidFlags.length > 8) this.save.social.raidFlags.pop();
    }
    this.persist();
  }
  nearestStruct(kind?: string, hostileOnly = false) {
    let best: { s: Structure; obj: THREE.Group; colliders: Box[] } | null = null, bd = Infinity;
    for (const st of this.structs) {
      if (kind && st.s.kind !== kind) continue;
      const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
      if (hostileOnly && !def.hostile) continue;
      const d = Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z);
      if (d < bd) { bd = d; best = st; }
    }
    return best;
  }
  warBuildT = 0;
  warHadHostiles = false;
  homeActivityPhases = new Map<number, number>();
  autoBuildT = 0;
  unitObjs = new Map<number, THREE.Group>();
  repairObjs = new Map<number, THREE.Group>();
  unitAttackT = new Map<number, number>();
  npcHurtT = new Map<string, number>();
  unitFreezeT = 0;
  warBeams: { obj: THREE.Line; life: number }[] = [];

  // ---------- AUTONOMOUS BUILDERS ----------
  // Tails and Eggman gather their own materials and build for THEMSELVES, slowly.
  // Neither will build a house for a third party without being asked (and paid).
  private queueBuildJob(owner: NPCId, kind: string, upgradeId: number | null = null, at?: { x: number; z: number }) {
    const soc = this.save.social;
    if (soc.buildJobs.some((j) => j.owner === owner)) return false;
    const old = upgradeId === null ? null : soc.structures.find((s) => s.id === upgradeId);
    const anchor = at ?? (kind === "colossus" ? { x: L.guardian.p[0], z: L.guardian.p[2] } : old ?? (owner === "eggman"
      ? this.eggmanAnchor(kind)
      : this.ents.find((e) => e.npcId === owner)?.home ?? this.p));
    let site = old ? { x: old.x, z: old.z } : this.structSite(kind, owner, anchor);
    if (kind === "colossus") site = { x: L.guardian.p[0], z: L.guardian.p[2] };
    // Tails assembles the Tornado on his own runway, beside the hangar.
    else if (kind === "tornado") {
      const ws = soc.structures.find((s) => s.kind === "workshop" && s.owner === "tails");
      site = ws ? { x: ws.x + 3, z: ws.z + 26, y: 0 } as any : site;
      (site as any).y = heightAt(site.x, site.z);
    } else if (heightAt(site.x, site.z) < 4) {
      // RESTORE v17 (Б2): the old fallback re-anchored EVERY wet site to {0,0} — the map
      // centre next to the plaza loop — which is why Eggman "always built in one place".
      // Retry with fresh pseudo-random anchors instead; the island-wide sweep inside
      // structSite is the true last resort.
      for (let attempt = 1; attempt <= 5 && heightAt(site.x, site.z) < 4; attempt++) {
        const seed = soc.structSeq * 7 + attempt * 131;
        site = this.structSite(kind, owner, { x: -720 + ((seed * 173) % 1400), z: -720 + ((seed * 271) % 1400) });
      }
    }
    soc.buildJobs.push({ owner, kind, x: site.x, z: site.z, progress: 0, upgradeId });
    const npc = this.ents.find((e) => e.npcId === owner);
    if (npc) { npc.bark = upgradeId ? `Heading out to upgrade my ${kind}.` : `Surveying a site for my ${kind}.`; npc.barkT = 12; }
    this.notice(`${owner === "eggman" ? "🥚" : "🦊"} ${NPC_META[owner].name} is travelling to a ${kind} construction site.`, owner === "eggman" ? "#ff8a65" : "#8fe8ff");
    this.persist();
    return true;
  }

  // Posted guard badniks. While an Egg base stands, destroyed guards are replaced
  // slowly from the base's own stockpile.
  postGuard(s: Structure, index = 0) {
    const a = s.id + index * 2.4;
    const gx = s.x + Math.cos(a) * 9, gz = s.z + Math.sin(a) * 9;
    const o = M.buildMotobug(); o.scale.setScalar(0.85);
    this.addEnt({
      kind: "motobug", pos: new THREE.Vector3(gx, heightAt(gx, gz) + 0.2, gz), obj: o, r: 1.5,
      home: new THREE.Vector3(gx, heightAt(gx, gz), gz), shootT: 3, guardOf: s.id,
    });
  }

  private spawnEggGuards(authorise = false) {
    const soc = this.save.social;
    if (!soc.raidFlags.includes("egg:guards")) return;
    for (const s of soc.structures.filter((x) => x.owner === "eggman" && x.built)) {
      const want = authorise ? 2 : 1;                       // first posting sends a pair
      const have = this.ents.filter((e) => e.alive && e.guardOf === s.id).length;
      for (let n = have; n < want; n++) this.postGuard(s as Structure, n);
    }
  }

  // RESTORE v17 (обзор: «базы впритык к мастерской» + запрос владельца на тактики):
  // Эггман выбирает места ОСМЫСЛЕННО, по одной из тактик; турели — всегда у своих
  // построек. Тактика меняется, если при текущей он теряет 3+ здания.
  //  cluster — всё кучно вокруг главной базы (легче оборонять);
  //  spread  — разнести по острову (сложнее выбить всё разом);
  //  remote  — как можно дальше от домов героев (тише строиться).
  private eggmanAnchor(kind: string): { x: number; z: number } {
    const soc = this.save.social;
    const own = soc.structures.filter((s) => s.owner === "eggman" && s.built);
    const main = own.find((s) => s.kind === "base") ?? own[0];
    const rnd = (i: number) => ({
      x: -720 + ((soc.structSeq * 173 + i * 397) % 1400),
      z: -720 + ((soc.structSeq * 271 + i * 523) % 1400),
    });
    if (kind === "turret" && own.length) {
      const post = [...own].sort((a, b) => this.priority(a) - this.priority(b))[0];
      const a = (soc.structSeq * 2.1) % (Math.PI * 2);
      return { x: post.x + Math.cos(a) * 13, z: post.z + Math.sin(a) * 13 };
    }
    if (soc.eggmanTactic === "cluster" && main) {
      const a = (soc.structSeq * 2.4) % (Math.PI * 2);
      const r = 45 + ((soc.structSeq * 13) % 40);
      return { x: main.x + Math.cos(a) * r, z: main.z + Math.sin(a) * r };
    }
    if (soc.eggmanTactic === "spread" && own.length) {
      for (let i = 0; i < 6; i++) {
        const c = rnd(i);
        if (!own.some((st) => Math.hypot(st.x - c.x, st.z - c.z) < 250)) return c;
      }
      return rnd(0);
    }
    // remote (и первая база любой тактики): максимально далеко от чужих домов
    let best = rnd(0), bd = -1;
    for (let i = 0; i < 6; i++) {
      const c = rnd(i);
      let dmin = Infinity;
      for (const e of this.ents) if (e.npcId && e.npcId !== "eggman" && e.home)
        dmin = Math.min(dmin, Math.hypot(c.x - e.home.x, c.z - e.home.z));
      if (dmin > bd) { bd = dmin; best = c; }
    }
    return best;
  }

  private queueRepairJob(owner: NPCId, st: Structure) {
    const soc = this.save.social;
    if (soc.buildJobs.some((j) => j.owner === owner)) return false;
    soc.buildJobs.push({ owner, kind: `repair:${st.kind}`, x: st.x, z: st.z, progress: 0, upgradeId: st.id });
    const npc = this.ents.find((e) => e.npcId === owner);
    if (npc) { npc.bark = `My ${STRUCTURES[st.kind].name} needs me. Going to repair it myself.`; npc.barkT = 10; }
    this.notice(`🔧 ${NPC_META[owner].name} is walking to repair a damaged ${STRUCTURES[st.kind].name}.`, owner === "eggman" ? "#ff8a65" : "#8fe8ff");
    return true;
  }

  private autonomousBuild() {
    const soc = this.save.social;
    // Проиграл 3+ здания при этой тактике — переосмысливает стратегию.
    if (soc.tacticLosses >= 3) {
      const order: ("cluster" | "spread" | "remote")[] = ["cluster", "spread", "remote"];
      soc.eggmanTactic = order[(order.indexOf(soc.eggmanTactic) + 1) % order.length];
      soc.tacticLosses = 0;
      const label = soc.eggmanTactic === "cluster" ? "fortress cluster — everything around the main base"
        : soc.eggmanTactic === "spread" ? "dispersal — installations scattered across the island"
        : "remote industry — building far from prying heroes";
      this.notice(`🥚 Eggman rethought his strategy: ${label}.`, "#ff8a65");
      addWorldEvent(soc, "After painful losses Eggman switched his construction strategy.");
    }
    const stock = soc.builderStock;
    const owned = (kind: string, owner: string) => soc.structures.filter((s) => s.kind === kind && s.owner === owner);
    const spendStock = (owner: NPCId, amount: number) => { if ((stock[owner] ?? 0) < amount) return false; stock[owner] -= amount; return true; };
    stock.tails = (stock.tails ?? 2) + 1;

    // A standing base slowly replaces posted guard badniks.
    if (soc.structures.some((s) => s.kind === "base" && s.owner === "eggman" && s.built)) this.spawnEggGuards();

    // Tails: hangar -> runway -> his house -> palms -> lab. Each is a visible tier.
    if (!soc.buildJobs.some((j) => j.owner === "tails")) {
      const damaged = soc.structures.filter((s) => s.owner === "tails" && s.hp < this.structureMaxHp(s) * 0.72)
        .sort((a, b) => a.hp / this.structureMaxHp(a) - b.hp / this.structureMaxHp(b))[0];
      const workshop = owned("workshop", "tails")[0];
      if (damaged) this.queueRepairJob("tails", damaged as Structure);
      else if (!workshop && spendStock("tails", 4)) this.queueBuildJob("tails", "workshop");
      // RESTORE v17 (Б8): no separate pedestal build — the plaza shrine is the bank.
      else if (workshop && (workshop.tier ?? 1) === 1 && spendStock("tails", 4)) this.queueBuildJob("tails", "workshop", workshop.id);
      else if (workshop && !owned("house", "tails").length && spendStock("tails", 5)) this.queueBuildJob("tails", "house");
      else if (workshop && (workshop.tier ?? 1) === 2 && spendStock("tails", 6)) this.queueBuildJob("tails", "workshop", workshop.id);
      else if (workshop && (workshop.tier ?? 1) === 3 && spendStock("tails", 8)) this.queueBuildJob("tails", "workshop", workshop.id);
      // Once the runway exists, Tails assembles the Tornado himself on it.
      else if (workshop && (workshop.tier ?? 1) >= 2 && soc.tornadoLevel === 0 && !this.structs.some((st) => st.s.kind === "tornado") && spendStock("tails", 7))
        this.queueBuildJob("tails", "tornado");
    }

    // Eggman dependency chain: FIRST base is free, then mines, base upgrades,
    // factories and extra bases only if his private economy can afford them.
    if (!soc.buildJobs.some((j) => j.owner === "eggman")) {
      const bases = owned("base", "eggman"), mines = owned("mine", "eggman"), factories = owned("factory", "eggman");
      const main = bases[0];
      const critical = [...bases, ...factories, ...mines]
        .filter((s) => s.hp < this.structureMaxHp(s) * 0.45)
        .sort((a, b) => this.priority(a) - this.priority(b) || a.hp - b.hp)[0];
      const hasRepairBot = soc.repairRobots.length > 0;
      if (critical && !hasRepairBot) this.queueRepairJob("eggman", critical as Structure);
      else if (!main) this.queueBuildJob("eggman", "base"); // first base is free
      else if (mines.length < 1 && soc.eggmanParts >= 5) { soc.eggmanParts -= 5; this.queueBuildJob("eggman", "mine"); }
      else if ((main.tier ?? 1) < 2 && soc.eggmanParts >= 8 && soc.eggmanCores >= 2) { soc.eggmanParts -= 8; soc.eggmanCores -= 2; this.queueBuildJob("eggman", "base", main.id); }
      else if (mines.length < 2 && soc.eggmanParts >= 7) { soc.eggmanParts -= 7; this.queueBuildJob("eggman", "mine"); }
      else if (!factories.length && (main.tier ?? 1) >= 2 && mines.length >= 1 && soc.eggmanParts >= 12 && soc.eggmanCores >= 4 && soc.eggmanDrives >= 1) {
        soc.eggmanParts -= 12; soc.eggmanCores -= 4; soc.eggmanDrives -= 1; this.queueBuildJob("eggman", "factory");
      } else if ((main.tier ?? 1) < 3 && factories.length && soc.eggmanParts >= 14 && soc.eggmanCores >= 5 && soc.eggmanDrives >= 2) {
        soc.eggmanParts -= 14; soc.eggmanCores -= 5; soc.eggmanDrives -= 2; this.queueBuildJob("eggman", "base", main.id);
      } else if (factories[0] && (factories[0].tier ?? 1) < 2 && soc.eggmanParts >= 12 && soc.eggmanCores >= 4) {
        soc.eggmanParts -= 12; soc.eggmanCores -= 4; this.queueBuildJob("eggman", "factory", factories[0].id);
      } else if (factories[0] && (factories[0].tier ?? 1) < 3 && (main.tier ?? 1) >= 3 && soc.eggmanParts >= 18 && soc.eggmanCores >= 7 && soc.eggmanDrives >= 2) {
        soc.eggmanParts -= 18; soc.eggmanCores -= 7; soc.eggmanDrives -= 2; this.queueBuildJob("eggman", "factory", factories[0].id);
      } else if (bases.length < 3 && soc.eggmanParts >= 18 && soc.eggmanCores >= 5) {
        soc.eggmanParts -= 18; soc.eggmanCores -= 5; this.queueBuildJob("eggman", "base");
      } else if (soc.warState === "war" && factories[0] && soc.structures.filter((s) => s.kind === "turret" && s.owner === "eggman").length < 5 && soc.eggmanParts >= 8 && soc.eggmanCores >= 2) {
        soc.eggmanParts -= 8; soc.eggmanCores -= 2; this.queueBuildJob("eggman", "turret");
      } else if (soc.warState === "war" && factories[0] && (factories[0].tier ?? 1) >= 2 && !soc.colossusReady && soc.eggmanParts >= 25 && soc.eggmanCores >= 8 && soc.eggmanDrives >= 2) {
        soc.eggmanParts -= 25; soc.eggmanCores -= 8; soc.eggmanDrives -= 2; this.queueBuildJob("eggman", "colossus");
      } else if (mines.length < 4 && soc.eggmanParts >= 10) {
        soc.eggmanParts -= 10; this.queueBuildJob("eggman", "mine");
      }
    }

    // While at war he keeps small guard badniks posted at his installations,
    // funded from the same stockpile (base must be Tier 2 to field them).
    const eggBase = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
    if (soc.warState === "war" && (eggBase?.tier ?? 1) >= 2 && soc.eggmanParts >= 4 && soc.eggmanCores >= 1) {
      const post = soc.structures.find((p) => p.owner === "eggman" && p.built &&
        this.ents.filter((e) => e.alive && e.guardOf === p.id).length < (p.kind === "base" ? 2 : 1));
      if (post) {
        soc.eggmanParts -= 4; soc.eggmanCores -= 1;
        if (!soc.raidFlags.includes("egg:guards")) soc.raidFlags.push("egg:guards");
        this.postGuard(post as Structure, this.ents.filter((e) => e.alive && e.guardOf === post.id).length);
        this.notice(`🐜 Eggman posted a guard badnik at his ${STRUCTURES[post.kind as keyof typeof STRUCTURES].name}.`, "#ff8a65");
        this.persist();
      }
    }
  }

  // Mines convert into Eggman's private parts stockpile (which he will sell).
  private mineTick() {
    const soc = this.save.social;
    const mines = soc.structures.filter((s) => s.kind === "mine" && s.built);
    const bases = soc.structures.filter((s) => s.kind === "base" && s.built);
    soc.economyTicks++;
    // Base must exist for the economy to run at all.
    if (!bases.length) return;
    const power = 1 + soc.eggmanEmeralds.length * 0.6 + (soc.eggmanHasMaster ? 5 : 0);
    soc.eggmanParts = Math.min(160, soc.eggmanParts + Math.round((2 + mines.reduce((n, m) => n + (m.tier ?? 1) * 2, 0)) * power));
    soc.eggmanCores = Math.min(40, soc.eggmanCores + Math.round(bases.reduce((n, b) => n + (b.tier ?? 1), 0) * power));
    if (soc.economyTicks % 3 === 0) soc.eggmanDrives = Math.min(12, soc.eggmanDrives + bases.filter((b) => (b.tier ?? 1) >= 2).length);
    for (const st of this.structs) {
      if (st.s.kind !== "mine") continue;
      const cart = st.obj.getObjectByName("mineCart");
      if (cart) cart.position.z = STRUCTURES.mine.d / 2 + 2 + Math.sin(this.playTime * 0.8 + st.s.id) * 1.6;
      this.burst(st.s.x, st.s.y + 4, st.s.z, 3, "#d8a86a", 5, 2);
    }
    this.notice(`⛏️ Egg economy: ${soc.eggmanParts} parts · ${soc.eggmanCores} cores · ${soc.eggmanDrives} drives`, "#e5b56f");
  }

  private eggmanEmeraldDecision() {
    const soc = this.save.social;
    if (soc.lowProfile || soc.inTransitEmerald !== null) return;
    const basePower = soc.structures.reduce((n, s) => n + (s.owner === "eggman" ? (s.tier ?? 1) : 0), 0);
    const armyPower = soc.units.reduce((n, u) => n + UNITS[u.kind as keyof typeof UNITS].hp / 80, 0);
    const emeraldPower = soc.eggmanEmeralds.length * 4 + (soc.eggmanHasMaster ? 15 : 0);
    const power = basePower + armyPower + emeraldPower;

    // Eggman always suspects the plaza shrine, but the workshop shields it:
    // he will not commit until the hangar is rubble AND he is strong enough.
    if ((soc.bankEmeralds?.length ?? 0) > 0) {
      const ws = soc.structures.find((s) => s.kind === "workshop" && s.owner === "tails");
      if (!ws && power >= 14) {
        for (const em of soc.bankEmeralds) if (!soc.emeraldSightings.some((x) => x.emerald === em)) soc.emeraldSightings.push({ emerald: em, x: L.shrine[0], z: L.shrine[2] });
      } else if (ws && this.frame % 900 === 0) {
        this.notice("🥚 Eggman eyes the plaza shrine but won't risk it — Tails' workshop still shields it.", "#c9a06a");
      }
    }

    // High-risk Master Emerald plot. Attack Knuckles first; only steal after he falls.
    if (!soc.eggmanHasMaster && power >= 22 && soc.masterEmerald === "altar") {
      const knux = this.ents.find((e) => e.npcId === "knuckles");
      if (knux && (knux.koTimer ?? 0) > 0) {
        // RESTORE v17 (deep audit v12→v13): the steal used to be REMOTE and instant —
        // Knuckles KO'd anywhere (even by Sonic in a friendly duel) teleported the
        // Master Emerald to Eggman. Now somebody must actually BE at the altar:
        // Eggman himself or a unit within 24u; otherwise a machine races there
        // (visible, interceptable) while the guardian is down.
        const ax = L.masterAltar[0], az = L.masterAltar[2];
        const eggEnt = this.ents.find((e) => e.npcId === "eggman");
        const presence = (eggEnt && Math.hypot(eggEnt.pos.x - ax, eggEnt.pos.z - az) < 24) ||
          soc.units.some((u) => Math.hypot(u.x - ax, u.z - az) < 24);
        if (presence) {
          soc.masterEmerald = "eggman"; soc.eggmanHasMaster = true; this.masterGemObj.visible = false;
          this.notice("💎 Eggman seized the Master Emerald from the unguarded altar — industry ×6!", "#ff5a45");
          soc.rel.knuckles.mood = -3; soc.rel.rouge.mood = -3;
          addWorldEvent(soc, "Eggman stole the Master Emerald after overpowering its guardian.");
        } else if (!soc.orders.some((o) => o.kind === "hunt" && Math.hypot(o.x - ax, o.z - az) < 10)) {
          const free = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id));
          if (free) {
            soc.orders.push({ id: soc.unitSeq++, kind: "hunt", unitId: free.id, x: ax, z: az, target: free.target });
            this.notice("🥚 Knuckles is down — an Egg machine is racing to the unguarded altar!", "#ff5a45");
          }
        }
      } else if (knux && !soc.units.some((u) => u.target === "knuckles")) {
        // RESTORE v17 (Б3): a guardian hunt is squad work — send up to 2 units, not one.
        const frees = soc.units.filter((u) => !soc.orders.some((o) => o.unitId === u.id) && !u.target).slice(0, 2);
        for (const f of frees) { f.target = "knuckles"; f.targetStruct = null; }
        if (frees.length) this.notice(`🥚 Eggman judged the Master Emerald worth the risk — ${frees.length} unit(s) move on Knuckles!`, "#ff5a45");
      }
    }
    if (!soc.emeraldSightings.length) return;
    // RESTORE v17 (Б3): the old code only ever processed sightings[0], and since the
    // vault sighting was pushed first, Eggman fixated on Tails' workshop forever. Rank
    // sightings by how easy they are (loose gems first, guarded vault last) and rotate
    // slowly among equals so every target eventually gets attention.
    const rankSight = (s: { emerald: number }) => {
      if (soc.bankEmeralds?.includes(s.emerald)) return 3;
      if (soc.carriedEmeralds.includes(s.emerald)) return 2;
      if (soc.npcEmeralds[String(s.emerald)]) return 1;
      return 0;
    };
    const ranked = soc.emeraldSightings.map((s, i) => ({ s, i, r: rankSight(s) })).sort((a, b) => a.r - b.r || a.i - b.i);
    const bestTier = ranked.filter((x) => x.r === ranked[0].r);
    const sight = bestTier[Math.floor(this.frame / 2700) % bestTier.length].s;
    const owner = soc.npcEmeralds[String(sight.emerald)] as NPCId | undefined;
    const inVault = soc.bankEmeralds?.includes(sight.emerald);
    const sonicHas = soc.carriedEmeralds.includes(sight.emerald);
    // Puzzles and character guardians make a gem far harder to take - Eggman knows this.
    const sealed = this.isSealed(sight.emerald) ? 22 : 0;
    const warded = this.emeraldGuards(sight.emerald) ? 16 : 0;
    const risk = (inVault ? 25 : sonicHas ? 18 + (this.super ? 20 : 0) : owner ? NPC_META[owner].maxHp * 1.8 + (soc.rel[owner].affinity > 30 ? 5 : 0) : 2) + sealed + warded;
    if (sealed && this.frame % 400 === 0) this.notice(`🌀 Eggman's scouts can't crack the glyph seal on emerald #${sight.emerald + 1}. He waits.`, "#c9a06a");
    if (power < risk) {
      if (this.frame % 300 === 0) this.notice(`🥚 Eggman delays emerald #${sight.emerald + 1}: risk ${risk.toFixed(0)} > power ${power.toFixed(0)}.`, "#c9a06a");
      return;
    }
    if (inVault) {
      // RESTORE v17 (Б8): banked emeralds sit on the plaza shrine. While Tails'
      // workshop stands it shields the shrine — Eggman assaults the hangar first;
      // once it is rubble he sends a unit to snatch a gem straight off the shrine.
      const ws = soc.structures.find((s) => s.kind === "workshop" && s.owner === "tails");
      if (ws) {
        if (!soc.structures.some((s) => s.kind === "factory" && s.owner === "eggman")) return;
        const kind = power >= 36 ? "eggcarrier" : power >= 24 ? "eggtank" : "robot";
        if (kind === "eggcarrier" && soc.units.some((u) => u.kind === "eggcarrier")) return;
        const def = UNITS[kind];
        if (soc.eggmanParts < def.parts) return;
        this.spawnUnit(kind, "eggman", "tails");
        const assault = soc.units[soc.units.length - 1];
        if (assault) assault.targetStruct = ws.id;
        this.notice(`🥚 Eggman judged the shrine worth the risk — first he must level Tails' workshop (power ${power.toFixed(0)}).`, "#ff5a45");
      } else {
        const free = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id) && !u.target);
        if (free) {
          soc.orders.push({ id: soc.unitSeq++, kind: "hunt", unitId: free.id, x: L.shrine[0], z: L.shrine[2], target: free.target });
          this.notice("🥚 The shrine is UNSHIELDED — an Egg unit is moving in to snatch a banked emerald!", "#ff4040");
        }
      }
    } else if (owner || sonicHas) {
      const target = owner ?? "sonic";
      // RESTORE v17 (Б3): attacks are squads again — commit 2-3 free units (power-based)
      // instead of trickling in one robot at a time.
      const squadSize = power >= 30 ? 3 : 2;
      const frees = soc.units.filter((u) => !soc.orders.some((o) => o.unitId === u.id) && u.target !== target).slice(0, squadSize);
      const houseId = soc.structures.find((s) => s.owner === target && s.kind === "house")?.id ?? null;
      for (const f of frees) { f.target = target; f.targetStruct = houseId; }
      if (!frees.length && soc.eggmanParts >= UNITS.eggmobile.parts && soc.eggmanCores >= 1) {
        soc.eggmanParts -= UNITS.eggmobile.parts; soc.eggmanCores--;
        this.spawnUnit("eggmobile", "eggman", target);
      }
      this.notice(`🥚 Eggman committed ${Math.max(frees.length, 1)} unit(s) for emerald #${sight.emerald + 1} (power ${power.toFixed(0)} ≥ risk ${risk.toFixed(0)}).`, "#ff5a45");
    } else {
      const scout = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id));
      if (scout) soc.orders.push({ id: soc.unitSeq++, kind: "hunt", unitId: scout.id, x: sight.x, z: sight.z, target: scout.target });
    }
  }

  private unguardedPriorityPost() {
    const soc = this.save.social;
    const posts = soc.structures.filter((s) => s.owner === "eggman" && s.built)
      .filter((s) => s.kind === "base" || s.kind === "factory" || s.kind === "mine")
      .sort((a, b) => this.priority(a) - this.priority(b));
    return posts.find((s) => !soc.orders.some((o) => o.kind === "defend" && Math.hypot(o.x - s.x, o.z - s.z) < 8));
  }

  private assignNewUnit(unitId: number) {
    const soc = this.save.social;
    const post = this.unguardedPriorityPost();
    if (post) {
      const u = soc.units.find((x) => x.id === unitId);
      if (u) soc.orders.push({ id: soc.unitSeq++, kind: "defend", unitId, x: post.x, z: post.z, target: u.target });
    }
  }

  private spawnBaseBadnik(base: Structure) {
    const x = base.x + 7, z = base.z + 7, y = heightAt(x, z);
    const o = M.buildMotobug(); o.position.set(x, y, z);
    this.addEnt({ kind: "motobug", pos: new THREE.Vector3(x, y + 1, z), obj: o, r: 1.5,
      home: new THREE.Vector3(x, y, z), shootT: 3 });
    this.notice(`🐜 Tier 1 Egg Base produced a Motobug guard.`, "#ff8a65");
  }

  private updateRobotProduction(dt: number) {
    const soc = this.save.social;
    const emeraldPower = 1 + soc.eggmanEmeralds.length * 0.6 + (soc.eggmanHasMaster ? 5 : 0);
    // Base production is deliberately slow and independent per base.
    for (const base of soc.structures.filter((s) => s.kind === "base" && s.owner === "eggman" && s.built)) {
      const key = String(base.id), tier = base.tier ?? 1;
      soc.baseProduction[key] = (soc.baseProduction[key] ?? 0) + dt * emeraldPower;
      const period = Math.max(85, 260 - tier * 35);
      if (soc.baseProduction[key] < period) continue;
      soc.baseProduction[key] = 0;
      if (tier === 1) {
        if (soc.eggmanParts >= 2 && soc.eggmanCores >= 1) { soc.eggmanParts -= 2; soc.eggmanCores--; this.spawnBaseBadnik(base as Structure); }
        continue;
      }
      const kind = tier === 2 ? "eggmobile" : "robot";
      const def = UNITS[kind];
      const cores = tier === 2 ? 1 : 2;
      if (soc.eggmanParts < def.parts || soc.eggmanCores < cores || soc.units.length >= 8) continue;
      soc.eggmanParts -= def.parts; soc.eggmanCores -= cores;
      this.spawnUnit(kind, "eggman", (["tails", "knuckles", "amy", "cream", "big", "vector"] as NPCId[])[soc.unitSeq % 6], { x: base.x + 10, z: base.z + 10 });
      this.assignNewUnit(soc.unitSeq - 1);
      this.notice(`🏭 Egg Base T${tier} slowly assembled an ${def.name}${emeraldPower > 1 ? ` (emerald ×${emeraldPower.toFixed(1)})` : ""}.`, "#ff8a65");
    }
    // Factory queues are much faster and unlock heavy tiers.
    for (const factory of soc.structures.filter((s) => s.kind === "factory" && s.owner === "eggman" && s.built)) {
      const key = String(factory.id), tier = factory.tier ?? 1;
      soc.factoryProduction[key] = (soc.factoryProduction[key] ?? 0) + dt * emeraldPower;
      const period = Math.max(34, 115 - tier * 22);
      if (soc.factoryProduction[key] < period || soc.units.length >= 9) continue;
      soc.factoryProduction[key] = 0;
      const carrierExists = soc.units.some((u) => u.kind === "eggcarrier");
      const kind = tier >= 3 && !carrierExists && soc.eggmanParts >= 40 && soc.eggmanCores >= 15 && soc.eggmanDrives >= 4
        ? "eggcarrier" : tier >= 2 && soc.eggmanDrives >= 1 ? "eggtank" : "robot";
      const def = UNITS[kind];
      const cores = kind === "eggcarrier" ? 15 : kind === "eggtank" ? 4 : 2;
      const drives = kind === "eggcarrier" ? 4 : kind === "eggtank" ? 1 : 0;
      if (soc.eggmanParts < def.parts || soc.eggmanCores < cores || soc.eggmanDrives < drives) continue;
      soc.eggmanParts -= def.parts; soc.eggmanCores -= cores; soc.eggmanDrives -= drives;
      this.spawnUnit(kind, "eggman", (["tails", "knuckles", "amy", "cream", "big", "vector"] as NPCId[])[soc.unitSeq % 6], { x: factory.x + 12, z: factory.z + 12 });
      this.assignNewUnit(soc.unitSeq - 1);
      this.notice(`🏗️ Robot Factory T${tier} completed an ${def.name}${emeraldPower > 1 ? ` at ×${emeraldPower.toFixed(1)} power` : ""}.`, "#ff8a65");
    }
  }

  private updateBuildJobs(dt: number) {
    const soc = this.save.social;
    for (const job of [...soc.buildJobs]) {
      const npc = this.ents.find((e) => e.npcId === job.owner);
      if (!npc || npc.dueling) continue;
      if (this.dialog?.npc === npc) continue; // разговор важнее стройки — стоит и слушает
      if (Math.hypot(npc.pos.x - this.p.x, npc.pos.z - this.p.z) < 6.5) {
        npc.obj.rotation.y += angleDiff(npc.obj.rotation.y, Math.atan2(this.p.x - npc.pos.x, this.p.z - npc.pos.z)) * Math.min(1, dt * 8);
        continue; // притормозил поздороваться по пути на стройку
      }
      const dx = job.x - npc.pos.x, dz = job.z - npc.pos.z, d = Math.hypot(dx, dz);
      if (d > 5) {
        const speed = job.owner === "eggman" ? 18 : 11;
        npc.pos.x += dx / d * Math.min(d, speed * dt);
        npc.pos.z += dz / d * Math.min(d, speed * dt);
        const gy = heightAt(npc.pos.x, npc.pos.z);
        npc.pos.y = gy + (job.owner === "eggman" ? 4 : 1);
        npc.obj.position.set(npc.pos.x, npc.pos.y - 1, npc.pos.z);
        npc.obj.rotation.y = Math.atan2(dx, dz);
        npc.bark = job.owner === "eggman" ? "Flying to inspect my new construction site!" : "Heading to the build site with my tools!";
        npc.barkT = 3;
        continue;
      }
      job.progress += dt;
      npc.obj.rotation.y += dt * 3;
      if (this.frame % 12 === 0) this.burst(job.x, heightAt(job.x, job.z) + 2, job.z, 3, job.owner === "eggman" ? "#ff7030" : "#8fe8ff", 5);
      npc.bark = `Building ${job.kind}... ${Math.min(100, Math.round(job.progress / 24 * 100))}%`;
      npc.barkT = 3;
      if (job.progress < 24) continue;
      if (job.kind.startsWith("repair:")) {
        const st = this.structs.find((s) => s.s.id === job.upgradeId);
        if (st) {
          st.s.hp = this.structureMaxHp(st.s);
          this.notice(`🔧 ${NPC_META[job.owner].name} personally restored ${STRUCTURES[st.s.kind].name} to full HP.`, job.owner === "eggman" ? "#ff8a65" : "#8fe8ff");
          this.burst(st.s.x, st.s.y + 3, st.s.z, 26, "#ffd23a", 8);
        }
      } else if (job.kind === "tornado") {
        // Tails finished the airframe: the Tornado appears parked on the runway.
        if (!this.structs.some((st) => st.s.kind === "tornado")) {
          const tx = job.x, tz = job.z;
          const s: Structure = { id: soc.structSeq++, kind: "tornado", owner: "tails", x: tx, y: heightAt(tx, tz), z: tz, hp: STRUCTURES.tornado.hp, built: true, tier: 1 };
          soc.structures.push(s); this.spawnStructMesh(s);
        }
        soc.tornadoLevel = Math.max(1, soc.tornadoLevel);
        npc.bark = "She's airworthy, Sonic! Take her up whenever you like!"; npc.barkT = 12;
        this.notice("✈️ Tails built the Tornado on his runway — board it with [E].", "#ffd23a");
        addWorldEvent(soc, "Tails finished assembling the Tornado himself on his new runway.");
      } else if (job.kind === "colossus") {
        soc.colossusReady = true;
        soc.colossusBuilds++;
        this.guardian.dead = false; this.guardian.state = "idle"; this.guardian.active = false;
        this.guardian.obj.rotation.set(0, 0, 0); this.guardian.pos.copy(this.guardian.home); this.guardian.obj.position.copy(this.guardian.home); this.guardian.obj.visible = true;
        this.guardian.orbs.forEach((o) => { o.alive = true; o.obj.visible = true; });
        this.notice(`🤖 Eggman rebuilt the Egg Colossus at the arena (${soc.colossusBuilds} rebuilds).`, "#ff5a45");
        addWorldEvent(soc, "Eggman spent his factory resources rebuilding the Egg Colossus.");
      } else if (job.upgradeId !== null) {
        const st = this.structs.find((s) => s.s.id === job.upgradeId);
        if (st) this.upgradeStructure(st, job.owner);
      } else {
        const def = STRUCTURES[job.kind as keyof typeof STRUCTURES];
        if (def) {
          const s: Structure = { id: soc.structSeq++, kind: def.kind, owner: job.owner, x: job.x, y: heightAt(job.x, job.z), z: job.z, hp: def.hp, built: true, tier: 1 };
          soc.structures.push(s); this.spawnStructMesh(s);
          this.notice(`${def.icon} ${NPC_META[job.owner].name} completed a Tier 1 ${def.name}.`, job.owner === "eggman" ? "#ff8a65" : "#8fe8ff");
          addWorldEvent(soc, `${NPC_META[job.owner].name} completed a ${def.name}.`);
        }
      }
      soc.buildJobs = soc.buildJobs.filter((j) => j !== job);
      npc.bark = "Construction complete!"; npc.barkT = 9;
      this.persist();
    }
  }

  // ---------- WAR UNITS ----------
  spawnUnit(kind: string, owner: string, target: string, from?: { x: number; z: number }) {
    const soc = this.save.social;
    const def = UNITS[kind as keyof typeof UNITS];
    if (!def) return;
    const origin = from ?? soc.structures.find((s) => s.owner === owner && (s.kind === "factory" || s.kind === "base"))
      ?? this.ents.find((e) => e.npcId === owner)?.home ?? { x: this.p.x + 40, z: this.p.z + 40 };
    const y = heightAt(origin.x, origin.z);
    const targetStruct = soc.structures.find((s) => s.owner === target && s.kind === "house")?.id ?? null;
    const u = { id: soc.unitSeq++, kind, owner, x: origin.x, y, z: origin.z, hp: def.hp, target, targetStruct };
    soc.units.push(u);
    const obj = M.buildWarUnit(kind as "eggmobile" | "robot" | "eggtank" | "eggcarrier");
    // RESTORE (обзор): юнит не должен рождаться ВНУТРИ постройки — выталкиваем на край.
    for (const st of soc.structures.filter((x) => x.owner === "eggman" && x.built)) {
      const d0 = STRUCTURES[st.kind as keyof typeof STRUCTURES];
      if (!d0) continue;
      if (Math.abs(u.x - st.x) < d0.w / 2 + 3 && Math.abs(u.z - st.z) < d0.d / 2 + 3) {
        const ang = ((u.id * 2.4) % (Math.PI * 2));
        u.x = st.x + Math.cos(ang) * (d0.w / 2 + 8);
        u.z = st.z + Math.sin(ang) * (d0.d / 2 + 8);
      }
    }
    obj.position.set(u.x, u.y, u.z);
    this.scene.add(obj);
    this.unitObjs.set(u.id, obj);
    // RESTORE v17 (deep audit v10→v11): v11 hung a gem on EVERY unit spawned while
    // Eggman was "carrying" — decoy gems everywhere, and shooting any of them pulled
    // a real emerald out of the base vault. Since v12 the ONE courier gets its gem
    // at pickup (hunt arrival / shrine steal), so no spawn-time gem is needed.
    // RESTORE (обзор): запуск ТИХИЙ — тревога только при первом контакте с целью.
    addWorldEvent(soc, `Eggman sent a ${def.name} against ${NPC_META[target as NPCId]?.name ?? target}.`);
  }

  private updateUnits(dt: number) {
    const soc = this.save.social;
    this.unitFreezeT = Math.max(0, this.unitFreezeT - dt);
    for (const beam of this.warBeams) {
      beam.life -= dt;
      (beam.obj.material as THREE.LineBasicMaterial).opacity = clamp(beam.life * 2.5, 0, 1);
      if (beam.life <= 0) this.scene.remove(beam.obj);
    }
    this.warBeams = this.warBeams.filter((b) => b.life > 0);
    if (!soc.units.length) { if (soc.raidAlert) soc.raidAlert = null; return; }
    for (const u of [...soc.units]) {
      const def = UNITS[u.kind as keyof typeof UNITS];
      const obj = this.unitObjs.get(u.id);
      if (!obj || !def) continue;
      // The emerald courier ignores assault orders until the delivery lands.
      if (u.id === soc.courierUnitId && soc.inTransitEmerald !== null) continue;
      // Aim for the victim's house if it exists, otherwise the victim themselves.
      const house = soc.structures.find((s) => s.id === u.targetStruct);
      const victim = this.ents.find((e) => e.npcId === u.target);
      const tx = house?.x ?? victim?.pos.x ?? (u.target === "sonic" ? this.p.x : u.x);
      const tz = house?.z ?? victim?.pos.z ?? (u.target === "sonic" ? this.p.z : u.z);
      const dx = tx - u.x, dz = tz - u.z, dist = Math.hypot(dx, dz) || 1;
      // RESTORE v17 (deep audit v9→v10): v10 bolted its order-movement block on TOP
      // of the old assault-movement block, so every unit moved twice per frame —
      // orderless assaults ran at DOUBLE speed and ordered units played tug-of-war
      // between the victim and the post. One unified movement step below.
      // Eggman's orders override the assault: defend > patrol > hunt.
      const order = soc.orders.find((o) => o.unitId === u.id);
      let gx = tx, gz = tz;
      if (order && order.kind === "defend") {
        const post = soc.structures.find((s) => Math.hypot(s.x - order.x, s.z - order.z) < 6);
        if (post) {
          gx = post.x + Math.cos(this.playTime * 0.5 + u.id) * (post.kind === "base" ? 12 : 7);
          gz = post.z + Math.sin(this.playTime * 0.5 + u.id) * (post.kind === "base" ? 12 : 7);
          // Defensive units shoot back at Sonic if he is raiding the installation.
          if (Math.hypot(this.p.x - post.x, this.p.z - post.z) < 26 && this.frame % 60 === 0 && !this.flight) {
            this.fireShot(new THREE.Vector3(u.x, u.y + 2, u.z));
          }
        }
      } else if (order && order.kind === "patrol") {
        gx = order.x + Math.cos(this.playTime * 0.3 + u.id) * 22;
        gz = order.z + Math.sin(this.playTime * 0.3 + u.id) * 22;
      } else if (order && order.kind === "hunt") {
        gx = order.x; gz = order.z;
      }
      const ddx = gx - u.x, ddz = gz - u.z, gdist = Math.hypot(ddx, ddz) || 1;
      if (this.unitFreezeT <= 0 && (order ? gdist > 3 : dist > def.range * 0.5)) {
        const step = order ? def.speed * 0.8 : def.speed;
        u.x += (ddx / gdist) * step * dt;
        u.z += (ddz / gdist) * step * dt;
        obj.rotation.y = Math.atan2(ddx, ddz);
      }
      const ground = heightAt(u.x, u.z);
      u.y = u.kind === "eggcarrier" ? ground + 55 + Math.sin(this.playTime * 0.35 + u.id) * 2
        : u.kind === "eggmobile" ? ground + 4 + Math.sin(this.playTime * 2 + u.id) * 0.6 : ground;
      obj.position.set(u.x, u.y, u.z);

      // OBSERVATION: a unit records an emerald sighting only when it is genuinely
      // near the holder — Eggman has no omniscience.
      if (this.frame % 180 === u.id % 180) {
        const note = (em: number, x: number, z: number) => {
          if (soc.emeraldSightings.length >= 7 || soc.emeraldSightings.some((s) => s.emerald === em)) return;
          if (soc.eggmanEmeralds.includes(em) || soc.inTransitEmerald === em) return;
          soc.emeraldSightings.push({ emerald: em, x, z });
          this.notice(`📡 Egg unit recorded emerald #${em + 1} on the scan!`, "#ff8a65");
          addWorldEvent(soc, `Eggman's machines located Chaos Emerald #${em + 1}.`);
        };
        for (const em of soc.carriedEmeralds)
          if (Math.hypot(u.x - this.p.x, u.z - this.p.z) < 75) note(em, this.p.x, this.p.z);
        for (const [k, owner] of Object.entries(soc.npcEmeralds)) {
          const n = this.ents.find((o) => o.npcId === owner);
          if (n && Math.hypot(u.x - n.pos.x, u.z - n.pos.z) < 75) note(Number(k), n.pos.x, n.pos.z);
        }
        for (const em of this.ents.filter((e) => e.kind === "emerald" && e.alive)) {
          if (Math.hypot(u.x - em.pos.x, u.z - em.pos.z) < 55) note(em.id, em.pos.x, em.pos.z);
        }
        // The plaza shrine bank: Eggman suspects it, but only dares plan when powerful.
        const industry = soc.structures.filter((s) => s.owner === "eggman").length * 3 + soc.units.length;
        if (industry >= 9 && Math.hypot(u.x - L.shrine[0], u.z - L.shrine[2]) < 75) {
          for (const em of soc.bankEmeralds ?? []) note(em, L.shrine[0], L.shrine[2]);
        }
      }

      // A scouting unit that reaches an unattended, observed emerald picks it up
      // and becomes a visible courier heading back to base.
      if (order?.kind === "hunt" && gdist < 8) {
        const emerald = this.ents.find((e) => e.kind === "emerald" && e.alive && Math.hypot(e.pos.x - u.x, e.pos.z - u.z) < 12);
        // RESTORE v17 (Б8): an unshielded plaza shrine can be robbed — a unit that
        // reaches it while Tails' workshop is down snatches ONE banked emerald.
        const shrineDist = Math.hypot(u.x - L.shrine[0], u.z - L.shrine[2]);
        const shrineOpen = (soc.bankEmeralds?.length ?? 0) > 0 && shrineDist < 14 &&
          !soc.structures.some((s) => s.kind === "workshop" && s.owner === "tails" && s.built);
        // RESTORE v17 (deep audit v9→v10): sealed emeralds (conds AND glyph seals)
        // are untouchable for Eggman's units too — the cage is real.
        if (emerald && !this.emeraldGuards(emerald.id) && !this.isSealed(emerald.id)) {
          // RESTORE v17 (вердикт владельца): робот НЕ уносит полевой камень сам —
          // он запирает его в КЛЕТКУ на месте, а забирать прилетает Эггман лично.
          // (Простые бадники — мотобаги/жуки — изумруды не трогают вовсе: подбор
          // есть только у боевых юнитов с hunt-приказом.)
          emerald.alive = false; emerald.obj.visible = false;
          soc.orders = soc.orders.filter((o) => o.unitId !== u.id);
          soc.cagedEmeralds.push({ em: emerald.id, x: u.x, z: u.z });
          this.notice(`🔒 ${def.name} CAGED emerald #${emerald.id + 1} in the field — Eggman will fly out to collect it! Smash the cage to free it.`, "#ff5a45");
          addWorldEvent(soc, `An Egg machine locked a Chaos Emerald in a field cage.`);
          this.persist();
        } else if (shrineOpen) {
          const emId = soc.bankEmeralds.shift()!;
          soc.emeraldSightings = soc.emeraldSightings.filter((s) => s.emerald !== emId);
          if (this.shrineEms[emId]) this.shrineEms[emId].visible = this.save.emeralds[emId];
          soc.orders = soc.orders.filter((o) => o.unitId !== u.id);
          soc.inTransitEmerald = emId; soc.courierUnitId = u.id; soc.eggmanCarrying = true;
          const gem = M.buildEmerald(EM_COLORS[emId % 7]); gem.scale.setScalar(0.55); gem.name = "carriedEmerald";
          gem.position.y = u.kind === "eggcarrier" ? 30 : u.kind === "eggtank" ? 11 : u.kind === "robot" ? 9 : 5;
          obj.add(gem);
          this.notice(`🏛️ ${def.name} snatched emerald #${emId + 1} off the unshielded plaza shrine!`, "#ff4040");
          addWorldEvent(soc, "An Egg unit robbed the plaza shrine while its workshop shield was down.");
        } else if (soc.masterEmerald === "altar" && !soc.eggmanHasMaster &&
          Math.hypot(u.x - L.masterAltar[0], u.z - L.masterAltar[2]) < 14 &&
          (this.ents.find((e) => e.npcId === "knuckles")?.koTimer ?? 0) > 0) {
          // RESTORE v17 (deep audit v12→v13): the machine sent to the unguarded altar
          // completes the Master Emerald theft ON ARRIVAL (no more remote teleport).
          soc.masterEmerald = "eggman"; soc.eggmanHasMaster = true; this.masterGemObj.visible = false;
          soc.rel.knuckles.mood = -3; soc.rel.rouge.mood = -3;
          soc.orders = soc.orders.filter((o) => o.unitId !== u.id);
          this.notice("💎 An Egg machine hauled the Master Emerald off the unguarded altar — industry ×6!", "#ff5a45");
          addWorldEvent(soc, "Eggman stole the Master Emerald after overpowering its guardian.");
          audio.play("boss"); this.camShake = 0.6;
        } else soc.orders = soc.orders.filter((o) => o.unitId !== u.id);
      }

      // Attack the target on a fixed cadence.
      if (!u.alerted && dist < 55) {
        u.alerted = true;
        soc.raidAlert = `${def.name} attacking ${NPC_META[u.target as NPCId]?.name ?? u.target}!`;
        this.notice(`${def.icon} ${def.name} is ATTACKING ${NPC_META[u.target as NPCId]?.name ?? u.target}!`, "#ff8a65");
        audio.play("boss");
      }
      const cd = (this.unitAttackT.get(u.id) ?? 0) - (this.unitFreezeT > 0 ? 0 : dt);
      this.unitAttackT.set(u.id, cd);
      if (cd <= 0 && dist < def.range) {
        this.unitAttackT.set(u.id, u.kind === "eggcarrier" ? 4.5 : 2.2);
        this.burst(u.x, u.y + 2, u.z, u.kind === "eggcarrier" ? 32 : 12, u.kind === "eggcarrier" ? "#ff2020" : "#ff7a30", u.kind === "eggcarrier" ? 22 : 10);
        audio.play("hit");
        const target = this.structs.find((st) => st.s.id === u.targetStruct);
        // A Guardian Pact hardens that character's buildings against raids.
        const pacted = soc.raidFlags.includes(`pact:${u.target}`) || soc.raidFlags.includes(`fortify:${u.target}`) ||
          soc.raidFlags.includes(`firewall:${u.target}`) || soc.raidFlags.includes("defence:drones");
        if (target) {
          const masterLaser = u.kind === "eggcarrier" && soc.eggmanHasMaster ? 5 : 1;
          this.damageStructure(target, (pacted ? Math.ceil(def.damage * 0.4) : def.damage) * masterLaser, false);
          if (u.kind === "eggcarrier") {
            this.camShake = 0.75;
            const lineG = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(u.x, u.y + 12, u.z),
              new THREE.Vector3(tx, heightAt(tx, tz) + 2, tz),
            ]);
            const beam = new THREE.Line(lineG, new THREE.LineBasicMaterial({ color: soc.eggmanHasMaster ? "#18e858" : "#ff2018", transparent: true, opacity: 1 }));
            this.scene.add(beam);
            this.warBeams.push({ obj: beam, life: 0.45 });
            this.notice(`☁️ Egg Carrier ${soc.eggmanHasMaster ? "MASTER-POWERED " : ""}super-laser hit ${NPC_META[u.target as NPCId]?.name ?? u.target}'s home!`, soc.eggmanHasMaster ? "#3eff7a" : "#ff5a45");
          }
        }
        else if (u.target === "sonic" && Math.hypot(this.p.x - u.x, this.p.z - u.z) < def.range) {
          this.hurt(new THREE.Vector3(u.x, u.y, u.z));
        }
        else if (victim && victim.pos.distanceTo(new THREE.Vector3(u.x, u.y, u.z)) < def.range) {
          const damage = u.kind === "eggcarrier" ? 3 : u.kind === "eggtank" ? 2 : 1;
          victim.hp = Math.max(0, (victim.hp ?? victim.maxHp ?? NPC_META[victim.npcId!].maxHp) - damage);
          const hurt = (this.npcHurtT.get(u.target) ?? 0) + damage;
          this.npcHurtT.set(u.target, hurt);
          victim.bark = (victim.hp ?? 0) <= 2 ? "I can't hold it off alone! HELP!" : "Back off, you rust bucket!";
          victim.barkT = 6;
          if ((victim.hp ?? 0) <= 0 && (victim.koTimer ?? 0) <= 0) {
            victim.koTimer = 12;
            victim.dueling = false;
            const rings = soc.npcRings[victim.npcId!] ?? 0;
            if (rings) { this.spawnSpill(victim.pos.clone().setY(victim.pos.y + 1), Math.min(20, rings), false); soc.npcRings[victim.npcId!] = 0; }
            this.npcEmeraldPolicy(0); // immediately drops anything they carried
            this.notice(`💥 ${NPC_META[victim.npcId!].name} was defeated by Eggman's ${def.name}!`, "#ff8080");
            addWorldEvent(soc, `${NPC_META[victim.npcId!].name} fell defending against an ${def.name}.`);
          }
        }
      }

      // Defenders: the victim fights back, and nearby friends rally if outnumbered.
      const attackers = soc.units.filter((x) => x.target === u.target).length;
      const allies = this.ents.filter((e) => e.kind === "npc" && e.npcId !== u.target &&
        soc.rel[e.npcId!].affinity > -20 && e.npcId !== "eggman" && e.npcId !== "metal" &&
        Math.hypot(e.pos.x - tx, e.pos.z - tz) < 220);
      const rallied = allies.slice(0, Math.min(allies.length, attackers + 1));
      // Rally: neighbours answer when a friend is losing OR they are outnumbered.
      const victimStruggling = !!victim && (victim.hp ?? 99) < (victim.maxHp ?? 99);
      if ((attackers > 1 || victimStruggling) && this.frame % 90 === 0) {
        // RALLY SPAM FIX (restore v17): only announce allies that are NEWLY joining the
        // defence. The old code re-toasted the full `rallied` list every 90 frames for as
        // long as the attack lasted, spamming the same notification nonstop.
        const newDefenders: Ent[] = [];
        for (const ally of rallied) {
          if (soc.defenders.includes(ally.npcId!)) continue;
          soc.defenders.push(ally.npcId!);
          newDefenders.push(ally);
          ally.visitTarget = new THREE.Vector3(tx, heightAt(tx, tz) + 1, tz);
          ally.visitT = 60;
          ally.bark = `${NPC_META[u.target as NPCId]?.name ?? "A friend"} is under attack — I'm going!`;
          ally.barkT = 9;
        }
        if (newDefenders.length) this.toast(`🛡️ ${newDefenders.map((a) => NPC_META[a.npcId!].name).join(", ")} rallied to defend ${NPC_META[u.target as NPCId]?.name}.`, "#7dffb0", true);
      }
      // Anyone standing close enough chips the machine down.
      const nearDefenders = this.ents.filter((e) => e.kind === "npc" && e.npcId !== "eggman" && e.npcId !== "metal" &&
        Math.hypot(e.pos.x - u.x, e.pos.z - u.z) < 16);
      if (nearDefenders.length && this.frame % 45 === 0) {
        const bounty = soc.raidFlags.includes("bounty") ? 2 : 1;
        u.hp -= 6 * nearDefenders.length * bounty;
        this.burst(u.x, u.y + 2, u.z, 8, "#8fe8ff", 8);
      }
      // Shadow's night patrol grinds machines down in the dark.
      const night = this.tod < 0.25 || this.tod > 0.78;
      if (night && soc.raidFlags.includes("patrol:shadow") && this.frame % 60 === 0) {
        u.hp -= 10;
        this.burst(u.x, u.y + 2.5, u.z, 6, "#ff2035", 7);
      }

      if (u.hp <= 0) {
        soc.orders = soc.orders.filter((o) => o.unitId !== u.id);
        this.killUnit(u.id, false);
      }
    }
    if (!soc.units.length) { soc.raidAlert = null; soc.orders = []; }
    // Repair robots crawl between Eggman's installations OR wounded units.
    for (const r of [...soc.repairRobots]) {
      let rob = this.repairObjs.get(r.id);
      if (!rob) {
        rob = M.buildMotobug(); rob.scale.setScalar(0.62); rob.name = "repairRobot";
        this.scene.add(rob); this.repairObjs.set(r.id, rob);
      }
      const damagedPosts = soc.structures.filter((s) => s.owner === "eggman" && s.hp < this.structureMaxHp(s))
        .sort((a, b) => this.priority(a) - this.priority(b) || a.hp / this.structureMaxHp(a) - b.hp / this.structureMaxHp(b));
      const damagedUnits = soc.units.filter((u) => u.hp < UNITS[u.kind as keyof typeof UNITS].hp)
        .sort((a, b) => a.hp / UNITS[a.kind as keyof typeof UNITS].hp - b.hp / UNITS[b.kind as keyof typeof UNITS].hp);
      const md = soc.metalDown;
      const post = damagedPosts[0];
      const unit = !post && !md ? damagedUnits[0] : undefined;
      if (!post && !unit && !md) continue;
      const tx = md ? md.x : post ? post.x + 7 : unit!.x, tz = md ? md.z : post ? post.z + 7 : unit!.z;
      const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz) || 1;
      if (d > 2) { r.x += dx / d * 8 * dt; r.z += dz / d * 8 * dt; }
      else if (this.frame % 45 === 0) {
        if (md) {
          soc.metalDown = null;
          const metal = this.ents.find((e) => e.npcId === "metal");
          if (metal) { metal.hp = NPC_META.metal.maxHp; metal.obj.rotation.z = 0; }
          this.notice("🔧 A repair robot patched Metal Sonic back together.", "#ff8a65");
        }
        else if (post) { post.hp = Math.min(this.structureMaxHp(post), post.hp + 4); r.structId = post.id; }
        else if (unit) unit.hp = Math.min(UNITS[unit.kind as keyof typeof UNITS].hp, unit.hp + 5);
        this.burst(tx, heightAt(tx, tz) + 2, tz, 5, "#ffb347", 4);
      }
      rob.position.set(r.x, heightAt(r.x, r.z), r.z);
      rob.rotation.y = Math.atan2(dx, dz);
    }
    for (const [id, obj] of this.repairObjs) if (!soc.repairRobots.some((r) => r.id === id)) { this.scene.remove(obj); this.repairObjs.delete(id); }
  }

  killUnit(id: number, bySonic: boolean) {
    const soc = this.save.social;
    const u = soc.units.find((x) => x.id === id);
    const obj = this.unitObjs.get(id);
    if (!u || !obj) return;
    const def = UNITS[u.kind as keyof typeof UNITS];
    // If the courier carrying an emerald goes down, the emerald comes back to Sonic.
    if (soc.courierUnitId === u.id && soc.inTransitEmerald !== null) {
      const em = soc.inTransitEmerald;
      soc.inTransitEmerald = null;
      soc.courierUnitId = null;
      soc.eggmanCarrying = false;
      if (!soc.carriedEmeralds.includes(em)) {
        soc.carriedEmeralds.push(em);
        this.notice(`💠 The courier went down — emerald #${em + 1} fell to you!`, "#ffd23a");
      } else this.notice(`💠 The courier was destroyed and its emerald lost in transit.`, "#ffd23a");
      addWorldEvent(soc, "Sonic's raid destroyed Eggman's emerald courier.");
    }
    this.burst(u.x, u.y + 2, u.z, 50, "#ff9030", 18);
    this.burst(u.x, u.y + 1, u.z, 26, "#8899aa", 14);
    audio.play("boss");
    this.camShake = 0.6;
    this.scene.remove(obj);
    this.unitObjs.delete(id);
    this.unitAttackT.delete(id);
    soc.units = soc.units.filter((x) => x.id !== id);
    if (bySonic) {
      const bounty = soc.raidFlags.includes("bounty") ? 2 : 1;
      this.score += 1200 * bounty;
      this.giveItem("parts", Math.max(2, Math.floor(def.parts / 2)) * bounty);
      this.giveItem("badnikcore", 1);
      this.addRings(25 * bounty);
      // Shooting down a machine carrying an emerald returns it to Sonic.
      const gem = obj.getObjectByName("carriedEmerald");
      if (gem) {
        obj.remove(gem);
        if (soc.courierUnitId === u.id && soc.inTransitEmerald !== null) {
          const em = soc.inTransitEmerald;
          soc.inTransitEmerald = null;
          soc.courierUnitId = null;
          soc.eggmanCarrying = false;
          if (!soc.carriedEmeralds.includes(em)) soc.carriedEmeralds.push(em);
          this.notice(`💠 Recovered emerald #${em + 1} from the courier wreckage!`, "#ffd23a");
        } else {
          const stolen = soc.eggmanEmeralds.shift();
          if (stolen !== undefined) {
            soc.carriedEmeralds.push(stolen);
            soc.eggmanCarrying = soc.eggmanEmeralds.length > 0;
            this.notice(`💠 Recovered emerald #${stolen + 1} from the wreckage!`, "#ffd23a");
          }
        }
      }
      soc.reputation = clamp(soc.reputation + 6, -100, 100);
      soc.rel.eggman.affinity = clamp(soc.rel.eggman.affinity - 8, -100, 100);
      soc.rel.eggman.mood = clamp((soc.rel.eggman.mood ?? 0) - 1, -3, 3);
      const victimRel = soc.rel[u.target as NPCId];
      if (victimRel) { victimRel.affinity = clamp(victimRel.affinity + 18, -100, 100); victimRel.mood = clamp((victimRel.mood ?? 0) + 2, -3, 3); }
      const saved = this.ents.find((e) => e.npcId === u.target);
      if (saved) { saved.bark = "You saved my home, Sonic! I won't forget this!"; saved.barkT = 12; }
      this.toast(`${def.icon} ${def.name} destroyed! Salvaged parts. ${NPC_META[u.target as NPCId]?.name ?? "The target"} is grateful.`, "#7dffb0", true);
      addWorldEvent(soc, `Sonic destroyed an ${def.name} attacking ${NPC_META[u.target as NPCId]?.name ?? u.target}.`);
    }
    soc.defenders = [];
    this.persist();
  }

  // RESTORE (обзор): на T2+ от задней стены мастерской к алтарю тянутся силовые
  // кабели на пилонах — видимая связь «щит ангара → печати изумрудов».
  private shrineCable: THREE.Group | null = null;
  private updateShrineCable() {
    const ws = this.save.social.structures.find((x) => x.kind === "workshop" && x.owner === "tails" && x.built && (x.tier ?? 1) >= 2);
    if (ws && !this.shrineCable) {
      const g = new THREE.Group();
      const a = new THREE.Vector3(ws.x, ws.y + 3.4, ws.z - STRUCTURES.workshop.d / 2 + 0.4);
      const b = new THREE.Vector3(L.shrine[0], L.shrine[1] + 2.4, L.shrine[2]);
      const dist = a.distanceTo(b);
      const segs = Math.max(2, Math.ceil(dist / 18));
      const tops: THREE.Vector3[] = [a];
      for (let i = 1; i < segs; i++) {
        const tt = i / segs;
        const x = a.x + (b.x - a.x) * tt, z = a.z + (b.z - a.z) * tt;
        const gy = Math.max(heightAt(x, z), 0);
        tops.push(new THREE.Vector3(x, gy + 4.2, z));
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.2, 0.34), M.mat("#5a6472", { std: true }));
        post.position.set(x, gy + 2.1, z);
        g.add(post);
        const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), M.mat("#3ff0ff", { emissive: "#3ff0ff", ei: 0.7 }));
        cap.position.set(x, gy + 4.25, z);
        g.add(cap);
      }
      tops.push(b);
      for (const off of [-0.3, 0.3]) {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < tops.length - 1; i++) {
          const p0 = tops[i], p1 = tops[i + 1];
          for (let k = 0; k <= 8; k++) {
            const tt = k / 8;
            const sag = Math.sin(tt * Math.PI) * 1.1;
            pts.push(new THREE.Vector3(p0.x + (p1.x - p0.x) * tt + off, p0.y + (p1.y - p0.y) * tt - sag, p0.z + (p1.z - p0.z) * tt));
          }
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: "#22343f" }));
        g.add(line);
      }
      this.scene.add(g);
      this.shrineCable = g;
    } else if (!ws && this.shrineCable) {
      this.scene.remove(this.shrineCable);
      this.shrineCable = null;
    }
  }

  private updateStructures(dt: number) {
    // ---- WAR ESCALATION: Eggman builds on a fixed 75s cadence at fixed sites until stopped ----
    const soc = this.save.social;
    if (this.frame % 90 === 0) this.updateShrineCable();
    this.updateRobotProduction(dt);

    // ---- AUTONOMOUS ECONOMY: builders work on their own schedule ----
    this.updateBuildJobs(dt);
    this.autoBuildT += dt;
    if (this.autoBuildT >= 60) {
      this.autoBuildT = 0;
      this.autonomousBuild();
      this.mineTick();
      this.eggmanEmeraldDecision();
      // Eggman's grudge boils over on its own once he truly hates Sonic.
      if (soc.rel.eggman.affinity <= -80 && soc.warState !== "war") {
        soc.warState = "war";
        this.warBuildT = 55;
        this.warHadHostiles = soc.structures.some((s) => s.kind === "base" || s.kind === "turret");
        soc.reputation = clamp(soc.reputation - 5, -100, 100);
        const eg = this.ents.find((e) => e.npcId === "eggman");
        if (eg) { eg.bark = "ENOUGH! You've pushed me too far, hedgehog! TOTAL WAR!"; eg.barkT = 14; }
        this.notice("🚨 Eggman's hatred boiled over. War declared; check Attacks under the map.", "#ff5a45");
        addWorldEvent(soc, "Eggman's loathing of Sonic reached breaking point. He declared war unprompted.");
        audio.play("boss"); this.camShake = 0.8;
      }
      // ---- EMERALD POWER: each held emerald accelerates Eggman's industry ----
      const bases = soc.structures.filter((s) => s.kind === "base" && s.owner === "eggman" && s.built).length;
      const factories = soc.structures.filter((s) => s.kind === "factory" && s.owner === "eggman" && s.built).length;
      const mineCount = soc.structures.filter((s) => s.kind === "mine" && s.owner === "eggman" && s.built).length;
      const industry = bases * 2 + factories * 3 + mineCount * 2 + soc.units.length;
      // Low profile: when weak he avoids provoking anyone and keeps his distance.
      const wasLow = soc.lowProfile;
      soc.lowProfile = soc.rel.eggman.affinity > -50 && industry < 8;
      if (wasLow !== soc.lowProfile) {
        this.notice(soc.lowProfile
          ? "🥚 Eggman is keeping a low profile — too weak to provoke anyone yet."
          : "🥚 Eggman feels powerful enough to stop hiding.", soc.lowProfile ? "#c9a06a" : "#ff8a65");
      }
      // ---- DEFENCE FIRST: bases before factories before mines before attacks ----
      soc.orders = soc.orders.filter((o) => soc.units.some((u) => u.id === o.unitId) &&
        (o.kind !== "defend" || soc.structures.some((s) => Math.hypot(s.x - o.x, s.z - o.z) < 8)));
      const basesList = soc.structures.filter((s) => s.kind === "base" && s.owner === "eggman" && s.built);
      const factoryList = soc.structures.filter((s) => s.kind === "factory" && s.owner === "eggman" && s.built);
      const mineList = soc.structures.filter((s) => s.kind === "mine" && s.owner === "eggman" && s.built);
      const mustGuard = [...basesList, ...factoryList,
        ...(mineList.length === 1 || soc.eggmanParts < 18 ? mineList.slice(0, Math.max(1, Math.min(2, mineList.length))) : [])]
        .sort((a, b) => this.priority(a) - this.priority(b));
      for (const post of mustGuard) {
        const assigned = soc.orders.some((o) => o.kind === "defend" && Math.hypot(o.x - post.x, o.z - post.z) < 8);
        if (assigned) continue;
        const free = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id));
        if (!free) break;
        soc.orders.push({ id: soc.unitSeq++, kind: "defend", unitId: free.id, x: post.x, z: post.z, target: free.target });
        this.notice(`🛡️ ${UNITS[free.kind as keyof typeof UNITS].name} assigned to defend ${STRUCTURES[post.kind as keyof typeof STRUCTURES].name}.`, "#ff8a65");
      }
      const threatened = [...soc.structures]
        .filter((s) => s.owner === "eggman" && s.built)
        .map((s) => ({ s, dmg: 1 - s.hp / this.structureMaxHp(s) }))
        .filter((x) => x.dmg > 0.25)
        .sort((a, b) => this.priority(a.s) - this.priority(b.s) || b.dmg - a.dmg);
      // Rotate idle troops to defend the most important damaged installation.
      for (const { s } of threatened.slice(0, 2)) {
        const idle = soc.units.filter((u) => !soc.orders.some((o) => o.unitId === u.id));
        if (!idle.length) break;
        const u = idle[0];
        const def = STRUCTURES[s.kind as keyof typeof STRUCTURES];
        soc.orders.push({ id: soc.unitSeq++, kind: "defend", unitId: u.id, x: s.x, z: s.z, target: u.target });
        this.notice(`🛡️ Eggman rotated an ${UNITS[u.kind as keyof typeof UNITS].name} to defend his ${def.name}.`, "#ff8a65");
      }
      // T2+ bases can build repair robots and small guard badniks.
      const repairCapable = soc.structures.some((s) => s.kind === "base" && s.owner === "eggman" && (s.tier ?? 1) >= 2 && s.built);
      if (repairCapable && soc.repairRobots.length < 2 && soc.eggmanParts >= 3) {
        soc.eggmanParts -= 3;
        const site = threatened[0]?.s ?? soc.structures.find((x) => x.owner === "eggman")!;
        soc.repairRobots.push({ id: soc.unitSeq++, x: site.x + 6, z: site.z + 6, structId: site.id });
        this.notice("🤖 Eggman deployed a repair robot to maintain his installations.", "#ff8a65");
      }
      // PATROL GROUPS: when his economy is starved (low parts, or down to his last
      // mine) Eggman stops gambling and forms squads to sweep around key posts.
      const starving = soc.eggmanParts < 12 || mineCount <= 1;
      if (bases > 0 && soc.units.length >= 2 && (starving || soc.warState === "war")) {
        const posts = soc.structures.filter((s) => s.owner === "eggman" && s.built)
          .sort((a, b) => this.priority(a) - this.priority(b));
        for (const post of posts.slice(0, 2)) {
          const atPost = soc.orders.filter((o) => o.kind === "patrol" && Math.hypot(o.x - post.x, o.z - post.z) < 8).length;
          const want = starving ? 2 : 1;
          for (let n = atPost; n < want; n++) {
            const free = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id));
            if (!free) break;
            soc.orders.push({ id: soc.unitSeq++, kind: "patrol", unitId: free.id, x: post.x, z: post.z, target: free.target });
            this.notice(`🚨 Eggman formed a patrol squad around his ${STRUCTURES[post.kind as keyof typeof STRUCTURES].name}${starving ? " — his economy is starving" : ""}.`, "#ff8a65");
          }
        }
      }
      const freeAttackers = soc.units.filter((u) => !soc.orders.some((o) => o.unitId === u.id)).length;
      // ---- LOW PROFILE: no provoking, no building near character homes ----
      const homes = soc.structures.filter((s) => s.kind === "house" && s.owner !== "eggman");
      if (soc.lowProfile) {
        for (const st of [...this.structs]) {
          // His villa is a home, not a provocation — v11 used to make him demolish
          // his own house whenever a neighbour lived within 160u (deep audit v10→v11).
          if (st.s.owner !== "eggman" || st.s.kind === "base" || st.s.kind === "house") continue;
          if (homes.some((h) => Math.hypot(h.x - st.s.x, h.z - st.s.z) < 160)) {
            this.notice(`🏭 Eggman abandoned the ${STRUCTURES[st.s.kind as keyof typeof STRUCTURES].name} — too close to someone's home.`, "#c9a06a");
            this.damageStructure(st, 9999, false);
          }
        }
      }
      // A starved Eggman digs in instead of attacking; he only strikes with reserves.
      const canRaid = bases > 0 && mineCount > 0 && freeAttackers > 0 && !soc.lowProfile && !starving &&
        (soc.warState === "war" || soc.rel.eggman.affinity <= -60);
      if (canRaid && soc.units.length < 9 && soc.eggmanParts >= 4 && soc.eggmanCores >= 1) {
        const victims = (["tails", "knuckles", "amy", "cream", "big", "vector"] as NPCId[])
          .filter((v) => soc.rel[v].affinity > -40);
        if (victims.length) {
          const victim = victims[Math.floor(this.playTime / 30) % victims.length];
          const mainBase = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman");
          const topFactory = soc.structures.find((s) => s.kind === "factory" && s.owner === "eggman");
          const carrierReady = (mainBase?.tier ?? 1) >= 3 && (topFactory?.tier ?? 1) >= 3 &&
            !soc.units.some((u) => u.kind === "eggcarrier") && soc.eggmanParts >= 40 && soc.eggmanCores >= 15 && soc.eggmanDrives >= 4;
          const tankReady = (topFactory?.tier ?? 0) >= 2 && soc.eggmanParts >= 12 && soc.eggmanCores >= 4 && soc.eggmanDrives >= 1;
          const walkerReady = factories >= 1 && soc.eggmanParts >= 7 && soc.eggmanCores >= 2;
          const kind = carrierReady ? "eggcarrier" : tankReady ? "eggtank" : walkerReady ? "robot" : "eggmobile";
          const def = UNITS[kind as keyof typeof UNITS];
          soc.eggmanParts -= def.parts;
          soc.eggmanCores -= kind === "eggcarrier" ? 15 : kind === "eggtank" ? 4 : kind === "robot" ? 2 : 1;
          soc.eggmanDrives -= kind === "eggcarrier" ? 4 : kind === "eggtank" ? 1 : 0;
          // RESTORE (обзор): отряд 3–6 — тяжёлый лид + эггмобили-разведчики.
          this.spawnUnit(kind, "eggman", victim);
          const squad = 2 + (soc.structSeq % 4); // ещё 2–5 сопровождающих
          for (let sq = 0; sq < squad && soc.units.length < 9; sq++) {
            if (soc.eggmanParts < UNITS.eggmobile.parts || soc.eggmanCores < 1) break;
            soc.eggmanParts -= UNITS.eggmobile.parts; soc.eggmanCores -= 1;
            this.spawnUnit("eggmobile", "eggman", victim);
          }
        }
      }
    }
    this.updateUnits(dt);
    this.courierHome(dt);
    if (this.homeVisit !== null) {
      const house = this.structs.find((st) => st.s.id === this.homeVisit);
      if (!house || Math.hypot(house.s.x - this.p.x, house.s.z - this.p.z) > 20) this.homeVisit = null;
    }
    if (soc.warState === "war") {
      this.warBuildT += dt;
      const hostile = soc.structures.filter((s) => s.kind === "turret" || s.kind === "base").length;
      if (hostile > 0) this.warHadHostiles = true;
      // Win condition: no hostile structures left for 20s → the war collapses.
      if (this.warHadHostiles && hostile === 0 && soc.units.length === 0 && this.warBuildT > 20) {
        soc.warState = "truce"; this.warBuildT = 0;
        this.warHadHostiles = false;
        soc.rel.eggman.affinity = 0;
        soc.rel.eggman.mood = 0;
        soc.reputation = clamp(soc.reputation + 20, -100, 100);
        this.score += 5000;
        this.notice("🏆 Eggman was beaten. His affinity reset to 0 and he accepted a truce.", "#7dffb0");
        addWorldEvent(soc, "Sonic dismantled every Egg fortification. The war is over.");
        audio.play("success");
      }
    }
    for (const st of this.structs) {
      const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
      const dx = st.s.x - this.p.x, dz = st.s.z - this.p.z;
      const d = Math.hypot(dx, dz);
      // Every installation has its own machinery, not a generic idle rotation.
      const turretHead = st.obj.getObjectByName("turretHead") ?? st.obj.getObjectByName("workshopTurret");
      if (turretHead) turretHead.rotation.y += dt * 0.7;
      const drill = st.obj.getObjectByName("mineDrill");
      if (drill) drill.rotation.y += dt * 6; // вертикальный бур вращается вокруг Y
      const drill2 = st.obj.getObjectByName("mineDrill2");
      if (drill2) drill2.rotation.y -= dt * 7;
      const dish = st.obj.getObjectByName("radarDish") ?? st.obj.getObjectByName("eggRadar") ?? st.obj.getObjectByName("carrierRadar");
      if (dish) dish.rotation.y += dt * 0.6;
      st.obj.traverse((o) => { if (o.name === "generatorRing") o.rotation.z += dt * (1 + o.id % 3); });
      if (st.s.kind === "base" && st.s.owner === "eggman") {
        let rack = st.obj.getObjectByName("emeraldVault") as THREE.Group | undefined;
        if (!rack) { rack = new THREE.Group(); rack.name = "emeraldVault"; rack.position.set(0, 9 + (st.s.tier ?? 1) * 3, 0); st.obj.add(rack); }
        while (rack.children.length > soc.eggmanEmeralds.length) rack.remove(rack.children[rack.children.length - 1]);
        for (let i = rack.children.length; i < soc.eggmanEmeralds.length; i++) {
          const gem = M.buildEmerald(EM_COLORS[soc.eggmanEmeralds[i] % 7]); gem.scale.setScalar(0.38); rack.add(gem);
        }
        rack.children.forEach((gem, i) => {
          const a = i / Math.max(1, rack!.children.length) * Math.PI * 2 + this.playTime * 0.35;
          gem.position.set(Math.cos(a) * 3, Math.sin(this.playTime * 2 + i) * 0.3, Math.sin(a) * 3);
          gem.rotation.y += dt * 2;
        });
      }
      if (st.s.kind === "factory" && this.frame % 12 === 0) {
        this.burst(st.s.x + ((st.s.id * 7) % 11) - 5, st.s.y + def.h + 7, st.s.z - 4, 2, "#6f747d", 3, -1);
      }
      // RESTORE v17 (deep audit v10→v11): v11 auto-demolished Eggman's villa here
      // while the dialog still SOLD it ("Even a tyrant deserves a hot tub!", 6 parts)
      // and the house-production table still lists eggman → badnikcore. The offer and
      // the economy expect the villa, so the contradictory migration is gone.
      // RESTORE v17 (Г8, по вердикту владельца): крыша НЕ прозрачная и не исчезает —
      // she is solid and double-sided; внутри виден настоящий потолок, камера в
      // помещениях и так подтягивается близко. Остаётся только ролл-ап ворот.
      if (st.s.kind === "workshop") {
        const door = st.obj.getObjectByName("hangarDoor") as THREE.Mesh | undefined;
        if (door) {
          const doorDist = Math.hypot(this.p.x - st.s.x, this.p.z - (st.s.z + 8.2));
          const open = doorDist < 11 || this.homeVisit === st.s.id;
          const sc = damp(door.scale.y, open ? 0.08 : 1, 8, dt);
          door.scale.y = sc;
          door.position.y = 5.6 - 2.7 * sc; // roll-up gate: top edge stays at the lintel
        }
      }
      if (st.s.kind === "house") {
        const roof = st.obj.getObjectByName("cutawayRoof");
        if (roof) roof.visible = this.homeVisit !== st.s.id;
        if (d < 160) {
          const phase = Math.floor(this.playTime / 150) + st.s.id * 11;
          if (this.homeActivityPhases.get(st.s.id) !== phase) {
            this.homeActivityPhases.set(st.s.id, phase);
            const owner = this.ents.find((e) => e.npcId === st.s.owner);
            const produce: Partial<Record<NPCId, ItemId>> = {
              tails: "parts", amy: "cookie", big: "fish", cream: "flower", vector: "tool",
              knuckles: "emeraldshard", shadow: "chaosdrive", eggman: "badnikcore",
              rouge: "gem", metal: "parts", blaze: "solcharm", silver: "apple",
            };
            const product = produce[st.s.owner as NPCId] ?? "parts";
            const chest = soc.homeStashes[String(st.s.id)] ?? (soc.homeStashes[String(st.s.id)] = {});
            chest[product] = Math.min(4, (chest[product] ?? 0) + 1);
            if (owner) { owner.bark = `Made a ${ITEMS[product].name} at home. Left it in the chest!`; owner.barkT = 9; }
            // A scheduled neighbour visits. Their conversation can be heard nearby.
            const others = this.ents.filter((e) => e.kind === "npc" && e.npcId !== st.s.owner && !e.dueling && this.save.social.companion !== e.npcId);
            const guest = others[(phase + st.s.id) % others.length];
            if (guest && Math.hypot(guest.pos.x - st.s.x, guest.pos.z - st.s.z) < 180) {
              guest.visitTarget = new THREE.Vector3(st.s.x + 2, st.s.y + 1, st.s.z + 2);
              guest.visitT = 30;
              guest.bark = `I'm visiting ${NPC_META[st.s.owner as NPCId]?.name ?? "my friend"}'s new home!`;
              guest.barkT = 7;
              if (owner) { owner.bark = `Come in, ${NPC_META[guest.npcId!].name}! I made tea.`; owner.barkT = 9; }
            }
          }
        }
      }
      // ---- Passive perks: buildings DO things when you're near them ----
      if (st.s.kind === "generator") {
        if (this.frame % 30 === 0) this.burst(st.s.x, st.s.y + def.h + 1, st.s.z, 2, "#3fe0ff", 4, 0);
        if (d < 60 && !this.boosting) this.boost = Math.min(100, this.boost + dt * 12);
      } else if (st.s.kind === "garden") {
        if (d < 22 && this.frame % 90 === 0 && this.rings < 20) { this.addRings(1); this.burst(this.p.x, this.p.y + 1, this.p.z, 4, "#ff9ad0", 4, 0); }
        if (d < 22 && this.frame % 45 === 0 && !this.shield) { this.shield = true; this.toast("🌸 The Chao Garden blessed you with a shield.", "#ff9ad0"); }
      } else if (st.s.kind === "statue") {
        if (this.frame % 60 === 0) st.obj.rotation.y += 0.05;
        if (d < 30 && this.frame % 120 === 0) { this.score += 50; }
      } else if (st.s.kind === "spring") {
        if (d < 3.2 && this.state === "normal" && this.grounded) {
          this.vel.set(this.facing.x * 10, 62, this.facing.z * 10); this.grounded = false; this.jumpCount = 1; this.springLaunch = true; this.trickable = true;
          audio.play("spring"); this.burst(st.s.x, st.s.y + 1, st.s.z, 16, "#ffd400", 10);
        }
      } else if (st.s.kind === "booster") {
        if (d < 5 && this.state === "normal" && this.grounded) {
          const sp = Math.max(Math.hypot(this.vel.x, this.vel.z), 70);
          this.vel.x = this.facing.x * sp; this.vel.z = this.facing.z * sp; this.controlLock = 0.3;
          if (this.frame % 6 === 0) audio.play("dash");
        }
      } else if (st.s.kind === "house" && d < 10 && this.frame % 180 === 0) {
        const r = this.save.social.rel[st.s.owner as NPCId];
        if (r && r.affinity > 30 && this.rings < 30) { this.addRings(5); this.toast(`🏠 ${NPC_META[st.s.owner as NPCId].name} left you rings on the porch.`, "#ffd23a"); }
      } else if (st.s.kind === "workshop" && d < 12 && this.frame % 600 === 0) {
        const tier = st.s.tier ?? 1;
        this.giveItem("parts", tier);
        if (tier >= 4 && this.frame % 1200 === 0) this.giveItem("chaosdrive", 1);
        this.notice(`🔧 Tier ${tier} workshop produced ${tier} spare part${tier > 1 ? "s" : ""}${tier >= 4 ? " (lab may synthesize Chaos Drives)" : ""}.`, "#8fe8ff");
      }
      const shoot = (sx: number, sy: number, sz: number, color: string, speed: number) => {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), new THREE.MeshBasicMaterial({ color }));
        const from = new THREE.Vector3(sx, sy, sz);
        m.position.copy(from);
        this.scene.add(m);
        const tgt = this.tmpV.copy(this.p).setY(this.p.y + 1);
        this.turretShots.push({ mesh: m, pos: from.clone(), vel: tgt.sub(from).normalize().multiplyScalar(speed), life: 3 });
      };
      // Hostile turrets shoot at Sonic during war
      if (st.s.kind === "turret" && this.save.social.warState === "war") {
        const d = Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z);
        const period = Math.max(38, 100 - (st.s.tier ?? 1) * 20);
        if (d < 55 + (st.s.tier ?? 1) * 7 && this.frame % period === 0) shoot(st.s.x, st.s.y + def.h, st.s.z, "#ff3020", 34);
      }
      // T4 Workshop defence turret protects the campus from Egg machines and badniks.
      if (st.s.kind === "workshop" && (st.s.tier ?? 1) >= 4) {
        const hostile = this.save.social.units.find((u) => Math.hypot(u.x - st.s.x, u.z - st.s.z) < 70);
        if (hostile && this.frame % 40 === 0) {
          hostile.hp -= 14;
          this.burst(hostile.x, hostile.y + 2, hostile.z, 10, "#5fe8ff", 9);
          audio.play("hit");
          if (hostile.hp <= 0) this.killUnit(hostile.id, false);
        }
      }
    }
    for (const s of this.turretShots) {
      s.life -= dt;
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      if (s.pos.distanceTo(this.tmpV.copy(this.p).setY(this.p.y + 1)) < 1.4) { this.hurt(s.pos); s.life = 0; }
      if (s.pos.y < heightAt(s.pos.x, s.pos.z)) s.life = 0;
      if (s.life <= 0) this.scene.remove(s.mesh);
    }
    this.turretShots = this.turretShots.filter((s) => s.life > 0);
  }

  private boardTornado() {
    const craft = this.structs.find((st) => st.s.kind === "tornado");
    if (!craft || this.save.social.tornadoLevel < 1) {
      this.toast("Tails needs to build the Tornado first.", "#ff8080");
      return;
    }
    const yaw = craft.obj.rotation.y;
    this.flight = { st: craft, speed: 25, yaw, vertical: 0, boardT: 0.4, landing: false };
    this.p.set(craft.s.x, craft.s.y + 2.6, craft.s.z);
    this.prevP.copy(this.p);
    this.vel.set(0, 0, 0);
    this.dialog = null;
    this.state = "normal";
    this.boosting = false;
    this.rig.root.visible = false;
    this.input.requestLock();
    this.toast("Tornado ready! W accelerate / S brake / A D steer / Space climb / C descend / E land", "#ffd23a", true);
    audio.play("spring");
  }

  private exitTornado() {
    const f = this.flight;
    if (!f) return;
    this.flight = null;
    const craft = f.st.obj;
    const ground = heightAt(craft.position.x, craft.position.z);
    craft.position.y = ground;
    f.st.s.y = ground;
    this.p.set(craft.position.x + Math.cos(f.yaw) * 8, 0, craft.position.z - Math.sin(f.yaw) * 8);
    this.p.y = heightAt(this.p.x, this.p.z) + 0.6;
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.jumpCount = 0;
    this.rig.root.visible = true;
    this.homeCooldown = 0.5;
    this.toast("Tornado parked. The plane stays here until you fly it again.", "#ffd23a");
    this.persist();
  }

  private updateFlight(dt: number) {
    const f = this.flight;
    if (!f) return;
    const k = this.input.keys;
    f.boardT = Math.max(0, f.boardT - dt);
    const turn = (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) - (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0);
    if (f.boardT <= 0 && this.input.pressed.has("interact")) {
      f.landing = !f.landing;
      this.toast(f.landing ? "Tails: Bringing her down. Hold tight! [E] to cancel." : "Landing cancelled. Taking her up again!", "#ffd23a");
    }
    const throttle = f.landing ? -1 : (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const climb = f.landing ? -1 : (this.input.held.jump ? 1 : 0) - (this.input.held.spin ? 1 : 0);
    const max = 46 + this.save.social.tornadoLevel * 18;
    f.speed = clamp(f.speed + throttle * 28 * dt - (!throttle ? 3 * dt : 0), f.landing ? 4 : 12, max);
    f.yaw += turn * (0.55 + 0.55 * (1 - f.speed / max)) * dt;
    f.vertical = damp(f.vertical, f.landing ? -27 : climb * (15 + this.save.social.tornadoLevel * 6), 4, dt);
    const craft = f.st.obj;
    craft.position.x += Math.sin(f.yaw) * f.speed * dt;
    craft.position.z += Math.cos(f.yaw) * f.speed * dt;
    craft.position.y += f.vertical * dt;
    const ground = heightAt(craft.position.x, craft.position.z);
    craft.position.y = Math.max(ground + (f.landing ? 0 : 4), craft.position.y);
    craft.position.x = clamp(craft.position.x, -1190, 1190);
    craft.position.z = clamp(craft.position.z, -1190, 1190);
    craft.rotation.y = f.yaw;
    craft.rotation.z = damp(craft.rotation.z, turn * 0.3, 3, dt);
    craft.rotation.x = damp(craft.rotation.x, -climb * 0.18, 3, dt);
    craft.getObjectByName("propeller")!.rotation.z += dt * (25 + f.speed * 0.3);
    f.st.s.x = craft.position.x; f.st.s.y = craft.position.y; f.st.s.z = craft.position.z;
    this.p.set(craft.position.x, craft.position.y + 2.6, craft.position.z);
    this.facing.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
    this.vel.copy(this.facing).multiplyScalar(f.speed);
    this.grounded = false;
    this.rig.root.visible = false;
    // RESTORE v17 (audit step 7): air-mail COMPLETION never existed in any version —
    // DELIVER: started a job and CANCELDELIVERY refunded it, but flying over the
    // recipient did nothing, so deliveries piled up forever and the "Air Courier"
    // achievement was unreachable. Fly low over the recipient (or their house) to drop.
    const mail = this.save.social.delivery;
    if (mail) {
      const soc = this.save.social;
      const home = this.structs.find((st) => st.s.kind === "house" && st.s.owner === mail.target);
      const npc = this.ents.find((e) => e.npcId === mail.target);
      const spots: { x: number; z: number }[] = [];
      if (home) spots.push({ x: home.s.x, z: home.s.z });
      if (npc) spots.push({ x: npc.pos.x, z: npc.pos.z });
      const overSpot = spots.some((s2) => Math.hypot(craft.position.x - s2.x, craft.position.z - s2.z) < 22);
      if (overSpot && craft.position.y - ground < 26) {
        this.takeItem(mail.cargo as ItemId, 1);
        soc.delivery = null;
        soc.deliveriesDone++;
        const rel = soc.rel[mail.target];
        if (rel) { rel.affinity = clamp(rel.affinity + 10, -100, 100); rel.mood = Math.min(3, (rel.mood ?? 0) + 1); }
        if (npc) { npc.bark = `My package! Thanks, air-mail Sonic!`; npc.barkT = 10; }
        this.addRings(25); this.score += 1200;
        this.burst(craft.position.x, craft.position.y - 2, craft.position.z, 26, "#ffd23a", 12);
        audio.play("emerald");
        this.notice(`📦 Air-mail delivered to ${NPC_META[mail.target].name}! (${soc.deliveriesDone} total)`, "#7dffb0");
        addWorldEvent(soc, `Sonic air-dropped a package to ${NPC_META[mail.target].name}.`);
        this.persist();
      }
    }
    this.bombCooldown = Math.max(0, this.bombCooldown - dt);
    if (this.input.pressed.has("special") && this.save.social.tornadoLevel >= 2 && this.bombCooldown <= 0) {
      this.bombCooldown = 1.6;
      const bomb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), M.mat("#e83120", { std: true }));
      bomb.position.set(craft.position.x + Math.sin(f.yaw) * 4, craft.position.y + 0.5, craft.position.z + Math.cos(f.yaw) * 4);
      this.scene.add(bomb);
      const nearest = this.save.social.tornadoLevel >= 3
        ? this.save.social.units.slice().sort((a, b) => Math.hypot(a.x - craft.position.x, a.z - craft.position.z) - Math.hypot(b.x - craft.position.x, b.z - craft.position.z))[0]
        : undefined;
      this.planeBombs.push({ obj: bomb, vel: new THREE.Vector3(Math.sin(f.yaw) * f.speed * 0.6, nearest ? 0 : -12, Math.cos(f.yaw) * f.speed * 0.6), life: 6, targetId: nearest?.id });
      this.toast(nearest ? `🚀 Tornado missile locked onto ${UNITS[nearest.kind as keyof typeof UNITS].name}!` : "💣 Bomb away!", "#ffd23a");
      audio.play("monitor");
    }
    if (f.landing && craft.position.y <= ground + 0.2) this.exitTornado();
  }

  private updatePlaneBombs(dt: number) {
    for (const b of this.planeBombs) {
      b.life -= dt;
      const target = b.targetId === undefined ? undefined : this.save.social.units.find((u) => u.id === b.targetId);
      if (target) {
        const desired = new THREE.Vector3(target.x, target.y + 3, target.z).sub(b.obj.position).normalize().multiplyScalar(52);
        b.vel.lerp(desired, 1 - Math.exp(-4 * dt));
      } else b.vel.y -= 32 * dt;
      b.obj.position.addScaledVector(b.vel, dt);
      b.obj.rotation.x += 5 * dt;
      const ground = heightAt(b.obj.position.x, b.obj.position.z);
      const hitUnit = target && b.obj.position.distanceTo(new THREE.Vector3(target.x, target.y + 3, target.z)) < (target.kind === "eggcarrier" ? 16 : 4);
      if (!hitUnit && b.obj.position.y > ground + 0.5 && b.life > 0) continue;
      const at = b.obj.position;
      this.burst(at.x, Math.max(at.y, ground + 1), at.z, 40, "#ff9030", 18);
      audio.play("boss"); this.camShake = 0.4;
      for (const st of [...this.structs]) {
        const d = Math.hypot(st.s.x - at.x, st.s.z - at.z);
        if (d < 16 && STRUCTURES[st.s.kind].hostile) this.damageStructure(st, 110, true);
      }
      for (const e of this.ents) {
        if (e.alive && (e.kind === "motobug" || e.kind === "buzzer") && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < 13) this.destroyEnt(e);
      }
      if (target && hitUnit) {
        target.hp -= this.save.social.tornadoLevel >= 3 ? 170 : 90;
        if (target.hp <= 0) this.killUnit(target.id, true);
      }
      this.scene.remove(b.obj); b.life = -1;
    }
    this.planeBombs = this.planeBombs.filter((b) => b.life > 0);
  }
  activeComms: Hud["worldComms"] = null;
  activeCommsT = 0;
  hud: Hud;
  mapCanvas: HTMLCanvasElement | null = null;
  bigMapCanvas: HTMLCanvasElement | null = null;
  showBigMap = false;
  private mapImg: HTMLCanvasElement;
  private frame = 0;
  private regionCheck = 0;
  private saveT = 0;
  private fpsAcc = 0; private fpsN = 0;
  private hintCd = 0;
  private emeraldHintT = 0; // transient "bank your emerald" prompt timer (was permanent)
  onPauseRequest: (() => void) | null = null;
  private tmpV = new THREE.Vector3(); private tmpV2 = new THREE.Vector3(); private tmpQ = new THREE.Quaternion(); private tmpM = new THREE.Matrix4();

  constructor(private container: HTMLElement) {
    this.save = loadSave();
    // QA hook (headless screenshot scripts): teleport Sonic and aim the camera.
    // Not part of gameplay; harmless if unused.
    (window as unknown as { __qa?: unknown }).__qa = {
      game: this,
      tp: (x: number, z: number, yaw?: number, pitch?: number, dist?: number) => {
        this.p.set(x, heightAt(x, z) + 2, z);
        this.vel.set(0, 0, 0);
        if (yaw !== undefined) this.camYaw = yaw;
        if (pitch !== undefined) this.camPitch = pitch;
        if (dist !== undefined) this.camDist = dist;
      },
      build: (kind: string, owner: string) => this.buildStructure(kind, owner),
      exportSaveNow: () => { writeSave(this.save); return JSON.stringify(this.save); },
      structs: () => this.structs.map((st) => ({ kind: st.s.kind, owner: st.s.owner, x: st.s.x, y: st.s.y, z: st.s.z })),
      paths,
    };
    DBG.attach(this); // DBG hook
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = "block";
    this.input = new Input(this.renderer.domElement);

    grid.map.clear();
    paths.length = 0;
    buildLayout();
    this.scene.fog = new THREE.Fog("#9fd6ff", 350, 1500);
    this.scene.background = new THREE.Color("#7cc8ff");
    this.decor = buildWorld(this.scene);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 500;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.rig.root);
    this.rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    this.rig.aura.castShadow = false; this.rig.shield.castShadow = false;

    this.buildEntities();
    // RESTORE v17 (Б8): the separate "Emerald Pedestal" structure is gone — banked
    // emeralds sit on the ORIGINAL plaza shrine, shielded by Tails' workshop.
    // Strip any pedestal/vault structures left over in old saves.
    for (const st of this.structs.filter((x) => (x.s.kind as string) === "vault")) this.scene.remove(st.obj);
    this.structs = this.structs.filter((x) => (x.s.kind as string) !== "vault");
    this.save.social.structures = this.save.social.structures.filter((s) => (s.kind as string) !== "vault");
    this.save.social.buildJobs = this.save.social.buildJobs.filter((j) => (j.kind as string) !== "vault");
    for (const em of this.save.social.bankEmeralds ?? []) if (this.shrineEms[em]) this.shrineEms[em].visible = true;
    // Migrate legacy "collected = true" emeralds into the explicit plaza shrine bank.
    if (!this.save.social.raidFlags.includes("mig:emeraldBank")) {
      for (let i = 0; i < this.save.emeralds.length; i++) {
        if (!this.save.emeralds[i]) continue;
        if (!this.save.social.bankEmeralds.includes(i)) this.save.social.bankEmeralds.push(i);
        this.save.emeralds[i] = false;
        this.shrineEms[i].visible = true;
      }
      this.save.social.raidFlags.push("mig:emeraldBank");
    }
    // RESTORE v17: de-dup pass for saves already poisoned by the revive bug —
    // each emerald id may have exactly ONE owner (priority: collected > carried >
    // banked > in-transit > Eggman > NPC); later claims are stripped.
    {
      const soc0 = this.save.social;
      for (let id7 = 0; id7 < 7; id7++) {
        let taken = this.save.emeralds[id7];
        const strip = (cond: boolean, fn: () => void) => { if (cond) { if (taken) fn(); else taken = true; } };
        strip(soc0.carriedEmeralds.includes(id7), () => { soc0.carriedEmeralds = soc0.carriedEmeralds.filter((x) => x !== id7); });
        strip((soc0.bankEmeralds ?? []).includes(id7), () => { soc0.bankEmeralds = soc0.bankEmeralds.filter((x) => x !== id7); if (this.shrineEms[id7]) this.shrineEms[id7].visible = this.save.emeralds[id7]; });
        strip(soc0.inTransitEmerald === id7, () => { soc0.inTransitEmerald = null; soc0.courierUnitId = null; soc0.eggmanCarrying = false; });
        strip(soc0.eggmanEmeralds.includes(id7), () => { soc0.eggmanEmeralds = soc0.eggmanEmeralds.filter((x) => x !== id7); });
        strip(soc0.npcEmeralds[String(id7)] !== undefined, () => { delete soc0.npcEmeralds[String(id7)]; });
      }
    }
    // Walk designated guardians to their emeralds; they stay until befriended,
    // defeated, or the emerald is removed.
    for (const spec of L.emeralds) {
      const gid = this.emeraldGuardId(spec.id);
      if (!gid || this.save.social.rel[gid].affinity >= 50 || this.save.emeralds[spec.id]) continue;
      const guard = this.ents.find((e) => e.npcId === gid);
      // страж стоит ВНЕ печати (обзор: Шэдоу застревал в ободке синего)
      if (guard) { guard.visitTarget = new THREE.Vector3(spec.p[0] + 5.5, spec.p[1], spec.p[2] + 5.5); guard.visitT = 999999; guard.bark = `Guarding the ${spec.name}.`; guard.barkT = 8; }
    }
    // One-time migration: legacy chili-dog counter → real inventory (single source of truth).
    if (this.save.social.chiliDogs > 0 && !this.save.social.raidFlags.includes("mig:chili")) {
      this.giveItem("chilidog", this.save.social.chiliDogs);
      this.save.social.raidFlags.push("mig:chili");
    }
    this.save.social.chiliDogs = this.itemCount("chilidog");
    for (const u of this.save.social.units) {
      if (!UNITS[u.kind as keyof typeof UNITS]) continue;
      const obj = M.buildWarUnit(u.kind as "eggmobile" | "robot" | "eggtank" | "eggcarrier");
      obj.position.set(u.x, u.y, u.z);
      this.scene.add(obj);
      this.unitObjs.set(u.id, obj);
    }
    // Re-spawn every structure that was standing when the game was last saved.
    // Earlier saves may contain several duplicate Tornado structures from upgrades.
    let hasPlane = false;
    this.save.social.structures = this.save.social.structures.filter((s) => {
      if (s.kind !== "tornado") return true;
      if (hasPlane) return false;
      hasPlane = true;
      return true;
    });
    const runway = this.save.social.structures.find((s) => s.kind === "workshop" && s.owner === "tails");
    // TORNADO FIX (restore v17). The old code auto-spawned a Tornado structure on every
    // load, even at tornadoLevel 0, with a world-fixed fallback spot (303, 26) — next to a
    // loop-de-loop. That both parked the plane far from the workshop forever (the spot was
    // saved) and created a catch-22: Tails only assembles the plane when NO tornado
    // structure exists, so the auto-spawned ghost blocked him and tornadoLevel stayed 0 —
    // the plane refused boarding with "build the Tornado first".
    if (this.save.social.tornadoLevel < 1) {
      // Level 0 means the plane was never really built: remove any ghost airframe so
      // Tails' own construction routine can actually run.
      if (hasPlane) this.save.social.structures = this.save.social.structures.filter((s) => s.kind !== "tornado");
      hasPlane = false;
    } else if (!hasPlane) {
      // A legitimately built plane is missing its structure (older save): recreate it on
      // the runway apron. If the workshop is gone too, restart the build pipeline cleanly.
      if (runway) {
        const x = runway.x + 3, z = runway.z + 26;
        this.save.social.structures.push({ id: this.save.social.structSeq++, kind: "tornado", owner: "tails", x, y: heightAt(x, z), z, hp: STRUCTURES.tornado.hp, built: true, tier: 1 });
      } else {
        this.save.social.tornadoLevel = 0;
      }
    } else if (runway) {
      // Migration for saves broken by the old fallback: a plane parked far from the
      // workshop (e.g. at the loop) is towed back onto the runway apron.
      const plane = this.save.social.structures.find((s) => s.kind === "tornado");
      if (plane && Math.hypot(plane.x - runway.x, plane.z - runway.z) > 40) {
        plane.x = runway.x + 3; plane.z = runway.z + 26; plane.y = heightAt(plane.x, plane.z);
      }
    }
    for (const s of this.save.social.structures) {
      if (!STRUCTURES[s.kind as keyof typeof STRUCTURES]) continue;
      // Reloading mid-flight auto-parks the aircraft safely on the ground.
      if (s.kind === "tornado") s.y = heightAt(s.x, s.z);
      this.spawnStructMesh(s as Structure);
    }
    this.mapImg = buildMapImage(256);
    this.hud = this.makeHud();
    this.applySettings();
    this.prevP.copy(this.p);
    this.resize();
    window.addEventListener("resize", this.resize);
    this.render();
  }

  private makeHud(): Hud {
    return {
      rings: 0, score: 0, time: 0, speed: 0, boost: 100, super: false, canSuper: false,
      emeralds: [...this.save.emeralds], redRings: 0, chao: 0, glyphs: 0, towers: 0,
      prompt: "", region: "", regionT: 0, chain: 0, chainT: 0, challenge: null, dialog: null,
      rivalBoss: null, bubbles: [], worldComms: null, companionName: null, faction: "hero",
      masterEmeraldState: "altar", specialReady: null, quest: null,
      inventory: [], structures: [], tornado: 0, flying: false, flightSpeed: 0, flightHeight: 0, war: "peace",
      delivery: null, raidAlert: null, units: [], eggmanParts: 0, eggmanCores: 0, eggmanDrives: 0, assault: 0, feed: [],
      shield: false, shoes: 0, invinc: 0, boosting: false, tod: 0, trick: 0, trickT: 0, fps: 60, reticle: null,
    };
  }

  resize = () => {
    const w = this.container.clientWidth || window.innerWidth, h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  applySettings() {
    const s = this.save.settings;
    audio.setVolumes(s.sfx, s.music);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5) * s.scale);
    this.renderer.shadowMap.enabled = s.shadows;
    this.sun.castShadow = s.shadows;
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
    this.resize();
  }

  // ================= ENTITIES =================
  private addEnt(e: Partial<Ent> & { kind: EntKind; pos: THREE.Vector3; obj: THREE.Object3D; r: number }): Ent {
    const ent: Ent = { alive: true, timer: 0, cd: 0, id: this.ents.length, phase: this.ents.length * 1.37, ...e };
    this.ents.push(ent);
    if (!ent.obj.parent) this.scene.add(ent.obj);
    return ent;
  }

  private buildEntities() {
    const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
    // Rings (instanced)
    this.ringMesh = new THREE.InstancedMesh(M.GEO.ring, M.mat("#ffcf2e", { std: true, emissive: "#b07800", ei: 0.35 }), L.rings.length);
    this.ringMesh.castShadow = true;
    this.ringMesh.frustumCulled = false;
    for (const r of L.rings) { this.ringPos.push(V(r)); this.ringAlive.push(true); this.ringTimer.push(0); }
    this.scene.add(this.ringMesh);
    this.spillMesh = new THREE.InstancedMesh(M.GEO.ring, M.mat("#ffcf2e", { std: true, emissive: "#b07800", ei: 0.35 }), 64);
    this.spillMesh.frustumCulled = false;
    this.spillMesh.count = 0;
    this.scene.add(this.spillMesh);
    this.partMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: "#fff" }), 600);
    this.partMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600 * 3), 3);
    this.partMesh.frustumCulled = false;
    this.scene.add(this.partMesh);

    for (const s of L.springs) {
      const o = M.buildSpring();
      o.position.set(...s.p);
      const d = V(s.dir);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      this.addEnt({ kind: "spring", pos: V(s.p).addScaledVector(d, 0.6), obj: o, r: 1.4, dir: d, power: s.power });
    }
    for (const pn of L.panels) {
      const o = M.buildDashPanel();
      o.position.set(...pn.p);
      // RESTORE v17 (Г9): the terrain normal was computed here since v1 and never
      // APPLIED — flat pads floated over one edge of every slope and sank into the
      // other. Panels now lie flush: align to the normal, then yaw on the local Y.
      const n = new THREE.Vector3(); heightAt(pn.p[0], pn.p[2], n);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      o.rotateY(pn.yaw);
      this.addEnt({ kind: "panel", pos: V(pn.p), obj: o, r: 2.4, dir: new THREE.Vector3(Math.sin(pn.yaw), 0, Math.cos(pn.yaw)) });
    }
    for (const dr of L.dashRings) {
      const o = M.buildDashRing();
      o.position.set(...dr.p);
      const d = V(dr.dir).normalize();
      o.lookAt(o.position.clone().add(d));
      this.addEnt({ kind: "dashring", pos: V(dr.p), obj: o, r: 3.2, dir: d, power: dr.power });
    }
    const icon: Record<string, string> = { rings: "#ffcf2e", shield: "#3fb8ff", speed: "#ff5a3a", invincible: "#ffffff", boost: "#3fffa0" };
    for (const m of L.monitors) { const o = M.buildMonitor(icon[m.item]); o.position.set(...m.p); this.addEnt({ kind: "monitor", pos: V(m.p).add(new THREE.Vector3(0, 0.8, 0)), obj: o, r: 1.4, item: m.item }); }
    for (const c of L.checkpoints) { const o = M.buildStarPost(); o.position.set(...c.p); this.addEnt({ kind: "checkpoint", pos: V(c.p).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 1.6, name: c.name }); }
    for (const b of L.bumpers) { const o = M.buildBumper(); o.position.set(...b); this.addEnt({ kind: "bumper", pos: V(b).add(new THREE.Vector3(0, 1.2, 0)), obj: o, r: 2.4 }); }
    for (const f of L.fans) { const o = M.buildFan(); o.position.set(...f.p); const col = o.children[2] as THREE.Mesh; col.scale.y = f.h / 30; col.position.y = f.h / 2; o.userData.h = f.h; this.scene.add(o); this.fanObjs.push({ obj: o, x: f.p[0], y: f.p[1], z: f.p[2], h: f.h }); }
    for (const rk of L.rocks) {
      const o = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), M.mat("#b0876a"));
      o.position.set(rk[0], rk[1] + 1.5, rk[2]); o.castShadow = true;
      this.addEnt({ kind: "rock", pos: V(rk).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 2.4 });
    }
    const bcol = ["#ff4d6d", "#4dd2ff", "#ffd24d", "#8cff4d"];
    L.balloons.forEach((b, i) => { const o = M.buildBalloon(bcol[i % 4]); o.position.set(...b); this.addEnt({ kind: "balloon", pos: V(b), obj: o, r: 1.6 }); });
    L.redRings.forEach((rr, i) => { const o = M.buildRedRing(); o.position.set(...rr); const e = this.addEnt({ kind: "redring", pos: V(rr), obj: o, r: 1.8, id: i }); e.alive = !this.save.redRings[i]; o.visible = e.alive; });
    L.chao.forEach((c, i) => { const o = M.buildChao(); o.position.set(...c); const e = this.addEnt({ kind: "chao", pos: V(c).add(new THREE.Vector3(0, 0.8, 0)), obj: o, r: 1.5, id: i }); e.alive = !this.save.chao[i]; o.visible = e.alive; });
    L.glyphs.forEach((g, i) => { const o = M.buildGlyph(); o.position.set(...g); const e = this.addEnt({ kind: "glyph", pos: V(g).add(new THREE.Vector3(0, 2, 0)), obj: o, r: 1.8, id: i }); if (this.save.glyphs[i]) this.setGlyphDone(e); grid.addCyl(g[0], g[2], 1.4, g[1] - 1, g[1] + 3.8); });
    for (const em of L.emeralds) {
      const o = M.buildEmerald(em.color);
      o.position.set(...em.p);
      const e = this.addEnt({ kind: "emerald", pos: V(em.p), obj: o, r: 2.0, id: em.id, name: em.name });
      if (em.cond !== "none" || em.id === 2 || em.id === 5) {
        // RESTORE v17 (обзор): вместо кривой левитирующей клетки — ЗОЛОТАЯ ПЕЧАТЬ
        // на земле под камнем (по нормали склона). Клетки перепрофилированы под
        // полевые ловушки роботов.
        const seal = M.buildSealRing(em.color);
        const n8 = new THREE.Vector3(); const gy8 = heightAt(em.p[0], em.p[2], n8);
        seal.position.set(em.p[0], gy8 + 0.05, em.p[2]);
        seal.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n8);
        this.scene.add(seal); e.cage = seal;
      }
      // RESTORE v17 (owner report: TWO green emeralds): on load a gem revived
      // unless it was in the LEGACY collected array — ignoring carried/banked/
      // NPC-held/Eggman-held/in-transit ownership. Rouge holds the green, you
      // reload, the world green respawns, you grab it → duplicates. Now a gem
      // only spawns in the world if NOBODY owns it.
      const socEm = this.save.social;
      const ownedEm = this.save.emeralds[em.id] || socEm.carriedEmeralds.includes(em.id) ||
        (socEm.bankEmeralds ?? []).includes(em.id) || socEm.npcEmeralds[String(em.id)] !== undefined ||
        socEm.eggmanEmeralds.includes(em.id) || socEm.inTransitEmerald === em.id;
      e.alive = !ownedEm;
      o.visible = e.alive;
      if (e.cage) e.cage.visible = e.alive && !this.emeraldSealOpen(em.id);
    }
    for (const t of L.trials) { const o = M.buildTrialStart("#ffcc00"); o.position.set(...t.start); this.addEnt({ kind: "trial", pos: V(t.start).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 4, name: t.id }); }
    for (const b of L.blitz) { const o = M.buildTrialStart("#ff4040"); o.position.set(...b.start); this.addEnt({ kind: "blitz", pos: V(b.start).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 4, name: b.id }); }
    for (const n of L.npcs) {
      const o = M.buildNPC(n.id);
      o.position.set(...n.p);
      o.rotation.y = n.yaw;
      const meta = NPC_META[n.id];
      const barks = OVERHEAD_BARKS[n.id];
      this.addEnt({
        kind: "npc", pos: V(n.p).add(new THREE.Vector3(0, 1, 0)), home: V(n.p),
        obj: o, r: 1.5, name: n.id, npcId: n.id, yaw: n.yaw,
        hp: meta.maxHp, maxHp: meta.maxHp, dueling: false, koTimer: 0, attackCd: 1.5,
        bark: barks[0], barkT: 4 + (this.ents.length % 6),
      });
    }
    // Master Emerald Altar right behind Knuckles
    this.masterAltarObj = M.buildMasterEmeraldAltar();
    this.masterAltarObj.position.set(...L.masterAltar);
    this.scene.add(this.masterAltarObj);
    grid.addCyl(L.masterAltar[0], L.masterAltar[2], 5.5, L.masterAltar[1] - 1, L.masterAltar[1] + 2.8);
    this.masterGemObj = this.masterAltarObj.getObjectByName("masterGem")!;
    this.carriedGemObj = M.buildEmerald("#18e858");
    this.carriedGemObj.scale.setScalar(0.95);
    this.carriedGemObj.visible = false;
    this.scene.add(this.carriedGemObj);
    for (const en of L.enemies) {
      const o = en.type === "motobug" ? M.buildMotobug() : M.buildBuzzer();
      o.position.set(...en.p);
      this.addEnt({ kind: en.type, pos: V(en.p), obj: o, r: en.type === "motobug" ? 1.5 : 1.7, home: V(en.p), shootT: 2 + (this.ents.length % 5) * 0.4 });
    }
    // Guardian
    const g = this.guardian;
    g.obj = M.buildGuardian();
    g.home.set(...L.guardian.p);
    g.pos.copy(g.home);
    g.obj.position.copy(g.pos);
    this.scene.add(g.obj);
    const orbLocal = [[0, 11, -2.9], [-3.6, 14.6, 0], [3.6, 14.6, 0]];
    for (const ol of orbLocal) {
      const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), M.mat("#ff2a6a", { emissive: "#ff0050", ei: 1 }));
      o.position.set(ol[0], ol[1], ol[2]);
      g.obj.add(o);
      g.orbs.push(this.addEnt({ kind: "orb", pos: new THREE.Vector3(), obj: o, r: 1.6 }));
    }
    this.ghost.position.y = -100;
    this.scene.add(this.ghost);
    // reticle
    this.reticle = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 4, 4), new THREE.MeshBasicMaterial({ color: "#3fe0ff", depthTest: false, transparent: true }));
    this.reticle.renderOrder = 999;
    this.reticle.visible = false;
    this.scene.add(this.reticle);
    // shrine emeralds
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const o = M.buildEmerald(EM_COLORS[i]);
      o.scale.setScalar(0.5);
      o.position.set(L.shrine[0] + Math.cos(a) * 6.5, L.shrine[1] + 4, L.shrine[2] + Math.sin(a) * 6.5);
      o.visible = this.save.emeralds[i];
      this.scene.add(o);
      this.shrineEms.push(o);
    }
    // garden chao
    for (let i = 0; i < 12; i++) {
      const o = M.buildChao(["#9fd8ff", "#ffd1f0", "#c8ffb0", "#fff3a0"][i % 4]);
      o.scale.setScalar(0.8);
      o.visible = this.save.chao[i];
      this.scene.add(o);
      this.gardenChao.push({ obj: o, a: i * 0.52, r: 4 + (i % 4) * 2.5, sp: 0.2 + (i % 3) * 0.12 });
    }
    // birds
    for (let f = 0; f < 4; f++) for (let i = 0; i < 7; i++) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 4), M.mat("#fff"));
      body.rotation.x = Math.PI / 2; b.add(body);
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.5), M.mat("#e8eef8")); w.position.x = s * 0.7; w.name = "w"; b.add(w); }
      this.scene.add(b);
      this.birds.push({ obj: b, flock: f, off: i });
    }
    // fireflies (fixed positions, glow at night)
    {
      const ff: number[] = [];
      const centers: [number, number, number][] = [[LM.forest.x, LM.forest.z, 200], [0, 0, 160], [LM.lake.x, LM.lake.z, 300], [LM.ruins.x, LM.ruins.z, 120]];
      let k = 0;
      for (const [cx, cz, rad] of centers) for (let i = 0; i < 90; i++) {
        k++;
        const a = k * 2.399963, dd = Math.sqrt((i + 0.5) / 90) * rad;
        const x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd;
        ff.push(x, Math.max(heightAt(x, z), 0) + 1.5 + (k % 5) * 0.7, z);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(ff, 3));
      this.fireflies = new THREE.Points(g, new THREE.PointsMaterial({ color: "#d8ff6a", size: 0.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.scene.add(this.fireflies);
    }
    this.fish = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.8, 5), M.mat("#ff9a3a"));
    this.scene.add(this.fish);
    // cyloop ribbon
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(300 * 2 * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < 299; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    lg.setIndex(idx);
    this.loopMesh = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: "#5fe8ff", transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.loopMesh.frustumCulled = false;
    this.scene.add(this.loopMesh);
  }
  fanObjs: { obj: THREE.Object3D; x: number; y: number; z: number; h: number }[] = [];
  ghostRec: number[] = [];
  ghostData: number[] | null = null;
  ghost: THREE.Mesh = (() => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: "#8fd0ff", transparent: true, opacity: 0.45, depthWrite: false }));
    m.visible = false;
    return m;
  })();

  emeraldUnlocked(id: number) {
    const spec = L.emeralds.find((e) => e.id === id)!;
    switch (spec.cond) {
      case "none": return true;
      case "trial_hill": return this.save.trials.hill !== undefined;
      case "guardian": return this.save.guardian;
      case "redrings": return this.save.redRings.filter(Boolean).length >= 10;
    }
  }
  emeraldSealOpen(id: number) {
    const soc = this.save.social;
    if (soc.brokenSeals.includes(id)) return true;   // взломана Руж/Эггманом
    if (soc.extraSeals.includes(id)) return false;   // поставлена Сильвером
    if (id === 2) return this.save.glyphs.filter(Boolean).length >= 4;
    if (id === 5) return this.save.glyphs.every(Boolean);
    return this.emeraldUnlocked(id);
  }
  // Полный «запечатан?» для подбора: любой источник печати.
  isSealed(id: number): boolean { return !this.emeraldSealOpen(id); }
  private setGlyphDone(e: Ent) {
    const rune = e.obj.getObjectByName("rune") as THREE.Mesh;
    if (rune) rune.material = M.mat("#ffd23a", { emissive: "#ffaa00", ei: 1 });
  }

  // ================= LIFECYCLE =================
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (this.disposed) return;
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      const steps = Math.max(1, Math.min(32, Math.round(DBG.timeScale))); // DBG: time acceleration
      try { for (let i = 0; i < steps; i++) this.update(dt); } catch (err) { console.error(err); }
      DBG.frame(this, dt); // DBG hook: freecam camera + samplers/watchdog
      this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.input.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
  setPaused(p: boolean) {
    this.paused = p;
    if (p) this.inventoryOpen = false;
    if (!p) { audio.init(); this.input.requestLock(); }
    else if (document.pointerLockElement) document.exitPointerLock();
    this.persist();
  }
  persist() {
    this.save.stats.playTime += 0;
    writeSave(this.save);
  }
  resetSave() {
    const settings = this.save.settings;
    this.save = defaultSave();
    this.save.settings = settings;
    writeSave(this.save);
    location.reload();
  }

  toast(text: string, color = "#ffffff", big = false) {
    this.toasts.push({ id: ++this.toastId, text, color, t: performance.now(), big });
    if (this.toasts.length > 6) this.toasts.shift();
  }

  // ================= MAIN UPDATE =================
  update(dt: number) {
    this.frame++;
    this.worldFeed.forEach((n) => n.age += dt);
    this.worldFeed = this.worldFeed.filter((n) => n.age < 24);
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.hud.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    const inp = this.input;
    inp.poll();
    DBG.hijackInput(inp, dt); // DBG hook: freecam consumes input, Sonic idles
    if (inp.pressed.has("inventory") && !this.paused && !this.dialog && !this.flight) this.toggleInventory();
    if (inp.pressed.has("pause") && this.onPauseRequest) { this.onPauseRequest(); }
    if (this.paused) {
      // idle camera orbit on title / pause
      this.camYaw += dt * 0.05;
      this.updateCamera(dt, true);
      this.animateWorld(dt);
      inp.endFrame();
      return;
    }
    audio.updateMusic();
    audio.superMode = this.super;
    this.playTime += dt;
    this.save.stats.playTime += dt;
    this.tod = (0.3 + this.playTime / 720) % 1;
    if (inp.pressed.has("map")) this.showBigMap = !this.showBigMap;

    // camera input
    const s = this.save.settings;
    this.camYaw -= (inp.mouseDX * 0.0024 + inp.camX * 2.6 * dt) * s.sens;
    this.camPitch += (inp.mouseDY * 0.0024 + inp.camY * 1.8 * dt) * s.sens * (s.invertY ? -1 : 1);
    this.camPitch = clamp(this.camPitch, -0.35, 1.25);
    if (inp.pressed.has("camReset")) this.camYaw = Math.atan2(-this.facing.x, -this.facing.z);

    const fwdX = -Math.sin(this.camYaw), fwdZ = -Math.cos(this.camYaw);
    const rX = Math.cos(this.camYaw), rZ = -Math.sin(this.camYaw);
    this.inDir.set(fwdX * inp.moveY + rX * inp.moveX, 0, fwdZ * inp.moveY + rZ * inp.moveX);
    this.inMag = Math.min(1, this.inDir.length());
    if (this.inMag > 0.01) this.inDir.normalize();
    if (this.dialog || this.inventoryOpen) this.inMag = 0;

    this.timers(dt);
    this.handleActions();
    this.prevP.copy(this.p);

    if (this.flight) {
      this.updateFlight(dt);
    } else if (this.state === "dead") {
      this.deadT -= dt;
      if (this.deadT <= 0) this.respawn();
    } else {
      const spd = this.vel.length();
      const n = clamp(Math.ceil((spd * dt) / 0.7), 1, 10);
      const h = dt / n;
      for (let i = 0; i < n; i++) this.physics(h);
    }
    this.fans();
    this.touches();
    this.collectRings(dt);
    this.updateEnts(dt);
    this.npcEmeraldPolicy(dt);
    this.updateFieldCages(dt);
    this.updateSealCracking(dt);
    this.updateMetalAI(dt);
    this.updateVillaArc(dt);
    this.eggmanRoam(dt);
    this.updateMasterHunters(dt);
    this.updateGuardian(dt);
    this.updateSpills(dt);
    this.updateShots(dt);
    this.updateCyloop(dt);
    this.updateChallenge(dt);
    this.updateStructures(dt);
    this.playerStrikes(dt);
    this.updatePlaneBombs(dt);
    if (this.frame % 20 === 0) this.updateQuest();
    // RESTORE v17 (deep audit v10→v11): v11 switched pickups to carried/banked and
    // silently dropped the "All 7 Emeralds" celebration and the allEmeraldsTime stat.
    if (this.frame % 120 === 0 && !this.save.stats.allEmeraldsTime) {
      const soc7 = this.save.social;
      const owned7 = new Set([...soc7.carriedEmeralds, ...(soc7.bankEmeralds ?? []),
        ...this.save.emeralds.map((v, i) => v ? i : -1).filter((i) => i >= 0)]).size;
      if (owned7 === 7) {
        this.save.stats.allEmeraldsTime = this.save.stats.playTime;
        this.toast("All 7 Emeralds! Press X with 50 rings to go SUPER!", "#ffd23a", true);
        this.toast(`All-Emeralds time: ${fmtTime(this.save.stats.playTime)}`, "#ffffff", true);
        this.persist();
      }
    }
    this.findHomingTarget();
    this.checkWorldBounds();
    this.updatePrompts();
    this.animateSonic(dt);
    this.animateWorld(dt);
    this.updateParticles(dt);
    this.updateCamera(dt, false);
    this.updateHud(dt);
    if (this.frame % 3 === 0) this.drawMinimap();
    if (this.showBigMap && this.frame % 10 === 0) this.drawBigMap();
    this.saveT += dt;
    if (this.saveT > 8) { this.saveT = 0; this.persist(); }
    inp.endFrame();
  }

  private timers(dt: number) {
    this.controlLock -= dt; this.invuln -= dt; this.detachCd -= dt; this.hintCd -= dt;
    this.homeCooldown = Math.max(0, this.homeCooldown - dt);
    if (this.emeraldHintT > 0) this.emeraldHintT -= dt;
    if (this.shoes > 0) this.shoes -= dt;
    if (this.invinc > 0) this.invinc -= dt;
    if (this.timeSlowT > 0) this.timeSlowT -= dt;
    if (this.specialCd > 0) this.specialCd -= dt;
    if (this.activeCommsT > 0) { this.activeCommsT -= dt; if (this.activeCommsT <= 0) this.activeComms = null; }
    this.gossipTimer -= dt;
    if (this.gossipTimer <= 0 && !this.dialog) {
      this.gossipTimer = 26;
      // RESTORE v17 (owner: "gossip так и не стал тем, чем хотелось", промпт v3):
      // 1) every other slot the chatter reacts to a RECENT world event (the log the
      //    whole game already writes) instead of looping canned lines;
      // 2) repeats are held off by a rolling 8-minute window, not a tiny reset-set;
      // 3) display time scales with text length so long exchanges can be read.
      let g: { a: NPCId; b: NPCId; lineA: string; lineB: string } | null = null;
      const events = this.save.social.worldEvents;
      if (this.gossipIdx % 2 === 1 && events.length) {
        const ev = events.find((e) => !this.gossipEventDone.has(e));
        if (ev) {
          this.gossipEventDone.add(ev);
          if (this.gossipEventDone.size > 24) this.gossipEventDone.clear();
          const cast: NPCId[] = ["tails", "amy", "knuckles", "vector", "cream", "big", "blaze", "silver", "rouge", "shadow"];
          const a = cast[this.gossipIdx % cast.length];
          let b = cast[(this.gossipIdx * 7 + 3) % cast.length];
          if (b === a) b = cast[(this.gossipIdx * 7 + 4) % cast.length];
          const openers = [`Did you hear? ${ev}`, `Word around the island: ${ev}`, `Big news — ${ev}`, `So apparently... ${ev}`];
          const reactions: Partial<Record<NPCId, string>> = {
            tails: "I know! I logged it on the radar the second it happened.",
            amy: "EVERYONE is talking about it. I have OPINIONS.",
            knuckles: "Hmph. As long as nobody touches my Emerald, fine.",
            vector: "I heard! And somebody's gotta pay the Chaotix to investigate it.",
            cream: "Oh my! Mister Sonic is always in the middle of everything...",
            big: "Huh... Froggy told me first, actually.",
            blaze: "So the rumors were true. Interesting.",
            silver: "That's EXACTLY how the future said it would go... mostly.",
            rouge: "Old news, sugar~ I knew before it even happened.",
            shadow: "...And why should that concern me. (It concerns me.)",
          };
          g = { a, b, lineA: openers[this.gossipIdx % openers.length], lineB: reactions[b] ?? "No way. Really?!" };
        }
      }
      if (!g) {
        // never repeat until the rolling window (8 min) lets a line back in
        g = getWorldGossip(this.save.social, this.gossipIdx++);
        let guard = 0;
        while (this.gossipRecent.some((r) => r.line === g!.lineA) && guard++ < 24) g = getWorldGossip(this.save.social, this.gossipIdx++);
      } else this.gossipIdx++;
      this.gossipRecent.push({ line: g.lineA, t: this.playTime });
      this.gossipRecent = this.gossipRecent.filter((r) => this.playTime - r.t < 480).slice(-40);
      this.activeComms = {
        aName: NPC_META[g.a].name, aColor: NPC_META[g.a].color,
        bName: NPC_META[g.b].name, bColor: NPC_META[g.b].color,
        lineA: g.lineA, lineB: g.lineB,
      };
      this.activeCommsT = clamp(12 + (g.lineA.length + g.lineB.length) / 12, 16, 30);
    }
    // ---- Autonomous NPC <-> NPC affairs: they visit each other and chat ----
    this.affairT -= dt;
    if (this.affairT <= 0) {
      this.affairT = 15;
      this.affairIdx++;
      // alternate: handwritten affairs / generated banter (528 unique exchanges)
      let af: { a: NPCId; b: NPCId }; let pair: [string, string];
      if (this.affairIdx % 2 === 0) {
        const hw = AFFAIRS[(this.affairIdx >> 1) % AFFAIRS.length];
        af = hw;
        pair = hw.lines[(this.affairIdx >> 1) % hw.lines.length];
      } else {
        const gb = genAffair(this.affairIdx >> 1);
        af = gb;
        pair = [gb.lineA, gb.lineB];
      }
      const A = this.ents.find((e) => e.npcId === af.a);
      const B = this.ents.find((e) => e.npcId === af.b);
      if (A && B && !A.dueling && !B.dueling) {
        A.bark = pair[0]; A.barkT = 9;
        this.pendingReply = { ent: B, text: pair[1], t: 2.6 };
        // make A stroll toward B for a visit if they are neighbours
        if (A.home && B.home && A.home.distanceTo(B.home) < 260 && this.save.social.companion !== af.a) {
          A.visitTarget = B.home.clone();
          A.visitT = 22;
        }
      } else if (A) {
        this.activeComms = {
          aName: NPC_META[af.a].name, aColor: NPC_META[af.a].color,
          bName: NPC_META[af.b].name, bColor: NPC_META[af.b].color,
          lineA: pair[0], lineB: pair[1],
        };
        this.activeCommsT = 14;
      }
    }
    if (this.pendingReply) {
      this.pendingReply.t -= dt;
      if (this.pendingReply.t <= 0) {
        this.pendingReply.ent.bark = this.pendingReply.text;
        this.pendingReply.ent.barkT = 8;
        this.pendingReply = null;
      }
    }
    if (this.save.social.knucklesTrickedTimer > 0) {
      this.save.social.knucklesTrickedTimer = Math.max(0, this.save.social.knucklesTrickedTimer - dt);
      if (this.save.social.knucklesTrickedTimer === 0 && this.save.social.masterEmerald !== "altar") {
        this.toast("Knuckles returned to the altar: 'HEY! WHERE IS MY MASTER EMERALD?!'", "#ff4040", true);
        audio.play("boss");
      }
    }
    if (this.save.social.masterEmerald === "sonic") {
      this.boost = Math.min(100, this.boost + dt * 14);
    }
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chain = 0; }
    if (this.trickT > 0) this.trickT -= dt;
    if (this.super) {
      this.superDrain += dt;
      if (this.superDrain >= 1) { this.superDrain = 0; this.rings--; if (this.rings <= 0) { this.rings = 0; this.setSuper(false); } }
    }
    for (const e of this.ents) if (e.cd > 0) e.cd -= dt;
  }

  private attacking() {
    return this.ball || this.rolling || this.boosting || this.stomping || this.state === "homing" || this.invinc > 0 || this.super || this.charging;
  }

  private emeraldGuardId(id: number): NPCId | null {
    const guards: Partial<Record<number, NPCId>> = { 1: "shadow", 3: "blaze", 4: "silver" };
    return guards[id] ?? null;
  }

  // Deterministic emerald guardians: a few emeralds are defended by a character,
  // which forces a duel, persuasion or friendship before collection.
  emeraldGuards(id: number): Ent | null {
    const spec = L.emeralds.find((s) => s.id === id);
    if (!spec) return null;
    const guardId = this.emeraldGuardId(id);
    if (!guardId) return null;
    if (this.save.emeralds[id] || this.save.social.rel[guardId].affinity >= 50) return null;
    const guard = this.ents.find((e) => e.npcId === guardId);
    if (!guard) return null;
    return spec.p && guard.pos.distanceTo(new THREE.Vector3(spec.p[0], spec.p[1], spec.p[2])) < 60 ? guard : null;
  }

  // Some emeralds are sealed behind a puzzle: you must Cyloop-circle the stone
  // or awaken enough glyph stones before the seal opens.
  puzzleLocked(id: number): boolean {
    const spec = L.emeralds.find((s) => s.id === id);
    if (!spec || this.save.emeralds[id]) return false;
    if (id !== 2 && id !== 5) return false; // two puzzle emeralds
    const unlocked = id === 2 ? this.save.glyphs.filter(Boolean).length >= 4 : this.save.glyphs.every(Boolean);
    if (unlocked) return false;
    const near = Math.hypot(this.p.x - spec.p[0], this.p.z - spec.p[2]) < 14;
    if (near && this.frame % 240 === 0) {
      this.toast(id === 2
        ? `🌀 This emerald is sealed — awaken ${4 - this.save.glyphs.filter(Boolean).length} more glyph stone(s) (Cyloop them!).`
        : "🌀 Full seal — awaken all 8 glyph stones first.", "#66ffe0");
    }
    return true;
  }

  // A character carrying an emerald decides what to do with it: keep it,
  // walk it to Emerald Plaza, or trade it with someone they visit.
  private npcEmeraldPolicy(dt: number) {
    const soc = this.save.social;
    const spd = (owner: string) => NPC_META[owner as NPCId]?.speed ?? 20;
    const entries = Object.entries(soc.npcEmeralds);
    if (!entries.length) return;
    for (const [emStr, owner] of entries) {
      const emId = Number(emStr);
      const npc = this.ents.find((e) => e.npcId === owner);
      if (!npc) { delete soc.npcEmeralds[emStr]; continue; }
      // Defeated (duel loss or destroyed by Eggman) → it drops on the ground.
      if ((npc.koTimer ?? 0) > 0) {
        delete soc.npcEmeralds[emStr];
        const ent = this.ents.find((e) => e.kind === "emerald" && e.id === emId);
        if (ent) {
          ent.alive = true; ent.obj.visible = true;
          ent.pos.set(npc.pos.x, npc.pos.y + 2, npc.pos.z);
          ent.obj.position.copy(ent.pos);
        }
        this.notice(`💠 ${NPC_META[owner as NPCId].name} was knocked out — the ${L.emeralds.find((s) => s.id === emId)?.name} dropped!`, "#ffd23a");
        continue;
      }
      if (npc.dueling || this.dialog) continue;
      const coins = ["silver", "cream", "vector", "tails"];
      // RESTORE v17 (v14F port): a character who PROMISED Sonic to bank their emerald
      // walks it to the shrine like the natural bankers do.
      if (coins.includes(owner) || soc.bankPledges.includes(owner)) {
        // RESTORE v17 (Б8): walk it to the ORIGINAL plaza shrine and bank it there.
        const bankX = L.shrine[0], bankZ = L.shrine[2];
        const dist = Math.hypot(npc.pos.x - bankX, npc.pos.z - bankZ);
        if (dist > 10) {
          npc.policySteerT = 0.25; // патруль/роам в этот кадр не вмешиваются
          if (Math.hypot(npc.pos.x - this.p.x, npc.pos.z - this.p.z) > 6.5) {
            npc.pos.x += (bankX - npc.pos.x) / dist * spd(owner) * 0.5 * dt;
            npc.pos.z += (bankZ - npc.pos.z) / dist * spd(owner) * 0.5 * dt;
          }
          npc.obj.rotation.y = Math.atan2(bankX - npc.pos.x, bankZ - npc.pos.z);
        } else {
          delete soc.npcEmeralds[emStr];
          if (!soc.bankEmeralds.includes(emId)) soc.bankEmeralds.push(emId);
          soc.bankPledges = soc.bankPledges.filter((pl) => pl !== owner);
          this.shrineEms[emId].visible = true;
          this.notice(`💠 ${NPC_META[owner as NPCId].name} banked the ${L.emeralds.find((s) => s.id === emId)?.name} at Emerald Plaza.`, "#9fd8ff");
          addWorldEvent(soc, `${NPC_META[owner as NPCId].name} delivered a Chaos Emerald to the plaza.`);
          this.persist();
        }
        continue;
      }
      // Others keep it. Occasionally trade it with a character they visit.
      if (this.frame % 600 === 0) {
        const other = this.ents.find((e) => e.kind === "npc" && e.npcId && e.npcId !== owner &&
          !e.dueling && e.pos.distanceTo(npc.pos) < 9 && Math.random() < 0.35);
        if (other?.npcId && soc.npcEmeralds[String(emId)] === owner) {
          delete soc.npcEmeralds[emStr];
          soc.npcEmeralds[emStr] = other.npcId;
          npc.bark = `Here — the ${L.emeralds.find((s) => s.id === emId)?.name} trusts you more.`; npc.barkT = 10;
          other.bark = "I'll hold onto it then!"; other.barkT = 8;
          this.notice(`🔁 ${NPC_META[owner as NPCId].name} handed the emerald to ${NPC_META[other.npcId].name}.`, "#d892ff");
        }
      }
    }
  }

  masterHunterT = new Map<NPCId, number>();
  private updateMasterHunters(dt: number) {
    const soc = this.save.social;
    if (soc.masterEmerald === "altar" || soc.masterEmerald === "sonic") return;
    const holderId = soc.masterEmerald as NPCId;
    const holder = this.ents.find((e) => e.npcId === holderId);
    if (!holder) return;
    for (const hunterId of ["knuckles", "rouge"] as NPCId[]) {
      if (hunterId === holderId) continue;
      const hunter = this.ents.find((e) => e.npcId === hunterId);
      if (!hunter || (hunter.koTimer ?? 0) > 0 || hunter.pos.distanceTo(holder.pos) > 14) continue;
      const cd = (this.masterHunterT.get(hunterId) ?? 0) - dt;
      this.masterHunterT.set(hunterId, cd);
      if (cd > 0) continue;
      this.masterHunterT.set(hunterId, 1.4);
      this.npcAttackAnim(hunter, holder.pos);
      holder.hp = Math.max(0, (holder.hp ?? holder.maxHp ?? 8) - (hunterId === "knuckles" ? 2 : 1));
      hunter.bark = hunterId === "knuckles" ? "Give me back the Master Emerald!" : "That giant gem belongs in a better vault~";
      hunter.barkT = 4;
      this.burst(holder.pos.x, holder.pos.y + 1, holder.pos.z, 12, NPC_META[hunterId].color, 10);
      audio.play("hit");
      if ((holder.hp ?? 0) > 0) continue;
      holder.koTimer = 12; holder.dueling = false;
      if (hunterId === "knuckles") {
        soc.masterEmerald = "altar";
        soc.eggmanHasMaster = false;
        this.masterGemObj.visible = true;
        this.notice("�� Knuckles defeated the holder and returned the Master Emerald to the altar!", "#18e858");
      } else {
        soc.masterEmerald = "rouge";
        soc.eggmanHasMaster = false;
        this.notice("🦇 Rouge defeated the holder and stole the Master Emerald for herself!", "#d892ff");
      }
      addWorldEvent(soc, `${NPC_META[hunterId].name} defeated ${NPC_META[holderId].name} over the Master Emerald.`);
      this.persist();
    }
  }

  // Eggman's own emerald hunt. He is lazy: he prefers sending robots, only roams
  // himself when desperate (battered & rebuilding) or when super confident
  // (an army at his back). He can only walk toward what he has already observed.
  eggmanWalk: { x: number; z: number; t: number } | null = null;
  private eggmanRoam(dt: number) {
    const soc = this.save.social;
    const egg = this.ents.find((e) => e.npcId === "eggman");
    if (!egg || egg.dueling || (egg.koTimer ?? 0) > 0) { this.eggmanWalk = null; return; }
    if (this.dialog && this.dialog.npc.npcId === "eggman") return;
    // ---- COURIER PRIORITY: bring a stolen emerald home before anything else ----
    if (soc.inTransitEmerald !== null && soc.courierUnitId === null) {
      const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
      if (base) {
        if (!this.eggmanWalk) this.eggmanWalk = { x: base.x, z: base.z, t: 160 };
        // Carrying an emerald gives Eggman a 20% speed boost.
        const near = Math.hypot(egg.pos.x - base.x, egg.pos.z - base.z) < 22;
        if (near) { this.eggmanWalk = null; this.bankEggmanEmerald(); return; }
        this.escortWalk(egg, base.x, base.z, 18 * (soc.masterEmerald === "eggman" ? 1.2 : 1), dt);
        egg.obj.position.y = Math.max(heightAt(egg.pos.x, egg.pos.z), 0) + (soc.masterEmerald === "eggman" ? 4 : 1);
      }
      this.eggmanWalk = this.eggmanWalk && (this.eggmanWalk.t -= dt) > 0 ? this.eggmanWalk : null;
      return;
    }
    // Полевые клетки: Эггман лично вылетает забирать добычу роботов.
    if (soc.cagedEmeralds.length && soc.inTransitEmerald === null) {
      const near = [...soc.cagedEmeralds].sort((a, b) =>
        Math.hypot(a.x - egg.pos.x, a.z - egg.pos.z) - Math.hypot(b.x - egg.pos.x, b.z - egg.pos.z))[0];
      const d = Math.hypot(egg.pos.x - near.x, egg.pos.z - near.z);
      if (d < 10) {
        soc.cagedEmeralds = soc.cagedEmeralds.filter((c) => c.em !== near.em);
        soc.inTransitEmerald = near.em; soc.courierUnitId = null; soc.eggmanCarrying = true;
        egg.bark = "OHOHO! Pre-caged and ready to ship!"; egg.barkT = 10;
        this.notice(`🥚 Eggman collected the caged emerald #${near.em + 1} — intercept him before the base!`, "#ff5a45");
        this.persist();
      } else {
        this.escortWalk(egg, near.x, near.z, 17, dt);
        egg.obj.position.y = Math.max(heightAt(egg.pos.x, egg.pos.z), 0) + 4;
      }
      return;
    }
    if (soc.metalDown) {
      const md = soc.metalDown;
      const d = Math.hypot(egg.pos.x - md.x, egg.pos.z - md.z);
      if (d < 8) {
        soc.metalDown = null;
        const metal = this.ents.find((e) => e.npcId === "metal");
        if (metal) { metal.hp = NPC_META.metal.maxHp; metal.obj.rotation.z = 0; }
        egg.bark = "There-there, my masterpiece. Daddy's got you."; egg.barkT = 9;
        this.notice("🥚🔧 Eggman recovered Metal Sonic and rebooted him.", "#ff8a65");
        this.persist();
      } else {
        this.escortWalk(egg, md.x, md.z, 17, dt);
        egg.obj.position.y = Math.max(heightAt(egg.pos.x, egg.pos.z), 0) + 4;
      }
      return;
    }
    if (soc.lowProfile) { this.eggmanWalk = null; return; }
    const army = soc.units.length;
    const desperate = soc.rel.eggman.affinity <= -70 || (soc.warState === "truce" && soc.eggmanEmeralds.length === 0 && soc.units.length === 0);
    const confident = army >= 3;
    if (!desperate && !confident) { this.eggmanWalk = null; return; }
    if (!this.eggmanWalk) {
      const known = soc.emeraldSightings[0];
      const holderEm = soc.carriedEmeralds[0];
      if (known) this.eggmanWalk = { x: known.x, z: known.z, t: 90 };
      else if (holderEm !== undefined) this.eggmanWalk = { x: this.p.x, z: this.p.z, t: 45 };
      else if (confident && army >= 4) {
        // Confident enough to fan out: a robot actively sweeps for sights.
        // RESTORE v17 (deep audit v11→v12): the sweep used to TELEPORT the robot
        // ±45u (visible unit teleports). It now receives a patrol ORDER and walks.
        const bot = soc.units[Math.floor(this.playTime / 30) % Math.max(1, soc.units.length)];
        if (bot && !soc.orders.some((o) => o.unitId === bot.id)) {
          soc.orders.push({
            id: soc.unitSeq++, kind: "patrol", unitId: bot.id,
            x: clamp(bot.x + (Math.random() - 0.5) * 180, -950, 950),
            z: clamp(bot.z + (Math.random() - 0.5) * 180, -950, 950), target: bot.target,
          });
        }
        this.eggmanWalk = null;
      }
      if (this.eggmanWalk) {
        egg.bark = desperate ? "Rebuild fast... I need those emeralds to climb back!" : "OHOHO! With this army, I'll scout the whole island!";
        egg.barkT = 10;
        this.notice(`🥚 Eggman ${desperate ? "desperately" : "confidently"} left his base to hunt emeralds.`, "#ff8a65");
      }
      return;
    }
    // Carrying an emerald gives him a 20% speed boost (visual gem rides above him).
    const carryBonus = (soc.masterEmerald === "eggman" || soc.eggmanCarrying) ? 1.2 : 1;
    const arrived = this.escortWalk(egg, this.eggmanWalk.x, this.eggmanWalk.z, 15 * carryBonus, dt);
    this.eggmanWalk.t -= dt;
    const closeToTarget = Math.hypot(egg.pos.x - this.eggmanWalk.x, egg.pos.z - this.eggmanWalk.z) < 16;
    if (closeToTarget && soc.emeraldSightings.length) {
      // RESTORE v17 (deep audit v11→v12): the old block forgot FREE ground emeralds
      // entirely (walked up and discarded the intel) and burned the sighting even
      // when it only just STARTED the duel for it. Now: free gem → courier pickup
      // (seals/guards respected); duel started → intel kept for the follow-up visit.
      const target = soc.emeraldSightings[0];
      const heldBySonic = soc.carriedEmeralds.includes(target.emerald);
      const holderNpc = soc.npcEmeralds[String(target.emerald)] as NPCId | undefined;
      const freeEnt = this.ents.find((e) => e.kind === "emerald" && e.alive && e.id === target.emerald);
      if (heldBySonic) {
        if (Math.hypot(egg.pos.x - this.p.x, egg.pos.z - this.p.z) < 12 && !egg.dueling) this.startNpcDuel(egg);
        else soc.emeraldSightings.shift(); // Sonic moved on — intel is stale
      } else if (holderNpc) {
        const npc = this.ents.find((e) => e.npcId === holderNpc);
        if (npc && (npc.koTimer ?? 0) > 0) this.eggmanSeizeEmerald(target.emerald, String(target.emerald), holderNpc);
        else if (npc && npc.pos.distanceTo(egg.pos) < 14 && !npc.dueling) this.startNpcDuel(npc); // keep the sighting
        else soc.emeraldSightings.shift();
      } else if (freeEnt && freeEnt.pos.distanceTo(egg.pos) < 16 && this.isSealed(freeEnt.id) && !this.emeraldGuards(freeEnt.id)) {
        // Запечатанный камень: Эггман начинает ДОЛГИЙ взлом (60с) — печать бьёт
        // столбом света в небо, все видят, можно успеть помешать.
        this.eggmanCracking = { em: freeEnt.id, t: 60, x: freeEnt.pos.x, z: freeEnt.pos.z };
        this.notice(`🥚⛏️ Eggman started CRACKING the seal on the ${L.emeralds.find((x) => x.id === freeEnt.id)?.name} — a light pillar marks the spot (60s)!`, "#ff5a45");
        addWorldEvent(soc, "Eggman is drilling through an emerald seal — the beam is visible across the island.");
        this.eggmanWalk = null;
        return;
      } else if (freeEnt && freeEnt.pos.distanceTo(egg.pos) < 16 &&
        !this.emeraldGuards(freeEnt.id) && !this.isSealed(freeEnt.id)) {
        freeEnt.alive = false; freeEnt.obj.visible = false;
        egg.bark = "OHOHO! Finders keepers, hedgehog!"; egg.barkT = 10;
        this.notice(`🥚 Eggman grabbed the free ${L.emeralds.find((s) => s.id === freeEnt.id)?.name ?? "emerald"} himself!`, "#ff5a45");
        addWorldEvent(soc, "Eggman personally recovered a Chaos Emerald in the field.");
        this.seizeResult(freeEnt.id);
      } else {
        soc.emeraldSightings.shift(); // sealed, guarded or gone — stale intel
      }
      this.eggmanWalk = null;
      return;
    }
    if (arrived || (this.eggmanWalk.t ?? 0) <= 0) this.eggmanWalk = null;
  }

  // Eggman snatches an observed emerald from its holder.
  eggmanSeizeEmerald(emId: number, holderKey: string, owner: string | null) {
    const soc = this.save.social;
    delete soc.npcEmeralds[holderKey];
    const idx = soc.carriedEmeralds.indexOf(emId);
    if (idx >= 0) soc.carriedEmeralds.splice(idx, 1);
    soc.emeraldSightings = soc.emeraldSightings.filter((s) => s.emerald !== emId);
    if (owner) soc.rel[owner as NPCId].affinity = clamp(soc.rel[owner as NPCId].affinity - 30, -100, 100);
    this.seizeResult(emId);
  }

  // Seized emeralds are carried back to the base first, then banked (visible in transit).
  seizeResult(emId: number) {
    const soc = this.save.social;
    if (soc.inTransitEmerald !== null && soc.inTransitEmerald !== emId) return; // one courier at a time
    soc.inTransitEmerald = emId;
    soc.eggmanCarrying = true;
    const nearestBase = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
    const egg = this.ents.find((e) => e.npcId === "eggman");
    // A courier robot visibly carries the emerald home — you can shoot it down.
    if (soc.courierUnitId === null) {
      const at = egg ? { x: egg.pos.x + 6, z: egg.pos.z + 6 } : { x: this.p.x + 40, z: this.p.z + 40 };
      this.spawnUnit("eggmobile", "eggman", (["tails", "knuckles"] as NPCId[])[(soc.unitSeq + 1) % 2], at);
      soc.courierUnitId = soc.unitSeq - 1;
      const obj = this.unitObjs.get(soc.courierUnitId);
      if (obj && !obj.getObjectByName("carriedEmerald")) {
        const gem = M.buildEmerald(EM_COLORS[emId % 7]);
        gem.scale.setScalar(0.55); gem.position.y = 4.6; gem.name = "carriedEmerald";
        obj.add(gem);
      }
    }
    if (nearestBase) this.eggmanWalk = { x: nearestBase.x, z: nearestBase.z, t: 150 };
    this.notice(`🥚 A courier bot picked up emerald #${emId + 1} — destroy it to recover it!`, "#ff5a45");
    this.persist();
  }

  private courierHome(dt: number): boolean {
    const soc = this.save.social;
    if (soc.inTransitEmerald === null || soc.courierUnitId === null) return false;
    const obj = this.unitObjs.get(soc.courierUnitId);
    const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
    if (!obj || !base) return false;
    if (Math.hypot(obj.position.x - base.x, obj.position.z - base.z) < 14) { this.bankEggmanEmerald(); return true; }
    const dx = base.x - obj.position.x, dz = base.z - obj.position.z, d = Math.hypot(dx, dz) || 1;
    const step = Math.min(d, 16 * dt);
    obj.position.x += (dx / d) * step;
    obj.position.z += (dz / d) * step;
    const gy = heightAt(obj.position.x, obj.position.z);
    obj.position.y = gy + 4 + Math.sin(this.playTime * 2) * 0.4;
    obj.rotation.y = Math.atan2(dx, dz);
    const gem = obj.getObjectByName("carriedEmerald");
    if (gem) { gem.position.y = 4.6 + Math.sin(this.playTime * 4) * 0.2; gem.rotation.y += dt * 4; }
    const u = soc.units.find((x) => x.id === soc.courierUnitId);
    if (u) { u.x = obj.position.x; u.y = obj.position.y; u.z = obj.position.z; }
    return true;
  }

  private bankEggmanEmerald() {
    const soc = this.save.social;
    if (soc.inTransitEmerald === null) return;
    const em = soc.inTransitEmerald;
    soc.inTransitEmerald = null;
    soc.courierUnitId = null;
    soc.eggmanEmeralds.push(em);
    soc.emeraldCaptured.push(em);
    soc.eggmanCarrying = false;
    soc.emeraldSightings = soc.emeraldSightings.filter((s) => s.emerald !== em);
    const power = (1 + soc.eggmanEmeralds.length * 0.6 + (soc.eggmanHasMaster ? 5 : 0)).toFixed(1);
    this.notice(`🥚 Emerald #${em + 1} delivered to the Egg base. Industry ×${power}!`, "#ff5a45");
    const eg = this.ents.find((e) => e.npcId === "eggman");
    if (eg) { eg.bark = "It's MINE! Every factory works twice as fast now!"; eg.barkT = 10; }
    addWorldEvent(soc, "Eggman banked a stolen Chaos Emerald in his base.");
    this.persist();
  }

  // Eggman is too proud to warp. He only teleports as an emergency when stuck.
  private escortWalk(npc: Ent, tx: number, tz: number, speed: number, dt: number) {
    if (this.dialog?.npc === npc) return false; // собеседник не убегает
    // RESTORE (обзор): идущий NPC ПРИОСТАНАВЛИВАЕТСЯ и поворачивается к близкому
    // Сонику (приветствие над головой сработает само), потом продолжает путь.
    if (npc.npcId && !npc.dueling && Math.hypot(npc.pos.x - this.p.x, npc.pos.z - this.p.z) < 6.5) {
      npc.obj.rotation.y += angleDiff(npc.obj.rotation.y, Math.atan2(this.p.x - npc.pos.x, this.p.z - npc.pos.z)) * Math.min(1, dt * 8);
      return false;
    }
    const dx = tx - npc.pos.x, dz = tz - npc.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d < 3) return true;
    const before = npc.pos.x + npc.pos.z;
    npc.pos.x += dx / d * Math.min(d, speed * dt);
    npc.pos.z += dz / d * Math.min(d, speed * dt);
    npc.obj.rotation.y = Math.atan2(dx, dz);
    npc.stuckT = d > 40 && Math.abs(npc.pos.x + npc.pos.z - before) < 0.01 ? (npc.stuckT ?? 0) + dt : 0;
    if ((npc.stuckT ?? 0) > 4) { // genuinely stuck: only then warp home
      npc.pos.set(tx, heightAt(tx, tz) + 1, tz);
      npc.stuckT = 0;
      npc.bark = "Phew — terrain glitch. I'm back on route."; npc.barkT = 5;
      return true;
    }
    return false;
  }

  // Find a standable spot near (x,z): outside every structure footprint, on dry land.
  private safeStand(x: number, z: number) {
    let sx = x, sz = z;
    for (let i = 0; i < 26; i++) {
      const blocked = this.structs.some((st) => {
        const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
        return Math.abs(sx - st.s.x) < def.w / 2 + 2.5 && Math.abs(sz - st.s.z) < def.d / 2 + 2.5;
      });
      const y = heightAt(sx, sz);
      if (!blocked && y > 1 && y < 140) return { x: sx, y, z: sz };
      const a = i * 0.83;
      sx = x + Math.cos(a) * (4 + i * 1.5);
      sz = z + Math.sin(a) * (4 + i * 1.5);
    }
    return { x, y: Math.max(heightAt(x, z), 1), z };
  }

  // Penalty-free menu travel. Death penalties live in respawn() only.
  warpTo(x: number, z: number, label?: string) {
    if (this.flight) this.exitTornado();
    this.dialog = null;
    this.homeVisit = null;
    this.inventoryOpen = false;
    this.state = "normal";
    this.deadT = 0;
    const spot = this.safeStand(x, z);
    const gy = groundAt(spot.x, spot.z, spot.y + 8, false).h;
    this.p.set(spot.x, Math.max(gy, spot.y) + 0.6, spot.z);
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.ball = false; this.rolling = false; this.stomping = false; this.boosting = false;
    this.jumpCount = 0; this.controlLock = 0.35; this.invuln = 1.5;
    this.prevP.copy(this.p);
    this.checkpoint.copy(this.p);
    if (label) this.checkpointName = label;
    this.rig.root.visible = true;
    this.burst(this.p.x, this.p.y + 1, this.p.z, 26, "#8fe8ff", 10);
    audio.play("dashring");
    this.persist();
  }

  // ---- Sonic damages buildings and war machines by hitting them himself ----
  strikeCooldown = 0;
  actCd = new Map<string, number>(); // анти-спам наградных опций
  boostLockout = false; // гистерезис буста (см. wantBoost)
  retakeT = 0;   // active Master Emerald assault: doubles damage vs Egg structures
  private playerStrikes(dt: number) {
    this.strikeCooldown = Math.max(0, this.strikeCooldown - dt);
    if (this.retakeT > 0) {
      this.retakeT -= dt;
      if (this.retakeT <= 0) {
        this.save.social.raidFlags = this.save.social.raidFlags.filter((f) => f !== "retake:master");
        this.notice("The assault on the Egg base has ended.", "#c9a06a");
      }
    }
    if (this.strikeCooldown > 0 || this.flight) return;
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const attacking = this.attacking();
    if (!attacking && !this.stomping) return;

    // Damage scales with how hard Sonic is actually moving.
    let dmg = 0;
    if (this.stomping) dmg = 45;
    else if (this.super) dmg = 40 + speed * 0.5;
    else if (this.boosting) dmg = 26 + speed * 0.35;
    else if (this.state === "homing") dmg = 30;
    else if (this.rolling || this.ball) dmg = 12 + speed * 0.3;
    else if (this.charging) dmg = 0;
    if (dmg < 8) return;

    for (const st of [...this.structs]) {
      const def = STRUCTURES[st.s.kind as keyof typeof STRUCTURES];
      const halfW = def.w / 2 + 1.6, halfD = def.d / 2 + 1.6;
      if (Math.abs(this.p.x - st.s.x) > halfW || Math.abs(this.p.z - st.s.z) > halfD) continue;
      if (this.p.y > st.s.y + def.h + 2) continue;
      if (this.homeVisit === st.s.id) continue; // don't wreck the house you're standing in
      // RESTORE v17 (Г7, deep audit v7→v8): walkable buildings can't be smashed from
      // the INSIDE — jumping into the hangar in a ball used to register as an attack
      // (wrecking Tails' workshop on entry) and the strike-bounce then ping-ponged
      // Sonic off the floor collider endlessly. Attack from outside to demolish.
      if (st.s.kind === "workshop" &&
        Math.abs(this.p.x - st.s.x) < def.w / 2 - 0.4 && Math.abs(this.p.z - st.s.z) < def.d / 2 - 0.4 &&
        this.p.y < st.s.y + def.h) continue;
      this.strikeCooldown = 0.35;
      this.camShake = Math.max(this.camShake, 0.3);
      const assault = this.retakeT > 0 && STRUCTURES[st.s.kind as keyof typeof STRUCTURES]?.hostile;
      this.damageStructure(st, assault ? dmg * 2 : dmg, true);
      if (!this.stomping) {
        this.vel.x *= -0.35; this.vel.z *= -0.35;
        if (!this.grounded) this.vel.y = Math.max(this.vel.y, 12);
      }
      return;
    }

    for (const u of [...this.save.social.units]) {
      const def = UNITS[u.kind as keyof typeof UNITS];
      if (!def) continue;
      const reach = u.kind === "eggcarrier" ? 23 : u.kind === "eggtank" ? 11 : u.kind === "robot" ? 5 : 4;
      if (Math.hypot(this.p.x - u.x, this.p.z - u.z) > reach) continue;
      if (Math.abs(this.p.y - u.y) > 7) continue;
      this.strikeCooldown = 0.3;
      u.hp -= dmg;
      this.burst(u.x, u.y + 2, u.z, 16, "#ffb347", 12);
      audio.play("hit");
      this.camShake = Math.max(this.camShake, 0.25);
      this.score += 120;
      if (!this.grounded) { this.vel.set(-this.facing.x * 8, 18, -this.facing.z * 8); this.jumpCount = 1; }
      if (u.hp <= 0) this.killUnit(u.id, true);
      return;
    }
  }

  private handleActions() {
    const inp = this.input;
    if (this.inventoryOpen) return;
    if (this.flight) return;
    if (this.state === "dead") return;
    if (this.dialog && inp.digitPressed) {
      const ch = this.dialog.view.choices.find((c) => c.key === inp.digitPressed);
      if (ch) this.selectDialogChoice(ch.act);
      return;
    }
    // interact
    if (inp.pressed.has("interact")) this.interact();
    if (this.dialog) return;
    if (inp.pressed.has("special")) this.useSpecialPower();
    // super
    if (inp.pressed.has("super")) {
      const owned = new Set([...this.save.social.carriedEmeralds, ...(this.save.social.bankEmeralds ?? []), ...this.save.emeralds.map((v, i) => v ? i : -1).filter((i) => i >= 0)]).size;
      if (this.super) this.setSuper(false);
      else if (owned >= 7) { if (this.rings >= 50) this.setSuper(true); else this.toast("Need 50 rings to transform!", "#ffd23a"); }
      else this.toast(`Control all 7 Chaos Emeralds to go Super (${owned}/7 — carried + Tails' vault + plaza)`, "#aaa");
    }
    // boost
    // RESTORE v17 (обзор, тряска на изумрудной дозаправке): пустая шкала запирает
    // буст, пока не наберётся 15% — иначе реген за карманные камни включал/выключал
    // буст каждые пару кадров (лютая тряска камеры + спам частиц).
    if (this.boost <= 0.5) this.boostLockout = true;
    if (this.boost >= 15) this.boostLockout = false;
    const wantBoost = inp.held.boost && (this.boost > 0 || this.super) && !this.boostLockout && this.state !== "homing";
    if (wantBoost && !this.boosting) {
      if (this.grounded || this.state === "rail") {
        this.boosting = true; audio.play("boost"); this.camShake = 0.3;
        if (this.grounded) { const sp = Math.hypot(this.vel.x, this.vel.z); const f = sp > 3 ? this.tmpV.set(this.vel.x / sp, 0, this.vel.z / sp) : this.facing; const ns = Math.max(sp, 55); this.vel.x = f.x * ns; this.vel.z = f.z * ns; }
        this.burst(this.p.x, this.p.y + 1, this.p.z, 16, "#aef0ff", 10);
      } else if (this.jumpCount < 3 && this.state === "normal") {
        // air boost
        const ns = Math.max(Math.hypot(this.vel.x, this.vel.z), 50);
        this.vel.x = this.facing.x * ns; this.vel.z = this.facing.z * ns; this.vel.y = Math.max(this.vel.y, 4);
        this.jumpCount = 3; this.boosting = true; audio.play("boost");
        this.burst(this.p.x, this.p.y + 1, this.p.z, 16, "#aef0ff", 10);
      }
    }
    if (!wantBoost) this.boosting = false;

    // jump
    if (inp.pressed.has("jump")) {
      this.jumpHeld = true;
      if (this.state === "rail") this.railJump();
      else if (this.state === "loop") { /* locked */ }
      else if (this.grounded) this.doJump();
      else if (this.state === "normal") {
        if (this.homingTarget) this.startHoming(this.homingTarget);
        else if (this.jumpCount <= 1) { this.vel.y = 18; this.jumpCount = 2; this.ball = true; audio.play("djump"); this.burst(this.p.x, this.p.y, this.p.z, 8, "#ffffff", 5); }
        else if (this.jumpCount === 2) {
          const ns = Math.max(Math.hypot(this.vel.x, this.vel.z), 46);
          this.vel.x = this.facing.x * ns; this.vel.z = this.facing.z * ns; this.vel.y = Math.max(this.vel.y, 3);
          this.jumpCount = 3; audio.play("homing"); this.burst(this.p.x, this.p.y + 1, this.p.z, 10, "#8fdcff", 8);
        }
      }
    }
    if (inp.released.has("jump")) {
      this.jumpHeld = false;
      if (!this.grounded && this.canCut && this.vel.y > 9 && !this.springLaunch && this.state === "normal") this.vel.y = 9;
      this.canCut = false;
    }
    // spin dash / stomp
    if (inp.pressed.has("spin")) {
      if (!this.grounded && this.state === "normal") { this.stomping = true; this.vel.set(this.vel.x * 0.2, -95, this.vel.z * 0.2); audio.play("stomp"); }
      else if (this.state === "rail") { /* crouch on rail: speed boost */ this.railSpeed += 8; }
    }
    if (this.grounded && this.state === "normal") {
      if (inp.held.spin && !this.boosting) {
        if (!this.charging) { this.charging = true; this.spinCharge = 0; }
        this.spinCharge = Math.min(1, this.spinCharge + 1 / 60 * 1.6);
        if (this.frame % 8 === 0) { audio.play("spin"); this.burst(this.p.x, this.p.y + 0.3, this.p.z, 3, "#e8e0c8", 4); }
      } else if (this.charging) {
        this.charging = false;
        const sp = 48 + this.spinCharge * 42;
        const f = this.inMag > 0.1 ? this.inDir : this.facing;
        this.vel.x = f.x * sp; this.vel.z = f.z * sp;
        this.facing.copy(f);
        this.rolling = true; audio.play("release"); this.camShake = 0.25;
        this.burst(this.p.x, this.p.y + 0.5, this.p.z, 14, "#e8e0c8", 12);
      }
    } else this.charging = false;
    // trick
    if (inp.pressed.has("trick") && this.trickable && !this.grounded && this.state === "normal" && this.trickT <= 0.15) {
      this.tricks++; this.trickT = 0.45; this.score += 100 * this.tricks; this.boost = Math.min(100, this.boost + 8);
      this.save.stats.tricks++;
      audio.play("trick");
      this.burst(this.p.x, this.p.y + 1, this.p.z, 10, ["#ff5fa2", "#ffd23a", "#5fe8ff"][this.tricks % 3], 8);
    }
  }

  private doJump() {
    const n = this.normal;
    this.vel.y = Math.max(this.vel.y, 0) * 0.8 + JUMP;
    this.vel.x += n.x * 6; this.vel.z += n.z * 6;
    this.grounded = false; this.jumpCount = 1; this.ball = true; this.springLaunch = false; this.canCut = true;
    this.p.y += 0.1;
    audio.play("jump");
  }
  canCut = false;

  private setSuper(on: boolean) {
    this.super = on;
    const c = on ? "#ffd23a" : "#1d4fe0";
    for (const m of this.rig.blueMats) { m.color.set(c); m.emissive.set(on ? "#a07000" : "#000"); }
    if (on) { this.save.stats.supers++; audio.play("super"); this.toast("SUPER SONIC!", "#ffd23a", true); this.camShake = 0.6; this.burst(this.p.x, this.p.y + 1, this.p.z, 60, "#ffe680", 20); }
    else this.toast("Super form ended", "#aaa");
  }

  // ================= PHYSICS =================
  private physics(h: number) {
    if (this.state === "rail") return this.railStep(h);
    if (this.state === "loop") return this.loopStep(h);
    if (this.state === "homing") return this.homingStep(h);
    if (this.state === "lsd") return this.lsdStep(h);
    const shoesMul = this.shoes > 0 ? 1.25 : 1;
    const maxSpd = (this.super ? SUPER_MAX : this.boosting ? BOOST_MAX : RUN_MAX) * shoesMul;
    if (this.boosting && !this.super) this.boost = Math.max(0, this.boost - 16 * h);
    if (this.grounded) this.groundStep(h, maxSpd);
    else this.airStep(h, maxSpd);
    // rails
    if (this.detachCd <= 0 && this.state === "normal") this.tryAttach();
  }

  private groundStep(h: number, maxSpd: number) {
    const p = this.p, v = this.vel, n = this.normal;
    let vx = v.x, vz = v.z;
    const sf = this.rolling ? 1.15 : 0.5;
    vx += GRAV * n.y * n.x * sf * h;
    vz += GRAV * n.y * n.z * sf * h;
    let speed = Math.hypot(vx, vz);
    if (this.charging) {
      const ns = Math.max(0, speed - 80 * h);
      if (speed > 0) { vx *= ns / speed; vz *= ns / speed; }
      speed = ns;
    } else if (this.controlLock <= 0 && this.inMag > 0.1 && !this.rolling) {
      if (speed < 0.5) { vx = this.inDir.x * 0.5; vz = this.inDir.z * 0.5; speed = 0.5; }
      let cx = vx / speed, cz = vz / speed;
      const dot = cx * this.inDir.x + cz * this.inDir.z;
      if (dot < -0.5 && speed > 16) {
        speed = Math.max(0, speed - 75 * h);
        if (this.frame % 3 === 0) this.burst(p.x, p.y + 0.2, p.z, 1, "#d8c8a0", 3);
      } else {
        const cur = Math.atan2(cx, cz), tgt = Math.atan2(this.inDir.x, this.inDir.z);
        const turn = (speed < 18 ? 16 : lerp(16, 3.6, clamp((speed - 18) / 60, 0, 1))) * h;
        const na = cur + clamp(angleDiff(cur, tgt), -turn, turn);
        cx = Math.sin(na); cz = Math.cos(na);
        const target = maxSpd * this.inMag;
        if (speed < target) speed = Math.min(target, speed + (this.boosting ? 150 : 34 * (1.25 - (speed / maxSpd) * 0.7)) * h);
        else speed = Math.max(target, speed - 16 * h);
      }
      vx = cx * speed; vz = cz * speed;
    } else {
      const old = speed;
      if (this.boosting) {
        if (old < 3) { vx = this.facing.x * 3; vz = this.facing.z * 3; }
        speed = Math.min(maxSpd, Math.max(old, 3) + 150 * h);
      } else speed = Math.max(0, old - (this.rolling ? 4 : this.controlLock > 0 ? 2 : 28) * h);
      const cur = Math.hypot(vx, vz);
      if (cur > 0.0001) { vx *= speed / cur; vz *= speed / cur; } else { vx = 0; vz = 0; }
    }
    if (this.rolling && this.inMag > 0.1 && speed > 1) {
      const cur = Math.atan2(vx, vz), tgt = Math.atan2(this.inDir.x, this.inDir.z);
      const na = cur + clamp(angleDiff(cur, tgt), -2.2 * h, 2.2 * h);
      vx = Math.sin(na) * speed; vz = Math.cos(na) * speed;
    }
    if (this.rolling && speed < 14) { this.rolling = false; }
    const ox = p.x, oy = p.y, oz = p.z;
    v.x = vx; v.z = vz;
    p.x += vx * h; p.z += vz * h;
    pushOut(p, v, 0.8);
    this.blockLoopPlanes();
    speed = Math.hypot(v.x, v.z);
    const snap = 0.6 + speed * h * 1.4;
    const g = groundAt(p.x, p.z, oy + 1.3, speed > 24);
    if (g.h >= oy - snap) {
      if (!g.solid && !g.water && g.n.y < 0.5 && g.h > oy + 0.25 && speed < 34) {
        p.x = ox; p.z = oz;
        const l = Math.hypot(g.n.x, g.n.z) || 1;
        const vn = (v.x * g.n.x + v.z * g.n.z) / l;
        if (vn < 0) { v.x -= (vn * g.n.x) / l; v.z -= (vn * g.n.z) / l; }
        return;
      }
      v.y = clamp((g.h - oy) / h, -60, 60);
      p.y = g.h;
      this.normal.lerp(g.n, 0.5).normalize();
      if (g.water && !this.onWater) { audio.play("splash"); }
      this.onWater = g.water;
      if (g.water) { this.save.stats.waterDist += speed * h; if (this.frame % 2 === 0) this.burst(p.x, 0.2, p.z, 2, "#dff6ff", 6, 20); }
    } else {
      this.grounded = false;
      v.y = clamp(v.y, -20, 32);
      this.onWater = false;
      this.jumpCount = Math.max(this.jumpCount, 1);
    }
  }

  private airStep(h: number, maxSpd: number) {
    const p = this.p, v = this.vel;
    if (this.stomping) v.y = -95;
    else v.y -= GRAV * h;
    if (this.controlLock <= 0 && this.inMag > 0.1) {
      const sp = Math.hypot(v.x, v.z);
      const cap = Math.max(sp, maxSpd * 0.75);
      v.x += this.inDir.x * 42 * h; v.z += this.inDir.z * 42 * h;
      // gentle steering of existing momentum
      if (sp > 5) {
        const cur = Math.atan2(v.x, v.z), tgt = Math.atan2(this.inDir.x, this.inDir.z);
        const na = cur + clamp(angleDiff(cur, tgt), -2.6 * h, 2.6 * h);
        const s2 = Math.hypot(v.x, v.z);
        v.x = Math.sin(na) * s2; v.z = Math.cos(na) * s2;
      }
      const ns = Math.hypot(v.x, v.z);
      if (ns > cap) { v.x *= cap / ns; v.z *= cap / ns; }
    }
    p.addScaledVector(v, h);
    pushOut(p, v, 0.8);
    this.blockLoopPlanes();
    ceilingCheck(p, v);
    const speed = Math.hypot(v.x, v.z);
    const g = groundAt(p.x, p.z, p.y + 0.9, speed > 24 && v.y < 5);
    if (p.y <= g.h && (v.y <= 0 || !g.solid)) {
      p.y = g.h;
      this.land(g.n, g.water);
    }
    if (p.y < -2.5 && this.state === "normal") this.drown();
  }

  private land(n: THREE.Vector3, water: boolean) {
    this.grounded = true;
    this.normal.copy(n);
    if (this.stomping) {
      this.stomping = false;
      this.vel.x = 0; this.vel.z = 0;
      audio.play("land"); this.camShake = 0.5;
      this.burst(this.p.x, this.p.y + 0.3, this.p.z, 24, "#e8e0c8", 14);
      for (const e of this.ents) {
        if (!e.alive || e.pos.distanceTo(this.p) >= 9) continue;
        if (e.kind === "motobug" || e.kind === "buzzer" || e.kind === "rock") this.destroyEnt(e);
        else if (e.kind === "npc" && e.dueling) this.hitNpc(e, 2);
      }
      // Ground pound shockwave also cracks nearby buildings and machines.
      for (const st of [...this.structs]) {
        if (this.homeVisit === st.s.id) continue;
        if (Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < 13) this.damageStructure(st, 40, true);
      }
      for (const u of [...this.save.social.units]) {
        if (Math.hypot(u.x - this.p.x, u.z - this.p.z) > 13) continue;
        u.hp -= 45;
        this.burst(u.x, u.y + 2, u.z, 18, "#ffb347", 12);
        if (u.hp <= 0) this.killUnit(u.id, true);
      }
    }
    this.vel.y = 0;
    this.jumpCount = 0;
    this.ball = false;
    this.springLaunch = false;
    if (this.trickable && this.tricks > 0) {
      this.toast(`${this.tricks} Trick${this.tricks > 1 ? "s" : ""}! +${50 * this.tricks * (this.tricks + 1)}`, "#ff9ad0");
      this.score += 50 * this.tricks * (this.tricks + 1);
    }
    this.trickable = false; this.tricks = 0; this.trickT = 0;
    if (water) { this.onWater = true; audio.play("splash"); }
  }

  private drown() {
    audio.play("splash");
    this.burst(this.p.x, 0.3, this.p.z, 30, "#bfeaff", 14, 25);
    this.toast("Splash! Keep your speed up to run on water!", "#8fdcff");
    this.state = "dead"; this.deadT = 1.2; this.vel.set(0, 0, 0);
    this.rig.root.visible = false;
  }

  private dropMasterEmerald() {
    const soc = this.save.social;
    if (soc.masterEmerald !== "sonic") return;
    soc.masterEmerald = "altar";
    this.carriedGemObj.visible = false;
    addWorldEvent(soc, "Sonic wiped out and dropped the Master Emerald — it warped back to the altar!");
    this.toast("💎 You dropped the Master Emerald! It returned to Knuckles' altar.", "#ff8080", true);
    this.burst(this.p.x, this.p.y + 2, this.p.z, 40, "#18e858", 16);
    audio.play("hurt");
    const knux = this.ents.find((e) => e.npcId === "knuckles");
    if (knux) { knux.bark = "HA! Serves you right, thief! The Master Emerald is home!"; knux.barkT = 8; knux.dueling = false; }
    this.persist();
  }

  respawn() {
    this.dropMasterEmerald();
    if (this.flight) {
      const st = this.flight.st;
      st.s.y = heightAt(st.s.x, st.s.z);
      st.obj.position.y = st.s.y;
      this.flight = null;
    }
    this.homeVisit = null;
    this.inventoryOpen = false;
    this.state = "normal";
    // Dying costs rings and emeralds, then Sonic wakes up at his home (or plaza).
    const lostEmeralds = [...this.save.social.carriedEmeralds];
    this.save.social.carriedEmeralds = [];
    for (const [i, emId] of lostEmeralds.entries()) {
      const ent = this.ents.find((e) => e.kind === "emerald" && e.id === emId);
      if (!ent) continue;
      const a = i / Math.max(1, lostEmeralds.length) * Math.PI * 2;
      ent.alive = true; ent.obj.visible = true;
      ent.pos.set(this.p.x + Math.cos(a) * 3, this.p.y + 1.5, this.p.z + Math.sin(a) * 3);
      ent.obj.position.copy(ent.pos);
      this.burst(ent.pos.x, ent.pos.y, ent.pos.z, 16, EM_COLORS[emId], 8);
    }
    if (lostEmeralds.length) this.notice(`💀 You dropped ${lostEmeralds.length} carried Chaos Emerald${lostEmeralds.length > 1 ? "s" : ""} where you fell. Banked emeralds stayed safe.`, "#ff8080");
    if (this.rings > 0) { this.spawnSpill(this.p.clone().setY(this.p.y + 1), Math.min(this.rings, 20), true); }
    this.rings = 0;
    // Respawn at Tails' home/workshop if built, otherwise the last checkpoint.
    const home = this.structs.find((st) => st.s.kind === "house" && st.s.owner === "tails")
      ?? this.structs.find((st) => st.s.kind === "workshop" && st.s.owner === "tails");
    const spot = home
      ? this.safeStand(home.s.x + (home.s.kind === "house" ? 0 : 7), home.s.z + (home.s.kind === "house" ? STRUCTURES.house.d / 2 + 4 : 12))
      : { x: this.checkpoint.x, y: this.checkpoint.y, z: this.checkpoint.z + 2 };
    if (home) this.notice("🏠 Sonic woke up at Tails' place after that wipeout.", "#cfe6ff");
    this.p.set(spot.x, spot.y + 0.6, spot.z);
    // Never spawn below the surface: clamp to real ground and keep a floor of 1.
    const gy = groundAt(this.p.x, this.p.z, this.p.y + 8, false).h;
    this.p.y = Math.max(gy, heightAt(this.p.x, this.p.z), 1.2) + 0.4;
    this.checkpoint.copy(this.p);
    this.vel.set(0, 0, 0); this.grounded = true; this.rolling = false; this.ball = false; this.stomping = false; this.boosting = false;
    this.rig.root.visible = true; this.invuln = 2;
    this.prevP.copy(this.p);
    this.clearLoop();
  }

  private checkWorldBounds() {
    if (this.state === "dead") return;
    if (Math.hypot(this.p.x, this.p.z) > 1250 || this.p.y < -40) { this.toast("Out of bounds!", "#faa"); this.respawn(); }
  }

  // ==================== АРКА «ВИЛЛА ЭГГМАНА» ====================
  private updateVillaArc(dt: number) {
    const soc = this.save.social;
    const arc = soc.villaArc;
    if (!arc || arc.stage >= 5) return;
    arc.t += dt;
    if (arc.stage === 1) {
      // ждём, пока Эггман «построит» виллу — в совершенно другом месте
      const house = soc.structures.find((x) => x.kind === "house" && x.owner === "eggman" && x.built && x.id >= arc.sinceSeq);
      if (house) {
        arc.houseId = house.id; arc.stage = 2; arc.t = 0;
        this.notice("🏖️ Стройплощадки у базы НЕТ. Только табличка: «Egg Real Estate Ltd. Оплачено инвестором». Вилла построена... где-то ещё.", "#ffd23a");
        this.notice("💡 Вектор из Chaotix берётся за такие дела. За скромный гонорар.", "#8fe8ff");
        addWorldEvent(soc, "Eggman scammed Sonic with the villa deal — built it somewhere else entirely.");
        const egg = this.ents.find((e) => e.npcId === "eggman");
        if (egg) { egg.bark = "OHOHO! Инвестиции — это РИСК, ёжик!"; egg.barkT = 12; }
      } else if (arc.t > 120) { arc.stage = 2; arc.t = 0; } // страховка от зависания
      return;
    }
    if (arc.stage === 2) return; // ждём найма Вектора (VILLA:investigate)
    if (arc.stage === 2.5) {
      // Вектор идёт к вилле «изучать бумаги»
      const vec = this.ents.find((e) => e.npcId === "vector");
      const house = soc.structures.find((x) => x.id === arc.houseId);
      if (!vec || !house) { arc.stage = 3; arc.t = 0; return; }
      const d = Math.hypot(vec.pos.x - house.x, vec.pos.z - house.z);
      if (d > 10) { this.escortWalk(vec, house.x, house.z, 13, dt); vec.pos.y = Math.max(heightAt(vec.pos.x, vec.pos.z), 0) + 1; vec.obj.position.set(vec.pos.x, vec.pos.y - 1, vec.pos.z); }
      else if (arc.t > 6) {
        arc.stage = 3; arc.t = 0;
        vec.bark = "Дело раскрыто! Вилла оформлена на офшор «Egg Real Estate Ltd»!"; vec.barkT = 14;
        this.notice("🔍 Вектор НАШЁЛ виллу (смотри Buildings-меню). Два пути: подговорить соседей на «новоселье» (Эми) или прижать Эггмана уликами.", "#7dffb0");
        addWorldEvent(soc, "Vector traced Eggman's villa to an offshore shell company.");
      }
      return;
    }
    if (arc.stage === 3.5) {
      // Соседи идут на новоселье → Эггман панически взрывает виллу
      const house = soc.structures.find((x) => x.id === arc.houseId);
      const st = this.structs.find((x) => x.s.id === arc.houseId);
      if (!house || !st) { arc.stage = 4; arc.t = 0; return; }
      const amy = this.ents.find((e) => e.npcId === "amy");
      const cream = this.ents.find((e) => e.npcId === "cream");
      for (const n of [amy, cream]) {
        if (!n) continue;
        const d = Math.hypot(n.pos.x - house.x, n.pos.z - house.z);
        if (d > 14) { n.roamTarget = { x: house.x + 6, z: house.z + 6 }; n.roamT = 60; }
      }
      const bothNear = amy && cream && Math.hypot(amy.pos.x - house.x, amy.pos.z - house.z) < 16 && Math.hypot(cream.pos.x - house.x, cream.pos.z - house.z) < 16;
      if (bothNear || arc.t > 90) {
        for (let i = 0; i < 4; i++) this.burst(house.x + (i - 1.5) * 4, house.y + 4 + i * 2, house.z, 50, i % 2 ? "#ff9030" : "#ffd23a", 18);
        audio.play("boss"); this.camShake = 0.9;
        this.damageStructure(st, 999999, false);
        if (amy) { amy.bark = "ОНА ВЗОРВАЛАСЬ?! Мы только печенье принесли!!"; amy.barkT = 14; }
        if (cream) { cream.bark = "М-мистер Соник... дом сделал БУМ..."; cream.barkT = 14; }
        const egg = this.ents.find((e) => e.npcId === "eggman");
        if (egg) { egg.bark = "Никаких соседей! НИКАКИХ СВИДЕТ— то есть, какая трагедия!"; egg.barkT = 14; }
        this.notice("💥 Эггман ВЗОРВАЛ виллу при виде соседей! И... она была ЗАСТРАХОВАНА. Двойной скам!", "#ff4040");
        this.notice("⚖️ Вектор: «Страховое мошенничество. Теперь это УГОЛОВНОЕ дело. Прижми его, Соник!»", "#7dffb0");
        addWorldEvent(soc, "Eggman blew up his own scam villa in front of the neighbours and pocketed the insurance.");
        arc.stage = 4; arc.t = 0;
        this.persist();
      }
      return;
    }
  }

  // ---- МЕТАЛ-ИИ (обзор): периодически нападает на персонажей в дуэлях;
  // проигрыш → лежит сломанный (Эггман или ремонтник забирают) или быстро бежит.
  // Спин-прыжок атакующего NPC — «как у Соника» (обзор).
  private npcAttackAnim(e: Ent, target: THREE.Vector3) {
    e.spinAnimT = 0.45;
    e.lungeX = (target.x - e.pos.x) * 0.6;
    e.lungeZ = (target.z - e.pos.z) * 0.6;
  }

  metalAtkT = 70;
  metalVictim: NPCId | null = null;
  metalHitT = 0;
  private updateMetalAI(dt: number) {
    const soc = this.save.social;
    const metal = this.ents.find((e) => e.npcId === "metal");
    if (!metal || soc.metalReprogrammed) return;
    // Сломан: лежит на месте, ждёт эвакуации.
    if (soc.metalDown) {
      metal.pos.set(soc.metalDown.x, Math.max(heightAt(soc.metalDown.x, soc.metalDown.z), 0) + 0.6, soc.metalDown.z);
      metal.obj.position.set(metal.pos.x, metal.pos.y - 0.6, metal.pos.z);
      metal.obj.rotation.z = 1.25;
      if (this.frame % 30 === 0) this.burst(metal.pos.x, metal.pos.y + 1, metal.pos.z, 2, "#556", 4, 0);
      return;
    }
    metal.obj.rotation.z = 0;
    if (metal.dueling || (metal.koTimer ?? 0) > 0 || this.dialog?.npc === metal) return;
    if (this.metalVictim === null) {
      this.metalAtkT -= dt;
      if (this.metalAtkT <= 0) {
        const cast: NPCId[] = ["tails", "amy", "knuckles", "cream", "big", "vector", "blaze", "silver"];
        this.metalVictim = cast[Math.floor(this.playTime * 7) % cast.length];
        this.metalAtkT = 100 + (this.frame % 60);
        metal.bark = `TARGET SELECTED: ${NPC_META[this.metalVictim].name.toUpperCase()}.`; metal.barkT = 8;
        this.notice(`🤖 Metal Sonic is hunting ${NPC_META[this.metalVictim].name}!`, "#8899aa");
      }
      return;
    }
    const victim = this.ents.find((e) => e.npcId === this.metalVictim);
    if (!victim || (victim.koTimer ?? 0) > 0) { this.metalVictim = null; return; }
    const d = metal.pos.distanceTo(victim.pos);
    if (d > 4) { this.escortWalk(metal, victim.pos.x, victim.pos.z, 26, dt); metal.pos.y = Math.max(heightAt(metal.pos.x, metal.pos.z), 0) + 1; metal.obj.position.set(metal.pos.x, metal.pos.y - 1, metal.pos.z); return; }
    // Дуэльный обмен ударами
    this.metalHitT -= dt;
    if (this.metalHitT > 0) return;
    this.metalHitT = 1.3;
    this.npcAttackAnim(metal, victim.pos);
    if ((victim.hp ?? 1) > 2) this.npcAttackAnim(victim, metal.pos);
    metal.hp = metal.hp ?? NPC_META.metal.maxHp;
    victim.hp = victim.hp ?? victim.maxHp ?? NPC_META[this.metalVictim].maxHp;
    victim.hp -= 2;
    metal.hp -= 1 + (NPC_META[this.metalVictim].maxHp > 9 ? 2 : 1);
    this.burst(victim.pos.x, victim.pos.y + 1.5, victim.pos.z, 10, "#8899aa", 8);
    audio.play("hit");
    if (victim.hp <= 0) {
      victim.koTimer = 12; victim.dueling = false;
      const rings = soc.npcRings[this.metalVictim] ?? 0;
      if (rings) { this.spawnSpill(victim.pos.clone().setY(victim.pos.y + 1), Math.min(16, rings), false); soc.npcRings[this.metalVictim] = 0; }
      this.npcEmeraldPolicy(0);
      this.notice(`🤖 Metal Sonic defeated ${NPC_META[this.metalVictim].name} in a duel!`, "#ff8080");
      addWorldEvent(soc, `Metal Sonic beat ${NPC_META[this.metalVictim].name} in a street duel.`);
      this.metalVictim = null;
      metal.hp = NPC_META.metal.maxHp;
      return;
    }
    if ((metal.hp ?? 1) <= 3) {
      this.metalVictim = null;
      if ((this.frame % 2) === 0) {
        soc.metalDown = { x: metal.pos.x, z: metal.pos.z };
        this.notice("🤖💥 Metal Sonic is DOWN — sparking in the grass. Eggman will want him back.", "#ffd23a");
        addWorldEvent(soc, "Metal Sonic broke down after losing a duel.");
      } else {
        metal.bark = "TACTICAL RETREAT. THIS NEVER HAPPENED."; metal.barkT = 8;
        metal.roamTarget = { x: metal.home?.x ?? 0, z: metal.home?.z ?? 0 }; metal.roamT = 20;
        metal.hp = NPC_META.metal.maxHp;
        this.notice("🤖 Metal Sonic fled the duel at top speed.", "#8899aa");
      }
      this.persist();
    }
  }

  // ---- Взлом печати Эггманом: долгий, со столбом света (обзор) ----
  eggmanCracking: { em: number; t: number; x: number; z: number } | null = null;
  private crackBeam: THREE.Mesh | null = null;
  private updateSealCracking(dt: number) {
    const soc = this.save.social;
    const c = this.eggmanCracking;
    if (!c) { if (this.crackBeam) { this.scene.remove(this.crackBeam); this.crackBeam = null; } return; }
    const egg = this.ents.find((e) => e.npcId === "eggman");
    // Прервали: Эггман в нокауте/дуэли или отогнан от камня
    if (!egg || (egg.koTimer ?? 0) > 0 || egg.dueling || Math.hypot(egg.pos.x - c.x, egg.pos.z - c.z) > 14) {
      this.notice("🛑 Eggman's seal-cracking was interrupted!", "#7dffb0");
      this.eggmanCracking = null;
      return;
    }
    if (!this.crackBeam) {
      this.crackBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.6, 240, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: "#fff2a0", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
      );
      this.crackBeam.position.set(c.x, Math.max(heightAt(c.x, c.z), 0) + 120, c.z);
      this.scene.add(this.crackBeam);
    }
    (this.crackBeam.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(this.playTime * 6) * 0.12;
    if (this.frame % 12 === 0) this.burst(c.x, Math.max(heightAt(c.x, c.z), 0) + 2, c.z, 3, "#fff2a0", 6, 0);
    egg.bark = "Drilling... DRILLING! This seal is INSULTINGLY well-made!"; egg.barkT = 3;
    c.t -= dt;
    if (c.t <= 0) {
      soc.brokenSeals.push(c.em);
      soc.extraSeals = soc.extraSeals.filter((x) => x !== c.em);
      this.refreshCages();
      this.notice(`💥 Eggman CRACKED the seal on emerald #${c.em + 1}!`, "#ff4040");
      addWorldEvent(soc, "Eggman drilled through an emerald seal.");
      this.eggmanCracking = null;
      this.persist();
    }
  }

  // ---- Полевые клетки с изумрудами (обзор): меши, разлом Соником ----
  cageObjs = new Map<number, THREE.Group>();
  private updateFieldCages(dt: number) {
    const soc = this.save.social;
    for (const c of [...soc.cagedEmeralds]) {
      let obj = this.cageObjs.get(c.em);
      if (!obj) {
        obj = M.buildCage();
        const nrm = new THREE.Vector3();
        const gy = Math.max(heightAt(c.x, c.z, nrm), 0);
        obj.position.set(c.x, gy, c.z);
        obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm); // всегда по нормали
        const gem = M.buildEmerald(EM_COLORS[c.em % 7]); gem.scale.setScalar(0.8); gem.position.y = 1.4; gem.name = "cagedGem";
        obj.add(gem);
        this.scene.add(obj); this.cageObjs.set(c.em, obj);
      }
      const gg = obj.getObjectByName("cagedGem"); if (gg) gg.rotation.y += dt * 2;
      // Соник разбивает клетку атакой
      if (this.attacking() && Math.hypot(this.p.x - c.x, this.p.z - c.z) < 3.4) {
        soc.cagedEmeralds = soc.cagedEmeralds.filter((x) => x.em !== c.em);
        const ent = this.ents.find((e) => e.kind === "emerald" && e.id === c.em);
        if (ent) { ent.alive = true; ent.obj.visible = true; ent.pos.set(c.x, Math.max(heightAt(c.x, c.z), 0) + 2, c.z); ent.obj.position.copy(ent.pos); }
        this.burst(c.x, 2, c.z, 30, EM_COLORS[c.em % 7], 12);
        audio.play("emerald"); this.camShake = 0.3;
        this.notice(`💥 Cage smashed — the ${L.emeralds.find((x) => x.id === c.em)?.name ?? "emerald"} is free!`, "#7dffb0");
        this.persist();
      }
    }
    for (const [em, obj] of this.cageObjs) if (!soc.cagedEmeralds.some((c) => c.em === em)) { this.scene.remove(obj); this.cageObjs.delete(em); }
  }

  // RESTORE v17 (Г10 v2, по ретесту владельца): блокируем именно ЛЕНТУ петли —
  // тор-полосу |ρ−R|<2.3 в плоскости кольца. Прежняя версия ошибочно считала
  // радиус до центра 3D-диагональю: у земли под боками кольца блок исчезал
  // (сквозной проход), а «стенка» вылезала только посередине. Теперь:
  //  · геометрия круга — по верхней/нижней точкам пути (устойчиво к заходным сегментам);
  //  · нижний сегмент (до 1.6u над нижней точкой) свободен — там проходит трек и вход;
  //  · дырка кольца — сквозная (прыжок через петлю — законный трюк);
  //  · никаких исключений по направлению: лента твёрдая с обеих сторон.
  private loopWalls: { cx: number; cy: number; cz: number; nx: number; nz: number; r: number; yBot: number }[] | null = null;
  private blockLoopPlanes() {
    if (this.state === "loop" || this.state === "rail" || this.flight) return;
    if (!this.loopWalls) {
      this.loopWalls = [];
      for (const path of paths) {
        if (path.kind !== "loop") continue;
        let top = path.pts[0], bot = path.pts[0];
        for (const q of path.pts) { if (q.y > top.y) top = q; if (q.y < bot.y) bot = q; }
        const cx = (top.x + bot.x) / 2, cy = (top.y + bot.y) / 2, cz = (top.z + bot.z) / 2;
        const r = Math.max(2, (top.y - bot.y) / 2);
        // нормаль плоскости: горизонталь, перпендикулярная касательной в НИЖНЕЙ точке
        let bi = 0; for (let i = 0; i < path.pts.length; i++) if (path.pts[i] === bot) { bi = i; break; }
        const tb = path.tan[bi];
        const nl = Math.hypot(tb.x, tb.z) || 1;
        this.loopWalls.push({ cx, cy, cz, nx: tb.z / nl, nz: -tb.x / nl, r, yBot: bot.y });
      }
    }
    for (const w of this.loopWalls) {
      const dx = this.p.x - w.cx, dz = this.p.z - w.cz;
      const dn = dx * w.nx + dz * w.nz;
      if (Math.abs(dn) > 2.2) continue;
      // Пеший у ЗЕМЛИ всегда свободен (вход, трек, проход под боковыми дугами);
      // стена ловит только попытку пройти СКВОЗЬ ленту на её высоте.
      if (this.p.y - Math.max(heightAt(this.p.x, this.p.z), 0) < 1.7) continue;
      const ax = dx - w.nx * dn, az = dz - w.nz * dn;           // проекция в плоскость
      const rho = Math.hypot(Math.hypot(ax, az), this.p.y - w.cy); // радиус в плоскости кольца
      if (Math.abs(rho - w.r) > 2.3) continue;                  // не у ленты — свободно (в т.ч. дырка)
      const side = dn >= 0 ? 1 : -1;
      const push = side * 2.2 - dn;
      this.p.x += w.nx * push; this.p.z += w.nz * push;
      const vn = this.vel.x * w.nx + this.vel.z * w.nz;
      if (vn * side < 0) { this.vel.x -= vn * w.nx; this.vel.z -= vn * w.nz; }
    }
  }

  // ----- rails & loops -----
  private tryAttach() {
    const c = this.tmpV.copy(this.p); c.y += 0.4;
    const sp = this.vel.length();
    for (const path of paths) {
      if (path.kind === "loop") {
        if (!this.grounded || sp < 18) continue;
        // RESTORE (обзор): вход в петлю с ОБЕИХ сторон.
        const d0 = path.pts[0].distanceTo(this.p);
        if (d0 < 12) {
          for (let i = 0; i < 12; i++) {
            if (path.pts[i].distanceTo(this.p) < 3.2 && this.vel.dot(path.tan[i]) / sp > 0.6) {
              this.state = "loop"; this.rail = path; this.loopDir = 1; this.railS = i * path.step(); this.railSpeed = Math.max(sp, 38); this.rolling = false;
              return;
            }
          }
        }
        const nL = path.pts.length;
        const dEnd = path.pts[nL - 1].distanceTo(this.p);
        if (dEnd < 14) {
          for (let j = nL - 14; j < nL; j++) {
            // выход петли смещён вбок (спираль) — обратный захват чуть шире
            if (path.pts[j].distanceTo(this.p) < 4.6 && this.vel.dot(path.tan[j]) / sp < -0.6) {
              this.state = "loop"; this.rail = path; this.loopDir = -1; this.railS = j * path.step(); this.railSpeed = Math.max(sp, 38); this.rolling = false;
              return;
            }
          }
        }
        continue;
      }
      const r = path.closest(c);
      if (r.i < 0 || r.d > 1.9) continue;
      if (!this.grounded && this.vel.y > 6) continue;
      const t = path.tan[r.i];
      const dot = sp > 1 ? this.vel.dot(t) / sp : 1;
      this.state = "rail"; this.rail = path; this.railS = r.i * path.step(); this.railDir = dot >= 0 ? 1 : -1;
      if (r.i < 5) this.railDir = 1;
      else if (r.i > path.pts.length - 8) { if (dot > -0.3) { this.state = "normal"; this.rail = null; continue; } this.railDir = -1; }
      this.railSpeed = clamp(sp, 34, 90);
      this.grounded = false; this.ball = false; this.stomping = false; this.rolling = false; this.jumpCount = 0;
      audio.play("dash");
      return;
    }
  }

  private railTan = new THREE.Vector3(); private railUp = new THREE.Vector3();
  private railStep(h: number) {
    const path = this.rail!;
    path.sample(this.railS, this.tmpV2, this.railTan, this.railUp);
    const slope = this.railTan.y * this.railDir;
    this.railSpeed += -slope * GRAV * 0.55 * h;
    if (this.boosting) this.railSpeed = Math.min(this.super ? 100 : 85, this.railSpeed + 60 * h);
    this.railSpeed = clamp(this.railSpeed, 34, 100);
    this.railS += this.railDir * this.railSpeed * h;
    this.save.stats.railDist += this.railSpeed * h;
    path.sample(this.railS, this.p, this.railTan, this.railUp);
    this.p.y += 0.25;
    this.vel.copy(this.railTan).multiplyScalar(this.railDir * this.railSpeed);
    if (this.frame % 2 === 0) this.burst(this.p.x, this.p.y, this.p.z, 1, "#ffd27a", 4, 0);
    if (this.frame % 7 === 0 && this.lastGrind !== this.frame) { this.lastGrind = this.frame; audio.play("grind"); }
    if (this.railS <= 0 || this.railS >= path.length) {
      this.state = "normal"; this.rail = null; this.detachCd = 0.35; this.jumpCount = 1; this.grounded = false; this.trickable = true;
    }
  }
  private railJump() {
    this.state = "normal"; this.rail = null; this.detachCd = 0.45;
    this.vel.multiplyScalar(0.85); this.vel.y = Math.max(this.vel.y, 0) + JUMP * 0.9;
    this.jumpCount = 1; this.ball = true; this.grounded = false;
    audio.play("jump");
  }
  loopDir = 1; // RESTORE (обзор): петлю можно пробегать в обе стороны
  private loopStep(h: number) {
    const path = this.rail!;
    this.railS += this.railSpeed * h * this.loopDir;
    path.sample(this.railS, this.p, this.railTan, this.railUp);
    this.normal.copy(this.railUp);
    this.vel.copy(this.railTan).multiplyScalar(this.railSpeed * this.loopDir);
    if (this.loopDir < 0 ? this.railS <= 0.5 : this.railS >= path.length - 0.5) {
      this.state = "normal"; this.rail = null; this.detachCd = 0.3; this.grounded = true; this.normal.set(0, 1, 0);
      this.vel.y = 0;
      this.p.y = groundAt(this.p.x, this.p.z, this.p.y + 1, false).h;
      this.score += 200;
      this.save.stats.loops++;
    }
  }

  // ----- homing -----
  private findHomingTarget() {
    this.homingTarget = null;
    if (this.grounded || this.state !== "normal") { this.reticle.visible = false; return; }
    let best: Ent | null = null, bs = Infinity;
    for (const e of this.ents) {
      if (!e.alive) continue;
      if (!(e.kind === "motobug" || e.kind === "buzzer" || e.kind === "monitor" || e.kind === "balloon" || e.kind === "spring" || e.kind === "bumper" || e.kind === "orb" || e.kind === "rock" ||
        (e.kind === "npc" && (e.dueling || e.npcId === "eggman" || (e.npcId === "metal" && !this.save.social.metalReprogrammed))))) continue;
      if (e.kind === "spring" && e.cd > 0) continue;
      const dx = e.pos.x - this.p.x, dy = e.pos.y - (this.p.y + 1), dz = e.pos.z - this.p.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 40 || d < 1) continue;
      if (dy > (e.kind === "orb" ? 16 : 7)) continue;
      const hd = Math.hypot(dx, dz) || 1;
      const dot = (dx * this.facing.x + dz * this.facing.z) / hd;
      if (dot < 0.35 && hd > 4) continue;
      const score = d * (2.2 - dot);
      if (score < bs) { bs = score; best = e; }
    }
    this.homingTarget = best;
    this.reticle.visible = !!best;
    if (best) { this.reticle.position.copy(best.pos); this.reticle.quaternion.copy(this.camera.quaternion); this.reticle.rotateZ(this.frame * 0.1); }
  }
  private startHoming(t: Ent) {
    this.state = "homing"; this.homingTarget = t; this.homingT = 0; this.ball = true; this.stomping = false;
    audio.play("homing");
  }
  private homingStep(h: number) {
    const t = this.homingTarget;
    this.homingT += h;
    if (!t || !t.alive || this.homingT > 0.9) { this.state = "normal"; return; }
    const dir = this.tmpV.copy(t.pos).sub(this.tmpV2.copy(this.p).setY(this.p.y + 1));
    const d = dir.length();
    dir.normalize();
    this.vel.copy(dir).multiplyScalar(85);
    this.p.addScaledVector(this.vel, h);
    if (Math.hypot(dir.x, dir.z) > 0.15) this.facing.set(dir.x, 0, dir.z).normalize();
    if (this.frame % 1 === 0) this.burst(this.p.x, this.p.y + 1, this.p.z, 1, "#6fd8ff", 2, 0);
    if (d < t.r + 1.2) {
      this.state = "normal";
      this.touchEnt(t, true);
      if (t.kind !== "spring" && t.kind !== "bumper") {
        this.vel.set(this.facing.x * 6, 20, this.facing.z * 6);
        this.jumpCount = 1; this.ball = true;
      }
      this.chain++; this.chainT = 3;
      this.save.stats.bestChain = Math.max(this.save.stats.bestChain, this.chain);
    }
  }

  // ================= INTERACTIONS =================
  private fans() {
    for (const f of this.fanObjs) {
      const dx = this.p.x - f.x, dz = this.p.z - f.z;
      if (dx * dx + dz * dz < 2.8 * 2.8 && this.p.y > f.y - 1 && this.p.y < f.y + f.h) {
        if (this.state === "normal") {
          this.grounded = false; this.stomping = false;
          this.vel.y = Math.min(this.vel.y + 140 / 60, 24);
          this.jumpCount = 1;
        }
      }
    }
  }

  private segDist(c: THREE.Vector3) {
    // distance from point c to swept segment prevP->p (player center at +1)
    const ax = this.prevP.x, ay = this.prevP.y + 1, az = this.prevP.z;
    const bx = this.p.x - ax, by = this.p.y + 1 - ay, bz = this.p.z - az;
    const l2 = bx * bx + by * by + bz * bz;
    let t = l2 > 0 ? ((c.x - ax) * bx + (c.y - ay) * by + (c.z - az) * bz) / l2 : 0;
    t = clamp(t, 0, 1);
    return Math.hypot(ax + bx * t - c.x, ay + by * t - c.y, az + bz * t - c.z);
  }

  private touches() {
    if (this.state === "dead") return;
    for (const e of this.ents) {
      if (!e.alive || e.cd > 0) continue;
      const dx = e.pos.x - this.p.x, dz = e.pos.z - this.p.z;
      if (dx * dx + dz * dz > 6400) continue;
      if (this.segDist(e.pos) < e.r + 0.9) this.touchEnt(e, false);
    }
  }

  private touchEnt(e: Ent, homing: boolean) {
    const atk = this.attacking() || homing;
    switch (e.kind) {
      case "spring": {
        e.cd = 0.35;
        this.state = "normal";
        this.vel.copy(e.dir!).multiplyScalar(e.power!);
        this.p.copy(e.pos).addScaledVector(e.dir!, 0.8); this.p.y -= 0.6;
        this.grounded = false; this.jumpCount = 1; this.ball = false; this.stomping = false; this.rolling = false; this.springLaunch = true;
        this.controlLock = e.dir!.y > 0.95 ? 0.1 : 0.45; this.trickable = true; this.tricks = 0;
        if (Math.abs(e.dir!.y) < 0.95) this.facing.set(e.dir!.x, 0, e.dir!.z).normalize();
        audio.play("spring");
        const top = e.obj.getObjectByName("top"); if (top) top.position.y = 1.2;
        e.timer = 0.3;
        break;
      }
      case "panel": {
        if (!this.grounded) break;
        e.cd = 0.3;
        const sp = Math.max(Math.hypot(this.vel.x, this.vel.z), 70);
        this.vel.x = e.dir!.x * sp; this.vel.z = e.dir!.z * sp;
        this.facing.copy(e.dir!); this.controlLock = 0.35;
        this.camYaw = Math.atan2(-e.dir!.x, -e.dir!.z) * 0.3 + this.camYaw * 0.7;
        audio.play("dash"); this.camShake = 0.15;
        break;
      }
      case "dashring": {
        e.cd = 0.5;
        this.state = "normal";
        this.vel.copy(e.dir!).multiplyScalar(e.power!);
        this.p.copy(e.pos); this.p.y -= 1;
        this.grounded = false; this.jumpCount = 1; this.controlLock = 0.6; this.trickable = true; this.springLaunch = true;
        this.facing.set(e.dir!.x, 0, e.dir!.z).normalize();
        audio.play("dashring");
        this.burst(e.pos.x, e.pos.y, e.pos.z, 20, "#ffd23a", 10);
        break;
      }
      case "monitor": {
        e.alive = false; e.obj.visible = false; e.timer = 45;
        audio.play("monitor");
        this.burst(e.pos.x, e.pos.y, e.pos.z, 20, "#cfd6de", 10);
        if (!this.grounded) { this.vel.y = Math.max(this.vel.y, 16); this.jumpCount = 1; }
        switch (e.item) {
          case "rings": this.addRings(10); this.toast("+10 Rings", "#ffd23a"); break;
          case "shield": this.shield = true; audio.play("shield"); this.toast("Shield! (magnetic)", "#5fd0ff"); break;
          case "speed": this.shoes = 15; this.toast("Speed Shoes!", "#ff7a4a"); break;
          case "invincible": this.invinc = 15; this.toast("Invincible!", "#ffffff"); break;
          case "boost": this.boost = 100; this.toast("Boost refilled!", "#3fffa0"); break;
        }
        this.score += 100;
        break;
      }
      case "checkpoint": {
        e.cd = 2;
        if (this.checkpointName !== e.name || this.checkpoint.distanceTo(e.pos) > 5) {
          this.checkpoint.copy(e.pos).setY(e.pos.y - 1.5); this.checkpointName = e.name!;
          audio.play("checkpoint"); this.toast(`Checkpoint: ${e.name}`, "#7fb8ff");
          e.timer = 1.2;
          const ball = e.obj.getObjectByName("ball") as THREE.Mesh; if (ball) ball.material = M.mat("#ff3050", { emissive: "#ff0030", ei: 0.6 });
        }
        break;
      }
      case "bumper": {
        e.cd = 0.25;
        this.state = "normal";
        const d = this.tmpV.set(this.p.x - e.pos.x, 0, this.p.z - e.pos.z);
        if (d.lengthSq() < 0.01) d.copy(this.facing).negate();
        d.normalize();
        this.vel.set(d.x * 36, 14, d.z * 36);
        this.grounded = false; this.jumpCount = 1; this.controlLock = 0.3;
        this.p.x = e.pos.x + d.x * (e.r + 1.2); this.p.z = e.pos.z + d.z * (e.r + 1.2);
        audio.play("bumper"); this.score += 10; e.timer = 0.3; this.camShake = 0.1;
        break;
      }
      case "rock": {
        if (atk) { this.destroyEnt(e); break; }
        const d = this.tmpV.set(this.p.x - e.pos.x, 0, this.p.z - e.pos.z);
        const l = d.length() || 1; d.divideScalar(l);
        this.p.x = e.pos.x + d.x * (e.r + 0.95); this.p.z = e.pos.z + d.z * (e.r + 0.95);
        const vn = this.vel.x * d.x + this.vel.z * d.z;
        if (vn < 0) { this.vel.x -= vn * d.x; this.vel.z -= vn * d.z; }
        if (this.hintCd <= 0) { this.hintCd = 5; this.toast("Boost, spin dash or stomp to smash rocks!", "#ddd"); }
        break;
      }
      case "balloon": {
        e.alive = false; e.obj.visible = false; e.timer = 8;
        this.state = "normal";
        this.vel.y = 26; this.grounded = false; this.jumpCount = 1; this.trickable = true;
        audio.play("balloon"); this.addRings(2); this.score += 50;
        this.burst(e.pos.x, e.pos.y, e.pos.z, 14, "#ff7aa0", 10);
        break;
      }
      case "redring": {
        e.alive = false; e.obj.visible = false;
        this.save.redRings[e.id] = true;
        const n = this.save.redRings.filter(Boolean).length;
        audio.play("redring"); this.toast(`Red Star Ring ${n}/20`, "#ff4060", true);
        this.burst(e.pos.x, e.pos.y, e.pos.z, 30, "#ff4060", 12);
        this.score += 1000;
        if (n === 10) this.toast("The Plaza shrine has opened!", "#fff", true);
        this.refreshCages(); this.persist();
        break;
      }
      case "chao": {
        e.alive = false; e.obj.visible = false;
        this.save.chao[e.id] = true;
        this.gardenChao[e.id].obj.visible = true;
        const n = this.save.chao.filter(Boolean).length;
        audio.play("chao"); this.toast(`Chao rescued! ${n}/12 — it ran home to the garden`, "#9fd8ff", true);
        this.burst(e.pos.x, e.pos.y + 1, e.pos.z, 20, "#9fd8ff", 8);
        this.score += 500; this.persist();
        break;
      }
      case "emerald": {
        // Some emeralds are sealed behind a puzzle (glyph stones / Cyloop).
        if (this.puzzleLocked(e.id) && !this.save.social.brokenSeals.includes(e.id)) { e.cd = 2; break; }
        if (this.isSealed(e.id)) {
          e.cd = 3;
          const spec = L.emeralds.find((s) => s.id === e.id)!;
          this.toast(`🔒 Sealed! ${spec.hint}`, "#ccc");
          break;
        }
        // Some emeralds are guarded by a character standing nearby.
        const guard = this.emeraldGuards(e.id);
        if (guard) {
          e.cd = 3;
          guard.bark = "Not this emerald, Sonic. Not while I'm standing here.";
          guard.barkT = 8;
          this.toast(`${NPC_META[guard.npcId!].name} is guarding that emerald — duel, persuade or befriend them first.`, "#ffd23a");
          break;
        }
        // Sonic picks it up and carries it (boost per emerald) rather than banking instantly.
        e.alive = false; e.obj.visible = false;
        const soc = this.save.social;
        if (!soc.carriedEmeralds.includes(e.id)) soc.carriedEmeralds.push(e.id);
        const gid = this.emeraldGuardId(e.id);
        const formerGuard = gid ? this.ents.find((n) => n.npcId === gid) : undefined;
        if (formerGuard) { formerGuard.visitTarget = null; formerGuard.visitT = 0; formerGuard.bark = "The emerald chose you. My watch is over."; formerGuard.barkT = 7; }
        const held = soc.carriedEmeralds.length;
        this.emeraldHintT = 8; // show the "bank it" hint briefly instead of forever
        audio.play("emerald"); this.toast(`${e.name} picked up! (${held} carried — +${held * 4}% boost regen)`, EM_COLORS[e.id], true);
        this.burst(e.pos.x, e.pos.y, e.pos.z, 50, EM_COLORS[e.id], 14);
        this.camShake = 0.4; this.score += 5000;
        this.notice("💬 Tails can hold it safely at the workshop — talk to him to bank emeralds.", "#8fe8ff");
        this.persist();
        break;
      }
      case "motobug": case "buzzer": {
        if (atk) {
          this.destroyEnt(e);
          if (!this.grounded && !homing && this.state === "normal") { this.vel.y = Math.max(this.vel.y, 16); this.jumpCount = 1; }
        } else if (this.save.social.faction !== "eggman") {
          this.hurt(e.pos);
        }
        break;
      }
      case "npc": {
        // Эггман и МЕТАЛ атакуемы сразу, без диалога (обзор).
        if ((e.npcId === "eggman" || (e.npcId === "metal" && !this.save.social.metalReprogrammed)) && atk && !e.dueling) {
          const socE = this.save.social;
          if (socE.inTransitEmerald !== null && socE.courierUnitId === null) {
            // RESTORE (обзор): первый удар выбивает клетку из захвата — она падает
            // на землю; второй удар уже начинает драку с Эггманом.
            const emK = socE.inTransitEmerald;
            socE.inTransitEmerald = null; socE.eggmanCarrying = false;
            socE.cagedEmeralds.push({ em: emK, x: e.pos.x + 2.2, z: e.pos.z + 2.2 });
            this.burst(e.pos.x, e.pos.y + 1, e.pos.z, 26, EM_COLORS[emK % 7], 12);
            audio.play("hit"); this.camShake = 0.35;
            e.bark = "MY CARGO! You'll pay for that, hedgehog!"; e.barkT = 8;
            this.notice(`💥 Knocked the cage loose — emerald #${emK + 1} is grounded again!`, "#7dffb0");
            if (!this.grounded && !homing && this.state === "normal") { this.vel.set(-this.facing.x * 8, 19, -this.facing.z * 8); this.jumpCount = 1; }
            e.cd = 0.6;
            this.persist();
            break;
          }
          this.startNpcDuel(e);
          this.hitNpc(e, this.super ? 2 : 1);
          if (!this.grounded && !homing && this.state === "normal") { this.vel.set(-this.facing.x * 8, 19, -this.facing.z * 8); this.jumpCount = 1; }
          break;
        }
        if (e.dueling) {
          if (atk) {
            this.hitNpc(e, this.super ? 2 : 1);
            if (!this.grounded && !homing && this.state === "normal") { this.vel.set(-this.facing.x * 8, 19, -this.facing.z * 8); this.jumpCount = 1; }
          } else {
            this.hurt(e.pos);
          }
        }
        break;
      }
      case "orb": {
        if (homing || (atk && !this.grounded)) this.hitGuardian(e);
        break;
      }
      default: break;
    }
  }

  private refreshCages() {
    for (const e of this.ents) if (e.kind === "emerald" && e.cage) e.cage.visible = e.alive && !this.emeraldSealOpen(e.id);
  }

  private destroyEnt(e: Ent) {
    e.alive = false; e.obj.visible = false;
    if (e.kind === "rock") {
      e.timer = 60;
      audio.play("hit");
      this.burst(e.pos.x, e.pos.y, e.pos.z, 24, "#b0876a", 14);
      this.spawnSpill(e.pos, 5, false);
      this.score += 50;
      // Rocks hide gems & flowers (fixed by rock id — same rock, same loot, every session)
      if (e.id % 4 === 0) { this.giveItem("gem", 1); this.toast("💎 A Shiny Gem was inside the rock!", "#3ff0ff"); }
      else if (e.id % 4 === 2) { this.giveItem("flower", 1); this.toast("🌸 A Wild Flower grew under the rock.", "#ff9ad0"); }
      return;
    }
    e.timer = 60;
    audio.play("hit");
    this.burst(e.pos.x, e.pos.y + 0.5, e.pos.z, 26, "#ff8040", 14);
    this.burst(e.pos.x, e.pos.y + 0.5, e.pos.z, 10, "#555", 8);
    this.score += 100 * Math.max(1, this.chain);
    this.boost = Math.min(100, this.boost + 12);
    this.save.stats.badniks++;
    // Economy: every 3rd badnik drops a Badnik Core; every 5th drops a Spare Part (deterministic).
    if (this.save.stats.badniks % 3 === 0) { this.giveItem("badnikcore", 1); this.toast("🔴 Badnik Core salvaged", "#ff8080"); }
    if (this.save.stats.badniks % 5 === 0) { this.giveItem("parts", 1); this.toast("⚙️ Spare Part salvaged", "#cfe6ff"); }
    this.camShake = Math.max(this.camShake, 0.15);
    this.spawnFlicky(e.pos);
    if (this.challenge?.type === "blitz") {
      const c = this.challenge;
      if (Math.hypot(e.pos.x - c.center![0], e.pos.z - c.center![1]) < c.radius! + 30) { c.kills++; audio.play("gate"); }
    }
  }

  private spawnFlicky(p: THREE.Vector3) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), M.mat(["#3fa8ff", "#ff9a3a", "#8cff4d", "#ff5fa2"][this.flickies.length % 4]));
    b.add(body);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.25, 4), M.mat("#ffd23a"));
    beak.rotation.x = Math.PI / 2; beak.position.z = 0.35; b.add(beak);
    b.position.copy(p);
    this.scene.add(b);
    const a = this.frame * 0.7;
    this.flickies.push({ obj: b, t: 0, vel: new THREE.Vector3(Math.cos(a) * 3, 6, Math.sin(a) * 3) });
    if (this.flickies.length > 16) { const f = this.flickies.shift()!; this.scene.remove(f.obj); }
  }

  hurt(from: THREE.Vector3) {
    if (this.invuln > 0 || this.invinc > 0 || this.super || this.state === "dead") return;
    if (this.shield) { this.shield = false; audio.play("hurt"); this.invuln = 1.5; this.knock(from); return; }
    if (this.rings > 0) {
      const n = Math.min(this.rings, 24);
      this.spawnSpill(this.p.clone().setY(this.p.y + 1), n, true);
      this.rings = 0;
      audio.play("hurt");
      this.invuln = 2;
      this.knock(from);
      this.camShake = 0.4;
    } else {
      audio.play("hurt");
      this.toast("Ouch! Back to checkpoint", "#ff8080");
      this.state = "dead"; this.deadT = 1.0; this.rig.root.visible = false;
      this.burst(this.p.x, this.p.y + 1, this.p.z, 30, "#3d6bff", 12);
    }
  }
  private knock(from: THREE.Vector3) {
    const d = this.tmpV.set(this.p.x - from.x, 0, this.p.z - from.z).normalize();
    this.state = "normal"; this.rail = null;
    this.vel.set(d.x * 14, 13, d.z * 14);
    this.grounded = false; this.controlLock = 0.6; this.boosting = false; this.rolling = false; this.ball = false; this.jumpCount = 3;
  }

  private interact() {
    if (this.dialog) {
      this.dialog = null;
      audio.play("select");
      return;
    }
    if (this.homeCooldown <= 0) {
      const plane = this.structs.find((st) => st.s.kind === "tornado" &&
        Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < 9 && Math.abs(st.s.y - this.p.y) < 7);
      if (plane) { this.boardTornado(); return; }
      const house = this.structs.find((st) => st.s.kind === "house" &&
        Math.abs(st.s.x - this.p.x) < 3.7 && Math.abs(st.s.z + STRUCTURES.house.d / 2 - this.p.z) < 5);
      if (house) {
        if (this.homeVisit === house.s.id) {
          this.p.set(house.s.x, house.s.y + 0.7, house.s.z + STRUCTURES.house.d / 2 + 3);
          this.homeVisit = null;
          this.toast(`Left ${NPC_META[house.s.owner as NPCId]?.name ?? "the resident"}'s home.`, "#cfe6ff");
        } else {
          this.p.set(house.s.x, house.s.y + 0.7, house.s.z + 0.5);
          this.homeVisit = house.s.id;
          this.toast(`Entered ${NPC_META[house.s.owner as NPCId]?.name ?? "someone"}'s home. Talk, rest or use the stash.`, "#7dffb0");
          const owner = this.ents.find((e) => e.npcId === house.s.owner);
          if (owner) {
            // Owner present → a real conversation. Owner away → interact with the HOUSE
            // itself (call them home, rest, stash) instead of a ghostly remote chat.
            if (owner.pos.distanceTo(this.p) < 16) this.openDialog(owner, `Come in! Make yourself at home. The bed and stash are yours to use.`);
            else this.openBuildingDialog(house, owner, `🏠 ${NPC_META[house.s.owner as NPCId]?.name}'s home — nobody's here right now.`);
          }
        }
        this.vel.set(0, 0, 0);
        this.homeCooldown = 0.8;
        return;
      }
      // Tails' hangar is walkable too: step inside the workshop to talk/shop/bank.
      const hangar = this.structs.find((st) => st.s.kind === "workshop" &&
        Math.abs(st.s.x - this.p.x) < 5 && Math.abs(st.s.z + STRUCTURES.workshop.d / 2 - this.p.z) < 6);
      if (hangar) {
        if (this.homeVisit === hangar.s.id) {
          this.p.set(hangar.s.x, hangar.s.y + 0.7, hangar.s.z + STRUCTURES.workshop.d / 2 + 3);
          this.homeVisit = null;
          this.toast("Stepped back out onto the runway apron.", "#cfe6ff");
        } else {
          this.p.set(hangar.s.x, hangar.s.y + 0.7, hangar.s.z - 1);
          this.homeVisit = hangar.s.id;
          this.toast("🔧 Inside Tails' workshop — workbench, blueprint board, couch.", "#8fe8ff");
          const tails = this.ents.find((e) => e.npcId === "tails");
          // Owner request: the workshop menu is about the BUILDING (bank/hide emeralds,
          // call Tails, tinker), not a copy of Tails' whole conversation.
          if (tails) this.openBuildingDialog(hangar, tails, "🔧 Tails' Workshop — half-built gadgets hum on every shelf.");
        }
        this.vel.set(0, 0, 0);
        this.homeCooldown = 0.8;
        return;
      }
      // Eggman's installations can be messed with from outside.
      const eggSt = this.structs.find((st) => st.s.owner === "eggman" &&
        ["base", "factory", "mine", "turret"].includes(st.s.kind) &&
        Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < (STRUCTURES[st.s.kind as keyof typeof STRUCTURES].w / 2 + 6));
      if (eggSt) {
        const egg = this.ents.find((e) => e.npcId === "eggman");
        // RESTORE v17 (Г12): if Eggman HIMSELF is standing right here, talk to the
        // man, not his door — the building menu only opens when he's away/KO'd.
        if (egg && egg.pos.distanceTo(this.p) < 7.5 && (egg.koTimer ?? 0) <= 0) {
          /* fall through to the normal NPC interaction below */
        } else if (egg) {
          this.openBuildingDialog(eggSt, egg, `🥚 ${STRUCTURES[eggSt.s.kind as keyof typeof STRUCTURES].name} — alarms hum behind the plating.`);
          this.homeCooldown = 0.8;
          return;
        }
      }
      const currentHome = this.structs.find((st) => st.s.id === this.homeVisit);
      if (currentHome && Math.hypot(currentHome.s.x - this.p.x, currentHome.s.z - this.p.z) < 9) {
        const owner = this.ents.find((e) => e.npcId === currentHome.s.owner);
        if (owner) { this.openDialog(owner, `Welcome back. Need the bed, the stash, or just someone to talk to?`); return; }
      }
    }
    // RESTORE v17 (вердикт владельца, сессия 23): НИКАКОГО меню у пьедестала.
    // Зона СДАЧИ — весь пьедестал: [E] ставит все карманные камни. Зона ЗАБОРА —
    // конкретный столбик: подойди к тому камню, который хочешь взять (<2.6u).
    if (Math.hypot(L.shrine[0] - this.p.x, L.shrine[2] - this.p.z) < 12) {
      const soc = this.save.social;
      const pillar = soc.bankEmeralds.find((em) => this.shrineEms[em] &&
        Math.hypot(this.shrineEms[em].position.x - this.p.x, this.shrineEms[em].position.z - this.p.z) < 2.6);
      if (pillar !== undefined) {
        soc.bankEmeralds = soc.bankEmeralds.filter((x) => x !== pillar);
        if (!soc.carriedEmeralds.includes(pillar)) soc.carriedEmeralds.push(pillar);
        soc.emeraldSightings = soc.emeraldSightings.filter((x) => x.emerald !== pillar);
        if (this.shrineEms[pillar]) this.shrineEms[pillar].visible = this.save.emeralds[pillar];
        this.burst(this.shrineEms[pillar].position.x, this.shrineEms[pillar].position.y, this.shrineEms[pillar].position.z, 18, EM_COLORS[pillar % 7], 9);
        audio.play("emerald");
        this.toast(`💠 Took the ${L.emeralds.find((x) => x.id === pillar)?.name ?? "emerald"} off its pillar (+4%/s boost regen).`, "#ffd23a");
        this.persist();
        return;
      }
      if (soc.carriedEmeralds.length) {
        const n = soc.carriedEmeralds.length;
        for (const em of soc.carriedEmeralds) if (this.shrineEms[em]) this.shrineEms[em].visible = true;
        soc.bankEmeralds.push(...soc.carriedEmeralds);
        soc.carriedEmeralds = [];
        this.burst(L.shrine[0], L.shrine[1] + 4, L.shrine[2], 34, "#8fe8ff", 12);
        audio.play("emerald");
        this.toast(`🏛️ ${n} emerald(s) set on the shrine${soc.structures.some((x) => x.kind === "workshop" && x.owner === "tails" && x.built) ? " — shielded by Tails' workshop." : " — WARNING: no workshop shield!"}`, "#8fe8ff", true);
        this.persist();
        return;
      }
    }
    // Check Master Emerald Altar heist first!
    if (this.save.social.masterEmerald === "altar") {
      const altarPos = this.tmpV.set(...L.masterAltar);
      if (altarPos.distanceTo(this.p) < 8.5) {
        this.tryStealMasterEmerald();
        return;
      }
    }
    let best: Ent | null = null, bd = 7.5;
    for (const e of this.ents) {
      if (!(e.kind === "npc" || e.kind === "trial" || e.kind === "blitz")) continue;
      if (e.kind === "npc" && e.dueling) continue;
      const d = e.pos.distanceTo(this.p);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) { this.tryLightSpeedDash(); return; }
    if (best.kind === "npc") { this.openDialog(best); }
    else if (best.kind === "trial") this.startTrial(best.name!);
    else if (best.kind === "blitz") this.startBlitz(best.name!);
  }

  // ----- Light Speed Dash (EXPANSION) -----
  lsdTarget = -1;
  private nearestRing(from: THREE.Vector3, maxD: number) {
    let best = -1, bd = maxD * maxD;
    for (let i = 0; i < this.ringPos.length; i++) {
      if (!this.ringAlive[i]) continue;
      const d = this.ringPos[i].distanceToSquared(from);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  private tryLightSpeedDash() {
    if (this.state !== "normal") return;
    const c = this.tmpV.copy(this.p); c.y += 1;
    const t = this.nearestRing(c, 9);
    if (t < 0) return;
    this.lsdTarget = t;
    this.state = "lsd" as typeof this.state;
    this.ball = false; this.rolling = false; this.stomping = false;
    audio.play("dashring");
    this.toast("Light Speed Dash!", "#8fe8ff");
  }
  private lsdStep(h: number) {
    const tp = this.ringPos[this.lsdTarget];
    if (!tp) { this.state = "normal"; return; }
    const c = this.tmpV.copy(this.p); c.y += 1;
    const dir = this.tmpV2.copy(tp).sub(c);
    const d = dir.length();
    dir.normalize();
    const step = 95 * h;
    this.vel.copy(dir).multiplyScalar(95);
    if (Math.hypot(dir.x, dir.z) > 0.15) this.facing.set(dir.x, 0, dir.z).normalize();
    if (d <= step + 0.3 || !this.ringAlive[this.lsdTarget]) {
      this.p.copy(tp); this.p.y -= 1;
      if (this.ringAlive[this.lsdTarget]) { this.ringAlive[this.lsdTarget] = false; this.ringTimer[this.lsdTarget] = 100; this.addRings(1); audio.play("ring"); }
      const next = this.nearestRing(tp, 16);
      if (next < 0) {
        this.state = "normal"; this.grounded = false; this.jumpCount = 1;
        this.vel.copy(dir).multiplyScalar(45); this.vel.y = Math.max(this.vel.y, 4);
        return;
      }
      this.lsdTarget = next;
    } else this.p.addScaledVector(dir, step);
    if (this.frame % 1 === 0) this.burst(this.p.x, this.p.y + 1, this.p.z, 1, "#aef4ff", 2, 0);
  }

  // ================= SOCIAL, DIALOGUE TREE, ACTIONS, DUELS & HEISTS =================
  private dlgLevel: Act[] = [];
  private dlgPage = 0;
  private dlgDepth = 0;
  private dlgStack: { level: Act[]; page: number }[] = [];
  dialogTab: "talk" | "ops" | "eggman" = "talk";

  setDialogTab(tab: string) {
    if (!this.dialog || !["talk", "ops", "eggman"].includes(tab)) return;
    if (this.buildingMenu) return; // building menus have no conversation tabs
    if (tab === "eggman" && this.dialog.npc.npcId !== "eggman") return;
    this.dialogTab = tab as "talk" | "ops" | "eggman";
    this.dlgPath = [];
    this.dlgPage = 0;
    this.dlgDepth = 0;
    this.dlgStack = [];
    this.dlgLevel = this.rootLevel(this.dialog.npc.npcId!);
    this.renderDialog(this.dialog.npc, tab === "talk" ? "What do you want to talk about?" : tab === "ops" ? "Choose an operation. This will affect real people and places." : "Welcome to Egg Empire Command. State your order.");
    audio.play("select");
  }

  private markSeen(key: string) {
    const seen = this.save.social.seen;
    if (!seen.includes(key)) {
      seen.push(key);
      this.save.social.seenLines = seen.length;
      if (seen.length % 25 === 0) this.toast(`📖 ${seen.length} unique lines discovered!`, "#c8a0ff");
    }
  }
  // ---- Requirement evaluation ----
  // Returns null when satisfied, otherwise a {reason, soft} — soft = item/ring shortage (show 🔒),
  // hard = relationship / world-state mismatch (hide entirely so the menu stays clean).
  evalReq(spec: string | undefined, id: NPCId): { reason: string; soft: boolean } | null {
    if (!spec) return null;
    const soc = this.save.social;
    for (const raw of spec.split("|")) {
      const t = raw.trim();
      if (!t) continue;
      if (t.startsWith("item:")) {
        const [, iid, n] = t.split(":");
        const need = parseInt(n ?? "1", 10) || 1;
        if (iid === "rings") { if (this.rings < need) return { reason: `needs ${need} rings (you have ${this.rings})`, soft: true }; continue; }
        if (iid === "master") { if (soc.masterEmerald !== "sonic") return { reason: "needs the Master Emerald", soft: true }; continue; }
        const have = this.itemCount(iid as ItemId);
        if (have < need) return { reason: `needs ${need}× ${ITEMS[iid as ItemId]?.name ?? iid} (have ${have})`, soft: true };
      } else if (t.startsWith("rel:")) {
        if (soc.rel[id].affinity < parseInt(t.slice(4), 10)) return { reason: `${NPC_META[id].name} doesn't trust you enough`, soft: false };
      } else if (t.startsWith("relmax:")) {
        if (soc.rel[id].affinity > parseInt(t.slice(7), 10)) return { reason: "you're too close for that", soft: false };
      } else if (t.startsWith("rep:")) {
        if (soc.reputation < parseInt(t.slice(4), 10)) return { reason: "your reputation is too low", soft: false };
      } else if (t.startsWith("repmax:")) {
        if (soc.reputation > parseInt(t.slice(7), 10)) return { reason: "you're too much of a hero for this", soft: false };
      } else if (t === "emerald") {
        // RESTORE v17 (deep audit v4→v5): ownership moved to carried/banked in v11,
        // but this requirement still read the legacy array — locking options while
        // Sonic carried a pocketful of emeralds.
        const soc5 = this.save.social;
        const owned = soc5.carriedEmeralds.length + (soc5.bankEmeralds?.length ?? 0) + this.save.emeralds.filter(Boolean).length;
        if (owned === 0) return { reason: "needs a Chaos Emerald", soft: true };
      }
      else if (t.startsWith("stash:")) {
        const [, item, amount] = t.split(":");
        const stash = soc.homeStashes[String(this.homeVisit)] ?? {};
        if ((stash[item] ?? 0) < Number(amount ?? 1)) return { reason: `the chest has no ${item}`, soft: true };
      }
      else if (t === "master") { if (soc.masterEmerald !== "sonic") return { reason: "needs the Master Emerald", soft: true }; }
      else if (t.startsWith("nost:")) {
        const [, kind, owner] = t.split(":");
        if (owner === "any") { if (soc.structures.some((s) => s.kind === kind)) return { reason: `a ${kind} already exists`, soft: false }; }
        else if (/\d$/.test(owner)) { const lim = parseInt(owner.slice(-1), 10); if (soc.structures.filter((s) => s.kind === kind).length >= lim) return { reason: `no room for more ${kind}s`, soft: false }; }
        else if (soc.structures.some((s) => s.kind === kind && s.owner === owner)) return { reason: "they already have one", soft: false };
      } else if (t.startsWith("struct:")) { if (!soc.structures.some((s) => s.kind === t.slice(7) && s.built)) return { reason: `no ${t.slice(7)} standing`, soft: false }; }
      else if (t.startsWith("building:")) {
        if (!soc.structures.some((s) => s.id === Number(t.slice(9)) && s.built)) return { reason: "that building is gone", soft: false };
      }
      else if (t.startsWith("eggstock:")) {
        const need = Number(t.slice(9)) || 1;
        if (soc.eggmanParts < need) return { reason: `Eggman only has ${soc.eggmanParts} parts stockpiled`, soft: true };
      }
      else if (t.startsWith("eggcore:")) {
        const need = Number(t.slice(8)) || 1;
        if (soc.eggmanCores < need) return { reason: `Eggman only has ${soc.eggmanCores} Badnik Cores`, soft: true };
      }
      else if (t.startsWith("eggdrive:")) {
        const need = Number(t.slice(9)) || 1;
        if (soc.eggmanDrives < need) return { reason: `Eggman only has ${soc.eggmanDrives} Chaos Drives`, soft: true };
      }
      else if (t.startsWith("tornado:")) { if (soc.tornadoLevel !== parseInt(t.slice(8), 10)) return { reason: "wrong Tornado level", soft: false }; }
      else if (t.startsWith("faction:")) { if (soc.faction !== t.slice(8)) return { reason: "wrong allegiance", soft: false }; }
      else if (t.startsWith("war:")) { if (soc.warState !== t.slice(4)) return { reason: "not while things are like this", soft: false }; }
    }
    return null;
  }
  // Recursive: hides hard-gated, keeps soft-gated (rendered locked), applies to nested kids too.
  private filterGated(list: Act[], id: NPCId): Act[] {
    const out: Act[] = [];
    for (const a of list) {
      const freeReward = /(?:^|\s)(?:i\+[a-z]+:[0-9]+|r\+[0-9]+)(?:\s|$)/.test(a[2] ?? "") &&
        !/(?:^|\s)(?:i-|r-|d-1|PERSUADE:|FULFIL|BUILD:|TORNADO)(?:\S*)/.test(a[2] ?? "");
      if (freeReward && !a[4] && !a[0].includes("😏") && this.save.social.rel[id].affinity < 15) continue;
      const r = this.evalReq(a[4], id);
      if (r && !r.soft) continue;
      const kids = a[3]?.length ? this.filterGated(a[3], id) : a[3];
      // A category whose children all vanished is pointless — drop it.
      if (a[3]?.length && (!kids || kids.length === 0)) continue;
      out.push([a[0], a[1], a[2], kids, a[4]]);
    }
    return out;
  }
  probeReq(spec: string, id: NPCId): boolean { return this.evalReq(spec, id) === null; }

  private rootLevel(id: NPCId): Act[] {
    const soc = this.save.social;
    const rel = soc.rel[id];
    const aff = rel.affinity;

    // ---- STORY ACTIONS (handwritten signature super actions from earlier packs) ----
    const legacy = buildChoices(id, soc, this.rings)
      .filter((c) => !["topic", "flirt", "roast", "close"].includes(c.act))
      .map((c) => [c.label, "", `@${c.act}`] as Act);

    // ---- QUESTS ----
    const q = QUESTS.find((x) => x.giver === id);
    const quests: Act[] = [];
    if (q && !soc.questsDone.includes(q.id)) {
      if (soc.quest?.id === q.id) {
        quests.push([`📜 [QUEST] "${q.title}"`, `Step ${soc.quest.step + 1}: ${q.steps[soc.quest.step]?.desc ?? "Report back!"}`, "", [
          ["Check the objective again", `Still: ${q.steps[soc.quest.step]?.desc}`, "a+1"],
          ["Abandon the quest", "Really? ...Alright. Come back when you're ready.", "@quest_abandon"],
        ]]);
      } else if (!soc.quest) {
        quests.push([`📜 [QUEST] "${q.title}"`, q.intro, "", [
          ["Accept the quest!", `Great! First: ${q.steps[0].desc}.`, "@quest_accept"],
          ["Not right now", "No rush. The offer stands.", "a-1"],
        ]]);
      }
    }

    // ---- SUPER ACTIONS (build / raid / war / time / theft) ----
    const allSup = this.filterGated(superTree(id, aff, {
      tornado: soc.tornadoLevel,
      structures: soc.structures,
      war: soc.warState,
      faction: soc.faction,
      emeralds: this.save.emeralds.filter(Boolean).length,
      master: soc.masterEmerald,
      metalTurned: soc.metalReprogrammed,
      raidFlags: soc.raidFlags,
      delivery: soc.delivery?.target ?? null,
      eggmanParts: soc.eggmanParts,
      eggmanCores: soc.eggmanCores,
      eggmanDrives: soc.eggmanDrives,
      colossusReady: soc.colossusReady,
      masterEmerald: soc.masterEmerald,
      lowProfile: soc.lowProfile,
      units: soc.units,
      reputation: soc.reputation,
    }), id);

    const hasOp = (a: Act) => /DESTROY|ROB|FIX:|RALLY|SHELTER|SCORCH|INTERCEPT|JAMMINES|BOUNTY|INVESTIGATE|FORTIFY|FIREWALL|WARPUNIT|EVACUATE|SABOTAGE|FREEZEUNITS|CHAOREPAIR|TOWTANK|HACKUNIT|DRONES|RECALL/.test(a[2] ?? "") ||
      /Raid|destroy|Repair|defence|attack|intercept|sabotage|bounty|mine investigation|fortify|evacuate|fire wall|freeze|tow/i.test(a[0]);
    const isEggCommand = (a: Act) => /Egg Mine|production report|Declare WAR|Stand the army|machine strike|Call off|Build something|Upgrade an existing|Colossus/i.test(a[0]);
    if (this.dialogTab === "ops") {
      const ops = allSup.filter(hasOp);
      if (!ops.length) return [["🕊️ No operation available", "There are no structures to raid, machines to fight or buildings to repair right now.", "a+1"]];
      return ops;
    }
    if (this.dialogTab === "eggman") {
      if (id !== "eggman") return [["Egg Empire channel unavailable", "Only Dr. Eggman can authorize imperial operations.", "a+1"]];
      const command = allSup.filter(isEggCommand);
      return command.length ? command : [["Egg Empire is idle", "Build a base first. Even genius needs a headquarters.", "a+1"]];
    }
    const sup = allSup.filter((a) => !hasOp(a) && !(id === "eggman" && isEggCommand(a)));

    // ---- MINI-SNAPS (relationship, mood, debt & inventory gated) ----
    const sc = { debt: rel.debt ?? 0, mood: rel.mood ?? 0, wins: rel.wins, rings: this.rings, rep: soc.reputation };
    const snaps = this.filterGated(snapTree(id, aff, sc), id);
    const barter = this.filterGated(barterTree(id, aff), id);

    // ---- CONVERSATION (RPG dialogue) ----
    const talk: Act[] = TOPICS[id].map(([qs, a]) => [`💬 ${qs}`, a, "a+3 MOOD+0"]);
    const flirt: Act[] = (FLIRTS[id] ?? []).map(([qs, a]) => [`💖 ${qs}`, a, "a+9 MOOD+1"]);
    const roast: Act[] = (ROASTS[id] ?? []).map(([qs, a]) => [`💢 ${qs}`, a, "a-10 MOOD-1 ?F"]);
    const sig: Act = ["⭐ Story actions & schemes…", "Now we're talking. Pick one.", "", [...legacy, ...(ACTS[id] ?? [])]];
    const heart: Act = ["💖 Heart-to-heart & classics…", "Oh? Getting personal, are we?", "", [...talk, ...flirt, ...roast]];
    const news: Act = ["📰 Ask about current events…", "Plenty is happening around here. What about?", "", this.newsActs(id)];
    const furious = (rel.mood ?? 0) <= -2;
    const snapCat: Act = snaps.length
      ? ["🎁 Give & take (items, rings, favors)…", furious ? "Don't. Even. Start." : aff < -20 ? "...Why would I give YOU anything?" : (rel.debt ?? 0) > 0 ? `You still owe me ${rel.debt} rings, you know.` : "What do you need, Sonic?", "", snaps]
      : ["🎁 Give & take…", "We're not exactly at the gift stage.", "", [["Leave it be", "...Fair enough.", "a+1"]]];
    const barterCat: Act | null = barter.length && !furious
      ? ["🔁 Trade items…", "Trading? Show me what you've got.", "", barter]
      : null;
    const supCat: Act = sup.length && !furious
      ? ["🌟 Super actions…", "Big moves, big consequences. Choose.", "", sup]
      : ["🌟 Super actions…", furious ? "Not a chance while I'm this angry." : "Nothing worth doing right now.", "", [["Never mind", "Fair.", "a+1"]]];

    const root: Act[] = [];
    // Owner request: when Sonic carries Chaos Emeralds, offering one is among the FIRST
    // lines with ANY character (each character can hold/carry/trade them already).
    if (soc.carriedEmeralds.length) {
      const villain = id === "eggman" || id === "metal";
      const giveActs: Act[] = soc.carriedEmeralds.map((emId) => {
        const emName = L.emeralds.find((x) => x.id === emId)?.name ?? `Emerald #${emId + 1}`;
        const line = id === "eggman" ? "OHOHO! A donation to the Empire! You DO love me!"
          : id === "metal" ? "…RESOURCE ACCEPTED. GRATITUDE SUBROUTINE: ACTIVE."
          : id === "knuckles" ? "I guard gems for a living. This one's safe with me."
          : id === "rouge" ? "Ooh, for me? I promise to only MOSTLY keep it~"
          : "I'll guard it with my life, Sonic.";
        return [`💠 Give the ${emName}`, line, `GIVECHAOS:${emId}`] as Act;
      });
      giveActs.push(["Keep them", "Smart. They're safer with you anyway.", "a+1"]);
      root.push([`💠 Hand over a Chaos Emerald (${soc.carriedEmeralds.length} carried)…`,
        villain ? "Are you SERIOUS? Hand it over before you change your mind!" : "You'd trust me with one of those?",
        "", giveActs]);
    }
    // ==================== АРКА «ВИЛЛА ЭГГМАНА» — опции по стадиям ====================
    const varc = soc.villaArc;
    if (id === "eggman") {
      if (!varc && !soc.structures.some((x) => x.kind === "house" && x.owner === "eggman")) {
        root.push(["🏖️ Инвестировать в виллу Эггмана (6 запчастей — «надёжно, как банк»)",
          "OHOHO! Эксклюзивное предложение! Вилла у базы, вид на шахту, фундамент из ЧЕСТНОСТИ!",
          "VILLA:start", undefined, "item:parts:6"]);
      } else if (varc && varc.stage >= 3 && varc.stage < 5) {
        const strong = varc.stage >= 4;
        root.push([strong ? "⚖️ Прижать уликами: страховое мошенничество (дело Chaotix)" : "⚖️ Прижать уликами: офшор «Egg Real Estate» (дело Chaotix)",
          strong ? "К-какие улики?! Это был... контролируемый снос! ПО ФЭН-ШУЮ!" : "Бумажки? У МЕНЯ? Докажи... ох, ты ДОКАЗАЛ.",
          `PERSUADE:${strong ? 30 : 45} VILLA:confront`]);
        root.push(["🤝 «Схема рабочая. Я в деле» (войти в долю)",
          "...Ёжик. ПАРТНЁР. Я сейчас прослезлюсь от гордости за твоё падение.",
          "VILLA:joinin"]);
        root.push(["💛 Простить за «урок бизнеса»",
          "Что значит «прощаю»?! Так не... это не по сценарию!..",
          "VILLA:forgive"]);
      } else if (varc && varc.stage >= 1 && varc.stage < 3) {
        root.push(["🏖️ «Где моя вилла, Эггман?»",
          "Строится! В... экологически перспективном районе! Инвестор не должен видеть процесс — это сглаз!",
          "a+0"]);
      }
    }
    if (id === "vector" && varc && varc.stage === 2) {
      root.push(["🔍 Нанять Chaotix: найти виллу-призрак (30 колец)",
        "Офшор? Пропавшая недвижимость? Сочный скам?! СТАВКА ДВОЙНАЯ— то есть, 30 колец, по тарифу!",
        "VILLA:investigate", undefined, "item:rings:30"]);
    }
    if (id === "amy" && varc && varc.stage >= 3 && varc.stage < 3.5) {
      root.push(["🏘️ «Тут новый дом по соседству... сходите с Крим на новоселье?»",
        "ОБОЖАЮ новоселья! Печенье, цветы, знакомство с— стоп, чей это дом?",
        "VILLA:neighbors"]);
    }
    // RESTORE (обзор): просьба помочь атакованному — NPC может ОТКАЗАТЬСЯ.
    if (soc.units.length && id !== "eggman" && id !== "metal") {
      const victimId = soc.units[0].target as NPCId;
      if (victimId && victimId !== id && NPC_META[victimId]) {
        root.push([`🆘 ${NPC_META[victimId].name} is under attack — can you help them?`,
          "Hm. Let me think about that...", `HELPOUT:${victimId}`]);
      }
    }
    // RESTORE v17 (ported from v14F, deep audit): the SOCIAL way to get an emerald
    // back from its holder — ask (persuade), ask them to bank it, or buy it from
    // Rouge. Before this, the only recourse was beating them unconscious.
    const heldByThem = Object.entries(soc.npcEmeralds).filter(([, o]) => o === id).map(([k]) => Number(k));
    if (heldByThem.length && id !== "eggman" && id !== "metal") {
      const emId = heldByThem[0];
      const emName = L.emeralds.find((x) => x.id === emId)?.name ?? `Emerald #${emId + 1}`;
      const kids: Act[] = [];
      const giveLine = id === "amy" ? "For my blue hero? Always! Here, Sonic!"
        : id === "shadow" ? "...Very well. Do not disappoint me."
        : id === "knuckles" ? "Hmph. You'll guard it better than a thief would."
        : id === "rouge" ? "Sweet-talking me out of a JEWEL? ...Fine, you win~"
        : "Of course, Sonic — you'll use it better than me.";
      kids.push([`"I need the ${emName} to stop Eggman."`, giveLine, `PERSUADE:${id === "shadow" ? 45 : id === "rouge" ? 55 : 25} CHARGEM:take a+6`]);
      kids.push([`Ask ${NPC_META[id].name} to bank it at the plaza shrine`,
        id === "rouge" ? "Locking MY find in a public shrine? ...Ugh, fine. For you." : "Good idea — I'll walk it over to Tails' shrine right now!",
        `PERSUADE:${id === "rouge" ? 40 : 10} CHARGEM:bank a+4`]);
      if (id === "rouge") kids.push([`Buy it outright (150 rings)`, "Business is business, sugar. Pleasure doing trades~", "i-rings:150 CHARGEM:take a+10", undefined, "item:rings:150"]);
      kids.push(["Never mind — keep it", id === "rouge" ? "Wise. It's in good hands~" : "I'll keep it safe, promise.", "a+1"]);
      root.push([`💎 About the ${emName} you're holding…`,
        id === "rouge" ? "This beauty? Finders keepers, sugar~" : `The ${emName}? What about it?`, "", kids]);
    }
    // RESTORE v17 (Б8): banking goes through the ORIGINAL plaza shrine — no pedestal builds.
    const workshop = this.structs.find((st) => st.s.kind === "workshop" && st.s.owner === "tails");
    const atBank = id === "tails" && (Math.hypot(L.shrine[0] - this.p.x, L.shrine[2] - this.p.z) < 20 ||
      (workshop && Math.hypot(workshop.s.x - this.p.x, workshop.s.z - this.p.z) < 20));
    if (atBank && soc.carriedEmeralds.length) {
      root.push([`💠 Set ${soc.carriedEmeralds.length} emerald(s) on the plaza shrine`,
        "Set them on the old shrine — my workshop keeps the shield up, so Eggman has to level the hangar first.",
        "BANKEM !"]);
    }
    if (atBank && (soc.bankEmeralds?.length ?? 0) > 0 && soc.carriedEmeralds.length < 7) {
      root.push([`🔐 Take banked emeralds off the shrine (${soc.bankEmeralds.length} held)`,
        "They're yours whenever. Just don't lose them like you always do.", "TAKEEM !"]);
    }
    const atHome = this.structs.find((st) => st.s.id === this.homeVisit && st.s.kind === "house" && st.s.owner === id);
    if (atHome) {
      const stash = soc.homeStashes[String(atHome.s.id)] ?? {};
      const homeActions: Act[] = [
        ["🛏️ Rest in the bed", "Kick your shoes off, Sonic. The world can wait a minute.", "HOME:rest"],
        ["🍳 Cook together in the kitchen", "Fire's on. What have you got for dinner?", "", [
          ["Share a chili dog", "Now that's home cooking! Full boost for the road.", "i-chilidog:1 HOME:meal", undefined, "item:chilidog:1"],
          ["Cook the fresh fish", "Froggy would approve. Nice and crispy!", "i-fish:1 HOME:meal", undefined, "item:fish:1"],
        ]],
        ["🧰 Repair the house (2 spare parts)", "I'll grab the hammer. Hold that beam steady!", "HOME:repair", undefined, "item:parts:2"],
        ["🎉 Host a gathering (Chao cookie)", "Everyone's coming over! Better clear the table!", "i-cookie:1 HOME:party", undefined, "item:cookie:1"],
        ["🌸 Decorate the house with a flower", "That's lovely. Makes the whole place feel alive.", "i-flower:1 HOME:decorate", undefined, "item:flower:1"],
      ];
      const stashChoices: Act[] = [];
      for (const item of ["parts", "gem", "chilidog", "chaosdrive", "emeraldshard", "tool"] as ItemId[]) {
        if (this.itemCount(item) > 0) stashChoices.push([`📥 Store ${ITEMS[item].name}`, "Safe in the chest. I'll watch it for you.", `STORE:${item}:1`, undefined, `item:${item}:1`]);
        if ((stash[item] ?? 0) > 0) stashChoices.push([`📤 Take ${ITEMS[item].name} (${stash[item]} stored)`, "Right where you left it.", `WITHDRAW:${item}:1`, undefined, `stash:${item}:1`]);
      }
      stashChoices.push(["📦 Check the chest", Object.keys(stash).length ? Object.entries(stash).map(([k, n]) => `${n} ${ITEMS[k as ItemId]?.name ?? k}`).join(", ") : "It's empty. Bring something worth saving!", "a+1"]);
      homeActions.splice(1, 0, ["📦 Use the home's shared stash…", "Nothing goes missing under my roof.", "", stashChoices]);
      root.push([`🏠 ${NPC_META[id].name}'s home (live here & use it)…`, "Welcome inside. What do you want to do together?", "", homeActions]);
    }
    root.push(...quests, supCat, snapCat);
    if (barterCat) root.push(barterCat);
    // RESTORE v17: the v4 generative layer stays (owner: never cut content), but per
    // the v5/v7 super-prompt's CORE PRINCIPLE ("filler = small percentage; avoid long
    // lists of same-shape lines") it is folded into ONE root node instead of seven —
    // v7 had cut it entirely to comply; this keeps both the content AND the principle.
    const gen = genCategories(id);
    root.push(sig, news,
      ["🎲 Hang out — small talk, dares, stories & games…",
        "Got a minute to waste beautifully? Pick your poison.", "", gen],
      heart);
    return root;
  }

  // ---- Building interaction menus (owner request): [E] at a structure talks ABOUT the
  // building. Each kind gets its own actions instead of a copy of the owner's dialogue.
  buildingMenu = false;
  private buildingRef: number | null = null;

  // Экспорт сейва: публично и надёжно (минификация не ломает вызов из App).
  exportSaveNow(): string { writeSave(this.save); return JSON.stringify(this.save); }

  openBuildingDialog(st: { s: Structure }, ownerEnt: Ent, line: string) {
    this.buildingRef = st.s.id;
    this.openDialog(ownerEnt, line, undefined, this.buildingActs(st));
  }

  private buildingActs(st: { s: Structure }): Act[] {
    const soc = this.save.social;
    const s = st.s;
    const out: Act[] = [];
    const ownerId = s.owner as NPCId;
    const ownerEnt = this.ents.find((e) => e.npcId === ownerId);
    const ownerFar = !ownerEnt || ownerEnt.pos.distanceTo(this.p) > 16;
    if (s.kind === "workshop") {
      if (soc.carriedEmeralds.length) {
        out.push([`🛋️ Stash ${soc.carriedEmeralds.length} emerald(s) here (Tails sets them on the shrine)`, "Under the couch first, then onto the plaza shrine — my shield covers it while the hangar stands.", "BANKEM !"]);
      }
      if ((soc.bankEmeralds?.length ?? 0) > 0 && soc.carriedEmeralds.length < 7)
        out.push([`🔐 Take the stored emeralds (${soc.bankEmeralds.length})`, "Right where you left them.", "TAKEEM !"]);
      if (ownerFar) out.push(["📣 Call Tails over to the workshop", "On my way, Sonic! Don't touch the blue wires!", "CALLNPC:tails"]);
      out.push(["🔧 Tinker at the workbench (scrounge a spare part)", "Careful with the solder... hey, that one's still good!", "i+parts:1"]);
      out.push(["📋 Read the blueprint board", "Runway upgrades, Tornado mods, and a doodle of Eggman with a mustache twice the size.", "a+1"]);
    } else if (s.kind === "house") {
      const meta = NPC_META[ownerId];
      if (ownerFar) out.push([`📣 Call ${meta?.name ?? "the owner"} home`, "Heading home! Put the kettle on!", `CALLNPC:${ownerId}`]);
      out.push(["🛏️ Rest in the bed", "The world can wait a minute.", "HOME:rest"]);
      const stash = soc.homeStashes[String(s.id)] ?? {};
      const stashChoices: Act[] = [];
      for (const item of ["parts", "gem", "chilidog", "chaosdrive", "emeraldshard", "tool"] as ItemId[]) {
        if (this.itemCount(item) > 0) stashChoices.push([`📥 Store ${ITEMS[item].name}`, "Safe in the chest.", `STORE:${item}:1`, undefined, `item:${item}:1`]);
        if ((stash[item] ?? 0) > 0) stashChoices.push([`📤 Take ${ITEMS[item].name} (${stash[item]} stored)`, "Right where you left it.", `WITHDRAW:${item}:1`, undefined, `stash:${item}:1`]);
      }
      stashChoices.push(["📦 Check the chest", Object.keys(stash).length ? Object.entries(stash).map(([k, n]) => `${n} ${ITEMS[k as ItemId]?.name ?? k}`).join(", ") : "It's empty.", "a+1"]);
      out.push(["📦 Use the shared stash…", "Nothing goes missing under this roof.", "", stashChoices]);
      out.push(["🧰 Repair the house (2 spare parts)", "Hold that beam steady!", "HOME:repair", undefined, "item:parts:2"]);
      out.push(["🌸 Leave a flower on the table", "They'll smile when they see it.", "i-flower:1 HOME:decorate", undefined, "item:flower:1"]);
    } else {
      // Eggman installation: base / factory / mine / turret.
      const def = STRUCTURES[s.kind as keyof typeof STRUCTURES];
      out.push([`📣 Bang on the hull — demand Eggman show himself`, "WHO DARES pound on Imperial property?! ...Oh. YOU.", "CALLNPC:eggman"]);
      out.push([`🎨 Spray-paint a hedgehog on the ${def.name}`, "The badniks will scrub for HOURS.", "PRANK:eggman"]);
      out.push(["👂 Eavesdrop on the badnik chatter", "Blips, boops, and production gossip.", `SPY:${s.id}`]);
    }
    return out;
  }

  // Walk the freshly-built root down the remembered label path so lists never go stale.
  private rebuildLevel(id: NPCId) {
    const bst = this.buildingMenu && this.buildingRef !== null ? this.structs.find((x) => x.s.id === this.buildingRef) : undefined;
    let lvl = bst ? this.buildingActs(bst) : this.rootLevel(id);
    const stack: { level: Act[]; page: number }[] = [];
    for (const label of this.dlgPath) {
      const hit = lvl.find((a) => a[0] === label && a[3]?.length);
      if (!hit) break;
      stack.push({ level: lvl, page: 0 });
      lvl = hit[3]!;
    }
    this.dlgStack = stack;
    this.dlgDepth = stack.length;
    this.dlgPath = this.dlgPath.slice(0, stack.length);
    this.dlgLevel = lvl;
  }
  dlgPath: string[] = [];

  // Dynamic, world-state-aware conversation topics — characters react to what YOU did.
  private newsActs(id: NPCId): Act[] {
    const soc = this.save.social;
    const v = VOICE[id];
    const facts: [string, string][] = [];
    const me: Record<string, string> = {
      altar: "the Master Emerald rests safely on Knuckles' altar",
      sonic: "SONIC is walking around carrying the stolen Master Emerald",
      eggman: "Eggman bought the stolen Master Emerald — Knuckles is livid",
      rouge: "Rouge fenced the Master Emerald into her private stash",
      shadow: "Shadow keeps the Master Emerald charged with Chaos energy",
      shattered: "the Master Emerald lies in pieces somewhere",
    };
    facts.push(["the Master Emerald situation", me[soc.masterEmerald] ?? me.altar]);
    if (soc.rel.amy.status === "married") facts.push(["the wedding", "Sonic and Amy tied the knot on Sunset Coast — the whole zone heard the cheering"]);
    else if (soc.rel.amy.divorces > 0) facts.push(["the divorce", `Sonic and Amy split up ${soc.rel.amy.divorces} time${soc.rel.amy.divorces > 1 ? "s" : ""} — Vector handled the paperwork`]);
    if (soc.sonadowStage >= 3) facts.push(["Sonic and Shadow", "the two fastest hedgehogs alive are officially a couple now"]);
    else if (soc.sonadowStage > 0) facts.push(["Sonic and Shadow", "something is definitely brewing between those two rivals"]);
    if (soc.faction === "eggman") facts.push(["the Eggman alliance", `Sonic holds Rank ${soc.eggmanRank} in the Eggman Empire — badniks salute him now`]);
    const em = this.save.emeralds.filter(Boolean).length;
    facts.push(["the Chaos Emerald hunt", em >= 7 ? "all seven Chaos Emeralds have been gathered at the shrine" : `${em} of seven Chaos Emeralds have been found so far`]);
    const ch = this.save.chao.filter(Boolean).length;
    facts.push(["the Chao rescues", ch >= 12 ? "every lost Chao has been rescued — the garden is full of song" : `${ch} of twelve lost Chao have found their way home`]);
    if (this.save.guardian) facts.push(["the Egg Colossus", `the arena giant has been toppled — best time ${fmtTime(this.save.guardianBest)}`]);
    if (soc.questsDone.length > 0) facts.push(["Sonic's odd jobs", `he has finished ${soc.questsDone.length} of twelve favors for folks around the zone`]);
    if (soc.metalReprogrammed) facts.push(["Metal Sonic's change", "the copy now guards the original — Tails' finest firmware patch"]);
    if (soc.worldEvents[0]) facts.push(["the latest headline", soc.worldEvents[0].replace(/!$/, "").toLowerCase()]);
    return facts.map(([nm, f], i) => [
      `Ask about ${nm}`,
      v.op[i % v.op.length].replace(/\{S\}/g, nm).replace(/\{F\}/g, f),
      "a+2 s+50",
    ]);
  }

  // Greeting layer: the opener reacts to mood, unpaid debt, reputation and your last act with them.
  private greetingFor(id: NPCId): string {
    const soc = this.save.social;
    const rel = soc.rel[id];
    const base = getGreeting(id, soc, this.super, this.rings);
    const mood = rel.mood ?? 0;
    const name = NPC_META[id].name;
    if (mood <= -2) {
      const angry: Record<string, string> = {
        knuckles: "You've got some nerve showing your face here, hedgehog.",
        amy: "Oh. It's YOU. I'm still furious, in case you wondered.",
        shadow: "Leave. I'm not in the mood for your noise.",
        eggman: "GET OUT of my outpost, you insufferable pincushion!",
        rouge: "Hmph. Come back when you've learned some manners, Blue.",
        tails: "...Sonic. I don't really want to talk right now.",
      };
      return angry[id] ?? `${name} glares at you and says nothing.`;
    }
    if ((rel.debt ?? 0) > 0) {
      const debtLine: Record<string, string> = {
        amy: `Sonic~ Before anything else: you still owe me ${rel.debt} rings.`,
        rouge: `Well, well. My favorite debtor. ${rel.debt} rings, sugar. Interest is ticking~`,
        vector: `Hey pal! Friday came and went. That's ${rel.debt} rings outstanding, Chaotix records don't lie.`,
      };
      if (debtLine[id]) return debtLine[id];
    }
    if (rel.lastAct) {
      const cb: Record<string, string> = {
        gift: `Still thinking about that gift, Sonic. ${base}`,
        loan: `Hope that loan's treating you well. ${base}`,
        threat: `...Are you here to threaten me again? ${base}`,
        build: `That thing you had built — people are talking. ${base}`,
        destroy: `I heard what you smashed. Word travels. ${base}`,
        promise: `You made me a promise. I haven't forgotten. ${base}`,
      };
      if (cb[rel.lastAct]) return cb[rel.lastAct];
    }
    if (soc.reputation <= -40 && aff(rel) > -20) return `People are calling you a villain these days, you know. ${base}`;
    if (soc.reputation >= 80 && aff(rel) > 0) return `The whole island's hero, at my doorstep. ${base}`;
    // RESTORE v17 (обзор): 20 коротких живых приветствий на персонажа, ротация.
    const pool = GREETS[id];
    if (pool?.length) {
      const idx = (soc.seen.length * 7 + rel.wins * 3 + Math.floor(this.playTime / 6)) % pool.length;
      return pool[idx];
    }
    return base;
    function aff(r: { affinity: number }) { return r.affinity; }
  }

  openDialog(npc: Ent, customLine?: string, sonicReply?: string, actsOverride?: Act[]) {
    const id = npc.npcId!;
    const soc = this.save.social;
    const rel = soc.rel[id];
    rel.talks++;
    // Mood decays one notch toward neutral per conversation.
    if ((rel.mood ?? 0) > 0) rel.mood = (rel.mood ?? 0) - 1;
    else if ((rel.mood ?? 0) < 0) rel.mood = (rel.mood ?? 0) + 1;
    // Unpaid debt slowly sours the relationship each time you show up.
    if ((rel.debt ?? 0) > 0) rel.affinity = clamp(rel.affinity - 2, -100, 100);
    this.dialogTab = "talk";
    this.dlgPath = [];
    // Building interactions pass their own compact action set instead of the full
    // character conversation (owner request: a house/workshop menu is NOT a copy of the
    // owner's dialogue — it is about THIS building).
    this.buildingMenu = !!actsOverride;
    if (!actsOverride) this.buildingRef = null;
    this.dlgLevel = actsOverride ?? this.rootLevel(id);
    this.dlgPage = 0;
    this.dlgDepth = 0;
    this.dlgStack = [];
    const line = customLine ?? this.greetingFor(id);
    this.markSeen(`${id}|greet|${line.slice(0, 20)}`);
    this.renderDialog(npc, line, sonicReply);
    if (document.pointerLockElement) document.exitPointerLock();
    audio.play("talk");
    this.persist();
  }

  // Classify an option by what it DOES, so the UI can color it by type.
  private classify(a: Act): { kind: import("./dialogDb").ChoiceKind; tag: string; color: string } {
    // RESTORE v17 (Б1): the old heuristic dated from v6 and never learned the tokens the
    // later versions added (RAID:, CONTRACT:, ORDER:, PACT:, PERSUADE:, DELIVER:, EGG*…),
    // so most mechanical options fell through to the plain blue "Effect" — colours no
    // longer matched what options actually DID. This version covers the full token
    // inventory (verified against every acts/superActs/genActs/quests pack).
    const eff = (a[2] ?? "").trim();
    const label = a[0];
    if (a[3]?.length) return { kind: "branch", tag: "Choices ▸", color: "#c8a0ff" };
    if (label.startsWith("📜")) return { kind: "quest", tag: "Quest", color: "#ffd23a" };
    const t = (re: RegExp) => re.test(eff);
    // Fights & direct aggression.
    if ((t(/(?:^|\s)F(?=\s|$)/) && !eff.includes("?F")) || t(/(?:^|\s)(?:RAID:\S*|WAR|RETAKEMASTER)(?=\s|$)/))
      return { kind: "fight", tag: "Fight!", color: "#ff5c5c" };
    // Gags & pranks (launches, punches into orbit, vandalism).
    if (t(/(?:^|\s)(?:P|L|PRANK:\S*)(?=\s|$)/)) return { kind: "gag", tag: "Gag", color: "#fff27a" };
    // Big mechanical super actions: construction, empire ops, emerald ops, faction moves.
    if (t(/(?:^|\s)(?:BUILD[A-Z]*:?\S*|DESTROY:?\S*|ROB|TRUCE|REVERT|STEALMETAL|UNMETAL|TORNADO\S*|FLY\S*|BOMB|GIVEGEM:\S*|PROMISE:?\S*|FULFIL\S*|BANKEM|TAKEEM|EVACUATE|FESTIVAL|FIREWALL|FORESEE|FORTIFY|FREEZEUNITS|HACKUNIT|HEISTPARTS|INTERCEPT|INVESTIGATE|JAMMINES|PLEAD|RALLY|RECALL|SABOTAGE|SALVAGE|SCORCH|SHELTER|TOWTANK|WARPUNIT|DRONES|CHAOREPAIR|CANCELDELIVERY|BOUNTY|EGG[A-Z]+\S*|ORDER:\S*|PATROL:\S*|PACT:\S*|CONTRACT:\S*|EGGJOB:\S*|CONTEST:\S*|DELIVER:\S*|CALLNPC:\S*|CHARGEM:\S*|ROUGEBREAK|SILVERSEAL|VILLA:\S*|SPY:\S*|PERSUADE:\S*|G|T|W|M|D|S|H|E|X|R|C)(?=\s|$)/))
      return { kind: "super", tag: "Super action", color: "#ff9a3a" };
    if (eff.includes("@")) return { kind: "story", tag: "Story", color: "#ff9ad0" };
    // Paying / handing something over (items, rings, debt, emeralds).
    if (t(/(?:^|\s)(?:i-[a-z]+:\d+|r-\d+|DEBT:\S*|BUYPARTS:\S*|GIVECHAOS:\d+)(?=\s|$)/) && !t(/i\+/))
      return { kind: "take", tag: "Give / pay", color: "#ffb347" };
    // Receiving something.
    if (t(/(?:^|\s)(?:i\+[a-z]+:\d+|r\+\d+|sh|sp|iv|b|h)(?=\s|$)/))
      return { kind: "give", tag: "Receive", color: "#7dffb0" };
    // Home & stash life.
    if (t(/(?:^|\s)(?:HOME:\S*|STORE:\S*|WITHDRAW:\S*)(?=\s|$)/))
      return { kind: "talk", tag: "Home", color: "#a8ffd8" };
    if (eff.trim()) return { kind: "talk", tag: "Effect", color: "#8fe8ff" };
    return { kind: "talk", tag: "Talk", color: "#bfe6ff" };
  }

  private rewardWait(id: NPCId, a: Act): number {
    const effects = a[2] ?? "";
    if (!/(?:^|\s)(?:i\+[a-z]+:[0-9]+|r\+[0-9]+)(?:\s|$)/.test(effects)) return 0;
    if (/(?:^|\s)(?:i-|r-|d-1|FULFIL|BUILD:|TORNADO|ROB|DESTROY|PERSUADE:)/.test(effects)) return 0;
    const last = this.save.social.rewardTimes[`${id}|${a[0]}`];
    return last === undefined ? 0 : Math.max(0, 90 - (this.save.stats.playTime - last));
  }

  private renderDialog(npc: Ent, speakerLine: string, sonicReply?: string) {
    const id = npc.npcId!;
    const soc = this.save.social;
    const rel = soc.rel[id];
    const meta = NPC_META[id];
    rel.affinity = clamp(rel.affinity, -100, 100);
    const PER = 7;
    const lvl = this.dlgLevel;
    const pages = Math.max(1, Math.ceil(lvl.length / PER));
    this.dlgPage = ((this.dlgPage % pages) + pages) % pages;
    const start = this.dlgPage * PER;
    const slice = lvl.slice(start, start + PER);
    const choices: DialogChoice[] = slice.map((a, i) => {
      const seen = soc.seen.includes(`${id}|${a[0]}`);
      const c = this.classify(a);
      const gate = this.evalReq(a[4], id);
      const wait = this.rewardWait(id, a);
      const locked = gate?.reason ?? (wait > 0 ? `${Math.ceil(wait)}s before they can spare more` : undefined);
      return {
        key: String(i + 1),
        label: `${seen ? "" : "✦ "}${a[0]}`,
        tag: locked ? "🔒 " + c.tag : c.tag,
        color: locked ? "#8a8f9c" : c.color,
        kind: locked ? "locked" : c.kind,
        locked,
        act: `#${start + i}`,
      };
    });
    if (pages > 1) choices.push({ key: "8", label: `📜 More options… (page ${this.dlgPage + 1}/${pages})`, tag: "Next", color: "#ffd23a", kind: "nav", act: "nav:next" });
    if (this.dlgDepth > 0) choices.push({ key: "0", label: "↩ Back to previous topics", tag: "Back", color: "#ffd23a", kind: "nav", act: "nav:back" });
    choices.push({ key: "9", label: "👋 See ya! [Close / E]", color: "#cccccc", kind: "nav", act: "close" });
    npc.bark = speakerLine.slice(0, 80);
    npc.barkT = 6;
    this.dialog = {
      npc,
      view: {
        npcId: id, name: meta.name, title: getDynamicTitle(id, soc),
        affinity: rel.affinity, status: rel.status, color: meta.color,
        speakerLine, sonicReply, choices,
        page: this.dlgPage + 1, pages, depth: this.dlgDepth,
        seen: soc.seen.length, total: TOTAL_LINES,
        mood: moodLabel(rel.mood), debt: rel.debt ?? 0, path: [...this.dlgPath],
        tab: this.dialogTab,
        tabs: this.buildingMenu ? [] : [
          { id: "talk", label: "💬 Talk / Stories", color: "#8fe8ff" },
          { id: "ops", label: "⚔ Raid / Rob / Destroy", color: "#ff9a3a" },
          ...(id === "eggman" ? [{ id: "eggman", label: "🥚 Egg Empire", color: "#ff5750" }] : []),
        ],
      },
    };
  }

  // ---- Data-driven effect runner: this is what makes every option DO something ----
  runEffects(tokens: string, npc: Ent) {
    const id = npc.npcId!;
    const soc = this.save.social;
    const rel = soc.rel[id];
    let big = false;
    const bumpRep = (d: number) => {
      soc.reputation = clamp(soc.reputation + d, -100, 100);
      if (Math.abs(d) >= 8) this.toast(`${d > 0 ? "🌟 Reputation +" : "😈 Reputation "}${d}`, d > 0 ? "#7dffb0" : "#ff8080");
    };
    // Check every cost before applying any reward or world change. A failed trade
    // cannot mint its output or partially consume the player's inventory.
    const costs = new Map<ItemId, number>();
    const addCost = (item: ItemId, count: number) => costs.set(item, (costs.get(item) ?? 0) + count);
    for (const token of tokens.split(/\s+/)) {
      const spend = /^i-([a-z]+):([0-9]+)$/.exec(token);
      if (spend && spend[1] in ITEMS) addCost(spend[1] as ItemId, Number(spend[2]));
      const ringSpend = /^r-([0-9]+)$/.exec(token);
      if (ringSpend) addCost("rings", Number(ringSpend[1]));
      if (token === "d-1") addCost("chilidog", 1);
    }
    for (const [item, count] of costs) {
      const available = item === "rings" ? this.rings : this.itemCount(item);
      if (available < count) {
        this.persuadeFailed = `Need ${count} ${ITEMS[item].name}; you have ${available}`;
        return;
      }
    }
    for (const tk of tokens.split(/\s+/)) {
      if (!tk) continue;
      const num = parseInt(tk.slice(2), 10) || 0;
      if (tk.startsWith("@")) { this.legacyAction(tk.slice(1)); return; }
      // ---- v6 dialogue-mechanic tokens ----
      if (tk.startsWith("PERSUADE:")) {
        // Deterministic social check: affinity + a reputation bonus vs. threshold. No dice.
        const need = parseInt(tk.slice(9), 10) || 0;
        const power = rel.affinity + Math.round(soc.reputation / 5) + (rel.mood ?? 0) * 5;
        if (power < need) {
          this.persuadeFailed = `${NPC_META[id].name} isn't convinced (${power}/${need}). Raise affinity, reputation, or their mood.`;
          rel.mood = clamp((rel.mood ?? 0) - 1, -3, 3);
          audio.play("fail");
          return;
        }
        this.toast(`🗣️ Persuaded ${NPC_META[id].name}! (${power}/${need})`, "#7dffb0");
        continue;
      }
      if (tk.startsWith("MOOD")) { const d = parseInt(tk.slice(4), 10) || 0; rel.mood = clamp((rel.mood ?? 0) + d, -3, 3); if (d < 0) rel.lastAct = "threat"; continue; }
      if (tk.startsWith("DEBT:")) {
        const v = tk.slice(5);
        if (v === "clear") { rel.debt = 0; rel.lastAct = "gift"; this.toast(`💸 Debt to ${NPC_META[id].name} cleared!`, "#7dffb0"); }
        else if (v === "half") { rel.debt = Math.max(0, (rel.debt ?? 0) - Math.ceil((rel.debt ?? 0) / 2)); }
        else { rel.debt = (rel.debt ?? 0) + (parseInt(v, 10) || 0); rel.lastAct = "loan"; this.toast(`📝 You now owe ${NPC_META[id].name} ${rel.debt} rings.`, "#ffb347"); }
        continue;
      }
      if (tk.startsWith("rep+")) { bumpRep(parseInt(tk.slice(4), 10) || 0); continue; }
      if (tk.startsWith("rep-")) { bumpRep(-(parseInt(tk.slice(4), 10) || 0)); continue; }
      if (tk.startsWith("PROMISE:")) {
        const key = "promise:" + id;
        if (!soc.raidFlags.includes(key)) soc.raidFlags.push(key);
        soc.promises.push(tk.slice(8));
        rel.lastAct = "promise";
        this.toast(`🤞 Promise made to ${NPC_META[id].name}. Keep it for a big payoff.`, "#ffd23a");
        continue;
      }
      if (tk.startsWith("STORE:") || tk.startsWith("WITHDRAW:")) {
        const [verb, item, rawCount] = tk.split(":");
        if (!(item in ITEMS) || this.homeVisit === null) continue;
        const count = Number(rawCount) || 1;
        const key = String(this.homeVisit);
        const stash = soc.homeStashes[key] ?? (soc.homeStashes[key] = {});
        if (verb === "STORE") {
          if (!this.takeItem(item as ItemId, count)) { this.persuadeFailed = `Need ${count} ${ITEMS[item as ItemId].name}`; return; }
          stash[item] = (stash[item] ?? 0) + count;
        } else {
          if ((stash[item] ?? 0) < count) { this.persuadeFailed = `The chest has no ${ITEMS[item as ItemId].name}`; return; }
          stash[item] -= count;
          if (!stash[item]) delete stash[item];
          this.giveItem(item as ItemId, count);
          const home = this.structs.find((st) => st.s.id === this.homeVisit);
          const residentId = home?.s.owner as NPCId | undefined;
          if (residentId && soc.rel[residentId]?.affinity < 0) {
            soc.rel[residentId].affinity = clamp(soc.rel[residentId].affinity - 8, -100, 100);
            const resident = this.ents.find((e) => e.npcId === residentId);
            if (resident) { resident.bark = "Hey! Stay out of my stash, Sonic!"; resident.barkT = 8; }
            this.toast(`⚠️ ${NPC_META[residentId].name} caught you taking from their chest.`, "#ff8080");
          }
        }
        this.toast(`📦 ${verb === "STORE" ? "Stored" : "Retrieved"} ${count} ${ITEMS[item as ItemId].name}`, "#cfe6ff");
        continue;
      }
      if (tk.startsWith("HOME:")) {
        const st = this.structs.find((s) => s.s.id === this.homeVisit);
        if (!st) continue;
        const activity = tk.slice(5);
        if (activity === "rest") {
          this.playTime += 180;
          this.boost = 100;
          this.shield = true;
          this.invuln = 3;
          rel.mood = clamp((rel.mood ?? 0) + 2, -3, 3);
          this.toast("🛏️ Slept in a real home. Time passed; shield and boost restored.", "#7dffb0");
        } else if (activity === "meal") {
          this.boost = 100; this.shoes = 22; this.invuln = 4;
          rel.affinity = clamp(rel.affinity + 8, -100, 100);
          rel.mood = clamp((rel.mood ?? 0) + 1, -3, 3);
          this.toast("🍳 Shared a meal at home. Speed Shoes and boost restored.", "#ffcf7a");
        } else if (activity === "repair") {
          if (!this.takeItem("parts", 2)) { this.persuadeFailed = "Need two spare parts to repair the home"; return; }
          st.s.hp = STRUCTURES.house.hp;
          this.burst(st.s.x, st.s.y + 4, st.s.z, 30, "#ffd23a", 8);
          rel.affinity = clamp(rel.affinity + 12, -100, 100);
          this.toast("🔧 House fully repaired. Its owner noticed your help.", "#7dffb0");
        } else if (activity === "party") {
          const guests = this.ents.filter((e) => e.kind === "npc" && e.npcId !== id && !e.dueling && Math.hypot(e.pos.x - st.s.x, e.pos.z - st.s.z) < 200).slice(0, 3);
          guests.forEach((e) => { e.visitTarget = new THREE.Vector3(st.s.x + 2, st.s.y + 1, st.s.z + 2); e.visitT = 50; if (e.npcId) soc.rel[e.npcId].affinity = clamp(soc.rel[e.npcId].affinity + 5, -100, 100); });
          this.burst(st.s.x, st.s.y + 6, st.s.z, 36, "#ff9ad0", 10);
          this.toast(guests.length ? `🎉 House party! ${guests.map((g) => NPC_META[g.npcId!].name).join(", ")} are coming over.` : "🎉 Just the two of you tonight. The Chao still dance!", "#ff9ad0", true);
          addWorldEvent(soc, `${NPC_META[id].name} and Sonic hosted a house party.`);
        } else if (activity === "decorate") {
          const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), M.mat("#ff78b4"));
          flower.position.set(-3 + (Math.floor(this.playTime / 20) % 4) * 2, 1.8, -STRUCTURES.house.d / 2 + 1);
          st.obj.add(flower);
          rel.affinity = clamp(rel.affinity + 7, -100, 100);
          this.toast("🌸 The flower is now visible inside the house.", "#ff9ad0");
        }
        this.persist();
        continue;
      }
      if (tk === "FULFIL") {
        soc.raidFlags = soc.raidFlags.filter((f) => f !== "promise:" + id);
        soc.promises = soc.promises.filter((p) => !p.endsWith(id) && !p.includes(id));
        rel.lastAct = "gift";
        bumpRep(10);
        audio.play("success"); this.camShake = 0.3;
        this.burst(npc.pos.x, npc.pos.y + 2, npc.pos.z, 30, "#ffd23a", 12);
        addWorldEvent(soc, `Sonic kept his promise to ${NPC_META[id].name}.`);
        continue;
      }
      // ---- v5 world-mechanic tokens ----
      if (tk.startsWith("i+")) {
        const match = /^i\+([a-z]+):([0-9]+)$/.exec(tk);
        if (!match || !(match[1] in ITEMS)) continue;
        const item = match[1] as ItemId, count = Number(match[2]);
        this.giveItem(item, count);
        this.toast(`${ITEMS[item].icon} Received ${count} ${ITEMS[item].name}`, "#ffd23a");
        continue;
      }
      if (tk.startsWith("i-")) {
        const match = /^i-([a-z]+):([0-9]+)$/.exec(tk);
        if (!match || !(match[1] in ITEMS)) continue;
        const item = match[1] as ItemId, count = Number(match[2]);
        this.takeItem(item, count);
        this.toast(`${ITEMS[item].icon} Gave ${count} ${ITEMS[item].name}`, "#cfe6ff");
        continue;
      }
      if (tk.startsWith("BUILD:")) {
        const [, kind, owner] = tk.split(":");
        const def = STRUCTURES[kind as keyof typeof STRUCTURES];
        if (!def) continue;
        // Workshop perk: any standing workshop halves the ring cost.
        const cost = soc.structures.some((s) => s.kind === "workshop") ? Math.ceil(def.cost / 2) : def.cost;
        if ((this.itemCount("parts") ?? 0) < def.parts) { this.toast(`Need ${def.parts}× Spare Parts.`, "#ff8080"); continue; }
        if (this.rings < cost) { this.toast(`Need ${cost} rings.`, "#ff8080"); continue; }
        this.takeItem("parts", def.parts);
        this.rings -= cost;
        rel.lastAct = "build";
        this.buildStructure(kind, owner === "sameme" ? npc.npcId! : owner === "zone" ? "zone" : owner);
        continue;
      }
      if (tk.startsWith("EGGJOB:")) {
        const kind = tk.slice(7);
        if (soc.buildJobs.some((j) => j.owner === "eggman")) { this.persuadeFailed = "Eggman is already travelling to another build site"; return; }
        const costs: Record<string, [number, number, number]> = {
          base: soc.structures.some((s) => s.kind === "base" && s.owner === "eggman") ? [18, 5, 0] : [0, 0, 0],
          mine: [7, 0, 0], factory: [12, 4, 1], turret: [8, 2, 0], house: [6, 0, 0],
        };
        const [parts, cores, drives] = costs[kind] ?? [0, 0, 0];
        if (soc.eggmanParts < parts || soc.eggmanCores < cores || soc.eggmanDrives < drives) {
          this.persuadeFailed = `Eggman needs ${parts} parts, ${cores} cores and ${drives} drives`; return;
        }
        // Factory dependency is strict.
        if (kind === "factory") {
          const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman");
          if (!base || (base.tier ?? 1) < 2 || !soc.structures.some((s) => s.kind === "mine" && s.owner === "eggman")) {
            this.persuadeFailed = "A Tier 2 base and at least one mine are required before a factory"; return;
          }
        }
        if (kind !== "base" && !soc.structures.some((s) => s.kind === "base" && s.owner === "eggman")) { this.persuadeFailed = "Eggman needs a base before any other construction"; return; }
        soc.eggmanParts -= parts; soc.eggmanCores -= cores; soc.eggmanDrives -= drives;
        this.queueBuildJob("eggman", kind);
        continue;
      }
      if (tk.startsWith("UPGRADE:")) {
        const st = this.structs.find((s) => s.s.id === Number(tk.slice(8)));
        if (!st) { this.persuadeFailed = "That building no longer exists"; return; }
        if (!this.upgradeStructure(st, id)) { this.persuadeFailed = "That installation is already at maximum tier"; return; }
        continue;
      }
      if (tk === "DESTROY" || tk.startsWith("DESTROY:")) {
        const t = tk.includes(":") ? this.structs.find((s) => s.s.id === Number(tk.slice(8))) : this.nearestStruct();
        if (!t) { this.toast("Nothing standing nearby.", "#ccc"); continue; }
        this.damageStructure(t, 9999, true);
        continue;
      }
      if (tk.startsWith("FIX:")) {
        const t = this.structs.find((s) => s.s.id === Number(tk.slice(4)));
        if (!t || !this.takeItem("parts", 2)) { this.persuadeFailed = "Need a standing building and two spare parts"; return; }
        const def = STRUCTURES[t.s.kind];
        t.s.hp = def.hp;
        const owner = soc.rel[t.s.owner as NPCId];
        if (owner) { owner.affinity = clamp(owner.affinity + 12, -100, 100); owner.mood = clamp((owner.mood ?? 0) + 1, -3, 3); }
        this.burst(t.s.x, t.s.y + 2, t.s.z, 26, "#ffd23a", 8);
        this.toast(`🔧 ${def.name} fully repaired. ${NPC_META[t.s.owner as NPCId]?.name ?? "The owner"} is grateful.`, "#7dffb0");
        this.persist();
        continue;
      }
      if (tk === "ROB" || tk.startsWith("ROB:")) {
        const t = tk.includes(":") ? this.structs.find((s) => s.s.id === Number(tk.slice(4))) : this.nearestStruct();
        if (!t) continue;
        // Deterministic loot: depends on the structure, never on chance.
        const def = STRUCTURES[t.s.kind as keyof typeof STRUCTURES];
        const loot = 30 + def.cost;
        this.addRings(loot);
        if (def.parts >= 4) this.giveItem("parts", 1);
        const ownerRel = this.save.social.rel[t.s.owner as NPCId];
        if (ownerRel) { ownerRel.affinity = clamp(ownerRel.affinity - 25, -100, 100); ownerRel.mood = clamp((ownerRel.mood ?? 0) - 2, -3, 3); ownerRel.lastAct = "destroy"; }
        t.s.hp = Math.max(10, t.s.hp - 40);
        this.save.social.raidFlags.unshift(`robbed the ${t.s.kind}`);
        if (this.save.social.raidFlags.length > 8) this.save.social.raidFlags.pop();
        bumpRep(def.hostile ? 4 : -12);
        this.toast(`🕵️ Robbed the ${def.name}! +${loot} rings${def.parts >= 4 ? " +1 part" : ""}. ${NPC_META[t.s.owner as NPCId]?.name ?? "Someone"} is furious.`, "#d892ff", true);
        this.burst(t.s.x, t.s.y + 3, t.s.z, 30, "#d892ff", 14);
        this.persist();
        continue;
      }
      if (tk === "WAR") {
        this.save.social.warState = "war";
        this.warBuildT = 60; // first fortification lands quickly so the declaration is felt
        this.warHadHostiles = soc.structures.some((s) => s.kind === "base" || s.kind === "turret");
        bumpRep(-20);
        addWorldEvent(this.save.social, "WAR! Eggman began building bases and turrets across the island!");
        this.toast("🚨 WAR DECLARED! Eggman is building across the island — smash his structures!", "#ff4040", true);
        audio.play("boss"); this.camShake = 0.7;
        this.persist();
        continue;
      }
      if (tk === "TRUCE") {
        this.save.social.warState = "truce";
        bumpRep(10);
        addWorldEvent(this.save.social, "A truce was brokered. The island stands down.");
        this.toast("🕊️ TRUCE! The armies stand down.", "#7dffb0", true);
        audio.play("success");
        this.score += 2000;
        this.persist();
        continue;
      }
      if (tk === "REVERT") {
        const soc2 = this.save.social;
        const deeds = soc2.raidFlags.filter((f) => f.startsWith("destroyed the") || f.startsWith("wrecked the"));
        const what = deeds[deeds.length - 1];
        if (what) { const ix = soc2.raidFlags.lastIndexOf(what); soc2.raidFlags.splice(ix, 1); }
        // Truly undo the last destruction: restore the exact structure, in place, full HP.
        const ld = soc2.lastDestroyed;
        if (ld) {
          const def = STRUCTURES[ld.kind as keyof typeof STRUCTURES];
          const s: Structure = { id: soc2.structSeq++, kind: def.kind, owner: ld.owner, x: ld.x, y: ld.y, z: ld.z, hp: def.hp, built: true, tier: 1 };
          soc2.structures.push(s);
          this.spawnStructMesh(s);
          this.burst(ld.x, ld.y + 4, ld.z, 60, "#3ff0ff", 18);
          const ownerRel = soc2.rel[ld.owner as NPCId];
          if (ownerRel) ownerRel.affinity = clamp(ownerRel.affinity + 20, -100, 100);
          soc2.lastDestroyed = null;
        }
        if (soc2.warState === "war") soc2.warState = "peace";
        this.toast(`⏪ TIME REVERTED! ${what ? `You never ${what}.` : "The timeline is clean."}`, "#3ff0ff", true);
        audio.play("super"); this.camShake = 0.5;
        this.timeSlowT = 5;
        addWorldEvent(soc2, "Silver reverted the timeline with Chaos Control.");
        this.persist();
        continue;
      }
      if (tk === "STEALMETAL") {
        const soc2 = this.save.social;
        if (!soc2.metalReprogrammed) { this.legacyAction("reprogram_metal"); return; }
        continue;
      }
      if (tk === "UNMETAL") {
        this.save.social.metalReprogrammed = false;
        this.save.social.companion = null;
        this.save.social.rel.metal.affinity = -70;
        this.save.social.rel.metal.status = "nemesis";
        addWorldEvent(this.save.social, "Metal Sonic was reverted to Eggman's service.");
        this.toast("🤖 Metal Sonic's loyalty firmware was rolled back.", "#ff8080", true);
        const m = this.ents.find((e) => e.npcId === "metal");
        if (m) { m.bark = "DIRECTIVE RESTORED. TARGET: SONIC."; m.barkT = 7; }
        this.persist();
        continue;
      }
      if (tk === "TORNADO") {
        const soc2 = this.save.social;
        if (soc2.tornadoLevel >= 3) { this.toast("The Tornado is already max level!", "#ccc"); continue; }
        if ((this.itemCount("parts") ?? 0) < 10) { this.toast("Need 10× Spare Parts.", "#ff8080"); continue; }
        if (this.rings < 100) { this.toast("Need 100 rings for the Tornado.", "#ff8080"); continue; }
        this.takeItem("parts", 10);
        this.rings -= 100;
        soc2.tornadoLevel++;
        audio.play("tower");
        const craft = this.structs.find((st) => st.s.kind === "tornado");
        if (!craft) this.buildStructure("tornado", "tails");
        else {
          craft.s.hp = STRUCTURES.tornado.hp;
          craft.obj.scale.setScalar(1 + (soc2.tornadoLevel - 1) * 0.08);
          this.burst(craft.s.x, craft.s.y + 2, craft.s.z, 45, "#ffd23a", 14);
        }
        this.toast(`✈️ TORNADO UPGRADED TO LEVEL ${soc2.tornadoLevel}!`, "#ffd23a", true);
        addWorldEvent(soc2, `Tails upgraded the Tornado to Level ${soc2.tornadoLevel}.`);
        continue;
      }
      if (tk === "FLY") {
        this.boardTornado();
        return;
      }
      if (tk === "BOMB") {
        const t = this.nearestStruct(undefined, true);
        if (!t) { this.toast("No hostile structures left standing.", "#ccc"); continue; }
        this.damageStructure(t, 9999, true);
        this.score += 2000;
        continue;
      }
      if (tk.startsWith("HELPOUT:")) {
        const victimId = tk.slice(8) as NPCId;
        const chance = clamp((rel.affinity + (rel.mood ?? 0) * 12 + (["tails", "big", "knuckles", "cream"].includes(id) ? -20 : 10) + 35) / 100, 0.1, 0.92);
        if (Math.random() > chance) {
          const pool = REFUSALS[id];
          this.renderDialog(npc, pool[(soc.seen.length + rel.wins) % pool.length], `Please — ${NPC_META[victimId].name} needs backup!`);
          return;
        }
        if (!soc.defenders.includes(id)) soc.defenders.push(id);
        npc.roamTarget = { x: this.ents.find((x) => x.npcId === victimId)?.home?.x ?? npc.pos.x, z: this.ents.find((x) => x.npcId === victimId)?.home?.z ?? npc.pos.z };
        npc.roamT = 60;
        this.notice(`🛡️ ${NPC_META[id].name} is heading out ALONE to defend ${NPC_META[victimId].name}!`, "#7dffb0");
        addWorldEvent(soc, `${NPC_META[id].name} rushed to defend ${NPC_META[victimId].name}.`);
        this.renderDialog(npc, "On it. Keep Eggman busy on your end!", "Thank you! Go, go!");
        return;
      }
      if (tk.startsWith("VILLA:")) {
        const vm = tk.slice(6);
        if (vm === "start") {
          if (!this.takeItem("parts", 6)) { this.persuadeFailed = "Нужно 6 запчастей — «стройматериалы инвестора»"; return; }
          soc.villaArc = { stage: 1, t: 0, houseId: -1, sinceSeq: soc.structSeq };
          // Эггман летит строить... по REMOTE-тактике — максимально далеко от глаз
          const old = soc.eggmanTactic;
          soc.eggmanTactic = "remote";
          this.queueBuildJob("eggman", "house");
          soc.eggmanTactic = old;
          this.notice("🏖️ Сделка заключена! Эггман обещает виллу «вот прямо тут, у базы». Он уже... улетел. Куда-то.", "#ffd23a");
          addWorldEvent(soc, "Sonic invested 6 parts into Eggman's villa project. What could go wrong.");
          this.renderDialog(npc, "OHOHO! Мудрейшая инвестиция! Вилла будет ЗДЕСЬ... в некотором смысле слова «здесь». Подпиши тут, тут и ВОТ ТУТ.", "Держи 6 запчастей. Только строй честно!");
          this.persist();
          return;
        }
        if (vm === "investigate") {
          if (soc.villaArc?.stage !== 2) { this.persuadeFailed = "Пока нечего расследовать"; return; }
          soc.villaArc.stage = 2.5; soc.villaArc.t = 0;
          this.notice("🔍 Chaotix взялись за дело — Вектор пошёл по бумажному следу.", "#7dffb0");
          this.renderDialog(npc, "Офшоры, подставные фирмы... ОБОЖАЮ такие дела! Жди — найду твою виллу до заката.", "Вот 30 колец. Найди, куда он дел мою виллу!");
          this.persist();
          return;
        }
        if (vm === "neighbors") {
          if (!soc.villaArc || soc.villaArc.stage < 3 || soc.villaArc.stage >= 4) { this.persuadeFailed = "Сначала пусть Вектор найдёт виллу"; return; }
          soc.villaArc.stage = 3.5; soc.villaArc.t = 0;
          this.notice("🏘️ Эми и Крим пошли на «новоселье» с печеньем. Эггман будет В ВОСТОРГЕ.", "#ff9ad0");
          this.renderDialog(npc, "Новоселье?! Я испеку печенье! Крим, бери цветы — идём знакомиться с соседом!", "Эми, тут новый дом по соседству... сходите с Крим, поздравьте владельца?");
          this.persist();
          return;
        }
        if (vm === "confront") {
          const strong = (soc.villaArc?.stage ?? 0) >= 4;
          this.giveItem("parts", strong ? 24 : 18);
          soc.reputation = clamp(soc.reputation + 8, -100, 100);
          rel.affinity = clamp(rel.affinity - 12, -100, 100);
          rel.mood = clamp((rel.mood ?? 0) - 1, -3, 3);
          if (soc.villaArc) soc.villaArc.stage = 5;
          this.notice(`⚖️ Эггман выплатил «добровольную компенсацию»: ${strong ? 24 : 18} запчастей!`, "#7dffb0");
          addWorldEvent(soc, strong ? "Cornered over insurance fraud, Eggman paid Sonic back fourfold." : "Eggman paid Sonic back threefold over the villa scam.");
          this.renderDialog(npc, strong ? "ХОРОШО! ХОРОШО! Вот компенсация! Но имей в виду — ЮРИДИЧЕСКИ это был перформанс!" : "Подумаешь, бумаги... Вот твои запчасти, зануда. С процентами. ДОВОЛЕН?!", "Улики на столе, Эггман. Платить будем?");
          this.persist();
          return;
        }
        if (vm === "joinin") {
          this.addRings(150);
          soc.reputation = clamp(soc.reputation - 20, -100, 100);
          rel.affinity = clamp(rel.affinity + 18, -100, 100);
          if (soc.villaArc) soc.villaArc.stage = 5;
          const base = soc.structures.find((x) => x.kind === "base" && x.owner === "eggman" && x.built);
          if (base) this.queueBuildJob("eggman", "house", null, { x: base.x + 30, z: base.z + 10 });
          this.notice("🤝 Ты вошёл в долю! «Egg Palms Resort» уже строится у базы. Совесть продана по рыночной цене.", "#ffd23a");
          addWorldEvent(soc, "Sonic became a silent partner in Eggman's real-estate empire. The island noticed.");
          this.renderDialog(npc, "ОХОХО! Добро пожаловать в «Egg Real Estate», ПАРТНЁР! Твоя доля — 150 колец. Первый урок: страховка — это ВТОРОЙ доход!", "Знаешь что... а схема-то рабочая. Я в деле.");
          this.persist();
          return;
        }
        if (vm === "forgive") {
          rel.affinity = clamp(rel.affinity + 22, -100, 100);
          rel.mood = 3;
          this.giveItem("badnikcore", 2);
          if (soc.villaArc) soc.villaArc.stage = 5;
          this.notice("💛 Эггман... растроган?! Подарил два бадник-ядра. Мир стал чуточку страннее.", "#ffd23a");
          addWorldEvent(soc, "Sonic forgave the villa scam. Eggman was visibly moved and briefly considered honesty.");
          this.renderDialog(npc, "Ты... ПРОЩАЕШЬ меня?! Кхм. В глаз попала смазка. ДЕРЖИ два ядра и НИКОМУ об этом!", "Считай это уроком бизнеса, Эггман. Забыли.");
          this.persist();
          return;
        }
        continue;
      }
      if (tk === "ROUGEBREAK") {
        // Руж вскрывает ближайшую печать (в радиусе 30).
        const target = this.ents.filter((x) => x.kind === "emerald" && x.alive && this.isSealed(x.id))
          .sort((a, b) => a.pos.distanceTo(this.p) - b.pos.distanceTo(this.p))[0];
        if (!target || target.pos.distanceTo(this.p) > 30) { this.persuadeFailed = "No sealed emerald nearby (bring her within 30u)"; return; }
        soc.brokenSeals.push(target.id);
        soc.extraSeals = soc.extraSeals.filter((x) => x !== target.id);
        this.refreshCages();
        this.burst(target.pos.x, target.pos.y, target.pos.z, 40, "#d892ff", 14);
        audio.play("emerald");
        this.notice(`🦇 Rouge cracked the seal on the ${L.emeralds.find((x) => x.id === target.id)?.name}! Anyone can grab it now.`, "#d892ff");
        addWorldEvent(soc, "Rouge cracked an emerald seal like a safe.");
        this.persist();
        continue;
      }
      if (tk === "SILVERSEAL") {
        // Сильвер ставит печать на ближайший НЕзапечатанный свободный камень (радиус 30).
        const target = this.ents.filter((x) => x.kind === "emerald" && x.alive && !this.isSealed(x.id))
          .sort((a, b) => a.pos.distanceTo(this.p) - b.pos.distanceTo(this.p))[0];
        if (!target || target.pos.distanceTo(this.p) > 30) { this.persuadeFailed = "No unsealed emerald nearby (bring him within 30u)"; return; }
        soc.extraSeals.push(target.id);
        soc.brokenSeals = soc.brokenSeals.filter((x) => x !== target.id);
        const ent = target;
        if (!ent.cage) {
          const seal = M.buildSealRing(L.emeralds.find((x) => x.id === ent.id)?.color ?? "#3ff0ff");
          const n8 = new THREE.Vector3(); const gy8 = heightAt(ent.pos.x, ent.pos.z, n8);
          seal.position.set(ent.pos.x, gy8 + 0.05, ent.pos.z);
          seal.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n8);
          this.scene.add(seal); ent.cage = seal;
        }
        this.refreshCages();
        this.burst(target.pos.x, target.pos.y, target.pos.z, 30, "#3ff0ff", 10);
        this.notice(`⏳ Silver sealed the ${L.emeralds.find((x) => x.id === target.id)?.name} in a time-lock! Eggman will need AGES to crack it.`, "#3ff0ff");
        addWorldEvent(soc, "Silver time-sealed a Chaos Emerald.");
        this.persist();
        continue;
      }
      if (tk.startsWith("CHARGEM:")) {
        // RESTORE v17 (ported from v14F): the social way to reclaim a held emerald.
        const mode = tk.slice(8);
        const entry = Object.entries(soc.npcEmeralds).find(([, o]) => o === id);
        if (!entry) { this.persuadeFailed = `${NPC_META[id].name} isn't holding a Chaos Emerald`; return; }
        const emId = Number(entry[0]);
        const emName = L.emeralds.find((x) => x.id === emId)?.name ?? `Emerald #${emId + 1}`;
        if (mode === "take") {
          delete soc.npcEmeralds[entry[0]];
          if (!soc.carriedEmeralds.includes(emId)) soc.carriedEmeralds.push(emId);
          this.burst(npc.pos.x, npc.pos.y + 2.5, npc.pos.z, 30, EM_COLORS[emId % 7], 10);
          audio.play("emerald");
          this.notice(`💠 ${NPC_META[id].name} handed you the ${emName}!`, "#7dffb0");
          addWorldEvent(soc, `${NPC_META[id].name} entrusted a Chaos Emerald to Sonic.`);
        } else {
          if (!soc.bankPledges.includes(id)) soc.bankPledges.push(id);
          npc.bark = `Taking the ${emName} to the plaza shrine right now!`;
          npc.barkT = 10;
          this.notice(`🏛️ ${NPC_META[id].name} is walking the ${emName} to the shrine.`, "#8fe8ff");
        }
        this.persist();
        continue;
      }
      if (tk.startsWith("GIVECHAOS:")) {
        // Owner request: any carried Chaos Emerald can be entrusted to ANY character.
        const emId = Number(tk.slice(10));
        const to = this.dialog?.npc?.npcId;
        const idx = soc.carriedEmeralds.indexOf(emId);
        if (idx < 0 || !to) { this.toast("You're not carrying that emerald.", "#ff8080"); continue; }
        soc.carriedEmeralds.splice(idx, 1);
        soc.npcEmeralds[String(emId)] = to;
        const emName = L.emeralds.find((x) => x.id === emId)?.name ?? "Chaos Emerald";
        soc.rel[to].affinity = clamp(soc.rel[to].affinity + (to === "eggman" || to === "metal" ? 6 : 12), -100, 100);
        this.notice(`💠 Entrusted the ${emName} to ${NPC_META[to].name}.`, "#9fd8ff");
        addWorldEvent(soc, `Sonic entrusted the ${emName} to ${NPC_META[to].name}.`);
        audio.play("emerald"); this.persist();
        continue;
      }
      if (tk.startsWith("CALLNPC:")) {
        const who = tk.slice(8) as NPCId;
        const ent = this.ents.find((e) => e.npcId === who);
        if (!ent) continue;
        ent.visitTarget = new THREE.Vector3(this.p.x + 2, this.p.y, this.p.z + 2);
        ent.visitT = 90;
        ent.bark = who === "eggman" ? "WHO DARES pound on my property?!" : "Coming, Sonic!";
        ent.barkT = 8;
        this.notice(`📣 ${NPC_META[who]?.name ?? who} is on the way.`, "#8fe8ff");
        continue;
      }
      if (tk.startsWith("PRANK:")) {
        const who = tk.slice(6) as NPCId;
        const rel2 = soc.rel[who];
        if (rel2) { rel2.affinity = clamp(rel2.affinity - 8, -100, 100); rel2.mood = Math.max(-3, (rel2.mood ?? 0) - 1); }
        this.score += 500;
        this.notice(`🎨 Vandalized! ${NPC_META[who]?.name ?? who} won't like this.`, "#ff9a6a");
        addWorldEvent(soc, `Sonic defaced ${NPC_META[who]?.name ?? who}'s property.`);
        audio.play("hit"); this.persist();
        continue;
      }
      if (tk.startsWith("SPY:")) {
        const sid = Number(tk.slice(4));
        const st2 = soc.structures.find((x) => x.id === sid);
        if (st2) this.notice(`👂 ${STRUCTURES[st2.kind as keyof typeof STRUCTURES].name}: Tier ${st2.tier ?? 1}, HP ${Math.round(st2.hp)}. Eggman stock: ${soc.eggmanParts} parts, ${soc.eggmanCores} cores.`, "#c9a06a");
        continue;
      }
      if (tk.startsWith("GIVEGEM:")) {
        const to = tk.slice(8);
        if (this.save.social.masterEmerald !== "sonic") { this.toast("You don't have the Master Emerald.", "#ff8080"); continue; }
        this.save.social.masterEmerald = to === "altar" ? "altar" : (to as typeof this.save.social.masterEmerald);
        this.carriedGemObj.visible = false;
        const knux = this.ents.find((e) => e.npcId === "knuckles");
        if (to === "altar") { this.toast("💎 Master Emerald returned to the altar!", "#27e05a", true); if (knux) { knux.bark = "My emerald! ...Thanks, hedgehog."; knux.barkT = 8; } }
        else this.toast(`💎 Master Emerald handed to ${NPC_META[to as NPCId]?.name}!`, "#18e858", true);
        addWorldEvent(this.save.social, `The Master Emerald now rests with ${to}.`);
        this.persist();
        continue;
      }
      if (tk.startsWith("BUYPARTS:")) {
        const [, rawParts, rawCost] = tk.split(":");
        const count = Number(rawParts) || 0, cost = Number(rawCost) || 0;
        if (soc.eggmanParts < count) { this.persuadeFailed = `Eggman only has ${soc.eggmanParts} parts`; return; }
        if (cost > 0 && !this.takeItem("rings", cost)) { this.persuadeFailed = `Need ${cost} rings`; return; }
        soc.eggmanParts -= count;
        this.giveItem("parts", count);
        this.notice(`⚙️ Bought ${count} Spare Parts from the Egg Mine stockpile${cost ? ` for ${cost} rings` : " as tribute"}.`, "#ffd23a");
        audio.play("ring"); this.persist();
        continue;
      }
      if (tk.startsWith("RAID:")) {
        const [, unitKind, victim] = tk.split(":");
        const def = UNITS[unitKind as keyof typeof UNITS];
        if (!def || !NPC_META[victim as NPCId]) continue;
        const cores = unitKind === "eggcarrier" ? 15 : unitKind === "eggtank" ? 4 : unitKind === "robot" ? 2 : 1;
        const drives = unitKind === "eggcarrier" ? 4 : unitKind === "eggtank" ? 1 : 0;
        if (soc.eggmanParts < def.parts || soc.eggmanCores < cores || soc.eggmanDrives < drives) {
          this.persuadeFailed = `Eggman needs ${def.parts} parts, ${cores} cores and ${drives} drives`; return;
        }
        if (unitKind === "eggcarrier" && soc.units.some((u) => u.kind === "eggcarrier")) { this.persuadeFailed = "Only one Egg Carrier can exist"; return; }
        soc.eggmanParts -= def.parts; soc.eggmanCores -= cores; soc.eggmanDrives -= drives;
        this.spawnUnit(unitKind, "eggman", victim);
        soc.rel[victim as NPCId].affinity = clamp(soc.rel[victim as NPCId].affinity - 30, -100, 100);
        soc.rel[victim as NPCId].mood = -3;
        addWorldEvent(soc, `Sonic ordered Eggman to strike ${NPC_META[victim as NPCId].name}.`);
        continue;
      }
      if (tk === "RECALL") {
        const count = soc.units.length;
        for (const u of [...soc.units]) {
          const obj = this.unitObjs.get(u.id);
          if (obj) { this.burst(u.x, u.y + 2, u.z, 18, "#8fe8ff", 10); this.scene.remove(obj); }
          this.unitObjs.delete(u.id);
        }
        soc.units = []; soc.defenders = []; soc.raidAlert = null;
        this.notice(`🛑 ${count} Egg machine(s) recalled.`, "#7dffb0");
        addWorldEvent(soc, "Sonic convinced Eggman to recall his war machines.");
        this.persist(); continue;
      }
      if (tk === "BUILDCOL") {
        if (soc.colossusReady) { this.persuadeFailed = "The Colossus is already standing"; return; }
        if (soc.eggmanParts < 25 || soc.eggmanCores < 8 || soc.eggmanDrives < 2) { this.persuadeFailed = "Eggman lacks Colossus resources"; return; }
        soc.eggmanParts -= 25; soc.eggmanCores -= 8; soc.eggmanDrives -= 2;
        this.queueBuildJob("eggman", "colossus");
        this.notice("🤖 Eggman flew to Colossus Arena with a rebuild convoy.", "#ff5a45");
        continue;
      }
      if (tk === "EGGREPAIR" || tk === "EGGREPAIRALL") {
        if (!soc.repairRobots.length && soc.eggmanParts < 3) { this.persuadeFailed = "Eggman needs 3 parts for a repair robot"; return; }
        if (!soc.repairRobots.length) soc.eggmanParts -= 3;
        const worst = soc.structures.filter((s) => s.owner === "eggman")
          .sort((a, b) => a.hp / this.structureMaxHp(a) - b.hp / this.structureMaxHp(b))[0];
        if (worst) {
          soc.repairRobots.push({ id: soc.unitSeq++, x: worst.x + 6, z: worst.z + 6, structId: worst.id });
          this.notice(`🤖 Egg repair robot dispatched to the ${STRUCTURES[worst.kind as keyof typeof STRUCTURES].name}.`, "#ff8a65");
        } else this.notice("🤖 Eggman has nothing to repair.", "#ff8a65");
        continue;
      }
      if (tk === "EGGGUARD") {
        if (soc.eggmanParts < 4 || soc.eggmanCores < 1) { this.persuadeFailed = "Eggman needs 4 parts and 1 core"; return; }
        soc.eggmanParts -= 4; soc.eggmanCores -= 1;
        if (!soc.raidFlags.includes("egg:guards")) soc.raidFlags.push("egg:guards");
        this.spawnEggGuards(true);
        this.notice("🐜 Guard badniks posted at every Egg installation. A live base keeps replacing them.", "#ff8a65");
        continue;
      }
      if (tk.startsWith("ORDER:")) {
        const mode = tk.slice(6);
        soc.orders = [];
        const idle = soc.units.slice();
        if (mode === "withdraw") {
          for (const u of idle) {
            const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman");
            if (base) soc.orders.push({ id: soc.unitSeq++, kind: "defend", unitId: u.id, x: base.x, z: base.z, target: u.target });
          }
          this.notice("🏳️ Eggman withdrew every unit to defend his bases.", "#ff8a65");
        } else if (mode !== "hunt") {
          const targets = soc.structures.filter((s) => s.owner === "eggman" &&
            (mode === "patrol" ? s.kind === "mine" : this.priority(s) <= 1));
          idle.forEach((u, i) => {
            const t = targets[i % Math.max(1, targets.length)] ?? soc.structures.find((s) => s.owner === "eggman");
            if (t) soc.orders.push({ id: soc.unitSeq++, kind: mode as "defend" | "patrol", unitId: u.id, x: t.x, z: t.z, target: u.target });
          });
          this.notice(mode === "patrol" ? "🚨 Eggman assigned patrol groups to his mines." : "🛡️ Eggman rotated his troops to defend key structures.", "#ff8a65");
        } else {
          this.notice("⚔ Eggman released every unit to attack. Defence is down!", "#ff5a45");
        }
        this.persist(); continue;
      }
      if (tk === "EGGSCOUT") {
        // Eggman must OBSERVE first: a sighting is only recorded if he or a robot
        // is actually near someone carrying/holding an emerald.
        const spotted: string[] = [];
        const recordSight = (emerald: number, x: number, z: number, who: string) => {
          if (soc.emeraldSightings.some((s) => s.emerald === emerald)) return;
          soc.emeraldSightings.push({ emerald, x, z });
          spotted.push(`${EM_COLORS[emerald % 7]} (#${emerald + 1} near ${who})`);
        };
        for (const idn of soc.carriedEmeralds) recordSight(idn, this.p.x, this.p.z, "Sonic");
        for (const [eid, owner] of Object.entries(soc.npcEmeralds)) {
          const npc = this.ents.find((e) => e.npcId === owner);
          if (npc) recordSight(Number(eid), npc.pos.x, npc.pos.z, NPC_META[owner as NPCId].name);
        }
        for (const e of this.ents) {
          if (e.kind === "emerald" && e.alive && Math.hypot(e.pos.x - this.p.x, e.pos.z - this.p.z) < 60) {
            this.notice("📡 Tails: 'Careful — Eggman's scanners can spot an emerald held out in the open.'", "#8fe8ff");
          }
        }
        this.notice(spotted.length ? `🥚 Eggman recorded sightings: ${spotted.join(", ")}` : "🥚 Eggman's scouts found nothing — no emeralds observed.", "#ff8a65");
        continue;
      }
      if (tk === "EGGHUNT") {
        const known = soc.emeraldSightings;
        if (!known.length) { this.persuadeFailed = "Eggman has no recorded emerald sightings yet"; return; }
        const target = known[0];
        const holderKey = Object.keys(soc.npcEmeralds).find((k) => Number(k) === target.emerald);
        if (holderKey !== undefined) {
          // Held by a character: Eggman must beat them to take it.
          const owner = soc.npcEmeralds[holderKey];
          const npc = this.ents.find((e) => e.npcId === owner);
          if (npc && (npc.koTimer ?? 0) > 0) this.eggmanSeizeEmerald(target.emerald, holderKey, owner);
          else if (npc && !npc.dueling) this.startNpcDuel(npc);
          this.notice("🥚 Eggman moved to seize the observed emerald — he has to fight for it.", "#ff5a45");
          continue;
        }
        if (soc.carriedEmeralds.includes(target.emerald)) {
          const egg = this.ents.find((e) => e.npcId === "eggman");
          if (egg && !egg.dueling) this.startNpcDuel(egg);
          this.notice("🥚 Eggman is coming for the emerald YOU are carrying!", "#ff5a45");
          continue;
        }
        if (soc.bankEmeralds?.includes(target.emerald)) {
          // RESTORE v17 (Б8): the shrine bank is the hardest target — Eggman attacks
          // Tails' workshop (the shield) first; with the hangar down he sends a unit
          // straight to the plaza shrine to snatch a banked gem.
          const industry = soc.structures.filter((s) => s.owner === "eggman").length * 3 + soc.units.length;
          if (industry < 12) { this.persuadeFailed = "The shrine bank is the hardest target on the island — Eggman isn't powerful enough to risk it"; return; }
          const ws = this.structs.find((st) => st.s.kind === "workshop" && st.s.owner === "tails");
          if (ws) {
            const kind = industry >= 18 ? "eggtank" : "robot";
            const def = UNITS[kind as keyof typeof UNITS];
            if (soc.eggmanParts < def.parts) { this.persuadeFailed = "He lacks the parts for a workshop assault"; return; }
            soc.eggmanParts -= def.parts;
            this.spawnUnit(kind, "eggman", "tails", { x: ws.s.x + 30, z: ws.s.z + 30 });
            const assault = soc.units[soc.units.length - 1];
            if (assault) assault.targetStruct = ws.s.id;
            this.notice(`🥚 Eggman is raiding TAILS' WORKSHOP to drop the shrine's shield! (${industry} industry power)`, "#ff4040");
            continue;
          }
          // Hangar already down: send a unit to rob the unshielded shrine.
          {
            const kind = industry >= 18 ? "eggtank" : "robot";
            const def = UNITS[kind as keyof typeof UNITS];
            const free = soc.units.find((u) => !soc.orders.some((o) => o.unitId === u.id) && !u.target);
            if (free) {
              soc.orders.push({ id: soc.unitSeq++, kind: "hunt", unitId: free.id, x: L.shrine[0], z: L.shrine[2], target: free.target });
            } else if (soc.eggmanParts >= def.parts) {
              soc.eggmanParts -= def.parts;
              this.spawnUnit(kind, "eggman", "tails");
              const thief = soc.units[soc.units.length - 1];
              if (thief) soc.orders.push({ id: soc.unitSeq++, kind: "hunt", unitId: thief.id, x: L.shrine[0], z: L.shrine[2], target: thief.target });
            } else { this.persuadeFailed = "He lacks the parts to raid the shrine"; return; }
            this.notice("🥚 The workshop shield is down — an Egg unit is moving on the plaza shrine!", "#ff4040");
            continue;
          }
        }
        // Stale/unattended sighting: he sends a courier to walk there and pick it up.
        this.eggmanWalk = { x: target.x, z: target.z, t: 90 };
        this.notice("🥚 Eggman's courier set out for the recorded emerald location.", "#ff8a65");
        continue;
      }
      if (tk === "EGGMASTER") {
        if (soc.masterEmerald !== "sonic" && soc.masterEmerald !== "altar") { this.persuadeFailed = "The Master Emerald is not available"; return; }
        if (soc.masterEmerald === "altar") {
          const knux = this.ents.find((e) => e.npcId === "knuckles");
          if (knux && (knux.koTimer ?? 0) <= 0 && soc.knucklesTrickedTimer <= 0) { this.persuadeFailed = "Knuckles is guarding the altar"; return; }
        }
        soc.masterEmerald = "eggman";
        soc.eggmanHasMaster = true;
        soc.rel.knuckles.affinity = clamp(soc.rel.knuckles.affinity - 40, -100, 100);
        soc.rel.knuckles.mood = -3;
        soc.rel.rouge.affinity = clamp(soc.rel.rouge.affinity - 20, -100, 100);
        this.masterGemObj.visible = false;
        this.carriedGemObj.visible = false;
        this.notice("🥚 THE MASTER EMERALD IS EGGMAN'S! Industry ×6 — Knuckles and Rouge are hunting him.", "#ff5a45", );
        addWorldEvent(soc, "Eggman stole the Master Emerald for a massive production boost.");
        audio.play("boss"); this.camShake = 0.8;
        continue;
      }
      if (tk === "BANKEM") {
        // RESTORE v17 (Б8): banking = the ORIGINAL plaza shrine, no structure needed.
        if (!soc.carriedEmeralds.length) { this.persuadeFailed = "You aren't carrying any emeralds"; return; }
        if (!soc.bankEmeralds) soc.bankEmeralds = [];
        const count = soc.carriedEmeralds.length;
        for (const em of soc.carriedEmeralds) if (this.shrineEms[em]) this.shrineEms[em].visible = true;
        soc.bankEmeralds.push(...soc.carriedEmeralds);
        soc.carriedEmeralds = [];
        const tailsNpc = this.ents.find((e) => e.npcId === "tails");
        if (tailsNpc) { tailsNpc.bark = `${count} emerald(s) on the shrine. My shield's holding.`; tailsNpc.barkT = 10; }
        this.burst(L.shrine[0], L.shrine[1] + 4, L.shrine[2], 30, "#8fe8ff", 12);
        audio.play("emerald");
        this.notice(`💠 ${count} emerald(s) set on the plaza shrine — shielded while Tails' workshop stands.`, "#8fe8ff");
        addWorldEvent(soc, "Sonic stored Chaos Emeralds on the plaza shrine.");
        this.persist();
        continue;
      }
      if (tk === "TAKEEM") {
        if (!soc.bankEmeralds?.length) { this.persuadeFailed = "The shrine bank is empty"; return; }
        for (const em of soc.bankEmeralds) if (this.shrineEms[em]) this.shrineEms[em].visible = this.save.emeralds[em];
        soc.carriedEmeralds.push(...soc.bankEmeralds);
        this.notice(`💠 Took ${soc.bankEmeralds.length} emerald(s) back from the shrine.`, "#8fe8ff");
        soc.bankEmeralds = [];
        continue;
      }
      if (tk === "RALLY") {
        const raid = soc.units[0];
        if (!raid) { this.persuadeFailed = "Nothing is attacking right now"; return; }
        soc.companion = id;
        if (!soc.defenders.includes(id)) soc.defenders.push(id);
        this.notice(`🛡️ ${NPC_META[id].name} rallied to defend ${NPC_META[raid.target as NPCId]?.name ?? raid.target}.`, "#7dffb0");
        addWorldEvent(soc, `${NPC_META[id].name} rallied with Sonic against Eggman's machines.`);
        continue;
      }
      if (tk === "SHELTER") {
        const raid = soc.units[0];
        const shelter = soc.structures.find((s) => s.kind === "house" && s.owner === id);
        if (!raid || !shelter) { this.persuadeFailed = "No attack to shelter from, or no house to use"; return; }
        const victim = this.ents.find((e) => e.npcId === raid.target);
        if (victim) { victim.visitTarget = new THREE.Vector3(shelter.x, shelter.y + 1, shelter.z); victim.visitT = 70; victim.bark = `Thanks for taking me in, ${NPC_META[id].name}!`; victim.barkT = 10; }
        for (const u of soc.units) if (u.target === raid.target) u.targetStruct = null;
        this.notice(`🏚️ ${NPC_META[raid.target as NPCId]?.name} is sheltering in ${NPC_META[id].name}'s home.`, "#7dffb0");
        continue;
      }
      if (tk.startsWith("CONTRACT:")) {
        const [, kind, forWhom] = tk.split(":");
        const ringCost = kind === "workshop" ? 120 : 90, partCost = kind === "workshop" ? 4 : 3;
        if (!this.takeItem("rings", ringCost) || !this.takeItem("parts", partCost)) { this.persuadeFailed = `Contract needs ${ringCost} rings and ${partCost} parts`; return; }
        this.buildStructure(kind, forWhom);
        const client = soc.rel[forWhom as NPCId];
        if (client) { client.affinity = clamp(client.affinity + 25, -100, 100); client.mood = 2; }
        continue;
      }
      if (tk === "RETAKEMASTER") {
        const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
        if (!base) { this.persuadeFailed = "Eggman has no base to storm — he is looting the gem across the island"; return; }
        if (!soc.raidFlags.includes("retake:master")) soc.raidFlags.push("retake:master");
        this.retakeT = 60;
        for (const e of this.ents) {
          if (e.kind !== "npc" || !e.npcId || e.npcId === "eggman" || e.npcId === "metal" || e.dueling) continue;
          if (soc.rel[e.npcId].affinity < 10) continue;
          e.visitTarget = new THREE.Vector3(base.x + 6, heightAt(base.x + 6, base.z + 6) + 1, base.z + 6);
          e.visitT = 60;
          e.bark = id === "knuckles" ? "THE EMERALD! I'M COMING FOR IT!" : "Storming the Egg base with you!";
          e.barkT = 10;
        }
        this.boost = 100; this.shield = true;
        this.toast(`⚔️ ASSAULT ON THE EGG BASE! Everyone is marching — your damage vs Egg structures ×2 for 60s.`, "#7dffb0", true);
        addWorldEvent(soc, `Sonic and ${NPC_META[id].name} launched an assault to retake the Master Emerald.`);
        audio.play("boss"); this.camShake = 0.5;
        this.persist();
        continue;
      }
      if (tk.startsWith("PACT:") || tk.startsWith("PATROL:")) {
        const kind = tk.startsWith("PACT:") ? "pact" : "patrol";
        const flag = `${kind}:${id}`;
        if (!soc.raidFlags.includes(flag)) soc.raidFlags.push(flag);
        rel.status = "ally";
        npc.bark = kind === "pact" ? "The pact holds. My territory is secure." : "Night patrol active. Eggman sleeps poorly now.";
        npc.barkT = 12;
        this.toast(kind === "pact"
          ? `⚖️ Guardian Pact sealed with ${NPC_META[id].name} — his buildings now resist raids.`
          : `🌑 ${NPC_META[id].name} patrols at night — enemy machines take damage over time.`, "#7dffb0", true);
        addWorldEvent(soc, `${NPC_META[id].name} entered a ${kind} with Sonic.`);
        continue;
      }
      if (tk.startsWith("CONTEST:")) {
        const won = rel.affinity + soc.reputation / 5 >= 30;
        if (won) { this.addRings(60); this.score += 1500; rel.affinity = clamp(rel.affinity + 10, -100, 100); }
        else { rel.affinity = clamp(rel.affinity + 3, -100, 100); this.addRings(15); }
        this.toast(won ? `🏆 You won the contest against ${NPC_META[id].name}! +60 rings.`
          : `🤝 ${NPC_META[id].name} edged you out — but respects the effort. +15 rings.`, won ? "#ffd23a" : "#cfe6ff", true);
        continue;
      }
      if (tk === "FESTIVAL") {
        if (!this.takeItem("rings", 60)) { this.persuadeFailed = "A festival costs 60 rings"; return; }
        for (const e of this.ents) {
          if (e.kind !== "npc" || !e.npcId) continue;
          const r2 = soc.rel[e.npcId];
          r2.affinity = clamp(r2.affinity + 10, -100, 100);
          r2.mood = clamp((r2.mood ?? 0) + 2, -3, 3);
          e.visitTarget = new THREE.Vector3(0, heightAt(0, 0) + 1, 0);
          e.visitT = 80;
          e.bark = "A festival at the plaza! I'm going!";
          e.barkT = 10;
        }
        if (soc.warState === "war") { soc.warState = "truce"; this.toast("🕊️ Even Eggman paused the war for the festival.", "#7dffb0", true); }
        this.burst(this.p.x, this.p.y + 3, this.p.z, 60, "#ff9ad0", 16);
        audio.play("success");
        this.toast("🎪 ZONE FESTIVAL! Everyone is heading to Emerald Plaza. All bonds strengthened.", "#ff9ad0", true);
        addWorldEvent(soc, "Sonic and Amy threw a festival that united the whole island.");
        continue;
      }
      if (tk === "INVESTIGATE") {
        if (!this.takeItem("rings", 40)) { this.persuadeFailed = "Vector wants 40 rings up front"; return; }
        const mines = soc.structures.filter((s) => s.kind === "mine");
        if (mines.length) {
          this.giveItem("keycard", 1);
          this.giveItem("parts", 2);
          this.toast(`🕵️ Chaotix report: ${mines.length} mine(s) mapped. They lifted a keycard and 2 parts.`, "#ffd23a", true);
        } else this.toast("🕵️ Chaotix report: no mines operating yet. Vector kept half the fee.", "#cfe6ff", true);
        soc.eggmanParts = Math.max(0, soc.eggmanParts - 4);
        continue;
      }
      if (tk === "BOUNTY") {
        if (!this.takeItem("rings", 70)) { this.persuadeFailed = "The bounty board needs 70 rings"; return; }
        if (!soc.raidFlags.includes("bounty")) soc.raidFlags.push("bounty");
        this.toast("📢 Bounty posted! Every war machine you destroy now pays double and rallies help faster.", "#ffd23a", true);
        addWorldEvent(soc, "Sonic funded a bounty board against Eggman's machines.");
        continue;
      }
      if (tk === "HEISTPARTS") {
        const stolen = Math.min(soc.eggmanParts, 6 + Math.floor(rel.affinity / 20));
        if (stolen <= 0) { this.persuadeFailed = "Eggman's vault is empty"; return; }
        soc.eggmanParts -= stolen;
        this.giveItem("parts", stolen);
        soc.rel.eggman.affinity = clamp(soc.rel.eggman.affinity - 18, -100, 100);
        soc.rel.eggman.mood = -3;
        const eg = this.ents.find((e) => e.npcId === "eggman");
        if (eg) { eg.bark = "MY STOCKPILE! That bat! I KNOW it was that bat!"; eg.barkT = 12; }
        this.toast(`🦇 Rouge lifted ${stolen} parts from the Egg vault. Eggman is livid.`, "#d892ff", true);
        addWorldEvent(soc, "Rouge robbed Eggman's parts vault for Sonic.");
        continue;
      }
      if (tk === "FORESEE") {
        // RESTORE (обзор): Сильвер предсказывает ПО-НАСТОЯЩЕМУ — той же формулой,
        // которой Эггман выберет следующую жертву рейда.
        const vlist = (["tails", "knuckles", "amy", "cream", "big", "vector"] as NPCId[]).filter((v) => soc.rel[v].affinity > -40);
        const next = soc.units[0]?.target ?? (vlist.length ? vlist[Math.floor(this.playTime / 30) % vlist.length] : "tails");
        const nName = NPC_META[next as NPCId]?.name ?? next;
        this.toast(`🔮 Silver's vision: Eggman's next target is ${nName}. Get there first.`, "#3ff0ff", true);
        this.score += 600;
        // обзор: ответ в самом ОКНЕ диалога, с конкретным именем
        this.renderDialog(npc, `The timeline trembles... I see Egg machines converging on ${nName.toUpperCase()}! Warn them — or be there first, Sonic!`, "Who does Eggman strike next, Silver?");
        return;
      }
      if (tk === "SCORCH") {
        let burned = 0;
        for (const u of [...soc.units]) { u.hp -= 60; burned++; if (u.hp <= 0) this.killUnit(u.id, true); }
        for (const st of [...this.structs]) {
          if (STRUCTURES[st.s.kind].hostile && st.s.kind === "turret") { this.damageStructure(st, 999, true); burned++; }
        }
        this.toast(burned ? `🔥 Blaze scorched ${burned} Egg target(s)!` : "🔥 Blaze found nothing worth burning.", "#ff7820", true);
        continue;
      }
      if (tk === "PLEAD") {
        const eggRel = soc.rel.eggman;
        eggRel.affinity = clamp(eggRel.affinity + 25, -100, 100);
        eggRel.mood = clamp((eggRel.mood ?? 0) + 2, -3, 3);
        if (soc.warState === "war") soc.warState = "truce";
        for (const u of [...soc.units]) this.killUnit(u.id, false);
        this.toast("🕊️ Cream's plea worked. Eggman grumbled, recalled his machines and stood down.", "#7dffb0", true);
        addWorldEvent(soc, "Cream personally talked Eggman out of his war.");
        continue;
      }
      if (tk === "SALVAGE") {
        this.giveItem("parts", 3);
        this.giveItem("fish", 1);
        this.toast("🎣 Big hauled 3 spare parts and a fish out of Crystal Lake.", "#5fd85a", true);
        continue;
      }
      if (tk === "INTERCEPT") {
        let hit = 0;
        for (const u of [...soc.units]) { u.hp -= 90; hit++; if (u.hp <= 0) this.killUnit(u.id, true); }
        npc.bark = hit ? "TARGETS ENGAGED. EGGMAN'S MACHINES ARE SCRAP." : "NO HOSTILE UNITS DETECTED.";
        npc.barkT = 10;
        this.toast(hit ? `🤖 Metal Sonic intercepted ${hit} machine(s)!` : "🤖 Metal Sonic found no targets.", "#3fe0ff", true);
        continue;
      }
      if (tk === "JAMMINES") {
        if (!this.takeItem("parts", 2)) { this.persuadeFailed = "The jammer needs 2 spare parts"; return; }
        soc.eggmanParts = Math.max(0, soc.eggmanParts - 12);
        for (const st of this.structs) if (st.s.kind === "mine") this.damageStructure(st, 45, false);
        soc.rel.eggman.affinity = clamp(soc.rel.eggman.affinity - 10, -100, 100);
        this.toast("📡 Tails jammed the mine network — drills offline, stockpile drained.", "#7dffb0", true);
        addWorldEvent(soc, "Tails sabotaged the Egg Mine network.");
        continue;
      }
      if (tk === "FORTIFY" || tk === "FIREWALL") {
        const raid = soc.units[0];
        if (!raid) { this.persuadeFailed = "No active attack to fortify against"; return; }
        const flag = `${tk === "FORTIFY" ? "fortify" : "firewall"}:${raid.target}`;
        if (!soc.raidFlags.includes(flag)) soc.raidFlags.push(flag);
        this.notice(`${tk === "FORTIFY" ? "🧱 Fortifications" : "🔥 Sol fire wall"} now protects ${NPC_META[raid.target as NPCId]?.name ?? raid.target}'s home.`, "#7dffb0");
        continue;
      }
      if (tk === "WARPUNIT") {
        const u = soc.units[0];
        if (!u) { this.persuadeFailed = "No machine to warp"; return; }
        const obj = this.unitObjs.get(u.id);
        u.x = -900; u.z = 800; u.y = heightAt(u.x, u.z) + (u.kind === "eggcarrier" ? 55 : 0);
        if (obj) obj.position.set(u.x, u.y, u.z);
        this.notice(`🌑 Shadow warped the ${UNITS[u.kind as keyof typeof UNITS].name} to the far coast.`, "#ff5a7a");
        continue;
      }
      if (tk === "EVACUATE") {
        const raid = soc.units[0];
        if (!raid) { this.persuadeFailed = "No one needs evacuation right now"; return; }
        const victim = this.ents.find((e) => e.npcId === raid.target);
        if (victim) { victim.visitTarget = new THREE.Vector3(0, heightAt(0, 0) + 1, 0); victim.visitT = 90; victim.bark = "Amy got me out! My home can be rebuilt!"; victim.barkT = 10; }
        for (const u of soc.units) if (u.target === raid.target) u.targetStruct = null;
        this.notice(`📣 Amy evacuated ${NPC_META[raid.target as NPCId]?.name ?? raid.target} to Emerald Plaza.`, "#ff9ad0");
        continue;
      }
      if (tk === "SABOTAGE") {
        const factory = this.structs.find((st) => st.s.kind === "factory" && st.s.owner === "eggman");
        if (!factory) { this.persuadeFailed = "Eggman has no factory to sabotage"; return; }
        this.damageStructure(factory, 90, false);
        soc.eggmanCores = Math.max(0, soc.eggmanCores - 5);
        soc.rel.eggman.affinity = clamp(soc.rel.eggman.affinity - 15, -100, 100);
        this.notice("🧨 Rouge sabotaged the Robot Factory and stole 5 cores.", "#d892ff");
        this.giveItem("badnikcore", 2);
        continue;
      }
      if (tk === "FREEZEUNITS") {
        this.unitFreezeT = 18;
        this.timeSlowT = Math.max(this.timeSlowT, 8);
        this.notice(`⏱️ Silver froze ${soc.units.length} machine(s) for 18 seconds.`, "#3ff0ff");
        for (const u of soc.units) this.burst(u.x, u.y + 2, u.z, 16, "#3ff0ff", 5, 0);
        continue;
      }
      if (tk === "CHAOREPAIR") {
        if (!this.takeItem("cookie", 1)) { this.persuadeFailed = "The Chao repair team needs a cookie"; return; }
        let fixed = 0;
        for (const st of this.structs) {
          if (st.s.kind !== "house") continue;
          const max = this.structureMaxHp(st.s);
          if (st.s.hp < max) { st.s.hp = max; fixed++; this.burst(st.s.x, st.s.y + 3, st.s.z, 14, "#9fd8ff", 5); }
        }
        this.notice(`🪽 Chao fully repaired ${fixed} home(s).`, "#9fd8ff");
        continue;
      }
      if (tk === "TOWTANK") {
        const tank = soc.units.find((u) => u.kind === "eggtank");
        if (!tank) { this.persuadeFailed = "No Egg Tank to tow"; return; }
        tank.x = LM.lake.x; tank.z = LM.lake.z; tank.y = -2; tank.hp = 0;
        this.killUnit(tank.id, true);
        this.notice("🎣 Big hooked the Egg Tank and dragged it into Crystal Lake!", "#5fd85a");
        continue;
      }
      if (tk === "HACKUNIT") {
        const u = soc.units[0];
        if (!u) { this.persuadeFailed = "No hostile machine to hack"; return; }
        const victim = u.target;
        this.killUnit(u.id, false);
        this.giveItem("badnikcore", 2);
        const vr = soc.rel[victim as NPCId]; if (vr) vr.affinity = clamp(vr.affinity + 12, -100, 100);
        this.notice(`📡 Metal erased the machine's attack directive and salvaged 2 cores.`, "#3fe0ff");
        continue;
      }
      if (tk === "DRONES") {
        if (!this.takeItem("badnikcore", 1) || !this.takeItem("parts", 2)) { this.persuadeFailed = "Drones need 1 Badnik Core and 2 parts"; return; }
        if (!soc.raidFlags.includes("defence:drones")) soc.raidFlags.push("defence:drones");
        this.notice("🛡️ Tails' defence drones shield every friendly home and halve raid damage.", "#8fe8ff");
        addWorldEvent(soc, "Tails deployed a zone-wide defence drone network.");
        continue;
      }
      if (tk.startsWith("DELIVER:")) {
        const [, target, cargo] = tk.split(":") as [string, NPCId, ItemId];
        if (soc.delivery) { this.persuadeFailed = "Finish your current delivery first"; return; }
        if (!ITEMS[cargo] || !NPC_META[target]) continue;
        soc.delivery = { target, cargo };
        this.giveItem(cargo, 1);
        this.toast(`📦 Air-mail: fly the Tornado low over ${NPC_META[target].homeName} carrying ${ITEMS[cargo].name}.`, "#ffd23a", true);
        this.persist();
        continue;
      }
      if (tk === "CANCELDELIVERY") {
        if (soc.delivery) this.takeItem(soc.delivery.cargo as ItemId, 1);
        soc.delivery = null;
        this.toast("📦 Air-mail cancelled. Tails reclaimed the package.", "#ccc");
        this.persist();
        continue;
      }
      if (tk.startsWith("r+")) { this.addRings(num); continue; }
      if (tk.startsWith("r-")) { this.rings = Math.max(0, this.rings - num); this.spawnSpill(this.p.clone().setY(this.p.y + 1.2), Math.min(8, num), false); continue; }
      if (tk.startsWith("a+")) { rel.affinity += num; this.burst(npc.pos.x, npc.pos.y + 2, npc.pos.z, 8, "#ff9ad0", 6); continue; }
      if (tk.startsWith("a-")) { rel.affinity -= num; this.burst(npc.pos.x, npc.pos.y + 2, npc.pos.z, 8, "#8899aa", 6); continue; }
      if (tk.startsWith("s+")) { this.score += parseInt(tk.slice(2), 10) || 0; continue; }
      if (tk.startsWith("d+")) { this.giveItem("chilidog", num); soc.chiliDogs = this.itemCount("chilidog"); this.toast(`🌭 +${num} Chili Dogs`, "#ffd23a"); continue; }
      if (tk === "d-1") { this.takeItem("chilidog", 1); soc.chiliDogs = this.itemCount("chilidog"); continue; }
      switch (tk) {
        case "b": this.boost = 100; audio.play("boost"); break;
        case "sp": this.shoes = 22; this.toast("👟 Speed Shoes!", "#ff7a4a"); break;
        case "sh": this.shield = true; audio.play("shield"); this.toast("🛡️ Shield!", "#5fd0ff"); break;
        case "iv": this.invinc = 18; this.toast("⭐ Invincible!", "#ffffff"); break;
        case "h": this.rings += 0; this.invuln = 3; this.boost = 100; this.toast("💚 Healed & refreshed!", "#7dffb0"); break;
        case "q": this.camShake = 0.65; audio.play("land"); break;
        case "Z": this.timeSlowT = 6; this.specialCd = 4; audio.play("super"); this.toast("⏱️ Time slows to a crawl!", "#3ff0ff"); break;
        case "N": this.playTime += 360; this.toast("🌙 Hours pass… the zone shifts to night.", "#9fb4ff"); break;
        case "L": this.state = "normal"; this.vel.set(this.facing.x * 8, 46, this.facing.z * 8); this.grounded = false; this.jumpCount = 1; this.trickable = true; this.springLaunch = true; audio.play("spring"); break;
        case "P": {
          this.state = "normal";
          const dx = this.p.x - npc.pos.x, dz = this.p.z - npc.pos.z, dl = Math.hypot(dx, dz) || 1;
          this.vel.set((dx / dl) * 34, 74, (dz / dl) * 34);
          this.grounded = false; this.jumpCount = 1; this.controlLock = 0.7; this.trickable = true; this.springLaunch = true; this.invuln = 3;
          this.camShake = 0.9; audio.play("boss");
          this.burst(this.p.x, this.p.y + 1, this.p.z, 40, "#ffd23a", 18);
          this.toast("💥 LAUNCHED INTO ORBIT! Press R for tricks!", "#ffd23a", true);
          this.dialog = null; this.input.requestLock();
          break;
        }
        case "F": {
          this.dialog = null; this.input.requestLock();
          this.startNpcDuel(npc);
          return;
        }
        case "?F": {
          rel.roastIdx++;
          if (rel.roastIdx % 3 === 0) { this.dialog = null; this.input.requestLock(); this.startNpcDuel(npc); return; }
          break;
        }
        case "K": this.hitNpc(npc, 99); break;
        case "B": this.spawnFlicky(npc.pos.clone()); this.spawnFlicky(this.p.clone()); break;
        case "$": { const st = 25; this.addRings(st); rel.affinity -= 14; this.toast(`🤏 Pickpocketed ${st} rings!`, "#ffd23a"); break; }
        case "c": {
          if (soc.companion !== id && (rel.affinity < 25 || (rel.mood ?? 0) < 0) && Math.random() < 0.55) {
            const pool = REFUSALS[id];
            this.renderDialog(npc, pool[(soc.seen.length * 3 + rel.roastIdx) % pool.length], "Come run with me?");
            break;
          }
          soc.companion = soc.companion === id ? null : id;
          this.toast(soc.companion ? `🏃 ${NPC_META[id].name} joined you!` : `${NPC_META[id].name} stays here.`, "#7dffb0");
          break;
        }
        case "tp": {
          // Safe teleport: route through warpTo (safeStand + ground snap) instead of a raw
          // position copy. The raw copy (unchanged since v3) could drop Sonic inside a
          // building collider or under the terrain, which tripped the out-of-bounds check
          // and triggered respawn() — i.e. death penalties + waking up at Tails' workshop.
          const home = npc.home ?? npc.pos;
          this.warpTo(home.x + 3, home.z + 3);
          break;
        }
        case "W": { const a = this.playTime % 6.28; const d = 120; this.p.x += Math.cos(a) * d; this.p.z += Math.sin(a) * d; this.p.y = groundAt(this.p.x, this.p.z, 400, true).h + 1; this.vel.set(0, 0, 0); this.prevP.copy(this.p); audio.play("dashring"); break; }
        case "T": soc.knucklesTrickedTimer = 45; soc.rel.knuckles.tricked++; addWorldEvent(soc, `Sonic tricked Knuckles again (${soc.rel.knuckles.tricked}x)!`); break;
        case "M": this.legacyAction("marry_amy"); return;
        case "D": this.legacyAction("divorce_amy"); return;
        case "S": this.legacyAction("sonadow_step"); return;
        case "H": this.legacyAction("reprogram_metal"); return;
        case "E": this.legacyAction("join_eggman"); return;
        case "X": this.legacyAction("betray_eggman"); return;
        case "R": this.legacyAction("eggman_directive"); return;
        case "G": this.tryStealMasterEmerald(); break;
        case "g": this.legacyAction("return_emerald"); return;
        case "Ge": this.legacyAction("give_emerald_eggman"); return;
        case "Gr": this.legacyAction("give_emerald_rouge"); return;
        case "Gs": this.legacyAction("give_emerald_shadow"); return;
        case "C": soc.chaosControlUnlocked = true; this.toast("⚡ Chaos Control unlocked! Press [G]", "#3ff0ff", true); break;
        case "f": { soc.bigFishCaught++; audio.play("splash"); this.burst(this.p.x, 0.5, this.p.z, 20, "#8fe8ff", 10); break; }
        case "!": big = true; break;
      }
    }
    if (big) this.camShake = Math.max(this.camShake, 0.4);
    rel.affinity = clamp(rel.affinity, -100, 100);
    this.persist();
  }

  selectDialogChoice(act: string) {
    if (!this.dialog) return;
    const npc = this.dialog.npc;
    const id = npc.npcId!;
    if (act === "close") { this.dialog = null; this.input.requestLock(); audio.play("select"); return; }
    // RESTORE (обзор): «кликабельные много раз» наградные опции — кулдаун 90с.
    if (typeof act !== "string") {
      const arr = act as Act;
      const tok = arr[2] ?? "";
      if (/(?:^|\s)(?:s\+\d|r\+\d|i\+[a-z]+|d\+\d|b|sp|sh|iv|h)(?=\s|$)/.test(tok) && !tok.includes("!")) {
        const key = (this.dialog?.npc.npcId ?? "?") + "|" + arr[0];
        const last = this.actCd.get(key) ?? -999;
        if (this.playTime - last < 90) {
          const id0 = this.dialog?.npc.npcId as NPCId;
          const pool = VOICE[id0]?.no ?? ["Not again so soon."];
          this.renderDialog(this.dialog!.npc, pool[(arr[0].length) % pool.length], arr[0]);
          audio.play("select");
          return;
        }
        this.actCd.set(key, this.playTime);
      }
    }
    if (act === "nav:next") { this.dlgPage++; audio.play("select"); this.renderDialog(npc, this.dialog.view.speakerLine, this.dialog.view.sonicReply); return; }
    if (act === "nav:back") {
      this.dlgPath.pop();
      this.rebuildLevel(id);
      this.dlgPage = 0;
      audio.play("select");
      this.renderDialog(npc, this.dialog.view.speakerLine, this.dialog.view.sonicReply);
      return;
    }
    if (act.startsWith("#")) {
      const idx = parseInt(act.slice(1), 10);
      const a = this.dlgLevel[idx];
      if (!a) return;
      // ---- Requirement check AT SELECTION (fail gracefully, in character) ----
      const gate = this.evalReq(a[4], id);
      const wait = this.rewardWait(id, a);
      if (gate || wait > 0) {
        const refusal = this.refusalLine(id, gate?.reason ?? `wait ${Math.ceil(wait)}s for more supplies`);
        audio.play("fail");
        this.renderDialog(npc, refusal, a[0]);
        return;
      }
      this.markSeen(`${id}|${a[0]}`);
      if (a[1]) this.markSeen(`${id}|reply|${a[1]}`);
      const hasKids = !!a[3]?.length;
      if (a[2]) {
        this.persuadeFailed = null;
        this.runEffects(a[2], npc);
        if (!this.dialog) return; // effect closed the dialog (fight/orbit)
        if (this.persuadeFailed) {
          const fail = this.persuadeFailed; this.persuadeFailed = null;
          this.rebuildLevel(id);
          this.renderDialog(npc, this.persuadeRefusal(id) + ` (${fail})`, a[0]);
          return;
        }
        if (/(?:^|\s)(?:i\+[a-z]+:[0-9]+|r\+[0-9]+)(?:\s|$)/.test(a[2]) && this.rewardWait(id, a) === 0)
          this.save.social.rewardTimes[`${id}|${a[0]}`] = this.save.stats.playTime;
      }
      if (hasKids) {
        this.dlgPath.push(a[0]);
        this.rebuildLevel(id);
        // If the category vanished after rebuild (e.g. gating changed), fall back to its raw kids.
        if (this.dlgPath[this.dlgPath.length - 1] !== a[0]) { this.dlgLevel = a[3]!; this.dlgDepth = this.dlgStack.length + 1; }
        this.dlgPage = 0;
      } else {
        // Leaf: stay in the SAME category, but rebuild so gating/counts refresh instantly.
        this.rebuildLevel(id);
      }
      audio.play("talk");
      // RESTORE (обзор): пустой ответ больше не «…» — персонаж отвечает в характере.
      const fbPool = VOICE[id]?.yes ?? ["Done.", "Alright."];
      this.renderDialog(npc, a[1] || fbPool[(a[0].length + this.save.social.seen.length) % fbPool.length], a[0]);
      return;
    }
    this.legacyAction(act);
  }

  persuadeFailed: string | null = null;
  private persuadeRefusal(id: NPCId): string {
    const v: Record<string, string> = {
      tails: "I... don't think that's a good idea, Sonic. Not yet.",
      knuckles: "NO. And the answer's still no if you ask nicer.",
      amy: "Nice try, mister. Flattery only gets you so far~",
      shadow: "You haven't earned that. Don't ask again today.",
      eggman: "Ha! You'll have to do better than THAT, hedgehog.",
      rouge: "Mm, you're cute, but not THAT cute, sugar.",
      metal: "REQUEST DENIED. TRUST METRIC BELOW THRESHOLD.",
      big: "Um... I don't know, Sonic. Maybe later?",
      blaze: "A princess is not so easily swayed.",
      silver: "Sorry Sonic — I can't see that going well.",
      vector: "Sweet talk doesn't pay the rent, pal.",
      cream: "Mr. Sonic, I don't think Mother would approve...",
    };
    return v[id] ?? "No.";
  }

  // In-character refusal when an option's requirement isn't met.
  private refusalLine(id: NPCId, reason: string): string {
    const v: Record<string, string> = {
      tails: `Uh, Sonic... that ${reason}. Come back when you've got it!`,
      knuckles: `HA! That ${reason}. Nice try.`,
      amy: `Sonic~ that ${reason}. I'm not a charity, darling!`,
      shadow: `That ${reason}. Don't waste my time.`,
      eggman: `Ohoho! That ${reason}! Did you think I wouldn't count?`,
      rouge: `Mm, that ${reason}, sugar. No freebies.`,
      metal: `INSUFFICIENT: ${reason.toUpperCase()}.`,
      big: `Um... that ${reason}, I think. Sorry, Sonic.`,
      blaze: `That ${reason}. A princess keeps accounts.`,
      silver: `Oh! That ${reason}. Even the future can't fix that.`,
      vector: `Nope! That ${reason}. Chaotix doesn't do IOUs on IOUs.`,
      cream: `Mr. Sonic, that ${reason}... maybe next time?`,
    };
    return v[id] ?? `That ${reason}.`;
  }

  legacyAction(act: string) {
    if (!this.dialog) return;
    const { npc } = this.dialog;
    const id = npc.npcId!;
    const soc = this.save.social;
    const rel = soc.rel[id];
    const meta = NPC_META[id];

    const refresh = (speakerLine: string, sonicReply?: string) => {
      rel.affinity = clamp(rel.affinity, -100, 100);
      this.markSeen(`${id}|L:${act}`);
      this.dlgLevel = this.rootLevel(id);
      this.dlgPage = 0;
      this.dlgDepth = 0;
      this.dlgStack = [];
      this.renderDialog(npc, speakerLine, sonicReply);
      audio.play("talk");
      this.persist();
    };

    switch (act) {
      case "close": {
        this.dialog = null;
        this.input.requestLock();
        audio.play("select");
        return;
      }
      case "quest_accept": {
        const q = QUESTS.find((x) => x.giver === id)!;
        soc.quest = { id: q.id, step: 0, base: this.questBase(q.id, 0) };
        rel.affinity += 5;
        audio.play("checkpoint");
        this.toast(`📜 Quest accepted: ${q.title}`, "#ffd23a", true);
        this.toast(`Objective: ${q.steps[0].desc}`, "#fff");
        refresh(`Perfect! First objective: ${q.steps[0].desc}. Off you go!`, "I'm on it!");
        return;
      }
      case "quest_abandon": {
        soc.quest = null;
        rel.affinity -= 4;
        this.toast("Quest abandoned.", "#ccc");
        refresh("Really? ...Alright. The offer stands whenever you're ready.", "Sorry, gotta drop this one.");
        return;
      }
      case "fight": {
        this.dialog = null;
        this.input.requestLock();
        this.startNpcDuel(npc);
        return;
      }
      case "trick_knuckles": {
        const [scheme, reply] = KNUCKLES_TRICKS[rel.schemeIdx % KNUCKLES_TRICKS.length];
        rel.schemeIdx++;
        rel.tricked++;
        soc.knucklesTrickedTimer = 42;
        addWorldEvent(soc, `Sonic tricked Knuckles with: ${scheme}`);
        this.toast("Knuckles fell for it! The Master Emerald is UNGUARDED for 40s!", "#27e05a", true);
        audio.play("success");
        refresh(reply, scheme);
        return;
      }
      case "return_emerald": {
        soc.masterEmerald = "altar";
        soc.framedForEmerald = null;
        rel.affinity += 35;
        rel.status = "friend";
        npc.dueling = false;
        addWorldEvent(soc, "Sonic returned the Master Emerald to Knuckles' altar.");
        soc.reputation = clamp(soc.reputation + 15, -100, 100); rel.mood = 2; rel.lastAct = "gift";
        this.toast("Master Emerald returned to the altar! Knuckles calmed down.", "#27e05a", true);
        audio.play("emerald");
        refresh("Hmph! About time you brought the Master Emerald back, Sonic! Don't pull a stunt like that again!", "Here's your big green rock back, Knux.");
        return;
      }
      case "blame_rouge": {
        soc.framedForEmerald = "rouge";
        soc.rel.rouge.affinity -= 10;
        npc.dueling = false;
        addWorldEvent(soc, "Sonic convinced Knuckles that Rouge stole the Master Emerald!");
        this.toast("Knuckles bought your lie! He's blaming Rouge!", "#d892ff", true);
        refresh("I KNEW IT WAS THAT BAT! Wait till I get my hands on Rouge! Thanks for the tip, Sonic!", "I saw Rouge flying away with it toward the ruins, Knux!");
        return;
      }
      case "marry_amy": {
        if (this.rings < 50) {
          refresh("A wedding needs a Golden Ring, darling! Bring at least 50 rings so we can make it official~!", "Wait, let me grab 50 rings for the wedding ring!");
          return;
        }
        this.rings -= 50;
        rel.status = "married";
        rel.marriages++;
        rel.affinity = 100;
        soc.amyMarriageStage = rel.marriages > 1 ? 5 : 2;
        soc.amyAlimonyOwed = 0;
        soc.companion = "amy";
        this.boost = 100;
        this.shoes = 25;
        audio.play("emerald");
        this.burst(npc.pos.x, npc.pos.y + 2, npc.pos.z, 60, "#ff7eb8", 18);
        addWorldEvent(soc, `Sonic married Amy Rose on Sunset Coast (Marriage #${rel.marriages})!`);
        this.toast(`💍 JUST MARRIED! Sonic & Amy are now Husband & Wife!`, "#ff7eb8", true);
        if (soc.sonadowStage >= 3) {
          this.toast("Shadow via comms: 'You married Rose?! Explain yourself, Sonic!'", "#ff3050");
          soc.rel.shadow.affinity -= 25;
        }
        refresh("I DO! A thousand times I DO, Sonic~! We're officially husband and wife! Now take me on a 300 km/h honeymoon!", "Amy... let's get married right here on Sunset Coast!");
        return;
      }
      case "divorce_amy": {
        rel.status = "divorced";
        rel.divorces++;
        rel.affinity = -65;
        soc.amyMarriageStage = 4;
        soc.amyAlimonyOwed = 120;
        soc.chaoCustody = "amy";
        if (soc.companion === "amy") soc.companion = null;
        audio.play("boss");
        this.burst(npc.pos.x, npc.pos.y + 1.5, npc.pos.z, 45, "#ff2040", 16);
        addWorldEvent(soc, `Sonic divorced Amy! She demanded 120 rings in alimony & Chao custody!`);
        this.toast("💔 DIVORCED! Amy claims 120 rings in alimony + Chao custody & draws her Hammer!", "#ff3050", true);
        refresh("DIVORCE?! AFTER EVERYTHING?! I'm hiring Vector, taking custody of the Chao Garden, charging you 120 rings in alimony, AND smashing you right now!", "Sorry Ames, marriage is slowing me down. I want a divorce!");
        return;
      }
      case "pay_alimony": {
        if (this.rings < soc.amyAlimonyOwed) {
          refresh(`Don't try to shortchange your ex-wife! You owe the full ${soc.amyAlimonyOwed} rings, Sonic!`, "Uh, can I pay in installments?");
          return;
        }
        this.rings -= soc.amyAlimonyOwed;
        soc.amyAlimonyOwed = 0;
        soc.chaoCustody = "shared";
        rel.affinity = Math.max(rel.affinity + 45, 10);
        audio.play("ring");
        addWorldEvent(soc, "Sonic paid off Amy's divorce alimony settlement in full.");
        this.toast("Alimony paid! Shared Chao custody restored!", "#ffd23a", true);
        refresh("Hmph! Payment accepted. You get weekend visitation with the Chao again... and maybe I don't hate you anymore.", "Here's every ring of the alimony settlement, Amy.");
        return;
      }
      case "sonadow_step": {
        if (soc.sonadowStage < 5) soc.sonadowStage++;
        soc.chaosControlUnlocked = true;
        rel.affinity = Math.min(100, rel.affinity + 25);
        soc.companion = "shadow";
        this.boost = 100;
        audio.play("super");
        this.burst(npc.pos.x, npc.pos.y + 1.5, npc.pos.z, 55, "#ff2050", 16);
        this.burst(this.p.x, this.p.y + 1.5, this.p.z, 55, "#3fe0ff", 16);
        if (soc.sonadowStage === 1) {
          rel.status = "crush";
          addWorldEvent(soc, "Sonic confessed his feelings to Shadow at the Ancient Ruins!");
          this.toast("🖤💙 SONADOW UNLOCKED! Shadow unlocked Chaos Control [G] for you!", "#ff5fa2", true);
          refresh("You... actually like me? Hmph. You're a reckless idiot, Sonic... but don't you dare look at anyone else. Take my Chaos Control [Press G].", "Quit brooding for a second, Shadow. I really like you.");
        } else if (soc.sonadowStage === 2) {
          rel.status = "dating";
          soc.faction = "chaos_couple";
          addWorldEvent(soc, "Sonic & Shadow are officially dating (Sonadow)!");
          this.toast("🖤💙 OFFICIAL COUPLE: Sonic & Shadow are now Boyfriends!", "#ff5fa2", true);
          refresh("Boyfriends, huh? Fine. If anyone on this island has a problem with us, they answer to Chaos Spear. Stay close to me, Sonic.", "Let's make it official, Shads. You and me—partners in everything.");
        } else if (soc.sonadowStage === 3) {
          rel.status = "dating";
          addWorldEvent(soc, "Sonic & Shadow synced Chaos Hearts under the Ancient Ruins!");
          this.toast("🖤💙 SOULMATES! Shadow's Chaos Aura boosts your speed!", "#ff5fa2", true);
          this.shoes = 30;
          refresh("[Shadow pulls you close, crimson and cobalt Chaos aura swirling around you both.] ...From now on, your speed and my power are one, Sonic.", "Come here, Ultimate Lifeform.");
        } else {
          rel.status = "married";
          rel.marriages = Math.max(1, rel.marriages);
          soc.faction = "chaos_couple";
          addWorldEvent(soc, "Sonic & Shadow exchanged Chaos Rings as Chaos Husbands!");
          this.toast("💍🖤💙 CHAOS HUSBANDS! Sonic & Shadow wed under the Emerald sky!", "#ffd23a", true);
          this.addRings(50);
          refresh("Gold rings aren't just for shields anymore. I'm yours for eternity, my blue wind. Now let's tear across our zone together.", "Two rings, two hedgehogs, zero speed limits. Forever, Shadow.");
        }
        return;
      }
      case "give_emerald_shadow": {
        soc.masterEmerald = "shadow";
        soc.chaosControlUnlocked = true;
        rel.affinity = 100;
        this.addRings(200);
        this.boost = 100;
        audio.play("emerald");
        addWorldEvent(soc, "Sonic entrusted the stolen Master Emerald to Shadow!");
        this.toast("Shadow absorbed the Master Emerald's aura! +200 Rings & Permanent Chaos Control [G]!", "#27e05a", true);
        refresh("With the Master Emerald in our hands, even time itself bows to us, Sonic. Let Knuckles try to take it from us both.", "Keep the Master Emerald with you, Shadow. Nobody can stop us now.");
        return;
      }
      case "join_eggman": {
        soc.faction = "eggman";
        soc.eggmanRank = Math.min(5, soc.eggmanRank + 1);
        rel.status = "ally";
        rel.affinity = 90;
        soc.companion = "eggman";
        soc.rel.tails.affinity -= 20;
        soc.rel.knuckles.affinity -= 20;
        audio.play("boss");
        this.burst(npc.pos.x, npc.pos.y + 2, npc.pos.z, 50, "#ff4020", 16);
        addWorldEvent(soc, "SHOCKING TURN: Sonic united with Dr. Eggman to rule Emerald Plains!");
        soc.reputation = clamp(soc.reputation - 30, -100, 100);
        for (const k of ["tails", "amy", "knuckles", "cream"] as NPCId[]) { soc.rel[k].mood = clamp((soc.rel[k].mood ?? 0) - 2, -3, 3); }
        this.toast("🤝 EGGMAN EMPIRE ALLIANCE! Badniks now salute you & [G] fires Orbital Laser!", "#ff4040", true);
        refresh("OHOHOHO! YES! Sonic and Eggman, united at last! I've ordered all Badniks to stand down for you—and press [G] anytime to call my Egg Fleet Orbital Laser!", "Forget saving the island for free, Doc—let's run this zone together!");
        return;
      }
      case "betray_eggman": {
        soc.faction = "hero";
        rel.status = "nemesis";
        rel.affinity = -85;
        if (soc.companion === "eggman") soc.companion = null;
        addWorldEvent(soc, "Sonic double-crossed Dr. Eggman and smashed his control console!");
        soc.reputation = clamp(soc.reputation + 15, -100, 100); rel.mood = -3;
        this.toast("💥 DOUBLE-CROSS! You betrayed Eggman! Prepare to fight!", "#3fe0ff", true);
        this.dialog = null;
        this.input.requestLock();
        this.startNpcDuel(npc);
        return;
      }
      case "give_emerald_eggman": {
        soc.masterEmerald = "eggman";
        soc.faction = "eggman";
        soc.eggmanRank = 5;
        rel.affinity = 100;
        this.addRings(500);
        audio.play("emerald");
        addWorldEvent(soc, "Sonic handed the stolen Master Emerald to Dr. Eggman for 500 Rings!");
        this.toast("💎 Sold Master Emerald to Eggman! +500 RINGS & Supreme Empire Rank!", "#ffd23a", true);
        refresh("MWAHAHAHA! THE MASTER EMERALD IS MINE! Here are 500 golden rings, Co-Emperor Sonic! Knuckles is going to cry himself to sleep!", "One slightly-used Master Emerald, Doc. Pleasure doing evil business.");
        return;
      }
      case "heist_plan": {
        soc.knucklesTrickedTimer = 45;
        rel.affinity += 20;
        addWorldEvent(soc, "Sonic & Rouge launched a coordinated heist on Knuckles' altar!");
        this.toast("🦇 Rouge set off a decoy flare! Knuckles is distracted for 45s—grab the Master Emerald!", "#d892ff", true);
        audio.play("dashring");
        refresh("I just tossed a glitter bomb near the north ridge—Red is already sprinting after it! Run to the altar and press [E] on the Master Emerald, handsome~!", "Let's pull off the heist of the century, Rouge.");
        return;
      }
      case "give_emerald_rouge": {
        soc.masterEmerald = "rouge";
        rel.affinity = Math.min(100, rel.affinity + 40);
        rel.status = "crush";
        this.addRings(350);
        audio.play("emerald");
        addWorldEvent(soc, "Sonic split the Master Emerald heist with Rouge for 350 Rings & a kiss!");
        this.toast("🦇 Heist Complete! +350 Rings & Rouge's Kiss!", "#ff66b2", true);
        refresh("Mwah~! 350 rings and my eternal admiration, partner-in-crime! Look at this big green beauty sparkle~", "All yours, Rouge. Split the take 50/50.");
        return;
      }
      case "take_emerald_back": {
        soc.masterEmerald = "sonic";
        audio.play("emerald");
        this.toast("💎 Yoink! You swiped the Master Emerald back from Rouge!", "#27e05a", true);
        refresh("Hey—! Did you just pickpocket a thief at Mach 2?! Hahaha, okay, fair play, Big Blue~!", "Sorry Rouge, I need the big emerald back for a minute!");
        return;
      }
      case "reprogram_metal": {
        soc.metalReprogrammed = true;
        soc.rel.metal.affinity = 85;
        soc.rel.metal.status = "ally";
        soc.companion = "metal";
        audio.play("emerald");
        addWorldEvent(soc, "Sonic & Tails reprogrammed Metal Sonic into a loyal ally!");
        this.toast("🤖 METAL SONIC REPROGRAMmed! He is now your supersonic bodyguard!", "#3fe0ff", true);
        refresh("FIRMWARE UPDATE COMPLETE. DIRECTIVE: PROTECT SONIC THE HEDGEHOG AT ALL COSTS.", "Welcome to Team Sonic, Metal!");
        return;
      }
      case "cook_dogs": {
        this.giveItem("chilidog", 2); soc.chiliDogs = this.itemCount("chilidog");
        this.boost = 100;
        audio.play("ring");
        this.toast("🌭 Cooked 2 extra-spicy Chili Dogs with Tails!", "#ffd23a");
        refresh("Two fresh brioche chili dogs, hot off the Tornado's exhaust manifold! Gift 'em to friends or save 'em!", "Fire up the grill, buddy!");
        return;
      }
      case "metal_boost_clash": {
        this.boost = 100;
        this.shoes = 20;
        this.addRings(30);
        audio.play("boost");
        this.toast("⚡ Overdrive Clash with Metal Sonic! +30 Rings & Speed Shoes!", "#3fe0ff", true);
        refresh("SONIC BOOM RESONANCE AT 120%. YOUR VELOCITY IS... ACCEPTABLE.", "Let's rev those turbines, Metal!");
        return;
      }
      case "fish_big": {
        soc.bigFishCaught++;
        const catches = [
          ["a 20-pound Crystal Bass", 25],
          ["a Golden King Salmon", 60],
          ["an Ancient Chaos Carp", 40],
          ["Eggman's lost subiscope", 35],
        ] as const;
        const [fishName, reward] = catches[(soc.bigFishCaught - 1) % catches.length];
        this.addRings(reward);
        rel.affinity += 12;
        audio.play("splash");
        this.toast(`🎣 Caught ${fishName} with Big! +${reward} Rings!`, "#5fd85a", true);
        refresh(`Whoa, nice reel-in, Sonic! You caught ${fishName}! Froggy did a backflip!`, "C'mon big fish... bite the lure!");
        return;
      }
      case "blaze_blessing": {
        this.boost = 100;
        this.shoes = 25;
        this.shield = true;
        rel.affinity += 10;
        audio.play("super");
        this.burst(this.p.x, this.p.y + 1, this.p.z, 35, "#ff7820", 14);
        this.toast("🔥 Sol Flame Blessing! Full Boost, Shield & Speed Shoes!", "#ff7820", true);
        refresh("May the royal flames of Sol carry your footsteps across the mountain, Sonic!", "Hit me with that Sol fire, Blaze!");
        return;
      }
      case "silver_prophecy": {
        const ev = soc.worldEvents.length
          ? `Because of '${soc.worldEvents[0]}', 200 years from now a giant holo-statue of you commemorates this exact moment!`
          : "Right now the timeline is wide open—marry someone, steal the Master Emerald, or unite with Eggman and watch history rewrite itself!";
        refresh(ev, "Tell me what my choices did to your future, Silver!");
        return;
      }
      case "vector_frame": {
        if (this.rings < 30) {
          refresh("Detective work ain't charity, Sonic! Bring 30 rings and I'll plant fake Eggman footprints all over Knuckles' altar!", "Hold on, let me grab 30 rings.");
          return;
        }
        this.rings -= 30;
        soc.framedForEmerald = "eggman";
        soc.knucklesTrickedTimer = 45;
        addWorldEvent(soc, "Sonic paid Vector 30 rings to frame Dr. Eggman for the Master Emerald heist!");
        this.toast("🕵️ Vector planted fake clues! Knuckles is hunting Eggman for 45s!", "#ffd23a", true);
        audio.play("ring");
        refresh("Case closed—or rather, case fabricated! I just radioed Knuckles that Eggman's fleeing with his gem!", "Here's 30 rings, Detective. Point Knuckles at Eggman.");
        return;
      }
      case "cream_tea": {
        this.boost = 100;
        this.shield = true;
        rel.affinity += 15;
        audio.play("chao");
        this.toast("🌸 Chao Tea Party! Shield + 100% Boost restored!", "#ff9ad0", true);
        refresh("Here is your chamomile tea and cookie, Mr. Sonic! Cheese put a lucky shield on you too!", "Tea with you and Cheese? Wouldn't miss it, Cream!");
        return;
      }
      case "gift": {
        if (this.itemCount("chilidog") > 0) {
          this.takeItem("chilidog", 1); soc.chiliDogs = this.itemCount("chilidog");
          rel.affinity += 20;
          rel.gifts++;
          audio.play("emerald");
          this.burst(npc.pos.x, npc.pos.y + 1.5, npc.pos.z, 20, "#ffd23a", 10);
          refresh(`A warm Chili Dog?! Thanks, Sonic! (+20 Affinity with ${meta.name})`, `Brought you a fresh Chili Dog, ${meta.name}!`);
        } else if (this.rings >= 20) {
          this.rings -= 20;
          rel.affinity += 15;
          rel.gifts++;
          audio.play("ring");
          this.burst(npc.pos.x, npc.pos.y + 1.5, npc.pos.z, 20, "#ffd23a", 10);
          refresh(`Twenty shiny rings! You really know how to treat a friend, Sonic! (+15 Affinity)`, `Here's 20 Golden Rings for you, ${meta.name}!`);
        } else {
          refresh("It's the thought that counts, Sonic—bring 20 rings or cook Chili Dogs with Tails!", "Oops, my pockets are light on rings!");
        }
        return;
      }
      case "eggman_directive": {
        soc.eggmanRank = Math.min(5, soc.eggmanRank + 1);
        const reward = 40 * soc.eggmanRank;
        this.addRings(reward);
        this.boost = 100;
        audio.play("emerald");
        const ranks = [
          "Imperial Enforcer", "Grand Inquisitor of Speed", "Baron of Green Hill",
          "Arch-Duke of Chaos", "Supreme Co-Overlord of the Eggman Empire",
        ];
        const title = ranks[soc.eggmanRank - 1];
        addWorldEvent(soc, `Sonic rose to Rank ${soc.eggmanRank} (${title}) in the Eggman Empire!`);
        this.toast(`👑 Promoted to ${title}! +${reward} Rings!`, "#ffd23a", true);
        refresh(`Magnificent work, Co-Emperor Sonic! You are now Rank ${soc.eggmanRank}: ${title}! Take ${reward} Imperial Rings!`, "What's our next move for the Eggman Empire, Doc?");
        return;
      }
      case "crossover": {
        if (!soc.companion) return;
        const [compLine, targetLine] = getCrossoverBanter(soc.companion, id, soc);
        soc.rel[soc.companion].affinity = Math.min(100, soc.rel[soc.companion].affinity + 8);
        rel.affinity = clamp(rel.affinity + 6, -100, 100);
        this.toast(`🎭 Crossover Banter: ${NPC_META[soc.companion].name} & ${meta.name}!`, "#c89eff");
        refresh(targetLine, compLine);
        return;
      }
      case "companion": {
        if (soc.companion === id) {
          soc.companion = null;
          this.toast(`${meta.name} will stay here and hold down the fort.`, "#ccc");
          refresh("Got it! I'll hang out around here. Call me anytime you want backup!", "Wait here for a bit, partner.");
        } else {
          soc.companion = id;
          npc.dueling = false;
          this.toast(`🏃 ${meta.name} teamed up with you! They'll follow and fight beside you!`, meta.color, true);
          audio.play("checkpoint");
          refresh(`Alright Sonic, I'm right behind you! Let's tear up Emerald Plains together!`, `C'mon ${meta.name}, run with me!`);
        }
        return;
      }
    }
  }

  // ---- Quest tracking ----
  private questBase(qid: string, step: number): Record<string, number> {
    const q = questById(qid);
    const st = q?.steps[step];
    if (st && st.check.kind === "stat") {
      const s = st.check.stat;
      return { [s]: this.save.stats[s] };
    }
    return {};
  }
  private updateQuest() {
    const soc = this.save.social;
    const qd = soc.quest;
    if (!qd) return;
    const q = questById(qd.id);
    if (!q) { soc.quest = null; return; }
    const st = q.steps[qd.step];
    if (!st) return;
    let ok = false;
    if (st.check.kind === "stat") ok = this.save.stats[st.check.stat] - (qd.base[st.check.stat] ?? 0) >= st.check.amount;
    else if (st.check.kind === "region") ok = regionName(this.p.x, this.p.z) === st.check.region;
    else ok = this.hud.speed * 4.2 >= st.check.kmh;
    if (!ok) return;
    audio.play("gate");
    this.toast(`📜 ${NPC_META[q.giver].name}: "${st.say}"`, NPC_META[q.giver].color, true);
    qd.step++;
    if (qd.step >= q.steps.length) {
      soc.quest = null;
      soc.questsDone.push(q.id);
      soc.rel[q.giver].affinity = clamp(soc.rel[q.giver].affinity + 22, -100, 100);
      this.addRings(q.reward);
      this.score += 2500;
      audio.play("success");
      addWorldEvent(soc, `Sonic completed ${NPC_META[q.giver].name}'s quest "${q.title}"!`);
      this.toast(`🏆 QUEST COMPLETE: ${q.title} (+${q.reward} rings)`, "#ffd23a", true);
      this.toast(`${NPC_META[q.giver].name}: "${q.done}"`, NPC_META[q.giver].color);
      const giver = this.ents.find((e) => e.npcId === q.giver);
      if (giver) { giver.bark = q.done.slice(0, 80); giver.barkT = 9; }
      this.persist();
    } else {
      qd.base = this.questBase(qd.id, qd.step);
      this.toast(`Next objective: ${q.steps[qd.step].desc}`, "#fff");
    }
  }

  startNpcDuel(npc: Ent) {
    const id = npc.npcId!;
    const meta = NPC_META[id];
    npc.dueling = true;
    npc.koTimer = 0;
    npc.maxHp = meta.maxHp;
    npc.hp = meta.maxHp;
    npc.attackCd = 1.2;
    npc.bark = DUEL_START_BARKS[id];
    npc.barkT = 5;
    if (this.save.social.companion === id) this.save.social.companion = null;
    audio.play("boss");
    this.camShake = 0.45;
    this.toast(`⚔️ RIVAL DUEL: SONIC VS. ${meta.name.toUpperCase()}!`, meta.color, true);
  }

  hitNpc(npc: Ent, dmg: number) {
    if (!npc.dueling || npc.cd > 0) return;
    npc.cd = 0.45;
    npc.hp = Math.max(0, (npc.hp ?? 5) - dmg);
    const id = npc.npcId!;
    const meta = NPC_META[id];
    audio.play("hit");
    this.camShake = 0.35;
    this.burst(npc.pos.x, npc.pos.y + 1, npc.pos.z, 25, meta.color, 14);
    this.spawnSpill(npc.pos.clone().setY(npc.pos.y + 1.2), 3, false);
    this.score += 300;
    if (npc.hp <= 0) {
      npc.dueling = false;
      npc.koTimer = 28;
      npc.bark = DUEL_WIN_BARKS[id];
      npc.barkT = 8;
      const rel = this.save.social.rel[id];
      rel.wins++;
      const heldRings = this.save.social.npcRings[id] ?? 0;
      if (heldRings > 0) {
        this.spawnSpill(npc.pos.clone().setY(npc.pos.y + 1.2), Math.min(20, heldRings), false);
        this.save.social.npcRings[id] = 0;
        this.notice(`💍 ${NPC_META[id].name} dropped ${heldRings} rings!`, "#ffd23a");
      }
      // Drop an emerald immediately at the duel location.
      for (const [emId, owner] of Object.entries(this.save.social.npcEmeralds)) {
        if (owner !== id) continue;
        delete this.save.social.npcEmeralds[emId];
        const ent = this.ents.find((e) => e.kind === "emerald" && e.id === Number(emId));
        if (ent) { ent.alive = true; ent.obj.visible = true; ent.pos.copy(npc.pos).add(new THREE.Vector3(0, 2, 0)); ent.obj.position.copy(ent.pos); }
      }
      addWorldEvent(this.save.social, `Sonic defeated ${meta.name} in a 1v1 duel!`);
      audio.play("success");
      this.spawnSpill(npc.pos.clone().setY(npc.pos.y + 1.5), 18, false);
      this.toast(`🏆 KNOCKOUT! You beat ${meta.name}'s ass! (Total wins: ${rel.wins})`, "#ffd23a", true);
      if (id === "knuckles" && this.save.social.masterEmerald === "altar") {
        this.toast("💎 Knuckles is dazed! Press [E] at the altar to STEAL THE MASTER EMERALD!", "#27e05a", true);
      }
      if (id === "metal" && !this.save.social.metalReprogrammed) {
        this.toast("🔧 Metal Sonic is stunned! Talk to him or Tails to reprogram him!", "#3fe0ff");
      }
      if (id === "eggman" && this.save.social.warState === "war") {
        this.save.social.warState = "truce";
        this.save.social.rel.eggman.affinity = 0;
        this.save.social.rel.eggman.mood = 0;
        for (const u of [...this.save.social.units]) this.killUnit(u.id, false);
        this.warHadHostiles = false;
        this.notice("🏳️ Eggman was personally defeated. War ended; his affinity reset to 0.", "#7dffb0");
        addWorldEvent(this.save.social, "Sonic defeated Eggman personally and forced an immediate truce.");
      }
      if (id === "eggman") {
        const soc = this.save.social;
        // Eggman loses every emerald on defeat. They scatter visibly at the KO site.
        const drops = [...soc.eggmanEmeralds];
        soc.eggmanEmeralds = [];
        soc.eggmanCarrying = false;
        drops.forEach((emId, i) => {
          const ent = this.ents.find((e) => e.kind === "emerald" && e.id === emId);
          if (!ent) return;
          const a = i / Math.max(1, drops.length) * Math.PI * 2;
          ent.alive = true; ent.obj.visible = true;
          ent.pos.set(npc.pos.x + Math.cos(a) * 4, npc.pos.y + 2, npc.pos.z + Math.sin(a) * 4);
          ent.obj.position.copy(ent.pos);
        });
        if (soc.masterEmerald === "eggman") {
          soc.masterEmerald = "altar"; soc.eggmanHasMaster = false; this.masterGemObj.visible = true;
          this.notice("💎 Eggman dropped the Master Emerald — it returned to the altar!", "#18e858");
        }
        if (drops.length) this.notice(`💠 Eggman dropped ${drops.length} Chaos Emerald(s) where he fell!`, "#ffd23a");
      }
      this.persist();
    } else {
      const pain = ["Guh!", "Tch—lucky hit!", "Not bad, Sonic!", "Is that all you've got?!"];
      npc.bark = pain[npc.hp % pain.length];
      npc.barkT = 2.5;
    }
  }

  tryStealMasterEmerald() {
    const soc = this.save.social;
    if (soc.masterEmerald !== "altar") return;
    const knux = this.ents.find((e) => e.npcId === "knuckles");
    const knuxGuarding = knux && !knux.dueling && (knux.koTimer ?? 0) <= 0 && soc.knucklesTrickedTimer <= 0 && knux.pos.distanceTo(this.tmpV.set(...L.masterAltar)) < 26;
    if (knuxGuarding && knux) {
      this.toast("Knuckles intercepted you: 'HANDS OFF MY MASTER EMERALD!'", "#ff4040", true);
      this.startNpcDuel(knux);
      return;
    }
    soc.masterEmerald = "sonic";
    addWorldEvent(soc, "HEIST! Sonic stole the Master Emerald right off Knuckles' altar!");
    soc.reputation = clamp(soc.reputation - 20, -100, 100);
    soc.rel.knuckles.mood = -3; soc.rel.knuckles.lastAct = "destroy";
    audio.play("emerald");
    this.camShake = 0.6;
    this.boost = 100;
    this.burst(L.masterAltar[0], L.masterAltar[1] + 4, L.masterAltar[2], 70, "#18e858", 18);
    this.toast("💎 YOU STOLE THE MASTER EMERALD! Infinite Boost Aura + Chaos Control [G]!", "#18e858", true);
    if (knux) {
      knux.bark = "WAIT A SECOND... MY MASTER EMERALD?! SONIC, GET BACK HERE!!";
      knux.barkT = 10;
    }
    this.persist();
  }

  useSpecialPower() {
    if (this.specialCd > 0) {
      this.toast(`Special power recharging (${Math.ceil(this.specialCd)}s)`, "#aaa");
      return;
    }
    const soc = this.save.social;
    if (soc.chaosControlUnlocked || soc.sonadowStage >= 1 || soc.masterEmerald === "sonic") {
      this.specialCd = 6;
      this.timeSlowT = 5.5;
      audio.play("super");
      this.camShake = 0.4;
      this.burst(this.p.x, this.p.y + 1, this.p.z, 45, "#3ff0ff", 16);
      // Warp forward along facing direction
      const step = 26;
      const nx = this.p.x + this.facing.x * step;
      const nz = this.p.z + this.facing.z * step;
      const gy = groundAt(nx, nz, this.p.y + 8, true).h;
      this.p.set(nx, Math.max(this.p.y, gy + 0.5), nz);
      this.vel.x = this.facing.x * 68;
      this.vel.z = this.facing.z * 68;
      this.burst(this.p.x, this.p.y + 1, this.p.z, 45, "#ff2050", 16);
      this.toast("⚡ CHAOS CONTROL! Time slowed & warp-boost engaged!", "#3ff0ff", true);
      return;
    }
    if (soc.faction === "eggman") {
      this.specialCd = 7;
      audio.play("boss");
      this.camShake = 0.6;
      let count = 0;
      for (const e of this.ents) {
        if (!e.alive || e.pos.distanceTo(this.p) > 48) continue;
        if (e.kind === "motobug" || e.kind === "buzzer" || e.kind === "rock") {
          this.burst(e.pos.x, e.pos.y + 6, e.pos.z, 30, "#ff2020", 18);
          this.destroyEnt(e);
          count++;
        } else if (e.kind === "npc" && e.dueling) {
          this.hitNpc(e, 2);
          count++;
        }
      }
      this.toast(`🚀 EGG FLEET ORBITAL STRIKE! (${count} targets blasted)`, "#ff4040", true);
      return;
    }
    this.toast("Unlock [G] Special Power by romancing Shadow, stealing the Master Emerald, or uniting with Eggman!", "#ccc");
  }

  // ================= CHALLENGES =================
  startTrial(id: string) {
    if (this.challenge) { this.toast("Finish your current challenge first!", "#ccc"); return; }
    const t = L.trials.find((x) => x.id === id)!;
    this.challenge = { type: "trial", id, name: t.name, t: 0, gate: 0, gates: t.gates.map((g) => new THREE.Vector3(...g)), kills: 0, target: t.gates.length, limit: t.medals[2] * 1.8, medals: t.medals };
    for (const g of this.challenge.gates) { const m = M.buildGate(); m.position.copy(g); this.scene.add(m); this.gateMeshes.push(m); }
    this.ghostRec = [];
    this.ghostData = this.save.ghosts[id] ?? null;
    if (this.ghostData) this.toast("Racing your best-time ghost!", "#bfe6ff");
    this.toast(`${t.name}: GO! ${t.desc}`, "#ffd23a", true);
    audio.play("checkpoint");
    this.boost = 100;
  }
  startBlitz(id: string) {
    if (this.challenge) { this.toast("Finish your current challenge first!", "#ccc"); return; }
    const b = L.blitz.find((x) => x.id === id)!;
    for (const e of this.ents) if ((e.kind === "motobug" || e.kind === "buzzer") && Math.hypot(e.home!.x - b.center[0], e.home!.z - b.center[1]) < b.radius + 30) { e.alive = true; e.obj.visible = true; e.pos.copy(e.home!); }
    this.challenge = { type: "blitz", id, name: b.name, t: 0, gate: 0, gates: [], kills: 0, target: b.target, limit: b.time, center: b.center, radius: b.radius };
    this.toast(`${b.name}: Defeat ${b.target} badniks in ${b.time}s!`, "#ff6060", true);
    audio.play("checkpoint");
    this.boost = 100;
  }
  endChallenge(success: boolean) {
    const c = this.challenge;
    if (!c) return;
    for (const g of this.gateMeshes) this.scene.remove(g);
    this.gateMeshes = [];
    this.challenge = null;
    this.ghost.visible = false;
    if (success && c.type === "trial") {
      const prev = this.save.trials[c.id];
      if ((prev === undefined || c.t < prev) && c.t <= c.medals![2]) this.save.ghosts[c.id] = this.ghostRec.slice();
    }
    this.ghostData = null;
    if (!success) { audio.play("fail"); this.toast(`${c.name} failed. Try again!`, "#ff8080", true); return; }
    audio.play("success");
    if (c.type === "trial") {
      const [g, s, b] = c.medals!;
      const medal = c.t <= g ? "GOLD" : c.t <= s ? "SILVER" : c.t <= b ? "BRONZE" : "";
      const prev = this.save.trials[c.id];
      if (medal) {
        const newBest = prev === undefined || c.t < prev;
        if (newBest) this.save.trials[c.id] = c.t;
        this.toast(`${c.name}: ${fmtTime(c.t)} — ${medal} MEDAL${newBest ? " • NEW RECORD!" : ""}`, medal === "GOLD" ? "#ffd23a" : medal === "SILVER" ? "#e0e6f0" : "#d8925a", true);
        this.score += medal === "GOLD" ? 5000 : medal === "SILVER" ? 3000 : 1500;
        this.refreshCages();
      } else this.toast(`${c.name}: ${fmtTime(c.t)} — too slow for a medal (${fmtTime(b)})`, "#ccc", true);
    } else {
      const prev = this.save.blitz[c.id];
      const newBest = prev === undefined || c.t < prev;
      if (newBest) this.save.blitz[c.id] = c.t;
      this.toast(`${c.name} cleared in ${fmtTime(c.t)}!${newBest ? " NEW RECORD!" : ""}`, "#ff9060", true);
      this.score += 3000;
    }
    this.persist();
  }
  private updateChallenge(dt: number) {
    const c = this.challenge;
    if (!c) return;
    c.t += dt;
    if (c.type === "trial") {
      // ghost record (10 Hz) & playback
      const ri = Math.floor(c.t * 10);
      while (this.ghostRec.length / 3 <= ri) this.ghostRec.push(Math.round(this.p.x * 10) / 10, Math.round(this.p.y * 10) / 10, Math.round(this.p.z * 10) / 10);
      const gd = this.ghostData;
      if (gd && gd.length >= 6) {
        const f = c.t * 10, i = Math.min(Math.floor(f), gd.length / 3 - 2), k = Math.min(1, f - i);
        this.ghost.visible = true;
        const nx = lerp(gd[i * 3], gd[i * 3 + 3], k), ny = lerp(gd[i * 3 + 1], gd[i * 3 + 4], k), nz = lerp(gd[i * 3 + 2], gd[i * 3 + 5], k);
        const dx = gd[i * 3 + 3] - gd[i * 3], dz = gd[i * 3 + 5] - gd[i * 3 + 2];
        this.ghost.position.set(nx, ny, nz);
        if (Math.abs(dx) + Math.abs(dz) > 0.01) this.ghost.rotation.y = Math.atan2(dx, dz);
        this.ghost.rotation.x += dt * 12;
        if (f > gd.length / 3) this.ghost.visible = false;
      }
      const g = c.gates[c.gate];
      this.gateMeshes.forEach((m, i) => { m.visible = i >= c.gate && i <= c.gate + 1; m.scale.setScalar(i === c.gate ? 1 + Math.sin(c.t * 6) * 0.05 : 0.7); m.lookAt(this.p.x, m.position.y, this.p.z); });
      const dx = this.p.x - g.x, dz = this.p.z - g.z;
      if (dx * dx + dz * dz < 64 && Math.abs(this.p.y - g.y - 3) < 14) {
        c.gate++;
        audio.play("gate");
        if (c.gate >= c.gates.length) { this.endChallenge(true); return; }
      }
    } else {
      if (c.kills >= c.target) { this.endChallenge(true); return; }
    }
    if (c.t > c.limit) this.endChallenge(false);
  }
  abortChallenge() { if (this.challenge) this.endChallenge(false); }

  // ================= RINGS =================
  addRings(n: number) {
    if (Math.floor((this.rings + n) / 100) > Math.floor(this.rings / 100)) {
      this.toast(`${Math.floor((this.rings + n) / 100) * 100} RINGS! +1000`, "#ffd23a", true);
      audio.play("success"); this.score += 1000;
    }
    this.rings += n;
    this.save.stats.rings += n;
    this.boost = Math.min(100, this.boost + n * 2.5);
    this.score += 10 * n;
  }
  private collectRings(dt: number) {
    const rad = this.shield ? 7 : 1.9;
    const px = this.p.x, pz = this.p.z;
    const m4 = this.tmpM;
    const rot = this.frame * 0.06;
    this.tmpQ.setFromAxisAngle(this.tmpV.set(0, 1, 0), rot);
    const one = this.tmpV2.set(1, 1, 1);
    const zero = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < this.ringPos.length; i++) {
      const rp = this.ringPos[i];
      if (!this.ringAlive[i]) {
        this.ringTimer[i] -= dt;
        if (this.ringTimer[i] <= 0 && Math.hypot(rp.x - px, rp.z - pz) > 90) { this.ringAlive[i] = true; }
        m4.compose(rp, this.tmpQ, zero);
        this.ringMesh.setMatrixAt(i, m4);
        continue;
      }
      const dx = rp.x - px, dz = rp.z - pz;
      if (dx * dx + dz * dz < 900 && this.state !== "dead") {
        const d = this.segDist(rp);
        if (d < rad) {
          this.ringAlive[i] = false; this.ringTimer[i] = 100;
          this.addRings(1);
          audio.play("ring");
          this.burst(rp.x, rp.y, rp.z, 4, "#fff6a0", 5, 0);
        }
      }
      m4.compose(rp, this.tmpQ, one);
      this.ringMesh.setMatrixAt(i, m4);
    }
    this.ringMesh.instanceMatrix.needsUpdate = true;
  }
  private spawnSpill(at: THREE.Vector3, n: number, lost: boolean) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, sp = 8 + (i % 3) * 3;
      this.spills.push({ pos: at.clone(), vel: new THREE.Vector3(Math.cos(a) * sp, 12 + (i % 2) * 4, Math.sin(a) * sp), life: lost ? 5 : 9, alive: true, lost });
    }
    if (this.spills.length > 64) this.spills.splice(0, this.spills.length - 64);
  }
  private updateSpills(dt: number) {
    const m4 = this.tmpM;
    let k = 0;
    for (const s of this.spills) {
      if (!s.alive) continue;
      s.life -= dt;
      if (s.life <= 0) { s.alive = false; continue; }
      s.vel.y -= 30 * dt;
      s.pos.addScaledVector(s.vel, dt);
      const gh = heightAt(s.pos.x, s.pos.z);
      if (s.pos.y < Math.max(gh, 0) + 0.8) { s.pos.y = Math.max(gh, 0) + 0.8; s.vel.y = Math.abs(s.vel.y) * 0.6; s.vel.x *= 0.8; s.vel.z *= 0.8; }
      const age = (s.lost ? 5 : 9) - s.life;
      if (age > 0.4 && s.pos.distanceTo(this.tmpV.copy(this.p).setY(this.p.y + 1)) < (this.shield ? 7 : 2.2)) { s.alive = false; this.addRings(1); audio.play("ring"); continue; }
      const vis = s.life > 1.5 || Math.floor(s.life * 10) % 2 === 0;
      this.tmpQ.setFromAxisAngle(this.tmpV.set(0, 1, 0), this.frame * 0.2);
      m4.compose(s.pos, this.tmpQ, this.tmpV2.setScalar(vis ? 1 : 0));
      if (k < 64) this.spillMesh.setMatrixAt(k++, m4);
    }
    this.spills = this.spills.filter((s) => s.alive);
    this.spillMesh.count = k;
    this.spillMesh.instanceMatrix.needsUpdate = true;
  }

  // ================= ENTITY UPDATE =================
  private updateEnts(dt: number) {
    const t = this.playTime;
    const px = this.p.x, pz = this.p.z;
    for (const e of this.ents) {
      const dx = e.pos.x - px, dz = e.pos.z - pz;
      const d2 = dx * dx + dz * dz;
      if (!e.alive) {
        if ((e.kind === "motobug" || e.kind === "buzzer" || e.kind === "monitor" || e.kind === "balloon" || e.kind === "rock") && e.timer > 0) {
          e.timer -= dt;
          if (e.timer <= 0) {
            if (d2 > 120 * 120 || e.kind === "balloon") { e.alive = true; e.obj.visible = true; if (e.home) e.pos.copy(e.home); }
            else e.timer = 3;
          }
        }
        continue;
      }
      // Д1 FIX: the 350u LOD cull froze every far-away CHARACTER solid (Amy/Rouge
      // never roamed, Knuckles "stood like a statue"). NPCs are only 12 cheap AI
      // ticks — they stay alive at any distance; props/badniks still cull.
      if (d2 > 350 * 350 && e.kind !== "npc") continue;
      switch (e.kind) {
        case "spring": if (e.timer > 0) { e.timer -= dt; const top = e.obj.getObjectByName("top"); if (top) top.position.y = 0.5 + Math.max(0, e.timer) * 2.3; } break;
        case "dashring": e.obj.rotateZ(dt * 2); break;
        case "monitor": e.obj.rotation.y += dt; break;
        case "bumper": { const s = e.obj.getObjectByName("star"); if (s) s.rotation.y += dt * 3; if (e.timer > 0) { e.timer -= dt; e.obj.scale.setScalar(1 + e.timer); } else e.obj.scale.setScalar(1); break; }
        case "balloon": e.obj.position.y = e.pos.y + Math.sin(t * 2 + e.phase) * 0.4; break;
        case "redring": e.obj.rotation.y += dt * 2; e.obj.position.y = e.pos.y + Math.sin(t * 2 + e.phase) * 0.3; break;
        case "emerald": {
          e.obj.rotation.y += dt * 1.5; e.obj.position.y = e.pos.y + Math.sin(t * 1.5) * 0.4;
          if (e.cage) { const sr = e.cage.getObjectByName("sealRing"); if (sr) sr.rotation.z += dt * 0.4; } // RESTORE: вращение в плоскости печати, не ломая наклон по нормали
          break;
        }
        case "chao": { e.obj.position.y = e.pos.y - 0.8 + Math.abs(Math.sin(t * 3 + e.phase)) * 0.5; e.obj.rotation.y = Math.atan2(px - e.pos.x, pz - e.pos.z); break; }
        case "glyph": { const r = e.obj.getObjectByName("rune"); if (r) { r.rotation.y += dt * 2; r.position.y = 5 + Math.sin(t * 2 + e.phase) * 0.3; } break; }
        case "trial": case "blitz": { const ic = e.obj.getObjectByName("icon"); if (ic) ic.rotation.y += dt * 2; e.obj.visible = !this.challenge; break; }
        case "checkpoint": { if (e.timer > 0) { e.timer -= dt; const b = e.obj.getObjectByName("ball"); if (b) b.parent!.rotation.y += dt * 20; } break; }
        case "npc": {
          if ((e.spinAnimT ?? 0) > 0) {
            // спин-прыжок: дуга к цели + вращение клубком
            e.spinAnimT! -= dt;
            const k = 1 - Math.max(0, e.spinAnimT!) / 0.45;
            const arc = Math.sin(k * Math.PI) * 1.7;
            e.pos.x += (e.lungeX ?? 0) * (dt / 0.45);
            e.pos.z += (e.lungeZ ?? 0) * (dt / 0.45);
            const gyA = Math.max(heightAt(e.pos.x, e.pos.z), 0);
            e.pos.y = gyA + 1 + arc;
            e.obj.position.set(e.pos.x, gyA + arc, e.pos.z);
            e.obj.rotation.x += dt * 24;
            if (e.spinAnimT! <= 0) e.obj.rotation.x = 0;
            break;
          }
          if ((e.policySteerT ?? 0) > 0) { e.policySteerT! -= dt; DBG.tr(e.npcId, "policy-steer"); break; } // ведёт emerald-политика
          // RESTORE v17 (обзор): собеседник останавливается и смотрит на Соника —
          // никакого убегания посреди разговора.
          if (this.dialog?.npc === e) {
            DBG.tr(e.npcId, "in-dialog");
            e.roamTarget = null;
            e.obj.rotation.y += angleDiff(e.obj.rotation.y, Math.atan2(this.p.x - e.pos.x, this.p.z - e.pos.z)) * Math.min(1, dt * 8);
            const gyd = Math.max(heightAt(e.pos.x, e.pos.z), 0);
            e.pos.y = gyd + 1;
            e.obj.position.set(e.pos.x, gyd + Math.abs(Math.sin(t * 2 + e.phase)) * 0.05, e.pos.z);
            break;
          }
          const id = e.npcId!;
          const soc = this.save.social;
          const meta = NPC_META[id];
          // Emerald ownership is visible above every character who keeps one.
          const heldEntry = Object.entries(soc.npcEmeralds).find(([, owner]) => owner === id);
          let heldGem = e.obj.getObjectByName("npcEmerald");
          if (heldEntry) {
            const emId = Number(heldEntry[0]);
            if (!heldGem) {
              heldGem = M.buildEmerald(EM_COLORS[emId % 7]); heldGem.scale.setScalar(0.48); heldGem.name = "npcEmerald"; e.obj.add(heldGem);
            }
            heldGem.position.set(0, 3.5 + Math.sin(t * 3 + e.id) * 0.22, 0);
            heldGem.rotation.y += dt * 2;
          } else if (heldGem) e.obj.remove(heldGem);
          const isNight = this.tod < 0.25 || this.tod > 0.78;
          const sleeper = id === "big" || id === "cream" || id === "tails" || id === "amy" || id === "vector";
          // Everyone except night owls goes home after dark until late morning.
          const curfew = isNight && !e.dueling && id !== "shadow" && id !== "rouge" && soc.companion !== id;
          const barks = e.id % 2 === 0 ? genBarks(id) : OVERHEAD_BARKS[id];
          // RESTORE (обзор): приветствие НАД ГОЛОВОЙ при подходе Соника (с кулдауном).
          e.greetCd = (e.greetCd ?? 0) - dt;
          if (!this.dialog && d2 < 90 && (e.greetCd ?? 0) <= 0 && !e.dueling && (e.koTimer ?? 0) <= 0) {
            const gp = GREETS[id];
            e.bark = gp[(e.id * 5 + Math.floor(t * 0.21)) % gp.length];
            e.barkT = 5.5;
            e.greetCd = 45 + (e.id % 4) * 7;
          }
          e.barkT = (e.barkT ?? 0) - dt;
          if (e.barkT <= 0 && !e.dueling && (e.koTimer ?? 0) <= 0) {
            // RESTORE (обзор): пауза 3–7 c между репликами — не сплошной поток.
            e.barkPause = (e.barkPause ?? (2.5 + (e.id % 4))) - dt;
            if (e.barkPause <= 0) {
              e.barkPause = 3 + ((e.id * 13) % 40) / 10;
              if (curfew || (isNight && sleeper)) {
                const zz = ["Zzz...", "*yawn* Five more minutes...", "Zzz... chili dogs...", "Mmh... so sleepy...", "Zzz... *snore*"];
                e.bark = zz[(e.id + Math.floor(t * 0.1)) % zz.length];
              } else if (isNight && (id === "shadow" || id === "rouge")) {
                const owl = ["The night suits me.", "Best hours of the day.", "Stars are out. Good.", "Night patrol continues.", "The moon keeps quiet company."];
                e.bark = owl[(e.id + Math.floor(t * 0.1)) % owl.length];
              } else {
                // Разнообразие: реплики о СОБЫТИЯХ мира + пул фраз + генерённые темы.
                const ev = soc.worldEvents[0];
                const roll = (Math.floor(t * 0.13) + e.id) % 10;
                if (ev && roll < 2) {
                  const pre: Partial<Record<NPCId, string>> = {
                    knuckles: "Hmph. Everyone's talking:", rouge: "Hot gossip, sugar:", shadow: "...News travels:",
                    eggman: "The island whispers:", tails: "Radar log says:", amy: "Did you HEAR?",
                    vector: "Word on the street:", cream: "Everyone's saying:", big: "Froggy told me:",
                    blaze: "The wind carried news:", silver: "The future mentioned:", metal: "DATA FEED:",
                  };
                  e.bark = `${pre[id] ?? "Heard the news?"} ${ev.length > 64 ? ev.slice(0, 61) + "…" : ev}`;
                } else if (roll < 5) {
                  const gp = GREETS[id];
                  e.bark = gp[(e.id * 3 + Math.floor(t * 0.07)) % gp.length];
                } else {
                  e.bark = barks[Math.floor(t * 0.12 + e.id) % barks.length];
                }
              }
              e.barkT = 8 + (e.id % 5);
            }
          }

          // 1. Knocked out state after losing a duel
          if ((e.koTimer ?? 0) > 0) {
            DBG.tr(id, "knocked-out");
            e.koTimer! -= dt;
            e.obj.rotation.y += dt * 8;
            e.obj.rotation.z = 0.45;
            e.pos.y = Math.max(heightAt(e.pos.x, e.pos.z), 0) + 1;
            e.obj.position.set(e.pos.x, e.pos.y - 1, e.pos.z);
            if (e.koTimer! <= 0) {
              e.obj.rotation.z = 0;
              e.hp = e.maxHp ?? meta.maxHp;
              e.bark = "Ugh... I woke up back home. Everything I carried is gone.";
              e.barkT = 7;
              // Death/KO respawn is the explicit exception to no-warp travel.
              const home = this.structs.find((st) => st.s.kind === "house" && st.s.owner === id)?.s;
              const spawn = home ?? e.home!;
              e.pos.set(spawn.x, heightAt(spawn.x, spawn.z) + 1, spawn.z);
              e.obj.position.copy(e.pos).add(new THREE.Vector3(0, -1, 0));
              e.visitTarget = null; e.roamTarget = null;
            }
            break;
          }
          e.obj.rotation.z = 0;

          // Autonomous construction owns the builder's movement until the job is done.
          if (soc.buildJobs.some((j) => j.owner === id)) { DBG.tr(id, "building"); break; }

          // 1b. ANY character fights an Egg machine they can see, wherever they are.
          if (id !== "eggman" && id !== "metal" && soc.faction !== "eggman") {
            const threat = soc.units.find((u) => Math.hypot(u.x - e.pos.x, u.z - e.pos.z) < 30);
            if (threat) {
              DBG.tr(id, "fight-eggunit");
              const td = Math.hypot(threat.x - e.pos.x, threat.z - e.pos.z);
              if (td > 4.5) this.escortWalk(e, threat.x, threat.z, meta.speed * 0.85, dt);
              else {
                e.attackCd = (e.attackCd ?? 1) - dt;
                if (e.attackCd <= 0) {
                  e.attackCd = 1.4;
                  threat.hp -= Math.max(4, Math.round(meta.maxHp * 1.6));
                  this.burst(threat.x, threat.y + 2, threat.z, 12, meta.color, 9);
                  audio.play("hit");
                  e.bark = ["Take that!", "Not on my watch!", "Get away from here!", "You picked the wrong island!"][e.id % 4];
                  e.barkT = 3;
                  if (threat.hp <= 0) { this.killUnit(threat.id, false); e.bark = "Scrap metal!"; e.barkT = 5; }
                }
              }
              const fgy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
              e.pos.y = fgy + 1;
              e.obj.position.set(e.pos.x, fgy + Math.abs(Math.sin(t * 9 + e.id)) * 0.22, e.pos.z);
              break;
            }
          }

          // Characters collect rings they physically run through. They drop these on KO.
          if (this.frame % 6 === e.id % 6) {
            for (let ri = 0; ri < this.ringPos.length; ri++) {
              if (!this.ringAlive[ri] || this.ringPos[ri].distanceTo(e.pos) > 2.4) continue;
              this.ringAlive[ri] = false; this.ringTimer[ri] = 80;
              soc.npcRings[id] = (soc.npcRings[id] ?? 0) + 1;
              if ((e.barkT ?? 0) <= 0) { e.bark = `Ring! I've got ${soc.npcRings[id]} now.`; e.barkT = 3; }
              break;
            }
          }

          // 2. Knuckles enraged auto-aggro if Sonic stole the Master Emerald and is nearby!
          if (id === "knuckles" && soc.masterEmerald === "sonic" && !soc.framedForEmerald && soc.knucklesTrickedTimer <= 0 && !e.dueling && d2 < 48 * 48 && !this.dialog) {
            this.startNpcDuel(e);
            e.bark = "THERE YOU ARE, THIEF! GIVE BACK MY MASTER EMERALD!!";
            e.barkT = 6;
          }

          // 3. Live 3D Duel AI ("Beat their ass" mode!)
          if (e.dueling) {
            DBG.tr(id, "duel");
            if (d2 > 140 * 140 || this.state === "dead") {
              e.dueling = false;
              break;
            }
            const slow = this.timeSlowT > 0 ? 0.25 : 1;
            const d = Math.sqrt(d2) || 1;
            const dirX = (px - e.pos.x) / d, dirZ = (pz - e.pos.z) / d;
            const moveSpd = meta.speed * slow;
            // Circle & rush Sonic
            const strafe = Math.sin(t * 2.5 + e.id) * 0.55;
            const vx = (dirX + -dirZ * strafe) * moveSpd;
            const vz = (dirZ + dirX * strafe) * moveSpd;
            if (d > 2.4) {
              e.pos.x += vx * dt;
              e.pos.z += vz * dt;
            }
            const gy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
            const hop = Math.abs(Math.sin(t * 7 + e.id)) * 1.4;
            e.pos.y = gy + 1 + hop;
            e.obj.position.set(e.pos.x, gy + hop, e.pos.z);
            e.obj.rotation.y = Math.atan2(dirX, dirZ);
            e.attackCd = (e.attackCd ?? 1.5) - dt * slow;
            if (e.attackCd <= 0 && d < 50) {
              e.attackCd = 1.6;
              this.fireShot(e.pos.clone().setY(e.pos.y + 0.6));
              if (id === "shadow" || id === "blaze" || id === "silver" || id === "eggman") {
                this.fireShot(e.pos.clone().setY(e.pos.y + 1.4));
              }
            }
            break;
          }

          // 4. Companion Mode (follows Sonic around the zone & fights enemies!)
          if (soc.companion === id) {
            DBG.tr(id, "companion");
            const behindX = px - this.facing.x * 3.8 + this.facing.z * 1.8;
            const behindZ = pz - this.facing.z * 3.8 - this.facing.x * 1.8;
            const cdx = behindX - e.pos.x, cdz = behindZ - e.pos.z;
            const cd = Math.hypot(cdx, cdz);
            if (cd > 2.2) {
              // Companions RUN to catch up — they never teleport unless truly stuck.
              const step = Math.min(cd, Math.max(cd > 40 ? 68 : 28, this.vel.length() * 1.08) * dt);
              const before = e.pos.x + e.pos.z;
              e.pos.x += (cdx / cd) * step;
              e.pos.z += (cdz / cd) * step;
              e.obj.rotation.y = Math.atan2(cdx, cdz);
              e.stuckT = cd > 60 && Math.abs(e.pos.x + e.pos.z - before) < 0.001 ? (e.stuckT ?? 0) + dt : 0;
              if ((e.stuckT ?? 0) > 6) {   // only then: a stuck teleport
                e.pos.set(behindX, this.p.y + 1, behindZ);
                e.stuckT = 0;
                this.burst(e.pos.x, e.pos.y, e.pos.z, 12, meta.color, 8);
                e.bark = "Terrain snag! Caught up, Sonic!"; e.barkT = 5;
              }
            } else {
              e.stuckT = 0;
              e.obj.rotation.y += angleDiff(e.obj.rotation.y, Math.atan2(px - e.pos.x, pz - e.pos.z)) * Math.min(1, dt * 6);
            }
            const cgy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
            e.pos.y = Math.max(cgy + 1, this.p.y + 1);
            e.obj.position.set(e.pos.x, e.pos.y - 1 + Math.abs(Math.sin(t * 8)) * 0.2, e.pos.z);

            // Companion auto-assists against nearby badniks.
            e.attackCd = (e.attackCd ?? 2) - dt;
            if (e.attackCd <= 0) {
              const badnik = this.ents.find((b) => b.alive && (b.kind === "motobug" || b.kind === "buzzer") && b.pos.distanceTo(e.pos) < 22);
              if (badnik && soc.faction !== "eggman") {
                e.attackCd = 2.4;
                this.burst(badnik.pos.x, badnik.pos.y, badnik.pos.z, 20, meta.color, 12);
                this.destroyEnt(badnik);
                e.bark = "Got your back, Sonic!"; e.barkT = 3;
              }
            }
            break;
          }

          // 5. Tricked Knuckles sprinting away to the decoy.
          if (id === "knuckles" && soc.knucklesTrickedTimer > 0) {
            DBG.tr(id, "decoy-sprint");
            const decoyX = e.home!.x - 65, decoyZ = e.home!.z + 55;
            this.escortWalk(e, decoyX, decoyZ, 18, dt);
            const gy = heightAt(e.pos.x, e.pos.z);
            e.pos.y = gy + 1;
            e.obj.position.set(e.pos.x, gy + Math.abs(Math.sin(t * 12)) * 0.3, e.pos.z);
            e.bark = `Where are they?! Nobody tricks Knuckles! (${Math.ceil(soc.knucklesTrickedTimer)}s)`;
            e.barkT = 2;
            break;
          }

          // 6a. Social visit: walk over to another character to chat or trade
          if (e.visitTarget && (e.visitT ?? 0) > 0) {
            DBG.tr(id, "visit-walk");
            e.visitT! -= dt;
            const tgt = (e.visitT! > 8 ? e.visitTarget : e.home) ?? e.home!;
            const arrived = this.escortWalk(e, tgt.x, tgt.z, meta.speed * 0.42, dt);
            if (arrived) {
              const other = this.ents.find((o) => o !== e && o.kind === "npc" && o.npcId && o.npcId !== id && o.pos.distanceTo(e.pos) < 10);
              if (other && (e.barkT ?? 0) <= 0 && Math.random() < 0.02) {
                e.bark = `Hey ${NPC_META[other.npcId!].name}! See anything good today?`;
                e.barkT = 8;
                this.pendingReply = { ent: other, text: `Not much — you?`, t: 2.6 };
              }
            }
            const vgy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
            e.pos.y = vgy + 1;
            e.obj.position.set(e.pos.x, vgy + Math.abs(Math.sin(t * 7)) * 0.22, e.pos.z);
            if (e.visitT! <= 0) { e.visitTarget = null; }
            break;
          }

          // 6a2. A built home changes the resident's routine.
          const ownedHouse = this.structs.find((st) => st.s.kind === "house" && st.s.owner === id);
          if (ownedHouse && !e.dueling) {
            DBG.tr(id, "own-house");
            const homeShift = isNight || (Math.floor(t / 75 + e.id) % 4 === 0);
            const tx = homeShift ? ownedHouse.s.x + (isNight ? -3 : 2.5) : e.home!.x;
            const tz = homeShift ? ownedHouse.s.z + (isNight ? -1.2 : -1) : e.home!.z;
            const arrived = this.escortWalk(e, tx, tz, meta.speed * (isNight ? 0.27 : 0.39), dt);
            const floor = Math.max(heightAt(e.pos.x, e.pos.z), ownedHouse.s.y + (arrived ? 0.38 : 0));
            e.pos.y = floor + 1;
            e.obj.position.set(e.pos.x, floor + (arrived ? 0 : Math.abs(Math.sin(t * 8 + e.id)) * 0.2), e.pos.z);
            if (isNight && arrived) { e.obj.rotation.z = 1.25; e.obj.position.y -= 0.55; e.bark = "Zzz... finally home..."; e.barkT = 5; }
            else {
              e.obj.rotation.z = 0;
              if (arrived && (e.barkT ?? 0) < 3) { e.bark = "Making tea at home. Come in, Sonic!"; e.barkT = 8; }
            }
            break;
          }

          // 6b. Night curfew: walk home and sleep until late morning.
          // Eggman's "home" at night is his base, if he has one.
          if (curfew && id === "eggman" && !soc.buildJobs.some((j) => j.owner === "eggman")) {
            const base = soc.structures.find((s) => s.kind === "base" && s.owner === "eggman" && s.built);
            if (base) {
              const arrived = this.escortWalk(e, base.x + 8, base.z + 8, 13, dt);
              if (arrived) {
                const wy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
                e.pos.y = wy + 1;
                e.obj.position.set(e.pos.x, wy - 0.4, e.pos.z);
                e.obj.rotation.z = 1.1;
                e.bark = "Zzz... dreaming of conquest..."; e.barkT = 6;
                break;
              }
              e.obj.rotation.z = 0;
              break;
            }
          }
          if (curfew && e.home) {
            DBG.tr(id, "curfew-home");
            const arrived = this.escortWalk(e, e.home.x, e.home.z, meta.speed * 0.3, dt);
            if (arrived) {
              const wy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
              e.pos.y = wy + 1;
              e.obj.rotation.z = 1.35;
              e.obj.position.set(e.pos.x, wy - 0.5 + Math.sin(t * 1.2 + e.phase) * 0.04, e.pos.z);
              break;
            }
          }
          if (!e.dueling) e.obj.rotation.z = 0;

          // 6c. Personality roaming: homebodies stay put unless their home is attacked
          // or they are hunting emeralds; everyone else wanders (daytime only).
          if (!e.dueling && (e.koTimer ?? 0) <= 0 && !this.dialog) {
            const homebody = id === "tails" || id === "big" || id === "knuckles" || id === "cream";
            const masterHunt = soc.masterEmerald !== "altar" && (id === "knuckles" || id === "rouge");
            // RESTORE v17 (обзор, Наклз-дезертир): охота за чаос-изумрудами — только Руж;
            // Наклз 90–95% времени НА посту у Master Emerald (уходит лишь при атаке
            // рядом или если сам Master украден).
            const emeraldHunt = (id === "rouge") &&
              this.ents.some((en) => en.kind === "emerald" && en.alive && !this.save.emeralds[en.id] && !soc.npcEmeralds[String(en.id)]);
            const nearbyAttack = soc.units.some((u) => e.home && Math.hypot(u.x - e.home.x, u.z - e.home.z) < 160);
            const allowedOut = !homebody || nearbyAttack || masterHunt || emeraldHunt;
            const wander = this.frame % 900 === e.id % 900;
            if (wander && soc.companion !== id && allowedOut && !isNight && !e.roamTarget) {
              if (masterHunt && (soc.masterEmerald === "eggman" || soc.masterEmerald === "rouge" || soc.masterEmerald === "shadow")) {
                const holder = this.ents.find((o) => o.npcId === (soc.masterEmerald as NPCId));
                const hx = holder?.pos.x ?? this.ents.find((o) => o.npcId === "eggman")?.pos.x ?? 0;
                const hz = holder?.pos.z ?? this.ents.find((o) => o.npcId === "eggman")?.pos.z ?? 0;
                e.roamTarget = { x: hx + 6, z: hz + 6 };
                e.roamT = 70;
                e.bark = id === "knuckles" ? "That's MY Emerald... I can feel it. Coming for it." : "Wherever that big rock went... I'm taking it first.";
                e.barkT = 8;
              } else if (emeraldHunt && Math.random() < 0.6) {
                const free = this.ents.find((en) => en.kind === "emerald" && en.alive && !this.save.emeralds[en.id] && !soc.npcEmeralds[String(en.id)] && !this.emeraldGuards(en.id));
                if (free) { e.roamTarget = { x: free.pos.x, z: free.pos.z }; e.roamT = 60; }
              } else if (id === "amy" && Math.random() < 0.75) {
                // Д1 (вердикт владельца): Эми роумит, «но не много» — больше половины
                // шансов она пропускает и остаётся у дома.
              } else {
                const range = id === "rouge" ? 420 : id === "amy" ? 150 : 320;
                // Rouge roams the corridor between her own post and Knuckles' altar.
                // Amy keeps her walks short and close to her own place.
                const anchorX = id === "rouge" ? -11 : id === "amy" ? (e.home?.x ?? 0) : 0;
                const anchorZ = id === "rouge" ? -324 : id === "amy" ? (e.home?.z ?? 0) : 0;
                const a = Math.random() * Math.PI * 2, dd = 60 + Math.random() * range;
                e.roamTarget = { x: clamp(anchorX + Math.cos(a) * dd, -950, 950), z: clamp(anchorZ + Math.sin(a) * dd, -950, 950) };
                e.roamT = 40;
                if (Math.random() < 0.35) {
                  const others = this.ents.filter((o) => o.kind === "npc" && o.npcId && o.npcId !== id && !o.dueling);
                  if (others.length) {
                    const other = others[Math.floor(Math.random() * others.length)];
                    e.roamTarget = { x: other.pos.x + 3, z: other.pos.z + 3 };
                    e.roamT = 55;
                    e.bark = `I'm going to see ${NPC_META[other.npcId!].name}.`; e.barkT = 6;
                  }
                }
              }
            }
            if (e.roamTarget) {
              e.roamT! -= dt;
              DBG.tr(id, "roam-walk");
              const arrived = this.escortWalk(e, e.roamTarget.x, e.roamTarget.z, meta.speed * 0.5, dt);
              if (arrived || (e.roamT ?? 0) <= 0) {
                const found = this.ents.find((en) => en.kind === "emerald" && en.alive && !this.save.emeralds[en.id] &&
                  !soc.npcEmeralds[String(en.id)] && en.pos.distanceTo(e.pos) < 14);
                if (found && !this.emeraldGuards(found.id) && !this.isSealed(found.id)) {
                  const fid = found.id;
                  const spec = L.emeralds.find((s) => s.id === fid);
                  const banksIt = id === "silver" || id === "cream" || id === "vector" || id === "tails";
                  found.alive = false; found.obj.visible = false;
                  soc.npcEmeralds[String(fid)] = id;
                  e.bark = banksIt
                    ? `Found the ${spec?.name}! I'll take it to Emerald Plaza.`
                    : `A Chaos Emerald, all mine! ${spec?.name} stays with me, Sonic.`;
                  e.barkT = 14;
                  this.notice(`✨ ${NPC_META[id].name} claimed the ${spec?.name} — ${banksIt ? "walking it to the plaza" : "keeping it"}.`, "#9fd8ff");
                  addWorldEvent(soc, `${NPC_META[id].name} found and claimed a Chaos Emerald before Sonic.`);
                  this.persist();
                } else {
                  const locked = found ? L.emeralds.find((s) => s.id === found.id)?.name : null;
                  if (locked && (e.barkT ?? 0) <= 0) { e.bark = `The ${locked} is sealed... wish I could open it.`; e.barkT = 8; }
                }
                e.roamTarget = null;
              }
              const rgy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
              e.pos.y = rgy + 1;
              e.obj.position.set(e.pos.x, rgy + Math.abs(Math.sin(t * 7 + e.id)) * 0.2, e.pos.z);
              break;
            }
          }

          // 6d. Standard patrol / idle around home
          const near = d2 < 140;
          DBG.tr(id, near ? "idle-near-sonic" : "patrol-home");
          if (!near && e.home) {
            const patrolR = id === "knuckles" ? 2.5 : 5.5;
            const tx = e.home.x + Math.cos(t * 0.35 + e.phase) * patrolR;
            const tz = e.home.z + Math.sin(t * 0.35 + e.phase) * patrolR;
            // RESTORE v17 (Г5): the old exponential lerp yanked an NPC home over ANY
            // distance in ~a second — after every roam trip (added with the roam
            // mechanic) they visibly "teleported" back. Far away they now WALK at
            // leg speed; the soft lerp only smooths the last few metres of orbiting.
            const hdx = tx - e.pos.x, hdz = tz - e.pos.z, hdl = Math.hypot(hdx, hdz);
            if (hdl > 12) {
              const sp = meta.speed * 0.55;
              e.pos.x += (hdx / hdl) * sp * dt;
              e.pos.z += (hdz / hdl) * sp * dt;
            } else {
              e.pos.x = lerp(e.pos.x, tx, dt * 1.5);
              e.pos.z = lerp(e.pos.z, tz, dt * 1.5);
            }
          }
          const gy = Math.max(heightAt(e.pos.x, e.pos.z), 0);
          e.pos.y = gy + 1;
          const target = near ? Math.atan2(px - e.pos.x, pz - e.pos.z) : Math.atan2(Math.cos(t * 0.35 + e.phase), -Math.sin(t * 0.35 + e.phase));
          e.obj.rotation.y += angleDiff(e.obj.rotation.y, target) * Math.min(1, dt * 4);
          e.obj.position.set(e.pos.x, gy + Math.abs(Math.sin(t * 2.5 + e.phase)) * (near ? 0.15 : 0.06), e.pos.z);
          e.obj.traverse((o) => { if (o.name === "tail") o.rotation.y = Math.sin(t * 8) * 0.5; });
          break;
        }
        case "motobug": {
          const slow = this.timeSlowT > 0 ? 0.2 : 1;
          const d = Math.sqrt(d2);
          let tx: number, tz: number, sp: number;
          // Installation guards hold a tight perimeter and only chase Sonic when he
          // actually steps onto the structure they were posted to defend.
          const post = e.guardOf !== undefined ? this.structs.find((st) => st.s.id === e.guardOf) : undefined;
          if (post) {
            const nearPost = Math.hypot(this.p.x - post.s.x, this.p.z - post.s.z) < 26;
            const anchorX = post.s.x + Math.cos(e.phase) * 8, anchorZ = post.s.z + Math.sin(e.phase) * 8;
            if (nearPost && this.state !== "dead" && this.save.social.faction !== "eggman") { tx = px; tz = pz; sp = 13 * slow; }
            else { tx = anchorX; tz = anchorZ; sp = 4 * slow; }
            if (nearPost && this.grounded && d < 2.4) this.hurt(e.pos);
          } else if (d < 30 && this.state !== "dead" && this.save.social.faction !== "eggman") { tx = px; tz = pz; sp = 11 * slow; }
          else { const a = t * 0.4 + e.phase; tx = e.home!.x + Math.cos(a) * 9; tz = e.home!.z + Math.sin(a) * 9; sp = 5 * slow; }
          const mx = tx - e.pos.x, mz = tz - e.pos.z; const ml = Math.hypot(mx, mz);
          if (ml > 0.5) { e.pos.x += (mx / ml) * sp * dt; e.pos.z += (mz / ml) * sp * dt; e.obj.rotation.y = Math.atan2(mx, mz); }
          if (!post && Math.hypot(e.pos.x - e.home!.x, e.pos.z - e.home!.z) > 60) { e.pos.x = lerp(e.pos.x, e.home!.x, dt); e.pos.z = lerp(e.pos.z, e.home!.z, dt); }
          e.pos.y = Math.max(heightAt(e.pos.x, e.pos.z), 0) + 0.2;
          e.obj.position.copy(e.pos); e.obj.position.y -= 0.2 - Math.abs(Math.sin(t * 12 + e.phase)) * 0.1;
          e.pos.y += 1;
          break;
        }
        case "buzzer": {
          const slow = this.timeSlowT > 0 ? 0.2 : 1;
          const hx = e.home!.x + Math.sin(t * 0.6 + e.phase) * 7, hz = e.home!.z + Math.cos(t * 0.45 + e.phase) * 7;
          e.pos.set(hx, e.home!.y + Math.sin(t * 2 + e.phase) * 0.6, hz);
          e.obj.position.copy(e.pos);
          const d = Math.sqrt(d2);
          e.obj.rotation.y = d < 45 ? Math.atan2(px - e.pos.x, pz - e.pos.z) : t * 0.5 + e.phase;
          e.obj.children.forEach((c) => { if (c.name === "wing") c.rotation.y = Math.sin(t * 40) * 0.4; });
          e.shootT! -= dt * slow;
          if (d < 45 && e.shootT! <= 0 && this.state !== "dead" && this.save.social.faction !== "eggman") { e.shootT = 3.2; this.fireShot(e.pos); }
          break;
        }
        case "orb": {
          e.obj.getWorldPosition(e.pos);
          break;
        }
      }
    }
  }

  private fireShot(from: THREE.Vector3) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: "#ff4020" }));
    m.position.copy(from);
    this.scene.add(m);
    const target = this.tmpV.copy(this.p).setY(this.p.y + 1).addScaledVector(this.vel, 0.3);
    const vel = target.sub(from).normalize().multiplyScalar(26);
    this.shots.push({ mesh: m, pos: from.clone(), vel: vel.clone(), life: 3 });
  }
  private updateShots(dt: number) {
    for (const s of this.shots) {
      s.life -= dt;
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      s.mesh.rotation.x += dt * 10;
      if (s.pos.distanceTo(this.tmpV.copy(this.p).setY(this.p.y + 1)) < 1.3) {
        if (this.attacking() && this.state === "homing") { s.life = 0; }
        else { this.hurt(s.pos); s.life = 0; }
      }
      if (s.pos.y < heightAt(s.pos.x, s.pos.z)) s.life = 0;
      if (s.life <= 0) this.scene.remove(s.mesh);
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  // ================= GUARDIAN (Egg Colossus) =================
  private updateGuardian(dt: number) {
    const g = this.guardian;
    if (!this.save.social.colossusReady && g.state !== "dead") {
      g.active = false;
      g.obj.visible = false;
      g.orbs.forEach((o) => { o.alive = false; o.obj.visible = false; });
      if (g.wave) { this.scene.remove(g.wave); g.wave = null; }
      return;
    }
    const d = Math.hypot(this.p.x - g.home.x, this.p.z - g.home.z);
    const t = this.playTime;
    const legs = g.obj.userData.legs as THREE.Group[];
    if (!g.active) {
      if (d < L.guardian.radius && this.state !== "dead" && !g.dead) {
        g.active = true; g.hp = 3; g.state = "walk"; g.fightT = 0; g.cd = 2; g.dead = false;
        g.obj.visible = true; g.orbs.forEach((o) => { o.alive = true; o.obj.visible = true; });
        audio.play("boss"); this.toast("WARNING: Egg Colossus approaching!", "#ff4040", true);
        this.camShake = 0.6;
      } else {
        g.obj.visible = true;
        g.pos.lerp(g.home, dt * 0.5);
        g.obj.position.copy(g.pos);
        legs.forEach((l, i) => (l.rotation.x = Math.sin(t + i * Math.PI) * 0.05));
        g.orbs.forEach((o) => { o.alive = !g.dead; o.obj.visible = !g.dead; });
        return;
      }
    }
    if (d > L.guardian.radius + 90 || this.state === "dead") {
      g.active = false; g.state = "idle";
      if (g.wave) { this.scene.remove(g.wave); g.wave = null; }
      if (g.dead || this.state === "dead") { g.dead = false; g.obj.rotation.set(0, 0, 0); g.pos.copy(g.home); g.obj.position.copy(g.pos); g.orbs.forEach((o) => { o.alive = true; o.obj.visible = true; }); }
      return;
    }
    if (g.state === "dead") {
      g.t += dt;
      g.obj.rotation.z = Math.min(1.4, g.t * 0.8);
      g.obj.position.y = g.pos.y - Math.min(4, g.t * 2);
      if (this.frame % 5 === 0 && g.t < 2.5) { this.burst(g.pos.x + Math.sin(g.t * 7) * 4, g.pos.y + 8, g.pos.z + Math.cos(g.t * 5) * 4, 20, "#ff9040", 14); audio.play("hit"); }
      if (g.t > 4 && !this.save.social.colossusReady) { g.state = "idle"; g.active = false; g.obj.visible = false; }
      return;
    }
    g.fightT += dt;
    const toP = this.tmpV.set(this.p.x - g.pos.x, 0, this.p.z - g.pos.z);
    const dp = toP.length();
    const targetYaw = Math.atan2(toP.x, toP.z);
    g.yaw += angleDiff(g.yaw, targetYaw) * Math.min(1, dt * (g.state === "walk" ? 1.5 : 0.3));
    g.obj.rotation.set(0, g.yaw, 0);
    g.cd -= dt;
    if (g.state === "walk") {
      if (dp > 10) { g.pos.x += Math.sin(g.yaw) * 7 * dt; g.pos.z += Math.cos(g.yaw) * 7 * dt; }
      const fromHome = Math.hypot(g.pos.x - g.home.x, g.pos.z - g.home.z);
      if (fromHome > 80) { g.pos.x = lerp(g.pos.x, g.home.x, dt); g.pos.z = lerp(g.pos.z, g.home.z, dt); }
      legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 4 + i * Math.PI) * 0.4));
      g.pos.y = g.home.y;
      if (g.cd <= 0 && dp < 40) { g.state = "stomp"; g.t = 0; }
    } else if (g.state === "stomp") {
      g.t += dt;
      const jumpH = g.t < 1.0 ? Math.sin((g.t / 1.0) * Math.PI) * 10 : 0;
      g.pos.y = g.home.y + jumpH;
      if (g.t >= 1.0 && !g.wave) {
        audio.play("land"); this.camShake = 0.8;
        this.burst(g.pos.x, g.home.y + 0.5, g.pos.z, 40, "#d8c8a0", 20);
        g.wave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.5, 4, 40), new THREE.MeshBasicMaterial({ color: "#ff6a3a", transparent: true, opacity: 0.85 }));
        g.wave.rotation.x = Math.PI / 2;
        g.wave.position.set(g.pos.x, g.home.y + 0.6, g.pos.z);
        this.scene.add(g.wave);
        g.waveR = 1;
      }
      if (g.t > 2.2) { g.state = "walk"; g.cd = 3.5 - (3 - g.hp) * 0.6; }
    } else if (g.state === "stagger") {
      g.t += dt;
      g.obj.rotation.x = Math.sin(g.t * 20) * 0.05;
      if (g.t > 1.6) { g.state = "walk"; }
    }
    if (g.wave) {
      g.waveR += dt * 26;
      g.wave.scale.set(g.waveR, g.waveR, 1);
      (g.wave.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 - g.waveR / 60);
      const pd = Math.hypot(this.p.x - g.wave.position.x, this.p.z - g.wave.position.z);
      if (Math.abs(pd - g.waveR) < 1.6 && this.p.y < g.home.y + 1.5 && this.state === "normal") this.hurt(g.wave.position);
      if (g.waveR > 55) { this.scene.remove(g.wave); g.wave = null; }
    }
    g.obj.position.copy(g.pos);
    const bd = Math.hypot(this.p.x - g.pos.x, this.p.z - g.pos.z);
    if (bd < 4.5 && this.p.y < g.pos.y + 14 && this.state === "normal") {
      const nx = (this.p.x - g.pos.x) / (bd || 1), nz = (this.p.z - g.pos.z) / (bd || 1);
      this.p.x = g.pos.x + nx * 4.6; this.p.z = g.pos.z + nz * 4.6;
      if (!this.attacking()) this.hurt(g.pos);
    }
    g.orbs.forEach((o) => { if (o.alive) { const s = 1 + Math.sin(t * 8) * 0.15; o.obj.scale.setScalar(s); } });
  }
  private hitGuardian(orb: Ent) {
    const g = this.guardian;
    if (!orb.alive || g.state === "dead") return;
    orb.alive = false; orb.obj.visible = false;
    g.hp--;
    audio.play("hit"); this.camShake = 0.6;
    this.burst(orb.pos.x, orb.pos.y, orb.pos.z, 40, "#ff2a6a", 16);
    this.score += 2000;
    if (g.hp <= 0) {
      g.state = "dead"; g.t = 0; g.dead = true;
      audio.play("boss");
      const first = !this.save.guardian;
      this.save.guardian = true;
      this.save.social.colossusReady = false;
      const best = this.save.guardianBest;
      if (!best || g.fightT < best) this.save.guardianBest = g.fightT;
      this.toast(`Egg Colossus destroyed! ${fmtTime(g.fightT)}${!best || g.fightT < best ? " NEW RECORD" : ""}`, "#ffd23a", true);
      if (first) this.toast("The Red Emerald's seal is broken!", "#ff3040", true);
      this.spawnSpill(g.pos.clone().setY(g.pos.y + 10), 30, false);
      this.refreshCages(); this.persist();
    } else { g.state = "stagger"; g.t = 0; }
    this.vel.set(-this.facing.x * 10, 22, -this.facing.z * 10);
    this.jumpCount = 1;
  }

  // ================= CYLOOP =================
  private updateCyloop(dt: number) {
    const held = this.input.held.cyloop && this.state !== "dead" && this.state !== "homing";
    if (!held) { if (this.loopPts.length) this.clearLoop(); }
    else {
      this.loopTimer += dt;
      const last = this.loopPts[this.loopPts.length - 1];
      const cur = this.p.clone();
      if (!last || last.distanceTo(cur) > 1.6) {
        if (this.loopPts.length >= 3) {
          for (let i = 0; i < this.loopPts.length - 3; i++) {
            const a = this.loopPts[i], b = this.loopPts[i + 1];
            const tt = segIntersect(last.x, last.z, cur.x, cur.z, a.x, a.z, b.x, b.z);
            if (tt >= 0) {
              const poly = this.loopPts.slice(i + 1).map((q) => ({ x: q.x, z: q.z }));
              poly.push({ x: cur.x, z: cur.z });
              this.cyloopClosed(poly);
              this.clearLoop();
              return;
            }
          }
        }
        this.loopPts.push(cur);
        if (this.loopPts.length > 299) this.loopPts.shift();
      }
      const pos = this.loopMesh.geometry.getAttribute("position") as THREE.BufferAttribute;
      const n = this.loopPts.length;
      for (let i = 0; i < n; i++) {
        const q = this.loopPts[i];
        pos.setXYZ(i * 2, q.x, q.y + 0.1, q.z);
        pos.setXYZ(i * 2 + 1, q.x, q.y + 1.6, q.z);
      }
      pos.needsUpdate = true;
      this.loopMesh.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6));
      if (this.frame % 3 === 0) this.burst(this.p.x, this.p.y + 1, this.p.z, 1, "#5fe8ff", 2, 0);
    }
    if (this.loopFlash) {
      this.loopFlashT -= dt;
      const m = this.loopFlash.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0, this.loopFlashT);
      this.loopFlash.scale.y = 1 + (1 - this.loopFlashT) * 6;
      if (this.loopFlashT <= 0) { this.scene.remove(this.loopFlash); this.loopFlash = null; }
    }
  }
  private clearLoop() {
    this.loopPts = [];
    this.loopMesh.geometry.setDrawRange(0, 0);
  }
  private cyloopClosed(poly: { x: number; z: number }[]) {
    let area = 0, cx = 0, cz = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { area += (poly[j].x * poly[i].z - poly[i].x * poly[j].z) / 2; cx += poly[i].x; cz += poly[i].z; }
    area = Math.abs(area); cx /= poly.length; cz /= poly.length;
    if (area < 12) return;
    audio.play("cyloop");
    this.save.stats.cyloops++;
    const shape = new THREE.Shape(poly.map((q) => new THREE.Vector2(q.x, -q.z)));
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#7ff0ff", transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.y = this.p.y + 0.3;
    this.scene.add(m);
    if (this.loopFlash) this.scene.remove(this.loopFlash);
    this.loopFlash = m; this.loopFlashT = 1;
    let hits = 0;
    for (const e of this.ents) {
      if (!e.alive) continue;
      if (!pointInPoly(e.pos.x, e.pos.z, poly)) continue;
      if (e.kind === "motobug" || e.kind === "buzzer" || e.kind === "rock") { this.destroyEnt(e); hits++; }
      else if (e.kind === "npc" && e.dueling) { this.hitNpc(e, 2); hits++; }
      else if (e.kind === "monitor") { this.touchEnt(e, true); hits++; }
      else if (e.kind === "glyph" && !this.save.glyphs[e.id]) {
        this.save.glyphs[e.id] = true; this.setGlyphDone(e);
        const n = this.save.glyphs.filter(Boolean).length;
        audio.play("emerald");
        this.toast(`Glyph Stone awakened! ${n}/8`, "#66ffe0", true);
        // RESTORE v17 (deep audit v11→v12): v12 dropped the 8/8 reward announcement —
        // the faster boost regen still existed, players just were never told.
        if (n === 4) this.toast("Four glyphs! The Yellow Emerald's seal is broken.", "#66ffe0", true);
        if (n === 8) this.toast("All glyphs awakened! Boost refills faster & the Purple Emerald's seal breaks.", "#66ffe0", true);
        this.spawnSpill(e.pos.clone().setY(e.pos.y + 4), 30, false);
        this.score += 2000; hits++;
        this.refreshCages();
        this.persist();
      }
    }
    const g2 = this.guardian;
    if (g2.active && g2.state !== "dead" && pointInPoly(g2.pos.x, g2.pos.z, poly)) {
      const orb = g2.orbs.find((o) => o.alive);
      if (orb) { this.hitGuardian(orb); hits++; this.vel.set(0, 0, 0); }
    }
    const ringsN = Math.round(clamp(area / 50, 3, 20));
    this.spawnSpill(new THREE.Vector3(cx, heightAt(cx, cz) + 2, cz), ringsN, false);
    this.toast(`Cyloop!${hits ? ` ×${hits}` : ""} +${ringsN} rings`, "#7ff0ff");
    this.score += 100 + hits * 200;
  }

  // ================= PROMPTS & HUD =================
  private updatePrompts() {
    let prompt = "";
    if (this.dialog && ((this.dialog.npc.pos.distanceTo(this.p) > 14 && this.homeVisit === null) || this.dialog.npc.dueling)) this.dialog = null;
    if (!this.dialog) {
      const plane = this.structs.find((st) => st.s.kind === "tornado" &&
        Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < 9 && Math.abs(st.s.y - this.p.y) < 7);
      if (plane) prompt = "✈️ [E] Board the Tornado — fly the actual plane";
      const door = this.structs.find((st) => st.s.kind === "house" &&
        Math.abs(st.s.x - this.p.x) < 3.7 && Math.abs(st.s.z + STRUCTURES.house.d / 2 - this.p.z) < 5);
      if (door && !prompt) prompt = this.homeVisit === door.s.id
        ? "🏠 [E] Leave the house"
        : `🏠 [E] Enter ${NPC_META[door.s.owner as NPCId]?.name ?? "the resident"}'s home`;
      if (this.homeVisit !== null && !prompt) prompt = "🏠 [E] Talk at home — rest, stash items, invite guests";
      if (this.save.social.masterEmerald === "altar" && this.tmpV.set(...L.masterAltar).distanceTo(this.p) < 8.5 && !prompt) {
        const knux = this.ents.find((e) => e.npcId === "knuckles");
        const unguarded = !knux || (knux.koTimer ?? 0) > 0 || this.save.social.knucklesTrickedTimer > 0 ||
          knux.pos.distanceTo(this.tmpV.set(...L.masterAltar)) >= 26; // страж отошёл — алтарь открыт
        prompt = unguarded
          ? "💎 [E] STEAL THE MASTER EMERALD! (Altar Unguarded!)"
          : "💎 [E] Grab Master Emerald (Warning: Knuckles is watching!)";
      }
      for (const e of this.ents) {
        if (!e.alive || prompt) continue;
        const d = e.pos.distanceTo(this.p);
        if (d > 7.5) continue;
      const hangarDoor = this.structs.find((st) => st.s.kind === "workshop" &&
        Math.abs(st.s.x - this.p.x) < 5 && Math.abs(st.s.z + STRUCTURES.workshop.d / 2 - this.p.z) < 6);
      if (hangarDoor && !prompt) prompt = this.homeVisit === hangarDoor.s.id ? "🔧 [E] Leave the workshop" : "🔧 [E] Step inside Tails' workshop";
      if (!prompt) {
        const eggNear = this.structs.find((st) => st.s.owner === "eggman" &&
          ["base", "factory", "mine", "turret"].includes(st.s.kind) &&
          Math.hypot(st.s.x - this.p.x, st.s.z - this.p.z) < (STRUCTURES[st.s.kind as keyof typeof STRUCTURES].w / 2 + 6));
        // RESTORE v17 (Г12): the live Eggman standing nearby outranks his door.
        const eggHere = this.ents.find((e) => e.npcId === "eggman" && (e.koTimer ?? 0) <= 0 && e.pos.distanceTo(this.p) < 7.5);
        if (eggNear && !eggHere) prompt = `🥚 [E] Mess with the ${STRUCTURES[eggNear.s.kind as keyof typeof STRUCTURES].name}`;
      }
        if (e.kind === "npc" && !e.dueling) {
          const id = e.npcId!;
          prompt = `[E] Interact with ${NPC_META[id].name} — ${getDynamicTitle(id, this.save.social)}`;
        }
        else if (e.kind === "trial" && !this.challenge) { const tr = L.trials.find((x) => x.id === e.name)!; const b = this.save.trials[tr.id]; prompt = `[E] Time Trial: ${tr.name}  (Gold ${fmtTime(tr.medals[0])}${b !== undefined ? ` • Best ${fmtTime(b)}` : ""})`; }
        else if (e.kind === "blitz" && !this.challenge) { const bl = L.blitz.find((x) => x.id === e.name)!; const best = this.save.blitz[bl.id]; prompt = `[E] ${bl.name}: ${bl.target} badniks in ${bl.time}s${best !== undefined ? ` • Best ${fmtTime(best)}` : ""}`; }
        else if (e.kind === "glyph" && !this.save.glyphs[e.id]) prompt = "Hold [F] and run a circle around the Glyph Stone to awaken it";
      }
      // RESTORE v17 (Б8): banking prompt at the ORIGINAL plaza shrine.
      if (!prompt && Math.hypot(L.shrine[0] - this.p.x, L.shrine[2] - this.p.z) < 12) {
        const held = this.save.social.carriedEmeralds.length, banked = this.save.social.bankEmeralds?.length ?? 0;
        const shielded = this.save.social.structures.some((s) => s.kind === "workshop" && s.owner === "tails");
        const pill = this.save.social.bankEmeralds.find((em) => this.shrineEms[em] &&
          Math.hypot(this.shrineEms[em].position.x - this.p.x, this.shrineEms[em].position.z - this.p.z) < 2.6);
        if (pill !== undefined) prompt = `💠 [E] Take the ${L.emeralds.find((x) => x.id === pill)?.name ?? "emerald"} off this pillar`;
        else if (held) prompt = `🏛️ [E] Set ${held} emerald(s) on the shrine (${banked} banked${shielded ? ", shielded" : ", UNSHIELDED"})`;
        else if (banked) prompt = `🏛️ Walk up to a lit pillar to take its emerald (${banked} banked${shielded ? " · shielded" : " · UNSHIELDED"})`;
      }
      if (!prompt && this.charging) prompt = `Spin Dash charge ${Math.round(this.spinCharge * 100)}%`;
      if (!prompt && this.emeraldHintT > 0 && this.save.social.carriedEmeralds.length) prompt = `💠 Holding ${this.save.social.carriedEmeralds.length} Chaos Emerald(s) — bank them with Tails [E]`;
    }
    this.hud.prompt = prompt;
  }

  private updateHud(dt: number) {
    const h = this.hud;
    const soc = this.save.social;
    h.rings = this.rings; h.score = this.score; h.time = this.playTime;
    const sp = this.state === "rail" || this.state === "loop" ? this.railSpeed : Math.hypot(this.vel.x, this.vel.z);
    h.speed = sp;
    this.save.stats.maxSpeed = Math.max(this.save.stats.maxSpeed, sp);
    this.save.stats.distance += sp * dt;
    const carried = soc.carriedEmeralds.length;
    if (carried > 0 && !this.boosting) this.boost = Math.min(100, this.boost + dt * (3 + carried * 4));
    if (carried > 0 && this.frame % 45 === 0)
      this.burst(this.p.x, this.p.y + 2.2, this.p.z, 1, EM_COLORS[soc.carriedEmeralds[0] % 7], 2, 0);
    if (this.save.glyphs.every(Boolean) && !this.boosting) this.boost = Math.min(100, this.boost + dt * 3);
    const controlledEmeralds = new Set([...soc.carriedEmeralds, ...(soc.bankEmeralds ?? []), ...this.save.emeralds.map((v, i) => v ? i : -1).filter((i) => i >= 0)]).size;
    h.boost = this.boost; h.super = this.super; h.canSuper = controlledEmeralds >= 7 && this.rings >= 50 && !this.super;
    h.emeralds = this.save.emeralds.map((banked, i) => banked || soc.carriedEmeralds.includes(i) || (soc.bankEmeralds?.includes(i) ?? false));
    h.redRings = this.save.redRings.filter(Boolean).length;
    h.chao = this.save.chao.filter(Boolean).length;
    h.glyphs = this.save.glyphs.filter(Boolean).length;
    h.towers = this.save.towers.filter(Boolean).length;
    h.chain = this.chain; h.chainT = this.chainT;
    h.shield = this.shield; h.shoes = Math.max(0, this.shoes); h.invinc = Math.max(0, this.invinc); h.boosting = this.boosting;
    h.tod = this.tod; h.trick = this.tricks; h.trickT = this.trickT;

    // Master Emerald visuals on altar or with its holder.
    this.masterGemObj.visible = soc.masterEmerald === "altar";
    this.masterGemObj.rotation.y += dt * 1.4;
    this.carriedGemObj.visible = soc.masterEmerald === "sonic";
    if (soc.masterEmerald === "sonic") {
      this.carriedGemObj.position.set(this.p.x - this.facing.x * 1.4, this.p.y + 2.6 + Math.sin(this.playTime * 4) * 0.25, this.p.z - this.facing.z * 1.4);
      this.carriedGemObj.rotation.y += dt * 3.2;
      if (this.frame % 4 === 0) this.burst(this.carriedGemObj.position.x, this.carriedGemObj.position.y, this.carriedGemObj.position.z, 1, "#3eff7a", 3, 0);
    }
    const eg = this.ents.find((e) => e.npcId === "eggman");
    if (eg) {
      let masterAbove = eg.obj.getObjectByName("eggmanMaster");
      if (soc.masterEmerald === "eggman") {
        if (!masterAbove) {
          masterAbove = M.buildEmerald("#18e858");
          masterAbove.scale.setScalar(0.8); masterAbove.name = "eggmanMaster";
          eg.obj.add(masterAbove);
        }
        masterAbove.position.set(0, 4.6 + Math.sin(this.playTime * 3) * 0.2, 0);
        masterAbove.rotation.y += dt * 2;
      } else if (masterAbove) eg.obj.remove(masterAbove);
      // Emeralds Eggman keeps on his person (no base to bank them, or ferrying one
      // home) orbit him visibly and grant his 20% travel-speed bonus.
      let pocket = eg.obj.getObjectByName("eggmanPocket") as THREE.Group | undefined;
      const personal = soc.eggmanCarrying || (soc.eggmanEmeralds.length > 0 && !soc.structures.some((s) => s.kind === "base" && s.owner === "eggman" && s.built));
      if (personal) {
        if (!pocket) { pocket = new THREE.Group(); pocket.name = "eggmanPocket"; eg.obj.add(pocket); }
        const n = Math.max(1, soc.eggmanEmeralds.length);
        while (pocket.children.length > n) pocket.remove(pocket.children[pocket.children.length - 1]);
        for (let i = pocket.children.length; i < n; i++) {
          const g = M.buildEmerald(EM_COLORS[(soc.eggmanEmeralds[i] ?? 0) % 7]); g.scale.setScalar(0.34); pocket.add(g);
        }
        pocket.children.forEach((g, i) => {
          const a = this.playTime * 1.6 + i / n * Math.PI * 2;
          g.position.set(Math.cos(a) * 1.6, 3.6 + Math.sin(a * 1.5) * 0.3, Math.sin(a) * 1.6);
          g.rotation.y += dt * 3;
        });
      } else if (pocket) eg.obj.remove(pocket);
      // RESTORE (обзор): Эггман цепляет ЦЕЛУЮ клетку с камнем под Эггмобиль.
      let inTransit = eg.obj.getObjectByName("transitCage") as THREE.Group | undefined;
      if (soc.inTransitEmerald !== null && soc.courierUnitId === null) {
        if (!inTransit) {
          inTransit = M.buildCage();
          inTransit.scale.setScalar(0.62);
          const gem = M.buildEmerald(EM_COLORS[soc.inTransitEmerald % 7]);
          gem.scale.setScalar(1.1); gem.position.y = 1.4;
          inTransit.add(gem);
          inTransit.name = "transitCage";
          eg.obj.add(inTransit);
        }
        inTransit.position.set(0, -2.1 + Math.sin(this.playTime * 3) * 0.15, 0);
        inTransit.rotation.y += dt * 0.8;
      } else if (inTransit) eg.obj.remove(inTransit);
    }

    // Active Rival Duel Boss Bar
    const dueler = this.ents.find((e) => e.kind === "npc" && e.dueling);
    if (dueler && dueler.npcId) {
      const m = NPC_META[dueler.npcId];
      h.rivalBoss = { name: m.name, title: getDynamicTitle(dueler.npcId, soc), hp: dueler.hp ?? 1, maxHp: dueler.maxHp ?? m.maxHp, color: m.color };
    } else h.rivalBoss = null;

    // 3D overhead speech bubbles
    const bubbles: Hud["bubbles"] = [];
    if (!this.dialog) {
      for (const e of this.ents) {
        if (e.kind !== "npc" || !e.bark || (e.barkT ?? 0) <= 0) continue;
        const d = e.pos.distanceTo(this.p);
        if (d > 42) continue;
        const wpos = this.tmpV.set(e.pos.x, e.pos.y + 2.3, e.pos.z);
        const ndc = wpos.project(this.camera);
        if (ndc.z > 1 || ndc.z < -1) continue;
        const sx = (ndc.x * 0.5 + 0.5) * 100;
        const sy = (-ndc.y * 0.5 + 0.5) * 100;
        if (sx < 5 || sx > 95 || sy < 5 || sy > 90) continue;
        const meta = NPC_META[e.npcId!];
        bubbles.push({ id: e.npcId!, name: meta.name, text: e.bark, color: meta.color, x: sx, y: sy });
      }
      // RESTORE (обзор): у запечатанного камня — постоянный промпт НАД ним.
      for (const e of this.ents) {
        if (e.kind !== "emerald" || !e.alive) continue;
        if (this.emeraldSealOpen(e.id)) continue;
        if (e.pos.distanceTo(this.p) > 46) continue;
        const spec = L.emeralds.find((x) => x.id === e.id);
        if (!spec) continue;
        const g4 = this.save.glyphs.filter(Boolean).length;
        const txt = e.id === 2 ? `🌀 Sealed — awaken ${Math.max(0, 4 - g4)} more glyph stone(s) (Cyloop them!)`
          : e.id === 5 ? `🌀 Sealed — awaken all 8 glyph stones (${g4}/8)`
          : spec.cond === "redrings" ? `🔒 Sealed — Red Star Rings ${this.save.redRings.filter(Boolean).length}/10`
          : spec.cond === "trial_hill" ? "🔒 Sealed — earn a Hill Sprint medal"
          : spec.cond === "guardian" ? "🔒 Sealed — defeat the Egg Colossus"
          : "🔒 Sealed";
        const wp = this.tmpV.set(e.pos.x, e.pos.y + 3.2, e.pos.z);
        const nd = wp.project(this.camera);
        if (nd.z > 1 || nd.z < -1) continue;
        const bx = (nd.x * 0.5 + 0.5) * 100, by = (-nd.y * 0.5 + 0.5) * 100;
        if (bx < 5 || bx > 95 || by < 5 || by > 90) continue;
        bubbles.push({ id: ("em" + e.id) as NPCId, name: spec.name, text: txt, color: spec.color, x: bx, y: by });
      }
    }
    h.bubbles = bubbles;
    h.worldComms = this.activeComms;
    // RESTORE v17 (deep audit v11→v12): v12 deleted this block, so the on-screen
    // quest tracker (HUD renders h.quest) has been INVISIBLE ever since — quests
    // still ran, players just never saw the objective panel.
    if (soc.quest) {
      const q = questById(soc.quest.id);
      const st = q?.steps[soc.quest.step];
      h.quest = q ? {
        title: q.title, obj: st?.desc ?? "Report back to the quest giver!",
        step: Math.min(soc.quest.step + 1, q.steps.length), total: q.steps.length,
        giver: NPC_META[q.giver].name, color: NPC_META[q.giver].color,
      } : null;
    } else h.quest = null;
    h.feed = this.worldFeed.slice();
    h.companionName = soc.companion ? `${NPC_META[soc.companion].name} (${getDynamicTitle(soc.companion, soc)})` : null;
    h.faction = soc.faction;
    h.masterEmeraldState = soc.masterEmerald;

    // Inventory, structures and Egg economy readouts.
    soc.chiliDogs = this.itemCount("chilidog");
    h.inventory = (Object.keys(this.inv) as ItemId[])
      .filter((k) => (this.inv[k] ?? 0) > 0 && k !== "rings" && ITEMS[k])
      .slice(0, 22)
      .map((k) => ({ id: k, name: ITEMS[k].name, icon: ITEMS[k].icon, n: this.inv[k] ?? 0 }));
    if (soc.masterEmerald === "sonic") h.inventory.unshift({ id: "master", name: "Master Emerald", icon: "💠", n: 1 });
    if (carried) h.inventory.unshift({ id: "ce", name: "Carried Emeralds", icon: "💎", n: carried });
    if (soc.bankEmeralds?.length) h.inventory.unshift({ id: "be", name: "On the Plaza Shrine", icon: "🏛️", n: soc.bankEmeralds.length });
    const emCount = carried + (soc.bankEmeralds?.length ?? 0);
    if (emCount > 0 && !h.inventory.some((i) => i.id === "ce")) h.inventory.unshift({ id: "ce", name: "Chaos Emeralds", icon: "💎", n: emCount });
    h.structures = soc.structures.map((s) => {
      const def = STRUCTURES[s.kind as keyof typeof STRUCTURES];
      if (!def) return null;
      return { id: s.id, name: def.name, icon: def.icon, owner: NPC_META[s.owner as NPCId]?.name ?? (s.owner === "zone" ? "Zone" : s.owner), hp: s.hp, max: this.structureMaxHp(s), hostile: !!def.hostile, tier: s.tier ?? 1 };
    }).filter(Boolean) as Hud["structures"];
    h.tornado = soc.tornadoLevel;
    h.raidAlert = soc.raidAlert;
    h.assault = this.retakeT;
    h.eggmanParts = soc.eggmanParts;
    h.eggmanCores = soc.eggmanCores;
    h.eggmanDrives = soc.eggmanDrives;
    h.units = soc.units.map((u) => {
      const def = UNITS[u.kind as keyof typeof UNITS];
      return { name: def.name, icon: def.icon, target: NPC_META[u.target as NPCId]?.name ?? u.target, hp: u.hp, max: def.hp };
    });
    h.flying = !!this.flight;
    h.flightSpeed = this.flight?.speed ?? 0;
    h.flightHeight = this.flight ? Math.max(0, this.flight.st.obj.position.y - heightAt(this.p.x, this.p.z)) : 0;
    h.delivery = soc.delivery ? `${NPC_META[soc.delivery.target].name} · ${ITEMS[soc.delivery.cargo as ItemId]?.name ?? soc.delivery.cargo}` : null;
    h.war = soc.warState;
    h.masterEmeraldState = soc.masterEmerald;
    if (soc.chaosControlUnlocked || soc.sonadowStage >= 1 || soc.masterEmerald === "sonic") {
      h.specialReady = this.specialCd <= 0 ? "[G] Chaos Control Ready" : `Chaos Control (${Math.ceil(this.specialCd)}s)`;
    } else if (soc.faction === "eggman") {
      h.specialReady = this.specialCd <= 0 ? "[G] Orbital Laser Ready" : `Orbital Laser (${Math.ceil(this.specialCd)}s)`;
    } else h.specialReady = null;

    this.regionCheck -= dt;
    if (this.regionCheck <= 0) {
      this.regionCheck = 0.5;
      const r = regionName(this.p.x, this.p.z);
      if (r !== h.region) { h.region = r; h.regionT = performance.now(); }
    }
    const c = this.challenge;
    if (c) {
      if (c.type === "trial" && c.medals) h.challenge = { name: c.name, time: fmtTime(c.t), info: `Gate ${c.gate + 1}/${c.gates.length}`, medals: `🥇${fmtTime(c.medals[0])} 🥈${fmtTime(c.medals[1])} 🥉${fmtTime(c.medals[2])}` };
      else h.challenge = { name: c.name, time: fmtTime(Math.max(0, c.limit - c.t)), info: `Badniks ${c.kills}/${c.target}` };
    } else h.challenge = null;
    h.dialog = this.dialog ? this.dialog.view : null;
    if (this.frame % 30 === 0) {
      MISSIONS.forEach((m, i) => {
        if (!this.save.missions[i] && m.check(this.save)) {
          this.save.missions[i] = true;
          audio.play("success");
          this.toast(`MISSION COMPLETE: ${m.name}`, "#7dffb0", true);
          this.score += 2500;
          this.persist();
        }
      });
    }
    L.towers.forEach((t, i) => {
      if (this.save.towers[i]) return;
      if (Math.hypot(this.p.x - t.p[0], this.p.z - t.p[2]) < 11 && this.p.y > t.p[1] - 0.6 && this.p.y < t.p[1] + 3) {
        this.save.towers[i] = true;
        audio.play("tower"); this.toast(`${t.name} activated! Secrets revealed on the map`, "#9fe8ff", true);
        this.burst(t.p[0], t.p[1] + 2, t.p[2], 50, "#9fe8ff", 16);
        this.score += 3000; this.persist();
      }
    });
    if (this.pendingReply) {
      this.pendingReply.t -= dt;
      if (this.pendingReply.t <= 0) {
        this.pendingReply.ent.bark = this.pendingReply.text;
        this.pendingReply.ent.barkT = 6;
        this.pendingReply = null;
      }
    }
  }

  // ================= VISUALS =================
  private animateSonic(dt: number) {
    const r = this.rig;
    if (this.flight) { r.root.visible = false; return; }
    const heldChaos = this.save.social.carriedEmeralds;
    while (this.sonicEmeraldVisuals.length < heldChaos.length) {
      const index = this.sonicEmeraldVisuals.length;
      const gem = M.buildEmerald(EM_COLORS[heldChaos[index] % 7]); gem.scale.setScalar(0.3); this.scene.add(gem); this.sonicEmeraldVisuals.push(gem);
    }
    while (this.sonicEmeraldVisuals.length > heldChaos.length) { const gem = this.sonicEmeraldVisuals.pop()!; this.scene.remove(gem); }
    this.sonicEmeraldVisuals.forEach((gem, i) => {
      const a = this.playTime * 1.4 + i / Math.max(1, heldChaos.length) * Math.PI * 2;
      gem.position.set(this.p.x + Math.cos(a) * 1.9, this.p.y + 2.2 + Math.sin(a * 2) * 0.3, this.p.z + Math.sin(a) * 1.9);
      gem.rotation.y += dt * 2;
    });
    r.root.position.copy(this.p);
    const sp = this.state === "rail" || this.state === "loop" ? this.railSpeed : Math.hypot(this.vel.x, this.vel.z);
    if (sp > 1 && this.state !== "homing" && this.controlLock < 0.4) this.facing.set(this.vel.x, 0, this.vel.z).normalize();
    if (this.state === "rail" || this.state === "loop") this.facing.set(this.railTan.x * (this.state === "rail" ? this.railDir : 1), 0, this.railTan.z * (this.state === "rail" ? this.railDir : 1)).normalize();
    const up = this.tmpV.set(0, 1, 0);
    if (this.state === "loop") up.copy(this.normal);
    else if (this.grounded && this.state === "normal") up.copy(this.normal).lerp(this.tmpV2.set(0, 1, 0), 0.3).normalize();
    let fwd = this.tmpV2.copy(this.facing);
    if (this.state === "loop") fwd = this.tmpV2.copy(this.railTan);
    const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
    const f2 = new THREE.Vector3().crossVectors(right, up).normalize();
    this.tmpM.makeBasis(right, up, f2);
    const q = new THREE.Quaternion().setFromRotationMatrix(this.tmpM);
    r.root.quaternion.slerp(q, 1 - Math.exp(-(this.state === "loop" ? 30 : 14) * dt));
    const showBall = this.ball || this.rolling || this.charging || this.state === "homing" || this.stomping;
    r.ball.visible = showBall;
    r.body.visible = !showBall;
    if (showBall) r.ball.rotation.x += dt * (this.charging ? 40 : 10 + sp * 0.6);
    this.animPhase += dt * (4 + sp * 0.45);
    const ph = this.animPhase;
    r.body.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    if (this.state === "rail") {
      r.body.rotation.x = 0.15; r.body.rotation.z = Math.sin(this.playTime * 3) * 0.08;
      r.armL.rotation.set(0, 0, -1.3); r.armR.rotation.set(0, 0, 1.3);
      r.legL.rotation.set(-0.3, 0, 0); r.legR.rotation.set(0.4, 0, 0);
      r.body.rotation.y = 0.6;
    } else if (!this.grounded && this.state === "normal") {
      if (this.trickT > 0) { r.body.rotation.x = (1 - this.trickT / 0.45) * Math.PI * 2 * (this.tricks % 2 ? 1 : -1); r.body.rotation.y = this.tricks % 3 === 0 ? (1 - this.trickT / 0.45) * Math.PI * 2 : 0; }
      if (this.springLaunch && this.vel.y > 0) { r.armL.rotation.set(0, 0, -2.6); r.armR.rotation.set(0, 0, 2.6); r.legL.rotation.set(0.1, 0, 0); r.legR.rotation.set(-0.1, 0, 0); }
      else { r.armL.rotation.set(0.3, 0, -0.9); r.armR.rotation.set(0.3, 0, 0.9); r.legL.rotation.set(0.5, 0, 0); r.legR.rotation.set(-0.3, 0, 0); }
    } else {
      const amp = clamp(sp / 18, 0.1, 1.3);
      if (sp < 0.5) {
        this.idleT += dt;
        const b = Math.sin(this.playTime * 2.5);
        if (this.idleT > 6) {
          const tap = Math.max(0, Math.sin(this.playTime * 9));
          r.legR.rotation.set(-tap * 0.35, 0, 0);
          r.armR.rotation.set(-1.6, 0, 0.2 + Math.sin(this.playTime * 12) * 0.25);
          if (Math.floor((this.playTime * 9) / Math.PI) !== this.lastTap && tap > 0.9) { this.lastTap = Math.floor((this.playTime * 9) / Math.PI); if (this.frame % 2 === 0) audio.play("tap"); }
          r.head.rotation.y = 0.4;
          r.body.position.y = 0;
          r.armL.rotation.set(0, 0, -0.9);
          r.legL.rotation.set(0, 0, 0);
          return this.animFx(dt);
        }
        r.body.position.y = b * 0.02;
        r.armL.rotation.set(0, 0, -0.25 - b * 0.05); r.armR.rotation.set(0, 0, 0.25 + b * 0.05);
        r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0);
        r.head.rotation.y = Math.sin(this.playTime * 0.7) * 0.3;
      } else {
        r.legL.rotation.set(Math.sin(ph) * amp, 0, 0); r.legR.rotation.set(-Math.sin(ph) * amp, 0, 0);
        if (sp > 45) { r.armL.rotation.set(1.3, 0, -0.3); r.armR.rotation.set(1.3, 0, 0.3); }
        else { r.armL.rotation.set(-Math.sin(ph) * amp, 0, -0.3); r.armR.rotation.set(Math.sin(ph) * amp, 0, 0.3); }
        r.body.rotation.x = clamp(sp / 90, 0, 0.45);
        r.body.position.y = Math.abs(Math.sin(ph)) * 0.08;
      }
    }
    if (sp >= 0.5 || !this.grounded) this.idleT = 0;
    this.animFx(dt);
  }
  idleT = 0; lastTap = 0; lastGrind = -1;
  fireflies: THREE.Points | null = null;
  private animFx(dt: number) {
    const r = this.rig;
    r.shield.visible = this.shield;
    if (this.shield) r.shield.rotation.y += dt * 2;
    r.aura.visible = this.boosting || this.super;
    (r.aura.material as THREE.MeshBasicMaterial).color.set(this.super ? "#ffe680" : "#8fdcff");
    r.aura.scale.setScalar(1 + Math.sin(this.playTime * 30) * 0.08);
    if (this.invuln > 0 && this.state !== "dead") r.root.visible = Math.floor(this.invuln * 15) % 2 === 0;
    else if (this.state !== "dead") r.root.visible = true;
    if ((this.invinc > 0 || this.super) && this.frame % 2 === 0) this.burst(this.p.x + Math.sin(this.frame) * 0.8, this.p.y + 1 + Math.cos(this.frame * 1.3), this.p.z + Math.cos(this.frame) * 0.8, 1, this.super ? "#ffe680" : "#ffffff", 2, 0);
    if (this.boosting && this.grounded && this.frame % 2 === 0) this.burst(this.p.x, this.p.y + 0.2, this.p.z, 2, "#d8f4ff", 5, 5);
  }

  private animateWorld(dt: number) {
    const t = this.playTime + performance.now() / 1000 * (this.paused ? 1 : 0);
    const d = this.decor;
    for (const w of d.windmills) w.rotation.z += dt * 0.8;
    for (const s of d.sunflowers) s.rotation.z = Math.sin(t * 2) * 0.25;
    const m4 = this.tmpM;
    for (let i = 0; i < d.cloudData.length; i++) {
      const c = d.cloudData[i];
      const x = ((c.x + t * c.sp + 1500) % 3000) - 1500;
      for (let k = 0; k < 3; k++) {
        m4.makeScale(c.s * (1 - k * 0.2), c.s * 0.5, c.s * 0.8);
        m4.setPosition(x + (k - 1) * c.s * 1.1, c.y + (k === 1 ? c.s * 0.25 : 0), c.z);
        d.clouds.setMatrixAt(i * 3 + k, m4);
      }
    }
    d.clouds.instanceMatrix.needsUpdate = true;
    for (const f of this.fanObjs) { const b = f.obj.getObjectByName("blades"); if (b) b.rotation.y += dt * 12; }
    const tod = this.tod;
    const ang = (tod - 0.25) * Math.PI * 2;
    const sunDir = this.tmpV.set(Math.cos(ang) * 0.8, Math.sin(ang), 0.35).normalize();
    const day = clamp(sunDir.y * 3 + 0.3, 0, 1);
    const dusk = clamp(1 - Math.abs(sunDir.y) * 4, 0, 1);
    const sky = new THREE.Color("#0c1838").lerp(new THREE.Color("#7cc8ff"), day).lerp(new THREE.Color("#ff9a6a"), dusk * 0.55);
    (this.scene.background as THREE.Color).copy(sky);
    d.sky.position.copy(this.camera.position);
    d.skyUniforms.horizon.value.copy(sky).lerp(new THREE.Color("#ffffff"), 0.25 * day).lerp(new THREE.Color("#ffb37a"), dusk * 0.5);
    d.skyUniforms.top.value.copy(new THREE.Color("#050a20")).lerp(new THREE.Color("#2f7fff"), day);
    d.skyUniforms.bottom.value.copy(sky).multiplyScalar(0.7);
    (this.scene.fog as THREE.Fog).color.copy(sky).lerp(new THREE.Color("#ffffff"), 0.15 * day);
    d.waterUniforms.uTime.value = t;
    d.water.position.x = Math.round(this.camera.position.x / 20) * 20;
    d.water.position.z = Math.round(this.camera.position.z / 20) * 20;
    const lightDir = sunDir.y > -0.05 ? sunDir : this.tmpV2.set(-sunDir.x, -sunDir.y, sunDir.z);
    this.sun.position.copy(this.p).addScaledVector(lightDir, 200);
    this.sun.target.position.copy(this.p);
    this.sun.intensity = sunDir.y > -0.05 ? 0.4 + day * 1.5 : 0.35;
    this.sun.color.set(sunDir.y > -0.05 ? "#fff4de" : "#9fb4ff").lerp(new THREE.Color("#ffb070"), dusk * 0.6);
    this.hemi.intensity = 0.45 + day * 0.6;
    d.sun.position.copy(this.camera.position).addScaledVector(sunDir, 2000);
    d.moon.position.copy(this.camera.position).addScaledVector(sunDir, -2000);
    d.stars.position.copy(this.camera.position);
    (d.stars.material as THREE.PointsMaterial).opacity = 1 - day;
    if (this.fireflies) {
      (this.fireflies.material as THREE.PointsMaterial).opacity = clamp((1 - day) * 1.2 - 0.2, 0, 1) * (0.7 + Math.sin(t * 3) * 0.3);
      this.fireflies.position.y = Math.sin(t * 0.8) * 0.6;
      this.fireflies.visible = day < 0.9;
    }
    for (const c of this.gardenChao) {
      if (!c.obj.visible) continue;
      c.a += dt * c.sp;
      c.obj.position.set(L.garden[0] + Math.cos(c.a) * c.r, L.garden[1] + Math.abs(Math.sin(t * 4 + c.a * 3)) * 0.4, L.garden[2] + Math.sin(c.a) * c.r);
      c.obj.rotation.y = -c.a;
    }
    this.shrineEms.forEach((o, i) => { o.rotation.y += dt; o.position.y = L.shrine[1] + 4 + Math.sin(t * 2 + i) * 0.3; });
    for (const b of this.birds) {
      const fc = [[0, 0, 220, 60], [LM.lake.x, LM.lake.z, 180, 45], [LM.mountain.x, LM.mountain.z + 200, 260, 120], [LM.beach.x, LM.beach.z - 100, 200, 40]][b.flock];
      const a = t * 0.12 + b.flock * 1.7 + b.off * 0.05;
      const r = fc[2] + (b.off % 3) * 5;
      b.obj.position.set(fc[0] + Math.cos(a) * r + (b.off % 2) * 4, fc[3] + Math.sin(t + b.off) * 2 + b.off * 0.8, fc[1] + Math.sin(a) * r - b.off * 3);
      b.obj.rotation.y = -a;
      b.obj.children.forEach((c, i) => { if (c.name === "w") c.rotation.z = (i === 1 ? 1 : -1) * Math.sin(t * 10 + b.off) * 0.6; });
    }
    const fp = t % 6;
    const fi = Math.floor(t / 6) % 5;
    const spots = [[-520, 60], [-600, 150], [-480, 160], [-640, 60], [-560, 200]];
    if (fp < 1.2) {
      const k = fp / 1.2;
      this.fish.visible = true;
      this.fish.position.set(spots[fi][0] + k * 6, Math.sin(k * Math.PI) * 5 - 0.5, spots[fi][1]);
      this.fish.rotation.z = -Math.PI / 2 + (k - 0.5) * 2.5;
      if (fp < dt * 1.5 || Math.abs(fp - 1.1) < dt) this.burst(this.fish.position.x, 0.2, this.fish.position.z, 6, "#dff6ff", 5);
    } else this.fish.visible = false;
    for (const f of this.flickies) {
      f.t += dt;
      if (f.t < 1.2) { f.vel.y -= 20 * dt; f.obj.position.addScaledVector(f.vel, dt); const gh = heightAt(f.obj.position.x, f.obj.position.z); if (f.obj.position.y < gh + 0.35) { f.obj.position.y = gh + 0.35; f.vel.y = 6; } }
      else { f.obj.position.y += dt * 8; f.obj.position.x += f.vel.x * dt * 2; f.obj.position.z += f.vel.z * dt * 2; }
      f.obj.rotation.y = Math.atan2(f.vel.x, f.vel.z);
      if (f.t > 5) { this.scene.remove(f.obj); }
    }
    this.flickies = this.flickies.filter((f) => f.t <= 5);
  }

  burst(x: number, y: number, z: number, n: number, color: string, speed: number, grav = 15) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= 600) this.particles.shift();
      const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1;
      const s = speed * (0.4 + Math.random() * 0.6);
      const rr = Math.sqrt(1 - b * b);
      this.particles.push({ x, y, z, vx: Math.cos(a) * rr * s, vy: b * s + speed * 0.3, vz: Math.sin(a) * rr * s, life: 0.5 + Math.random() * 0.5, max: 1, size: 0.6 + Math.random() * 0.8, c, grav });
    }
  }
  private updateParticles(dt: number) {
    const m4 = this.tmpM;
    let k = 0;
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const s = p.size * (p.life / p.max);
      m4.makeScale(s, s, s);
      m4.setPosition(p.x, p.y, p.z);
      this.partMesh.setMatrixAt(k, m4);
      this.partMesh.setColorAt(k, p.c);
      k++;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.partMesh.count = k;
    this.partMesh.instanceMatrix.needsUpdate = true;
    if (this.partMesh.instanceColor) this.partMesh.instanceColor.needsUpdate = true;
  }

  // ================= CAMERA =================
  private updateCamera(dt: number, idle: boolean) {
    if (this.flight && !idle) {
      const f = this.flight;
      const craft = f.st.obj.position;
      const target = new THREE.Vector3(craft.x, craft.y + 2, craft.z);
      const wanted = new THREE.Vector3(craft.x - Math.sin(f.yaw) * 19, craft.y + 8, craft.z - Math.cos(f.yaw) * 19);
      this.camera.position.lerp(wanted, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(target);
      this.camera.fov = damp(this.camera.fov, 74 + f.speed * 0.08, 3, dt);
      this.camera.updateProjectionMatrix();
      return;
    }
    const sp = this.state === "rail" || this.state === "loop" ? this.railSpeed : Math.hypot(this.vel.x, this.vel.z);
    const now = performance.now() / 1000;
    if (!idle && this.save.settings.autoCam && now - this.input.lastMouseTime > 1.0 && sp > 14 && this.state !== "homing" && this.state !== "loop") {
      const ty = Math.atan2(-this.vel.x, -this.vel.z);
      this.camYaw += angleDiff(this.camYaw, ty) * Math.min(1, dt * (0.6 + sp * 0.03));
      this.camPitch = damp(this.camPitch, 0.26, 1.2, dt);
    }
    // RESTORE v17 (Г3): indoors the camera has no wall collision, so at full follow
    // distance it ends up OUTSIDE the building staring at a grey wall. Pull it close
    // while visiting an interior (house or hangar).
    const dist = idle ? 14 : this.homeVisit !== null ? 4.6 : 7.5 + clamp(sp, 0, 90) * 0.055 + (this.boosting ? 1.5 : 0);
    this.camDist = damp(this.camDist, dist, 4, dt);
    const tgt = this.tmpV.copy(this.p); tgt.y += 1.7;
    const cp = Math.cos(this.camPitch), spch = Math.sin(this.camPitch);
    const want = this.tmpV2.set(tgt.x + Math.sin(this.camYaw) * cp * this.camDist, tgt.y + spch * this.camDist, tgt.z + Math.cos(this.camYaw) * cp * this.camDist);
    const gh = Math.max(heightAt(want.x, want.z), 0) + 1.2;
    if (want.y < gh) want.y = gh;
    this.camPos.copy(want);
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 1.5);
      const s = this.camShake * 0.6;
      this.camPos.x += Math.sin(now * 90) * s; this.camPos.y += Math.cos(now * 77) * s;
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(tgt);
    const f = 68 + clamp(sp - 20, 0, 80) * 0.22 + (this.boosting ? 6 : 0);
    this.fov = damp(this.fov, f, 5, dt);
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    if (this.reticle.visible) {
      const v = this.reticle.position.clone().project(this.camera);
      this.hud.reticle = { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100 };
    } else this.hud.reticle = null;
  }

  render() { this.renderer.render(this.scene, this.camera); }

  // ================= MAPS =================
  private revealed(x: number, z: number) {
    const idx = x >= 0 ? (z < 0 ? 0 : 3) : (z < 0 ? 1 : 2);
    return this.save.towers[idx];
  }
  private mapIcons(): { x: number; z: number; c: string; s: number; shape: "d" | "c" | "s" | "t" }[] {
    const out: { x: number; z: number; c: string; s: number; shape: "d" | "c" | "s" | "t" }[] = [];
    for (const e of this.ents) {
      if (!e.alive) continue;
      const rv = this.revealed(e.pos.x, e.pos.z);
      if (e.kind === "emerald" && rv) out.push({ x: e.pos.x, z: e.pos.z, c: EM_COLORS[e.id], s: 6, shape: "d" });
      else if (e.kind === "redring" && rv) out.push({ x: e.pos.x, z: e.pos.z, c: "#ff3050", s: 4, shape: "c" });
      else if (e.kind === "chao" && rv) out.push({ x: e.pos.x, z: e.pos.z, c: "#9fd8ff", s: 4, shape: "c" });
      else if (e.kind === "glyph" && rv && !this.save.glyphs[e.id]) out.push({ x: e.pos.x, z: e.pos.z, c: "#66ffe0", s: 4, shape: "d" });
      else if (e.kind === "trial" || e.kind === "blitz") out.push({ x: e.pos.x, z: e.pos.z, c: e.kind === "trial" ? "#ffcc00" : "#ff4040", s: 5, shape: "s" });
      else if (e.kind === "npc") out.push({ x: e.pos.x, z: e.pos.z, c: e.npcId ? NPC_META[e.npcId].color : "#ffffff", s: 5, shape: "c" });
    }
    if (this.save.social.masterEmerald === "altar") {
      out.push({ x: L.masterAltar[0], z: L.masterAltar[2], c: "#18e858", s: 8, shape: "d" });
    }
    L.towers.forEach((t, i) => out.push({ x: t.p[0], z: t.p[2], c: this.save.towers[i] ? "#9fe8ff" : "#666", s: 6, shape: "t" }));
    out.push({ x: L.guardian.p[0], z: L.guardian.p[2], c: "#ff6a3a", s: 7, shape: "t" });
    if (this.challenge?.type === "trial") { const g = this.challenge.gates[this.challenge.gate]; if (g) out.push({ x: g.x, z: g.z, c: "#3fe0ff", s: 6, shape: "c" }); }
    return out;
  }
  private drawIcon(ctx: CanvasRenderingContext2D, x: number, y: number, ic: { c: string; s: number; shape: string }) {
    ctx.fillStyle = ic.c;
    ctx.strokeStyle = "#000"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ic.shape === "d") { ctx.moveTo(x, y - ic.s); ctx.lineTo(x + ic.s * 0.7, y); ctx.lineTo(x, y + ic.s); ctx.lineTo(x - ic.s * 0.7, y); ctx.closePath(); }
    else if (ic.shape === "s") ctx.rect(x - ic.s / 2, y - ic.s / 2, ic.s, ic.s);
    else if (ic.shape === "t") { ctx.moveTo(x, y - ic.s); ctx.lineTo(x + ic.s * 0.8, y + ic.s * 0.6); ctx.lineTo(x - ic.s * 0.8, y + ic.s * 0.6); ctx.closePath(); }
    else ctx.arc(x, y, ic.s / 2 + 1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  private drawMinimap() {
    const cv = this.mapCanvas;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = cv.width, R = W / 2;
    const span = 520;
    const scale = W / span;
    ctx.save();
    ctx.clearRect(0, 0, W, W);
    ctx.beginPath(); ctx.arc(R, R, R - 2, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#1a5a9a"; ctx.fillRect(0, 0, W, W);
    ctx.translate(R, R);
    ctx.rotate(this.camYaw);
    const imgScale = (256 / WORLD_SIZE);
    const sx = (this.p.x + HALF) * imgScale, sz = (this.p.z + HALF) * imgScale;
    const half = (span / 2) * imgScale * 1.5;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.mapImg, sx - half, sz - half, half * 2, half * 2, -span * 0.75 * scale, -span * 0.75 * scale, span * 1.5 * scale, span * 1.5 * scale);
    for (const ic of this.mapIcons()) {
      const x = (ic.x - this.p.x) * scale, y = (ic.z - this.p.z) * scale;
      if (Math.hypot(x, y) > R * 1.2) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-this.camYaw); this.drawIcon(ctx, 0, 0, ic); ctx.restore();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(R, R);
    const fa = Math.atan2(this.facing.x, -this.facing.z) + this.camYaw;
    ctx.rotate(fa);
    ctx.fillStyle = this.super ? "#ffd23a" : "#2e6bff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(R, R, R - 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
    const nx = R + Math.sin(this.camYaw) * (R - 10), ny = R - Math.cos(this.camYaw) * (R - 10);
    ctx.fillText("N", nx, ny + 4);
  }
  drawBigMap() {
    const cv = this.bigMapCanvas;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const W = cv.width;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.mapImg, 0, 0, W, W);
    const s = W / WORLD_SIZE;
    for (const ic of this.mapIcons()) this.drawIcon(ctx, (ic.x + HALF) * s, (ic.z + HALF) * s, { ...ic, s: ic.s * 1.4 });
    ctx.save();
    ctx.translate((this.p.x + HALF) * s, (this.p.z + HALF) * s);
    ctx.rotate(Math.atan2(this.facing.x, -this.facing.z));
    ctx.fillStyle = "#2e6bff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    const labels: [string, number, number][] = [["Emerald Plaza", 0, 0], ["Mt. Aurora", LM.mountain.x, LM.mountain.z], ["Windy Mesas", LM.mesa.x, LM.mesa.z], ["Crystal Lake", LM.lake.x, LM.lake.z], ["Colossus Arena", LM.arena.x, LM.arena.z], ["Pinball Meadow", LM.park.x, LM.park.z], ["Ancient Ruins", LM.ruins.x, LM.ruins.z], ["Whispering Forest", LM.forest.x, LM.forest.z], ["Sunset Coast", LM.beach.x, LM.beach.z - 80]];
    for (const [n, x, z] of labels) { ctx.fillStyle = "#fff"; ctx.fillText(n, (x + HALF) * s, (z + HALF) * s - 12); }
  }
}

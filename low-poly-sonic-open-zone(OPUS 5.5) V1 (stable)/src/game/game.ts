// CORE: main game engine
import * as THREE from "three";
import { audio } from "./audio";
import { Input } from "./input";
import { buildLayout, L } from "./layout";
import { heightAt, regionName, buildMapImage, HALF, WORLD_SIZE, LM } from "./terrain";
import { buildWorld, groundAt, pushOut, ceilingCheck, paths, grid, type Path, type WorldDecor } from "./world";
import * as M from "./models";
import { clamp, lerp, damp, angleDiff, segIntersect, pointInPoly, fmtTime } from "./utils";
import { loadSave, writeSave, defaultSave, MISSIONS, type SaveData } from "./save";

const GRAV = 52;
const JUMP = 22;
const RUN_MAX = 40;
const BOOST_MAX = 72;
const SUPER_MAX = 96;

type EntKind = "spring" | "panel" | "dashring" | "monitor" | "checkpoint" | "bumper" | "rock" | "balloon" | "redring" | "chao" | "glyph" | "emerald" | "trial" | "blitz" | "npc" | "motobug" | "buzzer" | "orb";
interface Ent {
  kind: EntKind; pos: THREE.Vector3; r: number; obj: THREE.Object3D; alive: boolean; timer: number; cd: number; id: number; phase: number;
  home?: THREE.Vector3; dir?: THREE.Vector3; power?: number; item?: string; cage?: THREE.Object3D; name?: string; shootT?: number; yaw?: number;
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
  dialog: null | { name: string; text: string; more: boolean };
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
  dialog: { name: string; lines: string[]; idx: number; npc: Ent } | null = null;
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
  onPauseRequest: (() => void) | null = null;
  private tmpV = new THREE.Vector3(); private tmpV2 = new THREE.Vector3(); private tmpQ = new THREE.Quaternion(); private tmpM = new THREE.Matrix4();

  constructor(private container: HTMLElement) {
    this.save = loadSave();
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
    this.mapImg = buildMapImage(256);
    this.hud = this.makeHud();
    this.applySettings();
    this.prevP.copy(this.p);
    this.resize();
    window.addEventListener("resize", this.resize);
    this.render();
  }

  private makeHud(): Hud {
    return { rings: 0, score: 0, time: 0, speed: 0, boost: 100, super: false, canSuper: false, emeralds: [...this.save.emeralds], redRings: 0, chao: 0, glyphs: 0, towers: 0, prompt: "", region: "", regionT: 0, chain: 0, chainT: 0, challenge: null, dialog: null, shield: false, shoes: 0, invinc: 0, boosting: false, tod: 0, trick: 0, trickT: 0, fps: 60, reticle: null };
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
      o.rotation.y = pn.yaw;
      const n = new THREE.Vector3(); heightAt(pn.p[0], pn.p[2], n);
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
      if (em.cond !== "none") { const cage = M.buildCage(); cage.position.set(...em.p); this.scene.add(cage); e.cage = cage; }
      e.alive = !this.save.emeralds[em.id];
      o.visible = e.alive;
      if (e.cage && (!e.alive || this.emeraldUnlocked(em.id))) e.cage.visible = false;
    }
    for (const t of L.trials) { const o = M.buildTrialStart("#ffcc00"); o.position.set(...t.start); this.addEnt({ kind: "trial", pos: V(t.start).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 4, name: t.id }); }
    for (const b of L.blitz) { const o = M.buildTrialStart("#ff4040"); o.position.set(...b.start); this.addEnt({ kind: "blitz", pos: V(b.start).add(new THREE.Vector3(0, 1.5, 0)), obj: o, r: 4, name: b.id }); }
    for (const n of L.npcs) { const o = M.buildNPC(n.id); o.position.set(...n.p); o.rotation.y = n.yaw; this.addEnt({ kind: "npc", pos: V(n.p).add(new THREE.Vector3(0, 1, 0)), obj: o, r: 1.2, name: n.id, yaw: n.yaw }); grid.addCyl(n.p[0], n.p[2], 0.8, n.p[1] - 1, n.p[1] + 2.4); }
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
      try { this.update(dt); } catch (err) { console.error(err); }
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
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.hud.fps = Math.round(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    const inp = this.input;
    inp.poll();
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
    if (this.dialog) this.inMag = 0;

    this.timers(dt);
    this.handleActions();
    this.prevP.copy(this.p);

    if (this.state === "dead") {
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
    this.updateGuardian(dt);
    this.updateSpills(dt);
    this.updateShots(dt);
    this.updateCyloop(dt);
    this.updateChallenge(dt);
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
    if (this.shoes > 0) this.shoes -= dt;
    if (this.invinc > 0) this.invinc -= dt;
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

  private handleActions() {
    const inp = this.input;
    if (this.state === "dead") return;
    // interact
    if (inp.pressed.has("interact")) this.interact();
    if (this.dialog) return;
    // super
    if (inp.pressed.has("super")) {
      if (this.super) this.setSuper(false);
      else if (this.save.emeralds.every(Boolean)) { if (this.rings >= 50) this.setSuper(true); else this.toast("Need 50 rings to transform!", "#ffd23a"); }
      else this.toast(`Collect all 7 Chaos Emeralds to go Super (${this.save.emeralds.filter(Boolean).length}/7)`, "#aaa");
    }
    // boost
    const wantBoost = inp.held.boost && (this.boost > 0 || this.super) && this.state !== "homing";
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
      for (const e of this.ents) if ((e.kind === "motobug" || e.kind === "buzzer" || e.kind === "rock") && e.alive && e.pos.distanceTo(this.p) < 9) this.destroyEnt(e);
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

  respawn() {
    this.state = "normal";
    this.p.copy(this.checkpoint).add(new THREE.Vector3(0, 0.5, 2));
    this.p.y = groundAt(this.p.x, this.p.z, this.p.y + 3, false).h;
    this.vel.set(0, 0, 0); this.grounded = true; this.rolling = false; this.ball = false; this.stomping = false; this.boosting = false;
    this.rig.root.visible = true; this.invuln = 2;
    this.prevP.copy(this.p);
    this.clearLoop();
  }

  private checkWorldBounds() {
    if (this.state === "dead") return;
    if (Math.hypot(this.p.x, this.p.z) > 1250 || this.p.y < -40) { this.toast("Out of bounds!", "#faa"); this.respawn(); }
  }

  // ----- rails & loops -----
  private tryAttach() {
    const c = this.tmpV.copy(this.p); c.y += 0.4;
    const sp = this.vel.length();
    for (const path of paths) {
      if (path.kind === "loop") {
        if (!this.grounded || sp < 18) continue;
        const d0 = path.pts[0].distanceTo(this.p);
        if (d0 < 12) {
          for (let i = 0; i < 12; i++) {
            if (path.pts[i].distanceTo(this.p) < 3.2 && this.vel.dot(path.tan[i]) / sp > 0.6) {
              this.state = "loop"; this.rail = path; this.railS = i * path.step(); this.railSpeed = Math.max(sp, 38); this.rolling = false;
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
  private loopStep(h: number) {
    const path = this.rail!;
    this.railS += this.railSpeed * h;
    path.sample(this.railS, this.p, this.railTan, this.railUp);
    this.normal.copy(this.railUp);
    this.vel.copy(this.railTan).multiplyScalar(this.railSpeed);
    if (this.railS >= path.length - 0.5) {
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
      if (!(e.kind === "motobug" || e.kind === "buzzer" || e.kind === "monitor" || e.kind === "balloon" || e.kind === "spring" || e.kind === "bumper" || e.kind === "orb" || e.kind === "rock")) continue;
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
        if (!this.emeraldUnlocked(e.id)) {
          e.cd = 3;
          const spec = L.emeralds.find((s) => s.id === e.id)!;
          this.toast(`Sealed! ${spec.hint}`, "#ccc");
          break;
        }
        e.alive = false; e.obj.visible = false;
        this.save.emeralds[e.id] = true;
        this.shrineEms[e.id].visible = true;
        const n = this.save.emeralds.filter(Boolean).length;
        audio.play("emerald"); this.toast(`${e.name}! ${n}/7 Chaos Emeralds`, EM_COLORS[e.id], true);
        this.burst(e.pos.x, e.pos.y, e.pos.z, 60, EM_COLORS[e.id], 16);
        this.camShake = 0.4; this.score += 5000;
        if (n === 7) {
          this.toast("All 7 Emeralds! Press X with 50 rings to go SUPER!", "#ffd23a", true);
          if (!this.save.stats.allEmeraldsTime) { this.save.stats.allEmeraldsTime = this.save.stats.playTime; this.toast(`All-Emeralds time: ${fmtTime(this.save.stats.playTime)}`, "#ffffff", true); }
        }
        this.persist();
        break;
      }
      case "motobug": case "buzzer": {
        if (atk) {
          this.destroyEnt(e);
          if (!this.grounded && !homing && this.state === "normal") { this.vel.y = Math.max(this.vel.y, 16); this.jumpCount = 1; }
        } else this.hurt(e.pos);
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
    for (const e of this.ents) if (e.kind === "emerald" && e.cage) e.cage.visible = e.alive && !this.emeraldUnlocked(e.id);
  }

  private destroyEnt(e: Ent) {
    e.alive = false; e.obj.visible = false;
    if (e.kind === "rock") {
      e.timer = 60;
      audio.play("hit");
      this.burst(e.pos.x, e.pos.y, e.pos.z, 24, "#b0876a", 14);
      this.spawnSpill(e.pos, 5, false);
      this.score += 50;
      return;
    }
    e.timer = 60;
    audio.play("hit");
    this.burst(e.pos.x, e.pos.y + 0.5, e.pos.z, 26, "#ff8040", 14);
    this.burst(e.pos.x, e.pos.y + 0.5, e.pos.z, 10, "#555", 8);
    this.score += 100 * Math.max(1, this.chain);
    this.boost = Math.min(100, this.boost + 12);
    this.save.stats.badniks++;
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
      this.dialog.idx++;
      audio.play("talk");
      if (this.dialog.idx >= this.dialog.lines.length) this.dialog = null;
      return;
    }
    let best: Ent | null = null, bd = 7;
    for (const e of this.ents) {
      if (!(e.kind === "npc" || e.kind === "trial" || e.kind === "blitz")) continue;
      const d = e.pos.distanceTo(this.p);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) { this.tryLightSpeedDash(); return; }
    if (best.kind === "npc") { this.dialog = { name: best.name!, lines: this.npcLines(best.name!), idx: 0, npc: best }; audio.play("talk"); }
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

  private npcLines(id: string): string[] {
    const s = this.save;
    const em = s.emeralds.filter(Boolean).length, rr = s.redRings.filter(Boolean).length, ch = s.chao.filter(Boolean).length;
    const next = L.emeralds.find((e) => !s.emeralds[e.id]);
    const medals = Object.keys(s.trials).length;
    if (id === "tails") {
      const l = ["Sonic! Welcome to Emerald Plains. The Chaos Emeralds are scattered all over this zone!"];
      if (em === 0) l.push("Try the diagonal spring by the plaza — I spotted a green glow up on that platform!");
      l.push(`We've got ${em}/7 emeralds. ${next ? "Next lead: " + next.hint : "That's all of them! Press X with 50 rings to go Super!"}`);
      l.push("Climb the four Towers by grinding their spiral rails — each one reveals secrets on your map (M).");
      l.push("Hold F to Cyloop! Draw a circle around badniks to trap them, or around the glowing glyph stones to awaken them.");
      if (s.towers.filter(Boolean).length < 4) l.push(`Towers activated: ${s.towers.filter(Boolean).length}/4.`);
      l.push("Tip: after springs and dash rings press R for tricks — they refill your boost!");
      return l;
    }
    if (id === "knuckles") {
      const l = ["Hmph. Came to climb Mt. Aurora? The rail behind me goes straight to the summit."];
      l.push(s.guardian ? "You actually beat the Egg Colossus? ...Not bad. Bet you can't do it faster." : "There's a giant Eggman robot in the arena to the southeast. Aim for its glowing orbs with homing attacks!");
      l.push(`Time trial medals earned: ${medals}/4. Gold medals are for real speedsters.`);
      l.push("Legend says a spire in the east reaches the clouds. The sky rails up there lead to an emerald.");
      return l;
    }
    const l = ["Sonic~! Isn't the Sunset Coast beautiful?"];
    l.push(`You've rescued ${ch}/12 Chao! They're playing in the garden at the Plaza.`);
    l.push(`Red Star Rings: ${rr}/20. ${rr < 10 ? "Collect 10 to open the shrine!" : "The shrine is open!"}`);
    l.push("Rumor has it there's a tiny island far, far west, across the open ocean... only reachable by running on water!");
    l.push("The end of the pier has something shiny too~");
    return l;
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
      if (d2 > 350 * 350) continue;
      switch (e.kind) {
        case "spring": if (e.timer > 0) { e.timer -= dt; const top = e.obj.getObjectByName("top"); if (top) top.position.y = 0.5 + Math.max(0, e.timer) * 2.3; } break;
        case "dashring": e.obj.rotateZ(dt * 2); break;
        case "monitor": e.obj.rotation.y += dt; break;
        case "bumper": { const s = e.obj.getObjectByName("star"); if (s) s.rotation.y += dt * 3; if (e.timer > 0) { e.timer -= dt; e.obj.scale.setScalar(1 + e.timer); } else e.obj.scale.setScalar(1); break; }
        case "balloon": e.obj.position.y = e.pos.y + Math.sin(t * 2 + e.phase) * 0.4; break;
        case "redring": e.obj.rotation.y += dt * 2; e.obj.position.y = e.pos.y + Math.sin(t * 2 + e.phase) * 0.3; break;
        case "emerald": {
          e.obj.rotation.y += dt * 1.5; e.obj.position.y = e.pos.y + Math.sin(t * 1.5) * 0.4;
          if (e.cage) e.cage.rotation.y += dt * 0.2;
          break;
        }
        case "chao": { e.obj.position.y = e.pos.y - 0.8 + Math.abs(Math.sin(t * 3 + e.phase)) * 0.5; e.obj.rotation.y = Math.atan2(px - e.pos.x, pz - e.pos.z); break; }
        case "glyph": { const r = e.obj.getObjectByName("rune"); if (r) { r.rotation.y += dt * 2; r.position.y = 5 + Math.sin(t * 2 + e.phase) * 0.3; } break; }
        case "trial": case "blitz": { const ic = e.obj.getObjectByName("icon"); if (ic) ic.rotation.y += dt * 2; e.obj.visible = !this.challenge; break; }
        case "checkpoint": { if (e.timer > 0) { e.timer -= dt; const b = e.obj.getObjectByName("ball"); if (b) b.parent!.rotation.y += dt * 20; } break; }
        case "npc": {
          const near = d2 < 100;
          const target = near ? Math.atan2(px - e.pos.x, pz - e.pos.z) : e.yaw!;
          e.obj.rotation.y += angleDiff(e.obj.rotation.y, target) * Math.min(1, dt * 4);
          e.obj.position.y = e.pos.y - 1 + Math.abs(Math.sin(t * 2 + e.phase)) * (near ? 0.15 : 0.05);
          e.obj.traverse((o) => { if (o.name === "tail") o.rotation.y = Math.sin(t * 8) * 0.5; });
          break;
        }
        case "motobug": {
          const d = Math.sqrt(d2);
          let tx: number, tz: number, sp: number;
          if (d < 30 && this.state !== "dead") { tx = px; tz = pz; sp = 11; }
          else { const a = t * 0.4 + e.phase; tx = e.home!.x + Math.cos(a) * 9; tz = e.home!.z + Math.sin(a) * 9; sp = 5; }
          const mx = tx - e.pos.x, mz = tz - e.pos.z; const ml = Math.hypot(mx, mz);
          if (ml > 0.5) { e.pos.x += (mx / ml) * sp * dt; e.pos.z += (mz / ml) * sp * dt; e.obj.rotation.y = Math.atan2(mx, mz); }
          if (Math.hypot(e.pos.x - e.home!.x, e.pos.z - e.home!.z) > 60) { e.pos.x = lerp(e.pos.x, e.home!.x, dt); e.pos.z = lerp(e.pos.z, e.home!.z, dt); }
          e.pos.y = Math.max(heightAt(e.pos.x, e.pos.z), 0) + 0.2;
          e.obj.position.copy(e.pos); e.obj.position.y -= 0.2 - Math.abs(Math.sin(t * 12 + e.phase)) * 0.1;
          e.pos.y += 1;
          break;
        }
        case "buzzer": {
          const hx = e.home!.x + Math.sin(t * 0.6 + e.phase) * 7, hz = e.home!.z + Math.cos(t * 0.45 + e.phase) * 7;
          e.pos.set(hx, e.home!.y + Math.sin(t * 2 + e.phase) * 0.6, hz);
          e.obj.position.copy(e.pos);
          const d = Math.sqrt(d2);
          e.obj.rotation.y = d < 45 ? Math.atan2(px - e.pos.x, pz - e.pos.z) : t * 0.5 + e.phase;
          e.obj.children.forEach((c) => { if (c.name === "wing") c.rotation.y = Math.sin(t * 40) * 0.4; });
          e.shootT! -= dt;
          if (d < 45 && e.shootT! <= 0 && this.state !== "dead") { e.shootT = 3.2; this.fireShot(e.pos); }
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
    const d = Math.hypot(this.p.x - g.home.x, this.p.z - g.home.z);
    const t = this.playTime;
    const legs = g.obj.userData.legs as THREE.Group[];
    if (!g.active) {
      if (d < L.guardian.radius && this.state !== "dead" && !g.dead) {
        g.active = true; g.hp = 3; g.state = "walk"; g.fightT = 0; g.cd = 2; g.dead = false;
        g.obj.visible = true; g.orbs.forEach((o) => { o.alive = true; o.obj.visible = true; });
        audio.play("boss"); this.toast(g.dead || this.save.guardian ? "Egg Colossus — REMATCH!" : "WARNING: Egg Colossus approaching!", "#ff4040", true);
        this.camShake = 0.6;
      } else {
        g.obj.visible = !this.save.guardian || true;
        g.pos.lerp(g.home, dt * 0.5);
        g.obj.position.copy(g.pos);
        legs.forEach((l, i) => (l.rotation.x = Math.sin(t + i * Math.PI) * 0.05));
        g.orbs.forEach((o) => { o.alive = !g.dead; o.obj.visible = true; });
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
    // body collision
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
      const best = this.save.guardianBest;
      if (!best || g.fightT < best) this.save.guardianBest = g.fightT;
      this.toast(`Egg Colossus destroyed! ${fmtTime(g.fightT)}${!best || g.fightT < best ? " NEW RECORD" : ""}`, "#ffd23a", true);
      if (first) this.toast("The Red Emerald's seal is broken!", "#ff3040", true);
      this.spawnSpill(g.pos.clone().setY(g.pos.y + 10), 30, false);
      this.refreshCages(); this.persist();

    } else { g.state = "stagger"; g.t = 0; }
    // bounce back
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
          // check intersection with earlier segments
          for (let i = 0; i < this.loopPts.length - 3; i++) {
            const a = this.loopPts[i], b = this.loopPts[i + 1];
            const tt = segIntersect(last.x, last.z, cur.x, cur.z, a.x, a.z, b.x, b.z);
            if (tt >= 0) {
              const poly = this.loopPts.slice(i + 1).map((p) => ({ x: p.x, z: p.z }));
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
    // flash
    const shape = new THREE.Shape(poly.map((p) => new THREE.Vector2(p.x, -p.z)));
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
      else if (e.kind === "monitor") { this.touchEnt(e, true); hits++; }
      else if (e.kind === "glyph" && !this.save.glyphs[e.id]) {
        this.save.glyphs[e.id] = true; this.setGlyphDone(e);
        const n = this.save.glyphs.filter(Boolean).length;
        audio.play("emerald");
        this.toast(`Glyph Stone awakened! ${n}/8`, "#66ffe0", true);
        this.spawnSpill(e.pos.clone().setY(e.pos.y + 4), 30, false);
        this.score += 2000; hits++;
        if (n === 8) { this.toast("All glyphs awakened! Your boost gauge now refills faster.", "#66ffe0", true); }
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
    if (this.dialog) {
      if (this.dialog.npc.pos.distanceTo(this.p) > 12) this.dialog = null;
    }
    if (!this.dialog) {
      for (const e of this.ents) {
        if (!e.alive) continue;
        const d = e.pos.distanceTo(this.p);
        if (d > 7) continue;
        if (e.kind === "npc") prompt = `[E] Talk to ${e.name![0].toUpperCase() + e.name!.slice(1)}`;
        else if (e.kind === "trial" && !this.challenge) { const t = L.trials.find((x) => x.id === e.name)!; const b = this.save.trials[t.id]; prompt = `[E] Time Trial: ${t.name}  (Gold ${fmtTime(t.medals[0])}${b !== undefined ? ` • Best ${fmtTime(b)}` : ""})`; }
        else if (e.kind === "blitz" && !this.challenge) { const b = L.blitz.find((x) => x.id === e.name)!; const best = this.save.blitz[b.id]; prompt = `[E] ${b.name}: ${b.target} badniks in ${b.time}s${best !== undefined ? ` • Best ${fmtTime(best)}` : ""}`; }
        else if (e.kind === "glyph" && !this.save.glyphs[e.id]) prompt = "Hold [F] and run a circle around the Glyph Stone to awaken it";
      }
      if (!prompt && this.charging) prompt = `Spin Dash charge ${Math.round(this.spinCharge * 100)}%`;
    }
    this.hud.prompt = prompt;
  }

  private updateHud(dt: number) {
    const h = this.hud;
    h.rings = this.rings; h.score = this.score; h.time = this.playTime;
    const sp = this.state === "rail" || this.state === "loop" ? this.railSpeed : Math.hypot(this.vel.x, this.vel.z);
    h.speed = sp;
    this.save.stats.maxSpeed = Math.max(this.save.stats.maxSpeed, sp);
    this.save.stats.distance += sp * dt;
    if (this.save.glyphs.every(Boolean) && !this.boosting) this.boost = Math.min(100, this.boost + dt * 3);
    h.boost = this.boost; h.super = this.super; h.canSuper = this.save.emeralds.every(Boolean) && this.rings >= 50 && !this.super;
    h.emeralds = [...this.save.emeralds];
    h.redRings = this.save.redRings.filter(Boolean).length;
    h.chao = this.save.chao.filter(Boolean).length;
    h.glyphs = this.save.glyphs.filter(Boolean).length;
    h.towers = this.save.towers.filter(Boolean).length;
    h.chain = this.chain; h.chainT = this.chainT;
    h.shield = this.shield; h.shoes = Math.max(0, this.shoes); h.invinc = Math.max(0, this.invinc); h.boosting = this.boosting;
    h.tod = this.tod; h.trick = this.tricks; h.trickT = this.trickT;
    this.regionCheck -= dt;
    if (this.regionCheck <= 0) {
      this.regionCheck = 0.5;
      const r = regionName(this.p.x, this.p.z);
      if (r !== h.region) { h.region = r; h.regionT = performance.now(); }
    }
    const c = this.challenge;
    if (c) {
      if (c.type === "trial") h.challenge = { name: c.name, time: fmtTime(c.t), info: `Gate ${c.gate + 1}/${c.gates.length}`, medals: `🥇${fmtTime(c.medals![0])} 🥈${fmtTime(c.medals![1])} 🥉${fmtTime(c.medals![2])}` };
      else h.challenge = { name: c.name, time: fmtTime(Math.max(0, c.limit - c.t)), info: `Badniks ${c.kills}/${c.target}` };
    } else h.challenge = null;
    h.dialog = this.dialog ? { name: this.dialog.name[0].toUpperCase() + this.dialog.name.slice(1), text: this.dialog.lines[this.dialog.idx] ?? "", more: this.dialog.idx < this.dialog.lines.length - 1 } : null;
    // missions (checked twice a second)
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
    // towers activation
    L.towers.forEach((t, i) => {
      if (this.save.towers[i]) return;
      if (Math.hypot(this.p.x - t.p[0], this.p.z - t.p[2]) < 11 && this.p.y > t.p[1] - 0.6 && this.p.y < t.p[1] + 3) {
        this.save.towers[i] = true;
        audio.play("tower"); this.toast(`${t.name} activated! Secrets revealed on the map`, "#9fe8ff", true);
        this.burst(t.p[0], t.p[1] + 2, t.p[2], 50, "#9fe8ff", 16);
        this.score += 3000; this.persist();
      }
    });
  }

  // ================= VISUALS =================
  private animateSonic(dt: number) {
    const r = this.rig;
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
    if (showBall) {
      r.ball.rotation.x += dt * (this.charging ? 40 : 10 + sp * 0.6);
    }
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
          // impatient foot tap + finger wag
          const tap = Math.max(0, Math.sin(this.playTime * 9));
          r.legR.rotation.set(-tap * 0.35, 0, 0);
          r.armR.rotation.set(-1.6, 0, 0.2 + Math.sin(this.playTime * 12) * 0.25);
          if (Math.floor(this.playTime * 9 / Math.PI) !== this.lastTap && tap > 0.9) { this.lastTap = Math.floor(this.playTime * 9 / Math.PI); if (this.frame % 2 === 0) audio.play("tap"); }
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
    // Fans spin
    for (const f of this.fanObjs) { const b = f.obj.getObjectByName("blades"); if (b) b.rotation.y += dt * 12; }
    // Day / night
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
    (this.scene.fog as THREE.Fog).color.copy(d.skyUniforms.horizon.value);
    d.waterUniforms.uTime.value = t;
    d.water.position.x = Math.round(this.camera.position.x / 20) * 20;
    d.water.position.z = Math.round(this.camera.position.z / 20) * 20;
    (this.scene.fog as THREE.Fog).color.copy(sky).lerp(new THREE.Color("#ffffff"), 0.15 * day);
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
    // Chao garden
    for (const c of this.gardenChao) {
      if (!c.obj.visible) continue;
      c.a += dt * c.sp;
      c.obj.position.set(L.garden[0] + Math.cos(c.a) * c.r, L.garden[1] + Math.abs(Math.sin(t * 4 + c.a * 3)) * 0.4, L.garden[2] + Math.sin(c.a) * c.r);
      c.obj.rotation.y = -c.a;
    }
    this.shrineEms.forEach((o, i) => { o.rotation.y += dt; o.position.y = L.shrine[1] + 4 + Math.sin(t * 2 + i) * 0.3; });
    // birds
    for (const b of this.birds) {
      const fc = [[0, 0, 220, 60], [LM.lake.x, LM.lake.z, 180, 45], [LM.mountain.x, LM.mountain.z + 200, 260, 120], [LM.beach.x, LM.beach.z - 100, 200, 40]][b.flock];
      const a = t * 0.12 + b.flock * 1.7 + b.off * 0.05;
      const r = fc[2] + (b.off % 3) * 5;
      b.obj.position.set(fc[0] + Math.cos(a) * r + (b.off % 2) * 4, fc[3] + Math.sin(t + b.off) * 2 + b.off * 0.8, fc[1] + Math.sin(a) * r - b.off * 3);
      b.obj.rotation.y = -a;
      b.obj.children.forEach((c, i) => { if (c.name === "w") c.rotation.z = (i === 1 ? 1 : -1) * Math.sin(t * 10 + b.off) * 0.6; });
    }
    // fish (fixed schedule)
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
    // flickies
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
      const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1; // visual-only randomness (never affects gameplay/world)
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
    const sp = this.state === "rail" || this.state === "loop" ? this.railSpeed : Math.hypot(this.vel.x, this.vel.z);
    const now = performance.now() / 1000;
    if (!idle && this.save.settings.autoCam && now - this.input.lastMouseTime > 1.0 && sp > 14 && this.state !== "homing" && this.state !== "loop") {
      const ty = Math.atan2(-this.vel.x, -this.vel.z);
      this.camYaw += angleDiff(this.camYaw, ty) * Math.min(1, dt * (0.6 + sp * 0.03));
      this.camPitch = damp(this.camPitch, 0.26, 1.2, dt);
    }
    const dist = idle ? 14 : 7.5 + clamp(sp, 0, 90) * 0.055 + (this.boosting ? 1.5 : 0);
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
    // reticle screen pos for HUD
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
      else if (e.kind === "npc") out.push({ x: e.pos.x, z: e.pos.z, c: "#ffffff", s: 4, shape: "c" });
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
    // player arrow (always up = camera forward)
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

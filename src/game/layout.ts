// CORE: The fixed zone layout. Everything here is deterministic — identical every session.
import { heightAt, LM } from "./terrain";
import { mulberry32 } from "./utils";

export type V3 = [number, number, number];
export const G = (x: number, z: number, off = 0): V3 => [x, heightAt(x, z) + off, z];

export interface EmeraldSpec { id: number; p: V3; color: string; name: string; cond: "none" | "trial_hill" | "guardian" | "redrings"; hint: string }
export interface TrialSpec { id: string; name: string; start: V3; gates: V3[]; medals: [number, number, number]; desc: string }
import type { NPCId } from "./social";

export interface BlitzSpec { id: string; name: string; start: V3; center: [number, number]; radius: number; target: number; time: number }
export interface NPCSpec { id: NPCId; name: string; p: V3; yaw: number }

// Emerald spawn points are generated from a FIXED seed, so the island is identical
// every session while the locations are not hard-coded.
export function emeraldSpots(): V3[] {
  const r = mulberry32(777);
  const out: V3[] = [];
  // RESTORE v17 (deep audit v9→v10): the original single pass could return FEWER
  // than 7 spots, and the caller then pushed only the white emerald as id 6 —
  // leaving id gaps, so some emeralds never existed and 7/7 was impossible.
  // Progressive relaxation guarantees seven spots deterministically.
  for (const spacing of [240, 140, 80, 40]) {
    let guard = 0;
    while (out.length < 7 && guard++ < 9000) {
      const a = r() * Math.PI * 2, d = 130 + r() * 860;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const h = heightAt(x, z);
      if (h < 4 || h > 120) continue;                       // land only, no water, not underwater
      if (Math.hypot(x, z) < 150) continue;                 // not inside the plaza
      if (out.some((p) => Math.hypot(p[0] - x, p[2] - z) < spacing)) continue; // spread out
      out.push([x, h + 2.5, z]);
    }
    if (out.length >= 7) break;
  }
  return out;
}

export const L = {
  start: [0, 8, 40] as V3,
  masterAltar: [0, 0, 0] as V3,
  rings: [] as V3[],
  springs: [] as { p: V3; dir: V3; power: number }[],
  panels: [] as { p: V3; yaw: number }[],
  dashRings: [] as { p: V3; dir: V3; power: number }[],
  rails: [] as { pts: V3[]; kind: "rail" | "loop" }[],
  boxes: [] as { min: V3; max: V3; color: string }[],
  pillars: [] as { x: number; z: number; r: number; y0: number; y1: number; color: string }[],
  enemies: [] as { type: "motobug" | "buzzer"; p: V3 }[],
  monitors: [] as { p: V3; item: "rings" | "shield" | "speed" | "invincible" | "boost" }[],
  checkpoints: [] as { p: V3; name: string }[],
  bumpers: [] as V3[],
  fans: [] as { p: V3; h: number }[],
  rocks: [] as V3[],
  balloons: [] as V3[],
  redRings: [] as V3[],
  chao: [] as V3[],
  glyphs: [] as V3[],
  emeralds: [] as EmeraldSpec[],
  towers: [] as { p: V3; h: number; name: string }[],
  trials: [] as TrialSpec[],
  blitz: [] as BlitzSpec[],
  npcs: [] as NPCSpec[],
  guardian: { p: G(LM.arena.x, LM.arena.z) as V3, radius: 95 },
  shrine: [0, 8, -48] as V3,
  garden: [-70, 8, 55] as V3,
  windmills: [] as V3[],
  sunflowers: [] as V3[],
  totems: [] as V3[],
};

let built = false;
export function buildLayout() {
  if (built) return L;
  built = true;
  const r = mulberry32(7);

  const ringLine = (ax: number, az: number, bx: number, bz: number, n: number, off = 1.3) => {
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); L.rings.push(G(ax + (bx - ax) * t, az + (bz - az) * t, off)); }
  };
  const ringArc = (a: V3, b: V3, h: number, n: number) => {
    for (let i = 0; i < n; i++) { const t = i / (n - 1); L.rings.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * h, a[2] + (b[2] - a[2]) * t]); }
  };
  const ringCircle = (cx: number, cz: number, rad: number, n: number, off = 1.3) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; L.rings.push(G(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, off)); }
  };
  const ringsOnPath = (pts: V3[], every: number, off = 1.2) => {
    for (let i = 0; i < pts.length; i += every) L.rings.push([pts[i][0], pts[i][1] + off, pts[i][2]]);
  };
  const spring = (p: V3, dir: V3 = [0, 1, 0], power = 45) => {
    const l = Math.hypot(...dir); L.springs.push({ p, dir: [dir[0] / l, dir[1] / l, dir[2] / l], power });
  };
  const panel = (x: number, z: number, yaw: number) => L.panels.push({ p: G(x, z, 0.02), yaw });
  const box = (x: number, z: number, w: number, d: number, top: number, thick: number, color = "#c9a36b") => {
    L.boxes.push({ min: [x - w / 2, top - thick, z - d / 2], max: [x + w / 2, top, z + d / 2], color });
  };
  const pillar = (x: number, z: number, rad: number, height: number, color = "#b8a888") => {
    const y0 = heightAt(x, z) - 2;
    L.pillars.push({ x, z, r: rad, y0, y1: heightAt(x, z) + height, color });
    return heightAt(x, z) + height;
  };
  const spiral = (cx: number, cz: number, rad: number, y0: number, y1: number, turns: number, startA = 0): V3[] => {
    const pts: V3[] = [];
    const n = Math.ceil(turns * 16);
    for (let i = 0; i <= n; i++) { const t = i / n; const a = startA + t * turns * Math.PI * 2; pts.push([cx + Math.cos(a) * rad, y0 + (y1 - y0) * t, cz + Math.sin(a) * rad]); }
    return pts;
  };
  const loop = (cx: number, cz: number, yaw: number, R = 13) => {
    const base = heightAt(cx, cz);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
    const pts: V3[] = [];
    const lead = 8;
    for (let i = 0; i <= 4; i++) { const f = -lead + (lead * i) / 4; pts.push([cx + fx * f - lx * 2.6, base + 0.05, cz + fz * f - lz * 2.6]); }
    const n = 40;
    for (let i = 1; i <= n; i++) {
      const th = (i / n) * Math.PI * 2;
      const f = Math.sin(th) * R, u = (1 - Math.cos(th)) * R, lat = (i / n - 0.5) * 5.2;
      pts.push([cx + fx * f + lx * lat, base + 0.05 + u, cz + fz * f + lz * lat]);
    }
    for (let i = 1; i <= 4; i++) { const f = (lead * i) / 4; pts.push([cx + fx * f + lx * 2.6, base + 0.05, cz + fz * f + lz * 2.6]); }
    L.rails.push({ pts, kind: "loop" });
    for (let i = 6; i < pts.length - 4; i += 4) L.rings.push([pts[i][0], pts[i][1] + (i > 10 && i < 40 ? 0 : 1.2), pts[i][2]]);
    return { base, top: base + 2 * R };
  };

  // ============ HUB: Emerald Plaza ============
  ringCircle(0, 0, 60, 30);
  ringCircle(0, 0, 100, 40);
  L.checkpoints.push({ p: G(0, 20), name: "Emerald Plaza" });
  L.monitors.push({ p: G(-14, 30), item: "rings" }, { p: G(-18, 26), item: "shield" }, { p: G(14, -10), item: "speed" });
  // tutorial spring platform with green emerald
  box(48, -50, 18, 32, 20, 3, "#d9b27c");
  spring(G(48, -20), [0, 0.85, -0.53], 100); // обзор: дуга колец — сила ×2
  // All seven Chaos Emeralds spawn at fixed-but-randomised land positions each session is identical.
  const spots = emeraldSpots();
  // RESTORE v17 (deep audit v9→v10): v10 randomised the locations (kept — it feeds
  // the emerald-hunt economy) but silently DROPPED v9's puzzle gates and left hints
  // pointing at landmarks the gems no longer occupy. The v9 conds are back on top
  // of the random spots, and every hint now tells the truth.
  const emNames: [string, string, EmeraldSpec["cond"], string][] = [
    ["#27e05a", "Green Emerald", "none", "Search the open island — it isn't in a landmark this time."],
    ["#2f7bff", "Blue Emerald", "trial_hill", "Track the blue glow on dry land. Sealed until you earn a Hill Sprint medal."],
    ["#ffe23a", "Yellow Emerald", "none", "A yellow light hides inland."],
    ["#ff3040", "Red Emerald", "guardian", "Red light on open ground. Sealed until the Egg Colossus falls."],
    ["#3ff0ff", "Cyan Emerald", "none", "Cyan sparkle away from the coast."],
    ["#b04cff", "Purple Emerald", "none", "Purple glint in the interior plains."],
    ["#f2f6ff", "White Emerald", "redrings", "Collect 10 Red Star Rings to break its seal."],
  ];
  spots.forEach((p, i) => {
    const [color, name, cond, hint] = emNames[i] ?? emNames[0];
    L.emeralds.push({ id: i, p, color, name, cond, hint });
  });
  L.redRings.push([54, 22, -40]);
  ringArc([48, 10, -22], [48, 22, -46], 8, 8);
  L.windmills.push(G(-60, -40), G(70, 50));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; L.sunflowers.push(G(Math.cos(a) * 32, Math.sin(a) * 32)); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; L.totems.push(G(Math.cos(a) * 130, Math.sin(a) * 130)); }
  L.npcs.push({ id: "tails", name: "Tails", p: G(14, 24), yaw: -2.5 });

  // four speed roads out of the hub
  for (let d = 130; d <= 460; d += 110) { panel(d, 0, Math.PI / 2); panel(-d, 0, -Math.PI / 2); panel(0, d, 0); panel(0, -d, Math.PI); }
  ringLine(125, 0, 250, 0, 14); ringLine(360, 0, 470, 10, 10);
  ringLine(-125, 0, -240, -20, 12);
  ringLine(0, 125, 0, 320, 16); ringLine(0, 440, 0, 640, 16);
  ringLine(0, -125, 0, -300, 14);
  // loops
  const eLoop = loop(300, 0, Math.PI / 2);
  L.redRings.push([300, eLoop.top - 1.4, 0]);
  loop(0, 380, 0);
  loop(-300, -40, -Math.PI / 2);
  L.checkpoints.push({ p: G(200, 14), name: "East Road" });

  // ============ Towers (map reveal) ============
  const towerDefs: [number, number, string][] = [[330, -330, "Northeast Tower"], [-300, -300, "Northwest Tower"], [-260, 330, "Southwest Tower"], [300, 280, "Southeast Tower"]];
  for (const [x, z, name] of towerDefs) {
    const h = 70;
    const top = pillar(x, z, 5, h, "#9aa3b5");
    L.pillars.push({ x, z, r: 11, y0: top - 1.5, y1: top, color: "#dfe4ee" });
    const pts = spiral(x, z, 9, heightAt(x + 9, z) + 1.2, top + 1.2, 3, 0);
    pts.push([x + 4, top + 0.8, z + 2]);
    L.rails.push({ pts, kind: "rail" });
    ringsOnPath(pts, 3);
    L.towers.push({ p: [x, top, z], h, name });
    L.redRings.push([x - 5, top + 2, z - 5]);
    L.checkpoints.push({ p: G(x + 16, z + 16), name });
  }

  // ============ North: Mt. Aurora ============
  L.checkpoints.push({ p: G(24, -320), name: "Mountain Base" });
  L.npcs.push({ id: "knuckles", name: "Knuckles", p: G(22, -338), yaw: 0.6 });
  const mRail: V3[] = [];
  for (let z = -345; z >= -712; z -= 16) { const x = Math.sin(z * 0.012) * 18; mRail.push(G(x, z, z > -350 ? 1.4 : 4)); }
  mRail[0][1] = heightAt(mRail[0][0], mRail[0][2]) + 1.2;
  L.rails.push({ pts: mRail, kind: "rail" });
  ringsOnPath(mRail, 3);

  L.redRings.push(G(-330, -650, 2.5), G(310, -670, 2.5));
  spring(G(-40, -700), [0, 1, 0], 100); // обзор: дуга колец — сила ×2
  // north coast secret
  L.redRings.push(G(-150, -900, 2));

  // ============ Sky Spire & Sky Islands ============
  const sx = 380, sz = -120;
  const spTop = 160;
  L.pillars.push({ x: sx, z: sz, r: 7, y0: heightAt(sx, sz) - 2, y1: spTop, color: "#c7b7e8" });
  L.pillars.push({ x: sx, z: sz, r: 15, y0: spTop - 2, y1: spTop, color: "#efe9ff" });
  const sp = spiral(sx, sz, 11, heightAt(sx + 11, sz) + 1.2, spTop + 1.2, 4, 0);
  sp.push([sx + 5, spTop + 0.8, sz]);
  L.rails.push({ pts: sp, kind: "rail" });
  ringsOnPath(sp, 4);
  L.checkpoints.push({ p: G(sx + 22, sz + 10), name: "Sky Spire" });
  L.checkpoints.push({ p: [sx - 6, spTop, sz + 6], name: "Spire Summit" });
  const railAB: V3[] = [[sx - 10, spTop + 1.5, sz - 8], [340, 172, -180], [290, 176, -250], [236, 170, -310]];
  L.rails.push({ pts: railAB, kind: "rail" });
  box(215, -330, 34, 34, 168, 3, "#e8e0ff");
  L.redRings.push([205, 170, -340]);
  L.balloons.push([225, 178, -345], [215, 186, -352], [205, 194, -359]);
  ringCircle(215, -330, 10, 12, 0);
  L.rings.splice(L.rings.length - 12, 12);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; L.rings.push([215 + Math.cos(a) * 10, 169.3, -330 + Math.sin(a) * 10]); }
  const railBC: V3[] = [[200, 169.5, -348], [160, 178, -390], [100, 186, -440], [40, 184, -470]];
  L.rails.push({ pts: railBC, kind: "rail" });
  box(20, -480, 30, 30, 183, 3, "#e8e0ff");

  L.dashRings.push({ p: [28, 186, -462], dir: [0.3, 0.5, 0.8], power: 60 });
  const railDown: V3[] = [[30, 184.5, -462], [55, 170, -430], [80, 135, -360], [75, 100, -290], [45, 60, -230], [12, heightAt(12, -175) + 1.4, -175]];
  L.rails.push({ pts: railDown, kind: "rail" });
  ringsOnPath(railDown, 1, 1.2);
  L.redRings.push([80, 136.5, -360]);

  // ============ East: Windy Mesas ============
  L.checkpoints.push({ p: G(540, 70), name: "Mesa Gate" });

  for (const [x, z] of [[600, -40], [680, 80], [720, -120], [760, 40], [640, 160]] as [number, number][]) spring(G(x, z), [0, 1, 0], 58);
  L.redRings.push(G(720, -80, 2.5));
  const mesaRail: V3[] = [G(600, -40, 26), G(640, -70, 30), G(690, -100, 28), G(730, -130, 26)];
  L.rails.push({ pts: mesaRail, kind: "rail" });
  L.dashRings.push({ p: G(680, 80, 30), dir: [-0.4, 0.5, -0.75], power: 55 });

  // ============ Southeast: Colossus Arena ============
  const ag = L.guardian.p;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pillar(ag[0] + Math.cos(a) * 100, ag[2] + Math.sin(a) * 100, 3, 14 + (i % 3) * 6, "#a89a86"); }
  const apTop = pillar(ag[0] + 100, ag[2], 3, 14, "#a89a86");
  L.redRings.push([ag[0] + 100, apTop + 2, ag[2]]);
  spring(G(ag[0] + 92, ag[2]), [0.12, 1, 0], 100);
  // Arena springs to reach the Colossus' weak points
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; spring(G(ag[0] + Math.cos(a) * 45, ag[2] + Math.sin(a) * 45), [0, 1, 0], 44); }
  ringCircle(ag[0], ag[2], 70, 24);

  L.checkpoints.push({ p: G(ag[0] - 110, ag[2] - 30), name: "Arena Gate" });

  // ============ West: Crystal Lake ============
  L.checkpoints.push({ p: G(-300, 110), name: "Lakeshore" });
  panel(-320, 100, -Math.PI / 2); panel(-290, 100, -Math.PI / 2);
  for (let i = 0; i < 16; i++) L.rings.push([-340 - i * 12, 1.4, 100]);
  L.redRings.push([-430, 1.8, 100]);

  L.redRings.push([-1085, 3.5, 210]);
  box(-1085, 210, 16, 16, 1.6, 4, "#d9b27c");

  // ============ Southwest: Pinball Meadow ============
  const pk = LM.park;
  L.checkpoints.push({ p: G(pk.x + 70, pk.z - 60), name: "Pinball Meadow" });
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) L.bumpers.push(G(pk.x + i * 26 + (j % 2) * 8, pk.z + j * 26));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; L.bumpers.push(G(pk.x + Math.cos(a) * 70, pk.z + Math.sin(a) * 70)); }
  const fanDefs: [number, number, number][] = [[pk.x - 50, pk.z + 40, 32], [pk.x + 50, pk.z + 45, 40], [pk.x, pk.z - 60, 48]];
  for (const [x, z, h] of fanDefs) {
    L.fans.push({ p: G(x, z), h });
    const gy = heightAt(x, z);
    box(x + 9, z, 10, 10, gy + h - 4, 1.5, "#ff9ad0");
    for (let k = 0; k < 6; k++) L.rings.push([x, gy + 5 + k * 5, z]);
  }
  L.redRings.push([pk.x + 50 + 9, heightAt(pk.x + 50, pk.z + 45) + 38, pk.z + 45]);
  for (let i = 0; i < 6; i++) L.balloons.push([pk.x - 20 + i * 8, heightAt(pk.x, pk.z) + 12 + i * 5, pk.z - 10]);
  L.redRings.push([pk.x + 28, heightAt(pk.x, pk.z) + 46, pk.z - 10]);
  L.monitors.push({ p: G(pk.x - 10, pk.z + 12), item: "invincible" });

  // ============ Northwest: Ancient Ruins ============
  const ru = LM.ruins;
  L.checkpoints.push({ p: G(ru.x + 80, ru.z + 60), name: "Ancient Ruins" });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 1.6;
    const top = pillar(ru.x + Math.cos(a) * (18 + i * 1.5), ru.z + Math.sin(a) * (18 + i * 1.5), 2.6, 4.5 + i * 4.5);
    if (i === 7) L.redRings.push([ru.x + Math.cos(a) * (18 + i * 1.5), top + 2, ru.z + Math.sin(a) * (18 + i * 1.5)]);
    L.rings.push([ru.x + Math.cos(a) * (18 + i * 1.5), top + 1.4, ru.z + Math.sin(a) * (18 + i * 1.5)]);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const x = ru.x + Math.cos(a) * 75, z = ru.z + Math.sin(a) * 75;
    pillar(x, z, 3, 12, "#bfb08e");
  }
  for (const [x, z, yaw] of [[ru.x - 60, ru.z + 20, 0], [ru.x + 40, ru.z - 60, 1]] as [number, number, number][]) {
    const gy = heightAt(x, z);
    const dx = Math.cos(yaw) * 8, dz = Math.sin(yaw) * 8;
    pillar(x + dx, z + dz, 2.2, 14, "#bfb08e"); pillar(x - dx, z - dz, 2.2, 14, "#bfb08e");
    box(x, z, 20, 20 * 0 + 5, gy + 16, 2.5, "#cbbd98");
  }
  L.glyphs.push(G(ru.x, ru.z));

  // ============ Northeast: Whispering Forest ============
  const fo = LM.forest;
  L.checkpoints.push({ p: G(fo.x - 80, fo.z + 90), name: "Whispering Forest" });
  const fgy = heightAt(fo.x + 40, fo.z - 50);
  box(fo.x + 40, fo.z - 50, 16, 16, fgy + 18, 2, "#8a5a2b");
  spring(G(fo.x + 28, fo.z - 50), [0, 1, 0], 52);
  L.redRings.push([fo.x + 44, fgy + 20.5, fo.z - 54]);

  // ============ South: Sunset Coast ============
  L.checkpoints.push({ p: G(20, 760), name: "Sunset Coast" });
  L.npcs.push({ id: "amy", name: "Amy", p: G(40, 770), yaw: 3.0 });
  // Master Emerald Altar right behind Knuckles at Mountain Base
  L.masterAltar = G(22, -354);
  // Expanded cast across the zone (fixed locations)
  L.npcs.push(
    { id: "vector", name: "Vector", p: G(-28, 22), yaw: 2.2 },
    { id: "cream",  name: "Cream",  p: G(-64, 58), yaw: 1.8 },
    { id: "shadow", name: "Shadow", p: G(ru.x + 35, ru.z + 25), yaw: 0.8 },
    { id: "rouge",  name: "Rouge",  p: G(-45, -310), yaw: 1.2 },
    { id: "eggman", name: "Eggman", p: G(ag[0] - 95, ag[2] - 55), yaw: -0.9 },
    { id: "metal",  name: "Metal Sonic", p: G(530, 48), yaw: -1.4 },
    { id: "big",    name: "Big",    p: G(-308, 124), yaw: -1.6 },
    { id: "silver", name: "Silver", p: G(sx + 18, sz + 22), yaw: -0.8 },
    { id: "blaze",  name: "Blaze",  p: G(-18, -710), yaw: 0.4 }
  );
  for (let z = 900; z <= 1080; z += 30) box(0, z + 15, 8, 30, 2.4, 1.2, "#a8743f");
  for (let z = 900; z <= 1080; z += 20) L.rings.push([0, 3.8, z]);
  L.redRings.push([0, 4.4, 1092]);
  L.monitors.push({ p: [3, 2.4, 1080], item: "boost" });
  const coastRail: V3[] = [];
  for (let a = 130; a >= 50; a -= 5) { const rad = Math.PI * a / 180; const x = Math.cos(rad) * 760, z = Math.sin(rad) * 760; coastRail.push(G(x, z, 6 + Math.sin(a * 0.2) * 2)); }
  L.rails.push({ pts: coastRail, kind: "rail" });

  // ============ Chao, glyphs, rocks, monitors ============
  for (const [x, z] of [[120, -150], [-150, -200], [-700, -200], [-780, 300], [-250, 700], [250, 720], [760, 300], [800, -200], [600, -650], [-600, -700], [150, 480], [-60, -560]] as [number, number][]) L.chao.push(G(x, z));
  for (const [x, z] of [[200, 200], [-220, -120], [-650, 380], [650, -300], [0, 600], [-850, -50], [850, 150]] as [number, number][]) L.glyphs.push(G(x, z));
  for (let i = 0; i < 30; i++) {
    const a = r() * Math.PI * 2, d = 160 + r() * 650;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (heightAt(x, z) > 2) L.rocks.push(G(x, z));
  }
  const monItems = ["rings", "rings", "shield", "speed", "boost", "rings", "invincible", "shield"] as const;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2, d = 240 + (i % 4) * 140;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (heightAt(x, z) > 2) L.monitors.push({ p: G(x, z), item: monItems[i % monItems.length] });
  }
  // scattered ring clusters in fields (fixed)
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 200 + r() * 700;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (heightAt(x, z) < 2) continue;
    const yaw = r() * Math.PI;
    ringLine(x, z, x + Math.cos(yaw) * 40, z + Math.sin(yaw) * 40, 7);
  }
  // Field springs launching arcs of rings (fixed)
  for (const [x, z, dx, dz] of [[150, 150, 1, 1], [-160, 140, -1, 1], [-170, -170, -1, -1], [180, -200, 1, -1], [420, 200, 0, 1], [-420, -120, 0, -1]] as [number, number, number, number][]) {
    spring(G(x, z), [dx * 0.52, 1, dz * 0.52], 78); // обзор: ЭТИ пружины дуг были слабыми (50) — теперь дуга пролетается целиком
    const p0 = G(x, z, 2);
    ringArc(p0, G(x + dx * 60, z + dz * 60, 1.5), 30, 9);
  }

  // ============ Enemies (fixed seeded placement) ============
  const clusters: [number, number, number, number, number][] = [
    [fo.x, fo.z, 110, 12, 4], [-200, 250, 90, 9, 2], [LM.mesa.x, LM.mesa.z, 180, 5, 6], [ru.x, ru.z, 90, 6, 2],
    [0, 780, 120, 5, 1], [260, -180, 80, 4, 1], [-360, 80, 60, 4, 1], [pk.x, pk.z, 90, 2, 4], [0, -420, 60, 3, 2], [180, 380, 80, 4, 1], [-600, 400, 80, 4, 1], [-650, -150, 90, 4, 1],
  ];
  for (const [cx, cz, rad, moto, buzz] of clusters) {
    for (let i = 0; i < moto + buzz; i++) {
      const a = r() * Math.PI * 2, d = r() * rad;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (heightAt(x, z) < 1) continue;
      L.enemies.push({ type: i < moto ? "motobug" : "buzzer", p: G(x, z, i < moto ? 0 : 8) });
    }
  }

  // ============ Challenges ============
  L.trials.push({ id: "hill", name: "Hill Sprint", desc: "Blast down the East Road through the loop to the Mesa Gate.", start: G(60, 0), gates: [G(150, 0), G(240, 0), G(360, 0), G(450, 12), G(560, 60)], medals: [14, 19, 28] });
  const lakeG: V3[] = [];
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI * 2; lakeG.push(G(LM.lake.x + Math.cos(a) * 300, LM.lake.z + Math.sin(a) * 300)); }
  L.trials.push({ id: "lake", name: "Lakeside Dash", desc: "Circle Crystal Lake. Brave speedsters cut across the water.", start: G(LM.lake.x + 300, LM.lake.z - 20), gates: lakeG, medals: [34, 50, 75] });
  L.trials.push({ id: "ruins", name: "Ruins Run", desc: "Weave through the Ancient Ruins.", start: G(-360, -380), gates: [[-440, -360], [-520, -420], [-470, -500], [-560, -520], [-600, -430], [-540, -340], [-440, -300]].map(([x, z]) => G(x, z)), medals: [20, 28, 40] });
  const coastG: V3[] = [];
  for (let a = 115; a >= 55; a -= 10) { const rad = (Math.PI * a) / 180; coastG.push(G(Math.cos(rad) * 780, Math.sin(rad) * 780)); }
  L.trials.push({ id: "coast", name: "Coastline Cruise", desc: "Race along the Sunset Coast.", start: G(Math.cos(2.18) * 780, Math.sin(2.18) * 780), gates: coastG, medals: [22, 30, 45] });
  L.blitz.push({ id: "forest", name: "Forest Blitz", start: G(fo.x - 60, fo.z + 60), center: [fo.x, fo.z], radius: 150, target: 10, time: 50 });
  L.blitz.push({ id: "plains", name: "Plains Blitz", start: G(-170, 200), center: [-200, 250], radius: 130, target: 7, time: 40 });

  return L;
}

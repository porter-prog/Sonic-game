// CORE: fixed hand-authored heightfield (seeded noise + authored landmarks). Always identical.
import * as THREE from "three";
import { fbm, noise2, smoothstep, lerp, clamp } from "./utils";

export const WORLD_SIZE = 2600;
export const HALF = WORLD_SIZE / 2;
export const SEG = 216;
export const CELL = WORLD_SIZE / SEG;
export const WATER_LEVEL = 0;

// Landmark centers (shared with layout)
export const LM = {
  hub: { x: 0, z: 0 },
  mountain: { x: 0, z: -720 },
  mesa: { x: 640, z: 20 },
  lake: { x: -560, z: 100 },
  arena: { x: 520, z: 430 },
  park: { x: -430, z: 520 },
  ruins: { x: -480, z: -430 },
  forest: { x: 480, z: -420 },
  beach: { x: 0, z: 860 },
};

// Flattened pads (loops, arenas, parks). h = null -> use natural height at center.
export const FLATS: { x: number; z: number; r: number; h: number | null }[] = [
  { x: 300, z: 0, r: 70, h: null },
  { x: 0, z: 380, r: 70, h: null },
  { x: -300, z: -40, r: 70, h: null },
  { x: LM.arena.x, z: LM.arena.z, r: 120, h: 22 },
  { x: LM.park.x, z: LM.park.z, r: 130, h: 12 },
  { x: LM.ruins.x, z: LM.ruins.z, r: 110, h: null },
];

function gauss(x: number, z: number, cx: number, cz: number, r: number) {
  const dx = x - cx, dz = z - cz;
  return Math.exp(-(dx * dx + dz * dz) / (r * r));
}

function baseHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  let h = 14 + fbm(x * 0.0032 + 10, z * 0.0032 - 4, 4) * 30;
  h += fbm(x * 0.013, z * 0.013, 2) * 4;
  // Northern mountain range
  const ridge = 1 - Math.abs(noise2(x * 0.011, z * 0.011));
  h += gauss(x, z, LM.mountain.x, LM.mountain.z, 320) * (150 + ridge * 40);
  h += gauss(x, z, -330, -650, 150) * 75 + gauss(x, z, 310, -670, 140) * 85;
  // Eastern terraced mesas
  const me = smoothstep(440, 260, Math.hypot(x - LM.mesa.x, z - LM.mesa.z));
  if (me > 0) {
    const n = fbm(x * 0.0055 + 3, z * 0.0055 + 7, 3) * 0.5 + 0.5;
    const t = Math.floor(n * 5) / 5;
    h = lerp(h, 14 + t * 95, me);
  }
  // Western lake basin
  const lk = Math.hypot(x - LM.lake.x, z - LM.lake.z);
  h = lerp(h, -18, smoothstep(270, 130, lk));
  h += smoothstep(42, 12, lk) * 26;
  // Hub plateau
  h = lerp(h, 8, smoothstep(210, 115, r));
  // Island falloff
  const ang = Math.atan2(z, x);
  const edge = 1000 + noise2(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + 5) * 90;
  h = lerp(h, 4, smoothstep(edge - 300, edge - 150, r) * (z > 300 ? 1 : 0.55));
  h = lerp(h, -30, smoothstep(edge - 150, edge + 40, r));
  return h;
}

export function rawHeight(x: number, z: number) {
  let h = baseHeight(x, z);
  for (const f of FLATS) {
    const d = Math.hypot(x - f.x, z - f.z);
    if (d < f.r) {
      const fh = f.h ?? baseHeight(f.x, f.z);
      h = lerp(h, fh, smoothstep(f.r, f.r * 0.6, d));
    }
  }
  return h;
}

let heights: Float32Array | null = null;
const N = SEG + 1;

export function initTerrain() {
  if (heights) return;
  heights = new Float32Array(N * N);
  for (let iz = 0; iz < N; iz++)
    for (let ix = 0; ix < N; ix++) heights[iz * N + ix] = rawHeight(-HALF + ix * CELL, -HALF + iz * CELL);
}

const tmpN = new THREE.Vector3();
// Exact height of rendered triangle mesh (diagonal from (x0,z1) to (x1,z0))
export function heightAt(x: number, z: number, outNormal?: THREE.Vector3): number {
  if (!heights) initTerrain();
  const H = heights!;
  const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  if (fx < 0 || fz < 0 || fx >= SEG || fz >= SEG) {
    if (outNormal) outNormal.set(0, 1, 0);
    return -30;
  }
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const u = fx - ix, v = fz - iz;
  const h00 = H[iz * N + ix], h10 = H[iz * N + ix + 1], h01 = H[(iz + 1) * N + ix], h11 = H[(iz + 1) * N + ix + 1];
  let h: number;
  if (u + v <= 1) {
    h = h00 + (h10 - h00) * u + (h01 - h00) * v;
    if (outNormal) outNormal.set(-(h10 - h00), CELL, -(h01 - h00)).normalize();
  } else {
    h = h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
    if (outNormal) outNormal.set(-(h11 - h01), CELL, -(h11 - h10)).normalize();
  }
  return h;
}
export function normalAt(x: number, z: number) {
  heightAt(x, z, tmpN);
  return tmpN;
}

export function regionName(x: number, z: number): string {
  const d = (p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z);
  if (Math.hypot(x, z) > 1000) return "Endless Ocean";
  if (d(LM.hub) < 220) return "Emerald Plaza";
  if (d(LM.lake) < 290) return "Crystal Lake";
  if (d(LM.arena) < 150) return "Colossus Arena";
  if (d(LM.park) < 170) return "Pinball Meadow";
  if (d(LM.mountain) < 360) return "Mt. Aurora";
  if (d(LM.ruins) < 200) return "Ancient Ruins";
  if (d(LM.forest) < 220) return "Whispering Forest";
  if (d(LM.mesa) < 380) return "Windy Mesas";
  if (z > 650) return "Sunset Coast";
  return "Green Hill Fields";
}

const C = {
  sand: new THREE.Color("#ecd9a0"),
  wetSand: new THREE.Color("#c9b27a"),
  grassA: new THREE.Color("#5fc24a"),
  grassB: new THREE.Color("#4fae3e"),
  grassC: new THREE.Color("#77d25a"),
  dirtA: new THREE.Color("#b8702f"),
  dirtB: new THREE.Color("#7c4520"),
  rock: new THREE.Color("#8d8a86"),
  snow: new THREE.Color("#f4f7ff"),
  mesaA: new THREE.Color("#e0925a"),
  mesaB: new THREE.Color("#c46f3c"),
  lakeBed: new THREE.Color("#7fa89a"),
};

export function buildTerrainMesh() {
  initTerrain();
  const H = heights!;
  const triCount = SEG * SEG * 2;
  const pos = new Float32Array(triCount * 9);
  const col = new Float32Array(triCount * 9);
  let p = 0;
  const c = new THREE.Color();
  const pushTri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    pos.set([ax, ay, az, bx, by, bz, cx, cy, cz], p);
    // face normal y
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const ny1 = ny / Math.hypot(nx, ny, nz);
    const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3, my = (ay + by + cy) / 3;
    const mesa = smoothstep(440, 300, Math.hypot(mx - LM.mesa.x, mz - LM.mesa.z));
    if (my < -1) c.copy(C.lakeBed).lerp(C.wetSand, clamp((my + 18) / 18, 0, 1));
    else if (my < 3.2 && ny1 > 0.6) c.copy(my < 1 ? C.wetSand : C.sand);
    else if (ny1 < 0.74) {
      const chk = (Math.floor(mx / 9) + Math.floor(my / 6) + Math.floor(mz / 9)) & 1;
      if (my > 130) c.copy(C.rock);
      else if (mesa > 0.5) c.copy(chk ? C.mesaA : C.mesaB);
      else c.copy(chk ? C.dirtA : C.dirtB);
    } else if (my > 140) c.copy(C.snow);
    else if (my > 105) c.copy(C.rock).lerp(C.snow, (my - 105) / 35);
    else {
      const n = noise2(mx * 0.02, mz * 0.02);
      c.copy(n > 0.25 ? C.grassC : n > -0.2 ? C.grassA : C.grassB);
      if (mesa > 0.6) c.lerp(C.mesaA, 0.25);
    }
    const jitter = (noise2(mx * 0.7, mz * 0.7) * 0.04);
    c.offsetHSL(0, 0, jitter);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], p + k * 3);
    p += 9;
  };
  for (let iz = 0; iz < SEG; iz++) {
    for (let ix = 0; ix < SEG; ix++) {
      const x0 = -HALF + ix * CELL, x1 = x0 + CELL, z0 = -HALF + iz * CELL, z1 = z0 + CELL;
      const h00 = H[iz * N + ix], h10 = H[iz * N + ix + 1], h01 = H[(iz + 1) * N + ix], h11 = H[(iz + 1) * N + ix + 1];
      pushTri(x0, h00, z0, x0, h01, z1, x1, h10, z0);
      pushTri(x0, h01, z1, x1, h11, z1, x1, h10, z0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  m.receiveShadow = true;
  return m;
}

// Minimap base image (drawn once)
export function buildMapImage(size = 256) {
  initTerrain();
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = -HALF + (i / size) * WORLD_SIZE, z = -HALF + (j / size) * WORLD_SIZE;
      const h = heightAt(x, z);
      let r: number, g: number, b: number;
      if (h < 0) { const d = clamp(-h / 30, 0, 1); r = 40 - d * 20; g = 140 - d * 60; b = 220 - d * 60; }
      else if (h < 3.2) { r = 236; g = 217; b = 160; }
      else if (h > 130) { r = 235; g = 240; b = 250; }
      else { const t = clamp(h / 130, 0, 1); r = 80 + t * 90; g = 180 - t * 50; b = 70 + t * 40; }
      const k = (j * size + i) * 4;
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return cv;
}

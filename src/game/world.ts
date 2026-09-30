// CORE: static world — colliders, rails/loops, trees, props, sky
import * as THREE from "three";
import { buildTerrainMesh, heightAt, LM, FLATS } from "./terrain";
import { L, type V3 } from "./layout";
import { mulberry32 } from "./utils";
import { buildTree, mat } from "./models";

export interface Box { t: 0; minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number; q: number }
export interface Cyl { t: 1; x: number; z: number; r: number; y0: number; y1: number; q: number }
type Col = Box | Cyl;

export class ColliderGrid {
  cell = 24;
  map = new Map<number, Col[]>();
  private qid = 1;
  private key(ix: number, iz: number) { return (ix + 1000) * 4096 + (iz + 1000); }
  private insert(c: Col, minX: number, minZ: number, maxX: number, maxZ: number) {
    const pad = 2;
    const x0 = Math.floor((minX - pad) / this.cell), x1 = Math.floor((maxX + pad) / this.cell);
    const z0 = Math.floor((minZ - pad) / this.cell), z1 = Math.floor((maxZ + pad) / this.cell);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const k = this.key(ix, iz);
      let a = this.map.get(k);
      if (!a) { a = []; this.map.set(k, a); }
      a.push(c);
    }
  }
  addBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) {
    const b: Box = { t: 0, minX, minY, minZ, maxX, maxY, maxZ, q: 0 };
    this.insert(b, minX, minZ, maxX, maxZ);
    return b;
  }
  addCyl(x: number, z: number, r: number, y0: number, y1: number) {
    const c: Cyl = { t: 1, x, z, r, y0, y1, q: 0 };
    this.insert(c, x - r, z - r, x + r, z + r);
    return c;
  }
  remove(c: Col) {
    for (const [key, list] of this.map) {
      const i = list.indexOf(c);
      if (i >= 0) {
        list.splice(i, 1);
        if (list.length === 0) this.map.delete(key);
      }
    }
  }
  near(x: number, z: number): Col[] {
    return this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))) ?? [];
  }
  nextQ() { return ++this.qid; }
}

export const grid = new ColliderGrid();
const tmpN = new THREE.Vector3();

export interface GroundHit { h: number; n: THREE.Vector3; water: boolean; solid: boolean }
const gh: GroundHit = { h: 0, n: new THREE.Vector3(0, 1, 0), water: false, solid: false };

export function groundAt(x: number, z: number, yTop: number, waterOK: boolean): GroundHit {
  let h = heightAt(x, z, tmpN);
  gh.n.copy(tmpN);
  gh.water = false; gh.solid = false;
  for (const c of grid.near(x, z)) {
    if (c.t === 0) {
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY <= yTop && c.maxY > h) { h = c.maxY; gh.n.set(0, 1, 0); gh.solid = true; }
    } else {
      const dx = x - c.x, dz = z - c.z;
      if (dx * dx + dz * dz <= c.r * c.r && c.y1 <= yTop && c.y1 > h) { h = c.y1; gh.n.set(0, 1, 0); gh.solid = true; }
    }
  }
  if (h < 0 && waterOK) { h = 0; gh.n.set(0, 1, 0); gh.water = true; }
  gh.h = h;
  return gh;
}

// Push the player out of solid side walls. Returns true if collided.
export function pushOut(p: THREE.Vector3, v: THREE.Vector3, radius: number): boolean {
  let hit = false;
  for (const c of grid.near(p.x, p.z)) {
    if (c.t === 0) {
      // RESTORE v17 (Г7): step tolerance 0.35 → 1.15 — low boxes (the hangar apron
      // and floor, kerbs) are CLIMBED like stairs even when approaching uphill,
      // instead of acting as invisible walls. Real walls (h ≥ 7) and furniture
      // (tops ≥ 1.3 above the floor) still block.
      if (p.y >= c.maxY - 1.15 || p.y + 1.8 <= c.minY) continue;
      const cx = Math.max(c.minX, Math.min(p.x, c.maxX)), cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
      let dx = p.x - cx, dz = p.z - cz;
      let d2 = dx * dx + dz * dz;
      if (d2 >= radius * radius) continue;
      let d = Math.sqrt(d2);
      if (d < 1e-4) {
        const pen = [p.x - c.minX, c.maxX - p.x, p.z - c.minZ, c.maxZ - p.z];
        const m = Math.min(...pen);
        const i = pen.indexOf(m);
        dx = i === 0 ? -1 : i === 1 ? 1 : 0; dz = i === 2 ? -1 : i === 3 ? 1 : 0;
        d = 0;
        p.x += dx * (m + radius); p.z += dz * (m + radius);
      } else {
        dx /= d; dz /= d;
        p.x += dx * (radius - d); p.z += dz * (radius - d);
      }
      const vn = v.x * dx + v.z * dz;
      if (vn < 0) { v.x -= vn * dx; v.z -= vn * dz; }
      hit = true;
    } else {
      if (p.y >= c.y1 - 0.35 || p.y + 1.8 <= c.y0) continue;
      let dx = p.x - c.x, dz = p.z - c.z;
      const d = Math.hypot(dx, dz);
      const rr = c.r + radius;
      if (d >= rr) continue;
      if (d < 1e-4) { dx = 1; dz = 0; } else { dx /= d; dz /= d; }
      p.x = c.x + dx * rr; p.z = c.z + dz * rr;
      const vn = v.x * dx + v.z * dz;
      if (vn < 0) { v.x -= vn * dx; v.z -= vn * dz; }
      hit = true;
    }
  }
  return hit;
}

export function ceilingCheck(p: THREE.Vector3, v: THREE.Vector3) {
  if (v.y <= 0) return;
  for (const c of grid.near(p.x, p.z)) {
    if (c.t === 0 && p.x > c.minX && p.x < c.maxX && p.z > c.minZ && p.z < c.maxZ && p.y + 1.8 > c.minY && p.y < c.minY) {
      p.y = c.minY - 1.8; v.y = 0;
    }
  }
}

// ---------- Rails / Loops ----------
export class Path {
  pts: THREE.Vector3[] = [];
  tan: THREE.Vector3[] = [];
  ups: THREE.Vector3[] = [];
  length: number;
  min = new THREE.Vector3();
  max = new THREE.Vector3();
  constructor(public kind: "rail" | "loop", src: V3[], public id: number) {
    const curve = new THREE.CatmullRomCurve3(src.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    this.length = curve.getLength();
    const n = Math.max(2, Math.ceil(this.length / 0.8));
    this.pts = curve.getSpacedPoints(n);
    this.min.set(Infinity, Infinity, Infinity); this.max.set(-Infinity, -Infinity, -Infinity);
    const base = src[0][1];
    let cx = 0, cy = 0, cz = 0;
    if (kind === "loop") { const top = this.pts.reduce((a, b) => (b.y > a.y ? b : a)); cx = top.x; cz = top.z; cy = (top.y + base) / 2; }
    for (let i = 0; i < this.pts.length; i++) {
      const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(this.pts.length - 1, i + 1)];
      this.tan.push(b.clone().sub(a).normalize());
      const p = this.pts[i];
      if (kind === "loop" && p.y - base > 0.6) {
        const u = new THREE.Vector3(cx - p.x, cy - p.y, cz - p.z);
        const t = this.tan[i];
        u.addScaledVector(t, -u.dot(t));
        // remove lateral component
        this.ups.push(u.normalize());
      } else this.ups.push(new THREE.Vector3(0, 1, 0));
      this.min.min(p); this.max.max(p);
    }
    this.min.subScalar(4); this.max.addScalar(4);
  }
  step() { return this.length / (this.pts.length - 1); }
  closest(p: THREE.Vector3): { i: number; d: number } {
    if (p.x < this.min.x || p.y < this.min.y || p.z < this.min.z || p.x > this.max.x || p.y > this.max.y || p.z > this.max.z) return { i: -1, d: Infinity };
    let best = -1, bd = Infinity;
    for (let i = 0; i < this.pts.length; i++) { const d = this.pts[i].distanceToSquared(p); if (d < bd) { bd = d; best = i; } }
    return { i: best, d: Math.sqrt(bd) };
  }
  sample(s: number, outP: THREE.Vector3, outT: THREE.Vector3, outU: THREE.Vector3) {
    const f = Math.max(0, Math.min(this.pts.length - 1.001, s / this.step()));
    const i = Math.floor(f), t = f - i;
    outP.lerpVectors(this.pts[i], this.pts[i + 1], t);
    outT.lerpVectors(this.tan[i], this.tan[i + 1], t).normalize();
    outU.lerpVectors(this.ups[i], this.ups[i + 1], t).normalize();
  }
}

export const paths: Path[] = [];

function buildPathMesh(p: Path, scene: THREE.Scene) {
  if (p.kind === "rail") {
    const curve = new THREE.CatmullRomCurve3(p.pts.filter((_, i) => i % 3 === 0 || i === p.pts.length - 1));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(p.length / 2), 0.2, 5, false), mat("#dfe6f0", { std: true }));
    tube.castShadow = true;
    scene.add(tube);
    const postM = mat("#6b7280");
    for (let i = 0; i < p.pts.length; i += 25) {
      const q = p.pts[i];
      const gy = heightAt(q.x, q.z);
      const h = q.y - gy;
      if (h > 0.8 && h < 45) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h, 5), postM);
        post.position.set(q.x, gy + h / 2 - 0.2, q.z);
        scene.add(post);
      }
    }
  } else {
    const pos: number[] = [], col: number[] = [];
    const w = 2.6;
    const c1 = new THREE.Color("#2e6bff"), c2 = new THREE.Color("#ffd23a");
    for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1];
      const sa = new THREE.Vector3().crossVectors(p.tan[i], p.ups[i]).normalize().multiplyScalar(w);
      const sb = new THREE.Vector3().crossVectors(p.tan[i + 1], p.ups[i + 1]).normalize().multiplyScalar(w);
      const ua = p.ups[i].clone().multiplyScalar(-0.1), ub = p.ups[i + 1].clone().multiplyScalar(-0.1);
      const A1 = a.clone().add(sa).add(ua), A2 = a.clone().sub(sa).add(ua), B1 = b.clone().add(sb).add(ub), B2 = b.clone().sub(sb).add(ub);
      pos.push(...A1.toArray(), ...B1.toArray(), ...A2.toArray(), ...A2.toArray(), ...B1.toArray(), ...B2.toArray());
      const c = Math.floor(i / 3) % 2 ? c1 : c2;
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.castShadow = true;
    scene.add(m);
  }
}

export interface WorldDecor {
  windmills: THREE.Object3D[];
  sunflowers: THREE.Object3D[];
  clouds: THREE.InstancedMesh;
  cloudData: { x: number; y: number; z: number; s: number; sp: number }[];
  water: THREE.Mesh;
  stars: THREE.Points;
  sun: THREE.Mesh;
  moon: THREE.Mesh;
  treeCount: number;
  sky: THREE.Mesh;
  skyUniforms: { top: { value: THREE.Color }; horizon: { value: THREE.Color }; bottom: { value: THREE.Color } };
  waterUniforms: { uTime: { value: number } };
}

export function buildWorld(scene: THREE.Scene): WorldDecor {
  scene.add(buildTerrainMesh());
  // Water: far flat plane + near animated low-poly wave plane that follows the camera
  const farG = new THREE.PlaneGeometry(9000, 9000, 1, 1);
  farG.rotateX(-Math.PI / 2);
  const far = new THREE.Mesh(farG, new THREE.MeshLambertMaterial({ color: "#1f8fe0", transparent: true, opacity: 0.8, emissive: "#0a3a70", emissiveIntensity: 0.3 }));
  far.position.y = -0.7;
  scene.add(far);
  const wg = new THREE.PlaneGeometry(2400, 2400, 120, 120);
  wg.rotateX(-Math.PI / 2);
  const waterUniforms = { uTime: { value: 0 } };
  const wmat = new THREE.MeshLambertMaterial({ color: "#2a9cf0", transparent: true, opacity: 0.8, emissive: "#0a4a80", emissiveIntensity: 0.35, flatShading: true });
  wmat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = waterUniforms.uTime;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vec4 wpW = modelMatrix * vec4(position, 1.0);
       float edge = 1.0 - smoothstep(900.0, 1200.0, length(position.xz));
       transformed.y += (sin(wpW.x * 0.05 + uTime * 1.3) * 0.3 + cos(wpW.z * 0.065 + uTime * 0.9) * 0.25 + sin((wpW.x + wpW.z) * 0.11 + uTime * 2.1) * 0.1) * edge - 0.25 * (1.0 - edge);`
    );
  };
  const water = new THREE.Mesh(wg, wmat);
  water.position.y = -0.05;
  water.receiveShadow = true;
  scene.add(water);

  // Sky dome gradient
  const skyUniforms = { top: { value: new THREE.Color("#3a8fff") }, horizon: { value: new THREE.Color("#bfe6ff") }, bottom: { value: new THREE.Color("#2a6fd0") } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3200, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vDir; void main(){ float h = vDir.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(clamp(h,0.0,1.0), 0.6)) : mix(horizon, bottom, clamp(-h*4.0,0.0,1.0)); gl_FragColor = vec4(c,1.0); }",
    })
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  // Boxes & pillars
  for (const b of L.boxes) {
    grid.addBox(b.min[0], b.min[1], b.min[2], b.max[0], b.max[1], b.max[2]);
    const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1], d = b.max[2] - b.min[2];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(b.color));
    m.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.4, d + 0.3), mat("#5fc24a"));
    trim.position.set(m.position.x, b.max[1] - 0.15, m.position.z);
    scene.add(trim);
  }
  for (const c of L.pillars) {
    grid.addCyl(c.x, c.z, c.r, c.y0, c.y1);
    const h = c.y1 - c.y0;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r * 1.08, h, c.r > 8 ? 16 : 8), mat(c.color));
    m.position.set(c.x, c.y0 + h / 2, c.z);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    if (c.r < 8 && h > 6) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(c.r * 1.2, c.r * 1.2, 0.6, 8), mat("#5fc24a"));
      cap.position.set(c.x, c.y1 - 0.2, c.z);
      scene.add(cap);
    }
  }
  // Rails / loops
  L.rails.forEach((r, i) => { const p = new Path(r.kind, r.pts, i); paths.push(p); buildPathMesh(p, scene); });

  // Trees (fixed seed)
  const rng = mulberry32(4242);
  const kinds = [0, 1, 2].map((k) => buildTree(k));
  const trunkMat = mat("#8a5a2b");
  const leafMats = [mat("#2f9a45"), mat("#45b84a"), mat("#3fae3a")];
  const placements: { k: number; x: number; y: number; z: number; s: number; ry: number }[][] = [[], [], []];
  const excl: [number, number, number][] = [[0, 0, 150], [LM.lake.x, LM.lake.z, 280], [LM.arena.x, LM.arena.z, 125], [LM.park.x, LM.park.z, 120], [380, -120, 30], [LM.ruins.x, LM.ruins.z, 90]];
  for (const f of FLATS) excl.push([f.x, f.z, f.r]);
  for (const t of [[330, -330], [-300, -300], [-260, 330], [300, 280]]) excl.push([t[0], t[1], 22]);
  const tryPlace = (x: number, z: number) => {
    for (const [ex, ez, er] of excl) if ((x - ex) ** 2 + (z - ez) ** 2 < er * er) return;
    if (Math.abs(x) < 16 && Math.abs(z) < 700) return;
    if (Math.abs(z) < 16 && Math.abs(x) < 700) return;
    const h = heightAt(x, z, tmpN);
    if (h < 3.5 || tmpN.y < 0.8 || h > 125) return;
    const r = Math.hypot(x, z);
    let k = h > 60 ? 0 : 1;
    if (z > 560 && h < 14 && r > 650) k = 2;
    if (Math.hypot(x - LM.forest.x, z - LM.forest.z) < 220) k = rng() < 0.6 ? 0 : 1;
    const s = 0.8 + rng() * 0.7;
    placements[k].push({ k, x, y: h - 0.3, z, s, ry: rng() * 6.28 });
    grid.addCyl(x, z, 0.7 * s, h - 1, h + 6 * s);
  };
  for (let i = 0; i < 2600; i++) tryPlace((rng() * 2 - 1) * 1000, (rng() * 2 - 1) * 1000);
  for (let i = 0; i < 900; i++) { const a = rng() * 6.28, d = Math.sqrt(rng()) * 210; tryPlace(LM.forest.x + Math.cos(a) * d, LM.forest.z + Math.sin(a) * d); }
  let treeCount = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), eu = new THREE.Euler();
  for (let k = 0; k < 3; k++) {
    const list = placements[k];
    if (!list.length) continue;
    const trunk = new THREE.InstancedMesh(kinds[k][0], trunkMat, list.length);
    const leaves = new THREE.InstancedMesh(kinds[k][1], leafMats[k], list.length);
    list.forEach((t, i) => {
      eu.set(0, t.ry, 0); q.setFromEuler(eu); sc.setScalar(t.s); ps.set(t.x, t.y, t.z);
      m4.compose(ps, q, sc);
      trunk.setMatrixAt(i, m4); leaves.setMatrixAt(i, m4);
    });
    trunk.castShadow = leaves.castShadow = true;
    leaves.receiveShadow = true;
    scene.add(trunk, leaves);
    treeCount += list.length;
  }

  // Decorative rocks & flowers
  const rockG = new THREE.DodecahedronGeometry(1.6, 0);
  const rockPl: THREE.Matrix4[] = [];
  for (let i = 0; i < 400; i++) {
    const x = (rng() * 2 - 1) * 950, z = (rng() * 2 - 1) * 950;
    const h = heightAt(x, z);
    if (h < 1 || Math.hypot(x, z) < 140 || (Math.abs(x) < 16 || Math.abs(z) < 16)) continue;
    const s = 0.6 + rng() * 1.6;
    eu.set(rng() * 3, rng() * 3, rng() * 3); q.setFromEuler(eu);
    rockPl.push(new THREE.Matrix4().compose(new THREE.Vector3(x, h + 0.2 * s, z), q, new THREE.Vector3(s, s * 0.8, s)));
    if (s > 1.2) grid.addCyl(x, z, 1.3 * s, h - 1, h + 1.1 * s);
  }
  const rocks = new THREE.InstancedMesh(rockG, mat("#9a948c"), rockPl.length);
  rockPl.forEach((m, i) => rocks.setMatrixAt(i, m));
  rocks.castShadow = true;
  scene.add(rocks);

  const flowerG = new THREE.IcosahedronGeometry(0.35, 0);
  const flowerCols = ["#ff5fa2", "#ffd23a", "#ffffff", "#b06bff", "#ff7b3a"];
  for (let c = 0; c < flowerCols.length; c++) {
    const list: THREE.Matrix4[] = [];
    for (let i = 0; i < 320; i++) {
      const a = rng() * 6.28, d = 30 + Math.sqrt(rng()) * 800;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const h = heightAt(x, z, tmpN);
      if (h < 3.5 || tmpN.y < 0.85 || h > 90) continue;
      list.push(new THREE.Matrix4().makeTranslation(x, h + 0.35, z));
    }
    const fm = new THREE.InstancedMesh(flowerG, mat(flowerCols[c], { emissive: flowerCols[c], ei: 0.15 }), list.length);
    list.forEach((m, i) => fm.setMatrixAt(i, m));
    scene.add(fm);
  }

  // Hub decorations
  const windmills: THREE.Object3D[] = [];
  for (const w of L.windmills) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3, 20, 6), mat("#f3ead8"));
    tower.position.set(w[0], w[1] + 10, w[2]);
    tower.castShadow = true;
    scene.add(tower);
    grid.addCyl(w[0], w[2], 3, w[1] - 1, w[1] + 20);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3, 6), mat("#d8462e"));
    roof.position.set(w[0], w[1] + 21.5, w[2]);
    scene.add(roof);
    const blades = new THREE.Group();
    blades.position.set(w[0], w[1] + 18, w[2] + 2.4);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10, 0.2), mat("#fff"));
      b.position.y = 5;
      const hold = new THREE.Group();
      hold.rotation.z = (i / 4) * Math.PI * 2;
      hold.add(b);
      blades.add(hold);
    }
    scene.add(blades);
    windmills.push(blades);
  }
  const sunflowers: THREE.Object3D[] = [];
  for (const s of L.sunflowers) {
    const g = new THREE.Group();
    g.position.set(s[0], s[1], s[2]);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 4), mat("#2f8a2f"));
    stem.position.y = 1.2;
    g.add(stem);
    const head = new THREE.Group();
    head.position.y = 2.6;
    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.15, 8), mat("#ffd23a"));
    petals.rotation.x = Math.PI / 2;
    head.add(petals);
    const center = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 8), mat("#7a4520"));
    center.rotation.x = Math.PI / 2;
    center.position.z = 0.05;
    head.add(center);
    g.add(head);
    g.lookAt(0, s[1], 0);
    scene.add(g);
    sunflowers.push(head);
  }
  for (const t of L.totems) {
    const cols = ["#d8462e", "#2e6bff", "#ffd23a", "#2f9a45"];
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 2.2), mat(cols[i]));
      b.position.set(t[0], t[1] + 1 + i * 2, t[2]);
      b.rotation.y = i * 0.3;
      b.castShadow = true;
      scene.add(b);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 1), mat("#fff"));
    wing.position.set(t[0], t[1] + 7.5, t[2]);
    scene.add(wing);
    grid.addCyl(t[0], t[2], 1.5, t[1] - 1, t[1] + 8);
  }
  // Shrine
  const sh = L.shrine;
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 1, 14), mat("#e7e1d3"));
  plat.position.set(sh[0], sh[1] + 0.5, sh[2]);
  plat.receiveShadow = true;
  scene.add(plat);
  grid.addCyl(sh[0], sh[2], 10, sh[1] - 2, sh[1] + 1);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 2, 6), mat("#cfc6b0"));
    ped.position.set(sh[0] + Math.cos(a) * 6.5, sh[1] + 2, sh[2] + Math.sin(a) * 6.5);
    scene.add(ped);
  }
  // Chao garden pond
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.2, 14), mat("#4fc3ff", { emissive: "#1a6aa0", ei: 0.4 }));
  pond.position.set(L.garden[0], L.garden[1] + 0.05, L.garden[2]);
  scene.add(pond);

  // Clouds
  const cloudData: WorldDecor["cloudData"] = [];
  for (let i = 0; i < 60; i++) cloudData.push({ x: (rng() * 2 - 1) * 1400, y: 230 + rng() * 90, z: (rng() * 2 - 1) * 1400, s: 8 + rng() * 14, sp: 2 + rng() * 4 });
  const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true, emissive: "#888", emissiveIntensity: 0.3 }), cloudData.length * 3);
  clouds.frustumCulled = false;
  scene.add(clouds);

  // Sky bodies
  const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(40, 1), new THREE.MeshBasicMaterial({ color: "#fff3b0", fog: false }));
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(25, 1), new THREE.MeshBasicMaterial({ color: "#dfe8ff", fog: false }));
  scene.add(sun, moon);
  const sp: number[] = [];
  for (let i = 0; i < 1200; i++) {
    const u = rng() * 2 - 1, th = rng() * Math.PI * 2;
    const rr = Math.sqrt(1 - u * u);
    if (u < 0.05) continue;
    sp.push(Math.cos(th) * rr * 2500, u * 2500, Math.sin(th) * rr * 2500);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#fff", size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  scene.add(stars);

  return { windmills, sunflowers, clouds, cloudData, water, stars, sun, moon, treeCount, sky, skyUniforms, waterUniforms };
}

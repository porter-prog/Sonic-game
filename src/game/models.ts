// CORE: low-poly procedural models built from primitives
import * as THREE from "three";

const matCache = new Map<string, THREE.Material>();
export function mat(color: string, opts: { emissive?: string; ei?: number; std?: boolean; transparent?: boolean; opacity?: number } = {}) {
  const key = color + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    if (opts.std) m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.35, metalness: 0.3, emissive: opts.emissive ?? "#000", emissiveIntensity: opts.ei ?? 1, transparent: opts.transparent, opacity: opts.opacity ?? 1 });
    else m = new THREE.MeshLambertMaterial({ color, flatShading: true, emissive: opts.emissive ?? "#000", emissiveIntensity: opts.ei ?? 1, transparent: opts.transparent, opacity: opts.opacity ?? 1 });
    matCache.set(key, m);
  }
  return m;
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  return o;
}

export interface SonicRig {
  root: THREE.Group;
  body: THREE.Group;
  ball: THREE.Mesh;
  armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group;
  head: THREE.Group;
  blueMats: THREE.MeshStandardMaterial[];
  shield: THREE.Mesh;
  aura: THREE.Mesh;
}

export function buildSonic(): SonicRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const blue = new THREE.MeshStandardMaterial({ color: "#1d4fe0", flatShading: true, roughness: 0.5, emissive: "#000" });
  const blue2 = blue.clone();
  const peach = mat("#f5c48e");
  const white = mat("#ffffff");
  const red = mat("#e01b24", { std: true });
  const black = mat("#111111");
  const green = mat("#1fa84a", { emissive: "#0a4", ei: 0.3 });

  const torso = mesh(new THREE.IcosahedronGeometry(0.5, 1), blue, 0, 1.0, 0);
  torso.scale.set(1, 1.1, 0.9);
  body.add(torso);
  const belly = mesh(new THREE.IcosahedronGeometry(0.36, 1), peach, 0, 0.95, 0.24);
  belly.scale.set(1, 1.1, 0.55);
  body.add(belly);

  const head = new THREE.Group();
  head.position.set(0, 1.85, 0);
  body.add(head);
  head.add(mesh(new THREE.IcosahedronGeometry(0.62, 1), blue2, 0, 0, 0));
  const muzzle = mesh(new THREE.IcosahedronGeometry(0.3, 1), peach, 0, -0.16, 0.44);
  muzzle.scale.set(1.15, 0.8, 0.8);
  head.add(muzzle);
  head.add(mesh(new THREE.IcosahedronGeometry(0.07, 0), black, 0, -0.06, 0.72));
  const eyes = mesh(new THREE.IcosahedronGeometry(0.3, 1), white, 0, 0.12, 0.42);
  eyes.scale.set(1.3, 1.05, 0.6);
  head.add(eyes);
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.IcosahedronGeometry(0.09, 0), green, s * 0.13, 0.12, 0.6));
    head.add(mesh(new THREE.IcosahedronGeometry(0.045, 0), black, s * 0.13, 0.12, 0.67));
    const ear = mesh(new THREE.ConeGeometry(0.15, 0.4, 4), blue2, s * 0.32, 0.55, -0.05);
    ear.rotation.z = -s * 0.35;
    head.add(ear);
  }
  // Quills
  const quillG = new THREE.ConeGeometry(0.24, 1.15, 5);
  quillG.translate(0, 0.55, 0);
  const quills: [number, number, number, number][] = [
    [0, 0.35, 1.9, 0], [0, 0.0, 1.75, 0], [0, -0.32, 1.55, 0], [0.32, 0.18, 1.8, 0.45], [-0.32, 0.18, 1.8, -0.45], [0.28, -0.2, 1.6, 0.5], [-0.28, -0.2, 1.6, -0.5],
  ];
  for (const [x, y, rx, rz] of quills) {
    const q = mesh(quillG, blue2, x, y, -0.25);
    q.rotation.set(-rx, 0, rz);
    head.add(q);
  }
  const bq = mesh(new THREE.ConeGeometry(0.18, 0.6, 4), blue, 0, 1.1, -0.45);
  bq.rotation.x = -2.0;
  body.add(bq);

  const limb = (len: number, r: number, m: THREE.Material) => { const g = new THREE.CylinderGeometry(r, r, len, 5); g.translate(0, -len / 2, 0); return mesh(g, m); };
  const mkArm = (s: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.5, 1.3, 0);
    g.add(limb(0.55, 0.08, peach));
    g.add(mesh(new THREE.IcosahedronGeometry(0.17, 0), white, 0, -0.6, 0));
    const cuff = mesh(new THREE.TorusGeometry(0.11, 0.05, 4, 8), white, 0, -0.48, 0);
    cuff.rotation.x = Math.PI / 2;
    g.add(cuff);
    body.add(g);
    return g;
  };
  const mkLeg = (s: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.2, 0.62, 0);
    g.add(limb(0.5, 0.09, blue));
    const shoe = mesh(new THREE.IcosahedronGeometry(0.2, 1), red, 0, -0.52, 0.12);
    shoe.scale.set(1.0, 0.75, 1.9);
    g.add(shoe);
    const strap = mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), white, 0, -0.44, 0.1);
    g.add(strap);
    body.add(g);
    return g;
  };
  const armL = mkArm(-1), armR = mkArm(1), legL = mkLeg(-1), legR = mkLeg(1);

  // spin ball
  const ballG = new THREE.IcosahedronGeometry(0.85, 0);
  const ball = mesh(ballG, blue, 0, 0.85, 0);
  const spikes = new THREE.ConeGeometry(0.3, 0.7, 4);
  for (let i = 0; i < 5; i++) {
    const s = mesh(spikes, blue2, 0, Math.cos(i * 0.6 - 1.2) * 0.8, -Math.sin(i * 0.6 - 1.2) * 0.8 - 0.1);
    s.position.set(0, Math.sin(i * 0.7) * 0.5, -0.75 + i * 0.02);
    s.rotation.x = -1.3 - i * 0.35;
    ball.add(s);
  }
  ball.visible = false;
  root.add(ball);

  const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshBasicMaterial({ color: "#5fd0ff", transparent: true, opacity: 0.25, wireframe: true }));
  shield.position.y = 1.1;
  shield.visible = false;
  root.add(shield);
  const aura = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 8, 1, true), new THREE.MeshBasicMaterial({ color: "#8fdcff", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  aura.rotation.x = -Math.PI / 2;
  aura.position.set(0, 1.1, -1.2);
  aura.visible = false;
  root.add(aura);
  return { root, body, ball, armL, armR, legL, legR, head, blueMats: [blue, blue2], shield, aura };
}

export function buildMotobug() {
  const g = new THREE.Group();
  const shell = mesh(new THREE.IcosahedronGeometry(0.9, 0), mat("#d8262e", { std: true }), 0, 1.0, 0);
  shell.scale.set(1, 0.8, 1.2);
  g.add(shell);
  for (const s of [-1, 1]) g.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), mat("#111"), s * 0.45, 1.35, 0.3));
  g.add(mesh(new THREE.IcosahedronGeometry(0.35, 0), mat("#333"), 0, 0.95, 0.95));
  const eye = mesh(new THREE.IcosahedronGeometry(0.15, 0), mat("#fff", { emissive: "#ff0", ei: 0.6 }), 0, 1.05, 1.2);
  g.add(eye);
  const wheel = mesh(new THREE.TorusGeometry(0.35, 0.15, 4, 8), mat("#222"), 0, 0.4, 0);
  wheel.rotation.y = Math.PI / 2;
  g.add(wheel);
  g.name = "wheel";
  return g;
}

export function buildBuzzer() {
  const g = new THREE.Group();
  const b = mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.0, 6), mat("#2a2f8a", { std: true }), 0, 0, 0);
  b.rotation.x = Math.PI / 2;
  g.add(b);
  const stripe = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 6), mat("#f2c200"), 0, 0, -0.3);
  stripe.rotation.x = Math.PI / 2;
  g.add(stripe);
  g.add(mesh(new THREE.IcosahedronGeometry(0.45, 0), mat("#aaa", { std: true }), 0, 0.1, 1.1));
  g.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), mat("#f33", { emissive: "#f00", ei: 0.8 }), 0, 0.1, 1.5));
  const stinger = mesh(new THREE.ConeGeometry(0.18, 0.8, 5), mat("#ddd"), 0, -0.4, -1.1);
  stinger.rotation.x = 2.3;
  g.add(stinger);
  const wingM = new THREE.MeshBasicMaterial({ color: "#cfefff", transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), wingM);
    w.position.set(s * 0.9, 0.45, 0);
    w.rotation.x = -Math.PI / 2;
    w.name = "wing";
    g.add(w);
  }
  return g;
}

export function buildGuardian() {
  const g = new THREE.Group();
  const metal = mat("#8a93a6", { std: true });
  const dark = mat("#3a3f4f", { std: true });
  const red = mat("#ff3030", { emissive: "#ff2020", ei: 1 });
  const torso = mesh(new THREE.BoxGeometry(7, 6, 5), metal, 0, 11, 0);
  g.add(torso);
  g.add(mesh(new THREE.BoxGeometry(7.4, 1, 5.4), dark, 0, 8.5, 0));
  const head = mesh(new THREE.IcosahedronGeometry(2.2, 0), dark, 0, 15.5, 0.5);
  g.add(head);
  g.add(mesh(new THREE.BoxGeometry(2.6, 0.6, 0.6), red, 0, 15.8, 2.4));
  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 2.4, 8, 0);
    const l = mesh(new THREE.BoxGeometry(2, 8, 2.4), dark, 0, -4, 0);
    leg.add(l);
    leg.add(mesh(new THREE.BoxGeometry(3, 1.2, 4), metal, 0, -7.6, 0.6));
    g.add(leg);
    legs.push(leg);
    const arm = mesh(new THREE.BoxGeometry(1.8, 7, 1.8), metal, s * 4.6, 10, 0);
    arm.rotation.z = s * 0.15;
    g.add(arm);
    g.add(mesh(new THREE.IcosahedronGeometry(1.4, 0), dark, s * 5.2, 6.2, 0));
  }
  g.userData.legs = legs;
  return g;
}

export function buildChao(color = "#9fd8ff") {
  const g = new THREE.Group();
  const body = mesh(new THREE.IcosahedronGeometry(0.45, 1), mat(color), 0, 0.5, 0);
  body.scale.set(1, 0.9, 1);
  g.add(body);
  const head = mesh(new THREE.IcosahedronGeometry(0.5, 1), mat(color), 0, 1.15, 0.05);
  head.scale.set(1.2, 1, 1);
  g.add(head);
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.IcosahedronGeometry(0.08, 0), mat("#111"), s * 0.18, 1.2, 0.5));
    const w = mesh(new THREE.ConeGeometry(0.15, 0.5, 4), mat("#fff"), s * 0.55, 0.8, -0.2);
    w.rotation.z = s * 1.2;
    g.add(w);
  }
  const orb = mesh(new THREE.IcosahedronGeometry(0.16, 0), mat("#ffe24a", { emissive: "#ffcc00", ei: 0.8 }), 0, 1.95, 0);
  orb.name = "orb";
  g.add(orb);
  return g;
}

import type { NPCId } from "./social";

export function buildNPC(kind: NPCId) {
  const g = new THREE.Group();
  const peach = mat("#f5c48e");

  // Special build for Dr. Eggman in his Eggmobile!
  if (kind === "eggman") {
    const pod = mesh(new THREE.IcosahedronGeometry(1.3, 1), mat("#444b5a", { std: true }), 0, 1.4, 0);
    pod.scale.set(1.1, 0.85, 1.2);
    g.add(pod);
    const stripe = mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.35, 10), mat("#ffd23a"), 0, 1.4, 0);
    g.add(stripe);
    const dome = mesh(new THREE.IcosahedronGeometry(0.6, 1), mat("#e01b24", { std: true }), 0, 2.2, -0.1);
    g.add(dome);
    const head = mesh(new THREE.IcosahedronGeometry(0.45, 1), peach, 0, 2.85, 0);
    g.add(head);
    // Mustache + glasses + nose
    g.add(mesh(new THREE.ConeGeometry(0.65, 0.35, 5), mat("#8a4518"), 0.35, 2.75, 0.42));
    g.add(mesh(new THREE.ConeGeometry(0.65, 0.35, 5), mat("#8a4518"), -0.35, 2.75, 0.42));
    g.add(mesh(new THREE.IcosahedronGeometry(0.12, 0), mat("#ff6070"), 0, 2.85, 0.48));
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), mat("#1fa8ff", { emissive: "#1060b0", ei: 0.5 }), s * 0.16, 2.96, 0.42));
      const thruster = mesh(new THREE.CylinderGeometry(0.25, 0.38, 0.7, 6), mat("#222"), s * 1.1, 1.1, -0.8);
      thruster.rotation.x = 0.6;
      g.add(thruster);
    }
    return g;
  }

  // Special build for Big the Cat & Froggy!
  if (kind === "big") {
    const purp = mat("#6d3fb8");
    const light = mat("#d8c8ff");
    const body = mesh(new THREE.IcosahedronGeometry(1.1, 1), purp, 0, 1.25, 0);
    body.scale.set(1.2, 1.15, 1.1);
    g.add(body);
    const belly = mesh(new THREE.IcosahedronGeometry(0.85, 1), light, 0, 1.18, 0.42);
    belly.scale.set(1, 1, 0.6);
    g.add(belly);
    const head = mesh(new THREE.IcosahedronGeometry(0.75, 1), purp, 0, 2.35, 0.1);
    g.add(head);
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.ConeGeometry(0.28, 0.65, 4), purp, s * 0.52, 2.95, 0));
      g.add(mesh(new THREE.IcosahedronGeometry(0.13, 0), mat("#ffd23a", { emissive: "#aa8000", ei: 0.4 }), s * 0.22, 2.45, 0.65));
      g.add(mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.6, 6), purp, s * 0.45, 0.35, 0));
      g.add(mesh(new THREE.IcosahedronGeometry(0.35, 0), mat("#8a5a2b"), s * 0.45, 0.14, 0.2));
      g.add(mesh(new THREE.IcosahedronGeometry(0.32, 0), mat("#fff"), s * 1.15, 1.2, 0.3));
    }
    // Fishing rod
    const rod = mesh(new THREE.CylinderGeometry(0.03, 0.06, 3.2, 5), mat("#c99a48"), 1.15, 2.3, 0.9);
    rod.rotation.x = 0.55;
    g.add(rod);
    // Froggy on shoulder!
    const frog = mesh(new THREE.IcosahedronGeometry(0.24, 1), mat("#38c848"), -0.75, 2.25, 0.2);
    g.add(frog);
    return g;
  }

  const palette: Record<NPCId, { main: string; belly: string; eye: string; shoe: string }> = {
    tails:    { main: "#f6a21c", belly: "#ffffff", eye: "#2a7a2a", shoe: "#e01b24" },
    knuckles: { main: "#d8262e", belly: "#ffffff", eye: "#8a2be2", shoe: "#1fa84a" },
    amy:      { main: "#ff8fc3", belly: "#e0203a", eye: "#2a9a3a", shoe: "#e01b24" },
    shadow:   { main: "#1a1c24", belly: "#ffffff", eye: "#e01828", shoe: "#ffd23a" },
    rouge:    { main: "#2a1838", belly: "#ff5fa8", eye: "#20b8a8", shoe: "#ffffff" },
    metal:    { main: "#1d4fe0", belly: "#ffd23a", eye: "#ff1020", shoe: "#e01b24" },
    blaze:    { main: "#9a4dff", belly: "#6a1b9a", eye: "#ffd23a", shoe: "#d82060" },
    silver:   { main: "#dce8f2", belly: "#ffffff", eye: "#ffd23a", shoe: "#1f3a68" },
    vector:   { main: "#36b848", belly: "#d8e898", eye: "#ffd23a", shoe: "#222222" },
    cream:    { main: "#f6cfa0", belly: "#ff6830", eye: "#8a4820", shoe: "#ff6830" },
    eggman:   { main: "#d82020", belly: "#222", eye: "#fff", shoe: "#222" },
    big:      { main: "#6d3fb8", belly: "#fff", eye: "#ffd23a", shoe: "#8a5a2b" },
  };
  const pal = palette[kind];
  const m = mat(pal.main, kind === "metal" ? { std: true } : {});
  const headMat = kind === "rouge" ? mat("#f4eef8") : m;

  const t = mesh(new THREE.IcosahedronGeometry(0.5, 1), m, 0, 1.0, 0);
  g.add(t);
  g.add(mesh(new THREE.IcosahedronGeometry(0.34, 1), mat(pal.belly), 0, 0.95, 0.22));
  g.add(mesh(new THREE.IcosahedronGeometry(0.6, 1), headMat, 0, 1.85, 0));
  const muz = mesh(new THREE.IcosahedronGeometry(0.3, 1), kind === "metal" ? mat("#cfd6e2", { std: true }) : kind === "vector" ? mat("#36b848") : peach, 0, 1.7, 0.44);
  muz.scale.set(1.1, 0.8, kind === "vector" ? 1.5 : 0.8);
  g.add(muz);
  const eyes = mesh(new THREE.IcosahedronGeometry(0.28, 1), mat(kind === "metal" ? "#111" : "#fff"), 0, 1.95, 0.42);
  eyes.scale.set(1.3, 1, 0.6);
  g.add(eyes);

  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.IcosahedronGeometry(0.085, 0), mat(pal.eye, { emissive: pal.eye, ei: 0.5 }), s * 0.13, 1.95, 0.6));
    const ear = mesh(new THREE.ConeGeometry(kind === "rouge" ? 0.26 : 0.18, kind === "cream" ? 0.9 : 0.5, 4), headMat, s * 0.35, 2.45, 0);
    if (kind === "cream") { ear.rotation.x = 2.5; ear.position.y = 2.1; ear.position.z = -0.3; }
    g.add(ear);
    const leg = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 5), m, s * 0.2, 0.4, 0);
    g.add(leg);
    const shoe = mesh(new THREE.IcosahedronGeometry(0.2, 1), mat(pal.shoe, { std: true }), s * 0.2, 0.12, 0.12);
    shoe.scale.set(1, 0.75, 1.8);
    g.add(shoe);
    const hand = mesh(new THREE.IcosahedronGeometry(kind === "knuckles" ? 0.3 : 0.17, 0), mat("#fff"), s * 0.62, 0.8, 0.1);
    g.add(hand);
  }

  if (kind === "tails") {
    for (const s of [-1, 1]) {
      const tail = mesh(new THREE.ConeGeometry(0.3, 1.4, 5), m, s * 0.3, 0.9, -0.8);
      tail.rotation.x = -1.9; tail.rotation.z = s * 0.3;
      tail.name = "tail";
      g.add(tail);
    }
  } else if (kind === "knuckles") {
    for (let i = 0; i < 4; i++) {
      const d = mesh(new THREE.ConeGeometry(0.2, 1.4, 5), m, (i - 1.5) * 0.25, 1.5 - i * 0.05, -0.5);
      d.rotation.x = -2.5;
      g.add(d);
    }
  } else if (kind === "amy") {
    const skirt = mesh(new THREE.ConeGeometry(0.65, 0.6, 7), mat("#e0203a"), 0, 0.65, 0);
    g.add(skirt);
    g.add(mesh(new THREE.TorusGeometry(0.5, 0.06, 4, 10), mat("#e0203a"), 0, 2.3, 0));
    // Piko Piko Hammer!
    const hammer = new THREE.Group();
    hammer.position.set(0.75, 0.95, 0.2);
    hammer.name = "weapon";
    hammer.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), mat("#8a5a2b"), 0, 0.4, 0));
    const head = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.95, 8), mat("#e01b24", { std: true }), 0, 1.05, 0);
    head.rotation.z = Math.PI / 2;
    hammer.add(head);
    for (const s of [-1, 1]) {
      const cap = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 8), mat("#ffd23a"), s * 0.46, 1.05, 0);
      cap.rotation.z = Math.PI / 2;
      hammer.add(cap);
    }
    g.add(hammer);
  } else if (kind === "shadow") {
    const red = mat("#e01828", { emissive: "#900010", ei: 0.4 });
    for (let i = 0; i < 5; i++) {
      const q = mesh(new THREE.ConeGeometry(0.24, 1.25, 5), i % 2 === 0 ? m : red, (i - 2) * 0.22, 1.85, -0.55);
      q.rotation.x = -1.35 + (i % 2) * 0.35;
      q.rotation.z = (i - 2) * -0.25;
      g.add(q);
    }
    // Inhibitor rings
    for (const s of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.16, 0.04, 4, 8), mat("#ffd23a", { emissive: "#ffaa00", ei: 0.6 }), s * 0.62, 0.85, 0.1);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
    }
  } else if (kind === "rouge") {
    const wingM = mat("#241234");
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.ConeGeometry(0.55, 1.4, 4), wingM, s * 0.65, 1.35, -0.35);
      w.rotation.z = -s * 1.1;
      w.name = "wing";
      g.add(w);
    }
  } else if (kind === "metal") {
    for (let i = 0; i < 3; i++) {
      const fin = mesh(new THREE.ConeGeometry(0.2, 1.2, 4), m, (i - 1) * 0.28, 2.0, -0.55);
      fin.rotation.x = -1.6;
      g.add(fin);
    }
  } else if (kind === "blaze") {
    const tail = mesh(new THREE.ConeGeometry(0.25, 1.2, 5), m, 0, 2.55, -0.35);
    tail.rotation.x = -0.7;
    g.add(tail);
    g.add(mesh(new THREE.IcosahedronGeometry(0.12, 0), mat("#ff2040", { emissive: "#ff0030", ei: 0.8 }), 0, 2.18, 0.58));
  } else if (kind === "silver") {
    for (let i = 0; i < 5; i++) {
      const f = mesh(new THREE.ConeGeometry(0.22, 1.15, 4), m, (i - 2) * 0.2, 2.25, 0.1);
      f.rotation.x = 0.5;
      f.rotation.z = (i - 2) * -0.28;
      g.add(f);
    }
    for (const s of [-1, 1]) {
      const cuff = mesh(new THREE.TorusGeometry(0.17, 0.04, 4, 8), mat("#3ff0ff", { emissive: "#00d0ff", ei: 0.8 }), s * 0.62, 0.85, 0.1);
      cuff.rotation.x = Math.PI / 2;
      g.add(cuff);
    }
  } else if (kind === "vector") {
    // Headphones + gold chain
    const hp = mesh(new THREE.TorusGeometry(0.62, 0.09, 5, 10), mat("#e02030"), 0, 1.95, 0);
    g.add(hp);
    const chain = mesh(new THREE.TorusGeometry(0.42, 0.06, 4, 8), mat("#ffd23a", { std: true }), 0, 1.35, 0.15);
    chain.rotation.x = 1.2;
    g.add(chain);
  } else if (kind === "cream") {
    // Cheese the Chao floating beside Cream!
    const cheese = buildChao("#7ec8ff");
    cheese.scale.setScalar(0.55);
    cheese.position.set(0.85, 1.35, 0.2);
    cheese.name = "tail";
    g.add(cheese);
  }
  return g;
}

export function buildMasterEmeraldAltar() {
  const g = new THREE.Group();
  const stone = mat("#c8c2b4");
  const moss = mat("#4fa84a");
  // Stepped pyramid altar
  g.add(mesh(new THREE.CylinderGeometry(6.5, 7.5, 1.0, 8), stone, 0, 0.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(4.6, 5.4, 1.0, 8), stone, 0, 1.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(2.8, 3.4, 1.0, 8), moss, 0, 2.5, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 4.8, 6), stone, Math.cos(a) * 5.2, 2.4, Math.sin(a) * 5.2));
  }
  // Giant glowing Master Emerald
  const gem = new THREE.Group();
  gem.position.set(0, 4.6, 0);
  gem.name = "masterGem";
  const body = mesh(
    new THREE.OctahedronGeometry(2.1, 0),
    new THREE.MeshStandardMaterial({
      color: "#18e858", emissive: "#0ad040", emissiveIntensity: 0.85,
      flatShading: true, metalness: 0.25, roughness: 0.1, transparent: true, opacity: 0.94,
    }),
    0, 0, 0
  );
  body.scale.set(1.25, 0.95, 1.25);
  gem.add(body);
  const aura = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.2, 1),
    new THREE.MeshBasicMaterial({ color: "#3eff7a", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  gem.add(aura);
  g.add(gem);
  return g;
}

// A furnished, walk-in cutaway home. The south wall has a real doorway; Sonic and
// its owner can stand inside, use the furniture and talk without an opaque box.
export function buildHome(owner: string, color: string, roofColor: string, w: number, h: number, d: number) {
  const g = new THREE.Group();
  const wall = mat(color), roof = mat(roofColor), wood = mat("#936a42"), dark = mat("#4b5263");
  const part = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const m = mesh(geo, material, x, y, z); g.add(m); return m;
  };
  part(new THREE.BoxGeometry(w, 0.35, d), wood, 0, 0.18, 0);
  part(new THREE.BoxGeometry(w, h, 0.55), wall, 0, h / 2, -d / 2);
  for (const side of [-1, 1]) {
    part(new THREE.BoxGeometry(0.55, h, d), wall, side * w / 2, h / 2, 0);
    part(new THREE.BoxGeometry((w - 3.4) / 2, h, 0.55), wall, side * (w + 3.4) / 4, h / 2, d / 2);
    const win = part(new THREE.BoxGeometry(0.12, 1.8, 2.2), mat("#8bd7ee", { emissive: "#2a7799", ei: 0.2 }), side * (w / 2 + 0.05), h * 0.62, -d * 0.15);
    win.castShadow = false;
  }
  part(new THREE.BoxGeometry(3.4, h - 3.2, 0.55), wall, 0, (h + 3.2) / 2, d / 2);
  // Raised roof and porch canopy; front is open so the interior stays visible.
  const r = part(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 3, 4), roof, 0, h + 1.7, 0);
  r.rotation.y = Math.PI / 4;
  r.name = "cutawayRoof";
  part(new THREE.BoxGeometry(4.5, 0.28, 2.6), roof, 0, 3.45, d / 2 + 1.1);
  const door = part(new THREE.BoxGeometry(2.7, 2.9, 0.12), mat("#5d3f27"), -1.35, 1.55, d / 2 + 0.05);
  door.name = "homeDoor"; door.visible = false; // opening remains walkable
  // Furniture occupies real space: bed, blanket, table, lamp and owner's coloured keepsake.
  part(new THREE.BoxGeometry(3.1, 0.75, 4.5), wood, -w * 0.27, 0.67, -d * 0.23);
  part(new THREE.BoxGeometry(2.9, 0.18, 3.7), mat(roofColor), -w * 0.27, 1.14, -d * 0.19);
  part(new THREE.BoxGeometry(2.7, 0.45, 0.85), mat("#f5ead6"), -w * 0.27, 1.2, -d * 0.45);
  part(new THREE.CylinderGeometry(1.1, 1.1, 0.7, 7), wood, w * 0.25, 1.22, -d * 0.18);
  part(new THREE.CylinderGeometry(0.13, 0.18, 1.15, 6), dark, w * 0.25, 2.1, -d * 0.18);
  part(new THREE.ConeGeometry(0.6, 0.85, 6), mat("#ffd186", { emissive: "#ed9b48", ei: 0.25 }), w * 0.25, 2.82, -d * 0.18);
  const sign = part(new THREE.BoxGeometry(4.1, 0.85, 0.18), roof, 0, 5, d / 2 + 0.42);
  sign.name = `home:${owner}`;
  return g;
}

export function buildWarUnit(kind: "eggmobile" | "robot" | "eggtank" | "eggcarrier") {
  const g = new THREE.Group();
  const red = mat("#d02a1e", { std: true }), metal = mat("#8d95a4", { std: true });
  const dark = mat("#31353f", { std: true }), glass = mat("#67b6d8", { std: true, transparent: true, opacity: 0.8 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, name?: string) => {
    const o = mesh(geo, m, x, y, z); if (name) o.name = name; g.add(o); return o;
  };
  if (kind === "eggmobile") {
    add(new THREE.IcosahedronGeometry(1.5, 1), metal, 0, 1.6, 0).scale.set(1.1, 0.85, 1.1);
    add(new THREE.CylinderGeometry(1.55, 1.55, 0.4, 10), mat("#ffd23a"), 0, 1.6, 0);
    add(new THREE.IcosahedronGeometry(0.9, 1), glass, 0, 2.6, 0.1);
    add(new THREE.IcosahedronGeometry(0.5, 1), mat("#f5c48e"), 0, 2.75, 0);
    add(new THREE.ConeGeometry(0.7, 0.4, 5), mat("#8a4518"), 0.38, 2.68, 0.4);
    add(new THREE.ConeGeometry(0.7, 0.4, 5), mat("#8a4518"), -0.38, 2.68, 0.4);
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.3, 0.42, 0.9, 6), dark, s * 1.3, 0.85, 0).rotation.x = 0.5;
  } else if (kind === "robot") {
    add(new THREE.BoxGeometry(3.6, 3.4, 2.9), metal, 0, 4.4, 0);
    add(new THREE.BoxGeometry(3.9, 0.7, 3.2), red, 0, 2.6, 0);
    add(new THREE.IcosahedronGeometry(1.15, 0), dark, 0, 6.5, 0.2);
    add(new THREE.BoxGeometry(1.7, 0.4, 0.4), mat("#ff3030", { emissive: "#ff2020", ei: 1 }), 0, 6.7, 1.2);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(1.1, 4.2, 1.1), dark, s * 1.3, 1.4, 0);
      add(new THREE.BoxGeometry(1.7, 0.6, 2.1), metal, s * 1.3, -0.5, 0.3);
      const arm = add(new THREE.BoxGeometry(0.95, 3.2, 0.95), metal, s * 2.5, 4.3, 0);
      arm.rotation.z = s * 0.12;
      add(new THREE.CylinderGeometry(0.55, 0.42, 1.2, 6), red, s * 2.7, 2.6, 0.4);
    }
  } else if (kind === "eggtank") {
    add(new THREE.BoxGeometry(16, 3.4, 6.4), metal, 0, 4, 0);
    add(new THREE.ConeGeometry(3.2, 5.5, 4), metal, 9.2, 4, 0).rotation.z = -Math.PI / 2;
    add(new THREE.BoxGeometry(13.5, 0.6, 7.6), dark, 0, 5.9, 0);
    add(new THREE.BoxGeometry(4, 2.6, 3.4), red, -3.5, 7.2, 0);
    add(new THREE.BoxGeometry(3.4, 1.2, 2.6), glass, -3.5, 7.9, 0.6);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(1.5, 1.5, 1.2, 8), dark, -6.5, 2.3, s * 2.4).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.42, 0.42, 4.6, 6), metal, 4.6, 6.5, s * 2).rotation.z = Math.PI / 2;
    }
    add(new THREE.BoxGeometry(2.4, 3.6, 0.5), red, -8.4, 7.4, 0);
  } else {
    // True Egg Carrier: huge airborne fortress with deck, engines, batteries and a super laser.
    add(new THREE.BoxGeometry(42, 7, 18), metal, 0, 12, 0);
    const bow = add(new THREE.ConeGeometry(9, 15, 4), metal, 27, 12, 0); bow.rotation.z = -Math.PI / 2;
    add(new THREE.BoxGeometry(34, 1.2, 23), dark, -2, 16, 0);
    add(new THREE.BoxGeometry(16, 8, 12), red, -10, 21, 0);
    add(new THREE.BoxGeometry(11, 3.5, 9), glass, -10, 24, 0);
    for (const side of [-1, 1]) {
      for (const x of [-16, 0, 16]) {
        const engine = add(new THREE.CylinderGeometry(2.3, 3.0, 6, 10), dark, x, 7, side * 8.5, "carrierEngine");
        engine.rotation.x = Math.PI / 2;
        add(new THREE.IcosahedronGeometry(1.6, 1), mat("#ff8a30", { emissive: "#ff5722", ei: 1 }), x, 7, side * 11.2);
      }
      const cannon = add(new THREE.CylinderGeometry(0.85, 1.25, 9, 8), metal, 7, 20, side * 8, "carrierCannon");
      cannon.rotation.z = Math.PI / 2;
    }
    const laser = add(new THREE.CylinderGeometry(1.4, 2.2, 15, 10), red, 20, 13, 0, "superLaser");
    laser.rotation.z = Math.PI / 2;
    add(new THREE.IcosahedronGeometry(1.5, 1), mat("#ff3030", { emissive: "#ff1010", ei: 1 }), 28, 13, 0);
    const dish = add(new THREE.CylinderGeometry(0.3, 4, 1, 14), mat("#e5edf6", { std: true }), -16, 29, 0, "carrierRadar");
    dish.rotation.z = -0.6;
    g.scale.setScalar(1.15);
  }
  g.name = `unit:${kind}`;
  return g;
}

export function buildTornado() {
  const g = new THREE.Group();
  const red = mat("#e83223", { std: true }), yellow = mat("#f6c52c"), metal = mat("#b9c4cf", { std: true });
  const add = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const o = mesh(geo, material, x, y, z); g.add(o); return o;
  };
  const fuselage = add(new THREE.CylinderGeometry(0.8, 0.62, 8.5, 8), red, 0, 1.5, 0);
  fuselage.rotation.x = Math.PI / 2;
  const nose = add(new THREE.ConeGeometry(0.85, 1.65, 8), yellow, 0, 1.5, 5);
  nose.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(13.5, 0.28, 2.8), red, 0, 2.0, 0);
  add(new THREE.BoxGeometry(12.3, 0.25, 2.2), yellow, 0, 3.3, -0.3);
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 5), metal, side * 4.8, 2.65, -0.3);
    const wheel = add(new THREE.TorusGeometry(0.56, 0.2, 5, 10), mat("#292c36"), side * 1.8, 0.64, 0.7);
    wheel.rotation.y = Math.PI / 2;
  }
  add(new THREE.BoxGeometry(4.4, 0.25, 1.8), red, 0, 2.25, -3.8);
  add(new THREE.BoxGeometry(0.25, 2.2, 1.8), red, 0, 2.9, -3.9);
  const cockpit = add(new THREE.IcosahedronGeometry(0.85, 1), mat("#58a8c8", { std: true, transparent: true, opacity: 0.8 }), 0, 2.35, 0.9);
  cockpit.scale.set(0.85, 0.8, 1.5);
  const prop = new THREE.Group();
  prop.name = "propeller";
  prop.position.set(0, 1.5, 5.85);
  for (let i = 0; i < 2; i++) {
    const blade = mesh(new THREE.BoxGeometry(i ? 0.25 : 5.4, i ? 5.4 : 0.25, 0.2), metal);
    prop.add(blade);
  }
  g.add(prop);
  g.name = "Tornado";
  return g;
}

// Unique procedural architecture. Tiers add geometry rather than merely scaling the
// same box, so an upgraded installation is visibly more capable from far away.
export function buildStructureModel(kind: string, tier = 1, ownerColor = "#4a6ac0") {
  const g = new THREE.Group();
  const steel = mat("#727b89", { std: true }), dark = mat("#303640", { std: true });
  const red = mat("#d82b20", { std: true }), yellow = mat("#f5c52e");
  const concrete = mat("#aaa79e"), glass = mat("#61b9d8", { std: true, transparent: true, opacity: 0.75 });
  const add = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, name?: string) => {
    const o = mesh(geo, material, x, y, z); if (name) o.name = name; g.add(o); return o;
  };
  const palm = (x: number, z: number) => {
    add(new THREE.CylinderGeometry(0.18, 0.28, 4.8, 5), mat("#8d5933"), x, 2.4, z);
    const leaves = add(new THREE.ConeGeometry(1.6, 0.7, 7), mat("#35a34b"), x, 5.0, z);
    leaves.rotation.x = Math.PI;
  };

  if (kind === "workshop") {
    // RESTORE v17 (Б5): the hangar was ALWAYS holey — the front facade around the
    // sliding door simply did not exist, and TWO identical roof shells z-fought.
    // Rebuilt shell: floor ±9.5, walls to y7, front piers + lintel framing the door,
    // ONE arch roof (capped half-discs seal both gable ends).
    // Raised foundation: terrain is never perfectly flat, so the slab reaches down
    // 1.5u into the ground and the interior floor sits at +0.9 (grass can't poke
    // through). A low apron step in front of the gate keeps the doorway walkable.
    add(new THREE.BoxGeometry(19, 2.4, 17), concrete, 0, -0.375, 0);
    add(new THREE.BoxGeometry(13.5, 1.05, 2.6), concrete, 0, -0.075, 9.7);
    // Back wall fits BETWEEN the side walls (no coplanar face overlap = no flicker).
    add(new THREE.BoxGeometry(17.7, 7, 0.7), mat("#d6dde3"), 0, 3.5, -8.15);
    for (const side of [-1, 1]) add(new THREE.BoxGeometry(0.7, 7, 17), mat("#c2cad3"), side * 9.2, 3.5, 0);
    // Front facade: piers x 6.25..8.85 (side walls own the corners) and a flush lintel.
    for (const side of [-1, 1]) add(new THREE.BoxGeometry(2.6, 7, 0.7), mat("#d6dde3"), side * 7.55, 3.5, 8.15);
    add(new THREE.BoxGeometry(12.5, 1.4, 0.7), mat("#d6dde3"), 0, 6.3, 8.15);
    const hangarDoor = add(new THREE.BoxGeometry(12.5, 5.4, 0.45), mat(ownerColor), 0, 2.9, 8.2, "hangarDoor");
    // Stripes are CHILDREN of the gate so they roll up together with it.
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5.1, 0.08), yellow);
      stripe.position.set(i * 2.1, 0, 0.26);
      hangarDoor.add(stripe);
    }
    add(new THREE.BoxGeometry(4.6, 1.1, 0.35), mat("#f6a21c"), 0, 7.9, 8.9);
    if (tier >= 2) {
      // T2: full runway with centre lights and blast arrows.
      add(new THREE.BoxGeometry(11, 0.18, 56), dark, 0, 0.12, 35);
      add(new THREE.BoxGeometry(0.35, 0.04, 50), mat("#f4f0c0", { emissive: "#e9dd86", ei: 0.35 }), 0, 0.24, 35, "runway");
      for (let i = 0; i < 8; i++) for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 6), mat("#5fe8ff", { emissive: "#3fd8ff", ei: 0.9 }), side * 5.0, 0.28, 12 + i * 7);
    }
    if (tier >= 3) {
      // T3: palms line the runway exactly as requested, plus fuel tanks.
      for (let i = 0; i < 5; i++) for (const side of [-1, 1]) palm(side * 8.5, 16 + i * 10);
      for (const side of [-1, 1]) add(new THREE.CylinderGeometry(1.8, 1.8, 5, 10), mat("#e4e6e9", { std: true }), side * 12.2, 2.5, -3).rotation.z = Math.PI / 2;
    }
    if (tier >= 4) {
      // T4: glass research lab and radar observatory extend the hangar.
      add(new THREE.BoxGeometry(10, 6, 11), mat("#d8e2ec"), -14, 3, -2);
      add(new THREE.BoxGeometry(9.5, 3.6, 0.2), glass, -14, 3.7, 3.55);
      const dish = add(new THREE.CylinderGeometry(0.2, 2.4, 0.7, 12), mat("#dce5ef", { std: true }), -14, 8.7, -2, "radarDish");
      dish.rotation.x = 0.7;
      add(new THREE.CylinderGeometry(0.16, 0.22, 3, 6), steel, -14, 7.3, -2);
    }
    // The hangar interior is a walkable workshop: workbench, tool wall, crates,
    // a chalkboard of blueprints and a bed in the back for late-night builds.
    add(new THREE.BoxGeometry(17.6, 0.28, 15.6), mat("#8a6a44"), 0, 0.78, 0); // RESTORE: пол утоплен внутрь стен — мигание граней устранено
    add(new THREE.BoxGeometry(6, 0.9, 2.4), mat("#936a42"), -3, 1.2, -5.5, "workbench");
    add(new THREE.BoxGeometry(5.6, 0.16, 2.1), mat("#c9ced6"), -3, 1.71, -5.5);
    for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(0.2, 0), mat("#ffd23a"), -5 + i * 1.3, 1.85, -5.5);
    add(new THREE.BoxGeometry(0.3, 4.5, 9), mat("#3f4652"), -9.1, 3.05, -3.5);
    for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.24, 0.5, 0.24), mat(i % 2 ? "#d8dee6" : "#ff8f3a"), -8.9, 1.75 + (i % 3) * 1.1, -7 + i * 1.7);
    for (const [cx, cz] of [[6.5, -5.5], [8, -3], [4, -7]]) add(new THREE.BoxGeometry(1.8, 1.5, 1.8), mat("#7a5c3c"), cx, 1.25, cz);
    add(new THREE.BoxGeometry(5.5, 2.6, 0.2), mat("#274a2c"), 2.5, 4.6, -7.7, "blueprintBoard");
    add(new THREE.BoxGeometry(5, 2.1, 0.06), mat("#e9e4cf"), 2.5, 4.6, -7.58);
    add(new THREE.BoxGeometry(3.2, 0.75, 4.5), mat("#7a5c3c"), -6, 1.03, 5.4);
    add(new THREE.BoxGeometry(3, 0.2, 3.8), mat("#4a6ac0"), -6, 1.49, 5.1);
    add(new THREE.CylinderGeometry(0.4, 0.55, 1.2, 6), mat("#8d95a4", { std: true }), 7.5, 1.15, 6);
    // The ONE arch roof: capped ends double as gables. Length 17.4 leaves the caps
    // 0.2 PROUD of the wall faces (like a roof trim) so no face is coplanar with the
    // facade — that coplanarity was the "front wall flicker". Dedicated material
    // (not the shared cache) so the game can fade it while Sonic is inside.
    const roofArch = add(new THREE.CylinderGeometry(9.5, 9.5, 17.4, 14, 1, false, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: "#a9b4c2", flatShading: true, side: THREE.DoubleSide }), 0, 6.9, 0, "cutawayRoof");
    roofArch.rotation.z = Math.PI / 2; roofArch.rotation.y = Math.PI / 2;
    if (tier >= 4) {
      // T4 defence turret protects the whole campus.
      add(new THREE.CylinderGeometry(1.6, 2, 2.4, 8), dark, 12, 1.2, -12);
      const head = add(new THREE.IcosahedronGeometry(1.5, 1), red, 12, 3.4, -12, "workshopTurret");
      head.scale.y = 0.7;
      const barrel = add(new THREE.CylinderGeometry(0.22, 0.32, 5, 7), dark, 12, 3.5, -9.6, "workshopBarrel");
      barrel.rotation.x = Math.PI / 2;
    }
  } else if (kind === "base") {
    // Tiered Egg fortress: walls -> command tower -> radar/laser.
    add(new THREE.CylinderGeometry(10, 12, 7, 8), dark, 0, 3.5, 0);
    add(new THREE.CylinderGeometry(8.5, 10, 1.2, 8), red, 0, 7.4, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; add(new THREE.CylinderGeometry(1.5, 1.9, 9, 7), steel, Math.cos(a) * 8.5, 4.5, Math.sin(a) * 8.5); }
    add(new THREE.BoxGeometry(6, 4.5, 0.8), mat("#151820"), 0, 2.8, 10.1);
    add(new THREE.BoxGeometry(4.5, 1.2, 0.25), mat("#ff3030", { emissive: "#ff2020", ei: 0.7 }), 0, 5.5, 10.55);
    if (tier >= 2) {
      add(new THREE.CylinderGeometry(4.2, 5.2, 10, 8), steel, 0, 12, 0);
      add(new THREE.IcosahedronGeometry(3.2, 1), glass, 0, 18.3, 0);
      for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.8, 1.1, 7, 7), red, side * 5.5, 11, 0);
    }
    if (tier >= 3) {
      const dish = add(new THREE.CylinderGeometry(0.25, 3, 0.8, 14), mat("#dce5ef", { std: true }), 0, 23, 0, "eggRadar"); dish.rotation.x = 0.85;
      const cannon = add(new THREE.CylinderGeometry(0.7, 1.1, 8, 8), dark, 0, 21, 1.5, "baseLaser"); cannon.rotation.x = Math.PI / 2 - 0.35;
      add(new THREE.IcosahedronGeometry(0.9, 1), mat("#ff3030", { emissive: "#ff1010", ei: 1 }), 0, 23.8, 5.2);
    }
  } else if (kind === "mine") {
    // RESTORE v17 (вердикт владельца): шахта Эггмана = БОЛЬШОЙ БУР в эггманской
    // раскраске (тёмная сталь + красный + жёлтые полосы опасности), а не «обычная
    // шахта» с холмиком и вагонеткой.
    add(new THREE.BoxGeometry(13, 1.2, 13), dark, 0, 0.6, 0);                                   // плита
    for (const [hx, hz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as [number, number][])
      add(new THREE.BoxGeometry(1.1, 5.5, 1.1), steel, hx, 3.4, hz);                            // 4 опоры
    add(new THREE.BoxGeometry(12.4, 1.4, 12.4), red, 0, 6.4, 0);                                // портал-рама
    for (let i = -2; i <= 2; i++) add(new THREE.BoxGeometry(1.6, 1.41, 1.0), yellow, i * 2.4, 6.4, 6.3); // полосы опасности
    add(new THREE.CylinderGeometry(2.1, 2.1, 2.4, 10), dark, 0, 7.9, 0);                        // мотор-гондола
    add(new THREE.CylinderGeometry(0.7, 0.7, 3.4, 8), steel, 0, 5.2, 0);                        // вал
    const drill = add(new THREE.ConeGeometry(2.4, 6.5, 9), mat("#c2431f", { std: true }), 0, 1.6, 0, "mineDrill"); // БУР вниз
    drill.rotation.x = Math.PI;                                                                  // остриём в землю
    for (let i = 0; i < 3; i++) {                                                               // витки резьбы
      const ring = add(new THREE.TorusGeometry(1.85 - i * 0.55, 0.16, 6, 12), yellow, 0, 3.4 - i * 1.5, 0);
      ring.rotation.x = Math.PI / 2;
    }
    add(new THREE.IcosahedronGeometry(0.5, 0), mat("#ff3030", { emissive: "#ff1010", ei: 1 }), 0, 9.3, 0); // маячок
    for (const side of [-1, 1]) {                                                               // отвалы породы
      const mound = add(new THREE.ConeGeometry(2.6, 2.2, 6), mat("#6b5a46"), side * 8.2, 1.1, side * 3.5);
      mound.rotation.y = side;
    }
    add(new THREE.BoxGeometry(3, 1.5, 2.2), steel, 8.2, 1.35, -4.2, "mineCart");                // вагонетка с частями
    if (tier >= 2) { add(new THREE.BoxGeometry(6.5, 5, 6.5), dark, -8.6, 2.5, -4); add(new THREE.CylinderGeometry(1.0, 1.4, 7, 7), steel, -8.6, 7.4, -4); } // цех+труба
    if (tier >= 3) { const d2 = add(new THREE.ConeGeometry(1.5, 4.5, 8), mat("#c2431f", { std: true }), 8.2, 1.4, 4.6, "mineDrill2"); d2.rotation.x = Math.PI; } // второй бур
  } else if (kind === "turret") {
    add(new THREE.CylinderGeometry(2.3, 3, 2, 10), dark, 0, 1, 0);
    add(new THREE.CylinderGeometry(1.8, 2.2, 3.2, 9), steel, 0, 3.4, 0);
    const head = add(new THREE.IcosahedronGeometry(2.2, 1), red, 0, 6.1, 0, "turretHead"); head.scale.y = 0.7;
    const barrels = tier >= 2 ? [-0.6, 0.6] : [0];
    for (const x of barrels) { const b = add(new THREE.CylinderGeometry(0.3, 0.45, tier >= 3 ? 8 : 6, 7), dark, x, 6.3, 3.7, "turretBarrel"); b.rotation.x = Math.PI / 2; }
    add(new THREE.IcosahedronGeometry(0.55, 0), mat("#ff3030", { emissive: "#ff1010", ei: 1 }), 0, 6.4, 1.9);
  } else if (kind === "factory") {
    add(new THREE.BoxGeometry(20, 10, 17), steel, 0, 5, 0);
    add(new THREE.BoxGeometry(10, 6, 0.8), dark, 0, 3.2, 8.7);
    for (const x of [-6, 0, 6]) add(new THREE.CylinderGeometry(1.2, 1.5, 13, 8), mat("#565e6c", { std: true }), x, 14, -4, "factoryStack");
    add(new THREE.BoxGeometry(15, 1.2, 3), red, 0, 1.0, 12, "conveyor");
    if (tier >= 2) { add(new THREE.BoxGeometry(14, 8, 12), dark, 17, 4, 0); add(new THREE.BoxGeometry(12, 4, 0.3), glass, 17, 5, 6.1); }
    if (tier >= 3) { add(new THREE.CylinderGeometry(3, 4, 8, 10), red, -14, 4, 0); add(new THREE.TorusGeometry(3.5, 0.5, 6, 14), yellow, -14, 8.2, 0).rotation.x = Math.PI / 2; }
  } else if (kind === "garden") {
    add(new THREE.CylinderGeometry(9, 9, 0.5, 16), mat("#4da7cf"), 0, 0.25, 0);
    add(new THREE.CylinderGeometry(5.2, 5.2, 0.3, 16), mat("#54c5ec", { emissive: "#236b8b", ei: 0.2 }), 0, 0.55, 0);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI * 0.2; add(new THREE.IcosahedronGeometry(0.45, 0), mat(i % 2 ? "#ff8fc3" : "#ffd23a"), Math.cos(a) * 7.2, 0.8, Math.sin(a) * 7.2); }
    add(new THREE.ConeGeometry(3, 1.2, 8), mat("#ffefca"), -5, 3.7, -2); add(new THREE.CylinderGeometry(0.2, 0.25, 5, 6), metalBrown(), -5, 2.5, -2);
  } else if (kind === "statue") {
    add(new THREE.CylinderGeometry(3.2, 4.2, 2.4, 8), concrete, 0, 1.2, 0);
    add(new THREE.CylinderGeometry(1, 1.5, 6, 7), mat("#9daac1", { std: true }), 0, 5, 0);
    const hero = buildSonic().root; hero.scale.setScalar(1.8); hero.position.y = 7.8; hero.rotation.y = Math.PI; g.add(hero);
  } else if (kind === "generator") {
    add(new THREE.CylinderGeometry(4.5, 5, 3, 10), dark, 0, 1.5, 0);
    for (let i = 0; i < 3; i++) { const ring = add(new THREE.TorusGeometry(3.2 + i * 0.3, 0.25, 6, 16), mat("#3fe0ff", { emissive: "#1fc8ff", ei: 0.9 }), 0, 4 + i * 2, 0, "generatorRing"); ring.rotation.x = Math.PI / 2; }
    add(new THREE.OctahedronGeometry(2.1, 0), mat("#baf8ff", { emissive: "#3fe0ff", ei: 1 }), 0, 7, 0, "generatorCore");
  } else if (kind === "spring") {
    g.add(buildSpring());
  } else if (kind === "booster") {
    g.add(buildDashPanel());
  } else {
    add(new THREE.BoxGeometry(8, 6, 8), mat(ownerColor), 0, 3, 0);
  }
  g.name = `${kind}:tier${tier}`;
  return g;
}

function metalBrown() { return mat("#6d5a48", { std: true }); }

// Shared geometries for instanced / repeated props
export const GEO = {
  ring: new THREE.TorusGeometry(0.7, 0.14, 5, 12),
  spring: (() => { const g = new THREE.CylinderGeometry(0.9, 1.1, 0.5, 8); g.translate(0, 0.25, 0); return g; })(),
  springBase: (() => { const g = new THREE.CylinderGeometry(1.1, 1.1, 0.6, 8); g.translate(0, -0.1, 0); return g; })(),
  coil: new THREE.CylinderGeometry(0.6, 0.6, 0.6, 6),
};

export function buildSpring(color = "#e8262e") {
  const g = new THREE.Group();
  const coil = mesh(GEO.coil, mat("#bbb", { std: true }), 0, 0.3, 0);
  g.add(coil);
  const base = mesh(GEO.springBase, mat("#333"), 0, 0, 0);
  g.add(base);
  const top = mesh(GEO.spring, mat(color, { std: true }), 0, 0.5, 0);
  top.name = "top";
  g.add(top);
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 8), mat("#ffd400"), 0, 1.02, 0));
  return g;
}

export function buildMonitor(icon: string) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), mat("#cfd6de", { std: true }), 0, 0.8, 0));
  const scr = mesh(new THREE.BoxGeometry(1.2, 1.0, 1.7), mat(icon, { emissive: icon, ei: 0.5 }), 0, 0.9, 0);
  g.add(scr);
  const scr2 = mesh(new THREE.BoxGeometry(1.7, 1.0, 1.2), mat(icon, { emissive: icon, ei: 0.5 }), 0, 0.9, 0);
  g.add(scr2);
  return g;
}

export function buildStarPost() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.15, 3, 6), mat("#2b56d8"), 0, 1.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 6), mat("#333"), 0, 0.15, 0));
  const ball = mesh(new THREE.IcosahedronGeometry(0.35, 1), mat("#3d7bff", { emissive: "#1d4bff", ei: 0.4 }), 0, 3.3, 0);
  ball.name = "ball";
  g.add(ball);
  return g;
}

export function buildEmerald(color: string) {
  const g = new THREE.Group();
  const e = mesh(new THREE.OctahedronGeometry(1.1, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, flatShading: true, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.92 }), 0, 0, 0);
  e.scale.set(1, 1.4, 1);
  g.add(e);
  const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(glow);
  return g;
}

export function buildCage() {
  const g = new THREE.Group();
  const m = mat("#555b66", { std: true });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 4), m, Math.cos(a) * 2, 1, Math.sin(a) * 2));
  }
  g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 10), m, 0, 3.6, 0));
  g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.4, 10), m, 0, -1.5, 0));
  return g;
}

export function buildRedRing() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(1.3, 0.25, 6, 16), mat("#ff2040", { std: true, emissive: "#ff0030", ei: 0.6 }), 0, 0, 0));
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.35 : 0.8, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r); else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.15, bevelEnabled: false });
  sg.translate(0, 0, -0.075);
  g.add(mesh(sg, mat("#ff3050", { emissive: "#ff0030", ei: 0.8 }), 0, 0, 0));
  return g;
}

export function buildSealRing(color = "#ffd23a") {
  const g = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(2.7, 0.14, 6, 22), mat(color, { emissive: color, ei: 0.55 }), 0, 0.12, 0);
  ring.rotation.x = -Math.PI / 2; ring.name = "sealRing";
  g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.5, 22), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.1;
  g.add(disc);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    g.add(mesh(new THREE.ConeGeometry(0.22, 0.9, 5), mat(color, { emissive: color, ei: 0.4 }), Math.cos(a) * 2.7, 0.45, Math.sin(a) * 2.7));
  }
  return g;
}

export function buildDashPanel() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3.2, 0.2, 4.4), mat("#333"), 0, 0.1, 0, false));
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 1.2); arrowShape.lineTo(1.2, -0.2); arrowShape.lineTo(0.5, -0.2); arrowShape.lineTo(0.5, -1.2); arrowShape.lineTo(-0.5, -1.2); arrowShape.lineTo(-0.5, -0.2); arrowShape.lineTo(-1.2, -0.2); arrowShape.closePath();
  const ag = new THREE.ShapeGeometry(arrowShape);
  // RESTORE v17 (Г6, bug since v1): the shape's tip points +Y, and rotation.x=-90°
  // maps +Y onto LOCAL -Z, while the game boosts along +Z (sin/cos of the panel yaw).
  // Flip the shape 180° so the arrow finally points WHERE THE PANEL PUSHES.
  ag.rotateZ(Math.PI);
  const a = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: "#ffd400" }));
  a.rotation.x = -Math.PI / 2;
  a.position.y = 0.22;
  a.name = "arrow";
  g.add(a);
  return g;
}

export function buildDashRing(color = "#ffcc00") {
  const g = new THREE.Group();
  g.add(mesh(new THREE.TorusGeometry(3, 0.35, 6, 20), mat(color, { std: true, emissive: color, ei: 0.4 }), 0, 0, 0));
  const inner = new THREE.Mesh(new THREE.CircleGeometry(2.7, 20), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
  g.add(inner);
  return g;
}

export function buildBumper() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(2, 2.2, 2.5, 10), mat("#e8262e", { std: true }), 0, 1.25, 0));
  g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.5, 10), mat("#fff", { std: true }), 0, 1.25, 0));
  const star = mesh(new THREE.IcosahedronGeometry(0.8, 0), mat("#ffd400", { emissive: "#ffaa00", ei: 0.6 }), 0, 2.8, 0);
  star.name = "star";
  g.add(star);
  return g;
}

export function buildBalloon(color: string) {
  const g = new THREE.Group();
  const b = mesh(new THREE.IcosahedronGeometry(1.1, 1), mat(color, { std: true }), 0, 0, 0);
  b.scale.set(1, 1.2, 1);
  g.add(b);
  g.add(mesh(new THREE.ConeGeometry(0.2, 0.3, 5), mat(color), 0, -1.4, 0));
  return g;
}

export function buildFan() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.8, 10), mat("#5a6070", { std: true }), 0, 0.4, 0));
  const blades = new THREE.Group();
  blades.name = "blades";
  for (let i = 0; i < 4; i++) {
    const b = mesh(new THREE.BoxGeometry(4.4, 0.1, 0.8), mat("#ccd"), 0, 0.9, 0);
    b.rotation.y = (i / 4) * Math.PI;
    blades.add(b);
  }
  g.add(blades);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#bff", transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }));
  col.position.y = 15;
  g.add(col);
  return g;
}

export function buildGlyph() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.2, 1.6, 4, 6), mat("#6d7a8c"), 0, 2, 0));
  const rune = mesh(new THREE.OctahedronGeometry(0.7, 0), mat("#66ffe0", { emissive: "#22ffcc", ei: 0.9 }), 0, 5, 0);
  rune.name = "rune";
  g.add(rune);
  return g;
}

export function buildTrialStart(color = "#ffcc00") {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(3, 3.4, 0.6, 12), mat("#333"), 0, 0.3, 0));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 18, 12, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 9;
  g.add(beam);
  const icon = mesh(new THREE.TorusGeometry(1.2, 0.25, 6, 16), mat(color, { emissive: color, ei: 0.8 }), 0, 3, 0);
  icon.name = "icon";
  g.add(icon);
  return g;
}

export function buildGate() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: "#3fe0ff", transparent: true, opacity: 0.8 });
  const t = new THREE.Mesh(new THREE.TorusGeometry(6, 0.3, 6, 24), m);
  t.position.y = 5;
  g.add(t);
  return g;
}

export function buildTree(kind: number) {
  // returns geometries for instancing: [trunkGeo, leavesGeo]
  if (kind === 0) {
    const trunk = new THREE.CylinderGeometry(0.4, 0.6, 4, 5); trunk.translate(0, 2, 0);
    const leaves = new THREE.ConeGeometry(3, 7, 6); leaves.translate(0, 7, 0);
    return [trunk, leaves];
  } else if (kind === 1) {
    const trunk = new THREE.CylinderGeometry(0.5, 0.7, 5, 5); trunk.translate(0, 2.5, 0);
    const leaves = new THREE.IcosahedronGeometry(3.4, 0); leaves.translate(0, 7, 0);
    return [trunk, leaves];
  } else {
    // palm
    const trunk = new THREE.CylinderGeometry(0.35, 0.55, 9, 5); trunk.translate(0, 4.5, 0);
    const leaves = new THREE.ConeGeometry(4, 1.5, 7); leaves.translate(0, 9.3, 0);
    return [trunk, leaves];
  }
}

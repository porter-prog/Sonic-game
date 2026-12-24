// ============================================================================
// DEBUG LAYER (fully modular — safe to rip out)
// ----------------------------------------------------------------------------
// To remove the entire debug layer from the game:
//   1) delete this file and src/DebugPanel.tsx
//   2) grep "DBG" across src/ and delete those one-line hooks
//      (game.ts: import, attach, loop hook, input hook, ~15 trace lines;
//       App.tsx: import + <DebugPanel/>)
// The game runs identically without it. No gameplay system reads from here.
// ----------------------------------------------------------------------------
// What it provides: NPC inspector + AI decision trace, world event log,
// economy graph samples, emerald census + invariants watchdog, freecam
// spectator, time acceleration, teleports and cheat/editor actions.
// ============================================================================
import * as THREE from "three";
import type { Game } from "./game";
import { NPC_META, ALL_NPCS, type NPCId } from "./social";
import { heightAt } from "./terrain";

export interface TraceEntry { br: string; t: number; n: number }
export interface DbgEvent { t: number; text: string; cls: "info" | "alarm" | "war" | "gem" | "arc" }
export interface EconSample { t: number; parts: number; cores: number; drives: number; units: number; structs: number; rings: number }
export interface GemRow { id: number; name: string; where: string; sealed: boolean; pos: [number, number, number] | null }

const TRACE_CAP = 60;
const EVENT_CAP = 400;
const ECON_CAP = 900; // 2s step ≈ 30 min of history

class DebugCtl {
  g: Game | null = null;
  open = false;            // panel visibility (UI reads/writes)
  timeScale = 1;           // applied by the rAF loop hook (1..32)
  freecam = false;
  flySpeed = 60;
  flyPos = new THREE.Vector3();
  flyYaw = 0;
  flyPitch = 0;

  traces: Partial<Record<NPCId, TraceEntry[]>> = {};
  events: DbgEvent[] = [];
  econ: EconSample[] = [];
  alarms: string[] = [];

  private lastEconT = -999;
  private lastWatchT = -999;
  private lastFeedText: string | null = null;
  private prev: Record<string, unknown> = {};
  private stuck: Partial<Record<NPCId, { x: number; z: number; t: number }>> = {};
  private unitNetT = -999;
  private unitNetBase = 0;
  private gemBadStreak = 0;

  // ---------------- lifecycle ----------------
  attach(g: Game) {
    this.g = g;
    (window as unknown as { __dbg?: DebugCtl }).__dbg = this; // console/QA access
    this.events.length = 0; this.econ.length = 0; this.traces = {}; this.prev = {};
    this.lastFeedText = null; this.alarms = [];
    this.ev("debug layer attached", "info");
  }

  // Called from Game's npc AI branches: DBG.tr(id, "branch-name")
  tr(id: NPCId | undefined, br: string) {
    if (!id) return;
    const buf = (this.traces[id] ??= []);
    const t = this.g ? this.g.playTime : 0;
    const last = buf[0];
    if (last && last.br === br) { last.n++; last.t = t; return; }
    buf.unshift({ br, t, n: 1 });
    if (buf.length > TRACE_CAP) buf.pop();
  }

  private ev(text: string, cls: DbgEvent["cls"]) {
    this.events.unshift({ t: this.g ? this.g.playTime : 0, text, cls });
    if (this.events.length > EVENT_CAP) this.events.pop();
  }

  // ---------------- freecam ----------------
  toggleFreecam() {
    const g = this.g; if (!g) return;
    this.freecam = !this.freecam;
    if (this.freecam) {
      this.flyPos.copy(g.camera.position);
      const e = new THREE.Euler().setFromQuaternion(g.camera.quaternion, "YXZ");
      this.flyYaw = e.y; this.flyPitch = e.x;
    }
  }

  // Hook: Game.update calls this right after input.poll() (one line).
  // While freecam is on we consume movement/camera input for flying and zero it
  // so Sonic stands still; world simulation keeps running untouched.
  hijackInput(inp: Game["input"], dt: number) {
    if (!this.freecam) return;
    const k = inp.keys;
    const boost = k.has("ShiftLeft") || k.has("ShiftRight") ? 3.2 : 1;
    const sp = this.flySpeed * boost * dt;
    this.flyYaw -= (inp.mouseDX * 0.0028 + inp.camX * 2.4 * dt);
    this.flyPitch -= (inp.mouseDY * 0.0028 + inp.camY * 2.4 * dt);
    this.flyPitch = Math.max(-1.5, Math.min(1.5, this.flyPitch));
    const eul = new THREE.Euler(this.flyPitch, this.flyYaw, 0, "YXZ");
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(eul);
    const right = new THREE.Vector3(1, 0, 0).applyEuler(eul);
    if (k.has("KeyW")) this.flyPos.addScaledVector(fwd, sp);
    if (k.has("KeyS")) this.flyPos.addScaledVector(fwd, -sp);
    if (k.has("KeyD")) this.flyPos.addScaledVector(right, sp);
    if (k.has("KeyA")) this.flyPos.addScaledVector(right, -sp);
    if (k.has("Space")) this.flyPos.y += sp;
    if (k.has("ControlLeft") || k.has("KeyC")) this.flyPos.y -= sp;
    // consume: Sonic gets no input while spectating
    inp.moveX = 0; inp.moveY = 0; inp.camX = 0; inp.camY = 0; inp.mouseDX = 0; inp.mouseDY = 0;
    for (const a of ["jump", "boost", "spin", "cyloop", "trick", "super", "special"] as const) {
      inp.held[a] = false; inp.pressed.delete(a);
    }
  }

  // Hook: the rAF loop calls this once per rendered frame, after update(s).
  frame(g: Game, dt: number) {
    if (this.freecam) {
      g.camera.position.copy(this.flyPos);
      g.camera.quaternion.setFromEuler(new THREE.Euler(this.flyPitch, this.flyYaw, 0, "YXZ"));
    }
    void dt;
    this.collect(g);
  }

  // ---------------- collectors (always on, cheap) ----------------
  private collect(g: Game) {
    const soc = g.save.social;
    // 1) mirror the game's own notice feed into the persistent event log
    const head = g.worldFeed[0];
    if (head && head.text !== this.lastFeedText) {
      const fresh: string[] = [];
      for (const it of g.worldFeed) { if (it.text === this.lastFeedText) break; fresh.push(it.text); }
      for (const txt of fresh.reverse()) this.ev(txt, "info");
      this.lastFeedText = head.text;
    }
    // 2) state diffs the feed does not cover
    this.diff("tactic", soc.eggmanTactic, (a, b) => this.ev(`Eggman tactic: ${a} → ${b}`, "war"));
    this.diff("war", soc.warState, (a, b) => this.ev(`War state: ${a} → ${b}`, "war"));
    this.diff("raid", soc.raidAlert, (_a, b) => this.ev(b ? "⚠ RAID ALERT raised" : "raid alert cleared", "war"));
    this.diff("metal", !!soc.metalDown, (_a, b) => this.ev(b ? "🤖 Metal Sonic is DOWN" : "🤖 Metal Sonic back in action", "arc"));
    this.diff("villa", soc.villaArc ? soc.villaArc.stage : null, (a, b) => this.ev(`Villa arc stage: ${a ?? "—"} → ${b ?? "—"}`, "arc"));
    this.diff("master", soc.masterEmerald, (a, b) => this.ev(`Master Emerald: ${a} → ${b}`, "gem"));
    this.diff("bank", soc.bankEmeralds.length, (a, b) => this.ev(`Altar bank: ${a} → ${b} emeralds`, "gem"));
    this.diff("egggem", soc.eggmanEmeralds.length, (a, b) => this.ev(`Eggman vault: ${a} → ${b} emeralds`, "gem"));
    this.diff("caged", soc.cagedEmeralds.length, (a, b) => this.ev(`Caged emeralds: ${a} → ${b}`, "gem"));
    this.diff("npcgem", Object.keys(soc.npcEmeralds).length, (a, b) => this.ev(`NPC-held emeralds: ${a} → ${b}`, "gem"));
    this.diff("seals", soc.brokenSeals.length + soc.extraSeals.length, () => this.ev("seal layout changed", "gem"));
    this.diff("structs", soc.structures.length, (a, b) => this.ev(`structures: ${a} → ${b}`, "info"));
    // units: throttled net change
    if (g.playTime - this.unitNetT > 2) {
      const n = soc.units.length;
      if (this.unitNetT > -1 && n !== this.unitNetBase) this.ev(`Egg units: ${this.unitNetBase} → ${n}`, "war");
      this.unitNetBase = n; this.unitNetT = g.playTime;
    }
    // 3) economy sampler
    if (g.playTime - this.lastEconT >= 2) {
      this.lastEconT = g.playTime;
      this.econ.push({ t: g.playTime, parts: soc.eggmanParts, cores: soc.eggmanCores, drives: soc.eggmanDrives, units: soc.units.length, structs: soc.structures.length, rings: g.rings });
      if (this.econ.length > ECON_CAP) this.econ.shift();
    }
    // 4) watchdog
    if (g.playTime - this.lastWatchT >= 2) { this.lastWatchT = g.playTime; this.watchdog(g); }
  }

  private diff(key: string, val: unknown, onChange: (prev: unknown, next: unknown) => void) {
    const p = this.prev[key];
    if (p !== undefined && p !== val) onChange(p, val);
    this.prev[key] = val;
  }

  private watchdog(g: Game) {
    const soc = g.save.social;
    const alarms: string[] = [];
    // emerald conservation — every gem accounted for exactly once
    const total = this.gemCensus().filter((r) => r.where !== "LOST?").length;
    const lost = this.gemCensus().filter((r) => r.where === "LOST?");
    if (lost.length > 0) {
      this.gemBadStreak++;
      if (this.gemBadStreak >= 3) alarms.push(`GEM LOST: ${lost.map((l) => "#" + l.id).join(",")} (${total}/7 tracked)`);
    } else this.gemBadStreak = 0;
    // NaN scan
    if (!Number.isFinite(g.p.x + g.p.y + g.p.z)) alarms.push("NaN in player position");
    for (const e of g.ents) if (e.kind === "npc" && !Number.isFinite(e.pos.x + e.pos.z)) alarms.push(`NaN in NPC ${e.npcId}`);
    for (const u of soc.units) { if (!Number.isFinite(u.x + u.z)) alarms.push(`NaN in unit #${u.id}`); if (u.hp <= 0) alarms.push(`zombie unit #${u.id} (hp ${u.hp})`); }
    // stuck NPC: has a roam target but hasn't moved for 25s
    for (const e of g.ents) {
      if (e.kind !== "npc" || !e.npcId) continue;
      const id = e.npcId;
      if (e.roamTarget) {
        const s = this.stuck[id];
        if (!s) this.stuck[id] = { x: e.pos.x, z: e.pos.z, t: g.playTime };
        else if (Math.hypot(e.pos.x - s.x, e.pos.z - s.z) > 2) this.stuck[id] = { x: e.pos.x, z: e.pos.z, t: g.playTime };
        else if (g.playTime - s.t > 25) alarms.push(`${NPC_META[id].name} STUCK ${Math.round(g.playTime - s.t)}s on way to roam target`);
      } else delete this.stuck[id];
    }
    for (const a of alarms) if (!this.alarms.includes(a)) this.ev("🚨 " + a, "alarm");
    this.alarms = alarms;
  }

  // ---------------- inspectors ----------------
  npcRows() {
    const g = this.g; if (!g) return [];
    const soc = g.save.social;
    return g.ents.filter((e) => e.kind === "npc" && e.npcId).map((e) => {
      const id = e.npcId as NPCId;
      const tr = this.traces[id]?.[0];
      return {
        id, name: NPC_META[id].name, color: NPC_META[id].color,
        x: Math.round(e.pos.x), z: Math.round(e.pos.z),
        dist: Math.round(Math.hypot(e.pos.x - g.p.x, e.pos.z - g.p.z)),
        branch: tr ? tr.br : "—",
        rt: e.roamTarget ? `${Math.round(e.roamTarget.x)},${Math.round(e.roamTarget.z)}` : null,
        vt: !!e.visitTarget, duel: !!e.dueling, ko: (e.koTimer ?? 0) > 0,
        aff: soc.rel[id]?.affinity ?? 0, status: soc.rel[id]?.status ?? "",
        companion: soc.companion === id,
      };
    });
  }

  gemCensus(): GemRow[] {
    const g = this.g; if (!g) return [];
    const soc = g.save.social;
    const rows: GemRow[] = [];
    for (let id = 0; id < 7; id++) {
      const ent = g.ents.find((e) => e.kind === "emerald" && e.id === id);
      const caged = soc.cagedEmeralds.some((c) => c.em === id);
      let where = "LOST?";
      let pos: [number, number, number] | null = null;
      if (ent && ent.alive) { where = caged ? "world (CAGED)" : "world"; pos = [Math.round(ent.pos.x), Math.round(ent.pos.y), Math.round(ent.pos.z)]; }
      else if (g.save.emeralds[id]) where = "Sonic's pocket";
      else if (soc.bankEmeralds.includes(id)) where = "altar bank";
      else if (soc.npcEmeralds[String(id)]) where = "NPC: " + NPC_META[soc.npcEmeralds[String(id)] as NPCId].name;
      else if (soc.eggmanEmeralds.includes(id)) where = "Eggman vault";
      else if (soc.inTransitEmerald === id) where = "courier (in transit)";
      const sealed = !!(g as unknown as { isSealed?: (n: number) => boolean }).isSealed?.(id);
      rows.push({ id, name: "Emerald #" + id, where, sealed, pos });
    }
    return rows;
  }

  // ---------------- actions / cheats ----------------
  private qa() { return (window as unknown as { __qa?: { tp: (x: number, z: number) => void } }).__qa; }

  tpPlayer(x: number, z: number) { this.qa()?.tp(x, z); if (this.freecam) { this.flyPos.set(x, heightAt(x, z) + 14, z + 18); } }
  tpToNpc(id: NPCId) { const e = this.g?.ents.find((n) => n.npcId === id); if (e) this.tpPlayer(e.pos.x + 3, e.pos.z + 3); }
  tpToGem(id: number) { const r = this.gemCensus()[id]; if (r?.pos) this.tpPlayer(r.pos[0] + 3, r.pos[2] + 3); }
  bringNpc(id: NPCId) {
    const g = this.g; if (!g) return;
    const e = g.ents.find((n) => n.npcId === id); if (!e) return;
    e.pos.set(g.p.x + 4, Math.max(heightAt(g.p.x + 4, g.p.z + 4), 0) + 1, g.p.z + 4);
    e.roamTarget = null; e.visitTarget = null;
    this.ev(`[cheat] brought ${NPC_META[id].name} to Sonic`, "info");
  }
  forceRoam(id: NPCId) {
    const g = this.g; if (!g) return;
    const e = g.ents.find((n) => n.npcId === id); if (!e) return;
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 200;
    e.visitTarget = null;
    e.roamTarget = { x: Math.max(-950, Math.min(950, e.pos.x + Math.cos(a) * d)), z: Math.max(-950, Math.min(950, e.pos.z + Math.sin(a) * d)) };
    e.roamT = 60;
    this.ev(`[cheat] ${NPC_META[id].name} sent roaming`, "info");
  }
  clearTargets(id: NPCId) { const e = this.g?.ents.find((n) => n.npcId === id); if (e) { e.roamTarget = null; e.visitTarget = null; e.dueling = false; } }
  koNpc(id: NPCId) { const e = this.g?.ents.find((n) => n.npcId === id); if (e) { e.koTimer = 4; e.dueling = false; } }
  setAffinity(id: NPCId, v: number) {
    const g = this.g; if (!g) return;
    g.save.social.rel[id].affinity = Math.max(-100, Math.min(100, Math.round(v)));
    (g as unknown as { persist?: () => void }).persist?.();
  }
  addAffinity(id: NPCId, dv: number) { this.setAffinity(id, (this.g?.save.social.rel[id].affinity ?? 0) + dv); }
  setCompanion(id: NPCId | null) { const g = this.g; if (g) { g.save.social.companion = id; this.ev(`[cheat] companion = ${id ?? "none"}`, "info"); } }
  giveRings(n: number) {
    const g = this.g; if (!g) return;
    const fn = (g as unknown as { addRings?: (n: number) => void }).addRings;
    if (typeof fn === "function") fn.call(g, n); else g.rings += n;
    this.ev(`[cheat] +${n} rings`, "info");
  }
  fillBoost() { const g = this.g; if (g) g.boost = 100; }
  giveEggRes(n: number) {
    const g = this.g; if (!g) return;
    const s = g.save.social; s.eggmanParts += n; s.eggmanCores += Math.ceil(n / 2); s.eggmanDrives += Math.ceil(n / 3);
    this.ev(`[cheat] Eggman +${n} parts/+${Math.ceil(n / 2)} cores/+${Math.ceil(n / 3)} drives`, "war");
  }
  giveBuilderStock(n: number) { const g = this.g; if (g) { const st = g.save.social.builderStock; st.tails = (st.tails ?? 0) + n; this.ev(`[cheat] Tails builder stock +${n}`, "info"); } }
  toggleLowProfile() { const g = this.g; if (g) { g.save.social.lowProfile = !g.save.social.lowProfile; this.ev(`[cheat] lowProfile = ${g.save.social.lowProfile}`, "info"); } }
  // jump forward to the next occurrence of a given time-of-day (0..1)
  skipToTod(target: number) {
    const g = this.g; if (!g) return;
    const cur = g.tod;
    const delta = ((target - cur) % 1 + 1) % 1;
    g.playTime += (delta < 0.02 ? 1 : delta) * 720;
    this.ev(`[cheat] time skipped to tod=${target}`, "info");
  }
  homePresets(): { label: string; x: number; z: number }[] {
    const g = this.g; if (!g) return [];
    const out: { label: string; x: number; z: number }[] = [{ label: "Plaza altar", x: 0, z: 0 }];
    for (const e of g.ents) if (e.kind === "npc" && e.npcId && e.home) out.push({ label: NPC_META[e.npcId].name, x: e.home.x, z: e.home.z });
    const base = g.save.social.structures.find((s) => s.kind === "base" && s.owner === "eggman");
    if (base) out.push({ label: "⚙ Egg base", x: base.x, z: base.z });
    return out;
  }
  econSummary() {
    const g = this.g; if (!g) return null;
    const s = g.save.social;
    return {
      parts: s.eggmanParts, cores: s.eggmanCores, drives: s.eggmanDrives,
      tactic: s.eggmanTactic, losses: s.tacticLosses,
      structs: s.structures.map((st) => `${st.kind}${st.tier ? "T" + st.tier : ""}:${st.owner}${st.built ? "" : "*"} hp${Math.round(st.hp)}`),
      jobs: s.buildJobs.map((j) => `${j.owner}→${j.kind} ${Math.round(j.progress * 100)}%`),
      units: s.units.map((u) => `${u.kind}#${u.id}→${u.target}${u.targetStruct != null ? "/s" + u.targetStruct : ""} hp${Math.round(u.hp)}`),
      orders: s.orders.map((o) => `${o.kind}#${o.unitId}→${o.target}`),
      production: { base: JSON.stringify(s.baseProduction ?? null), factory: JSON.stringify(s.factoryProduction ?? null) },
    };
  }
  allNpcIds(): NPCId[] { return [...ALL_NPCS]; }
}

export const DBG = new DebugCtl();

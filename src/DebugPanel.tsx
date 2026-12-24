// ============================================================================
// DEBUG PANEL UI (modular — see src/game/debug.ts header for removal notes).
// Self-mounting: finds the game via window.__qa, no props needed.
// Toggle: F10 or the 🐞 button. Buttons only — no text inputs, so the game's
// global key listeners are never fed stray typing.
// ============================================================================
import { useEffect, useRef, useState } from "react";
import { DBG } from "./game/debug";
import type { NPCId } from "./game/social";

const TABS = ["NPC", "Trace", "Econ", "Gems", "Events", "World", "Cheats"] as const;
type Tab = (typeof TABS)[number];

const S = {
  panel: { position: "fixed", top: 0, right: 0, width: 400, height: "100vh", background: "rgba(8,12,22,0.93)", color: "#cfe3ff", fontFamily: "ui-monospace,Menlo,monospace", fontSize: 11, zIndex: 90, display: "flex", flexDirection: "column", borderLeft: "1px solid #2b3f63", pointerEvents: "auto" } as React.CSSProperties,
  bug: { position: "fixed", bottom: 10, left: 10, zIndex: 91, background: "#15233f", color: "#9fd8ff", border: "1px solid #2b3f63", borderRadius: 8, padding: "4px 8px", cursor: "pointer", fontSize: 13 } as React.CSSProperties,
  tabs: { display: "flex", flexWrap: "wrap", gap: 2, padding: 4, borderBottom: "1px solid #2b3f63" } as React.CSSProperties,
  body: { flex: 1, overflowY: "auto", padding: 6 } as React.CSSProperties,
  btn: { background: "#1b2d4f", color: "#cfe3ff", border: "1px solid #33508a", borderRadius: 4, padding: "1px 6px", margin: 1, cursor: "pointer", fontSize: 10 } as React.CSSProperties,
  row: { display: "flex", alignItems: "center", gap: 4, padding: "2px 2px", borderBottom: "1px solid #182742" } as React.CSSProperties,
};

function Btn(p: { on: () => void; ch: React.ReactNode; title?: string; active?: boolean; warn?: boolean }) {
  return <button style={{ ...S.btn, ...(p.active ? { background: "#2f5f2f", borderColor: "#58a858" } : {}), ...(p.warn ? { background: "#5f2f2f", borderColor: "#a85858" } : {}) }} title={p.title} onClick={p.on}>{p.ch}</button>;
}

function Spark(p: { data: number[]; color: string; label: string }) {
  const w = 180, h = 34;
  const d = p.data.length > 1 ? p.data : [0, 0];
  const mx = Math.max(1, ...d), mn = Math.min(0, ...d);
  const pts = d.map((v, i) => `${(i / (d.length - 1)) * w},${h - ((v - mn) / (mx - mn || 1)) * (h - 4) - 2}`).join(" ");
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
      <svg width={w} height={h} style={{ background: "#0d1526", borderRadius: 3 }}><polyline points={pts} fill="none" stroke={p.color} strokeWidth={1.4} /></svg>
      <div><div style={{ color: p.color }}>{p.label}</div><div>{d[d.length - 1]}</div></div>
    </div>
  );
}

export default function DebugPanel() {
  const [, setTick] = useState(0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("NPC");
  const [traceNpc, setTraceNpc] = useState<NPCId>("amy");
  const [evFilter, setEvFilter] = useState<string>("all");
  const ready = useRef(false);

  useEffect(() => {
    const find = setInterval(() => {
      const qa = (window as unknown as { __qa?: { game: unknown } }).__qa;
      if (qa?.game) { DBG.g = qa.game as never; ready.current = true; clearInterval(find); }
    }, 300);
    const key = (e: KeyboardEvent) => { if (e.code === "F10") { e.preventDefault(); setOpen((o) => { DBG.open = !o; return !o; }); } };
    window.addEventListener("keydown", key);
    return () => { clearInterval(find); window.removeEventListener("keydown", key); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setTick((x) => x + 1), 350);
    return () => clearInterval(t);
  }, [open]);

  if (!open) return <button style={S.bug} title="Debug panel (F10)" onClick={() => { DBG.open = true; setOpen(true); }}>🐞</button>;
  const g = DBG.g;
  return (
    <div style={S.panel}>
      <div style={S.tabs}>
        {TABS.map((t) => <Btn key={t} ch={t} active={tab === t} on={() => setTab(t)} />)}
        <span style={{ flex: 1 }} />
        {DBG.alarms.length > 0 && <span style={{ color: "#ff7070", fontWeight: 700 }}>🚨{DBG.alarms.length}</span>}
        <Btn ch="✕" title="close (F10)" on={() => { DBG.open = false; setOpen(false); }} />
      </div>
      <div style={S.body}>
        {!g && <div>waiting for game…</div>}
        {g && tab === "NPC" && (
          <div>
            {DBG.npcRows().map((r) => (
              <div key={r.id} style={S.row}>
                <div style={{ width: 118 }}>
                  <span style={{ color: r.color, fontWeight: 700 }}>{r.name}</span>{r.companion ? " 🤝" : ""}
                  <div style={{ opacity: 0.7 }}>{r.x},{r.z} · {r.dist}u · aff {r.aff}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#8fe8ff" }}>{r.branch}{r.duel ? " ⚔" : ""}{r.ko ? " 💫" : ""}</div>
                  <div style={{ opacity: 0.7 }}>{r.rt ? "→" + r.rt : r.vt ? "visiting" : "idle"}</div>
                </div>
                <div style={{ whiteSpace: "nowrap" }}>
                  <Btn ch="TP" title="teleport Sonic to NPC" on={() => DBG.tpToNpc(r.id)} />
                  <Btn ch="⬇" title="bring NPC here" on={() => DBG.bringNpc(r.id)} />
                  <Btn ch="🚶" title="force roam" on={() => DBG.forceRoam(r.id)} />
                  <Btn ch="✖" title="clear targets" on={() => DBG.clearTargets(r.id)} />
                  <Btn ch="💤" title="KO for 4s" on={() => DBG.koNpc(r.id)} />
                </div>
              </div>
            ))}
            <div style={{ opacity: 0.6, marginTop: 4 }}>branch = последняя сработавшая ветка ИИ (см. Trace)</div>
          </div>
        )}
        {g && tab === "Trace" && (
          <div>
            <div style={{ marginBottom: 4 }}>
              {DBG.allNpcIds().map((id) => <Btn key={id} ch={id} active={traceNpc === id} on={() => setTraceNpc(id)} />)}
            </div>
            {(DBG.traces[traceNpc] ?? []).map((e, i) => (
              <div key={i} style={S.row}>
                <span style={{ width: 56, opacity: 0.7 }}>t={e.t.toFixed(0)}s</span>
                <span style={{ flex: 1, color: "#8fe8ff" }}>{e.br}</span>
                <span style={{ opacity: 0.7 }}>×{e.n}</span>
              </div>
            ))}
            {!(DBG.traces[traceNpc] ?? []).length && <div style={{ opacity: 0.6 }}>нет трейсов — ветки пишутся по мере работы ИИ</div>}
          </div>
        )}
        {g && tab === "Econ" && (() => {
          const s = DBG.econSummary()!;
          const last = DBG.econ.slice(-150);
          return (
            <div>
              <Spark data={last.map((e) => e.parts)} color="#ffb86b" label="parts" />
              <Spark data={last.map((e) => e.cores)} color="#ff7bd5" label="cores" />
              <Spark data={last.map((e) => e.drives)} color="#b58bff" label="drives" />
              <Spark data={last.map((e) => e.units)} color="#ff6b6b" label="units" />
              <Spark data={last.map((e) => e.structs)} color="#6bff9e" label="structs" />
              <div style={{ margin: "4px 0" }}>tactic: <b style={{ color: "#ffb86b" }}>{s.tactic}</b> (losses {s.losses}) · prod base/fact: {String(s.production.base)}/{String(s.production.factory)}</div>
              <div style={{ color: "#6bff9e" }}>STRUCTURES ({s.structs.length})</div>
              {s.structs.map((x, i) => <div key={i} style={{ opacity: 0.85 }}>{x}</div>)}
              <div style={{ color: "#8fe8ff", marginTop: 4 }}>BUILD JOBS</div>
              {s.jobs.length ? s.jobs.map((x, i) => <div key={i}>{x}</div>) : <div style={{ opacity: 0.5 }}>—</div>}
              <div style={{ color: "#ff6b6b", marginTop: 4 }}>UNITS ({s.units.length})</div>
              {s.units.slice(0, 16).map((x, i) => <div key={i} style={{ opacity: 0.85 }}>{x}</div>)}
              <div style={{ color: "#ffd23a", marginTop: 4 }}>ORDERS</div>
              {s.orders.length ? s.orders.map((x, i) => <div key={i}>{x}</div>) : <div style={{ opacity: 0.5 }}>—</div>}
            </div>
          );
        })()}
        {g && tab === "Gems" && (() => {
          const rows = DBG.gemCensus();
          const lost = rows.filter((r) => r.where === "LOST?").length;
          return (
            <div>
              <div style={{ marginBottom: 4, color: lost ? "#ff7070" : "#6bff9e", fontWeight: 700 }}>{7 - lost}/7 учтено {lost ? "⚠ ПОТЕРЯ!" : "✓"}</div>
              {rows.map((r) => (
                <div key={r.id} style={S.row}>
                  <span style={{ width: 22, fontWeight: 700 }}>#{r.id}</span>
                  <span style={{ flex: 1, color: r.where === "LOST?" ? "#ff7070" : undefined }}>{r.where}{r.sealed ? " 🔒" : ""}</span>
                  <span style={{ opacity: 0.6, width: 92 }}>{r.pos ? r.pos.join(",") : ""}</span>
                  {r.pos && <Btn ch="TP" on={() => DBG.tpToGem(r.id)} />}
                </div>
              ))}
              <div style={{ opacity: 0.6, marginTop: 4 }}>Master Emerald: {g.save.social.masterEmerald}</div>
            </div>
          );
        })()}
        {g && tab === "Events" && (
          <div>
            <div style={{ marginBottom: 4 }}>
              {["all", "alarm", "war", "gem", "arc"].map((f) => <Btn key={f} ch={f} active={evFilter === f} on={() => setEvFilter(f)} />)}
              <Btn ch="copy" title="copy log to clipboard" on={() => { const txt = DBG.events.map((e) => `[${e.t.toFixed(0)}s][${e.cls}] ${e.text}`).join("\n"); navigator.clipboard?.writeText(txt).catch(() => {}); }} />
              <Btn ch="clear" on={() => { DBG.events.length = 0; }} />
            </div>
            {DBG.events.filter((e) => evFilter === "all" || e.cls === evFilter).slice(0, 120).map((e, i) => (
              <div key={i} style={{ ...S.row, color: e.cls === "alarm" ? "#ff7070" : e.cls === "war" ? "#ffb86b" : e.cls === "gem" ? "#7be8a8" : e.cls === "arc" ? "#d5a8ff" : undefined }}>
                <span style={{ width: 48, opacity: 0.6 }}>{e.t.toFixed(0)}s</span>
                <span style={{ flex: 1 }}>{e.text}</span>
              </div>
            ))}
          </div>
        )}
        {g && tab === "World" && (
          <div>
            <div style={S.row}>playTime {g.playTime.toFixed(0)}s · tod {g.tod.toFixed(2)} · fps {g.hud.fps}</div>
            <div style={S.row}>
              <span style={{ width: 70 }}>время:</span>
              <Btn ch="утро" on={() => DBG.skipToTod(0.3)} /><Btn ch="день" on={() => DBG.skipToTod(0.5)} /><Btn ch="вечер" on={() => DBG.skipToTod(0.75)} /><Btn ch="ночь" on={() => DBG.skipToTod(0.9)} />
            </div>
            <div style={S.row}>
              <span style={{ width: 70 }}>скорость:</span>
              {[1, 2, 4, 8, 16, 32].map((n) => <Btn key={n} ch={"×" + n} active={DBG.timeScale === n} on={() => { DBG.timeScale = n; }} />)}
            </div>
            <div style={S.row}>
              <span style={{ width: 70 }}>freecam:</span>
              <Btn ch={DBG.freecam ? "ON" : "OFF"} active={DBG.freecam} on={() => DBG.toggleFreecam()} />
              {[30, 60, 150, 400].map((n) => <Btn key={n} ch={n + ""} active={DBG.flySpeed === n} on={() => { DBG.flySpeed = n; }} />)}
            </div>
            <div style={{ opacity: 0.6, margin: "2px 0 6px" }}>freecam: WASD+мышь, Space/C вверх/вниз, Shift быстрее. Соник стоит, мир живёт. Пропсы дальше 350u от Соника заморожены (LOD).</div>
            <div style={{ color: "#8fe8ff" }}>ТЕЛЕПОРТЫ</div>
            <div>{DBG.homePresets().map((p) => <Btn key={p.label} ch={p.label} on={() => DBG.tpPlayer(p.x, p.z)} />)}</div>
            <div style={{ color: "#ff7070", marginTop: 6 }}>WATCHDOG {DBG.alarms.length ? "" : "— чисто ✓"}</div>
            {DBG.alarms.map((a, i) => <div key={i} style={{ color: "#ff7070" }}>🚨 {a}</div>)}
          </div>
        )}
        {g && tab === "Cheats" && (
          <div>
            <div style={S.row}>
              <span style={{ width: 60 }}>Соник:</span>
              <Btn ch="+100 колец" on={() => DBG.giveRings(100)} /><Btn ch="+1000" on={() => DBG.giveRings(1000)} /><Btn ch="буст 100%" on={() => DBG.fillBoost()} />
            </div>
            <div style={S.row}>
              <span style={{ width: 60 }}>Эггман:</span>
              <Btn ch="+10 ресурсов" on={() => DBG.giveEggRes(10)} /><Btn ch="+50" on={() => DBG.giveEggRes(50)} />
              <Btn ch={"lowProfile " + (g.save.social.lowProfile ? "ON" : "OFF")} on={() => DBG.toggleLowProfile()} />
            </div>
            <div style={S.row}>
              <span style={{ width: 60 }}>Тейлз:</span>
              <Btn ch="+10 builder stock" on={() => DBG.giveBuilderStock(10)} />
            </div>
            <div style={{ color: "#8fe8ff", margin: "6px 0 2px" }}>ОТНОШЕНИЯ (affinity)</div>
            {DBG.npcRows().map((r) => (
              <div key={r.id} style={S.row}>
                <span style={{ width: 86, color: r.color }}>{r.name}</span>
                <span style={{ width: 56 }}>{r.aff} <span style={{ opacity: 0.6 }}>{r.status}</span></span>
                <Btn ch="−20" on={() => DBG.addAffinity(r.id, -20)} />
                <Btn ch="+20" on={() => DBG.addAffinity(r.id, 20)} />
                <Btn ch="min" on={() => DBG.setAffinity(r.id, -100)} />
                <Btn ch="max" on={() => DBG.setAffinity(r.id, 100)} />
                <Btn ch={r.companion ? "comp✓" : "comp"} active={r.companion} on={() => DBG.setCompanion(r.companion ? null : r.id)} />
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ padding: 4, borderTop: "1px solid #2b3f63", opacity: 0.6 }}>F10 toggle · модуль: src/game/debug.ts + src/DebugPanel.tsx (см. шапку)</div>
    </div>
  );
}

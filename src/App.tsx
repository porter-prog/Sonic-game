import { useCallback, useEffect, useRef, useState } from "react";
import { Game } from "./game/game";
import { HUD } from "./components/HUD";
import { L } from "./game/layout";
import { fmtTime } from "./game/utils";
import { audio } from "./game/audio";
import { MISSIONS , exportSaveText, importSaveText } from "./game/save";
import { ALL_NPCS, NPC_META, getDynamicTitle } from "./game/social";
import { TOTAL_LINES, TOTAL_ACTIONS, TOTAL_MECH_ACTIONS } from "./game/game";
import DebugPanel from "./DebugPanel"; // DBG: modular debug layer

const TOTAL_MECHANIC = TOTAL_MECH_ACTIONS;

type Screen = "loading" | "title" | "playing" | "paused";
type Tab = "main" | "characters" | "progress" | "missions" | "settings" | "controls";

const CONTROLS: [string, string][] = [
  ["WASD / Arrows / Left Stick", "Run"],
  ["Mouse / Right Stick (click to lock)", "Camera"],
  ["Space / Left Click / A", "Jump • Double Jump • Homing Attack • Air Dash"],
  ["Shift / X(pad) / RT", "Boost (ground & air)"],
  ["C or Q / B", "Hold: Spin Dash • In air: Stomp"],
  ["F / Y", "Hold: Cyloop — draw a circle!"],
  ["R / LB", "Trick (after springs, dash rings, rails)"],
  ["E / RB", "Interact / Talk • Steal Master Emerald • Light Speed Dash"],
  ["1 – 8 Keys / Mouse Click", "Pick a dialogue option or action ([8] = more pages)"],
  ["0 Key", "Go back one level in a conversation tree"],
  ["G", "Chaos Control (Sonadow / Master Emerald) or Eggman Orbital Strike"],
  ["X / L3", "Super Sonic (7 emeralds + 50 rings)"],
  ["M / Select", "Zone map"],
  ["I", "Open inventory cursor; click items to use, I to return"],
  ["V / R3", "Snap camera behind Sonic"],
  ["Esc / P / Start", "Pause"],
];

export default function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [tab, setTab] = useState<Tab>("main");
  const [saveModal, setSaveModal] = useState<{ mode: "export" | "import"; text: string } | null>(null);
  const [, force] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const screenRef = useRef<Screen>("loading");
  screenRef.current = screen;

  useEffect(() => {
    let g: Game | null = null;
    const t = setTimeout(() => {
      try {
        g = new Game(hostRef.current!);
        g.start();
        setGame(g);
        setScreen("title");
      } catch (e) {
        console.error(e);
        setError(String(e));
      }
    }, 50);
    return () => { clearTimeout(t); g?.dispose(); };
  }, []);

  const resume = useCallback(() => { if (!game) return; audio.init(); game.setPaused(false); setScreen("playing"); setTab("main"); }, [game]);
  const pause = useCallback(() => { if (!game) return; game.setPaused(true); setScreen("paused"); setTab("main"); }, [game]);

  useEffect(() => {
    if (!game) return;
    let lastToggle = 0;
    game.onPauseRequest = () => {
      const now = performance.now();
      if (now - lastToggle < 350) return;
      lastToggle = now;
      if (screenRef.current === "playing") { if (game.showBigMap) { game.showBigMap = false; return; } pause(); }
      else if (screenRef.current === "paused") resume();
    };
    const onLock = () => { if (!document.pointerLockElement && screenRef.current === "playing" && !game.dialog && !game.inventoryOpen) { lastToggle = performance.now(); pause(); } };
    let wasLocked = false;
    const onChange = () => { const l = !!document.pointerLockElement; if (wasLocked && !l) onLock(); wasLocked = l; };
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, [game, pause, resume]);

  const s = game?.save;
  const set = (fn: () => void) => { fn(); game?.applySettings(); game?.persist(); force((x) => x + 1); };

  return (
    <div className="fixed inset-0 overflow-hidden bg-sky-400">
      <div ref={hostRef} className="absolute inset-0" onClick={() => { if (screen === "playing" && game && !game.input.locked) game.input.requestLock(); }} />
      <style>{`@keyframes toastIn{from{transform:scale(1.3);opacity:0}to{transform:scale(1);opacity:1}}`}</style>

      {screen === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-sky-500 to-blue-800 text-white">
          <div className="text-4xl font-black italic">{error ? "Something went wrong" : "Building Emerald Plains Zone..."}</div>
          {error && <div className="mt-4 max-w-xl text-center text-sm opacity-80">{error}. Your browser may not support WebGL.</div>}
          {!error && <div className="mt-6 h-3 w-64 overflow-hidden rounded bg-white/20"><div className="h-full w-1/2 animate-pulse bg-yellow-300" /></div>}
        </div>
      )}

      {game && screen === "playing" && <HUD game={game} />}
      {game && screen === "playing" && <DebugPanel />} {/* DBG */}

      {saveModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setSaveModal(null)}>
          <div className="w-[min(680px,92vw)] rounded-2xl border-2 border-yellow-300 bg-blue-950 p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 text-lg font-black text-yellow-300">
              {saveModal.mode === "export" ? "💾 Export Save — copy the text below" : "📂 Import Save — paste save text"}
            </div>
            <textarea id="save-modal-ta"
              className="h-48 w-full rounded-lg bg-black/50 p-2 font-mono text-[11px] text-emerald-200"
              readOnly={saveModal.mode === "export"}
              value={saveModal.text}
              onChange={(e) => setSaveModal({ ...saveModal, text: e.target.value })}
              onFocus={(e) => { if (saveModal.mode === "export") e.currentTarget.select(); }}
            />
            <div className="mt-3 flex gap-2">
              {saveModal.mode === "export" ? (
                <button className="flex-1 rounded-xl bg-emerald-500/30 py-2 font-bold hover:bg-emerald-500/40" onClick={() => {
                  const ta = document.getElementById("save-modal-ta") as HTMLTextAreaElement | null;
                  ta?.focus(); ta?.select();
                  try { navigator.clipboard?.writeText(saveModal.text); } catch { document.execCommand?.("copy"); }
                }}>📋 Copy to clipboard</button>
              ) : (
                <button className="flex-1 rounded-xl bg-sky-500/30 py-2 font-bold hover:bg-sky-500/40" onClick={() => {
                  if (importSaveText(saveModal.text.trim())) window.location.reload();
                  else alert("Not a valid Sonic save (JSON with emeralds/social).");
                }}>✅ Load this save</button>
              )}
              <button className="rounded-xl bg-white/10 px-6 py-2 font-bold hover:bg-white/20" onClick={() => setSaveModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {game && screen === "title" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-blue-900/40 via-transparent to-blue-900/70 text-white">
          <div className="text-center drop-shadow-[0_6px_0_rgba(0,0,0,0.5)]">
            <div className="text-2xl font-black italic tracking-[0.3em] text-yellow-300">LOW-POLY</div>
            <div className="bg-gradient-to-b from-sky-200 to-blue-500 bg-clip-text text-7xl font-black italic text-transparent md:text-8xl" style={{ WebkitTextStroke: "3px #0a1f66" }}>SONIC</div>
            <div className="mt-1 text-3xl font-black italic text-white md:text-4xl" style={{ WebkitTextStroke: "1px #0a1f66" }}>EMERALD PLAINS ZONE</div>
          </div>
          <div className="mt-10 flex flex-col gap-3">
            <button onClick={resume} className="rounded-full border-4 border-yellow-300 bg-blue-600 px-12 py-3 text-2xl font-black italic shadow-xl transition hover:scale-105 hover:bg-blue-500">
              {s && s.stats.playTime > 5 ? "CONTINUE ADVENTURE" : "START ADVENTURE"}
            </button>
            <button onClick={() => { setScreen("paused"); setTab("controls"); }} className="rounded-full bg-black/40 px-8 py-2 font-bold hover:bg-black/60">Controls</button>
          </div>
          {s && (
            <div className="mt-8 flex gap-4 rounded-xl bg-black/40 px-5 py-2 text-sm font-bold">
              <span>Emeralds {s.emeralds.filter(Boolean).length}/7</span>
              <span className="text-red-300">Red Rings {s.redRings.filter(Boolean).length}/20</span>
              <span className="text-sky-300">Chao {s.chao.filter(Boolean).length}/12</span>
              <span>Medals {Object.keys(s.trials).length}/4</span>
            </div>
          )}
          <div className="absolute bottom-4 text-xs opacity-70">Fan-made tribute. Click the screen to lock the mouse for camera control.</div>
        </div>
      )}

      {game && s && screen === "paused" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4 text-white backdrop-blur-sm">
          <div className="max-h-[92vh] w-[min(820px,96vw)] overflow-y-auto rounded-3xl border-4 border-yellow-300 bg-gradient-to-b from-blue-800 to-blue-950 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-3xl font-black italic">PAUSED</div>
              <div className="flex flex-wrap gap-1">
                {(["main", "characters", "progress", "missions", "settings", "controls"] as Tab[]).map((t) => (
                  <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3.5 py-1 text-sm font-bold capitalize ${tab === t ? "bg-yellow-300 text-blue-900" : "bg-white/10 hover:bg-white/20"}`}>{t === "main" ? "Menu" : t}</button>
                ))}
              </div>
            </div>

            {tab === "main" && (
              <div className="flex flex-col gap-3">
                <button onClick={resume} className="rounded-xl bg-blue-500 py-3 text-xl font-black italic hover:bg-blue-400">Resume</button>
                <button onClick={() => setTab("characters")} className="rounded-xl bg-pink-500/70 py-2.5 font-black italic hover:bg-pink-500">💞 Characters, Relationships & Fast Warp (12 Cast)</button>
                <button onClick={() => { game.warpTo(game.checkpoint.x, game.checkpoint.z, game.checkpointName); resume(); }} className="rounded-xl bg-white/10 py-2 font-bold hover:bg-white/20">Return to Checkpoint ({game.checkpointName})</button>
                <button onClick={() => { game.warpTo(L.start[0], L.start[2], "Emerald Plaza"); resume(); }} className="rounded-xl bg-white/10 py-2 font-bold hover:bg-white/20">Warp to Emerald Plaza</button>
                {game.challenge && <button onClick={() => { game.abortChallenge(); resume(); }} className="rounded-xl bg-red-500/60 py-2 font-bold hover:bg-red-500/80">Abort Challenge</button>}
                <button onClick={() => { setScreen("title"); }} className="rounded-xl bg-white/10 py-2 font-bold hover:bg-white/20">Title Screen</button>
                {/* RESTORE v17: перенос сейва файлом (между превью/file:// и для баг-репортов) */}
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => {
                    const txt = (game as unknown as { exportSaveNow?: () => string }).exportSaveNow?.() ?? exportSaveText() ?? "";
                    setSaveModal({ mode: "export", text: txt });
                  }} className="rounded-xl bg-emerald-500/20 py-2 font-bold hover:bg-emerald-500/30">💾 Export Save</button>
                  <button onClick={() => setSaveModal({ mode: "import", text: "" })} className="rounded-xl bg-sky-500/20 py-2 font-bold hover:bg-sky-500/30">📂 Import Save</button>
                </div>
              </div>
            )}

            {tab === "characters" && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2 rounded-xl bg-white/10 p-2.5 font-bold">
                  <span>Faction: <b className="text-yellow-300 uppercase">{s.social.faction}</b></span>
                  <span>• Master Emerald: <b className="text-emerald-300 uppercase">{s.social.masterEmerald}</b></span>
                  <span>• Companion: <b className="text-sky-300">{s.social.companion ? NPC_META[s.social.companion].name : "None"}</b></span>
                  <span>• Chili Dogs: <b className="text-orange-300">{s.social.chiliDogs} 🌭</b></span>
                  <span>• Reputation: <b className={s.social.reputation >= 0 ? "text-emerald-300" : "text-red-400"}>{s.social.reputation >= 0 ? "+" : ""}{s.social.reputation} {s.social.reputation >= 60 ? "🦸 Hero" : s.social.reputation <= -30 ? "😈 Villain" : "⚖️ Neutral"}</b></span>
                  <span>• War: <b className="uppercase text-red-300">{s.social.warState}</b></span>
                  {s.social.promises.length > 0 && <span>• Open promises: <b className="text-yellow-300">{s.social.promises.length}</b></span>}
                </div>
                <div className="rounded-xl bg-black/35 p-2.5 font-bold">
                  📖 Unique lines discovered: <b className="text-pink-300">{s.social.seen.length}</b> / {TOTAL_LINES}
                  <span className="opacity-70"> ({Math.max(0, TOTAL_LINES - s.social.seen.length)} still undiscovered)</span>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full bg-pink-400" style={{ width: `${Math.min(100, (s.social.seen.length / TOTAL_LINES) * 100)}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">
                    ⚙️ {TOTAL_ACTIONS} branching actions authored across the cast — {TOTAL_MECHANIC} of them run real world mechanics.
                  </div>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {ALL_NPCS.map((id) => {
                    const meta = NPC_META[id];
                    const r = s.social.rel[id];
                    const npcSpec = L.npcs.find((n) => n.id === id);
                    return (
                      <div key={id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                        <div>
                          <div className="text-sm font-black" style={{ color: meta.color }}>{meta.name}</div>
                          <div className="text-[11px] text-yellow-200">{getDynamicTitle(id, s.social)}</div>
                          <div className="mt-0.5 text-[11px] opacity-80">
                            Affinity: <b>{r.affinity > 0 ? `+${r.affinity}` : r.affinity}</b> • Wins: <b>{r.wins}</b> • Talks: <b>{r.talks}</b>
                            {" • "}
                            <b className={s.social.questsDone.some((q) => q.includes(id)) ? "text-emerald-300" : s.social.quest?.id.includes(id) ? "text-yellow-300" : "opacity-60"}>
                              {s.social.questsDone.some((q) => q.includes(id)) ? "Quest ✔" : s.social.quest?.id.includes(id) ? "Quest active" : "Quest ▢"}
                            </b>
                          </div>
                        </div>
                        {npcSpec && (
                          <button
                            onClick={() => {
                              // Warp to wherever they actually are right now (they roam).
                              const live = game.ents.find((e) => e.npcId === id)?.pos;
                              game.warpTo(live ? live.x + 4 : npcSpec.p[0] + 3, live ? live.z + 4 : npcSpec.p[2] + 3, meta.homeName);
                              resume();
                            }}
                            className="shrink-0 rounded-lg bg-blue-500/80 px-2.5 py-1.5 font-bold hover:bg-blue-400"
                          >
                            Warp ▶
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {s.social.worldEvents.length > 0 && (
                  <div className="rounded-xl bg-black/35 p-2.5">
                    <div className="mb-1 font-black text-yellow-300">CHRONICLES OF YOUR CHOICES</div>
                    <div className="max-h-24 space-y-0.5 overflow-y-auto text-[11px] opacity-90">
                      {s.social.worldEvents.map((ev, i) => (
                        <div key={i}>• {ev}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "progress" && (
              <div className="space-y-4 text-sm">
                <div>
                  <div className="mb-1 font-black text-yellow-300">CHAOS EMERALDS</div>
                  <div className="grid gap-1">
                    {L.emeralds.slice().sort((a, b) => a.id - b.id).map((e) => (
                      <div key={e.id} className="flex items-center gap-2 rounded bg-white/5 px-2 py-1">
                        <span className="inline-block h-3 w-3 rotate-45" style={{ background: s.emeralds[e.id] ? e.color : "#444" }} />
                        <span className="w-32 font-bold">{e.name}</span>
                        <span className="opacity-80">{s.emeralds[e.id] ? "✔ Collected" : e.hint}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="mb-1 font-black text-yellow-300">TIME TRIALS</div>
                    {L.trials.map((t) => {
                      const b = s.trials[t.id];
                      const medal = b === undefined ? "—" : b <= t.medals[0] ? "🥇" : b <= t.medals[1] ? "🥈" : "🥉";
                      return <div key={t.id} className="flex justify-between rounded bg-white/5 px-2 py-1"><span>{t.name}</span><span>{medal} {b !== undefined ? fmtTime(b) : "not cleared"}</span></div>;
                    })}
                    <div className="mb-1 mt-3 font-black text-yellow-300">BLITZ & BOSS</div>
                    {L.blitz.map((b) => <div key={b.id} className="flex justify-between rounded bg-white/5 px-2 py-1"><span>{b.name}</span><span>{s.blitz[b.id] !== undefined ? fmtTime(s.blitz[b.id]) : "not cleared"}</span></div>)}
                    <div className="flex justify-between rounded bg-white/5 px-2 py-1"><span>Egg Colossus</span><span>{s.guardian ? fmtTime(s.guardianBest) : "undefeated"}</span></div>
                  </div>
                  <div>
                    <div className="mb-1 font-black text-yellow-300">COLLECTION</div>
                    <div className="rounded bg-white/5 px-2 py-1">Red Star Rings: {s.redRings.filter(Boolean).length}/20</div>
                    <div className="rounded bg-white/5 px-2 py-1">Chao rescued: {s.chao.filter(Boolean).length}/12</div>
                    <div className="rounded bg-white/5 px-2 py-1">Glyph Stones: {s.glyphs.filter(Boolean).length}/8</div>
                    <div className="rounded bg-white/5 px-2 py-1">Towers: {s.towers.filter(Boolean).length}/4</div>
                    <div className="mb-1 mt-3 font-black text-yellow-300">STATS</div>
                    <div className="rounded bg-white/5 px-2 py-1">Play time: {fmtTime(s.stats.playTime)}</div>
                    <div className="rounded bg-white/5 px-2 py-1">All-Emeralds speedrun: {s.stats.allEmeraldsTime ? fmtTime(s.stats.allEmeraldsTime) : "—"}</div>
                    <div className="rounded bg-white/5 px-2 py-1">Rings collected: {s.stats.rings}</div>
                    <div className="rounded bg-white/5 px-2 py-1">Badniks destroyed: {s.stats.badniks}</div>
                    <div className="rounded bg-white/5 px-2 py-1">Top speed: {Math.round(s.stats.maxSpeed * 4.2)} km/h</div>
                    <div className="rounded bg-white/5 px-2 py-1">Distance: {(s.stats.distance / 1000).toFixed(2)} km</div>
                    <div className="rounded bg-white/5 px-2 py-1">Tricks: {s.stats.tricks} • Cyloops: {s.stats.cyloops} • Best chain: {s.stats.bestChain}</div>
                  </div>
                </div>
                {(() => {
                  const total = s.emeralds.filter(Boolean).length + s.redRings.filter(Boolean).length + s.chao.filter(Boolean).length + s.glyphs.filter(Boolean).length + s.towers.filter(Boolean).length + Object.keys(s.trials).length + Object.keys(s.blitz).length + (s.guardian ? 1 : 0);
                  const max = 7 + 20 + 12 + 8 + 4 + 4 + 2 + 1;
                  return <div className="text-center text-lg font-black">Zone completion: {Math.round((total / max) * 100)}%</div>;
                })()}
              </div>
            )}

            {tab === "missions" && (
              <div className="grid gap-1 text-sm md:grid-cols-2">
                {MISSIONS.map((m, i) => (
                  <div key={m.name} className={`flex items-center gap-2 rounded px-3 py-1.5 ${s.missions[i] ? "bg-emerald-500/30" : "bg-white/5"}`}>
                    <span className="text-lg">{s.missions[i] ? "✅" : "⬜"}</span>
                    <div><div className="font-bold">{m.name}</div><div className="text-xs opacity-80">{m.desc}</div></div>
                  </div>
                ))}
                <div className="col-span-full mt-2 text-center font-black">{s.missions.filter(Boolean).length}/{MISSIONS.length} missions complete</div>
              </div>
            )}

            {tab === "settings" && (
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-4">Mouse sensitivity <input type="range" min={0.2} max={3} step={0.1} value={s.settings.sens} onChange={(e) => set(() => (s.settings.sens = +e.target.value))} /></label>
                <label className="flex items-center justify-between gap-4">Music volume <input type="range" min={0} max={1} step={0.05} value={s.settings.music} onChange={(e) => set(() => (s.settings.music = +e.target.value))} /></label>
                <label className="flex items-center justify-between gap-4">SFX volume <input type="range" min={0} max={1} step={0.05} value={s.settings.sfx} onChange={(e) => set(() => (s.settings.sfx = +e.target.value))} /></label>
                <label className="flex items-center justify-between gap-4">Render scale <input type="range" min={0.5} max={1.5} step={0.1} value={s.settings.scale} onChange={(e) => set(() => (s.settings.scale = +e.target.value))} /></label>
                <label className="flex items-center justify-between gap-4">Invert camera Y <input type="checkbox" checked={s.settings.invertY} onChange={(e) => set(() => (s.settings.invertY = e.target.checked))} /></label>
                <label className="flex items-center justify-between gap-4">Shadows <input type="checkbox" checked={s.settings.shadows} onChange={(e) => set(() => (s.settings.shadows = e.target.checked))} /></label>
                <label className="flex items-center justify-between gap-4">Auto camera follow <input type="checkbox" checked={s.settings.autoCam} onChange={(e) => set(() => (s.settings.autoCam = e.target.checked))} /></label>
                <button onClick={() => { if (confirm("Erase ALL progress?")) game.resetSave(); }} className="mt-4 w-full rounded-xl bg-red-600/70 py-2 font-bold hover:bg-red-600">Reset Save Data</button>
              </div>
            )}

            {tab === "controls" && (
              <div className="grid gap-1 text-sm">
                {CONTROLS.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 rounded bg-white/5 px-3 py-1.5"><span className="font-bold text-yellow-300">{k}</span><span className="text-right">{v}</span></div>
                ))}
                <div className="mt-3 rounded bg-white/5 p-3 text-xs leading-relaxed opacity-90">
                  Tips: Run over dash panels & rails to fly across the zone. Keep your speed above ~100 km/h to run on water. Ride tower spiral rails to reveal map secrets. Homing-attack chains multiply your score. Cyloop around enemies, glyph stones or even the Egg Colossus!
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

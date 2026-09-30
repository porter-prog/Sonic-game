// CORE: in-game HUD overlay
import { useEffect, useRef, useState } from "react";
import type { Game, Hud } from "../game/game";
import { fmtTime } from "../game/utils";

const EM = ["#27e05a", "#2f7bff", "#ffe23a", "#ff3040", "#3ff0ff", "#b04cff", "#f2f6ff"];

export function HUD({ game }: { game: Game }) {
  const [h, setH] = useState<Hud>({ ...game.hud });
  const [toasts, setToasts] = useState(game.toasts.slice());
  const [bigMap, setBigMap] = useState(false);
  const [buildOpen, setBuildOpen] = useState(false);
  const [raidOpen, setRaidOpen] = useState(false);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const bigRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    game.mapCanvas = mapRef.current;
    const id = setInterval(() => {
      setH({ ...game.hud, emeralds: [...game.hud.emeralds] });
      const now = performance.now();
      game.toasts = game.toasts.filter((t) => now - t.t < (t.big ? 4500 : 3000));
      setToasts(game.toasts.slice());
      setBigMap(game.showBigMap);
    }, 80);
    return () => { clearInterval(id); game.mapCanvas = null; };
  }, [game]);

  useEffect(() => {
    game.bigMapCanvas = bigMap ? bigRef.current : null;
    if (bigMap) game.drawBigMap();
  }, [bigMap, game]);

  const kmh = Math.round(h.speed * 4.2);
  const regionAge = performance.now() - h.regionT;
  const hr = Math.floor(h.tod * 24), mn = Math.floor((h.tod * 24 * 60) % 60);

  return (
    <div className="pointer-events-none absolute inset-0 select-none font-sans text-white">
      {/* Speed lines */}
      {h.speed > 50 && (
        <div className="absolute inset-0" style={{
          opacity: Math.min(0.55, (h.speed - 50) / 60),
          background: `repeating-conic-gradient(from ${(performance.now() / 7) % 360}deg at 50% 50%, rgba(255,255,255,0.0) 0deg, rgba(255,255,255,0.0) 5deg, ${h.super ? "rgba(255,230,120,0.5)" : "rgba(220,245,255,0.45)"} 5.4deg, rgba(255,255,255,0.0) 6deg)`,
          WebkitMaskImage: "radial-gradient(circle at 50% 50%, transparent 38%, black 80%)",
          maskImage: "radial-gradient(circle at 50% 50%, transparent 38%, black 80%)",
        }} />
      )}
      {h.super && <div className="absolute inset-0 bg-yellow-300/5" />}
      {/* Top-left: rings/time/score */}
      <div className="absolute left-4 top-4 space-y-1 drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-2 text-3xl font-black italic">
          <span className={`inline-block h-7 w-7 rounded-full border-[5px] ${h.rings === 0 && Math.floor(performance.now() / 400) % 2 ? "border-red-500" : "border-yellow-400"}`} />
          <span className={h.rings === 0 ? "text-red-400" : "text-yellow-300"}>{h.rings.toString().padStart(3, "0")}</span>
        </div>
        <div className="text-lg font-black italic text-yellow-300">TIME <span className="text-white">{fmtTime(h.time)}</span></div>
        <div className="text-lg font-black italic text-yellow-300">SCORE <span className="text-white">{h.score.toLocaleString()}</span></div>
        <div className="flex gap-1 pt-1">
          {h.emeralds.map((e, i) => (
            <div key={i} className="h-4 w-3 rotate-45 border border-black/50" style={{ background: e ? EM[i] : "rgba(255,255,255,0.12)", boxShadow: e ? `0 0 8px ${EM[i]}` : undefined }} />
          ))}
        </div>
        <div className="flex gap-3 text-xs font-bold opacity-90">
          <span className="text-red-400">★ {h.redRings}/20</span>
          <span className="text-sky-300">Chao {h.chao}/12</span>
          <span className="text-teal-300">Glyph {h.glyphs}/8</span>
          <span className="text-cyan-200">Tower {h.towers}/4</span>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1 text-xs font-bold">
          {h.shield && <span className="rounded bg-sky-500/70 px-2">SHIELD</span>}
          {h.shoes > 0 && <span className="rounded bg-orange-500/70 px-2">SHOES {Math.ceil(h.shoes)}</span>}
          {h.invinc > 0 && <span className="rounded bg-white/40 px-2">INVINCIBLE {Math.ceil(h.invinc)}</span>}
          {h.super && <span className="animate-pulse rounded bg-yellow-400/80 px-2 text-black">SUPER</span>}
          {h.canSuper && <span className="animate-pulse rounded bg-yellow-400/60 px-2 text-black">[X] SUPER READY</span>}
          {h.masterEmeraldState === "sonic" && <span className="animate-pulse rounded bg-emerald-500/85 px-2 text-black">💎 MASTER EMERALD HELD</span>}
          {h.faction === "eggman" && <span className="rounded bg-red-600/85 px-2">🤝 EGGMAN EMPIRE</span>}
          {h.faction === "chaos_couple" && <span className="rounded bg-pink-600/85 px-2">🖤💙 SONADOW</span>}
          {h.specialReady && <span className="rounded bg-cyan-500/80 px-2 text-black">{h.specialReady}</span>}
        </div>
        {h.companionName && (
          <div className="text-xs font-bold text-emerald-300">🏃 Companion: {h.companionName}</div>
        )}
      </div>

      {/* Inventory & built structures */}
      <div className={`pointer-events-auto absolute bottom-6 left-6 w-64 rounded-xl p-2.5 text-[11px] backdrop-blur-sm ${game.inventoryOpen ? "border border-yellow-300 bg-slate-950/90" : "bg-black/45"}`}>
        <div className="mb-1 flex items-center justify-between font-black uppercase tracking-wider text-yellow-300">
          🎒 Inventory
          <button type="button" onClick={() => game.toggleInventory()} className="rounded bg-white/15 px-2 py-0.5 text-white hover:bg-white/30">[I] {game.inventoryOpen ? "Close" : "Open"}</button>
        </div>
        {game.inventoryOpen && <div className="mb-1 text-[10px] text-white/70">Click consumables to use. Key items are given in dialogue.</div>}
        {h.inventory.length === 0 && <div className="opacity-60">Empty — trade with characters to fill it.</div>}
        <div className="flex flex-wrap gap-1">
          {h.inventory.map((it) => (
            <button key={it.id} type="button" onClick={() => game.useItem(it.id as import("../game/inventory").ItemId)} className="rounded bg-white/10 px-1.5 py-0.5 font-bold transition hover:bg-yellow-300/30" title={`Use ${it.name} (key items are traded in dialogue)`}>
              {it.icon}{it.n > 1 ? `×${it.n}` : ""}
            </button>
          ))}
        </div>
        {h.war === "war" && <div className="mt-2 animate-pulse font-black text-red-400">🚨 WAR ACTIVE — Eggman is building!</div>}
        {h.tornado > 0 && <div className="mt-1 font-bold text-orange-300">✈️ Tornado Lv {h.tornado}</div>}
        {h.delivery && <div className="mt-1 font-bold text-amber-200">📦 Air-mail: {h.delivery}</div>}
        {h.eggmanParts > 0 && <div className="mt-1 text-white/60">⛏️ Egg vault: {h.eggmanParts} parts</div>}
      </div>

      {/* Active Quest Tracker */}
      {h.quest && !h.dialog && (
        <div className="absolute right-[310px] top-4 w-64 rounded-xl border border-yellow-300/50 bg-black/55 p-2.5 text-xs backdrop-blur-sm">
          <div className="text-[10px] font-black uppercase tracking-wider text-yellow-300">📜 Quest — <span style={{ color: h.quest.color }}>{h.quest.giver}</span></div>
          <div className="font-black">{h.quest.title}</div>
          <div className="mt-0.5 opacity-90">▸ {h.quest.obj}</div>
          <div className="mt-1 flex gap-1">
            {Array.from({ length: h.quest.total }).map((_, i) => (
              <div key={i} className={`h-1.5 flex-1 rounded ${i < h.quest!.step - 1 ? "bg-emerald-400" : i === h.quest!.step - 1 ? "bg-yellow-300" : "bg-white/20"}`} />
            ))}
          </div>
        </div>
      )}

      {/* Live World Comms / Character Gossip */}
      {h.worldComms && !h.dialog && (
        <div className="absolute left-4 top-52 w-80 rounded-xl border border-white/25 bg-black/60 p-2.5 text-xs backdrop-blur-sm">
          <div className="mb-1 text-[10px] font-black uppercase tracking-wider text-yellow-300">📡 Zone Comms Chatter</div>
          <div className="mb-1"><span className="font-black" style={{ color: h.worldComms.aColor }}>{h.worldComms.aName}:</span> "{h.worldComms.lineA}"</div>
          <div><span className="font-black" style={{ color: h.worldComms.bColor }}>{h.worldComms.bName}:</span> "{h.worldComms.lineB}"</div>
        </div>
      )}

      {/* 3D Overhead Speech Bubbles */}
      {h.bubbles.map((b) => (
        <div
          key={b.id}
          className="absolute -translate-x-1/2 -translate-y-full rounded-xl border border-white/40 bg-black/70 px-3 py-1 text-xs font-bold shadow-lg"
          style={{ left: `${b.x}%`, top: `${b.y}%`, maxWidth: 220 }}
        >
          <span className="mr-1 font-black" style={{ color: b.color }}>{b.name}:</span>
          <span>{b.text}</span>
        </div>
      ))}

      {/* Active Master Emerald assault timer */}
      {h.assault > 0 && (
        <div className="absolute left-1/2 top-44 -translate-x-1/2 rounded-xl border-2 border-emerald-300 bg-emerald-900/70 px-4 py-1 text-center text-sm font-black italic text-emerald-100 shadow-xl">
          ⚔ ASSAULT ON THE EGG BASE — ×2 damage · {Math.ceil(h.assault)}s
        </div>
      )}

      {/* Rival Boss Duel Bar */}
      {h.rivalBoss && (
        <div className="absolute left-1/2 top-4 w-[min(460px,85vw)] -translate-x-1/2 rounded-xl border-2 border-red-400 bg-black/70 px-5 py-2 text-center shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-widest text-red-300">⚔️ LIVE RIVAL DUEL — {h.rivalBoss.title}</div>
          <div className="text-xl font-black italic" style={{ color: h.rivalBoss.color }}>{h.rivalBoss.name}</div>
          <div className="mt-1 h-3 w-full overflow-hidden rounded-full border border-white/50 bg-black/60">
            <div className="h-full transition-all duration-150" style={{ width: `${(h.rivalBoss.hp / h.rivalBoss.maxHp) * 100}%`, background: h.rivalBoss.color }} />
          </div>
        </div>
      )}

      {/* Top-right: minimap */}
      <div className="absolute right-4 top-4 flex flex-col items-end gap-1">
        <canvas ref={mapRef} width={190} height={190} className="rounded-full shadow-2xl" />
        <div className="rounded bg-black/40 px-2 text-xs font-bold">{hr.toString().padStart(2, "0")}:{mn.toString().padStart(2, "0")} • {h.fps} FPS • [M] Map</div>
        {/* Quiet activity feed and two closable simulation panels live under the map. */}
        <div className="mt-1 w-72 space-y-1 text-[10px]">
          {h.feed.slice(0, 3).map((n, i) => (
            <div key={i} className="rounded bg-black/45 px-2 py-1 leading-snug" style={{ color: n.color, opacity: Math.max(0.35, 1 - n.age / 24) }}>{n.text}</div>
          ))}
        </div>
        <div className="pointer-events-auto mt-1 flex gap-1">
          <button type="button" onClick={() => setRaidOpen((v) => !v)} className={`rounded px-2 py-1 text-[11px] font-black ${h.units.length ? "bg-orange-500 text-black" : "bg-black/50 text-white"}`}>
            {raidOpen ? "×" : "⚔"} Attacks ({h.units.length})
          </button>
          <button type="button" onClick={() => setBuildOpen((v) => !v)} className="rounded bg-black/50 px-2 py-1 text-[11px] font-black text-white">
            {buildOpen ? "×" : "🏗"} Buildings ({h.structures.length})
          </button>
        </div>
        {raidOpen && (
          <div className="pointer-events-auto max-h-56 w-80 overflow-y-auto rounded-xl border border-orange-400/70 bg-slate-950/90 p-2 shadow-xl">
            <div className="mb-1 flex justify-between text-[11px] font-black text-orange-300"><span>{h.raidAlert ?? "No active attack"}</span><button onClick={() => setRaidOpen(false)}>×</button></div>
            {h.units.length === 0 && <div className="text-xs text-white/60">No Egg transports or robots currently deployed.</div>}
            {h.units.map((u, i) => (
              <div key={i} className="mb-1 flex items-center gap-2 text-[11px] font-bold">
                <span>{u.icon}</span><span className="w-24 truncate">{u.name}</span><span className="w-20 truncate text-white/60">→ {u.target}</span>
                <div className="h-2 flex-1 overflow-hidden rounded bg-white/15"><div className="h-full bg-orange-400" style={{ width: `${Math.max(0, u.hp / u.max * 100)}%` }} /></div>
              </div>
            ))}
            <div className="text-[10px] text-white/50">Destroy with Sonic's own attacks, bomb from the Tornado, or recruit defenders.</div>
          </div>
        )}
        {buildOpen && (
          <div className="pointer-events-auto max-h-72 w-80 overflow-y-auto rounded-xl border border-cyan-300/60 bg-slate-950/90 p-2 shadow-xl">
            <div className="sticky top-0 mb-1 flex justify-between bg-slate-950 text-[11px] font-black text-cyan-300"><span>ISLAND STRUCTURES</span><button onClick={() => setBuildOpen(false)}>×</button></div>
            {h.structures.length === 0 && <div className="text-xs text-white/60">Nothing has been built yet.</div>}
            {h.structures.map((s) => (
              <div key={s.id} className="mb-1 rounded bg-white/5 px-2 py-1 text-[11px]">
                <div className="flex items-center gap-1.5"><span>{s.icon}</span><b>{s.name}</b><span className="rounded bg-white/10 px-1">T{s.tier}</span><span className="ml-auto truncate text-white/55">{s.owner}</span></div>
                <div className="mt-0.5 h-1.5 overflow-hidden rounded bg-white/15"><div className="h-full" style={{ width: `${Math.max(0, s.hp / s.max * 100)}%`, background: s.hostile ? "#ff574f" : "#4de89a" }} /></div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Region banner */}
      {regionAge < 3500 && h.region && (
        <div className="absolute left-1/2 top-24 -translate-x-1/2 text-center" style={{ opacity: Math.min(1, (3500 - regionAge) / 600) }}>
          <div className="text-4xl font-black italic tracking-wide drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]">{h.region}</div>
          <div className="mx-auto mt-1 h-1 w-64 bg-gradient-to-r from-transparent via-yellow-300 to-transparent" />
        </div>
      )}

      {/* Challenge */}
      {h.challenge && (
        <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-xl border-2 border-yellow-300/80 bg-black/50 px-6 py-2 text-center">
          <div className="text-sm font-bold uppercase tracking-widest text-yellow-300">{h.challenge.name}</div>
          <div className="text-4xl font-black italic">{h.challenge.time}</div>
          <div className="text-sm font-bold">{h.challenge.info}</div>
          {h.challenge.medals && <div className="text-xs opacity-80">{h.challenge.medals}</div>}
        </div>
      )}

      {/* Toasts */}
      <div className="absolute left-1/2 top-40 flex -translate-x-1/2 flex-col items-center gap-1">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-lg bg-black/55 px-4 py-1 text-center font-black italic drop-shadow ${t.big ? "text-2xl" : "text-base"}`} style={{ color: t.color, animation: "toastIn .25s ease-out" }}>
            {t.text}
          </div>
        ))}
      </div>

      {/* Homing reticle */}
      {h.reticle && (
        <div className="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-md border-4 border-cyan-300" style={{ left: `${h.reticle.x}%`, top: `${h.reticle.y}%`, animationDuration: "1.2s", boxShadow: "0 0 12px #3fe0ff" }} />
      )}

      {/* Chain / trick */}
      {h.chain > 1 && <div className="absolute right-8 top-1/3 text-4xl font-black italic text-cyan-300 drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]">CHAIN ×{h.chain}</div>}
      {h.trick > 0 && <div className="absolute left-8 top-1/3 text-4xl font-black italic text-pink-300 drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]">TRICK ×{h.trick}</div>}

      {/* Bottom-right: speed + boost */}
      {h.flying && (
        <div className="absolute bottom-36 right-6 rounded-xl border border-orange-300 bg-slate-950/75 px-4 py-3 text-right shadow-xl">
          <div className="text-xl font-black italic text-orange-300">THE TORNADO · LV {h.tornado}</div>
          <div className="text-sm font-bold">AIRSPEED {Math.round(h.flightSpeed * 4.2)} km/h · ALTITUDE {Math.round(h.flightHeight)} m</div>
          <div className="mt-1 text-xs text-sky-200">W/S throttle · A/D steer · SPACE climb · C descend · {h.tornado >= 3 ? "G homing missile · " : h.tornado >= 2 ? "G bomb · " : ""}E auto-land / cancel</div>
        </div>
      )}
      <div className="absolute bottom-6 right-6 w-72 text-right">
        <div className="text-5xl font-black italic drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]">
          {kmh}<span className="ml-1 text-lg">km/h</span>
        </div>
        <div className="mt-1 h-4 w-full skew-x-[-20deg] overflow-hidden rounded border-2 border-white/70 bg-black/50">
          <div className="h-full transition-[width] duration-100" style={{ width: `${h.super ? 100 : h.boost}%`, background: h.super ? "linear-gradient(90deg,#ffd23a,#fff5a0)" : h.boosting ? "linear-gradient(90deg,#3fe0ff,#ffffff)" : "linear-gradient(90deg,#1d6bff,#3fe0ff)" }} />
        </div>
        <div className="mt-1 text-xs font-bold opacity-80">BOOST [SHIFT]</div>
      </div>

      {/* First-time tutorial: shorter, sits ABOVE the inventory panel and hides while it is open */}
      {game.save.stats.playTime < 35 && !h.dialog && !game.inventoryOpen && (
        <div className="absolute bottom-32 left-6 w-72 rounded-xl bg-black/45 p-3 text-xs leading-relaxed" style={{ opacity: Math.min(1, (35 - game.save.stats.playTime) / 5) }}>
          <div className="mb-1 font-black text-yellow-300">WELCOME TO EMERALD PLAINS!</div>
          <div><b>WASD</b> run • <b>Mouse</b> camera (click to lock)</div>
          <div><b>Space</b> jump, again for double jump / <b>homing</b></div>
          <div><b>Shift</b> boost • <b>C</b> spin dash / stomp</div>
          <div><b>E</b> talk → pick 🌟 Super actions to BUILD or 🎁 to trade items</div>
          <div><b>C</b> (stomp) on a building to smash it • <b>M</b> map • <b>Esc</b> pause</div>
        </div>
      )}

      {/* Prompt */}
      {h.prompt && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-5 py-2 text-lg font-bold">{h.prompt}</div>
      )}

      {/* Interactive Branching Dialog & Action Hub */}
      {h.dialog && (
        <div className="pointer-events-auto absolute bottom-5 left-1/2 w-[min(780px,94vw)] -translate-x-1/2 rounded-2xl border-4 border-yellow-300 bg-slate-950/90 p-4 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
            <div>
              <span className="text-2xl font-black italic" style={{ color: h.dialog.color }}>{h.dialog.name}</span>
              <span className="ml-2 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-yellow-200">{h.dialog.title}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {h.dialog.mood && <span className="rounded bg-white/10 px-2 py-0.5">{h.dialog.mood}</span>}
              {(h.dialog.debt ?? 0) > 0 && <span className="rounded bg-amber-500/30 px-2 py-0.5 text-amber-200">📝 you owe {h.dialog.debt}</span>}
              <span>Affinity: <b className={h.dialog.affinity >= 0 ? "text-emerald-300" : "text-red-400"}>{h.dialog.affinity > 0 ? `+${h.dialog.affinity}` : h.dialog.affinity}</b></span>
              <div className="h-2.5 w-24 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.min(100, Math.max(0, (h.dialog.affinity + 100) / 2))}%`,
                    background: h.dialog.affinity >= 40 ? "#3eff9a" : h.dialog.affinity >= 0 ? "#ffd23a" : "#ff4050",
                  }}
                />
              </div>
            </div>
          </div>

          {h.dialog.tabs && (
            <div className="mt-2 flex flex-wrap gap-1 border-b border-white/10 pb-2">
              {h.dialog.tabs.map((tab) => (
                <button key={tab.id} type="button" onClick={() => game.setDialogTab(tab.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${h.dialog!.tab === tab.id ? "bg-white/20 ring-1 ring-white/50" : "bg-black/30 hover:bg-white/10"}`}
                  style={{ color: tab.color }}>
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Breadcrumb of where you are in the conversation */}
          {h.dialog.path && h.dialog.path.length > 0 && (
            <div className="mt-1.5 text-[11px] font-bold text-white/60">
              <span className="text-white/40">Topic:</span> {h.dialog.path.map((p, i) => <span key={i}>{i > 0 && " ▸ "}{p.replace(/…$/, "")}</span>)}
            </div>
          )}

          {h.dialog.sonicReply && (
            <div className="mt-2 rounded-lg bg-blue-600/25 px-3 py-1 text-xs font-bold text-sky-200">
              <span className="text-sky-400">Sonic:</span> "{h.dialog.sonicReply}"
            </div>
          )}

          <div className="mt-2 rounded-xl bg-white/5 px-3.5 py-2.5 text-base font-bold leading-snug text-white">
            "{h.dialog.speakerLine}"
          </div>

          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {h.dialog.choices.map((ch) => (
              <button
                key={ch.key + ch.act}
                onClick={() => game.selectDialogChoice(ch.act)}
                title={ch.locked ? `Unavailable: ${ch.locked}` : ch.tag}
                className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-1.5 text-left text-xs font-bold leading-snug transition ${
                  ch.locked
                    ? "border-white/10 bg-white/5 opacity-60 hover:opacity-80"
                    : "border-white/15 bg-white/10 hover:border-yellow-300 hover:bg-white/20"
                }`}
                style={{ borderLeftWidth: 4, borderLeftColor: ch.color ?? "#fff" }}
              >
                <span className="whitespace-normal break-words" style={{ color: ch.color ?? "#fff" }}>
                  <span className="mr-1.5 inline-block rounded bg-black/50 px-1.5 py-0.5 text-[11px] text-yellow-300">[{ch.key}]</span>
                  {ch.label}
                  {ch.locked && <span className="ml-1 block text-[10px] font-normal italic text-white/50">— {ch.locked}</span>}
                </span>
                {ch.tag && <span className="mt-0.5 shrink-0 rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-white/80">{ch.tag}</span>}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-bold">
            <span style={{ color: "#ffd23a" }}>■ Quest</span>
            <span style={{ color: "#ff9a3a" }}>■ Super action</span>
            <span style={{ color: "#7dffb0" }}>■ Receive</span>
            <span style={{ color: "#ffb347" }}>■ Give / pay</span>
            <span style={{ color: "#ff9ad0" }}>■ Story</span>
            <span style={{ color: "#ff5c5c" }}>■ Fight</span>
            <span style={{ color: "#fff27a" }}>■ Gag</span>
            <span style={{ color: "#c8a0ff" }}>■ More choices</span>
            <span style={{ color: "#bfe6ff" }}>■ Talk</span>
            <span style={{ color: "#8a8f9c" }}>■ 🔒 Locked (missing item/rings)</span>
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] font-bold opacity-70">
            <span>📖 Unique lines: {h.dialog.seen}/{h.dialog.total} ({Math.max(0, h.dialog.total - h.dialog.seen)} left) • ✦ = new</span>
            <span>Page {h.dialog.page}/{h.dialog.pages} • [1–8] pick • [0] back • [E] Close</span>
          </div>
        </div>
      )}

      {/* Big map */}
      {bigMap && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="rounded-2xl border-4 border-white/80 bg-sky-900 p-3 shadow-2xl">
            <div className="mb-2 flex justify-between text-sm font-bold">
              <span>EMERALD PLAINS ZONE — MAP</span>
              <span>[M] Close</span>
            </div>
            <canvas ref={bigRef} width={560} height={560} className="rounded-lg" />
            <div className="mt-2 flex flex-wrap gap-3 text-xs">
              <span>◆ Emerald</span><span className="text-red-400">● Red Ring</span><span className="text-sky-300">● Chao</span><span className="text-teal-300">◆ Glyph</span><span className="text-yellow-300">■ Time Trial</span><span className="text-red-400">■ Blitz</span><span className="text-cyan-200">▲ Tower</span><span className="text-orange-400">▲ Colossus</span>
            </div>
            <div className="mt-1 text-xs opacity-70">Activate Towers to reveal collectibles in each quadrant.</div>
          </div>
        </div>
      )}
    </div>
  );
}

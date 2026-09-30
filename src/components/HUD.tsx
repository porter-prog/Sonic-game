// CORE: in-game HUD overlay
import { useEffect, useRef, useState } from "react";
import type { Game, Hud } from "../game/game";
import { fmtTime } from "../game/utils";

const EM = ["#27e05a", "#2f7bff", "#ffe23a", "#ff3040", "#3ff0ff", "#b04cff", "#f2f6ff"];

export function HUD({ game }: { game: Game }) {
  const [h, setH] = useState<Hud>({ ...game.hud });
  const [toasts, setToasts] = useState(game.toasts.slice());
  const [bigMap, setBigMap] = useState(false);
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
        <div className="flex gap-2 pt-1 text-xs font-bold">
          {h.shield && <span className="rounded bg-sky-500/70 px-2">SHIELD</span>}
          {h.shoes > 0 && <span className="rounded bg-orange-500/70 px-2">SHOES {Math.ceil(h.shoes)}</span>}
          {h.invinc > 0 && <span className="rounded bg-white/40 px-2">INVINCIBLE {Math.ceil(h.invinc)}</span>}
          {h.super && <span className="animate-pulse rounded bg-yellow-400/80 px-2 text-black">SUPER</span>}
          {h.canSuper && <span className="animate-pulse rounded bg-yellow-400/60 px-2 text-black">[X] SUPER READY</span>}
        </div>
      </div>

      {/* Top-right: minimap */}
      <div className="absolute right-4 top-4 flex flex-col items-end gap-1">
        <canvas ref={mapRef} width={190} height={190} className="rounded-full shadow-2xl" />
        <div className="rounded bg-black/40 px-2 text-xs font-bold">{hr.toString().padStart(2, "0")}:{mn.toString().padStart(2, "0")} • {h.fps} FPS • [M] Map</div>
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
      <div className="absolute bottom-6 right-6 w-72 text-right">
        <div className="text-5xl font-black italic drop-shadow-[0_3px_0_rgba(0,0,0,0.8)]">
          {kmh}<span className="ml-1 text-lg">km/h</span>
        </div>
        <div className="mt-1 h-4 w-full skew-x-[-20deg] overflow-hidden rounded border-2 border-white/70 bg-black/50">
          <div className="h-full transition-[width] duration-100" style={{ width: `${h.super ? 100 : h.boost}%`, background: h.super ? "linear-gradient(90deg,#ffd23a,#fff5a0)" : h.boosting ? "linear-gradient(90deg,#3fe0ff,#ffffff)" : "linear-gradient(90deg,#1d6bff,#3fe0ff)" }} />
        </div>
        <div className="mt-1 text-xs font-bold opacity-80">BOOST [SHIFT]</div>
      </div>

      {/* First-time tutorial */}
      {game.save.stats.playTime < 75 && !h.dialog && (
        <div className="absolute bottom-6 left-6 w-72 rounded-xl bg-black/45 p-3 text-xs leading-relaxed" style={{ opacity: Math.min(1, (75 - game.save.stats.playTime) / 5) }}>
          <div className="mb-1 font-black text-yellow-300">WELCOME TO EMERALD PLAINS!</div>
          <div><b>WASD</b> run • <b>Mouse</b> camera (click to lock)</div>
          <div><b>Space</b> jump, again for double jump / <b>homing</b></div>
          <div><b>Shift</b> boost • <b>C</b> spin dash / stomp</div>
          <div><b>F</b> hold to Cyloop • <b>E</b> talk to Tails nearby</div>
          <div><b>M</b> map • <b>Esc</b> pause (missions, progress)</div>
        </div>
      )}

      {/* Prompt */}
      {h.prompt && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-5 py-2 text-lg font-bold">{h.prompt}</div>
      )}

      {/* Dialog */}
      {h.dialog && (
        <div className="absolute bottom-8 left-1/2 w-[min(720px,90vw)] -translate-x-1/2 rounded-2xl border-4 border-yellow-300 bg-blue-900/85 p-4 shadow-2xl">
          <div className="mb-1 text-xl font-black italic text-yellow-300">{h.dialog.name}</div>
          <div className="text-lg leading-snug">{h.dialog.text}</div>
          <div className="mt-2 text-right text-sm font-bold opacity-80">[E] {h.dialog.more ? "Next ▶" : "Close"}</div>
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

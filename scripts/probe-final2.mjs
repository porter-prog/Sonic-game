import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec, env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--window-size=1280,720"],
  defaultViewport: { width: 1280, height: 720 }, headless: "shell",
});
const page = await browser.newPage();
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
for (let i = 0; i < 8; i++) { await page.evaluate(() => 0); await new Promise(r => setTimeout(r, 120)); }
const out = await page.evaluate(() => {
  const g = window.__qa.game;
  for (let i = 0; i < 3; i++) g.update(1/60);
  const w = g.loopWalls[0];
  // вход вдоль трека: tan ⊥ n → tan = (-nz, nx) или (nz,-nx); pts[0] — точка входа
  const path = null;
  // возьмём точку входа из paths через приватный доступ невозможно — бежим вдоль плоскости через центр
  const tx = -w.nz, tz = w.nx;
  const sx = w.cx + tx * (w.r + 8), sz = w.cz + tz * (w.r + 8);
  const yaw = Math.atan2(tx, tz); // fwd = (-tx,-tz) — обратное направление
  g.blockLoopPlanes = () => {}; // МАНКИ-ПАТЧ: изоляция моей стены
  window.__qa.tp(sx, sz, yaw, 0.3, 10);
  g.input.keys.add("KeyW"); g.input.held.boost = true;
  let entered = false;
  for (let i = 0; i < 300; i++) { g.update(1/60); if (g.state === "loop") { entered = true; break; } }
  g.input.keys.delete("KeyW"); g.input.held.boost = false;
  return { entered, state: g.state, sp: Math.hypot(g.vel.x, g.vel.z).toFixed(0) };
});
console.log("LOOP ENTRY:", JSON.stringify(out));
// скрин столбика с промптом
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = []; g.save.social.bankEmeralds = [2, 4];
  g.shrineEms[2].visible = true; g.shrineEms[4].visible = true;
  const gp = g.shrineEms[2].position;
  window.__qa.tp(gp.x, gp.z + 1.2, Math.PI, 0.4, 7);
  for (let i = 0; i < 12; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 600));
await page.screenshot({ path: "shots/19-pillar-take.png" });
await browser.close(); console.log("DONE");

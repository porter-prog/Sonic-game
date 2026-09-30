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
  const soc = g.save.social;
  const res = {};
  // === ПЬЕДЕСТАЛ ===
  soc.carriedEmeralds = [0, 1]; soc.bankEmeralds = [];
  window.__qa.tp(0, -40, Math.PI, 0.3, 10);
  for (let i = 0; i < 10; i++) g.update(1/60);
  g.interact(); // сдача всех
  res.afterDeposit = { c: [...soc.carriedEmeralds], b: [...soc.bankEmeralds] };
  // к столбику камня 1:
  const gem1 = g.shrineEms[1].position;
  window.__qa.tp(gem1.x, gem1.z + 0.5, Math.PI, 0.3, 8);
  for (let i = 0; i < 10; i++) g.update(1/60);
  res.prompt = g.hud.prompt;
  g.interact(); // забор именно #1
  res.afterTake1 = { c: [...soc.carriedEmeralds], b: [...soc.bankEmeralds] };
  // === ПЕТЛЯ: поперечный проход ===
  // восточная петля (300,0): определим нормаль из loopWalls
  g.blockLoopPlanes?.() ?? null; // инициализация ленивая внутри update всё равно
  for (let i = 0; i < 3; i++) g.update(1/60);
  const w = g.loopWalls?.[0];
  res.wall = w ? { cx: w.cx.toFixed(0), cz: w.cz.toFixed(0), nx: w.nx.toFixed(2), nz: w.nz.toFixed(2), r: w.r.toFixed(1) } : null;
  if (w) {
    // ставим сбоку и бежим ПОПЕРЁК (вдоль нормали)
    const sx = w.cx + w.nx * 6, sz = w.cz + w.nz * 6;
    const yaw = Math.atan2(w.nx, w.nz); // fwd = (-sin,-cos) → бежит против нормали (внутрь)
    window.__qa.tp(sx, sz, yaw, 0.3, 10);
    g.input.keys.add("KeyW");
    for (let i = 0; i < 240; i++) g.update(1/60);
    g.input.keys.delete("KeyW");
    const dn = (g.p.x - w.cx) * w.nx + (g.p.z - w.cz) * w.nz;
    res.crossBlocked = { dn: dn.toFixed(2), blocked: dn > 1.5 }; // остался на своей стороне (>~2.1 c радиусом)
    // === вход по треку по-прежнему работает ===
    // встанем на входе pts[0] и разгонимся вдоль tan[0]
    res.entry = null;
  }
  return res;
});
console.log(JSON.stringify(out, null, 1));
await browser.close(); console.log("DONE");

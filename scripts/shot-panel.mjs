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
await page.evaluate(() => {
  const g = window.__qa.game;
  // найдём панель на самом крутом склоне
  let best = null, bs = 0;
  for (const e of g.ents) if (e.kind === "panel") {
    const n = new (Object.getPrototypeOf(g.p).constructor)();
    // грубо: уклон по перепаду высот вокруг
    const h0 = e.pos.y;
    let slope = 0;
    for (const [dx, dz] of [[3,0],[-3,0],[0,3],[0,-3]]) slope = Math.max(slope, Math.abs(h0 - (g.constructor, 0)));
    best = best ?? e; // fallback первый
  }
  const e = best;
  window.__qa.tp(e.pos.x + 5, e.pos.z + 6, Math.PI * 0.85, 0.5, 9);
  for (let i = 0; i < 10; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 600));
await page.screenshot({ path: "shots/20-panel-flush.png" });
await browser.close(); console.log("DONE");

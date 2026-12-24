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
// 1) печать под жёлтым (id 2)
await page.evaluate(() => {
  const g = window.__qa.game;
  const e = g.ents.find(x => x.kind === "emerald" && x.id === 2);
  window.__qa.tp(e.pos.x + 3, e.pos.z + 9, 0.3, 0.45, 11);
  for (let i = 0; i < 20; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: "shots/24-seal-ring.png" });
// 2) полевая клетка рядом
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.cagedEmeralds.push({ em: 4, x: g.p.x - 6, z: g.p.z - 6 });
  for (let i = 0; i < 20; i++) g.update(1/60);
  window.__qa.tp(g.p.x - 2, g.p.z + 2, 0.8, 0.4, 10);
  for (let i = 0; i < 10; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: "shots/25-field-cage.png" });
await browser.close(); console.log("DONE");

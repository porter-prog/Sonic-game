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
// 1) мастерская T2 + кабели к алтарю
await page.evaluate(() => {
  const g = window.__qa.game;
  window.__qa.tp(30, -20); window.__qa.build("workshop", "tails");
  const ws = g.save.social.structures.find(s => s.kind === "workshop");
  ws.tier = 2;
  for (let i = 0; i < 100; i++) g.update(1/60); // updateShrineCable сработает
  window.__qa.tp(ws.x - 6, ws.z - 24, Math.PI * 0.9, 0.5, 16);
  for (let i = 0; i < 10; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: "shots/26-shrine-cable.png" });
// 2) Эггман с клеткой под собой
await page.evaluate(() => {
  const g = window.__qa.game;
  const egg = g.ents.find(e => e.npcId === "eggman");
  g.save.social.inTransitEmerald = 3; g.save.social.courierUnitId = null; g.save.social.eggmanCarrying = true;
  window.__qa.tp(egg.pos.x + 6, egg.pos.z + 8, Math.PI * 0.8, 0.15, 11);
  for (let i = 0; i < 30; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: "shots/27-eggman-cage-carry.png" });
// 3) бабл над запечатанным жёлтым
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.inTransitEmerald = null; g.save.social.eggmanCarrying = false;
  const e2 = g.ents.find(x => x.kind === "emerald" && x.id === 2);
  window.__qa.tp(e2.pos.x + 2, e2.pos.z + 12, 0.15, 0.35, 12);
  for (let i = 0; i < 20; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 700));
await page.screenshot({ path: "shots/28-sealed-bubble.png" });
await browser.close(); console.log("DONE");

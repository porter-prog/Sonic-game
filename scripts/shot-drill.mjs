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
  // строим базу + шахту рядом (cluster-тактика): база сначала
  window.__qa.tp(200, 200);
  window.__qa.build("base", "eggman");
  const base = g.structs.find(s => s.s.kind === "base");
  window.__qa.build("mine", "eggman");
  const mine = g.structs.find(s => s.s.kind === "mine");
  // камера на бур
  window.__qa.tp(mine.s.x + 4, mine.s.z + 16, 0.25, 0.35, 14);
  for (let i = 0; i < 40; i++) g.update(1/60);
  // якорь тактики: куда бы Эггман поставил следующий завод?
  const a = g.eggmanAnchor("factory");
  const distToBase = Math.hypot(a.x - base.s.x, a.z - base.s.z).toFixed(0);
  return { tactic: g.save.social.eggmanTactic, anchorDistToBase: distToBase, minePos: [mine.s.x, mine.s.z], basePos: [base.s.x, base.s.z] };
});
console.log(JSON.stringify(out));
await new Promise(r => setTimeout(r, 500));
await page.screenshot({ path: "shots/23-egg-drill.png" });
await browser.close(); console.log("DONE");

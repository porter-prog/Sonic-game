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
  const t = g.ents.find(e => e.npcId === "tails");
  window.__qa.tp(t.pos.x + 2, t.pos.z + 2, 0, 0.35, 9);
  g.interact();
  // открываем Hang out: найдём его индекс в текущем уровне
  for (let i = 0; i < 30; i++) g.update(1/60);
});
await new Promise(r => setTimeout(r, 500));
// Страница 1: слот [7] = Hang out
await page.keyboard.press("Digit7");
await new Promise(r => setTimeout(r, 600));
await page.screenshot({ path: "shots/18-hangout-compressed.png" });
await browser.close(); console.log("DONE");

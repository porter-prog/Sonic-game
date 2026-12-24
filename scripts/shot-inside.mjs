import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec,
  env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--window-size=1280,720"],
  defaultViewport: { width: 1280, height: 720 }, headless: "shell",
});
const page = await browser.newPage();
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 5000));
await page.evaluate(() => { window.__qa.tp(60, 40); window.__qa.build("workshop", "tails"); });
await new Promise(r => setTimeout(r, 1200));
const ws = await page.evaluate(() => window.__qa.structs().find(s => s.kind === "workshop"));
await page.evaluate((w) => {
  const g = window.__qa.game;
  const st = g.structs.find(s => s.s.kind === "workshop");
  g.homeVisit = st.s.id;
  window.__qa.tp(w.x + 1, w.z + 2, 0.6, 0.5);
}, ws);
await new Promise(r => setTimeout(r, 2500));
await page.screenshot({ path: "shots/07-hangar-inside.png" });
await browser.close(); console.log("DONE");

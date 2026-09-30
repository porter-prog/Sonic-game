import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec,
  env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--window-size=1280,720"],
  defaultViewport: { width: 1280, height: 720 },
  headless: "shell",
});
const page = await browser.newPage();
page.on("console", m => { if (m.type() === "error") console.log("ERR:", m.text().slice(0,150)); });
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 5000));

const qa = async (fn, ...args) => page.evaluate((f, a) => {
  const q = window.__qa; return eval(f)(q, ...a);
}, fn.toString(), args);

// --- 1) Бустер: стрелка должна указывать В сторону ускорения (+z для панели на (0,130)) ---
await page.evaluate(() => window.__qa.tp(0, 121, Math.PI, 0.55, 11));
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: "shots/04-booster-arrow.png" });

// --- 2) Ангар: строим и снимаем фасад ---
await page.evaluate(() => { window.__qa.tp(60, 40); window.__qa.build("workshop", "tails"); });
await new Promise(r => setTimeout(r, 1500));
const ws = await page.evaluate(() => window.__qa.structs().find(s => s.kind === "workshop"));
console.log("workshop at:", JSON.stringify(ws));
if (ws) {
  // фасад издалека (двери закрыты — Соник дальше 11у от ворот)
  await page.evaluate((w) => window.__qa.tp(w.x, w.z + 26, 0, 0.35, 13), ws);
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: "shots/05-hangar-front.png" });
  // подходим — ворота должны подняться
  await page.evaluate((w) => window.__qa.tp(w.x, w.z + 10.5, 0, 0.3, 10), ws);
  await new Promise(r => setTimeout(r, 1800));
  await page.screenshot({ path: "shots/06-hangar-door-open.png" });
  // внутрь + режим "в гостях" → крыша-призрак
  await page.evaluate((w) => {
    const g = window.__qa.game;
    const st = g.structs.find(s => s.s.kind === "workshop");
    g.homeVisit = st.s.id;
    window.__qa.tp(w.x, w.z + 1, 0, 0.55, 12);
  }, ws);
  await new Promise(r => setTimeout(r, 1800));
  await page.screenshot({ path: "shots/07-hangar-inside.png" });
  // сбоку-сзади: проверка отсутствия дыр
  await page.evaluate((w) => { window.__qa.game.homeVisit = null; window.__qa.tp(w.x + 24, w.z - 14, Math.PI * 0.75, 0.4, 13); }, ws);
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: "shots/08-hangar-back-side.png" });
}
await browser.close();
console.log("DONE");

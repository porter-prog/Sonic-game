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
  const proto = Object.getOwnPropertyNames(Object.getPrototypeOf(g));
  const hasUpdate = proto.includes("update");
  window.__qa.tp(60, 40); window.__qa.build("workshop", "tails");
  const ws = g.structs.find(s => s.s.kind === "workshop");
  window.__qa.tp(ws.s.x, ws.s.z + 12.5, 0, 0.3, 10);
  const startZ = g.p.z, hp0 = ws.s.hp;
  g.input.keys.add("KeyW");
  const track = [];
  for (let i = 0; i < 360; i++) {           // 6 секунд симуляции
    g.update(1 / 60);
    if (i % 60 === 0) track.push([g.p.z.toFixed(1), g.p.y.toFixed(2)]);
  }
  g.input.keys.delete("KeyW");
  for (let i = 0; i < 30; i++) g.update(1 / 60);
  return { hasUpdate, startZ, hp0, hp: ws.s.hp, pz: +g.p.z.toFixed(2), py: +g.p.y.toFixed(2), wz: ws.s.z, sy: ws.s.y, ball: g.ball, track };
});
console.log(JSON.stringify(out));
console.log("ВЕРДИКТ: вошёл внутрь =", out.pz < out.wz + 8.2, "| на полу (py≈", (out.sy + 0.9).toFixed(1), ") =", Math.abs(out.py - (out.sy + 0.9)) < 0.5, "| мастерская цела =", out.hp === out.hp0);
await page.screenshot({ path: "shots/16-walkin-test.png" });
await browser.close(); console.log("DONE");

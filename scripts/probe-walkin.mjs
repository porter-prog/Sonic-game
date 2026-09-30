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
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 4000));
const before = await page.evaluate(() => {
  const g = window.__qa.game;
  window.__qa.tp(60, 40); window.__qa.build("workshop", "tails");
  const ws = g.structs.find(s => s.s.kind === "workshop");
  // ставим Соника перед воротами (z + d/2 + 4) лицом к ангару (yaw 0 → камера смотрит -z, W идёт -z)
  window.__qa.tp(ws.s.x, ws.s.z + 12.5, 0, 0.3, 10);
  return { wx: ws.s.x, wz: ws.s.z, hp: ws.s.hp, pz: g.p.z, py: g.p.y };
});
// идём вперёд 2.5 сек БЕЗ прыжков
await page.keyboard.down("KeyW");
await new Promise(r => setTimeout(r, 2500));
await page.keyboard.up("KeyW");
await new Promise(r => setTimeout(r, 500));
const after = await page.evaluate(() => {
  const g = window.__qa.game;
  const ws = g.structs.find(s => s.s.kind === "workshop");
  return { hp: ws?.s.hp ?? -1, px: g.p.x, pz: g.p.z, py: g.p.y, ball: g.ball, wz: ws?.s.z };
});
console.log("BEFORE:", JSON.stringify(before));
console.log("AFTER:", JSON.stringify(after), "внутри若 pz <", before.wz + 8.5);
await page.screenshot({ path: "shots/16-walkin-test.png" });
await browser.close(); console.log("DONE");

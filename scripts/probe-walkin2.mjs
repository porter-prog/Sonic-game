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
  window.__qa.tp(ws.s.x, ws.s.z + 12.5, 0, 0.3, 10);
  g.input.keys.add("KeyW"); // инъекция удержания
  return { wz: ws.s.z, hp: ws.s.hp, pz: g.p.z, py: g.p.y, sy: ws.s.y };
});
await new Promise(r => setTimeout(r, 2500));
const after = await page.evaluate(() => {
  const g = window.__qa.game;
  g.input.keys.delete("KeyW");
  const ws = g.structs.find(s => s.s.kind === "workshop");
  return { hp: ws?.s.hp ?? -1, px: g.p.x, pz: g.p.z, py: g.p.y };
});
console.log("BEFORE:", JSON.stringify(before));
console.log("AFTER:", JSON.stringify(after), "| внутри если pz <", before.wz + 8.5, "| мастерская цела если hp=180");
await new Promise(r => setTimeout(r, 400));
await page.screenshot({ path: "shots/16-walkin-test.png" });
await browser.close(); console.log("DONE");

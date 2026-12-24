import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec, env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader"], defaultViewport: { width: 640, height: 360 }, headless: "shell",
});
const page = await browser.newPage();
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
for (let i = 0; i < 8; i++) { await page.evaluate(() => 0); await new Promise(r => setTimeout(r, 120)); }
const out = await page.evaluate(() => {
  const g = window.__qa.game;
  for (let i = 0; i < 3; i++) g.update(1/60);
  const res = {};
  for (const dir of [1, -1]) {
    // точка входа: конец пути в зависимости от направления
    const paths = g.loopWalls; // нет доступа к путям напрямую — идём через приватный paths? есть в module... воспользуемся эмпирикой:
    // встанем на 12u за соответствующим концом восточной петли (300,0), пробежим внутрь
    const w = g.loopWalls[0];
    const tx = -w.nz, tz = w.nx;
    const sx = w.cx + dir * tx * (w.r + 10), sz = w.cz + dir * tz * (w.r + 10);
    const yaw = Math.atan2(dir * tx, dir * tz); // fwd = -dir*t → бежим К петле
    window.__qa.tp(sx, sz, yaw, 0.3, 10);
    g.input.keys.add("KeyW"); g.input.held.boost = true;
    let entered = false, dirGot = 0;
    for (let i = 0; i < 300; i++) { g.update(1/60); if (g.state === "loop") { entered = true; dirGot = g.loopDir; break; } }
    for (let i = 0; i < 200 && g.state === "loop"; i++) g.update(1/60); // дойти до выхода
    g.input.keys.delete("KeyW"); g.input.held.boost = false;
    res[dir === 1 ? "fromA" : "fromB"] = { entered, dirGot, exitedState: g.state };
  }
  return res;
});
console.log(JSON.stringify(out));
await browser.close(); console.log("DONE");

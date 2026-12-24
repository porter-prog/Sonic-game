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
  const loop = window.__qa.paths.filter(p => p.kind === "loop")[1]; // южная (0,380) — вдали от рельс
  const n = loop.pts.length;
  const pEnd = loop.pts[n - 1], tEnd = loop.tan[n - 1];
  // стартуем ровно на линии выхода, в 10u ЗА концом, бежим ВНУТРЬ (против tan)
  const sx = pEnd.x + tEnd.x * 10, sz = pEnd.z + tEnd.z * 10;
  const yaw = Math.atan2(tEnd.x, tEnd.z); // fwd = (-tanx, -tanz)
  window.__qa.tp(sx, sz, yaw, 0.3, 10);
  g.input.keys.add("KeyW"); g.input.held.boost = true;
  let entered = false, minD = 99, dot = 0, spd = 0; let out2;
  for (let i = 0; i < 300; i++) {
    g.update(1/60);
    const d = Math.hypot(g.p.x - pEnd.x, g.p.z - pEnd.z);
    if (d < minD) { minD = d; const sp = Math.hypot(g.vel.x, g.vel.z) || 1; dot = (g.vel.x * tEnd.x + g.vel.z * tEnd.z) / sp; spd = sp; }
    if (g.state === "loop") { entered = true; break; } if (i % 40 === 0) (out2 ??= []).push(g.state + "@" + g.p.x.toFixed(0) + "," + g.p.z.toFixed(0));
  }
  g.input.keys.delete("KeyW"); g.input.held.boost = false;
  return { entered, loopDir: g.loopDir, minD: minD.toFixed(2), dotAtMin: dot.toFixed(2), spd: spd.toFixed(0), trace: out2 };
});
console.log(JSON.stringify(out));
await browser.close(); console.log("DONE");

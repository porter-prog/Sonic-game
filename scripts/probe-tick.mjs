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
await new Promise(r => setTimeout(r, 3000));
const t0 = await page.evaluate(() => {
  const g = window.__qa.game;
  window.__qa.tp(0, 120, 0, 0.3, 10);
  g.input.keys.add("KeyW");
  return { pt: g.playTime, z: g.p.z, vy: g.vel.z, frame: g.frame };
});
await new Promise(r => setTimeout(r, 2000));
const t1 = await page.evaluate(() => {
  const g = window.__qa.game;
  return { pt: g.playTime, z: g.p.z, vz: g.vel.z, frame: g.frame, moveY: g.input.moveY, inDir: [g.inDir?.x, g.inDir?.z], grounded: g.grounded };
});
console.log("T0:", JSON.stringify(t0));
console.log("T1:", JSON.stringify(t1), "| dt:", (t1.pt - t0.pt).toFixed(2), "frames:", t1.frame - t0.frame);
await browser.close();

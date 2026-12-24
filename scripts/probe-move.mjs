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
const b = await page.evaluate(() => { const g = window.__qa.game; window.__qa.tp(0, 120, 0, 0.3, 10); return { z: g.p.z, paused: g.paused, dlg: !!g.dialog }; });
await page.keyboard.down("KeyW");
await new Promise(r => setTimeout(r, 2500));
await page.keyboard.up("KeyW");
const a = await page.evaluate(() => { const g = window.__qa.game; return { z: g.p.z, held: g.input.held.boost, keys: [...g.input.keys ?? []].length }; });
console.log("OPEN FIELD:", JSON.stringify(b), "->", JSON.stringify(a), "delta:", (b.z - a.z).toFixed(1));
await browser.close();

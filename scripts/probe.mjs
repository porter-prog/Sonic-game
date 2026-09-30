import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec, env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader"], defaultViewport: { width: 1280, height: 720 }, headless: "shell",
});
const page = await browser.newPage();
page.on("console", m => console.log("PAGE:", m.text().slice(0,200)));
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 5000));
const out = await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = [0, 1];
  g.save.social.bankEmeralds = [2];
  window.__qa.tp(0, -38, Math.PI, 0.35, 11);
  const L = g.constructor; // no
  let err = null;
  try { g.interact(); } catch (e) { err = String(e); }
  return { dialog: !!g.dialog, buildingMenu: g.buildingMenu, err,
    prompt: g.hud.prompt, px: g.p.x, pz: g.p.z };
});
console.log(JSON.stringify(out));
await browser.close();

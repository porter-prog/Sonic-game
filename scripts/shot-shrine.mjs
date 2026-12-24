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
// 2 камня в руках + 1 в банке, телепорт к алтарю
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = [0, 1];
  g.save.social.bankEmeralds = [2];
  window.__qa.tp(0, -38, Math.PI, 0.35, 11);
});
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: "shots/10-shrine-prompt.png" });
await page.keyboard.press("KeyE");
await new Promise(r => setTimeout(r, 1500));
await page.screenshot({ path: "shots/11-shrine-menu.png" });
await browser.close(); console.log("DONE");

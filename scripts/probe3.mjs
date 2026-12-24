import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec, env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader"], defaultViewport: { width: 1280, height: 720 }, headless: "shell",
});
const page = await browser.newPage();
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 5000));
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = [0, 1];
  g.save.social.bankEmeralds = [2];
  window.__qa.tp(0, -38, Math.PI, 0.35, 11);
  g.interact();
});
await new Promise(r => setTimeout(r, 500));
await page.keyboard.press("Digit2"); // Set ALL 2 carried
await new Promise(r => setTimeout(r, 700));
const s1 = await page.evaluate(() => { const g = window.__qa.game; return { c: [...g.save.social.carriedEmeralds], b: [...g.save.social.bankEmeralds], dlg: !!g.dialog }; });
console.log("after depall:", JSON.stringify(s1));
await page.keyboard.press("Digit2"); // теперь [2] = Take ALL 3 banked
await new Promise(r => setTimeout(r, 700));
const s2 = await page.evaluate(() => { const g = window.__qa.game; return { c: [...g.save.social.carriedEmeralds], b: [...g.save.social.bankEmeralds], dlg: !!g.dialog }; });
console.log("after takeall:", JSON.stringify(s2));
await page.screenshot({ path: "shots/12-shrine-deposited.png" });
await browser.close(); console.log("DONE");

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
await page.evaluate(() => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = [0, 1];
  g.save.social.bankEmeralds = [2];
  window.__qa.tp(0, -38, Math.PI, 0.35, 11);
});
await new Promise(r => setTimeout(r, 1000));
await page.screenshot({ path: "shots/10-shrine-prompt.png" });
await page.evaluate(() => { window.__qa.game.interact(); });
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: "shots/11-shrine-menu.png" });
// нажмём "взять все": вариант 4? порядок: dep1, depall, take1(3-й), Leave — цифра 3 = take1? проверим скрином после клика по 2-му (depall)
await page.evaluate(() => {
  const g = window.__qa.game;
  const ch = g.dialog?.view?.choices?.find(c => /ALL 2 carried/.test(c.act?.[0] ?? ""));
  if (ch) g.selectDialogChoice(ch.act);
});
await new Promise(r => setTimeout(r, 1200));
await page.screenshot({ path: "shots/12-shrine-deposited.png" });
await browser.close(); console.log("DONE");

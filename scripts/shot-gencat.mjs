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
const info = await page.evaluate(() => {
  const g = window.__qa.game;
  const t = g.ents.find(e => e.npcId === "tails");
  window.__qa.tp(t.pos.x + 2, t.pos.z + 2, 0, 0.35, 9);
  g.interact();
  return { dlg: !!g.dialog };
});
await new Promise(r => setTimeout(r, 800));
// листаем на 2-ю страницу, где генерённые категории
await page.keyboard.press("Digit8");
await new Promise(r => setTimeout(r, 700));
await page.screenshot({ path: "shots/14-gencategories.png" });
console.log(JSON.stringify(info));
await browser.close(); console.log("DONE");

import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec, env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--allow-file-access-from-files"],
  defaultViewport: { width: 1280, height: 720 }, headless: "shell",
});
const page = await browser.newPage();
let errs = 0; page.on("pageerror", () => errs++);
await page.goto("file:///home/user/Sonic-game/dist/index.html", { waitUntil: "load", timeout: 60000 });
await new Promise(r => setTimeout(r, 5000));
const ok = await page.evaluate(() => ({
  start: !![...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent)),
  ls: (() => { try { localStorage.setItem("t","1"); localStorage.removeItem("t"); return true; } catch { return false; } })(),
}));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
await new Promise(r => setTimeout(r, 4000));
const game = await page.evaluate(() => !!window.__qa?.game?.p);
await page.screenshot({ path: "shots/21-file-preview.png" });
console.log(JSON.stringify({ ...ok, gameRuns: game, pageErrors: errs }));
await browser.close(); console.log("DONE");

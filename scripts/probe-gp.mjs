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
const out = await page.evaluate(() => {
  const g = window.__qa.game;
  let gpErr = null; try { navigator.getGamepads(); } catch (e) { gpErr = String(e); }
  g.input.keys.add("KeyW");
  // вручную дёрнем poll и посмотрим moveY
  let pollErr = null; try { g.input.updateFromPad ? g.input.updateFromPad() : (g.input.poll ? g.input.poll() : null); } catch (e) { pollErr = String(e); }
  const names = Object.getOwnPropertyNames(Object.getPrototypeOf(g.input));
  return { gpErr, pollErr, names, moveY: g.input.moveY, keys: [...g.input.keys], state: g.state, controlLock: g.controlLock, paused: g.paused, deadT: g.deadT };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();

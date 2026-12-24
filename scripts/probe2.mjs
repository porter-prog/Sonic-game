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
const out = await page.evaluate(async () => {
  const g = window.__qa.game;
  g.save.social.carriedEmeralds = [0, 1];
  g.save.social.bankEmeralds = [2];
  window.__qa.tp(0, -38, Math.PI, 0.35, 11);
  g.interact();
  const choices = (g.dialog?.view?.choices ?? []).map(c => JSON.stringify(c).slice(0, 90));
  // депозит всех:
  g.selectDialogChoice(["x","y","SHRINE:depall"]);
  const after1 = { carried: [...g.save.social.carriedEmeralds], bank: [...g.save.social.bankEmeralds] };
  // забрать все:
  g.selectDialogChoice(["x","y","SHRINE:takeall"]);
  const after2 = { carried: [...g.save.social.carriedEmeralds], bank: [...g.save.social.bankEmeralds] };
  return { choices, after1, after2, dlg: !!g.dialog };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();

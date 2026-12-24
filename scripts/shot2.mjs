import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const exec = await chromium.executablePath();
const browser = await puppeteer.launch({
  executablePath: exec,
  env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--window-size=1280,720"],
  defaultViewport: { width: 1280, height: 720 },
  headless: "shell",
});
const page = await browser.newPage();
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 4000));
// клик по START ADVENTURE
await page.evaluate(() => {
  const btn = [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent));
  btn?.click();
});
await new Promise(r => setTimeout(r, 6000));
await page.screenshot({ path: "shots/02-gameplay.png" });
// подвигаемся вперёд пару секунд
await page.keyboard.down("KeyW");
await new Promise(r => setTimeout(r, 2500));
await page.keyboard.up("KeyW");
await new Promise(r => setTimeout(r, 800));
await page.screenshot({ path: "shots/03-move.png" });
await browser.close();
console.log("OK");

import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";

const exec = await chromium.executablePath();
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH ?? "");
const browser = await puppeteer.launch({
  executablePath: exec,
  env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib:/tmp" },
  args: [...chromium.args, "--enable-unsafe-swiftshader", "--window-size=1280,720"],
  defaultViewport: { width: 1280, height: 720 },
  headless: "shell",
});
const page = await browser.newPage();
page.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERR:", m.text().slice(0, 200)); });
await page.goto("http://localhost:5173", { waitUntil: "networkidle2", timeout: 60000 });
await new Promise(r => setTimeout(r, 5000));
const gl = await page.evaluate(() => { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); });
console.log("WebGL:", gl);
await page.screenshot({ path: "shots/01-menu.png" });
await browser.close();
console.log("OK");

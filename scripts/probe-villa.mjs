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
await new Promise(r => setTimeout(r, 3500));
await page.evaluate(() => { [...document.querySelectorAll("button")].find(b => /START/i.test(b.textContent))?.click(); });
for (let i = 0; i < 8; i++) { await page.evaluate(() => 0); await new Promise(r => setTimeout(r, 120)); }
const out = await page.evaluate(() => {
  const g = window.__qa.game;
  const soc = g.save.social;
  const res = {};
  // Стадия 1→2: скам «вилла не там»
  soc.villaArc = { stage: 1, t: 0, houseId: -1, sinceSeq: soc.structSeq };
  window.__qa.tp(120, 120); window.__qa.build("house", "eggman");
  for (let i = 0; i < 30; i++) g.update(1/60);
  res.afterBuild = { stage: soc.villaArc.stage, houseId: soc.villaArc.houseId };
  // Стадия 3.5: соседи у виллы → взрыв
  soc.villaArc.stage = 3.5; soc.villaArc.t = 0;
  const house = soc.structures.find(x => x.id === soc.villaArc.houseId);
  const amy = g.ents.find(e => e.npcId === "amy");
  const cream = g.ents.find(e => e.npcId === "cream");
  amy.pos.set(house.x + 5, house.y + 1, house.z + 5);
  cream.pos.set(house.x - 5, house.y + 1, house.z + 5);
  window.__qa.tp(house.x + 2, house.z + 22, 0.1, 0.35, 16);
  for (let i = 0; i < 90; i++) g.update(1/60);
  res.afterBoom = {
    stage: soc.villaArc.stage,
    houseAlive: !!soc.structures.find(x => x.id === res.afterBuild.houseId),
    amyBark: amy.bark?.slice(0, 30),
  };
  return res;
});
console.log(JSON.stringify(out));
await new Promise(r => setTimeout(r, 400));
await page.screenshot({ path: "shots/29-villa-boom.png" });
await browser.close(); console.log("DONE");

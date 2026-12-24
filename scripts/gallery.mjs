// Генератор галереи скриншотов: node scripts/gallery.mjs
// Сканирует shots/*.png|jpg, подписи берёт из shots/captions.json.
import fs from "fs";
import path from "path";

const dir = "shots";
const captions = fs.existsSync(path.join(dir, "captions.json"))
  ? JSON.parse(fs.readFileSync(path.join(dir, "captions.json"), "utf8")) : {};
const files = fs.readdirSync(dir)
  .filter((f) => /\.(png|jpe?g)$/i.test(f))
  .map((f) => ({ f, mtime: fs.statSync(path.join(dir, f)).mtime }))
  .sort((a, b) => a.f.localeCompare(b.f, undefined, { numeric: true }));

const fmt = (d) => d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const cards = files.map(({ f, mtime }) => `
  <figure class="card" data-name="${f.toLowerCase()} ${(captions[f] ?? "").toLowerCase()}">
    <a href="${f}" target="_blank" title="Открыть в полном размере"><img loading="lazy" src="${f}" alt="${f}"></a>
    <figcaption>
      <div class="name">${f} <span class="time">${fmt(mtime)}</span></div>
      <div class="cap">${captions[f] ?? ""}</div>
    </figcaption>
  </figure>`).join("\n");

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sonic — скриншоты QA</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; background: #101418; color: #e8edf2; font: 14px/1.45 system-ui, sans-serif; }
  header { position: sticky; top: 0; z-index: 5; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;
           padding: 12px 18px; background: #161c22ee; backdrop-filter: blur(6px); border-bottom: 1px solid #2a3340; }
  h1 { font-size: 16px; margin: 0; } h1 b { color: #4fc3f7; }
  input { background: #0d1116; color: #e8edf2; border: 1px solid #2a3340; border-radius: 8px; padding: 7px 12px; width: 300px; }
  .count { opacity: .6; }
  main { display: grid; grid-template-columns: repeat(auto-fill, minmax(370px, 1fr)); gap: 14px; padding: 16px; }
  .card { margin: 0; background: #161c22; border: 1px solid #2a3340; border-radius: 12px; overflow: hidden; }
  .card img { display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; cursor: zoom-in; transition: transform .15s; }
  .card a:hover img { transform: scale(1.02); }
  figcaption { padding: 9px 12px 11px; }
  .name { font-weight: 700; font-family: ui-monospace, monospace; font-size: 12.5px; color: #9fd8ff; display: flex; justify-content: space-between; gap: 8px; }
  .time { color: #7d8896; font-weight: 400; }
  .cap { margin-top: 3px; color: #c3ccd6; }
  .hidden { display: none; }
</style></head><body>
<header>
  <h1>🎮 <b>Sonic QA</b> — галерея скриншотов (restore v1 → v17)</h1>
  <input id="q" placeholder="фильтр: ангар, бустер, меню…" autofocus>
  <span class="count" id="count">${files.length} шт.</span>
</header>
<main id="grid">
${cards}
</main>
<script>
  const q = document.getElementById("q"), cards = [...document.querySelectorAll(".card")];
  q.addEventListener("input", () => {
    const v = q.value.trim().toLowerCase();
    let n = 0;
    for (const c of cards) { const hit = !v || c.dataset.name.includes(v); c.classList.toggle("hidden", !hit); if (hit) n++; }
    document.getElementById("count").textContent = n + " шт.";
  });
</script>
</body></html>`;
fs.writeFileSync(path.join(dir, "index.html"), html);
console.log("Галерея обновлена:", files.length, "скриншотов");

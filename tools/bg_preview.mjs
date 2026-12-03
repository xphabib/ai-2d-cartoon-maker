// Screenshots every background scene: node tools/bg_preview.mjs [t1,t2]
import { chromium } from "playwright";
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "build/bg_preview"); fs.mkdirSync(out, { recursive: true });
async function launch() {
  try { return await chromium.launch(); } catch (e) {
    const cache = path.join(process.env.HOME, "Library/Caches/ms-playwright");
    for (const d of fs.readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse()) {
      const exe = path.join(cache, d, "chrome-headless-shell-mac-arm64", "chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe });
    }
    throw e;
  }
}
const times = (process.argv[2] || "1,2.5").split(",").map(Number);
const only = process.argv[3];
const scenes = [["castle"], ["throne"], ["forest", "day"], ["forest", "storm"], ["forest", "sunset"]].filter(([s, v]) => !only || only === (v ? s + "_" + v : s));
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.error("PAGE ERROR:", e.message));
page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
await page.goto("file://" + path.join(root, "renderer/bg_preview.html"));
for (const [s, v] of scenes) {
  const name = v ? `${s}_${v}` : s;
  const n = await page.evaluate(([s, v]) => window.setScene(s, v), [s, v]);
  const ms = await page.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 100; i++) window.frame(i / 30); return (performance.now() - t0) / 100; });
  // count elements touched: approximate by mutation observer during one frame
  const touched = await page.evaluate(() => { const set = new Set(); const mo = new MutationObserver((l) => l.forEach((m) => set.add(m.target))); mo.observe(document.getElementById("world"), { attributes: true, subtree: true }); window.frame(7.3); return new Promise((res) => setTimeout(() => { mo.disconnect(); res(set.size); }, 0)); });
  for (const t of times) {
    await page.evaluate((t) => window.frame(t), t);
    await page.screenshot({ path: path.join(out, `${name}_t${t}.png`) });
  }
  await page.evaluate((t) => window.frame(t), times[0]);
  await page.screenshot({ path: path.join(out, `${name}_zoom.png`), clip: { x: 560, y: 220, width: 800, height: 450 }, scale: "device" });
  const p2 = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  await p2.goto("file://" + path.join(root, `renderer/bg_preview.html?scene=${s}&variant=${v || ""}&t=${times[0]}`));
  await p2.screenshot({ path: path.join(out, `${name}_zoom2x.png`), clip: { x: 760, y: 300, width: 480, height: 270 } });
  await p2.close();
  console.log(`${name}: elements=${n} update=${ms.toFixed(2)}ms touched=${touched}`);
}
await browser.close();

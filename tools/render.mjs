// ---------------------------------------------------------------------------
//  Step 2 of the pipeline: render frames with headless Chromium -> ffmpeg.
//
//    node tools/render.mjs rupa                    # full video -> output/rupa.mp4
//    node tools/render.mjs rupa --preview 5,12,30  # PNG stills for checking
//    node tools/render.mjs rupa --workers 6 --from 10 --to 20
// ---------------------------------------------------------------------------
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const name = args[0] || "rupa";
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const buildDir = path.join(root, "build", name);
const tl = JSON.parse(fs.readFileSync(path.join(buildDir, "timeline.json"), "utf8"));
const fps = tl.fps;
const pageUrl = pathToFileURL(path.join(root, "renderer", "index.html")).href;

// Use Playwright's own browser if installed, otherwise any cached Chromium build.
async function launchBrowser() {
  try { return await chromium.launch(); } catch (e) {
    const cache = path.join(process.env.HOME, "Library/Caches/ms-playwright");
    const dirs = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse() : [];
    for (const d of dirs) {
      const exe = path.join(cache, d, "chrome-headless-shell-mac-arm64", "chrome-headless-shell");
      if (fs.existsSync(exe)) { console.log("using", exe); return chromium.launch({ executablePath: exe }); }
    }
    throw e;
  }
}

async function newPage(browser) {
  const page = await browser.newPage({ viewport: { width: tl.width, height: tl.height }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("PAGE ERROR:", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
  await page.goto(pageUrl);
  await page.evaluate((t) => window.setup(t), tl);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

function ffmpegWriter(out) {
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(fps), "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", out], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error("ffmpeg " + c)))));
  return { ff, done };
}

async function main() {
  const browser = await launchBrowser();
  const preview = opt("preview");
  if (preview) {
    const page = await newPage(browser);
    for (const ts of preview.split(",")) {
      const t = parseFloat(ts);
      await page.evaluate((t) => window.renderFrame(t), t);
      const out = path.join(buildDir, `preview_${ts}.png`);
      await page.screenshot({ path: out });
      console.log("wrote", out);
    }
    await browser.close(); return;
  }

  const from = parseFloat(opt("from", 0)), to = parseFloat(opt("to", tl.total));
  const workers = parseInt(opt("workers", 4));
  const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
  const per = Math.ceil((f1 - f0) / workers);
  const segDir = path.join(buildDir, "segments"); fs.mkdirSync(segDir, { recursive: true });
  let doneFrames = 0; const totalFrames = f1 - f0; const t0 = Date.now();

  const jobs = [...Array(workers).keys()].map(async (w) => {
    const a = f0 + w * per, b = Math.min(f1, a + per);
    const out = path.join(segDir, `seg_${String(w).padStart(2, "0")}.mp4`);
    if (a >= b) return null;
    const page = await newPage(browser);
    const { ff, done } = ffmpegWriter(out);
    for (let f = a; f < b; f++) {
      await page.evaluate((t) => window.renderFrame(t), f / fps);
      const buf = await page.screenshot({ type: "jpeg", quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (++doneFrames % 100 === 0) {
        const el = (Date.now() - t0) / 1000;
        console.log(`frames ${doneFrames}/${totalFrames}  ${(doneFrames / el).toFixed(1)} fps  eta ${((totalFrames - doneFrames) / (doneFrames / el)).toFixed(0)}s`);
      }
    }
    ff.stdin.end(); await done; await page.close();
    return out;
  });
  const segs = (await Promise.all(jobs)).filter(Boolean);
  await browser.close();

  const list = path.join(segDir, "list.txt");
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join("\n"));
  fs.mkdirSync(path.join(root, "output"), { recursive: true });
  const out = path.join(root, "output", `${name}.mp4`);
  await new Promise((res, rej) => {
    const p = spawn("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list,
      "-ss", String(from), "-t", String(to - from), "-i", path.join(buildDir, "mix.wav"),
      "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
    p.on("close", (c) => (c === 0 ? res() : rej(new Error("concat failed"))));
  });
  console.log(`Done: ${out}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
main().catch((e) => { console.error(e); process.exit(1); });

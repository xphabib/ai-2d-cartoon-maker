// Web studio server:  node tools/serve.mjs [port]  ->  http://localhost:8080/
//   /renderer/player.html  - viewer       /renderer/editor.html - live editor (edit beats, cast, looks; save; rebuild; render)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = parseInt(process.argv[2] || process.env.PORT || "8080");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".wav": "audio/wav",
  ".mp4": "video/mp4", ".png": "image/png", ".css": "text/css" };
const allowed = ["renderer", "build", "output"];
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((r) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => r(s ? JSON.parse(s) : {})); });
const safe = (n) => /^[\w-]+$/.test(n);

let job = { running: false, name: "", log: "" };
function runJob(label, cmd, args) {
  if (job.running) return false;
  job = { running: true, name: label, log: "" };
  const p = spawn(cmd, args, { cwd: root });
  const add = (d) => { job.log = (job.log + d).slice(-8000); };
  p.stdout.on("data", add); p.stderr.on("data", add);
  p.on("error", (e) => { add(String(e)); job.running = false; });
  p.on("close", (c) => { add(`\n[exit ${c}]`); job.running = false; });
  return true;
}

http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  try {
    if (url === "/") { res.writeHead(302, { Location: "/renderer/editor.html" }); return res.end(); }
    if (url === "/api/stories") {
      const b = path.join(root, "build"), s = path.join(root, "stories");
      const list = fs.existsSync(s) ? fs.readdirSync(s).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [];
      return json(res, 200, list.map((n) => ({ name: n, built: fs.existsSync(path.join(b, n, "timeline.json")) && fs.existsSync(path.join(b, n, "mix.wav")) })));
    }
    let m;
    if ((m = url.match(/^\/api\/story\/([\w-]+)$/))) {
      const f = path.join(root, "stories", m[1] + ".json");
      if (req.method === "GET") return fs.existsSync(f) ? json(res, 200, JSON.parse(fs.readFileSync(f, "utf8"))) : json(res, 404, {});
      if (req.method === "POST") {
        const { story, timeline } = await body(req);
        if (fs.existsSync(f)) fs.copyFileSync(f, f + ".bak");
        fs.writeFileSync(f, JSON.stringify(story, null, 2));
        if (timeline) { const d = path.join(root, "build", m[1]); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "timeline.json"), JSON.stringify(timeline)); }
        return json(res, 200, { ok: true });
      }
    }
    if ((m = url.match(/^\/api\/(rebuild|render)\/([\w-]+)$/)) && req.method === "POST") {
      const n = m[2]; if (!safe(n)) return json(res, 400, {});
      const ok = m[1] === "rebuild" ? runJob("rebuild audio", "python3", ["tools/build_audio.py", `stories/${n}.json`])
        : runJob("render mp4", "node", ["tools/render.mjs", n, "--workers", "4"]);
      return json(res, ok ? 200 : 409, { ok });
    }
    if (url === "/api/job") return json(res, 200, job);

    const file = path.join(root, url);
    if (!file.startsWith(root) || !allowed.includes(url.split("/")[1]) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
    const size = fs.statSync(file).size, type = types[path.extname(file)] || "application/octet-stream";
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const s = range[1] ? parseInt(range[1]) : 0, e = range[2] ? parseInt(range[2]) : size - 1;
      res.writeHead(206, { "Content-Type": type, "Content-Range": `bytes ${s}-${e}/${size}`, "Accept-Ranges": "bytes", "Content-Length": e - s + 1 });
      return fs.createReadStream(file, { start: s, end: e }).pipe(res);
    }
    res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  } catch (e) { json(res, 500, { error: String(e) }); }
}).listen(port, () => console.log(`Open http://localhost:${port}/`));

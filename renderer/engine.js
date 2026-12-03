// ---------------------------------------------------------------------------
//  Animation engine: renderFrame(t) is a pure function of time, so any frame
//  can be rendered in any order (parallel rendering, previews, seeking).
// ---------------------------------------------------------------------------
(function () {
const { buildCharacter, ik, mouthPath, mouthPathSide, el } = window.Characters;
const B = window.Backgrounds;

let TL, cur = { scene: null }, screen = {};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
const WALK_SPEED = 210;       // world px / second (at scale 1)

// --------------------------------------------------------------- gestures --
// FRONT: [Lx,Ly,Rx,Ry]   SIDE (faces +x): [farX,farY,nearX,nearY]
const F_REST = { female: [-14, -236, 14, -236], male: [-62, -198, 62, -198] };
const S_REST = { female: [30, -242, 22, -238], male: [12, -198, 8, -196] };
const FRONT = {
  open: [-104, -262, 104, -262], cross: [26, -300, -26, -292], stop: [null, null, 96, -440],
  point: [null, null, 168, -360], wave: [null, null, 92, -470], heart: [-12, -318, 12, -324],
  scared: [-34, -410, 34, -410], celebrate: [-100, -472, 100, -472], flute: [14, -392, 70, -388],
  talk: [null, null, 84, -282], think: [null, null, 18, -372], hips: [-70, -250, 70, -250],
};
const SIDE = {
  open: [66, -296, 80, -282], cross: [26, -306, 30, -300], stop: [null, null, 94, -430],
  point: [null, null, 166, -370], wave: [null, null, 60, -482], heart: [30, -318, 26, -322],
  scared: [36, -404, 42, -410], celebrate: [20, -495, 40, -490], flute: [100, -388, 62, -390],
  talk: [null, null, 74, -278], think: [null, null, 44, -380], hips: [-20, -250, -10, -250],
};
const MIRRORABLE = new Set(["stop", "point", "wave", "talk", "think"]);

function handTargets(c, view, gesture, t, mirror) {
  const sex = c.L.type === "male" ? "male" : "female";
  const rest = view === "back" ? (sex === "male" ? [-62, -198, 62, -198] : [-58, -226, 58, -226]) : (view === "side" ? S_REST : F_REST)[sex];
  const table = view === "side" ? SIDE : FRONT;
  if (!gesture || gesture === "rest" || !table[gesture]) return rest.slice();
  let g = table[gesture].slice();
  if (view !== "side" && mirror && MIRRORABLE.has(gesture)) g = [g[2] == null ? null : -g[2], g[3], g[0] == null ? null : -g[0], g[1]];
  if (g[0] == null) { g[0] = rest[0]; g[1] = rest[1]; }
  if (g[2] == null) { g[2] = rest[2]; g[3] = rest[3]; }
  const active = view !== "side" && mirror ? 0 : 2;
  if (gesture === "wave") g[active] += Math.sin(t * 9) * 20;
  if (gesture === "talk") { g[active] += Math.sin(t * 2.3) * 14; g[active + 1] += Math.sin(t * 3.1) * 12; }
  if (gesture === "celebrate") { g[1] += Math.sin(t * 6) * 10; g[3] += Math.sin(t * 6 + 1) * 10; }
  if (gesture === "flute") { g[1] += Math.sin(t * 8) * 1.5; g[3] += Math.sin(t * 8 + 2) * 1.5; }
  return g;
}

function solveArm(sx, sy, tx, ty, side, view) {
  const s1 = ik(sx, sy, tx, ty, 76, 74, 1), s2 = ik(sx, sy, tx, ty, 76, 74, -1);
  const score = (s) => { const r = (s[0] + 90) * Math.PI / 180;
    return view === "side" ? Math.sin(r) - 0.4 * Math.cos(r) : side * Math.cos(r) * 0.5 + Math.sin(r); };
  return score(s1) >= score(s2) ? s1 : s2;
}

// ------------------------------------------------------------------ setup --
function setup(tl) {
  TL = tl;
  document.getElementById("titleText").textContent = tl.title;
  document.getElementById("titleBig").textContent = tl.title;
  const scr = document.getElementById("screen");
  screen.storm = el("rect", { width: 1920, height: 1080, fill: "#101a35", opacity: 0 });
  screen.sunset = el("rect", { width: 1920, height: 1080, fill: "#ff8a3d", opacity: 0 });
  const r = B.rng(42);
  screen.rain = el("g", { opacity: 0 });
  const mk = () => { const g = el("g"); for (let i = 0; i < 240; i++) { const x = r() * 2100, y = r() * 1080; g.appendChild(el("line", { x1: x, y1: y, x2: x - 14, y2: y + 52, stroke: "#d6e6ff", "stroke-width": 2, opacity: 0.35 + r() * 0.35 })); } return g; };
  screen.rainA = mk(); screen.rainB = mk(); screen.rain.appendChild(screen.rainA); screen.rain.appendChild(screen.rainB);
  screen.flash = el("rect", { width: 1920, height: 1080, fill: "#fff", opacity: 0 });
  [screen.sunset, screen.storm, screen.rain, screen.flash].forEach((e) => scr.appendChild(e));
}

function beatAt(t) {
  const bs = TL.beats; let i = 0;
  while (i < bs.length - 1 && bs[i + 1].start <= t) i++;
  return i;
}

// ---------------------------------------------------- scene / walk plans --
function buildScene(id, idx) {
  const world = document.getElementById("world");
  world.innerHTML = "";
  const sc = TL.scenes[id];
  const bg = B[sc.background](sc.variant);
  world.appendChild(bg.g);
  // beats belonging to this scene run (contiguous)
  let a = idx, b = idx;
  while (a > 0 && TL.beats[a - 1].scene === id) a--;
  while (b < TL.beats.length - 1 && TL.beats[b + 1].scene === id) b++;
  const beats = TL.beats.slice(a, b + 1);
  const chars = {};
  const order = Object.entries(sc.cast || {}).sort((p, q) => p[1].y - q[1].y);
  for (const [cid, pos] of order) {
    const c = buildCharacter(cid, TL.characters[cid].look);
    c.pos = pos; c.seed = hash(cid);
    // walk plan
    c.walks = []; let x = pos.x, first = true;
    for (const bt of beats) {
      let w = bt.walk && bt.walk[cid];
      if (!w && bt.enter && bt.enter[cid] != null) w = { from: pos.x + bt.enter[cid], to: pos.x };
      if (!w) continue;
      const from = w.from != null ? w.from : x;
      if (first && w.from != null) c.baseX = from;
      const t0 = bt.start + (w.delay || 0);
      const dur = w.dur || Math.abs(w.to - from) / (WALK_SPEED * pos.scale);
      c.walks.push({ t0, t1: t0 + dur, x0: from, x1: w.to });
      x = w.to; first = false;
    }
    if (c.baseX == null) c.baseX = pos.x;
    world.appendChild(c.root);
    chars[cid] = c;
  }
  if (bg.fg) world.appendChild(bg.fg);
  cur = { scene: id, bg, chars, sc, beats };
  // view-change times (for turn-around squash)
  for (const c of Object.values(chars)) {
    // real turn-arounds: the body rotates through 3/4 views (front -> 3/4 -> side -> 3/4 back -> back)
    const starts = new Set(c.walks.map((w) => w.t0));
    const cand = new Set(beats.map((bt) => bt.start));
    c.walks.forEach((w) => { cand.add(w.t0); cand.add(w.t1); });
    c.changes = [];
    for (const tc of [...cand].sort((p, q) => p - q)) {
      const a0 = viewAngle(c, tc - 1e-3), a1 = viewAngle(c, tc + 1e-3);
      const d = ((a1 - a0 + 540) % 360) - 180;
      if (Math.abs(d) < 1) continue;
      const D = clamp(0.32 * Math.abs(d) / 90, 0.24, 0.55);
      c.changes.push({ tc, a0, d, w0: starts.has(tc) ? tc - D : tc, D });   // turn first, then walk
    }
  }
}

function posAt(c, t) {
  let x = c.baseX, walking = false, dir = 1, dist = 0;
  for (const w of c.walks) {
    if (t >= w.t1) { x = w.x1; continue; }
    if (t >= w.t0) {
      const k = (t - w.t0) / (w.t1 - w.t0);
      const kk = k < 0.08 ? k * k / 0.16 : k > 0.92 ? 1 - (1 - k) * (1 - k) / 0.16 : (k - 0.04) / 0.92;   // soft start/stop
      x = lerp(w.x0, w.x1, clamp(kk));
      walking = true; dir = Math.sign(w.x1 - w.x0) || 1; dist = Math.abs(x - w.x0);
      const remain = Math.abs(w.x1 - x), done = Math.abs(x - w.x0);
      return { x, walking, dir, dist, blend: clamp(Math.min(done, remain) / 40) };
    }
    break;
  }
  return { x, walking, dir, dist, blend: 0 };
}

function beatValue(field, cid, t) {
  // last value of beat[field][cid] within the current scene up to time t
  let v;
  for (const bt of cur.beats) { if (bt.start > t + 1e-6) break; if (bt[field] && bt[field][cid] != null) v = bt[field][cid]; }
  return v;
}

// view as a body angle: front 0, facing right +90, facing left -90, back 180
function viewAngle(c, t) {
  const p = posAt(c, t);
  if (p.walking) return p.dir > 0 ? 90 : -90;
  const v = beatValue("view", c.id, t) || "front";
  return v === "left" ? -90 : v === "right" ? 90 : v === "back" ? 180 : 0;
}
function angleAt(c, t) {
  for (const ch of c.changes) if (t >= ch.w0 && t < ch.w0 + ch.D) return ch.a0 + ch.d * ease((t - ch.w0) / ch.D);
  return viewAngle(c, t);
}
function drawFromAngle(a) {
  const n = ((a + 180) % 360 + 360) % 360 - 180, abs = Math.abs(n), sgn = n >= 0 ? 1 : -1;
  if (abs <= 28) return { view: "front", dir: 1, sx: 1, q: (n / 28) * 0.6, n };
  if (abs <= 64) return { view: "front", dir: 1, sx: 0.9, q: sgn * 0.95, n };          // 3/4 front
  if (abs <= 118) return { view: "side", dir: sgn, sx: 1, q: 0, n };
  if (abs <= 154) return { view: "back", dir: 1, sx: 0.9, q: 0, n };                  // 3/4 back
  return { view: "back", dir: 1, sx: 1, q: 0, n };
}
const STEP = 104;   // step length (local units) -> planted feet, no sliding
function footAt(uu) {
  if (uu < 0.5) { const s = uu / 0.5; return [STEP / 2 - STEP * s, 0]; }               // stance: foot fixed on ground
  const s = (uu - 0.5) / 0.5; return [-STEP / 2 + STEP * ease(s), -22 * Math.sin(Math.PI * s)];   // swing
}
function legIK(fx, fy) {
  const s1 = ik(0, -172, fx, fy, 88, 84, 1), s2 = ik(0, -172, fx, fy, 88, 84, -1);
  const kx = (s) => Math.cos((s[0] + 90) * Math.PI / 180);
  return kx(s1) >= kx(s2) ? s1 : s2;                                                   // knee bends forward
}

// ----------------------------------------------------------------- camera --
function camFor(spec, chars) {
  if (!spec || spec === "wide") return { cx: 960, cy: 540, z: 1 };
  if (spec.startsWith("zoom:")) { const [z, x, y] = spec.slice(5).split(",").map(Number); return { z, cx: x ?? 960, cy: y ?? 540 }; }
  const [kind, list] = spec.split(":");
  const ids = (list || "").split(",").filter((i) => chars[i]);
  if (!ids.length) return { cx: 960, cy: 540, z: 1 };
  const ps = ids.map((i) => ({ x: chars[i].curX, y: chars[i].pos.y, s: chars[i].pos.scale }));
  const s = Math.max(...ps.map((p) => p.s));
  const xs = ps.map((p) => p.x);
  const top = Math.min(...ps.map((p) => p.y - 525 * p.s));
  const bottom = Math.max(...ps.map((p) => p.y));
  let z, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy;
  if (kind === "face") { z = 1080 / (250 * s); cy = ps[0].y - 445 * s; }
  else if (kind === "close") { z = 1080 / (330 * s); cy = top - 15 + 540 / z; }
  else if (kind === "medium") { z = 1080 / (500 * s); cy = top - 30 + 540 / z; }
  else if (kind === "full") { z = 1080 / (720 * s); cy = (top + bottom) / 2 + 10; }
  else { const w = Math.max(...xs) - Math.min(...xs) + 420 * s; z = Math.min(1920 / w, 1080 / (580 * s)); cy = top - 40 + 540 / z; }
  return { cx, cy, z: Math.max(1, z) };
}
function clampCam(c) {
  const hw = 960 / c.z, hh = 540 / c.z;
  return { z: c.z, cx: clamp(c.cx, hw, 1920 - hw), cy: clamp(c.cy, hh, 1080 - hh) };
}

// ------------------------------------------------------------- per-frame --
function emotionOf(cid, t) { return beatValue("emotion", cid, t) || "neutral"; }

function mouthOpen(b, t) {
  if (!b.env || t < b.audioStart || t > b.audioEnd) return 0;
  const f = (t - b.audioStart) * TL.fps, i = Math.floor(f);
  const e = b.env, v = (k) => e[clamp(k, 0, e.length - 1)] || 0;
  return clamp((v(i - 1) * 0.25 + v(i) * 0.5 + v(i + 1) * 0.25) * 1.15);
}

function lookTarget(c, b, chars) {
  if (b.look && b.look[c.id]) { const l = b.look[c.id]; if (l === "camera") return null; if (chars[l]) return chars[l]; }
  if (b.speaker && b.speaker !== c.id && chars[b.speaker]) return chars[b.speaker];
  const others = Object.values(chars).filter((o) => o !== c);
  if (!others.length) return null;
  return others.reduce((a, o) => (Math.abs(o.curX - c.curX) < Math.abs(a.curX - c.curX) ? o : a));
}

function renderFrame(t) {
  const idx = beatAt(t), b = TL.beats[idx];
  const prev = idx > 0 && TL.beats[idx - 1].scene === b.scene ? TL.beats[idx - 1] : null;
  if (cur.scene !== b.scene || !cur.beats.includes(b)) buildScene(b.scene, idx);
  cur.bg.update(t);
  const chars = cur.chars;
  const speaking = b.speaker && chars[b.speaker] ? b.speaker : null;
  const open = mouthOpen(b, t);
  for (const c of Object.values(chars)) { c.P = posAt(c, t); c.curX = c.P.x; }

  for (const [cid, c] of Object.entries(chars)) {
    const L = c.L, seed = c.seed, p = c.P;
    const ang = angleAt(c, t);
    const V = drawFromAngle(ang);
    const sq = V.sx;
    for (const [k, v] of Object.entries(c.views)) v.g.setAttribute("display", k === V.view ? "inline" : "none");
    const view = c.views[V.view];
    c.root.setAttribute("transform", `translate(${p.x},${c.pos.y}) scale(${c.pos.scale})`);
    c.flip.setAttribute("transform", `scale(${V.dir * sq},1)`);

    // walk cycle (phase from distance travelled -> feet never slide)
    const wk = p.walking && V.view === "side" ? p.blend : 0;
    const u = ((p.dist / c.pos.scale) / (2 * STEP)) % 1;
    const phase = u * Math.PI * 2;
    const bob = wk * (3.5 * Math.cos(4 * Math.PI * u) + 4.5);          // + is down: lowest when both feet touch
    const sway = p.walking ? 0 : 0.6 * Math.sin(t * 0.6 + seed * 4);
    const breath = p.walking ? 1 : 1 + 0.005 * Math.sin(t * 2.1 + seed * 6);
    c.body.setAttribute("transform", `translate(0,${bob}) rotate(${sway}) scale(1,${breath})`);
    c.shadow.setAttribute("rx", 95 * (0.8 + 0.2 * sq) * (1 - 0.06 * wk * Math.abs(Math.cos(2 * Math.PI * u))));

    // ---- head turn target (front view 3/4)
    const target = lookTarget(c, b, chars);
    const turnFor = (bb) => { const tg = lookTarget(c, bb, chars); return tg ? clamp((tg.curX - p.x) / 330, -0.75, 0.75) : 0; };
    let turn = turnFor(b);
    if (prev) turn = lerp(turnFor(prev), turn, ease(clamp((t - b.start) / 0.5)));
    if (V.view !== "front") turn = 0;
    else if (V.q !== 0) turn = Math.abs(V.n) > 28 ? V.q : lerp(turn, V.q, Math.abs(V.q) / 0.6);

    // ---- arms
    const emo = emotionOf(cid, t);
    const mirror = turn < -0.05 || (Math.abs(turn) <= 0.05 && p.x > 960);
    let g1 = (b.gesture && b.gesture[cid]) || "rest";
    const g0 = prev ? ((prev.gesture && prev.gesture[cid]) || "rest") : g1;
    const w = ease(clamp((t - b.start) / 0.45));
    let T = handTargets(c, V.view, g0, t, mirror).map((v, i) => lerp(v, handTargets(c, V.view, g1, t, mirror)[i], w));
    // automatic talking hand gestures
    if (cid === speaking && g1 === "rest" && V.view !== "back" && b.audioStart != null) {
      const k = clamp((t - b.audioStart + 0.2) / 0.5) * clamp((b.audioEnd + 0.3 - t) / 0.5) * (0.55 + 0.45 * Math.sin(t * 0.9 + seed * 3));
      const TT = handTargets(c, V.view, "talk", t, mirror);
      T = T.map((v, i) => lerp(v, TT[i], k));
    }
    const idle = Math.sin(t * 1.4 + seed * 9) * 2;
    T[1] += idle; T[3] -= idle;
    const [[s0x, s0y], [s1x, s1y]] = view.shoulders;
    let a0, a1;
    if (p.walking && V.view === "side" && g1 === "rest") {
      // arms swing opposite to the legs (near arm goes back when near foot is forward)
      const cs = Math.cos(phase);
      a0 = [lerp(6, -20 * cs, wk), -12 - 12 * Math.max(0, cs) * wk];   // far arm
      a1 = [lerp(-4, 20 * cs, wk), -12 - 12 * Math.max(0, -cs) * wk];            // near arm
    } else {
      a0 = solveArm(s0x, s0y, T[0], T[1], -1, V.view);
      a1 = solveArm(s1x, s1y, T[2], T[3], 1, V.view);
    }
    const [arm0, arm1] = view.arms;
    arm0.root.setAttribute("transform", `translate(${s0x},${s0y})`); arm0.upper.setAttribute("transform", `rotate(${a0[0]})`); arm0.fore.setAttribute("transform", `rotate(${a0[1]})`);
    arm1.root.setAttribute("transform", `translate(${s1x},${s1y})`); arm1.upper.setAttribute("transform", `rotate(${a1[0]})`); arm1.fore.setAttribute("transform", `rotate(${a1[1]})`);
    const fluteW = (g1 === "flute" ? w : 0) + (g0 === "flute" ? 1 - w : 0);
    if (fluteW > 0.6 && V.view !== "back") {
      const dx = T[2] - T[0], dy = T[3] - T[1], d = Math.hypot(dx, dy) || 1;
      const sgn = V.view === "side" ? -1 : 1;
      view.flute.setAttribute("x1", T[0] - sgn * dx / d * 18); view.flute.setAttribute("y1", T[1] - sgn * dy / d * 18 + 4);
      view.flute.setAttribute("x2", T[2] + sgn * dx / d * 40); view.flute.setAttribute("y2", T[3] + sgn * dy / d * 40 + 4);
      view.flute.setAttribute("opacity", 1);
    } else view.flute.setAttribute("opacity", 0);

    // ---- legs / skirt
    if (V.view === "side") {
      const stand = [[-7, 0], [7, 0]];                         // [near, far] standing feet
      const gait = [footAt(u), footAt((u + 0.5) % 1)];
      const feetPos = gait.map((g, i) => [lerp(stand[i][0], g[0], wk), lerp(0, g[1], wk)]);
      if (view.legNear) {
        [[view.legNear, feetPos[0]], [view.legFar, feetPos[1]]].forEach(([leg, [fx, fy]]) => {
          const [q1, q2] = legIK(fx, fy - bob);               // ground sits at -bob in body space
          const swingTilt = fy < -1 ? -8 * Math.min(1, -fy / 22) : 0;
          leg.thigh.setAttribute("transform", `rotate(${q1})`);
          leg.shin.setAttribute("transform", `rotate(${q2})`);
          leg.foot.setAttribute("transform", `rotate(${-(q1 + q2) + swingTilt})`);
        });
      }
      if (view.feet) {
        view.feet[1].setAttribute("transform", `translate(${feetPos[0][0]},${feetPos[0][1] * 0.45 - bob})`);
        view.feet[0].setAttribute("transform", `translate(${feetPos[1][0]},${feetPos[1][1] * 0.45 - bob})`);
      }
      if (view.skirt) {
        // keep the hem on the ground while the body bobs, and let it swing with the steps
        const waist = L.outfit === "robe" ? -220 : -254, k = (-waist - bob) / -waist;
        view.skirt.setAttribute("transform", `translate(0,${waist}) scale(1,${k}) translate(0,${-waist}) rotate(${wk * 2.2 * Math.sin(phase * 2)} 0 ${waist})`);
      }
    } else if (view.skirt) view.skirt.setAttribute("transform", `rotate(${0.5 * Math.sin(t * 1.3 + seed * 5)} 0 -254)`);

    // ---- head
    const talking = cid === speaking ? open : 0;
    let ha = 1.6 * Math.sin(t * 0.8 + seed * 7) + talking * 2.2 * Math.sin(t * 6.5) + turn * 3;
    if (emo === "angry" && cid === speaking) ha += Math.sin(t * 11) * 1.2;
    if (emo === "scared") ha += Math.sin(t * 23) * 0.8;
    if (p.walking) ha += wk * Math.sin(phase * 2) * 0.8;
    const nod = cid === speaking ? -talking * 2.5 : 0;
    const ht = `translate(0,${nod}) rotate(${ha} 0 -372)`;
    view.head.setAttribute("transform", ht);
    if (view.hairBack) view.hairBack.setAttribute("transform", ht + ` translate(${-turn * 6},0)`);
    if (V.view === "back") continue;
    const H = view.H;

    if (V.view === "front") {
      H.feat.setAttribute("transform", `translate(${turn * 13},0)`);
      H.nose.setAttribute("transform", `translate(${turn * 7},0)`);
      H.earL.setAttribute("transform", `translate(${-turn * 7},0)`); H.earR.setAttribute("transform", `translate(${-turn * 7},0)`);
      view.hairFront.setAttribute("transform", `translate(${turn * 4},0)`);
      H.eyes.forEach((e) => { const far = e.s * turn < 0; const k = far ? 1 - 0.32 * Math.abs(turn) : 1 + 0.05 * Math.abs(turn); e.wrap.setAttribute("transform", `translate(${e.cx},0) scale(${k},1) translate(${-e.cx},0)`); });
    }
    // eyes: blink + look
    const per = 3.1 + seed * 1.9, ph = (t + seed * 11) % per;
    let k = 1; if (ph < 0.16) k = 1 - Math.sin((ph / 0.16) * Math.PI) * 0.92;
    for (const ch of c.changes) if (Math.abs(t - (ch.w0 + ch.D / 2)) < 0.07) k = Math.min(k, 0.15);   // blink while turning
    let lookX = 0, lookY = 0;
    if (V.view === "front" && target) lookX = clamp((target.curX - p.x) / 250, -1, 1) * 3;
    if (emo === "scared") lookY = -2;
    H.eyes.forEach((e) => e.g.setAttribute("transform", `translate(0,${e.cy}) scale(1,${k}) translate(0,${-e.cy})`));
    H.irises.forEach((ir) => ir.setAttribute("transform", `translate(${V.view === "side" ? 0 : lookX},${lookY})`));
    H.brows.forEach(({ el: br, cx, cy, s }) => {
      let ang = 0, dy = 0;
      if (emo === "angry") { ang = -s * 16; dy = 3; }
      else if (emo === "sad") ang = s * 14;
      else if (emo === "scared") { ang = s * 12; dy = -5; }
      else if (emo === "surprised") dy = -8;
      else if (emo === "happy") dy = -3;
      if (V.view === "side") ang = emo === "angry" ? 14 : emo === "sad" || emo === "scared" ? -12 : 0;
      br.setAttribute("transform", `translate(0,${dy}) rotate(${ang} ${cx} ${cy - 24})`);
    });
    const m = V.view === "side" ? mouthPathSide(talking, emo) : mouthPath(talking, emo);
    H.mouth.setAttribute("d", m.d);
    if (m.fill === "none") { H.mouth.setAttribute("fill", "none"); H.mouth.setAttribute("stroke", L.type === "male" ? "#7a3a30" : "#b8455a"); H.mouth.setAttribute("stroke-width", 3.2); H.mouth.setAttribute("stroke-linecap", "round"); }
    else { H.mouth.setAttribute("fill", m.fill); H.mouth.setAttribute("stroke", "none"); }
    if (m.tongue) { for (const [a, v] of Object.entries(m.tongue)) H.tongue.setAttribute(a, v); H.tongue.setAttribute("opacity", 1); }
    else H.tongue.setAttribute("opacity", 0);
  }

  // ---- camera (spec string, or [from, to] pair animated across the beat)
  const span = Math.max(0.01, b.end - b.start), kb = clamp((t - b.start) / span);
  let cam;
  if (Array.isArray(b.camera)) {
    const A = clampCam(camFor(b.camera[0], chars)), Bc = clampCam(camFor(b.camera[1], chars));
    const dur = b.cameraDur || span, k = ease(clamp((t - b.start - (b.cameraDelay || 0)) / dur));
    cam = { cx: lerp(A.cx, Bc.cx, k), cy: lerp(A.cy, Bc.cy, k), z: Math.exp(lerp(Math.log(A.z), Math.log(Bc.z), k)) };
  } else {
    cam = camFor(b.camera, chars);
    cam.z *= lerp(1, b.push || 1.035, ease(kb));
  }
  const cc = clampCam(cam);
  document.getElementById("world").setAttribute("transform", `translate(960,540) scale(${cc.z}) translate(${-cc.cx},${-cc.cy})`);

  // ---- weather overlays
  const variant = cur.sc.variant;
  const storm = variant === "storm";
  screen.storm.setAttribute("opacity", storm ? 0.2 : 0);
  screen.sunset.setAttribute("opacity", variant === "sunset" ? 0.08 : 0);
  screen.rain.setAttribute("opacity", storm ? 1 : 0);
  if (storm) { const off = (t * 1300) % 1080; screen.rainA.setAttribute("transform", `translate(${off * 0.27},${off})`); screen.rainB.setAttribute("transform", `translate(${off * 0.27 - 292},${off - 1080})`); }
  let flash = 0;
  for (const th of TL.thunders || []) { const d = t - th; if (d >= 0 && d < 0.6) flash = Math.max(flash, 0.75 * Math.max(0, 1 - d / 0.12), 0.5 * Math.max(0, 1 - Math.abs(d - 0.28) / 0.08)); }
  screen.flash.setAttribute("opacity", flash);

  // ---- subtitles
  const sub = document.getElementById("sub");
  if (b.text && b.audioStart != null && t >= b.audioStart - 0.15 && t <= b.audioEnd + 0.35) {
    if (sub.textContent !== b.text) sub.textContent = b.text;
    sub.style.display = "flex";
  } else sub.style.display = "none";

  const title = document.getElementById("title");
  if (b.title) { title.style.display = "block"; title.style.opacity = clamp((t - b.start) / 0.6) * clamp((b.end - t) / 0.5); } else title.style.display = "none";
  const ending = document.getElementById("ending");
  if (b.ending) { ending.style.display = "flex"; ending.style.opacity = clamp((t - b.start) / 0.6); } else ending.style.display = "none";
  document.getElementById("logo").style.opacity = b.title ? 0 : 1;
  const fade = Math.max(clamp(1 - t / 0.7), clamp((t - (TL.total - 1.0)) / 1.0));
  document.getElementById("fade").style.opacity = fade;
}

window.setup = setup;
window.renderFrame = renderFrame;
})();

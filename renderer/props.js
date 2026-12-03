// ---------------------------------------------------------------------------
//  Reusable background props, drawn 100% in SVG code.
//  Every builder returns { g, update?(t) }.  update(t) is a PURE function of t
//  (frames are rendered out of order), and only touches attributes.
//  Local coordinates: (0,0) = point where the prop touches the ground,
//  y negative = up.  Use o.x, o.y, o.s (scale), o.flip (-1 mirrors).
// ---------------------------------------------------------------------------
(function () {
const NS = "http://www.w3.org/2000/svg";
function el(tag, attrs = {}, children = []) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  for (const c of children) if (c) e.appendChild(c);
  return e;
}
const P = (d, fill, extra = {}) => el("path", { d, fill, ...extra });
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function mix(a, b, k) {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const c = (s) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k);
  return "#" + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
}
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const n1 = (v) => Math.round(v * 10) / 10;
const frac = (x) => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// window inside a looping period: returns 0..1 progress while inside [a,b) of the cycle, -1 otherwise
function win(t, period, phase, a, b) { const u = frac(t / period + phase); return u >= a && u < b ? (u - a) / (b - a) : -1; }
// many circles in ONE path (huge element saving)
function circ(list) {
  let d = "";
  for (const [x, y, r] of list) d += `M${n1(x - r)},${n1(y)}a${n1(r)},${n1(r)} 0 1 0 ${n1(2 * r)},0a${n1(r)},${n1(r)} 0 1 0 ${n1(-2 * r)},0`;
  return d;
}
function ells(list) {
  let d = "";
  for (const [x, y, rx, ry] of list) d += `M${n1(x - rx)},${n1(y)}a${n1(rx)},${n1(ry)} 0 1 0 ${n1(2 * rx)},0a${n1(rx)},${n1(ry)} 0 1 0 ${n1(-2 * rx)},0`;
  return d;
}
function grad(defs, id, stops, x2 = 0, y2 = 1, x1 = 0, y1 = 0) {
  const g = el("linearGradient", { id, x1, y1, x2, y2 });
  stops.forEach(([o, c, op]) => g.appendChild(el("stop", { offset: o, "stop-color": c, "stop-opacity": op == null ? 1 : op })));
  defs.appendChild(g); return `url(#${id})`;
}
function rgrad(defs, id, stops, cx = 0.5, cy = 0.5, r = 0.5) {
  const g = el("radialGradient", { id, cx, cy, r });
  stops.forEach(([o, c, op]) => g.appendChild(el("stop", { offset: o, "stop-color": c, "stop-opacity": op == null ? 1 : op })));
  defs.appendChild(g); return `url(#${id})`;
}
// outer placement group
function place(o, children = []) {
  const s = o.s || 1, f = o.flip || 1;
  return el("g", { transform: `translate(${n1(o.x || 0)},${n1(o.y || 0)}) scale(${n1(s * f * 1000) / 1000},${n1(s * 1000) / 1000})` }, children);
}
const leafShape = (x, y, l, a) => { // a small pointed leaf from (x,y) in direction a (radians), length l
  const c = cos(a), s = sin(a), w = l * 0.38;
  const tx = x + c * l, ty = y + s * l, mx = x + c * l * 0.5, my = y + s * l * 0.5;
  return `M${n1(x)},${n1(y)}Q${n1(mx - s * w)},${n1(my + c * w)} ${n1(tx)},${n1(ty)}Q${n1(mx + s * w)},${n1(my - c * w)} ${n1(x)},${n1(y)}Z`;
};

// =================================================================== SKY ==
function cloud(o) {
  const r = rng(o.seed || 1), col = o.color || "#ffffff", sh = o.shadow || "#dcebf7";
  const puffs = [], w = o.w || 170;
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const u = i / (n - 1); puffs.push([-w / 2 + u * w, -10 - sin(u * Math.PI) * (26 + r() * 18), 26 + sin(u * Math.PI) * 26 + r() * 10]); }
  const base = [[0, 4, w * 0.62, 22]];
  const inner = el("g", {}, [
    P(circ(puffs.map(([x, y, rr]) => [x + 4, y + 8, rr])) + ells(base.map(([x, y, a, b]) => [x + 4, y + 8, a, b])), sh),
    P(circ(puffs) + ells(base), col),
    P(circ(puffs.map(([x, y, rr]) => [x - rr * 0.12, y - rr * 0.16, rr * 0.78])), mix(col, "#ffffff", 0.25), { opacity: 0.7 }),
  ]);
  const g = el("g", { opacity: o.op == null ? 1 : o.op }, [inner]);
  const x0 = o.x, y = o.y, s = o.s || 1, sp = o.speed || 10, a = o.wrapA ?? -300, b = o.wrapB ?? 2220;
  return { g, update(t) { const x = a + frac((x0 - a + t * sp) / (b - a)) * (b - a); inner.setAttribute("transform", `translate(${n1(x)},${n1(y + sin(t * 0.3 + x0) * 3)}) scale(${s})`); } };
}

function sun(o) {
  const g = place(o), rays = el("g");
  let d = ""; const n = o.n || 16, R0 = o.r * 1.25, R1 = o.r * (o.rayLen || 2.6);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, da = (TAU / n) * 0.22, L = i % 2 ? R1 : R1 * 0.75;
    d += `M${n1(cos(a - da) * R0)},${n1(sin(a - da) * R0)}L${n1(cos(a) * L)},${n1(sin(a) * L)}L${n1(cos(a + da) * R0)},${n1(sin(a + da) * R0)}Z`;
  }
  rays.appendChild(P(d, o.rayColor || "#fff6c0", { opacity: o.rayOp || 0.35 }));
  g.appendChild(rays);
  g.appendChild(el("circle", { r: o.r * 1.6, fill: o.glow || "#fff7d0", opacity: 0.25 }));
  g.appendChild(el("circle", { r: o.r * 1.25, fill: o.glow || "#fff7d0", opacity: 0.35 }));
  g.appendChild(el("circle", { r: o.r, fill: o.color || "#fff2a8" }));
  g.appendChild(el("circle", { cx: -o.r * 0.25, cy: -o.r * 0.25, r: o.r * 0.6, fill: "#ffffff", opacity: 0.35 }));
  return { g, update(t) { rays.setAttribute("transform", `rotate(${n1(t * (o.spin ?? 4))}) scale(${1 + 0.04 * sin(t * 1.3)})`); } };
}

// ============================================================ VEGETATION ==
const LEAF = { day: ["#3b7f34", "#4f9e3f", "#72bd52", "#a6dd70"] };
function oak(o) {
  const r = rng(o.seed || 7);
  const L = o.leaf || LEAF.day, trunkC = o.trunk || "#7a4f2e", trunkD = shade(trunkC, -0.3);
  const h = o.h || 130, R = o.R || 95, tw = o.tw || 1;
  const g = place(o);
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: R * 1.05, ry: R * 0.14, fill: "#000", opacity: 0.13 }));
  // trunk with root flare
  const w0 = 16 * tw, w1 = 10 * tw;
  g.appendChild(P(`M${-w0 * 2.2},0 C${-w0 * 1.2},-4 ${-w0},-18 ${-w0},-40 L${-w1},${-h - 20} L${w1},${-h - 20} L${w0},-40 C${w0},-18 ${w0 * 1.2},-4 ${w0 * 2.2},0 Z`, trunkC));
  g.appendChild(P(`M${w0 * 0.3},0 C${w0 * 0.5},-20 ${w0 * 0.4},-40 ${w1 * 0.3},${-h - 20} L${w1},${-h - 20} L${w0},-40 C${w0},-18 ${w0 * 1.2},-4 ${w0 * 2.2},0 Z`, trunkD, { opacity: 0.55 }));
  let bark = "";
  for (let i = 0; i < 6; i++) { const x = -w0 * 0.7 + i * w0 * 0.28, y0 = -10 - r() * 20, y1 = y0 - 30 - r() * 50; bark += `M${n1(x)},${n1(y0)}C${n1(x + 3)},${n1((y0 + y1) / 2)} ${n1(x - 3)},${n1((y0 + y1) / 2)} ${n1(x + 1)},${n1(y1)}`; }
  bark += `M${-w0 * 1.6},-2 C${-w0},-8 ${-w0 * 0.8},-14 ${-w0 * 0.7},-22 M${w0 * 1.6},-2 C${w0},-8 ${w0 * 0.8},-14 ${w0 * 0.7},-22`;
  g.appendChild(P(bark, "none", { stroke: trunkD, "stroke-width": 2, "stroke-linecap": "round", opacity: 0.8 }));
  if (o.hole) { g.appendChild(el("ellipse", { cx: -2, cy: -h * 0.55, rx: 7 * tw, ry: 10 * tw, fill: "#3a2414" })); g.appendChild(el("ellipse", { cx: -2, cy: -h * 0.55 + 2, rx: 9 * tw, ry: 12 * tw, fill: "none", stroke: trunkD, "stroke-width": 2 })); }
  // crown
  const crown = el("g"); g.appendChild(crown);
  const cy = -h - R * 0.75;
  crown.appendChild(P(`M0,${-h - 15}L${-R * 0.5},${cy + 10}M0,${-h - 15}L${R * 0.45},${cy + 4}M${-R * 0.2},${cy + R * 0.42}L${-R * 0.25},${cy - R * 0.2}`, "none", { stroke: trunkC, "stroke-width": 7 * tw, "stroke-linecap": "round" }));
  const ring = (k, rad, rr, dy, dx = 0) => { const a = []; for (let i = 0; i < k; i++) { const ang = (i / k) * TAU + r() * 0.5; a.push([dx + cos(ang) * R * rad * (1.05 + r() * 0.1), cy + dy + sin(ang) * R * rad * 0.8, R * rr * (0.85 + r() * 0.3)]); } return a; };
  const dark = ring(10, 0.72, 0.38, 6).concat([[0, cy + 10, R * 0.62]]);
  const mid = ring(8, 0.55, 0.34, -6, -R * 0.06).concat([[-R * 0.08, cy - 6, R * 0.5]]);
  const light = ring(6, 0.38, 0.22, -R * 0.22, -R * 0.2);
  crown.appendChild(P(circ(dark), L[0]));
  crown.appendChild(P(circ(mid), L[1]));
  crown.appendChild(P(circ(light), L[2]));
  crown.appendChild(P(circ(light.slice(0, 3).map(([x, y, rr]) => [x - rr * 0.2, y - rr * 0.3, rr * 0.45])), L[3], { opacity: 0.8 }));
  let sc = "";
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.85, x = cos(a) * d, y = cy + sin(a) * d * 0.8, s = 4 + r() * 4; sc += `M${n1(x - s)},${n1(y)}q${n1(s)},${n1(s * 1.1)} ${n1(2 * s)},0`; }
  crown.appendChild(P(sc, "none", { stroke: shade(L[0], -0.25), "stroke-width": 1.6, opacity: 0.55, "stroke-linecap": "round" }));
  if (o.fruit) {
    const fr = []; for (let i = 0; i < (o.fruitN || 10); i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.8; fr.push([cos(a) * d, cy + sin(a) * d * 0.75, 5.5]); }
    crown.appendChild(P(circ(fr), o.fruit));
    crown.appendChild(P(circ(fr.map(([x, y]) => [x - 1.8, y - 1.8, 1.6])), "#ffffff", { opacity: 0.7 }));
  }
  if (o.blossom) {
    const bl = []; for (let i = 0; i < 40; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.9; bl.push([cos(a) * d, cy + sin(a) * d * 0.78, 3 + r() * 2]); }
    crown.appendChild(P(circ(bl), o.blossom, { opacity: 0.9 }));
  }
  const amp = o.wind ?? 1, lean = o.lean || 0, ph = r() * 10, fq = o.fq || 0.9;
  return { g, update(t) { const a = lean + amp * (sin(t * fq + ph) + 0.35 * sin(t * fq * 2.7 + ph * 2)); crown.setAttribute("transform", `rotate(${n1(a * 10) / 10} 0 ${-h - 20})`); } };
}

function pine(o) {
  const r = rng(o.seed || 3), c = o.color || "#2f6e3a", cd = o.dark || shade(c, -0.22), cl = o.light || shade(c, 0.18);
  const g = place(o), H = o.h || 260, W = o.w || 80, layers = o.layers || 5;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: W * 0.8, ry: 8, fill: "#000", opacity: 0.12 }));
  g.appendChild(el("rect", { x: -6, y: -H * 0.18, width: 12, height: H * 0.18, fill: o.trunk || "#6b4428" }));
  const crown = el("g"); g.appendChild(crown);
  let dA = "", dD = "", dL = "";
  for (let i = 0; i < layers; i++) {
    const k = i / layers, yb = -H * 0.14 - k * H * 0.8, w = W * (1 - k * 0.72), top = yb - H * 0.3;
    let bottom = ""; const teeth = 5;
    for (let j = teeth; j >= 0; j--) { const x = -w + (2 * w * j) / teeth; bottom += `L${n1(x)},${n1(yb + (j % 2 ? -6 : 3))}`; }
    dA += `M0,${n1(top)}L${n1(w)},${n1(yb + 3)}${bottom}Z`;
    dD += `M0,${n1(top)}L${n1(w)},${n1(yb + 3)}L${n1(w * 0.45)},${n1(yb - 4)}L${n1(w * 0.12)},${n1(yb + 2)}Z`;
    dL += `M${n1(-w * 0.15)},${n1(top + 14)}L${n1(-w * 0.55)},${n1(yb - 6)}`;
  }
  crown.appendChild(P(dA, c)); crown.appendChild(P(dD, cd));
  crown.appendChild(P(dL, "none", { stroke: cl, "stroke-width": 3, "stroke-linecap": "round", opacity: 0.7 }));
  if (o.cones) { const cn = []; for (let i = 0; i < 4; i++) cn.push([-W * 0.5 + r() * W, -H * (0.2 + r() * 0.5), 3, 5]); crown.appendChild(P(ells(cn), "#7a4a24")); }
  const amp = o.wind ?? 1, lean = o.lean || 0, ph = r() * 10, by = -H * 0.14;
  return { g, update(t) { const a = lean + amp * 1.2 * (sin(t * 0.8 + ph) + 0.3 * sin(t * 2.2 + ph)); crown.setAttribute("transform", `translate(0,${n1(by)}) skewX(${n1(a * 10) / 10}) translate(0,${n1(-by)})`); } };
}

function birch(o) {
  const r = rng(o.seed || 5), L = o.leaf || ["#6aa83c", "#8cc64e", "#b5e070"];
  const g = place(o), h = o.h || 220;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 50, ry: 7, fill: "#000", opacity: 0.12 }));
  g.appendChild(P(`M-9,0 L-6,${-h} L6,${-h} L9,0Z`, o.bark || "#f1efe6"));
  g.appendChild(P(`M3,0 L2,${-h} L6,${-h} L9,0Z`, "#d6d2c4"));
  let m = ""; for (let i = 0; i < 12; i++) { const y = -10 - r() * (h - 20), x = -7 + r() * 8; m += `M${n1(x)},${n1(y)}h${n1(4 + r() * 6)}v2.5h${-n1(4 + r() * 4)}Z`; }
  g.appendChild(P(m, "#3a3a36"));
  const crown = el("g"); g.appendChild(crown);
  crown.appendChild(P(`M0,${-h * 0.7}L-30,${-h - 20}M0,${-h * 0.8}L28,${-h - 30}M0,${-h}L0,${-h - 50}`, "none", { stroke: "#e8e4d8", "stroke-width": 4 }));
  const cy = -h - 40; const pts = (k, rr, sp) => { const a = []; for (let i = 0; i < k; i++) a.push([(r() - 0.5) * sp * 1.4, cy + (r() - 0.5) * sp * 1.8, rr * (0.7 + r() * 0.5)]); return a; };
  crown.appendChild(P(circ(pts(14, 24, 60)), L[0]));
  crown.appendChild(P(circ(pts(12, 18, 55)), L[1]));
  crown.appendChild(P(circ(pts(8, 10, 50)), L[2]));
  const amp = o.wind ?? 1, ph = r() * 9, lean = o.lean || 0;
  return { g, update(t) { crown.setAttribute("transform", `rotate(${n1((lean + amp * 1.4 * sin(t * 1.1 + ph)) * 10) / 10} 0 ${-h * 0.6})`); } };
}

function willow(o) {
  const r = rng(o.seed || 9), L = o.leaf || ["#5d8f37", "#7bb04a", "#a2cf68"];
  const g = place(o), h = o.h || 150, R = o.R || 120;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: R, ry: 14, fill: "#000", opacity: 0.12 }));
  g.appendChild(P(`M-26,0 C-14,-10 -16,-40 -12,${-h} L12,${-h} C16,-40 14,-10 26,0Z`, o.trunk || "#6e4a2c"));
  g.appendChild(P(`M-12,${-h}C-40,${-h - 30} -70,${-h - 40} -90,${-h - 30}M12,${-h}C40,${-h - 30} 70,${-h - 40} 92,${-h - 26}`, "none", { stroke: o.trunk || "#6e4a2c", "stroke-width": 8, "stroke-linecap": "round" }));
  const cy = -h - 50;
  g.appendChild(P(ells([[0, cy, R * 0.95, R * 0.45]]) + circ([[-R * 0.5, cy + 6, R * 0.4], [R * 0.5, cy + 6, R * 0.4], [0, cy - 20, R * 0.45]]), L[0]));
  const strands = [];
  for (let i = 0; i < (o.n || 14); i++) {
    const x = -R * 0.95 + (i / ((o.n || 14) - 1)) * R * 1.9 + (r() - 0.5) * 10, y = cy + 10 + abs(x) * -0.1, len = h * (0.55 + r() * 0.35);
    let d = `M${n1(x)},${n1(y)}q${n1(x * 0.06)},${n1(len * 0.5)} ${n1(x * 0.1)},${n1(len)}`;
    let lf = ""; for (let k = 0; k < 9; k++) { const u = k / 9, yy = y + u * len, xx = x + x * 0.1 * u * u; lf += leafShape(xx, yy, 10, Math.PI / 2 + (k % 2 ? 0.7 : -0.7)); }
    const s = el("g", {}, [P(d, "none", { stroke: L[1], "stroke-width": 2 }), P(lf, k2(i))]);
    g.appendChild(s); strands.push([s, x, y, r() * 6]);
  }
  function k2(i) { return i % 3 ? L[1] : L[2]; }
  g.appendChild(P(circ([[-R * 0.3, cy - 20, R * 0.3], [R * 0.25, cy - 26, R * 0.28]]), L[1]));
  const amp = o.wind ?? 1;
  return { g, update(t) { for (const [s, x, y, ph] of strands) s.setAttribute("transform", `rotate(${n1(amp * (2.5 * sin(t * 1.2 + ph) + 1.2 * sin(t * 2.9 + ph)) * 10) / 10} ${n1(x)} ${n1(y)})`); } };
}

function bush(o) {
  const r = rng(o.seed || 4), L = o.leaf || LEAF.day, g = place(o), W = o.w || 70, H = o.h || 50;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: W * 1.1, ry: 8, fill: "#000", opacity: 0.13 }));
  const inner = el("g"); g.appendChild(inner);
  const pts = (k, rr, dy) => { const a = []; for (let i = 0; i < k; i++) { const u = k === 1 ? 0.5 : i / (k - 1); a.push([-W + u * 2 * W + (r() - 0.5) * 10, -H * 0.45 + dy - sin(u * Math.PI) * H * 0.45 + (r() - 0.5) * 8, rr * (0.8 + r() * 0.4)]); } return a; };
  inner.appendChild(P(circ(pts(6, H * 0.55, 6)), L[0]));
  inner.appendChild(P(circ(pts(5, H * 0.42, -4)), L[1]));
  inner.appendChild(P(circ(pts(4, H * 0.22, -H * 0.25).map(([x, y, rr]) => [x - 6, y, rr])), L[2]));
  let sc = ""; for (let i = 0; i < 10; i++) { const x = -W * 0.8 + r() * W * 1.6, y = -H * 0.2 - r() * H * 0.7, s = 3 + r() * 3; sc += `M${n1(x - s)},${n1(y)}q${n1(s)},${n1(s)} ${n1(2 * s)},0`; }
  inner.appendChild(P(sc, "none", { stroke: shade(L[0], -0.25), "stroke-width": 1.4, opacity: 0.6 }));
  if (o.berries) { const b = []; for (let i = 0; i < (o.bn || 12); i++) b.push([-W * 0.85 + r() * W * 1.7, -H * 0.15 - r() * H * 0.8, 3.6]); inner.appendChild(P(circ(b), o.berries)); inner.appendChild(P(circ(b.map(([x, y]) => [x - 1.2, y - 1.2, 1])), "#fff", { opacity: 0.7 })); }
  if (o.flowers) { const b = []; for (let i = 0; i < (o.bn || 12); i++) b.push([-W * 0.85 + r() * W * 1.7, -H * 0.15 - r() * H * 0.8]); inner.appendChild(P(circ(b.flatMap(([x, y]) => [0, 1, 2, 3, 4].map((k) => [x + cos(k * 1.256) * 3.4, y + sin(k * 1.256) * 3.4, 2.6]))), o.flowers)); inner.appendChild(P(circ(b.map(([x, y]) => [x, y, 1.6])), "#ffe45c")); }
  const amp = o.wind ?? 0.6, ph = r() * 9;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1(amp * 2 * sin(t * 1.3 + ph) * 10) / 10})`); } };
}

// --- flowers ----------------------------------------------------------------
const FLOWER_COLORS = { daisy: ["#ffffff"], tulip: ["#ff5c7a", "#ffb02e", "#ff7ab8", "#e8344e"], rose: ["#e8344e", "#ff7ab0", "#ffd0e0"], bell: ["#7a8cff", "#9d7aff"], lavender: ["#a77ae0", "#8d63d1"], sunflower: ["#ffc21a"], poppy: ["#ff3b30", "#ff6a1a"], star: ["#fff36b", "#ffffff", "#ff9ad5", "#9fd8ff"] };
function flowers(o) {
  const r = rng(o.seed || 2), sp = o.species || "daisy", n = o.n || 5, spread = o.spread || 40, hgt = o.h || 40;
  const cols = o.colors || FLOWER_COLORS[sp] || ["#ff6fa3"], stemC = o.stem || "#3f8a35";
  const g = place(o), inner = el("g"); g.appendChild(inner);
  let stems = "", leaves = ""; const heads = [];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * spread * 2, hh = hgt * (0.65 + r() * 0.5), lean = (r() - 0.5) * 14;
    const tx = x + lean, ty = -hh;
    stems += `M${n1(x)},0Q${n1(x + lean * 0.2)},${n1(-hh * 0.5)} ${n1(tx)},${n1(ty)}`;
    leaves += leafShape(x + lean * 0.05, -hh * 0.25, hh * 0.32, -Math.PI / 2 - 0.8) + leafShape(x + lean * 0.1, -hh * 0.4, hh * 0.28, -Math.PI / 2 + 0.8);
    heads.push([tx, ty, cols[Math.floor(r() * cols.length)], r()]);
  }
  inner.appendChild(P(stems, "none", { stroke: stemC, "stroke-width": sp === "sunflower" ? 3.4 : 2, "stroke-linecap": "round" }));
  inner.appendChild(P(leaves, shade(stemC, 0.1)));
  const byCol = {}; const add = (c, d) => { byCol[c] = (byCol[c] || "") + d; };
  const centers = [], s = o.headSize || 1;
  for (const [x, y, c, q] of heads) {
    if (sp === "daisy" || sp === "star") {
      const pr = 3.6 * s, k = sp === "star" ? 5 : 7;
      add(c, circ(Array.from({ length: k }, (_, j) => [x + cos((j / k) * TAU + q) * pr * 1.3, y + sin((j / k) * TAU + q) * pr * 1.3, pr])));
      centers.push([x, y, pr * 0.85, "#ffcf2e"]);
    } else if (sp === "tulip") {
      const w = 6 * s; add(c, `M${n1(x - w)},${n1(y)}C${n1(x - w * 1.1)},${n1(y - w * 1.4)} ${n1(x - w * 0.6)},${n1(y - w * 2)} ${n1(x - w * 0.5)},${n1(y - w * 1.6)}L${n1(x)},${n1(y - w * 2.2)}L${n1(x + w * 0.5)},${n1(y - w * 1.6)}C${n1(x + w * 0.6)},${n1(y - w * 2)} ${n1(x + w * 1.1)},${n1(y - w * 1.4)} ${n1(x + w)},${n1(y)}C${n1(x + w * 0.6)},${n1(y + w * 0.6)} ${n1(x - w * 0.6)},${n1(y + w * 0.6)} ${n1(x - w)},${n1(y)}Z`);
      add(shade(c, -0.2), `M${n1(x)},${n1(y + w * 0.4)}L${n1(x)},${n1(y - w * 2)}L${n1(x + w * 0.5)},${n1(y - w * 1.5)}C${n1(x + w * 1.1)},${n1(y - w * 1.4)} ${n1(x + w)},${n1(y)} ${n1(x)},${n1(y + w * 0.4)}Z`);
    } else if (sp === "rose") {
      const w = 6.5 * s; add(c, circ([[x, y, w]])); add(shade(c, -0.3), `M${n1(x - w * 0.5)},${n1(y)}a${n1(w * 0.5)},${n1(w * 0.5)} 0 1 1 ${n1(w * 0.6)},${n1(w * 0.3)}a${n1(w * 0.25)},${n1(w * 0.25)} 0 1 1 ${n1(-w * 0.2)},${n1(-w * 0.4)}`);
    } else if (sp === "bell") {
      for (let j = 0; j < 3; j++) { const bx = x + 4 + j * 4, by = y + 6 + j * 7, w = 3.6 * s; add(c, `M${n1(bx - w)},${n1(by + w * 1.6)}Q${n1(bx - w)},${n1(by)} ${n1(bx)},${n1(by)}Q${n1(bx + w)},${n1(by)} ${n1(bx + w)},${n1(by + w * 1.6)}L${n1(bx + w * 0.5)},${n1(by + w * 1.3)}L${n1(bx)},${n1(by + w * 1.7)}L${n1(bx - w * 0.5)},${n1(by + w * 1.3)}Z`); }
    } else if (sp === "lavender") {
      add(c, ells(Array.from({ length: 7 }, (_, j) => [x + (j % 2 ? 1.5 : -1.5), y + j * 3.6, 2.4 * s, 3 * s])));
    } else if (sp === "sunflower") {
      const pr = 5 * s; add(c, ells(Array.from({ length: 12 }, (_, j) => [x + cos((j / 12) * TAU) * pr * 1.6, y + sin((j / 12) * TAU) * pr * 1.6, pr * 0.75, pr * 0.75])));
      centers.push([x, y, pr * 1.2, "#6b3d18"]);
    } else if (sp === "poppy") {
      const pr = 5.5 * s; add(c, circ([[x - pr * 0.5, y, pr * 0.8], [x + pr * 0.5, y, pr * 0.8], [x, y - pr * 0.5, pr * 0.8], [x, y + pr * 0.3, pr * 0.8]]));
      centers.push([x, y, pr * 0.35, "#2a1a1a"]);
    }
  }
  for (const c in byCol) inner.appendChild(P(byCol[c], c));
  const cc = {}; for (const [x, y, rr, c] of centers) (cc[c] = cc[c] || []).push([x, y, rr]);
  for (const c in cc) inner.appendChild(P(circ(cc[c]), c));
  const amp = o.wind ?? 1, ph = r() * 9, lean = o.lean || 0;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1((lean + amp * (5 * sin(t * 1.6 + ph) + 2 * sin(t * 3.7 + ph))) * 10) / 10})`); } };
}

function grass(o) {
  const r = rng(o.seed || 6), g = place(o), inner = el("g"); g.appendChild(inner);
  const n = o.n || 9, w = o.w || 30, h = o.h || 36, C = o.colors || ["#3f8a35", "#6cbf4f"];
  const blades = (k, hs) => { let d = ""; for (let i = 0; i < k; i++) { const x = (r() - 0.5) * w * 2, hh = h * hs * (0.6 + r() * 0.6), lean = (r() - 0.5) * hh * 0.7, bw = 2.5 + r() * 2.5; d += `M${n1(x - bw)},0Q${n1(x - bw * 0.3 + lean * 0.3)},${n1(-hh * 0.6)} ${n1(x + lean)},${n1(-hh)}Q${n1(x + bw * 0.4 + lean * 0.3)},${n1(-hh * 0.5)} ${n1(x + bw)},0Z`; } return d; };
  inner.appendChild(P(blades(n, 1), C[0]));
  inner.appendChild(P(blades(Math.ceil(n * 0.7), 0.8), C[1]));
  const amp = o.wind ?? 1, ph = (o.x || 0) * 0.013 + r(), lean = o.lean || 0;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1((lean + amp * (7 * sin(t * 1.8 + ph) + 3 * sin(t * 4.1 + ph))) * 10) / 10})`); } };
}

function fern(o) {
  const r = rng(o.seed || 8), g = place(o), inner = el("g"); g.appendChild(inner);
  const C = o.colors || ["#2f7a35", "#4fa046"], n = o.n || 7, L = o.len || 70;
  let d0 = "", d1 = "", st = "";
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.4 + (r() - 0.5) * 0.2, len = L * (0.7 + r() * 0.4);
    const ex = cos(a) * len, ey = sin(a) * len, bend = (a + Math.PI / 2) * 0.5;
    st += `M0,0Q${n1(ex * 0.5)},${n1(ey * 0.6 - len * 0.15)} ${n1(ex)},${n1(ey + abs(ex) * 0.25)}`;
    for (let k = 1; k < 10; k++) {
      const u = k / 10, x = ex * u, y = ey * u - len * 0.15 * 4 * u * (1 - u) * 0.6 + abs(ex) * 0.25 * u * u, ll = len * 0.2 * (1 - u * 0.7);
      const da = a + Math.PI / 2;
      const s = leafShape(x, y, ll, da + 0.3 + bend) + leafShape(x, y, ll, da - Math.PI - 0.3 + bend);
      if (i % 2) d1 += s; else d0 += s;
    }
  }
  inner.appendChild(P(st, "none", { stroke: C[0], "stroke-width": 1.8 }));
  inner.appendChild(P(d0, C[0])); inner.appendChild(P(d1, C[1]));
  const amp = o.wind ?? 1, ph = r() * 9;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1(amp * 5 * sin(t * 1.4 + ph) * 10) / 10})`); } };
}

function mushrooms(o) {
  const r = rng(o.seed || 12), g = place(o), cap = o.cap || "#e8413a", n = o.n || 3;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 16 + (r() - 0.5) * 6, s = i === 1 ? 1 : 0.6 + r() * 0.3, h = 22 * s, w = 14 * s;
    g.appendChild(P(`M${n1(x - w * 0.3)},0 C${n1(x - w * 0.35)},${n1(-h * 0.5)} ${n1(x - w * 0.25)},${n1(-h)} ${n1(x)},${n1(-h)} C${n1(x + w * 0.25)},${n1(-h)} ${n1(x + w * 0.35)},${n1(-h * 0.5)} ${n1(x + w * 0.3)},0Z`, "#f6efdc"));
    g.appendChild(P(`M${n1(x - w)},${n1(-h + 2)} C${n1(x - w)},${n1(-h - w * 1.1)} ${n1(x + w)},${n1(-h - w * 1.1)} ${n1(x + w)},${n1(-h + 2)} Q${n1(x)},${n1(-h + 5)} ${n1(x - w)},${n1(-h + 2)}Z`, cap));
    g.appendChild(P(`M${n1(x + w * 0.2)},${n1(-h - w * 0.75)} C${n1(x + w * 0.8)},${n1(-h - w * 0.6)} ${n1(x + w)},${n1(-h)} ${n1(x + w)},${n1(-h + 2)} Q${n1(x + w * 0.6)},${n1(-h + 3)} ${n1(x + w * 0.5)},${n1(-h + 3)}Z`, shade(cap, -0.2)));
    if (o.spots !== false) g.appendChild(P(circ([[x - w * 0.45, -h - w * 0.35, w * 0.16], [x + w * 0.15, -h - w * 0.6, w * 0.13], [x + w * 0.5, -h - w * 0.2, w * 0.11]]), "#fffaf0"));
  }
  return { g };
}

function lilyPad(o) {
  const g = place(o), inner = el("g"); g.appendChild(inner); const R = o.r || 26, c = o.color || "#4f9e3f";
  inner.appendChild(P(`M0,0 L${R * 0.95},${-R * 0.12} A${R},${R * 0.42} 0 1 0 ${R * 0.95},${R * 0.12} Z`, c));
  inner.appendChild(P(`M0,0L${-R * 0.8},${-R * 0.2}M0,0L${-R * 0.7},${R * 0.25}M0,0L0,${-R * 0.38}M0,0L${R * 0.4},${R * 0.35}`, "none", { stroke: shade(c, 0.25), "stroke-width": 1.4 }));
  if (o.flower) {
    inner.appendChild(P(ells([[-6, -5, 4, 7], [6, -5, 4, 7], [0, -8, 4, 8], [-9, -2, 6, 3.5], [9, -2, 6, 3.5]]), o.flower));
    inner.appendChild(el("circle", { cx: 0, cy: -3, r: 3, fill: "#ffd84d" }));
  }
  const ph = (o.x || 0) * 0.01;
  return { g, update(t) { inner.setAttribute("transform", `translate(0,${n1(sin(t * 1.2 + ph) * 1.5)}) rotate(${n1(sin(t * 0.6 + ph) * 3)})`); } };
}

function reeds(o) {
  const r = rng(o.seed || 13), g = place(o), inner = el("g"); g.appendChild(inner);
  const n = o.n || 7, h = o.h || 90, C = o.color || "#5b8f3a";
  let blades = "", stems = ""; const heads = [];
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 40, hh = h * (0.7 + r() * 0.4), lean = (r() - 0.5) * 24;
    blades += `M${n1(x - 3)},0Q${n1(x + lean * 0.3)},${n1(-hh * 0.6)} ${n1(x + lean)},${n1(-hh * 0.9)}Q${n1(x + lean * 0.2 + 2)},${n1(-hh * 0.5)} ${n1(x + 3)},0Z`;
    if (i % 2 === 0) { const sx = x + 4, sl = lean * 0.3; stems += `M${n1(sx)},0L${n1(sx + sl)},${n1(-hh)}`; heads.push([sx + sl * 0.88, -hh * 0.82, 3.4, 11]); }
  }
  inner.appendChild(P(stems, "none", { stroke: shade(C, -0.1), "stroke-width": 2 }));
  inner.appendChild(P(blades, C));
  inner.appendChild(P(ells(heads), "#6b4224"));
  const amp = o.wind ?? 1, ph = r() * 9;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1(amp * 5 * sin(t * 1.2 + ph) * 10) / 10})`); } };
}

function vine(o) {
  const r = rng(o.seed || 14), g = place(o), inner = el("g"); g.appendChild(inner);
  const L = o.len || 160, C = o.colors || ["#3f8a35", "#5fae4a"];
  let st = `M0,0`, l0 = "", l1 = "";
  const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push([sin(u * 5 + r()) * 8 * u, u * L]); }
  pts.forEach(([x, y], k) => { st += `L${n1(x)},${n1(y)}`; if (k) { const s = leafShape(x, y, 13, Math.PI / 2 + (k % 2 ? 0.9 : -0.9)); if (k % 2) l0 += s; else l1 += s; } });
  inner.appendChild(P(st, "none", { stroke: shade(C[0], -0.2), "stroke-width": 2 }));
  inner.appendChild(P(l0, C[0])); inner.appendChild(P(l1, C[1]));
  if (o.flowers) inner.appendChild(P(circ(pts.filter((_, k) => k % 3 === 2).map(([x, y]) => [x + 5, y, 3.5])), o.flowers));
  const amp = o.wind ?? 1, ph = r() * 9;
  return { g, update(t) { inner.setAttribute("transform", `rotate(${n1(amp * 3 * sin(t * 1.1 + ph) * 10) / 10})`); } };
}

function fallingLeaves(o) {
  const r = rng(o.seed || 15), g = el("g"), items = [];
  const cols = o.colors || ["#e8a531", "#d9622b", "#9bc24a", "#f2c84b"];
  for (let i = 0; i < (o.n || 10); i++) {
    const c = cols[i % cols.length], s = (o.s || 1) * (0.7 + r() * 0.6);
    const leaf = P(`M0,-7 Q6,-3 0,7 Q-6,-3 0,-7Z M0,-7 L0,7`, c, { stroke: shade(c, -0.3), "stroke-width": 0.8 });
    g.appendChild(leaf);
    items.push([leaf, o.x0 + r() * (o.x1 - o.x0), r(), 0.5 + r() * 0.8, r() * 9, s]);
  }
  const H = o.y1 - o.y0, wind = o.wind || 0, speed = o.speed || 40;
  return { g, update(t) {
    for (const [lf, x0, ph, sp, p2, s] of items) {
      const u = frac((t * speed * sp) / H + ph), y = o.y0 + u * H, x = x0 + sin(t * 1.7 * sp + p2) * 30 + wind * u * H;
      lf.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(sin(t * 2.3 * sp + p2) * 70 + wind * t * 90)}) scale(${n1(s * cos(t * 3 * sp + p2) * 100) / 100},${n1(s * 100) / 100})`);
      lf.setAttribute("opacity", n1(Math.min(1, u * 8, (1 - u) * 8) * 100) / 100);
    }
  } };
}

function palmTree(o) {
  const r = rng(o.seed || 19), g = place(o);
  const h = o.h || 230, bend = o.bend ?? 28, trunkC = o.trunk || "#7d5b3e", trunkD = shade(trunkC, -0.28);
  const L = o.leaf || ["#3b7f34", "#55a344", "#7ac456"];
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 40, ry: 7, fill: "#000", opacity: 0.13 }));
  // curved tapered trunk
  const tx = bend, ty = -h;
  const cx1 = bend * 0.2, cy1 = -h * 0.45, cx2 = bend * 0.85, cy2 = -h * 0.78;
  g.appendChild(P(`M-13,0 C${n1(cx1 - 9)},${n1(cy1)} ${n1(cx2 - 6)},${n1(cy2)} ${n1(tx - 5)},${n1(ty)} L${n1(tx + 5)},${n1(ty)} C${n1(cx2 + 7)},${n1(cy2)} ${n1(cx1 + 10)},${n1(cy1)} 13,0 Z`, trunkC));
  g.appendChild(P(`M2,0 C${n1(cx1 + 3)},${n1(cy1)} ${n1(cx2 + 2)},${n1(cy2)} ${n1(tx + 1)},${n1(ty)} L${n1(tx + 5)},${n1(ty)} C${n1(cx2 + 7)},${n1(cy2)} ${n1(cx1 + 10)},${n1(cy1)} 13,0 Z`, trunkD, { opacity: 0.55 }));
  let rings = "";
  for (let i = 1; i < 14; i++) {
    const u = i / 14, mu = 1 - u;
    const x = 3 * mu * mu * u * cx1 + 3 * mu * u * u * cx2 + u * u * u * tx;
    const y = 3 * mu * mu * u * cy1 + 3 * mu * u * u * cy2 + u * u * u * ty;
    const w = 11 * (1 - u * 0.55);
    rings += `M${n1(x - w)},${n1(y)}q${n1(w)},3 ${n1(2 * w)},0`;
  }
  g.appendChild(P(rings, "none", { stroke: trunkD, "stroke-width": 1.6, opacity: 0.7 }));
  // crown with swaying fronds
  const crown = el("g"); g.appendChild(crown);
  const fronds = [
    [-2.75, 115, 0], [-2.25, 125, 1], [-1.75, 105, 0], [-1.15, 105, 1],
    [-0.55, 125, 0], [-0.1, 115, 1], [0.35, 95, 0], [2.95, 95, 1],
  ];
  let spines = "", d0 = "", d1 = "";
  for (const [ang, len, col] of fronds) {
    const ex = tx + cos(ang) * len, ey = ty + sin(ang) * len + 34;
    const mx = tx + cos(ang) * len * 0.55, my = ty + sin(ang) * len * 0.55 - 18;
    spines += `M${n1(tx)},${n1(ty)}Q${n1(mx)},${n1(my)} ${n1(ex)},${n1(ey)}`;
    for (let k = 1; k <= 9; k++) {
      const u = k / 10, mu = 1 - u;
      const px = mu * mu * tx + 2 * mu * u * mx + u * u * ex;
      const py = mu * mu * ty + 2 * mu * u * my + u * u * ey;
      const lfLen = (24 + sin(u * Math.PI) * 16) * (0.85 + r() * 0.25);
      const droop = Math.PI * 0.5 + (cos(ang) >= 0 ? -0.35 : 0.35) * (1 - u * 0.5);
      const lf = leafShape(px, py, lfLen, droop);
      if (col) d1 += lf; else d0 += lf;
    }
  }
  crown.appendChild(P(d0, L[0]));
  crown.appendChild(P(d1, L[1]));
  crown.appendChild(P(spines, "none", { stroke: L[2], "stroke-width": 3, "stroke-linecap": "round" }));
  // coconuts
  crown.appendChild(P(circ([[tx - 7, ty + 8, 6], [tx + 6, ty + 9, 6], [tx, ty + 14, 5.5]]), "#5e3e1e"));
  crown.appendChild(P(circ([[tx - 9, ty + 6, 2], [tx + 4, ty + 7, 2]]), "#8a6238", { opacity: 0.7 }));
  const amp = o.wind ?? 1, ph = r() * 9;
  return { g, update(t) { const a = amp * (1.8 * sin(t * 1.1 + ph) + 0.6 * sin(t * 2.6 + ph)); crown.setAttribute("transform", `rotate(${n1(a * 10) / 10} ${n1(tx)} ${n1(ty)})`); } };
}

window.Props = { el, P, shade, mix, rng, grad, rgrad, circ, ells, place, leafShape, frac, clamp, smooth, win, n1, TAU,
  cloud, sun, oak, pine, birch, willow, bush, flowers, grass, fern, mushrooms, lilyPad, reeds, vine, fallingLeaves, palmTree };
})();

// ================================================================ ANIMALS ==
(function () {
const X = window.Props, { el, P, shade, rng, circ, ells, place, frac, clamp, smooth, win, n1, TAU } = X;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;
const eye = (x, y, r = 2.6) => [el("circle", { cx: x, cy: y, r, fill: "#1d1410" }), el("circle", { cx: x + r * 0.35, cy: y - r * 0.35, r: r * 0.38, fill: "#fff" })];

// --- flying bird (side profile, flapping) ------------------------------------
function bird(o) {
  const c = o.color || "#3d7fd6", belly = o.belly || "#f4f0e0", wingC = o.wing || shade(c, -0.15);
  const body = el("g");
  const far = P("M0,0 C-4,-14 -16,-30 -32,-36 C-26,-22 -18,-10 -12,2Z", shade(wingC, -0.25));
  const farG = el("g", {}, [far]);
  body.appendChild(farG);
  body.appendChild(P("M-22,-2 L-38,-10 L-36,0 L-40,8 L-22,4Z", shade(c, -0.1)));            // tail
  body.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 22, ry: 11, fill: c }));
  body.appendChild(P("M-14,4 C-4,12 12,12 20,2 C12,6 -4,7 -14,4Z", belly));
  body.appendChild(el("circle", { cx: 19, cy: -5, r: 9.5, fill: c }));
  body.appendChild(P("M27,-7 L37,-3 L27,-1Z", o.beak || "#f5a524"));
  body.appendChild(el("circle", { cx: 22, cy: -7, r: 2.4, fill: "#1d1410" }));
  body.appendChild(el("circle", { cx: 22.8, cy: -7.8, r: 0.9, fill: "#fff" }));
  const near = P("M0,0 C-4,-16 -18,-34 -38,-40 C-30,-24 -20,-10 -12,3Z", wingC, { stroke: shade(wingC, -0.25), "stroke-width": 1 });
  const nearG = el("g", {}, [near, P("M-14,-14 L-28,-30 M-8,-10 L-20,-28", "none", { stroke: shade(wingC, -0.3), "stroke-width": 1.2 })]);
  body.appendChild(nearG);
  const g = el("g", {}, [body]);
  const s = o.s || 1, dir = o.dir || 1, x0 = o.x0 ?? -150, x1 = o.x1 ?? 2070, span = x1 - x0, sp = o.speed || 120, ph = o.phase || 0, hz = o.hz || 2.2;
  return { g, update(t) {
    const u = frac((t * sp) / span + ph), x = dir > 0 ? x0 + u * span : x1 - u * span;
    const y = o.y + sin(t * 1.3 + ph * 7) * (o.bob ?? 18) + (o.climb || 0) * u;
    const f = sin(t * hz * TAU + ph * 13);
    body.setAttribute("transform", `translate(${n1(x)},${n1(y - f * 3 * s)}) scale(${n1(s * dir * 100) / 100},${n1(s * 100) / 100}) rotate(${n1(-f * 4 + (o.tilt || 0))})`);
    nearG.setAttribute("transform", `translate(2,-5) scale(1,${n1(f * 100) / 100})`);
    farG.setAttribute("transform", `translate(6,-6) scale(1,${n1((f * 0.8 + 0.1) * 100) / 100})`);
  } };
}

// --- distant V flock (tiny "m" shaped birds) --------------------------------
function flock(o) {
  const g = el("g"), birds = [], n = o.n || 7, c = o.color || "#3b3b4a";
  for (let i = 0; i < n; i++) {
    const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1), b = P("M-9,0 Q-4.5,-6 0,0 Q4.5,-6 9,0", "none", { stroke: c, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const bg = el("g", { transform: `translate(${-abs(k) * 18},${k * 11})` }, [b]); g.appendChild(bg); birds.push([b, i]);
  }
  const s = o.s || 1, dir = o.dir || 1, x0 = o.x0 ?? -200, x1 = o.x1 ?? 2120, span = x1 - x0, sp = o.speed || 60, ph = o.phase || 0;
  return { g, update(t) {
    const u = frac((t * sp) / span + ph), x = dir > 0 ? x0 + u * span : x1 - u * span;
    g.setAttribute("transform", `translate(${n1(x)},${n1(o.y + sin(t * 0.5 + ph * 5) * 12 + (o.climb || 0) * u)}) scale(${s * dir},${s})`);
    for (const [b, i] of birds) b.setAttribute("transform", `scale(1,${n1(sin(t * 7 + i * 0.9) * 100) / 100})`);
  } };
}

// --- perched little bird: pecks & hops ---------------------------------------
function perchedBird(o) {
  const c = o.color || "#d9532b", belly = o.belly || "#f6c79a";
  const g = place(o), hop = el("g"), body = el("g"), head = el("g");
  g.appendChild(hop); hop.appendChild(P("M-2,0 L-3,-8 M3,0 L2,-8", "none", { stroke: "#6b4a2a", "stroke-width": 1.6 }));
  hop.appendChild(body);
  body.appendChild(P("M-10,-14 L-24,-20 L-22,-12Z", shade(c, -0.2)));
  body.appendChild(el("ellipse", { cx: 0, cy: -14, rx: 12, ry: 8, fill: c }));
  body.appendChild(P("M-4,-8 C2,-5 9,-8 11,-13 C8,-9 2,-9 -4,-8Z", belly));
  body.appendChild(P("M-8,-17 C-2,-20 4,-18 6,-14 C0,-14 -4,-13 -8,-17Z", shade(c, -0.15)));
  head.appendChild(el("circle", { cx: 0, cy: 0, r: 6.5, fill: c }));
  head.appendChild(P("M5,-2 L12,0 L5,2Z", "#f0a020"));
  head.append(...eye(2.5, -1.5, 1.6));
  body.appendChild(head);
  const ph = o.phase || 0, per = o.period || 4;
  return { g, update(t) {
    const pk = win(t, per, ph, 0.1, 0.25), hp = win(t, per * 2.3, ph, 0.6, 0.66);
    const peck = pk >= 0 ? sin(pk * Math.PI * 2) ** 2 * 50 : 0;
    body.setAttribute("transform", `rotate(${n1(peck)} 0 -8)`);
    head.setAttribute("transform", `translate(9,-21) rotate(${n1(pk < 0 ? sin(t * 1.7 + ph * 9) * 12 : 0)})`);
    hop.setAttribute("transform", `translate(0,${n1(hp >= 0 ? -sin(hp * Math.PI) * 14 : 0)})`);
  } };
}

// --- butterfly (top view, flutter) -------------------------------------------
function butterfly(o) {
  const a = o.colors ? o.colors[0] : "#ff8ac2", b = o.colors ? o.colors[1] : "#ffd84d";
  const wing = () => el("g", {}, [
    P("M0,-2 C-8,-20 -26,-24 -24,-10 C-23,-2 -12,2 0,0Z", a, { stroke: shade(a, -0.4), "stroke-width": 1 }),
    P("M0,1 C-12,4 -20,14 -14,20 C-8,24 -2,14 0,4Z", b, { stroke: shade(b, -0.4), "stroke-width": 1 }),
    P(circ([[-15, -12, 3.4], [-10, 12, 2.4]]), "#ffffff", { opacity: 0.85 }),
  ]);
  const L = wing(), R = wing();
  const body = el("g", {}, [L, R, el("ellipse", { cx: 0, cy: 2, rx: 2.4, ry: 10, fill: "#3a2a2a" }), P("M-1,-7 Q-5,-16 -8,-18 M1,-7 Q5,-16 8,-18", "none", { stroke: "#3a2a2a", "stroke-width": 1.1 })]);
  const g = el("g", {}, [body]), s = o.s || 0.8, ph = o.phase || 0, sp = o.speed || 1;
  return { g, update(t) {
    const tt = t * sp, x = o.x + (o.rx || 120) * sin(tt * 0.6 + ph) + (o.rx || 120) * 0.3 * sin(tt * 1.7 + ph * 2);
    const y = o.y + (o.ry || 50) * sin(tt * 0.9 + ph * 1.3) + 8 * sin(tt * 7 + ph);
    const vx = cos(tt * 0.6 + ph) + 0.5 * cos(tt * 1.7 + ph * 2), k = 0.2 + 0.8 * abs(cos(t * 13 + ph * 4));
    body.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(vx * 35)}) scale(${s})`);
    L.setAttribute("transform", `scale(${n1(k * 100) / 100},1)`); R.setAttribute("transform", `scale(${-n1(k * 100) / 100},1)`);
  } };
}

function dragonfly(o) {
  const c = o.color || "#2fb6c9";
  const wings = el("g", {}, [P(ells([[-6, -9, 4, 14], [6, -9, 4, 14]]), "#dff6ff", { opacity: 0.7, stroke: "#9ccbe0", "stroke-width": 0.6 })]);
  const wings2 = el("g", {}, [P(ells([[-14, -6, 4, 12], [14, -6, 4, 12]]), "#dff6ff", { opacity: 0.6, stroke: "#9ccbe0", "stroke-width": 0.6 })]);
  const body = el("g", {}, [P("M0,-3 L-38,-1 L-38,1 L0,3Z", c), el("circle", { cx: 4, cy: 0, r: 4.2, fill: shade(c, -0.2) }), el("circle", { cx: 6, cy: -1.5, r: 2, fill: "#1d1410" })]);
  const g = el("g"), inner = el("g", {}, [body, el("g", { transform: "rotate(90) scale(0.8)" }, [wings, wings2])]);
  g.appendChild(inner); const ph = o.phase || 0, s = o.s || 0.8;
  return { g, update(t) {
    const seg = Math.floor(t / 2.2 + ph), u = frac(t / 2.2 + ph), rr = rng(seg * 31 + 7), rp = rng((seg - 1) * 31 + 7);
    const p1 = [rr(), rr()], p0 = [rp(), rp()], m = smooth(0.0, 0.3, u);
    const x = o.x + (p0[0] + (p1[0] - p0[0]) * m - 0.5) * (o.rx || 200), y = o.y + (p0[1] + (p1[1] - p0[1]) * m - 0.5) * (o.ry || 60) + sin(t * 5) * 2;
    const dir = p1[0] >= p0[0] ? 1 : -1;
    inner.setAttribute("transform", `translate(${n1(x)},${n1(y)}) scale(${-dir * s},${s})`);
    wings.setAttribute("opacity", n1(0.4 + 0.6 * abs(sin(t * 40))));
    wings2.setAttribute("opacity", n1(0.4 + 0.6 * abs(cos(t * 40))));
  } };
}

function bee(o) {
  const wing = P(ells([[-2, -8, 4, 6]]), "#ffffff", { opacity: 0.8 });
  const body = el("g", {}, [wing, el("ellipse", { cx: 0, cy: 0, rx: 7, ry: 5, fill: "#ffcf2e" }), P("M-2,-5 L-2,5 M2,-4.6 L2,4.6", "none", { stroke: "#2a1d10", "stroke-width": 2 }), el("circle", { cx: 6, cy: -1, r: 1.2, fill: "#2a1d10" })]);
  const g = el("g", {}, [body]), ph = o.phase || 0, R = o.r || 40, s = o.s || 1;
  return { g, update(t) {
    const x = o.x + cos(t * 1.8 + ph) * R + sin(t * 4.3 + ph) * 8, y = o.y + sin(t * 2.4 + ph) * R * 0.45 + sin(t * 9) * 2;
    body.setAttribute("transform", `translate(${n1(x)},${n1(y)}) scale(${-Math.sign(sin(t * 1.8 + ph)) * s || s},${s})`);
    wing.setAttribute("transform", `scale(1,${n1(0.3 + 0.7 * abs(sin(t * 50)))})`);
  } };
}

function fireflies(o) {
  const g = el("g"), r = rng(o.seed || 21), items = [];
  for (let i = 0; i < (o.n || 20); i++) {
    const f = el("g", {}, [el("circle", { r: 9, fill: o.glow || "#fff27a", opacity: 0.25 }), el("circle", { r: 4, fill: o.glow || "#fff27a", opacity: 0.45 }), el("circle", { r: 1.8, fill: "#ffffe0" })]);
    g.appendChild(f); items.push([f, o.x0 + r() * (o.x1 - o.x0), o.y0 + r() * (o.y1 - o.y0), r() * 9, 0.4 + r() * 0.6]);
  }
  return { g, update(t) {
    for (const [f, x, y, ph, sp] of items) {
      f.setAttribute("transform", `translate(${n1(x + sin(t * 0.5 * sp + ph) * 40 + sin(t * 1.3 + ph) * 10)},${n1(y + cos(t * 0.4 * sp + ph * 2) * 25)})`);
      f.setAttribute("opacity", n1(clamp(0.5 + 0.8 * sin(t * 2.2 * sp + ph * 3)) * 100) / 100);
    }
  } };
}

// --- rabbit ---------------------------------------------------------------------
function rabbit(o) {
  const c = o.color || "#c9b49a", cl = shade(c, 0.35), cd = shade(c, -0.2);
  const g = place(o), mover = el("g"), flipG = el("g"); g.appendChild(mover); mover.appendChild(flipG);
  flipG.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 26, ry: 4, fill: "#000", opacity: 0.15 }));
  const earB = el("g", {}, [P("M0,0 C-6,-10 -10,-30 -4,-36 C2,-32 4,-14 4,0Z", cd)]);
  const earF = el("g", {}, [P("M0,0 C-6,-12 -8,-32 -1,-38 C6,-34 6,-14 5,0Z", c), P("M1,-4 C-2,-14 -3,-28 0,-32 C3,-28 3,-14 3,-4Z", "#f6b9b9")]);
  flipG.appendChild(el("g", { transform: "translate(14,-34)" }, [earB]));
  flipG.appendChild(el("circle", { cx: -24, cy: -16, r: 7, fill: "#ffffff" }));
  flipG.appendChild(P("M-24,0 C-30,-14 -22,-32 -2,-32 C14,-32 20,-22 18,-8 L14,0Z", c));
  flipG.appendChild(P("M-20,-4 C-24,-16 -16,-24 -6,-20 C-2,-12 -6,-4 -10,0Z", cd, { opacity: 0.45 }));
  flipG.appendChild(P("M6,0 L10,-12 L14,-12 L13,0Z", cl));
  flipG.appendChild(el("ellipse", { cx: -10, cy: -1, rx: 9, ry: 3.5, fill: cl }));
  flipG.appendChild(el("circle", { cx: 18, cy: -30, r: 11, fill: c }));
  flipG.appendChild(el("ellipse", { cx: 23, cy: -25, rx: 6, ry: 4.5, fill: cl }));
  flipG.append(...eye(21, -33, 2.4));
  const nose = el("ellipse", { cx: 28.5, cy: -28, rx: 2, ry: 1.6, fill: "#e57a8a" }); flipG.appendChild(nose);
  flipG.appendChild(P("M25,-24 L34,-26 M25,-23 L34,-22", "none", { stroke: "#7a6a5a", "stroke-width": 0.6 }));
  const earFG = el("g", {}, [earF]); flipG.appendChild(earFG);
  const ph = o.phase || 0, per = o.period || 8, dist = o.hop ?? 50;
  return { g, update(t) {
    const u = frac(t / per + ph);
    const k1 = smooth(0.2, 0.3, u), k2 = smooth(0.65, 0.75, u), x = dist * (k1 - k2);
    const inHop = (u > 0.2 && u < 0.3) ? (u - 0.2) / 0.1 : (u > 0.65 && u < 0.75) ? (u - 0.65) / 0.1 : -1;
    const y = inHop >= 0 ? -abs(sin(inHop * Math.PI * 2)) * 16 : 0;
    const facing = u > 0.45 && u < 0.95 ? -1 : 1;
    mover.setAttribute("transform", `translate(${n1(x)},${n1(y)})`);
    flipG.setAttribute("transform", `scale(${facing},1)`);
    const tw = win(t, 3.1, ph, 0, 0.08), ear = tw >= 0 ? sin(tw * Math.PI * 2) * 18 : sin(t * 0.7 + ph) * 3;
    earFG.setAttribute("transform", `translate(18,-36) rotate(${n1(ear - 8)})`);
    earB.setAttribute("transform", `rotate(${n1(-ear * 0.5 - 18)})`);
    nose.setAttribute("ry", n1(1.6 + 0.6 * abs(sin(t * 9 + ph))));
  } };
}

// --- generic grazing quadruped (deer, sheep, cow, horse) ---------------------
function quadruped(o) {
  const kind = o.kind || "deer";
  const K = {
    deer: { c: "#b5733f", L: 54, H: 22, leg: 52, neck: 44, belly: "#f1dcc0", hoof: "#3a2a1e", legW: 4.5 },
    sheep: { c: "#f7f4ec", L: 40, H: 26, leg: 22, neck: 16, belly: "#e6e0d2", hoof: "#2d2a2a", legW: 5, face: "#3b3532" },
    cow: { c: "#fbfaf6", L: 58, H: 28, leg: 34, neck: 22, belly: "#efe7dc", hoof: "#3a2a1e", legW: 7 },
    horse: { c: "#a8683a", L: 58, H: 25, leg: 50, neck: 46, belly: shade("#a8683a", 0.1), hoof: "#3a2a1e", legW: 6 },
  }[kind];
  const c = o.color || K.c, cd = shade(c, kind === "sheep" ? -0.12 : -0.22), g = place(o);
  const { L, H, leg, neck, legW } = K, top = -leg - H * 2;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: L * 1.2, ry: 5, fill: "#000", opacity: 0.15 }));
  const legsD = (dx) => `M${-L * 0.7 + dx},${-leg - H * 0.6}L${-L * 0.72 + dx},0M${L * 0.62 + dx},${-leg - H * 0.6}L${L * 0.64 + dx},0`;
  const legC = kind === "sheep" ? K.face : c;
  g.appendChild(P(legsD(8), "none", { stroke: shade(legC, -0.2), "stroke-width": legW, "stroke-linecap": "round" }));
  // tail
  const tail = el("g"); g.appendChild(el("g", { transform: `translate(${-L * 0.95},${-leg - H * 1.6})` }, [tail]));
  if (kind === "cow") tail.appendChild(el("g", {}, [P(`M0,0 Q-6,${H} -4,${H * 2}`, "none", { stroke: c, "stroke-width": 3 }), el("ellipse", { cx: -4, cy: H * 2 + 4, rx: 3.5, ry: 6, fill: "#3a2a1e" })]));
  else if (kind === "horse") tail.appendChild(P(`M0,0 C-14,4 -18,${H * 1.4} -12,${H * 2.6} C-8,${H * 1.8} -2,${H} 4,4Z`, "#3b2416"));
  else if (kind === "deer") tail.appendChild(P("M0,0 C-8,-2 -10,6 -6,10 C-2,8 2,4 2,2Z", "#ffffff"));
  else tail.appendChild(el("circle", { cx: -2, cy: 4, r: 6, fill: c }));
  // body
  if (kind === "sheep") {
    const w = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; w.push([cos(a) * L * 0.8, -leg - H + sin(a) * H * 0.8, H * 0.55]); }
    g.appendChild(P(circ(w.map(([x, y, r]) => [x + 2, y + 3, r])) + ells([[2, -leg - H + 3, L * 0.85, H * 0.9]]), cd));
    g.appendChild(P(circ(w) + ells([[0, -leg - H, L * 0.85, H * 0.9]]), c));
    g.appendChild(P(circ(w.slice(4, 8).map(([x, y, r]) => [x * 0.6, y - 4, r * 0.5])), "#ffffff", { opacity: 0.8 }));
  } else {
    g.appendChild(P(`M${-L},${-leg - H * 1.2} C${-L},${top - 4} ${-L * 0.4},${top} 0,${top + 2} C${L * 0.5},${top} ${L},${top - 6} ${L * 1.02},${-leg - H * 1.3} C${L},${-leg - H * 0.3} ${L * 0.5},${-leg + 2} 0,${-leg + 2} C${-L * 0.5},${-leg + 2} ${-L},${-leg - H * 0.3} ${-L},${-leg - H * 1.2}Z`, c));
    g.appendChild(P(`M${-L * 0.7},${-leg - H * 0.25} C${-L * 0.3},${-leg + 3} ${L * 0.4},${-leg + 3} ${L * 0.7},${-leg - H * 0.3} C${L * 0.3},${-leg - H * 0.5} ${-L * 0.3},${-leg - H * 0.5} ${-L * 0.7},${-leg - H * 0.25}Z`, K.belly, { opacity: kind === "cow" ? 0 : 1 }));
    if (kind === "cow") g.appendChild(P(ells([[-L * 0.4, -leg - H * 1.3, L * 0.3, H * 0.5], [L * 0.35, -leg - H * 1.1, L * 0.22, H * 0.6], [-L * 0.85, -leg - H * 0.9, L * 0.12, H * 0.4]]), "#3a3230"));
    if (kind === "cow") g.appendChild(P(ells([[L * 0.1, -leg + 3, 8, 5]]), "#f4a9b5"));
    if (o.spots) g.appendChild(P(circ([[-L * 0.5, top + 10, 3], [-L * 0.25, top + 7, 2.6], [0, top + 9, 3], [L * 0.25, top + 7, 2.6], [-L * 0.35, top + 18, 2.4], [L * 0.1, top + 17, 2.4]]), "#fff3e0"));
  }
  g.appendChild(P(legsD(0), "none", { stroke: legC, "stroke-width": legW, "stroke-linecap": "round" }));
  g.appendChild(P(`M${-L * 0.72 - legW / 2},0h${legW}M${L * 0.64 - legW / 2},0h${legW}`, "none", { stroke: K.hoof, "stroke-width": 4 }));
  // head+neck group pivoting at shoulder
  const px = L * 0.75, py = -leg - H * 1.4, head = el("g"); g.appendChild(el("g", { transform: `translate(${px},${py})` }, [head]));
  const fc = K.face || c, hx = neck * 0.55, hy = -neck;
  if (kind !== "sheep") head.appendChild(P(`M-10,6 C-6,-${neck * 0.5} ${hx - 10},${hy + 6} ${hx - 4},${hy - 2} L${hx + 8},${hy + 6} C${hx * 0.6},${hy * 0.3} 6,6 12,10Z`, c));
  if (kind === "horse") head.appendChild(P(`M-8,2 C-6,${hy * 0.5} ${hx - 14},${hy} ${hx - 6},${hy - 6} C${hx - 16},${hy + 4} -6,${hy * 0.4} 0,8Z`, "#3b2416"));
  const earR = el("g", { transform: `translate(${hx - 2},${hy - 4})` }, [P(kind === "sheep" ? "M0,0 C-10,-2 -16,4 -14,8 C-8,8 -2,4 0,2Z" : "M0,0 C-4,-8 -2,-16 3,-20 C6,-14 6,-6 4,0Z", kind === "sheep" ? fc : cd)]);
  head.appendChild(earR);
  if (o.antlers) head.appendChild(P(`M${hx},${hy - 6} C${hx - 4},${hy - 20} ${hx - 10},${hy - 30} ${hx - 6},${hy - 42} M${hx - 3},${hy - 22} L${hx + 6},${hy - 30} M${hx - 7},${hy - 32} L${hx - 16},${hy - 38}`, "none", { stroke: "#e2cfa6", "stroke-width": 3.5, "stroke-linecap": "round" }));
  if (kind === "cow") head.appendChild(P(`M${hx - 2},${hy - 4} q-2,-10 6,-12 M${hx + 6},${hy - 4} q4,-8 10,-8`, "none", { stroke: "#e9dcc0", "stroke-width": 3, "stroke-linecap": "round" }));
  const sl = kind === "sheep" ? 18 : kind === "deer" ? 22 : 26, sh = kind === "sheep" ? 12 : kind === "cow" ? 14 : 11;
  head.appendChild(P(`M${hx - 8},${hy - sh * 0.6} C${hx},${hy - sh} ${hx + sl},${hy - sh * 0.5} ${hx + sl},${hy + sh * 0.2} C${hx + sl},${hy + sh * 0.8} ${hx + sl * 0.4},${hy + sh * 0.8} ${hx - 6},${hy + sh * 0.5} C${hx - 12},${hy + sh * 0.2} ${hx - 12},${hy - sh * 0.4} ${hx - 8},${hy - sh * 0.6}Z`, fc));
  if (kind === "sheep") head.appendChild(P(circ([[hx - 6, hy - 10, 7], [hx + 2, hy - 12, 6], [hx - 12, hy - 4, 6]]), c));
  if (kind === "cow") head.appendChild(el("ellipse", { cx: hx + sl - 4, cy: hy + 2, rx: 8, ry: 7, fill: "#f2b8c0" }));
  else head.appendChild(el("ellipse", { cx: hx + sl - 2, cy: hy, rx: 2.6, ry: 2, fill: kind === "sheep" ? "#e9a0a8" : "#2a1c14" }));
  head.append(...eye(hx + sl * 0.3, hy - sh * 0.3, 2.3));
  const ph = o.phase || 0, per = o.period || 9;
  const down = o.down ?? (kind === "deer" || kind === "horse" ? 78 : kind === "sheep" ? 45 : 55);
  return { g, update(t) {
    const u = frac(t / per + ph), up = smooth(0.05, 0.15, u) - smooth(0.45, 0.55, u);
    const chew = (1 - up) * sin(t * 6 + ph) * 3, look = up * sin(t * 0.9 + ph * 3) * 6;
    head.setAttribute("transform", `rotate(${n1(down * (1 - up) + chew - look)})`);
    tail.setAttribute("transform", `rotate(${n1(sin(t * (kind === "deer" ? 6 : 2.2) + ph * 4) * (kind === "cow" || kind === "horse" ? 14 : 20))})`);
    const tw = win(t, 3.7, ph, 0, 0.06);
    earR.setAttribute("transform", `translate(${hx - 2},${hy - 4}) rotate(${n1(tw >= 0 ? sin(tw * Math.PI * 2) * 25 : 0)})`);
  } };
}

function squirrel(o) {
  const c = o.color || "#c7642b", cl = "#f3d2a2", g = place(o);
  const tail = el("g", {}, [P("M0,0 C-26,-6 -34,-40 -18,-58 C-6,-70 14,-64 10,-50 C4,-54 -8,-54 -12,-42 C-16,-28 -6,-12 6,-6Z", c), P("M-4,-8 C-22,-14 -26,-38 -16,-52 C-22,-36 -18,-20 -4,-8Z", shade(c, 0.25), { opacity: 0.8 })]);
  g.appendChild(el("g", { transform: "translate(-6,-6)" }, [tail]));
  g.appendChild(P("M-10,0 C-14,-16 -8,-32 4,-34 C14,-32 16,-16 12,0Z", c));
  g.appendChild(P("M0,-4 C-2,-14 2,-24 8,-26 C12,-18 12,-8 9,-2Z", cl));
  const head = el("g"); g.appendChild(head);
  head.appendChild(P("M-3,-10 L-1,-20 L4,-11Z", c));
  head.appendChild(el("ellipse", { cx: 4, cy: -4, rx: 10, ry: 8.5, fill: c }));
  head.appendChild(el("ellipse", { cx: 9, cy: -1, rx: 5, ry: 4, fill: cl }));
  head.append(...eye(6, -6, 2));
  head.appendChild(el("circle", { cx: 13.5, cy: -2.5, r: 1.6, fill: "#3a2018" }));
  g.appendChild(el("ellipse", { cx: 11, cy: -18, rx: 4, ry: 5, fill: "#8a5a2a" }));
  g.appendChild(P("M8,-22 h6", "none", { stroke: "#5a3a1a", "stroke-width": 2 }));
  g.appendChild(P("M6,-16 C10,-14 14,-16 14,-20", "none", { stroke: c, "stroke-width": 4, "stroke-linecap": "round" }));
  const ph = o.phase || 0;
  return { g, update(t) {
    const f = win(t, 2.6, ph, 0, 0.18), ang = f >= 0 ? sin(f * Math.PI * 3) * 14 : sin(t + ph) * 2;
    tail.setAttribute("transform", `rotate(${n1(ang)})`);
    head.setAttribute("transform", `translate(4,-30) rotate(${n1(sin(t * 9 + ph) * (f >= 0 ? 0 : 3))})`);
  } };
}

function duck(o) {
  const kind = o.kind || "mallard", s = o.s || 1;
  const bodyC = kind === "duckling" ? "#ffd93b" : kind === "white" ? "#fbfbf6" : "#9c8a74";
  const headC = kind === "mallard" ? "#1f7a4a" : bodyC;
  const inner = el("g"), bob = el("g"), rip = [];
  for (let i = 0; i < 2; i++) { const e = el("ellipse", { cx: 0, cy: 1, rx: 30, ry: 5, fill: "none", stroke: "#ffffff", "stroke-width": 1.6 }); inner.appendChild(e); rip.push(e); }
  inner.appendChild(bob);
  bob.appendChild(P("M-26,-6 C-30,-16 -26,-18 -20,-14 C-6,-20 16,-18 20,-6 C20,2 12,4 0,4 C-14,4 -24,2 -26,-6Z", bodyC));
  if (kind === "mallard") { bob.appendChild(P("M-14,-14 C-4,-17 8,-16 12,-8 C2,-10 -8,-9 -14,-14Z", "#6b5a48")); bob.appendChild(P("M-22,-12 L-28,-16 L-24,-9Z", "#2a2a2a")); bob.appendChild(P("M10,-6 C14,-14 18,-16 16,-6Z", "#7a5030")); }
  else bob.appendChild(P("M-14,-12 C-4,-16 6,-14 10,-8 C2,-9 -8,-8 -14,-12Z", shade(bodyC, -0.15)));
  bob.appendChild(P("M8,-10 C6,-20 10,-28 16,-28 C24,-28 26,-20 22,-14 L20,-6Z", headC));
  if (kind === "mallard") bob.appendChild(P("M10,-13 L21,-11", "none", { stroke: "#fff", "stroke-width": 2 }));
  bob.appendChild(P("M23,-22 C30,-22 33,-20 33,-18 C30,-17 26,-17 23,-17Z", kind === "mallard" ? "#e3c13a" : "#f39a1e"));
  bob.append(...eye(19, -23, 1.8));
  inner.appendChild(P("M-26,2 C-10,6 10,6 22,2", "none", { stroke: "#ffffff", "stroke-width": 1.5, opacity: 0.7 }));
  const g = el("g", {}, [inner]), ph = o.phase || 0, A = o.range ?? 120, w = o.speed || 0.12;
  return { g, update(t) {
    const p = t * w + ph, x = o.x + A * sin(p), dir = cos(p) >= 0 ? 1 : -1;
    inner.setAttribute("transform", `translate(${n1(x)},${o.y}) scale(${s * dir},${s})`);
    bob.setAttribute("transform", `translate(0,${n1(sin(t * 2.4 + ph * 5) * 1.2)}) rotate(${n1(sin(t * 1.8 + ph) * 3)})`);
    rip.forEach((e, i) => { const u = frac(t / 2.2 + i / 2 + ph); e.setAttribute("rx", n1(22 + u * 34)); e.setAttribute("ry", n1(3 + u * 5)); e.setAttribute("opacity", n1((1 - u) * 0.6 * 100) / 100); e.setAttribute("cx", n1(-10 - u * 18)); });
  } };
}

function fish(o) {
  const c = o.color || "#ff8a3d";
  const f = el("g", {}, [P("M-16,0 C-8,-9 10,-9 16,0 C10,9 -8,9 -16,0Z M-14,0 L-26,-8 L-24,0 L-26,8Z", c), el("circle", { cx: 9, cy: -2, r: 1.8, fill: "#1d1410" }), P("M-2,-6 Q2,0 -2,6", "none", { stroke: shade(c, -0.25), "stroke-width": 1.2 })]);
  const sp = [0, 1].map(() => el("ellipse", { rx: 10, ry: 3, fill: "none", stroke: "#ffffff", "stroke-width": 2 }));
  const drops = P(circ([[-6, -6, 2], [4, -10, 2.4], [10, -4, 1.8], [-10, -2, 1.6]]), "#ffffff");
  const g = el("g", {}, [...sp, drops, f]); const per = o.period || 6, ph = o.phase || 0, dir = o.dir || 1, s = o.s || 1;
  return { g, update(t) {
    const u = frac(t / per + ph), j = u / 0.22, jj = clamp(j);
    const fx = o.x + jj * 90 * dir, fy = o.y - Math.sin(jj * Math.PI) * 70;
    f.setAttribute("transform", `translate(${n1(fx)},${n1(fy)}) scale(${s * dir},${s}) rotate(${n1(-70 + jj * 140)})`);
    f.setAttribute("opacity", j > 0.04 && j < 0.96 ? 1 : 0);
    sp.forEach((e, i) => { const k = (u - (i ? 0.22 : 0.02)) / 0.2; const on = k >= 0 && k <= 1; const kk = clamp(k); e.setAttribute("opacity", on ? n1((1 - k) * 0.8) : 0); e.setAttribute("cx", o.x + (i ? 90 * dir : 0)); e.setAttribute("cy", o.y); e.setAttribute("rx", n1(8 + kk * 26)); e.setAttribute("ry", n1(2 + kk * 5)); });
    const dk = (u - 0.22) / 0.1; drops.setAttribute("opacity", dk >= 0 && dk <= 1 ? n1(1 - dk) : 0);
    drops.setAttribute("transform", `translate(${o.x + 90 * dir},${n1(o.y - 8 - (dk >= 0 ? sin(dk * Math.PI) * 12 : 0))})`);
  } };
}

function catSleeping(o) {
  const c = o.color || "#f0a24a", cd = shade(c, -0.2), g = place(o);
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 60, ry: 7, fill: "#000", opacity: 0.18 }));
  const tail = el("g", {}, [P("M0,0 C14,6 30,4 36,-6 C40,-12 36,-18 32,-14 C30,-6 18,-4 0,-6Z", c), P("M30,-10 C34,-16 38,-14 37,-8 C35,-6 32,-6 30,-10Z", cd)]);
  g.appendChild(el("g", { transform: "translate(34,-4)" }, [tail]));
  const body = el("g"); g.appendChild(body);
  body.appendChild(P("M-50,0 C-56,-26 -30,-44 0,-44 C30,-44 50,-30 46,0Z", c));
  body.appendChild(P("M-20,-40 C-14,-30 -16,-20 -22,-14 M0,-44 C6,-32 4,-20 -2,-12 M20,-40 C24,-30 22,-20 18,-14", "none", { stroke: cd, "stroke-width": 4, "stroke-linecap": "round" }));
  body.appendChild(el("ellipse", { cx: -20, cy: -2, rx: 22, ry: 6, fill: shade(c, 0.4) }));
  const head = el("g", { transform: "translate(-44,-16)" }, [
    P("M-14,-10 L-12,-30 L-2,-16Z M8,-14 L14,-32 L18,-12Z", c), P("M-11,-14 L-10,-24 L-5,-16Z M10,-15 L14,-26 L15,-14Z", "#f6b9b9"),
    el("ellipse", { cx: 2, cy: 0, rx: 22, ry: 17, fill: c }), el("ellipse", { cx: -2, cy: 8, rx: 10, ry: 7, fill: shade(c, 0.45) }),
    P("M-12,-2 q5,4 10,0 M6,-2 q5,4 10,0", "none", { stroke: "#4a2a14", "stroke-width": 2, "stroke-linecap": "round" }),
    el("ellipse", { cx: 2, cy: 4, rx: 2.6, ry: 1.8, fill: "#e57a8a" }),
    P("M-18,6 L-30,4 M-18,9 L-30,11 M20,6 L32,4 M20,9 L32,11", "none", { stroke: "#7a5a3a", "stroke-width": 0.8 }),
  ]);
  body.appendChild(head);
  const z = el("text", { x: -40, y: -60, "font-size": 22, "font-weight": 700, fill: "#ffffff", "font-family": "sans-serif" }); z.textContent = "z";
  const z2 = z.cloneNode(true); z2.textContent = "Z"; g.appendChild(z); g.appendChild(z2);
  const ph = o.phase || 0;
  return { g, update(t) {
    const br = sin(t * 1.6 + ph);
    body.setAttribute("transform", `translate(0,0) scale(1,${n1((1 + br * 0.025) * 1000) / 1000})`);
    tail.setAttribute("transform", `rotate(${n1(sin(t * 0.9 + ph) * 16 + sin(t * 2.3) * 5)})`);
    [z, z2].forEach((e, i) => { const u = frac(t / 3 + i * 0.5); e.setAttribute("transform", `translate(${n1(u * 26 + sin(u * 6) * 4)},${n1(-u * 50)})`); e.setAttribute("opacity", n1(Math.min(u * 5, (1 - u) * 2, 1) * 0.85)); });
  } };
}

function owl(o) {
  const c = o.color || "#8a5f3c", cl = "#e9d2ae", g = place(o), head = el("g");
  g.appendChild(P("M-18,0 C-24,-20 -20,-46 0,-48 C20,-46 24,-20 18,0Z", c));
  g.appendChild(P("M-11,-4 C-14,-18 -10,-34 0,-34 C10,-34 14,-18 11,-4Z", cl));
  g.appendChild(P("M-6,-28 q3,3 6,0 q3,3 6,0 M-8,-20 q3,3 6,0 q3,3 6,0 q3,3 6,0 M-6,-12 q3,3 6,0 q3,3 6,0", "none", { stroke: shade(c, -0.1), "stroke-width": 1.3 }));
  g.appendChild(P("M-20,-12 C-26,-24 -22,-38 -16,-40 C-18,-28 -16,-18 -12,-8Z M20,-12 C26,-24 22,-38 16,-40 C18,-28 16,-18 12,-8Z", shade(c, -0.18)));
  g.appendChild(P("M-8,0 l-3,5 M-6,0 l0,5 M-4,0 l3,5 M8,0 l-3,5 M6,0 l0,5 M4,0 l3,5", "none", { stroke: "#e0a020", "stroke-width": 1.6 }));
  g.appendChild(el("g", { transform: "translate(0,-50)" }, [head]));
  head.appendChild(P("M-22,-6 L-24,-28 L-12,-20 C-4,-24 4,-24 12,-20 L24,-28 L22,-6 C22,10 12,16 0,16 C-12,16 -22,10 -22,-6Z", c));
  head.appendChild(P(circ([[-9, -4, 10], [9, -4, 10]]), cl));
  head.appendChild(P(circ([[-9, -4, 6.5], [9, -4, 6.5]]), "#ffcf2e"));
  head.appendChild(P(circ([[-9, -4, 3.6], [9, -4, 3.6]]), "#1d1410"));
  head.appendChild(P(circ([[-7.8, -5.4, 1.3], [10.2, -5.4, 1.3]]), "#fff"));
  const lids = el("g", {}, [P(circ([[-9, -4, 7.2], [9, -4, 7.2]]), c)]); head.appendChild(lids);
  head.appendChild(P("M-3,2 L0,9 L3,2Z", "#e0a020"));
  const ph = o.phase || 0;
  return { g, update(t) {
    const b = win(t, 3.4, ph, 0, 0.05), lid = b >= 0 ? sin(b * Math.PI) : (win(t, 11, ph, 0.5, 0.62) >= 0 ? 0.55 : 0);
    lids.setAttribute("transform", `translate(0,-4) scale(1,${n1(Math.max(0.01, lid) * 100) / 100}) translate(0,4)`);
    const turn = win(t, 9, ph, 0.2, 0.45), rot = turn >= 0 ? sin(turn * Math.PI) * 18 : 0;
    head.setAttribute("transform", `rotate(${n1(rot)} 0 10) translate(${n1(rot * 0.15)},0)`);
  } };
}

function frog(o) {
  const c = o.color || "#5cb83a", cd = shade(c, -0.2), g = place(o), body = el("g");
  g.appendChild(body);
  body.appendChild(P("M-16,0 C-20,-10 -12,-20 0,-20 C12,-20 20,-10 16,0Z", c));
  body.appendChild(P("M-18,0 C-24,-2 -26,-10 -18,-10 C-14,-8 -12,-4 -10,0Z M18,0 C24,-2 26,-10 18,-10 C14,-8 12,-4 10,0Z", cd));
  const throat = el("ellipse", { cx: 4, cy: -6, rx: 8, ry: 5, fill: "#f2f0b0" }); body.appendChild(throat);
  body.appendChild(P(circ([[-8, -19, 6], [8, -19, 6]]), c));
  body.appendChild(P(circ([[-8, -20, 4], [8, -20, 4]]), "#fff"));
  body.appendChild(P(circ([[-7, -20, 2.2], [9, -20, 2.2]]), "#1d1410"));
  const lids = P(circ([[-8, -20, 4.4], [8, -20, 4.4]]), c); body.appendChild(lids);
  body.appendChild(P("M-6,-12 Q0,-8 6,-12", "none", { stroke: shade(c, -0.4), "stroke-width": 1.4 }));
  const ph = o.phase || 0;
  return { g, update(t) {
    const pf = win(t, 2.4, ph, 0, 0.3), k = pf >= 0 ? 1 + sin(pf * Math.PI) * 0.9 : 1;
    throat.setAttribute("rx", n1(8 * k)); throat.setAttribute("ry", n1(5 * k)); throat.setAttribute("cy", n1(-6 + (k - 1) * 3));
    const b = win(t, 4.1, ph, 0, 0.05); lids.setAttribute("opacity", b >= 0 ? 1 : 0);
    const hp = win(t, 13, ph, 0.5, 0.56); body.setAttribute("transform", `translate(0,${n1(hp >= 0 ? -sin(hp * Math.PI) * 24 : 0)})`);
  } };
}

function snail(o) {
  const g = place(o), inner = el("g"), ant = el("g"); g.appendChild(inner);
  inner.appendChild(P("M-18,0 C-18,-6 10,-6 20,-4 C26,-4 28,0 24,0Z", o.body || "#cdb59a"));
  inner.appendChild(el("g", { transform: "translate(20,-4)" }, [ant]));
  ant.appendChild(P("M0,0 L4,-12 M-2,0 L-2,-11", "none", { stroke: o.body || "#cdb59a", "stroke-width": 1.8 }));
  ant.appendChild(P(circ([[4, -12, 1.6], [-2, -11, 1.4]]), "#3a2a1e"));
  inner.appendChild(el("circle", { cx: -2, cy: -12, r: 12, fill: o.shell || "#c8743a" }));
  inner.appendChild(P("M-2,-12 m0,0 a3,3 0 1 1 3,3 a6,6 0 1 1 -6,-7 a9,9 0 1 1 10,9", "none", { stroke: shade(o.shell || "#c8743a", -0.3), "stroke-width": 1.6 }));
  const ph = o.phase || 0;
  return { g, update(t) {
    const p = t * 0.05 + ph, x = sin(p) * 30, dir = cos(p) >= 0 ? 1 : -1;
    inner.setAttribute("transform", `translate(${n1(x)},0) scale(${dir},1)`);
    ant.setAttribute("transform", `translate(20,-4) rotate(${n1(sin(t * 2 + ph) * 10)})`);
  } };
}

Object.assign(X, { bird, flock, perchedBird, butterfly, dragonfly, bee, fireflies, rabbit, quadruped, squirrel, duck, fish, catSleeping, owl, frog, snail });
})();

// ========================================================== BUILT THINGS ==
(function () {
const X = window.Props, { el, P, shade, rng, circ, ells, place, frac, clamp, smooth, win, n1, TAU } = X;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;

function smoke(x, y, o = {}) {
  const g = el("g"), puffs = [], n = o.n || 6, c = o.color || "#c9cbd2";
  for (let i = 0; i < n; i++) { const p = el("circle", { r: 9, fill: c }); g.appendChild(p); puffs.push(p); }
  const per = o.period || 4.5, rise = o.rise || 120, drift = o.drift ?? 40;
  return { g, update(t) {
    puffs.forEach((p, i) => {
      const u = frac(t / per + i / n);
      p.setAttribute("transform", `translate(${n1(x + u * drift + sin(u * 7 + i) * 5)},${n1(y - u * rise)}) scale(${n1((0.5 + u * 1.6) * 100) / 100})`);
      p.setAttribute("opacity", n1(Math.min(u * 6, 1) * (1 - u) * (o.op || 0.75) * 100) / 100);
    });
  } };
}

function cottage(o) {
  const r = rng(o.seed || 31), g = place(o), W = o.w || 120, H = o.h || 80;
  const wall = o.wall || "#f6e7c8", roof = o.roof || "#c4553a", timber = o.timber || "#7a4f2e", rd = shade(roof, -0.2);
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: W * 0.7, ry: 6, fill: "#000", opacity: 0.15 }));
  const cx = W * 0.22, top = -H - W * 0.5;
  g.appendChild(el("rect", { x: cx - 9, y: top + 6, width: 18, height: 50, fill: "#a6766a" }));
  g.appendChild(P(`M${cx - 9},${top + 14}h18M${cx - 9},${top + 26}h18M${cx},${top + 14}v12M${cx - 4},${top + 26}v12`, "none", { stroke: "#7d5248", "stroke-width": 1.2 }));
  g.appendChild(el("rect", { x: cx - 12, y: top + 2, width: 24, height: 6, fill: "#7d5248" }));
  g.appendChild(el("rect", { x: -W / 2, y: -H, width: W, height: H, fill: wall }));
  g.appendChild(el("rect", { x: W * 0.15, y: -H, width: W * 0.35, height: H, fill: shade(wall, -0.08) }));
  g.appendChild(el("rect", { x: -W / 2, y: -10, width: W, height: 10, fill: "#9a9a92" }));
  let st = ""; for (let i = 0; i < 8; i++) st += `M${n1(-W / 2 + i * W / 8)},-10v10`; g.appendChild(P(st + `M${-W / 2},-5h${W}`, "none", { stroke: "#77776f", "stroke-width": 1 }));
  if (o.timbered !== false) g.appendChild(P(`M${-W / 2 + 3},${-H}V-10M${W / 2 - 3},${-H}V-10M${-W / 2},${-H + 4}H${W / 2}M${-W / 2},${-H * 0.5}H${W / 2}M${-W / 2 + 3},${-H * 0.5}L${-W * 0.25},${-H + 4}M${W / 2 - 3},${-H * 0.5}L${W * 0.25},${-H + 4}`, "none", { stroke: timber, "stroke-width": 4 }));
  // roof
  g.appendChild(P(`M${-W / 2 - 12},${-H + 6} L0,${top} L${W / 2 + 12},${-H + 6}Z`, roof));
  g.appendChild(P(`M0,${top} L${W / 2 + 12},${-H + 6} L${W * 0.1},${-H + 6}Z`, rd));
  let tiles = ""; for (let k = 1; k < 5; k++) { const y = top + (k / 5) * (W * 0.5 + 6), hw = (W / 2 + 12) * (k / 5); for (let x = -hw; x < hw; x += 10) tiles += `M${n1(x)},${n1(y)}q5,5 10,0`; }
  g.appendChild(P(tiles, "none", { stroke: shade(roof, -0.32), "stroke-width": 1.2, opacity: 0.7 }));
  g.appendChild(P(`M${-W / 2 - 14},${-H + 8} L0,${top - 3} L${W / 2 + 14},${-H + 8}`, "none", { stroke: shade(roof, -0.4), "stroke-width": 4, "stroke-linejoin": "round" }));
  // round attic window
  g.appendChild(el("circle", { cx: 0, cy: top + W * 0.3, r: 8, fill: "#f3d27a", stroke: timber, "stroke-width": 3 }));
  // door
  const dx = o.doorX ?? -W * 0.22;
  g.appendChild(P(`M${dx - 12},-10 V${-H * 0.55} A12,12 0 0 1 ${dx + 12},${-H * 0.55} V-10Z`, o.door || "#8a4f2a", { stroke: shade(o.door || "#8a4f2a", -0.35), "stroke-width": 2 }));
  g.appendChild(P(`M${dx - 6},-12V${-H * 0.55}M${dx},-12V${-H * 0.6}M${dx + 6},-12V${-H * 0.55}`, "none", { stroke: shade(o.door || "#8a4f2a", -0.3), "stroke-width": 1 }));
  g.appendChild(el("circle", { cx: dx + 7, cy: -H * 0.32, r: 1.8, fill: "#ffd84d" }));
  g.appendChild(el("rect", { x: dx - 15, y: -10, width: 30, height: 4, fill: "#8a8a82" }));
  // windows with shutters + flower boxes
  const wx = o.winX || [W * 0.22];
  for (const x of wx) {
    const y = -H * 0.72;
    g.appendChild(el("rect", { x: x - 11, y, width: 22, height: 22, fill: o.glass || "#8fcbe8", stroke: timber, "stroke-width": 2.5 }));
    g.appendChild(P(`M${x},${y}v22M${x - 11},${y + 11}h22`, "none", { stroke: timber, "stroke-width": 1.6 }));
    g.appendChild(P(`M${x - 6},${y + 3}l-3,6`, "none", { stroke: "#fff", "stroke-width": 1.5, opacity: 0.8 }));
    g.appendChild(el("rect", { x: x - 19, y, width: 7, height: 22, fill: o.shutter || "#3f7fb5" }));
    g.appendChild(el("rect", { x: x + 12, y, width: 7, height: 22, fill: o.shutter || "#3f7fb5" }));
    g.appendChild(el("rect", { x: x - 14, y: y + 22, width: 28, height: 6, fill: "#8a5a32" }));
    const fl = []; for (let i = 0; i < 6; i++) fl.push([x - 11 + i * 4.4, y + 20 - r() * 3, 2.6]);
    g.appendChild(P(circ(fl.map(([a, b]) => [a, b + 2, 3])), "#4f9e3f"));
    g.appendChild(P(circ(fl), ["#ff6fa3", "#ffd84d", "#ff5c5c"][Math.floor(r() * 3)]));
  }
  const res = { g };
  if (o.smoke !== false) { const sm = smoke(cx, top, o.smokeOpt); g.appendChild(sm.g); res.update = sm.update; }
  return res;
}

function windmill(o) {
  const g = place(o), H = o.h || 200, wall = o.wall || "#efe3cc";
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 60, ry: 8, fill: "#000", opacity: 0.15 }));
  g.appendChild(P(`M-40,0 L-26,${-H} L26,${-H} L40,0Z`, wall));
  g.appendChild(P(`M8,0 L10,${-H} L26,${-H} L40,0Z`, shade(wall, -0.1)));
  let br = ""; for (let i = 1; i < 10; i++) { const y = -i * H / 10, hw = 40 - 14 * (i / 10); for (let x = -hw + ((i % 2) * 8); x < hw - 4; x += 16) br += `M${n1(x)},${n1(y)}h8`; }
  g.appendChild(P(br, "none", { stroke: shade(wall, -0.25), "stroke-width": 1.4 }));
  g.appendChild(P(`M-12,0 V-26 A12,12 0 0 1 12,-26 V0Z`, "#7a4a2a"));
  g.appendChild(P(`M-8,${-H * 0.55} V${-H * 0.62} A8,8 0 0 1 8,${-H * 0.62} V${-H * 0.55}Z M-6,${-H * 0.85} V${-H * 0.9} A6,6 0 0 1 6,${-H * 0.9} V${-H * 0.85}Z`, "#3c4d80"));
  g.appendChild(el("rect", { x: -32, y: -H * 0.4, width: 64, height: 6, fill: "#7a4a2a" }));
  g.appendChild(P(`M-34,${-H} C-34,${-H - 46} 34,${-H - 46} 34,${-H}Z`, o.roof || "#a64532"));
  g.appendChild(P(`M-34,${-H} C-34,${-H - 46} 34,${-H - 46} 34,${-H}`, "none", { stroke: shade(o.roof || "#a64532", -0.3), "stroke-width": 3 }));
  const blades = el("g"), hy = -H - 14;
  for (let k = 0; k < 4; k++) {
    const b = el("g", { transform: `rotate(${k * 90})` });
    b.appendChild(el("rect", { x: -2.5, y: -H * 0.75, width: 5, height: H * 0.75, fill: "#6b4428" }));
    b.appendChild(el("rect", { x: 3, y: -H * 0.72, width: 22, height: H * 0.58, fill: o.sail || "#f6f1e4", opacity: 0.95 }));
    let lat = ""; for (let i = 0; i <= 6; i++) lat += `M3,${n1(-H * 0.72 + i * H * 0.58 / 6)}h22`;
    b.appendChild(P(lat + `M14,${-H * 0.72}v${H * 0.58}M25,${-H * 0.72}v${H * 0.58}`, "none", { stroke: "#8a6a48", "stroke-width": 1.4 }));
    blades.appendChild(b);
  }
  blades.appendChild(el("circle", { r: 8, fill: "#5a3a20" })); blades.appendChild(el("circle", { r: 3, fill: "#c9a46a" }));
  const bg = el("g", {}, [blades]); g.appendChild(bg);
  const sp = o.speed ?? 30;
  return { g, update(t) { blades.setAttribute("transform", `translate(0,${hy}) rotate(${n1(t * sp) % 360})`); } };
}

function fence(o) {
  const g = el("g"), c = o.color || "#a8784a", cd = shade(c, -0.3), n = o.n || 8, h = o.h || 40;
  const [x0, y0] = o.from, [x1, y1] = o.to;
  let posts = "", tops = "";
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, s = o.persp ? 1 + (o.persp - 1) * u : 1; posts += `M${n1(x - 3.5 * s)},${n1(y)}v${n1(-h * s)}l${n1(3.5 * s)},${n1(-5 * s)}l${n1(3.5 * s)},${n1(5 * s)}v${n1(h * s)}Z`; tops += `M${n1(x + 1 * s)},${n1(y - h * s)}v${n1(h * s)}`; }
  const s1 = o.persp || 1;
  const rail = (k) => `M${x0},${n1(y0 - h * k)}L${x1},${n1(y1 - h * k * s1)}`;
  g.appendChild(P(rail(0.72) + rail(0.3), "none", { stroke: cd, "stroke-width": 6 * Math.sqrt(s1) }));
  g.appendChild(P(rail(0.75) + rail(0.33), "none", { stroke: c, "stroke-width": 4.5 * Math.sqrt(s1) }));
  g.appendChild(P(posts, c, { stroke: cd, "stroke-width": 1.2 }));
  g.appendChild(P(tops, "none", { stroke: cd, "stroke-width": 1, opacity: 0.5 }));
  return { g };
}

function stoneBridge(o) {
  const g = place(o), W = o.w || 220, H = o.h || 60, c = o.color || "#b9b0a2", cd = shade(c, -0.25);
  g.appendChild(P(`M${-W / 2},0 L${-W / 2},${-H} Q0,${-H - 18} ${W / 2},${-H} L${W / 2},0 L${W * 0.32},0 A${W * 0.32},${H * 0.75} 0 0 0 ${-W * 0.32},0Z`, c));
  let st = ""; const r = rng(o.seed || 9);
  for (let row = 0; row < 4; row++) { const y = -H + 6 + row * (H / 4); for (let x = -W / 2 + (row % 2) * 12; x < W / 2 - 10; x += 22 + r() * 6) st += `M${n1(x)},${n1(y)}h${n1(14 + r() * 6)}`; }
  g.appendChild(P(st, "none", { stroke: cd, "stroke-width": 1.4, opacity: 0.6 }));
  let arch = ""; for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI, x = cos(a) * W * 0.32, y = -sin(a) * H * 0.75; arch += `M${n1(x)},${n1(y)}L${n1(x * 1.15)},${n1(y * 1.18 - 3)}`; }
  g.appendChild(P(arch, "none", { stroke: cd, "stroke-width": 2 }));
  g.appendChild(P(`M${-W / 2 - 4},${-H} Q0,${-H - 18} ${W / 2 + 4},${-H} L${W / 2 + 4},${-H - 16} Q0,${-H - 34} ${-W / 2 - 4},${-H - 16}Z`, shade(c, 0.1)));
  let ba = ""; for (let i = 0; i <= 12; i++) { const x = -W / 2 + (i / 12) * W, y = -H - 16 - (1 - ((2 * i / 12) - 1) ** 2) * 17; ba += `M${n1(x)},${n1(y + 16)}V${n1(y)}`; }
  g.appendChild(P(ba, "none", { stroke: cd, "stroke-width": 1.2, opacity: 0.6 }));
  return { g };
}

// animated flowing lines for water: array of path strings
function waterFlow(paths, o = {}) {
  const g = el("g"), ls = [];
  paths.forEach((d, i) => { const l = P(d, "none", { stroke: o.color || "#ffffff", "stroke-width": o.width || 2.5, "stroke-linecap": "round", opacity: o.op || 0.6, "stroke-dasharray": o.dash || "26 60" }); g.appendChild(l); ls.push([l, i]); });
  const sp = o.speed || 40;
  return { g, update(t) { for (const [l, i] of ls) l.setAttribute("stroke-dashoffset", n1(-((t * sp * (1 + (i % 3) * 0.2) + i * 37) % 860))); } };
}

function sparkles(o) {
  const g = el("g"), r = rng(o.seed || 41), items = [];
  for (let i = 0; i < (o.n || 12); i++) { const s = P("M0,-5 L1.2,-1.2 L5,0 L1.2,1.2 L0,5 L-1.2,1.2 L-5,0 L-1.2,-1.2Z", o.color || "#ffffff"); const x = o.x0 + r() * (o.x1 - o.x0), y = o.y0 + r() * (o.y1 - o.y0); s.setAttribute("transform", `translate(${n1(x)},${n1(y)})`); g.appendChild(s); items.push([s, x, y, r() * 9, 0.6 + r()]); }
  return { g, update(t) { for (const [s, x, y, ph, sp] of items) { const k = Math.max(0, sin(t * 2 * sp + ph)); s.setAttribute("opacity", n1(k * k * 100) / 100); s.setAttribute("transform", `translate(${n1(x)},${n1(y)}) scale(${n1((0.3 + k * 0.9) * 100) / 100})`); } } };
}

function well(o) {
  const g = place(o), st = "#a8a196";
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 46, ry: 7, fill: "#000", opacity: 0.15 }));
  g.appendChild(P("M-36,0 V-36 H36 V0Z", st));
  let s = ""; for (let row = 0; row < 3; row++) for (let x = -36 + (row % 2) * 9; x < 36; x += 18) s += `M${x},${-36 + row * 12}h18v12h-18Z`;
  g.appendChild(P(s, "none", { stroke: shade(st, -0.3), "stroke-width": 1.2 }));
  g.appendChild(el("ellipse", { cx: 0, cy: -36, rx: 36, ry: 7, fill: "#3a3530" }));
  g.appendChild(P("M-30,-36 V-90 M30,-36 V-90", "none", { stroke: "#7a4f2e", "stroke-width": 6 }));
  g.appendChild(P("M-44,-84 L0,-112 L44,-84Z", "#b5523a"));
  g.appendChild(P("M-30,-74 H30", "none", { stroke: "#5a3a20", "stroke-width": 4 }));
  g.appendChild(P("M4,-74 V-52", "none", { stroke: "#8a7a5a", "stroke-width": 1.4 }));
  g.appendChild(P("M-3,-52 h14 l-2,12 h-10Z", "#8a5a32"));
  return { g };
}

function lantern(o) {
  const g = place(o), glow = el("circle", { cx: 0, cy: -o.h || -120, r: 40, fill: o.glow || "#ffd76a", opacity: 0.25 });
  const h = o.h || 120;
  g.appendChild(P(`M-2,0 V${-h + 10} M-2,${-h + 10} h18`, "none", { stroke: "#3a3a3a", "stroke-width": 4 }));
  g.appendChild(glow); glow.setAttribute("cy", -h + 24); glow.setAttribute("cx", 16);
  g.appendChild(P(`M8,${-h + 14} h16 l-2,22 h-12Z`, "#ffe08a", { stroke: "#3a3a3a", "stroke-width": 2 }));
  const fl = el("ellipse", { cx: 16, cy: -h + 26, rx: 3, ry: 5, fill: "#ff9a2a" }); g.appendChild(fl);
  g.appendChild(P(`M6,${-h + 14} L16,${-h + 6} L26,${-h + 14}Z`, "#3a3a3a"));
  const ph = o.phase || 0;
  return { g, update(t) { const k = 1 + 0.15 * sin(t * 11 + ph) + 0.08 * sin(t * 23 + ph); glow.setAttribute("opacity", n1(0.22 * k * 100) / 100); fl.setAttribute("ry", n1(5 * k)); } };
}

function signpost(o) {
  const g = place(o), c = "#9a6a3e";
  g.appendChild(el("rect", { x: -4, y: -90, width: 8, height: 90, fill: c }));
  g.appendChild(P("M-4,-86 H40 L50,-78 L40,-70 H-4Z", shade(c, 0.15), { stroke: shade(c, -0.3), "stroke-width": 1.5 }));
  g.appendChild(P("M4,-64 H-36 L-46,-56 L-36,-48 H4Z", shade(c, 0.1), { stroke: shade(c, -0.3), "stroke-width": 1.5 }));
  g.appendChild(P("M4,-78 h28 M-30,-56 h26", "none", { stroke: shade(c, -0.4), "stroke-width": 2 }));
  return { g };
}

function cart(o) {
  const g = place(o), c = "#a8743e", cd = shade(c, -0.3);
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 70, ry: 6, fill: "#000", opacity: 0.15 }));
  g.appendChild(P("M-60,-30 H50 L56,-62 H-66Z", c, { stroke: cd, "stroke-width": 2 }));
  g.appendChild(P("M-62,-42 H52 M-64,-52 H54 M-30,-30 V-62 M10,-30 V-62", "none", { stroke: cd, "stroke-width": 1.5 }));
  g.appendChild(P("M50,-36 L110,-30", "none", { stroke: cd, "stroke-width": 4 }));
  if (o.load) g.appendChild(P(circ([[-44, -66, 10], [-24, -70, 11], [-4, -68, 10], [16, -70, 11], [34, -66, 10], [-34, -78, 9], [-12, -80, 10], [10, -80, 9], [26, -78, 8]]), o.load));
  for (const x of [-34, 30]) { g.appendChild(el("circle", { cx: x, cy: -20, r: 20, fill: "none", stroke: "#6b4428", "stroke-width": 5 })); g.appendChild(P(`M${x - 20},-20h40M${x},-40v40M${x - 14},-34l28,28M${x + 14},-34l-28,28`, "none", { stroke: "#6b4428", "stroke-width": 2 })); g.appendChild(el("circle", { cx: x, cy: -20, r: 4, fill: "#4a2e18" })); }
  return { g };
}

function haystack(o) {
  const g = place(o), c = o.color || "#e8c35a";
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 50, ry: 6, fill: "#000", opacity: 0.15 }));
  g.appendChild(P("M-46,0 C-50,-40 -26,-70 0,-70 C26,-70 50,-40 46,0Z", c));
  g.appendChild(P("M10,-68 C34,-60 48,-36 46,0 L20,0 C26,-30 22,-50 10,-68Z", shade(c, -0.15)));
  let s = ""; const r = rng(o.seed || 5); for (let i = 0; i < 26; i++) { const x = -40 + r() * 80, y = -6 - r() * 58; s += `M${n1(x)},${n1(y)}l${n1((r() - 0.5) * 8)},${n1(-6 - r() * 6)}`; }
  g.appendChild(P(s, "none", { stroke: shade(c, -0.35), "stroke-width": 1.2 }));
  return { g };
}

function rock(o) {
  const g = place(o), c = o.color || "#9aa2ab", W = o.w || 60, H = o.h || 40, r = rng(o.seed || 3);
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: W * 1.1, ry: 6, fill: "#000", opacity: 0.15 }));
  g.appendChild(P(`M${-W},0 C${-W},${-H * 0.7} ${-W * 0.5},${-H} ${-W * 0.05},${-H} C${W * 0.5},${-H} ${W},${-H * 0.6} ${W},0Z`, c));
  g.appendChild(P(`M${W * 0.1},${-H} C${W * 0.6},${-H * 0.95} ${W},${-H * 0.6} ${W},0 L${W * 0.3},0 C${W * 0.5},${-H * 0.4} ${W * 0.4},${-H * 0.7} ${W * 0.1},${-H}Z`, shade(c, -0.18)));
  g.appendChild(P(`M${-W * 0.6},${-H * 0.6} C${-W * 0.4},${-H * 0.85} ${-W * 0.2},${-H * 0.9} 0,${-H * 0.88}`, "none", { stroke: shade(c, 0.3), "stroke-width": 3, "stroke-linecap": "round" }));
  g.appendChild(P(`M${-W * 0.1},${-H * 0.5} l${W * 0.15},${H * 0.2} l${-W * 0.05},${H * 0.2}`, "none", { stroke: shade(c, -0.3), "stroke-width": 1.4 }));
  if (o.moss) { const m = []; for (let i = 0; i < 9; i++) { const u = i / 8; m.push([-W * 0.8 + u * W * 1.4, -H * (0.75 + 0.2 * sin(u * Math.PI)) + 4, 6 + r() * 6]); } g.appendChild(P(circ(m), o.moss)); g.appendChild(P(circ(m.filter((_, i) => i % 2).map(([x, y, rr]) => [x - 2, y - 2, rr * 0.5])), shade(o.moss, 0.25))); }
  return { g };
}

function log(o) {
  const g = place(o), c = o.color || "#8a5a32", L = o.len || 120, R = o.r || 18;
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: L * 0.6, ry: 6, fill: "#000", opacity: 0.15 }));
  g.appendChild(P(`M${-L / 2},${-R * 2} H${L / 2} V0 H${-L / 2}Z`, c));
  g.appendChild(P(`M${-L / 2 + 10},${-R * 1.4}h${L * 0.4}M${-L / 2 + 30},${-R * 0.7}h${L * 0.5}M${-L / 2 + 20},${-R * 0.3}h${L * 0.3}`, "none", { stroke: shade(c, -0.3), "stroke-width": 2 }));
  g.appendChild(el("ellipse", { cx: L / 2, cy: -R, rx: R * 0.55, ry: R, fill: "#d9b07a" }));
  g.appendChild(el("ellipse", { cx: L / 2, cy: -R, rx: R * 0.3, ry: R * 0.55, fill: "none", stroke: "#a87a48", "stroke-width": 1.5 }));
  if (o.moss) g.appendChild(P(circ([[-L * 0.3, -R * 2, 7], [-L * 0.15, -R * 2 - 2, 9], [0, -R * 2, 6], [L * 0.2, -R * 2, 5]]), o.moss));
  return { g };
}

window.Props = Object.assign(X, { smoke, cottage, windmill, fence, stoneBridge, waterFlow, sparkles, well, lantern, signpost, cart, haystack, rock, log });
})();

// ========================================================== ROYAL PROPS ==
(function () {
const X = window.Props, { el, P, shade, rng, circ, ells, place, frac, clamp, smooth, win, n1, TAU } = X;
const sin = Math.sin, cos = Math.cos, abs = Math.abs;
const GOLD = "#e2b84f", GOLDD = "#a8812a", GOLDL = "#fbe39a";

function frame(g, x, y, w, h, b = 14) {
  g.appendChild(el("rect", { x: x - b, y: y - b, width: w + 2 * b, height: h + 2 * b, fill: GOLD, rx: 3 }));
  g.appendChild(el("rect", { x: x - b, y: y - b, width: w + 2 * b, height: h + 2 * b, fill: "none", stroke: GOLDD, "stroke-width": 2, rx: 3 }));
  g.appendChild(el("rect", { x: x - b * 0.45, y: y - b * 0.45, width: w + b * 0.9, height: h + b * 0.9, fill: "none", stroke: GOLDL, "stroke-width": 2.5 }));
  let orn = ""; for (let i = 0; i < 4; i++) { const cx = i % 2 ? x + w + b * 0.5 : x - b * 0.5, cy = i < 2 ? y - b * 0.5 : y + h + b * 0.5; orn += `M${cx - 5},${cy}a5,5 0 1 0 10,0a5,5 0 1 0 -10,0`; }
  g.appendChild(P(orn, GOLDL, { stroke: GOLDD, "stroke-width": 1 }));
  g.appendChild(P(`M${x + w / 2 - 14},${y - b} q14,-14 28,0 M${x + w / 2 - 14},${y + h + b} q14,14 28,0`, GOLD, { stroke: GOLDD, "stroke-width": 1.5 }));
}

function portrait(o) {
  const g = place(o), w = o.w || 120, h = o.h || 160, x = -w / 2, y = -h;
  frame(g, x, y, w, h, o.b || 14);
  const kind = o.kind || "king";
  if (kind === "landscape") {
    g.appendChild(el("rect", { x, y, width: w, height: h, fill: "#a9d8f2" }));
    g.appendChild(P(`M${x},${y + h * 0.65} L${x + w * 0.3},${y + h * 0.35} L${x + w * 0.5},${y + h * 0.55} L${x + w * 0.75},${y + h * 0.3} L${x + w},${y + h * 0.6} V${y + h} H${x}Z`, "#7d9cc0"));
    g.appendChild(P(`M${x},${y + h * 0.8} C${x + w * 0.3},${y + h * 0.65} ${x + w * 0.7},${y + h * 0.75} ${x + w},${y + h * 0.7} V${y + h} H${x}Z`, "#6cb357"));
    g.appendChild(el("circle", { cx: x + w * 0.78, cy: y + h * 0.18, r: w * 0.08, fill: "#fff2a8" }));
    g.appendChild(P(circ([[x + w * 0.2, y + h * 0.72, w * 0.08], [x + w * 0.26, y + h * 0.69, w * 0.07]]), "#3d8431"));
    return { g };
  }
  const bgc = o.bg || "#3c2b4e", robe = o.robe || (kind === "queen" ? "#2f6fd6" : "#b3203b"), skin = o.skin || "#f2c7a0", hair = o.hair || (kind === "queen" ? "#6b3a1e" : "#8a6a4a");
  g.appendChild(el("rect", { x, y, width: w, height: h, fill: bgc }));
  g.appendChild(el("ellipse", { cx: 0, cy: y + h * 0.4, rx: w * 0.42, ry: h * 0.42, fill: shade(bgc, 0.15) }));
  const cx = 0, hy = y + h * 0.38, hr = w * 0.17;
  if (kind === "queen") g.appendChild(P(`M${cx - hr * 1.3},${hy} C${cx - hr * 1.6},${hy + hr * 2.6} ${cx + hr * 1.6},${hy + hr * 2.6} ${cx + hr * 1.3},${hy} C${cx + hr},${hy - hr * 1.5} ${cx - hr},${hy - hr * 1.5} ${cx - hr * 1.3},${hy}Z`, hair));
  g.appendChild(P(`M${x + w * 0.1},${y + h} C${x + w * 0.12},${y + h * 0.65} ${x + w * 0.3},${y + h * 0.6} 0,${y + h * 0.6} C${x + w * 0.7},${y + h * 0.6} ${x + w * 0.88},${y + h * 0.65} ${x + w * 0.9},${y + h}Z`, robe));
  g.appendChild(P(`M${-w * 0.12},${y + h * 0.6} L0,${y + h * 0.78} L${w * 0.12},${y + h * 0.6}`, "none", { stroke: "#fff", "stroke-width": 4 }));
  g.appendChild(el("circle", { cx, cy: hy, r: hr, fill: skin }));
  if (kind === "king") g.appendChild(P(`M${cx - hr},${hy + 2} C${cx - hr},${hy + hr * 2} ${cx + hr},${hy + hr * 2} ${cx + hr},${hy + 2} C${cx + hr * 0.5},${hy + hr * 0.6} ${cx - hr * 0.5},${hy + hr * 0.6} ${cx - hr},${hy + 2}Z`, hair));
  g.appendChild(P(circ([[cx - hr * 0.38, hy - hr * 0.1, 1.8], [cx + hr * 0.38, hy - hr * 0.1, 1.8]]), "#2a1a12"));
  g.appendChild(P(`M${cx - hr * 0.3},${hy + hr * 0.35} q${hr * 0.3},${hr * 0.25} ${hr * 0.6},0`, "none", { stroke: "#a0502a", "stroke-width": 1.5 }));
  g.appendChild(P(`M${cx - hr * 0.9},${hy - hr * 0.7} L${cx - hr * 0.9},${hy - hr * 1.5} L${cx - hr * 0.45},${hy - hr * 1.1} L${cx},${hy - hr * 1.7} L${cx + hr * 0.45},${hy - hr * 1.1} L${cx + hr * 0.9},${hy - hr * 1.5} L${cx + hr * 0.9},${hy - hr * 0.7}Z`, GOLD, { stroke: GOLDD, "stroke-width": 1 }));
  return { g };
}

function shieldSwords(o) {
  const g = place(o), c1 = o.c1 || "#2f6fd6", c2 = o.c2 || "#b3203b";
  const sword = (a) => el("g", { transform: `rotate(${a})` }, [el("rect", { x: -3, y: -70, width: 6, height: 110, fill: "#d9dde3" }), el("rect", { x: -1, y: -66, width: 2, height: 100, fill: "#ffffff" }), P("M-3,-70 L0,-80 L3,-70Z", "#d9dde3"), el("rect", { x: -16, y: 40, width: 32, height: 6, rx: 3, fill: GOLD }), el("rect", { x: -3, y: 46, width: 6, height: 20, fill: "#6b3a1e" }), el("circle", { cx: 0, cy: 70, r: 5, fill: GOLD })]);
  g.appendChild(sword(35)); g.appendChild(sword(-35));
  g.appendChild(P("M-40,-46 H40 V-6 C40,26 18,44 0,54 C-18,44 -40,26 -40,-6Z", GOLD));
  g.appendChild(P("M-33,-39 H33 V-6 C33,22 15,37 0,46 C-15,37 -33,22 -33,-6Z", c1));
  g.appendChild(P("M0,-39 H33 V-6 C33,22 15,37 0,46Z", c2));
  g.appendChild(P("M-14,-4 L-16,-22 L-6,-14 L0,-26 L6,-14 L16,-22 L14,-4Z", GOLD, { stroke: GOLDD, "stroke-width": 1 }));
  g.appendChild(P("M-33,4 H33", "none", { stroke: GOLD, "stroke-width": 4 }));
  g.appendChild(el("circle", { cx: 0, cy: 20, r: 7, fill: GOLD }));
  return { g };
}

function banner(o) {
  const g = place(o), w = o.w || 90, h = o.h || 300, c = o.color || "#45276a", inner = el("g");
  g.appendChild(el("rect", { x: -w / 2 - 14, y: -6, width: w + 28, height: 10, rx: 5, fill: GOLDD }));
  g.appendChild(P(circ([[-w / 2 - 14, -1, 7], [w / 2 + 14, -1, 7]]), GOLD));
  g.appendChild(inner);
  inner.appendChild(P(`M${-w / 2},0 H${w / 2} V${h} L0,${h + 34} L${-w / 2},${h}Z`, GOLD));
  inner.appendChild(P(`M${-w / 2 + 7},4 H${w / 2 - 7} V${h - 5} L0,${h + 24} L${-w / 2 + 7},${h - 5}Z`, c));
  inner.appendChild(P(`M${-w / 2 + 16},4 V${h - 8} M${w / 2 - 16},4 V${h - 8}`, "none", { stroke: GOLDL, "stroke-width": 2, opacity: 0.8 }));
  inner.appendChild(P(`M${-w / 4},${h * 0.18} L0,${h * 0.08} L${w / 4},${h * 0.18}`, "none", { stroke: GOLD, "stroke-width": 3 }));
  const emb = o.emblem || "crown", cy = h * 0.5;
  if (emb === "crown") inner.appendChild(P(`M-22,${cy + 20} L-26,${cy - 16} L-10,${cy} L0,${cy - 26} L10,${cy} L26,${cy - 16} L22,${cy + 20}Z`, GOLD, { stroke: GOLDD, "stroke-width": 1.5 }));
  else inner.appendChild(P(`M0,${cy - 28} C-6,${cy - 10} -26,${cy - 10} -26,${cy + 6} C-26,${cy + 20} -10,${cy + 20} 0,${cy + 30} C10,${cy + 20} 26,${cy + 20} 26,${cy + 6} C26,${cy - 10} 6,${cy - 10} 0,${cy - 28}Z`, GOLD));
  inner.appendChild(P(circ([[0, h * 0.78, 10]]), "none", { stroke: GOLD, "stroke-width": 3 }));
  const fr = []; for (let i = 0; i < 9; i++) fr.push(`M${n1(-w / 2 + i * w / 8)},${h}v12`);
  const ph = o.phase || 0, amp = o.wind ?? 1;
  return { g, update(t) { inner.setAttribute("transform", `skewX(${n1(amp * 1.6 * sin(t * 0.8 + ph) * 10) / 10})`); } };
}

function curtain(o) {
  // hangs from (0,0) downward, width w, height h; side = -1 (left of window) or 1
  const g = place(o), w = o.w || 110, h = o.h || 640, c = o.color || "#7d2a8a", cd = shade(c, -0.3), cl = shade(c, 0.2), side = o.side || 1;
  const body = el("g"); g.appendChild(body);
  const tie = h * 0.62;
  const outline = `M${-w / 2},0 H${w / 2} C${w * 0.4},${tie * 0.6} ${side * w * 0.05},${tie * 0.9} ${side * w * 0.1},${tie} C${side * w * 0.3},${tie + 60} ${w / 2},${h - 80} ${w / 2 + side * 10},${h} H${-w / 2 + side * 10} C${-w / 2},${h - 80} ${-w * 0.4},${tie + 40} ${-w * 0.3 + side * w * 0.1},${tie} C${-w * 0.45},${tie * 0.7} ${-w / 2},${tie * 0.4} ${-w / 2},0Z`;
  body.appendChild(P(outline, c));
  let folds = ""; for (let k = -2; k <= 2; k++) { const x0 = k * w * 0.18; folds += `M${n1(x0)},6 C${n1(x0 * 0.7)},${n1(tie * 0.6)} ${n1(side * w * 0.08 + x0 * 0.15)},${n1(tie * 0.95)} ${n1(side * w * 0.1 + x0 * 0.2)},${tie} C${n1(side * w * 0.1 + x0 * 0.6)},${n1(tie + 80)} ${n1(x0 * 0.9 + side * 6)},${n1(h - 60)} ${n1(x0 + side * 8)},${h - 4}`; }
  body.appendChild(P(folds, "none", { stroke: cd, "stroke-width": 7, opacity: 0.55, "stroke-linecap": "round" }));
  body.appendChild(P(folds, "none", { stroke: cl, "stroke-width": 2.5, opacity: 0.5, transform: "translate(6,0)" }));
  body.appendChild(P(`M${-w / 2 + side * 10},${h} H${w / 2 + side * 10}`, "none", { stroke: GOLD, "stroke-width": 8 }));
  body.appendChild(el("rect", { x: side * w * 0.1 - w * 0.28, y: tie - 8, width: w * 0.56, height: 16, rx: 8, fill: GOLD, stroke: GOLDD, "stroke-width": 1.5 }));
  body.appendChild(P(`M${side * w * 0.1},${tie + 8} l-6,40 h12Z`, GOLD));
  body.appendChild(el("circle", { cx: side * w * 0.1, cy: tie + 52, r: 6, fill: GOLD }));
  const ph = o.phase || 0, amp = o.wind ?? 1;
  return { g, update(t) { body.setAttribute("transform", `skewX(${n1(amp * (1.2 * sin(t * 0.7 + ph) + 0.4 * sin(t * 1.9 + ph)) * 10) / 10})`); } };
}

function chandelier(o) {
  const g = place(o), L = o.len || 150, swing = el("g"); g.appendChild(swing);
  swing.appendChild(P(`M0,0 V${L}`, "none", { stroke: GOLDD, "stroke-width": 4, "stroke-dasharray": "8 4" }));
  const y = L;
  swing.appendChild(P(`M-120,${y + 40} Q0,${y + 100} 120,${y + 40}`, "none", { stroke: GOLD, "stroke-width": 9, "stroke-linecap": "round" }));
  swing.appendChild(P(`M-70,${y + 26} Q0,${y + 70} 70,${y + 26}`, "none", { stroke: GOLD, "stroke-width": 7, "stroke-linecap": "round" }));
  swing.appendChild(el("ellipse", { cx: 0, cy: y + 30, rx: 22, ry: 34, fill: GOLD, stroke: GOLDD, "stroke-width": 2 }));
  swing.appendChild(el("circle", { cx: 0, cy: y + 72, r: 9, fill: GOLD }));
  const drops = []; for (let i = -5; i <= 5; i++) { const x = i * 22, yy = y + 46 + (1 - (i / 5) ** 2) * 28; drops.push([x, yy + 14, 3.5]); }
  swing.appendChild(P(drops.map(([x, yy]) => `M${x},${n1(yy - 14)}v10`).join(""), "none", { stroke: "#e8f4ff", "stroke-width": 1 }));
  swing.appendChild(P(circ(drops), "#dff1ff", { stroke: "#9cc6e8", "stroke-width": 1 }));
  const flames = [], arms = [-120, -70, 0, 70, 120];
  for (const x of arms) {
    const yy = x === 0 ? y - 8 : (abs(x) > 100 ? y + 40 : y + 26) - 6;
    swing.appendChild(el("rect", { x: x - 12, y: yy, width: 24, height: 6, rx: 2, fill: GOLDD }));
    swing.appendChild(el("rect", { x: x - 5, y: yy - 30, width: 10, height: 30, fill: "#fdf4dc" }));
    const glow = el("circle", { cx: x, cy: yy - 40, r: 24, fill: "#ffd76a", opacity: 0.25 });
    const fl = el("ellipse", { cx: x, cy: yy - 40, rx: 5, ry: 10, fill: "#ffcf4a" });
    const core = el("ellipse", { cx: x, cy: yy - 37, rx: 2.4, ry: 5, fill: "#fff7d6" });
    swing.append(glow, fl, core); flames.push([fl, glow, core, x, yy]);
  }
  const ph = o.phase || 0;
  return { g, update(t) {
    swing.setAttribute("transform", `rotate(${n1((o.amp || 1.2) * sin(t * 0.9 + ph) * 100) / 100})`);
    flames.forEach(([f, gl, core, x, yy], i) => { const k = 1 + 0.14 * sin(t * 13 + i * 2.1) + 0.07 * sin(t * 29 + i); f.setAttribute("ry", n1(10 * k)); f.setAttribute("cy", n1(yy - 40 - (k - 1) * 8)); gl.setAttribute("opacity", n1((0.18 + 0.1 * k) * 100) / 100); core.setAttribute("ry", n1(5 * k)); });
  } };
}

function candle(o) {
  const g = place(o), h = o.h || 34;
  g.appendChild(el("rect", { x: -5, y: -h, width: 10, height: h, fill: "#fdf4dc" }));
  g.appendChild(P(`M-5,${-h} q3,6 4,0 q2,8 6,0`, "#efe0bf"));
  const glow = el("circle", { cx: 0, cy: -h - 10, r: 22, fill: "#ffd76a", opacity: 0.25 }), fl = el("ellipse", { cx: 0, cy: -h - 10, rx: 4.5, ry: 9, fill: "#ffcf4a" });
  g.append(glow, fl, el("ellipse", { cx: 0, cy: -h - 7, rx: 2, ry: 4, fill: "#fff7d6" }));
  const ph = o.phase || 0;
  return { g, update(t) { const k = 1 + 0.14 * sin(t * 12 + ph) + 0.07 * sin(t * 27 + ph * 2); fl.setAttribute("ry", n1(9 * k)); glow.setAttribute("opacity", n1((0.18 + 0.1 * k) * 100) / 100); } };
}

function vase(o) {
  const g = place(o), c = o.color || "#f3ead6", r = rng(o.seed || 17);
  const fl = X.flowers({ x: 0, y: -60, species: o.species || "rose", n: o.n || 9, spread: 30, h: 70, seed: o.seed || 3, wind: 0.15, headSize: 1.4, colors: o.colors });
  g.appendChild(fl.g);
  g.appendChild(P("M-26,0 C-40,-30 -22,-48 -14,-58 L-16,-66 H16 L14,-58 C22,-48 40,-30 26,0Z", c));
  g.appendChild(P("M6,-60 C20,-46 34,-30 24,0 H14 C22,-26 14,-46 6,-60Z", shade(c, -0.12)));
  g.appendChild(P("M-30,-26 C-10,-20 10,-20 30,-26", "none", { stroke: o.trim || "#2f6fd6", "stroke-width": 4 }));
  g.appendChild(P("M-28,-34 C-10,-28 10,-28 28,-34", "none", { stroke: GOLD, "stroke-width": 2 }));
  g.appendChild(el("rect", { x: -18, y: -68, width: 36, height: 6, rx: 3, fill: GOLD }));
  return { g, update: fl.update };
}

function pottedPlant(o) {
  const g = place(o), r = rng(o.seed || 19), L = o.leaf || ["#2f7a35", "#4fa046", "#6cbf55"], inner = el("g"), H = o.h || 200;
  g.appendChild(inner);
  let d0 = "", d1 = "", st = "";
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.2, len = H * (0.6 + r() * 0.5), ex = cos(a) * len, ey = -60 + sin(a) * len;
    st += `M0,-60 Q${n1(ex * 0.3)},${n1(ey * 0.6)} ${n1(ex)},${n1(ey)}`;
    const lf = X.leafShape(ex * 0.75, -60 + (ey + 60) * 0.75, H * 0.32, a + (r() - 0.5) * 0.6) + X.leafShape(ex, ey, H * 0.22, a);
    if (i % 2) d0 += lf; else d1 += lf;
  }
  inner.appendChild(P(st, "none", { stroke: L[0], "stroke-width": 2.5 }));
  inner.appendChild(P(d0, L[0])); inner.appendChild(P(d1, L[1]));
  g.appendChild(P("M-44,0 L-52,-62 H52 L44,0Z", o.pot || "#c0603a"));
  g.appendChild(el("rect", { x: -58, y: -72, width: 116, height: 14, rx: 4, fill: shade(o.pot || "#c0603a", 0.1) }));
  g.appendChild(P("M14,-58 H50 L43,0 H18Z", shade(o.pot || "#c0603a", -0.15)));
  g.appendChild(P("M-48,-36 H48", "none", { stroke: GOLD, "stroke-width": 4 }));
  const ph = o.phase || 0;
  return { g, update(t) { inner.setAttribute("transform", `translate(0,-60) skewX(${n1(1.5 * sin(t * 0.9 + ph) * 10) / 10}) translate(0,60)`); } };
}

function guard(o) {
  const g = place(o), c = o.color || "#b3203b", skin = o.skin || "#f0c49a", steel = "#b9c2cc";
  g.appendChild(el("ellipse", { cx: 0, cy: 0, rx: 40, ry: 6, fill: "#000", opacity: 0.2 }));
  g.appendChild(P("M38,8 V-250", "none", { stroke: "#7a4f2e", "stroke-width": 5 }));
  g.appendChild(P("M38,-250 L30,-270 L38,-290 L46,-270Z M38,-238 C60,-238 64,-224 62,-212 C54,-222 46,-224 38,-222Z", steel, { stroke: "#7d8691", "stroke-width": 1.5 }));
  g.appendChild(P("M-16,0 V-70 M12,0 V-70", "none", { stroke: "#3a3040", "stroke-width": 14 }));
  g.appendChild(P("M-24,0 h18 v-8 h-18Z M4,0 h18 v-8 h-18Z", "#2a2020"));
  g.appendChild(P("M-30,-60 L-34,-140 C-30,-160 30,-160 34,-140 L30,-60Z", c));
  g.appendChild(P("M-26,-140 C-20,-156 20,-156 26,-140 L22,-100 H-22Z", steel));
  g.appendChild(P("M0,-150 V-62 M-30,-82 H30", "none", { stroke: "#e2b84f", "stroke-width": 4 }));
  g.appendChild(P("M-34,-140 C-44,-120 -44,-96 -38,-80 M34,-140 C42,-118 40,-100 38,-92", "none", { stroke: c, "stroke-width": 14, "stroke-linecap": "round" }));
  g.appendChild(P(circ([[-38, -78, 7], [38, -90, 7]]), skin));
  g.appendChild(el("rect", { x: -7, y: -168, width: 14, height: 14, fill: skin }));
  g.appendChild(el("circle", { cx: 0, cy: -184, r: 20, fill: skin }));
  g.appendChild(P("M-23,-186 C-24,-212 24,-212 23,-186 L23,-180 H-23Z", steel));
  g.appendChild(P("M0,-206 C10,-222 22,-226 26,-218 C18,-216 10,-212 4,-204Z", c));
  g.appendChild(P("M-4,-208 V-176", "none", { stroke: "#7d8691", "stroke-width": 3 }));
  g.appendChild(P(circ([[-7, -182, 2.2], [7, -182, 2.2]]), "#2a1a12"));
  g.appendChild(P("M-12,-170 C-6,-164 6,-164 12,-170 C6,-166 -6,-166 -12,-170Z", "#6b4a2a"));
  return { g };
}

function dustMotes(o) {
  // particles drifting inside a slanted beam: from (x0,y0)-(x1,y0) top to (x0b..x1b, y1) bottom
  const g = el("g"), r = rng(o.seed || 23), items = [];
  for (let i = 0; i < (o.n || 30); i++) { const c = el("circle", { r: 1.2 + r() * 1.8, fill: "#fff8d8" }); g.appendChild(c); items.push([c, r(), r(), r() * 9, 0.4 + r() * 0.8]); }
  const [ax, ay, bx, by, w0, w1] = o.beam; // top centre, bottom centre, widths
  return { g, update(t) {
    for (const [c, a, b, ph, sp] of items) {
      const v = frac(b + t * 0.012 * sp), u = a - 0.5 + 0.08 * sin(t * 0.5 * sp + ph);
      const x = ax + (bx - ax) * v + u * (w0 + (w1 - w0) * v), y = ay + (by - ay) * v + sin(t * 0.7 + ph) * 10;
      c.setAttribute("cx", n1(x)); c.setAttribute("cy", n1(y)); c.setAttribute("opacity", n1(clamp(0.25 + 0.6 * sin(t * 1.3 * sp + ph)) * Math.min(1, v * 6, (1 - v) * 6) * 100) / 100);
    }
  } };
}

function rugPattern(cx, cy, rx, ry, c1, c2) {
  const g = el("g");
  g.appendChild(el("ellipse", { cx, cy, rx, ry, fill: c1 }));
  g.appendChild(el("ellipse", { cx, cy, rx: rx - 12, ry: ry - 5, fill: "none", stroke: GOLD, "stroke-width": 4 }));
  g.appendChild(el("ellipse", { cx, cy, rx: rx * 0.7, ry: ry * 0.7, fill: c2 }));
  let pts = ""; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pts += `M${n1(cx + cos(a) * rx * 0.82)},${n1(cy + sin(a) * ry * 0.82)}l4,-4 l4,4 l-4,4Z`; }
  g.appendChild(P(pts, GOLD));
  g.appendChild(el("ellipse", { cx, cy, rx: rx * 0.3, ry: ry * 0.3, fill: GOLD, opacity: 0.85 }));
  g.appendChild(el("ellipse", { cx, cy, rx: rx * 0.18, ry: ry * 0.18, fill: c1 }));
  return g;
}

window.Props = Object.assign(X, { GOLD, GOLDD, GOLDL, frame, portrait, shieldSwords, banner, curtain, chandelier, candle, vase, pottedPlant, guard, dustMotes, rugPattern });
})();

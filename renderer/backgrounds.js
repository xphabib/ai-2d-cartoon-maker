// ---------------------------------------------------------------------------
//  Backgrounds drawn in code (1920x1080). Each builder returns
//  { g, fg, update(t) }:  g = behind characters, fg = in front of characters
//  (only along the bottom edge / far corners), update(t) = pure function of t.
//  Reusable pieces live in props.js (window.Props).
// ---------------------------------------------------------------------------
(function () {
const X = window.Props;
const { el, P, shade, mix, circ, ells, grad, rgrad, n1, frac, TAU } = X;
const sin = Math.sin, cos = Math.cos;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function Scene() {
  const g = el("g"), fg = el("g"), defs = el("defs"), ups = [];
  g.appendChild(defs);
  const S = {
    g, fg, defs, ups,
    add(p, layer = g) { layer.appendChild(p.g); if (p.update) ups.push(p.update); return p; },
    put(node, layer = g) { layer.appendChild(node); return node; },
    done() { const n = ups.length; return { g, fg, update(t) { for (let i = 0; i < n; i++) ups[i](t); } }; },
  };
  return S;
}

// tiny static ground detail: grass strokes, clover dots and wee flowers (3 paths total)
function groundDetail(S, r, x0, x1, y0, y1, n, dark, avoid = () => false, flowers = true) {
  let st = ""; const fl = [], fc = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (avoid(x, y)) continue;
    const k = 0.6 + (y - y0) / (y1 - y0) * 0.9;
    st += `M${n1(x - 4 * k)},${n1(y)}l${n1(-2 * k)},${n1(-7 * k)}M${n1(x)},${n1(y)}l0,${n1(-9 * k)}M${n1(x + 4 * k)},${n1(y)}l${n1(2 * k)},${n1(-7 * k)}`;
    if (flowers && i % 3 === 0) { const fx = x + 10 * k, fy = y - 2; fl.push([fx, fy, 2.4 * k]); fc.push([fx, fy, 1 * k]); }
  }
  S.put(P(st, "none", { stroke: dark, "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.55 }));
  if (flowers) { S.put(P(circ(fl), "#ffffff", { opacity: 0.9 })); S.put(P(circ(fc), "#ffd84d")); }
}

// shaded facets, ridges and tiny scree lines for a mountain range given as a "M x,y L x,y ..." string
function mtnDetail(S, d, color, r, base = 720) {
  const pts = d.replace(/[MLZ]/g, " ").trim().split(/\s+/).map((p) => p.split(",").map(Number)).filter((p) => p.length === 2 && p[1] < base - 20);
  let sh = "", rid = "";
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [x0, y0] = pts[i - 1], [x1, y1] = pts[i + 1];
    if (y < y0 && y < y1) {
      sh += `M${x},${y}L${x1},${y1}L${n1(x + (x1 - x) * 0.25)},${base}L${n1(x - 10)},${n1(y + (base - y) * 0.5)}Z`;
      for (let k = 0; k < 5; k++) { const u = 0.2 + r() * 0.6, sx = x + (x0 - x) * u * 0.8, sy = y + (y0 - y) * u * 0.8; rid += `M${n1(sx)},${n1(sy)}l${n1(12 + r() * 20)},${n1(18 + r() * 26)}`; }
    }
  }
  S.put(P(sh, shade(color, -0.12), { opacity: 0.8 }));
  S.put(P(rid, "none", { stroke: shade(color, -0.2), "stroke-width": 2, "stroke-linecap": "round", opacity: 0.6 }));
}

function brickPath(r, x, y, w, h, rowH = 14, bw = 30) {
  let d = "";
  for (let yy = y + rowH, row = 0; yy < y + h - 2; yy += rowH, row++) {
    let xx = x + (row % 2 ? bw * 0.5 : 0) + r() * 8;
    while (xx < x + w - 8) { const L = bw * (0.5 + r() * 0.6); if (r() < 0.65) d += `M${n1(xx)},${n1(yy)}h${n1(Math.min(L, x + w - xx - 2))}`; if (r() < 0.5) d += `M${n1(xx)},${n1(yy)}v${-rowH * 0.8}`; xx += L + 6; }
  }
  return d;
}

// ================================================================ CASTLE ==
function castleBuilding(S, r) {
  const g = el("g"); S.put(g);
  const wall = "#f4e7d2", wallS = "#dcc8aa", wallL = "#fff6e6", roof = "#c43a4e", roofS = "#9e2a3c", gold = "#e9c45a", glass = grad(S.defs, "cGlass", [[0, "#5a73b8"], [1, "#2c3a6e"]]);
  const stone = "#cbb592";
  const updates = [];
  const archWin = (x, y, w, h, lit) => {
    g.appendChild(P(`M${x - w / 2 - 4},${y + h + 2} V${y + w / 2} A${w / 2 + 4},${w / 2 + 4} 0 0 1 ${x + w / 2 + 4},${y + w / 2} V${y + h + 2}Z`, wallS));
    g.appendChild(P(`M${x - w / 2},${y + h} V${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w / 2},${y + w / 2} V${y + h}Z`, lit ? "#f6d77a" : glass));
    g.appendChild(P(`M${x},${y + 2}V${y + h}M${x - w / 2},${y + h * 0.55}H${x + w / 2}`, "none", { stroke: "#e7d6b8", "stroke-width": 2 }));
    g.appendChild(P(`M${x - w * 0.3},${y + w * 0.5}l${w * 0.15},-${w * 0.25}`, "none", { stroke: "#9fb3e8", "stroke-width": 2, opacity: 0.8 }));
    g.appendChild(el("rect", { x: x - w / 2 - 7, y: y + h, width: w + 14, height: 5, fill: stone }));
  };
  const flagP = (x, y, color) => {
    g.appendChild(el("rect", { x: x - 1.5, y: y - 56, width: 3, height: 58, fill: "#8a6b45" }));
    g.appendChild(el("circle", { cx: x, cy: y - 57, r: 4, fill: gold }));
    const f = P("", color); g.appendChild(f);
    const ph = x * 0.01;
    updates.push((t) => { const w = (k) => sin(t * 5 + k + ph) * 5; f.setAttribute("d", `M${x + 2},${y - 54} C${x + 20},${n1(y - 60 + w(0))} ${x + 34},${n1(y - 48 + w(1))} ${x + 52},${n1(y - 52 + w(2))} L${x + 52},${n1(y - 30 + w(2))} C${x + 34},${n1(y - 26 + w(1))} ${x + 20},${n1(y - 38 + w(0))} ${x + 2},${y - 32}Z`); });
  };
  const tower = (x, top, w, base, nWin, flagC) => {
    g.appendChild(el("rect", { x: x - w / 2, y: top, width: w, height: base - top, fill: wall }));
    g.appendChild(el("rect", { x: x + w * 0.22, y: top, width: w * 0.28, height: base - top, fill: wallS }));
    g.appendChild(el("rect", { x: x - w / 2, y: top, width: 5, height: base - top, fill: wallL }));
    g.appendChild(P(brickPath(r, x - w / 2, top + 14, w, base - top - 14, 16, 26), "none", { stroke: stone, "stroke-width": 1.3, opacity: 0.7 }));
    // corbel band + merlons
    g.appendChild(el("rect", { x: x - w / 2 - 8, y: top - 6, width: w + 16, height: 18, fill: wallS }));
    let arcs = ""; for (let xx = x - w / 2 - 4; xx < x + w / 2; xx += 12) arcs += `M${n1(xx)},${top + 12}a5,6 0 0 1 10,0`;
    g.appendChild(P(arcs, "none", { stroke: stone, "stroke-width": 2 }));
    let m = ""; for (let xx = x - w / 2 - 8; xx < x + w / 2 + 4; xx += 16) m += `M${n1(xx)},${top - 6}v-12h10v12Z`;
    g.appendChild(P(m, wall, { stroke: wallS, "stroke-width": 1 }));
    // roof
    const rt = top - 18, apex = rt - w * 1.3;
    const roofD = `M${x - w / 2 - 12},${rt} Q${x - w * 0.2},${rt - w * 0.5} ${x},${apex} Q${x + w * 0.2},${rt - w * 0.5} ${x + w / 2 + 12},${rt}Z`;
    g.appendChild(P(roofD, roof));
    g.appendChild(P(`M${x},${apex} Q${x + w * 0.2},${rt - w * 0.5} ${x + w / 2 + 12},${rt} L${x + w * 0.12},${rt}Z`, roofS));
    const cpId = "roofClip" + x; const cp = el("clipPath", { id: cpId }); cp.appendChild(P(roofD, "#000")); S.defs.appendChild(cp);
    let tl = ""; for (let k = 1; k < 8; k++) { const u = k / 8, yy = apex + (rt - apex) * u, hw = w / 2 + 12; for (let xx = -hw; xx < hw - 4; xx += 9) tl += `M${n1(x + xx + (k % 2) * 4.5)},${n1(yy)}q4.5,4 9,0`; }
    g.appendChild(P(tl, "none", { stroke: shade(roof, -0.35), "stroke-width": 1.1, opacity: 0.6, "clip-path": `url(#${cpId})` }));
    g.appendChild(P(`M${x - w * 0.18},${rt - 6} Q${x - w * 0.1},${rt - w * 0.6} ${x - 2},${apex + 10}`, "none", { stroke: "#ffffff", "stroke-width": 3, opacity: 0.3 }));
    g.appendChild(el("rect", { x: x - w / 2 - 12, y: rt - 3, width: w + 24, height: 7, fill: gold }));
    flagP(x, apex + 4, flagC);
    for (let k = 0; k < nWin; k++) archWin(x, top + 40 + k * 95, Math.min(28, w * 0.3), 52, false);
    if (w > 100) { archWin(x - w * 0.3, top + 70, 16, 34); archWin(x + w * 0.3, top + 70, 16, 34); }
    g.appendChild(P(`M${x - w * 0.32},${base - 70}v24M${x + w * 0.32},${base - 70}v24`, "none", { stroke: "#4a3a2a", "stroke-width": 4 }));
  };
  // back towers (behind wall)
  g.appendChild(P(circ([[760, 470, 30], [800, 450, 34], [1130, 455, 34], [1170, 470, 30]]), "#6aa85a"));
  tower(850, 330, 84, 520, 1, "#2f6fd6");
  tower(1070, 330, 84, 520, 1, "#2f6fd6");
  // curtain wall
  g.appendChild(el("rect", { x: 690, y: 480, width: 540, height: 230, fill: wall }));
  g.appendChild(P(brickPath(r, 690, 480, 540, 230, 18, 34), "none", { stroke: stone, "stroke-width": 1.3, opacity: 0.7 }));
  let mer = ""; for (let x = 690; x < 1230; x += 30) mer += `M${x},482v-18h18v18Z`;
  g.appendChild(P(mer, wall, { stroke: wallS, "stroke-width": 1 }));
  g.appendChild(el("rect", { x: 690, y: 480, width: 540, height: 8, fill: wallS }));
  let slits = ""; for (const x of [740, 790, 1130, 1180]) slits += `M${x},560v26M${x - 5},573h10`;
  g.appendChild(P(slits, "none", { stroke: "#4a3a2a", "stroke-width": 3.5 }));
  // hanging banners on the wall
  for (const [x, c] of [[760, "#b3203b"], [1160, "#b3203b"], [880, "#2f6fd6"], [1040, "#2f6fd6"]]) {
    g.appendChild(el("rect", { x: x - 20, y: 498, width: 40, height: 4, fill: gold }));
    g.appendChild(P(`M${x - 16},500 H${x + 16} V590 L${x},606 L${x - 16},590Z`, c));
    g.appendChild(P(`M${x - 8},540 L${x - 9},528 L${x - 4},534 L${x},524 L${x + 4},534 L${x + 9},528 L${x + 8},540Z`, gold));
    g.appendChild(P(`M${x - 12},504 V588 M${x + 12},504 V588`, "none", { stroke: gold, "stroke-width": 1.5, opacity: 0.8 }));
  }
  // ivy on wall
  for (const [x, y, L] of [[700, 490, 120], [1222, 490, 140], [930, 490, 60]]) S.add(X.vine({ x, y, len: L, seed: x, wind: 0.2, colors: ["#3f7f36", "#58a046"], flowers: x === 930 ? null : "#ffffff" }), g);
  // outer towers + keep
  tower(700, 390, 110, 712, 2, "#e9c45a");
  tower(1220, 390, 110, 712, 2, "#e9c45a");
  tower(960, 260, 160, 712, 2, "#b3203b");
  // keep balcony
  g.appendChild(el("rect", { x: 900, y: 452, width: 120, height: 10, fill: stone }));
  g.appendChild(P("M904,462 L916,476 H1004 L1016,462Z", wallS));
  let bal = ""; for (let x = 906; x <= 1014; x += 9) bal += `M${x},452v-22`;
  g.appendChild(P(bal, "none", { stroke: wallL, "stroke-width": 4 }));
  g.appendChild(P(bal, "none", { stroke: stone, "stroke-width": 1, transform: "translate(2,0)" }));
  g.appendChild(el("rect", { x: 900, y: 424, width: 120, height: 8, rx: 3, fill: wallL, stroke: stone, "stroke-width": 1 }));
  // keep's little turrets
  for (const s of [-1, 1]) {
    const tx = 960 + s * 88;
    g.appendChild(el("rect", { x: tx - 14, y: 300, width: 28, height: 70, fill: wall }));
    g.appendChild(P(`M${tx - 14},372 Q${tx},392 ${tx + 14},372Z`, wallS));
    g.appendChild(P(`M${tx - 18},300 L${tx},250 L${tx + 18},300Z`, roof));
    g.appendChild(P(`M${tx},250 L${tx + 18},300 L${tx + 4},300Z`, roofS));
    g.appendChild(P(`M${tx},318v22`, "none", { stroke: "#3c4d80", "stroke-width": 6, "stroke-linecap": "round" }));
  }
  // gate + portcullis + drawbridge
  g.appendChild(P("M900,712 L900,612 A60,60 0 0 1 1020,612 L1020,712Z", stone));
  g.appendChild(P("M910,712 L910,615 A50,50 0 0 1 1010,615 L1010,712Z", "#2d1f16"));
  let pc = ""; for (let x = 918; x < 1010; x += 13) pc += `M${x},${x > 930 && x < 990 ? 570 : 585}V650`; for (let y = 590; y < 650; y += 13) pc += `M912,${y}H1008`;
  g.appendChild(P(pc, "none", { stroke: "#6b6b70", "stroke-width": 3 }));
  g.appendChild(P(pc.replace(/V650/g, "V652").split("M912")[0], "none", { stroke: "#3a3a40", "stroke-width": 1 }));
  let vs = ""; for (let i = 0; i < 9; i++) { const a = Math.PI - (i / 8) * Math.PI; vs += `M${n1(960 + cos(a) * 52)},${n1(612 - sin(a) * 52)}L${n1(960 + cos(a) * 64)},${n1(612 - sin(a) * 64)}`; }
  g.appendChild(P(vs, "none", { stroke: wallS, "stroke-width": 2 }));
  g.appendChild(P("M905,620 L880,712 M1015,620 L1040,712", "none", { stroke: "#5a5a5a", "stroke-width": 2.5, "stroke-dasharray": "4 2" }));
  // moat
  const water = grad(S.defs, "moatW", [[0, "#5fb0d8"], [1, "#3f8fbf"]]);
  g.appendChild(P("M560,712 C700,706 1220,706 1360,712 L1380,742 C1220,750 700,750 540,742Z", water));
  g.appendChild(P("M560,712 C700,706 1220,706 1360,712", "none", { stroke: "#8a7a5a", "stroke-width": 4 }));
  S.add(X.waterFlow(["M580,724 C800,720 1100,722 1340,726", "M570,736 C800,732 1100,734 1360,738", "M620,730 C850,727 1100,728 1300,732"], { speed: 25, dash: "18 50", width: 2, op: 0.5 }), g);
  // drawbridge
  g.appendChild(P("M910,712 L1010,712 L1030,752 L890,752Z", "#9a6a3e"));
  let pl = ""; for (let y = 717; y < 752; y += 7) pl += `M${n1(910 - (y - 712) * 0.5)},${y}H${n1(1010 + (y - 712) * 0.5)}`;
  g.appendChild(P(pl, "none", { stroke: "#6b4428", "stroke-width": 1.5 }));
  return (t) => { for (const u of updates) u(t); };
}

function castle() {
  const S = Scene(), r = rng(3), { defs } = S;
  S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "skyC", [[0, "#5fb4ea"], [0.55, "#b5e1fa"], [1, "#e9f8ff"]]) }));
  S.add(X.sun({ x: 1700, y: 135, r: 58, spin: 3 }));
  // clouds: 3 parallax layers
  [[150, 250, 0.45, 4, 0.75], [900, 230, 0.4, 4, 0.7], [1500, 270, 0.4, 4, 0.7]].forEach(([x, y, s, sp, op], i) => S.add(X.cloud({ x, y, s, speed: sp, op, seed: 10 + i, shadow: "#e2eef8" })));
  [[400, 160, 0.7, 9], [1150, 120, 0.8, 9], [1900, 190, 0.7, 9]].forEach(([x, y, s, sp], i) => S.add(X.cloud({ x, y, s, speed: sp, seed: 20 + i })));
  [[-50, 80, 1.1, 15], [750, 60, 1.0, 15]].forEach(([x, y, s, sp], i) => S.add(X.cloud({ x, y, s, speed: sp, seed: 30 + i, w: 210 })));
  S.add(X.flock({ y: 210, n: 7, speed: 45, s: 0.9, phase: 0.1, color: "#4a5068" }));
  S.add(X.flock({ y: 140, n: 5, speed: 35, s: 0.7, phase: 0.6, dir: -1, color: "#5a6078" }));
  // mountains
  S.put(P("M0,560 L140,430 L260,500 L420,380 L560,520 L700,470 L820,560 L1100,560 L1250,420 L1380,500 L1520,390 L1680,480 L1800,430 L1920,500 L1920,700 L0,700Z", "#b9d3ea")); mtnDetail(S, "M0,560 L140,430 L260,500 L420,380 L560,520 L700,470 L820,560 L1100,560 L1250,420 L1380,500 L1520,390 L1680,480 L1800,430 L1920,500 L1920,700 L0,700Z", "#b9d3ea", r, 700);
  S.put(P("M0,620 L180,470 L330,560 L520,420 L700,580 L1240,580 L1420,450 L1600,560 L1760,470 L1920,560 L1920,700 L0,700Z", "#98b9d8")); mtnDetail(S, "M0,620 L180,470 L330,560 L520,420 L700,580 L1240,580 L1420,450 L1600,560 L1760,470 L1920,560 L1920,700 L0,700Z", "#98b9d8", r, 700);
  S.put(P("M520,420 L480,458 L505,452 L522,466 L545,450 L560,456Z M1420,450 L1385,482 L1410,476 L1426,490 L1448,476 L1460,480Z M1760,470 L1730,498 L1752,494 L1766,504 L1784,494Z M180,470 L150,500 L175,496 L195,504 L210,498Z", "#ffffff"));
  S.put(P("M520,420 L560,456 L580,470 L540,452Z M1420,450 L1460,480 L1475,492 L1440,478Z", "#7f9fc0", { opacity: 0.6 }));
  // far hills with patchwork fields
  S.put(P("M0,640 C200,590 380,610 560,630 C760,600 1160,600 1360,625 C1560,590 1760,600 1920,620 L1920,760 L0,760Z", "#a7d68a"));
  const fields = [["M60,650 L220,630 L260,660 L90,680Z", "#c9e39a"], ["M240,664 L400,640 L470,668 L300,690Z", "#e6d79a"], ["M1420,640 L1580,620 L1640,646 L1470,664Z", "#c3e08c"], ["M1650,650 L1820,630 L1880,654 L1700,676Z", "#e8d48a"], ["M1480,672 L1660,652 L1700,680 L1520,700Z", "#9fcf78"]];
  for (const [d, c] of fields) { S.put(P(d, c)); }
  let rows = ""; for (const [x0, y0] of [[80, 660], [260, 672], [1440, 650], [1670, 660]]) for (let k = 0; k < 6; k++) rows += `M${x0 + k * 4},${y0 + k * 3}l${140},-18`;
  S.put(P(rows, "none", { stroke: "#7fb060", "stroke-width": 1.2, opacity: 0.6 }));
  const dots = []; for (let i = 0; i < 70; i++) { const x = r() * 1920; if (x > 600 && x < 1320) continue; dots.push([x, 630 + r() * 40, 5 + r() * 6]); }
  S.put(P(circ(dots), "#6aa85a")); S.put(P(circ(dots.map(([x, y, rr]) => [x - 1.5, y - 2, rr * 0.55])), "#8cc76e"));
  [[30, 650], [250, 655], [420, 650], [530, 658], [1330, 650], [1400, 660], [1560, 645], [1700, 655], [1860, 648], [1900, 668]].forEach(([x, y], i) => S.add(X.oak({ x, y, s: 0.26 + (i % 3) * 0.04, seed: 150 + i, wind: 0.4, h: 110, R: 95, leaf: ["#4f8f45", "#5fa452", "#7cbf62", "#a6dd70"] })));
  // windmill on the left hill
  S.add(X.windmill({ x: 140, y: 650, s: 0.7, speed: 35 }));
  // castle
  const cu = castleBuilding(S, r); S.ups.push(cu);
  // bushes/trees beside castle
  [[600, 700, 0.55], [650, 715, 0.45], [1290, 705, 0.55], [1350, 715, 0.5]].forEach(([x, y, s], i) => S.add(X.pine({ x, y, s, h: 230, w: 70, seed: 50 + i, color: "#3f7f45", wind: 0.4 })));
  // mid meadow
  S.put(P("M0,720 C300,690 600,720 800,740 C1100,736 1400,690 1920,710 L1920,1080 L0,1080Z", "#8bcb6c"));
  // river on the right: from behind castle hill to right edge
  const rv = grad(defs, "rivW", [[0, "#7cc6ea"], [1, "#4a9fd0"]]);
  S.put(P("M1330,742 C1420,744 1500,752 1560,764 C1660,786 1780,790 1920,786 L1920,842 C1760,846 1620,836 1520,808 C1450,790 1380,770 1300,756Z", rv));
  S.put(P("M1330,742 C1420,744 1500,752 1560,764 C1660,786 1780,790 1920,786", "none", { stroke: "#c9e4f0", "stroke-width": 3 }));
  S.add(X.waterFlow(["M1340,750 C1450,756 1520,768 1600,786 C1700,806 1820,812 1920,810", "M1360,760 C1460,768 1540,784 1620,800 C1720,820 1830,826 1920,826", "M1320,752 C1420,760 1500,776 1580,794 C1690,818 1800,830 1920,834"], { speed: 40, dash: "22 54", width: 2.2, op: 0.6 }));
  S.add(X.sparkles({ n: 10, x0: 1400, x1: 1900, y0: 770, y1: 830, seed: 4 }));
  S.add(X.stoneBridge({ x: 1640, y: 818, s: 0.62, w: 230, h: 60 }));
  S.add(X.duck({ x: 1480, y: 790, s: 0.7, range: 50, speed: 0.15, phase: 0.3, kind: "white" }));
  S.add(X.duck({ x: 1790, y: 812, s: 0.75, range: 70, speed: 0.1, phase: 2 }));
  S.add(X.duck({ x: 1835, y: 818, s: 0.42, range: 70, speed: 0.1, phase: 2, kind: "duckling" }));
  S.add(X.duck({ x: 1865, y: 822, s: 0.42, range: 70, speed: 0.1, phase: 2, kind: "duckling" }));
  S.add(X.fish({ x: 1720, y: 826, period: 7, phase: 0.4, s: 0.55, dir: -1 }));
  for (const [x, y] of [[1350, 760], [1560, 778], [1905, 790]]) S.add(X.reeds({ x, y, s: 0.5, seed: x, n: 6 }));
  // village on the left
  const houses = [[300, 735, 0.62, "#c4553a", "#f6e7c8", "#3f7fb5"], [470, 728, 0.55, "#5a6fb0", "#f3e2c6", "#b3203b"], [80, 760, 0.7, "#8a5a3a", "#efe0c4", "#3f8a45"], [210, 776, 0.66, "#c46a3a", "#fbf0d8", "#7a4fa0"], [560, 760, 0.52, "#b84a5a", "#f6e7c8", "#3f7fb5"], [390, 790, 0.7, "#6b7f3a", "#f8ead0", "#c4553a"]];
  houses.forEach(([x, y, s, roofC, wallC, sh], i) => S.add(X.cottage({ x, y, s, roof: roofC, wall: wallC, shutter: sh, seed: 40 + i, w: 110 + (i % 3) * 14, h: 76 + (i % 2) * 10, winX: i % 2 ? [24, -6] : [26], doorX: i % 2 ? -34 : -26 })));
  [[140, 740, 0.4], [520, 745, 0.38], [620, 778, 0.35]].forEach(([x, y, s], i) => S.add(X.oak({ x, y, s, seed: 70 + i, wind: 0.5, h: 110, R: 90 })));
  S.add(X.well({ x: 300, y: 812, s: 0.55 }));
  S.add(X.fence({ from: [20, 820], to: [560, 806], n: 16, h: 26 }));
  S.add(X.haystack({ x: 560, y: 812, s: 0.55, seed: 2 }));
  // meadow animals (left front field)
  S.add(X.quadruped({ kind: "cow", x: 215, y: 868, s: 0.6, phase: 0.2 }));
  S.add(X.quadruped({ kind: "sheep", x: 460, y: 850, s: 0.55, phase: 0.5 }));
  S.add(X.quadruped({ kind: "sheep", x: 540, y: 862, s: 0.5, phase: 0.1, flip: -1 }));
  S.add(X.quadruped({ kind: "sheep", x: 610, y: 845, s: 0.45, phase: 0.75 }));
  // far right meadow beyond river: sheep + horse + fence
  S.add(X.fence({ from: [1300, 732], to: [1900, 718], n: 22, h: 18, color: "#b08a5a" }));
  [[1420, 728, 0.32, 0.1], [1470, 732, 0.3, 0.6], [1600, 726, 0.3, 0.3], [1760, 724, 0.3, 0.8]].forEach(([x, y, s, ph], i) => S.add(X.quadruped({ kind: "sheep", x, y, s, phase: ph, flip: i % 2 ? -1 : 1 })));
  S.add(X.quadruped({ kind: "horse", x: 1840, y: 736, s: 0.38, phase: 0.4, flip: -1 }));
  // orchard on right bank
  [[1420, 870, 0.62, "#e8413a"], [1560, 880, 0.58, "#ffb02e"], [1300, 862, 0.5, "#e8413a"]].forEach(([x, y, s, fr], i) => S.add(X.oak({ x, y, s, seed: 80 + i, fruit: fr, fruitN: 12, wind: 0.6, h: 110, R: 95 })));
  S.add(X.cart({ x: 1220, y: 878, s: 0.55, load: "#e8413a" }));
  // road
  S.put(P("M925,752 L995,752 C1040,840 1150,950 1240,1080 L680,1080 C770,950 880,840 925,752Z", "#ead39f"));
  S.put(P("M925,752 C880,840 770,950 680,1080 L700,1080 C790,950 896,840 935,752Z M995,752 C1040,840 1150,950 1240,1080 L1220,1080 C1130,950 1030,840 985,752Z", "#d3b77e"));
  const peb = []; for (let i = 0; i < 70; i++) { const v = r(), y = 760 + v * 320, half = 35 + v * 245, x = 960 + (r() * 2 - 1) * half * 0.95; peb.push([x, y, 1.5 + v * 3.5 * r()]); }
  S.put(P(circ(peb), "#c7a76e")); S.put(P(circ(peb.filter((_, i) => i % 3 === 0).map(([x, y, rr]) => [x - rr * 0.3, y - rr * 0.3, rr * 0.4])), "#fff4d6"));
  S.put(P("M960,760 C978,860 996,970 1006,1080", "none", { stroke: "#d6bb82", "stroke-width": 5, "stroke-dasharray": "16 28", opacity: 0.7 }));
  groundDetail(S, r, 0, 1920, 800, 1060, 300, "#4f9a3f", (x, y) => { const v = (y - 752) / 328; return (x > 915 - 250 * v && x < 1005 + 250 * v) || (x > 1300 && y < 850); });
  // fences along the road (perspective)
  S.add(X.fence({ from: [890, 780], to: [700, 960], n: 7, h: 34, persp: 1.8 }));
  S.add(X.fence({ from: [1030, 780], to: [1220, 960], n: 7, h: 34, persp: 1.8 }));
  S.add(X.lantern({ x: 850, y: 800, s: 0.6, phase: 1 })); S.add(X.lantern({ x: 1068, y: 800, s: 0.6, flip: -1, phase: 2 }));
  S.add(X.signpost({ x: 1270, y: 930, s: 0.75 }));
  // flower beds & bushes in the front field
  const beds = [[230, 900], [420, 930], [600, 900], [1330, 920], [1500, 950], [1700, 915], [820, 1000], [1110, 1000], [120, 980], [1830, 1000]];
  const spc = ["tulip", "daisy", "rose", "poppy", "lavender", "star", "sunflower", "bell"];
  beds.forEach(([x, y], i) => { S.add(X.flowers({ x, y, species: spc[i % spc.length], n: 7, spread: 40, h: spc[i % 8] === "sunflower" ? 70 : 42, seed: 90 + i, headSize: 1.2 })); S.add(X.flowers({ x: x + 50, y: y + 8, species: spc[(i + 3) % spc.length], n: 5, spread: 30, h: 40, seed: 120 + i, headSize: 1.1 })); });
  [[330, 940, "#e8344e"], [1600, 960, null], [700, 880, "#3b5bd6"], [1240, 990, "#e8344e"]].forEach(([x, y, b], i) => S.add(X.bush({ x, y, s: 0.9, seed: 140 + i, berries: b, flowers: b ? null : "#ff9ad5", w: 60, h: 46 })));
  for (let i = 0; i < 30; i++) { const x = r() * 1920; if (x > 720 && x < 1200) continue; S.add(X.grass({ x, y: 840 + r() * 200, s: 0.8 + r() * 0.5, seed: 200 + i, colors: ["#5aa548", "#7cc95f"] })); }
  S.add(X.mushrooms({ x: 640, y: 960, s: 0.9, seed: 3 }));
  S.add(X.rabbit({ x: 520, y: 990, s: 1.1, phase: 0.2 }));
  S.add(X.rabbit({ x: 1450, y: 1000, s: 1, phase: 0.6, color: "#f2efe8", flip: -1 }));
  S.add(X.snail({ x: 1050, y: 1010, s: 1.2, phase: 1 }));
  S.add(X.perchedBird({ x: 600, y: 909, s: 1.1, phase: 0.1 }));
  S.add(X.perchedBird({ x: 1240, y: 926, s: 1, phase: 0.5, color: "#3d7fd6", belly: "#e8f0ff", flip: -1 }));
  // big edge trees
  S.add(X.oak({ x: 70, y: 1010, s: 1.6, seed: 99, wind: 0.7, fruit: "#e8413a", fruitN: 14, h: 140 }));
  S.add(X.oak({ x: 1860, y: 1020, s: 1.7, seed: 98, wind: 0.7, blossom: "#ffc0dc", h: 140 }));
  S.add(X.squirrel({ x: 1835, y: 900, s: 1.1, flip: -1, phase: 0.3 }));
  // flying life
  S.add(X.bird({ y: 300, speed: 140, s: 0.8, phase: 0.1, color: "#3d7fd6" }));
  S.add(X.bird({ y: 380, speed: 110, s: 0.6, phase: 0.55, color: "#e8613a", dir: -1, belly: "#ffe0c0" }));
  S.add(X.bird({ y: 250, speed: 90, s: 0.5, phase: 0.8, color: "#ffffff", belly: "#e8e8e8", wing: "#f0f0f0" }));
  const bf = [["#ff8ac2", "#ffd84d"], ["#7ac8ff", "#ffffff"], ["#ffb02e", "#ff6a1a"], ["#c58cff", "#ff9ad5"], ["#fff36b", "#ffb02e"], ["#ffffff", "#9fd8ff"]];
  [[300, 860], [600, 820], [1300, 850], [1600, 870], [450, 940], [1500, 790]].forEach(([x, y], i) => S.add(X.butterfly({ x, y, rx: 110, ry: 50, colors: bf[i], phase: i * 1.7, s: 0.7 })));
  [[230, 880], [1700, 895], [1330, 900]].forEach(([x, y], i) => S.add(X.bee({ x, y, phase: i * 2, r: 30 })));
  S.add(X.fallingLeaves({ n: 5, x0: 1700, x1: 1920, y0: 600, y1: 1060, colors: ["#ffc0dc", "#ffd6e8"], speed: 30, wind: -0.3, seed: 2 }));
  // ------------------------------------------------ foreground (in front)
  for (let x = -20; x < 1960; x += 52) S.add(X.grass({ x: x + r() * 20, y: 1088, s: 1.3 + r() * 0.4, seed: 300 + x, n: 8, h: 42, colors: ["#4f9e3f", "#79c45a"] }), S.fg);
  S.add(X.flowers({ x: 60, y: 1090, species: "tulip", n: 8, spread: 70, h: 120, seed: 7, headSize: 1.8 }), S.fg);
  S.add(X.flowers({ x: 1860, y: 1090, species: "daisy", n: 9, spread: 70, h: 110, seed: 8, headSize: 1.8 }), S.fg);
  S.add(X.flowers({ x: 520, y: 1092, species: "poppy", n: 4, spread: 40, h: 60, seed: 9, headSize: 1.4 }), S.fg);
  S.add(X.flowers({ x: 1400, y: 1092, species: "star", n: 5, spread: 40, h: 60, seed: 10, headSize: 1.4 }), S.fg);
  S.add(X.butterfly({ x: 110, y: 960, rx: 60, ry: 40, colors: ["#ff6fa3", "#ffffff"], phase: 3, s: 1 }), S.fg);
  return S.done();
}

// ================================================================ THRONE ==
function throne() {
  const S = Scene(), { defs } = S, r = rng(5);
  const GOLD = X.GOLD, GOLDD = X.GOLDD, GOLDL = X.GOLDL;
  // wallpaper with a damask pattern
  const pat = el("pattern", { id: "damask", width: 64, height: 80, patternUnits: "userSpaceOnUse" });
  pat.appendChild(el("rect", { width: 64, height: 80, fill: "#7e4374" }));
  const fleur = "M32,14 C26,24 24,32 32,40 C40,32 38,24 32,14Z M32,40 C22,36 16,40 18,46 C22,44 26,44 30,46Z M32,40 C42,36 48,40 46,46 C42,44 38,44 34,46Z M28,48 H36 V52 H28Z";
  pat.appendChild(P(fleur, "#9a5a8e")); pat.appendChild(P(fleur, "#9a5a8e", { transform: "translate(-32,40)" })); pat.appendChild(P(fleur, "#9a5a8e", { transform: "translate(32,40)" }));
  defs.appendChild(pat);
  S.put(el("rect", { width: 1920, height: 830, fill: "url(#damask)" }));
  S.put(el("rect", { width: 1920, height: 830, fill: grad(defs, "wallShade", [[0, "#2a0f28", 0.35], [0.5, "#2a0f28", 0], [1, "#2a0f28", 0.3]]) }));
  // wainscot
  S.put(el("rect", { y: 640, width: 1920, height: 190, fill: "#55294f" }));
  let pan = ""; for (let x = 10; x < 1920; x += 120) pan += `M${x},662h100v146h-100Z`;
  S.put(P(pan, "none", { stroke: "#7a4370", "stroke-width": 3 }));
  S.put(P(pan, "none", { stroke: "#3e1a3a", "stroke-width": 1.5, transform: "translate(2,2)" }));
  let ros = ""; for (let x = 60; x < 1920; x += 120) ros += `M${x - 9},735a9,9 0 1 0 18,0a9,9 0 1 0 -18,0M${x - 30},700h60M${x - 30},770h60`;
  S.put(P(ros, "none", { stroke: GOLDD, "stroke-width": 2, opacity: 0.8 }));
  S.put(el("rect", { y: 634, width: 1920, height: 10, fill: GOLD })); S.put(el("rect", { y: 644, width: 1920, height: 3, fill: GOLDD }));
  // frieze
  S.put(el("rect", { width: 1920, height: 40, fill: GOLD })); S.put(el("rect", { y: 40, width: 1920, height: 12, fill: GOLDD }));
  let dent = ""; for (let x = 0; x < 1920; x += 18) dent += `M${x},52h10v10h-10Z`; S.put(P(dent, GOLDD));
  let scroll = ""; for (let x = 20; x < 1920; x += 60) scroll += `M${x},20 c10,-14 24,-14 30,0 c6,14 20,14 30,0`; S.put(P(scroll, "none", { stroke: GOLDD, "stroke-width": 2.5 }));
  // ---- windows with animated outdoor view
  const sky = grad(defs, "skyW", [[0, "#7cc4f0"], [1, "#e4f6ff"]]);
  const winX = [360, 1560], ww = 190, wy = 130, wh = 500;
  winX.forEach((cx, wi) => {
    const x = cx - ww / 2, archD = (o) => `M${x - o},${wy + wh + o} V${wy + ww / 2} A${ww / 2 + o},${ww / 2 + o} 0 0 1 ${x + ww + o},${wy + ww / 2} V${wy + wh + o}Z`;
    S.put(P(archD(18), GOLDD)); S.put(P(archD(12), GOLD));
    const cp = el("clipPath", { id: "winClip" + wi }); cp.appendChild(P(archD(0), "#000")); defs.appendChild(cp);
    const view = el("g", { "clip-path": `url(#winClip${wi})` }); S.put(view);
    view.appendChild(el("rect", { x, y: wy, width: ww, height: wh, fill: sky }));
    for (let k = 0; k < 3; k++) { const c = X.cloud({ x: x + k * 110, y: wy + 70 + k * 60, s: 0.45, speed: 8 + k * 2, seed: 60 + k + wi * 3, wrapA: x - 90, wrapB: x + ww + 90 }); view.appendChild(c.g); S.ups.push(c.update); }
    view.appendChild(P(`M${x},${wy + 400} L${x + 50},${wy + 300} L${x + 95},${wy + 370} L${x + 140},${wy + 280} L${x + ww},${wy + 350} V${wy + wh} H${x}Z`, "#9ab8d6"));
    view.appendChild(P(`M${x + 140},${wy + 280} L${x + 124},${wy + 306} L${x + 140},${wy + 300} L${x + 156},${wy + 308}Z M${x + 50},${wy + 300} L${x + 38},${wy + 326} L${x + 52},${wy + 320} L${x + 62},${wy + 328}Z`, "#fff"));
    view.appendChild(P(`M${x},${wy + 440} C${x + 60},${wy + 410} ${x + 120},${wy + 430} ${x + ww},${wy + 410} V${wy + wh} H${x}Z`, "#7cbf63"));
    view.appendChild(P(circ([[x + 30, wy + 440, 16], [x + 46, wy + 434, 14], [x + 160, wy + 425, 18], [x + 140, wy + 432, 12]]), "#4f9e3f"));
    // tiny tower on the hill
    if (wi === 0) view.appendChild(P(`M${x + 120},${wy + 425} v-40 h14 v40Z M${x + 116},${wy + 385} l11,-18 l11,18Z`, "#f4e7d2"));
    for (let k = 0; k < 2; k++) { const b = X.bird({ y: wy + 160 + k * 90, x0: x - 60, x1: x + ww + 60, speed: 40 + k * 15, s: 0.35, phase: k * 0.5 + wi * 0.3, dir: k ? -1 : 1, bob: 10, color: k ? "#3d7fd6" : "#ffffff", belly: "#eeeeee" }); view.appendChild(b.g); S.ups.push(b.update); }
    // mullions + leaded diamonds
    let lead = ""; for (let k = -6; k <= 6; k++) lead += `M${x + ww / 2 + k * 32},${wy}l${-160},${wh}M${x + ww / 2 + k * 32},${wy}l${160},${wh}`;
    view.appendChild(P(lead, "none", { stroke: "#ffffff", "stroke-width": 0.8, opacity: 0.25 }));
    view.appendChild(P(`M${cx},${wy} V${wy + wh} M${x},${wy + 200} H${x + ww} M${x},${wy + 360} H${x + ww}`, "none", { stroke: GOLDL, "stroke-width": 7 }));
    view.appendChild(P(`M${x + 20},${wy + 260} l40,-60 M${x + 30},${wy + 290} l20,-30`, "none", { stroke: "#ffffff", "stroke-width": 5, opacity: 0.35 }));
    S.put(el("rect", { x: x - 30, y: wy + wh + 10, width: ww + 60, height: 16, rx: 4, fill: GOLD }));
    S.put(el("rect", { x: x - 22, y: wy + wh + 26, width: ww + 44, height: 8, fill: GOLDD }));
  });
  // ---- columns
  const marble = grad(defs, "marble", [[0, "#efe2cf"], [0.6, "#f8efe2"], [1, "#d8c4a6"]], 1, 0);
  for (const x of [120, 600, 1320, 1800]) {
    S.put(el("rect", { x: x - 42, y: 62, width: 84, height: 760, fill: marble }));
    let fl = ""; for (let k = -3; k <= 3; k++) fl += `M${x + k * 11},118V760`;
    S.put(P(fl, "none", { stroke: "#cdb593", "stroke-width": 2.5 }));
    S.put(P(`M${x - 30},200 C${x - 10},260 ${x - 34},330 ${x - 12},420 M${x + 18},480 C${x + 4},540 ${x + 24},600 ${x + 10},700`, "none", { stroke: "#c0a888", "stroke-width": 1.2, opacity: 0.6 }));
    S.put(P(`M${x - 58},62 h116 v18 h-10 c0,22 -16,26 -30,26 h-36 c-14,0 -30,-4 -30,-26 h-10Z`, GOLD, { stroke: GOLDD, "stroke-width": 2 }));
    S.put(P(`M${x - 40},90 a10,10 0 1 1 0.1,0 M${x + 40},90 a10,10 0 1 1 0.1,0`, "none", { stroke: GOLDD, "stroke-width": 3 }));
    S.put(P(`M${x - 50},760 h100 l8,26 h-116Z M${x - 60},786 h120 v36 h-120Z`, GOLD, { stroke: GOLDD, "stroke-width": 2 }));
    // wall sconce on column
    S.put(P(`M${x - 8},470 h16 l-4,24 h-8Z`, GOLD));
    S.add(X.candle({ x, y: 470, h: 26, phase: x }));
  }
  // ---- curtains around windows
  winX.forEach((cx, wi) => {
    S.add(X.curtain({ x: cx - 145, y: 70, w: 110, h: 640, side: 1, phase: wi * 2, color: "#7d2a8a" }));
    S.add(X.curtain({ x: cx + 145, y: 70, w: 110, h: 640, side: -1, phase: wi * 2 + 1, color: "#7d2a8a" }));
    S.put(el("rect", { x: cx - 215, y: 62, width: 430, height: 18, rx: 8, fill: GOLDD }));
    let val = `M${cx - 210},78`; for (let k = 0; k < 7; k++) val += `q30,46 60,0`; S.put(P(val + `V70H${cx - 210}Z`, "#6a2277"));
    let tas = ""; for (let k = 0; k <= 7; k++) tas += `M${cx - 210 + k * 60},78v14`; S.put(P(tas, "none", { stroke: GOLD, "stroke-width": 4 }));
    S.put(P(`M${cx - 210},78` + Array.from({ length: 7 }, () => "q30,46 60,0").join(""), "none", { stroke: GOLD, "stroke-width": 4 }));
  });
  // ---- throne backdrop (tapestry) + canopy
  S.put(el("rect", { x: 770, y: 100, width: 380, height: 700, fill: "#9c1b34" }));
  S.put(el("rect", { x: 782, y: 112, width: 356, height: 676, fill: "none", stroke: GOLD, "stroke-width": 5 }));
  let tp = ""; for (let y = 140; y < 780; y += 40) for (let x = 800; x < 1130; x += 40) tp += `M${x + ((y / 40) % 2) * 20},${y}l5,-7l5,7l-5,7Z`;
  S.put(P(tp, "#c8384e"));
  S.put(el("circle", { cx: 960, cy: 250, r: 70, fill: "#7a1228", stroke: GOLD, "stroke-width": 6 }));
  S.put(P("M915,275 L908,215 L935,240 L960,200 L985,240 L1012,215 L1005,275Z", GOLD, { stroke: GOLDD, "stroke-width": 2 }));
  S.put(P(circ([[935, 258, 5], [960, 254, 6], [985, 258, 5]]), "#2f6fd6"));
  S.put(P(circ([[908, 213, 5], [960, 198, 6], [1012, 213, 5]]), GOLDL));
  let can = "M740,70 H1180 V112"; for (let k = 0; k < 11; k++) can += `q-20,30 -40,0`; S.put(P(can + "Z", "#7a1228"));
  S.put(P("M740,112" + Array.from({ length: 11 }, () => "q20,30 40,0").join(""), "none", { stroke: GOLD, "stroke-width": 5 }));
  S.put(el("rect", { x: 730, y: 60, width: 460, height: 16, rx: 6, fill: GOLD }));
  S.put(P("M942,60 L960,20 L978,60Z", GOLD));
  // banners flanking throne
  S.add(X.banner({ x: 795, y: 125, w: 80, h: 300, color: "#45276a", phase: 0.3 }));
  S.add(X.banner({ x: 1125, y: 125, w: 80, h: 300, color: "#45276a", phase: 1.3, emblem: "heart" }));
  // portraits, shields between window bays
  S.add(X.portrait({ x: 690, y: 330, w: 96, h: 130, kind: "king" }));
  S.add(X.portrait({ x: 1230, y: 330, w: 96, h: 130, kind: "queen" }));
  S.add(X.shieldSwords({ x: 690, y: 450, s: 0.75 }));
  S.add(X.shieldSwords({ x: 1230, y: 450, s: 0.75, c1: "#b3203b", c2: "#2f6fd6" }));
  S.add(X.portrait({ x: 120, y: 250, w: 60, h: 80, kind: "landscape", b: 9 }));
  S.add(X.portrait({ x: 1800, y: 250, w: 60, h: 80, kind: "landscape", b: 9 }));
  // ---- floor: perspective marble tiles
  S.put(el("rect", { y: 822, width: 1920, height: 258, fill: "#e8d6b8" }));
  const vx = 960, vy = 560, rowsY = [822, 842, 866, 896, 934, 980, 1036, 1100];
  let dA = "", dB = ""; const cols = 26;
  const xAt = (k, y) => vx + (k * 90 - vx + 0) * 0 + ((k - cols / 2) * 150) * ((y - vy) / (1080 - vy));
  for (let i = 0; i < rowsY.length - 1; i++) for (let k = 0; k < cols; k++) {
    const y0 = rowsY[i], y1 = rowsY[i + 1];
    const d = `M${n1(xAt(k, y0))},${y0}L${n1(xAt(k + 1, y0))},${y0}L${n1(xAt(k + 1, y1))},${y1}L${n1(xAt(k, y1))},${y1}Z`;
    if ((i + k) % 2) dA += d; else dB += d;
  }
  S.put(P(dA, "#f4e9d6")); S.put(P(dB, "#c9ab84"));
  S.put(el("rect", { y: 822, width: 1920, height: 258, fill: grad(defs, "floorShade", [[0, "#3a1a30", 0.35], [0.4, "#3a1a30", 0.05], [1, "#3a1a30", 0.15]]) }));
  // reflections of columns and windows
  const refl = grad(defs, "refl", [[0, "#ffffff", 0.35], [1, "#ffffff", 0]]);
  for (const x of [120, 600, 1320, 1800]) S.put(el("rect", { x: x - 40, y: 824, width: 80, height: 150, fill: refl, opacity: 0.5 }));
  for (const x of winX) S.put(el("rect", { x: x - 90, y: 824, width: 180, height: 120, fill: grad(defs, "reflW" + x, [[0, "#cfeaff", 0.3], [1, "#cfeaff", 0]]) }));
  // light beams from windows (semi-transparent polygons) + dust motes
  const beam = grad(defs, "beam", [[0, "#fff6d0", 0.32], [1, "#fff6d0", 0]]);
  S.put(P("M270,140 L450,140 L900,1080 L520,1080Z", beam));
  S.put(P("M1470,140 L1650,140 L1400,1080 L1020,1080Z", beam));
  S.put(P("M330,600 C420,600 760,1000 760,1060", "none"));
  S.add(X.dustMotes({ beam: [360, 160, 710, 1050, 180, 380], n: 34, seed: 3 }));
  S.add(X.dustMotes({ beam: [1560, 160, 1210, 1050, 180, 380], n: 34, seed: 4 }));
  // round rugs left/right
  S.put(X.rugPattern(360, 930, 210, 46, "#2f4f8f", "#a3152f"));
  S.put(X.rugPattern(1560, 930, 210, 46, "#2f4f8f", "#a3152f"));
  // dais steps
  S.put(el("rect", { x: 720, y: 790, width: 480, height: 18, fill: "#d9c09a" })); S.put(el("rect", { x: 720, y: 790, width: 480, height: 4, fill: "#f6e7cf" }));
  S.put(el("rect", { x: 690, y: 808, width: 540, height: 20, fill: "#cbb08a" })); S.put(el("rect", { x: 690, y: 808, width: 540, height: 4, fill: "#f0dfc4" }));
  S.put(el("rect", { x: 760, y: 770, width: 400, height: 22, fill: "#e2cba6" }));
  // the throne
  S.put(P("M860,770 L860,560 C860,470 930,440 960,410 C990,440 1060,470 1060,560 L1060,770Z", "#e8b931"));
  S.put(P("M860,770 L860,560 C860,470 930,440 960,410 C990,440 1060,470 1060,560 L1060,770Z", "none", { stroke: GOLDD, "stroke-width": 3 }));
  S.put(P("M884,740 L884,575 C884,500 935,480 960,455 C985,480 1036,500 1036,575 L1036,740Z", "#a3152f"));
  let tuft = ""; for (let y = 520; y < 720; y += 36) for (let x = 900; x < 1030; x += 34) if (y > 540 || (x > 930 && x < 1000)) tuft += `M${x + ((y / 36) % 2) * 17},${y}a2.5,2.5 0 1 0 0.1,0`;
  S.put(P(tuft, "none", { stroke: "#e8b931", "stroke-width": 3 }));
  S.put(P("M884,740 L884,575 C884,500 935,480 960,455", "none", { stroke: "#c42340", "stroke-width": 6, opacity: 0.6 }));
  S.put(el("circle", { cx: 960, cy: 402, r: 15, fill: "#e8b931", stroke: GOLDD, "stroke-width": 2 }));
  S.put(el("circle", { cx: 960, cy: 402, r: 6, fill: "#b3203b" }));
  S.put(P(circ([[960, 520, 7], [912, 600, 5], [1008, 600, 5]]), "#2f6fd6", { stroke: GOLD, "stroke-width": 3 }));
  S.put(el("rect", { x: 840, y: 690, width: 240, height: 44, rx: 12, fill: "#c4182f" }));
  S.put(el("rect", { x: 846, y: 694, width: 228, height: 10, rx: 5, fill: "#e0364c", opacity: 0.7 }));
  for (const x of [840, 1080]) { S.put(el("rect", { x: x - 24, y: 640, width: 48, height: 130, rx: 10, fill: "#e8b931", stroke: GOLDD, "stroke-width": 2 })); S.put(el("circle", { cx: x, cy: 630, r: 18, fill: "#f3d36b", stroke: GOLDD, "stroke-width": 2 })); S.put(el("circle", { cx: x - 5, cy: 625, r: 5, fill: "#fff6c0" })); }
  S.put(P("M850,770 l-10,22 h40 l-6,-22Z M1070,770 l10,22 h-40 l6,-22Z", GOLDD));
  // carpet runner
  S.put(P("M860,828 L1060,828 L1320,1080 L600,1080Z", "#b3203b"));
  S.put(P("M874,828 L622,1080 M1046,828 L1298,1080", "none", { stroke: GOLD, "stroke-width": 8 }));
  S.put(P("M890,828 L648,1080 M1030,828 L1272,1080", "none", { stroke: GOLD, "stroke-width": 2 }));
  let fr = ""; for (let x = 604; x < 1318; x += 9) fr += `M${x},1072v8`; S.put(P(fr, "none", { stroke: GOLDL, "stroke-width": 3 }));
  let dia = ""; for (const [y, w] of [[860, 12], [910, 16], [980, 20], [1060, 26]]) dia += `M960,${y - w}l${w},${w}l${-w},${w}l${-w},${-w}Z`;
  S.put(P(dia, GOLD, { opacity: 0.85 }));
  // standing candelabras
  for (const x of [500, 1420]) {
    S.put(el("rect", { x: x - 5, y: 540, width: 10, height: 290, fill: "#c9982f" }));
    S.put(P(`M${x - 36},830 Q${x},800 ${x + 36},830Z`, "#c9982f"));
    S.put(P(`M${x - 54},540 Q${x},580 ${x + 54},540`, "none", { stroke: "#c9982f", "stroke-width": 8 }));
    S.put(P(`M${x - 18},620 a18,10 0 1 0 36,0 a18,10 0 1 0 -36,0`, "#c9982f"));
    for (const dx of [-54, 0, 54]) S.add(X.candle({ x: x + dx, y: dx ? 540 : 528, h: 40, phase: x + dx }));
  }
  // guards far back + potted plants + vases
  S.add(X.guard({ x: 690, y: 828, s: 0.95 }));
  S.add(X.guard({ x: 1230, y: 828, s: 0.95, flip: -1, color: "#2f4f8f" }));
  S.add(X.vase({ x: 560, y: 830, s: 0.9, seed: 5, colors: ["#f27ab0", "#ffd0e0", "#ffffff"] }));
  S.add(X.vase({ x: 1360, y: 830, s: 0.9, seed: 6, colors: ["#ffd84d", "#ff9a4a", "#ffffff"], trim: "#b3203b" }));
  S.add(X.pottedPlant({ x: 200, y: 832, s: 0.8, seed: 3 }));
  S.add(X.pottedPlant({ x: 1720, y: 832, s: 0.8, seed: 4, pot: "#3f6fb5" }));
  // sleeping cat on a cushion beside the throne
  S.put(el("ellipse", { cx: 1150, cy: 810, rx: 52, ry: 12, fill: "#2f4f8f" }));
  S.put(el("ellipse", { cx: 1150, cy: 806, rx: 48, ry: 9, fill: "#3f6fc5" }));
  S.add(X.catSleeping({ x: 1150, y: 808, s: 0.55, phase: 0.5 }));
  // chandelier
  S.add(X.chandelier({ x: 960, y: 0, len: 70, amp: 1.3 }));
  // --------------------------------------------- foreground: corner drapes + plants
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? 0 : 1920, sw = el("g"); S.fg.appendChild(sw);
    sw.appendChild(P(`M${x0},0 H${x0 - s * 300} C${x0 - s * 240},60 ${x0 - s * 140},120 ${x0 - s * 60},150 C${x0 - s * 40},260 ${x0 - s * 20},330 ${x0},360Z`, "#6a1a2e"));
    sw.appendChild(P(`M${x0 - s * 300},0 C${x0 - s * 240},60 ${x0 - s * 140},120 ${x0 - s * 60},150 C${x0 - s * 40},260 ${x0 - s * 20},330 ${x0},360`, "none", { stroke: GOLD, "stroke-width": 7 }));
    sw.appendChild(P(`M${x0 - s * 250},10 C${x0 - s * 180},70 ${x0 - s * 120},100 ${x0 - s * 70},120 M${x0 - s * 180},6 C${x0 - s * 120},50 ${x0 - s * 80},80 ${x0 - s * 40},100`, "none", { stroke: "#4a0f1f", "stroke-width": 6, opacity: 0.6 }));
    sw.appendChild(P(`M${x0 - s * 60},150 l${-s * 8},50 h${s * 16}Z`, GOLD));
    sw.appendChild(el("circle", { cx: x0 - s * 60, cy: 206, r: 8, fill: GOLD }));
    S.ups.push((t) => sw.setAttribute("transform", `translate(${x0},0) skewX(${n1((0.8 * sin(t * 0.6 + s)) * 10) / 10}) translate(${-x0},0)`));
  }
  S.add(X.pottedPlant({ x: 40, y: 1120, s: 0.75, seed: 8, pot: "#c0603a" }), S.fg);
  S.add(X.vase({ x: 1860, y: 1100, s: 1.2, seed: 9, colors: ["#ffffff", "#ff9ad5"] }), S.fg);
  return S.done();
}

// ================================================================ FOREST ==
const FP = {
  day: { sky: [[0, "#6cbdee"], [0.6, "#bfe6fb"], [1, "#e3f6ff"]], mtnFar: "#b4cde4", mtn: "#8fb2d4", snow: "#ffffff", hill: "#8cc27a", forestFar: "#5e9a5a", pine: "#3f8a4a", pine2: "#357a40", meadow: "#6cb357", ground: "#5aa548", path: "#d8b67d", leaf: ["#3b7f34", "#4f9e3f", "#72bd52", "#a6dd70"], birch: ["#6aa83c", "#8cc64e", "#b5e070"], water: ["#7cc8ea", "#4a9fd0"], rock: "#9aa2ab", moss: "#6aa83c", trunk: "#7a4f2e", grass: ["#3f8a35", "#6cbf4f"], fgGrass: ["#2f7a2f", "#58a845"], mist: "#ffffff", cloud: "#ffffff", cloudS: "#dcebf7" },
  storm: { sky: [[0, "#1f283d"], [0.6, "#3e4a62"], [1, "#59677f"]], mtnFar: "#4a566c", mtn: "#3d4a63", snow: "#9aa4b8", hill: "#3d5a48", forestFar: "#2e4a3a", pine: "#2a4a3a", pine2: "#223f31", meadow: "#3c6a45", ground: "#35603f", path: "#7d7058", leaf: ["#1f3d26", "#2f5a35", "#3b6b40", "#4f7f50"], birch: ["#3a5a32", "#4a6e3e", "#5f824c"], water: ["#55698a", "#3d4f6c"], rock: "#5c6470", moss: "#3f6040", trunk: "#4e3a2a", grass: ["#284a2e", "#3f6a44"], fgGrass: ["#1f3a24", "#34583a"], mist: "#8a96aa", cloud: "#3a465e", cloudS: "#2a3448" },
  sunset: { sky: [[0, "#e8707a"], [0.45, "#f8a35e"], [0.75, "#ffd08a"], [1, "#ffe9bd"]], mtnFar: "#d99aa0", mtn: "#b07a99", snow: "#ffe0d0", hill: "#a99a62", forestFar: "#6f7a4a", pine: "#4b6a3e", pine2: "#3f5a34", meadow: "#8aa552", ground: "#6b9a45", path: "#d9a96e", leaf: ["#4a6a2c", "#5f8f3e", "#8aaa48", "#e0b45a"], birch: ["#8a9a3c", "#b0b04e", "#e0c060"], water: ["#f4b088", "#c98a8a"], rock: "#a08a80", moss: "#7a9a40", trunk: "#6a4028", grass: ["#4f7a30", "#8aab4a"], fgGrass: ["#3f6026", "#7a9a3a"], mist: "#ffd8b0", cloud: "#ffd2b8", cloudS: "#e89a8a" },
};

function forest(variant = "day") {
  if (!FP[variant]) variant = "day";
  const C = FP[variant], S = Scene(), { defs } = S, r = rng(11), storm = variant === "storm", sunset = variant === "sunset";
  const W = storm ? 4.5 : 1, lean = storm ? 3 : 0; // wind strength
  S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "skyF" + variant, C.sky) }));
  if (variant === "day") S.add(X.sun({ x: 300, y: 130, r: 55, spin: 3 }));
  if (sunset) { S.put(el("circle", { cx: 1480, cy: 500, r: 260, fill: "#fff1b8", opacity: 0.25 })); S.add(X.sun({ x: 1480, y: 500, r: 100, spin: 2, color: "#fff0b0", glow: "#ffe08a", rayColor: "#fff3c0", rayOp: 0.25, rayLen: 3.2 })); }
  // clouds
  const cs = storm ? [[100, 90, 1.4], [600, 60, 1.6], [1100, 110, 1.5], [1600, 70, 1.6], [350, 200, 1.1], [1350, 220, 1.2], [1900, 180, 1.3]] : [[150, 110, 1.0], [780, 70, 0.8], [1350, 150, 0.9], [1850, 100, 0.8], [500, 230, 0.5]];
  cs.forEach(([x, y, s], i) => S.add(X.cloud({ x, y, s, seed: 5 + i, color: C.cloud, shadow: C.cloudS, speed: storm ? 45 + i * 8 : 8 + i * 2, op: storm ? 0.95 : 0.9, w: storm ? 230 : 170 })));
  if (sunset) { S.add(X.flock({ y: 260, n: 7, speed: 55, s: 0.9, phase: 0.2, color: "#4a2a3a", climb: -40 })); S.add(X.flock({ y: 340, n: 5, speed: 45, s: 0.7, phase: 0.7, color: "#5a3040" })); }
  if (variant === "day") S.add(X.flock({ y: 190, n: 7, speed: 45, s: 0.8, phase: 0.3, color: "#3b4458" }));
  // mountains + waterfall
  S.put(P("M0,520 L160,380 L300,450 L480,300 L640,430 L800,360 L960,470 L1120,330 L1300,460 L1460,320 L1640,420 L1800,340 L1920,400 L1920,720 L0,720Z", C.mtnFar)); mtnDetail(S, "M0,520 L160,380 L300,450 L480,300 L640,430 L800,360 L960,470 L1120,330 L1300,460 L1460,320 L1640,420 L1800,340 L1920,400 L1920,720 L0,720Z", C.mtnFar, r);
  S.put(P("M0,560 L220,330 L400,480 L640,260 L860,500 L1080,340 L1300,520 L1520,300 L1720,470 L1920,360 L1920,720 L0,720Z", C.mtn)); mtnDetail(S, "M0,560 L220,330 L400,480 L640,260 L860,500 L1080,340 L1300,520 L1520,300 L1720,470 L1920,360 L1920,720 L0,720Z", C.mtn, r);
  S.put(P("M640,260 L590,320 L625,310 L650,330 L680,305 L700,315Z M1520,300 L1470,360 L1505,350 L1528,370 L1555,345 L1575,355Z M220,330 L190,368 L220,360 L245,372Z M1080,340 L1050,376 L1074,370 L1090,384 L1110,370Z", C.snow));
  S.put(P("M640,260 L700,315 L740,350 L660,322Z M1520,300 L1575,355 L1610,380 L1540,360Z", shade(C.mtn, -0.15), { opacity: 0.7 }));
  // far hills + far forest silhouette
  S.put(P("M0,650 C260,600 520,640 760,620 C1000,600 1200,640 1420,630 C1640,610 1800,630 1920,620 L1920,760 L0,760Z", C.hill));
  let ff = "", ff2 = ""; for (let x = -10; x < 1940; x += 10 + r() * 8) { const h = 50 + r() * 60, y = 630 + sin(x * 0.01) * 10; ff += `M${n1(x - 11)},${n1(y + 40)}L${n1(x)},${n1(y - h)}L${n1(x + 11)},${n1(y + 40)}Z`; }
  for (let x = -10; x < 1940; x += 14 + r() * 10) { const h = 30 + r() * 40, y = 660 + sin(x * 0.013) * 8; ff2 += `M${n1(x - 12)},${n1(y + 30)}L${n1(x)},${n1(y - h)}L${n1(x + 12)},${n1(y + 30)}Z`; }
  S.put(P(ff, mix(C.forestFar, C.mtnFar, 0.45))); S.put(P(ff2, C.forestFar));
  // rocky cliff with the waterfall
  S.put(P("M1370,700 L1385,560 L1405,470 L1430,425 L1470,415 L1515,425 L1545,480 L1565,580 L1580,700Z", shade(C.rock, -0.25)));
  S.put(P("M1515,425 L1545,480 L1565,580 L1580,700 L1530,700 L1525,560Z", shade(C.rock, -0.4), { opacity: 0.6 }));
  S.put(P("M1392,560 l30,-6 M1400,500 l22,-4 M1540,520 l-20,-4 M1552,600 l-24,-2 M1388,630 l26,0", "none", { stroke: shade(C.rock, -0.5), "stroke-width": 2 }));
  S.put(P(circ([[1390, 600, 14], [1405, 585, 12], [1560, 610, 14], [1548, 560, 10], [1420, 470, 9]]), C.moss, { opacity: 0.8 }));
  const wfC = storm ? "#7d95b5" : sunset ? "#ffd6b0" : "#bfe6f8";
  S.put(P("M1436,430 C1450,424 1490,424 1504,430 L1516,690 L1424,690Z", wfC));
  S.put(P("M1420,436 C1440,420 1500,420 1520,436 L1504,442 C1490,432 1450,432 1436,442Z", shade(C.mtn, -0.2)));
  S.add(X.waterFlow(Array.from({ length: 8 }, (_, i) => `M${1442 + i * 8},432 L${1434 + i * 10},690`), { speed: 260, dash: "30 34", width: 3, op: 0.75 }));
  const mist = el("g"); S.put(mist); const mp = [];
  for (let i = 0; i < 7; i++) { const c = el("circle", { r: 24, fill: C.mist }); mist.appendChild(c); mp.push(c); }
  S.ups.push((t) => mp.forEach((c, i) => { const u = frac(t / 3 + i / 7); c.setAttribute("cx", n1(1470 + (i - 3) * 18 + sin(i * 3) * 10 + (i - 3) * u * 20)); c.setAttribute("cy", n1(690 - u * 40)); c.setAttribute("r", n1(16 + u * 26)); c.setAttribute("opacity", n1((1 - u) * 0.55 * 100) / 100); }));
  // mist band
  const mb = el("g", { opacity: storm ? 0.25 : 0.35 }); S.put(mb);
  const band = P(ells([[300, 690, 340, 18], [1000, 700, 420, 16], [1700, 685, 300, 18], [2400, 690, 340, 18]]), C.mist); mb.appendChild(band);
  S.ups.push((t) => band.setAttribute("transform", `translate(${n1(-((t * (storm ? 30 : 6)) % 700))},0)`));
  // mid pines
  for (let i = 0; i < 34; i++) { const x = (i / 33) * 1960 - 20 + r() * 30, big = !(x > 1400 && x < 1550); if (!big) continue; S.add(X.pine({ x, y: 695 + r() * 20, s: big ? 0.5 + r() * 0.3 : 0.3, seed: 30 + i, color: i % 3 ? C.pine : mix(C.pine, C.pine2, 0.5), wind: W * 0.6, lean: lean * 0.6, h: 260, w: 70 })); }
  S.put(P("M0,710 C300,690 700,720 1000,705 C1350,690 1650,715 1920,700 L1920,1080 L0,1080Z", C.meadow));
  for (let i = 0; i < 18; i++) { const x = (i / 17) * 1920 + r() * 40 - 20; if (x > 1370 && x < 1580) continue; S.add(X.pine({ x, y: 735 + r() * 25, s: 0.7 + r() * 0.3, seed: 60 + i, color: C.pine2, wind: W * 0.7, lean: lean * 0.7, h: 260, w: 80, cones: true })); }
  // stream from waterfall to pond
  const wg = grad(defs, "fW" + variant, [[0, C.water[0]], [1, C.water[1]]]);
  S.put(P("M1424,690 L1516,690 C1520,720 1490,740 1470,760 C1450,780 1480,790 1500,800 L1380,800 C1360,780 1400,760 1410,740 C1420,720 1410,705 1424,690Z", wg));
  S.put(P(ells([[1470, 694, 70, 12]]), C.mist, { opacity: 0.5 }));
  S.add(X.waterFlow(["M1450,700 C1440,730 1420,760 1420,800", "M1480,700 C1470,730 1450,760 1460,800", "M1500,705 C1490,740 1460,770 1480,800"], { speed: 60, dash: "14 30", width: 2, op: 0.6 }));
  // mid trees (behind characters)
  const midT = [[330, 790, 0.8, "oak"], [640, 780, 0.65, "birch"], [800, 775, 0.7, "oak"], [1180, 778, 0.65, "birch"], [1300, 790, 0.78, "oak"], [1640, 790, 0.7, "willow"], [520, 770, 0.55, "birch"], [1020, 768, 0.62, "oak"], [160, 785, 0.7, "oak"], [920, 785, 0.55, "birch"], [1110, 790, 0.7, "oak"], [700, 795, 0.75, "oak"], [1770, 790, 0.7, "birch"], [440, 795, 0.6, "oak"]];
  for (const [x, y, s, k] of midT) {
    if (sunset) S.put(P(`M${x},${y} L${x - 330 * s},${y + 22 * s} L${x - 330 * s},${y + 40 * s} L${x + 10},${y + 6}Z`, "#3a2a20", { opacity: 0.12 }));
    if (k === "oak") S.add(X.oak({ x, y, s, seed: x, leaf: C.leaf, trunk: C.trunk, wind: W, lean, h: 130, R: 95, fruit: !storm && x % 3 === 0 ? (sunset ? "#d9622b" : "#e8413a") : null, fruitN: 8 }));
    else if (k === "birch") S.add(X.birch({ x, y, s, seed: x, leaf: C.birch, wind: W, lean, h: 220 }));
    else S.add(X.willow({ x, y, s, seed: x, leaf: [C.leaf[0], C.leaf[1], C.leaf[2]], trunk: C.trunk, wind: W }));
  }
  for (const [x, y, s, b] of [[250, 805, 0.9, "#3b5bd6"], [580, 800, 0.8, null], [870, 802, 0.8, "#e8344e"], [1060, 800, 0.7, null], [1230, 805, 0.8, null], [1760, 808, 0.9, "#e8344e"], [60, 800, 0.9, null], [380, 812, 0.7, null]]) S.add(X.bush({ x, y, s, seed: x, leaf: C.leaf, berries: storm ? null : b, flowers: !storm && !b && x % 2 ? "#ffffff" : null, wind: W * 0.5, w: 60, h: 44 }));
  // ground
  S.put(P("M0,800 C400,770 900,800 1920,770 L1920,1080 L0,1080Z", C.ground));
  // pond
  S.put(P("M1180,830 C1180,792 1320,780 1480,782 C1640,784 1780,796 1790,830 C1795,866 1640,884 1480,884 C1310,884 1180,868 1180,830Z", shade(C.ground, -0.25)));
  S.put(P("M1190,830 C1190,798 1320,788 1480,790 C1640,792 1776,800 1780,830 C1784,860 1640,876 1480,876 C1320,876 1190,862 1190,830Z", wg));
  S.put(P(ells([[1360, 806, 120, 6], [1600, 812, 110, 5]]), "#ffffff", { opacity: sunset ? 0.35 : 0.25 }));
  S.add(X.waterFlow(["M1220,830 C1320,826 1420,834 1520,830 C1620,826 1700,832 1760,830", "M1250,850 C1350,846 1450,854 1550,850 C1640,846 1700,852 1740,850"], { speed: storm ? 60 : 14, dash: "20 50", width: 2, op: 0.4 }));
  if (variant !== "storm") S.add(X.sparkles({ n: 8, x0: 1220, x1: 1760, y0: 800, y1: 865, seed: 5, color: sunset ? "#fff0c0" : "#ffffff" }));
  [[1250, 840, 18, null], [1310, 862, 22, "#ffb0d0"], [1560, 860, 20, null], [1700, 842, 24, "#ffffff"], [1640, 866, 16, null], [1420, 868, 18, null]].forEach(([x, y, rr, f]) => S.add(X.lilyPad({ x, y, r: rr, flower: f, color: storm ? "#2f5a35" : "#4f9e3f" })));
  S.add(X.frog({ x: 1560, y: 858, s: 0.7, phase: 0.3, color: storm ? "#3f8a3a" : "#5cb83a" }));
  if (!storm) {
    S.add(X.duck({ x: 1400, y: 836, s: 0.7, range: 90, speed: 0.12, phase: 0.5 }));
    S.add(X.duck({ x: 1445, y: 842, s: 0.4, range: 90, speed: 0.12, phase: 0.5 - 0.35, kind: "duckling" }));
    S.add(X.duck({ x: 1475, y: 846, s: 0.4, range: 90, speed: 0.12, phase: 0.5 - 0.6, kind: "duckling" }));
    S.add(X.fish({ x: 1480, y: 850, period: 8, phase: 0.6, s: 0.5 }));
    S.add(X.dragonfly({ x: 1400, y: 780, rx: 260, ry: 60, phase: 0.3 }));
    S.add(X.dragonfly({ x: 1600, y: 800, rx: 200, ry: 50, phase: 0.7, color: "#d94a8a" }));
  } else {
    // puddle rings on the pond and path
    const rings = el("g"); S.put(rings); const rr = [];
    for (let i = 0; i < 16; i++) { const e = el("ellipse", { fill: "none", stroke: "#c8d4e8", "stroke-width": 1.4 }); rings.appendChild(e); rr.push([e, i]); }
    S.ups.push((t) => rr.forEach(([e, i]) => { const cyc = Math.floor(t / 0.9 + i * 0.37), u = frac(t / 0.9 + i * 0.37), q = rng(cyc * 97 + i * 13); q(); const onPond = i < 11; const x = onPond ? 1230 + q() * 520 : 820 + q() * 200, y = onPond ? 805 + q() * 60 : 960 + q() * 90; e.setAttribute("cx", n1(x)); e.setAttribute("cy", n1(y)); e.setAttribute("rx", n1(3 + u * 22)); e.setAttribute("ry", n1(1 + u * 6)); e.setAttribute("opacity", n1((1 - u) * 0.8 * 100) / 100); }));
  }
  for (const [x, y] of [[1190, 830], [1780, 826], [1240, 800], [1700, 804]]) S.add(X.reeds({ x, y, s: 0.75, seed: x, color: storm ? "#3f6a3a" : "#5b8f3a", wind: W }));
  // path
  S.put(P("M720,1080 C780,970 900,880 1080,810 L1170,800 C1040,870 990,960 1130,1080Z", C.path));
  S.put(P("M720,1080 C780,970 900,880 1080,810 L1100,808 C930,880 800,970 750,1080Z", shade(C.path, -0.12)));
  const peb = []; for (let i = 0; i < 40; i++) { const v = r(), y = 810 + v * 270, xc = 1100 - v * 180 - v * v * 60; peb.push([xc + (r() - 0.5) * (60 + v * 300), y, 1.5 + r() * 3 * v + 1]); }
  S.put(P(circ(peb), shade(C.path, -0.2)));
  if (storm) S.put(P(ells([[880, 1010, 70, 12], [1010, 960, 50, 8]]), "#5a6e8a", { opacity: 0.8 }));
  groundDetail(S, r, 0, 1920, 815, 1060, 300, shade(C.ground, -0.3), (x, y) => { const v = (y - 810) / 270; return (x > 1060 - 360 * v && x < 1190 - 40 * v) || ((x - 1485) ** 2 / 310 ** 2 + (y - 830) ** 2 / 60 ** 2 < 1); }, !storm);
  // rocks, logs, mushrooms, ferns, flowers
  S.add(X.rock({ x: 250, y: 880, w: 70, h: 50, color: C.rock, moss: C.moss, seed: 1 }));
  S.add(X.rock({ x: 320, y: 890, w: 34, h: 24, color: C.rock, seed: 2 }));
  S.add(X.rock({ x: 1840, y: 900, w: 60, h: 46, color: C.rock, moss: C.moss, seed: 3 }));
  S.add(X.rock({ x: 1200, y: 880, w: 30, h: 22, color: C.rock, moss: C.moss, seed: 4 }));
  S.add(X.log({ x: 640, y: 905, len: 150, r: 20, moss: C.moss, color: shade(C.trunk, 0.1) }));
  S.add(X.mushrooms({ x: 700, y: 906, s: 0.9, seed: 5 }));
  S.add(X.mushrooms({ x: 380, y: 930, s: 0.8, seed: 6, cap: "#c8743a", spots: false }));
  S.add(X.mushrooms({ x: 1680, y: 960, s: 0.9, seed: 7 }));
  S.add(X.snail({ x: 600, y: 908, s: 0.9, phase: 0.5 }));
  for (const [x, y, s] of [[160, 900, 1], [450, 880, 0.8], [1100, 900, 0.7], [1760, 920, 1], [1300, 910, 0.8], [560, 960, 0.9]]) S.add(X.fern({ x, y, s, seed: x, colors: [C.leaf[0], C.leaf[1]], wind: W }));
  if (!storm) {
    const sp = ["daisy", "bell", "poppy", "star", "tulip", "lavender"];
    [[200, 950], [420, 970], [880, 880], [1240, 930], [1500, 950], [1620, 905], [1000, 990], [300, 1000], [1850, 980]].forEach(([x, y], i) => S.add(X.flowers({ x, y, species: sp[i % sp.length], n: 6, spread: 34, h: 40, seed: 400 + i, headSize: 1.1, stem: C.grass[0], wind: W })));
  }
  for (let i = 0; i < 34; i++) { const x = r() * 1920, y = 800 + r() * 250; S.add(X.grass({ x, y, s: 0.7 + (y - 800) / 250 * 0.7, seed: 500 + i, colors: C.grass, wind: W, lean: lean * 1.5 })); }
  // animals
  if (!storm) {
    S.add(X.quadruped({ kind: "deer", x: 520, y: 820, s: 0.9, phase: 0.2, antlers: true }));
    S.add(X.quadruped({ kind: "deer", x: 430, y: 830, s: 0.6, phase: 0.6, spots: true, color: "#c47e48" }));
    S.add(X.rabbit({ x: 330, y: 960, s: 1.1, phase: 0.1 }));
    S.add(X.rabbit({ x: 1460, y: 975, s: 1, phase: 0.55, color: "#9a8a7a", flip: -1 }));
    S.add(X.perchedBird({ x: 650, y: 866, s: 1.1, phase: 0.3 }));
    S.add(X.perchedBird({ x: 1830, y: 856, s: 1, phase: 0.7, color: "#3d7fd6", belly: "#e8f0ff", flip: -1 }));
  } else {
    S.add(X.rabbit({ x: 300, y: 905, s: 0.9, phase: 0.1, hop: 0 }));
  }
  // near big trees on the edges (detailed bark, roots)
  for (const [x, flip, seed] of [[40, 1, 7], [1880, -1, 8]]) {
    if (sunset) S.put(P(`M${x},1060 L${x - 600},1100 L${x - 600},1130 L${x + 40},1070Z`, "#3a2a20", { opacity: 0.12 }));
    const tr = S.add(X.oak({ x, y: 1065, s: 2.3, seed, leaf: C.leaf, trunk: C.trunk, wind: W * 0.7, lean: lean * 0.6, h: 150, R: 100, tw: 1.3, hole: true, flip }));
    tr.g.insertBefore(P("M-60,0 C-50,-10 -40,-14 -26,-12 M60,0 C50,-8 40,-12 26,-12 M-30,4 C-24,-2 -18,-6 -10,-8", "none", { stroke: shade(C.trunk, -0.2), "stroke-width": 7, "stroke-linecap": "round" }), tr.g.children[2]);
  }
  S.add(X.owl({ x: 40 + 2 * 2.3, y: 1065 - 150 * 0.55 * 2.3 + 34, s: 0.9, phase: 0.2, color: storm ? "#6a4f3a" : "#8a5f3c" }));
  if (!storm) S.add(X.squirrel({ x: 1850, y: 830, s: 1.2, phase: 0.4, flip: -1 }));
  // sky life
  if (variant === "day") {
    S.add(X.bird({ y: 320, speed: 130, s: 0.75, phase: 0.2 }));
    S.add(X.bird({ y: 420, speed: 100, s: 0.55, phase: 0.7, dir: -1, color: "#e8613a", belly: "#ffe0c0" }));
    S.add(X.bird({ y: 260, speed: 110, s: 0.5, phase: 0.45, color: "#ffcf2e", belly: "#fff6c0", wing: "#e8b020" }));
    [[400, 820], [800, 850], [1150, 830], [1700, 880], [250, 900]].forEach(([x, y], i) => S.add(X.butterfly({ x, y, rx: 120, ry: 50, colors: [["#ff8ac2", "#ffd84d"], ["#7ac8ff", "#ffffff"], ["#ffb02e", "#ff6a1a"], ["#c58cff", "#ff9ad5"], ["#fff36b", "#ffb02e"]][i], phase: i * 1.9, s: 0.7 })));
    S.add(X.fallingLeaves({ n: 8, x0: 0, x1: 1920, y0: 300, y1: 1060, colors: ["#9bc24a", "#c7d94a", "#e8a531"], speed: 35, wind: 0.1, seed: 3 }));
  } else if (sunset) {
    S.add(X.bird({ y: 380, speed: 120, s: 0.6, phase: 0.3, color: "#5a3a4a", belly: "#a07080", wing: "#4a2a3a" }));
    S.add(X.bird({ y: 300, speed: 100, s: 0.5, phase: 0.75, color: "#5a3a4a", belly: "#a07080", wing: "#4a2a3a" }));
    [[500, 860], [1250, 900]].forEach(([x, y], i) => S.add(X.butterfly({ x, y, rx: 100, ry: 40, colors: [["#ffb02e", "#ff6a1a"], ["#ff8ac2", "#fff0c0"]][i], phase: i * 2, s: 0.65 })));
    S.add(X.fireflies({ n: 28, x0: 150, x1: 1800, y0: 640, y1: 1000, seed: 9 }));
    S.add(X.fallingLeaves({ n: 10, x0: 0, x1: 1920, y0: 300, y1: 1060, colors: ["#e8a531", "#d9622b", "#f2c84b"], speed: 35, wind: 0.15, seed: 4 }));
  } else {
    S.add(X.bird({ y: 360, speed: 50, s: 0.6, phase: 0.2, color: "#4a5a6a", belly: "#8a9aaa", bob: 60, hz: 3.5, tilt: -12, dir: -1 }));
    S.add(X.fallingLeaves({ n: 26, x0: -600, x1: 1500, y0: 200, y1: 1080, colors: ["#4f7f50", "#7a8a3a", "#8a6a3a", "#3b6b40"], speed: 120, wind: 0.9, seed: 5 }));
  }
  // tint overlay for mood (behind characters only)
  if (storm) S.put(el("rect", { width: 1920, height: 1080, fill: "#0e1626", opacity: 0.22 }));
  if (sunset) S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "sunTint", [[0, "#ff7a3a", 0.0], [1, "#ff7a3a", 0.12]]) }));
  // --------------------------------------------- foreground
  for (let x = -20; x < 1960; x += 48) S.add(X.grass({ x: x + r() * 20, y: 1090, s: 1.4 + r() * 0.5, seed: 700 + x, n: 8, h: 42, colors: C.fgGrass, wind: W, lean: lean * 1.5 }), S.fg);
  S.add(X.fern({ x: 40, y: 1095, s: 2.0, seed: 3, colors: [shade(C.leaf[0], -0.1), C.leaf[1]], wind: W }), S.fg);
  S.add(X.fern({ x: 1890, y: 1095, s: 2.1, seed: 4, colors: [shade(C.leaf[0], -0.1), C.leaf[1]], wind: W }), S.fg);
  if (!storm) {
    S.add(X.flowers({ x: 200, y: 1092, species: "daisy", n: 6, spread: 50, h: 70, seed: 21, headSize: 1.6, stem: C.grass[0] }), S.fg);
    S.add(X.flowers({ x: 1700, y: 1092, species: "bell", n: 6, spread: 50, h: 70, seed: 22, headSize: 1.6, stem: C.grass[0] }), S.fg);
    S.add(X.mushrooms({ x: 1790, y: 1080, s: 1.6, seed: 9 }), S.fg);
  }
  // leafy branch hanging in the top-left corner
  const br = el("g"); S.fg.appendChild(br);
  br.appendChild(P("M-30,30 C80,40 200,60 330,110 M120,52 C150,80 170,110 175,150 M240,82 C270,70 300,62 340,66", "none", { stroke: shade(C.trunk, -0.1), "stroke-width": 9, "stroke-linecap": "round" }));
  let l0 = "", l1 = ""; const rb = rng(77);
  for (let i = 0; i < 46; i++) { const u = rb(), x = -20 + u * 360, y = 34 + u * u * 80 + (rb() - 0.3) * 40, a = Math.PI / 2 + (rb() - 0.5) * 2.2; const s = X.leafShape(x, y, 22 + rb() * 14, a); if (i % 2) l0 += s; else l1 += s; }
  const dk = storm ? -0.3 : 0; br.appendChild(P(l0, shade(C.leaf[1], dk))); br.appendChild(P(l1, shade(C.leaf[2], dk)));
  S.add(X.vine({ x: 175, y: 150, len: 120, seed: 2, colors: [C.leaf[1], C.leaf[2]], wind: W }), br);
  S.add(X.vine({ x: 300, y: 104, len: 90, seed: 3, colors: [C.leaf[1], C.leaf[2]], wind: W }), br);
  S.ups.push((t) => br.setAttribute("transform", `rotate(${n1((lean * 0.5 + W * 1.2 * sin(t * 0.9) + W * 0.4 * sin(t * 2.3)) * 10) / 10} -30 30)`));
  return S.done();
}

// =========================================================== PRISON CELL ==
function prison_cell(variant = "night") {
  const valid = ["night", "eclipse_start", "eclipse_half", "dawn"];
  if (!valid.includes(variant)) variant = "night";
  const S = Scene(), { defs } = S, r = rng(41);
  const dawn = variant === "dawn", half = variant === "eclipse_half", start = variant === "eclipse_start";
  const P_PAL = {
    night:         { wall: "#2b303e", wallD: "#1c202c", wallL: "#383f52", floor: "#262a35", floorL: "#333847", beam: "#b8d0ff", beamOp: 0.22, tint: "#0a0e1a", tintOp: 0.16, sky: [[0, "#070b1e"], [0.6, "#111b3d"], [1, "#1e2e5c"]], moonGlow: "#cfe2ff" },
    eclipse_start: { wall: "#272a36", wallD: "#181a24", wallL: "#343848", floor: "#222530", floorL: "#2e3240", beam: "#c8cce0", beamOp: 0.16, tint: "#0b0c18", tintOp: 0.22, sky: [[0, "#060818"], [0.6, "#101734"], [1, "#1b2548"]], moonGlow: "#d8d6e8" },
    eclipse_half:  { wall: "#25212b", wallD: "#16131c", wallL: "#322b38", floor: "#201d26", floorL: "#2b2733", beam: "#d4846a", beamOp: 0.14, tint: "#14090e", tintOp: 0.28, sky: [[0, "#070614"], [0.6, "#150e28"], [1, "#2a1830"]], moonGlow: "#e09878" },
    dawn:          { wall: "#484552", wallD: "#302d3a", wallL: "#5c5766", floor: "#3b3844", floorL: "#4e4959", beam: "#ffd29a", beamOp: 0.28, tint: "#ff9a5a", tintOp: 0.08, sky: [[0, "#463a78"], [0.38, "#b8586c"], [0.72, "#f09654"], [1, "#ffe09a"]], moonGlow: "#fff4d8" },
  }[variant];

  // ---- back stone wall (cell left + corridor right)
  S.put(el("rect", { width: 1920, height: 850, fill: grad(defs, "pcW_" + variant, [[0, P_PAL.wallD], [0.35, P_PAL.wall], [1, P_PAL.wallD]]) }));
  // left angled side wall for 3D depth
  S.put(P("M0,0 L150,55 L150,850 L0,960Z", P_PAL.wallD));
  S.put(P("M150,55 L150,850", "none", { stroke: "#10121a", "stroke-width": 4, opacity: 0.6 }));
  // ceiling concrete beam
  S.put(el("rect", { width: 1920, height: 55, fill: shade(P_PAL.wallD, -0.25) }));
  S.put(el("rect", { y: 52, width: 1920, height: 8, fill: "#12141c", opacity: 0.65 }));
  // stone masonry lines across back wall
  S.put(P(brickPath(r, 150, 60, 800, 780, 36, 86), "none", { stroke: shade(P_PAL.wallD, -0.25), "stroke-width": 1.8, opacity: 0.55 }));
  S.put(P(brickPath(r, 1050, 60, 870, 780, 36, 86), "none", { stroke: shade(P_PAL.wallD, -0.25), "stroke-width": 1.6, opacity: 0.45 }));
  // damp water stains & peeled plaster patches
  S.put(P(ells([[260, 710, 85, 110], [720, 680, 70, 95], [880, 200, 55, 75], [1420, 240, 65, 80], [1760, 700, 75, 100]]), "#10131c", { opacity: 0.24 }));
  S.put(P("M210,160 l12,28 l-8,34 l15,22 M840,520 l-18,30 l10,25 l-14,35 M1260,180 l14,34 l-6,26", "none", { stroke: "#10121a", "stroke-width": 2, opacity: 0.55, "stroke-linecap": "round" }));
  // prisoner tally marks etched on left cell wall
  let tally = "";
  for (let g = 0; g < 4; g++) {
    const tx = 195 + g * 24, ty = 465;
    for (let k = 0; k < 4; k++) tally += `M${tx + k * 4.5},${ty}v16`;
    tally += `M${tx - 2},${ty + 14}l18,-12`;
  }
  S.put(P(tally, "none", { stroke: "#8a90a2", "stroke-width": 1.4, opacity: 0.35 }));
  // spiderweb in top-left corner
  let web = "M0,55 L125,55 M0,55 L110,95 M0,55 L85,135 M0,55 L50,165 M0,55 L15,178";
  for (const rad of [30, 60, 92, 120]) web += `M${rad},55 Q${n1(rad * 0.85)},${n1(55 + rad * 0.4)} ${n1(rad * 0.65)},${n1(55 + rad * 0.68)} Q${n1(rad * 0.35)},${n1(55 + rad * 0.9)} 8,${n1(55 + rad * 1.02)}`;
  S.put(P(web, "none", { stroke: "#aeb6c8", "stroke-width": 1, opacity: 0.26 }));

  // ---- recessed corridor archway on right back wall
  S.put(P("M1155,850 V340 A210,180 0 0 1 1575,340 V850Z", shade(P_PAL.wallD, -0.35)));
  S.put(P("M1195,850 V360 A170,145 0 0 1 1535,360 V850Z", shade(P_PAL.wallD, -0.52)));
  S.put(P("M1245,850 V400 A120,105 0 0 1 1485,400 V850Z", "#0b0d14"));
  // distant corridor iron gate inside recess
  let distBars = "";
  for (let x = 1265; x <= 1465; x += 25) distBars += `M${x},315 V850`;
  distBars += "M1245,450 H1485 M1245,620 H1485 M1245,780 H1485";
  S.put(P(distBars, "none", { stroke: "#282d3a", "stroke-width": 4 }));
  S.put(P("M1155,850 V340 A210,180 0 0 1 1575,340 V850", "none", { stroke: P_PAL.wallL, "stroke-width": 12, opacity: 0.4 }));

  // ---- high barred cell window (x: 380..660, y: 120..340)
  const wx = 380, wy = 120, ww = 280, wh = 220;
  // deep stone embrasure
  S.put(P(`M${wx - 20},${wy - 18} H${wx + ww + 20} V${wy + wh + 24} H${wx - 20}Z`, shade(P_PAL.wallD, -0.3)));
  S.put(P(`M${wx - 20},${wy + wh + 24} L${wx},${wy + wh} H${wx + ww} L${wx + ww + 20},${wy + wh + 24}Z`, P_PAL.wallL));
  const winClipId = "pcWin_" + variant;
  const wcp = el("clipPath", { id: winClipId });
  wcp.appendChild(el("rect", { x: wx, y: wy, width: ww, height: wh, rx: 4 }));
  defs.appendChild(wcp);
  const wView = el("g", { "clip-path": `url(#${winClipId})` }); S.put(wView);
  wView.appendChild(el("rect", { x: wx, y: wy, width: ww, height: wh, fill: grad(defs, "pcSky_" + variant, P_PAL.sky) }));
  // twinkling stars (visible in night & eclipse variants)
  if (!dawn) {
    const stars = [];
    for (let i = 0; i < 24; i++) {
      const sx = wx + 12 + r() * (ww - 24), sy = wy + 10 + r() * (wh - 45), sr = 1 + r() * 1.6;
      const st = el("circle", { cx: n1(sx), cy: n1(sy), r: n1(sr), fill: "#fff8e8" });
      wView.appendChild(st); stars.push([st, r() * 9, 0.8 + r() * 1.4]);
    }
    S.ups.push((t) => { for (const [st, ph, sp] of stars) st.setAttribute("opacity", n1((0.35 + 0.65 * Math.abs(sin(t * sp + ph))) * 100) / 100); });
  }
  // moon (with eclipse shadow for eclipse_start / eclipse_half, fading pale for dawn)
  const mx = dawn ? wx + 85 : wx + 150, my = dawn ? wy + 72 : wy + 102, mr = dawn ? 32 : 50;
  if (!dawn) {
    wView.appendChild(el("circle", { cx: mx, cy: my, r: mr * 2.1, fill: P_PAL.moonGlow, opacity: half ? 0.1 : 0.14 }));
    wView.appendChild(el("circle", { cx: mx, cy: my, r: mr * 1.45, fill: P_PAL.moonGlow, opacity: half ? 0.16 : 0.22 }));
  }
  const moonClipId = "pcMoon_" + variant;
  const mcp = el("clipPath", { id: moonClipId });
  mcp.appendChild(el("circle", { cx: mx, cy: my, r: mr }));
  defs.appendChild(mcp);
  const moonG = el("g", { "clip-path": `url(#${moonClipId})`, opacity: dawn ? 0.45 : 1 });
  wView.appendChild(moonG);
  moonG.appendChild(el("circle", { cx: mx, cy: my, r: mr, fill: dawn ? "#fff6e6" : "#f6f2dc" }));
  // subtle lunar craters
  moonG.appendChild(P(circ([[mx - 16, my - 12, 11], [mx + 14, my - 16, 7], [mx - 8, my + 18, 9], [mx + 18, my + 12, 12], [mx - 24, my + 8, 6]]), "#dcd6bc", { opacity: 0.55 }));
  if (start) {
    // ~25% Earth shadow on right/upper-right edge
    moonG.appendChild(el("circle", { cx: mx + mr * 1.18, cy: my - mr * 0.2, r: mr * 1.12, fill: "#3e2222", opacity: 0.45 }));
    moonG.appendChild(el("circle", { cx: mx + mr * 1.24, cy: my - mr * 0.22, r: mr * 1.08, fill: "#131020", opacity: 0.94 }));
  } else if (half) {
    // ~60% dark copper-red Earth shadow
    moonG.appendChild(el("circle", { cx: mx + mr * 0.46, cy: my - mr * 0.08, r: mr * 1.16, fill: "#6e241b", opacity: 0.65 }));
    moonG.appendChild(el("circle", { cx: mx + mr * 0.56, cy: my - mr * 0.1, r: mr * 1.08, fill: "#381214", opacity: 0.94 }));
  }
  // drifting clouds outside window
  for (let k = 0; k < 2; k++) {
    const cl = X.cloud({ x: wx + k * 150, y: wy + 68 + k * 65, s: 0.42, speed: 5 + k * 3, seed: 80 + k, color: dawn ? "#ffd0a0" : "#253358", shadow: dawn ? "#d68474" : "#18223d", op: dawn ? 0.72 : 0.65, wrapA: wx - 90, wrapB: wx + ww + 90 });
    wView.appendChild(cl.g); S.ups.push(cl.update);
  }
  // dawn silhouette: distant mosque dome, slender minarets, horizon trees & birds
  if (dawn) {
    wView.appendChild(P(`M${wx},${wy + wh} V${wy + wh - 24} Q${wx + 40},${wy + wh - 36} ${wx + 80},${wy + wh - 26} L${wx + 120},${wy + wh - 26} V${wy + wh - 50} C${wx + 125},${wy + wh - 76} ${wx + 165},${wy + wh - 76} ${wx + 170},${wy + wh - 50} V${wy + wh - 26} L${wx + 188},${wy + wh - 26} V${wy + wh - 86} L${wx + 194},${wy + wh - 102} L${wx + 200},${wy + wh - 86} V${wy + wh - 26} L${wx + 225},${wy + wh - 26} Q${wx + 255},${wy + wh - 40} ${wx + ww},${wy + wh - 22} V${wy + wh}Z`, "#2c1e34"));
    wView.appendChild(P(`M${wx + 145},${wy + wh - 72} v-12 M${wx + 98},${wy + wh - 26} v-52 l5,-12 l5,12 v52Z`, "#2c1e34"));
    const fb = X.flock({ y: wy + 115, x0: wx - 60, x1: wx + ww + 60, n: 4, speed: 24, s: 0.42, phase: 0.25, color: "#3d2238" });
    wView.appendChild(fb.g); S.ups.push(fb.update);
  }
  // heavy rusted iron window bars
  let wBars = "";
  for (let i = 1; i <= 5; i++) wBars += `M${n1(wx + (i / 6) * ww)},${wy}V${wy + wh}`;
  wBars += `M${wx},${wy + 74}H${wx + ww} M${wx},${wy + 150}H${wx + ww}`;
  S.put(P(wBars, "none", { stroke: "#181a22", "stroke-width": 8 }));
  S.put(P(wBars, "none", { stroke: "#484e5e", "stroke-width": 2, opacity: 0.45, transform: "translate(-2,0)" }));
  S.put(el("rect", { x: wx, y: wy, width: ww, height: wh, fill: "none", stroke: "#14161e", "stroke-width": 5 }));

  // ---- floor: dark perspective stone slabs (y: 845..1080)
  S.put(el("rect", { y: 845, width: 1920, height: 235, fill: grad(defs, "pcFl_" + variant, [[0, P_PAL.floor], [1, shade(P_PAL.floor, -0.35)]]) }));
  let flLines = "";
  for (const y of [868, 902, 948, 1006, 1072]) flLines += `M0,${y}H1920`;
  for (let i = -8; i <= 8; i++) flLines += `M${n1(960 + i * 115)},845 L${n1(960 + i * 215)},1080`;
  S.put(P(flLines, "none", { stroke: "#101218", "stroke-width": 2, opacity: 0.5 }));
  S.put(el("rect", { y: 845, width: 1920, height: 14, fill: "#0a0c12", opacity: 0.5 }));

  // ---- diagonal moonlight / dawn light shaft + projected floor pool + dust motes
  const beamGrad = grad(defs, "pcBm_" + variant, [[0, P_PAL.beam, P_PAL.beamOp], [0.75, P_PAL.beam, P_PAL.beamOp * 0.45], [1, P_PAL.beam, 0]]);
  S.put(P(`M${wx},${wy + wh} L${wx + ww},${wy + wh} L890,1045 L210,1045Z`, beamGrad));
  // projected light patch & bar shadows on cell floor
  S.put(P("M340,865 L750,865 L865,1030 L235,1030Z", P_PAL.beam, { opacity: P_PAL.beamOp * 0.55 }));
  let shBars = "";
  for (let i = 1; i <= 5; i++) {
    const u = i / 6;
    shBars += `M${n1(340 + u * 410)},865 L${n1(235 + u * 630)},1030`;
  }
  S.put(P(shBars, "none", { stroke: "#0e1018", "stroke-width": 8, opacity: 0.32 }));
  S.add(X.dustMotes({ beam: [520, 340, 540, 1010, 220, 420], n: 26, seed: 47 }));

  // ---- inside cell (left): shelf, mat & blanket, tin plate & mug
  // small wooden shelf on left wall
  S.put(el("rect", { x: 175, y: 558, width: 135, height: 12, rx: 2, fill: "#5a3d28", stroke: "#2b1c12", "stroke-width": 1.5 }));
  S.put(P("M190,570 v22 l14,-22Z M282,570 v22 l14,-22Z", "#3e281a"));
  // small worn book + tin cup on shelf
  S.put(el("rect", { x: 192, y: 540, width: 46, height: 18, rx: 2, fill: "#7a362b", stroke: "#2d1410", "stroke-width": 1.2 }));
  S.put(el("rect", { x: 196, y: 545, width: 38, height: 3, fill: "#d8c69a", opacity: 0.7 }));
  S.put(el("rect", { x: 256, y: 536, width: 20, height: 22, rx: 2, fill: "#8c94a0", stroke: "#484e58", "stroke-width": 1.2 }));
  S.put(P("M276,541 c6,0 6,12 0,12", "none", { stroke: "#8c94a0", "stroke-width": 2.5 }));
  // woven floor mat (pati) + folded grey prison blanket
  S.put(P("M310,948 L565,942 L595,1004 L285,1010Z", "#7d6948", { stroke: "#4a3d28", "stroke-width": 2 }));
  let weave = "";
  for (let i = 1; i < 10; i++) { const u = i / 10; weave += `M${n1(310 + u * 255)},${n1(948 - u * 6)} L${n1(285 + u * 310)},${n1(1010 - u * 6)}`; }
  S.put(P(weave, "none", { stroke: "#5c4c32", "stroke-width": 1.4, opacity: 0.65 }));
  S.put(P("M315,960 L570,954 M305,996 L588,990", "none", { stroke: "#8f3b2e", "stroke-width": 3, opacity: 0.65 }));
  // folded coarse grey blanket
  S.put(P("M325,940 C325,926 420,922 435,934 L445,968 C430,978 332,980 318,970Z", "#5c606b", { stroke: "#343740", "stroke-width": 1.8 }));
  S.put(P("M322,956 C355,962 410,960 442,952", "none", { stroke: "#3a3d47", "stroke-width": 2.2 }));
  // tin plate (tiner thala) & metal water mug on floor
  S.put(el("ellipse", { cx: 235, cy: 985, rx: 32, ry: 10, fill: "#101218", opacity: 0.45 }));
  S.put(el("ellipse", { cx: 235, cy: 980, rx: 30, ry: 9, fill: "#9aa2ae", stroke: "#555c68", "stroke-width": 1.5 }));
  S.put(el("ellipse", { cx: 235, cy: 980, rx: 22, ry: 6, fill: "#7e8692" }));
  S.put(P("M218,977 q12,-3 26,-1", "none", { stroke: "#dce2eb", "stroke-width": 1.8, opacity: 0.7 }));
  S.put(el("rect", { x: 274, y: 956, width: 22, height: 26, rx: 3, fill: "#8f98a6", stroke: "#4c525e", "stroke-width": 1.5 }));
  S.put(el("ellipse", { cx: 285, cy: 956, rx: 11, ry: 3.5, fill: "#5a6270" }));
  S.put(P("M296,962 c7,0 7,14 0,14", "none", { stroke: "#8f98a6", "stroke-width": 2.6 }));

  // ---- bare hanging ceiling bulb at x=780 with smooth radial warm glow & circling moths
  const bx = 780, by = 205;
  const bulbGrad = rgrad(defs, "pcBG_" + variant, [[0, "#fff2b2", dawn ? 0.45 : 0.72], [0.32, "#ffd278", dawn ? 0.16 : 0.28], [1, "#ffd278", 0]]);
  const bulbSw = el("g"); S.put(bulbSw);
  bulbSw.appendChild(P(`M${bx},52 V${by - 18}`, "none", { stroke: "#181a20", "stroke-width": 2.5 }));
  bulbSw.appendChild(el("circle", { cx: bx, cy: by + 6, r: 175, fill: bulbGrad }));
  bulbSw.appendChild(P(`M${bx - 24},${by - 4} Q${bx},${by - 22} ${bx + 24},${by - 4}Z`, "#2a2e38", { stroke: "#14161c", "stroke-width": 1.5 }));
  bulbSw.appendChild(el("circle", { cx: bx, cy: by + 6, r: 9, fill: "#fff7cc" }));
  bulbSw.appendChild(el("circle", { cx: bx, cy: by + 6, r: 4.5, fill: "#ffffff" }));
  const moths = [];
  for (let i = 0; i < 3; i++) {
    const m = el("g", {}, [P("M-5,-2 L0,0 L-4,3Z M5,-2 L0,0 L4,3Z", "#d8cca8", { opacity: 0.8 })]);
    S.put(m); moths.push([m, i * 2.1, 24 + i * 11, 2.2 + i * 0.6]);
  }
  S.ups.push((t) => {
    bulbSw.setAttribute("transform", `rotate(${n1(sin(t * 0.9) * 1.4)} ${bx} 52)`);
    for (const [m, ph, rad, sp] of moths) {
      const mx0 = bx + cos(t * sp + ph) * rad, my0 = by + 12 + sin(t * sp * 1.4 + ph) * (rad * 0.42);
      m.setAttribute("transform", `translate(${n1(mx0)},${n1(my0)}) scale(${n1(0.6 + 0.4 * Math.abs(sin(t * 24 + ph)))},1)`);
    }
  });

  // ---- dividing stone column + heavy iron cell grille partition (x: 945..1055)
  S.put(el("rect", { x: 938, y: 52, width: 124, height: 105, fill: P_PAL.wallD, stroke: "#12141c", "stroke-width": 2 }));
  S.put(el("rect", { x: 932, y: 150, width: 136, height: 18, fill: P_PAL.wallL, stroke: "#14161e", "stroke-width": 1.5 }));
  S.put(el("rect", { x: 938, y: 825, width: 124, height: 32, fill: P_PAL.wallD, stroke: "#12141c", "stroke-width": 2 }));
  // vertical iron bars + horizontal crossbars + lock plate
  S.put(el("rect", { x: 946, y: 168, width: 108, height: 657, fill: "#0c0e14", opacity: 0.28 }));
  let cBars = "";
  for (const x of [954, 976, 998, 1020, 1042]) cBars += `M${x},168 V825`;
  for (const y of [240, 440, 640, 790]) cBars += `M942,${y} H1058`;
  S.put(P(cBars, "none", { stroke: "#181b24", "stroke-width": 10 }));
  S.put(P(cBars, "none", { stroke: "#485062", "stroke-width": 2.4, opacity: 0.55, transform: "translate(-2.5,0)" }));
  // heavy iron lock box & padlock
  S.put(el("rect", { x: 988, y: 510, width: 28, height: 42, rx: 3, fill: "#282c36", stroke: "#101218", "stroke-width": 2 }));
  S.put(el("circle", { cx: 1002, cy: 534, r: 4, fill: "#0d0f14" }));

  // ---- corridor (right): key rack, wooden guard stool, flickering wall lantern
  // key hook rack on corridor wall
  S.put(el("rect", { x: 1085, y: 455, width: 52, height: 68, rx: 3, fill: "#4a3322", stroke: "#24180f", "stroke-width": 1.5 }));
  S.put(P("M1100,482 v16 M1112,482 v20 M1124,482 v14", "none", { stroke: "#c9a24b", "stroke-width": 2.5 }));
  S.put(P(circ([[1100, 478, 4], [1112, 478, 4], [1124, 478, 4]]), "none", { stroke: "#c9a24b", "stroke-width": 2 }));
  // wooden guard stool at x=1565, y=985
  S.put(el("ellipse", { cx: 1565, cy: 992, rx: 46, ry: 10, fill: "#090a10", opacity: 0.5 }));
  S.put(P("M1536,928 L1528,990 M1594,928 L1602,990 M1552,928 L1548,984 M1578,928 L1582,984", "none", { stroke: "#5e3e24", "stroke-width": 8, "stroke-linecap": "round" }));
  S.put(P("M1533,962 H1597", "none", { stroke: "#482e1a", "stroke-width": 5 }));
  S.put(el("rect", { x: 1524, y: 916, width: 82, height: 15, rx: 4, fill: "#7a5232", stroke: "#3a2414", "stroke-width": 1.8 }));
  // flickering iron wall lantern at x=1695, y=420
  const lx = 1695, ly = 420;
  const lGrad = rgrad(defs, "pcLG_" + variant, [[0, "#ffd878", 0.62], [0.4, "#ffad42", 0.24], [1, "#ffad42", 0]]);
  S.put(P(`M${lx + 38},${ly - 22} H${lx} V${ly - 8} M${lx + 38},${ly - 35} v34`, "none", { stroke: "#1c1f28", "stroke-width": 5 }));
  const lGlow1 = el("circle", { cx: lx, cy: ly + 18, r: 150, fill: lGrad });
  S.put(lGlow1);
  S.put(P(`M${lx - 14},${ly} H${lx + 14} L${lx + 10},${ly + 34} H${lx - 10}Z`, "#ffda80", { stroke: "#1c1f28", "stroke-width": 3 }));
  S.put(P(`M${lx - 18},${ly} L${lx},${ly - 14} L${lx + 18},${ly}Z M${lx - 13},${ly + 34} H${lx + 13} v5 h-26Z`, "#1c1f28"));
  const lFl = el("ellipse", { cx: lx, cy: ly + 20, rx: 4.5, ry: 9, fill: "#ff8c1a" });
  S.put(lFl);
  S.put(el("ellipse", { cx: lx, cy: ly + 22, rx: 2, ry: 4.5, fill: "#fff7cc" }));
  S.ups.push((t) => {
    const k = 1 + 0.14 * sin(t * 11.3) + 0.08 * sin(t * 23.7);
    lGlow1.setAttribute("opacity", n1(0.85 * k * 100) / 100);
    lFl.setAttribute("ry", n1(9 * k));
  });

  // mood tint overlay (behind characters)
  S.put(el("rect", { width: 1920, height: 1080, fill: P_PAL.tint, opacity: P_PAL.tintOp }));

  // ---- foreground: subtle stone wall framing at far edges & floor pebbles (y > 1030)
  S.put(el("rect", { x: 0, y: 0, width: 78, height: 1080, fill: grad(defs, "pcFgL_" + variant, [[0, "#08090f", 0.85], [1, "#08090f", 0]], 1, 0) }), S.fg);
  S.put(el("rect", { x: 1842, y: 0, width: 78, height: 1080, fill: grad(defs, "pcFgR_" + variant, [[0, "#08090f", 0], [1, "#08090f", 0.85]], 1, 0) }), S.fg);
  S.put(el("rect", { x: 0, y: 1028, width: 1920, height: 52, fill: grad(defs, "pcFgB_" + variant, [[0, "#08090f", 0], [1, "#08090f", 0.65]]) }), S.fg);
  const pebs = []; for (let i = 0; i < 24; i++) pebs.push([120 + r() * 1680, 1040 + r() * 34, 2 + r() * 3.5]);
  S.put(P(circ(pebs), "#1a1d26", { opacity: 0.7 }), S.fg);
  return S.done();
}

// =============================================================== FACTORY ==
function factory() {
  const S = Scene(), { defs } = S, r = rng(53);
  // bright daytime sky
  S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "facSky", [[0, "#4ea8e8"], [0.58, "#a8dcf8"], [1, "#e8f7ff"]]) }));
  S.add(X.sun({ x: 1715, y: 122, r: 54, spin: 3 }));
  // clouds
  [[160, 130, 0.78, 7], [780, 95, 0.92, 10], [1340, 145, 0.7, 6], [1860, 210, 0.55, 5]].forEach(([x, y, s, sp], i) => S.add(X.cloud({ x, y, s, speed: sp, seed: 31 + i })));
  S.add(X.flock({ y: 185, n: 6, speed: 46, s: 0.8, phase: 0.15, color: "#4a546a" }));
  S.add(X.bird({ y: 245, speed: 120, s: 0.65, phase: 0.35, color: "#ffffff", belly: "#e6ecf2", wing: "#dfe6ee" }));
  S.add(X.bird({ y: 280, speed: 95, s: 0.52, phase: 0.8, dir: -1, color: "#3d7fd6" }));

  // distant green tree line & river-town silhouette
  S.put(P("M0,660 C240,630 560,645 960,638 C1340,630 1660,648 1920,635 L1920,760 L0,760Z", "#7ab86c"));
  const farDots = []; for (let x = 20; x < 1920; x += 44) farDots.push([x + r() * 14, 635 + r() * 18, 16 + r() * 14]);
  S.put(P(circ(farDots), "#58994f"));

  // tall tapered brick smokestack (right-back of factory) + animated smoke
  S.add(X.smoke(1432, 134, { n: 9, color: "#d5dae0", period: 5.2, rise: 185, drift: 95, op: 0.72 }));
  S.put(P("M1396,520 L1414,136 H1450 L1468,520Z", "#a84c36"));
  S.put(P("M1436,136 H1450 L1468,520 H1442Z", "#823826"));
  S.put(P("M1412,180 H1452 M1409,245 H1455 M1405,320 H1459 M1401,400 H1463", "none", { stroke: "#3b3e46", "stroke-width": 4.5 }));
  S.put(el("rect", { x: 1408, y: 128, width: 48, height: 12, rx: 2, fill: "#6e727a" }));
  // smaller secondary vent pipe
  S.add(X.smoke(460, 278, { n: 5, color: "#e8ecf0", period: 3.8, rise: 95, drift: 48, op: 0.55 }));
  S.put(el("rect", { x: 452, y: 280, width: 16, height: 95, fill: "#7a828c" }));

  // ---- main brick textile factory building (x: 260..1540, y: 310..738)
  // sawtooth roof (5 bays)
  let roofGlass = "", roofMetal = "";
  for (let i = 0; i < 5; i++) {
    const x0 = 270 + i * 250;
    roofMetal += `M${x0},400 L${x0 + 185},318 L${x0 + 185},400Z`;
    roofGlass += `M${x0 + 185},318 L${x0 + 250},400 L${x0 + 185},400Z`;
  }
  S.put(P(roofMetal, "#6c7a89", { stroke: "#4c5866", "stroke-width": 2 }));
  S.put(P(roofGlass, "#a6d6f0", { stroke: "#586878", "stroke-width": 2 }));
  // main brick facade
  S.put(el("rect", { x: 260, y: 398, width: 1280, height: 342, fill: "#b8553b" }));
  S.put(el("rect", { x: 1480, y: 398, width: 60, height: 342, fill: "#94402b" }));
  S.put(P(brickPath(r, 260, 410, 1280, 325, 16, 36), "none", { stroke: "#8a3a26", "stroke-width": 1.2, opacity: 0.55 }));
  // concrete roof cornice & horizontal lintel bands
  S.put(el("rect", { x: 248, y: 392, width: 1304, height: 16, fill: "#d8d4c8", stroke: "#9e9a8e", "stroke-width": 1.5 }));
  S.put(el("rect", { x: 260, y: 548, width: 1280, height: 10, fill: "#cfc8b8" }));
  S.put(el("rect", { x: 260, y: 722, width: 1280, height: 18, fill: "#928d82" }));
  // brick pilasters
  for (const px of [260, 560, 745, 1035, 1220, 1516]) S.put(el("rect", { x: px, y: 408, width: 24, height: 332, fill: "#a2462f" }));
  // industrial factory windows (left & right wings, clear of signboard)
  const winCols = [310, 400, 490, 1270, 1360, 1450];
  for (const wx of winCols) {
    for (const wy of [435, 578]) {
      S.put(el("rect", { x: wx, y: wy, width: 66, height: 84, rx: 3, fill: "#5a7e9e", stroke: "#d8d4c8", "stroke-width": 4 }));
      S.put(P(`M${wx + 22},${wy}v84 M${wx + 44},${wy}v84 M${wx},${wy + 28}h66 M${wx},${wy + 56}h66`, "none", { stroke: "#3a4856", "stroke-width": 2 }));
      S.put(P(`M${wx + 6},${wy + 22}l14,-16 M${wx + 12},${wy + 52}l22,-24`, "none", { stroke: "#d8f0ff", "stroke-width": 2.5, opacity: 0.45 }));
    }
  }
  // big arched factory gate (centered at x=902, y=740)
  S.put(P("M782,740 V606 A120,76 0 0 1 1022,606 V740Z", "#d8d4c8", { stroke: "#8f8b80", "stroke-width": 3 }));
  S.put(P("M798,740 V612 A104,64 0 0 1 1006,612 V740Z", "#2b323d"));
  // open iron grille doors folded on sides
  for (const gx of [798, 962]) {
    S.put(el("rect", { x: gx, y: 590, width: 44, height: 150, fill: "#384654", stroke: "#1f2830", "stroke-width": 2 }));
    S.put(P(`M${gx + 11},590v150 M${gx + 22},590v150 M${gx + 33},590v150 M${gx},635h44 M${gx},690h44`, "none", { stroke: "#1f2830", "stroke-width": 2 }));
  }
  // Bengali signboard: "আনোয়ার টেক্সটাইল মিলস"
  S.put(el("rect", { x: 642, y: 468, width: 520, height: 64, rx: 6, fill: "#1b4378", stroke: "#e8c45a", "stroke-width": 5 }));
  S.put(el("rect", { x: 650, y: 476, width: 504, height: 48, rx: 3, fill: "none", stroke: "#6fa0dc", "stroke-width": 1.5, opacity: 0.7 }));
  const signTxt = el("text", { x: 902, y: 511, "text-anchor": "middle", fill: "#ffffff", "font-size": 31, "font-weight": "700", "font-family": '"Noto Sans Bengali","Hind Siliguri","Bangla Sangam MN",sans-serif' });
  signTxt.textContent = "আনোয়ার টেক্সটাইল মিলস";
  S.put(signTxt);

  // compound brick boundary walls on far left & right
  S.put(el("rect", { x: 0, y: 660, width: 262, height: 82, fill: "#b8553b", stroke: "#8a3a26", "stroke-width": 2 }));
  S.put(el("rect", { x: 1538, y: 660, width: 382, height: 82, fill: "#b8553b", stroke: "#8a3a26", "stroke-width": 2 }));
  S.put(el("rect", { x: 0, y: 652, width: 262, height: 10, fill: "#d8d4c8" }));
  S.put(el("rect", { x: 1538, y: 652, width: 382, height: 10, fill: "#d8d4c8" }));

  // ---- paved courtyard & grass borders (y: 738..1080)
  S.put(el("rect", { y: 738, width: 1920, height: 342, fill: grad(defs, "facGrd", [[0, "#c8c2b4"], [0.55, "#b8b2a2"], [1, "#9e9888"]]) }));
  // grass strips along left & right edges
  S.put(P("M0,740 L290,740 C220,830 160,940 120,1080 L0,1080Z", "#6cb357"));
  S.put(P("M1640,740 L1920,740 L1920,1080 L1800,1080 C1760,940 1700,830 1640,740Z", "#6cb357"));
  // perspective courtyard joints
  let cLines = "";
  for (const y of [772, 818, 878, 956, 1048]) cLines += `M220,${y}H1700`;
  for (let i = -4; i <= 4; i++) cLines += `M${n1(960 + i * 165)},738 L${n1(960 + i * 265)},1080`;
  S.put(P(cLines, "none", { stroke: "#9a9484", "stroke-width": 2, opacity: 0.55 }));

  // ---- guard booth (left of gate) + striped barrier
  S.put(el("rect", { x: 565, y: 660, width: 108, height: 104, fill: "#ece6d6", stroke: "#8c8678", "stroke-width": 2 }));
  S.put(P("M555,664 L619,634 L683,664Z", "#2b5d8a", { stroke: "#1b3d5c", "stroke-width": 2 }));
  S.put(el("rect", { x: 583, y: 682, width: 72, height: 42, rx: 2, fill: "#6ba4cc", stroke: "#3a4a58", "stroke-width": 2.5 }));
  S.put(el("rect", { x: 676, y: 716, width: 12, height: 48, fill: "#d93b30" }));
  S.put(P("M682,724 L760,670", "none", { stroke: "#ffffff", "stroke-width": 8, "stroke-linecap": "round" }));
  S.put(P("M682,724 L760,670", "none", { stroke: "#d93b30", "stroke-width": 8, "stroke-dasharray": "12 12" }));

  // ---- stacked white yarn bales & wooden crates (left & right courtyard)
  const drawBales = (bx, by) => {
    S.put(el("ellipse", { cx: bx + 65, cy: by + 4, rx: 80, ry: 9, fill: "#000", opacity: 0.14 }));
    for (const [dx, dy] of [[0, -34], [68, -34], [32, -68]]) {
      S.put(el("rect", { x: bx + dx, y: by + dy, width: 64, height: 34, rx: 7, fill: "#f4f0e4", stroke: "#c4beae", "stroke-width": 1.8 }));
      S.put(P(`M${bx + dx + 18},${by + dy}v34 M${bx + dx + 46},${by + dy}v34`, "none", { stroke: "#8a6e4b", "stroke-width": 2.4 }));
    }
  };
  drawBales(265, 810);
  drawBales(1505, 808);
  // wooden crate beside left bales
  S.put(el("rect", { x: 405, y: 760, width: 56, height: 50, fill: "#c28e52", stroke: "#7a5328", "stroke-width": 2 }));
  S.put(P("M405,760 L461,810 M461,760 L405,810 M405,785 H461", "none", { stroke: "#8a6030", "stroke-width": 2 }));

  // ---- parked sleek white sedan car (x: 1130..1430, y: 755..838)
  const car = el("g", { transform: "translate(1280,828)" }); S.put(car);
  car.appendChild(el("ellipse", { cx: 0, cy: 4, rx: 148, ry: 15, fill: "#000", opacity: 0.22 }));
  car.appendChild(P("M-136,-22 C-136,-44 -112,-50 -80,-54 L-38,-86 C-18,-96 42,-96 66,-84 L106,-54 C132,-48 144,-36 144,-18 L140,-4 H-134Z", "#f6f8fa", { stroke: "#8c96a4", "stroke-width": 2 }));
  car.appendChild(P("M-134,-20 H142 L140,-4 H-134Z", "#dfe5ec"));
  // windows
  car.appendChild(P("M-66,-54 L-32,-82 H14 V-54Z", "#4a6c8c"));
  car.appendChild(P("M22,-82 H58 L92,-54 H22Z", "#3e5e7c"));
  car.appendChild(P("M-52,-56 L-28,-78 M32,-56 L50,-78", "none", { stroke: "#c4e4ff", "stroke-width": 3, opacity: 0.45 }));
  // headlights, taillight, grille, door handle
  car.appendChild(el("rect", { x: -135, y: -38, width: 16, height: 10, rx: 3, fill: "#ffeb99" }));
  car.appendChild(el("rect", { x: 126, y: -38, width: 15, height: 10, rx: 3, fill: "#d93b30" }));
  car.appendChild(el("rect", { x: -12, y: -44, width: 16, height: 4, rx: 2, fill: "#8c96a4" }));
  car.appendChild(el("rect", { x: 46, y: -44, width: 16, height: 4, rx: 2, fill: "#8c96a4" }));
  // alloy wheels
  for (const wx of [-84, 86]) {
    car.appendChild(el("circle", { cx: wx, cy: -4, r: 22, fill: "#262a30" }));
    car.appendChild(el("circle", { cx: wx, cy: -4, r: 12, fill: "#c6ced8" }));
    car.appendChild(el("circle", { cx: wx, cy: -4, r: 4, fill: "#5a626e" }));
  }

  // ---- lush flanking trees, flowers & butterflies
  S.add(X.palmTree({ x: 195, y: 765, s: 0.92, bend: -26, seed: 51 }));
  S.add(X.palmTree({ x: 1675, y: 765, s: 0.95, bend: 28, seed: 52 }));
  S.add(X.oak({ x: 78, y: 890, s: 1.25, seed: 54, h: 135, R: 98 }));
  S.add(X.oak({ x: 1848, y: 900, s: 1.3, seed: 55, h: 135, R: 98 }));
  S.add(X.pine({ x: 235, y: 745, s: 0.65, seed: 56, h: 220, w: 68 }));
  S.add(X.pine({ x: 1610, y: 745, s: 0.62, seed: 57, h: 215, w: 66 }));
  S.add(X.flowers({ x: 110, y: 965, species: "daisy", n: 6, spread: 36, h: 36, seed: 58 }));
  S.add(X.flowers({ x: 1815, y: 970, species: "poppy", n: 6, spread: 36, h: 36, seed: 59 }));
  S.add(X.butterfly({ x: 190, y: 890, rx: 70, ry: 35, colors: ["#ffd84d", "#ff8a3a"], phase: 1.2, s: 0.7 }));
  S.add(X.butterfly({ x: 1740, y: 870, rx: 65, ry: 35, colors: ["#7ac8ff", "#ffffff"], phase: 2.7, s: 0.65 }));

  // ---- foreground: swaying grass & tiny flowers along bottom edge (y > 1030)
  for (let x = -15; x < 1950; x += 56) S.add(X.grass({ x: x + r() * 18, y: 1090, s: 1.15 + r() * 0.35, seed: 510 + x, n: 7, h: 38, colors: ["#488f3a", "#6ec052"] }), S.fg);
  S.add(X.flowers({ x: 75, y: 1090, species: "tulip", n: 6, spread: 50, h: 80, seed: 60, headSize: 1.4 }), S.fg);
  S.add(X.flowers({ x: 1845, y: 1090, species: "daisy", n: 7, spread: 50, h: 78, seed: 61, headSize: 1.4 }), S.fg);
  return S.done();
}

// ============================================================= COURTROOM ==
function courtroom() {
  const S = Scene(), { defs } = S, r = rng(67);
  const GOLD = X.GOLD, GOLDD = X.GOLDD, GOLDL = X.GOLDL;
  // upper cream colonial plaster wall + mahogany wainscoting
  S.put(el("rect", { width: 1920, height: 825, fill: grad(defs, "ctWall", [[0, "#dfd2b8"], [0.55, "#efe4cd"], [1, "#d9c8a8"]]) }));
  // ceiling cornice & molding
  S.put(el("rect", { width: 1920, height: 42, fill: "#4a2714" }));
  S.put(el("rect", { y: 42, width: 1920, height: 10, fill: "#6e3c20" }));
  S.put(el("rect", { y: 52, width: 1920, height: 4, fill: GOLD, opacity: 0.7 }));
  // rich dark mahogany wood paneling (y: 440..825)
  S.put(el("rect", { y: 440, width: 1920, height: 385, fill: "#522b16" }));
  S.put(el("rect", { y: 432, width: 1920, height: 12, fill: "#703c20", stroke: "#361a0c", "stroke-width": 1.5 }));
  let wPan = "";
  for (let x = 20; x < 1900; x += 118) wPan += `M${x},462 h98 v320 h-98Z M${x + 12},474 h74 v296 h-74Z`;
  S.put(P(wPan, "none", { stroke: "#3a1d0d", "stroke-width": 3 }));
  S.put(P(wPan, "none", { stroke: "#7a4424", "stroke-width": 1.5, opacity: 0.6, transform: "translate(2,2)" }));
  // center tall mahogany backdrop panel behind judge
  S.put(el("rect", { x: 650, y: 125, width: 620, height: 695, fill: "#472412", stroke: "#2b1408", "stroke-width": 4 }));
  S.put(el("rect", { x: 672, y: 146, width: 576, height: 650, fill: "none", stroke: "#7a4626", "stroke-width": 3 }));
  S.put(P("M638,125 L960,82 L1282,125Z", "#5a2f18", { stroke: "#32180a", "stroke-width": 3 }));
  S.put(P("M665,120 L960,90 L1255,120", "none", { stroke: GOLD, "stroke-width": 3, opacity: 0.85 }));

  // ---- tall arched colonial windows on left (x=210) & right (x=1710)
  const skyW = grad(defs, "ctSky", [[0, "#6ebef0"], [1, "#e2f5ff"]]);
  const winXs = [210, 1710], ww = 184, wy = 115, wh = 445;
  winXs.forEach((cx, wi) => {
    const x = cx - ww / 2;
    const arch = (o) => `M${x - o},${wy + wh + o} V${wy + ww / 2} A${ww / 2 + o},${ww / 2 + o} 0 0 1 ${x + ww + o},${wy + ww / 2} V${wy + wh + o}Z`;
    S.put(P(arch(14), "#4a2714")); S.put(P(arch(8), "#703c20"));
    const cp = el("clipPath", { id: "ctWin" + wi }); cp.appendChild(P(arch(0), "#000")); defs.appendChild(cp);
    const v = el("g", { "clip-path": `url(#ctWin${wi})` }); S.put(v);
    v.appendChild(el("rect", { x, y: wy, width: ww, height: wh, fill: skyW }));
    for (let k = 0; k < 2; k++) {
      const c = X.cloud({ x: x + k * 105, y: wy + 75 + k * 55, s: 0.42, speed: 7 + k * 2, seed: 71 + k + wi * 3, wrapA: x - 85, wrapB: x + ww + 85 });
      v.appendChild(c.g); S.ups.push(c.update);
    }
    // green outdoor trees
    v.appendChild(P(circ([[x + 30, wy + wh - 50, 56], [x + 95, wy + wh - 35, 62], [x + 160, wy + wh - 55, 58]]), "#4e9642"));
    v.appendChild(P(circ([[x + 50, wy + wh - 65, 36], [x + 135, wy + wh - 62, 38]]), "#72ba58"));
    const bd = X.bird({ y: wy + 175 + wi * 25, x0: x - 50, x1: x + ww + 50, speed: 36, s: 0.34, phase: wi * 0.45, dir: wi ? -1 : 1, bob: 8, color: "#3b485e", belly: "#d8dee8" });
    v.appendChild(bd.g); S.ups.push(bd.update);
    // colonial fanlight spokes & mullions
    let mul = `M${cx},${wy + ww / 2} V${wy + wh} M${x},${wy + ww / 2} H${x + ww} M${x},${wy + 240} H${x + ww} M${x},${wy + 350} H${x + ww}`;
    for (let k = 1; k <= 5; k++) { const a = Math.PI - (k / 6) * Math.PI; mul += `M${cx},${wy + ww / 2} L${n1(cx + cos(a) * ww / 2)},${n1(wy + ww / 2 - sin(a) * ww / 2)}`; }
    v.appendChild(P(mul, "none", { stroke: "#5c321a", "stroke-width": 6 }));
    S.put(el("rect", { x: x - 20, y: wy + wh + 6, width: ww + 40, height: 14, rx: 3, fill: "#6e3c20", stroke: "#3a1d0d", "stroke-width": 1.5 }));
  });

  // ---- bookshelves packed with colorful law books (left & right of judge panel)
  const bookCols = ["#8c2424", "#23406e", "#2b5c38", "#6e4b20", "#5a284f", "#3a3a44"];
  for (const bx of [470, 1300]) {
    S.put(el("rect", { x: bx, y: 235, width: 148, height: 470, fill: "#361a0c", stroke: "#5e3218", "stroke-width": 6 }));
    for (let row = 0; row < 5; row++) {
      const sy = 250 + row * 88;
      S.put(el("rect", { x: bx + 6, y: sy + 66, width: 136, height: 9, fill: "#5e3218" }));
      let xx = bx + 10;
      while (xx < bx + 132) {
        const bw = 11 + Math.floor(r() * 8), bh = 46 + Math.floor(r() * 18);
        if (xx + bw > bx + 138) break;
        const bc = bookCols[Math.floor(r() * bookCols.length)];
        S.put(el("rect", { x: xx, y: sy + 66 - bh, width: bw, height: bh, fill: bc, stroke: "#1c0e06", "stroke-width": 0.8 }));
        S.put(el("rect", { x: xx + 2, y: sy + 66 - bh + 9, width: bw - 4, height: 3, fill: GOLD, opacity: 0.75 }));
        xx += bw + 1;
      }
    }
  }

  // ---- Scales of Justice gold emblem on center wall (x=960, y=285)
  const scG = el("g", { transform: "translate(960,285)" }); S.put(scG);
  scG.appendChild(el("circle", { r: 78, fill: "#381b0c", stroke: GOLD, "stroke-width": 5 }));
  scG.appendChild(el("circle", { r: 68, fill: "none", stroke: GOLDL, "stroke-width": 1.6, opacity: 0.7 }));
  // pillar, base, balanced beam, chains & pans
  scG.appendChild(P("M-26,44 H26 L18,34 H-18Z M-4,34 V-42 H4 V34Z", GOLD, { stroke: GOLDD, "stroke-width": 1.2 }));
  scG.appendChild(el("circle", { cx: 0, cy: -46, r: 7, fill: GOLDL, stroke: GOLDD, "stroke-width": 1.5 }));
  scG.appendChild(P("M-46,-30 Q0,-40 46,-30", "none", { stroke: GOLD, "stroke-width": 5, "stroke-linecap": "round" }));
  for (const sx of [-42, 42]) {
    scG.appendChild(P(`M${sx},-30 L${sx - 16},12 M${sx},-30 L${sx + 16},12 M${sx},-30 V12`, "none", { stroke: GOLDL, "stroke-width": 1.4 }));
    scG.appendChild(P(`M${sx - 19},12 Q${sx},28 ${sx + 19},12Z`, GOLD, { stroke: GOLDD, "stroke-width": 1.4 }));
  }

  // ---- brass wall sconces on flanking pilasters
  for (const sx of [380, 1540]) {
    S.put(P(`M${sx - 10},340 h20 l-5,22 h-10Z`, GOLD));
    S.put(el("circle", { cx: sx, cy: 325, r: 32, fill: "#ffda7a", opacity: 0.2 }));
    S.put(el("ellipse", { cx: sx, cy: 328, rx: 10, ry: 14, fill: "#fff2c2", stroke: GOLDD, "stroke-width": 1.5 }));
  }

  // ---- polished perspective wood floor (y: 820..1080)
  S.put(el("rect", { y: 820, width: 1920, height: 260, fill: grad(defs, "ctFl", [[0, "#8f5932"], [0.5, "#a66c3e"], [1, "#7c4a26"]]) }));
  let planks = "";
  for (const y of [845, 878, 918, 968, 1028]) planks += `M0,${y}H1920`;
  for (let i = -9; i <= 9; i++) planks += `M${n1(960 + i * 105)},820 L${n1(960 + i * 210)},1080`;
  S.put(P(planks, "none", { stroke: "#5c3418", "stroke-width": 1.8, opacity: 0.45 }));
  // soft floor reflections from windows
  S.put(el("rect", { x: 110, y: 825, width: 220, height: 140, fill: grad(defs, "ctRefL", [[0, "#fff2cf", 0.25], [1, "#fff2cf", 0]]) }));
  S.put(el("rect", { x: 1590, y: 825, width: 220, height: 140, fill: grad(defs, "ctRefR", [[0, "#fff2cf", 0.25], [1, "#fff2cf", 0]]) }));

  // ---- elevated mahogany judge's dais (center-back, x: 645..1275, y: 525..820)
  // tall judge's leather chair peeking behind bench
  S.put(P("M896,600 V460 C896,422 1024,422 1024,460 V600Z", "#3e1c12", { stroke: "#6a3a22", "stroke-width": 4 }));
  S.put(P("M910,590 V468 C910,438 1010,438 1010,468 V590Z", "#5c251c"));
  // dais steps
  S.put(el("rect", { x: 615, y: 794, width: 690, height: 26, fill: "#5a2f18", stroke: "#32180a", "stroke-width": 2 }));
  S.put(el("rect", { x: 645, y: 768, width: 630, height: 26, fill: "#6b391e", stroke: "#32180a", "stroke-width": 2 }));
  // main mahogany judge's bench
  S.put(el("rect", { x: 660, y: 565, width: 600, height: 205, fill: "#582d16", stroke: "#2b1408", "stroke-width": 3 }));
  S.put(el("rect", { x: 645, y: 550, width: 630, height: 22, rx: 3, fill: "#7a4222", stroke: "#32180a", "stroke-width": 2 }));
  for (const px of [684, 868, 1052]) S.put(el("rect", { x: px, y: 590, width: 164, height: 155, fill: "#482410", stroke: "#7a4424", "stroke-width": 2.5 }));
  // wooden gavel & sounding block + stacked law books + brass desk lamp on judge's bench
  S.put(el("ellipse", { cx: 1030, cy: 548, rx: 22, ry: 6, fill: "#3e1e0e" }));
  S.put(P("M988,546 L1026,534", "none", { stroke: "#7a4222", "stroke-width": 5, "stroke-linecap": "round" }));
  S.put(el("rect", { x: 1016, y: 522, width: 22, height: 14, rx: 3, fill: "#5a2d16", stroke: GOLD, "stroke-width": 1.4, transform: "rotate(-16 1027 529)" }));
  // stacked law books on left of bench
  S.put(el("rect", { x: 705, y: 536, width: 72, height: 14, rx: 2, fill: "#8c2424", stroke: "#3a1010", "stroke-width": 1.2 }));
  S.put(el("rect", { x: 712, y: 523, width: 62, height: 13, rx: 2, fill: "#23406e", stroke: "#101e36", "stroke-width": 1.2 }));
  // brass banker's lamp on right of bench
  S.put(P("M1185,550 h26 l-6,-8 h-14Z M1198,542 v-28", "none", { stroke: GOLD, "stroke-width": 4 }));
  S.put(P("M1178,516 Q1198,498 1218,516Z", "#2b7a48", { stroke: GOLD, "stroke-width": 1.5 }));
  // clerk's lower desk in front of dais
  S.put(el("rect", { x: 790, y: 725, width: 340, height: 95, fill: "#62341b", stroke: "#2b1408", "stroke-width": 2.5 }));
  S.put(el("rect", { x: 780, y: 716, width: 360, height: 14, rx: 2, fill: "#7d4524" }));
  S.put(P("M830,716 l26,-8 l30,8Z M1030,716 l24,-6 l22,6Z", "#f6f0dc"));

  // ---- witness box (left) & spectator benches (far sides)
  S.put(el("rect", { x: 295, y: 695, width: 175, height: 130, fill: "#5a2f18", stroke: "#2b1408", "stroke-width": 2.5 }));
  let bal = ""; for (let x = 312; x <= 454; x += 22) bal += `M${x},695 v-46`;
  S.put(P(bal, "none", { stroke: "#7a4424", "stroke-width": 7 }));
  S.put(el("rect", { x: 288, y: 642, width: 190, height: 14, rx: 3, fill: "#7a4424", stroke: "#32180a", "stroke-width": 1.8 }));
  // wooden spectator benches on right side
  S.put(el("rect", { x: 1455, y: 702, width: 320, height: 18, rx: 3, fill: "#703c20", stroke: "#32180a", "stroke-width": 2 }));
  S.put(el("rect", { x: 1465, y: 720, width: 300, height: 102, fill: "#522b16", stroke: "#2b1408", "stroke-width": 2 }));
  S.put(el("rect", { x: 1480, y: 742, width: 270, height: 60, fill: "#422110", stroke: "#6e3c20", "stroke-width": 1.5 }));

  // ---- daylight beams from arched windows + floating dust motes
  const cBeam = grad(defs, "ctBm", [[0, "#fff5cc", 0.24], [1, "#fff5cc", 0]]);
  S.put(P("M118,125 L302,125 L760,1080 L340,1080Z", cBeam));
  S.put(P("M1618,125 L1802,125 L1580,1080 L1160,1080Z", cBeam));
  S.add(X.dustMotes({ beam: [220, 150, 520, 1040, 160, 340], n: 24, seed: 68 }));
  S.add(X.dustMotes({ beam: [1700, 150, 1400, 1040, 160, 340], n: 24, seed: 69 }));

  // ---- TWO slowly rotating colonial ceiling fans at top (x=620, x=1300, y=108)
  const fans = [];
  for (const [fx, ph] of [[620, 0], [1300, 1.4]]) {
    const fg = el("g"); S.put(fg);
    fg.appendChild(el("rect", { x: fx - 24, y: 0, width: 48, height: 14, rx: 4, fill: "#4a2714" }));
    fg.appendChild(el("rect", { x: fx - 4, y: 12, width: 8, height: 86, fill: "#3a2414" }));
    const blades = [];
    for (let k = 0; k < 3; k++) {
      const b = P("", "#6e3c20", { stroke: "#3a1d0d", "stroke-width": 1.5 });
      fg.appendChild(b); blades.push(b);
    }
    fg.appendChild(el("ellipse", { cx: fx, cy: 104, rx: 32, ry: 12, fill: "#4a2714", stroke: GOLD, "stroke-width": 2.5 }));
    fg.appendChild(el("ellipse", { cx: fx, cy: 112, rx: 14, ry: 6, fill: GOLD }));
    fans.push([fx, 104, ph, blades]);
  }
  S.ups.push((t) => {
    for (const [fx, fy, ph, blades] of fans) {
      for (let k = 0; k < 3; k++) {
        const a = t * 1.9 + ph + (k / 3) * TAU;
        const c = cos(a), s = sin(a), len = 148;
        const ex = fx + c * len, ey = fy + s * 22;
        const wx = -s * 15, wy = c * 4.5;
        blades[k].setAttribute("d", `M${n1(fx + c * 24 + wx * 0.4)},${n1(fy + s * 5 + wy * 0.4)} L${n1(ex + wx)},${n1(ey + wy)} L${n1(ex - wx)},${n1(ey - wy)} L${n1(fx + c * 24 - wx * 0.4)},${n1(fy + s * 5 - wy * 0.4)}Z`);
      }
    }
  });

  // ---- foreground: subtle mahogany railing posts at far bottom corners (y > 1020)
  for (const sx of [55, 1865]) {
    S.put(el("rect", { x: sx - 26, y: 1022, width: 52, height: 64, rx: 4, fill: "#472412", stroke: "#241006", "stroke-width": 2 }), S.fg);
    S.put(el("circle", { cx: sx, cy: 1022, r: 16, fill: "#6e3c20", stroke: GOLD, "stroke-width": 2 }), S.fg);
  }
  S.put(el("rect", { x: 0, y: 1046, width: 165, height: 14, fill: "#5a2f18" }), S.fg);
  S.put(el("rect", { x: 1755, y: 1046, width: 165, height: 14, fill: "#5a2f18" }), S.fg);
  return S.done();
}

// ================================================================== FAIR ==
function fair() {
  const S = Scene(), { defs } = S, r = rng(83);
  // twilight/dusk gradient sky
  S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "frSky", [[0, "#191544"], [0.35, "#4f2762"], [0.68, "#c86246"], [1, "#f7b462"]]) }));
  // twinkling early stars in upper sky
  const stars = [];
  for (let i = 0; i < 42; i++) {
    const sx = 30 + r() * 1860, sy = 18 + r() * 320, sr = 1.1 + r() * 1.9;
    const st = el("circle", { cx: n1(sx), cy: n1(sy), r: n1(sr), fill: "#fff7d6" });
    S.put(st); stars.push([st, r() * 9, 0.9 + r() * 1.6]);
  }
  S.ups.push((t) => { for (const [st, ph, sp] of stars) st.setAttribute("opacity", n1((0.25 + 0.75 * Math.abs(sin(t * sp + ph))) * 100) / 100); });
  // dusk clouds
  [[220, 175, 0.85, 6], [960, 130, 0.95, 8], [1640, 195, 0.78, 5]].forEach(([x, y, s, sp], i) => S.add(X.cloud({ x, y, s, speed: sp, seed: 85 + i, color: "#9c5672", shadow: "#582c58", op: 0.62 })));
  // distant dark tree horizon
  S.put(P("M0,695 C280,660 620,680 960,670 C1300,660 1620,685 1920,668 L1920,790 L0,790Z", "#2b2b46"));
  const hDots = []; for (let x = 0; x < 1940; x += 48) hDots.push([x, 668 + r() * 20, 22 + r() * 16]);
  S.put(P(circ(hDots), "#24243e"));

  // ---- LARGE ANIMATED ROTATING FERRIS WHEEL (নাগরদোলা) at (960, 455, R=232)
  const cx = 960, cy = 455, R = 232, nCab = 8;
  // sturdy A-frame legs
  S.put(P(`M${cx - 125},765 L${cx - 14},${cy} L${cx + 14},${cy} L${cx + 125},765`, "none", { stroke: "#3a2a48", "stroke-width": 16, "stroke-linecap": "round" }));
  S.put(P(`M${cx - 125},765 L${cx - 14},${cy} M${cx + 14},${cy} L${cx + 125},765 M${cx - 88},660 H${cx + 88}`, "none", { stroke: "#7a5b88", "stroke-width": 5 }));
  // rotating wheel structure (spokes + rims + glowing bulbs)
  const wheelG = el("g"); S.put(wheelG);
  wheelG.appendChild(el("circle", { r: R, fill: "none", stroke: "#f0c45a", "stroke-width": 8 }));
  wheelG.appendChild(el("circle", { r: R * 0.74, fill: "none", stroke: "#d49a42", "stroke-width": 4.5 }));
  wheelG.appendChild(el("circle", { r: R * 0.22, fill: "none", stroke: "#f0c45a", "stroke-width": 4 }));
  let spokes = "";
  for (let k = 0; k < nCab; k++) {
    const a = (k / nCab) * TAU, a2 = ((k + 0.5) / nCab) * TAU;
    spokes += `M0,0 L${n1(cos(a) * R)},${n1(sin(a) * R)} M${n1(cos(a) * R * 0.74)},${n1(sin(a) * R * 0.74)} L${n1(cos(a2) * R)},${n1(sin(a2) * R)}`;
  }
  wheelG.appendChild(P(spokes, "none", { stroke: "#e6b44c", "stroke-width": 3.5 }));
  // glowing rim bulbs around wheel
  const rimCols = ["#ffe45c", "#ff5c7a", "#5ce8ff", "#ff9e3a"];
  const bulbs = [];
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU, bx = cos(a) * R, by = sin(a) * R, bc = rimCols[k % rimCols.length];
    wheelG.appendChild(el("circle", { cx: n1(bx), cy: n1(by), r: 10, fill: bc, opacity: 0.28 }));
    const b = el("circle", { cx: n1(bx), cy: n1(by), r: 4.5, fill: bc });
    wheelG.appendChild(b); bulbs.push([b, k]);
  }
  // central hub star
  wheelG.appendChild(el("circle", { r: 22, fill: "#e84a5f", stroke: "#ffe078", "stroke-width": 4 }));
  wheelG.appendChild(el("circle", { r: 9, fill: "#fff4b8" }));
  // 8 colorful hanging cabins that stay UPRIGHT as the wheel turns!
  const cabCols = ["#e83a4e", "#f7c431", "#2db5a8", "#f06aa0", "#f27d2e", "#3b82d6", "#58b848", "#9c56c8"];
  const cabins = [];
  for (let k = 0; k < nCab; k++) {
    const col = cabCols[k % cabCols.length];
    const cg = el("g", {}, [
      P("M-12,0 L-16,18 M12,0 L16,18 M0,-2 V18", "none", { stroke: "#4a3858", "stroke-width": 2.4 }),
      P("M-20,16 Q0,6 20,16Z", shade(col, -0.2)),
      P("M-18,16 H18 L15,44 H-15Z", col, { stroke: "#ffffff", "stroke-width": 1.6 }),
      el("rect", { x: -12, y: 20, width: 24, height: 11, rx: 2, fill: "#fff2b8", opacity: 0.85 }),
      el("circle", { cx: 0, cy: 0, r: 4, fill: "#ffe45c" }),
    ]);
    S.put(cg); cabins.push([cg, k]);
  }
  S.ups.push((t) => {
    const ang = t * 0.32;
    wheelG.setAttribute("transform", `translate(${cx},${cy}) rotate(${n1((ang * 180) / Math.PI)})`);
    for (const [cg, k] of cabins) {
      const a = ang + (k / nCab) * TAU;
      const gx = cx + cos(a) * R, gy = cy + sin(a) * R;
      const sway = sin(t * 2.1 + k * 1.1) * 2.2;
      cg.setAttribute("transform", `translate(${n1(gx)},${n1(gy)}) rotate(${n1(sway)})`);
    }
    for (const [b, k] of bulbs) b.setAttribute("opacity", n1((0.55 + 0.45 * sin(t * 4.5 + k * 0.8)) * 100) / 100);
  });

  // ---- fairground dirt & dusk grass (y: 745..1080)
  S.put(el("rect", { y: 745, width: 1920, height: 335, fill: grad(defs, "frGrd", [[0, "#6d523a"], [0.55, "#826244"], [1, "#5c432c"]]) }));
  S.put(P("M0,745 L380,745 C290,840 220,950 180,1080 L0,1080Z", "#355432"));
  S.put(P("M1540,745 L1920,745 L1920,1080 L1740,1080 C1700,950 1630,840 1540,745Z", "#355432"));

  // ---- distant silhouettes of fairgoers strolling near the wheel
  const crowd = el("g", { fill: "#281e36", opacity: 0.78 }); S.put(crowd);
  for (const [px, ph] of [[680, 56], [715, 48], [742, 34], [835, 52], [870, 54], [1045, 55], [1078, 36], [1110, 50], [1195, 54], [1230, 48]]) {
    crowd.appendChild(el("circle", { cx: px, cy: 762 - ph, r: ph * 0.16 }));
    crowd.appendChild(P(`M${px - ph * 0.18},765 L${px - ph * 0.14},${762 - ph * 0.78} H${px + ph * 0.14} L${px + ph * 0.18},765Z`, "#281e36"));
  }

  // ---- colorful fair stalls (left: toy/bangle & sweet stalls; right: balloon/flute & pottery stalls)
  const drawStall = (x, y, w, h, c1, c2, kind) => {
    const sg = el("g"); S.put(sg);
    sg.appendChild(el("ellipse", { cx: x + w / 2, cy: y + h + 4, rx: w * 0.56, ry: 8, fill: "#000", opacity: 0.25 }));
    // warm glowing interior
    sg.appendChild(el("rect", { x: x + 8, y: y + 26, width: w - 16, height: h - 26, fill: "#3e2230" }));
    sg.appendChild(el("circle", { cx: x + w / 2, cy: y + 66, r: 62, fill: "#ffbe4f", opacity: 0.28 }));
    // wooden poles & counter
    sg.appendChild(P(`M${x + 10},${y + 24}V${y + h} M${x + w - 10},${y + 24}V${y + h}`, "none", { stroke: "#6e4424", "stroke-width": 7 }));
    sg.appendChild(el("rect", { x: x + 4, y: y + h - 48, width: w - 8, height: 48, fill: shade(c1, -0.15), stroke: "#3a1e14", "stroke-width": 2 }));
    sg.appendChild(el("rect", { x, y: y + h - 54, width: w, height: 10, rx: 2, fill: "#9e6a3c" }));
    // stall wares
    if (kind === "sweets") {
      for (let i = 0; i < 4; i++) sg.appendChild(P(`M${x + 18 + i * 36},${y + h - 54} q14,-18 28,0Z`, i % 2 ? "#ff9e2a" : "#ffe066"));
    } else if (kind === "toys") {
      for (let i = 0; i < 5; i++) sg.appendChild(el("circle", { cx: x + 22 + i * 28, cy: y + 54, r: 9, fill: rimCols[i % 4], stroke: "#fff", "stroke-width": 1.2 }));
    } else {
      for (let i = 0; i < 4; i++) sg.appendChild(el("ellipse", { cx: x + 28 + i * 32, cy: y + h - 62, rx: 10, ry: 12, fill: "#c8623a", stroke: "#6e321a", "stroke-width": 1.5 }));
    }
    // striped canopy awning
    const stripes = 6, sw = (w + 16) / stripes;
    for (let i = 0; i < stripes; i++) {
      sg.appendChild(P(`M${n1(x - 8 + i * sw)},${y + 30} L${n1(x - 4 + i * sw)},${y} H${n1(x - 4 + (i + 1) * sw)} L${n1(x - 8 + (i + 1) * sw)},${y + 30} q${n1(-sw / 2)},12 ${n1(-sw)},0Z`, i % 2 ? c2 : c1));
    }
    // hanging warm lantern
    sg.appendChild(el("circle", { cx: x + w / 2, cy: y + 48, r: 9, fill: "#ffe27a" }));
    sg.appendChild(el("circle", { cx: x + w / 2, cy: y + 48, r: 4, fill: "#ffffff" }));
  };
  drawStall(125, 628, 170, 146, "#d9364a", "#ffe066", "toys");
  drawStall(330, 642, 165, 134, "#e87828", "#fff0c8", "sweets");
  drawStall(1425, 640, 165, 136, "#2c82c9", "#ffe066", "toys");
  drawStall(1625, 626, 170, 148, "#9c3ca8", "#ffd08a", "pots");

  // ---- swaying twilight trees framing left & right
  S.add(X.palmTree({ x: 85, y: 785, s: 1.05, bend: -24, seed: 88, leaf: ["#1e4028", "#2d5c38", "#3f7a48"], trunk: "#4a3424" }));
  S.add(X.palmTree({ x: 1845, y: 790, s: 1.08, bend: 24, seed: 89, leaf: ["#1e4028", "#2d5c38", "#3f7a48"], trunk: "#4a3424" }));
  S.add(X.oak({ x: 545, y: 760, s: 0.72, seed: 90, leaf: ["#1e3c28", "#2a5236", "#3d6e44", "#558a54"], trunk: "#463020", h: 120, R: 88 }));
  S.add(X.oak({ x: 1365, y: 760, s: 0.72, seed: 91, leaf: ["#1e3c28", "#2a5236", "#3d6e44", "#558a54"], trunk: "#463020", h: 120, R: 88 }));

  // ---- festive triangular bunting flags swaying across the top
  const buntingCols = ["#ff4a5a", "#ffd84d", "#4ad66d", "#4aa8ff", "#ff7ad0", "#ff943a"];
  const buntStrings = [[0, 48, 720, 140, 12], [1200, 140, 1920, 48, 12], [160, 195, 680, 260, 10], [1240, 260, 1760, 195, 10]];
  buntStrings.forEach(([x0, y0, x1, y1, n], si) => {
    const bg = el("g"); S.put(bg);
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 52;
    bg.appendChild(P(`M${x0},${y0} Q${mx},${my} ${x1},${y1}`, "none", { stroke: "#f0e2c0", "stroke-width": 2, opacity: 0.8 }));
    for (let i = 0; i < n; i++) {
      const u1 = (i + 0.15) / n, u2 = (i + 0.85) / n, um = (u1 + u2) / 2;
      const pt = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1];
      const [ax, ay] = pt(u1), [bx, by] = pt(u2), [px, py] = pt(um);
      bg.appendChild(P(`M${n1(ax)},${n1(ay)} L${n1(bx)},${n1(by)} L${n1(px)},${n1(py + 30)}Z`, buntingCols[(i + si * 2) % buntingCols.length]));
    }
    S.ups.push((t) => bg.setAttribute("transform", `translate(0,${n1(sin(t * 1.6 + si * 1.4) * 3.5)})`));
  });

  // ---- drifting floating balloons & fireflies
  const balloons = [];
  [[460, 420, "#ff4d6d", 0.2], [530, 340, "#ffd84d", 0.65], [1420, 380, "#4cc9f0", 0.4], [1510, 470, "#ff9248", 0.85]].forEach(([bx, by, bc, ph], i) => {
    const bg = el("g", {}, [
      P("M0,18 Q-5,34 2,52", "none", { stroke: "#f4ead8", "stroke-width": 1.3 }),
      el("ellipse", { cx: 0, cy: 0, rx: 14, ry: 18, fill: bc }),
      el("ellipse", { cx: -4, cy: -6, rx: 3.5, ry: 6, fill: "#ffffff", opacity: 0.45 }),
    ]);
    S.put(bg); balloons.push([bg, bx, by, ph, i]);
  });
  S.ups.push((t) => {
    for (const [bg, bx, by, ph, i] of balloons) {
      const u = frac(t * 0.04 + ph);
      const x = bx + sin(t * 1.1 + i * 2) * 24, y = by + 180 - u * 480;
      bg.setAttribute("transform", `translate(${n1(x)},${n1(y)}) rotate(${n1(sin(t * 1.5 + i) * 7)})`);
      bg.setAttribute("opacity", n1(Math.min(1, u * 6, (1 - u) * 6) * 100) / 100);
    }
  });
  S.add(X.fireflies({ n: 26, x0: 80, x1: 1840, y0: 660, y1: 1000, seed: 94 }));

  // ---- foreground: swaying dusk grass & festive corner lanterns (y > 1030 / far corners)
  for (let x = -15; x < 1950; x += 56) S.add(X.grass({ x: x + r() * 18, y: 1090, s: 1.2 + r() * 0.35, seed: 820 + x, n: 7, h: 40, colors: ["#284826", "#3f6e38"] }), S.fg);
  S.add(X.lantern({ x: 58, y: 1085, s: 1.05, h: 125, phase: 0.5 }), S.fg);
  S.add(X.lantern({ x: 1862, y: 1085, s: 1.05, h: 125, flip: -1, phase: 1.9 }), S.fg);
  return S.done();
}

// ================================================================= RIVER ==
function river() {
  const S = Scene(), { defs } = S, r = rng(97);
  // golden-hour sky
  S.put(el("rect", { width: 1920, height: 1080, fill: grad(defs, "rvSky", [[0, "#4a7db8"], [0.34, "#c87d6e"], [0.64, "#f4b266"], [1, "#ffe5a4"]]) }));
  // warm low golden sun with smooth radial halo
  S.put(el("circle", { cx: 1360, cy: 388, r: 240, fill: rgrad(defs, "rvSunG", [[0, "#fff2b2", 0.55], [0.45, "#ffd080", 0.2], [1, "#ffd080", 0]]) }));
  S.add(X.sun({ x: 1360, y: 388, r: 68, spin: 2, color: "#fff2b2", glow: "#ffda80", rayColor: "#fff0b8", rayOp: 0.25, rayLen: 2.9 }));
  // warm peach/gold clouds
  [[210, 145, 0.88, 6], [820, 110, 0.96, 8], [1560, 165, 0.75, 5], [1880, 240, 0.52, 4]].forEach(([x, y, s, sp], i) => S.add(X.cloud({ x, y, s, speed: sp, seed: 91 + i, color: "#ffd8b4", shadow: "#e2987e", op: 0.88 })));
  // flying white egrets & distant flock
  S.add(X.flock({ y: 215, n: 7, speed: 44, s: 0.82, phase: 0.15, color: "#6a3f46" }));
  S.add(X.bird({ y: 280, speed: 105, s: 0.72, phase: 0.2, color: "#ffffff", belly: "#fff2dc", wing: "#f0e8dc", beak: "#f28c28" }));
  S.add(X.bird({ y: 345, speed: 88, s: 0.56, phase: 0.68, dir: -1, color: "#ffffff", belly: "#fff2dc", wing: "#f0e8dc", beak: "#f28c28" }));

  // distant green Bangladeshi village horizon (y: 515..590)
  S.put(P("M0,555 C320,528 680,545 1040,536 C1380,526 1680,544 1920,534 L1920,620 L0,620Z", "#7da068"));
  const vDots = []; for (let x = 10; x < 1920; x += 38) vDots.push([x, 535 + r() * 14, 14 + r() * 12]);
  S.put(P(circ(vDots), "#58824c"));
  // tiny distant village thatched huts along the far bank
  for (const [hx, hy] of [[310, 548], [368, 550], [1540, 544], [1605, 548]]) {
    S.put(el("rect", { x: hx - 16, y: hy - 14, width: 32, height: 14, fill: "#d6b888" }));
    S.put(P(`M${hx - 22},${hy - 12} L${hx},${hy - 28} L${hx + 22},${hy - 12}Z`, "#9e6a3c"));
  }

  // ---- lush mid-ground riverbanks behind & around S-curved river
  S.put(P("M0,565 L1920,565 L1920,1080 L0,1080Z", "#6da64f"));
  // wide S-curved sparkling river winding from horizon to foreground
  const rivGrad = grad(defs, "rvWat", [[0, "#f4bf80"], [0.38, "#94bdd0"], [0.75, "#5a96ba"], [1, "#447ea6"]]);
  const rivD = "M1080,556 C940,595 620,620 480,680 C340,740 520,810 880,842 C1220,872 1620,885 1920,915 L1920,1025 C1540,995 1020,975 560,925 C120,875 -20,785 140,688 C280,602 720,582 930,556Z";
  S.put(P(rivD, rivGrad));
  // sandy-earthy river edge highlights
  S.put(P("M1080,556 C940,595 620,620 480,680 C340,740 520,810 880,842 C1220,872 1620,885 1920,915", "none", { stroke: "#d9bd84", "stroke-width": 7 }));
  S.put(P("M930,556 C720,582 280,602 140,688 C-20,785 120,875 560,925 C1020,975 1540,995 1920,1025", "none", { stroke: "#d9bd84", "stroke-width": 8 }));
  // golden sun reflection shimmer & sparkles clipped cleanly inside the river water
  const rivClip = el("clipPath", { id: "rvWatClip" });
  rivClip.appendChild(P(rivD, "#000"));
  defs.appendChild(rivClip);
  const rivIn = el("g", { "clip-path": "url(#rvWatClip)" }); S.put(rivIn);
  rivIn.appendChild(P(ells([[980, 575, 90, 7], [700, 610, 135, 9], [410, 660, 145, 10], [260, 745, 160, 12], [580, 845, 220, 14], [1160, 915, 260, 15], [1640, 960, 240, 15]]), "#ffe9a8", { opacity: 0.32 }));
  // animated flowing water lines & sparkles inside river
  const wf = X.waterFlow([
    "M990,566 C820,595 480,625 340,690 C220,745 360,825 760,868 C1140,908 1560,928 1920,956",
    "M1030,564 C880,598 560,628 415,692 C290,748 440,822 820,858 C1200,894 1600,912 1920,938",
    "M960,568 C770,596 390,624 250,694 C135,754 270,838 680,886 C1080,932 1520,954 1920,985",
  ], { speed: 42, dash: "24 58", width: 2.4, op: 0.55, color: "#fff6dc" });
  rivIn.appendChild(wf.g); S.ups.push(wf.update);
  const spk = X.sparkles({ n: 26, x0: 140, x1: 1840, y0: 575, y1: 990, seed: 98, color: "#fff4c8" });
  rivIn.appendChild(spk.g); S.ups.push(spk.update);

  // ---- ANIMATED WOODEN COUNTRY BOAT (নৌকা) WITH BOATMAN (মাঝি) ROWING
  const boatRoot = el("g"); S.put(boatRoot);
  const wake1 = el("ellipse", { cx: -64, cy: 4, rx: 28, ry: 5, fill: "none", stroke: "#fff4d8", "stroke-width": 2 });
  const wake2 = el("ellipse", { cx: -92, cy: 6, rx: 42, ry: 7, fill: "none", stroke: "#fff4d8", "stroke-width": 1.6 });
  const boatBody = el("g");
  boatRoot.append(wake1, wake2, boatBody);
  // boat water shadow
  boatBody.appendChild(el("ellipse", { cx: 0, cy: 6, rx: 76, ry: 9, fill: "#1e3a52", opacity: 0.35 }));
  // wooden hull (pointed upturned bow & stern)
  boatBody.appendChild(P("M-78,-14 C-56,10 56,10 82,-16 C64,14 -60,14 -78,-14Z", "#5c3418"));
  boatBody.appendChild(P("M-76,-14 C-48,-4 48,-4 80,-16 C60,4 -56,4 -76,-14Z", "#7d4924", { stroke: "#3e2210", "stroke-width": 1.8 }));
  boatBody.appendChild(P("M-64,-6 C-30,2 30,2 66,-6", "none", { stroke: "#a86c3a", "stroke-width": 1.6, opacity: 0.7 }));
  // bamboo hood (ছই) in middle of boat
  boatBody.appendChild(P("M-26,-8 C-24,-40 24,-40 26,-8Z", "#c99a4e", { stroke: "#7a5824", "stroke-width": 1.8 }));
  boatBody.appendChild(P("M-18,-9 C-16,-36 16,-36 18,-9 M-8,-9 C-6,-38 6,-38 8,-9 M-24,-18 H24 M-20,-28 H20", "none", { stroke: "#8f682c", "stroke-width": 1.3 }));
  // small boatman (মাঝি) at the stern leaning & rowing with oar (বৈঠা)
  const majhi = el("g"); boatBody.appendChild(majhi);
  // legs/lungi seated at stern
  majhi.appendChild(P("M-48,-8 L-34,-8 L-36,-22 L-48,-20Z", "#2b5c8a"));
  const torso = el("g"); majhi.appendChild(torso);
  torso.appendChild(P("M-46,-18 C-48,-36 -38,-40 -34,-34 L-36,-18Z", "#f0e6d2")); // shirt
  torso.appendChild(P("M-47,-26 Q-40,-24 -34,-28", "none", { stroke: "#d93b30", "stroke-width": 4 })); // red gamcha
  torso.appendChild(el("circle", { cx: -40, cy: -44, r: 6.5, fill: "#c68b5a" })); // head
  torso.appendChild(P("M-46,-46 C-45,-53 -34,-53 -34,-45Z", "#1e1a18")); // hair
  const oarG = el("g"); torso.appendChild(oarG);
  oarG.appendChild(P("M-39,-32 L-28,-22", "none", { stroke: "#c68b5a", "stroke-width": 4, "stroke-linecap": "round" }));
  oarG.appendChild(P("M-30,-24 L-12,18", "none", { stroke: "#7a4a24", "stroke-width": 3, "stroke-linecap": "round" }));
  oarG.appendChild(P("M-15,12 L-7,24 L-13,26 L-18,16Z", "#9e6432"));
  const splash = el("ellipse", { cx: -11, cy: 16, rx: 10, ry: 3, fill: "none", stroke: "#ffffff", "stroke-width": 1.6 });
  boatBody.appendChild(splash);
  S.ups.push((t) => {
    // smooth loop gliding right along the center of the lower-mid river channel
    const u = frac(t * 0.032 + 0.16);
    const bx = 300 + u * 1180;
    const by = 805 + u * 130 + sin(u * Math.PI) * 20;
    const sc = 0.85 + u * 0.28;
    const bob = sin(t * 2.4) * 3, pitch = sin(t * 1.8) * 2.2;
    boatRoot.setAttribute("transform", `translate(${n1(bx)},${n1(by + bob)}) scale(${n1(sc * 100) / 100})`);
    boatBody.setAttribute("transform", `rotate(${n1(pitch)})`);
    const row = sin(t * 2.8);
    torso.setAttribute("transform", `rotate(${n1(row * 10)} -42 -18)`);
    oarG.setAttribute("transform", `rotate(${n1(row * 22)} -36 -28)`);
    const spOp = Math.max(0, -cos(t * 2.8));
    splash.setAttribute("opacity", n1(spOp * 0.85 * 100) / 100);
    splash.setAttribute("rx", n1(7 + spOp * 11));
    const wu = frac(t * 0.65);
    wake1.setAttribute("rx", n1(20 + wu * 28)); wake1.setAttribute("opacity", n1((1 - wu) * 0.65 * 100) / 100);
    const wu2 = frac(t * 0.65 + 0.5);
    wake2.setAttribute("rx", n1(28 + wu2 * 38)); wake2.setAttribute("opacity", n1((1 - wu2) * 0.5 * 100) / 100);
  });

  // ---- foreground grassy riverbank & riverside walking path (y: 860..1080)
  S.put(P("M0,835 C220,860 440,900 760,938 C1120,980 1540,1005 1920,1012 L1920,1080 L0,1080Z", "#5ea044"));
  S.put(P("M0,915 C320,935 760,962 1280,990 C1580,1006 1780,1015 1920,1018 L1920,1080 L0,1080Z", "#c9a870"));
  S.put(P("M0,915 C320,935 760,962 1280,990 C1580,1006 1780,1015 1920,1018", "none", { stroke: "#4a8536", "stroke-width": 6, opacity: 0.6 }));
  groundDetail(S, r, 0, 1920, 880, 1060, 160, "#3f7a2d", (x, y) => y > 930 && y < 1020);

  // ---- swaying coconut palm trees, willow, oaks, reeds & wildflowers (all cleanly on dry banks!)
  S.add(X.palmTree({ x: 118, y: 900, s: 1.25, bend: 36, seed: 95 }));
  S.add(X.palmTree({ x: 1790, y: 880, s: 1.18, bend: -34, seed: 97 }));
  S.add(X.palmTree({ x: 1660, y: 838, s: 0.85, bend: 26, seed: 98 }));
  S.add(X.willow({ x: 1525, y: 828, s: 0.72, seed: 99 }));
  S.add(X.oak({ x: 42, y: 878, s: 0.95, seed: 100, h: 120, R: 90 }));
  S.add(X.oak({ x: 1875, y: 865, s: 0.9, seed: 101, h: 120, R: 88 }));
  for (const [x, y, s] of [[185, 882, 0.85], [350, 912, 0.75], [530, 932, 0.68], [1390, 868, 0.72], [1630, 882, 0.8], [1810, 902, 0.85]]) S.add(X.reeds({ x, y, s, seed: x, n: 7 }));
  S.add(X.flowers({ x: 280, y: 942, species: "daisy", n: 6, spread: 36, h: 36, seed: 102 }));
  S.add(X.flowers({ x: 1320, y: 842, species: "sunflower", n: 5, spread: 34, h: 52, seed: 103 }));
  S.add(X.butterfly({ x: 340, y: 870, rx: 95, ry: 42, colors: ["#ffd84d", "#ff7a3a"], phase: 0.9, s: 0.72 }));
  S.add(X.butterfly({ x: 1560, y: 880, rx: 90, ry: 40, colors: ["#ffffff", "#9fd8ff"], phase: 2.3, s: 0.68 }));

  // ---- foreground: swaying reeds & grass tufts at bottom corners (y > 1020)
  for (let x = -15; x < 1950; x += 58) S.add(X.grass({ x: x + r() * 18, y: 1090, s: 1.2 + r() * 0.4, seed: 910 + x, n: 7, h: 42, colors: ["#3b7a2e", "#62ad48"] }), S.fg);
  S.add(X.reeds({ x: 52, y: 1088, s: 1.25, seed: 104, n: 8, h: 110 }), S.fg);
  S.add(X.reeds({ x: 145, y: 1092, s: 1.0, seed: 105, n: 6, h: 90 }), S.fg);
  S.add(X.reeds({ x: 1865, y: 1088, s: 1.25, seed: 106, n: 8, h: 110 }), S.fg);
  S.add(X.reeds({ x: 1775, y: 1092, s: 1.0, seed: 107, n: 6, h: 90 }), S.fg);
  return S.done();
}

window.Backgrounds = { castle, throne, forest, prison_cell, factory, courtroom, fair, river, rng };
})();

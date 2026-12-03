// ---------------------------------------------------------------------------
//  SVG cut-out "puppet" characters, drawn 100% in code.
//  Three views: FRONT (with 3/4 head turn), SIDE (profile, faces +x; mirror
//  for left) and BACK.  Local coords: feet at (0,0), head centre ~ (0,-432).
// ---------------------------------------------------------------------------
const NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, children = []) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  for (const c of children) if (c) e.appendChild(c);
  return e;
}
const P = (d, fill, extra = {}) => el("path", { d, fill, ...extra });
const G = (children = [], attrs = {}) => el("g", attrs, children);

function shade(hex, f) {               // f<0 darker, f>0 lighter
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
const LINE = "#3a221c";
const MOUTH_COLOR = "#7a2232";
const BOOT = "#5b3a24";

// =================================================================== ARMS ==
function buildArm(L, side, dark = 0) {
  const male = L.type === "male";
  const sleeve = male || L.outfit !== "gown";
  const skin = shade(L.skin, -dark), dress = shade(L.dress, -dark), trim = shade(L.trim, -dark);
  const upper = el("g"), fore = el("g");
  upper.appendChild(el("rect", { x: -9, y: -4, width: 18, height: 84, rx: 9, fill: sleeve ? dress : skin }));
  if (!sleeve) {
    upper.appendChild(el("ellipse", { cx: 0, cy: 12, rx: 21, ry: 19, fill: dress }));
    upper.appendChild(P("M-18,22 Q0,34 18,22", "none", { stroke: trim, "stroke-width": 3 }));
  }
  fore.appendChild(el("rect", { x: -8, y: -6, width: 16, height: 76, rx: 8, fill: sleeve ? dress : skin }));
  if (sleeve) {
    const cuff = L.outfit === "suit" ? shade("#f5f5f5", -dark) : (L.outfit === "uniform" || L.outfit === "panjabi") ? shade(L.dress, -0.1 - dark) : trim;
    fore.appendChild(el("rect", { x: -9.5, y: 52, width: 19, height: 12, rx: 4, fill: cuff }));
  }
  fore.appendChild(P("M-9,62 C-12,72 -11,86 -3,91 C5,93 11,86 10,73 L9,62Z", skin));
  fore.appendChild(el("ellipse", { cx: side * -8, cy: 70, rx: 4, ry: 8, fill: skin, transform: `rotate(${side * 22} ${side * -8} 70)` }));
  fore.appendChild(P("M-6,84 Q0,88 6,84", "none", { stroke: shade(L.skin, -0.18 - dark), "stroke-width": 1.5, "stroke-linecap": "round" }));
  upper.appendChild(G([fore], { transform: "translate(0,76)" }));
  return { root: G([upper]), upper, fore };
}

// =========================================================== FRONT VIEW ==
function frontHairBack(L) {
  if (L.hairStyle === "long") return G([
    P("M-58,-452 C-74,-528 74,-528 58,-452 C76,-400 82,-330 96,-262 C80,-250 52,-258 40,-282 L-40,-282 C-52,-258 -80,-250 -96,-262 C-82,-330 -76,-400 -58,-452Z", L.hair),
    P("M30,-440 C52,-380 60,-320 78,-268 C66,-262 54,-266 46,-280 C44,-330 40,-380 30,-440Z", L.hairShade, { opacity: 0.6 }),
    P("M-30,-440 C-52,-380 -60,-320 -78,-268 C-66,-262 -54,-266 -46,-280 C-44,-330 -40,-380 -30,-440Z", L.hairShade, { opacity: 0.6 })]);
  if (L.hairStyle === "wavy") return G([
    P("M-60,-452 C-80,-530 80,-530 60,-452 C90,-420 76,-390 98,-360 C80,-340 106,-310 92,-280 C104,-262 80,-246 60,-262 L-60,-262 C-80,-246 -104,-262 -92,-280 C-106,-310 -80,-340 -98,-360 C-76,-390 -90,-420 -60,-452Z", L.hair),
    P("M40,-430 C62,-390 54,-350 74,-320 C62,-300 80,-288 70,-270 C58,-268 52,-280 50,-300 C44,-340 46,-390 40,-430Z", L.hairShade, { opacity: 0.6 }),
    P("M-40,-430 C-62,-390 -54,-350 -74,-320 C-62,-300 -80,-288 -70,-270 C-58,-268 -52,-280 -50,-300 C-44,-340 -46,-390 -40,-430Z", L.hairShade, { opacity: 0.6 })]);
  return G();
}

function frontBody(L, back = false) {
  const g = el("g");
  const skin = L.skin, skinS = shade(L.skin, -0.12);
  g.appendChild(P("M-11,-392 L-11,-338 L11,-338 L11,-392Z", skin));
  g.appendChild(P("M-11,-380 Q0,-366 11,-380 L11,-372 Q0,-358 -11,-372Z", skinS, { opacity: 0.7 }));
  if (L.outfit === "gown") {
    const panel = L.panel || shade(L.trim, 0.55);
    g.appendChild(P("M-52,-344 C-30,-356 30,-356 52,-344 L46,-326 C25,-318 -25,-318 -46,-326Z", skin));
    const skirt = G([
      P("M-36,-254 C-62,-180 -112,-80 -130,-6 Q-100,8 -64,-1 Q-32,9 0,-1 Q32,9 64,-1 Q100,8 130,-6 C112,-80 62,-180 36,-254Z", L.dress),
      back ? null : P("M-20,-252 C-34,-170 -54,-80 -60,0 Q-30,8 0,0 Q30,8 60,0 C54,-80 34,-170 20,-252Z", panel),
      P("M-26,-240 C-50,-160 -84,-80 -100,-4 L-84,-2 C-70,-80 -42,-160 -22,-240Z", L.dressShade, { opacity: 0.55 }),
      P("M26,-240 C50,-160 84,-80 100,-4 L84,-2 C70,-80 42,-160 22,-240Z", L.dressShade, { opacity: 0.55 }),
      back ? P("M0,-250 C-4,-160 -6,-80 -8,-2 L8,-2 C6,-80 4,-160 0,-250Z", L.dressShade, { opacity: 0.6 }) : null,
      P("M-130,-6 Q-100,8 -64,-1 Q-32,9 0,-1 Q32,9 64,-1 Q100,8 130,-6", "none", { stroke: L.trim, "stroke-width": 5 }),
    ]);
    if (!back) for (const [x, y] of [[0, -200], [-14, -130], [14, -110], [-6, -60], [20, -40]]) {
      skirt.appendChild(el("circle", { cx: x, cy: y, r: 4, fill: L.trim }));
      skirt.appendChild(el("circle", { cx: x - 6, cy: y + 5, r: 2.5, fill: L.trim, opacity: 0.8 }));
      skirt.appendChild(el("circle", { cx: x + 6, cy: y + 5, r: 2.5, fill: L.trim, opacity: 0.8 }));
    }
    g.appendChild(skirt); g._skirt = skirt;
    g.appendChild(P("M-46,-334 C-48,-300 -42,-272 -36,-252 L36,-252 C42,-272 48,-300 46,-334 C26,-320 14,-330 0,-322 C-14,-330 -26,-320 -46,-334Z", L.dress));
    if (back) g.appendChild(P("M-6,-326 L-6,-256 M6,-326 L6,-256 M-6,-316 L6,-306 M6,-316 L-6,-306 M-6,-296 L6,-286 M6,-296 L-6,-286 M-6,-276 L6,-266 M6,-276 L-6,-266", "none", { stroke: L.trim, "stroke-width": 2 }));
    else g.appendChild(P("M-10,-322 L0,-262 L10,-322 C6,-326 -6,-326 -10,-322Z", L.dressShade, { opacity: 0.5 }));
    g.appendChild(P("M-46,-334 C-26,-320 -14,-330 0,-322 C14,-330 26,-320 46,-334", "none", { stroke: L.trim, "stroke-width": 3 }));
    g.appendChild(el("rect", { x: -37, y: -262, width: 74, height: 9, rx: 3, fill: L.trim }));
    if (!back) {
      g.appendChild(P("M-20,-350 Q0,-326 20,-350", "none", { stroke: "#f6e7b0", "stroke-width": 3 }));
      g.appendChild(el("circle", { cx: 0, cy: -336, r: 4.5, fill: L.crown ? "#d0213d" : "#7bd0c8", stroke: "#f6e7b0", "stroke-width": 1.5 }));
    }
  } else {
    if (L.outfit === "robe") {
      const skirt = G([
        P("M-48,-220 C-62,-140 -80,-60 -86,0 L86,0 C80,-60 62,-140 48,-220Z", L.dress),
        P("M-30,-210 C-40,-140 -52,-60 -56,0 L-40,0 C-36,-60 -26,-140 -20,-210Z", L.dressShade, { opacity: 0.6 }),
        P("M30,-210 C40,-140 52,-60 56,0 L40,0 C36,-60 26,-140 20,-210Z", L.dressShade, { opacity: 0.6 }),
        back ? null : el("rect", { x: -9, y: -220, width: 18, height: 220, fill: L.trim }),
        P("M-86,0 L86,0", "none", { stroke: L.trim, "stroke-width": 8 }),
      ]);
      g.appendChild(skirt); g._skirt = skirt;
      g.appendChild(P("M-44,-6 L-40,6 L-8,6 L-8,-6Z M44,-6 L40,6 L8,6 L8,-6Z", "#3b2618"));
    } else {
      const bootC = (L.outfit === "uniform" || L.outfit === "suit") ? "#222024" : L.outfit === "panjabi" ? "#4a3322" : BOOT;
      const legs = [];
      for (const s of [-1, 1]) {
        const lg = G([
          P(`M${s * 36},-172 L${s * 33},-44 L${s * 9},-44 L${s * 7},-172Z`, L.pants || "#5a5a40"),
          P(`M${s * 38},-60 L${s * 37},-6 Q${s * 40},4 ${s * 50},4 L${s * 6},4 L${s * 8},-60Z`, bootC),
          L.outfit === "tunic" ? P(`M${s * 38},-60 L${s * 8},-60 L${s * 8},-50 L${s * 38},-50Z`, "#7a5034") : null]);
        g.appendChild(lg); legs.push(lg);
      }
      g._legs = legs;
      if (L.outfit === "panjabi") {
        // Knee-length Bengali panjabi lower skirt
        g.appendChild(P("M-48,-212 L-56,-126 L56,-126 L48,-212Z", L.dress));
        g.appendChild(P("M24,-212 L34,-126 L56,-126 L48,-212Z", L.dressShade, { opacity: 0.45 }));
        g.appendChild(P("M-56,-126 L56,-126", "none", { stroke: L.trim || L.dressShade, "stroke-width": 4 }));
      } else if (L.outfit === "suit") {
        g.appendChild(P("M-48,-212 L-54,-166 L54,-166 L48,-212Z", L.dress));
      } else if (L.outfit === "uniform") {
        g.appendChild(P("M-48,-212 L-48,-172 L48,-172 L48,-212Z", L.pants || "#6b6548"));
      } else {
        g.appendChild(P("M-48,-212 L-58,-160 L58,-160 L48,-212Z", L.dress));
        g.appendChild(P("M-58,-160 L58,-160", "none", { stroke: L.trim, "stroke-width": 6 }));
      }
    }
    g.appendChild(P("M-50,-346 C-56,-300 -50,-250 -48,-206 L48,-206 C50,-250 56,-300 50,-346 C26,-356 -26,-356 -50,-346Z", L.dress));
    g.appendChild(P("M24,-350 C38,-300 40,-250 40,-206 L48,-206 C50,-250 56,-300 50,-346Z", L.dressShade, { opacity: 0.65 }));
    if (L.outfit === "panjabi") {
      if (L.vest) {
        // Waistcoat / Mujib-style koti over panjabi
        g.appendChild(P("M-46,-348 C-48,-300 -46,-250 -45,-204 L45,-204 C46,-250 48,-300 46,-348 C24,-354 -24,-354 -46,-348Z", L.vest));
        if (!back) g.appendChild(P("M-12,-350 L0,-310 L12,-350Z", L.dress));
      }
      if (!back) {
        // Mandarin collar + front placket & buttons
        g.appendChild(el("rect", { x: -16, y: -356, width: 32, height: 10, rx: 3, fill: L.dress, stroke: L.dressShade, "stroke-width": 1.5 }));
        if (!L.vest) {
          g.appendChild(el("rect", { x: -5, y: -346, width: 10, height: 68, rx: 2, fill: L.trim || shade(L.dress, -0.06) }));
          for (const by of [-332, -314, -296]) g.appendChild(el("circle", { cx: 0, cy: by, r: 2.5, fill: shade(L.dress, -0.35) }));
        } else {
          for (const by of [-298, -274, -250, -226]) g.appendChild(el("circle", { cx: 0, cy: by, r: 3, fill: "#d9c27a" }));
        }
      }
    } else if (L.outfit === "uniform") {
      // Shoulder epaulets
      g.appendChild(el("rect", { x: -50, y: -350, width: 22, height: 8, rx: 3, fill: L.dressShade, stroke: "#d9b54a", "stroke-width": 1.5 }));
      g.appendChild(el("rect", { x: 28, y: -350, width: 22, height: 8, rx: 3, fill: L.dressShade, stroke: "#d9b54a", "stroke-width": 1.5 }));
      if (!back) {
        // Shirt collar, chest pockets, brass badge, center button line
        g.appendChild(P("M-18,-352 L-6,-330 L0,-340 L6,-330 L18,-352Z", L.dressShade));
        g.appendChild(P("M0,-340 L0,-212", "none", { stroke: L.dressShade, "stroke-width": 3 }));
        for (const sx of [-28, 12]) {
          g.appendChild(el("rect", { x: sx, y: -312, width: 18, height: 22, rx: 2, fill: L.dressShade, opacity: 0.75 }));
          g.appendChild(P(`M${sx},-312 L${sx + 9},-304 L${sx + 18},-312`, "none", { stroke: L.dress, "stroke-width": 2 }));
        }
        g.appendChild(el("circle", { cx: 21, cy: -322, r: 5.5, fill: "#e8c55a", stroke: "#8a6814", "stroke-width": 1.5 }));
      }
      g.appendChild(el("rect", { x: -49, y: -220, width: 98, height: 14, rx: 3, fill: "#2e2018" }));
      if (!back) g.appendChild(el("rect", { x: -9, y: -222, width: 18, height: 18, rx: 3, fill: "#e8c55a" }));
    } else if (L.outfit === "suit") {
      if (!back) {
        g.appendChild(P("M-16,-352 L0,-292 L16,-352Z", "#f5f5f5"));
        g.appendChild(P("M-4,-346 L4,-346 L6,-302 L0,-292 L-6,-302Z", L.trim || "#8c1d2c"));
        g.appendChild(P("M-18,-352 L-28,-324 L-12,-314 L0,-292 L12,-314 L28,-324 L18,-352", "none", { stroke: shade(L.dress, -0.25), "stroke-width": 4 }));
        for (const by of [-272, -246]) g.appendChild(el("circle", { cx: 0, cy: by, r: 3.5, fill: "#222" }));
      }
    } else {
      if (!back) {
        if (L.outfit === "robe") g.appendChild(el("rect", { x: -9, y: -330, width: 18, height: 120, fill: L.trim }));
        g.appendChild(P("M-16,-352 L0,-318 L16,-352Z", "#f5f0e6"));
        g.appendChild(P("M-18,-352 L0,-316 L18,-352", "none", { stroke: L.trim, "stroke-width": 4 }));
        g.appendChild(P("M0,-316 L0,-210", "none", { stroke: L.trim, "stroke-width": 4 }));
        if (L.outfit === "tunic") g.appendChild(P("M-40,-344 L44,-226", "none", { stroke: "#6b4226", "stroke-width": 10, "stroke-linecap": "round" }));
      } else {
        g.appendChild(P("M-34,-350 Q0,-338 34,-350", "none", { stroke: L.trim, "stroke-width": 4 }));
        if (L.outfit === "tunic") g.appendChild(P("M40,-344 L-44,-226", "none", { stroke: "#6b4226", "stroke-width": 10, "stroke-linecap": "round" }));
      }
      g.appendChild(el("rect", { x: -49, y: -220, width: 98, height: 13, rx: 3, fill: L.outfit === "robe" ? L.trim : "#5a3a22" }));
      if (!back) g.appendChild(el("rect", { x: -8, y: -222, width: 16, height: 17, rx: 3, fill: "#e8c55a" }));
    }
  }
  return g;
}

function frontHead(L) {
  const g = el("g");
  const male = L.type === "male";
  const skinS = shade(L.skin, -0.1);
  const earL = el("ellipse", { cx: -50, cy: -430, rx: 8, ry: 12, fill: L.skin });
  const earR = el("ellipse", { cx: 50, cy: -430, rx: 8, ry: 12, fill: L.skin });
  g.appendChild(earL); g.appendChild(earR);
  g.appendChild(P(male
    ? "M-50,-454 C-52,-410 -36,-372 0,-364 C36,-372 52,-410 50,-454 C50,-500 -50,-500 -50,-454Z"
    : "M-49,-452 C-51,-410 -38,-380 0,-368 C38,-380 51,-410 49,-452 C49,-498 -49,-498 -49,-452Z", L.skin));
  const feat = el("g"); g.appendChild(feat);
  if (L.beard) {
    feat.appendChild(P("M-50,-432 C-50,-386 -30,-350 0,-344 C30,-350 50,-386 50,-432 C42,-406 26,-396 0,-400 C-26,-396 -42,-406 -50,-432Z", L.hair));
    feat.appendChild(P("M-20,-398 Q0,-410 20,-398 Q10,-392 0,-396 Q-10,-392 -20,-398Z", L.hairShade));
  } else if (L.moustache) {
    feat.appendChild(P("M-22,-396 Q-10,-405 0,-399 Q10,-405 22,-396 Q11,-391 0,-394 Q-11,-391 -22,-396Z", L.hairShade));
  }
  if (!L.beard) for (const s of [-1, 1]) feat.appendChild(el("ellipse", { cx: s * 31, cy: -404, rx: 10, ry: 5.5, fill: "#ff7b7b", opacity: male ? 0.16 : 0.32 }));
  const eyes = [], irises = [], brows = [];
  for (const s of [-1, 1]) {
    const cx = s * 21, cy = -428;
    const eg = el("g");
    const ry = male ? 11 : 13.5, rx = male ? 10 : 11.5;
    eg.appendChild(el("ellipse", { cx, cy, rx, ry, fill: "#fff" }));
    const ir = el("g");
    ir.appendChild(el("circle", { cx, cy: cy + 1, r: male ? 7 : 8.5, fill: L.eyes }));
    ir.appendChild(el("circle", { cx, cy: cy + 1, r: male ? 3.8 : 4.4, fill: "#151522" }));
    ir.appendChild(el("circle", { cx: cx - 3, cy: cy - 3, r: 2.6, fill: "#fff" }));
    eg.appendChild(ir);
    eg.appendChild(P(`M${cx - rx - 2},${cy - 1} Q${cx},${cy - ry - 8} ${cx + rx + 2},${cy - 1}`, "none", { stroke: LINE, "stroke-width": male ? 3.2 : 3.8, "stroke-linecap": "round" }));
    if (!male) eg.appendChild(P(`M${cx + s * (rx + 1)},${cy - 3} l${s * 6},-5`, "none", { stroke: LINE, "stroke-width": 3, "stroke-linecap": "round" }));
    const ew = G([eg]);
    feat.appendChild(ew);
    const br = P(`M${cx - 12},${cy - 22} Q${cx},${cy - 28} ${cx + 12},${cy - 22}`, "none", { stroke: L.hairShade, "stroke-width": male ? 5 : 3.5, "stroke-linecap": "round" });
    feat.appendChild(br);
    eyes.push({ g: eg, wrap: ew, cx, cy, s }); irises.push(ir); brows.push({ el: br, cx, cy, s });
  }
  const nose = P("M-1,-412 Q5,-404 -1,-399", "none", { stroke: skinS, "stroke-width": 2.5, "stroke-linecap": "round" });
  feat.appendChild(nose);
  const mouth = P("", "none"); feat.appendChild(mouth);
  const tongue = el("ellipse", { fill: "#d75a6a", opacity: 0 }); feat.appendChild(tongue);
  return { g, feat, eyes, irises, brows, mouth, tongue, nose, earL, earR };
}

function headwear(L, g, sx, isSide = false) {
  if (L.crown) {
    g.appendChild(G([
      P("M-30,-484 L-35,-512 L-20,-498 L-10,-520 L0,-502 L10,-520 L20,-498 L35,-512 L30,-484 Q0,-492 -30,-484Z", "#f2c94c", { stroke: "#b8860b", "stroke-width": 2 }),
      el("circle", { cx: 0, cy: -492, r: 4, fill: "#d0213d" }), el("circle", { cx: -18, cy: -490, r: 4, fill: "#2f7fd6" }), el("circle", { cx: 18, cy: -490, r: 4, fill: "#2f7fd6" }),
    ], { transform: `scale(${sx},1)` }));
  }
  if (L.cap) {
    if (L.capStyle === "guard") {
      if (isSide) {
        g.appendChild(G([
          P("M-52,-470 L-58,-504 Q0,-518 54,-498 L46,-468Z", L.cap),
          P("M-50,-474 L47,-472 L46,-462 L-50,-464Z", shade(L.cap, -0.35)),
          P("M24,-466 L76,-456 Q72,-448 40,-456 L20,-462Z", "#1b1d22"),
          el("circle", { cx: 42, cy: -486, r: 5, fill: "#e8c55a" }),
        ]));
      } else {
        g.appendChild(G([
          P("M-58,-476 L-64,-506 Q0,-522 64,-506 L58,-476Z", L.cap),
          P("M-56,-476 Q0,-486 56,-476 L54,-464 Q0,-474 -54,-464Z", shade(L.cap, -0.35)),
          P("M-50,-468 Q0,-454 50,-468 Q0,-462 -50,-468Z", "#1b1d22"),
          el("circle", { cx: 0, cy: -488, r: 7, fill: "#e8c55a", stroke: "#8a6814", "stroke-width": 1.5 }),
        ], { transform: `scale(${sx},1)` }));
      }
    } else {
      g.appendChild(G([
        el("ellipse", { cx: 10, cy: -492, rx: 64, ry: 24, fill: L.cap, transform: "rotate(-8 10 -492)" }),
        el("ellipse", { cx: 22, cy: -500, rx: 30, ry: 9, fill: shade(L.cap, 0.25), transform: "rotate(-8 22 -500)", opacity: 0.7 }),
        P("M-52,-474 Q0,-490 52,-476 L52,-466 Q0,-480 -52,-464Z", shade(L.cap, -0.25)),
      ], { transform: `scale(${sx},1)` }));
    }
  }
}

function frontHairFront(L) {
  const g = el("g");
  if (L.hairStyle === "long" || L.hairStyle === "wavy") {
    g.appendChild(P("M-55,-444 C-62,-506 62,-510 55,-444 C46,-474 22,-484 6,-466 C-8,-484 -42,-478 -55,-444Z", L.hair));
    g.appendChild(P("M-55,-452 C-64,-410 -60,-370 -66,-330 C-54,-344 -48,-398 -44,-446Z", L.hair));
    g.appendChild(P("M55,-452 C64,-410 60,-370 66,-330 C54,-344 48,-398 44,-446Z", L.hair));
    g.appendChild(P("M-30,-490 C-10,-500 20,-498 36,-486", "none", { stroke: shade(L.hair, 0.35), "stroke-width": 4, "stroke-linecap": "round", opacity: 0.8 }));
    g.appendChild(P("M6,-466 C-2,-476 -18,-480 -30,-474", "none", { stroke: L.hairShade, "stroke-width": 2.5, opacity: 0.8 }));
  } else {
    g.appendChild(P("M-54,-440 C-62,-506 62,-510 54,-440 C52,-458 44,-472 30,-470 C12,-482 -20,-480 -38,-468 C-48,-464 -52,-452 -54,-440Z", L.hair));
    g.appendChild(P("M-54,-446 L-52,-414 L-46,-418 L-46,-450Z M54,-446 L52,-414 L46,-418 L46,-450Z", L.hair));
  }
  headwear(L, g, 1);
  return g;
}

function buildFront(L) {
  const g = el("g");
  const hairBack = G([frontHairBack(L)]); g.appendChild(hairBack);
  const body = frontBody(L, false); g.appendChild(body);
  const H = frontHead(L);
  const hairFront = frontHairFront(L);
  const head = G([H.g, hairFront]); g.appendChild(head);
  const male = L.type === "male";
  const sx = male ? 50 : 46, sy = male ? -336 : -334;
  const armL = buildArm(L, -1), armR = buildArm(L, 1);
  g.appendChild(armL.root); g.appendChild(armR.root);
  const flute = el("line", { stroke: "#8a5a2b", "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }); g.appendChild(flute);
  return { kind: "front", g, hairBack, head, H, hairFront, body, arms: [armL, armR], shoulders: [[-sx, sy], [sx, sy]], flute, legs: body._legs, skirt: body._skirt };
}

// =========================================================== BACK VIEW ==
function buildBack(L) {
  const g = el("g");
  const male = L.type === "male";
  const sx = male ? 50 : 46, sy = male ? -336 : -334;
  const armL = buildArm(L, -1), armR = buildArm(L, 1);
  const body = frontBody(L, true); g.appendChild(body);
  const head = el("g");
  for (const s of [-1, 1]) head.appendChild(el("ellipse", { cx: s * 50, cy: -430, rx: 8, ry: 12, fill: L.skin }));
  head.appendChild(P("M-49,-452 C-51,-410 -38,-380 0,-372 C38,-380 51,-410 49,-452 C49,-498 -49,-498 -49,-452Z", L.skin));
  if (L.hairStyle === "long" || L.hairStyle === "wavy") {
    head.appendChild(frontHairBack(L));
    head.appendChild(P("M-56,-450 C-64,-524 64,-524 56,-450 C60,-420 58,-400 52,-380 L-52,-380 C-58,-400 -60,-420 -56,-450Z", L.hair));
    head.appendChild(P("M0,-512 C-6,-470 -4,-420 -8,-300 M-20,-505 C-30,-460 -30,-420 -40,-300 M20,-505 C30,-460 30,-420 40,-300", "none", { stroke: L.hairShade, "stroke-width": 3, opacity: 0.6 }));
  } else {
    head.appendChild(P("M-54,-440 C-62,-512 62,-512 54,-440 C54,-420 48,-400 40,-392 C20,-386 -20,-386 -40,-392 C-48,-400 -54,-420 -54,-440Z", L.hair));
    if (L.beard) head.appendChild(P("M-50,-420 C-48,-396 -40,-380 -30,-372 L-40,-372 C-50,-390 -52,-404 -50,-420Z M50,-420 C48,-396 40,-380 30,-372 L40,-372 C50,-390 52,-404 50,-420Z", L.hair));
  }
  headwear(L, head, 1);
  g.appendChild(armL.root); g.appendChild(armR.root);
  g.appendChild(head);
  const flute = el("line", { opacity: 0 });
  return { kind: "back", g, head, hairBack: G(), body, arms: [armL, armR], shoulders: [[-sx, sy], [sx, sy]], flute, legs: body._legs, skirt: body._skirt };
}

// =========================================================== SIDE VIEW ==
// Profile facing +x.  Landmarks: skull centre (0,-440), crown (0,-492),
// forehead (45,-455), nose tip (59,-413), lips (50,-392), chin (40,-367),
// ear (-4,-426), neck pivot (4,-372).
function sideLeg(L, dark) {
  const pants = shade(L.pants || "#5a5a40", -dark);
  const bootBase = (L.outfit === "uniform" || L.outfit === "suit") ? "#222024" : L.outfit === "panjabi" ? "#4a3322" : BOOT;
  const boot = shade(bootBase, -dark);
  // foot pivots at the ankle (0,70 in shin space) so it can stay flat on the ground
  const foot = G([
    P("M-11,-14 L-11,13 Q-11,16 -6,16 L27,16 Q33,15 32,9 Q30,2 18,0 L10,-14Z", boot),
    L.outfit === "tunic" ? el("rect", { x: -12, y: -16, width: 23, height: 7, rx: 2, fill: shade("#7a5034", -dark) }) : null,
  ]);
  const footWrap = G([foot], { transform: "translate(0,70)" });
  const shin = G([el("path", { d: "M-9,-4 L-8,62 L9,62 L10,-4 Q0,-8 -9,-4Z", fill: pants }), footWrap]);
  const thigh = G([el("path", { d: "M-12,-8 Q-13,40 -9,90 L10,90 Q14,40 13,-8 Q0,-14 -12,-8Z", fill: pants }), G([shin], { transform: "translate(0,88)" })]);
  return { root: G([thigh], { transform: "translate(0,-172)" }), thigh, shin, foot };
}

function sideHead(L) {
  const g = el("g");
  const male = L.type === "male";
  const skinS = shade(L.skin, -0.12), lip = male ? shade(L.skin, -0.25) : "#c4505f";
  // hair that hangs behind the head / shoulders
  if (L.hairStyle === "long") g.appendChild(P("M8,-494 C-40,-500 -66,-470 -64,-430 C-62,-390 -58,-330 -50,-276 C-40,-266 -24,-268 -16,-280 C-22,-330 -20,-380 -8,-410Z", L.hair));
  if (L.hairStyle === "wavy") g.appendChild(P("M8,-494 C-44,-502 -74,-470 -72,-430 C-86,-400 -66,-370 -80,-340 C-90,-310 -70,-290 -72,-272 C-56,-258 -36,-262 -22,-276 C-14,-300 -24,-330 -14,-360 C-6,-390 -12,-404 -4,-414Z", L.hair));
  // face profile (nose, lips and chin are part of the outline)
  const face = male
    ? "M0,-493 C30,-493 46,-477 47,-456 C48,-447 49,-441 48,-436 C51,-430 57,-421 61,-414 C62,-410 57,-406 51,-405 C53,-402 53,-399 51,-397 C49,-395 49,-393 51,-391 C53,-388 51,-384 48,-382 C49,-377 48,-370 40,-365 C28,-360 12,-366 2,-376 C-4,-382 -9,-392 -11,-401 C-30,-404 -50,-420 -52,-446 C-54,-474 -30,-493 0,-493Z"
    : "M0,-492 C29,-492 44,-476 45,-456 C46,-447 47,-441 46,-436 C49,-430 54,-422 58,-415 C59,-411 55,-408 50,-407 C52,-404 52,-400 50,-398 C48,-396 48,-394 50,-392 C52,-389 50,-385 47,-383 C48,-378 46,-372 39,-368 C28,-364 12,-369 3,-378 C-3,-384 -8,-393 -10,-402 C-30,-405 -50,-420 -52,-446 C-54,-474 -30,-492 0,-492Z";
  g.appendChild(P(face, L.skin));
  g.appendChild(P("M44,-413 Q50,-409 50,-407", "none", { stroke: skinS, "stroke-width": 2, "stroke-linecap": "round" }));   // nostril
  if (!L.beard) g.appendChild(el("ellipse", { cx: 26, cy: -408, rx: 10, ry: 6, fill: "#ff7b7b", opacity: male ? 0.14 : 0.3 }));
  if (!male) g.appendChild(P("M50,-398 C48,-396 48,-394 50,-392 C52,-389 50,-385 47,-383 C46,-386 45,-389 46,-391 C45,-394 46,-397 50,-398Z", lip));
  if (L.beard) {
    g.appendChild(P("M-11,-412 C-12,-392 -2,-372 14,-362 C26,-354 44,-352 54,-362 C58,-368 56,-376 52,-382 C48,-383 46,-384 44,-386 C38,-386 34,-390 30,-396 C22,-404 8,-410 -11,-412Z", L.hair));
    g.appendChild(P("M33,-398 C40,-404 50,-404 54,-399 C52,-394 46,-394 42,-395 C38,-395 35,-396 33,-398Z", L.hairShade));
  } else if (L.moustache) {
    g.appendChild(P("M32,-398 C40,-404 51,-404 55,-398 C52,-393 46,-393 41,-394 C37,-394 34,-396 32,-398Z", L.hairShade));
  }
  // eye
  const cx = 31, cy = -431, rx = male ? 7 : 8, ry = male ? 9 : 11.5;
  const eg = el("g");
  eg.appendChild(P(`M${cx - rx},${cy} Q${cx - 1},${cy - ry * 1.15} ${cx + rx},${cy - 3} Q${cx + rx - 1},${cy + ry * 0.55} ${cx},${cy + ry * 0.62} Q${cx - rx + 2},${cy + ry * 0.4} ${cx - rx},${cy}Z`, "#fff"));
  const ir = G([el("circle", { cx: cx + 3, cy: cy - 1, r: male ? 5 : 6, fill: L.eyes }), el("circle", { cx: cx + 4, cy: cy - 1, r: male ? 2.6 : 3, fill: "#151522" }), el("circle", { cx: cx + 1.8, cy: cy - 3.5, r: 1.8, fill: "#fff" })]);
  eg.appendChild(ir);
  eg.appendChild(P(`M${cx - rx - 1},${cy - 1} Q${cx - 1},${cy - ry * 1.3} ${cx + rx + 1},${cy - 4}`, "none", { stroke: LINE, "stroke-width": male ? 2.8 : 3.4, "stroke-linecap": "round" }));
  if (!male) eg.appendChild(P(`M${cx - rx},${cy - 2} l-6,-4 M${cx - rx + 2},${cy - 5} l-4,-6`, "none", { stroke: LINE, "stroke-width": 2.4, "stroke-linecap": "round" }));
  const ew = G([eg]); g.appendChild(ew);
  const br = P(`M${cx - 9},${cy - 17} Q${cx + 2},${cy - 23} ${cx + 12},${cy - 18}`, "none", { stroke: L.hairShade, "stroke-width": male ? 4.5 : 3.2, "stroke-linecap": "round" });
  g.appendChild(br);
  const mouth = P("", "none"); g.appendChild(mouth);
  const tongue = el("ellipse", { fill: "#d75a6a", opacity: 0 }); g.appendChild(tongue);
  // hair on top / front + ear
  const ear = G([el("ellipse", { cx: -4, cy: -426, rx: 8, ry: 12, fill: L.skin }), P("M-6,-433 Q0,-428 -5,-420", "none", { stroke: skinS, "stroke-width": 2, "stroke-linecap": "round" })]);
  if (L.hairStyle === "long" || L.hairStyle === "wavy") {
    g.appendChild(P("M42,-466 C34,-500 -26,-512 -50,-470 C-62,-444 -56,-410 -44,-384 L-24,-380 C-20,-404 -16,-424 -6,-446 C8,-462 26,-460 42,-466Z", L.hair));
    g.appendChild(P("M42,-466 C30,-464 22,-458 18,-448 C26,-452 34,-454 44,-456Z", L.hair));
    g.appendChild(P("M-36,-480 C-14,-498 16,-496 32,-484", "none", { stroke: shade(L.hair, 0.35), "stroke-width": 4, "stroke-linecap": "round", opacity: 0.8 }));
    g.appendChild(P("M-30,-452 C-34,-420 -30,-400 -28,-384", "none", { stroke: L.hairShade, "stroke-width": 2.5, opacity: 0.6 }));
  } else {
    g.appendChild(P("M44,-462 C40,-500 -30,-512 -52,-460 C-58,-432 -50,-408 -34,-398 L-16,-402 C-15,-416 -14,-428 -11,-440 L5,-442 L6,-426 L11,-428 L13,-449 C26,-456 34,-458 44,-462Z", L.hair));
    g.appendChild(ear);
  }
  headwear(L, g, 0.82, true);
  return { g, eyes: [{ g: eg, wrap: ew, cx, cy, s: 1 }], irises: [ir], brows: [{ el: br, cx, cy, s: 1 }], mouth, tongue };
}

function buildSide(L) {
  const g = el("g");
  const male = L.type === "male";
  const shoulder = [0, male ? -338 : -334];
  const armFar = buildArm(L, -1, 0.2), armNear = buildArm(L, -1);
  const out = { kind: "side", g, arms: [armFar, armNear], shoulders: [shoulder, shoulder] };
  let legFar = null, legNear = null, feet = null;
  if (L.outfit !== "gown" && L.outfit !== "robe") { legFar = sideLeg(L, 0.22); g.appendChild(legFar.root); }
  g.appendChild(armFar.root);
  const hairSwing = G(); g.appendChild(hairSwing);
  // neck (short, thick, slightly forward)
  g.appendChild(P("M-13,-396 C-12,-372 -12,-352 -14,-334 L20,-334 C20,-350 21,-366 24,-378Z", L.skin));
  g.appendChild(P("M-13,-396 C-12,-380 -12,-370 -12,-362 C-4,-366 4,-372 10,-380Z", shade(L.skin, -0.12), { opacity: 0.6 }));
  if (L.outfit === "gown") {
    const panel = L.panel || shade(L.trim, 0.55);
    const skirt = G([
      P("M-20,-254 C-50,-170 -96,-80 -112,-6 Q-56,6 0,1 Q46,6 84,-6 C68,-80 42,-170 24,-254Z", L.dress),
      P("M4,-252 C18,-170 34,-80 40,0 Q64,0 84,-6 C68,-80 42,-170 24,-254Z", panel),
      P("M-10,-240 C-36,-160 -64,-80 -78,-3 L-60,-1 C-46,-80 -24,-160 -4,-240Z", L.dressShade, { opacity: 0.55 }),
      P("M-112,-6 Q-56,6 0,1 Q46,6 84,-6", "none", { stroke: L.trim, "stroke-width": 5 }),
    ]);
    g.appendChild(skirt); out.skirt = skirt;
    const shoe = (c) => P("M-10,-11 Q-14,-2 -8,0 L20,0 Q27,-2 24,-8 Q20,-12 10,-12Z", c);
    feet = [shoe(shade(L.dress, -0.45)), shoe(shade(L.dress, -0.3))];
    feet.forEach((f) => g.appendChild(f));
    g.appendChild(P("M-16,-346 C-4,-354 14,-352 24,-342 L28,-326 L-18,-326Z", L.skin));
    g.appendChild(P("M-22,-334 C-26,-300 -22,-272 -20,-252 L24,-252 C28,-274 36,-304 28,-334 C16,-326 -8,-326 -22,-334Z", L.dress));
    g.appendChild(P("M18,-332 C30,-310 28,-280 22,-256 L24,-252 C28,-274 36,-304 28,-334Z", L.dressShade, { opacity: 0.5 }));
    g.appendChild(P("M-22,-334 C-8,-326 16,-326 28,-334", "none", { stroke: L.trim, "stroke-width": 3 }));
    g.appendChild(el("rect", { x: -21, y: -262, width: 46, height: 9, rx: 3, fill: L.trim }));
    g.appendChild(P("M10,-352 Q24,-336 28,-348", "none", { stroke: "#f6e7b0", "stroke-width": 3 }));
  } else {
    if (L.outfit === "robe") {
      const shoe = (c) => P("M-10,-12 Q-12,0 -6,1 L26,1 Q32,-2 28,-8 Q22,-13 10,-13Z", c);
      feet = [shoe("#2e1d12"), shoe("#3b2618")];
      feet.forEach((f) => g.appendChild(f));
      const skirt = G([
        P("M-28,-220 C-38,-140 -54,-60 -58,0 L60,0 C54,-60 40,-140 30,-220Z", L.dress),
        P("M16,-220 C22,-140 34,-60 38,0 L60,0 C54,-60 40,-140 30,-220Z", L.dressShade, { opacity: 0.5 }),
        P("M-58,0 L60,0", "none", { stroke: L.trim, "stroke-width": 8 }),
      ]);
      g.appendChild(skirt); out.skirt = skirt;
    } else {
      legNear = sideLeg(L, 0); g.appendChild(legNear.root);
      if (L.outfit === "panjabi") {
        g.appendChild(P("M-28,-214 L-32,-126 Q2,-120 36,-126 L30,-214Z", L.dress));
        g.appendChild(P("M-32,-126 Q2,-120 36,-126", "none", { stroke: L.trim || L.dressShade, "stroke-width": 4 }));
      } else if (L.outfit === "suit") {
        g.appendChild(P("M-28,-214 L-30,-166 Q2,-162 34,-166 L30,-214Z", L.dress));
      } else if (L.outfit === "uniform") {
        g.appendChild(P("M-28,-214 L-28,-172 L30,-172 L30,-214Z", L.pants || "#6b6548"));
      } else {
        g.appendChild(P("M-28,-214 L-34,-160 Q2,-154 38,-160 L30,-214Z", L.dress));
        g.appendChild(P("M-34,-160 Q2,-154 38,-160", "none", { stroke: L.trim, "stroke-width": 6 }));
      }
    }
    // torso with rounded shoulder, chest forward, straight back
    g.appendChild(P("M-4,-356 C-22,-354 -30,-340 -30,-316 C-30,-284 -28,-246 -28,-210 L30,-210 C30,-240 34,-280 32,-318 C31,-342 18,-356 -4,-356Z", L.dress));
    g.appendChild(P("M-4,-356 C-22,-354 -30,-340 -30,-316 C-30,-284 -28,-246 -28,-210 L-14,-210 C-14,-250 -16,-300 -12,-340Z", L.dressShade, { opacity: 0.55 }));
    if (L.outfit === "panjabi") {
      if (L.vest) g.appendChild(P("M-4,-354 C-20,-352 -28,-338 -28,-316 L-27,-208 L29,-208 C29,-240 33,-280 31,-318 C30,-340 16,-354 -4,-354Z", L.vest));
      g.appendChild(el("rect", { x: -8, y: -358, width: 28, height: 10, rx: 3, fill: L.dress, stroke: L.dressShade, "stroke-width": 1.5 }));
    } else if (L.outfit === "uniform") {
      g.appendChild(el("rect", { x: -12, y: -355, width: 24, height: 8, rx: 3, fill: L.dressShade, stroke: "#d9b54a", "stroke-width": 1.5 }));
      g.appendChild(el("rect", { x: 10, y: -312, width: 16, height: 22, rx: 2, fill: L.dressShade, opacity: 0.75 }));
      g.appendChild(el("circle", { cx: 18, cy: -322, r: 5, fill: "#e8c55a", stroke: "#8a6814", "stroke-width": 1.5 }));
      g.appendChild(el("rect", { x: -29, y: -222, width: 60, height: 14, rx: 3, fill: "#2e2018" }));
      g.appendChild(el("rect", { x: 20, y: -224, width: 12, height: 18, rx: 3, fill: "#e8c55a" }));
    } else if (L.outfit === "suit") {
      g.appendChild(P("M14,-354 L28,-316 L32,-338 C29,-348 22,-353 14,-354Z", "#f5f5f5"));
      g.appendChild(P("M22,-342 L28,-340 L30,-312 L24,-314Z", L.trim || "#8c1d2c"));
    } else {
      g.appendChild(P("M14,-354 L26,-326 L31,-340 C28,-348 22,-353 14,-354Z", "#f5f0e6"));
      if (L.outfit === "robe") g.appendChild(P("M22,-344 L32,-330 L32,-214 L22,-214Z", L.trim));
      if (L.outfit === "tunic") g.appendChild(P("M-22,-346 L28,-228", "none", { stroke: "#6b4226", "stroke-width": 9, "stroke-linecap": "round" }));
      g.appendChild(el("rect", { x: -29, y: -222, width: 60, height: 13, rx: 3, fill: L.outfit === "robe" ? L.trim : "#5a3a22" }));
      g.appendChild(el("rect", { x: 20, y: -224, width: 12, height: 17, rx: 3, fill: "#e8c55a" }));
    }
  }
  const H = sideHead(L);
  const head = G([H.g]); g.appendChild(head);
  g.appendChild(armNear.root);
  const flute = el("line", { stroke: "#8a5a2b", "stroke-width": 8, "stroke-linecap": "round", opacity: 0 }); g.appendChild(flute);
  Object.assign(out, { head, H, hairBack: hairSwing, legNear, legFar, feet, flute });
  return out;
}

// ============================================================ CHARACTER ==
function buildCharacter(id, look) {
  const L = { ...look };
  const root = el("g", { "data-char": id });
  const shadow = el("ellipse", { cx: 0, cy: 2, rx: 95, ry: 14, fill: "#000", opacity: 0.18 });
  root.appendChild(shadow);
  const flip = el("g"); root.appendChild(flip);
  const body = el("g"); flip.appendChild(body);
  const views = { front: buildFront(L), side: buildSide(L), back: buildBack(L) };
  for (const v of Object.values(views)) { v.g.setAttribute("display", "none"); body.appendChild(v.g); }
  return { id, L, root, flip, body, views, shadow };
}

// two-bone IK -> [upperDeg, foreDeg]
function ik(sx, sy, tx, ty, a, b, bend) {
  const dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  d = Math.max(Math.abs(a - b) + 1, Math.min(a + b - 0.5, d));
  const base = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const phi = base + bend * alpha;
  const ex = sx + a * Math.cos(phi), ey = sy + a * Math.sin(phi);
  const psi = Math.atan2(ty - ey, tx - ex);
  const deg = 180 / Math.PI;
  return [(phi * deg) - 90, (psi - phi) * deg];
}

function mouthPath(open, emotion) {
  const y = -389;
  if (open < 0.08) {
    switch (emotion) {
      case "happy": return { d: `M-13,${y - 3} Q0,${y + 9} 13,${y - 3}`, fill: "none" };
      case "angry": return { d: `M-10,${y + 3} Q0,${y - 3} 10,${y + 3}`, fill: "none" };
      case "sad":   return { d: `M-9,${y + 4} Q0,${y - 2} 9,${y + 4}`, fill: "none" };
      case "scared": case "surprised": return { d: `M-5,${y} Q0,${y - 5} 5,${y} Q0,${y + 6} -5,${y}Z`, fill: MOUTH_COLOR };
      default: return { d: `M-9,${y} Q0,${y + 4} 9,${y}`, fill: "none" };
    }
  }
  const w = 8 + 5 * open, h = 3 + 14 * open;
  const top = emotion === "happy" ? 2 : emotion === "angry" ? -2 : 0;
  return { d: `M${-w},${y} Q0,${y - 3 + top} ${w},${y} Q${w * 0.6},${y + h} 0,${y + h} Q${-w * 0.6},${y + h} ${-w},${y}Z`, fill: MOUTH_COLOR, tongue: { cx: 0, cy: y + h * 0.7, rx: w * 0.5, ry: h * 0.28 } };
}

function mouthPathSide(open, emotion) {
  // lips sit at x≈46-51, parting line at y≈-392 (see sideHead landmarks)
  if (open < 0.08) {
    switch (emotion) {
      case "happy": return { d: "M50,-393 Q46,-389 41,-393", fill: "none" };
      case "angry": case "sad": return { d: "M50,-392 Q46,-393 42,-389", fill: "none" };
      case "scared": case "surprised": return { d: "M51,-395 Q46,-396 44,-392 Q46,-387 51,-388Z", fill: MOUTH_COLOR };
      default: return { d: "M50,-392 Q46,-391 42,-391", fill: "none" };
    }
  }
  const h = 2 + 9 * open;
  return { d: `M51,-395 Q45,-396 41,-392 Q44,${-389 + h} 50,${-388 + h * 0.8}Z`, fill: MOUTH_COLOR, tongue: { cx: 47, cy: -390 + h * 0.55, rx: 3.5, ry: h * 0.22 } };
}

window.Characters = { buildCharacter, ik, mouthPath, mouthPathSide, el, P, G, shade };

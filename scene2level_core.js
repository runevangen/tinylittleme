// Scene (tolket fra bilder) → spillbart brett. Ren funksjon uten fs/process (R152): brukes av tools/scene2level.mjs (kommandolinje) og av spillet («Lag brett fra bilder»).
// sceneToLevel(scene, { applyEasyPatch?, levelEasy?, debug? } (de to første bare for required.easyPatch, se tools/scene_patch.mjs)) → { level, solvable, helpers, boxes, hazards, holds, decor, movables }. Kaster Error hvis målet mangler flate.
// Steg: 1. cm → spillenheter (1 enhet = 5 cm). 2. Overflatekart, kanter der hopp + rekk ut rekker. 3. Beste rute start → mål, hjelpeobjekter (bro/trinn) der en kant er for stor.
import { CRUMB } from './collect.js';
import { ROUND_KINDS } from './toys_live.js';

export function sceneToLevel(sceneIn, opts = {}) {
const scene = JSON.parse(JSON.stringify(sceneIn));
// R138: påkrevd bygg. `required: { site, ease: { <id>: [boks i cm] }, easeHints? }`: tingene i `objects` har den VANSKELIGE (påkrevde) plasseringen, `ease` er den gamle lette plasseringen.
// Rutegrafen og ruta regnes på den lette plasseringen (ellers legger verktøyet inn en hjelpebro); brettet skrives med den vanskelige, og `required` får den lette tilbake til valget buildrequired = av (buildreq_logic.js).
const reqCfg = scene.required || null, hardBox = {}, hardGoalCm = reqCfg?.easeGoal ? { ...scene.goal } : null;   // R140: easeGoal
// R139: `required.easyPatch` (se tools/scene_patch.mjs): det lette brettet lages først (ruta, grafen og rapporten kommer derfra), det vanskelige skrives med `required.easy` = forskjellen
let easyLevel = null;
if (reqCfg && reqCfg.easyPatch) {
  if (!opts.applyEasyPatch) throw new Error('required.easyPatch trenger opts.applyEasyPatch');
  easyLevel = sceneToLevel(opts.applyEasyPatch(scene, reqCfg.easyPatch), { ...opts, noEn: true }).level; scene.validate = false;   // det vanskelige brettet har ingen vei uten bygg: ingen hjelpebroer fra verktøyet
}
if (reqCfg) for (const [id, eb] of Object.entries(reqCfg.ease || {})) { const o = scene.objects.find((q) => q.id === id); if (!o) throw new Error(`required.ease: fant ikke ${id}`); hardBox[id] = o.box; o.box = eb; }
// R140: `required.easeGoal: [x, y, z]` (cm) = målet slik det sto før (Nivå 6: kjøleskapet er flyttet); ruta regnes på det, og brettet skrives med målet fra `goal`
if (hardGoalCm) Object.assign(scene.goal, { x: reqCfg.easeGoal[0], y: reqCfg.easeGoal[1], z: reqCfg.easeGoal[2] });

const U = 5;                                    // cm per enhet
const R = scene.room;
const cx = R.width / 2, cz = R.depth / 2;
const ux = (x) => +((x - cx) / U).toFixed(3), uz = (z) => +((z - cz) / U).toFixed(3), uy = (y) => +(y / U).toFixed(3);
const hex = (s) => parseInt(String(s).replace('#', ''), 16);
const round = (n) => +n.toFixed(3);

// budsjett (matcher «Spenning» med litt margin)
const GAP_MAX = 5.5, RISE_MAX = 4.5, RISE_GAP_K = 0.4, DROP_GAP_MAX = 6.5;
const STEP = 3.2, STEP_W = 3, MIN_NODE = 0.8;

// ---- 1. objekter → bokser ------------------------------------------------
const H = R.height / U;
const x0 = ux(0), x1 = ux(R.width), z0 = uz(0), z1 = uz(R.depth);
const mk = (type, a, b, extra = {}) => ({ type, min: [round(a[0]), round(a[1]), round(a[2])], max: [round(b[0]), round(b[1]), round(b[2])], ...extra });

const boxes = [];
boxes.push(mk('floor', [x0, -2, z0], [x1, 0, z1], { id: 'gulv', color: hex(R.floor.color), slick: !!R.floor.slick, material: R.floor.material }));
const wallExtra = { color: hex(R.walls.color), material: R.walls.material };
boxes.push(mk('wall', [x0 - 1, 0, z0], [x0, H, z1], { id: 'vegg_v', ...wallExtra }));
boxes.push(mk('wall', [x1, 0, z0], [x1 + 1, H, z1], { id: 'vegg_o', ...wallExtra }));
boxes.push(mk('wall', [x0, 0, z0 - 1], [x1, H, z0], { id: 'vegg_n', ...wallExtra }));
boxes.push(mk('wall', [x0, 0, z1], [x1, H, z1 + 1], { id: 'vegg_s', ...wallExtra }));

const drawerOf = (o) => (o.drawer ? { drawer: { open: o.drawer.open !== false, ...(o.drawer.front ? { front: hex(o.drawer.front) } : {}), ...(o.drawer.handle ? { handle: hex(o.drawer.handle) } : {}), ...(o.drawer.style ? { style: o.drawer.style } : {}) } } : {});   // R55: skuffer (drawers.js)
const decor = [], holds = [], movables = [], hints = [];
for (const o of scene.objects) {
  const [a, b, c, d, e, f] = o.box;
  const lo = [ux(a), uy(c), uz(e)], hi = [ux(b), uy(d), uz(f)];
  if (o.hold) holds.push({ id: o.id, kind: o.kind, min: lo, max: hi });
  if (o.help) hints.push({ id: o.id, text: o.help, pos: [round((lo[0] + hi[0]) / 2), round(hi[1] + 0.9), round((lo[2] + hi[2]) / 2)] });   // liten lapp over tingen
  if (o.movable) {                                         // løse ting: egne legemer i spillet, ikke faste flater
    movables.push({ id: o.id, kind: o.kind, material: o.material, color: hex(o.color), min: lo, max: hi, weight: o.movable, breakable: !!o.breakable, ...(o.soft ? { soft: true } : {}), ...(ROUND_KINDS.includes(o.kind) ? { round: true } : {}), ...(o.pole ? { pole: o.pole } : {}), ...(o.tool ? { tool: o.tool } : {}) });
    continue;
  }
  if (o.decor) {
    decor.push({ shape: 'box', id: o.id, kind: o.kind, ...drawerOf(o), pos: lo.map((v, i) => round((v + hi[i]) / 2)), size: lo.map((v, i) => round(Math.max(0.05, hi[i] - v))), color: hex(o.color), material: o.material });
    continue;
  }
  boxes.push(mk(o.material, lo, hi, { id: o.id, kind: o.kind, ...drawerOf(o), ...(o.group ? { group: o.group } : {}), ...(o.face ? { face: o.face } : {}), color: hex(o.color), material: o.material, cp: !!o.cp, soft: !!o.soft, ...(o.slick ? { slick: true } : {}), ...(o.compress ? { compress: true } : {}), ...(o.shortcut ? { shortcut: true } : {}), ...(o.alt ? { alt: true } : {}), ...(o.grip ? { grip: true } : {}), ...(o.onto ? { onto: o.onto } : {}), ...(o.grip_drain !== undefined ? { gripDrain: o.grip_drain } : {}) }));
}
const hazards = (scene.hazards || []).map((h) => {
  const [a, b, c, d, e, f] = h.box;
  return { id: h.id, type: h.type, message: h.message, min: [ux(a), uy(c), uz(e)], max: [ux(b), uy(d), uz(f)] };
});
const windows = (scene.windows || []).map((w) => {
  const east = w.wall === 'E', west = w.wall === 'W', north = w.wall === 'N';
  const pos = east ? [x1 - 0.05, uy(w.y), uz(w.z)] : west ? [x0 + 0.05, uy(w.y), uz(w.z)] : north ? [ux(w.z), uy(w.y), z0 + 0.05] : [ux(w.z), uy(w.y), z1 - 0.05];
  return { wall: w.wall, pos, size: [round(w.w / U), round(w.h / U)] };
});
const sun = windows[0] ? (windows[0].wall === 'E' ? [30, 60, -8] : windows[0].wall === 'W' ? [-30, 60, -8] : windows[0].wall === 'N' ? [8, 60, -30] : [8, 60, 30]) : [28, 60, -24];

let goal = [ux(scene.goal.x), uy(scene.goal.y), uz(scene.goal.z)];
const start = [ux(scene.start.x), 0, uz(scene.start.z)];

// ---- 2. overflatekart -----------------------------------------------------
const hazRaw = (scene.hazards || []).map((h) => ({ x0: ux(h.box[0]), x1: ux(h.box[1]), y0: uy(h.box[2]), y1: uy(h.box[3]), z0: uz(h.box[4]), z1: uz(h.box[5]) }));
const nodes = [];
const fromBox = (b) => ({ id: b.id, x0: b.min[0], x1: b.max[0], z0: b.min[2], z1: b.max[2], top: b.max[1] });
nodes.push({ id: 'gulv', x0, x1, z0, z1, top: 0 });
for (const b of boxes) {
  if (b.type === 'floor' || b.type === 'wall') continue;
  if (b.alt) continue;                                       // R42: trinn i den harde veien (uten klatring) er ikke en del av den vanlige ruta
  if (b.shortcut) continue;                                  // R29: trinn i en verktøy-genvei er ikke en del av den vanlige ruta (de krever verktøyet)
  if (b.max[1] < 0.6) continue;                              // matter o.l. regnes som gulv
  if (b.max[0] - b.min[0] < MIN_NODE || b.max[2] - b.min[2] < MIN_NODE) continue;
  // en topp som er dekket av noe annet (skapet under benkeplata) kan du ikke stå på: ikke en flate i rutekartet
  const area = (b.max[0] - b.min[0]) * (b.max[2] - b.min[2]);
  // … men stikker en stripe frem (trinnet i en skuffetrapp), er stripa flaten
  const ovl = (c) => Math.max(0, Math.min(b.max[0], c.max[0]) - Math.max(b.min[0], c.min[0])) * Math.max(0, Math.min(b.max[2], c.max[2]) - Math.max(b.min[2], c.min[2]));
  const cover = boxes.filter((c) => c !== b && !c.shortcut && c.type !== 'floor' && c.type !== 'wall' && c.min[1] < b.max[1] + 1 && c.max[1] > b.max[1] + 0.01 && ovl(c) >= 0.6 * area).sort((p, q) => ovl(q) - ovl(p))[0];
  if (cover) {
    const strips = [];
    if (cover.min[0] <= b.min[0] + 0.01 && cover.max[0] >= b.max[0] - 0.01) { strips.push({ x0: b.min[0], x1: b.max[0], z0: b.min[2], z1: cover.min[2] }, { x0: b.min[0], x1: b.max[0], z0: cover.max[2], z1: b.max[2] }); }
    if (cover.min[2] <= b.min[2] + 0.01 && cover.max[2] >= b.max[2] - 0.01) { strips.push({ x0: b.min[0], x1: cover.min[0], z0: b.min[2], z1: b.max[2] }, { x0: cover.max[0], x1: b.max[0], z0: b.min[2], z1: b.max[2] }); }
    const st = strips.filter((q) => q.x1 - q.x0 >= MIN_NODE && q.z1 - q.z0 >= MIN_NODE).sort((p, q) => (q.x1 - q.x0) * (q.z1 - q.z0) - (p.x1 - p.x0) * (p.z1 - p.z0))[0];
    if (st) nodes.push({ id: b.id, ...st, top: b.max[1] });
    continue;
  }
  const hot = hazRaw.some((h) => h.y0 < b.max[1] + 1 && h.y1 > b.max[1] && Math.max(0, Math.min(b.max[0], h.x1) - Math.max(b.min[0], h.x0)) * Math.max(0, Math.min(b.max[2], h.z1) - Math.max(b.min[2], h.z0)) >= 0.4 * area);
  if (hot) continue;                                          // toppen ligger i en fare (kokeplate): ikke en trygg flate
  nodes.push(fromBox(b));
}
for (const q of scene.gates?.doors || []) if (q.kind === 'bridge') nodes.push({ id: q.id, x0: ux(q.box[0]), x1: ux(q.box[1]), z0: uz(q.box[4]), z1: uz(q.box[5]), top: uy(q.box[3]) });   // R60: en vindebro er en flate i rutekartet (spillet legger den ut når gåten er løst)
const gapOf = (A, B) => {
  const dx = Math.max(0, Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1));
  const dz = Math.max(0, Math.max(A.z0, B.z0) - Math.min(A.z1, B.z1));
  return Math.hypot(dx, dz);
};
// klatrekanter: en grep-flate med `onto` lar deg gå fra noe ved foten av flaten til toppen av `onto` (hvis kreftene rekker: stamina 10, 1,6 enheter/s opp)
const climbs = scene.objects.filter((o) => o.grip && o.onto).map((o) => {
  const [a, b, c, d, e, f] = o.box, base = uy(c), top = uy(d);
  const secs = (top - base) / 1.6, drain = secs * Math.max(0.1, 1.5 + (o.grip_drain || 0));
  return { gripId: o.id, onto: o.onto, base, ok: drain <= 8.5, fp: { x0: ux(a), x1: ux(b), z0: uz(e), z1: uz(f) } };
});
const climbVia = (A, B) => climbs.find((k) => k.ok && B.id === k.onto && Math.abs(A.top - k.base) < 0.3 && gapOf(A, k.fp) <= 1.6);
const climbOK = (A, B) => climbs.some((k) => k.ok && B.id === k.onto && Math.abs(A.top - k.base) < 0.3 && gapOf(A, k.fp) <= 1.6);
const edgeOK = (A, B) => {
  if (climbOK(A, B)) return true;
  const g = gapOf(A, B), rise = B.top - A.top;
  if (rise > 0.25) return g <= GAP_MAX && rise <= RISE_MAX - RISE_GAP_K * g;
  return g <= DROP_GAP_MAX;
};
function reachable() {
  const seen = new Set([0]), q = [0];
  while (q.length) {
    const a = q.shift();
    for (let b = 0; b < nodes.length; b++) if (!seen.has(b) && edgeOK(nodes[a], nodes[b])) { seen.add(b); q.push(b); }
  }
  return seen;
}
const goalIdx = () => nodes.findIndex((n) => n.id !== 'gulv' && goal[0] >= n.x0 - 0.01 && goal[0] <= n.x1 + 0.01 && goal[2] >= n.z0 - 0.01 && goal[2] <= n.z1 + 0.01 && Math.abs(n.top - goal[1]) < 0.05);
let autoGoalUsed = null;
if (opts.autoGoal && (goalIdx() < 0 || opts.autoGoal === 'force')) {   // leditor: tolkningen ga ikke et mål spillet kan bruke → velg selv den høyeste flata som kan nås (ellers den høyeste flata), målet midt på
  const reach = reachable(); let best = -1;
  // R165: målet skal ligge på et møbel som gir mening, ikke på en dør, liste, vinduskarm, speil eller noe som henger høyt på veggen.
  const BAD_KINDS = ['door', 'taklist', 'fotlist', 'listverk', 'gerikt', 'sill', 'mirror', 'light_box', 'wall_cabinet', 'tv', 'knob', 'faucet', 'window'];
  const info = (n) => { const o = scene.objects.find((q) => q.id === n.id); return { kind: o && o.kind, decor: !!(o && o.decor), movable: !!(o && o.movable), small: (n.x1 - n.x0) * (n.z1 - n.z0) * U * U < 600, y0: o && Array.isArray(o.box) ? o.box[2] : 0, top: n.top * U }; };
  const score = (n, i) => {   // lavere er bedre: [dårlig type, utenfor 30–160 cm, ikke nåbar, lavere topp]
    const f = info(n), bad = BAD_KINDS.includes(f.kind) || f.decor || f.movable || f.small || f.y0 > 100 ? 1 : 0, off = f.top >= 30 && f.top <= 160 ? 0 : 1;
    return [bad, off, reach.has(i) ? 0 : 1, -f.top];
  };
  const cmp = (a, b) => { for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] - b[k]; return 0; };
  nodes.forEach((n, i) => { if (n.id !== 'gulv' && !(opts.autoGoalSkip || []).includes(n.id) && (best < 0 || cmp(score(n, i), score(nodes[best], best)) < 0)) best = i; });
  if (best >= 0) { const n = nodes[best]; goal = [+((n.x0 + n.x1) / 2).toFixed(3), n.top, +((n.z0 + n.z1) / 2).toFixed(3)]; scene.goal = { ...scene.goal, x: goal[0] * U + cx, y: goal[1] * U, z: goal[2] * U + cz, on: n.id }; autoGoalUsed = { id: n.id, x: scene.goal.x, y: scene.goal.y, z: scene.goal.z }; }
}
if (goalIdx() < 0) throw new Error('fant ingen flate under målet');

function idealPath() {                                       // Dijkstra over «ideelle» kanter
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set();
  dist[0] = 0;
  for (;;) {
    let a = -1;
    for (let i = 0; i < nodes.length; i++) if (!done.has(i) && (a < 0 || dist[i] < dist[a])) a = i;
    if (a < 0 || dist[a] === Infinity) break;
    done.add(a);
    for (let b = 0; b < nodes.length; b++) {
      if (done.has(b)) continue;
      const g = gapOf(nodes[a], nodes[b]);
      if (g > 30) continue;
      const rise = nodes[b].top - nodes[a].top;
      const excess = Math.max(0, rise - (RISE_MAX - RISE_GAP_K * g)) + Math.max(0, g - GAP_MAX);
      const c = g + (rise > 0 ? rise * 1.5 : -rise * 0.2) + 0.3 + excess * 8 + (banned.has(`${a}-${b}`) ? 1e6 : 0);   // uoverkommelige hopp er dyre: bruk ekte objekter som trinn
      if (dist[a] + c < dist[b]) { dist[b] = dist[a] + c; prev[b] = a; }
    }
  }
  const path = []; for (let i = goalIdx(); i >= 0; i = prev[i]) path.unshift(i);
  return path;
}

// ---- 3. hjelpeobjekter ----------------------------------------------------
const helperColors = ['#b9c7d8', '#d8c1b9', '#c4d8b9', '#d8d2b9'];
const helpers = [];
const banned = new Set();
let hc = 0;
const overlap3 = (lo, hi) => [...boxes, ...movables].some((b) => b.type !== 'floor' && lo[0] < b.max[0] && hi[0] > b.min[0] && lo[1] < b.max[1] - 0.001 && hi[1] > b.min[1] + 0.001 && lo[2] < b.max[2] && hi[2] > b.min[2]);
const inRoom = (lo, hi) => lo[0] >= x0 && hi[0] <= x1 && lo[2] >= z0 && hi[2] <= z1;
function addHelper(kind, lo, hi, note) {
  const id = `hjelp_${kind}_${++hc}`;
  boxes.push(mk('fabric', lo, hi, { id, kind: 'towel', color: hex(helperColors[hc % helperColors.length]), material: 'fabric', helper: true }));
  nodes.push({ id, x0: lo[0], x1: hi[0], z0: lo[2], z1: hi[2], top: hi[1] });
  helpers.push({ id, kind, note, size_cm: lo.map((v, i) => Math.round((hi[i] - v) * U)), at_cm: [Math.round((lo[0] + hi[0]) / 2 * U + cx), Math.round((lo[2] + hi[2]) / 2 * U + cz)], top_cm: Math.round(hi[1] * U) });
  return nodes.length - 1;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Fest en trapp av n bokser inntil B, stående på A-nivå. Prøver sider og sideveis forskyvninger.
const supported = (A, lo, hi) => {                         // minst 70 % av fotavtrykket hviler på A
  const ox = Math.max(0, Math.min(hi[0], A.x1) - Math.max(lo[0], A.x0)), oz = Math.max(0, Math.min(hi[2], A.z1) - Math.max(lo[2], A.z0));
  return ox * oz >= 0.7 * (hi[0] - lo[0]) * (hi[2] - lo[2]);
};
function placeStairs(A, B, n) {
  const sides = [];                                          // retning vekk fra B, utover mot A
  const bc = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2], ac = [(A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2];
  const toA = [ac[0] - bc[0], ac[1] - bc[1]];
  const all = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  all.sort((p, q) => (q[0] * toA[0] + q[1] * toA[1]) - (p[0] * toA[0] + p[1] * toA[1]));
  for (const s of all) sides.push(s);
  for (const [dx, dz] of sides) {
    for (const off of [0, 3, -3, 6, -6, 9, -9, 12, -12]) {
      const los = [], his = []; let ok = true;
      for (let k = 1; k <= n; k++) {
        const dist = (n - k) * STEP_W;
        let lo, hi;
        if (dx) {
          const edge = dx > 0 ? B.x1 : B.x0;
          const lat = clamp((B.z0 + B.z1) / 2 + off, B.z0 + STEP_W / 2, B.z1 - STEP_W / 2);
          const a0 = dx > 0 ? edge + dist : edge - dist - STEP_W;
          lo = [a0, A.top, lat - STEP_W / 2]; hi = [a0 + STEP_W, A.top + STEP * k, lat + STEP_W / 2];
        } else {
          const edge = dz > 0 ? B.z1 : B.z0;
          const lat = clamp((B.x0 + B.x1) / 2 + off, B.x0 + STEP_W / 2, B.x1 - STEP_W / 2);
          const a0 = dz > 0 ? edge + dist : edge - dist - STEP_W;
          lo = [lat - STEP_W / 2, A.top, a0]; hi = [lat + STEP_W / 2, A.top + STEP * k, a0 + STEP_W];
        }
        if (!inRoom(lo, hi) || overlap3(lo, hi) || !supported(A, lo, hi)) { ok = false; break; }
        los.push(lo); his.push(hi);
      }
      if (ok) { for (let k = 0; k < n; k++) addHelper('trapp', los[k], his[k], `trinn ${k + 1}/${n} (brettede håndklær / esker)`); return true; }
    }
  }
  return false;
}

function fixEdge(iA, iB) {
  let A = nodes[iA]; const B = nodes[iB];
  const g = gapOf(A, B), rise = B.top - A.top;
  if (g > 4 && (rise > 0.25 || g > DROP_GAP_MAX)) {          // bro over gapet
    const ox = Math.max(A.x0, B.x0) < Math.min(A.x1, B.x1);
    const oz = Math.max(A.z0, B.z0) < Math.min(A.z1, B.z1);
    const dxg = Math.max(0, Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1)), dzg = Math.max(0, Math.max(A.z0, B.z0) - Math.min(A.z1, B.z1));
    const alongX = !ox && (oz || dxg >= dzg);
    let lo, hi;
    if (alongX) {
      const aRight = A.x1 <= B.x0;
      const e0 = aRight ? A.x1 : B.x1, e1 = aRight ? B.x0 : A.x0;
      const lat = clamp((B.z0 + B.z1) / 2, A.z0 + 1.5, A.z1 - 1.5);
      lo = [e0 - 0.3, A.top - 0.8, lat - 1.5]; hi = [e1 + 0.3, A.top, lat + 1.5];
    } else {
      const aBelow = A.z1 <= B.z0;
      const e0 = aBelow ? A.z1 : B.z1, e1 = aBelow ? B.z0 : A.z0;
      const lat = clamp((B.x0 + B.x1) / 2, A.x0 + 1.5, A.x1 - 1.5);
      lo = [lat - 1.5, A.top - 0.8, e0 - 0.3]; hi = [lat + 1.5, A.top, e1 + 0.3];
    }
    if (lo[0] < hi[0] && lo[2] < hi[2] && !overlap3([lo[0], lo[1] + 0.01, lo[2]], hi)) {
      const idx = addHelper('bro', lo, hi, 'bro over gapet (linjal / planke)');
      A = nodes[idx];
    } else return false;                                      // broen er blokkert av noe
  }
  const r2 = B.top - A.top;
  if (r2 > RISE_MAX - 0.5) {
    const n = Math.max(1, Math.ceil((r2 - 3.4) / STEP));
    if (!placeStairs(A, B, n)) return false;
  }
  return true;
}

for (let iter = 0; iter < (scene.validate === false ? 0 : 120); iter++) {
  const seen = reachable();
  if (seen.has(goalIdx())) break;
  const path = idealPath();
  let acted = false;
  for (let i = 0; i + 1 < path.length; i++) {
    const A = nodes[path[i]], B = nodes[path[i + 1]];
    if (seen.has(path[i]) && !edgeOK(A, B)) {
      const nBefore = nodes.length, hBefore = helpers.length, bBefore = boxes.length;
      const ok = fixEdge(path[i], path[i + 1]) && nodes.length > nBefore;
      if (opts.debug) console.log(`  iter ${iter}: ${A.id} → ${B.id} (gap ${gapOf(A, B).toFixed(1)}, stiger ${(B.top - A.top).toFixed(1)}) ${ok ? 'fikset' : 'IKKE mulig'}`);
      if (!ok) {               // rull tilbake delvis arbeid og prøv en annen rute
        nodes.length = nBefore; helpers.length = hBefore; boxes.length = bBefore;
        banned.add(`${path[i]}-${path[i + 1]}`);
      }
      acted = true; break;
    }
  }
  if (!acted) { console.warn('  ingen kant å fikse; avbryter'); break; }
}
// rydd: fjern hjelpeobjekter som ikke trengs for å nå målet
if (reachable().has(goalIdx())) {
  for (let h = helpers.length - 1; h >= 0; h--) {
    const id = helpers[h].id, ni = nodes.findIndex((n) => n.id === id), bi = boxes.findIndex((b) => b.id === id);
    const nodeBak = nodes[ni], boxBak = boxes[bi];
    nodes.splice(ni, 1); boxes.splice(bi, 1);
    if (reachable().has(goalIdx())) helpers.splice(h, 1);
    else { nodes.splice(ni, 0, nodeBak); boxes.splice(bi, 0, boxBak); }
  }
}
// ruta spilleren bør ta (færrest hopp fra start til mål), brukt av pilen i spillet: flater og grep-flater i rekkefølge
const route = (() => {
  // den naturlige veien: korte gap og små løft foretrekkes fremfor færrest hopp (du går over benken, ikke i et skrått sprang forbi den)
  const gi = goalIdx(), dist = nodes.map(() => Infinity), prev = new Map([[0, -1]]), done = new Set(); dist[0] = 0;
  for (;;) {
    let a = -1; for (let k = 0; k < nodes.length; k++) if (!done.has(k) && dist[k] < Infinity && (a < 0 || dist[k] < dist[a])) a = k;
    if (a < 0 || a === gi) break; done.add(a);
    for (let b = 0; b < nodes.length; b++) {
      if (done.has(b) || !edgeOK(nodes[a], nodes[b])) continue;
      const g = gapOf(nodes[a], nodes[b]), rise = Math.max(0, nodes[b].top - nodes[a].top), c = climbOK(nodes[a], nodes[b]) ? 1 : 0.3 + g * 1.5 + rise * 0.3 + Math.max(0, rise - 2.8) * 1.5;   // løft over 2,8 krever kantgrep: bruk heller et mellomtrinn når det finnes
      if (dist[a] + c < dist[b]) { dist[b] = dist[a] + c; prev.set(b, a); }
    }
  }
  if (!prev.has(gi)) return [];
  const idx = []; for (let i = gi; i >= 0; i = prev.get(i)) idx.unshift(i);
  const out = [], wp = (n, extra = {}) => ({ id: n.id, x0: round(n.x0), x1: round(n.x1), z0: round(n.z0), z1: round(n.z1), top: round(n.top), ...extra });
  idx.forEach((ni, k) => {
    if (k > 0) { const via = climbVia(nodes[idx[k - 1]], nodes[ni]); if (via) out.push({ id: via.gripId, x0: round(via.fp.x0), x1: round(via.fp.x1), z0: round(via.fp.z0), z1: round(via.fp.z1), top: round(via.base), grip: true }); }
    out.push(wp(nodes[ni]));
  });
  return out;
})();
// R138: bytt til den påkrevde (vanskelige) plasseringen; den lette ligger igjen i `required` så valget buildrequired = av gir dagens brett
let required, reqSolvable = null;
if (reqCfg) {
  const ease = [];
  for (const [id, hb] of Object.entries(hardBox)) {
    const b = boxes.find((q) => q.id === id), o = scene.objects.find((q) => q.id === id), r = route.find((q) => q.id === id), dc = !b && decor.find((q) => q.id === id);
    if (dc) {   // R140: dekor (f.eks. håndtaket på kjøleskapet) flyttes med; den lette plasseringen ligger igjen som { id, decor, pos, size }
      const lo = [ux(hb[0]), uy(hb[2]), uz(hb[4])], hi = [ux(hb[1]), uy(hb[3]), uz(hb[5])];
      ease.push({ id, decor: true, pos: [...dc.pos], size: [...dc.size] }); dc.pos = lo.map((v, i) => round((v + hi[i]) / 2)); dc.size = lo.map((v, i) => round(Math.max(0.05, hi[i] - v))); o.box = hb; continue;
    }
    if (!b) throw new Error(`required: ${id} er ikke en fast boks eller dekor`);
    const e = { id, min: [...b.min], max: [...b.max] };
    b.min = [ux(hb[0]), uy(hb[2]), uz(hb[4])]; b.max = [ux(hb[1]), uy(hb[3]), uz(hb[5])]; o.box = hb;
    if (r) { e.route = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, top: r.top }; Object.assign(r, { x0: round(b.min[0]), x1: round(b.max[0]), z0: round(b.min[2]), z1: round(b.max[2]), top: round(b.max[1]) }); }
    ease.push(e);
  }
  required = { site: reqCfg.site, ease, ...(reqCfg.easeHints ? { easeHints: reqCfg.easeHints } : {}) };
  if (hardGoalCm) { reqSolvable = reachable().has(goalIdx()); required.easeGoal = [...goal]; goal = [ux(hardGoalCm.x), uy(hardGoalCm.y), uz(hardGoalCm.z)]; scene.goal = hardGoalCm; }   // R140: målet flyttes med (rutegrafen gjelder den lette plasseringen); + restore (dropShortcut), se under
}
// maur: patruljer i scenen oppgis i cm: { id, on: «gulv» eller id på en ting (flaten de går på), from: [x, z], to: [x, z], speed?, type?: 'ant' | 'spider' | 'carrier' | 'roller' | 'dangler' | 'wasp', alt? (veps: flyhøyde i cm over flata) }
const ants = (scene.ants || []).map((a) => {
  const on = a.on && a.on !== 'gulv' ? scene.objects.find((o) => o.id === a.on) : null;
  if (a.on && a.on !== 'gulv' && !on) throw new Error(`maur ${a.id}: fant ikke flaten ${a.on}`);
  const y = on ? uy(on.box[3]) : 0;
  const to = a.to || a.from;   // edderkopp: bare hjemmet (from)
  return { id: a.id, ...(a.type && a.type !== 'ant' ? { type: a.type } : {}), a: [ux(a.from[0]), y, uz(a.from[1])], b: [ux(to[0]), y, uz(to[1])], ...(a.speed ? { speed: a.speed } : {}), ...(a.alt ? { alt: round(a.alt / U) } : {}), ...(a.crumb ? { crumb: true } : {}), ...(a.skin ? { skin: a.skin } : {}) };
});

// variant (R12, se variant.js): stemning, vri og rekvisitter for nivå 4–6. I scenen i cm, i brettet i enheter.
const variant = scene.variant ? (() => {
  const v = JSON.parse(JSON.stringify(scene.variant)), cm = (n) => +(n / U).toFixed(3);
  if (v.twist?.max !== undefined) v.twist.max = cm(v.twist.max);
  if (v.twist?.flood?.max !== undefined) v.twist.flood.max = cm(v.twist.flood.max);   // R42: stigende vann, høyde i cm → enheter
  v.props = (v.props || []).map((p) => {
    const q = { ...p };
    if (q.x !== undefined) q.x = ux(q.x);
    if (q.z !== undefined) q.z = uz(q.z);
    for (const k of ['w', 'd', 'r', 'h']) if (q[k] !== undefined) q[k] = cm(q[k]);
    if (q.from) q.from = [ux(q.from[0]), uz(q.from[1])];
    if (q.to) q.to = [ux(q.to[0]), uz(q.to[1])];
    return q;
  });
  return v;
})() : undefined;
// legoknotter (R31, se lekerom_logic.js): { floor, ceiling, color, ceilColor, plates: [[x0, x1, z0, z1, farge]] } i cm i scenen, i enheter i brettet
const lego = scene.lego ? { ...scene.lego, plates: (scene.lego.plates || []).map(([a, b, c, d, col]) => [ux(a), ux(b), uz(c), uz(d), col]) } : undefined;
// sjef-maur (R9): { id, on: «gulv» eller flate, from: [x, z], to: [x, z], hp? } i cm
const boss = scene.boss ? (() => { const b = scene.boss, on = b.on && b.on !== 'gulv' ? scene.objects.find((o) => o.id === b.on) : null, y = on ? uy(on.box[3]) : 0; return { id: b.id || 'sjef', a: [ux(b.from[0]), y, uz(b.from[1])], b: [ux(b.to[0]), y, uz(b.to[1])], ...(b.hp ? { hp: b.hp } : {}) }; })() : null;

// smuler (R3): { id, on: «gulv» eller id på en ting, at: [x, z] } i cm; y = flaten + litt (midten av smula)
const collectibles = (scene.collectibles || []).map((c) => {
  const on = c.on && c.on !== 'gulv' ? scene.objects.find((o) => o.id === c.on) : null;
  if (c.on && c.on !== 'gulv' && !on) throw new Error(`smule ${c.id}: fant ikke flaten ${c.on}`);
  return { id: c.id, x: ux(c.at[0]), y: round((on ? uy(on.box[3]) : 0) + CRUMB.lift), z: uz(c.at[1]) };
});

// gåter (R7): { id, key: id på en løs ting (kind «key»), plate: { on, at: [x, z], r }, bridge: { box: [x0,x1,y0,y1,z0,z1], axis: 'x'|'z', anchor: 'min'|'max' } } i cm.
// Platen ligger på flata `on` (toppen av tingen); broen vokser ut fra anchor-enden når nøkkelen legges på platen. Gåten er en valgfri snarvei: ruta bruker den ikke.
const puzzles = (scene.puzzles || []).map((p) => {
  const on = scene.objects.find((o) => o.id === p.plate.on);
  if (!on) throw new Error(`gåte ${p.id}: fant ikke flata ${p.plate.on}`);
  if (!scene.objects.some((o) => o.id === p.key && o.movable)) throw new Error(`gåte ${p.id}: nøkkelen ${p.key} må være en løs ting (movable)`);
  const [a, b, , d, e, f] = on.box, [bx0, bx1, by0, by1, bz0, bz1] = p.bridge.box;
  return { id: p.id, key: p.key, ...(p.label ? { label: p.label } : {}), ...(p.en ? { en: p.en } : {}),
    plate: { x: ux(p.plate.at[0]), y: uy(d), z: uz(p.plate.at[1]), r: round((p.plate.r || 10) / U), on: p.plate.on, x0: ux(a), x1: ux(b), z0: uz(e), z1: uz(f) },
    bridge: { min: [ux(bx0), uy(by0), uz(bz0)], max: [ux(bx1), uy(by1), uz(bz1)], axis: p.bridge.axis || 'x', anchor: p.bridge.anchor || 'max' } };
});

// gåteverktøy (R60, se plates_logic.js): gates: { plates: [{ id, on, box: [x0, x1, z0, z1], need }], switches: [{ id, on, at: [x, z] }], doors: [{ id, kind: 'door'|'bridge', box: [x0, x1, y0, y1, z0, z1], needs, latch?, dir?, axis?, anchor?, label?, en? }] } i cm.
// Plater og brytere ligger på toppen av flata `on` (eller gulvet). Dører og broer er ikke med i `boxes` før de er stengt/ute: spillet legger dem inn (initGates).
const gateTop = (on, what) => { if (!on || on === 'gulv') return 0; const o = scene.objects.find((q) => q.id === on); if (!o) throw new Error(`${what}: fant ikke flata ${on}`); return uy(o.box[3]); };
const gates = scene.gates ? {
  plates: (scene.gates.plates || []).map((q) => ({ id: q.id, x0: ux(q.box[0]), x1: ux(q.box[1]), z0: uz(q.box[2]), z1: uz(q.box[3]), y: gateTop(q.on, `plate ${q.id}`), need: q.need, ...(q.label ? { label: q.label } : {}), ...(q.en ? { en: q.en } : {}) })),
  switches: (scene.gates.switches || []).map((q) => ({ id: q.id, x: ux(q.at[0]), y: gateTop(q.on, `bryter ${q.id}`), z: uz(q.at[1]), ...(q.label ? { label: q.label } : {}), ...(q.en ? { en: q.en } : {}) })),
  doors: (scene.gates.doors || []).map((q) => ({ id: q.id, kind: q.kind || 'door', min: [ux(q.box[0]), uy(q.box[2]), uz(q.box[4])], max: [ux(q.box[1]), uy(q.box[3]), uz(q.box[5])], needs: q.needs || [],
    ...(q.latch ? { latch: true } : {}), ...(q.dir ? { dir: q.dir } : {}), ...(q.axis ? { axis: q.axis } : {}), ...(q.anchor ? { anchor: q.anchor } : {}), ...(q.label ? { label: q.label } : {}), ...(q.en ? { en: q.en } : {}) })),
} : null;

// delmål (R23, se goals.js): { id, type: 'reach'|'crumbs'|'stomp'|'puzzle'|'boss'|'flag', label, en, gate?, req?, after?, on? (reach: id på flata), n?, puzzle?, flag? }
// reach: flata (`on`) blir en rektangel + topp i enheter. gate = må være klart før målet åpner (må ligge på ruta).
const goals = (scene.goals || []).map((g) => {
  const out = { id: g.id, type: g.type, label: g.label, en: g.en, ...(g.gate ? { gate: true } : {}), ...(g.req ? { req: true } : {}), ...(g.after ? { after: g.after } : {}) };
  if (g.type === 'reach') {
    const o = scene.objects.find((q) => q.id === g.on); if (!o) throw new Error(`delmål ${g.id}: fant ikke flata ${g.on}`);
    const [a, b, , d, e, f] = o.box; Object.assign(out, { on: g.on, x0: ux(a), x1: ux(b), z0: uz(e), z1: uz(f), top: uy(d) });
    if (g.also?.length) out.alt = g.also.map((id) => { const q = scene.objects.find((r) => r.id === id); if (!q) throw new Error(`delmål ${g.id}: also ${id} finnes ikke`); const [a2, b2, , d2, e2, f2] = q.box; return { id, x0: ux(a2), x1: ux(b2), z0: uz(e2), z1: uz(f2), top: uy(d2) }; });   // R89: likeverdige flater
  } else if (g.type === 'crumbs' || g.type === 'stomp') out.n = g.n;
  else if (g.type === 'puzzle') out.puzzle = g.puzzle;
  else if (g.type === 'gate') out.door = g.door;
  else if (g.type === 'flag') out.flag = g.flag;
  return out;
});
// byggested (R24): build: { sites: [{ id, label, at: [x, z], y, w, h }], parts: [{ id, type, on: «gulv» eller flate, at: [x, z] }] } i cm. Berører ikke ruta.
const build = scene.build ? {
  sites: (scene.build.sites || []).map((s) => ({ id: s.id, ...(s.label ? { label: s.label } : {}), x: ux(s.at[0]), y: uy(s.y), z: uz(s.at[1]), w: round(s.w / U), h: round(s.h / U),
    ...(s.anchors ? { anchors: s.anchors.map((a) => ({ u: round(a[0] / U), v: round(a[1] / U) })) } : {}),   // festepunkter [u, v] cm fra midten og opp fra flata
    ...(s.deck ? { deck: s.deck.map((d) => ({ u0: round(d[0] / U), u1: round(d[1] / U), ...(d[2] !== undefined ? { top: round(d[2] / U) } : {}) })) } : {}),   // underlag (hyller/kanter) [u0, u1, top?] cm fra midten
    ...(s.start ? { start: { u: round(s.start[0] / U), v: round(s.start[1] / U) } } : {}), ...(s.goal ? { goal: { u: round(s.goal[0] / U), v: round(s.goal[1] / U) } } : {}),   // R26: figurens start og mål i prøven [u, v] cm
    ...(Array.isArray(s.loads) && s.loads.length ? { loads: s.loads.filter((l) => typeof l === 'string') } : {}),   // R48: laster brettet krever (build_loads.js: ball, car, robot, figure)
    ...(s.d ? { d: round(s.d / U) } : {}),                                  // R26: dybden på bygget i verden (cm)
    ...(s.drop ? { drop: round(s.drop / U) } : {}),                         // R30: hvor langt ned støtta under en vippe når (cm), ned til rommets gulv
    // R26: referansebygg (kjent god bygging) og ruta gjennom det: ref = { placed: [{id,type,u,v,rot}] (enheter, som lagret), links: [], surfaces: [{id,u0,u1,top}] (enheter), route: [id i ruta eller i surfaces] }
    ...(s.need ? { need: s.need } : {}), ...(s.walkDir ? { walkDir: s.walkDir } : {}),   // R140: hva stedet krever (truss = trekanter, material = stål); trekanthjelpen er da på også på Ekspert
    ...(s.grid ? { grid: { ...(s.grid.step ? { step: round(s.grid.step / U) } : {}), ...(Array.isArray(s.grid.anchors) && s.grid.anchors.length ? { anchors: s.grid.anchors.map((a) => ({ u: round(a[0] / U), v: round(a[1] / U) })) } : {}), ...(s.grid.rock ? { rock: true } : {}), ...(Array.isArray(s.grid.roadTo) ? { roadTo: { u: round(s.grid.roadTo[0] / U), v: round(s.grid.roadTo[1] / U) } } : {}), ...(Array.isArray(s.grid.extra) && s.grid.extra.length ? { extra: s.grid.extra.map((a) => ({ u: round(a[0] / U), v: round(a[1] / U) })) } : {}), ...(s.grid.stars ? { stars: s.grid.stars } : {}), ...(s.grid.road ? { road: s.grid.road } : {}), ...(s.grid.stage ? { stage: s.grid.stage } : {}), ...(s.grid.cable ? { cable: true } : {}), ...(Array.isArray(s.grid.mats) ? { mats: s.grid.mats } : {}), ...(s.grid.solution && Array.isArray(s.grid.solution.rods) ? { solution: { ...(s.grid.solution.name ? { name: s.grid.solution.name } : {}), nodes: (s.grid.solution.nodes || []).map((n) => [round(n[0] / U), round(n[1] / U)]), rods: s.grid.solution.rods } } : {}), ...(typeof s.grid.loseKey === 'string' ? { loseKey: s.grid.loseKey } : {}), ...(typeof s.grid.idea === 'string' ? { idea: s.grid.idea } : {}) } } : {}),   // R240: løsning (VIS LØSNING) og tapsmelding som data   // R74: egne ankre i rutenett-modus (cm) og oppdrag (laster, massK, budsjett)
      // R72: rutenett-modus tillatt her: step = trinn (cm), stars = terskler for rutenett-bygg
    ...(s.stars ? { stars: s.stars } : {}),                                  // R47: stjerne-terskler { three: { cost, parts }, two: { cost, parts } } (build_budget.js)
    ...(s.ref ? { ref: s.ref } : {}),
    ...(s.lab ? { lab: { ...s.lab, ...(s.lab.flag ? { flag: [ux(s.lab.flag[0]), uy(s.lab.flag[1]), uz(s.lab.flag[2])] } : {}) } } : {}) })),   // R67: Bygglab (bygglab_logic.js): stedets nøkkel, nummer, målflagg (cm → enheter) og kjente løsninger

  parts: (scene.build.parts || []).map((q) => {
    const on = q.on && q.on !== 'gulv' ? scene.objects.find((o) => o.id === q.on) : null;
    if (q.on && q.on !== 'gulv' && !on) throw new Error(`byggedel ${q.id}: fant ikke flaten ${q.on}`);
    return { id: q.id, type: q.type, x: ux(q.at[0]), y: round((on ? uy(on.box[3]) : 0) + 0.9), z: uz(q.at[1]) };
  }),
} : null;

// verktøy-genveier (R29, se shortcut.js): { id, tool, item, label, en, stand: [x, z] cm, face: [dx, dz], steps: [id på trinn], join: id på flata i ruta der genveien ender }
const shortcuts = (scene.shortcuts || []).map((c) => {
  for (const id of [c.item, ...c.steps, c.join]) if (!scene.objects.some((o) => o.id === id)) throw new Error(`genvei ${c.id}: fant ikke ${id}`);
  return { id: c.id, tool: c.tool, item: c.item, label: c.label, ...(c.en ? { en: c.en } : {}), stand: [ux(c.stand[0]), uz(c.stand[1])], face: c.face, steps: c.steps, join: c.join };
});

// harde veier uten klatring (R42): { id, label, en, path: [id på trinn, …, id på siste flate] } i cm-scenen; gulvet er alltid første rutepunkt.
// Brettet får `alts: [{ id, label, en, route: [flater] }]`, og walk_route/test_badet beviser at hver rute går uten en eneste grep-flate.
const alts = (scene.alts || []).map((a) => {
  const route = [{ id: 'gulv', x0, x1, z0, z1, top: 0 }];
  for (const id of a.path) { const b = boxes.find((q) => q.id === id); if (!b) throw new Error(`hard vei ${a.id}: fant ikke ${id}`); route.push(fromBox(b)); }
  return { id: a.id, label: a.label, ...(a.en ? { en: a.en } : {}), route };
});

// R140: `required.dropShortcut: <id på genvei>`: en verktøy-genvei som ville gå forbi det påkrevde bygget (hårgelé-trappa til skrivebordet i Nivå 5) tas ut av brettet når bygging er påkrevd,
// og ligger igjen i `required.restore` (bokser, løse ting, lapper, genvei) til valget buildrequired = av legger den tilbake (buildreq_logic.js applyRequired).
if (required && reqCfg.dropShortcut) {
  const i = shortcuts.findIndex((c) => c.id === reqCfg.dropShortcut); if (i < 0) throw new Error(`required.dropShortcut: fant ikke genveien ${reqCfg.dropShortcut}`);
  const sc = shortcuts[i], ids = new Set([sc.item, ...sc.steps]), take = (arr, pred) => { const out = []; for (let k = arr.length - 1; k >= 0; k--) if (pred(arr[k])) out.unshift(arr.splice(k, 1)[0]); return out; };
  required.restore = { boxes: take(boxes, (b) => ids.has(b.id)), movables: take(movables, (m) => ids.has(m.id)), hints: take(hints, (h) => ids.has(h.id)), shortcuts: shortcuts.splice(i, 1) };
}
const finalSeen = reachable();
const solvable = reqSolvable ?? finalSeen.has(goalIdx());

// ---- 4. skriv ---------------------------------------------------------------
let level = {
  name: scene.name, ...(scene.rev ? { rev: scene.rev } : {}),
  boxes, movables, decor, hints, hazards, holds, windows, sun, look: scene.look, audio: scene.audio,
  ants,
  ...(variant ? { variant } : {}),
  ...(lego ? { lego } : {}),
  ...(boss ? { boss } : {}),
  collectibles,
  ...(build ? { build } : {}),
  ...(required ? { required } : {}),                         // R138: påkrevd bygg (buildreq_logic.js)
  ...(scene.scan ? { scan: scene.scan } : {}),               // R194: skannet rom: GLB-utseende (scan_view.js) og skjulte kollisjonsbokser
  ...(scene.lab ? { lab: scene.lab } : {}),                   // R67: Bygglab (prøverommet som starter i byggemodus)
  ...(puzzles.length ? { puzzles } : {}),
  ...(gates ? { gates } : {}),
  ...(goals.length ? { goals } : {}),
  ...(shortcuts.length ? { shortcuts } : {}),
  ...(alts.length ? { alts } : {}),
  ropes: [],
  route,
  start, goal,
  deathY: -15,
  room: { x0, x1, z0, z1, height: H, floor: R.floor, walls: R.walls, ceiling: R.ceiling, ...(R.fdetMax ? { fdetMax: R.fdetMax } : {}) },
  report: { source: scene.source, solvable_by_graph: solvable, helpers, nodes: nodes.length, reachable: finalSeen.size },
};
if (easyLevel) {   // R139: vanskelig brett (bygget må til) med ruta over de faste flatene; det lette brettet ligger i required.easy
  // ruta: det lette brettets rute (grep-flater som de er), uten `routeDrop`, flater som er flyttet hentes fra det vanskelige brettet, `routeAdd` (id-er på flater) legges til sist
  const drop = new Set(reqCfg.routeDrop || []), add = (reqCfg.routeAdd || []).map((id) => { const b = boxes.find((q) => q.id === id); if (!b) throw new Error(`required.routeAdd: fant ikke ${id}`); const n = fromBox(b); return { id: n.id, x0: round(n.x0), x1: round(n.x1), z0: round(n.z0), z1: round(n.z1), top: round(n.top) }; });
  level.route = [...easyLevel.route.filter((n) => !drop.has(n.id)).map((n) => { const b = !n.grip && n.id !== 'gulv' && boxes.find((q) => q.id === n.id); if (!b) return n; const m = fromBox(b); return { ...n, x0: round(m.x0), x1: round(m.x1), z0: round(m.z0), z1: round(m.z1), top: round(m.top) }; }), ...add];
  level.report = { ...easyLevel.report, hard_solvable_by_graph: solvable };
  level.required = { site: reqCfg.site, ...(reqCfg.expertEasy ? { expertEasy: true } : {}), ...(reqCfg.beyond ? { beyond: { ...(reqCfg.beyond.x ? { x0: ux(reqCfg.beyond.x) } : {}), y0: uy(reqCfg.beyond.y) } } : {}), easy: opts.levelEasy(level, easyLevel), ...(reqCfg.note ? { note: reqCfg.note } : {}) };
}
return { level, solvable, helpers, boxes, hazards, holds, decor, movables, noValidate: scene.validate === false, ...(autoGoalUsed ? { autoGoal: autoGoalUsed } : {}) };
}

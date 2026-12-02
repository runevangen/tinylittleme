// R207: ting på veggene (bilder, speil, klokke, plakat, knagger, små hyller, gardin ved vindu). Ren logikk uten three (testes i node, test_wallthings.mjs).
// Selve tegningen (én mesh per vegg, delt materiale, hjørnefarger) ligger i wall_things.js. ALT er ren pynt: ingenting legges i LEVEL.boxes,
// så kollisjon, rute, mål og spilleflate er uendret. Plasseringen er deterministisk fra brett-id og holder avstand til dører, vinduer, grep, mål, rute og gjenstander.
import { hashStr } from './wall_decor_logic.js';
import { shapeFor } from './room_shape_logic.js';

export const WT_VALUES = ['off', 'few', 'many'];
export const WT_STEPS = [['off', 'Av'], ['few', 'Få'], ['many', 'Mange']];
export const WT_DEFAULT = 'few';
export const WT_BUDGET = { calls: 4, tris: 600, maxPieces: 50 };   // ett tegnekall per vegg (høyst fire), og høyst 600 trekanter (12 per boks) i hele rommet
export const WT_MAX_DEPTH = 3.6;                                    // lengst ut fra veggen (hyllebrettet)
export const WT_TYPES = ['picture', 'clock', 'shelf', 'curtain', 'mirror', 'poster', 'pegs'];
const FRAMES = [0x8a6a44, 0xe9dfc8, 0x4b4036, 0xb08a54], ART = [0x7aa5c4, 0xd68a6b, 0x8fb57a, 0xe0c068, 0xa58bc2, 0xc96f6f];
const CURT = [0xc86a5e, 0x6f95b8, 0xe0b95c, 0x86ad7e], PAPER = [0xf0e6c8, 0xe7b8b0, 0xb9d3c4, 0xf2d27a], BOOKS = [0xb5483c, 0x3f6f9a, 0x5d8f55, 0xd9a93a, 0x8a5aa0];

export const normLevel = (v) => (WT_VALUES.includes(v) ? v : WT_DEFAULT);
// effektivt nivå: Enkel grafikk = av; Lav profil «På» gir høyst få
export function effectiveLevel(setting, { gfxLow = false, lowOn = false } = {}) {
  const v = normLevel(setting); if (gfxLow) return 'off';
  return lowOn && v === 'many' ? 'few' : v;
}
export const logLine = (level, n = 0) => `veggting: ${level}${n ? ` (${n} ting)` : ''}`;
// ikke i Byggeskolen (lab1–lab8, bygglab) og ikke i egne brett: bare brettene med et ekte rom
export const wallThingsKey = (levelId) => { const id = String(levelId || ''); return !id || /^(lab\d|bygglab)/.test(id) || /[^a-z0-9]/.test(id) ? null : id; };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const counts = (room) => {   // «mange» etter størrelse (3–6), «få» er omtrent halvparten (2–3)
  const per = 2 * ((room.x1 - room.x0) + (room.z1 - room.z0)), many = Math.max(3, Math.min(6, Math.round(per / 55)));
  return { many, few: Math.max(2, Math.round(many / 2)) };
};
// veggene: innsiden, retning inn i rommet og aksen langs veggen
export function wallFrame(room, w) {
  return { N: { pos: room.z0, dir: 1, ax: 'x', a0: room.x0, a1: room.x1 }, S: { pos: room.z1, dir: -1, ax: 'x', a0: room.x0, a1: room.x1 },
    W: { pos: room.x0, dir: 1, ax: 'z', a0: room.z0, a1: room.z1 }, E: { pos: room.x1, dir: -1, ax: 'z', a0: room.z0, a1: room.z1 } }[w];
}
// en boks i veggens egne mål: langs veggen (a), høyde (y), avstand ut fra flaten (d0 = baksiden, sd = dybde)
function put(room, w, k, a, y, d0, sa, sy, sd, c) {
  const W = wallFrame(room, w), off = d0 + sd / 2;
  return W.ax === 'x' ? { k, wall: w, x: a, y, z: W.pos + W.dir * off, sx: sa, sy, sz: sd, ry: 0, c } : { k, wall: w, x: W.pos + W.dir * off, y, z: a, sx: sd, sy, sz: sa, ry: 0, c };
}
export function bounds(p) { return { x0: p.x - p.sx / 2, x1: p.x + p.sx / 2, y0: p.y - p.sy / 2, y1: p.y + p.sy / 2, z0: p.z - p.sz / 2, z1: p.z + p.sz / 2 }; }
const ov = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m && a.z0 < b.z1 + m && a.z1 > b.z0 - m;

// formene: hver gir deler (få enkle bokser) og høyde/bredde. c = fargevalg fra tilfeldighetsgeneratoren r
export function makeThing(type, room, w, a, y, r, win = null) {
  const pick = (L) => L[Math.floor(r() * L.length)], P = [];
  if (type === 'picture') {
    const bw = 8 + Math.floor(r() * 6), bh = 6 + Math.floor(r() * 5), f = pick(FRAMES);
    P.push(put(room, w, 'frame', a, y, 0.05, bw, bh, 0.7, f), put(room, w, 'art', a, y, 0.7, bw - 1.6, bh - 1.6, 0.3, pick(ART)));
  } else if (type === 'mirror') {
    const bw = 7 + Math.floor(r() * 4), bh = 10 + Math.floor(r() * 4);
    P.push(put(room, w, 'frame', a, y, 0.05, bw, bh, 0.7, pick(FRAMES)), put(room, w, 'glass', a, y, 0.7, bw - 1.4, bh - 1.4, 0.25, 0xbcd0da));
  } else if (type === 'clock') {
    P.push(put(room, w, 'frame', a, y, 0.05, 5.6, 5.6, 1.0, pick(FRAMES)), put(room, w, 'face', a, y, 1.0, 4.4, 4.4, 0.3, 0xf4efe2),
      put(room, w, 'hand', a, y + 0.8, 1.3, 0.4, 1.9, 0.25, 0x2c2a28), put(room, w, 'hand', a + 0.7, y, 1.3, 1.5, 0.4, 0.25, 0x2c2a28));
  } else if (type === 'poster') {
    const bw = 6 + Math.floor(r() * 3), bh = 9 + Math.floor(r() * 3);
    P.push(put(room, w, 'sheet', a, y, 0.05, bw, bh, 0.2, pick(PAPER)), put(room, w, 'band', a, y + bh * 0.12, 0.25, bw - 1.6, bh * 0.45, 0.12, pick(ART)));
  } else if (type === 'pegs') {
    P.push(put(room, w, 'rail', a, y, 0.05, 12, 1.2, 0.7, 0x9b7447));
    for (const o of [-4, 0, 4]) P.push(put(room, w, 'peg', a + o, y, 0.75, 0.8, 0.8, 2.2, pick(BOOKS)));
  } else if (type === 'shelf') {
    P.push(put(room, w, 'plank', a, y, 0.05, 12, 0.8, 3.4, 0xb88a55));
    for (const o of [-4.4, 4.4]) P.push(put(room, w, 'bracket', a + o, y - 1.5, 0.05, 0.7, 2.2, 0.7, 0x6f7681));
    P.push(put(room, w, 'book', a - 3.2, y + 0.4 + 1.2, 0.5, 3.2, 2.4, 2.2, pick(BOOKS)), put(room, w, 'book', a + 3.4, y + 0.4 + 0.9, 0.5, 1.8, 1.8, 1.8, pick(BOOKS)));
  } else if (type === 'curtain' && win) {                      // to bredder ved siden av vinduet og en stang over (aldri foran selve vinduet)
    const [, py, ] = win.pos, [ww, wh] = win.size, col = pick(CURT), top = py + wh / 2 + 3.2, bot = Math.max(4, py - wh / 2 - 3), off = ww / 2 + 2.3, pw = 5.2, h = top - bot;
    P.push(put(room, w, 'rod', a, top + 0.2, 0.3, ww + 2 * (off + pw + 0.8), 0.6, 0.6, 0x6f7681));
    for (const s of [-1, 1]) P.push(put(room, w, 'drape', a + s * (off + pw / 2), top - 0.1 - h / 2, 0.45, pw, h, 1.8, col));
  }
  return P;
}
const alongOf = (p, w) => (w === 'N' || w === 'S' ? p.x : p.z);

// alt som ikke skal ha pynt oppå: lages én gang per brett, med margin lagt til (se kommentar per kilde)
export function obstacles(level, levelId = '') {
  const O = [], add = (id, x0, x1, y0, y1, z0, z1, m, win) => O.push({ id, x0: x0 - m, x1: x1 + m, y0: y0 - m, y1: y1 + m, z0: z0 - m, z1: z1 + m, win });
  const pt = (id, p, m) => add(id, p[0], p[0], p[1], p[1], p[2], p[2], m);
  for (const b of level.boxes || []) if (b.type !== 'floor' && b.type !== 'wall') add(b.id || 'boks', b.min[0], b.max[0], b.min[1], b.max[1], b.min[2], b.max[2], 1.5);   // møbler, hyller, trinn
  for (const d of level.decor || []) if (Array.isArray(d.pos) && Array.isArray(d.size) && d.kind !== 'rug') add(`dekor ${d.kind}`, d.pos[0] - d.size[0] / 2, d.pos[0] + d.size[0] / 2, d.pos[1] - d.size[1] / 2, d.pos[1] + d.size[1] / 2, d.pos[2] - d.size[2] / 2, d.pos[2] + d.size[2] / 2, 1.5);   // dører, bilder, TV
  for (const h of level.holds || []) add(`grep ${h.id}`, h.min[0], h.max[0], h.min[1], h.max[1], h.min[2], h.max[2], 3);
  for (const m of level.movables || []) add(`ting ${m.id}`, m.min[0], m.max[0], m.min[1], m.max[1], m.min[2], m.max[2], 2);
  for (const h of level.hazards || []) add(`fare ${h.id}`, h.min[0], h.max[0], h.min[1], h.max[1], h.min[2], h.max[2], 2);
  for (const c of level.collectibles || []) pt(`smule ${c.id}`, [c.x, c.y, c.z], 3);
  for (const h of level.hints || []) if (Array.isArray(h.pos)) pt(`hint ${h.id}`, h.pos, 3);
  for (const p of [level.start, level.goal]) if (Array.isArray(p)) pt('start/mål', p, 5);
  for (const n of level.route || []) if (Number.isFinite(n.x0)) add(`rute ${n.id}`, n.x0, n.x1, 0, n.top + 4, n.z0, n.z1, 3);   // flaten og stedet figuren står
  for (const g of level.goals || []) if (Number.isFinite(g.x0)) add(`mål ${g.id}`, g.x0, g.x1, 0, (g.top || 0) + 4, g.z0, g.z1, 3);
  for (const d of (level.gates && level.gates.doors) || []) add(`dør ${d.id}`, d.min[0], d.max[0], d.min[1], d.max[1], d.min[2], d.max[2], 3);
  for (const p of (level.gates && level.gates.plates) || []) add(`plate ${p.id}`, p.x0, p.x1, 0, (p.y || 0) + 4, p.z0, p.z1, 3);
  for (const s of (level.gates && level.gates.switches) || []) if (s.min) add(`bryter ${s.id}`, s.min[0], s.max[0], s.min[1], s.max[1], s.min[2], s.max[2], 3);
  for (const s of (level.build && level.build.sites) || []) { const r = Math.max(s.w || 0, s.h || 0) / 2 + 2; add(`byggested ${s.id}`, s.x - r, s.x + r, s.y - r, s.y + r, s.z - r, s.z + r, 1); }
  (level.windows || []).forEach((wd, i) => {
    const [px, py, pz] = wd.pos, [ww, wh] = wd.size, ax = wd.wall === 'N' || wd.wall === 'S';
    ax ? add(`vindu ${i}`, px - ww / 2, px + ww / 2, py - wh / 2, py + wh / 2, pz - 4, pz + 4, 0, i) : add(`vindu ${i}`, px - 4, px + 4, py - wh / 2, py + wh / 2, pz - ww / 2, pz + ww / 2, 0, i);
  });
  const sh = shapeFor(levelId, level.room);   // romformen (R206): bjelker, lavere tak, avfasede hjørner og nisje
  for (const p of (sh && sh.pieces) || []) { const b = bounds(p), c = Math.abs(Math.cos(p.ry || 0)), s = Math.abs(Math.sin(p.ry || 0)); const hx = (c * p.sx + s * p.sz) / 2, hz = (s * p.sx + c * p.sz) / 2; add(`romform ${p.k}`, p.x - hx, p.x + hx, b.y0, b.y1, p.z - hz, p.z + hz, 1.2); }
  return O;
}
const yRange = (type, H) => ({ picture: [16, H - 13], mirror: [15, H - 15], clock: [H - 20, H - 11], poster: [14, H - 15], pegs: [11, 26], shelf: [13, H - 17] }[type]);
const halfW = (type) => ({ picture: 7, mirror: 6, clock: 3.5, poster: 5, pegs: 7, shelf: 7 }[type] || 6);
function conflicts(P, O, skipWin, placed) {
  const errs = [];
  for (const p of P) {
    const bb = bounds(p);
    for (const o of O) { if (o.win !== undefined && o.win === skipWin) { if (ov(bb, o, 1)) errs.push(`${p.k}: for nær eget vindu`); continue; } if (ov(bb, o, o.win !== undefined ? 2.5 : 0)) errs.push(`${p.k}: ligger ved ${o.id}`); }
    for (const q of placed) if (ov(bb, bounds(q), 3)) errs.push(`${p.k}: for nær annen pynt`);
  }
  return errs;
}
export const checkThings = (things, level, levelId = '') => {   // uavhengig kontroll (brukes av testen): tom liste = trygt
  const O = obstacles(level, levelId), errs = [], R = level.room, all = [];
  things.forEach((t) => {
    const others = all.slice(); const e = conflicts(t.pieces, O, t.win, others); errs.push(...e.map((x) => `${t.type}: ${x}`)); all.push(...t.pieces);
    for (const p of t.pieces) { const bb = bounds(p); if (bb.x0 < R.x0 - 0.01 || bb.x1 > R.x1 + 0.01 || bb.z0 < R.z0 - 0.01 || bb.z1 > R.z1 + 0.01 || bb.y0 < 0 || bb.y1 > R.height) errs.push(`${t.type}: ${p.k} utenfor rommet`); }
  });
  return errs;
};

// alle tingene i et brett i en fast rekkefølge: «få» tar de første, «mange» alle. Deterministisk fra brett-id. null = ingen pynt her.
export function thingsFor(levelId, level) {
  const key = wallThingsKey(levelId), room = level && level.room; if (!key || !room || !Number.isFinite(room.x0) || !Number.isFinite(room.height)) return null;
  const r = rng(hashStr(key + ':veggting')), H = room.height, O = obstacles(level, key), cnt = counts(room);
  const lens = { N: room.x1 - room.x0, S: room.x1 - room.x0, W: room.z1 - room.z0, E: room.z1 - room.z0 };
  const total = lens.N + lens.S + lens.W + lens.E, order = WT_TYPES.slice(), rot = Math.floor(r() * order.length); const seq = order.map((_, i) => order[(i + rot) % order.length]);
  const things = [], placed = [], usedWin = new Set();
  const wallPick = () => { let v = r() * total; for (const w of ['N', 'S', 'W', 'E']) { if (v < lens[w]) return w; v -= lens[w]; } return 'N'; };   // lengre vegger brukes mest
  for (let j = 0, tries = 0; things.length < cnt.many && tries < cnt.many * 3; j++, tries++) {
    const type = seq[j % seq.length]; let made = null;
    if (type === 'curtain') {
      const wins = (level.windows || []).map((w, i) => ({ w, i })).filter((x) => !usedWin.has(x.i)); if (!wins.length) continue;
      const { w: wd, i } = wins[Math.floor(r() * wins.length)], ax = wd.wall === 'N' || wd.wall === 'S', a = ax ? wd.pos[0] : wd.pos[2], W = wallFrame(room, wd.wall); if (!W) continue;
      const P = makeThing('curtain', room, wd.wall, a, 0, r, wd);
      if (P.length && !conflicts(P, O, i, placed).length && P.every((p) => { const bb = bounds(p); return bb.y1 <= H - 5; })) { made = { type, wall: wd.wall, win: i, pieces: P }; usedWin.add(i); }
    } else {
      for (let k = 0; k < 40 && !made; k++) {
        const w = wallPick(), W = wallFrame(room, w), hw = halfW(type) + 1.5; if (W.a1 - W.a0 < hw * 2 + 2) continue;
        const a = Math.round((W.a0 + hw + r() * (W.a1 - W.a0 - 2 * hw)) * 2) / 2, [y0, y1] = yRange(type, H); if (y1 < y0) continue;
        const y = Math.round((y0 + r() * (y1 - y0)) * 2) / 2, P = makeThing(type, room, w, a, y, r);
        if (!conflicts(P, O, undefined, placed).length) made = { type, wall: w, win: undefined, pieces: P };
      }
    }
    if (made) { things.push(made); placed.push(...made.pieces); }
  }
  return { key, things, counts: cnt };
}
// et utvalg for valgt nivå: få = de første tingene, mange = alle
export function selectThings(set, level) {
  if (!set || level === 'off') return [];
  return level === 'few' ? set.things.slice(0, set.counts.few) : set.things;
}
export const piecesOf = (things) => things.flatMap((t) => t.pieces);
export const triCount = (things) => piecesOf(things).length * 12;
export const wallsOf = (things) => [...new Set(things.map((t) => t.wall))];
export { alongOf };

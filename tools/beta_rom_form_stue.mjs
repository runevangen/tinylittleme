// Ny grafikk i Stua (beta, R475): formene, én ting per boks i brettet, etter den godkjente skissen. 1 enhet = 5 cm. Se beta_rom.mjs.
import { box, grid, lathe, sphere, tube, quad, merge, rng, noise, lerp, vreng, each } from './beta_rom_geo.mjs';
export const TEXTURES = {};
const M = (color, map, normalMap, roughness = 0.8, o = {}) => ({ color, ...(map ? { map } : {}), ...(normalMap ? { normalMap } : {}), roughness, metalness: 0, ...o });
const T = (n, w, h = w, srgb = false, repeat = true) => { TEXTURES[n] = { file: n + '.webp', w, h, srgb, repeat }; return n; };
T('gulv', 1024, 1024, true); T('gulv_n', 512); T('tre', 1024, 512, true); T('tre_n', 512); T('vegg', 1024, 512, true); T('vegg_n', 256); T('maling', 256, 256, true); T('maling_n', 256);
T('vev', 512, 512, true); T('vev_n', 512); T('teppe', 1024, 1024, true, 'mirror'); T('teppe_n', 512); T('atlas', 1024, 1024, true); T('atlas_r', 256);
const lin = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return +(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4); });
export const VIEW = { file: 'hage.webp', w: 512, h: 512 };
export const MATERIALS = {
  gulv: M(lin(0xf2dcc4), 'gulv', 'gulv_n', 0.6), vegg: M([1, 1, 1], 'vegg', 'vegg_n', 0.92, { normalRepeat: [8, 4] }), tak: M(lin(0xf6efe0), null, 'vegg_n', 0.95, { normalRepeat: [4, 4] }),
  hvit: M(lin(0xf3ece0), 'maling', 'maling_n', 0.5, { normalScale: 0.6 }), dor: M(lin(0x6f9383), 'maling', 'maling_n', 0.5), eik: M(lin(0xeec48c), 'tre', 'tre_n', 0.6), valnott: M(lin(0xc08458), 'tre', 'tre_n', 0.55),
  sofa: M(lin(0xd2543c), 'vev', 'vev_n', 0.95), gardin: M(lin(0x7fa38f), 'vev', 'vev_n', 0.95, { doubleSide: true }), messing: M(lin(0xd9a94f), null, null, 0.3, { metalness: 0.9 }),
  skjerm: M(lin(0xfff0d4), 'vev', 'vev_n', 1, { emissive: [1, 0.55, 0.2], emissiveIntensity: 1.1, doubleSide: true }), teppe: M([1, 1, 1], 'teppe', 'teppe_n', 1, { normalRepeat: [6, 6] }), atlas: M([1, 1, 1], 'atlas', null, 1, { roughnessMap: 'atlas_r' }),
};
// under teppet er det ikke noe gulv (teppet ligger nesten i gulvhøyde, og plata skal synes oppå)
export const WALK = { gulv: { hull: [[-65.3, -27.7, -14.3, 24.3]] }, ...Object.fromEntries(['bok_1', 'bok_2', 'bok_3', 'sofa', 'sofa_rygg', 'sofa_arm', 'pute_1', 'pute_2', 'bord', 'spilleske', 'tv_benk', 'hylle_4', 'hylle_5', 'hylle_6', 'hylle_7', 'hylle_n1', 'hylle_n2', 'hylle_n3', 'maal', 'hylle_1', 'hylle_2', 'hylle_3'].map((k) => [k, {}])), gap_bok: { hull: [[8.9, 9.9, -16, -15.85]] } };
export const LOOSE = { sofa: 0.95, sofa_rygg: 0.95, sofa_arm: 0.95, pute_1: 0.45, pute_2: 0.45, d1: 1.45, hylle_n2: 0.4, hylle_n3: 0.4, hylle_3: 0.6, tv: 0.4, tv_skjerm: 0.4, bokhylle_bak: 5, bokrygger: 9, teppe: 1.3 };
// optional: bare i noen utgaver av brettet. moving: flytter seg (døra synker). hide: gammel pynt som det nye teppet erstatter
export const OPTIONAL = ['gap_bok', 'hylle_1', 'hylle_2', 'hylle_3'], MOVING = ['d1'], HIDE = ['teppe_stripe', 'teppe_midt', 'teppe_ring', 'bokrygger_2'], SELF = ['lekebil', 'vippehest', 'bokstav_a', 'bokstav_b'];   // self: lekene tegnes av spillet
// dreid form som stikker ut fra en flate: s = 1 mot +akse, -1 mot -akse (da snus trekantene)
const knott = (c, prof, seg, axis, s) => { const g = lathe(c, prof.map(([r, h]) => [r, h * s]), seg, { axis }); if (s < 0) each(g).forEach(vreng); return g; };
const pic = (a, b, c, d) => { const g = quad(a, b, c, d), w = Math.hypot(...b.map((x, i) => x - a[i])), h = Math.hypot(...d.map((x, i) => x - a[i])); g.lm = [[0, 0], [w, 0], [w, h], [0, h]]; return g; };
const sweep = (prof, a, b, inn) => { const q = []; for (let i = 0; i + 1 < prof.length; i++) { const P = ([h, d], e) => [e[0] + inn[0] * d, e[1] + h, e[2] + inn[2] * d]; q.push(quad(P(prof[i], a), P(prof[i], b), P(prof[i + 1], b), P(prof[i + 1], a))); } for (const g of q) if (g.n[0][0] * inn[0] + g.n[0][2] * inn[2] < -1e-6 || (Math.abs(g.n[0][0] * inn[0] + g.n[0][2] * inn[2]) < 1e-6 && g.n[0][1] < 0 !== (a[1] > 40))) { g.t = g.t.map(([i, j, k]) => [i, k, j]); g.n = g.n.map((n) => n.map((x) => -x)); } return merge(q); };
// myk pute: avrundet topp som holder seg på gangflaten, og rette sider ned
const cush = (a, b, { r = 0.6, puff = 0.03, seed = 1, y0 = a[1], nx = 8, nz = 8 } = {}) => {
  const D = [0, 0.06, 0.2, 0.45, 0.75, 1].map((k) => k * r), ax = (lo, hi, n) => [...D.map((d) => lo + d), ...Array.from({ length: n }, (_, i) => lerp(lo + r, hi - r, (i + 1) / (n + 1))), ...D.map((d) => hi - d).reverse()], X = ax(a[0], b[0], nx), Z = ax(a[2], b[2], nz), f = (v, l) => { const d = Math.min(v - l[0], l[l.length - 1] - v); return d >= r ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2)); };
  const top = grid(X.length - 1, Z.length - 1, (u, v) => { const x = X[Math.round(u * (X.length - 1))], z = Z[Math.round(v * (Z.length - 1))], k = f(x, X) * f(z, Z); return [x, b[1] - r + r * k + (noise(x * 0.55 + seed * 9, z * 0.55) - 0.6) * puff * 2 * k, z]; }, { flip: true });
  return merge([top, box([a[0], y0, a[2]], [b[0], b[1] - r, b[2]], { r: 0.25, n: 2, skip: '+y' })]);
};
const ring = (x0, x1, z0, z1, y, r = 0.35) => { const p = []; for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180], [x1 - r, z0 + r, 270]]) for (let i = 0; i <= 3; i++) { const t = (a + i * 30) * Math.PI / 180; p.push([cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]); } return p; };

export function build(put, L) {
  const R = rng(31), B = Object.fromEntries(L.boxes.map((b) => [b.id, b])), A = (id, g, cell, o = {}) => put(g, id, 'atlas', { cell, d: 7, ...o });
  const W = (id, mat, a, b, al = 'x', o = {}) => put(box(a, b, { r: o.r ?? 0.1, n: o.n ?? 1, skip: o.skip || '' }), id, mat, { d: o.d ?? 7, s: o.s || [13, 6.5], al });
  // ---------- rommet ----------
  const G = (x0, x1, z0, z1) => put(quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]), 'gulv', 'gulv', { d: 7.5, s: 26, off: [0.2, 0.1], al: 'u' });
  G(-67, -65, -28, 28); G(-65, -28, -28, -14); G(-65, -28, 24, 28); G(-28, 4, -28, 28); G(4, 36, -28, 28); G(36, 67, -28, 28);
  const V = { s: [24, 12], off: [0.1, 0.04] }, N = (x0, x1, y0, y1, d = 4) => put(quad([x0, y0, -28], [x1, y0, -28], [x1, y1, -28], [x0, y1, -28]), 'vegg_n', 'vegg', { d, ...V });
  N(-67, 12, 0, 21); N(-67, 12, 39, 52, 2.5); N(-67, -59, 21, 39); N(-39, -18, 21, 39); N(12, 67, 0, 52);   // hele høyden ved tv-en: ingen skjøt i tapetet
  put(quad([67, 0, 28], [-67, 0, 28], [-67, 52, 28], [67, 52, 28]), 'vegg_s', 'vegg', { d: 2.6, ...V }); put(quad([-67, 0, 28], [-67, 0, -28], [-67, 52, -28], [-67, 52, 28]), 'vegg_v', 'vegg', { d: 3, ...V }); put(quad([67, 0, -28], [67, 0, 28], [67, 52, 28], [67, 52, -28]), 'vegg_o', 'vegg', { d: 3, ...V });
  put(quad([-67, 52, -28], [67, 52, -28], [67, 52, 28], [-67, 52, 28]), 'tak', 'tak', { d: 1.8, s: 14 });
  const FOT = [[0, 0.7], [0.3, 0.55], [0.32, 0.42], [2.4, 0.42], [2.6, 0.5], [2.9, 0.34], [3.2, 0]], TAK = [[0, 1.6], [0.3, 1.4], [0.9, 0.55], [1.5, 0.3], [2, 0]].map(([h, d]) => [-h, d]);
  const LS = { d: 5, s: 9, al: 'x' }, LZ = { d: 5, s: 9, al: 'z' };
  for (const [x0, x1] of [[-67, -25], [-22.6, 67]]) { put(sweep(FOT, [x0, 0, -28], [x1, 0, -28], [0, 0, 1]), 'list', 'hvit', LS); put(sweep(FOT, [x0, 0, 28], [x1, 0, 28], [0, 0, -1]), 'list', 'hvit', LS); put(sweep(TAK, [x0, 52, -28], [x1, 52, -28], [0, 0, 1]), 'list', 'hvit', { ...LS, d: 3 }); put(sweep(TAK, [x0, 52, 28], [x1, 52, 28], [0, 0, -1]), 'list', 'hvit', { ...LS, d: 3 }); }
  for (const [x, s] of [[-67, 1], [67, -1]]) { put(sweep(FOT, [x, 0, -28], [x, 0, 28], [s, 0, 0]), 'list', 'hvit', LZ); put(sweep(TAK, [x, 52, -28], [x, 52, 28], [s, 0, 0]), 'list', 'hvit', { ...LZ, d: 3 }); }
  // ---------- vinduer: ramme, sprosse, gerikt, karm, gardiner ----------
  for (const [x0, x1, c] of [[-18, 12, [[-22.2, -16.6], [10.6, 16.2]]], [-59, -39, [[-63.4, -57.8], [-40.2, -34.6]]]]) {
    const P = (a, b, al, o = {}) => W('vindu', 'hvit', a, b, al, { r: 0.1, d: 6, s: 9, ...o }), m = (x0 + x1) / 2;
    P([x0, 21, -28.8], [x1, 21.7, -27.9], 'x'); P([x0, 38.3, -28.8], [x1, 39, -27.9], 'x'); for (const x of [x0, x1 - 0.7]) P([x, 21.6, -28.8], [x + 0.7, 38.4, -27.9], 'y'); P([m - 0.35, 21.6, -28.7], [m + 0.35, 38.4, -28], 'y'); P([x0 + 0.6, 32.6, -28.6], [x1 - 0.6, 33, -28.1], 'x');
    for (const x of [x0 - 1.5, x1 + 0.02]) P([x, 20.9, -28], [x + 1.48, 40.5, -27.45], 'y', { skip: '-z', n: 2 }); P([x0 - 1.7, 39, -28], [x1 + 1.7, 40.8, -27.3], 'x', { skip: '-z', n: 2 }); P([x0 - 2, 20.2, -28.6], [x1 + 2, 20.95, -27.2], 'x', { r: 0.18, n: 2 }); P([x0 - 1.4, 18.9, -28], [x1 + 1.4, 20.2, -27.5], 'x', { skip: '-z' });
    for (const [a, b] of c) { const h = b - a, sd = a; put(grid(44, 6, (u, v) => { const w = 1 - 0.1 * Math.sin(v * Math.PI), x = (a + b) / 2 + (u - 0.5) * h * w; return [x, lerp(17.6, 42, v), -26.55 + Math.sin(u * 40 + sd) * (0.42 - v * 0.12) + (noise(u * 9, v * 3 + sd) - 0.5) * 0.25]; }), 'gardin', 'gardin', { d: 3.5, s: 7 }); }
    const rx0 = c[0][0] - 1, rx1 = c[1][1] + 1; put(tube([[rx0, 42.2, -26.55], [rx1, 42.2, -26.55]], 0.28, 8, { caps: true }), 'gardin', 'messing', { d: 4 }); for (const x of [rx0, rx1]) put(sphere([x, 42.2, -26.55], 0.6, 10, 6), 'gardin', 'messing', { d: 4 }); for (const x of [rx0 + 1.2, rx1 - 1.2]) put(box([x - 0.15, 41.9, -28], [x + 0.15, 42.4, -26.7], { r: 0.05 }), 'gardin', 'messing', { d: 4 });
  }
  // ---------- skyvedøra: fire malte paneldører ----------
  for (let i = 0; i < 4; i++) {
    const z0 = -28 + i * 14, z1 = z0 + 13.94, P = (a, b, al, o = {}) => W('d1', 'dor', a, b, al, { r: 0.12, s: 9, d: 4, ...o }); P([-24.3, 0.1, z0], [-23.3, 51.9, z1], 'y', { r: 0.02, skip: '-y+y', d: 3 });
    for (const [a, c, k] of [[-25, -24.2, '+x'], [-23.4, -22.6, '-x']]) {
      for (const [y0, y1] of [[0.05, 3.2], [20, 22.2], [36, 38], [49, 51.95]]) P([a, y0, z0 + 2], [c, y1, z1 - 2], 'z', { skip: k + '-z+z' }); for (const z of [z0, z1 - 2.1]) P([a, 0.05, z], [c, 51.95, z + 2.1], 'y', { skip: k, n: 2 });
      for (const [y0, y1] of [[4.2, 19], [23.2, 35], [39, 48]]) P([a + (k === '+x' ? 0.25 : 0), y0, z0 + 3.1], [c - (k === '+x' ? 0 : 0.25), y1, z1 - 3.1], 'y', { r: 0.22, n: 2, skip: k });
      const x = k === '+x' ? -25.02 : -22.58, s = k === '+x' ? -1 : 1, z = i & 1 ? z0 + 1.05 : z1 - 1.05; put(knott([x, 14, z], [[0.85, 0], [0.8, 0.12], [0.45, 0.16], [0.4, 0.5], [0.8, 0.75], [0.85, 1], [0.6, 1.25], [0, 1.35]], 14, 0, s), 'd1', 'messing', { d: 6 });
    }
  }
  W('list', 'hvit', [-25.4, 51, -28], [-22.2, 52, 28], 'z', { r: 0.12, d: 2.5, s: 9, skip: '+y-z+z' });
  // ---------- sofa ----------
  {
    const S = (id, g, o) => put(g, id, 'sofa', { d: 7, s: 7, ...o }), e = 0.32, legs = (id, l) => { for (const [x, z] of l) A(id, lathe([x, 0, z], [[0.34, 0], [0.4, 0.2], [0.55, 1.75]], 10), 'tre_mork'); };
    S('sofa', box([-14.6, 1.6, -24], [2 + e, 5.2, -8 + e], { r: 0.4, n: 2, skip: '-x-z' })); legs('sofa', [[1, -9], [-13.6, -9], [1, -23]]);
    S('sofa', cush([-15.3, 5.15, -24.8], [-6.24, 8, -8 + e], { seed: 2 })); S('sofa', cush([-6.26, 5.15, -24.8], [2 + e, 8, -8 + e], { seed: 5 })); S('sofa', box([-6.75, 5.2, -24], [-5.75, 7.95, -7.95], { r: 0.1, skip: '-y-z' }));
    for (const [a, b] of [[-14.5, -6.28], [-6.22, 2 + e]]) A('sofa', tube([[a + 0.4, 7.36, -8 + e + 0.02], [b - 0.4, 7.36, -8 + e + 0.02], [b - 0.08, 7.36, -8 + e - 0.12], [b + 0.02, 7.36, -8 + e - 0.5], [b + 0.02, 7.36, -23.8]].slice(0, b > 0 ? 5 : 2), 0.1, 6), 'pipe', { d: 5 });
    S('sofa_rygg', cush([-17 - e, 1.6, -28.7], [2 + e, 16, -24 + e], { seed: 7, nx: 14, nz: 2, r: 0.6 })); legs('sofa_rygg', [[1, -27], [-16, -27]]);
    for (const [a, b] of [[-14.5, -6.35], [-6.15, 1.9]]) { S('sofa_rygg', grid(12, 10, (u, v) => { const f = (t) => Math.sqrt(Math.max(0, 1 - (2 * Math.abs(t - 0.5)) ** 6)), k = f(u) * f(v), x = lerp(a, b, u), y = lerp(8, 15.35, v); let q = 0; for (const X of [0.28, 0.72]) for (const Y of [0.34, 0.7]) q += Math.exp(-(((u - X) * (b - a)) ** 2 + ((v - Y) * 7.3) ** 2) / 0.5); return [x, y, -24 + e - 0.35 + 0.62 * k - 0.24 * q]; })); for (const X of [0.28, 0.72]) for (const Y of [0.34, 0.7]) S('sofa_rygg', sphere([lerp(a, b, X), lerp(8, 15.35, Y), -23.74], 0.24, 8, 5, [1, 1, 0.6]), { d: 5 }); }
    S('sofa_arm', cush([-17 - e, 1.6, -24.9], [-14.6 + e, 11.2, -8 + e], { seed: 9, nx: 2, nz: 10, r: 0.6 })); legs('sofa_arm', [[-16, -9]]);
    A('sofa_arm', tube([[-16.9, 10.5, -7.73], [-16.5, 10.85, -7.73], [-15.1, 10.85, -7.73], [-14.7, 10.5, -7.73], [-14.7, 2.3, -7.73], [-15, 2, -7.73], [-16.6, 2, -7.73], [-16.9, 2.3, -7.73]], 0.1, 6, { closed: true }), 'pipe', { d: 5 });
    for (const [id, c, sd] of [['pute_1', 'pute_gul', 3], ['pute_2', 'pute_blaa', 4]]) { const b = B[id], k = 0.28; A(id, cush([b.min[0] - k, b.min[1], b.min[2] - k], [b.max[0] + k, b.max[1], b.max[2] + k], { r: 0.58, seed: sd, puff: 0.035 }), c, { px: 23 }); A(id, tube(ring(b.min[0] - k - 0.02, b.max[0] + k + 0.02, b.min[2] - k - 0.02, b.max[2] + k + 0.02, b.max[1] - 0.62), 0.1, 6, { closed: true }), 'pipe', { d: 5 }); }
  }
  // ---------- bøker å klatre på ----------
  const bok = (id, a, b, c, rygg) => {                                       // permer, rygg mot +z, sider av papir
    const s = (q, o = {}) => A(id, q, c, { d: 8, ...o }); s(box(a, [b[0], a[1] + 0.2, b[2]], { r: 0.06 })); s(box([a[0], b[1] - 0.2, a[2]], b, { r: 0.07, n: 2 })); s(box([a[0], a[1] + 0.04, b[2] - 0.35], [b[0], b[1] - 0.04, b[2]], { r: 0.1, n: 1 }));
    A(id, box([a[0] + 0.22, a[1] + 0.18, a[2] + 0.2], [b[0] - 0.22, b[1] - 0.18, b[2] - 0.3], { r: 0.02, skip: '+y-y+z' }), 'sider', { fit: true }); const w = b[0] - a[0], h = b[1] - a[1], z = b[2] + 0.012, g = (x0, x1, y0, y1, cell, o) => A(id, pic([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]), cell, o);
    for (const k of [0.1, 0.14, 0.86, 0.9]) g(a[0] + w * k - 0.05, a[0] + w * k + 0.05, a[1] + 0.1, b[1] - 0.1, 'gull'); g(a[0] + w * 0.25, a[0] + w * 0.75, a[1] + h * 0.22, a[1] + h * 0.78, rygg, { fit: true });
    for (const [x0, x1, z0, z1] of [[a[0] + 0.5, b[0] - 0.5, a[2] + 0.5, a[2] + 0.62], [a[0] + 0.5, b[0] - 0.5, b[2] - 1, b[2] - 0.88]]) A(id, pic([x0, b[1] + 0.012, z1], [x1, b[1] + 0.012, z1], [x1, b[1] + 0.012, z0], [x0, b[1] + 0.012, z0]), 'gull');
  };
  bok('bok_1', [-13.4, 0, 2.02], [-5.4, 2.4, 8], 'r4', 'bokrygg1'); bok('bok_2', [-13.3, 0, -2.98], [-5.5, 2.4, 2], 'r8', 'bokrygg2'); bok('bok_2', [-13.4, 2.4, -2.98], [-5.4, 4.8, 2], 'r3', 'bokrygg1'); bok('bok_3', [-13.4, 0, -7.98], [-5.4, 2.4, -3], 'r2', 'bokrygg2'); bok('bok_3', [-13.2, 2.4, -7.98], [-5.6, 4.8, -3], 'r6', 'bokrygg2'); bok('bok_3', [-13.4, 4.8, -7.98], [-5.4, 7.2, -3], 'r5', 'bokrygg1');
  { const P = (a, b, o) => A('gap_bok', box(a, b, { r: 0.06, ...o }), 'r2', { d: 8 }); P([8.8, 0, -16], [9, 8, -12]); P([9.8, 0, -16], [10, 8, -12]); P([8.84, 0.02, -12.25], [9.96, 7.98, -12], { r: 0.1 }); A('gap_bok', box([8.95, 0.1, -15.9], [9.85, 7.93, -12.2], { r: 0.02, skip: '+z' }), 'sider', { fit: true, d: 8 }); }
  // ---------- sofabord og spill ----------
  {
    const P = (a, b, al, o) => W('bord', 'eik', a, b, al, o), t = 18 / 4; for (let i = 0; i < 4; i++) P([14, 7.05, -24 + i * t + 0.01], [33, 8, -24 + (i + 1) * t - 0.01], 'x', { r: 0.09, n: 2, d: 9 }); P([14.01, 7.2, -23.99], [32.99, 7.9, -6.01], 'x', { r: 0.02, d: 4 });
    P([15, 5.6, -23.1], [32, 7, -22.6], 'x', { skip: '+y', d: 5 }); P([15, 5.6, -7.4], [32, 7, -6.9], 'x', { skip: '+y' }); P([14.8, 5.6, -23], [15.3, 7, -7], 'z', { skip: '+y' }); P([31.7, 5.6, -23], [32.2, 7, -7], 'z', { skip: '+y' });
    for (const x of [15.3, 31.7]) for (const z of [-22.7, -7.3]) put(lathe([x, 0, z], [[0.01, 0], [0.45, 0], [0.55, 0.3], [0.4, 0.7], [0.5, 1.4], [0.78, 2.6], [0.84, 3.6], [0.6, 4.4], [0.42, 4.7], [0.7, 4.95], [0.7, 5.2], [0.5, 5.4], [0.85, 5.6], [0.85, 7.05]], 14), 'bord', 'valnott', { d: 7, s: [8, 4], al: 'v' });
    A('spilleske', box([23.15, 8, -23.05], [31.85, 8.8, -16.95], { r: 0.05, skip: '-y+y' }), 'krem'); A('spilleske', box([23, 8.4, -23.2], [32, 9.39, -16.8], { r: 0.08, n: 2 }), 'rod'); A('spilleske', pic([23.15, 9.402, -16.95], [31.85, 9.402, -16.95], [31.85, 9.402, -23.05], [23.15, 9.402, -23.05]), 'spill_lokk', { fit: true, d: 9 });
  }
  // ---------- skap i trapp ----------
  const books = (id, ax, u0, u1, y, hm, f, dep, s) => {                     // bøker på rad; f: fremsiden, s: retningen ut av hylla
    let u = u0 + 0.12; while (u < u1 - 0.5) {
      const w = 0.5 + R() * 0.55, h = hm * (0.7 + 0.26 * R()), n = 1 + Math.floor(R() * 8), F = f - s * R() * 0.3, v = Math.min(u + w, u1 - 0.05); if (R() < 0.07) { u += w * 1.3; continue; }
      const g = ax === 'x' ? box([u, y, F - dep], [v, y + h, F], { r: 0.05, skip: '-y-z' }) : box([Math.min(F, F - s * dep), y, u], [Math.max(F, F - s * dep), y + h, v], { r: 0.05, skip: '-y' + (s < 0 ? '+x' : '-x') }); A(id, g, 'r' + n, { d: 6 });
      const e = F + s * 0.008, a = u + 0.05, b = v - 0.05; A(id, ax === 'x' ? pic([a, y + 0.05, e], [b, y + 0.05, e], [b, y + h - 0.06, e], [a, y + h - 0.06, e]) : s < 0 ? pic([e, y + 0.05, a], [e, y + 0.05, b], [e, y + h - 0.06, b], [e, y + h - 0.06, a]) : pic([e, y + 0.05, b], [e, y + 0.05, a], [e, y + h - 0.06, a], [e, y + h - 0.06, b]), 'rygg' + n, { fit: true, d: 8 }); u += w + 0.02;
    }
  };
  const knob = (id, p, ax, s) => A(id, knott(p, [[0.26, 0], [0.17, 0.12], [0.36, 0.28], [0.32, 0.44], [0, 0.5]], 10, ax, s), 'messing', { d: 6 });
  const cab = (id, mat, kind) => {                                           // front mot +z (n-hyllene) eller mot -x
    const { min: a, max: b } = B[id], z = id.startsWith('hylle_n'), t = 0.45, P = (p, q, al, o) => W(id, mat, p, q, al, { s: [12, 6], ...o }), H = b[1] - 1.5, n = Math.max(1, Math.round(H / 5.4)), h = H / n;
    P([a[0], b[1] - 0.55, a[2]], b, z ? 'z' : 'x', { r: 0.12, n: 2, d: 8 });
    if (z) {
      P([a[0], 0, a[2]], [b[0], 0.9, b[2] - 0.3], 'x', { d: 5 }); for (const x of [a[0], b[0] - t]) P([x, 0.5, a[2]], [x + t, b[1] - 0.5, b[2] - 0.1], 'y', { r: 0.06, skip: '+y' }); P([a[0] + 0.1, 0.5, a[2]], [b[0] - 0.1, b[1] - 0.5, b[2] - 5.4], 'y', { r: 0.02, skip: '-x+x-y+y-z', d: 5 });
      for (let i = 0; i < n; i++) { const y = 0.9 + i * h; P([a[0] + 0.2, y - 0.15, b[2] - 5.5], [b[0] - 0.2, y + 0.2, b[2] - 0.35], 'x', { r: 0.05, skip: '-x+x-z', d: 6 }); if ((i + kind) % 3 === 2) { P([a[0] + t + 0.06, y + 0.28, b[2] - 0.9], [b[0] - t - 0.06, y + h - 0.22, b[2] - 0.25], 'x', { r: 0.1, n: 2, skip: '-z' }); P([a[0] + t + 0.6, y + 0.8, b[2] - 0.3], [b[0] - t - 0.6, y + h - 0.75, b[2] - 0.14], 'x', { r: 0.08, skip: '-z' }); knob(id, [(a[0] + b[0]) / 2, y + h * 0.53, b[2] - 0.16], 2, 1); } else books(id, 'x', a[0] + t, b[0] - t, y + 0.2, h - 0.6, b[2] - 1, 3.6, 1); }
    } else {
      P([a[0] + 0.3, 0, a[2]], [b[0], 0.9, b[2]], 'z', { d: 5 }); for (const q of [a[2], b[2] - t]) P([a[0] + 0.1, 0.5, q], [b[0], b[1] - 0.5, q + t], 'y', { r: 0.06, skip: '+y' }); P([a[0] + 5.4, 0.5, a[2] + 0.1], [b[0], b[1] - 0.5, b[2] - 0.1], 'y', { r: 0.02, skip: '+x-y+y-z+z', d: 5 });
      for (let i = 0; i < n; i++) { const y = 0.9 + i * h; P([a[0] + 0.35, y - 0.15, a[2] + 0.2], [a[0] + 5.5, y + 0.2, b[2] - 0.2], 'z', { r: 0.05, skip: '-z+z+x', d: 6 }); if ((i + kind) % 3 === 2) { P([a[0] + 0.25, y + 0.28, a[2] + t + 0.06], [a[0] + 0.9, y + h - 0.22, b[2] - t - 0.06], 'z', { r: 0.1, n: 2, skip: '+x' }); P([a[0] + 0.14, y + 0.8, a[2] + t + 0.7], [a[0] + 0.3, y + h - 0.75, b[2] - t - 0.7], 'z', { r: 0.08, skip: '+x' }); knob(id, [a[0] + 0.16, y + h * 0.53, (a[2] + b[2]) / 2], 0, -1); } else books(id, 'z', a[2] + t, b[2] - t, y + 0.2, h - 0.6, a[0] + 1, 3.6, -1); }
    }
  };
  cab('hylle_n1', 'valnott', 0); cab('hylle_n2', 'eik', 1); cab('hylle_n3', 'valnott', 0); cab('hylle_6', 'valnott', 0); cab('hylle_5', 'eik', 0); cab('hylle_4', 'valnott', 1);
  const chest = (id, mat, o = {}) => { const { min: a, max: b } = B[id] || o.b, P = (p, q, al, k) => W(id, mat, p, q, al, { s: [12, 6], ...k }); P([a[0], b[1] - 0.6, a[2]], b, 'z', { r: 0.12, n: 2, d: 8 }); P([a[0] + 0.12, 0, a[2] + 0.12], [b[0] - 0.02, b[1] - 0.5, b[2] - 0.12], 'y', { r: 0.06, skip: '-y+y', d: 6 }); P([a[0] + 0.04, 0, a[2] + 0.04], [b[0] - 0.02, 0.7, b[2] - 0.04], 'x', { r: 0.08, skip: '-y', d: 5 }); };
  chest('hylle_7', 'eik'); chest('maal', 'valnott'); W('maal', 'valnott', [58.5, 19.18, -23.5], [66.5, 19.215, -14.5], 'x', { r: 0.01, skip: '-y', d: 8 });
  // trinnene som bare finnes på Lett: lave kister med skuff
  for (const [id, mat, a, b] of [['hylle_1', 'eik', [50, 0, 21], [58, 2.4, 28]], ['hylle_2', 'valnott', [58, 0, 21], [67, 4.8, 28]], ['hylle_3', 'eik', [58, 0, 14], [67, 7.2, 21]]]) { chest(id, mat, { b: { min: a, max: b } }); const h = b[1]; if (id === 'hylle_3') { W(id, mat, [a[0] - 0.05, 1, a[2] + 0.6], [a[0] + 0.3, h - 1, b[2] - 0.6], 'z', { r: 0.1, n: 2, skip: '+x' }); knob(id, [a[0] - 0.04, h / 2, 17.5], 0, -1); } else if (id === 'hylle_1') W(id, mat, [a[0] + 0.5, 0.8, a[2] - 0.05], [b[0] - 0.5, h - 0.7, a[2] + 0.3], 'x', { r: 0.1, n: 2, skip: '+z' }); }
  // ---------- tv-benk med spiledører ----------
  {
    const P = (a, b, al, o) => W('tv_benk', 'valnott', a, b, al, { s: [12, 6], ...o }); P([33, 9.7, -24], [43, 10.4, -6], 'z', { r: 0.14, n: 2, d: 9 }); P([33.15, 1.5, -24], [42.9, 9.75, -6.7], 'z', { r: 0.06, skip: '+y', d: 6 });
    for (const x of [34, 42]) for (const z of [-22.5, -7.7]) A('tv_benk', lathe([x, 0, z], [[0.28, 0], [0.4, 1.6]], 10), 'tre_mork'); for (let i = 0; i < 22; i++) P([33.4 + i * 0.42, 1.9, -6.75], [33.7 + i * 0.42, 9.4, -6.3], 'y', { r: 0.07, skip: '-z', d: 5 });
    for (const x of [37.4, 38.6]) { A('tv_benk', tube([[x, 4.6, -6.3], [x, 4.7, -6.05], [x, 6.7, -6.05], [x, 6.8, -6.3]], 0.09, 6), 'messing', { d: 6 }); }
  }
  // ---------- tv: mørkt glass med et svakt speilbilde av vinduet ----------
  A('tv', box([32, 19, -28], [46, 30, -26.98], { r: 0.2, n: 2, skip: '-z' }), 'sort', { d: 6 }); A('tv_skjerm', pic([32.6, 19.6, -26.96], [45.4, 19.6, -26.96], [45.4, 29.4, -26.96], [32.6, 29.4, -26.96]), 'tv', { fit: true, d: 5 }); A('tv', box([38.6, 19.15, -27], [39.4, 19.3, -26.93], { r: 0.03, skip: '-z' }), 'graa');
  // ---------- bokveggen over trappa ----------
  {
    const P = (a, b, al, o) => W('bokhylle_bak', 'valnott', a, b, al, { s: [12, 6], d: 5, ...o }); P([66.2, 19.2, -24], [67, 40, 21], 'z', { r: 0.06, skip: '+x' });
    for (const y of [18.9, 28, 37]) P([63, y, -6.3], [66.4, y + 0.5, 21.3], 'z', { r: 0.1, n: 2, skip: '+x' }); for (const z of [-6.3, 7.3, 20.8]) P([63.1, 19.2, z], [66.4, 37.2, z + 0.5], 'y', { r: 0.06, skip: '+x' });
    for (const y of [19.4, 28.5]) for (const [a, b] of [[-5.8, 7.3], [7.8, 20.8]]) books('bokrygger', 'z', a, b, y, 8.3, 63.7, 2.4, -1);
    W('bokhylle_bak', 'valnott', [65.6, 21, -23], [66.3, 38.4, -15.4], 'y', { r: 0.15, n: 2, skip: '+x', d: 5 }); W('bokhylle_bak', 'valnott', [65.6, 21, -14.9], [66.3, 38.4, -7.3], 'y', { r: 0.15, n: 2, skip: '+x', d: 5 });
  }
  // ---------- teppe med frynser ----------
  {
    const x0 = -65, x1 = -28, z0 = -14, z1 = 24; put(grid(10, 10, (u, v) => [lerp(x0, x1, u), 0.004, lerp(z1, z0, v)], { uv: (u, v) => [u * 2, v * 2] }), 'teppe', 'teppe', { d: 9 });
    for (let i = 0; i < 260; i++) { const s = i < 130 ? -1 : 1, x = x0 + 0.12 + (i % 130) * 0.284, z = s < 0 ? z0 : z1, k = (R() - 0.5) * 0.3, e = z + s * (0.85 + R() * 0.25), q = s > 0 ? [[x + k, 0.02, e], [x + k + 0.15, 0.02, e], [x + 0.17, 0.03, z - 0.05], [x, 0.03, z - 0.05]] : [[x, 0.03, z + 0.05], [x + 0.17, 0.03, z + 0.05], [x + k + 0.15, 0.02, e], [x + k, 0.02, e]]; A('teppe', pic(...q), 'ull', { d: 4 }); }
  }
  // ---------- bilder, klokke, lampe ----------
  const frame = (c, w, h, to, cell) => { const t = 0.7, q = (a, b, d) => { const p = to(...a, 0), r = to(...b, d); return box(p.map((x, i) => Math.min(x, r[i])), p.map((x, i) => Math.max(x, r[i])), { r: 0.1, n: 1 }); }, F = (g, al) => put(g, 'pynt', 'valnott', { d: 5, s: [9, 4.5], al }); for (const s of [-1, 1]) { const y = s * (h / 2 + t / 2); F(q([c[0] - w / 2 - t, c[1] + y - t / 2], [c[0] + w / 2 + t, c[1] + y + t / 2], 0.45)); const x = c[0] + s * (w / 2 + t / 2); F(q([x - t / 2, c[1] - h / 2], [x + t / 2, c[1] + h / 2], 0.42), 'y'); } A('pynt', pic(to(c[0] - w / 2, c[1] - h / 2, 0.15), to(c[0] + w / 2, c[1] - h / 2, 0.15), to(c[0] + w / 2, c[1] + h / 2, 0.15), to(c[0] - w / 2, c[1] + h / 2, 0.15)), cell, { fit: true, d: 5 }); };
  const NV = (u, v, d) => [u, v, -28 + d], SV = (u, v, d) => [-u, v, 28 - d], WV = (u, v, d) => [-67 + d, v, -u]; frame([-28.9, 31], 9, 11.7, NV, 'kunst2'); frame([21.5, 31], 9, 9, NV, 'kunst1'); frame([-8, 27], 15, 10, SV, 'kunst3'); frame([10, 28], 9, 11.7, SV, 'kunst2'); frame([46, 27], 15, 10, SV, 'kunst3'); frame([0, 28], 11, 11, WV, 'kunst1');
  A('pynt', knott([-30, 33, 28], [[3.3, 0], [3.3, 0.35], [3.0, 0.45], [2.85, 0.3]], 28, 2, -1), 'tre_mork', { d: 5 }); A('pynt', pic([-27.15, 30.15, 27.72], [-32.85, 30.15, 27.72], [-32.85, 35.85, 27.72], [-27.15, 35.85, 27.72]), 'klokke', { fit: true, d: 5 });
  A('pynt', box([-20, 20.2, 27.8], [-18.2, 22.6, 28], { r: 0.1, n: 2, skip: '+z' }), 'hvit'); A('pynt', box([-19.65, 20.7, 27.68], [-18.55, 22.1, 27.85], { r: 0.08, skip: '+z' }), 'bryter', { fit: true });
  const c = [24, 32.4, -13]; put(tube([[24, 36, -13], [24, 52, -13]], 0.09, 6), 'pynt', 'messing', { d: 3 }); put(lathe([24, 52, -13], [[0.2, -1], [0.9, -0.7], [1.2, 0]], 14), 'pynt', 'messing', { d: 3 }); put(lathe(c, [[4.2, 0], [2.6, 2.2], [0.9, 3.7]], 28), 'pynt', 'skjerm', { d: 4, s: 5 }); put(sphere([24, 33.4, -13], 0.8, 10, 6), 'pynt', 'skjerm', { d: 4 }); for (const [r, y] of [[4.22, 0], [0.92, 3.7]]) put(tube(Array.from({ length: 28 }, (_, i) => [24 + Math.cos(i / 28 * 6.2832) * r, c[1] + y, -13 + Math.sin(i / 28 * 6.2832) * r]), 0.08, 5, { closed: true }), 'pynt', 'messing', { d: 3 });
}

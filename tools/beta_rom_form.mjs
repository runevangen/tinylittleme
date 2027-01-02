// Ny grafikk i Barnerommet (beta): formene, én ting per boks i brettet. 1 enhet = 5 cm. Se beta_rom.mjs.
import { box, grid, lathe, disc, sphere, tube, extrude, quad, merge, xf, rng, noise, clamp, smooth, lerp } from './beta_rom_geo.mjs';
import { ShapeUtils, Vector2 } from '../lib/three.module.min.js';
export const TEXTURES = {};
const M = (color, map, normalMap, roughness = 0.8, o = {}) => ({ color, ...(map ? { map } : {}), ...(normalMap ? { normalMap } : {}), roughness, metalness: 0, ...o });
const T = (n, w, h = w, srgb = false, repeat = true) => { TEXTURES[n] = { file: n + '.webp', w, h, srgb, repeat }; return n; };
T('gulv', 1024, 1024, true); T('gulv_n', 512); T('tre', 1024, 512, true); T('tre_n', 512); T('vegg', 1024, 512, true); T('vegg_n', 256); T('maling', 256, 256, true); T('maling_n', 256);
T('dyne', 512, 512, true); T('dyne_n', 512); T('vev', 512, 512, true); T('vev_n', 512); T('teppe', 1024, 1024, true, 'mirror'); T('teppe_n', 512); T('striper', 256, 128, true); T('atlas', 1024, 1024, true); T('atlas_r', 256);
const lin = (h) => [16, 8, 0].map((s) => { const c = ((h >> s) & 255) / 255; return +(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4); });
export const VIEW = { file: 'hage.webp', w: 512, h: 512 };      // utsikten bak ruta
export const MATERIALS = {
  gulv: M([1, 1, 1], 'gulv', 'gulv_n', 0.62), vegg: M([1, 1, 1], 'vegg', 'vegg_n', 0.92, { normalRepeat: [4, 2] }), tak: M(lin(0xf4efe4), null, 'vegg_n', 0.95, { normalRepeat: [4, 4] }),
  hvit: M(lin(0xf3ece0), 'maling', 'maling_n', 0.5, { normalScale: 0.6 }), roed: M(lin(0xd0503f), 'maling', 'maling_n', 0.5),
  eik: M(lin(0xeec48c), 'tre', 'tre_n', 0.6), valnott: M(lin(0xcc9160), 'tre', 'tre_n', 0.55),
  laken: M(lin(0xf6f0e3), null, 'dyne_n', 0.95), dyne: M([1, 1, 1], 'dyne', 'dyne_n', 0.95), puff: M(lin(0xe5793a), 'vev', 'vev_n', 0.95), gardin: M(lin(0xf0c048), 'vev', 'vev_n', 0.95, { doubleSide: true }), slor: M(lin(0xfdfbf5), 'striper', 'vev_n', 0.95, { doubleSide: true, normalScale: 0.5 }), teppe: M([1, 1, 1], 'teppe', 'teppe_n', 1, { normalRepeat: [4, 10 / 3] }),
  mynte: M(lin(0x8fdcb4), 'maling', null, 0.38), lego_r: M(lin(0xd8342c), 'maling', null, 0.25), lego_b: M(lin(0x2f78c4), 'maling', null, 0.25), lego_g: M(lin(0xf3bd2e), 'maling', null, 0.25), buss: M(lin(0x2fa35c), 'maling', null, 0.25),
  messing: M(lin(0xd9a94f), null, null, 0.3, { metalness: 0.9 }), skjerm: M(lin(0xfff0d4), 'vev', 'vev_n', 1, { emissive: [1, 0.55, 0.2], emissiveIntensity: 1.1, doubleSide: true }), atlas: M([1, 1, 1], 'atlas', null, 1, { roughnessMap: 'atlas_r' }),
};

export const WALK = Object.fromEntries(['gulv', 'bokstav_a', 'bokstav_b', 'lekekasse', 'dyne', 'pute', 'nattbord', 'krakk', 'skrivebord', 'bokstabel', 'vinduskarm', 'vegghylle', 'spilleske', 'klesskap', 'teppe', 'lego_2', 'lego_3', 'leketoybil'].map((k) => [k, {}]));
// hvor langt ut en ting får stikke (standard 0,155). Bare myk pynt, ting i høyden eller steder Tiny ikke kommer til.
export const LOOSE = { seng: 10, dyne: 0.3, pute: 0.19, krakk: 0.18, nattbord: 0.4, nattlampe: 1.6, skrivebord_side_s: 0.45, vinduskarm: 1.5, vegghylle: 2.4, blyantkopp: 0.9, teppe: 1.15, dor: 1.7, dorhandtak: 30, skapknott_1: 30, skrivebord: 0.75, bokstabel: 0.75, lekebotte_n: 6.1, lekebotte_s: 0.21, gardin: 2.4, lekekasse: 0.25, plakat_1: 0.8, plakat_2: 0.8, leketoybil: 0.2 };
const tri = (poly, holes) => ShapeUtils.triangulateShape(poly.map((p) => new Vector2(...p)), holes.map((h) => h.map((p) => new Vector2(...p))));
const arc = (cx, cy, r, a, b, n, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + ((b - a) * i) / n) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * ry]; });
const rrect = (w, h, r, n = 1) => [...arc(w / 2 - r, h / 2 - r, r, 0, 90, n), ...arc(-w / 2 + r, h / 2 - r, r, 90, 180, n), ...arc(-w / 2 + r, -h / 2 + r, r, 180, 270, n), ...arc(w / 2 - r, -h / 2 + r, r, 270, 360, n)];
const star = (r, k = 0.5, rot = 90) => Array.from({ length: 10 }, (_, i) => { const a = (rot + i * 36) * Math.PI / 180, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const LETTER = {                                                              // tykke, runde bokstaver, ca. 2 høye, om (0,0)
  A: [[[-0.98, -1], [-0.5, -1], [-0.34, -0.5], [0.34, -0.5], [0.5, -1], [0.98, -1], [0.3, 1], [-0.3, 1]], [[[-0.2, -0.1], [0, 0.56], [0.2, -0.1]]]],
  B: [[[-0.8, -1], ...arc(0.16, -0.44, 0.66, -90, 62, 6, 0.56), ...arc(0.1, 0.5, 0.58, -28, 90, 5, 0.5), [-0.8, 1]], [[[-0.34, -0.6], [-0.34, -0.2], ...arc(0.12, -0.4, 0.22, 90, -90, 4, 0.2)], [[-0.34, 0.24], [-0.34, 0.62], ...arc(0.06, 0.43, 0.2, 90, -90, 4, 0.19)]]],
  C: [[...arc(0.05, 0, 0.98, 48, 312, 12, 1), ...arc(0.05, 0, 0.5, 308, 52, 9, 0.52)], []],
};
// rette profiler (lister): prof = [[høyde, dybde], …] fra a til b; inn = retningen inn i rommet
const sweep = (prof, a, b, inn, up = 1) => { const q = []; for (let i = 0; i + 1 < prof.length; i++) { const P = ([h, d], e) => [e[0] + inn[0] * d, e[1] + h * up, e[2] + inn[2] * d], p = [P(prof[i], a), P(prof[i], b), P(prof[i + 1], b), P(prof[i + 1], a)]; const o = quad(...p); const mid = [inn[0], up * 0.3, inn[2]]; if (o.n[0][0] * mid[0] + o.n[0][1] * mid[1] + o.n[0][2] * mid[2] < 0) { o.t = o.t.map(([x, y, z]) => [x, z, y]); o.n = o.n.map((n) => n.map((v) => -v)); } q.push(o); } return merge(q); };
// bilde: hjørnene sett av den som ser på (nede venstre, nede høyre, oppe høyre, oppe venstre)
const pic = (a, b, c, d) => { const g = quad(a, b, c, d), w = Math.hypot(...b.map((x, i) => x - a[i])), h = Math.hypot(...d.map((x, i) => x - a[i])); g.lm = [[0, 0], [w, 0], [w, h], [0, h]]; return g; };
const rope = (pts, r, seg = 6) => tube(pts, r, seg);

export function build(put, L) {
  const R = rng(21), B = Object.fromEntries(L.boxes.map((b) => [b.id, b]));
  // ---------- rommet ----------
  put(quad([-30, 0, 28], [30, 0, 28], [30, 0, -28], [-30, 0, -28]), 'gulv', 'gulv', { d: 10, s: 20, off: [0.12, 0.03] });
  const V = { s: [12, 6], off: [0.1, 0.06] };
  put(quad([-30, 0, -28], [30, 0, -28], [30, 48, -28], [-30, 48, -28]), 'vegg_n', 'vegg', { d: 5, ...V }); put(quad([30, 0, 28], [-30, 0, 28], [-30, 48, 28], [30, 48, 28]), 'vegg_s', 'vegg', { d: 3.6, ...V });
  put(quad([-30, 0, 28], [-30, 0, -28], [-30, 48, -28], [-30, 48, 28]), 'vegg_v', 'vegg', { d: 5, ...V });
  put({ p: [[30, 0, -28], [30, 0, 28], [30, 48, 28], [30, 48, -28], [30, 21.6, -16], [30, 21.6, -2], [30, 38.4, -2], [30, 38.4, -16]], n: Array(8).fill([-1, 0, 0]), t: [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]] }, 'vegg_o', 'vegg', { d: 4.2, ...V });
  put(quad([-30, 48, -28], [30, 48, -28], [30, 48, 28], [-30, 48, 28]), 'tak', 'tak', { d: 3.4, s: 14 });
  const FOT = [[0, 0.62], [0.16, 0.6], [0.28, 0.46], [0.3, 0.36], [2.3, 0.36], [2.42, 0.44], [2.62, 0.44], [2.78, 0.3], [3.0, 0.2], [3.08, 0]], TAK = [[0, 1.5], [0.25, 1.5], [0.3, 1.3], [0.55, 0.8], [0.95, 0.45], [1.4, 0.3], [1.45, 0.16], [1.8, 0.16], [1.85, 0]], LS = { d: 5, s: 9, al: 'x' }, LZ = { d: 5, s: 9, al: 'z' };
  put(sweep(FOT, [-30, 0, -28], [30, 0, -28], [0, 0, 1]), 'list', 'hvit', LS); put(sweep(FOT, [-30, 0, -28], [-30, 0, 28], [1, 0, 0]), 'list', 'hvit', LZ); put(sweep(FOT, [30, 0, -28], [30, 0, 19], [-1, 0, 0]), 'list', 'hvit', LZ);
  put(sweep(FOT, [-30, 0, 28], [-7.6, 0, 28], [0, 0, -1]), 'list', 'hvit', LS); put(sweep(FOT, [11.6, 0, 28], [18, 0, 28], [0, 0, -1]), 'list', 'hvit', LS);
  for (const [a, b, i, o] of [[[-30, 48, -28], [30, 48, -28], [0, 0, 1], LS], [[-30, 48, 28], [30, 48, 28], [0, 0, -1], LS], [[-30, 48, -28], [-30, 48, 28], [1, 0, 0], LZ], [[30, 48, -28], [30, 48, 28], [-1, 0, 0], LZ]]) put(sweep(TAK, a, b, i, -1), 'list', 'hvit', { ...o, d: 3 });

  // ---------- seng: rammeverk, fotgavl med stolper, hodegavl ----------
  {
    const P = (g, al, d = 8) => put(g, 'seng', 'valnott', { d, s: [12, 6], al });
    P(box([-11.62, 2.1, -23.3], [-11.02, 6.9, 12.8], { r: 0.14, n: 2, skip: '-x-z+z' }), 'z'); P(box([-11.7, 6.65, -23.3], [-10.94, 7.2, 12.8], { r: 0.16, n: 2, skip: '-x-z+z' }), 'z'); P(box([-11.66, 2.0, -23.3], [-10.96, 2.5, 12.8], { r: 0.14, skip: '-x-z+z' }), 'z'); P(box([-11.9, 0, -23.3], [-11.4, 2.2, 12.8], { r: 0.02, skip: '-x-y-z+z' }), 'z', 5);
    const post = (x0, x1, z0, z1, h, ball, seg = 14) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2; P(box([x0, 0, z0], [x1, h, z1], { r: 0.16, n: 2, skip: '-y' }), 'y', 9); P(lathe([cx, h, cz], [[w * 0.98, 0], [w * 0.98, 0.14], [w * 0.62, 0.26], [w * 0.5, 0.42], [w * 0.62, 0.55]], seg), 'y'); P(sphere([cx, h + 0.5 + ball * 0.82, cz], ball, 14, 8), 'y', 9); };
    post(-12.55, -11.03, 12.62, 14.1, 7.9, 0.72); post(-29.95, -28.5, 12.62, 14.1, 7.9, 0.72); post(-12.45, -11.03, -24.3, -23.3, 15.4, 0.7); post(-29.95, -28.55, -24.3, -23.3, 15.4, 0.7);
    P(box([-28.6, 7.1, 13.55], [-12.45, 8.0, 14.12], { r: 0.2, n: 2, skip: '-x+x' }), 'x'); P(box([-28.6, 1.9, 13.5], [-12.45, 2.9, 14.05], { r: 0.14, n: 2, skip: '-x+x' }), 'x'); P(box([-28.6, 2.7, 13.4], [-12.45, 7.3, 13.72], { r: 0.02, skip: '-x+x-y+y-z' }), 'x');
    for (const x of [-25.4, -21.9, -18.4, -14.9]) P(box([x - 1.35, 2.75, 13.6], [x + 1.35, 7.25, 13.94], { r: 0.12, n: 2, skip: '-y+y-z' }), 'y'); P(box([-28.6, 0, 13.3], [-12.45, 2.1, 13.7], { r: 0.02, skip: '-x+x-y+y-z' }), 'x', 5);
    // hodegavl: buet topplist over stående bord
    P(box([-29.8, 6.7, -23.5], [-11.3, 7.12, 13.75], { r: 0.02, skip: '-x-y' }), 'z', 3);
    for (let i = 0; i < 7; i++) { const a = -28.5 + i * 2.29, top = 14.35 + Math.sin(((i + 0.5) / 7) * Math.PI) * 1.05; P(box([a + 0.02, 1, -24.05], [a + 2.27, top, -23.66], { r: 0.09, skip: '-y+y' }), 'y', 7); }
    P(grid(18, 6, (u, v) => { const x = lerp(-28.6, -12.4, u), bow = Math.sin(u * Math.PI) * 1.5, a = v * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x, 14.5 + bow * 0.75 + Math.sign(s) * Math.sqrt(Math.abs(s)) * (0.55 + bow * 0.25), -23.84 + Math.sign(c) * Math.sqrt(Math.abs(c)) * 0.3]; }, { closedV: true }), 'h');
    for (const z of [-20, -8, 4]) P(lathe([-11.02, 4.6, z], [[0.2, 0], [0.17, 0.05], [0, 0.06]], 10, { axis: 0 }), 'z');
  }
  // ---------- madrass, dyne, pute ----------
  {
    put(box([-29.65, 7, -23.66], [-11.24, 9.95, -12.5], { r: 0.24, n: 2, skip: '-y+z-x' }), 'dyne', 'laken', { d: 9, s: 6 });
    put(tube([[-29.5, 9.66, -23.56], [-11.5, 9.66, -23.56], [-11.3, 9.66, -23.4], [-11.24, 9.66, -12.6]].map(([x, y, z]) => [x + (x > -12 ? 0.03 : 0), y, z - (z < -23 ? 0.1 : 0)]), 0.07, 5), 'dyne', 'laken', { d: 8, s: 5 });
    put(box([-29.6, 7, -12.5], [-11.42, 9.7, 13.3], { r: 0.1, skip: '-x-y-z+y' }), 'dyne', 'laken', { d: 5, s: 6 });                     // madrassen under dynen (så fotenden er tett)
    const X0 = -29.9, XE = -11.6, RX = 0.36, Z0 = -14.9, ZE = 13.34, RZ = 0.42, quilt = (s, z) => { const a = Math.abs(Math.sin((s * Math.PI) / 3.7)), b = Math.abs(Math.sin((z * Math.PI) / 3.55)); return Math.pow(Math.min(a, b), 0.45); };
    // s = avstand langs tverrsnittet (fra veggen, over kanten og ned siden)
    const sect = (s, z, lift) => { const T0 = XE - X0, A = RX * Math.PI / 2; if (s <= T0) return [X0 + s, 10 + lift, 0]; if (s <= T0 + A) { const a = (s - T0) / RX; return [XE + Math.sin(a) * (RX + lift), 10 - RX + Math.cos(a) * (RX + lift), a / (Math.PI / 2)]; } return [XE + RX + lift, 10 - RX - (s - T0 - A), 1]; };
    const hang = (z) => 2.12 + 0.12 * Math.sin(z * 0.62 + 0.5) + 0.16 * (noise(z * 0.45, 3) - 0.5), SS = [...Array.from({ length: 26 }, (_, i) => (i / 25) * (XE - X0)), ...[0.25, 0.5, 0.75, 1].map((k) => XE - X0 + k * RX * Math.PI / 2)], nh = 6;
    const ZZ = [...Array.from({ length: 38 }, (_, i) => lerp(Z0, ZE, i / 37)), ...[0.33, 0.66, 1].map((k) => ZE + k)];
    const duv = (ns, nz, f) => grid(ns, nz, (u, v) => f(Math.round(u * ns), Math.round(v * nz)), { flip: true, uv: (u, v, p) => { const i = Math.round(u * ns), s = i < SS.length ? SS[i] : SS[SS.length - 1] + ((i - SS.length + 1) / nh) * 2.2; return [s / 10.5, v * 2.72]; } });
    put(duv(SS.length - 1 + nh, ZZ.length - 1, (i, j) => {
      const zi = ZZ[j], down = zi > ZE ? zi - ZE : 0, z = down ? ZE + Math.sin(down * Math.PI / 2) * RZ : zi, sh = hang(zi) - 0.3 * smooth(-11.9, -12.3, zi), s = i < SS.length ? SS[i] : SS[SS.length - 1] + ((i - SS.length + 1) / nh) * sh, side = smooth(XE - X0, XE - X0 + 1.4, s), t = clamp((s - SS[SS.length - 1]) / sh);
      const q = quilt(s + 0.6, zi + 1.2), fold = Math.sin(zi * 1.55 + Math.sin(zi * 0.6) * 1.3) * 0.05 * t + (noise(zi * 1.3, s * 0.5) - 0.5) * 0.05 * side, lift = lerp(-0.085 + q * 0.1 + (noise(s * 0.8, zi * 0.8) - 0.5) * 0.025, -0.03 + q * 0.08 + fold, side) - smooth(-11.5, -12, zi) * lerp(0.05, 0.1, side);
      let [x, y] = sect(s, zi, lift); if (i === SS.length - 1 + nh) x -= 0.06; const hj = i <= 25 ? 1 : Math.max(0, 1 - (i - 25) / 4); if (down) y -= hj * (1 - Math.cos(down * Math.PI / 2)) * RZ + hj * Math.max(0, down - 0.66) * 8; if (down === 1 && t && x > -11.75) x = -11.75;                     // endeflate mot sør, og sidefolden lukkes inn mot sengen
      return [x, Math.max(y, down && !t ? 7.3 : 0), Math.min(z + side * 0.1 * Math.sin(s * 3), t ? lerp(13.76, 12.45, smooth(0, 0.35, t)) + (zi - ZE) * 0.02 : 99)];
    }), 'dyne', 'dyne', { d: 8.5 });
    put(tube(Array.from({ length: 30 }, (_, i) => { const z = lerp(-11.9, 12.3, i / 29), sh = hang(z), [x, y] = sect(SS[SS.length - 1] + sh, z, Math.sin(z * 1.55 + Math.sin(z * 0.6) * 1.3) * 0.05 + 0.02); return [x - 0.02, y + 0.03, z]; }), 0.07, 5), 'dyne', 'laken', { d: 7, s: 6 });                       // kantbånd
    // lakenkanten brettet over dynen
    const BZ = [-15.25, -15.2, -14.9, -14.2, -13.3, -12.5, -11.95, -11.7, -11.66], BH = [-0.16, -0.03, 0.02, 0.03, 0.03, 0.03, 0.02, -0.03, -0.16];
    put(grid(SS.length - 1 + 5, BZ.length - 1, (u, v) => { const i = Math.round(u * (SS.length + 4)), j = Math.round(v * (BZ.length - 1)), z = BZ[j], sh = hang(-13) - 0.25, s = i < SS.length ? SS[i] : SS[SS.length - 1] + ((i - SS.length + 1) / 5) * sh, side = smooth(XE - X0, XE - X0 + 1.4, s), w = (noise(s * 0.7, z * 1.5) - 0.5), [x, y] = sect(s, z, BH[j] + side * (0.08 + w * 0.06) - 0.02 * Math.abs(w)); return [x, y, z + (noise(s * 0.5, j > 4 ? 8 : 2) - 0.5) * 0.35]; }, { flip: true }), 'dyne', 'laken', { d: 9, s: 6 });
    // pute
    const b = B.pute, e = 0.15, pw = 0.34, D = [0, 0.025, 0.08, 0.18, 0.34], ax = (lo, hi, n) => [...D.map((d) => lo + d), ...Array.from({ length: n }, (_, i) => lerp(lo + 0.34, hi - 0.34, (i + 1) / (n + 1))), ...D.map((d) => hi - d).reverse()], x = ax(b.min[0] - e, b.max[0] + e, 9), z = ax(b.min[2] - e, b.max[2] + e, 5);
    const pf = (v, l) => { const d = Math.min(v - l[0], l[l.length - 1] - v); return d >= pw ? 1 : Math.sqrt(1 - (1 - d / pw) ** 2); };
    for (const s of [1, -1]) { const xs = s > 0 ? x : [...x.slice(0, 5), ...x.slice(-5)], zs = s > 0 ? z : [...z.slice(0, 5), ...z.slice(-5)]; put(grid(xs.length - 1, zs.length - 1, (u, v) => { const X = xs[Math.round(u * (xs.length - 1))], Z = zs[Math.round(v * (zs.length - 1))], h = pf(X, x) * pf(Z, z); return [X, 11 + s * h * (s > 0 ? 0.995 + 0.03 * (noise(X * 0.5, Z * 0.5) - 0.6) - 0.05 * smooth(3, 0, Math.hypot((X + 20.6) * 0.6, Z + 19.2)) : 1), Z]; }, { flip: s > 0 }), 'pute', 'laken', { d: 9, s: 7 }); }
    const c = []; for (const [cx, cz, a] of [[b.max[0] - 0.1, b.max[2] - 0.1, 0], [b.min[0] + 0.1, b.max[2] - 0.1, 90], [b.min[0] + 0.1, b.min[2] + 0.1, 180], [b.max[0] - 0.1, b.min[2] + 0.1, 270]]) { const n = a % 180 ? 6 : 9, p = arc(cx, cz, 0.21, a, a + 90, 3); c.push(...p.map(([X, Z]) => [X, 11, Z])); void n; }
    put(tube(c, 0.07, 6, { closed: true }), 'pute', 'laken', { d: 8, s: 5 });
  }
  // ---------- nattbord ----------
  {
    const P = (g, al, d = 8) => put(g, 'nattbord', 'valnott', { d, s: [11, 5.5], al });
    P(box([-10.72, 11.78, -24.1], [-2.48, 12.4, -16.28], { r: 0.2, n: 2 }), 'x', 9); P(box([-10.56, 11.42, -23.95], [-2.64, 11.85, -16.44], { r: 0.12, skip: '+y-y' }), 'x');
    P(box([-10.4, 1.7, -23.9], [-2.9, 11.5, -16.95], { r: 0.05, skip: '-y+y' }), 'y', 6); P(box([-10.15, 0, -23.7], [-3.05, 1.8, -16.85], { r: 0.02, skip: '-y+y' }), 'x', 5);
    for (const [x0, x1] of [[-10.58, -9.72], [-3.48, -2.62]]) for (const [z0, z1] of [[-17.35, -16.44], [-24, -23.1]]) P(box([x0, 1.3, z0], [x1, 11.45, z1], { r: 0.1, skip: '+y' }), 'y');
    for (const x of [-10.15, -3.05]) for (const z of [-16.9, -23.55]) P(lathe([x, 0, z], [[0.24, 0], [0.27, 0.08], [0.32, 0.5], [0.45, 1.0], [0.47, 1.2], [0.4, 1.32]], 12), 'y');
    for (const y of [1.55, 6.36, 11.05]) { P(box([-9.8, y, -17.1], [-3.4, y + 0.42, -16.5], { r: 0.07, skip: '-x+x' }), 'x'); for (const [a, c] of [[-2.95, -2.7], [-10.5, -10.25]]) P(box([a, y, -23.2], [c, y + (y > 10 ? 0.42 : 0.7), -17.2], { r: 0.07, skip: '-z+z' + (a > -5 ? '-x' : '+x') }), 'z'); }
    for (const y of [2.08, 6.88]) { P(box([-9.66, y, -17.1], [-3.54, y + 4.06, -16.56], { r: 0.12, n: 2, skip: '-z' }), 'x', 9); P(box([-9.0, y + 0.62, -16.7], [-4.2, y + 3.44, -16.44], { r: 0.13, skip: '-z' }), 'x', 9); put(lathe([-6.6, y + 2.03, -16.45], [[0.46, 0], [0.44, 0.06], [0.18, 0.09], [0.15, 0.2], [0.3, 0.27], [0.33, 0.35], [0.24, 0.42], [0, 0.45]], 14, { axis: 2 }), 'nattbord', 'messing', { d: 8 }); }
  }
  // ---------- nattlampe ----------
  {
    const c = [-8.4, 12.4, -22];
    put(lathe(c, [[1.06, 0], [1.1, 0.12], [1.0, 0.24], [0.52, 0.42], [0.5, 0.56], [0.86, 0.95], [1.02, 1.42], [0.94, 1.86], [0.56, 2.22], [0.34, 2.36]], 18), 'nattlampe', 'atlas', { cell: 'keramikk', d: 9 }); put(lathe(c, [[1.035, 1.3], [1.06, 1.36], [1.06, 1.5], [1.03, 1.56]], 18), 'nattlampe', 'atlas', { cell: 'keramikk_m', d: 8 }); put(lathe(c, [[0.36, 2.32], [0.38, 2.46], [0.22, 2.52], [0.2, 3.1]], 12), 'nattlampe', 'atlas', { cell: 'keramikk_m', d: 8 });
    put(lathe(c, [[1.78, 2.62], [1.5, 3.55], [1.16, 4.9]], 20), 'nattlampe', 'skjerm', { d: 7, s: 4 }); put(sphere([c[0], 15.9, c[2]], 0.42, 8, 5), 'nattlampe', 'skjerm', { d: 5 });
    for (const [r, h] of [[1.79, 2.62], [1.165, 4.9]]) put(tube(arc(c[0], c[2], r, 0, 342, 19).map(([x, z]) => [x, c[1] + h, z]), 0.055, 4, { closed: true }), 'nattlampe', 'atlas', { cell: 'keramikk_m', d: 6 });
    for (let i = 0; i < 6; i++) put(sphere([c[0] + 0.75, 15.0 - i * 0.16, c[2] + 0.75], i === 5 ? 0.11 : 0.05, 5, 3), 'nattlampe', 'atlas', { cell: 'gul', d: 6 });
  }
  // ---------- lekebøtte ----------
  {
    const G = (id, a, b, o = {}) => put(box(a, b, { r: 0.08, ...o }), id, 'mynte', { d: o.d || 7, s: 9 }), rib = (id, ax, at, lo, hi, n) => { for (let i = 0; i < n; i++) { const m = lerp(lo, hi, (i + 0.5) / n), w = 0.2; G(id, ax ? [m - w, 0.7, at[0]] : [at[0], 0.7, m - w], ax ? [m + w, 7.1, at[1]] : [at[1], 7.1, m + w], { r: 0.07, skip: '-y' + (ax ? (at[2] > 0 ? '-z' : '+z') : at[2] > 0 ? '-x' : '+x') }); } };
    for (const [id, a, b, s] of [['lekebotte_v', -2.16, -1.84, -1], ['lekebotte_o', 1.64, 1.96, 1]]) {
      G(id, [a, 0, -23.56], [b, 7.7, -16.84], { r: 0.15, n: 2, skip: '-y+y' }); G(id, [a - 0.1, 7.45, -23.7], [b + 0.1, 8, -16.7], { r: 0.16, n: 2 }); G(id, [s < 0 ? a - 0.08 : b - 0.2, 0, -23.66], [s < 0 ? a + 0.2 : b + 0.08, 0.6, -16.74], { r: 0.1, skip: '-y' + (s < 0 ? '+x' : '-x') }); rib(id, 0, s < 0 ? [a - 0.07, a + 0.05, -1] : [b - 0.05, b + 0.07, 1], -23.2, -17.2, 6);
    }
    for (const [id, a, b, s] of [['lekebotte_n', -23.56, -23.24, -1], ['lekebotte_s', -17.16, -16.84, 1]]) {
      G(id, [-1.9, 0, a], [1.7, 7.7, b], { r: 0.02, skip: '-y+y-x+x' }); G(id, [-1.9, 7.45, a - 0.1], [1.7, 8, b + 0.1], { r: 0.16, n: 2, skip: '-x+x' }); G(id, [-2, 0, s < 0 ? a - 0.08 : b - 0.2], [1.8, 0.6, s < 0 ? a + 0.2 : b + 0.08], { r: 0.1, skip: '-y-x+x' + (s < 0 ? '+z' : '-z') });
    }
    put(extrude(star(1.2, 0.52), 0.1, (u, v, d) => [-0.1 + u, 4.2 + v, -16.86 + d], { tri }), 'pynt', 'atlas', { cell: 'gul_lys', d: 8 }); put(extrude(rrect(3, 5.4, 0.5, 2), 0.06, (u, v, d) => [-0.1 + u, 4.1 + v, -16.86 + d], { tri, holes: [rrect(2.7, 5.1, 0.4, 2)] }), 'lekebotte_s', 'mynte', { d: 7 });
    put(quad([-1.84, 0.1, -17.16], [1.64, 0.1, -17.16], [1.64, 0.1, -23.24], [-1.84, 0.1, -23.24]), 'lekebotte_n', 'mynte', { d: 6 });
  }
  // ---------- krakk: puff med pute oppå, kantbånd og rynket skjørt ----------
  {
    const b = B.krakk, e = 0.07, cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, hx = (b.max[0] - b.min[0]) / 2 + e, hz = (b.max[2] - b.min[2]) / 2 + e, A = (g, c, d = 6) => put(g, 'krakk', 'atlas', { cell: c, d }), F = (g, d = 8) => put(g, 'krakk', 'puff', { d, s: 3.6 });
    // ring rundt puffen: k = trukket inn, rr = hjørneradius; m = punkter langs hver side
    const ring = (k, rr, m = 5, n = 3) => { const o = [], W = hx - k, D = hz - k; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) { const p = arc(sx * (W - rr), sz * (D - rr), rr, a, a + 90, n); o.push(...p); const [nx, nz] = [[-1, 1], [-1, -1], [1, -1], [1, 1]][a / 90], to = [nx * (W - (a % 180 ? 0 : rr)), nz * (D - (a % 180 ? rr : 0))], f = p[p.length - 1]; for (let i = 1; i < m; i++) o.push([lerp(f[0], to[0], i / m), lerp(f[1], to[1], i / m)]); } return o.map(([x, z]) => [cx + x, cz + z]); };
    const skirt = (rows, m, n) => { const rs = rows.map(([, k, rr]) => ring(k, rr, m, n)), N = rs[0].length; return grid(N, rows.length - 1, (u, v) => { const i = Math.round(u * N) % N, j = Math.round(v * (rows.length - 1)), [x, z] = rs[j][i], w = (rows[j][3] || 0) * (i % 2 ? 1 : -1), l = Math.hypot(x - cx, z - cz); return [x + ((x - cx) / l) * w, rows[j][0], z + ((z - cz) / l) * w]; }, { closedU: true, flip: true }); };
    F(skirt([[0.55, 0.3, 1.1, 0.03], [1.0, 0.17, 1.1, 0.06], [3.6, 0.1, 1.2, 0.05], [6.4, 0.1, 1.2, 0.04], [8.6, 0.16, 1.1, 0.06], [9.15, 0.3, 1.0, 0]], 8, 3));              // rynket skjørt
    F(skirt([[9.15, 0.3, 1.0], [9.4, 0.12, 0.95], [10.1, 0.0, 0.85], [11.2, 0.0, 0.65], [12.0, 0.01, 0.45], [12.24, 0.06, 0.42]], 3, 3), 9);                            // puten
    const but = [[-1.6, -1.8], [1.6, -1.8], [-1.6, 1.8], [1.6, 1.8]], gx = (n, h) => Array.from({ length: n + 1 }, (_, i) => lerp(-h + 0.1, h - 0.1, i / n)), X = gx(13, hx), Z = gx(15, hz);
    F(grid(13, 15, (u, v) => { const x = X[Math.round(u * 13)], z = Z[Math.round(v * 15)]; let y = 12.4; for (const [a, c] of but) y -= 0.1 * Math.exp(-((x - a) ** 2 + (z - c) ** 2) * 1.3); y -= 0.06 * smooth(0.5, 0, Math.min(hx - Math.abs(x), hz - Math.abs(z))); return [cx + x, y, cz + z]; }, { flip: true }), 9);
    for (const [y, k, rr, r, m] of [[12.26, 0.03, 0.42, 0.13, 2], [9.15, 0.16, 1.05, 0.17, 2], [0.8, 0.14, 1.1, 0.15, 2]]) A(tube(ring(k, rr, m, 3).map(([x, z]) => [x, y, z]), r, 6, { closed: true }), 'krem');
    A(extrude(star(1.25, 0.52), 0.1, (u, v, d) => [cx + u, 5 + v, cz + hz - 0.13 + d], { tri }), 'krem', 8);
    for (const [a, c] of but) A(sphere([cx + a, 12.32, cz + c], 0.34, 10, 4, [1, 0.25, 1]), 'krem', 8);
    A(box([b.min[0] + 0.35, 0, b.min[2] + 0.35], [b.max[0] - 0.35, 0.7, b.max[2] - 0.35], { r: 0.02, skip: '-y+y' }), 'moerk', 4); for (const x of [b.min[0] + 0.75, b.max[0] - 0.75]) for (const z of [b.min[2] + 0.75, b.max[2] - 0.75]) A(lathe([x, 0, z], [[0.3, 0], [0.34, 0.1], [0.46, 0.8]], 10), 'tre_mork');
  }
  // ---------- skrivebord ----------
  {
    const P = (id, g, al, d = 8) => put(g, id, 'eik', { d, s: [13, 6.5], al });
    const T = 'skrivebord'; for (let i = 0; i < 5; i++) { const a = 11.55 + i * 3.69; P(T, box([a, 14.1, -23.55], [a + 3.69, 14.79 + (i % 2) * 0.008, 1.56], { r: 0.045, skip: '-y-z+z' + (i === 4 ? '+x' : '') }), 'z', 10); }
    P(T, box([10.88, 14, -24.12], [11.56, 14.8, 2.12], { r: 0.2, n: 2 }), 'z', 9); P(T, box([11.5, 14, 1.54], [30, 14.8, 2.12], { r: 0.2, n: 2, skip: '-x+x' }), 'x', 9); P(T, box([11.5, 14, -24.12], [30, 14.8, -23.54], { r: 0.2, n: 2, skip: '-x+x' }), 'x', 7);
    P(T, quad([11.5, 14.04, -23.6], [30, 14.04, -23.6], [30, 14.04, 1.6], [11.5, 14.04, 1.6]), 'z', 4); for (const z of [-17, -6]) P(T, box([11.6, 13.3, z - 0.5], [30, 14.05, z + 0.5], { r: 0.08, skip: '-x+x+y' }), 'x', 4);
    const S = 'skrivebord_side_v'; for (const [a, b] of [[-24.02, -22.7], [0.7, 2.03]]) P(S, box([10.97, 0, a], [11.6, 14, b], { r: 0.1, n: 2, skip: '-y+y' }), 'y', 8); for (const [y, h] of [[0.5, 1.3], [12.7, 1.3]]) P(S, box([11.0, y, -22.75], [11.58, y + h, 0.75], { r: 0.1, skip: '-z+z' }), 'z'); for (let i = 0; i < 3; i++) P(S, box([11.16, 1.75 + i * 3.67, -22.8], [11.46, 5.4 + i * 3.67, 0.8], { r: 0.07, n: 1, skip: '-z+z' }), 'z'); P(S, box([11.2, 0, -22.8], [11.5, 0.6, 0.8], { r: 0.02, skip: '-y-z+z' }), 'z', 5);
    for (const [y, z] of [[1.1, -23.35], [13.2, -23.35], [1.1, 1.35], [13.2, 1.35]]) P(S, xf(lathe([0, 0, 0], [[0.17, 0], [0.14, 0.04], [0, 0.05]], 9, { axis: 2 }), { rot: [0, -Math.PI / 2, 0], at: [10.97, y, z] }), 'z');
    const E = 'skrivebord_side_s'; P(E, box([19.55, 0, 1.38], [20.35, 14, 2.03], { r: 0.1, n: 2, skip: '-y+y' }), 'y'); P(E, box([20.3, 0.4, 1.4], [30, 14, 1.72], { r: 0.02, skip: '-y+y-x+x' }), 'x', 5); P(E, box([20.3, 0, 1.45], [30, 0.75, 2.0], { r: 0.08, skip: '-x+x-y' }), 'x'); P(E, box([20.3, 13.45, 1.45], [30, 14, 2.0], { r: 0.06, skip: '-x+x+y' }), 'x');
    for (let i = 0; i < 3; i++) { const y = 0.95 + i * 4.16; P(E, box([20.45, y, 1.6], [29.9, y + 4.0, 2.04], { r: 0.13, n: 2, skip: '-z' }), 'x', 9); put(tube([[23.9, y + 2.15, 2.0], [23.92, y + 2.15, 2.22], [24.1, y + 2.13, 2.32], [25.2, y + 2.08, 2.33], [26.3, y + 2.13, 2.32], [26.48, y + 2.15, 2.22], [26.5, y + 2.15, 2.0]], 0.1, 7), E, 'messing', { d: 8 }); for (const x of [23.9, 26.5]) put(lathe([x, y + 2.15, 2.03], [[0.26, 0], [0.22, 0.05], [0, 0.07]], 10, { axis: 2 }), E, 'messing', { d: 6 }); }
    P('skrivebord_side_s2', box([11.55, 0, 1.38], [13.62, 14, 2.03], { r: 0.1, n: 2, skip: '-y+y-x' }), 'y'); P('skrivebord_side_s3', box([13.55, 10, 1.4], [19.65, 14, 2.0], { r: 0.1, n: 2, skip: '-x+x+y' }), 'x'); P('skrivebord_side_s3', box([13.55, 10, 1.36], [19.65, 10.5, 2.06], { r: 0.12, n: 2, skip: '-x+x' }), 'x');
  }
  // ---------- bokstabel og blyantkopp ----------
  {
    const bok = (id, a, b, cov, spine, top, { yaw = 0, spineZ = false } = {}) => {
      const c = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], A = [a[0] - c[0], a[1], a[2] - c[2]], Z = [b[0] - c[0], b[1], b[2] - c[2]], W = (g, o) => put(xf(g, { rot: [0, yaw, 0], at: c }), id, 'atlas', { d: 8, ...o }), t = 0.11;
      W(box([A[0], a[1], A[2]], [Z[0], a[1] + t, Z[2]], { r: 0.035, skip: '-x' }), { cell: cov, px: 9 }); W(box([A[0], b[1] - t, A[2]], [Z[0], b[1], Z[2]], { r: 0.035, skip: '-x' + (top ? '+y' : '') }), { cell: cov, px: 9 });
      if (top) W(pic([A[0], b[1], Z[2]], [Z[0], b[1], Z[2]], [Z[0], b[1], A[2]], [A[0], b[1], A[2]]), { cell: top, fit: true, d: 9 });
      W(box([A[0] + 0.1, a[1] + t, A[2] + 0.14], [Z[0] - 0.2, b[1] - t, Z[2] - 0.14], { r: 0.02, skip: '-x-y+y' }), { cell: 'sider', fit: true, d: 8 });
      const m = (a[1] + b[1]) / 2, h = (b[1] - a[1]) / 2; W(grid(6, 2, (u, v) => { const f = Math.PI * (v === 0.5 ? 0.5 : v); return [A[0] - 0.13 * Math.sin(Math.max(0.0001, u) * Math.PI), a[1] + u * 2 * h, lerp(A[2], Z[2], v) + 0 * f]; }, { flip: true, lm: (u, v) => [v * (Z[2] - A[2]), u * 2 * h] }), { cell: spine, fit: true, d: 9 }); void m; void spineZ;
    };
    bok('bokstabel', [19.5, 14.8, -22.3], [25.9, 15.68, -17.8], 'rod', 'bok1r', null, { yaw: 0.03 }); bok('bokstabel', [19.75, 15.68, -22.1], [25.5, 16.34, -17.75], 'groenn', 'bok2r', null, { yaw: -0.05 }); bok('bokstabel', [19.2, 16.34, -22.4], [26, 17.2, -17.6], 'blaa', 'bok3r', 'bok1');
    put(box([24.2, 15.6, -17.95], [24.5, 15.66, -16.9], { r: 0.01 }), 'bokstabel', 'atlas', { cell: 'rod' });
    const c = [13.8, 14.8, -21.8]; put(lathe(c, [[0.72, 0], [0.78, 0.07], [0.84, 0.9], [0.9, 1.6], [0.98, 2.68], [0.96, 2.78], [0.88, 2.79], [0.85, 2.7], [0.74, 0.9]], 20), 'blyantkopp', 'atlas', { cell: 'kopp', d: 9 }); for (const [h, r] of [[0.55, 0.828], [1.95, 0.935]]) put(lathe(c, [[r - 0.005, h], [r + 0.02, h + 0.03], [r + 0.04, h + 0.22], [r + 0.02, h + 0.26]], 20), 'blyantkopp', 'atlas', { cell: 'keramikk_m', d: 7 }); put(disc([c[0], 15.7, c[2]], 0.8, 12), 'blyantkopp', 'atlas', { cell: 'moerk', d: 5 });
    for (const [i, k] of ['blyantgul', 'blyantrod', 'blyantblaa', 'groenn', 'orange'].entries()) { const a = i * 1.257 + 0.4, t = [Math.cos(a), Math.sin(a)], f = (s, r) => [c[0] + t[0] * lerp(0.25, 0.6, s) + r * 0, 15.7 + s * 2.5, c[2] + t[1] * lerp(0.25, 0.6, s)], up = i % 2; if (up) { put(tube([f(0, 0), f(0.9, 0)], 0.15, 6), 'blyantkopp', 'atlas', { cell: k, d: 6 }); put(tube([f(0.9, 0), f(1.03, 0)], (u) => lerp(0.15, 0.055, u), 6), 'blyantkopp', 'atlas', { cell: 'tre_lys', d: 6 }); put(tube([f(1.03, 0), f(1.09, 0)], (u) => lerp(0.055, 0.005, u), 6), 'blyantkopp', 'atlas', { cell: 'grafitt', d: 6 }); } else { put(tube([f(0, 0), f(0.84, 0)], 0.15, 6), 'blyantkopp', 'atlas', { cell: k, d: 6 }); put(tube([f(0.84, 0), f(0.9, 0)], 0.165, 6), 'blyantkopp', 'atlas', { cell: 'graa', d: 6 }); put(tube([f(0.9, 0), f(0.99, 0)], 0.14, 6, { caps: true }), 'blyantkopp', 'atlas', { cell: 'rosa', d: 6 }); } }
  }
  // ---------- vindu, karm, gardiner ----------
  {
    const H = (a, b, o = {}, al = 'z', box2 = 'vindu') => put(box(a, b, { r: 0.1, ...o }), box2, 'hvit', { d: o.d || 7, s: 8, al });
    H([27.08, 20.8, -16.1], [30, 21.6, -1.9], { r: 0.18, n: 2, skip: '+x', d: 9 }, 'z', 'vinduskarm'); H([29.5, 19.8, -15.7], [30, 20.85, -2.3], { skip: '+x+y' }, 'z', 'vinduskarm'); for (const z of [-14.2, -9, -3.8]) put(extrude([[0, 0], [0, -1.35], [0.45, -1.3], [0.7, -0.75], [1.4, -0.4], [1.9, -0.28], [1.9, 0]], 0.5, (u, v, d) => [30 - u, 20.82 + v, z - 0.25 + d], { tri }), 'vinduskarm', 'hvit', { d: 6 });
    for (const [a, b] of [[-16.95, -15.95], [-2.05, -1.05]]) { H([29.58, 21.6, a], [30, 38.5, b], { skip: '+x-y+y', n: 2 }, 'y'); H([29.5, 21.6, a + 0.3], [30, 38.5, b - 0.3], { r: 0.06, skip: '+x-y+y' }, 'y'); }
    H([29.58, 38.35, -17.05], [30, 39.4, -0.95], { n: 2, skip: '+x' }); H([29.3, 39.35, -17.3], [30, 39.85, -0.7], { r: 0.15, n: 2, skip: '+x' });
    for (const [a, b] of [[-15.95, -9.02], [-8.98, -2.05]]) { const x0 = 29.55, x1 = 29.94, w = 0.62; H([x0, 21.6, a], [x1, 38.4, a + w], { skip: '-y+y' }, 'y'); H([x0, 21.6, b - w], [x1, 38.4, b], { skip: '-y+y' }, 'y'); H([x0, 21.6, a + w - 0.05], [x1, 22.5, b - w + 0.05], { skip: '-z+z-y' }); H([x0, 37.6, a + w - 0.05], [x1, 38.4, b - w + 0.05], { skip: '-z+z+y' }); H([x0 + 0.08, 32.6, a + w - 0.05], [x1, 33.0, b - w + 0.05], { r: 0.07, skip: '-z+z' }); }
    H([29.42, 21.6, -9.22], [29.9, 38.4, -8.78], { r: 0.08, skip: '-y+y' }, 'y'); H([29.28, 29.2, -9.13], [29.46, 30.6, -8.87], { r: 0.07 }, 'y'); H([29.05, 30.2, -9.1], [29.35, 30.45, -8.2], { r: 0.09, n: 2 });
    // stang og ringer (i «pynt»: aldri i veien)
    const rod = (g, c = 'tre_mork') => put(g, 'pynt', 'atlas', { cell: c, d: 5 }); rod(tube([[28.6, 41.2, -22.2], [28.6, 41.2, -9], [28.6, 41.2, 4.4]], 0.22, 10)); for (const z of [-22.5, 4.7]) rod(sphere([28.6, 41.2, z], 0.55, 14, 9)); for (const z of [-21, -9, 3.2]) { rod(box([28.5, 41.0, z - 0.2], [30, 41.4, z + 0.2], { r: 0.1, skip: '+x' })); rod(lathe([29.9, 41.2, z], [[0.62, 0], [0.6, 0.08], [0.02, 0.1]], 10, { axis: 0 })); }
    const folds = (t, n, k) => Math.sin(t * n * 2 * Math.PI + k) + 0.35 * Math.sin(t * n * 4.3 * Math.PI + k * 2);
    const cur = (zf, wf, yf, nu, nv, n, k, amp) => grid(nu, nv, (u, v) => { const y = yf(v), w = wf(v), z = zf(v) + (u - 0.5) * w, a = amp(v) * folds(u, n, k + v * 0.5); return [28.6 + a, y + (v > 0.98 ? 0.12 * Math.sin(u * 9) : 0), z + 0.12 * Math.sin(u * n * 12.56 + k)]; }, { uv: (u, v) => [u * 2.6, v * 7], flip: false });
    const G = { d: 5 }, ky = 32.6;       // lyse, tynne pyntegardiner, bundet opp høyt: ligner ikke på klatrestoffet, og veien langs karmen til hyllen er fri
    for (let i = 0; i < 7; i++) for (const c of [-18.3, -0.2]) { const z = c - 2.35 + i * 0.78; rod(tube(arc(28.6, 41.15, 0.33, 0, 300, 5).map(([x, y]) => [x, y, z]), 0.055, 3, { closed: true }), 'gul'); }
    for (const [c, k] of [[-18.3, 1], [-0.2, 2]]) {
      const m = c < -9 ? c - 0.3 : c + 0.3; put(cur((v) => lerp(c, m, v), (v) => lerp(5.2, 0.95, smooth(0.05, 1, v)), (v) => lerp(40.95, ky + 0.3, v), 36, 8, 5, k, (v) => lerp(0.3, 0.34, v)), 'vindu', 'slor', G);
      put(grid(12, 6, (u, v) => { const a = u * 2 * Math.PI, h = v * Math.PI, r = 0.95 + 0.12 * Math.sin(a * 3 + h * 4); return [28.6 + Math.cos(a) * Math.sin(h) * r, ky - Math.cos(h) * 0.8, m - Math.sin(a) * Math.sin(h) * r * 1.1]; }, { closedU: true }), 'vindu', 'slor', { d: 5, s: 2 });
      put(cur(() => m, (v) => lerp(0.9, 2.5, v), (v) => lerp(ky - 0.4, 30.2, v), 26, 3, 4, 0.6, (v) => lerp(0.28, 0.42, v)), 'vindu', 'slor', G);
    }
    // klatrestoffet: tykt, vattert, kastet over karmen og ned til pulten
    const z0 = -7.95, z1 = -2.45, NF = 26, NB = 5, per = NF + NB + 4, yT = 21.3, yB = 15.35, NV = 20;
    const puffy = (y) => 0.12 * Math.pow(Math.abs(Math.sin(((y - yB) / 1.19) * Math.PI)), 0.6), f2 = (t) => 0.08 * Math.sin(t * 5 * 2 * Math.PI + 0.6) + 0.03 * Math.sin(t * 31);
    put(grid(per, NV, (u, v) => { const i = Math.round(u * per) % per, y = lerp(yB, yT, v), q = puffy(y), side = i <= NF ? 0 : i < NF + 2 ? 1 : i <= NF + 2 + NB - 1 ? 2 : 3, t = side === 0 ? i / NF : side === 1 ? 1 : side === 2 ? 1 - (i - NF - 2) / (NB) : 0, z = lerp(z0, z1, t), c = 26.9 + f2(t) * lerp(1.1, 1, v); return side === 0 ? [c - 0.11 - q, y, z] : side === 2 ? [c + 0.16, y, z] : [c + (i % 2 ? 0.1 : -0.02), y, z + (side === 1 ? 0.07 : -0.07)]; }, { closedU: true, uv: (u, v) => [u * 2.4, v * 1.25] }), 'gardin', 'gardin', { d: 9 });
    const over = [[26.68, 21.19], [26.7, 21.48], [26.86, 21.6], [27.06, 21.638], [27.3, 21.638], [27.56, 21.638], [27.64, 21.59]]; put(grid(NF, over.length - 1, (u, v) => { const [x, y] = over[Math.round(v * (over.length - 1))], k = smooth(27.3, 26.7, x), m = smooth(27.3, 27.64, x); return [x + f2(u) * k + 0.07 * k + m * 0.07 * Math.sin(u * 7), y, lerp(z0, z1, u) + (1 - k) * 0.25 * (u - 0.5)]; }, { uv: (u, v) => [u * 1.2, 1.25 + v * 0.6], flip: false }), 'gardin', 'gardin', { d: 9 });
    put(tube(Array.from({ length: 19 }, (_, i) => [26.9 + f2(i / 18) * 1.1 - 0.02, 15.32, lerp(z0 - 0.03, z1 + 0.03, i / 18)]), 0.17, 6, { caps: true }), 'gardin', 'gardin', { d: 7, s: 4 }); for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12, z = lerp(z0, z1, t), x = 26.88 + f2(t) * 1.1; put(tube([[x, 15.25, z], [x, 15.05, z], [x - 0.02, 14.82, z]], (u) => (u < 0.3 ? 0.06 : 0.09 + 0.04 * u), 5), 'gardin', 'gardin', { d: 6, s: 4 }); }
  }
  // ---------- vegghylle, spilleske, hyllebok ----------
  {
    const P = (g, al) => put(g, 'vegghylle', 'valnott', { d: 8, s: [12, 6], al }); P(box([27.08, 23.6, -1.1], [30, 24.2, 18.5], { r: 0.15, n: 2, skip: '+x' }), 'z'); P(box([29.6, 22.9, -0.6], [30, 23.65, 18], { r: 0.08, skip: '+x+y' }), 'z');
    for (const z of [1.2, 8.7, 16.2]) P(extrude([[0, 0], [0, -2.1], [0.35, -2.1], [0.45, -1.5], [0.75, -0.95], [1.3, -0.6], [2.2, -0.45], [2.3, -0.2], [2.3, 0]], 0.5, (u, v, d) => [30 - u, 23.62 + v, z - 0.25 + d], { tri }), 'x');
    const A = (g, o) => put(g, 'spilleske', 'atlas', { d: 8, ...o }); A(box([27.5, 24.2, 13.3], [29.98, 25.7, 18.3], { r: 0.04, skip: '-y+y+x' }), { cell: 'krem', px: 3 }); const a = [27.38, 25.45, 13.18], b = [30, 26.8, 18.42]; A(box(a, b, { r: 0.05, skip: '+y-x+x' }), { cell: 'lilla', px: 11 });
    A(pic([a[0], a[1], a[2]], [a[0], a[1], b[2]], [a[0], b[1], b[2]], [a[0], b[1], a[2]]), { cell: 'spill_side', fit: true }); A(pic([a[0], b[1], a[2]], [a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], b[1], a[2]]), { cell: 'spill_lokk', fit: true, d: 9 });
    const K = (g, o) => put(g, 'hyllebok', 'atlas', { d: 8, ...o }); K(box([28.98, 24.2, 1.98], [30, 28.8, 2.1], { r: 0.03, skip: '-y+x-x' }), { cell: 'gul', px: 12 }); K(box([28.98, 24.2, 3.1], [30, 28.8, 3.22], { r: 0.03, skip: '-y+x-x' }), { cell: 'gul', px: 12 }); K(box([29.05, 24.25, 2.08], [30, 28.68, 3.12], { r: 0.02, skip: '-y+x-x-z+z' }), { cell: 'sider', fit: true });
    K(grid(6, 1, (u, v) => [29 - 0.14 * Math.sin(u * Math.PI), 24.2 + v * 4.6, 1.98 + u * 1.24]), { cell: 'hyllebok', fit: true, d: 9 });
  }
  // ---------- klesskap ----------
  {
    const P = (a, b, o = {}, al = 'y', d = 7) => put(box(a, b, { r: 0.1, ...o }), 'klesskap', 'hvit', { d, s: 9, al });
    P([17.88, 28.9, 18.88], [30, 29.6, 28], { r: 0.2, n: 2, skip: '+x+z' }, 'x', 9); P([17.98, 28.3, 18.98], [30, 28.95, 28], { r: 0.16, n: 2, skip: '+x+z+y' }, 'x'); P([18.02, 0, 19.02], [30, 1.7, 28], { r: 0.1, n: 2, skip: '+x+z-y' }, 'x'); P([18.3, 1.6, 19.3], [30, 28.4, 28], { r: 0.02, skip: '+x+z-y+y' }, 'y', 4);
    const panel = (w0, w1, h0, h1, f) => { const q = (a, b, y0, y1, d0, d1, o, al) => { const [p, r] = f(a, b, y0, y1, d0, d1); P(p, r, o, al); }, sw = 1.0, B2 = o2(f); q(w0, w0 + sw, h0, h1, 0, 0.36, { r: 0.1, n: 2, skip: B2 }); q(w1 - sw, w1, h0, h1, 0, 0.36, { r: 0.1, n: 2, skip: B2 }); const mid = h0 + (h1 - h0) * 0.36, al = f === F ? 'x' : 'z', E = B2 + (f === F ? '-x+x' : '-z+z'); for (const [a, b] of [[h0, h0 + 1.2], [mid - 0.5, mid + 0.5], [h1 - 1.0, h1]]) q(w0 + sw - 0.04, w1 - sw + 0.04, a, b, 0, 0.35, { r: 0.08, skip: E }, al); for (const [a, b] of [[h0 + 1.2, mid - 0.5], [mid + 0.5, h1 - 1]]) { q(w0 + sw - 0.05, w1 - sw + 0.05, a - 0.05, b + 0.05, 0, 0.12, { r: 0.01, skip: E + '-y+y' }); q(w0 + sw + 0.5, w1 - sw - 0.5, a + 0.5, b - 0.5, 0.05, 0.27, { r: 0.18, skip: B2 }); } };
    const F = (a, b, y0, y1, d0, d1) => [[a, y0, 19.3 - d1], [b, y1, 19.3 - d0]], S = (a, b, y0, y1, d0, d1) => [[18.3 - d1, y0, a], [18.3 - d0, y1, b]], o2 = (f) => (f === F ? '+z' : '+x');
    panel(18.45, 24.05, 1.85, 28.15, F); panel(24.15, 29.9, 1.85, 28.15, F); panel(19.15, 27.95, 1.75, 28.25, S); P([18.02, 1.6, 19.02], [18.42, 28.4, 19.4], { r: 0.12, n: 2, skip: '-y+y' });
    for (const [id, x] of [['skapknott_1', 23.5], ['skapknott_2', 24.7]]) { put(xf(lathe([0, 0, 0], [[0.34, 0], [0.32, 0.05], [0.14, 0.08], [0.13, 0.16], [0.28, 0.24], [0.3, 0.3], [0.2, 0.34], [0, 0.35]], 14, { axis: 2 }), { rot: [0, Math.PI, 0], at: [x, 16.3, 18.95] }), id, 'messing', { d: 7 }); }
    for (const y of [5, 15, 25]) put(tube([[18.44, y - 0.5, 18.92], [18.44, y + 0.5, 18.92]], 0.09, 6, { caps: true }), 'skapknott_1', 'messing', { d: 5 });
  }
  // ---------- teppe ----------
  {
    const b = B.teppe, x0 = b.min[0], x1 = b.max[0], z0 = b.min[2], z1 = b.max[2], nx = 22, nz = 20, E = (t, n) => { const i = Math.round(t * n); return i === 0 ? 0 : i === n ? 1 : i === 1 ? 0.012 : i === n - 1 ? 0.988 : lerp(0.012, 0.988, (i - 1) / (n - 2)); }, uv = (p) => [(p[0] - x0) / 12, (z1 - p[2]) / 10];
    put(grid(nx, nz, (u, v) => { const x = lerp(x0, x1, E(u, nx)), z = lerp(z0, z1, E(v, nz)), e = Math.min(x - x0, x1 - x, z - z0, z1 - z); return [x, 0.375 + 0.06 * (noise(x * 0.42, z * 0.42) - 0.75) - 0.05 * (e < 0.01), z]; }, { flip: true, uv: (u, v, p) => uv(p) }), 'teppe', 'teppe', { d: 10 });
    put(tube([...Array.from({ length: 9 }, (_, i) => [lerp(x0, x1, i / 8), 0.17, z1]), ...Array.from({ length: 8 }, (_, i) => [x1, 0.17, lerp(z1, z0, (i + 1) / 8)]), ...Array.from({ length: 8 }, (_, i) => [lerp(x1, x0, (i + 1) / 8), 0.17, z0]), ...Array.from({ length: 7 }, (_, i) => [x0, 0.17, lerp(z0, z1, (i + 1) / 8)])], 0.15, 6, { closed: true }), 'teppe', 'teppe', { d: 6, s: [12, 300], off: [1.9 / 12, 0.187] });
    for (let i = 0; i < 160; i++) { const s = i < 80 ? -1 : 1, k = i % 80, z = z0 + 0.1 + k * 0.2505 + (R() - 0.5) * 0.06, X = s < 0 ? x0 : x1, a = (R() - 0.5) * 0.35, l = 0.8 + R() * 0.25, w = 0.075, P = (t, y, o) => [X + s * (0.08 + t * l), y, z + a * t + o], y = [0.2 + R() * 0.06, 0.13 + R() * 0.05, 0.03]; const pts = []; for (let j = 0; j < 3; j++) { const t = j / 2, q = w * (1 - 0.35 * t); pts.push(P(t, 0.01, -q), P(t, y[j], 0), P(t, 0.01, q)); } const g = { p: pts, n: pts.map((_, j) => [0, j % 3 === 1 ? 1 : 0.45, j % 3 === 1 ? 0 : (j % 3 - 1) * 0.9]), t: [], lm: pts.map((_, j) => [((j / 3) | 0) * 0.5 * l, (j % 3) * 0.09]) }; for (let j = 0; j < 2; j++) for (let m = 0; m < 2; m++) { const A = j * 3 + m, q = [[A, A + 1, A + 4], [A, A + 4, A + 3]]; g.t.push(...(s > 0 ? q.map(([a1, b1, c1]) => [a1, b1, c1]) : q.map(([a1, b1, c1]) => [a1, c1, b1]))); } g.uv = pts.map((p, j) => [(1.86 + (j % 3) * 0.05) / 12, 0.5 + (k % 20) * 0.02 + ((j / 3) | 0) * 0.01]); const v = g.p, [t0] = g.t, n = (v[t0[1]][2] - v[t0[0]][2]) * (v[t0[2]][0] - v[t0[0]][0]) - (v[t0[1]][0] - v[t0[0]][0]) * (v[t0[2]][2] - v[t0[0]][2]); if (n < 0) g.t = g.t.map(([a1, b1, c1]) => [a1, c1, b1]); put(g, 'teppe', 'teppe', { d: 7 }); }
  }
  // ---------- lego ----------
  for (const [id, m, studs] of [['lego_1', 'lego_r', 0], ['lego_2', 'lego_b', 1], ['lego_3', 'lego_g', 1]]) {
    const b = B[id], top = b.max[1] - (studs ? 0.12 : 0.02), g = 0.02; put(box([b.min[0] + g, b.min[1] + 0.02, b.min[2] + g], [b.max[0] - g, top, b.max[2] - g], { r: 0.07, n: 2, skip: '-y' }), id, m, { d: 8, s: 7 });
    if (studs) for (let x = b.min[0] + 0.8; x < b.max[0]; x += 1.6) for (let z = b.min[2] + 0.8; z < b.max[2]; z += 1.6) { put(lathe([x, top, z], [[0.49, 0], [0.49, 0.11], [0.455, 0.145], [0, 0.15]], 16, { sharp: [2] }), id, m, { d: 8, s: 7 }); }
  }
  // ---------- leketøysbuss (fronten mot +x) ----------
  {
    const id = 'leketoybil', b = B[id], A = (g, c, o = {}) => put(g, id, 'atlas', { cell: c, d: 7, ...o }), G = (g, o = {}) => put(g, id, 'buss', { d: 8, s: 7, ...o }), zc = 7.2;
    G(box([-6.43, 0.5, 5.57], [0.03, 2.4, 8.83], { r: 0.2, n: 2 })); G(box([-6.48, 0.42, 5.52], [0.08, 0.95, 8.88], { r: 0.12, n: 2 }));
    for (const s of [-1, 1]) {
      const z = zc + s * 1.63, zz = (a, c) => (s > 0 ? [z + a, z + c] : [z - c, z - a]), sk = s > 0 ? '-z' : '+z';
      for (let i = 0; i < 4; i++) { const x = -5.95 + i * 1.33, [p, q] = zz(-0.06, 0.035); A(box([x, 1.3, p], [x + 1.16, 2.05, q], { r: 0.05, skip: sk + (s > 0 ? '+z' : '-z') }), 'sort'); const f = z + s * 0.035; A(s > 0 ? pic([x + 0.07, 1.36, f], [x + 1.09, 1.36, f], [x + 1.09, 1.99, f], [x + 0.07, 1.99, f]) : pic([x + 1.09, 1.36, f], [x + 0.07, 1.36, f], [x + 0.07, 1.99, f], [x + 1.09, 1.99, f]), 'buss_rute', { fit: true }); A(merge([quad(...(s > 0 ? [[x, 1.3, f - 0.002], [x + 1.16, 1.3, f - 0.002], [x + 1.16, 2.05, f - 0.002], [x, 2.05, f - 0.002]] : [[x + 1.16, 1.3, f + 0.002], [x, 1.3, f + 0.002], [x, 2.05, f + 0.002], [x + 1.16, 2.05, f + 0.002]]))]), 'sort', { d: 2 }); }
      { const [p, q] = zz(-0.06, 0.03); A(box([-6.2, 1.06, p], [-0.2, 1.2, q], { r: 0.03, skip: sk }), 'hvit'); }
      for (const x of [-4.95, -1.45]) { const ax = s > 0 ? [0, 0, 0] : [0, Math.PI, 0]; A(xf(merge([disc([0, 0, 0.0], 0.74, 20, { axis: 2 })]), { rot: ax, at: [x, 0.62, zc + s * 1.692] }), 'sort', { d: 6 }); A(xf(lathe([0, 0, 0], [[0.6, -0.2], [0.62, -0.02], [0.6, 0.05], [0.53, 0.08]], 20, { axis: 2 }), { rot: ax, at: [x, 0.62, zc + s * 1.66] }), 'sort'); A(xf(disc([0, 0, 0], 0.54, 20, { axis: 2 }), { rot: ax, at: [x, 0.62, zc + s * 1.745] }), 'bildekk', { fit: true }); }
    }
    A(pic([0.045, 1.28, 8.35], [0.045, 1.28, 6.05], [0.045, 2.08, 6.05], [0.045, 2.08, 8.35]), 'buss_rute', { fit: true }); for (const q of [[1.22, 1.3], [2.06, 2.14]]) A(box([-0.02, q[0], 5.98], [0.09, q[1], 8.42], { r: 0.03, skip: '-x' }), 'hvit'); A(pic([-6.445, 1.28, 6.05], [-6.445, 1.28, 8.35], [-6.445, 2.08, 8.35], [-6.445, 2.08, 6.05]), 'buss_rute', { fit: true });
    A(pic([0.095, 0.56, 7.75], [0.095, 0.56, 6.65], [0.095, 0.92, 6.65], [0.095, 0.92, 7.75]), 'grill', { fit: true }); A(pic([-6.495, 0.54, 6.75], [-6.495, 0.54, 7.65], [-6.495, 0.88, 7.65], [-6.495, 0.88, 6.75]), 'skilt', { fit: true });
    for (const z of [6.2, 8.2]) { A(xf(lathe([0, 0, 0], [[0.25, 0], [0.25, 0.05], [0.2, 0.08]], 12, { axis: 2 }), { rot: [0, Math.PI / 2, 0], at: [0.05, 0.8, z] }), 'graa'); A(xf(disc([0, 0, 0], 0.21, 12, { axis: 2 }), { rot: [0, Math.PI / 2, 0], at: [0.14, 0.8, z] }), 'lykt', { fit: true }); A(box([-6.53, 0.64, z - 0.16], [-6.46, 0.84, z + 0.16], { r: 0.03, skip: '+x' }), 'rod'); }
    for (const x of [[-0.02, 0.1], [-6.5, -6.38]]) A(box([x[0], 0.36, 5.75], [x[1], 0.54, 8.65], { r: 0.06 }), 'graa');
    for (const z of [6.3, 8.1]) A(box([-5.9, 2.36, z - 0.06], [-0.6, 2.415, z + 0.06], { r: 0.02, skip: '-y' }), 'hvit'); A(box([-5.6, 0.2, 6.2], [-0.7, 0.5, 8.2], { r: 0.05, skip: '+y' }), 'sort');
  }
  // ---------- bokstavklosser ----------
  {
    const block = (id, y0, l, c, pale, top, skjult = '') => { const b = B[id], x0 = b.min[0], z0 = b.min[2], cx = x0 + 2, cz = z0 + 2, cy = y0 + 1.6, e = 0; put(box([x0 + e, y0 + 0.015, z0 + e], [x0 + 4 - e, y0 + 3.2 - (top ? 0.06 : 0.02), z0 + 4 - e], { r: 0.16, n: 2, skip: y0 ? '' : '-y' }), id, 'atlas', { cell: pale, px: 15, d: 8 });
      const face = (pos, w, h, s) => { put(extrude(rrect(w, h, 0.32, 2), 0.06, pos, { tri, holes: [rrect(w - 0.44, h - 0.44, 0.2, 2)] }), id, 'atlas', { cell: c, px: 15, d: 8 }); put(extrude(LETTER[l][0].map((p) => [p[0] * s, p[1] * s]), 0.085, pos, { tri, holes: LETTER[l][1].map((q) => q.map((p) => [p[0] * s, p[1] * s])) }), id, 'atlas', { cell: c, px: 15, d: 9 }); };
      face((u, v, d) => [cx + u, cy + v, z0 + 4 - e + d], 3.3, 2.56, 0.9); face((u, v, d) => [cx - u, cy + v, z0 + e - d], 3.3, 2.56, 0.9); if (!skjult.includes('+x')) face((u, v, d) => [x0 + 4 - e + d, cy + v, cz - u], 3.3, 2.56, 0.9); if (!skjult.includes('-x')) face((u, v, d) => [x0 + e - d, cy + v, cz + u], 3.3, 2.56, 0.9); if (top) face((u, v, d) => [cx + u, y0 + 3.14 + d, cz - v], 3.3, 3.3, 1.1); };
    block('bokstav_a', 0, 'A', 'rosa', 'rosa_lys', 1, '-x'); block('bokstav_b', 0, 'B', 'groenn', 'groenn_lys', 0, '-x+x'); block('bokstav_b', 3.2, 'C', 'blaa', 'blaa_lys', 1, '-x');
  }
  // ---------- lekekasse ----------
  {
    const id = 'lekekasse', b = B[id], [x0, , z0] = b.min, [x1, , z1] = b.max, P = (a, c, o, al, d = 7) => put(box(a, c, { r: 0.09, ...o }), id, 'roed', { d, s: 8, al }), O = (a, c, o, al) => put(box(a, c, { r: 0.1, n: 2, ...o }), id, 'eik', { d: 7, s: [12, 6], al });
    P([x0 + 0.3, 0, z0 + 0.3], [x1 - 0.3, 8.6, z1 - 0.3], { r: 0.02, skip: '-y+y' }, 'x', 4);
    for (let i = 0; i < 4; i++) { const y = 0.35 + i * 2.03; P([x0 + 0.5, y, z0 + 0.1], [x1 - 0.5, y + 1.97, z0 + 0.5], { skip: '+z-x+x' }, 'x'); P([x0 + 0.5, y, z1 - 0.5], [x1 - 0.5, y + 1.97, z1 - 0.1], { skip: '-z-x+x' }, 'x'); P([x0 + 0.1, y, z0 + 0.5], [x0 + 0.5, y + 1.97, z1 - 0.5], { skip: '+x-z+z' }, 'z'); P([x1 - 0.5, y, z0 + 0.5], [x1 - 0.1, y + 1.97, z1 - 0.5], { skip: '-x-z+z' }, 'z'); }
    for (const [x, sx] of [[x0, 1], [x1, -1]]) for (const [z, sz] of [[z0, 1], [z1, -1]]) { const X = sx > 0 ? [x - 0.03, x + 1.1] : [x - 1.1, x + 0.03], Z = sz > 0 ? [z - 0.03, z + 1.1] : [z - 1.1, z + 0.03]; O([X[0], 0, Z[0]], [X[1], 8.45, Z[1]], { skip: '-y+y' }, 'y'); }
    for (let i = 0; i < 4; i++) { const d = (z1 - z0 + 0.2) / 4, z = z0 - 0.1 + i * d; P([x0 - 0.1, 8.42, z + 0.01], [x1 + 0.1, 9.19, z + d - 0.01], { r: i % 3 ? 0.06 : 0.14, n: 2 }, 'x', 9); }
    for (const x of [x0 + 2.2, x1 - 3.6]) for (const s of [0, 1]) O([x, 2.4, s ? z1 - 0.12 : z0 - 0.06], [x + 1.4, 8.44, s ? z1 + 0.06 : z0 + 0.12], { r: 0.07, n: 1, skip: '+y' + (s ? '-z' : '+z') }, 'y');
    const st = (pos, r) => put(extrude(star(r, 0.52), 0.14, pos, { tri }), id, 'eik', { d: 8, s: [9, 4.5] }); st((u, v, d) => [x1 - 0.12 + d, 3.3 + v, 19 - u], 1.5); st((u, v, d) => [-20.5 + u, 4.3 + v, z1 - 0.12 + d], 1.9); st((u, v, d) => [-20.5 - u, 4.3 + v, z0 + 0.12 - d], 1.9);
    for (const [x, s] of [[x1, 1], [x0, -1]]) { const X = x - s * 0.1; put(tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = t * Math.PI; return [X + s * (0.05 + 0.13 * Math.min(1, Math.sin(a) * 3)), 6.6 - Math.sin(a) * 1.1, 19 + Math.cos(a) * 1.5]; }), (t) => 0.13 + 0.02 * Math.sin(t * 60), 7), id, 'atlas', { cell: 'tau', d: 7 }); for (const z of [17.5, 20.5]) put(sphere([X + s * 0.07, 6.6, z], 0.24, 9, 6, [0.5, 1, 1]), id, 'atlas', { cell: 'tau', d: 7 }); }
  }
  // ---------- dør ----------
  {
    const P = (a, b, o = {}, al = 'y', d = 6) => put(box(a, b, { r: 0.1, ...o }), 'dor', 'hvit', { d, s: 9, al }); P([-5.9, 0.35, 27.78], [9.9, 39.9, 28], { r: 0.02, skip: '+z' }, 'y', 4.5); const f = 27.6, K = '+z';
    for (const [a, b] of [[-5.9, -4], [1.05, 2.95], [8, 9.9]]) P([a, 0.35, f], [b, 39.9, 27.85], { r: 0.07, skip: K }); for (const [y, h] of [[0.35, 3.4], [15.2, 2.6], [29.2, 1.8], [37.9, 2]]) for (const [a, b] of [[-4.04, 1.09], [2.91, 8.04]]) P([a, y, f + 0.005], [b, y + h, 27.85], { r: 0.06, skip: K + '-x+x' }, 'x');
    for (const [a, b] of [[-4, 1.05], [2.95, 8]]) for (const [y0, y1] of [[3.75, 15.2], [17.8, 29.2], [31, 37.9]]) P([a + 0.6, y0 + 0.6, 27.64], [b - 0.6, y1 - 0.6, 27.85], { r: 0.16, n: 1, skip: K });
    for (const [a, b] of [[-7.6, -5.93], [9.93, 11.6]]) { P([a, 0, 27.45], [b, 41.4, 28], { r: 0.14, n: 2, skip: K + '-y+y' }); P([a + 0.35, 2.6, 27.36], [b - 0.35, 40.2, 27.6], { r: 0.1, skip: K }); P([a - 0.06, 0, 27.36], [b + 0.06, 2.7, 28], { r: 0.14, n: 2, skip: K + '-y' }); } P([-7.6, 40, 27.45], [11.6, 41.6, 28], { r: 0.14, n: 2, skip: K }, 'x'); P([-6, 0, 27.5], [10, 0.28, 28], { r: 0.12, skip: K + '-y-x+x' }, 'x');
    const H = (g) => put(g, 'dorhandtak', 'messing', { d: 7 }); H(box([7.95, 18.4, 27.5], [8.85, 22.4, 27.66], { r: 0.14, n: 2, skip: '+z' })); H(xf(lathe([0, 0, 0], [[0.3, 0], [0.28, 0.1], [0.2, 0.14], [0.19, 0.4]], 14, { axis: 2 }), { rot: [0, Math.PI, 0], at: [8.4, 20.9, 27.5] })); H(tube([[8.4, 20.9, 27.18], [8.2, 20.9, 27.08], [7.6, 20.9, 27.05], [6.6, 20.82, 27.05], [5.9, 20.72, 27.09], [5.75, 20.72, 27.16]], 0.17, 9, { caps: true })); H(xf(merge([lathe([0, 0, 0], [[0.2, 0], [0.16, 0.05], [0.07, 0.05]], 12, { axis: 2 })]), { rot: [0, Math.PI, 0], at: [8.4, 19.1, 27.5] }));
    for (const y of [5, 20, 35]) H(tube([[-5.95, y - 0.9, 27.5], [-5.95, y + 0.9, 27.5]], 0.14, 7, { caps: true }));
  }
  // ---------- bilder og pynt ----------
  {
    const frame = (id, c, w, h, toW, img, wood) => { const q = (a, b, d1) => { const p = toW(a[0], a[1], 0), r = toW(b[0], b[1], d1); return box(p.map((x, i) => Math.min(x, r[i])), p.map((x, i) => Math.max(x, r[i])), { r: 0.1, n: 1 }); }, A = (g, o) => put(g, id, 'atlas', { d: 6, ...o }), t = 0.75; for (const s of [-1, 1]) { A(q([-w / 2 - t, s * (h / 2 + t / 2) - t / 2], [w / 2 + t, s * (h / 2 + t / 2) + t / 2], 0.32), { cell: wood, px: 5 }); A(q([s * (w / 2 + t / 2) - t / 2, -h / 2 - 0.05], [s * (w / 2 + t / 2) + t / 2, h / 2 + 0.05], 0.3), { cell: wood, px: 5 }); } A(pic(toW(-w / 2, -h / 2, 0.1), toW(w / 2, -h / 2, 0.1), toW(w / 2, h / 2, 0.1), toW(-w / 2, h / 2, 0.1)), { cell: img, fit: true, d: 7 }); };
    frame('plakat_1', null, 10, 12, (u, v, d) => [-19 + u, 30 + v, -28 + d], 'plakat1', 'tre_mork'); frame('plakat_2', null, 10, 10, (u, v, d) => [-30 + d, 27 + v, -7 - u], 'plakat2', 'krem');
    const A = (g, o) => put(g, 'pynt', 'atlas', { d: 5, ...o }), N = (u, v, d) => [u, v, -28 + d], S = (u, v, d) => [-u, v, 28 - d], E = (u, v, d) => [30 - d, v, u];
    // vimpelrekke på nordveggen
    const vx = (t) => lerp(-10, 27, t), vy = (t) => 43.5 - 3.4 * Math.sin(t * Math.PI) + 0.5 * Math.sin(t * 2 * Math.PI); A(tube(Array.from({ length: 21 }, (_, i) => N(vx(i / 20), vy(i / 20), 0.12)), 0.07, 4), { cell: 'tau' });
    for (let i = 0; i < 13; i++) { const a = (i + 0.12) / 13, b = (i + 0.88) / 13, m = (a + b) / 2, k = (R() - 0.5) * 0.3, p = [N(vx(a), vy(a), 0.1), N(vx(m) + k, vy(m) - 3, 0.3), N(vx(b), vy(b), 0.1), N(vx(m), vy(m), 0.14)], g = { p, n: p.map(() => [0, 0, 1]), t: [[0, 1, 3], [3, 1, 2]], lm: [[0, 3], [1.1, 0], [2.2, 3], [1.1, 3]] }; A(g, { cell: 'vimpel' + ((i % 4) + 1), fit: true }); }
    const paper = (to, x, y, w, h, img, rot) => { const c = Math.cos(rot), s = Math.sin(rot), q = (u, v, d) => to(x + u * c - v * s, y + u * s + v * c, d); A(pic(q(-w / 2, -h / 2, 0.14), q(w / 2, -h / 2, 0.14), q(w / 2, h / 2, 0.06), q(-w / 2, h / 2, 0.06)), { cell: img, fit: true, d: 6 }); for (const k of [-1, 1]) A(pic(q(k * w * 0.42 - 0.5, h / 2 - 0.3, 0.09), q(k * w * 0.42 + 0.5, h / 2 - 0.3, 0.09), q(k * w * 0.42 + 0.5, h / 2 + 0.25, 0.07), q(k * w * 0.42 - 0.5, h / 2 + 0.25, 0.07)), { cell: k > 0 ? 'gul' : 'rosa', d: 5 }); };
    paper(N, 15.5, 25, 6.5, 5.2, 'tegning1', 0.05); paper(N, 23, 27, 6.5, 5.2, 'tegning2', -0.07);
    A(pic([15.2, 14.818, -5.6], [20.1, 14.818, -4.9], [20.65, 14.818, -8.85], [15.75, 14.818, -9.55]), { cell: 'tegning2', fit: true, d: 7 });
    A(pic(S(9, 3.4, 0.08), S(11.6, 3.4, 0.08), S(11.6, 32.4, 0.08), S(9, 32.4, 0.08)), { cell: 'maal', fit: true, d: 5 });
    A(box([13.2, 20.2, 27.8], [15, 22.6, 28], { r: 0.1, n: 2, skip: '+z' }), { cell: 'hvit' }); A(box([13.55, 20.7, 27.68], [14.65, 22.1, 27.85], { r: 0.08, skip: '+z' }), { cell: 'bryter', fit: true }); A(box([29.8, 4.2, 9], [30, 6.4, 11.2], { r: 0.1, n: 2, skip: '+x' }), { cell: 'hvit' }); A(pic(E(9.35, 4.55, 0.215), E(10.85, 4.55, 0.215), E(10.85, 6.05, 0.215), E(9.35, 6.05, 0.215)), { cell: 'stikk', fit: true });
    // papirlampe i taket
    const lc = [2, 40, 4]; A(grid(20, 10, (u, v) => { const a = u * 2 * Math.PI, h = 0.14 + v * (Math.PI - 0.28), r = 3.3 * Math.sin(h) * (v === 0 || v === 1 ? 1 : 1 + 0 * (Math.round(v * 10) % 2 ? 1 : -1)); return [lc[0] + Math.cos(a) * r, lc[1] - Math.cos(h) * 3.0, lc[2] - Math.sin(a) * r]; }, { closedU: true }), { cell: 'hvit', d: 3 }); A(tube([[2, 42.9, 4], [2, 45, 4], [2, 48, 4]], 0.08, 5), { cell: 'hvit', d: 3 }); A(lathe([2, 48, 4], [[0.2, -1], [0.9, -0.7], [1.1, 0]], 14), { cell: 'hvit', d: 3 });
    // klistremerker på skapet
    for (const [x, y, r, c, a] of [[21.1, 8.3, 0.95, 'gul', 80], [21.8, 6.1, 0.55, 'rosa', 100], [26.6, 7.2, 0.8, 'turkis', 95]]) A(extrude(star(r, 0.55, a), 0.02, (u, v, d) => [x - u, y + v, 19.032 - d], { tri }), { cell: c });
  }
}

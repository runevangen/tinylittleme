#!/usr/bin/env node
// Ny grafikk i Barnerommet (beta): lager beta3d/rom.json og beta3d/rom.bin. Kjør: node tools/beta_rom.mjs  (teksturene: python3 tools/beta_tex.py)
// Formene står i beta_rom_form.mjs, byggeklossene i beta_rom_geo.mjs. Verktøyet feiler hvis en gangflate, uv1 eller et budsjett er utenfor kontrakten.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { charts, pack, each, rng, sub, cross, len } from './beta_rom_geo.mjs';
// --rom stue: et annet rom enn Barnerommet. Former, atlas, mappe og størrelsen på lyskartet per rom:
const ROM = { barnerom: { form: './beta_rom_form.mjs', atlas: 'beta_rom_atlas.json', dir: 'beta3d', lm: [2048, 1024] }, stue: { form: './beta_rom_form_stue.mjs', atlas: 'beta_rom_atlas_stue.json', dir: 'beta3d/stue', lm: [2048, 1536] },
  bad: { form: './beta_rom_form_bad.mjs', atlas: 'beta_rom_atlas_bad.json', dir: 'beta3d/bad', lm: [2048, 1024] } };
const NAME = process.argv.includes('--rom') ? process.argv[process.argv.indexOf('--rom') + 1] : 'barnerom', RM = ROM[NAME]; if (!RM) throw new Error('ukjent rom ' + NAME);
const { build, MATERIALS, TEXTURES, VIEW, WALK, LOOSE, OPTIONAL = [], MOVING = [], HIDE = [], SELF = [], WITH = {} } = await import(RM.form);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.env.OUT || path.join(root, RM.dir);
const LEVEL = JSON.parse(fs.readFileSync(path.join(root, `levels/${NAME}.level.json`))), ATLAS = JSON.parse(fs.readFileSync(path.join(root, 'tools/' + RM.atlas)));
for (const b of LEVEL.required?.easy?.boxes?.add || []) if (!LEVEL.boxes.some((x) => x.id === b.id)) LEVEL.boxes.push(b);   // ting som bare finnes på Lett
for (const d of LEVEL.gates?.doors || []) if (MOVING.includes(d.id)) LEVEL.boxes.push(d);
const [W, H] = RM.lm, PAD = 2, errs = [], R = rng(5);
const cells = { ...ATLAS.cells }, S = ATLAS.swatches; S.names.forEach((n, i) => { cells[n] = [S.x0 + (i % S.cols) * S.s, S.y0 + Math.floor(i / S.cols) * S.s, S.s, S.s]; });

const AW = ATLAS.size, AH = ATLAS.h || AW, JOIN = Object.values(WITH).flat();   // WITH: bokser som er én ting (karet, toalettet) tegnes og tones ut samlet

// ---- former -> lapper ----
const objs = new Map(), list = [], off = [];
// o: { d: teksler per enhet i lyskartet, s: enheter per repetisjon (tall eller [langs, tvers]), al: 'x'|'y'|'z' (årene), cell: rute i atlaset, band: trebånd i atlaset som gjentas langs årene (p teksler per enhet), fit: strekk bildet over flaten, off: fast forskyvning, tint }
function put(geo, box, mat, o = {}) {
  const k = box + '|' + mat; if (!objs.has(k)) objs.set(k, { box, mat, charts: [] });
  if (!MATERIALS[mat]) throw new Error('ukjent materiale ' + mat);
  const s = Array.isArray(o.s) ? o.s : [o.s || 8, o.s || 8], O = o.off || [R(), R()];
  for (const g of each(geo)) for (const c of charts(g)) {
    if (!c.uv || o.cell || o.band) {
      if (o.band) {
        const cc = cells[o.band]; if (!cc) throw new Error('ukjent bånd ' + o.band); const swap = c.ax === null ? o.al === 'v' : o.al === (c.ax === 2 || c.ax === 3 ? 'z' : 'y'), q = c.lm.map(([a, b]) => (swap ? [b, -a] : [a, b])), lo = Math.min(...q.map((x) => x[1])), w = Math.max(...q.map((x) => x[1])) - lo, h = cc[3] - 12, p = o.p || 40, k = Math.min(p, h / (w || 1)), f = (h - w * k) * O[1];
        c.uv = q.map(([a, b]) => [(a * p) / AW + O[0], 1 - (cc[1] + 6 + f + (b - lo) * k) / AH]);
      } else if (o.cell) {
        const cc = cells[o.cell]; if (!cc) throw new Error('ukjent rute ' + o.cell); const src = c.uv && o.fit !== 'boks' ? c.uv : c.lm, a = [0, 1].map((i) => Math.min(...src.map((q) => q[i]))), b = [0, 1].map((i) => Math.max(...src.map((q) => q[i]))), w = b.map((x, i) => x - a[i]), m = o.fit ? 0.5 : 4, iw = cc[2] - 2 * m, ih = cc[3] - 2 * m;
        const px = o.fit ? null : Math.min(o.px || 24, iw / (w[0] || 1), ih / (w[1] || 1)), fx = o.fit ? 0 : (iw - w[0] * px) * O[0], fy = o.fit ? 0 : (ih - w[1] * px) * O[1];
        c.uv = src.map((q) => { const u = o.fit ? ((q[0] - a[0]) / (w[0] || 1)) * iw : fx + (q[0] - a[0]) * px, v = o.fit ? ((q[1] - a[1]) / (w[1] || 1)) * ih : fy + (q[1] - a[1]) * px; return [(cc[0] + m + u) / AW, 1 - (cc[1] + cc[3] - m - v) / AH]; });
      } else {
        const swap = o.al && (c.ax === null ? o.al === 'v' : o.al === (c.ax === 2 || c.ax === 3 ? 'z' : 'y'));
        c.uv = c.lm.map(([a, b]) => (swap ? [b / s[0] + O[0], -a / s[1] + O[1]] : [a / s[0] + O[0], b / s[1] + O[1]]));
      }
    }
    c.d = o.d ?? 8; const ch = { ...c, obj: k, box }; objs.get(k).charts.push(ch); list.push(ch);
  }
}
build(put, LEVEL);

// ---- lyskart: finn største tetthet som får plass ----
for (const c of list) { c.a = [0, 1].map((i) => Math.min(...c.lm.map((q) => q[i]))); c.w = [0, 1].map((i) => Math.max(1e-4, Math.max(...c.lm.map((q) => q[i])) - c.a[i])); }
const rects = (k) => list.map((c) => { c.px = c.w.map((w) => Math.max(1.5, w * c.d * k)); return { w: Math.ceil(c.px[0]) + 1, h: Math.ceil(c.px[1]) + 1 }; });
let lo = 0.3, hi = 2.5, res = null, best = 0; for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2, q = pack(rects(m), W - PAD, H - PAD, PAD); if (q) { res = q; lo = best = m; } else hi = m; }
if (!res) throw new Error('lyskartet får ikke plass'); rects(best);
list.forEach((c, i) => { const r = res[i]; c.uv1 = c.lm.map((q) => { let x = ((q[0] - c.a[0]) / c.w[0]) * c.px[0] + 0.5, y = ((q[1] - c.a[1]) / c.w[1]) * c.px[1] + 0.5; if (r.rot) [x, y] = [y, x]; return [(r.x + PAD + x) / W, (r.y + PAD + y) / H]; }); });

// ---- kontroll 1: uv1 uten overlapp, og minst 2 teksler mellom lapper ----
{
  const own = new Int32Array(W * H).fill(-1), X = 4, W4 = W * X, H4 = H * X, cov = new Uint8Array(W4 * H4); let over = 0, close = 0, used = 0; const bad = new Map();
  list.forEach((c, ci) => { for (const t of c.t) { const [a, b, d] = t.map((i) => [c.uv1[i][0] * W4, c.uv1[i][1] * H4]), A = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(A) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))); y <= Math.min(H4 - 1, Math.max(a[1], b[1], d[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))); x <= Math.min(W4 - 1, Math.max(a[0], b[0], d[0])); x++) {
      const px = x + 0.5, py = y + 0.5, w0 = ((b[0] - px) * (d[1] - py) - (b[1] - py) * (d[0] - px)) / A, w1 = ((d[0] - px) * (a[1] - py) - (d[1] - py) * (a[0] - px)) / A, w2 = 1 - w0 - w1; const e = 1e-3; if (w0 <= e || w1 <= e || w2 <= e) { if (w0 < 0 || w1 < 0 || w2 < 0) continue; own[(y >> 2) * W + (x >> 2)] = ci; continue; }
      if (cov[y * W4 + x]) { over++; bad.set(c.obj, (bad.get(c.obj) || 0) + 1); } cov[y * W4 + x] = 1; own[(y >> 2) * W + (x >> 2)] = ci;
    } } });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = own[y * W + x]; if (o < 0) continue; used++; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) { const q = own[Math.min(H - 1, y + dy) * W + Math.min(W - 1, x + dx)]; if (q >= 0 && q !== o) close++; } }
  if (over) errs.push(`uv1: ${over} overlappende prøver: ${[...bad].map(([k, n]) => k + ' ' + n).join(', ')}`); if (close) errs.push(`uv1: ${close} teksler ligger inntil en annen lapp`);
  console.log(`uv1: ${list.length} lapper, skala ${best.toFixed(2)} (gulv ${(10 * best).toFixed(1)} teksler/enhet), fylt ${((used / W / H) * 100).toFixed(0)} %`);
}
// ---- kontroll 2: gangflater ----
const tris = new Map(); for (const o of objs.values()) { if (!tris.has(o.box)) tris.set(o.box, []); for (const c of o.charts) for (const t of c.t) tris.get(o.box).push(t.map((i) => c.p[i])); }
for (const [id, opt] of Object.entries(WALK)) {
  const b = LEVEL.boxes.find((x) => x.id === id), T = (tris.get(Object.keys(WITH).find((k) => WITH[k].includes(id)) || id) || []).filter((t) => Math.max(...t.map((p) => p[1])) > b.max[1] - 0.6), top = b.max[1], st = id === 'gulv' ? 2 : 0.3; let mn = 9, mx = -9, hull = 0, n = 0, at = null;
  const xs = (a, c) => { const l = [a + 0.02, a + 0.13]; for (let x = a + st; x < c - 0.14; x += st) l.push(x + 0.013); l.push(c - 0.13, c - 0.02); return l; };
  for (const x of xs(b.min[0], b.max[0])) for (const z of xs(b.min[2], b.max[2])) {
    if (opt.hull?.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3])) continue;
    if (opt.r) { const dx = Math.min(x - b.min[0], b.max[0] - x), dz = Math.min(z - b.min[2], b.max[2] - z); if (dx < opt.r && dz < opt.r && Math.hypot(opt.r - dx, opt.r - dz) > opt.r - 0.1) continue; }   // runde hjørner
    let y = -1e9; for (const [p, q, r] of T) { const A = (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]); if (Math.abs(A) < 1e-9) continue; const u = ((x - p[0]) * (r[2] - p[2]) - (z - p[2]) * (r[0] - p[0])) / A, v = ((q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0])) / A; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; y = Math.max(y, p[1] + u * (q[1] - p[1]) + v * (r[1] - p[1])); }
    const edge = x < b.min[0] + 0.1 || x > b.max[0] - 0.1 || z < b.min[2] + 0.1 || z > b.max[2] - 0.1, d = y - top, corner = (x < b.min[0] + 0.1 || x > b.max[0] - 0.1) && (z < b.min[2] + 0.1 || z > b.max[2] - 0.1); if (corner && y < -1e8) continue; n++;
    if (d < (corner ? -0.5 : edge ? -0.3 : -0.1205) || d > 0.0405) { hull++; at ||= [x, d, z].map((v) => +v.toFixed(2)); } if (!edge) { mn = Math.min(mn, d); mx = Math.max(mx, d); }
  }
  if (hull) errs.push(`gangflate ${id}: ${hull} av ${n} punkter utenfor (første x, avvik, z: ${at})`);
  if (process.env.V) console.log(`gangflate ${id}: ${mn.toFixed(3)} … ${mx.toFixed(3)} (${n})`);
}
// ---- kontroll 3: innenfor boksen ----
const bb = (T) => [0, 1].map((m) => [0, 1, 2].map((i) => { let v = m ? -1e9 : 1e9; for (const t of T) for (const p of t) v = m ? Math.max(v, p[i]) : Math.min(v, p[i]); return v; }));
for (const [id, T] of tris) {
  let b = LEVEL.boxes.find((x) => x.id === id); const d = LEVEL.decor.find((x) => x.id === id); if (d) b = { min: d.pos.map((p, i) => p - d.size[i] / 2), max: d.pos.map((p, i) => p + d.size[i] / 2) }; if (!b) continue;
  if (WITH[id]) b = [id, ...WITH[id]].map((k) => LEVEL.boxes.find((x) => x.id === k)).reduce((a, c) => ({ min: a.min.map((v, i) => Math.min(v, c.min[i])), max: a.max.map((v, i) => Math.max(v, c.max[i])) }));
  const q = bb(T), lim = LOOSE[id] ?? 0.155, out = [0, 1, 2].map((i) => Math.max(b.min[i] - q[0][i], q[1][i] - b.max[i])); if (Math.max(...out) > lim) errs.push(`${id} stikker ut ${out.map((v) => v.toFixed(2))} (grense ${lim})`);
}
for (const b of [...LEVEL.boxes, ...LEVEL.decor]) if (!tris.has(b.id) && !HIDE.includes(b.id) && !SELF.includes(b.id) && !JOIN.includes(b.id)) errs.push(`${b.id} er ikke tegnet`);

// ---- skriv ----
let nv = 0, ni = 0; const O2 = [...objs.values()], objects = [];
for (const o of O2) { const v0 = nv, i0 = ni; for (const c of o.charts) { c.v = nv - v0; nv += c.p.length; ni += c.t.length * 3; } objects.push({ id: o.box + ':' + o.mat, box: o.box, mat: o.mat, v0, vn: nv - v0, i0, in: ni - i0 }); }
const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), uv1 = new Uint16Array(nv * 2), idx = new Uint32Array(ni); let v = 0, k = 0;
for (const o of O2) for (const c of o.charts) { const su = Math.floor(Math.min(...c.uv.map((q) => q[0]))), sv = Math.floor(Math.min(...c.uv.map((q) => q[1]))); c.p.forEach((p, i) => { const l = len(c.n[i]) || 1; pos.set(p, v * 3); nor.set(c.n[i].map((x) => Math.round((x / l) * 127)), v * 4); uv.set([c.uv[i][0] - su, c.uv[i][1] - sv], v * 2); uv1.set(c.uv1[i].map((x) => Math.round(x * 65535)), v * 2); v++; }); for (const t of c.t) for (const i of t) idx[k++] = i + c.v; }
if (pos.some((x) => !Number.isFinite(x)) || uv.some((x) => !Number.isFinite(x))) errs.push('ugyldige tall i formene');
const nt = ni / 3; if (nt > 32000) errs.push(`${nt} trekanter (maks 32000)`); { const n = objects.filter((o) => !OPTIONAL.includes(o.box)).length; if (n > 55) errs.push(`${n} tegnekall (maks 55)`); }
const used = new Set(objects.map((o) => o.mat)), materials = Object.fromEntries(Object.entries(MATERIALS).filter(([n]) => used.has(n))), tx = new Set(Object.values(materials).flatMap((m) => [m.map, m.normalMap, m.roughnessMap].filter(Boolean))), textures = Object.fromEntries(Object.entries(TEXTURES).filter(([n]) => tx.has(n)));
let mem = (W * H * 4 * 4) / 3, dl = 0; for (const t of [...Object.values(textures), VIEW]) { mem += (t.w * t.h * 4 * 4) / 3; const f = path.join(OUT, t.file); if (fs.existsSync(f)) dl += fs.statSync(f).size; else console.log('mangler ' + t.file); }
const buf = Buffer.concat([pos, nor, uv, uv1, idx].map((a) => Buffer.from(a.buffer))); dl += buf.length;
console.log(`${nt} trekanter, ${nv} punkter, ${objects.length} tegnekall, rom.bin ${(buf.length / 1e6).toFixed(2)} MB, nedlasting ${(dl / 1e6).toFixed(2)} MB (uten lys), teksturminne ${(mem / 1048576).toFixed(1)} MB (med lyskart)`);
if (process.env.V) { const by = {}; for (const o of objects) by[o.box] = (by[o.box] || 0) + o.in / 3; console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + ' ' + b).join(', ')); }
if (errs.length) { console.error('FEIL:\n  ' + errs.join('\n  ')); process.exitCode = 1; }
if (!errs.length || process.env.FORCE) {
  fs.mkdirSync(OUT, { recursive: true }); const jf = path.join(OUT, 'rom.json'); let old = {}; try { old = JSON.parse(fs.readFileSync(jf)); } catch { /* første gang */ }
  const j = { v: 1, verts: nv, tris: nt, objects, materials, textures, view: VIEW, ...(OPTIONAL.length ? { optional: OPTIONAL } : {}), ...(MOVING.length ? { moving: MOVING } : {}), ...(HIDE.length || JOIN.length ? { hide: [...HIDE, ...JOIN] } : {}), ...(JOIN.length ? { with: WITH } : {}), ...(old.lm ? { lm: old.lm } : {}), ...(old.probes ? { probes: old.probes } : {}) };
  fs.writeFileSync(path.join(OUT, '.rom.bin.tmp'), buf); fs.writeFileSync(jf + '.tmp', JSON.stringify(j)); fs.renameSync(path.join(OUT, '.rom.bin.tmp'), path.join(OUT, 'rom.bin')); fs.renameSync(jf + '.tmp', jf); console.log('skrevet ' + OUT);
}

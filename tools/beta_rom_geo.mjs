// Ny grafikk (beta): små byggeklosser for former med uv og lyskart-uv (uv1). Brukes av tools/beta_rom.mjs.
// En form er { p:[[x,y,z]], n:[[x,y,z]], t:[[a,b,c]], uv?:[[u,v]], lm?:[[a,b]] }. lm (i enheter) = ferdig utbrettet; ellers brettes den ut etter akser.
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(...a), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const P = (() => { const r = rng(11); return new Float32Array(65536).map(() => r()); })();
export const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, h = y - yi, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (i, j) => P[((j & 255) * 256 + (i & 255)) & 65535]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; };

// avrundet kasse. skip: sider som ikke tegnes ('-y+x …'); sidene rundt går da helt ut. n: ledd i kanten (1 eller 2)
export function box(a, b, { r = 0.1, n = 1, skip = '' } = {}) {
  const c = [0, 1, 2].map((i) => (a[i] + b[i]) / 2), h = [0, 1, 2].map((i) => (b[i] - a[i]) / 2), sk = (ax, s) => skip.includes((s > 0 ? '+' : '-') + 'xyz'[ax]);
  r = Math.min(r, ...h.map((x) => x * 0.95));
  const g = { p: [], n: [], t: [] }, V = new Map();
  const vert = (s, w) => {                                            // s: hjørne, w: vekt mot hver akse (normalretning før skip)
    const k = s.join() + '|' + w.join(); if (V.has(k)) return V.get(k);
    const l = Math.hypot(...w), nn = w.map((x, i) => (x / l) * s[i]), p = [0, 1, 2].map((i) => c[i] + s[i] * (sk(i, s[i]) ? h[i] : h[i] - r + r * (w[i] / l)));
    V.set(k, g.p.length); g.p.push(p); g.n.push(nn); return g.p.length - 1;
  };
  const tri = (i, j, k) => { const A = g.p[i], f = cross(sub(g.p[j], A), sub(g.p[k], A)); if (len(f) < 1e-9) return; const m = add(add(g.n[i], g.n[j]), g.n[k]); g.t.push(dot(f, m) >= 0 ? [i, j, k] : [i, k, j]); };
  const quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); };
  const e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], S = [-1, 1];
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (const s of S) { if (sk(ax, s)) continue; const q = (i, j) => { const o = []; o[ax] = s; o[u] = i; o[v] = j; return vert(o, e[ax]); }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); } }
  if (r > 0) for (let ax = 0; ax < 3; ax++) {                            // kanter langs ax
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    for (const su of S) for (const sv of S) {
      if (sk(u, su) || sk(v, sv)) continue;
      const ring = [e[u], ...(n > 1 ? [add(e[u], e[v])] : []), e[v]];
      for (let i = 0; i + 1 < ring.length; i++) { const q = (s, w) => { const o = []; o[ax] = s; o[u] = su; o[v] = sv; return vert(o, w); }; quad(q(-1, ring[i]), q(1, ring[i]), q(1, ring[i + 1]), q(-1, ring[i + 1])); }
    }
  }
  if (r > 0) for (const x of S) for (const y of S) for (const z of S) {
    if (sk(0, x) || sk(1, y) || sk(2, z)) continue; const s = [x, y, z];
    if (n > 1) { const A = vert(s, e[0]), B = vert(s, e[1]), C = vert(s, e[2]), ab = vert(s, add(e[0], e[1])), bc = vert(s, add(e[1], e[2])), ca = vert(s, add(e[2], e[0])); tri(A, ab, ca); tri(B, bc, ab); tri(C, ca, bc); tri(ab, bc, ca); } else tri(vert(s, e[0]), vert(s, e[1]), vert(s, e[2]));
  }
  return g;
}
// flate fra f(i/nu, j/nv) -> [x,y,z]; lm i buelengde. closed: lukket i u-retning (samme normal i sømmen)
export function grid(nu, nv, f, { flip = false, closedU = false, closedV = false, uv = null, lm = null } = {}) {
  const g = { p: [], n: [], t: [], uv: uv ? [] : undefined, lm: [] }, W = nu + 1, P2 = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); P2.push(p); g.p.push(p); g.n.push([0, 0, 0]); if (uv) g.uv.push(uv(i / nu, j / nv, p)); }
  const row = [], col = []; let L = 0;                                    // gjennomsnittlig lengde per rute i begge retninger
  for (let i = 0; i <= nu; i++) { if (i) { let s = 0; for (let j = 0; j <= nv; j++) s += len(sub(P2[j * W + i], P2[j * W + i - 1])); L += s / (nv + 1); } row.push(L); } L = 0;
  for (let j = 0; j <= nv; j++) { if (j) { let s = 0; for (let i = 0; i <= nu; i++) s += len(sub(P2[j * W + i], P2[(j - 1) * W + i])); L += s / (nu + 1); } col.push(L); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.lm.push(lm ? lm(i / nu, j / nv) : [row[i], col[j]]);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; for (const t of ((i + j) & 1 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]])) { const u = flip ? [t[0], t[2], t[1]] : t, n = cross(sub(P2[u[1]], P2[u[0]]), sub(P2[u[2]], P2[u[0]])); if (len(n) < 1e-10) continue; g.t.push(u); for (const k of u) g.n[k] = add(g.n[k], n); } }
  if (closedU) for (let j = 0; j <= nv; j++) { const a = j * W, b = a + nu, s = add(g.n[a], g.n[b]); g.n[a] = g.n[b] = s; }
  if (closedV) for (let i = 0; i <= nu; i++) { const a = i, b = nv * W + i, s = add(g.n[a], g.n[b]); g.n[a] = g.n[b] = s; }
  const pole = new Map(); g.p.forEach((p, i) => { const k = p.map((x) => x.toFixed(5)).join(); if (!pole.has(k)) pole.set(k, []); pole.get(k).push(i); });
  for (const l of pole.values()) if (l.length > 2) { const s = l.reduce((q, i) => add(q, g.n[i]), [0, 0, 0]); for (const i of l) g.n[i] = s; }
  g.n = g.n.map(nrm); return g;
}
// dreieform: prof = [[r, h], …] nedenfra og opp; knekk: indekser der kanten skal være skarp
export function lathe(c, prof, seg = 16, { axis = 1, sharp = [], arc = Math.PI * 2, a0 = 0 } = {}) {
  const out = []; let s = 0; const cuts = [...sharp, prof.length - 1];
  for (const e of cuts) { const q = prof.slice(s, e + 1); s = e; if (q.length < 2) continue; out.push(grid(seg, q.length - 1, (u, v) => { const [r, h] = q[Math.round(v * (q.length - 1))], a = a0 + u * arc, k = [Math.cos(a) * r, h, -Math.sin(a) * r]; return add(c, axis === 1 ? k : axis === 2 ? [k[0], -k[2], k[1]] : [k[1], k[2] * -1, -k[0]]); }, { closedU: arc > 6.28 })); }
  return merge(out);
}
export const disc = (c, r, seg = 12, { axis = 1, s = 1 } = {}) => { const g = { p: [c], n: [[0, 0, 0]], t: [] }; g.n[0][axis] = s; const u = (axis + 1) % 3, v = (axis + 2) % 3; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, p = [...c]; p[u] += Math.cos(a) * r; p[v] += Math.sin(a) * r; g.p.push(p); g.n.push([...g.n[0]]); } for (let i = 0; i < seg; i++) { const a = 1 + i, b = 1 + ((i + 1) % seg); g.t.push(s > 0 ? [0, a, b] : [0, b, a]); } return g; };
export const sphere = (c, r, seg = 12, rows = 8, k = [1, 1, 1]) => grid(seg, rows, (u, v) => { const a = u * 2 * Math.PI, h = v * Math.PI; return [c[0] + Math.cos(a) * Math.sin(h) * r * k[0], c[1] - Math.cos(h) * r * k[1], c[2] - Math.sin(a) * Math.sin(h) * r * k[2]]; }, { closedU: true });
export const vreng = (g) => { g.t = g.t.map(([a, b, c]) => [a, c, b]); g.n = g.n.map((n) => mul(n, -1)); return g; };
// rør langs punkter
export function tube(pts, r, seg = 6, { closed = false, caps = false } = {}) {
  const n = pts.length, fr = []; let up = null;
  for (let i = 0; i < n; i++) { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = nrm(sub(b, a)); if (!up) up = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const x = nrm(cross(up, t)), y = cross(t, x); up = y; fr.push([x, y]); }
  const m = closed ? n : n - 1, R = (i) => (typeof r === 'function' ? r(i / (n - 1)) : r);
  const g = grid(m, seg, (u, v) => { const i = Math.round(u * m) % n, a = v * 2 * Math.PI, [x, y] = fr[i]; return add(pts[i], add(mul(x, Math.cos(a) * R(i)), mul(y, Math.sin(a) * R(i)))); }, { closedU: closed, closedV: true });
  { let s = 0; for (const t of g.t) { const [a, b, c] = t, i = Math.floor(a / (m + 1)); void i; const k = a % (m + 1), o = pts[k % n]; s += dot(cross(sub(g.p[b], g.p[a]), sub(g.p[c], g.p[a])), sub(mul(add(add(g.p[a], g.p[b]), g.p[c]), 1 / 3), o)); } if (s < 0) vreng(g); }                     // alltid utover
  if (!caps) return g; const cap = (i, s) => { const t = nrm(cross(fr[i][0], fr[i][1])), d = { p: [pts[i]], n: [mul(t, s)], t: [] }; for (let k = 0; k < seg; k++) { const a = (k / seg) * 2 * Math.PI; d.p.push(add(pts[i], add(mul(fr[i][0], Math.cos(a) * R(i)), mul(fr[i][1], Math.sin(a) * R(i))))); d.n.push(mul(t, s)); } for (let k = 0; k < seg; k++) d.t.push([0, 1 + k, 1 + ((k + 1) % seg)]); const out = sub(pts[i], pts[i ? i - 1 : 1]); if (dot(out, d.n[0]) < 0) d.n = d.n.map((q) => mul(q, -1)); const [A, B, C] = d.t[0]; if (dot(cross(sub(d.p[B], d.p[A]), sub(d.p[C], d.p[A])), d.n[0]) < 0) d.t = d.t.map(([x, y, z]) => [x, z, y]); return d; };
  return merge([g, cap(0, -1), cap(n - 1, 1)]);
}
// trekk ut en flat form (punkter mot klokka i planet u,v) langs normalen. pos(u,v,d) -> verden
export function extrude(poly, d, pos, { bevel = 0, holes = [], tri }) {
  const out = [], faces = tri(poly, holes), all = [...poly, ...holes.flat()], flat = { p: all.map(([u, v]) => pos(u, v, d)), n: [], t: faces.map((t) => [...t]) };
  const N = nrm(sub(pos(0, 0, 1), pos(0, 0, 0))); flat.n = all.map(() => N); flat.t = flat.t.map(([a, b, c]) => dot(cross(sub(flat.p[b], flat.p[a]), sub(flat.p[c], flat.p[a])), N) > 0 ? [a, b, c] : [a, c, b]); out.push(flat);
  const area = (l) => l.reduce((q, [x, y], i) => { const [X, Y] = l[(i + 1) % l.length]; return q + x * Y - X * y; }, 0), o0 = pos(0, 0, 0), hand = Math.sign(dot(cross(sub(pos(1, 0, 0), o0), sub(pos(0, 1, 0), o0)), N));
  for (const [l, s] of [[poly, 1], ...holes.map((h) => [h, -1])]) for (let i = 0; i < l.length; i++) { const A = l[i], B = l[(i + 1) % l.length], q = [pos(...A, 0), pos(...B, 0), pos(...B, d), pos(...A, d)], n = nrm(cross(sub(q[1], q[0]), sub(q[2], q[0]))); const w = { p: q, n: [n, n, n, n], t: [[0, 1, 2], [0, 2, 3]] }; out.push(Math.sign(area(l)) * hand * s < 0 ? vreng(w) : w); }
  return merge(out, true);
}
export const quad = (a, b, c, d) => { const n = nrm(cross(sub(b, a), sub(c, a))); return { p: [a, b, c, d], n: [n, n, n, n], t: [[0, 1, 2], [0, 2, 3]] }; };
export function merge(l, auto = false) {                                    // flere former i én; hver beholder sin egen utbretting
  return { parts: l.flatMap((g) => g.parts || [g]) };
}
export const each = (g) => g.parts || [g];
export function xf(g, { rot = [0, 0, 0], at = [0, 0, 0], s = 1 } = {}) {       // roter (x, så y, så z) og flytt
  const R = (v) => { let [x, y, z] = v, c, k; c = Math.cos(rot[0]); k = Math.sin(rot[0]); [y, z] = [y * c - z * k, y * k + z * c]; c = Math.cos(rot[1]); k = Math.sin(rot[1]); [x, z] = [x * c + z * k, -x * k + z * c]; c = Math.cos(rot[2]); k = Math.sin(rot[2]); [x, y] = [x * c - y * k, x * k + y * c]; return [x, y, z]; };
  return { parts: each(g).map((q) => ({ ...q, p: q.p.map((v) => add(R(mul(v, s)), at)), n: q.n.map(R), src: q.src || q.p.map((v) => mul(v, s)), srcN: q.srcN || q.n })) };
}

// ---- utbretting: trekanter deles i lapper etter akse og sammenheng ----
const AX = (n) => { const a = [Math.abs(n[0]), Math.abs(n[1]) * 1.01, Math.abs(n[2]) * 1.005], i = a[1] >= a[0] && a[1] >= a[2] ? 1 : a[2] >= a[0] ? 2 : 0; return i * 2 + (n[i] < 0 ? 1 : 0); };
export const proj = (ax, p) => ax === 0 ? [-p[2], p[1]] : ax === 1 ? [p[2], p[1]] : ax === 2 ? [p[0], -p[2]] : ax === 3 ? [p[0], p[2]] : ax === 4 ? [p[0], p[1]] : [-p[0], p[1]];
export function charts(g) {                                                   // -> [{ p, n, uv|null, ax, lm, t, src }]
  if (g.lm) return [{ p: g.p, n: g.n, uv: g.uv, lm: g.lm, t: g.t, ax: null, src: g.src }];
  const sp = g.src || g.p, key = sp.map((q) => q.map((x) => Math.round(x * 2000)).join()), ids = new Map(), par = [];
  const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const ax = g.t.map((t) => AX(cross(sub(sp[t[1]], sp[t[0]]), sub(sp[t[2]], sp[t[0]]))));
  g.t.forEach((t, i) => { par[i] = i; }); g.t.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = key[t[k]], b = key[t[(k + 1) % 3]], e = ax[i] + ':' + (a < b ? a + '/' + b : b + '/' + a); if (ids.has(e)) par[find(i)] = find(ids.get(e)); else ids.set(e, i); } });
  const grp = new Map(); g.t.forEach((t, i) => { const r = find(i); if (!grp.has(r)) grp.set(r, []); grp.get(r).push(i); });
  const out = []; for (const l of grp.values()) { const c = { p: [], n: [], uv: g.uv ? [] : null, lm: [], t: [], ax: ax[l[0]], src: [] }, m = new Map(); for (const i of l) c.t.push(g.t[i].map((v) => { if (!m.has(v)) { m.set(v, c.p.length); c.p.push(g.p[v]); c.n.push(g.n[v]); c.src.push(sp[v]); if (g.uv) c.uv.push(g.uv[v]); c.lm.push(proj(c.ax, sp[v])); } return m.get(v); })); out.push(c); }
  return out;
}

// ---- pakking av lyskartet ----
export function pack(rects, W, H, pad) {                                       // rects: [{w,h}] i teksler -> x,y,rot; null hvis det ikke er plass (skyline)
  const o = rects.map((r, i) => i).sort((a, b) => Math.max(rects[b].w, rects[b].h) - Math.max(rects[a].w, rects[a].h) || rects[b].w - rects[a].w);
  let sky = [[0, 0, W]]; const res = [], free = [];
  for (const i of o) {
    const r = rects[i]; let best = null;
    for (const rot of [0, 1]) { const w = (rot ? r.h : r.w) + pad, h = (rot ? r.w : r.h) + pad; for (const [fi, f] of free.entries()) if (w <= f.w && h <= f.h) { const s = Math.min(f.w - w, f.h - h) + 0.001 * (f.w * f.h - w * h) - 1e6; if (!best || s < best.s) best = { s, fi, x: f.x, y: f.y, w, h, rot }; } }
    if (!best) for (const rot of [0, 1]) { const w = (rot ? r.h : r.w) + pad, h = (rot ? r.w : r.h) + pad;
      for (let k = 0; k < sky.length; k++) { const x = sky[k][0]; if (x + w > W) break; let y = 0, left = w, m = k, waste = 0; while (left > 0) { y = Math.max(y, sky[m][1]); left -= sky[m][2]; m++; } if (y + h > H) continue; for (let q = k, l = w; q < m; q++) { const sw = Math.min(l, sky[q][2]); waste += (y - sky[q][1]) * sw; l -= sw; } const s = (y + h) * 4 + waste * 0.05; if (!best || s < best.s) best = { s, k, x, y, w, h, rot }; } }
    if (!best) return null;
    res[i] = best;
    if (best.fi !== undefined) { const f = free.splice(best.fi, 1)[0], rw = f.w - best.w, rh = f.h - best.h; if (rw * f.h > rh * f.w) { free.push({ x: f.x + best.w, y: f.y, w: rw, h: f.h }, { x: f.x, y: f.y + best.h, w: best.w, h: rh }); } else free.push({ x: f.x + best.w, y: f.y, w: rw, h: best.h }, { x: f.x, y: f.y + best.h, w: f.w, h: rh }); continue; }
    const ns = [], x1 = best.x + best.w; for (const s of sky) { const a = s[0], b = a + s[2]; if (b <= best.x || a >= x1) { ns.push(s); continue; } const u0 = Math.max(a, best.x), u1 = Math.min(b, x1); if (best.y > s[1]) free.push({ x: u0, y: s[1], w: u1 - u0, h: best.y - s[1] }); if (a < best.x) ns.push([a, s[1], best.x - a]); if (b > x1) ns.push([x1, s[1], b - x1]); }
    ns.push([best.x, best.y + best.h, best.w]); ns.sort((a, b) => a[0] - b[0]); sky = []; for (const s of ns) { const l = sky[sky.length - 1]; if (l && Math.abs(l[1] - s[1]) < 1e-6) l[2] += s[2]; else sky.push([...s]); }
  }
  return res;
}

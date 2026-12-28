// R421 (fra Rune): broen gir etter i rommet som én bro. Før sank bare planken under føttene, stiv og rett ned, og skjøtene åpnet seg.
// Nå regnes én bøyelinje for hele bygget: null der broen er festet, størst under figuren (formen til en bjelke på to støtter med én last).
// Alt på samme sted langs broen (gulv, bjelker, tau, tverrstag) flyttes like mye, så leddene henger sammen, og kollisjonsboksene følger samme linje.
// Bruddgrensen er uendret (build_live_logic.js). Ren logikk (ingen DOM, ingen three.js; test_buildsag.mjs). Kobling: build.js liveUpdate.
import { DEFL_MAX } from './build_live_logic.js';

export const SAG = { w: 13, z: 0.6, follow: 14, spanRef: 6, spanMin: 0.45, spanMax: 1.25, near: 0.7, fade: 0.8, seg: 0.8, tol: 0.55 };   // w/z: fjæra (rad/s og demping, ett lite etterslep), follow: hvor fort linja følger figuren bortover

// feste-stedene (u) som bygget faktisk er bygd i: et anker som ligger på en del. segs: [{ a: {u,v}, b: {u,v} }] = delenes midtlinjer
export function supportsOf(anchors, segs, tol = SAG.tol) {
  const us = [];
  for (const a of anchors || []) {
    const hit = (segs || []).some(({ a: p, b: q }) => { const du = q.u - p.u, dv = q.v - p.v, l2 = du * du + dv * dv || 1e-9, t = Math.max(0, Math.min(1, ((a.u - p.u) * du + (a.v - p.v) * dv) / l2)); return Math.hypot(a.u - p.u - t * du, a.v - p.v - t * dv) <= tol; });
    if (hit && !us.some((u) => Math.abs(u - a.u) < 0.3)) us.push(a.u);
  }
  return us.sort((x, y) => x - y);
}
export const spanOf = (sup, u) => { for (let i = 0; i + 1 < sup.length; i++) if (u >= sup[i] && u <= sup[i + 1]) return { a: sup[i], b: sup[i + 1], L: sup[i + 1] - sup[i] }; return null; };

// hvor mye broen synker på midten av spennet for en last (figur-enheter): samme metting som før (build_live_logic.deflection), mer på lange spenn
export function sagAmp(load, cap, L, k = 1) {
  if (!(load > 0) || !(cap > 0) || !(L > 0)) return 0;
  const r = Math.min(1, load / cap), f = (1 - Math.exp(-3 * r)) / (1 - Math.exp(-3));
  return DEFL_MAX * f * Math.min(SAG.spanMax, Math.max(SAG.spanMin, L / SAG.spanRef)) * Math.max(1, k);
}
// nedbøyningen (enheter, positiv = ned) ved u når lasten står ved u0 og midten av spennet ville sunket amp
export function sagAt(sup, u, u0, amp) {
  if (!amp) return 0; const s = spanOf(sup, u0); if (!s || u <= s.a || u >= s.b) return 0;
  const L = s.L, a = Math.min(L - 0.02, Math.max(0.02, u0 - s.a)), b = L - a, x = u - s.a;
  return x <= a ? amp * 2 * x * (L * L - b * b - x * x) / (a * L * L) : amp * 2 * (L - x) * (L * L - a * a - (L - x) * (L - x)) / (b * L * L);
}
// en kollisjonsboks er flat: den legges i høyden bøyelinja har der figuren står (nær boksen), ellers ved boksens nærmeste ende
export function boxU(u0, u1, up) {
  const near = Math.min(u1, Math.max(u0, up)), d = Math.abs(up - near); if (d <= SAG.near) return up;
  const w = Math.min(1, (d - SAG.near) / SAG.fade); return up + (near - up) * w;
}
// samlet last og tyngdepunkt av det som står på bygget: [{ u, load }]
export function loadCenter(standing) {
  let n = 0, m = 0; for (const s of standing || []) { const l = Number.isFinite(s.load) ? s.load : 1; n += l; m += l * s.u; }
  return n > 0 ? { load: n, u: m / n } : null;
}
export const sagState = () => ({ u0: null, amp: 0, vel: 0, max: 0 });
// ett bilde: fjær mot målet. Retur: true mens noe beveger seg eller er bøyd
export function sagStep(st, target, u, dt) {
  dt = Math.min(0.05, Math.max(0, dt || 0));
  if (u !== null && Number.isFinite(u)) st.u0 = st.u0 === null || Math.abs(st.amp) < 0.01 ? u : st.u0 + (u - st.u0) * (1 - Math.exp(-SAG.follow * dt));
  const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) { st.vel += (SAG.w * SAG.w * (target - st.amp) - 2 * SAG.z * SAG.w * st.vel) * h; st.amp += st.vel * h; }
  if (!(target > 0) && Math.abs(st.amp) < 0.002 && Math.abs(st.vel) < 0.02) { st.amp = 0; st.vel = 0; }
  st.max = Math.max(st.max, st.amp); return st.amp !== 0 || target > 0;
}
// del en BoxGeometry (24 hjørner først) i skiver langs lokal x, så en lang planke kan bøye seg. attrs: { navn: { size, array } }. Retur { attrs, index }
export function splitBox(attrs, index, w) {
  const n = Math.max(1, Math.ceil(w / SAG.seg)), names = Object.keys(attrs), out = {}, idx = []; for (const k of names) out[k] = [];
  let c = 0; const put = (i, j, t) => { for (const k of names) { const { size, array } = attrs[k]; for (let q = 0; q < size; q++) out[k].push(array[i * size + q] + (array[j * size + q] - array[i * size + q]) * t); } return c++; };
  for (let f = 0; f < 6; f++) { const v = f * 4, m = f < 2 ? 1 : n; let p = null;
    for (let s = 0; s <= m; s++) { const q = [put(v, v + 1, s / m), put(v + 2, v + 3, s / m)]; if (p) idx.push(p[0], p[1], q[0], p[1], q[1], q[0]); p = q; } }
  const total = attrs.position.array.length / 3, off = c - 24; for (let i = 24; i < total; i++) put(i, i, 0);   // knotter: som de er
  for (const i of index) if (i >= 24) idx.push(i + off);
  return { attrs: out, index: idx };
}
export const sagLine = (id, sup, amp, u) => `R421 broen bøyer seg i rommet: ${id}, ${sup.length} fester, ${amp.toFixed(2)} enheter ved ${u.toFixed(1)}`;

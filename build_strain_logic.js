// R340: belastningen synes uten fargeskift (Fra Rune, Brobygging 2.0 del 4, «Bygging er samme spill»).
// Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_strain.mjs). Brukes av byggeskjermen (build.js + build_strain_view.js)
// og 3D-filmen i PRØV (build_cine3d_view.js), så Byggeskolen, Bygg i verden og brobrettene får det samme (delt kode).
// En stav som nærmer seg grensen viser det med materialets eget uttrykk, aldri med en ny farge på staven:
//  - tre: små sprekker fra kanten og inn, fliser som står ut, og sagstøv som drysser,
//  - stål: små gnister som spruter fra det mest belastede stedet,
//  - tau og kabel: frynser (fibre som står ut) og en liten skjelving (knirk); fiberbiter drysser.
// Stedet på staven er der den bøyer mest (største knekk i kjeden), ellers midten. Ingen tilfeldighet: fast tallrekke, så samme prøve ser lik ut.
// Billig: høyst STRAIN.max staver om gangen og høyst STRAIN.maxBits biter; ingen nye objekter i 3D (se build_cine3d_view.js).
import { partType } from './build_logic.js';
import { parseRod } from './build_materials.js';

export const STRAIN_DEF = Object.freeze({ on: true, from: 0.6, max: 6, rate: 16, maxBits: 70 });
export const STRAIN = { ...STRAIN_DEF };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export function setStrainCfg(c = {}) {
  if (c.on !== undefined) STRAIN.on = !!c.on;
  if (c.from !== undefined) STRAIN.from = num(c.from, 0.3, 0.95, STRAIN_DEF.from);
  if (c.max !== undefined) STRAIN.max = Math.round(num(c.max, 1, 12, STRAIN_DEF.max));
  return STRAIN;
}
export const resetStrainCfg = () => Object.assign(STRAIN, STRAIN_DEF);

// materialet slik det skal oppføre seg: 'wood' | 'steel' | 'rope'
export function strainMat(type) {
  const r = parseRod(type), m = r ? r.mat : partType(type)?.mat;
  return m === 'steel' ? 'steel' : m === 'rope' || m === 'cable' ? 'rope' : 'wood';
}
// hvor nær grensen (0 = under terskelen, 1 = ved brudd)
export const strainLevel = (s, from = STRAIN.from) => (Number.isFinite(s) && s > from ? Math.min(1, (s - from) / Math.max(0.05, 1 - from)) : 0);
export const MAT_NAME = { wood: 'tre sprekker', steel: 'stål gnistrer', rope: 'tau frynser seg' };

// stedet på en kjede av punkter der den bøyer mest: { u, v, ang } (ang = retningen langs staven der)
export function hotSpot(pts) {
  if (!pts || !pts.length) return null;
  if (pts.length === 1) return { u: pts[0].u, v: pts[0].v, ang: 0 };
  let best = -1, bi = (pts.length - 1) >> 1;
  for (let i = 1; i + 1 < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1], t1 = Math.atan2(b.v - a.v, b.u - a.u), t2 = Math.atan2(c.v - b.v, c.u - b.u);
    let d = Math.abs(t2 - t1); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > best + 1e-6) { best = d; bi = i; }
  }
  if (best < 0.004) bi = (pts.length - 1) >> 1;   // rett stav: midten
  const p = pts[bi], q = pts[Math.min(pts.length - 1, bi + 1)], o = pts[Math.max(0, bi - 1)];
  const half = pts.length % 2 === 0 && best < 0.004;   // like mange punkter og rett: mellom de to i midten
  const u = half ? (p.u + q.u) / 2 : p.u, v = half ? (p.v + q.v) / 2 : p.v;
  return { u, v, ang: Math.atan2(q.v - o.v, q.u - o.u) };
}

// de mest belastede delene akkurat nå: [{ id, type, mat, k, s, u, v, ang, h }], sortert med den nærmeste brudd først, høyst cfg.max
export function strainSpots(parts, cfg = STRAIN) {
  if (!cfg.on) return [];
  const out = [];
  for (const p of parts || []) {
    if (!p || p.broken || p.fall) continue;
    const k = strainLevel(p.stress, cfg.from); if (!(k > 0)) continue;
    const t = partType(p.type); if (!t) continue;
    let s;
    if (p.kind === 'chain') s = hotSpot(p.pts); else s = { u: p.u, v: p.v, ang: p.rot || 0 };
    if (!s || !Number.isFinite(s.u) || !Number.isFinite(s.v)) continue;
    out.push({ id: p.id, type: p.type, mat: strainMat(p.type), k, s: p.stress, u: s.u, v: s.v, ang: s.ang, h: t.h || 0.4 });
  }
  out.sort((a, b) => b.k - a.k || (a.id < b.id ? -1 : 1));
  return out.length > cfg.max ? out.slice(0, cfg.max) : out;
}

const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const idSeed = (id) => { let h = 7; const s = String(id); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; };

// merker på selve staven, i stavens egne mål: x langs staven (enheter fra stedet), y på tvers (-1..1 = kanten; > 1 står ut).
// Hver linje er [x0, y0, x1, y1, x2, y2] (to strekk). kind: 'crack' (sprekk, mørkere tone av stavens egen farge), 'splinter' (flis, stavens farge), 'fray' (frynse, tauets farge).
// Flere og dypere jo nærmere brudd. Stål får ingen merker (gnistene er biter, se createStrain).
export function strainMarks(spot) {
  const out = [], k = spot.k, sd = idSeed(spot.id);
  if (spot.mat === 'wood') {
    const n = 1 + Math.floor(k * 3.2);
    for (let i = 0; i < n; i++) {
      const a = rnd(sd + i * 3.1), b = rnd(sd + i * 5.7), side = i % 2 ? -1 : 1, x = (i - (n - 1) / 2) * 0.2 + (a - 0.5) * 0.08, d = 0.35 + 0.55 * k * (0.6 + 0.4 * b);
      out.push({ kind: 'crack', p: [x, side, x + (b - 0.5) * 0.12, side * (1 - d * 0.55), x + (a - 0.5) * 0.1, side * (1 - d)] });
    }
    if (k > 0.45) for (let i = 0; i < 1 + Math.floor((k - 0.45) * 4); i++) {
      const a = rnd(sd + 40 + i), side = i % 2 ? 1 : -1, x = (a - 0.5) * 0.5;
      out.push({ kind: 'splinter', p: [x - 0.05, side, x + 0.06, side * (1.25 + 0.35 * k), x + 0.14, side * (1.45 + 0.4 * k)] });
    }
  } else if (spot.mat === 'rope') {
    const n = 2 + Math.floor(k * 5);
    for (let i = 0; i < n; i++) {
      const a = rnd(sd + i * 2.3), b = rnd(sd + i * 4.1), side = i % 2 ? -1 : 1, x = (a - 0.5) * 0.6, l = 1.3 + 0.7 * k * (0.5 + b);
      out.push({ kind: 'fray', p: [x, side * 0.8, x + (b - 0.5) * 0.12, side * (0.8 + (l - 0.8) * 0.6), x + (b - 0.3) * 0.2, side * l] });
    }
  }
  return out;
}
// knirk: en liten skjelving på tvers (enheter) for tau nær grensen; 0 ellers. t = tid (s)
export const creakShake = (spot, t) => (spot.mat === 'rope' && spot.k > 0.3 ? 0.03 * spot.k * Math.sin(t * 47 + idSeed(spot.id)) : 0);

// fra stavens mål til byggestedets (u, v): x langs, y på tvers i halve høyder
export function toSite(spot, x, y) {
  const c = Math.cos(spot.ang), s = Math.sin(spot.ang), hy = y * spot.h / 2;
  return { u: spot.u + c * x - s * hy, v: spot.v + s * x + c * hy };
}

// biter (støv, gnister, fibre) fra stavene nær grensen. Én per byggeskjerm; step(dt, spots) hvert bilde, bits() til tegningen.
export const STRAIN_BIT = {
  dust:     { life: 1.1, grav: 1.6, drag: 0.6, len: 0.07, cols: ['#e6d3ad', '#d2b98c', '#f1e4c8'] },
  splinter: { life: 0.9, grav: 14, drag: 0, len: 0.2, cols: ['#c89b5a', '#8a5a2b', '#e6c38d'] },
  spark:    { life: 0.32, grav: 16, drag: 0, len: 0.16, cols: ['#ffe9a3', '#fff7dc', '#ffc457'] },
  fiber:    { life: 1.0, grav: 2.2, drag: 0.5, len: 0.11, cols: ['#e3cf9c', '#c9ad73', '#f3e6c6'] },
};
export function createStrain(cfg = STRAIN) {
  const bits = [], acc = new Map(), seen = new Set(); let seq = 0, made = 0;
  const kindOf = (mat, i) => (mat === 'steel' ? 'spark' : mat === 'rope' ? 'fiber' : i % 4 === 3 ? 'splinter' : 'dust');
  function spawn(sp) {
    if (bits.length >= cfg.maxBits) return;
    const n = ++seq, a = rnd(n), b = rnd(n + 0.37), c = rnd(n + 0.71), kind = kindOf(sp.mat, n), K = STRAIN_BIT[kind];
    const side = b < 0.5 ? -1 : 1, at = toSite(sp, (a - 0.5) * 0.3, side);
    let vx = (a - 0.5) * 0.8, vy = -0.2;
    if (kind === 'spark') { vx = (a - 0.5) * 7; vy = 1.5 + b * 4; }
    else if (kind === 'splinter') { vx = (a - 0.5) * 3; vy = 1 + b * 2.5; }
    const sp0 = Math.hypot(vx, vy) || 1;
    bits.push({ kind, u: at.u, v: at.v, vx, vy, t: 0, life: K.life * (0.7 + 0.6 * c), col: K.cols[n % K.cols.length], len: K.len, rot: c * 6.28, z: b - 0.5, a: 1, du: vx / sp0, dv: vy / sp0 });
    made++;
  }
  return {
    // spots = strainSpots(...). Returnerer materialene som viste seg første gang denne prøven (til logEv)
    step(dt, spots) {
      const fresh = [];
      if (!(dt > 0)) return fresh;
      dt = Math.min(0.05, dt);
      for (const b of bits) { const K = STRAIN_BIT[b.kind]; b.t += dt; b.vy -= K.grav * dt; if (K.drag) b.vx *= Math.exp(-K.drag * dt); b.u += b.vx * dt; b.v += b.vy * dt; b.rot += dt * 4; b.a = Math.max(0, 1 - b.t / b.life); const sp = Math.hypot(b.vx, b.vy) || 1; b.du = b.vx / sp; b.dv = b.vy / sp; }
      for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t > bits[i].life) bits.splice(i, 1);
      if (!cfg.on) return fresh;
      for (const sp of spots || []) {
        if (!seen.has(sp.mat)) { seen.add(sp.mat); fresh.push(sp); }
        let x = (acc.get(sp.id) || 0) + cfg.rate * (sp.mat === 'steel' ? 1.4 : 1) * sp.k * sp.k * dt;
        while (x >= 1) { spawn(sp); x -= 1; }
        acc.set(sp.id, x);
      }
      return fresh;
    },
    // til tegningen (samme liste hvert bilde, ingen nye objekter; bare les): { kind, u, v, a (0..1 synlighet), col, len, rot, z (-0.5..0.5 i dybden), du, dv (retning for gnistspor) }
    bits: () => bits,
    get count() { return bits.length; }, get made() { return made; }, get seen() { return [...seen]; },
    clear() { bits.length = 0; acc.clear(); seen.clear(); seq = 0; made = 0; },
  };
}
export const strainLog = (sp) => `R340 belastning synes: ${MAT_NAME[sp.mat] || sp.mat} (${sp.id}, ${Math.round(Math.min(1.5, sp.s) * 100)} % av grensen)`;

// R340: belastningen synes uten fargeskift (Fra Rune, Brobygging 2.0 del 4, «Bygging er samme spill»).
// Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_strain.mjs). Brukes av byggeskjermen (build.js + build_strain_view.js)
// og 3D-filmen i PRØV (build_cine3d_view.js), så Byggeskolen, Bygg i verden og brobrettene får det samme (delt kode).
// En stav som nærmer seg grensen viser det med materialets eget uttrykk, aldri med en ny farge på staven:
//  - tre: små sprekker fra kanten og inn, fliser som står ut, og sagstøv som drysser,
//  - stål: små gnister som spruter fra det mest belastede stedet,
//  - tau og kabel: frynser (fibre som står ut) og en liten skjelving (knirk); fiberbiter drysser.
// Stedet på staven er der den bøyer mest (største knekk i kjeden), ellers midten. Ingen tilfeldighet: fast tallrekke, så samme prøve ser lik ut.
// Billig: høyst STRAIN.max staver om gangen og høyst STRAIN.maxBits biter; ingen nye objekter i 3D (se build_cine3d_view.js).
// R345 (Fra tester: Rune, v2.427): for mange merker spredt over hele broen. Nå bare de stavene som faktisk er nær å ryke: terskel 80 % av grensen,
// høyst 3 staver om gangen (de mest belastede), og en stav som vises holder seg (hysterese, ingen blinking). Én stav, ett tydelig tegn:
// tre én sprekk som vokser (fliser rett før brudd), tau noen få frynser, stål gnister bare rett før brudd. Få biter, bare fra stedet på staven.
// Merkene lagres per stav og trinn (ingen nye lister per bilde når belastningen står stille).
// R348 (Fra tester: Rune, v2.431): sprekkene så fortsatt rare ut. Standard nå: staven får en rød glød i selve materialet (sterkere mot brudd),
// på de samme høyst 3 stavene; ingen sprekker, fliser, gnister eller støv. glow: false gir R345-merkene (admin).
// rød glød: hvor mye av rødfargen (0..1) en stav på nivå k får
export const glowK = (k) => (k > 0 ? Math.min(0.6, 0.2 + 0.4 * Math.min(1, k)) : 0);   // litt rødt (20 %) ved terskelen, høyst 60 % rett før brudd
import { partType } from './build_logic.js';
import { parseRod } from './build_materials.js';

export const STRAIN_DEF = Object.freeze({ on: true, from: 0.8, max: 3, rate: 5, maxBits: 12, hold: 0.05, bitsFrom: 0.5, glow: true });   // R348: glow = rød glød i materialet i stedet for sprekker og biter   // R345: før 0,6 / 6 staver / 70 biter
export const STRAIN_OLD_FROM = 0.6;   // R345: standarden før (en lagret 0,6 er gammel standard, ikke et valg: hentes opp til ny standard i main.js)
export const STRAIN = { ...STRAIN_DEF };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
export function setStrainCfg(c = {}) {
  if (c.on !== undefined) STRAIN.on = !!c.on;
  if (c.from !== undefined) STRAIN.from = num(c.from, 0.3, 0.95, STRAIN_DEF.from);
  if (c.max !== undefined) STRAIN.max = Math.round(num(c.max, 1, 3, STRAIN_DEF.max));   // R345: høyst 3
  if (c.glow !== undefined) STRAIN.glow = !!c.glow;   // R348
  return STRAIN;
}
export const resetStrainCfg = () => Object.assign(STRAIN, STRAIN_DEF);

// materialet slik det skal oppføre seg: 'wood' | 'steel' | 'rope'
export function strainMat(type) {
  const r = parseRod(type), m = r ? r.mat : partType(type)?.mat;
  return m === 'steel' || m === 'spring' ? 'steel' : m === 'rope' || m === 'cable' ? 'rope' : 'wood';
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

// de mest belastede delene akkurat nå: [{ id, type, mat, k, s, u, v, ang, h }], sortert med den nærmeste brudd først, høyst cfg.max (R345: 3).
// prev (valgfri) = id-ene som vistes forrige bilde: de holder seg til de er cfg.hold under terskelen, og går foran like belastede (ingen blinking mellom staver).
export function strainSpots(parts, cfg = STRAIN, prev = null) {
  if (!cfg.on) return [];
  const out = [], hold = cfg.hold || 0;
  for (const p of parts || []) {
    if (!p || p.broken || p.fall) continue;
    const was = !!prev && prev.has(p.id), from = was ? Math.max(0.05, cfg.from - hold) : cfg.from;
    if (!(p.stress > from)) continue;
    const k = Math.max(0.001, strainLevel(p.stress, cfg.from));
    const t = partType(p.type); if (!t) continue;
    let s;
    if (p.kind === 'chain') s = hotSpot(p.pts); else s = { u: p.u, v: p.v, ang: p.rot || 0 };
    if (!s || !Number.isFinite(s.u) || !Number.isFinite(s.v)) continue;
    out.push({ id: p.id, type: p.type, mat: strainMat(p.type), k, s: p.stress, u: s.u, v: s.v, ang: s.ang, h: t.h || 0.4, r: k + (was ? hold : 0), w: t.w || 1, pts: p.kind === 'chain' ? p.pts : null, cu: p.u, cv: p.v, rot: p.rot || 0 });   // R348: w, pts, cu, cv, rot = hele staven (rød glød)
  }
  out.sort((a, b) => b.r - a.r || (a.id < b.id ? -1 : 1));
  const max = Math.min(3, cfg.max || 3);
  return out.length > max ? out.slice(0, max) : out;
}

const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const idSeed = (id) => { let h = 7; const s = String(id); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; };

// merker på selve staven, i stavens egne mål: x langs staven (enheter fra stedet), y på tvers (-1..1 = kanten; > 1 står ut).
// Hver linje er [x0, y0, x1, y1, x2, y2] (to strekk). kind: 'crack' (sprekk, mørkere tone av stavens egen farge), 'splinter' (flis, stavens farge), 'fray' (frynse, tauets farge).
// R345: ett tydelig tegn per stav. Tre: én sprekk fra kanten som vokser innover jo nærmere brudd (fra 75 % av veien mot brudd en sprekk til fra den andre kanten,
// og to fliser som står ut rett før brudd). Tau: 2–4 frynser. Stål ingen merker (gnister rett før brudd, se createStrain).
// Lagres per stav og trinn (1/20), så samme liste brukes bilde etter bilde.
const markCache = new Map();
export function strainMarks(spot) {
  const q = Math.round(Math.min(1, Math.max(0, spot.k)) * 20), key = spot.id + '|' + spot.mat + '|' + q;
  let out = markCache.get(key); if (out) return out;
  out = []; const k = q / 20, sd = idSeed(spot.id);
  if (spot.mat === 'wood') {
    const crack = (side, d, x) => { const a = rnd(sd + side * 3.1), b = rnd(sd + side * 5.7); out.push({ kind: 'crack', p: [x, side, x + (b - 0.5) * 0.1, side * (1 - d * 0.55), x + (a - 0.5) * 0.08, side * (1 - d)] }); };
    crack(1, 0.3 + 0.75 * k, 0);
    if (k >= 0.75) crack(-1, 0.25 + 1.2 * (k - 0.75), 0.04);
    if (k >= 0.85) for (const side of [1, -1]) { const x = side * 0.1; out.push({ kind: 'splinter', p: [x - 0.04, side, x + 0.05, side * (1.2 + 0.3 * k), x + 0.12, side * (1.4 + 0.35 * k)] }); }
  } else if (spot.mat === 'rope') {
    const n = 2 + Math.floor(k * 2.5);
    for (let i = 0; i < n; i++) {
      const a = rnd(sd + i * 2.3), b = rnd(sd + i * 4.1), side = i % 2 ? -1 : 1, x = (a - 0.5) * 0.3, l = 1.25 + 0.6 * k * (0.5 + b);
      out.push({ kind: 'fray', p: [x, side * 0.8, x + (b - 0.5) * 0.1, side * (0.8 + (l - 0.8) * 0.6), x + (b - 0.3) * 0.16, side * l] });
    }
  }
  if (markCache.size > 400) markCache.clear();
  markCache.set(key, out);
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
  const bits = [], pool = [], acc = new Map(), seen = new Set(); let seq = 0, made = 0;
  const kindOf = (mat, i) => (mat === 'steel' ? 'spark' : mat === 'rope' ? 'fiber' : i % 4 === 3 ? 'splinter' : 'dust');
  function spawn(sp) {
    if (bits.length >= cfg.maxBits) return;
    const n = ++seq, a = rnd(n), b = rnd(n + 0.37), c = rnd(n + 0.71), kind = kindOf(sp.mat, n), K = STRAIN_BIT[kind];
    const side = b < 0.5 ? -1 : 1, at = toSite(sp, (a - 0.5) * 0.15, side);   // R345: fra stedet på staven (sprekken), ikke spredt
    let vx = (a - 0.5) * 0.5, vy = -0.3;
    if (kind === 'spark') { vx = (a - 0.5) * 4; vy = 1 + b * 2.5; }
    else if (kind === 'splinter') { vx = (a - 0.5) * 1.6; vy = 0.6 + b * 1.4; }
    const sp0 = Math.hypot(vx, vy) || 1;
    const o = pool.pop() || {};   // R345: gjenbruk (ingen nye objekter per bit)
    o.kind = kind; o.u = at.u; o.v = at.v; o.vx = vx; o.vy = vy; o.t = 0; o.life = K.life * (0.7 + 0.6 * c); o.col = K.cols[n % K.cols.length]; o.len = K.len; o.rot = c * 6.28; o.z = b - 0.5; o.a = 1; o.du = vx / sp0; o.dv = vy / sp0;
    bits.push(o);
    made++;
  }
  return {
    // spots = strainSpots(...). Returnerer materialene som viste seg første gang denne prøven (til logEv)
    step(dt, spots) {
      const fresh = [];
      if (!(dt > 0)) return fresh;
      dt = Math.min(0.05, dt);
      for (const b of bits) { const K = STRAIN_BIT[b.kind]; b.t += dt; b.vy -= K.grav * dt; if (K.drag) b.vx *= Math.exp(-K.drag * dt); b.u += b.vx * dt; b.v += b.vy * dt; b.rot += dt * 4; b.a = Math.max(0, 1 - b.t / b.life); const sp = Math.hypot(b.vx, b.vy) || 1; b.du = b.vx / sp; b.dv = b.vy / sp; }
      { let w = 0; for (let i = 0; i < bits.length; i++) { const b = bits[i]; if (b.t > b.life) pool.push(b); else bits[w++] = b; } bits.length = w; }   // R345: uten splice, døde biter tilbake i bassenget
      if (!cfg.on) return fresh;
      for (const sp of spots || []) {
        if (!seen.has(sp.mat)) { seen.add(sp.mat); fresh.push(sp); }
        if (cfg.glow || sp.k < (cfg.bitsFrom ?? 0)) { acc.set(sp.id, 0); continue; }   // R348: med rød glød ingen støv, fliser eller gnister   // R345: biter bare rett før brudd (fra halvveis mellom terskel og brudd)
        let x = (acc.get(sp.id) || 0) + cfg.rate * (sp.mat === 'steel' ? 1.4 : 1) * sp.k * sp.k * dt;
        while (x >= 1) { spawn(sp); x -= 1; }
        acc.set(sp.id, x);
      }
      return fresh;
    },
    // til tegningen (samme liste hvert bilde, ingen nye objekter; bare les): { kind, u, v, a (0..1 synlighet), col, len, rot, z (-0.5..0.5 i dybden), du, dv (retning for gnistspor) }
    bits: () => bits,
    get count() { return bits.length; }, get made() { return made; }, get seen() { return [...seen]; },
    clear() { for (const b of bits) pool.push(b); bits.length = 0; acc.clear(); seen.clear(); seq = 0; made = 0; },
  };
}
export const strainLog = (sp) => `R340 belastning synes: ${MAT_NAME[sp.mat] || sp.mat} (${sp.id}, ${Math.round(Math.min(1.5, sp.s) * 100)} % av grensen)`;

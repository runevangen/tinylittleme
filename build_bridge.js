// R255: bro-aktig fysikk (prøve på sted 8, Materialer). Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildbridge.mjs).
// «Bro» er et tredje valg for byggefysikk ved siden av Familie og Ingeniør (build_family.js). Den bygger på Familie (lette staver, varsel, nådetid) og legger til tre ting som gjør at det som brister oppfører seg som i en ekte bro:
//  1) stav for stav: bruddene skjer én om gangen, den mest belastede først, med `gap` sekunder mellom (ikke alt på en gang),
//  2) logisk fall: når en del av bygget ikke lenger henger i et feste (ankeret i klippen, eller underlaget), blir hele den løse delen ÉN stiv bit som faller og roterer fritt under tyngdekraft (ikke strekk, ikke frys). Lasten følger veibanen ned,
//  3) fagverk: stavene er stive og tåler bare trykk og strekk i leddene (fysikken har det alt for staver med ledd i begge ender); stressfargen (grønn, gul, rød) tegnes kraftigere i denne modusen (build.js).
// Alt er deterministisk (bare tid og tall). Fysikken i build_phys.js leser `opts.bridge`; uten den er alt som før (Familie og Ingeniør er uendret).
export const BRO_DEF = Object.freeze({ gap: 0.3, rigid: true, order: true, sites: ['*'], tint: 0.28 });
export const BRO = { ...BRO_DEF, sites: [...BRO_DEF.sites] };
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
// ⚙-verdiene (Admin) settes her; ukjente verdier faller tilbake til standard
export function setBroCfg(c = {}) {
  if (c.gap !== undefined) BRO.gap = num(c.gap, 0, 3, BRO_DEF.gap);
  if (c.rigid !== undefined) BRO.rigid = !!c.rigid;
  if (c.order !== undefined) BRO.order = !!c.order;
  if (c.tint !== undefined) BRO.tint = num(c.tint, 0, 0.6, BRO_DEF.tint);
  if (Array.isArray(c.sites)) BRO.sites = c.sites.map(String);
  return BRO;
}
export const resetBroCfg = () => { Object.assign(BRO, BRO_DEF); BRO.sites = [...BRO_DEF.sites]; };
// gjelder Bro på dette stedet? R361 (fra Rune): '*' = alle steder i rutenettet (Byggeskolen og de vanlige brettene); ellers bare id-ene i `sites`. Klassiske steder (uten rutenett) har Familie til de er bygd om (R362)
export const broSite = (site, cfg = BRO) => !!site && (cfg.sites.includes(site.id) || (cfg.sites.includes('*') && !!(site.lab || site.grid)));
// verdiene fysikken får (createSim(def, { ...opts, bridge })): se build_phys.js
export const broOpts = (cfg = BRO) => ({ bridge: { gap: cfg.gap, rigid: !!cfg.rigid, order: !!cfg.order } });

// ---------- sammenhengende deler ----------
// n noder og kanter [[a, b]] -> komponentnummer per node (0, 1, ... i rekkefølge etter laveste node; deterministisk)
export function components(n, edges) {
  const par = Array.from({ length: n }, (_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (const [a, b] of edges) { if (a < 0 || b < 0 || a >= n || b >= n) continue; const ra = find(a), rb = find(b); if (ra !== rb) { if (ra < rb) par[rb] = ra; else par[ra] = rb; } }
  const id = new Map(), out = new Array(n);
  for (let i = 0; i < n; i++) { const r = find(i); if (!id.has(r)) id.set(r, id.size); out[i] = id.get(r); }
  return out;
}

// ---------- stiv bit ----------
// En stiv bit holder kulene i den formen de hadde da biten ble løs: massevektet tyngdepunkt og beste rotasjon (som formtilpasningen i build_phys.js, men med full styrke).
// P = kulene ({ x, y, w }, w = 1/masse); idx = hvilke. Returnerer { idx, m, q: [{ x, y }] } (q = plass i forhold til tyngdepunktet).
export function makeRigid(P, idx) {
  const use = idx.filter((i) => P[i].w > 0), m = use.map((i) => 1 / P[i].w), M = m.reduce((a, b) => a + b, 0) || 1;
  let cx = 0, cy = 0; use.forEach((i, k) => { cx += P[i].x * m[k]; cy += P[i].y * m[k]; }); cx /= M; cy /= M;
  return { idx: use, m, M, q: use.map((i) => ({ x: P[i].x - cx, y: P[i].y - cy })) };
}
// legg kulene til den stive biten (full styrke): beste rotasjon om tyngdepunktet. Returnerer vinkelen (til test).
export function matchRigid(P, R) {
  const { idx, m, M, q } = R, n = idx.length; if (n < 2) return 0;
  let cx = 0, cy = 0; for (let k = 0; k < n; k++) { cx += P[idx[k]].x * m[k]; cy += P[idx[k]].y * m[k]; } cx /= M; cy /= M;
  let sa = 0, sb = 0; for (let k = 0; k < n; k++) { const ux = P[idx[k]].x - cx, uy = P[idx[k]].y - cy; sa += m[k] * (q[k].x * ux + q[k].y * uy); sb += m[k] * (q[k].x * uy - q[k].y * ux); }
  const a = Math.atan2(sb, sa), c = Math.cos(a), s = Math.sin(a);
  for (let k = 0; k < n; k++) { const p = P[idx[k]]; p.x = cx + c * q[k].x - s * q[k].y; p.y = cy + s * q[k].x + c * q[k].y; }
  return a;
}

// ---------- rekkefølgen bruddene kommer i ----------
// kandidater [{ id, r }] -> sortert med størst belastning først (ved likt: id), brukes av tester og til å velge hvem som ryker først
export const breakOrder = (c) => c.slice().sort((a, b) => b.r - a.r || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

// ---------- stressfarge ----------
// belastning 0..1 -> tonedekning for gjenstandene (blyant, jernlist, snor): litt i hvile, kraftig nær brudd. Kombineres med fargen fra grid_stress.js (grønn, gul, rød) og varselrystingen (R250).
export const broTintAlpha = (r, cfg = BRO) => (Number.isFinite(r) ? cfg.tint + (0.62 - cfg.tint) * Math.min(1, Math.max(0, r)) : cfg.tint);

// R142: sikkerhetsnett og belønning for nødvendig bygging (plan: docs/PLAN_BYGG_TIDLIG.md). Ren logikk (ingen DOM), testes i node: test_buildhelp.mjs.
//  1) FEILFORSØK: tapte prøver på det påkrevde stedet telles per brett og sted (lagres i `tlm.reqfails`, så hjelpen overlever en omstart). Etter 3: hint («Prøv en trekant her») og spøkelsesbroen uthevet.
//     Etter 5: knappen VIS MEG som legger ut en ferdig løsning (stedets referansebygg `site.ref`). Koster ingen stjerner og logges.
//     R313: gjelder alle byggesteder på de vanlige brettene (helpFor), ikke bare det påkrevde; rutenett-steder viser fasiten `grid.solution` (R310).
//  2) SEKVENS: når det påkrevde bygget er bestått og du går ut av byggeskjermen, går figuren over bygget av seg selv (kameraet følger figuren). Avbrytes med stikka. Bygget blir stående i rommet (build.js: commitWorld).
//  3) EKSTRA STJERNE for billig/lett bygg i Nivå 5–9 kommer fra runde 2 (stars2_data.js, laget av tools/make_stars2.mjs); Nivå 2–4 (planke, klosser, vippe) har bare de tre vanlige stjernene (R47).
import { createBuild } from './build_logic.js';
import { setMode, pushHistGrid, derive } from './grid_logic.js';
import { applySpec, isPlaySite, rowSpec } from './grid_play.js';

export const HELP = { hintAt: 3, showAt: 5, key: 'tlm.reqfails', seqMax: 10, seqStuck: 0.35, seqReach: 0.6, seqSkip: 1.2, seqPause: 0.5 };

// R313 (fra Rune): hjelpen (hint etter feilforsøk og VIS MEG) gjelder alle byggesteder på de vanlige brettene, ikke bare stedet brettet krever.
// on = valget buildhelp; required = id-en til det påkrevde stedet (eller null når kravet er av); all = valget buildhelpall (av = bare det påkrevde, som før R313).
// Byggeskolen (`site.lab` / lab = true) har sin egen VIS LØSNING (R233) og får ikke denne hjelpen (uendret).
export function helpFor({ on = true, site = null, required = null, all = true, lab = false } = {}) {
  if (!on || !site || !site.id || lab || site.lab) return false;
  return site.id === required || !!all;
}

// R434 (fra tester: Rune): hjelpelinjen skal aldri ligge over et feste (på kjøkkenet dekket den festet ved krydderhylla, så broen ikke kunne bygges). Stående: under toppknappene ('top')
// eller rett over kostnadslinjen ('low'), der den dekker færrest punkter; oppe ved likt. pts: punkter på skjermen (fester teller mest), w/h: linjens bredde og høyde, m: plass til fingeren.
export function helpSpot(pts, { x0 = 0, x1 = 0, topY = 0, lowY = 0, h = 0, m = 22 } = {}) {
  const hits = (y0) => pts.reduce((n, p) => n + (p.x > x0 - m && p.x < x1 + m && p.y > y0 - m && p.y < y0 + h + m ? (p.w || 1) : 0), 0);
  return hits(lowY - h) < hits(topY) ? 'low' : 'top';
}

// 0 = ingen hjelp ennå, 1 = hint, 2 = hint og VIS MEG
export const helpLevel = (fails, on = true) => (!on ? 0 : fails >= HELP.showAt ? 2 : fails >= HELP.hintAt ? 1 : 0);

// tellingen av feilforsøk per brett og sted (lagres; ugyldig lagring ignoreres)
export function createFailBook(store) {
  const read = () => { let o = null; try { o = store.get(HELP.key, {}); } catch { o = null; } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const good = (n) => (Number.isFinite(n) && n > 0 ? Math.min(99, Math.floor(n)) : 0);
  return {
    count: (level, site) => good(read()[level]?.[site]),
    add(level, site) { const all = read(), n = good(all[level]?.[site]) + 1; all[level] = { ...(all[level] || {}), [site]: n }; try { store.set(HELP.key, all); } catch { /* lagring er valgfri */ } return n; },
    clear(level, site) { const all = read(); if (all[level] && site in all[level]) { delete all[level][site]; try { store.set(HELP.key, all); } catch { /* */ } } },
  };
}

export const GAP_IDEAS = ['oy', 'stang', 'taarn', 'enside', 'skjev'];
// hva slags hint stedet får (tekstnøkkel `bh.hint.<kind>`). R313: gridOn = om byggeskjermen står i rutenett nå (null = ukjent: rutenett-steder fra fila regnes som rutenett,
// steder som bare får rutenett i minnet (Hyllebroen, kjøkkenbroen: `grid.play`) som klassiske)
export function hintKind(site, gridOn = null) {
  if (!site) return 'any';
  if (GAP_IDEAS.includes(site.grid?.idea) && !site.lab) return site.grid.idea;   // R428: «Nye gap» i rommene: hvert gap har sitt eget råd
  if (site.need === 'truss') return 'truss';
  if (site.need === 'material') return 'mat';
  const t = ((site.ref && site.ref.placed) || []).map((p) => p.type || '').join(' ');
  const cl = /seesaw/.test(t) ? 'seesaw' : /block/.test(t) ? 'block' : /plank/.test(t) ? 'plank' : null;
  const gridNow = gridOn === null ? !!(site.grid && !site.grid.play) : !!gridOn;
  if (gridNow && site.grid?.solution && !site.lab) {   // R362: enkle steder: rett rad («any») eller en skrå vei opp («slope», med støtte ned i gulvet når fasiten har det: «prop»)
    const an = (site.grid.anchors || site.anchors || []), up = an.length === 2 && Math.abs(an[0].v - an[1].v) > 0.3, n = site.grid.solution.rods.length;
    if (up) return n > 2 ? 'prop' : 'slope'; if (n <= 2) return 'any';
  }
  if (gridNow && site.grid) return site.grid.play ? 'any' : 'truss';   // R313: rutenett-steder uten `need` (Hyllebroen runde 2, kjøkkenbroen runde 2, badebroen) er fagverk; Hyllebroen og kjøkkenbroen i rutenett: «bind sidene sammen» (VIS MEG viser en rad)
  return cl || (site.grid ? 'truss' : 'any');
}
export const hintKey = (site, gridOn = null) => `bh.hint.${hintKind(site, gridOn)}`;

// finnes en ferdig løsning å vise? R313: rutenett-løsningen er fasiten (`grid.solution`, R310: består i Ingeniør og stiv Familie, test_boardfasit.mjs), ellers `ref.grid`, ellers raden
// som beviser rutenett på steder som bare får rutenett i minnet (rowSpec, test_gridplay.mjs); klassisk løsning er referansebygget (`ref.placed`).
// gridOn: true = byggeskjermen står i rutenett (bare rutenett-løsning), false = klassisk (referansebygget, eller rutenett hvis stedet ikke har noe annet), null = som før R313.
export function showSpecOf(site, gridOn = null) {
  if (!site) return null;
  const ref = site.ref || {}, classic = (ref.placed || []).length ? { kind: 'classic' } : null;
  const sol = site.grid && site.grid.solution, ok = (g) => g && Array.isArray(g.nodes) && Array.isArray(g.rods) && g.rods.length > 0;
  const spec = ok(sol) ? sol : ok(ref.grid) ? ref.grid : isPlaySite(site) ? rowSpec(site) : null, grid = spec ? { kind: 'grid', spec } : null;
  if (gridOn === true) return grid;
  return classic || grid;
}
// R313: klassiske steder: har spilleren delene referansebygget trenger (samme regel som placeRef i build.js: én del av riktig type per referansedel)? Rutenett trenger ingen deler.
export function refPartsReady(site, B, gridOn = null) {
  const sp = showSpecOf(site, gridOn); if (!sp) return false; if (sp.kind === 'grid') return true;
  const have = (B && B.have) || [], types = (B && B.types) || {}, used = new Set();
  for (const p of site.ref.placed) { const id = have.find((h) => !used.has(h) && types[h] === p.type); if (!id) return false; used.add(id); }
  return true;
}
// legger rutenett-løsningen i et rutenett-bygg B (ett steg for ANGRE, som SÅ SLIK). Retur { ok, rods }. Klassiske steder legges av build.js (placeRef).
export function applyShowGrid(B, site) {
  const sp = showSpecOf(site, true); if (!sp || sp.kind !== 'grid' || !B || !B.site) return { ok: false };
  const B2 = createBuild(JSON.parse(JSON.stringify(B.site)), {}, []); B2.gridDeck = B.gridDeck; setMode(B2, 'grid');
  const r = applySpec(B2, sp.spec); if (!r.ok || !B2.rg) return { ok: false };
  setMode(B, 'grid'); pushHistGrid(B); B.rg = B2.rg; derive(B); return { ok: true, rods: B2.rg.rods.filter((q) => !q.deck).length };
}

// ---------- sekvensen: figuren går over bygget ----------
// banen: fra midten av første dekk til midten av siste dekk (samme regning som safeResume i buildreq_logic.js)
export function seqPlan(site) {
  if (!site || !Array.isArray(site.deck) || site.deck.length < 2) return null;
  const back = site.walkDir === -1, a = site.deck[back ? 1 : 0], b = site.deck[back ? 0 : 1], mid = (d) => (d.u0 + d.u1) / 2;
  return { x0: +(site.x + mid(a)).toFixed(3), x1: +(site.x + mid(b)).toFixed(3), z: site.z, y: site.y, dir: back ? -1 : 1, site: site.id };
}
// skal sekvensen starte? Figuren må stå på startsiden av målet (ikke allerede over)
export function seqShould({ on, plan, cinema = false, play = true, p }) {
  if (!on || !plan || cinema || !play || !p) return false;
  if ((plan.x1 - p.x) * plan.dir < HELP.seqSkip) return false;   // står allerede ved eller forbi andre enden
  return Math.abs(p.z - plan.z) < 12 && p.y > plan.y - 4 && p.y < plan.y + 12;
}
export const seqStart = (plan) => ({ ...plan, t: 0, stuck: 0, wait: HELP.seqPause, jumps: 0 });
// ett steg: retur { done, why } eller { dx, dz, jump } (ønsket retning i verden, lengde ≤ 1)
export function seqStep(sq, p, dt, stickMag = 0) {
  sq.t += dt;
  if (stickMag > 0.3) return { done: true, why: 'avbrutt' };
  if ((sq.x1 - p.x) * sq.dir <= HELP.seqReach) return { done: true, why: 'fram' };
  if (sq.t > HELP.seqMax) return { done: true, why: 'tid' };
  if (p.y < sq.y - 6) return { done: true, why: 'falt' };
  if (sq.wait > 0) { sq.wait -= dt; return { dx: 0, dz: 0, jump: false }; }
  const sp = Math.hypot(p.vx || 0, p.vz || 0); sq.stuck = sp < 0.5 ? sq.stuck + dt : 0;
  let jump = false; if (sq.stuck > HELP.seqStuck) { jump = true; sq.stuck = 0; sq.jumps++; }
  return { dx: sq.dir, dz: Math.max(-1, Math.min(1, (sq.z - p.z) * 0.8)), jump };
}
// verdensretning til stikkeaksene for en kamera-vinkel (samme definisjon som update() i main.js)
export function toAxes(dx, dz, yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  return [Math.max(-1, Math.min(1, dx * rx + dz * rz)), Math.max(-1, Math.min(1, dx * fx + dz * fz))];
}

// loggelinjer (felles tekst for test og spill)
export const logLines = {
  hint: (site, n) => `hjelp: hint etter ${n} feilforsøk (${site})`,
  show: (site, n) => `hjelp: VIS MEG tilbudt etter ${n} feilforsøk (${site})`,
  shown: (site, n, how) => `hjelp: VIS MEG brukt (${site}, ${n} feilforsøk, ${how})`,
  seq: (site, why, t) => `påkrevd bygg: sekvens ${why} (${site}, ${t.toFixed(1)} s)`,
};

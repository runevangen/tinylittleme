// R200: guidet plassering. Festepunktene lyser opp, treffsonene er store nok for en tommel, nærmeste gyldige punkt fanger fingeren (magnet),
// og en forhåndsvisning viser hvor delen havner. Ren logikk (ingen DOM, kjøres i node: test_buildguide.mjs).
// Plasseringen er fortsatt et tall i enheter (determinisme uendret): her endres bare hvor stor sonen rundt et punkt er (i skjermpiksler) og hva som vises.
// Hjelpenivået kommer fra R199 (buildlevel_logic.js: guideOf), samme regel som forklaringen (R198) og malene (R201).
import { guideOf } from './buildlevel_logic.js';
import { siteAnchors, snapPoint } from './build_logic.js';

export const GZ = {
  // radius (px) av treffsonen per nivå: [berøring, mus]. 'none' (Ekspert) = dagens oppførsel.
  snap:  { much: [48, 40], some: [36, 30], none: [30, 30] },    // festepunkt (klassisk) og punkt/knute der staven slippes (rutenett)
  grab:  { much: [48, 40], some: [36, 30], none: [28, 28] },    // grep en knute (dra fra den)
  rod:   { much: [28, 22], some: [22, 18], none: [16, 16] },    // halv bredde av treffsonen rundt en stav
  hit:   { much: { node: 44, rod: 30, near: 48, tapRod: 16 }, some: { node: 34, rod: 24, near: 36, tapRod: 14 }, none: { node: 24, rod: 18, near: 28, tapRod: 14 } },   // grid_logic.HIT (rutenett-skjermen uten den nye byggeskjermen)
  minTouchDiameter: 44,                                         // krav: ingen treffsone er smalere enn dette på berøring (unntatt Ekspert = dagens)
  maxUnitsDefault: 0.7,                                         // dagens tak på fangradius i enheter (anchorRadius)
  maxUnitsGuided: 2.4,                                          // med hjelp tas taket vekk (px styrer), men aldri mer enn dette
};
export const LEVELS = ['much', 'some', 'none'];
const norm = (l) => (LEVELS.includes(l) ? l : 'some');

// → { on, level, glow: 'strong'|'soft'|'off', say, dim, snapPx, grabPx, rodPx, maxUnits }
// on = innstillingen «lysende festepunkter» (av = dagens oppførsel, uansett nivå)
export function guideSpec(level, touch = true, on = true) {
  const lv = norm(level), g = guideOf(lv), i = touch ? 0 : 1, off = !on;
  const k = off ? 'none' : lv;
  return {
    on: !off, level: lv, glow: off ? 'off' : g.glow, say: !off && !!g.say, dim: !off && g.glow === 'strong',
    hit: GZ.hit[k], snapPx: GZ.snap[k][i], grabPx: GZ.grab[k][i], rodPx: GZ.rod[k][i],
    maxUnits: k === 'none' ? GZ.maxUnitsDefault : GZ.maxUnitsGuided,
  };
}
// fangradius i enheter for en skala (px per enhet). Tallet er det samme som plasseringen bruker (B.snapR), så forhåndsvisning og resultat stemmer
export const snapRadius = (scale, spec) => Math.min(spec.maxUnits, spec.snapPx / Math.max(1, scale));
export const zonePxAt = (scale, spec) => snapRadius(scale, spec) * Math.max(1, scale);   // faktisk radius i skjermpiksler (kan være mindre enn snapPx når taket slår inn)

// festepunktene med avstand fra (u,v) og om de er innenfor sonen, nærmeste først
export function anchorsNear(site, u, v, scale, spec) {
  const R = snapRadius(scale, spec);
  return siteAnchors(site).map((a, i) => ({ i, u: a.u, v: a.v, d: Math.hypot(a.u - u, a.v - v) })).map((a) => ({ ...a, dPx: a.d * scale, inZone: a.d < R })).sort((p, q) => p.d - q.d || p.i - q.i);
}
// forhåndsvisning for en del som dras til (u,v): bruker nøyaktig samme snapPoint som place() → samme tall.
// why: 'tray' (over delebrettet: delen tas tilbake), 'out' (utenfor stedet), eller ''. Magneten: anchored = fanget av et festepunkt.
export function previewOf(site, u, v, { scale = 40, spec, snap = true, grid, overTray = false } = {}) {
  const s = snapPoint(site, u, v, { snap, grid, snapR: snapRadius(scale, spec) });
  const cl = snapPoint(site, u, v, { snap: false });   // klemt til stedet
  const outside = Math.hypot(cl.u - u, cl.v - v) * scale > 6;   // fingeren er mer enn 6 px utenfor stedet
  const why = overTray ? 'tray' : outside ? 'out' : '';
  return { u: s.u, v: s.v, anchored: !!s.anchored, ok: !why, why };
}
// to like nære mål (knuter): det som gir en fornuftig stav vinner. Brukes når fingeren ligger midt mellom to knuter.
// cands = [{ id, d, linked }] der linked = det finnes alt en stav mellom startknuten og denne. Avstander som er innen eps px regnes like.
export function pickEnd(cands, eps = 2) {
  const list = (cands || []).filter(Boolean); if (!list.length) return null;
  const dmin = Math.min(...list.map((c) => c.d)), ties = list.filter((c) => c.d - dmin <= eps);
  return ties.slice().sort((a, b) => (a.linked ? 1 : 0) - (b.linked ? 1 : 0) || a.d - b.d || String(a.id).localeCompare(String(b.id)))[0];
}
// tekster og logg (nøkler i i18n.js: bg.*)
export const WHY_KEYS = { tray: 'bg.why.tray', out: 'bg.why.out' };
export const guideLine = (ev, extra = '') => `guide: ${ev}${extra ? ' (' + extra + ')' : ''}`;
export const KEYS = ['bg.here', 'bg.cant', 'bg.why.tray', 'bg.why.out'];

// pulsen til ringene: radius og gjennomsiktighet etter tid (ren funksjon, gjør tegningen testbar)
export function pulse(t, spec, near = false) {
  if (!spec || spec.glow === 'off') return { r: 0, a: 0 };
  const w = 0.5 + 0.5 * Math.sin(t * (spec.glow === 'strong' ? 6 : 4));
  const base = spec.glow === 'strong' ? 15 : 12;
  return { r: base + (near ? 5 : 3) * w, a: (spec.glow === 'strong' ? 0.7 : 0.45) + 0.25 * w };
}

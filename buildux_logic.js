// R92: forenklet byggeskjerm for rutenett (PROTOTYPE bak ⚙-valget `buildux`). Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildux.mjs).
// Her ligger: hvilke steder som får skjermen, snapping av fingeren til knute/rutenettpunkt, «spøkelsesstaven» (lengde, pris, lovlig eller ikke),
// treff på slette-boblen, tidtaking til første bro, og når håndanimasjonen skal vises. Visningen (buildux_view.js) og build.js kobler det til skjermen.
import { GRID_MAT, GRID_MATS, rodPrice } from './build_materials.js';
import { nearestPoint, nodeAt, nodeOf, rodOf, rodCheck, hitNode, hitRod, gridStep, maxLenOf, siteHasGrid } from './grid_logic.js';
import { starThresholds } from './build_budget.js';
import { pickEnd } from './buildguide_logic.js';   // R200: ved to like nære knuter vinner den som gir en fornuftig stav
import { dec } from './rest_text.js';

export const BUX = {
  levels: { bro: ['bro1'], kjokkenbro: ['kjokken1'], badebro: ['badebro_stang'], bro2: ['hylle2'], kjokkenbro2: ['kjk2'], barnerom2: ['barn2'], kjokken2: ['kjk6_enside'] },   // vanlige brett: byggestedene som får skjermen
  needLevels: ['leke', 'stue', 'verksted'],                        // R141: brett der det påkrevde stedet (site.need) får skjermen
  labExceptions: {},                                              // R226: Bygglab-steder (lab.key) som IKKE får den nye skjermen, med begrunnelse (testen krever en tekst per unntak). Tom: alle seksten steder har den
  snapPx: 30,        // fingeren snapper til en knute innen så mange px
  pointPx: 34,       // ... og til et rutenettpunkt innen så mange px (eller 0,62 rute, det som er størst)
  grabPx: 28,        // grep en knute (dra fra den) innen så mange px
  tapPx: 14,         // trykk (uten å dra): knuten må være så nær, ellers velges staven fingeren ligger på
  dragPx: 10,        // så langt (px) må fingeren dras før det regnes som dra
  rodPx: 16,         // R200: hjelpenivået (buildguide_logic.js) setter snapPx, pointPx, grabPx og rodPx; disse er Ekspert (dagens verdier)
  bubblePx: 52,      // slette-boblen: trykkflate (px, minst 48)
  handKey: 'tlm.buxhand', handSecs: 2.6,
  mats: [ { id: 'wood', icon: '🪵', strength: 2 }, { id: 'steel', icon: '🔩', strength: 3 }, { id: 'rope', icon: '🪢', strength: 1 } ],   // styrkeikon: ▮▮▯ (tau holder bare strekk: 1)
  controls: { build: ['back', 'more', 'wood', 'steel', 'rope', 'undo', 'try'], sim: ['back', 'more', 'slow', 'pause', 'try'] },   // synlige knapper (⚑ kommer i tillegg); før: ca. 25–30
};
export const BUX_MAT_IDS = BUX.mats.map((m) => m.id);
// R252: KABEL har egen knapp i byggeskjermen, men bare på steder der stedet tillater den (Hengebro). BUX.mats er uendret (tre vanlige materialer); BUX_VIEW_MATS er alle knappene som finnes i markeringen.
export const BUX_CABLE = { id: 'cable', icon: '🧵', strength: 3 };
export const BUX_SPRING = { id: 'spring', icon: '🌀', strength: 2, svg: '<svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true"><path d="M1 10h3l2-7 3 14 3-14 3 14 3-14 2 7h3" fill="none" stroke="#ff8f4a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' };   // R440: fjær, bare der stedet tillater den (Verkstedet)
export const BUX_VIEW_MATS = [...BUX.mats, BUX_CABLE, BUX_SPRING];
// hvilke materialknapper som vises: bare de stedet tillater (allowedMats), i fast rekkefølge; hver får plassnummer 1, 2, 3 ... (liggende skjerm bruker de tre faste plassene)
export const shownMats = (allowed) => BUX_VIEW_MATS.map((m) => m.id).filter((id) => (allowed || []).includes(id));
export const matSlots = (allowed) => Object.fromEntries(shownMats(allowed).map((id, i) => [id, i + 1]));
// et avvist materialvalg: kort tekst med knappene (ikke taster) og logglinje
export const matRejectInfo = (mat, allowed) => ({ key: 'bux.matNo', mats: shownMats(allowed), log: `${mat} ikke tillatt her; tillatt: ${shownMats(allowed).join(', ') || '-'}` });

// skal dette stedet ha den forenklede skjermen (når valget er på)?
export function buxSite({ site }) {
  if (!site || !siteHasGrid(site)) return false;
  if (site.lab) return !BUX.labExceptions[site.lab.key];   // R226: Byggeskolen har alltid den nyeste skjermen (som Hyllebroen)
  return true;   // R362 (fra Rune): alle rutenett-steder i alle brett har den nye byggeskjermen
}
// stedet kan få skjermen selv om rutenett ennå ikke er lagt til (vanlige brett får `grid` ved oppstart, se grid_play.js)
export const buxWanted = ({ on, levelId, site }) => !!on && buxSite({ levelId, site });

// ---------- snapping ----------
// u,v = fingerens posisjon i brettets enheter; scale = px per enhet; from = id til knuten staven starter i (hopper over den selv).
// → { kind: 'node', node, u, v } | { kind: 'point', u, v } | null (ingenting nær)
// R200: en stor treffsone (hjelpenivået) skal aldri være større enn halve avstanden mellom to rutenettpunkter: ellers ville et trykk på et tomt punkt treffe nabo-knuten.
// Under dette tallet gjelder dagens verdi (def), så trange rutenett oppfører seg som før.
export const capZone = (px, def, stepPx) => Math.min(px, Math.max(def, 0.5 * (stepPx || 0)));
export function resolveTarget(site, G, u, v, scale, from = null, opt = {}) {
  const stPx = gridStep(site) * Math.max(1, scale), sp = capZone(opt.snapPx ?? BUX.snapPx, 30, stPx), pp = capZone(opt.pointPx ?? BUX.pointPx, 34, stPx);
  const sc = Math.max(1, scale), linked = (id) => !!from && G.rods.some((r) => (r.a === from && r.b === id) || (r.b === from && r.a === id));
  const cs = []; for (const n of G.nodes) { if (n.id === from) continue; const d = Math.hypot(n.u - u, n.v - v) * sc; if (d <= sp) cs.push({ id: n.id, n, d, linked: linked(n.id) }); }
  const pk = pickEnd(cs), near = pk && pk.n;   // R200: nærmeste knute innen sonen (magnet); like nære: en som ikke alt har stav til startknuten
  if (near) return { kind: 'node', node: near, u: near.u, v: near.v };
  const p = nearestPoint(site, u, v, Math.max(0.62 * gridStep(site), pp / Math.max(1, scale)));
  if (!p) return null;
  const ex = nodeAt(G, p.u, p.v);
  if (ex && ex.id !== from) return { kind: 'node', node: ex, u: ex.u, v: ex.v };
  if (ex && ex.id === from) return { kind: 'self', node: ex, u: ex.u, v: ex.v };
  return { kind: 'point', u: p.u, v: p.v };
}

// ---------- spøkelsesstav ----------
// B = byggetilstand (grid), fromId = startknute, target = resolveTarget(...), mat = materiale.
// → { show, ok, why, len, cost, mat, a, b, newNode } der why er en av rodCheck sine ('same','short','far','dup','over','max') eller 'out'
export function ghostOf(B, fromId, target, mat) {
  const G = B?.rg, a = G && nodeOf(G, fromId);
  if (!G || !a || !GRID_MATS.includes(mat)) return { show: false, ok: false, why: 'out' };
  if (!target) return { show: false, ok: false, why: 'out', a: { u: a.u, v: a.v } };
  if (target.kind === 'self') return { show: false, ok: false, why: 'same', a: { u: a.u, v: a.v } };
  const out = { show: true, mat, a: { u: a.u, v: a.v }, b: { u: target.u, v: target.v }, newNode: target.kind === 'point' };
  let c;
  if (target.kind === 'node') c = rodCheck(G, fromId, target.node.id, maxLenOf(B));
  else {
    const tmp = { id: '_g', u: target.u, v: target.v }; G.nodes.push(tmp);
    try { c = rodCheck(G, fromId, '_g', maxLenOf(B)); } finally { G.nodes.pop(); }
  }
  const L = Math.hypot(a.u - target.u, a.v - target.v);
  return { ...out, ok: !!c.ok, why: c.ok ? '' : c.why, len: L, cost: rodPrice(mat, L) };
}
export const ghostLabel = (g, fmt) => (g && g.show ? fmt(g) : '');

// ---------- slette-boble ----------
// valgt knute eller stav → hva kan slettes? { kind: 'rod'|'node', id } eller null (ankre, dekk og faste staver kan ikke slettes: ingen boble)
export function deletable(G, selNode, selRod) {
  if (!G) return null;
  if (selRod) { const r = rodOf(G, selRod); return r && !r.deck ? { kind: 'rod', id: r.id } : null; }
  if (selNode) { const n = nodeOf(G, selNode); return n && !n.fixed && !n.deck ? { kind: 'node', id: n.id } : null; }
  return null;
}
// boblens plassering i brettets enheter: ved knuten, eller midt på staven; litt over (skjermen snur v)
export function bubbleAnchor(G, d) {
  if (!d) return null;
  if (d.kind === 'node') { const n = nodeOf(G, d.id); return n ? { u: n.u, v: n.v } : null; }
  const r = rodOf(G, d.id), a = r && nodeOf(G, r.a), b = r && nodeOf(G, r.b);
  return a && b ? { u: (a.u + b.u) / 2, v: (a.v + b.v) / 2 } : null;
}
// treffer et trykk (skjermpunkt) boblen? bubble = { x, y, r }
export const bubbleHit = (bubble, x, y) => !!bubble && Math.hypot(x - bubble.x, y - bubble.y) <= Math.max(bubble.r || 0, BUX.bubblePx / 2);

// ---------- hva et trykk treffer (knute, stav, tomt) ----------
// nodePx: hvor nær en knute fingeren må være (grep: stor; trykk: liten, ellers kan en kort stav aldri velges midt på); rodPx: hvor nær en stav
export function pickAt(G, u, v, scale, { nodePx = BUX.grabPx, rodPx = BUX.rodPx } = {}) {
  const n = hitNode(G, u, v, scale, nodePx); if (n) return { kind: 'node', node: n };
  const r = hitRod(G, u, v, scale, rodPx); if (r) return { kind: 'rod', rod: r };
  return { kind: 'empty' };
}
// R438: et trykk som bommet litt på en stav (utenfor rodPx) velger staven. Ellers la bommen en ny knute eller valgte et feste,
// og ✕ fjernet feil ting eller ingenting. free: ledig rutenettpunkt ({u, v}) eller null, node: knuten på punktet eller null.
// Et ledig punkt nærmere fingeren enn staven gir en ny knute som før, unntatt rett etter at noe er slettet (del): da rydder spilleren, og staven vinner.
// En knute som kan slettes vinner bare når den er omtrent like nær som staven; et feste kan ikke slettes, så der vinner staven.
export const NEAR_ROD = { px: 32, node: 0.9, delS: 8 };
export function nearRod(G, u, v, scale, { free = null, node = null, del = false } = {}) {
  const r = hitRod(G, u, v, scale, NEAR_ROD.px); if (!r || r.deck) return null;
  const to = free && !del ? Math.hypot(free.u - u, free.v - v) : node && !node.fixed && !node.deck ? NEAR_ROD.node * Math.hypot(node.u - u, node.v - v) : Infinity;
  return hitRod(G, u, v, 1, Math.min(NEAR_ROD.px / Math.max(1, scale), to)) ? r : null;
}
// dra fra en knute: stav (standard), men på en valgt knute som kan flyttes er dra = flytt
export const dragMeaning = (node, selectedId) => (node && selectedId === node.id && !node.fixed && !node.deck ? 'move' : 'rod');

// ---------- økonomi (budsjettlinjen) ----------
// → { cost, budget, ratio, over, stars } der budsjettet er oppdragets (hvis det finnes) ellers prisen for to stjerner
export function budgetOf({ site, cost, stageBudget = null }) {
  const budget = Number.isFinite(stageBudget) && stageBudget > 0 ? stageBudget : starThresholds(site, true).two.cost;
  return { cost, budget, ratio: budget > 0 ? Math.min(1, cost / budget) : 0, over: cost > budget };
}
export const COMMA = (x) => dec(+Number(x).toFixed(2));
export const matInfo = (id) => { const m = BUX_VIEW_MATS.find((q) => q.id === id), g = GRID_MAT[id]; return m && g ? { id, icon: m.icon, price: g.price, strength: m.strength, color: g.color } : null; };
export const strengthBars = (n) => '▮'.repeat(Math.max(0, Math.min(3, n))) + '▯'.repeat(3 - Math.max(0, Math.min(3, n)));

// ---------- tidtaking til første bro ----------
export function createTimer() { return { t0: null, rod: null, won: null, tries: 0, rods: 0 }; }
export function timerOpen(T, t) { if (T.t0 == null) T.t0 = t; return T; }
export function timerRod(T, t) { T.rods++; if (T.rod == null && T.t0 != null) { T.rod = t - T.t0; return { first: true, secs: T.rod }; } return { first: false }; }
export function timerTry(T) { T.tries++; return T.tries; }
// første vellykkede prøve: sekunder siden åpning (bare første gang)
export function timerWin(T, t) { if (T.won == null && T.t0 != null) { T.won = t - T.t0; return { first: true, secs: T.won, tries: T.tries, rods: T.rods }; } return { first: false }; }

// ---------- første gang: hånd-animasjon ----------
// vises én gang per enhet, følger hjelpenivået (Nybegynner/Medium; borte på Ekspert) og R75-veiledningen
export const shouldShowHand = ({ seen, hint, guideOn = true, wanted = true }) => !!wanted && !seen && !!hint && guideOn !== false;
// posisjon på banen 0..1 (hold, dra, hold): fra p0 til p1
export function handAt(t, p0, p1, secs = BUX.handSecs) {
  const k = Math.max(0, Math.min(1, t / secs)), m = k < 0.2 ? 0 : k > 0.75 ? 1 : (k - 0.2) / 0.55, e = m * m * (3 - 2 * m);
  return { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e, k, down: k >= 0.12 && k <= 0.85, done: k >= 1 };
}
// to punkter å vise «dra fra punktet» mellom: fra første anker mot nærmeste rutenettpunkt en stavlengde unna på dekket
export function handPath(site, G) {
  const an = G?.nodes.filter((n) => n.fixed) || []; if (!an.length) return null;
  const a = an.slice().sort((x, y) => x.u - y.u)[0], st = gridStep(site), b = { u: a.u + st, v: a.v + st };
  const p = nearestPoint(site, b.u, b.v); return p ? { a: { u: a.u, v: a.v }, b: { u: p.u, v: p.v } } : null;
}

// R200: sett treffsonene (px) etter hjelpenivået. spec = guideSpec(...) fra buildguide_logic.js. Ekspert gir tilbake dagens verdier.
export const BUX_DEFAULT = { snapPx: 30, pointPx: 34, grabPx: 28, rodPx: 16 };
export function applyZones(spec) {
  const s = spec || {}, big = Math.max(0, (s.snapPx || 30) - 30);
  BUX.snapPx = Math.max(BUX_DEFAULT.snapPx, s.snapPx || 0); BUX.pointPx = BUX_DEFAULT.pointPx + big; BUX.grabPx = Math.max(BUX_DEFAULT.grabPx, s.grabPx || 0); BUX.rodPx = Math.max(BUX_DEFAULT.rodPx, s.rodPx || 0);
  return BUX;
}

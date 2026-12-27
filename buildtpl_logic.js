// R201: ferdige maler du trykker inn i bygging («MALER»). Ren logikk (ingen DOM, kjøres i node: test_buildtpl.mjs).
//  - Klassiske steder (planker og festedeler): «Enkel bro» (to planker og tape), «Fjærbro» (lang planke med fjær under), «Vindebro» (ledd, trinse og motvekt), «Vippe».
//  - Rutenett-steder (Hyllebroen, Bygglab bro/fagverk): «Enkel fagverksbro», «Billig bro» og «Høy bro» (regnet ut av grid_example.js).
//  - En mal legges inn med de samme funksjonene som spilleren bruker (place, addLink, gAddRod …): samme regler, samme fysikk, samme pris. Den er ETT trinn i ANGRE.
//  - Hjelpenivået (R199, buildlevel_logic.js: templatesOf) styrer: Nybegynner alle maler med forklaring, Medium færre og uten forklaring, Ekspert skjuler MALER.
import { siteAnchors, place, addLink, inTray, partType, normRot, LINK_KINDS } from './build_logic.js';
import { exampleSpec, exampleGrid } from './grid_example.js';
import { isGrid, derive, pushHistGrid, maxLenOf, gridClone } from './grid_logic.js';
import { ROLE_FLOOR } from './build_roles.js';
import { templatesOf } from './buildlevel_logic.js';

export const TPL = { max: 5, minPlay: 0.8, overhang: 0.8 };   // mest antall maler i listen; planker må dekke gapet med minst så mye
export const TPL_KEY = 'tlm.buildtpl';
export const normTplOn = (v) => v !== false && v !== 'false' && v !== 0;

// ---------- maler ----------
// basic: vises også på Medium. kinds: festedeler malen bruker (må være åpne). icon/farge til knappen. key: i18n bt.<id> (navn) og bt.<id>.say (forklaring)
export const CLASSIC_TPLS = [
  { id: 'bridge', mode: 'classic', basic: true, kinds: ['tape'], icon: '🌉' },
  { id: 'spring', mode: 'classic', basic: false, kinds: ['spring'], icon: '🌀' },
  { id: 'draw', mode: 'classic', basic: false, kinds: ['hinge', 'pulley'], icon: '🏰' },
  { id: 'seesaw', mode: 'classic', basic: true, kinds: [], icon: '⚖️' },
];
export const GRID_TPLS = [
  { id: 'truss', mode: 'grid', basic: true, kinds: [], icon: '🌉', opts: {} },
  { id: 'cheap', mode: 'grid', basic: false, kinds: [], icon: '🪵', opts: { top: 'wood', side: 'steel' } },
  { id: 'tall', mode: 'grid', basic: false, kinds: [], icon: '🗼', opts: { rows: 2 } },
];
export const ALL_TPLS = [...CLASSIC_TPLS, ...GRID_TPLS];
export const tplOf = (id) => ALL_TPLS.find((t) => t.id === id) || null;
export const nameKey = (id) => `bt.${id}`, sayKey = (id) => `bt.${id}.say`;
export const tplKeys = () => ALL_TPLS.flatMap((t) => [nameKey(t.id), sayKey(t.id)]);

// ---------- stedets form ----------
// to like høye ankre (en bro): { u0, u1, v, gap, mid }, ellers null. Ankrene er stedets egne (siteAnchors), sortert fra venstre.
export function spanOf(site) {
  const an = siteAnchors(site).slice().sort((a, b) => a.u - b.u);
  if (an.length !== 2 || Math.abs(an[0].v - an[1].v) > 1e-6) return null;
  return { u0: an[0].u, u1: an[1].u, v: an[0].v, gap: an[1].u - an[0].u, mid: (an[0].u + an[1].u) / 2 };
}
// et sted med ETT eget anker (vippa: midtpunktet der den svinger): { u, v } ellers null
export function pivotOf(site) {
  const an = Array.isArray(site?.anchors) ? site.anchors : [];
  return an.length === 1 ? { u: an[0].u, v: an[0].v } : null;
}

const FLAT = ['plank_s', 'plank_l'];
const idsOf = (B, types) => inTray(B).filter((id) => types.includes(B.types[id]));
// første ledige del av en av typene (ikke en som er brukt av malen alt)
const take = (B, types, used) => { for (const t of types) { const id = idsOf(B, [t]).find((i) => !used.has(i)); if (id) { used.add(id); return id; } } return null; };

// ---------- klassiske planer ----------
// en plan er en liste handlinger på delene i brettet: { part: nøkkel, types, u, v, rot, role? } og { link: kind, a, b } (a, b = nøkler)
export function classicPlan(id, B) {
  const site = B.site, sp = spanOf(site), pv = pivotOf(site), used = new Set(), parts = [], links = [];
  const need = (key, types) => { const pid = take(B, types, used); if (!pid) return null; parts.push({ key, pid }); return pid; };
  const at = (key, u, v, rot = 0, role = null) => { const p = parts.find((q) => q.key === key); if (p) Object.assign(p, { u, v, rot, role }); };
  if (id === 'bridge') {
    if (!sp) return null;
    const need2 = sp.gap + TPL.overhang, two = [['plank_l', 'plank_s'], ['plank_l', 'plank_l'], ['plank_s', 'plank_s']].find((c) => idsOf(B, [c[0]]).length >= (c[0] === c[1] ? 2 : 1) && idsOf(B, [c[1]]).length >= 1 && c.reduce((s, t) => s + partType(t).w, 0) >= need2);
    if (!two) return null;
    const a = need('a', [two[0]]), b = need('b', [two[1]]); if (!a || !b) return null;
    const wa = partType(two[0]).w, wb = partType(two[1]).w, W = wa + wb, y = sp.v + partType('plank_s').h / 2;
    at('a', sp.mid - W / 2 + wa / 2, y); at('b', sp.mid + W / 2 - wb / 2, y); links.push({ kind: 'tape', a: 'a', b: 'b' });
  } else if (id === 'spring') {
    if (!sp) return null;
    const p = need('p', gap(sp, ['plank_l'])); if (!p) return null;
    at('p', sp.mid, sp.v + 0.25); links.push({ kind: 'spring', a: 'p', ground: { u: sp.mid, v: sp.v - 3 } });
  } else if (id === 'draw') {
    if (!sp) return null;
    const p = need('p', gap(sp, ['plank_l'])), w = need('w', ['pencil']); if (!p || !w) return null;
    const L = partType('plank_l').w, th = 1.3, hx = sp.u0 - 0.5, hy = sp.v + 0.25;   // hengslet: litt utenfor venstre anker; broen står reist
    at('p', hx + (L / 2) * Math.cos(th), hy + (L / 2) * Math.sin(th), th, ROLE_FLOOR); at('w', sp.u1 + 2.5, sp.v + 0.45);
    links.push({ kind: 'hinge', a: 'p', ground: { u: hx, v: hy } }, { kind: 'pulley', a: 'p', b: 'w' });
  } else if (id === 'seesaw') {
    if (!pv) return null;
    const s = need('s', ['seesaw']); if (!s) return null;
    at('s', pv.u, pv.v, 0.5236);   // 30 grader: den høye enden når opp (verifisert på Vippe, Vippe 2 og Bygglab)
  } else return null;
  return { id, parts, links };
}
const gap = (sp, types) => types.filter((t) => partType(t).w >= sp.gap + TPL.overhang);

// kan malen legges inn akkurat nå? → { ok, why } der why er 'site' (stedet passer ikke), 'parts' (delene mangler), 'kinds' (festedelen er ikke åpen), 'sim' (under prøven)
export function classicOk(id, B, { kindOpen = () => true } = {}) {
  const t = tplOf(id); if (!t || t.mode !== 'classic' || !B || isGrid(B)) return { ok: false, why: 'site' };
  const sp = spanOf(B.site), pv = pivotOf(B.site); if (id === 'seesaw' ? !pv : !sp) return { ok: false, why: 'site' };
  if (!t.kinds.every((k) => LINK_KINDS.includes(k) && kindOpen(k))) return { ok: false, why: 'kinds' };
  return classicPlan(id, B) ? { ok: true, why: '' } : { ok: false, why: 'parts' };
}

// legger malen inn (som ett trinn i ANGRE). Returnerer { ok, placed: [id], links: [id] } eller { ok: false, why }
export function applyClassic(B, id, { kindOpen = () => true } = {}) {
  const chk = classicOk(id, B, { kindOpen }); if (!chk.ok) return { ok: false, why: chk.why };
  const plan = classicPlan(id, B), before = B.history.length, ids = new Map(), out = { ok: true, placed: [], links: [] };
  for (const p of plan.parts) {
    const q = place(B, p.pid, p.u, p.v, p.rot); if (!q) { rollback(B, before); return { ok: false, why: 'parts' }; }
    q.u = p.u; q.v = p.v; q.rot = normRot(p.rot); q.anchored = false; q.snapTo = null;   // malen står nøyaktig der den er regnet ut (rutenett og magnet endrer ikke et ferdig bygg)
    if (p.role) q.role = p.role;
    ids.set(p.key, p.pid); out.placed.push(p.pid);
  }
  for (const l of plan.links) {
    const r = l.ground && !l.b ? addLink(B, l.kind, ids.get(l.a), null, l.ground) : addLink(B, l.kind, ids.get(l.a), l.b ? ids.get(l.b) : null, null);
    if (!r.ok) { rollback(B, before); return { ok: false, why: r.why || 'link' }; }
    out.links.push(r.link.id);
  }
  collapse(B, before); return out;
}
// ett trinn i ANGRE: historikken fra før malen (første bilde) er det eneste som blir igjen
function collapse(B, before) { if (B.history.length > before + 1) { const first = B.history[before]; B.history.length = before; B.history.push(first); } }
function rollback(B, before) {
  if (B.history.length > before) { const first = B.history[before]; B.history.length = before; B.placed = first.placed; B.links = first.links; if (first.grid) B.rg = first.grid; }
}

// ---------- rutenett ----------
export const gridOk = (id, B) => {
  const t = tplOf(id); if (!t || t.mode !== 'grid' || !B || !isGrid(B) || !B.rg) return { ok: false, why: 'site' };
  if (id === 'cheap' && Array.isArray(B.site?.grid?.mats) && !B.site.grid.mats.includes('steel')) return { ok: false, why: 'site' };   // R407: uten stål er fagverket alt i tre, så «billig» er samme bro
  return exampleSpec(B.site, t.opts) ? { ok: true, why: '' } : { ok: false, why: 'site' };
};
export function applyGrid(B, id) {
  const chk = gridOk(id, B); if (!chk.ok) return { ok: false, why: chk.why };
  const G = exampleGrid(B.site, maxLenOf(B), tplOf(id).opts); if (!G) return { ok: false, why: 'site' };
  pushHistGrid(B); B.rg = G; derive(B);
  return { ok: true, rods: G.rods.filter((r) => !r.deck).length };
}

// ---------- listen ----------
// hvilke maler vises nå, med hjelpenivået (much/some/none) fra R199. → [{ id, icon, ok, why, say }] i fast rekkefølge
export function listTemplates({ B, level = 'some', on = true, kindOpen = () => true, sim = false } = {}) {
  const pol = templatesOf(level); if (!on || !pol.show || !B || sim) return [];
  const out = [];
  for (const t of ALL_TPLS) {
    if (!pol.all && !t.basic) continue;
    const c = t.mode === 'grid' ? gridOk(t.id, B) : classicOk(t.id, B, { kindOpen });
    if (c.ok) out.push({ id: t.id, mode: t.mode, icon: t.icon, ok: true, why: '', say: pol.explain });
  }
  return out.slice(0, TPL.max);
}
export const applyTemplate = (B, id, opts) => (tplOf(id)?.mode === 'grid' ? applyGrid(B, id) : applyClassic(B, id, opts));
// prøv-bygg: samme mal på en kopi av bygget (til pris og kontroll uten å røre det ekte)
export function dryRun(B, id, opts) {
  const c = { ...B, placed: B.placed.map((p) => ({ ...p })), links: B.links.map((l) => ({ ...l, la: l.la && { ...l.la }, lb: l.lb && { ...l.lb }, g: l.g && { ...l.g } })), history: [], have: [...B.have], rg: B.rg ? gridClone(B.rg) : B.rg };
  const r = applyTemplate(c, id, opts); return r.ok ? { ...r, B: c } : r;
}
export const logLine = (id, how, extra = '') => `mal: ${id} (${how}${extra ? ', ' + extra : ''})`;

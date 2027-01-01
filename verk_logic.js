// R439 (fra Rune): VERKSTED, fri bygging. Ren logikk (ingen DOM, ingen three.js, testes i node: test_verk.mjs). Visningen er verk_view.js, hektene er i main.js og build.js.
// Tre faste gap: kopier av tre steder i Byggeskolen (samme rom, skjerm og fysikk), men med egne id-er, alle materialer og uten budsjett, oppdrag og stjerner.
// Broene lagres i `tlm.verk` (ikke i skolens lagring): { gap, lv: sekk 0–3, saves: [{ id, name, gap, g, c, p, lv, d }], ch: { <gap>: { on, rods, cost, mats } }, types: { <gap>: ['bue', …] } }.
import { gridSnapshot, gridFromSnapshot, isGrid, setMode, derive, pushHistGrid, maxLenOf, siteHasGrid } from './grid_logic.js';
import { SACK } from './build_sack_logic.js';
import { wallAnchors, cleanTypes } from './brotype_logic.js';   // R453

export const VERK = { key: 'tlm.verk', road: { wood: 0.36, steel: 0.062, sup: 0.7, col: { wood: 0.07, rope: 0.12 } } /* R442: styrken på delene tiny går på, og hvor mye hver støtte legger til */, param: 'verksted', max: 30, nameMax: 24, mats: ['wood', 'steel', 'rope', 'cable', 'spring'], from: { verk1: 'lab1', verk2: 'lab13', verk3: 'lab16' }, rods: { min: 2, max: 30, std: 10 }, cost: { min: 4, max: 200, std: 20 } };
export const VERK_IDS = Object.keys(VERK.from);
export const isVerk = (id) => VERK_IDS.includes(String(id));
export const verkUrl = (path = '') => `${path}?level=bygglab&skole=1&${VERK.param}=1`;
export const verkVisitOf = (search, levelId) => levelId === 'bygglab' && new URLSearchParams(search).get(VERK.param) === '1';
// R453 (fra Rune): PAUSE: tiny stopper midt på broen, setter ned sekken og hviler. kick: farten sekken lander med per sekk (0–3). Målt: en flat vei av tre ryker med KJEMPESEKK på alle tre gapene, alle seks brotypene holder med alle sekkene. MONSTERSEKKEN settes roligere ned.
export const PAUSE = { kick: [7, 7, 7, 4] };
export const pauseOpts = (lv) => ({ rest: { u: 0, kick: PAUSE.kick[Math.max(0, Math.min(3, lv | 0))] } });
export const cleanGaps = (a) => VERK_IDS.filter((id) => Array.isArray(a) && a.includes(id));
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), int = (x, a, b, d) => (Number.isFinite(+x) ? Math.max(a, Math.min(b, Math.round(+x))) : d);

// ---------- egen utfordring ----------
// rods/cost: 0 = ingen grense. mats: hvilke materialer som er lov (minst ett som kan være vei).
export function cleanCh(c) {
  const o = obj(c) ? c : {}, m = VERK.mats.filter((x) => !Array.isArray(o.mats) || o.mats.includes(x)), road = m.some((x) => x === 'wood' || x === 'steel');
  return { on: !!o.on, rods: +o.rods > 0 ? int(o.rods, VERK.rods.min, VERK.rods.max, 0) : 0, cost: +o.cost > 0 ? int(o.cost, VERK.cost.min, VERK.cost.max, 0) : 0, mats: road ? m : [...VERK.mats] };
}
export const chLimits = (c) => !!(c && (c.rods || c.cost || c.mats.length < VERK.mats.length));   // har den noen regel?
export const chActive = (c) => !!(c && c.on && chLimits(c));
// hvilke regler broen bryter: ['rods', 'cost', 'mats'] (rods: [{ mat, deck }])
export function chBreaks(c, { rods = [], cost = 0 } = {}) {
  if (!chActive(c)) return []; const own = rods.filter((r) => !r.deck);
  return [c.rods && own.length > c.rods ? 'rods' : '', c.cost && cost > c.cost ? 'cost' : '', own.some((r) => !c.mats.includes(r.mat)) ? 'mats' : ''].filter(Boolean);
}

// ---------- stedene ----------
// ch = utfordringen på gapet: blir et vanlig oppdrag (grid_stage.js), så kostnadslinja og stavtelleren virker som ellers
export function applyCh(site, ch) {
  const c = cleanCh(ch), on = chActive(c), g = site.grid; g.mats = on ? c.mats.slice() : [...VERK.mats]; g.cable = g.mats.includes('cable'); g.road = { ...VERK.road }; g.kinds = true;   // R441: TRINSE og LODD
 
  if (on && (c.rods || c.cost)) g.stage = { loads: ['figure'], massK: 1, budget: c.cost || VERK.cost.max, ...(c.rods ? { maxRods: c.rods } : {}) }; else delete g.stage;
  return site;
}
export function verkSite(src, id, n, ch = null) {
  const { grid, lab, label, en, loads, ...rest } = JSON.parse(JSON.stringify(src)), { stage, stars, solution, loseKey, mats, ...g } = grid; g.extra = [...(g.extra || []), ...wallAnchors(id)];   // R453: fester i veggen, sist, så gamle lagrede broer passer
  return applyCh({ ...rest, id, label: `Verksted ${n}`, en: `Workshop ${n}`, loads: ['figure'], grid: g, lab: { key: id, n, of: VERK_IDS.length, free: true, flag: lab.flag, solutions: lab.solutions } }, ch);
}
export const verkSites = (sites, st) => VERK_IDS.map((id, i) => { const s = (sites || []).find((q) => q.id === VERK.from[id]); return s ? verkSite(s, id, i + 1, st?.ch?.[id]) : null; }).filter(Boolean);

// ---------- lagring ----------
export const isSave = (e) => obj(e) && typeof e.id === 'string' && isVerk(e.gap) && obj(e.g) && Array.isArray(e.g.rods) && e.g.rods.length > 0;
export function readVerk(store) {
  const d = store.get(VERK.key, null), o = obj(d) ? d : {};
  return { gap: isVerk(o.gap) ? o.gap : VERK_IDS[0], lv: int(o.lv, 0, SACK.max, 0), saves: (Array.isArray(o.saves) ? o.saves : []).filter(isSave), ch: Object.fromEntries(VERK_IDS.map((id) => [id, cleanCh(obj(o.ch) ? o.ch[id] : null)])), task: typeof o.task === 'string' ? o.task : null, done: Array.isArray(o.done) ? o.done.filter((x) => typeof x === 'string') : [], types: cleanTypes(o.types), pause: o.pause === true, paused: cleanGaps(o.paused) };   // R446: oppdraget som er i gang, og de du har klart
}
export const writeVerk = (store, st) => { store.set(VERK.key, { gap: st.gap, lv: st.lv, saves: st.saves, ch: st.ch, task: st.task || null, done: st.done || [], types: cleanTypes(st.types), pause: !!st.pause, paused: cleanGaps(st.paused) }); return st; };
export const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, VERK.nameMax);
// «Bro 1», «Bro 2» …: første ledige tall
export function freeName(saves, word) { const used = new Set(saves.map((e) => e.name)); let n = 1; while (used.has(`${word} ${n}`)) n++; return `${word} ${n}`; }
// lagrer broen på en ny plass. Svar: { ok, entry } eller { ok: false, why: 'empty' | 'full' }: en full liste kaster aldri en bro av seg selv
export function addSave(st, B, { gap, word = 'Bro', cost = 0, parts = 0, date = '', id = null } = {}) {
  if (!isGrid(B) || !B.rg.rods.some((r) => !r.deck)) return { ok: false, why: 'empty' }; if (st.saves.length >= VERK.max) return { ok: false, why: 'full' };
  let k = id || Date.now().toString(36); while (st.saves.some((e) => e.id === k)) k += 'x';
  const entry = { id: k, name: freeName(st.saves, word), gap, g: gridSnapshot(B.rg), c: +cost || 0, p: +parts || 0, lv: st.lv, d: String(date) }; st.saves = [entry, ...st.saves]; return { ok: true, entry };
}
export function renameSave(st, id, name) { const e = st.saves.find((q) => q.id === id), n = cleanName(name); if (!e || !n) return false; e.name = n; return true; }
export function removeSave(st, id) { const n = st.saves.length; st.saves = st.saves.filter((e) => e.id !== id); return st.saves.length < n; }
// broen slik den ligger på gapet; null hvis gapet er endret så den ikke passer. Reglene i en utfordring stopper ikke henting (PRØV sier fra).
export function saveGrid(site, e, maxLen) {
  if (!site || !siteHasGrid(site) || !isSave(e)) return null; const s = { ...site, grid: { ...site.grid, mats: [...VERK.mats], cable: true } }; delete s.grid.stage;
  const G = gridFromSnapshot(s, e.g, maxLen); return G.rods.filter((r) => !r.deck).length === e.g.rods.length ? G : null;
}
export function useSave(B, e) { const G = saveGrid(B.site, e, maxLenOf(B)); if (!G) return false; if (!isGrid(B)) setMode(B, 'grid'); pushHistGrid(B); B.rg = G; derive(B); return true; }

// R322: BETA 1 og BETA 2 (Byggeskolens sted 8 og 16) med dato for siste endring. Ren logikk (ingen DOM; test_beta.mjs).
// Dataene ligger i beta_data.js. Brukes av hovedmenyen (main.js: knappene BETA 1/BETA 2 med dato) og byggeskjermen
// (build.js: toppraden og stedslista heter «8/16 BETA 1 · Materialer»), delt av alle byggeskjermer (R101).
import { BETA_SITES } from './beta_data.js';

export const BETA_IDS = Object.freeze(Object.keys(BETA_SITES));
export const betaOf = (id) => (id && Object.prototype.hasOwnProperty.call(BETA_SITES, id) ? BETA_SITES[id] : null);
export const isBeta = (id) => !!betaOf(id);
export const betaName = (id) => (betaOf(id) ? betaOf(id).name : '');

// gyldig ÅÅÅÅ-MM-DD (ekte dag i kalenderen)
export function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// kort dato: «19.12» (norsk) eller «Dec 19» (engelsk); '' for ugyldig dato
export function shortDate(iso, lang = 'no') {
  if (!validDate(iso)) return '';
  const [, mm, dd] = iso.split('-').map(Number);
  return lang === 'en' ? `${MON_EN[mm - 1]} ${dd}` : `${dd}.${String(mm).padStart(2, '0')}`;
}
export const betaDate = (id, lang = 'no') => { const b = betaOf(id); return b ? shortDate(b.date, lang) : ''; };
// navnet på stedet: «BETA 1 · Materialer» (med dato: «BETA 1 · 19.12 · Materialer»); andre steder får navnet som før
export function betaSiteName(id, base, { date = false, lang = 'no' } = {}) {
  const b = betaOf(id); if (!b) return base;
  return [b.name, date ? betaDate(id, lang) : '', base].filter(Boolean).join(' · ');
}
// kort merke med dato: «BETA 1 · 19.12» (byggeskjermen: stjernelinja stående, kostnadsplaten liggende); '' for andre steder
export const betaTag = (id, lang = 'no') => (betaOf(id) ? [betaName(id), betaDate(id, lang)].filter(Boolean).join(' · ') : '');
// hovedmenyen: { name: 'BETA 1', date: '19.12' }
export const betaMenu = (id, lang = 'no') => ({ name: betaName(id), date: betaDate(id, lang) });

// test-hjelp: dato for en versjon ut fra NYTT-radene (changes_data.js): den nyeste datoen blant rader med versjon ≤ v (nedre grense)
const vnum = (v) => { const [a, b] = String(v).split('.'); return (+a || 0) * 10000 + (+b || 0); };
export function versionDate(rows, v) {
  let best = ''; for (const r of rows || []) if (r && vnum(r.version) <= vnum(v) && validDate(r.date) && r.date > best) best = r.date;
  return best;
}
// første (nyeste) linje i CHANGELOG som nevner betastedene; gir versjonen, eller ''
export const BETA_RX = /\blab8\b|\blab16\b|\bsted 8\b|\bsted 16\b|\bBETA\b/i;
export function lastBetaVersion(changelog) {
  for (const ln of String(changelog || '').split('\n')) { const m = /^- \*\*(\d+\.\d+)\*\*/.exec(ln); if (m && BETA_RX.test(ln)) return m[1]; }
  return '';
}

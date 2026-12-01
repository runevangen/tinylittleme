// R199: færre valg om gangen og hjelp som følger vanskelighetsgraden i bygging. Ren logikk (ingen DOM, kjøres i node: test_buildlevel.mjs).
//  - Byggehjelp i tre trinn: 'much' (Nybegynner), 'some' (Medium), 'none' (Ekspert). Innstillingen `buildlevel` er 'auto' (følger vanskelighetsgraden) eller et fast trinn per spiller.
//  - ÉN regel for hva hjelpen viser: guideOf(level) (R200: lysende festepunkter), templatesOf(level) (R201: maler), infoModeOf(level) (R198: forklaring). De tre bruker samme funksjon.
//  - Delknappene (TAPE, LEDD, TAU, GUMMI, FJÆR, TRINSE): bare delene stedet trenger først vises; resten låses opp etter hvert som steder krever dem, eller med FLERE DELER.
import { LINK_KINDS } from './build_logic.js';

export const BHELP = ['much', 'some', 'none'];             // Nybegynner, Medium, Ekspert
export const BHELP_SET = ['auto', ...BHELP];
export const normBhelp = (v) => (BHELP_SET.includes(v) ? v : 'auto');
export const fromDifficulty = (d) => (d === 'beginner' ? 'much' : d === 'expert' ? 'none' : 'some');   // difficulty.js: beginner, medium, expert
export const helpLevelOf = (setting, difficulty) => (BHELP.includes(setting) ? setting : fromDifficulty(difficulty));
export const bhelpName = (lvl) => ({ much: 'Nybegynner', some: 'Medium', none: 'Ekspert' }[lvl] || '');

// R198: forklaringen av delene (buildinfo_logic.js har modusene full/some/off). 'auto' = følg byggehjelpen; et eksplisitt valg (også fra før R199) beholdes.
export const INFO_SET = ['auto', 'full', 'some', 'off'];
export const normInfoSetting = (v) => (INFO_SET.includes(v) ? v : 'auto');
export const infoModeOf = (lvl) => ({ much: 'full', some: 'some', none: 'off' }[lvl] || 'some');
export const effectiveInfo = (setting, lvl) => (setting === 'full' || setting === 'some' || setting === 'off' ? setting : infoModeOf(lvl));

// R200 og R201 leser disse (samme regel for alle tre): hvor mye lys og hvor store treffsoner, og hvilke maler som vises
export const guideOf = (lvl) => ({ much: { glow: 'strong', zone: 'big', say: true }, some: { glow: 'soft', zone: 'normal', say: false }, none: { glow: 'off', zone: 'normal', say: false } }[lvl] || { glow: 'soft', zone: 'normal', say: false });
export const templatesOf = (lvl) => ({ much: { show: true, all: true, explain: true }, some: { show: true, all: false, explain: false }, none: { show: false, all: false, explain: false } }[lvl] || { show: true, all: false, explain: false });

// ---------- hvilke deler trenger stedet? ----------
// tape er grunnen. Ellers: delene som løsningene til stedet bruker (Bygglab: `lab.solutions`), referansen (`ref.links`) og det spilleren alt har festet på stedet.
export function siteNeeds(site, B = null) {
  const need = new Set(['tape']);
  const add = (links) => { for (const l of Array.isArray(links) ? links : []) if (l && LINK_KINDS.includes(l.kind)) need.add(l.kind); };
  for (const s of site?.lab?.solutions || []) add(s.links);
  add(site?.ref?.links);
  add(B?.links);
  return need;
}
const BASE = LINK_KINDS.slice(0, 4), EXTRA = LINK_KINDS.slice(4);   // tape, ledd, tau, gummi; fjær og trinse
// fjær og trinse følger hverandre (vises og skjules sammen)
const withExtra = (set) => { if (EXTRA.some((k) => set.has(k))) for (const k of EXTRA) set.add(k); return set; };

// delene som skal ha knapp akkurat nå, i fast rekkefølge.
//  much: det stedet trenger + det som alt er åpnet; some: i tillegg de fire grunndelene; none: alle (som før R199); all (FLERE DELER trykket): alle.
//  allowed(kind): om delen finnes i spillet (fjær og trinse kan være slått av)
export function visibleKinds({ level = 'some', needs = new Set(['tape']), unlocked = [], all = false, allowed = () => true } = {}) {
  const set = new Set([...needs, ...(Array.isArray(unlocked) ? unlocked : [])]);
  if (level === 'none' || all) return LINK_KINDS.filter(allowed);
  if (level === 'some') for (const k of BASE) set.add(k);
  withExtra(set);
  return LINK_KINDS.filter((k) => set.has(k) && allowed(k));
}
export const hiddenKinds = (shown, allowed = () => true) => LINK_KINDS.filter((k) => allowed(k) && !shown.includes(k));
export const moreShown = (shown, allowed = () => true) => hiddenKinds(shown, allowed).length > 0;
// åpner et sted: delene det trenger legges til de åpnede (lagres per spiller). Returnerer { list, added }
export function unlockFor(unlocked, needs) {
  const have = new Set(Array.isArray(unlocked) ? unlocked.filter((k) => LINK_KINDS.includes(k)) : []), added = [];
  for (const k of needs) if (!have.has(k)) { have.add(k); added.push(k); }
  return { list: LINK_KINDS.filter((k) => have.has(k)), added };
}
export const unlockedRead = (v) => (Array.isArray(v) ? v.filter((k) => LINK_KINDS.includes(k)) : []);

// ---------- layout (liggende: høyre kolonne har plass til fem) ----------
// antall knapper i høyre kolonne: de synlige (uten trinsen, som står til venstre) + FLERE DELER
export const rightCount = (shown, more) => shown.filter((k) => k !== 'pulley').length + (more ? 1 : 0);
export const fitsLand = (shown, more, slots = 5) => rightCount(shown, more) <= slots;

// ---------- logg ----------
export const helpLine = (lvl, setting) => `hjelp: ${lvl}${setting === 'auto' ? ' (følger vanskelighetsgraden)' : ' (valgt)'}`;
export const moreLine = (shown) => `hjelp: flere deler åpnet (${shown.join(', ')})`;
export const unlockLine = (kinds, siteId) => `hjelp: ny del åpnet ${kinds.join(', ')} (${siteId})`;
export const KEYS = ['bl.more', 'bl.moreAria'];

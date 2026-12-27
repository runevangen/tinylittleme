// R412–R415 (etappe 3, fra Rune): seks rom på ett døgn, tre ekstrarom, én dråpe per rom i flasken og et brobrett per rom. Ren logikk uten DOM (test_dag.mjs).
// Hovedløypa er brettene med `n` uten `extra`. Ekstrarommene har også `n` (rekkefølge, fortelling), men teller ikke i flasken.
export const isMain = (l) => !!l && Number.isFinite(l.n) && !l.extra;
export const isExtra = (l) => !!l && Number.isFinite(l.n) && !!l.extra;
const byN = (a, b) => a.n - b.n;
export const mainOf = (levels) => (levels || []).filter(isMain).sort(byN);
export const extrasOf = (levels) => (levels || []).filter(isExtra).sort(byN);

// Døgnet: hvilken tid på dagen hvert rom har. `mood` er stemningen i variant.js; brett med egen `variant` har den i brettfila, resten får den herfra.
export const DAY = {
  bad: { mood: 'day', sky: '#bfe6ff', sun: 1 }, barnerom: { mood: 'afternoon', sky: '#ffdf9e', sun: 1 }, kjokken: { mood: 'late', sky: '#ffbe73', sun: 1 },
  bad2: { mood: 'evening', sky: '#f0805a', sun: 1 }, barnerom2: { mood: 'night', sky: '#1b2a5c', moon: 1 }, kjokken2: { mood: 'dawn', sky: '#f6b6c0', sun: 1 },
};
export const dayVariant = (id, variant) => variant || (DAY[id] && DAY[id].mood !== 'day' ? { mood: DAY[id].mood } : null);

// Et brobrett åpnes når rommet er klart (i den rekkefølgen broene blir vanskeligere)
export const BRIDGE_OF = { bad: 'bro', barnerom: 'trapp', kjokken: 'vippe', bad2: 'kjokkenbro', barnerom2: 'badebro', kjokken2: 'trapp2', leke: 'vippe2', stue: 'bro2', verksted: 'kjokkenbro2' };
const has = (o, id) => o?.[id] != null && o[id] !== false;
const badge = (b, id) => !!(b && b[id] && Object.keys(b[id]).length);
// { open: [id], total }: åpne brobrett. Et brobrett som er klart fra før, er alltid åpent
export function openBridges(cleared, badges = {}) {
  const e = Object.entries(BRIDGE_OF), done = (id) => has(cleared, id) || badge(badges, id);
  return { open: e.filter(([room, br]) => done(room) || done(br)).map(([, br]) => br), total: e.length };
}
// kort navn på et brobrett: «Bygg 1: Hyllebroen (bygg …)» → «Hyllebroen»
export const shortName = (label) => String(label || '').replace(/^[^:]*:\s*/, '').replace(/\s*\(.*\)\s*$/, '').replace(/^./, (c) => c.toUpperCase());

// Hva kommer etter et rom? lit(id): er rommet klart i dette spillet (medregnet det som nettopp ble klart). Ut: { next: brett|null, ending }
//  hovedrom, ikke alle klare: neste i rekka hvis det ikke er klart eller du spiller om igjen; etter siste rom: det første som mangler
//  hovedrom, alle seks klare: slutten etter siste rom, og én gang ellers (hvis den ikke er sett); ekstrarom: neste ekstrarom som ikke er klart
export function afterRoom({ levels = [], id, lit = () => false, endSeen = false } = {}) {
  const cur = levels.find((l) => l.id === id), m = mainOf(levels), x = extrasOf(levels), on = (l) => l.id === id || lit(l.id);
  if (isExtra(cur)) return { next: x.find((l) => l.n > cur.n && !on(l)) || x.find((l) => !on(l)) || null, ending: false };
  if (!isMain(cur)) return { next: null, ending: false };
  const all = m.every(on), after = m.find((l) => l.n > cur.n) || null;
  if (all) return !after || !endSeen ? { next: null, ending: true } : { next: after, ending: false };
  return { next: after || m.find((l) => !on(l)), ending: false };
}

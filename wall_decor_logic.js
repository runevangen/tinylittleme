// R205: veggdetaljer. Ren logikk uten three (testes i node, test_walldecor.mjs). Selve tegningen (en liten shader-utvidelse på veggmaterialet) ligger i wall_decor.js.
// Vegger får mønster per rom (tapet, striper, panel, flislinjer, tre), flekker og skitt, og en tynn fot-/taklist som tegning på flaten.
// Ingen ny geometri, ingen ny tekstur, ingen nye tegnekall, ingen endring av kollisjon eller rute: bare fargen på veggflaten endres.
export const WD_VALUES = ['off', 'light', 'full'];
export const WD_STEPS = [['off', 'Av'], ['light', 'Lett'], ['full', 'Full']];
export const WD_DEFAULT = 'light';
// budsjett: veggdetaljene skal ikke koste tegnekall, trekanter eller teksturer (alt skjer i fargen på eksisterende vegger)
export const WD_BUDGET = { calls: 0, tris: 0, textures: 0, meshes: 0 };
export const WD_STYLES = { none: 0, stripe: 1, panel: 2, tile: 3, wood: 4, paper: 5 };
// styrke i skyggeren (0..1): lett = dempet, full = tydelig, med fingeravtrykk, striper og lister
export const WD_K = { off: 0, light: 0.6, full: 1 };

export const normLevel = (v) => (WD_VALUES.includes(v) ? v : WD_DEFAULT);
// effektivt nivå: Enkel grafikk = av; Lav profil «På» (medium grafikk) gir høyst lett
export function effectiveLevel(setting, { gfxLow = false, lowOn = false } = {}) {
  const v = normLevel(setting); if (gfxLow) return 'off';
  return lowOn && v === 'full' ? 'light' : v;
}
export function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// mønster per rom (id): bad = flislinjer; barnerom/lek = striper over en lav list; kjøkken = panel i nedre del; stue = tapet; verksted = tre; ellers lett tapet
export function wallStyle(levelId, room = {}) {
  const id = String(levelId || '');
  if (room?.walls?.material === 'tile' || /^bad/.test(id)) return 'tile';
  if (/^(barnerom|vippe|leke)/.test(id)) return 'stripe';
  if (/^kjokken/.test(id)) return 'panel';
  if (/^verksted/.test(id)) return 'wood';
  if (/^stue/.test(id)) return 'paper';
  const k = ['paper', 'stripe', 'panel'][hashStr(id) % 3];
  return k;
}
// alt skyggeren trenger, deterministisk fra brett-id (samme brett gir alltid samme flekker)
export function wallParams(levelId, room = {}, { levelName = '' } = {}) {
  const style = wallStyle(levelId, room), seed = (hashStr(String(levelId) + ':vegg') % 997) + 0.37;
  const H = Number.isFinite(room?.height) ? room.height : 48;
  // egen list på flaten bare der det ikke finnes en ekte list (malte vegger i innebygde brett har fotlist/taklist som geometri fra før)
  const trim = room?.walls?.material === 'tile' || !!levelName || style === 'wood';
  return { style, code: WD_STYLES[style], seed, height: H, trim: trim ? 1 : 0 };
}
export const logLine = (level) => `veggdetalj: ${level}`;

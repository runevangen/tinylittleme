// R236: «Lite tekst» i byggeskjermen: valgt stav viser bare ikoner og én liten chip, og hjelpeordene ligger bak (i).
// Ren logikk (ingen DOM; testes i node: test_buildlite.mjs). Visningen står i buildlite_view.js; delt av Brobygger og Byggeskolen (R101).
// Delt flagg: valget i ⚙ → Bygging «Lite tekst» settes av build.js, og alle byggevisningene (rutenett, speil, stål, trekant, flagg, roller) leser det her.
import { dec } from './rest_text.js';
export const LITE = { touch: 44, chipSecs: 2.6, roleW: 104, iBtn: 48 };   // minste treffflate (px), hvor lenge chipen vises etter valg av stav (s), bredden på GULV/BJELKE-bryteren med bare ikoner
const state = { on: false };
export const setLiteOn = (v) => { state.on = !!v; };
export const isLite = () => state.on;
export const chipFlag = { on: false };   // chipen vises nå (satt av grid_view.js hver tegning); +pris-merket ved trekantforslaget venter da, så de aldri ligger oppå hverandre

export const COMMA = (x) => dec(+Number(x).toFixed(2));

// ordene (toppbanneren og hjelpelinja) vises når «Lite tekst» er av, og i begynnelsen: til første stav er lagt (i denne økten). Bak (i) ligger de alltid.
// R419: med rolige tekstbokser (calm) vises ordene aldri av seg selv.
export const liteWords = ({ lite, laid, calm = false }) => !lite || (!laid && !calm);
// tilstand: { open, laid }. «rods» = antall staver/deler lagt; første stav fjerner ordene fra skjermen; (i) åpner/lukker; trykk utenfor lukker.
export const liteInit = () => ({ open: false, laid: false });
export function liteNext(s, ev) {
  if (ev.type === 'rods') return !s.laid && ev.n > 0 ? { ...s, laid: true } : s;
  if (ev.type === 'toggle') return { ...s, open: !s.open };
  if (ev.type === 'outside') return s.open ? { ...s, open: false } : s;
  if (ev.type === 'close') return s.open ? { ...s, open: false } : s;
  return s;
}
// chipen som viser staven: materialikon + lengde + poeng. Vises kort etter at en stav er valgt.
export const chipShown = ({ lite, selAt, now }) => !!lite && selAt != null && now - selAt >= 0 && now - selAt < LITE.chipSecs;
export const chipAlpha = ({ selAt, now }) => { const d = now - selAt, left = LITE.chipSecs - d; return left < 0.5 ? Math.max(0, left / 0.5) : 1; };
export const chipText = ({ len, cost }) => ({ len: COMMA(len), cost: String(cost) });
// pris-tekst for trekanthjelpen og stål-knappen: bare tall med mynt-ikon («+2»)
export const plusText = (cost, n = '') => `+${cost}${n ? ' ' + n : ''}`;
// målmarkøren: bare tallet (flagget tegnes som ikon), ellers «MÅL 8»
export const markLabel = (lite, label, dist) => (lite ? String(dist) : `${label} ${dist}`);
// hva (i) viser: steglinja og hjelpelinja som står på skjermen nå (kan være tomme), pluss forklaring av ikonene
export const helpText = ({ task = '', step = '', hint = '', legend = '', peak = '' }) => [task, step, hint, legend, peak].map((x) => String(x || '').trim()).filter(Boolean).join('\n');
export const liteLog = (what, extra = '') => `lite tekst: ${what}${extra ? ' ' + extra : ''}`;

// R236: knappene ved en valgt stav står på én rad over staven (ingen overlapp): bytt til stål · ✕ · kopier. Én felles utregning for alle tre, så de aldri havner oppå hverandre.
export const ROW = { dy: 66, del: 0, copy: 62, swap: -86, edge: 130, chipDy: 50 };
export function rowSlots(mx, W) { const base = Math.min(Math.max(mx, ROW.edge), Math.max(ROW.edge, W - ROW.edge)); return { del: base + ROW.del, copy: base + ROW.copy, swap: base + ROW.swap }; }

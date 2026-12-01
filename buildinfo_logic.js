// R198: forstå delene. Ren logikk (ingen DOM, kjøres i node: test_buildinfo.mjs). Brukes av byggeskjermen (buildux_classic_view.js) via buildinfo_view.js.
//  - PART_INFO: hver festedel har egen farge og form (på knappen og i bygget), en setning om hva den gjør og en liten animasjon («se den virke»)
//  - infoMode: Nybegynner (alt vises), Medium (kort på lang trykk, uten animasjon), Ekspert (ingenting). R199 skal senere styre dette fra felles helpLevel.
//  - createUse: samler største belastning per ledd under PRØV, og useLines sier etterpå hvilke deler som bar og hvilke som ikke gjorde noe
export const INFO_MODES = ['full', 'some', 'off'];
export const normInfoMode = (v) => (INFO_MODES.includes(v) ? v : 'full');
export const infoCard = (mode) => mode === 'full';           // kort ved valg av del
export const infoHold = (mode) => mode === 'full' || mode === 'some';   // lang trykk på knappen viser forklaringen
export const infoAnim = (mode) => mode === 'full';           // animasjon i kortet
export const infoUse = (mode) => mode === 'full' || mode === 'some';    // PRØV forklarer hva delene gjorde
export const HOLD_MS = 450;
export const LOOP_S = 2;

// farge og form per del. `shape` er knappens form (CSS), `col` samme farge som i bygget (LINK_COL i build.js)
export const PART_INFO = {
  tape:   { col: '#f3e36b', shape: 'square',  icon: '🩹' },
  hinge:  { col: '#ffffff', shape: 'circle',  icon: '🔗' },
  rope:   { col: '#c79a5a', shape: 'pill',    icon: '🪢' },
  band:   { col: '#ff7a8a', shape: 'tab',     icon: '➰' },
  spring: { col: '#7fe0c0', shape: 'hex',     icon: '🌀' },
  pulley: { col: '#a98bff', shape: 'diamond', icon: '🛞' },
};
export const INFO_KINDS = Object.keys(PART_INFO);
export const sentenceKey = (kind) => `bi.say.${kind}`;     // «TAPE: holder to deler fast»
export const longKey = (kind) => `bi.long.${kind}`;        // litt lengre forklaring (lang trykk)
// deler det finnes kort for på dette brettet (verktøyene som er åpne: fjær og trinse bare når de er på)
export const cardKinds = (springOn) => (springOn ? INFO_KINDS : INFO_KINDS.slice(0, 4));

// ---- animasjon: 2 s løkke, tegnet av primitiver i et rom på 120 × 60. Ren funksjon av tid så den kan testes. ----
export const AW = 120, AH = 60;
const GY = 52;   // bakkenivå
const rect = (x, y, w, h, c = '#8aa4c8') => ({ k: 'rect', x, y, w, h, c });
const line = (x1, y1, x2, y2, c, w = 3, dash = null) => ({ k: 'line', x1, y1, x2, y2, c, w, dash });
const circ = (x, y, r, c, fill = true) => ({ k: 'circ', x, y, r, c, fill });
const zig = (x1, y1, x2, y2, c, w = 3, n = 7, amp = 5) => ({ k: 'zig', x1, y1, x2, y2, c, w, n, amp });
const ground = () => rect(0, GY, AW, AH - GY, '#3b4a66');
export function animScene(kind, t) {
  const f = (((t % LOOP_S) + LOOP_S) % LOOP_S) / LOOP_S;   // 0..1
  const s = Math.sin(f * Math.PI * 2), col = PART_INFO[kind]?.col || '#fff';
  const out = [ground()];
  if (kind === 'tape') {   // to deler tapet sammen: en tung kule faller på enden, men delene beveger seg ikke
    const drop = Math.min(1, f * 2), y = 6 + drop * 20;
    out.push(rect(12, 34, 40, 14, '#8aa4c8'), rect(52, 34, 56, 14, '#8aa4c8'), rect(46, 31, 12, 20, col), circ(98, y + (f > 0.5 ? 0 : 0), 7, '#ffb347'));
  } else if (kind === 'hinge') {   // delen svinger rundt festet
    const a = s * 0.55, px = 24, py = 36, L = 70, ex = px + Math.cos(a) * L, ey = py - Math.sin(a) * L;
    out.push(rect(10, 36, 28, 16, '#8aa4c8'), line(px, py, ex, ey, '#8aa4c8', 10), circ(px, py, 6, col), circ(px, py, 3, '#444'));
  } else if (kind === 'rope') {   // tauet trekker bare i strekk: kloss trekkes bort (stramt), så skyves den tilbake (slakt)
    const ax = 16, ay = 30, L = 60, x = 34 + (0.5 - 0.5 * Math.cos(f * Math.PI * 2)) * 64, d = x - ax, sag = Math.max(0, L - d) * 0.7;
    out.push(rect(6, 18, 10, 24, '#8aa4c8'));
    if (sag > 1) out.push(line(ax, ay, (ax + x) / 2, ay + sag, col, 3), line((ax + x) / 2, ay + sag, x, ay, col, 3)); else out.push(line(ax, ay, x, ay, col, 3));
    out.push(rect(x, 22, 16, 22, '#ffb347'));
  } else if (kind === 'band') {   // gummien strekkes og trekker tilbake
    const ax = 16, rest = 40, x = rest + Math.max(0, Math.cos(f * Math.PI * 2)) * 50, w = 3 + (1 - Math.min(1, (x - rest) / 50)) * 3;
    out.push(rect(6, 18, 10, 24, '#8aa4c8'), line(ax, 30, x, 30, col, w), rect(x, 22, 16, 22, '#ffb347'));
  } else if (kind === 'spring') {   // fjæren dytter og trekker
    const ax = 16, x = 62 + s * 22;
    out.push(rect(6, 18, 10, 24, '#8aa4c8'), zig(ax, 30, x, 30, col, 3, 8, 7), rect(x, 22, 16, 22, '#ffb347'));
  } else if (kind === 'pulley') {   // trinsen snur kraften: den ene siden ned, den andre opp
    const d = s * 14;
    out.push(rect(50, 2, 20, 4, '#8aa4c8'), circ(60, 14, 8, col), circ(60, 14, 3, '#444'), line(52, 14, 52, 30 + d, '#c79a5a', 2), line(68, 14, 68, 30 - d, '#c79a5a', 2), rect(44, 30 + d, 16, 14, '#ffb347'), rect(60, 30 - d, 16, 14, '#8aa4c8'));
  }
  return out;
}

// ---- PRØV forklarer: største belastning per ledd under prøven ----
export const USE_MIN = { tape: 0.005, hinge: 0.03, rope: 0.005, band: 0.005, spring: 0.005, pulley: 0.005 };
export const createUse = () => ({ peak: new Map(), kind: new Map(), n: 0 });
export function feedUse(u, links) {
  u.n++;
  for (const l of links || []) { u.kind.set(l.id, l.kind); const s = l.broken ? 0 : (Number.isFinite(l.stress) ? l.stress : 0); u.peak.set(l.id, Math.max(u.peak.get(l.id) || 0, l.broken ? 1 : s)); }
}
// { kind, used, unused } per del som er brukt i bygget, i fast rekkefølge
export function useSummary(u) {
  const by = new Map();
  for (const [id, kind] of u.kind) { const r = by.get(kind) || { kind, used: 0, unused: 0 }; if ((u.peak.get(id) || 0) >= (USE_MIN[kind] ?? 0.005)) r.used++; else r.unused++; by.set(kind, r); }
  return INFO_KINDS.filter((k) => by.has(k)).map((k) => by.get(k));
}
// linjer å vise: først det som ikke gjorde noe (mest nyttig å lære av), så det som bar. Nøkler i i18n: bi.use.<kind>.off / .on
export function useLines(sum, max = 4) {
  const off = sum.filter((r) => r.unused > 0).map((r) => ({ key: `bi.use.${r.kind}.off`, kind: r.kind, used: false })), on = sum.filter((r) => r.unused === 0 && r.used > 0).map((r) => ({ key: `bi.use.${r.kind}.on`, kind: r.kind, used: true }));
  return [...off, ...on].slice(0, max);
}
export const useKeys = () => INFO_KINDS.flatMap((k) => [`bi.use.${k}.off`, `bi.use.${k}.on`]);
export const infoKeys = () => INFO_KINDS.flatMap((k) => [sentenceKey(k), longKey(k)]);
export const logForklart = (kind, how) => `forklart: ${kind} (${how})`;
export const logUse = (lines) => `prøve: ${lines.map((l) => `${l.kind} ${l.used ? 'bar' : 'ikke brukt'}`).join(', ') || 'ingen deler'}`;

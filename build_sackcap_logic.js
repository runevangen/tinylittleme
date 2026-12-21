// R351 (fra tester: Rune): si tidlig hvorfor tiny går runde på runde. Ren logikk (ingen DOM, kjøres i node: test_sackcap.mjs).
// Når PRØV starter (før første runde) står det kort at broen prøves flere ganger med tyngre sekk (antall fra sekk-stigen, R277/R319),
// og mellom rundene en kort overgang «Holdt! Nå en tyngre sekk: STOR SEKK (1 av 3)». Teksten ligger over både byggeskjermen og 3D-filmen
// (build_sackcap_view.js), er ingen sperre (ingenting å trykke bort) og blekner av seg selv. Delt kode for alle Bygglab-steder (og brobrett med valget «alle»).
import { SACK } from './build_sack_logic.js';

// introT/nextT = hvor lenge teksten står (sekunder), fade = inn/ut (sekunder). scopes: lab = bare Byggeskolen (standard, R227), all = alle brobrett, off = av (toast som før)
export const SACKCAP = { introT: 4.5, nextT: 3.2, fade: 0.35, scopes: ['lab', 'all', 'off'] };
export const sackCapScope = (v) => (SACKCAP.scopes.includes(v) ? v : 'lab');

// skal forklaringen vises her? sack = valget «Sekken vokser», grid = rutenett-bygg (bare da kommer sekkrundene), replay = avspilling
export function sackCapOn({ scope = 'lab', lab = false, sack = true, grid = false, replay = false } = {}) {
  const s = sackCapScope(scope);
  if (s === 'off' || !sack || !grid || replay) return false;
  return s === 'all' || !!lab;
}

// teksten: kind 'intro' (PRØV starter) eller 'next' (ny sekkrunde lv = 1 … SACK.max). T = oversetter, name = sekkens navn (STOR SEKK …)
export function sackCapText(T, kind, { lv = 0, name = '', of = SACK.max } = {}) {
  if (kind === 'intro') return T('sack.intro', { of });
  return T('sack.round', { name, n: lv, of });
}

// synlighet (0–1) t sekunder etter at teksten kom, med varighet dur: myk inn og ut, ingen hopp
export function sackCapAlpha(t, dur, fade = SACKCAP.fade) {
  if (!(t >= 0) || !(dur > 0) || t >= dur) return 0;
  const f = Math.max(1e-3, Math.min(fade, dur / 2));
  return +Math.min(1, t / f, (dur - t) / f).toFixed(3);
}

// én tilstand per byggeskjerm: show() setter teksten, tick(dt) gir { text, a } (a = synlighet). hide() fjerner den (STOPP, lukket byggeskjerm).
export function createSackCap() {
  const st = { text: '', kind: '', t: 0, dur: 0, shown: 0 };
  return {
    show(kind, text) { st.kind = kind; st.text = String(text || ''); st.t = 0; st.dur = kind === 'intro' ? SACKCAP.introT : SACKCAP.nextT; st.shown++; return st.text; },
    hide() { st.dur = 0; st.t = 0; },
    tick(dt) { if (st.dur > 0) { st.t += Math.max(0, +dt || 0); if (st.t >= st.dur) st.dur = 0; } return { text: st.text, kind: st.kind, a: st.dur > 0 ? sackCapAlpha(st.t, st.dur) : 0 }; },
    get visible() { return st.dur > 0; },
    get kind() { return st.dur > 0 ? st.kind : ''; },
    get text() { return st.dur > 0 ? st.text : ''; },
    get shown() { return st.shown; },
  };
}

// logglinja (logEv 'bygg')
export const sackCapLine = (siteId, kind, lv = 0, of = SACK.max) => `R351 sekkrundene forklart ${siteId || ''}: ${kind === 'intro' ? `PRØV starter (broen prøves med tyngre sekk, ${of} runder til)` : `overgang til runde ${lv} av ${of}`}`;

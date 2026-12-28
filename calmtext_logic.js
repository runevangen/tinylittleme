// R419 (fra Rune): rolige tekstbokser. Instrukser vises bare når spilleren ber om dem (ⓘ). ⓘ blinker tydelig etter 20 s uten framgang.
// Oppdraget øverst vises kort ved start og når målet endrer seg, og krymper så til et lite ikon som kan trykkes.
// Farer, resultater og svar på noe spilleren nettopp gjorde vises fortsatt med en gang. Ren logikk (test_calmtext.mjs); kobling i main.js, build.js og buildlite_view.js.
export const CTX = { blinkMs: 20000, showMs: 6000, gapMs: 5000 };
const state = { on: true };
export const setCalmText = (v) => { state.on = !!v; };
export const isCalmText = () => state.on;

// ---- ⓘ-blinket ----
export const createAsk = () => ({ sig: null, t0: null, last: -1e9, tap: -1e9 });
export const askTap = (s, now) => { s.tap = now; };   // spilleren åpnet ⓘ: klokka begynner på nytt
// Skal ⓘ blinke? stallMs = tid uten framgang. on = hjelp er på her (ikke Ekspert).
export const askBlink = (s, now, { on = true, stallMs = 0 } = {}) => state.on && !!on && Math.min(stallMs, now - s.tap) >= CTX.blinkMs;
// Byggeskjermen måler framgang selv: sig endrer seg når spilleren legger, flytter eller angrer noe. busy = PRØV går eller ⓘ er åpen.
export function askStall(s, now, { sig, busy = false }) {
  if (sig !== s.sig || busy || s.t0 === null || now - s.last > CTX.gapMs) { s.sig = sig; s.t0 = now; }   // et opphold i tegningen = skjermen var lukket
  s.last = now; return now - s.t0;
}

// ---- oppdraget øverst ----
export const createBrief = () => ({ key: null, src: '', until: 0 });
export const briefKey = (q) => String(q.key || q.text).replace(/\d+/g, '#');   // «smuler 3 av 10» → «4 av 10» er samme mål
// q: { icon, text, key, src } eller null. asked: spilleren trykket på ikonet nylig. Retur { icon, text, full } eller null.
// Fra hylle til hylle på samme rute er ikke et nytt mål: da holder ikonet og pila.
export function stepBrief(s, now, q, asked = false) {
  if (!q) return null;
  const k = briefKey(q);
  if (k !== s.key) { if (!(q.src === 'route' && s.src === 'route')) s.until = now + CTX.showMs; s.key = k; s.src = q.src || ''; }
  return { icon: q.icon, text: q.text, full: asked || now < s.until };
}
export const briefLine = (b) => (b.full ? `${b.icon} ${b.text}` : b.icon);

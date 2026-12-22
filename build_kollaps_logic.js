// R354: hakk når broen kollapser (Fra tester: Rune, v2.436, BETA 2). Ren logikk (ingen DOM, ingen three.js; testes i test_kollaps.mjs).
// Målt med 4× tregere CPU (tools/live_r346_hakk.cjs, R346_CPU=4): 12 bilder over 33 ms rundt brudd og kollaps. Tre årsaker:
//  1) byggeskjermen (2D) ble tegnet hvert bilde bak 3D-filmen, helt usynlig. Nå går tegningen til et tomt lerret (blankCtx) så lenge filmen dekker alt.
//  2) når biter faller rundt tiny, lette dodgeZ (build_c3smooth_logic.js) gjennom alle delene opptil 60 ganger per bilde. Samme svar, regnet ut én gang.
//  3) etter hvert brudd sto alt bom stille i 0,18 s, gikk så brått i sakte film og brått tilbake til full fart, flere ganger på rad: det ser ut som hakk.
//     Nå: én sakte film per kollaps, med myk inngang og utgang (softTempo).
export const KOLLAPS_DEF = Object.freeze({
  on: true,
  k: 0.3,         // tempoet i sakte film
  inT: 0.16,      // myk inngang (s)
  holdT: 0.75,    // så lenge i sakte film (s, inngangen medregnet)
  outT: 0.6,      // myk utgang (s)
  cool: 3.5,      // nye brudd så lenge etter det første (s) starter ikke en ny sakte film (samme kollaps)
  fadeT: 0.55,    // byggeskjermen blekner i 0,5 s når filmen starter: tegnes ikke etter dette (s)
});
export const KOLLAPS = { ...KOLLAPS_DEF };
export function setKollaps(c = {}) { if (c.on !== undefined) KOLLAPS.on = !!c.on; return KOLLAPS; }
export const resetKollaps = () => Object.assign(KOLLAPS, KOLLAPS_DEF);

const sstep = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
// tempoet i prøven since sekunder etter bruddet (null/negativ = ingen brudd). Aldri 0, og aldri et sprang fra bilde til bilde.
export function softTempo(since, on = true) {
  if (!on || !Number.isFinite(since) || since < 0) return 1;
  const { k, inT, holdT, outT } = KOLLAPS;
  if (since < holdT) return 1 + (k - 1) * sstep(since / inT);
  return k + (1 - k) * sstep((since - holdT) / outT);
}

// et tegneobjekt som ikke gjør noe (samme metoder som real), til bilder der byggeskjermen ikke synes. measureText gir et anslag.
export function blankCtx(real) {
  const o = {}, noop = () => {}, grad = { addColorStop: noop };
  for (let p = real; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const k of Object.getOwnPropertyNames(p)) {
    if (k in o || k === 'constructor') continue; const d = Object.getOwnPropertyDescriptor(p, k);
    o[k] = d && typeof d.value === 'function' ? noop : undefined;
  }
  o.measureText = (t) => ({ width: String(t).length * 7 });
  o.createLinearGradient = o.createRadialGradient = o.createPattern = () => grad;
  return o;
}
// dekker 3D-filmen hele byggeskjermen nå? phase = filmens fase, t = sekunder siden filmen startet
export const boardHidden = ({ on = false, phase = 'off', t = 0 } = {}) => KOLLAPS.on && !!on && phase === 'run' && t >= KOLLAPS.fadeT;

export const kollapsLog = (siteId, { breaks = 0, slows = 0, skipped = 0 } = {}) => `R354 jevn kollaps ${siteId || ''}: ${KOLLAPS.on ? 'på' : 'av'}, ${breaks} brudd, ${slows} sakte film (myk, ingen stopp), byggeskjermen ikke tegnet bak filmen i ${skipped} bilder`;

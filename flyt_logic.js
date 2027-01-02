// R324: flyt (fjern rykk og napp). Ren logikk uten three og DOM, testes i node (test_flyt.mjs).
//  1. Bildestatistikk: verste bilde, hakk og snitt-fps for en liste med bildetider (spillets egen måling og tools/live_flyt.cjs).
//  2. Tak for testskriptet: antall nye shaderprogram etter forvarming og antall hakk per scenario skal ikke øke igjen.
//  3. Jevn kamerafølging uavhengig av bildefrekvens (eksponentiell utjevning med dt), så et langt bilde ikke gir et byks.
//  4. Sakte film som glir ut (filmkameraet i PRØV).

export const FLYT = {
  hitchMs: 50,          // et bilde over 50 ms er et hakk (på iPhone: 3 bilder tapt ved 60 fps)
  relK: 2,              // uten GPU (swiftshader) er hvert bilde > 50 ms, så hakk = også over relK × median
  firstHold: true,      // forvarmingen kjøres før første bilde (lasteskjermen dekker), ett steg per bilde, i stedet for midt i spillet
  firstMaxMs: 12000,    // ... men aldri lenger enn dette (da tegnes det uansett, og resten av forvarmingen går i små steg som før); under lasteskjermens frist. R463: 12 s (før 5), så lasteskjermen ikke lukkes midt i forvarmingen
  maxOptions: [3000, 5000, 8000, 12000, 20000],
  camSmooth: true,      // kamerafølging med dt-uavhengig utjevning
  // Tak for tools/live_flyt.cjs (målt i R324, swiftshader iPhone 14-oppløsning). Øker et tall over taket, feiler skriptet.
  budget: {
    newShaders: 0,      // nye shaderprogram etter forvarming, per scenario (unntatt oppstart)
    hitches: { 'gange 3D': 3, 'byggeskjerm': 2, 'åpne bygg (i verden)': 3, 'prøv film+sakte': 4, oppstart: 3 },   // swiftshader er ujevn: taket har litt slakk; før R324 hadde oppstarten 2–4 hakk og verste bilde 3150–3550 ms
  },
};

// median av en liste tall (0 for tom liste)
export function median(list) {
  const a = list.filter((x) => Number.isFinite(x)).slice().sort((p, q) => p - q);
  if (!a.length) return 0;
  const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

// er bildet et hakk? Over hitchMs, og (når bildene alle er trege, som uten GPU) også over relK × median
export const isHitch = (ms, med, { hitchMs = FLYT.hitchMs, relK = FLYT.relK } = {}) => ms > hitchMs && ms > relK * med;

// statistikk for en liste bildetider i ms (ugyldige og negative hoppes over)
export function frameStats(frames, opt = {}) {
  const fr = (frames || []).filter((x) => Number.isFinite(x) && x > 0);
  const med = median(fr), sum = fr.reduce((a, b) => a + b, 0);
  const hits = fr.filter((x) => isHitch(x, med, opt));
  return { n: fr.length, median: Math.round(med), worst: fr.length ? Math.round(Math.max(...fr)) : 0, hitches: hits.length, over50: fr.filter((x) => x > FLYT.hitchMs).length, fps: sum > 0 ? +(1000 * fr.length / sum).toFixed(1) : 0 };
}

// sjekker resultatene fra live_flyt mot takene. rows: [{ level, scen, programs0, programs1, hitches }]. Returnerer en liste med brudd (tom = ok).
export function checkBudget(rows, budget = FLYT.budget) {
  const bad = [];
  for (const r of rows) {
    if (r.scen !== 'oppstart' && r.programs1 - r.programs0 > budget.newShaders) bad.push(`${r.level} ${r.scen}: ${r.programs1 - r.programs0} nye shadere etter forvarming (tak ${budget.newShaders})`);
    const cap = budget.hitches[r.scen];
    if (cap != null && r.hitches > cap) bad.push(`${r.level} ${r.scen}: ${r.hitches} hakk (tak ${cap})`);
  }
  return bad;
}

// 3. dt-uavhengig utjevning: andel av veien mot målet etter dt sekunder, når `k` er andelen per bilde ved 60 fps.
// k60 = 0.1 per bilde ved 60 fps gir samme bane ved 30 fps (to bilder i ett), og et langt bilde (dt stort) går aldri forbi målet.
export function smoothK(k60, dt) {
  const k = Math.min(1, Math.max(0, +k60 || 0)); if (!(dt > 0)) return 0; if (k >= 1) return 1;
  return 1 - Math.pow(1 - k, Math.min(dt, 0.25) * 60);
}
export const lerpDt = (a, b, k60, dt) => a + (b - a) * smoothK(k60, dt);

// sakte film som glir ut: tempoet går fra slowK tilbake til 1 i løpet av de siste `out` sekundene (ikke et brått byks til full fart).
// left = sekunder igjen av sakte film. Starten er fortsatt brå (kuttet til tett på skjer samtidig, R318).
export const SLOW_OUT = 0.35;
export function slowTempo(left, slowK, out = SLOW_OUT) {
  if (!(left > 0)) return 1; if (!(out > 0) || left >= out) return slowK;
  const x = left / out, e = x * x * (3 - 2 * x);   // smoothstep: 1 → slowK når left går fra 0 til out
  return 1 + (slowK - 1) * e;
}

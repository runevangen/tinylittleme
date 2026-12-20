// R334: hakk i byggeskjermen og PRØV (BETA 2). Ren logikk uten three og DOM, testes i node (test_hitch.mjs).
//  1. Statistikk for målingen i tools/live_hakk_beta2.cjs: JS-tid per bilde, nye shadere/geometrier/teksturer og DOM-endringer.
//  2. Tak for målingen (så hakkene ikke kommer tilbake).
//  3. Hakk-linja i rapporten: hva som skjedde i det lange bildet (fase, JS-tid, nye shadere/geometrier, DOM, hendelser like før).

export const HAKK = {
  on: true,             // utvidet hakk-logg (⚙ → Admin)
  logMs: 50,            // et bilde over dette logges som hakk (før R334: 90 ms, så 50–90 ms-hakkene i byggeskjermen kom aldri med)
  gapS: 2,              // høyst én hakk-linje per gapS sekunder
  js33: 33, js50: 50,
  // tak for live_hakk_beta2 (målt i R334, swiftshader, iPhone 14-oppløsning, JS-tid uavhengig av GPU)
  budget: {   // før R334 (v2.418): byggeskjermen 11,6 DOM-endringer per bilde, LEGG TIL NESTE BIT 11,4, PRØV 19,5 og ett bilde med 108–156 ms JS da bygget ble satt ut i verdenen
    'byggeskjerm i ro': { js50: 0, geo: 0, prog: 0, mutPer: 3 },
    'VIS LØSNING': { js50: 0, prog: 0, mutPer: 3 },
    'LEGG TIL NESTE BIT': { js50: 0, prog: 0, mutPer: 3 },
    PRØV: { js50: 0, prog: 0, mutPer: 4 },
  },
};

const med = (a) => { const s = a.filter(Number.isFinite).slice().sort((p, q) => p - q); if (!s.length) return 0; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pos = (x) => Math.max(0, +x || 0);

// frames: [{ ms, js, prog, geo, tex, mut, obj, calls, ev: [tekst] }]
export function hitchStats(frames, { top = 4 } = {}) {
  const fr = (frames || []).filter((f) => f && Number.isFinite(f.js));
  const js = fr.map((f) => f.js), sum = (k) => fr.reduce((a, f) => a + pos(f[k]), 0), worst = (k) => fr.reduce((a, f) => Math.max(a, pos(f[k])), 0);
  const long = fr.filter((f) => f.js > HAKK.js33 || pos(f.prog) > 0 || pos(f.comp) > 0).sort((a, b) => b.js - a.js).slice(0, top);
  return {
    n: fr.length, jsMed: +med(js).toFixed(1), jsWorst: +Math.max(0, ...js).toFixed(1),
    js33: fr.filter((f) => f.js > HAKK.js33).length, js50: fr.filter((f) => f.js > HAKK.js50).length,
    prog: sum('prog'), geo: sum('geo'), geoWorst: worst('geo'), tex: sum('tex'), mut: sum('mut'), mutWorst: worst('mut'), mutPer: fr.length ? +(sum('mut') / fr.length).toFixed(1) : 0, obj: fr.reduce((a, f) => a + (+f.obj || 0), 0), kb: sum('kb'), kbWorst: worst('kb'), kbMed: Math.round(med(fr.map((f) => pos(f.kb)))), upTex: sum('upTex'), comp: sum('comp'),
    top: long.map((f) => `${Math.round(f.js)} ms JS${f.prog > 0 ? `, ${f.prog} nye shadere` : ''}${f.geo > 0 ? `, ${f.geo} nye geometrier` : ''}${f.mut ? `, ${f.mut} DOM` : ''}${f.kb ? `, ${f.kb} kB opplastet` : ''}${f.comp ? `, ${f.comp} kompileringer` : ''}${f.ev && f.ev.length ? ' · ' + f.ev.slice(-3).join(' | ') : ''}`),
  };
}

// rows: [{ scen, js50, js33, prog, geo, ... }] → liste med brudd (tom = ok)
export function checkHitchBudget(rows, budget = HAKK.budget) {
  const bad = [];
  for (const r of rows) {
    const key = Object.keys(budget).find((k) => r.scen === k || r.scen.startsWith(k + ' '));
    if (!key) continue;
    for (const [k, cap] of Object.entries(budget[key])) if (r[k] != null && r[k] > cap) bad.push(`${r.scen}: ${k} ${r[k]} (tak ${cap})`);
  }
  return bad;
}

// 3. Hakk-linja i rapporten. s = { ms, js, phase, prog, geo, tex, mut, calls, shaders, near: [type], lowRes }
// Eksempel: «130 ms (JS 12 ms, resten tegning/GPU) · byggeskjerm PRØV 3D-film · 2 nye shadere · 40 nye geometrier · 120 DOM · 71 shadere, 53 tegnekall · etter: bygg, vis løsning»
export function hitchLine(s) {
  const ms = Math.round(+s.ms || 0), js = Math.round(+s.js || 0), parts = [];
  const where = js > 0 ? (js >= ms * 0.6 ? 'mest JS' : 'resten tegning/GPU eller annet') : 'JS ukjent';
  parts.push(`${ms} ms (JS ${js} ms, ${where})`);
  if (s.phase) parts.push(s.phase);
  if (pos(s.prog) > 0) parts.push(`${s.prog} nye shadere`);
  if (pos(s.geo) > 0) parts.push(`${s.geo} nye geometrier`);
  if (pos(s.tex) > 0) parts.push(`${s.tex} nye teksturer`);
  if (pos(s.mut) > 0) parts.push(`${s.mut} DOM`);
  parts.push(`${s.shaders ?? '?'} shadere, ${s.calls ?? '?'} tegnekall`);
  if (s.near && s.near.length) parts.push('etter: ' + s.near.join(', '));
  return parts.join(' · ');
}

// fasen i bildet (til hakk-linja): hvor i spillet var vi?
export function hitchPhase({ build = false, sim = false, cine3d = false, trans = false, menu = false, flag = false } = {}) {
  if (flag) return 'rapport (⚑) åpnes';
  if (menu) return 'meny';
  if (!build) return 'spill';
  if (trans) return 'byggeskjerm overgang 3D';
  if (sim) return cine3d ? 'byggeskjerm PRØV 3D-film' : 'byggeskjerm PRØV';
  return 'byggeskjerm';
}

// skal bildet logges som hakk? (ikke oftere enn gapS, og ikke de veldig lange bildene da fanen lå i bakgrunnen)
export const shouldLogHitch = (raw, clock, lastAt, { logMs = HAKK.logMs, gapS = HAKK.gapS, on = HAKK.on } = {}) => raw > (on ? logMs : 90) && raw < 3000 && clock - lastAt > gapS;

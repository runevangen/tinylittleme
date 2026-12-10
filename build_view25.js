// R137: 2,5D-visning i byggeskjermen: fast, lett skråkamera. Ren logikk (ingen DOM, kjøres i node: test_view25.mjs).
// Spilleren tegner og trykker i 2D som før; dataene (u, v) endres aldri. Bare avbildningen til skjermen er en homografi (pitch ned + litt skjev side + mild perspektivforkortning),
// og den er eksakt inverterbar, så hvert rutenettpunkt rundturs-projiseres til samme punkt (alle treff, snapping, lupe og hint bruker toWorld fra build_logic.js).
// Tegnehjelpene (dybde, skygge) står i build_view25_view.js.
// R244: tre nivåer (⚙ → Spill → `buildtilt`): svak = R137 (18°), middels (standard) og kraftig. pitch ned, sidehelling (tan), kameraavstand i px, k = forstørring av dybden (staver, plate, kuler).
export const TILT_LEVELS = {
  svak: { pitch: 18 * Math.PI / 180, shear: 0.07, dist: 1500, k: 1 },
  middels: { pitch: 28 * Math.PI / 180, shear: 0.11, dist: 1150, k: 1.4 },
  kraftig: { pitch: 33 * Math.PI / 180, shear: 0.15, dist: 900, k: 1.8 },
};
export const TILT_OPTIONS = [['svak', 'Svak'], ['middels', 'Middels'], ['kraftig', 'Kraftig']];
export const normTilt = (v) => (TILT_LEVELS[v] ? v : 'middels');
export const TILT = { ...TILT_LEVELS.middels };   // muteres av setTiltLevel (samme objekt, så alle importer ser det)
let level = 'middels';
export const setTiltLevel = (v) => { level = normTilt(v); Object.assign(TILT, TILT_LEVELS[level]); return level; };
export const tiltLevel = () => level;
let on = false;
export const setTilt25 = (v) => { on = !!v; };
export const tilt25 = () => on;

// (p, q) = px fra sentrum (q oppover) i flat visning -> px fra sentrum (y oppover) i skråvisning
export function proj25(p, q, t = TILT) {
  const c = Math.cos(t.pitch), s = Math.sin(t.pitch), wd = 1 + (q * s) / t.dist;
  return { x: (p + t.shear * q * c) / wd, y: (q * c) / wd };
}
// eksakt invers
export function unproj25(x, y, t = TILT) {
  const c = Math.cos(t.pitch), s = Math.sin(t.pitch), q = y / (c - (y * s) / t.dist), wd = 1 + (q * s) / t.dist, p = x * wd - t.shear * y * wd;
  return { p, q };
}
// avstanden et punkt flyttes på skjermen når det ligger «bak» planet med dybden z (px): opp og litt til siden (siden av stavene vises)
export const depthVec = (z) => ({ x: z * TILT.shear * 1.6, y: -z * (0.35 + Math.sin(TILT.pitch)) });   // skjerm-y nedover
// dybden (px) for en stav med gitt synlig tykkelse (px): tynne staver får minst litt, tykke begrenses
export const rodDepth = (w) => Math.max(5, Math.min(13, w * 0.9)) * TILT.k;
export const SLAB_DEPTH = 11;                                   // veidekket er en synlig tykk plate
export const shadeHex = (hex, k) => {                            // k < 1 mørkere, k > 1 lysere (bare #rrggbb)
  const m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
  const n = parseInt(m[1], 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return '#' + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
};
// statisk tegnebudsjett per stav (strøk): skygge 1 + dybde 3 (+ 1 for kabel/lister) mot 3 i dag; brukes i test og dokumentasjon
export const EXTRA_STROKES_PER_ROD = 4;

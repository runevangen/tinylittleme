// R376 (fra Rune): PRØVEBENK. Styring og kamera justeres på skjermen mens du går, i to oppsett (A og B) som byttes med ett trykk.
// Ren logikk: hvilke valg som er med, hvordan en verdi trappes, og hvordan A og B lagres. Selve valgene ligger i SETTINGS (main.js).
import { CALM } from './calmcam_logic.js';
export const BENCH = {
  key: 'tlm.bench', onKey: 'tlm.benchon',
  rows: [   // [id i SETTINGS, kort navn, engelsk, steg (ellers innstillingens eget)]
    ['steermode', 'Styring', 'Controls'], ['oneturn', 'Svingfart (Én tommel)', 'Turn speed (One thumb)', 0.1], ['onefine', 'Finstyring ved kant', 'Fine steps at edges'], ['speedscale', 'Gangfart', 'Walking speed', 0.1], ['stickcurve', 'Stikke: finhet', 'Stick: fineness', 0.1], ['stickdead', 'Stikke: dødsone', 'Stick: dead zone', 0.04],
    ['stickfloat', 'Flytende stikke', 'Floating stick'], ['inertia', 'Treghet', 'Inertia', 0.1], ['camdist', 'Kamera: avstand', 'Camera: distance', 0.5], ['pitchbase', 'Kamera: høyde', 'Camera: height', 0.05], ['lookahead', 'Ser foran deg', 'Looks ahead'],
    ['camsens', 'Dra: fart', 'Drag: speed', 0.1], ['camglide', 'Glir bak (Som før)', 'Glides behind (As before)'], ['autocam', 'Følger alltid (Som før)', 'Always follows (As before)'], ['lookturn', 'Snur seg dit du ser', 'Turns where you look'], ['calmback', 'Snur når du går mot deg (Rolig)', 'Turns when you walk towards you (Calm)'], ['calmside', 'Glir bak når du går til siden (Rolig)', 'Glides behind when you walk sideways (Calm)'], ['gyro', 'Gyro', 'Gyro'], ['onelook', 'Gyro ser bare rundt (Én tommel)', 'Gyro only looks around (One thumb)'],
  ],
};
const r3 = (v) => Math.round(v * 1000) / 1000;
// neste verdi med − (dir −1) eller + (dir 1). Av/på og lister går rundt; tall stopper i endene.
export function benchStep(s, v, dir, st) {
  if (s.type === 'bool') return !v;
  if (s.type === 'select') { const o = s.options.map((x) => x[0]), i = Math.max(0, o.indexOf(v)); return o[(i + dir + o.length) % o.length]; }
  const d = st || s.step; return r3(Math.min(s.max, Math.max(s.min, r3(+v + dir * d))));
}
export function benchText(s, v, lang = 'nb') {
  if (s.type === 'bool') return lang === 'en' ? (v ? 'On' : 'Off') : v ? 'På' : 'Av';
  if (s.type === 'select') return ((s.options.find((x) => x[0] === v) || [0, String(v)])[1]).replace(/\s*\(.*\)$/, '');
  const t = s.pct ? `${Math.round(v * 100)} %` : String(r3(v)); return lang === 'en' ? t : t.replace('.', ',');
}
export const benchSnap = (defs) => Object.fromEntries(defs.map((s) => [s.id, s.get()]));
// R382: B er «Rolig kamera» (calmcam_logic.js) fra v: 3; eldre lagring får det i B én gang. set = [[id, verdi], …] som må settes nå fordi du står i B.
// lagret tilstand → { st, set }. Første gang: A = slik du har det nå, B = det samme med «Rolig kamera».
export function benchLoad(raw, live) {
  const ok = raw && typeof raw === 'object' && raw.A && raw.B && typeof raw.A === 'object' && typeof raw.B === 'object', calm = Object.fromEntries(Object.entries(CALM.set).filter(([k]) => k in live)), up = (B) => ({ ...B, ...calm });
  const diff = (st) => (st.cur === 'B' ? Object.keys(calm).filter((k) => live[k] !== st.B[k]).map((k) => [k, st.B[k]]) : []);
  if (ok) { const old = raw.v !== 3, st = { v: 3, cur: raw.cur === 'B' ? 'B' : 'A', A: { ...raw.A }, B: old ? up(raw.B) : { ...raw.B } }; return { st, set: old ? diff(st) : [] }; }
  const st = { v: 3, cur: (live.steermode || 'std') === 'std' ? 'A' : 'B', A: { ...live, steermode: 'std' }, B: up(live) }; return { st, set: diff(st) };
}
// bytt oppsett: det du har nå lagres i det gamle; svarer hva som må endres [[id, verdi], …]
export function benchSwap(st, to, live) {
  const next = { ...st, [st.cur]: { ...st[st.cur], ...live }, cur: to }, P = next[to];
  return { st: next, set: Object.keys(live).filter((k) => k in P && P[k] !== live[k]).map((k) => [k, P[k]]) };
}
// kort linje til loggen/testrapporten: oppsettet og det som skiller A og B
export function benchLine(st) {
  const d = Object.keys(st.A).filter((k) => st.A[k] !== st.B[k]).map((k) => `${k} ${st.A[k]}/${st.B[k]}`);
  return `oppsett ${st.cur}; A/B: ${d.join(', ') || 'like'}`;
}

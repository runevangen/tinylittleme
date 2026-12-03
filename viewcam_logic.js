// R213: utsiktskamera. Ren logikk (ingen DOM/three; testes i node, test_viewcam.mjs).
// Står figuren stille på en flate høyere enn VC_MIN_H over gulvet, trekker kameraet rolig ut og opp så rommet under blir synlig.
// Bare kameraparametre (avstand, litt høyere vinkel, litt større synsfelt): ingen ekstra tegnekall, aldri endring av kameraets retning (yaw), så styringen er lik.
export const VC_VALUES = ['off', 'light', 'full'];
export const VC_STEPS = [['off', 'Av'], ['light', 'Lett'], ['full', 'Full']];
export const VC_DEFAULT = 'light';
export const VC_MIN_H = 2;          // høyde over gulvet (enheter) der utsikten kan slå inn
export const VC_STILL_S = 0.9;      // sekunder stille før kameraet begynner å trekke ut
export const VC_STILL_V = 0.3;      // under denne farten (enheter/s) regnes figuren som stille
export const VC_RISE_S = 1.6;       // tidskonstant ut (rolig)
export const VC_BACK_S = 0.35;      // tidskonstant tilbake (kjapp, men glatt)
export const VC_MAX = { light: { dist: 0.18, pitch: 0.06, fov: 4 }, full: { dist: 0.32, pitch: 0.12, fov: 8 } };   // faste grenser: dist = andel ekstra avstand, pitch i rad, fov i grader

export const normLevel = (v) => (VC_VALUES.includes(v) ? v : VC_DEFAULT);
export const logLine = (what) => `utsikt: ${what}`;
export const newState = () => ({ k: 0, still: 0, on: false });

// Én ramme. in: { level, height (over gulvet), speed (vannrett), onGround, input (stikka/tast i bruk), play (spiller, ikke meny/plan/1. person) }
// Returnerer hendelse for loggen ('inn' / 'ut') eller null.
export function stepView(st, inp, dt) {
  const lvl = normLevel(inp.level);
  const can = lvl !== 'off' && inp.play && inp.onGround && !inp.input && inp.height > VC_MIN_H && inp.speed < VC_STILL_V;
  st.still = can ? st.still + dt : 0;
  const want = can && st.still >= VC_STILL_S;
  const tau = want ? VC_RISE_S : VC_BACK_S;
  st.k += ((want ? 1 : 0) - st.k) * (1 - Math.exp(-dt / tau));
  if (st.k < 0.001 && !want) st.k = 0;
  let ev = null;
  if (want && !st.on) { st.on = true; ev = 'inn'; }
  else if (!want && st.on && st.k < 0.5) { st.on = false; ev = 'ut'; }
  return ev;
}
// Tillegg til kameraet ved gjeldende nivå: { dist (faktor ≥ 1), pitch (rad), fov (grader) }. fov 0 når spilleren har valgt synsfelt selv.
export function viewExtra(st, level, { fovManual = false } = {}) {
  const m = VC_MAX[normLevel(level)] || { dist: 0, pitch: 0, fov: 0 };
  return { dist: 1 + m.dist * st.k, pitch: m.pitch * st.k, fov: fovManual ? 0 : m.fov * st.k };
}

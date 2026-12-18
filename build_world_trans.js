// R305: «Bygg i verden» (R303): overgang inn og ut. Kameraet flyr mykt fra spillkameraet til sidevisningen ved kløften (worldCam)
// når du trykker BYGG, og tilbake når du går ut. Byggeskjermens knapper og rutenett toner inn først når kameraet er framme,
// og ut før det flyr tilbake. Ren logikk (testes i test_world_trans.mjs); build.js styrer fasene, main.js setter kameraet.

export const WTRANS = { dur: 0.7, fade: 0.18, slack: 1.5, minDur: 0.05, maxDur: 3 };

// myk start og myk slutt (kubisk ease-in-out): 0 → 0, 1 → 1, stiger hele veien, symmetrisk om midten
export function easeIO(t) {
  const x = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export const clampDur = (d) => (Number.isFinite(+d) && +d > 0 ? Math.max(WTRANS.minDur, Math.min(WTRANS.maxDur, +d)) : WTRANS.dur);

// En overgang: dir 'in' (spill → bygg) eller 'out' (bygg → spill), startet ved t0 (sekunder, veggklokke).
// Ut: knappene toner ut i `fade` sekunder før kameraet begynner å fly. Inn: kameraet flyr først, knappene toner inn etterpå (CSS).
export function transBegin(dir, t0, dur = WTRANS.dur, fade = WTRANS.fade) {
  return { dir: dir === 'out' ? 'out' : 'in', t0: Number.isFinite(t0) ? t0 : 0, dur: clampDur(dur), delay: dir === 'out' ? Math.max(0, +fade || 0) : 0 };
}

// Hvor langt overgangen har kommet ved t: raw (0..1, kameraets tid), cam (0 = spillkameraet, 1 = byggekameraet, eased), done.
// Den kan ikke henge: ugyldig tid, tid som går baklengs eller en overgang som har vart mye lenger enn den skal, hopper rett til slutten.
export function transAt(tr, t) {
  if (!tr) return { raw: 1, cam: 1, done: true, why: 'ingen' };
  const end = tr.dir === 'out' ? 0 : 1;
  if (!Number.isFinite(t) || !Number.isFinite(tr.t0)) return { raw: 1, cam: end, done: true, why: 'ugyldig tid' };
  const el = t - tr.t0;
  if (el < -0.05) return { raw: 1, cam: end, done: true, why: 'tid baklengs' };
  if (el > (tr.delay + tr.dur) * WTRANS.slack + 1) return { raw: 1, cam: end, done: true, why: 'for lang' };
  const raw = Math.max(0, Math.min(1, (el - tr.delay) / tr.dur));
  const e = easeIO(raw);
  return { raw, cam: tr.dir === 'out' ? 1 - e : e, done: raw >= 1, why: '' };
}

const lerp = (a, b, k) => a + (b - a) * k;
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ok3 = (p) => Array.isArray(p) && p.length >= 3 && p.every((x) => Number.isFinite(x));

// Spillkameraets blikkpunkt: et punkt rett fram (fwd) så langt unna som byggekameraets blikkpunkt, så flyturen ikke svinger rart.
export function gameLook(pos, fwd, target) {
  if (!ok3(pos) || !ok3(fwd)) return null;
  const n = Math.hypot(fwd[0], fwd[1], fwd[2]); if (!(n > 1e-9)) return null;
  const L = ok3(target) ? Math.max(1, Math.hypot(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2])) : 5;
  return [pos[0] + (fwd[0] / n) * L, pos[1] + (fwd[1] / n) * L, pos[2] + (fwd[2] / n) * L];
}

// Kameraet mellom a (spill: { pos, look, fov, fog? }) og b (bygg: samme form) ved k (0..1). k = 0 og k = 1 treffer eksakt.
// Synsvinkelen følger avstanden: høyden som vises ved blikkpunktet (2·avstand·tan(fov/2)) glir jevnt fra spillbildet til byggebildet,
// så bildet ikke viser tomrommet utenfor rommet midt i flyturen (byggekameraet står langt unna med liten synsvinkel). Ugyldige data gir b.
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const viewH = (c) => 2 * dist(c.pos, c.look) * Math.tan(((c.fov || 50) * Math.PI) / 360);
export function blendCam(a, b, k) {
  if (!b || !ok3(b.pos) || !ok3(b.look)) return null;
  if (!a || !ok3(a.pos) || !ok3(a.look) || !Number.isFinite(k)) return { pos: [...b.pos], look: [...b.look], fov: b.fov, fog: b.fog || null };
  const x = Math.max(0, Math.min(1, k));
  if (x <= 0) return { pos: [...a.pos], look: [...a.look], fov: a.fov, fog: a.fog || null };
  if (x >= 1) return { pos: [...b.pos], look: [...b.look], fov: b.fov, fog: b.fog || null };
  const pos = lerp3(a.pos, b.pos, x), look = lerp3(a.look, b.look, x), d = Math.max(1e-6, dist(pos, look));
  const h = lerp(viewH(a), viewH(b), x);
  let fov = (2 * Math.atan(h / (2 * d)) * 180) / Math.PI;
  if (!Number.isFinite(fov)) fov = lerp(a.fov || 50, b.fov || 50, x);
  fov = Math.max(1, Math.min(120, fov));
  const fog = a.fog && b.fog ? { near: lerp(a.fog.near, b.fog.near, x), far: lerp(a.fog.far, b.fog.far, x) } : (b.fog || a.fog || null);
  return { pos, look, fov, fog };
}

// Kan byggeskjermen trykkes nå? Nei mens kameraet flyr (inn eller ut).
export const transBusy = (tr) => !!tr;

// en kort loggtekst
export const transLog = (tr, why = '') => `R305 overgang ${tr?.dir === 'out' ? 'ut' : 'inn'}: ${(tr?.dur ?? 0).toFixed(2)} s${why ? ' (' + why + ')' : ''}`;

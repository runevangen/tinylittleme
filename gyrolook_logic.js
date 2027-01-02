// R377 (fra Rune): Én tommel med gyro: telefonen ser seg bare rundt, stikka bestemmer hvor tiny går. Vri til siden = se til siden; rett opp igjen = blikket er tilbake bak tiny.
// Følger telefonens vinkel fra «vanlig stilling» (ikke farten, som finsiktet i gyro_logic.js), så blikket alltid kommer helt tilbake. Ren logikk (test_gyrolook.mjs). Vinkler i radianer.
const D = Math.PI / 180;
export const LOOKG = {
  key: 'tlm.onelook',
  dead: 2.5 * D,               // så mye kan hånden svaie uten at blikket flytter seg
  maxYaw: 110 * D, maxPitch: 35 * D, pitch: 0.6,   // lengst til siden / opp og ned; opp og ned er roligere
  near: 10 * D, learn: 8,      // innenfor 10° læres vanlig stilling rolig på nytt (s)
  held: 7, turned: 1.5,        // holdes telefonen vridd så lenge (s), har du snudd deg: blikket glir tilbake
  start: 0.5, startTau: 0.13, still: 0.35,   // R472 (fra Rune): begynner tiny å gå etter å ha stått så lenge (still, s), glir blikket tilbake på start s, og stillingen telefonen har da er den nye midten
  tau: 0.06, back: 0.3,        // s: glatting, og hvor rolig blikket slippes når gyroen hviler
};
// R385 (fra Rune): titting i Rolig kamera: hånden kan svaie mer uten at bildet rører seg, og blikket er litt mykere
export const LOOKC = { dead: 5 * D, maxYaw: 80 * D, maxPitch: 40 * D, pitch: 0.8, tau: 0.1, near: 8 * D };
const soft = (a, dead) => Math.sign(a) * Math.max(0, Math.abs(a) - dead), clamp = (v, m) => Math.max(-m, Math.min(m, v));
// R381 (fra tester): lykta lyser dit du ser. Vinkelen fra dit kroppen vender (face) til dit strålen skal: blikket (view) når gyroen ser til siden, ellers hodet (head). Følger mykt etter.
export const BEAM = { full: 0.3, tau: 0.12 };
const wrapA = (a) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export function createBeam() {
  let dir = null;
  return { step(dt, { face, view, look = 0, head = 0 }) {
    const k = Math.min(1, Math.abs(look) / BEAM.full), h = head || 0, want = face + h + wrapA(view - face - h) * k;
    if (dir === null) dir = want; else dir += wrapA(want - dir) * (1 - Math.exp(-Math.max(0, dt) / BEAM.tau)); dir = wrapA(dir); return dir;
  } };
}
export function createGyroLook() {
  let py = 0, pp = 0, t = 0, y = 0, p = 0, ease = 0, idle = 0;
  return {
    get yaw() { return y; }, get pitch() { return p; },
    zero() { py = pp = t = y = p = ease = 0; },                 // blikket er flyttet av noe annet (film, sentrering): start på nytt herfra
    // R472: push = stikka er i bruk. Svarer true når tiny nettopp begynte å gå og blikket var vridd
    walk(dt, push) {
      if (!push) { idle += dt; return false; } const first = idle >= LOOKG.still; idle = 0; if (!first) return false;
      const was = Math.hypot(y, p) > 0.02; py = pp = t = 0; ease = LOOKG.start; return was;
    },
    // dy, dp = vridning siden sist; svarer hvor mye blikket skal flyttes nå { dy, dp }
    step(dt, { on, dy = 0, dp = 0, gain = 2.5, cfg }) {
      const L = cfg ? { ...LOOKG, ...cfg } : LOOKG;
      if (on) {
        py += dy; pp += dp; const h = Math.hypot(py, pp), far = h > L.near, home = t > L.held && h > L.dead / 2; t = far || home ? t + dt : 0;   // home: på vei tilbake etter at du har snudd deg
        const k = home ? 1 - Math.exp(-dt / L.turned) : far ? 0 : 1 - Math.exp(-dt / L.learn); py -= py * k; pp -= pp * k;
      } else py = pp = t = 0;
      const k = 1 - Math.exp(-dt / (ease > 0 ? Math.max(L.tau, LOOKG.startTau) : on ? L.tau : L.back)), y0 = y, p0 = p;
      ease = Math.max(0, ease - dt);
      y += (clamp(soft(py, L.dead) * gain, L.maxYaw) - y) * k; p += (clamp(soft(pp, L.dead) * gain * L.pitch, L.maxPitch) - p) * k;
      if (!py && Math.abs(y) < 1e-4) y = 0; if (!pp && Math.abs(p) < 1e-4) p = 0;
      return { dy: y - y0, dp: p - p0 };
    },
  };
}

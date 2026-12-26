// R377 (fra Rune): Én tommel med gyro: telefonen ser seg bare rundt, stikka bestemmer hvor tiny går. Vri til siden = se til siden; rett opp igjen = blikket er tilbake bak tiny.
// Følger telefonens vinkel fra «vanlig stilling» (ikke farten, som finsiktet i gyro_logic.js), så blikket alltid kommer helt tilbake. Ren logikk (test_gyrolook.mjs). Vinkler i radianer.
const D = Math.PI / 180;
export const LOOKG = {
  key: 'tlm.onelook',
  dead: 2.5 * D,               // så mye kan hånden svaie uten at blikket flytter seg
  maxYaw: 110 * D, maxPitch: 35 * D, pitch: 0.6,   // lengst til siden / opp og ned; opp og ned er roligere
  near: 10 * D, learn: 8,      // innenfor 10° læres vanlig stilling rolig på nytt (s)
  held: 7, turned: 1.5,        // holdes telefonen vridd så lenge (s), har du snudd deg: blikket glir tilbake
  tau: 0.06, back: 0.3,        // s: glatting, og hvor rolig blikket slippes når gyroen hviler
};
const soft = (a) => Math.sign(a) * Math.max(0, Math.abs(a) - LOOKG.dead), clamp = (v, m) => Math.max(-m, Math.min(m, v));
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
  let py = 0, pp = 0, t = 0, y = 0, p = 0;
  return {
    get yaw() { return y; }, get pitch() { return p; },
    zero() { py = pp = t = y = p = 0; },                 // blikket er flyttet av noe annet (film, sentrering): start på nytt herfra
    // dy, dp = vridning siden sist; svarer hvor mye blikket skal flyttes nå { dy, dp }
    step(dt, { on, dy = 0, dp = 0, gain = 2.5 }) {
      if (on) {
        py += dy; pp += dp; const h = Math.hypot(py, pp), far = h > LOOKG.near, home = t > LOOKG.held && h > LOOKG.dead / 2; t = far || home ? t + dt : 0;   // home: på vei tilbake etter at du har snudd deg
        const k = home ? 1 - Math.exp(-dt / LOOKG.turned) : far ? 0 : 1 - Math.exp(-dt / LOOKG.learn); py -= py * k; pp -= pp * k;
      } else py = pp = t = 0;
      const k = 1 - Math.exp(-dt / (on ? LOOKG.tau : LOOKG.back)), y0 = y, p0 = p;
      y += (clamp(soft(py) * gain, LOOKG.maxYaw) - y) * k; p += (clamp(soft(pp) * gain * LOOKG.pitch, LOOKG.maxPitch) - p) * k;
      if (!py && Math.abs(y) < 1e-4) y = 0; if (!pp && Math.abs(p) < 1e-4) p = 0;
      return { dy: y - y0, dp: p - p0 };
    },
  };
}

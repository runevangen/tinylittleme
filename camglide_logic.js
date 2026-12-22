// R359 (fra Rune): styrer du tiny mer enn ca. 60 grader til siden for blikket, glir kameraet rolig etter og legger seg bak ham (som kroppen følger blikket i R358).
// Stikka regnes fra kameraet. Uten hjelp ville tiny gått i ring når kameraet svinger; derfor holder vi retningen hans fast (off) til du flytter eller slipper stikka.
export const GLIDE = {
  key: 'tlm.camglide',
  side: 1.05, back: 2.55,   // fra ca. 60° til ca. 145°: går du rett mot kameraet, blir det stående
  wait: 0.4,                // så lenge må du gå til siden først
  done: 0.1,                // ferdig når kameraet er så nær (ca. 6°)
  k: 2.4, vMax: 1.7, acc: 4,   // myk start (rad/s²), rolig fart (rad/s), nedbremsing mot slutten
  hands: 1,                 // sekunder etter at du selv dreide blikket: du bestemmer
  stick: 0.6,               // flytter du stikka så mye (ca. 35°), regnes den fra kameraet igjen
  ease: 7,
};
const wrap = (a) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
export function createCamGlide() {
  let off = 0, t = 0, v = 0, on = false, ref = null;
  const reset = () => { off = t = v = 0; on = false; ref = null; };
  return {
    reset, get off() { return off; }, get gliding() { return on; },
    // stikkas retning når kameraet har glidd: (ix, iz) → samme vei i rommet som før
    stick(ix, iz) { if (!off) return [ix, iz]; const c = Math.cos(off), s = Math.sin(off); return [ix * c - iz * s, ix * s + iz * c]; },
    // svarer hvor mye kameraet skal dreie nå (rad)
    step(dt, { enabled, walking, ground, moving, ix, iz, sinceUser }) {
      if (!enabled || !ground || Math.hypot(ix, iz) < 0.15) { reset(); return 0; }   // slipper du stikka, begynner alt på nytt
      const a = Math.atan2(ix, iz);
      if (ref != null && Math.abs(wrap(a - ref)) > GLIDE.stick) { on = false; v = 0; ref = null; }
      if (ref == null && off) { off *= Math.exp(-GLIDE.ease * dt); if (Math.abs(off) < 0.01) off = 0; }
      const d = wrap(off - a), ad = Math.abs(d);                                     // så langt til siden for kameraet går tiny
      if (sinceUser < GLIDE.hands) { on = false; t = v = 0; return 0; }
      if (!on) { t = walking && moving && ad > GLIDE.side && ad < GLIDE.back ? t + dt : 0; if (t < GLIDE.wait) return 0; on = true; t = 0; ref = a; }
      if (ad < GLIDE.done || !moving) { on = false; v = 0; return 0; }
      v = Math.min(v + GLIDE.acc * dt, GLIDE.vMax, ad * GLIDE.k); const dy = Math.sign(d) * Math.min(ad, v * dt); off = wrap(off - dy); return dy;
    },
  };
}

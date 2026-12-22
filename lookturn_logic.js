// R358 (fra Rune): når du ser til siden mens tiny står stille, snur hodet seg dit med en gang, og kroppen følger rolig etter når du ser langt nok til siden.
// Bare blikk du dreier selv teller (tommel, gyro, mus), så tiny snur seg ikke av kamerasveip. Når tiny går, bestemmer stikka retningen som før.
export const LOOK = {
  key: 'tlm.lookturn', def: 'kropp', steps: [['av', 'Av'], ['hode', 'Bare hodet'], ['kropp', 'Hodet, så kroppen']],
  headFrom: 0.14,      // så mye må du dreie før hodet følger (ca. 8°), så små skjelvinger ikke merkes
  bodyFrom: 0.5,       // så mye må du dreie før kroppen kan følge (ca. 30°)
  side: 1.05,          // ca. 60°: ser du lenger til siden enn dette, snur kroppen seg
  wait: 0.25,          // ... etter så mange sekunder
  done: 0.12,          // kroppen stopper når den er så nær (ca. 7°)
  head: 0.95,          // hodet vris høyst så mye (ca. 54°)
  k: 3.5, vMin: 0.35, vMax: 2.8,   // myk fart (rad/s): raskest langt unna, rolig mot slutten
};
export const lookNorm = (v) => (LOOK.steps.some((s) => s[0] === v) ? v : LOOK.def);
const wrap = (a) => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
export function createLookTurn() {
  let sum = 0, over = 0, turning = false;
  const reset = () => { sum = over = 0; turning = false; };
  return {
    get turning() { return turning; }, reset,
    user(d) { if (Number.isFinite(d)) sum = Math.max(-3, Math.min(3, sum + d)); },   // du dreide blikket så mye (rad)
    // face = dit kroppen peker, look = dit kameraet ser. Svarer: head = hvor mye hodet skal vris (null = som før), face = ny kroppsretning (null = uendret)
    step(dt, { level, still, body = true, face, look }) {
      if (level === 'av' || !still) { reset(); return { head: null, face: null }; }
      const d = wrap(look - face), a = Math.abs(d), mayBody = level === 'kropp' && body && (turning || Math.abs(sum) >= LOOK.bodyFrom);
      over = a > LOOK.side && mayBody ? over + dt : 0;
      if (!mayBody || a < LOOK.done) turning = false; else if (over > LOOK.wait) turning = true;
      let nf = null; if (turning) nf = wrap(face + Math.sign(d) * Math.min(a, Math.min(LOOK.vMax, Math.max(LOOK.vMin, a * LOOK.k)) * dt));
      const follow = Math.abs(sum) >= LOOK.headFrom && (a <= LOOK.side || Math.abs(sum) >= LOOK.bodyFrom);   // sto tiny med ansiktet mot deg, vrir ikke hodet seg av en liten bevegelse
      return { head: follow ? Math.max(-LOOK.head, Math.min(LOOK.head, d)) : null, face: nf };
    },
  };
}

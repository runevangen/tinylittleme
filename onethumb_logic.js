// R376 (fra Rune): «Én tommel». Stikka styrer tiny og kameraet sammen, som en bil: fram = gå, til siden = sving (tiny og kameraet dreier samtidig),
// rett ned = snu helt om. Kameraet er alltid bak tiny, så høyre tommel trengs bare til knappene. Ren logikk (ingen THREE, ingen DOM; test_onethumb.mjs).
// Vinkler er regnet fra blikkets retning, positive mot høyre. Dreier kameraet til høyre, blir cam.yaw mindre.
export const ONE = {
  key: 'tlm.steermode', turnKey: 'tlm.oneturn', steps: [['std', 'Som før (to tomler)'], ['one', 'Én tommel (stikka svinger kameraet også)']], def: 'std',
  cone: 0.16,               // ca. 9° til hver side regnes som rett fram: ingen ufrivillig sving på smale planker
  full: 1.4,                // ca. 80°: full sving
  back: 2.45,               // over ca. 140° (rett ned): snu helt om
  backT: 0.1,               // så lenge må stikka være der (et raskt drag forbi bunnen teller ikke)
  rate: 2.3, curve: 1.35,   // rad/s ved full sving; mykere nær midten
  uRate: 4.6,               // rad/s når tiny snur helt om (ca. 0,8 s)
  acc: 14,                  // rad/s²: svingen kommer mykt og slipper mykt
  veer: 0.42, veerMax: 0.62, // tiny går litt inn i svingen, så du ser hvor tiny er på vei
  slow: 0.35,               // så mye saktere i skarp sving (trangere sving)
  air: 0.35,                // i lufta svinger kameraet bare litt
  keep: 0.9,                // etter helomvending: så langt (ca. 50°) kan stikka flyttes før den regnes fra blikket igjen
  pitchWait: 1.5, pitchK: 0.8, // vinkelen opp/ned går rolig tilbake etter at du selv har sett opp eller ned
};
export const oneNorm = (v) => (v === 'one' ? 'one' : 'std');
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createOneThumb() {
  let v = 0, ref = null, off = 0, bt = 0, out = null;
  const reset = () => { v = off = bt = 0; ref = out = null; };
  return {
    reset, get turning() { return ref !== null && off !== 0; }, get rate() { return v; },
    // stikka slik figuren skal gå (fra blikket); uendret når «Én tommel» ikke gjelder
    stick(ix, iz) { return out ? [out[0], out[1]] : [ix, iz]; },
    // svarer hvor mye cam.yaw skal endres nå (rad). state: figurens tilstand; gain: svinghastighet fra innstillingen
    step(dt, { enabled, state, ix, iz, gain = 1 }) {
      const m = Math.min(1, Math.hypot(ix, iz)), walk = state === 'ground' || state === 'air';
      if (!enabled || !walk) { reset(); return 0; }                       // klatring, tau og kant: stikka virker som før
      if (m < 0.05) { ref = out = null; off = bt = 0; v -= clamp(v, -ONE.acc * 1.6 * dt, ONE.acc * 1.6 * dt); return v * dt; }
      const raw = Math.atan2(ix, iz);
      if (ref !== null && Math.abs(wrap(raw - ref)) > ONE.keep) { ref = null; off = 0; }
      if (ref === null) {
        bt = Math.abs(raw) > ONE.back ? bt + dt : 0;
        if (bt > ONE.backT && state === 'ground') { ref = raw; off = raw; bt = 0; }   // helomvending: tiny går mot kameraet mens det svinger bak
      }
      if (ref !== null && off !== 0) {
        const s = Math.sign(off), want = -s * Math.min(ONE.uRate * Math.max(0.6, gain), Math.abs(off) * 6 + 0.3);
        v += clamp(want - v, -ONE.acc * 1.6 * dt, ONE.acc * 1.6 * dt);
        const dy = v * dt; off += dy; if (Math.sign(off) !== s || Math.abs(off) < 0.02) off = 0;
        out = [Math.sin(off) * m, Math.cos(off) * m]; return dy;
      }
      const a = ref !== null ? wrap(raw - ref) : raw, aa = Math.abs(a), s = clamp((aa - ONE.cone) / (ONE.full - ONE.cone), 0, 1), k = Math.pow(s, ONE.curve);
      const want = -Math.sign(a) * k * ONE.rate * gain * (0.45 + 0.55 * m) * (state === 'air' ? ONE.air : 1);
      v += clamp(want - v, -ONE.acc * dt, ONE.acc * dt);
      const h = clamp(a * ONE.veer, -ONE.veerMax, ONE.veerMax), q = m * (1 - ONE.slow * k);
      out = [Math.sin(h) * q, Math.cos(h) * q]; return v * dt;
    },
  };
}

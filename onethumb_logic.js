// R376 (fra Rune): «Én tommel». Stikka styrer tiny og kameraet sammen, som en bil: fram = gå, til siden = sving (tiny og kameraet dreier samtidig),
// rett ned = snu helt om. Kameraet er alltid bak tiny, så høyre tommel trengs bare til knappene. Ren logikk (ingen THREE, ingen DOM; test_onethumb.mjs).
// Vinkler er regnet fra blikkets retning, positive mot høyre. Dreier kameraet til høyre, blir cam.yaw mindre.
export const ONE = {
  key: 'tlm.steermode', turnKey: 'tlm.oneturn', steps: [['std', 'Som før (to tomler)'], ['one', 'Én tommel (stikka svinger kameraet også)'], ['calm', 'Rolig kamera (fast side, dreier aldri av seg selv)']], def: 'std',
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
  // R378 finstyring på små flater og nær kanter: tiny går rett dit stikka peker, uten bue; kameraet står, og glir bak først når stikka er sluppet
  fineKey: 'tlm.onefine', fineSlow: 0.6, fineFwd: 0.52,   // sidelengs og bakover i rolig fart; innenfor ca. 30° fra rett fram full fart (tilløp til hopp)
  blend: 0.18,              // s: overgangen til finstyring
  glideWait: 0.45, glideMin: 0.14, glideMax: 2.2, glideRate: 1.9, glideK: 3.2,   // går tiny bakover (over ca. 125°), blir kameraet stående: du rygget bare unna kanten
  pitchWait: 1.5, pitchK: 0.8, // vinkelen opp/ned går rolig tilbake etter at du selv har sett opp eller ned
};
export const oneNorm = (v) => (v === 'one' || v === 'calm' ? v : 'std');
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// R378: hvor mye plass har tiny? Ser i åtte retninger etter kanter (fall på mer enn 0,6). near = nærmeste kant, width = smaleste bredde (enheter). Vegger og ting i veien er ikke kanter.
export const ROOM = { step: 0.35, n: 7, drop: 0.6, up: 1, nearIn: 1.05, nearOut: 1.5, widthIn: 3.2, widthOut: 3.9, every: 0.12 };
export function roomAround(boxes, x, y, z) {
  const R = ROOM.step * ROOM.n, near = [];
  for (const b of boxes) if (!b.carried && b.max[1] >= y - ROOM.drop && b.min[1] < y + ROOM.up && b.min[0] < x + R && b.max[0] > x - R && b.min[2] < z + R && b.max[2] > z - R) near.push(b);
  const d = []; for (let i = 0; i < 8; i++) { const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4); let k = 1; for (; k <= ROOM.n; k++) { const u = x + c * ROOM.step * k, w = z + s * ROOM.step * k; if (!near.some((b) => u >= b.min[0] && u <= b.max[0] && w >= b.min[2] && w <= b.max[2])) break; } d.push(k * ROOM.step); }
  let width = 99; for (let i = 0; i < 4; i++) width = Math.min(width, d[i] + d[i + 4]); return { near: Math.min(...d), width };
}
export const roomSmall = (r, was) => (was ? r.near < ROOM.nearOut || r.width < ROOM.widthOut : r.near <= ROOM.nearIn || r.width <= ROOM.widthIn);

export function createOneThumb() {
  let v = 0, ref = null, off = 0, bt = 0, out = null, fk = 0, hold = 0;
  const reset = () => { v = off = bt = fk = hold = 0; ref = out = null; };
  return {
    reset, get turning() { return ref !== null && off !== 0; }, get rate() { return v; },
    // stikka slik figuren skal gå (fra blikket); uendret når «Én tommel» ikke gjelder
    stick(ix, iz) { return out ? [out[0], out[1]] : [ix, iz]; },
    // svarer hvor mye cam.yaw skal endres nå (rad). state: figurens tilstand; gain: svinghastighet fra innstillingen
    // fine: finstyring (R378); face: hvor tiny vender fra blikket (rad, + = høyre); free: kameraet kan flyttes av seg selv nå (du ser deg ikke rundt)
    step(dt, { enabled, state, ix, iz, gain = 1, fine = false, face = 0, free = true }) {
      const m = Math.min(1, Math.hypot(ix, iz)), walk = state === 'ground' || state === 'air';
      if (!enabled || !walk) { reset(); return 0; }                       // klatring, tau og kant: stikka virker som før
      if (m < 0.05 && fine) {                                             // sluppet på en liten flate: vent litt, og gli rolig bak
        ref = out = null; off = bt = 0; fk = 1; hold += dt; const h = Math.abs(face), go = free && state === 'ground' && hold > ONE.glideWait && h < ONE.glideMax && (v !== 0 ? h > 0.02 : h > ONE.glideMin);
        const want = go ? -Math.sign(face) * Math.min(ONE.glideRate, h * ONE.glideK) : 0; v += clamp(want - v, -ONE.acc * dt, ONE.acc * dt); return Math.sign(want || v) * Math.min(Math.abs(v * dt), go ? h : 9);
      }
      hold = 0;
      if (m < 0.05) { ref = out = null; off = bt = fk = 0; v -= clamp(v, -ONE.acc * 1.6 * dt, ONE.acc * 1.6 * dt); return v * dt; }
      const raw = Math.atan2(ix, iz);
      if (ref !== null && Math.abs(wrap(raw - ref)) > ONE.keep) { ref = null; off = 0; }
      if (fine) {                                                         // rett dit stikka peker; kameraet står
        const h = ref !== null ? wrap(raw - ref + off) : raw, q = m * (state === 'ground' && Math.abs(h) > ONE.fineFwd ? ONE.fineSlow : 1); bt = 0; v -= clamp(v, -ONE.acc * 1.6 * dt, ONE.acc * 1.6 * dt); fk = Math.min(1, fk + dt / ONE.blend);
        const p = out && fk < 1 ? Math.atan2(out[0], out[1]) : h, g = p + wrap(h - p) * fk; out = [Math.sin(g) * q, Math.cos(g) * q]; return v * dt;
      }
      if (fk > 0) { fk = 0; const h = out ? Math.atan2(out[0], out[1]) : raw; if (Math.abs(h) > ONE.cone) { ref = raw; off = h; } }   // ut på et stort gulv: tiny holder kursen mens kameraet svinger bak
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

// R382 (fra Rune): «Rolig kamera». Kameraet ser rommet litt ovenfra fra én av fire faste sider og glir mykt etter tiny. Det dreier aldri av seg selv.
// Et sveip dreier rommet en kvart omgang og stopper der. Stikka går dit den peker på skjermen. Ren logikk (ingen THREE, ingen DOM; test_calmcam.mjs).
export const CALM = {
  id: 'calm', Q: Math.PI / 2,
  swipe: 56,               // px sidelengs før rommet dreier
  lean: 0.0032, leanMax: 0.16,   // rommet følger fingeren litt før det slår om, så du kjenner at det henger med
  turnT: 0.16,             // s: hvor mykt kvartsvingen går (ferdig etter ca. 0,8 s)
  dead: 0.45,              // så langt kan tiny flytte seg før kameraet følger (små justeringer gir helt stille bilde)
  followT: 0.2, liftT: 0.32, zoomT: 0.3, air: 1.5,   // i lufta følger høyden først når tiny er mer enn 1,5 unna: vanlige hopp gynger ikke bildet
  snapDist: 12,            // respawn: hopp rett dit
  pitchMin: 0.5, pitchMax: 1.15, distMin: 7.5, tilt: 0.0035,
  axis: 0.18,              // ca. 10° til hver side av rett fram/til siden regnes som helt rett: lett å gå langs planker og kanter
  regrip: 0.6,             // dreier du rommet mens tiny går, holder tiny kursen til stikka flyttes så mye (ca. 35°)
  cut: 1, cutHero: 0.6, cutMin: 0.25,   // står kameraet utenfor rommet, skjæres det åpent så langt innenfor veggen (dør, pynt og lister er borte), men aldri inn på tiny
  wall: 0.02,              // en vegg mellom deg og rommet er nesten usynlig
  set: { steermode: 'calm', camdist: 9, pitchbase: 0.6 },   // oppsett B i PRØVEBENK
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const quarter = (yaw) => wrap(Math.round(yaw / CALM.Q) * CALM.Q);
export const calmPitch = (base, tilt = 0) => clamp(Math.max(CALM.pitchMin, base) + tilt, CALM.pitchMin, CALM.pitchMax);
// kritisk dempet fjær: myk start og myk stopp, aldri forbi målet, lik ved 30 og 60 fps
export function spring(s, to, T, dt) { const w = 1 / T, d = s.x - to, k = (s.v + w * d) * dt, e = Math.exp(-w * dt); s.x = to + (d + k) * e; s.v = (s.v - w * k) * e; return s.x; }
// stikkas retning: nær rett fram/tilbake/til siden = helt rett, og jevnt imellom
export function axisStick(ix, iz) {
  const m = Math.hypot(ix, iz); if (m < 1e-6) return [0, 0];
  const a = Math.atan2(ix, iz), c = Math.round(a / CALM.Q) * CALM.Q, d = a - c, H = CALM.Q / 2, b = c + Math.sign(d) * Math.max(0, Math.abs(d) - CALM.axis) * H / (H - CALM.axis);
  return [Math.sin(b) * m, Math.cos(b) * m];
}
// snittplanet når kameraet står utenfor en vegg: { a: 0 (x) | 2 (z), s: retningen inn i rommet, at } eller null
export function cutPlane(R, c, p) {
  if (!R || !Number.isFinite(R.x0)) return null; let best = null;
  for (const [a, s, w] of [[0, 1, R.x0], [0, -1, R.x1], [2, 1, R.z0], [2, -1, R.z1]]) {
    const at = s * Math.min(s * w + CALM.cut, s * p[a] - CALM.cutHero), out = s * at - s * c[a]; if (out > CALM.cutMin && s * p[a] > s * w - 0.5 && (!best || out > best.out)) best = { a, s, at, out };
  }
  return best;
}
// skrått nærplan (Lengyel): m = projeksjonsmatrisen (16 tall, kolonnevis), C = planet i kameraets rom [nx, ny, nz, d], normalen inn i rommet. Endrer bare dybden, ikke hvor noe står i bildet.
export function obliqueNear(m, C) {
  const q = [(Math.sign(C[0]) + m[8]) / m[0], (Math.sign(C[1]) + m[9]) / m[5], -1, (1 + m[10]) / m[14]], k = 2 / (C[0] * q[0] + C[1] * q[1] + C[2] * q[2] + C[3] * q[3]);
  m[2] = C[0] * k; m[6] = C[1] * k; m[10] = C[2] * k + 1; m[14] = C[3] * k; return m;
}
export function createCalmCam() {
  const yaw = { x: 0, v: 0 }, pit = { x: 0, v: 0 }, dis = { x: 0, v: 0 }, fx = { x: 0, v: 0 }, fy = { x: 0, v: 0 }, fz = { x: 0, v: 0 };
  let on = false, goal = 0, tilt = 0, dx = 0, dy = 0, axis = null, fired = false, gx = 0, gy = 0, gz = 0, hold = null, tot = 0;
  const near = (g) => yaw.x + wrap(g - yaw.x);
  const go = (g) => { if (hold === null) hold = goal; goal += wrap(quarter(g) - goal); };
  return {
    get on() { return on; }, get goal() { return quarter(goal); }, get turning() { return on && Math.abs(yaw.x - goal) > 0.02; }, get turned() { return tot; },
    // start: fra der kameraet er nå (ingen hopp); snap = rett på plass (nytt brett)
    start(c, snap) {
      on = true; hold = null; dx = dy = 0; axis = null; fired = false; goal = quarter(c.yaw); yaw.x = snap ? goal : c.yaw; goal = near(goal); yaw.v = 0;
      pit.x = c.pitch; pit.v = 0; dis.x = c.dist; dis.v = 0; [gx, gy, gz] = c.at; fx.x = gx; fy.x = gy; fz.x = gz; fx.v = fy.v = fz.v = 0;
    },
    stop() { on = false; hold = null; },
    face(y) { go(y); },                        // du ba om det (dobbelttrykk, midtstill): nærmeste faste side
    begin() { dx = dy = 0; axis = null; fired = false; }, end() { dx = dy = 0; axis = null; fired = false; },
    drag(x, y) {                               // én finger: sidelengs = én kvart omgang per sveip, opp/ned = litt høyere eller lavere
      dx += x; dy += y; if (!axis && Math.hypot(dx, dy) > 14) axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (axis === 'y') { tilt = clamp(tilt + y * CALM.tilt, -0.5, 0.6); return 0; }
      if (axis === 'x' && !fired && Math.abs(dx) > CALM.swipe) { fired = true; const s = Math.sign(dx); go(goal - s * CALM.Q); return -s; }
      return 0;
    },
    // svarer { yaw, pitch, dist, x, y, z }: punktet kameraet ser på, og hvordan
    step(dt, { x, y, z, settled, dist, pitch }) {
      if (Math.hypot(x - gx, z - gz) > CALM.snapDist || Math.abs(y - gy) > 14) { gx = x; gy = y; gz = z; fx.x = x; fy.x = y; fz.x = z; fx.v = fy.v = fz.v = 0; }
      const ox = x - gx, oz = z - gz, o = Math.hypot(ox, oz); if (o > CALM.dead) { const k = (o - CALM.dead) / o; gx += ox * k; gz += oz * k; }
      gy = settled ? y : clamp(gy, y - CALM.air, y + CALM.air);
      spring(fx, gx, CALM.followT, dt); spring(fz, gz, CALM.followT, dt); spring(fy, gy, CALM.liftT, dt);
      const lean = axis === 'x' && !fired ? -clamp(dx * CALM.lean, -CALM.leanMax, CALM.leanMax) : 0, y0 = yaw.x; spring(yaw, goal + lean, CALM.turnT, dt); tot += Math.abs(yaw.x - y0);
      const p0 = Math.max(CALM.pitchMin, pitch); tilt = clamp(tilt, CALM.pitchMin - p0, CALM.pitchMax - p0);
      return { yaw: yaw.x, pitch: spring(pit, calmPitch(pitch, tilt), CALM.zoomT, dt), dist: spring(dis, Math.max(CALM.distMin, dist), CALM.zoomT, dt), x: fx.x, y: fy.x, z: fz.x };
    },
    // stikka fra skjermen til retning fra blikket (cam.yaw). into: [x, z] mot flaten når tiny henger eller klatrer: opp på stikka er alltid opp
    stick(ix, iz, camYaw, into) {
      const m = Math.hypot(ix, iz); if (m < 0.05) { hold = null; return [ix, iz]; }
      let [a, b] = axisStick(ix, iz); const raw = Math.atan2(ix, iz);
      if (into) { hold = null; if (into[0] * Math.sin(camYaw) + into[1] * Math.cos(camYaw) > 0.7) b = -b; return [a, b]; }
      if (hold !== null) { if (hold.y === undefined) hold = { y: hold, r: raw }; if (Math.abs(wrap(raw - hold.r)) > CALM.regrip) hold = null; }
      const h = hold ? hold.y : goal, t = camYaw - h, c = Math.cos(t), s = Math.sin(t); return [a * c + b * s, b * c - a * s];
    },
  };
}

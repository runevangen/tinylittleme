// R382 (fra Rune): «Rolig kamera». Kameraet ser rommet litt ovenfra fra én av fire faste sider og glir mykt etter tiny. Det dreier aldri av seg selv, bortsett fra når tiny har gått mot deg (R386) eller til siden (R387) en stund.
// Dra = se deg fritt rundt (blir stående, R383); et raskt kast dreier rommet til neste faste side. Stikka går dit den peker på skjermen. Ren logikk (ingen THREE, ingen DOM; test_calmcam.mjs).
export const CALM = {
  id: 'calm', Q: Math.PI / 2,
  swipe: 56, flickT: 0.24, flickV: 420,   // et kast: minst så mange px, kortere enn så lenge (s) og fortsatt i fart (px/s) når fingeren løftes
  magnet: 0.14,            // slipper du nærmere enn ca. 8° fra en fast side, legger rommet seg helt rett
  up: 0.78,                // R384: ser du høyere enn rett fram, blir kameraet stående nede ved gulvet og blikket løftes, høyst så stor del av halve synsfeltet: tiny er alltid med nederst i bildet
  dragT: 0.045,            // s: bildet følger fingeren tett
  turnT: 0.16,             // s: hvor mykt kvartsvingen går (ferdig etter ca. 0,8 s)
  dead: 0.45,              // så langt kan tiny flytte seg før kameraet følger (små justeringer gir helt stille bilde)
  followT: 0.2, liftT: 0.32, zoomT: 0.3, air: 1.5,   // i lufta følger høyden først når tiny er mer enn 1,5 unna: vanlige hopp gynger ikke bildet
  snapDist: 12,            // respawn: hopp rett dit
  pitchMin: 0.5, lookMin: 0.04, lookMax: 1.3, distMin: 7.5,   // vinkelen er minst pitchMin til du selv ser opp (lookMin) eller ned (lookMax)
  axis: 0.18,              // ca. 10° til hver side av rett fram/til siden regnes som helt rett: lett å gå langs planker og kanter
  regrip: 0.6,             // dreier du rommet mens tiny går, holder tiny kursen til stikka flyttes så mye (ca. 35°)
  backAfter: 0.9, backCos: 0.77, backV: 1, backT: 0.32, backGrip: 1.3, backKey: 'tlm.calmback',   // R386: går tiny mot deg (innenfor ca. 40°) så lenge (s), svinger bildet en halv omgang på ca. 1,6 s og blir stående bak tiny
  speedKey: 'tlm.calmspeed', speed: 1, speedDef: 1.5, speedMin: 0.5, speedMax: 2,   // R432 (fra Rune): hvor fort kameraet følger etter: ventetiden og svingen deles på farten, både til siden og mot deg. speed: grunnfarten tidene over er målt i; speedDef: standard i ⚙ (valgt av Rune, v2.511)
  sideAfter: 1, sideCos: 0.64, sideT: 0.52, sideKey: 'tlm.calmside', sideOff: 0.87, sideUndo: 0.5, stopT: 0.08, freeAt: 0.3, freeT: 0.5,   // R387: til siden (50–140° fra rett inn) så lenge: en rolig kvart omgang på ca. 3 s. Styrer du et annet sted i første halvdel, går bildet tilbake. R399: slipper du stikka midt i en sving, bremser bildet ned og står (stopT, s), og flytter du tommelen etter en sving (freeAt, rad), går Tiny snart (freeT, s) dit den peker i bildet
  gripSide: 0.7, gripWait: 0.35, gripKeep: 0.35,   // R394: griper tiny en vegg på siden av bildet (mer enn ca. 45° fra rett inn), er opp på stikka likevel opp, og bildet svinger rolig så du ser rett på veggen
  cut: 1, cutHero: 0.6, cutMin: 0.25,   // står kameraet utenfor rommet, skjæres det åpent så langt innenfor veggen (dør, pynt og lister er borte), men aldri inn på tiny
  wall: 0.02,              // en vegg mellom deg og rommet er nesten usynlig
  set: { steermode: 'calm', camdist: 9, pitchbase: 0.6 },   // oppsett B i PRØVEBENK
};
// R391 (fra Rune): Rolig kamera er standard på mobil, for alle. Den som har spilt før, får det én gang; det du hadde, ligger i oppsett A i PRØVEBENK.
// Bytter du styringsmåte i ⚙, følger avstand og vinkel med så lenge du ikke har stilt dem selv.
export const CALMALL = { key: 'tlm.calmall', was: { camdist: 5.5, pitchbase: 0.26 } };
export function calmAll(store, benchKey = 'tlm.bench') {
  if (store.get(CALMALL.key, false)) return false; store.set(CALMALL.key, true);
  const old = { steermode: store.get('tlm.steermode', 'std') || 'std', camdist: store.get('tlm.camdist', CALMALL.was.camdist), pitchbase: store.get('tlm.pitchbase', CALMALL.was.pitchbase) };
  if (old.steermode === 'calm') return false;
  const raw = store.get(benchKey, null), ok = raw && typeof raw === 'object' && raw.A && raw.B && raw.v === 3, B = ok && raw.B.steermode === 'calm' ? raw.B : { ...(ok ? raw.B : {}), ...CALM.set };
  store.set(benchKey, { v: 3, cur: 'B', A: { ...(ok ? raw.A : {}), ...(ok && raw.cur === 'A' ? old : ok ? {} : old) }, B: { ...B } });
  for (const k of Object.keys(CALM.set)) store.set('tlm.' + k, B[k] ?? CALM.set[k]);
  return true;
}
export function calmFollow(from, to, now) {   // → [[id, verdi], …] som skal settes med når styringsmåten byttes
  if (from === to || (from !== 'calm' && to !== 'calm')) return [];
  const a = to === 'calm' ? CALMALL.was : CALM.set, b = to === 'calm' ? CALM.set : CALMALL.was;
  return Object.keys(CALMALL.was).filter((k) => Math.abs(now[k] - a[k]) < 1e-6).map((k) => [k, b[k]]);
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const quarter = (yaw) => wrap(Math.round(yaw / CALM.Q) * CALM.Q);
export const calmPitch = (base, tilt = 0, up = 0) => clamp(Math.max(CALM.pitchMin, base) + tilt, CALM.lookMin - up, CALM.lookMax);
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
  let on = false, goal = 0, tilt = 0, drg = null, gx = 0, gy = 0, gz = 0, hold = null, tot = 0, tw = CALM.turnT, slow = false, toward = 0, aside = 0, back = 0, raw0 = Math.PI, m0 = 0, gup = null, gripT = 0, gripDone = false, brake = 0;
  const near = (g) => yaw.x + wrap(g - yaw.x);
  const flat = (g) => g + wrap(quarter(g) - g);   // R399: har du stoppet bildet på skrå, legger neste sving rommet rett igjen
  const go = (g) => { slow = false; if (hold === null) hold = goal; goal += wrap(quarter(g) - goal); };
  return {
    get on() { return on; }, get goal() { return quarter(goal); }, get turning() { return on && Math.abs(yaw.x - goal) > 0.02; }, get turned() { return tot; }, get backed() { const b = back; back = 0; return b; },   // backed: 2 = halv omgang, 1 = kvart omgang, én gang hver (til loggen)
    // start: fra der kameraet er nå (ingen hopp); snap = rett på plass (nytt brett)
    start(c, snap) {
      on = true; slow = false; back = 0; toward = aside = 0; hold = null; drg = null; goal = quarter(c.yaw); yaw.x = snap ? goal : c.yaw; goal = near(goal); yaw.v = 0;
      pit.x = c.pitch; pit.v = 0; dis.x = c.dist; dis.v = 0; [gx, gy, gz] = c.at; fx.x = gx; fy.x = gy; fz.x = gz; fx.v = fy.v = fz.v = 0;
    },
    stop() { on = false; hold = null; drg = null; },
    turnTo(y, p, base) { slow = false; if (hold === null) hold = goal; goal = near(y); tilt = p - Math.max(CALM.pitchMin, base); },   // R394: «Vis meg», porter og broer viser veien; stikka holder kursen imens
    face(y) { tilt = 0; go(y); },                        // du ba om det (dobbelttrykk, midtstill): nærmeste faste side
    // R383: dra = se deg fritt rundt, og bildet blir stående der du slipper. px: fingerens vei sidelengs og opp/ned; yaw og pitch: vinklene det gir
    drag(px, py, dyaw, dpitch) {
      if (slow) goal = yaw.x; slow = false; if (!drg) { drg = { t: 0, px: 0, py: 0, v: 0, acc: 0, g0: goal }; if (hold === null) hold = goal; }
      drg.px += px; drg.py += py; drg.acc += px; goal += dyaw; tilt += dpitch;
    },
    // fingeren løftes: et raskt kast sidelengs = videre til neste faste side (svarer −1/1), ellers blir bildet stående (nesten rett på en fast side = helt rett). 0 = ingenting
    end() {
      if (!drg) return 0; const d = drg, s = Math.sign(d.px); drg = null;
      if (d.t < CALM.flickT && Math.abs(d.px) > CALM.swipe && Math.abs(d.px) > 1.5 * Math.abs(d.py) && Math.abs(d.v) > CALM.flickV && Math.sign(d.v) === s) { goal = -s * CALM.Q * Math.floor((-s * d.g0 + CALM.magnet) / CALM.Q + 1); return -s; }
      if (Math.abs(wrap(quarter(goal) - goal)) < CALM.magnet) goal += wrap(quarter(goal) - goal); return 0;
    },
    // svarer { yaw, pitch, up, dist, x, y, z }: punktet kameraet ser på, og hvordan (up = så mye blikket løftes over punktet)
    step(dt, { x, y, z, settled, dist, pitch, fov = 60, look = null, walk = null, grip = null, turnBack = true, turnSide = true, speed = CALM.speed }) {
      const sp = clamp(+speed || CALM.speed, CALM.speedMin, CALM.speedMax);
      if (Math.hypot(x - gx, z - gz) > CALM.snapDist || Math.abs(y - gy) > 14) { gx = x; gy = y; gz = z; fx.x = x; fy.x = y; fz.x = z; fx.v = fy.v = fz.v = 0; }
      const ox = x - gx, oz = z - gz, o = Math.hypot(ox, oz); if (o > CALM.dead) { const k = (o - CALM.dead) / o; gx += ox * k; gz += oz * k; }
      gy = settled ? y : clamp(gy, y - CALM.air, y + CALM.air);
      spring(fx, gx, CALM.followT, dt); spring(fz, gz, CALM.followT, dt); spring(fy, gy, CALM.liftT, dt);
      if (drg) {                               // går tiny mens du ser deg rundt, holder tiny kursen så lenge det kan være et kast, og svinger så mykt med blikket
        drg.t += dt; drg.v += (drg.acc / dt - drg.v) * Math.min(1, dt * 25); drg.acc = 0;
        if (drg.t > CALM.flickT && hold !== null && !hold.back && !hold.side) { const y = hold.y ?? hold; hold = { y: y + wrap(goal - y) * (1 - Math.exp(-dt / 0.12)), r: hold.r ?? null }; if (Math.abs(wrap(goal - hold.y)) < 0.02) hold = null; }
      }
      // R386: walk = [vx, vz] når tiny går dit nesen peker. Mot kameraet lenge nok: halv omgang; tiny holder kursen til du slipper stikka eller styrer til siden
      const v = walk && !drg && m0 > 0.3 && Math.abs(yaw.x - goal) < 0.05 ? Math.hypot(...walk) : 0, cs = v > CALM.backV ? (walk[0] * Math.sin(goal) + walk[1] * Math.cos(goal)) / v : -1, sd = v > CALM.backV ? (walk[0] * Math.cos(goal) - walk[1] * Math.sin(goal)) / v : 0, tow = turnBack && cs > CALM.backCos && !hold?.side, sid = turnSide && !hold && cs > -CALM.sideCos && cs <= CALM.backCos && Math.sign(sd) === Math.sign(Math.sin(raw0));
      toward = tow ? toward + dt : Math.max(0, toward - 2 * dt); aside = sid && aside * sd >= 0 ? aside + dt * Math.sign(sd) : 0;
      if (toward > CALM.backAfter / sp) { toward = 0; back = 2; slow = tw = CALM.backT / sp; hold = { y: hold ? hold.y ?? hold : goal, r: raw0, back: true }; goal = flat(goal + (sd > 0 ? -1 : 1) * Math.PI); }
      else if (Math.abs(aside) > CALM.sideAfter / sp) { const s = Math.sign(aside); aside = 0; back = 1; slow = tw = CALM.sideT / sp; const g = flat(goal - s * CALM.Q); hold = { y: goal, r: raw0, side: s, u: 0, w: 0, D: Math.abs(g - goal), g }; goal = g; }
      if (!grip) { gripT = 0; gripDone = false; }
      else if (!gripDone && turnSide && !drg && (gripT += dt) > CALM.gripWait) { gripDone = true; if (Math.abs(grip[0] * Math.sin(goal) + grip[1] * Math.cos(goal)) < CALM.gripSide) { back = 3; slow = tw = CALM.sideT; goal = near(Math.atan2(-grip[0], -grip[1])); } }   // én gang per tak: drar du etterpå, blir bildet der du vil
      if (slow && hold?.side) hold.u = Math.max(hold.u, 1 - Math.abs(yaw.x - goal) / hold.D); else if (hold?.free) hold.w = Math.min(1, hold.w + dt / CALM.freeT);
      if (slow && Math.abs(yaw.x - goal) < 0.02) slow = false;
      brake = Math.max(0, brake - dt); tw = drg ? CALM.dragT : brake && !slow ? CALM.stopT : tw + ((slow || CALM.turnT) - tw) * Math.min(1, dt * 20); const y0 = yaw.x; spring(yaw, goal, tw, dt); tot += Math.abs(yaw.x - y0);
      const p0 = Math.max(CALM.pitchMin, pitch), up = CALM.up * fov * Math.PI / 360; tilt = clamp(tilt, CALM.lookMin - up - p0, CALM.lookMax - p0);
      const pn = spring(pit, calmPitch(pitch, tilt, up), drg ? CALM.dragT : CALM.turnT, dt);
      const pv = look ? clamp(pn - look.pitch, Math.min(pn, CALM.lookMin - up), Math.max(pn, CALM.lookMax)) : pn;   // R385: gyroen titter oppå bildet; det du har dratt, er uendret
      return { yaw: yaw.x + (look ? look.yaw : 0), pitch: Math.max(CALM.lookMin, pv), up: Math.max(0, CALM.lookMin - pv), dist: spring(dis, Math.max(CALM.distMin, dist), CALM.zoomT, dt), x: fx.x, y: fy.x, z: fz.x };
    },
    // stikka fra skjermen til retning fra blikket (cam.yaw). into: [x, z] mot flaten når tiny henger eller klatrer: opp på stikka er alltid opp
    stick(ix, iz, camYaw, into) {
      const m = Math.hypot(ix, iz); m0 = m; if (m < 0.05) { gup = null; if (slow && !drg) { slow = false; goal = yaw.x + yaw.v * CALM.stopT; tw = CALM.stopT; brake = 0.4; if (Math.abs(wrap(quarter(goal) - goal)) < CALM.magnet) goal = flat(goal); } hold = null; return [ix, iz]; }
      let [a, b] = axisStick(ix, iz); const raw = Math.atan2(ix, iz); raw0 = raw;
      if (into) {
        hold = null; const c = Math.cos(camYaw), s = Math.sin(camYaw), d = into[0] * s + into[1] * c, r = into[0] * c - into[1] * s;   // d: veggen vender fra deg (−1) eller mot deg (1); r: den er til høyre (1) eller venstre (−1)
        if (gup && Math.abs(wrap(raw - gup.r)) > CALM.gripKeep) gup = null;
        if (!gup && Math.abs(d) < CALM.gripSide) gup = { r: raw, up: Math.abs(b) >= Math.abs(a) ? (b > 0 ? 1 : -1) : Math.sign(a * r), y: goal };   // R394: opp er opp, og rett mot veggen er også opp
        if (gup) return [gup.up * r * m, -gup.up * d * m];   // holdes til du flytter stikka, også mens bildet svinger
        if (d > CALM.gripSide) b = -b; return [a, b];
      }
      if (gup) { if (Math.abs(wrap(raw - gup.r)) < CALM.gripKeep) hold = { y: gup.y, r: raw }; gup = null; }   // over kanten: samme stikke fortsetter samme vei
      if (hold?.side) {   // R387: u går fra 0 til 1 mens bildet svinger: fra den gamle retningen til den nye, uten brå sving. Rett opp (eller ned) på stikka: den nye retningen gjelder alene
        const H = hold, s = H.side, q = wrap(raw * s), r = wrap(H.r * s);
        if (slow && H.u < CALM.sideUndo && Math.abs(q - r) > CALM.sideOff) { goal = H.y; slow = CALM.backT; hold = null; }
        else if (!slow && (q < 0.05 || q > Math.PI - 0.2 || H.w >= 1)) hold = null;
        else {
          const ax = (v) => Math.atan2(...axisStick(Math.sin(v), Math.cos(v))), e = ax(r) - H.D, n = q < 0 ? ax(q) : q <= r ? e * q / r : e + (Math.PI - e) * (q - r) / (Math.PI - r);   // vinkler i bildet, med klokka når du går mot høyre
          if (!slow && Math.abs(q - r) > CALM.freeAt) H.free = true; const o = ax(q), N = n + wrap(o - n) * H.w, A = o + wrap(N + H.D - o) * H.u, t = camYaw - H.y; [a, b] = [Math.sin(A * s) * m, Math.cos(A * s) * m]; const c = Math.cos(t), k = Math.sin(t); return [a * c + b * k, b * c - a * k];
        }
      }
      if (hold !== null) { if (hold.y === undefined) hold = { y: hold, r: raw }; if (hold.r === null) hold.r = raw; if (Math.abs(wrap(raw - hold.r)) > (hold.back ? CALM.backGrip : CALM.regrip)) hold = null; }
      if (hold && hold.back) { const q = hold.r - Math.cos(yaw.x - goal) * wrap(raw - hold.r); [a, b] = axisStick(Math.sin(q) * m, Math.cos(q) * m); }   // etter halvomgangen er til høyre på stikka fortsatt til høyre på skjermen
      const h = hold ? hold.y : goal, t = camYaw - h, c = Math.cos(t), s = Math.sin(t); return [a * c + b * s, b * c - a * s];
    },
  };
}

// R356 (fra Rune): gyro som finsikte. Tommelen tar de store vendingene; små vridninger av telefonen finjusterer blikket, så tommelen kan bli på HOPP.
// Ren logikk (node-testet i test_gyro.mjs). Bruker retningen telefonen melder (alpha/beta/gamma), ikke rotationRate, fordi nettleserne ikke er enige om aksene der.
export const GYRO = {
  key: 'tlm.gyro', favKey: 'tlm.gyrofav', def: 'av', gain: { av: 0, svak: 1.5, normal: 2.5, sterk: 4 },
  dead0: 1.2, dead1: 5,        // grader/s: under dead0 skjer ingenting (skjelving), mykt opp til fullt utslag ved dead1
  tau: 0.045,                  // s: demping av farten (tar bort små hakk, merkes ikke som treghet)
  // R365: raskt svar (standard). Rask vridning går rett gjennom, bare langsom glattes; og ingen sperre nederst, bare gradvis svakere (GamepadMotionHelpers gjør det slik)
  slow: 4, quick: 12,          // grader/s: under slow glattes alt, over quick ingenting, gradvis imellom
  soft: 3,                     // grader/s: under dette dempes vridningen gradvis (skjelving), men blir aldri null
  // R367: styrke etter fart: ganges med valgt styrke. Normal (2,5) blir 1,5 når du vrir sakte og 4 når du vrir raskt, rett linje imellom
  accMin: 0.6, accMax: 1.6, accLo: 10, accHi: 60,   // grader/s
  even: 0.022,                 // s: R368: vridningen slippes jevnt ut over bildene, så målinger i utakt med skjermen ikke blir hopp
  hold: 8,                     // grader/s: vrir du raskere enn dette, venter autokameraet
  jump: 25, gap: 250,          // hopp i målingen (grader) eller pause (ms): hoppes over i stedet for å rykke i bildet
  waitMs: 3000,                // så lenge ventes det på første måling før spillet sier fra
};
const D = Math.PI / 180;
export const gyroNorm = (v) => (Object.hasOwn(GYRO.gain, v) ? v : GYRO.def);
export const softDead = (rate, d0 = GYRO.dead0, d1 = GYRO.dead1) => { const k = Math.min(1, Math.max(0, (Math.abs(rate) - d0) / (d1 - d0))); return rate * k; };
// R365: hvor stor del av en fart (grader/s) som går rett gjennom uten glatting (0–1), og dempingen helt nederst
export const directOf = (r) => Math.min(1, Math.max(0, (r - GYRO.slow) / (GYRO.quick - GYRO.slow)));
export const accelOf = (r) => GYRO.accMin + (GYRO.accMax - GYRO.accMin) * Math.min(1, Math.max(0, (r - GYRO.accLo) / (GYRO.accHi - GYRO.accLo)));
export const tighten = (r) => Math.min(1, r / GYRO.soft);
// telefon → verden (z opp), rekkefølge Z-X-Y som i nettleserens spesifikasjon
export function rotOf(alpha, beta, gamma) {
  const a = alpha * D, b = beta * D, g = gamma * D, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  return [ca * cg - sa * sb * sg, -sa * cb, ca * sg + sa * sb * cg, sa * cg + ca * sb * sg, ca * cb, sa * sg - ca * sb * cg, -cb * sg, sb, cb * cg];
}
// vridningen mellom to målinger i radianer: yaw = rundt loddlinja (+ = mot venstre), pitch = rundt skjermens vannrette akse (+ = se opp)
export function turnOf(A, B, angle = 0) {
  const w = (i, j) => A[i * 3] * B[j * 3] + A[i * 3 + 1] * B[j * 3 + 1] + A[i * 3 + 2] * B[j * 3 + 2];   // (B·Aᵀ)[j][i]
  const l = (i, j) => A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j];                             // (Aᵀ·B)[i][j]
  const yaw = (w(0, 1) - w(1, 0)) / 2, lx = (l(2, 1) - l(1, 2)) / 2, ly = (l(0, 2) - l(2, 0)) / 2, a = angle * D;
  const cos = (l(0, 0) + l(1, 1) + l(2, 2) - 1) / 2;
  return { yaw, pitch: lx * Math.cos(a) - ly * Math.sin(a), size: Math.acos(Math.min(1, Math.max(-1, cos))) / D };
}
// R360 (fra Rune): svingen blir stående. Vrir du telefonen tydelig til siden (over STAY.arm), svinger blikket; når du retter telefonen opp igjen, følger blikket ikke med tilbake.
// Mindre vridninger virker begge veier, så finsiktet er som før. Alt måles i telefonens grader fra «vanlig stilling», som læres på nytt når du holder den rolig.
export const STAY = {
  arm: 8,                      // grader til siden før svingen blir stående
  play: 3,                     // så mye kan hånden svaie mens telefonen holdes til siden uten at blikket kryper
  back: 0.5,                   // rettet opp minst så mye av veien ...
  still: 4, stillT: 0.2,       // ... og rolig (grader/s) så lenge: dette er den vanlige stillingen nå
  learn: 3, held: 15,          // s: vanlig stilling følger rolig etter; holdes telefonen vridd så lenge, har du snudd deg
};
export function createStay() {
  let p = 0, n = 0, side = 0, e = 0, peak = 0, st = 0;
  const home = () => { n = p; side = 0; st = 0; };
  return {
    get side() { return side; }, reset() { p = n = e = peak = st = 0; side = 0; },
    // d = vridning siden sist (grader), rate = glattet fart (grader/s). Svarer om blikket skal følge med.
    step(d, rate, dt) {
      p += d; st = Math.abs(rate) < STAY.still ? st + dt : 0;
      if (!side) { if (st > 0) n += (p - n) * (1 - Math.exp(-dt / STAY.learn)); const q = p - n; if (Math.abs(q) > STAY.arm) { side = Math.sign(q); e = peak = Math.abs(q); } return true; }
      const q = (p - n) * side, out = q >= e && rate * side > 0; e = q > e ? q : Math.min(e, q + STAY.play); peak = Math.max(peak, q);
      if (q < -STAY.arm) { side = -side; e = peak = -q; return true; }                               // rett over til den andre siden
      if ((st > STAY.stillT && q < peak * (1 - STAY.back)) || st > STAY.held) home();
      return out;
    },
  };
}
export function createGyro({ quick = () => true, accel = () => false } = {}) {   // quick() = false: svaret som før R365 (Admin, til sammenligning)
  let prev = null, prevT = 0, prevA = 0, vy = 0, vp = 0, sy = 0, sp = 0, outY = 0, outP = 0, n = 0, rawY = 0, rawP = 0;
  const stay = createStay(), clear = () => { prev = null; vy = vp = sy = sp = outY = outP = 0; stay.reset(); };
  return {
    get n() { return n; }, get side() { return stay.side; }, clear,
    push({ alpha, beta, gamma }, angle, t) {
      if (![alpha, beta, gamma, t].every((v) => typeof v === 'number' && Number.isFinite(v))) return;
      const R = rotOf(alpha, beta, gamma), dt = (t - prevT) / 1000; n++;
      if (prev && dt > 0 && dt * 1000 < GYRO.gap && angle === prevA) {
        const d = turnOf(prev, R, angle);
        if (d.size < GYRO.jump) {
          rawY += d.yaw; rawP += d.pitch;   // R377: hele vridningen, uten demping
          const k = 1 - Math.exp(-dt / GYRO.tau); vy += (d.yaw / dt - vy) * k; vp += (d.pitch / dt - vp) * k;
          let ry = vy, rp = vp, f;
          if (quick()) {   // resten som ikke går rett gjennom, glattes for seg, så hele vridningen kommer med
            const y = d.yaw / dt, p = d.pitch / dt, w = directOf(Math.hypot(y, p) / D); sy += (y * (1 - w) - sy) * k; sp += (p * (1 - w) - sp) * k;
            ry = y * w + sy; rp = p * w + sp; f = tighten(Math.hypot(ry, rp) / D);
          } else { const r = Math.hypot(vy, vp) / D; f = r > 0 ? softDead(r) / r : 0; }
          if (accel()) f *= accelOf(Math.hypot(vy, vp) / D);   // den glattede farten, så styrken ikke hopper fra måling til måling
          if (stay.step(d.yaw / D, vy / D, dt)) outY += ry * f * dt; outP += rp * f * dt;
        } else vy = vp = sy = sp = 0;
      } else if (prev && dt <= 0) return; else vy = vp = sy = sp = 0;
      prev = R; prevT = t; prevA = angle;
    },
    raw() { const r = { yaw: rawY, pitch: rawP }; rawY = rawP = 0; return r; },   // R377: ren vridning siden sist (gyrolook_logic.js)
    // dt = tiden siden forrige bilde (s): bare en del av vridningen slippes ut, resten i de neste bildene (ingenting blir borte). Uten dt: alt på en gang
    take(gain, dt) {
      const k = dt > 0 ? 1 - Math.exp(-dt / GYRO.even) : 1, end = k === 1 || Math.hypot(outY, outP) < 1e-5, y = end ? outY : outY * k, p = end ? outP : outP * k;
      outY -= y; outP -= p; return { yaw: y * gain, pitch: p * gain, fast: Math.hypot(vy, vp) / D > GYRO.hold };
    },
  };
}
// Bevegelse krever tillatelse på iPhone, og Safari spør bare når spørsmålet kommer rett fra et trykk på en knapp. ask(true) = fra et slikt trykk (spør alltid på nytt, også om et tidligere svar aldri kom).
// ask() uten trykk (når siden åpnes) lykkes bare hvis lov alt er gitt; ellers «venter» den, og spillet viser kortet med knappen. «nektet» er et ekte nei, «avvist» at Safari ikke ville spørre.
export function createGyroAccess({ getEvent, onData, onState = () => {}, target, later = (f, ms) => setTimeout(f, ms) }) {
  let state = 'av', got = 0, run = 0, error = '';
  const set = (s) => { if (s !== state) { state = s; onState(s); } };
  const ev = (e) => { if (typeof e.alpha !== 'number') return; if (!got) { got = 1; set('paa'); } onData(e); };
  const listen = () => { target.addEventListener('deviceorientation', ev); const id = run; later(() => { if (id === run && !got && state !== 'av') set('stille'); }, GYRO.waitMs); };
  return {
    get state() { return state; }, get error() { return error; },
    ask(tap = false) {
      if (state === 'paa') return; const E = getEvent(), id = ++run; got = 0;
      if (!E) { set('mangler'); return; }
      if (typeof E.requestPermission !== 'function') { set('starter'); listen(); return; }
      let p; try { p = E.requestPermission(); } catch (e) { p = Promise.reject(e); }
      if (!tap) set('venter');
      p.then((r) => { if (id !== run) return; if (r === 'granted') { set('starter'); listen(); } else { error = String(r); set('nektet'); } }, (e) => { if (id !== run) return; error = String(e?.name || e); set(tap ? 'avvist' : 'venter'); });
    },
    stop() { run++; got = 0; target.removeEventListener('deviceorientation', ev); set('av'); },
  };
}
// legges én gang i ★ Favoritter når den kommer ut (fra Rune), så testerne finner den; tar du bort stjernen, blir den borte
export const addFavOnce = (favs, id, done) => { const a = Array.isArray(favs) ? favs.filter((x) => typeof x === 'string') : []; return done || a.includes(id) ? null : [id, ...a]; };

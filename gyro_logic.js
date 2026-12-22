// R356 (fra Rune): gyro som finsikte. Tommelen tar de store vendingene; små vridninger av telefonen finjusterer blikket, så tommelen kan bli på HOPP.
// Ren logikk (node-testet i test_gyro.mjs). Bruker retningen telefonen melder (alpha/beta/gamma), ikke rotationRate, fordi nettleserne ikke er enige om aksene der.
export const GYRO = {
  key: 'tlm.gyro', favKey: 'tlm.gyrofav', def: 'av', gain: { av: 0, svak: 1.5, normal: 2.5, sterk: 4 },
  dead0: 1.2, dead1: 5,        // grader/s: under dead0 skjer ingenting (skjelving), mykt opp til fullt utslag ved dead1
  tau: 0.045,                  // s: demping av farten (tar bort små hakk, merkes ikke som treghet)
  hold: 8,                     // grader/s: vrir du raskere enn dette, venter autokameraet
  jump: 25, gap: 250,          // hopp i målingen (grader) eller pause (ms): hoppes over i stedet for å rykke i bildet
  waitMs: 3000,                // så lenge ventes det på første måling før spillet sier fra
};
const D = Math.PI / 180;
export const gyroNorm = (v) => (Object.hasOwn(GYRO.gain, v) ? v : GYRO.def);
export const softDead = (rate, d0 = GYRO.dead0, d1 = GYRO.dead1) => { const k = Math.min(1, Math.max(0, (Math.abs(rate) - d0) / (d1 - d0))); return rate * k; };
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
export function createGyro() {
  let prev = null, prevT = 0, prevA = 0, vy = 0, vp = 0, outY = 0, outP = 0, n = 0;
  const clear = () => { prev = null; vy = vp = outY = outP = 0; };
  return {
    get n() { return n; }, clear,
    push({ alpha, beta, gamma }, angle, t) {
      if (![alpha, beta, gamma, t].every((v) => typeof v === 'number' && Number.isFinite(v))) return;
      const R = rotOf(alpha, beta, gamma), dt = (t - prevT) / 1000; n++;
      if (prev && dt > 0 && dt * 1000 < GYRO.gap && angle === prevA) {
        const d = turnOf(prev, R, angle);
        if (d.size < GYRO.jump) {
          const k = 1 - Math.exp(-dt / GYRO.tau); vy += (d.yaw / dt - vy) * k; vp += (d.pitch / dt - vp) * k;
          const r = Math.hypot(vy, vp) / D, f = r > 0 ? softDead(r) / r : 0; outY += vy * f * dt; outP += vp * f * dt;
        } else vy = vp = 0;
      } else if (prev && dt <= 0) return; else vy = vp = 0;
      prev = R; prevT = t; prevA = angle;
    },
    take(gain) { const o = { yaw: outY * gain, pitch: outP * gain, fast: Math.hypot(vy, vp) / D > GYRO.hold }; outY = outP = 0; return o; },
  };
}
// Bevegelse krever tillatelse på iPhone, gitt rett etter et trykk. Uten trykk svarer Safari med feil: da prøver vi igjen ved neste trykk. «denied» er et ekte nei.
export function createGyroAccess({ getEvent, onData, onState = () => {}, target, later = (f, ms) => setTimeout(f, ms) }) {
  let state = 'av', got = 0, asking = false, run = 0;
  const set = (s) => { if (s !== state) { state = s; onState(s); } };
  const ev = (e) => { if (typeof e.alpha !== 'number') return; if (!got) { got = 1; set('paa'); } onData(e); };
  const listen = () => { target.addEventListener('deviceorientation', ev); const id = run; later(() => { if (id === run && !got && state !== 'av') set('stille'); }, GYRO.waitMs); };
  return {
    get state() { return state; },
    start() {                                       // kalles når valget slås på, og ved trykk så lenge vi venter
      if (asking || (state !== 'av' && state !== 'venter')) return; const E = getEvent();
      if (!E) { set('mangler'); return; }
      if (typeof E.requestPermission !== 'function') { set('starter'); listen(); return; }
      asking = true; const id = run; if (state === 'av') set('venter');
      let p; try { p = E.requestPermission(); } catch (e) { p = Promise.reject(e); }
      p.then((r) => { asking = false; if (id !== run) return; if (r === 'granted') { set('starter'); listen(); } else set('nektet'); }, () => { asking = false; });
    },
    stop() { run++; asking = false; got = 0; target.removeEventListener('deviceorientation', ev); set('av'); },
  };
}
// legges én gang i ★ Favoritter når den kommer ut (fra Rune), så testerne finner den; tar du bort stjernen, blir den borte
export const addFavOnce = (favs, id, done) => { const a = Array.isArray(favs) ? favs.filter((x) => typeof x === 'string') : []; return done || a.includes(id) ? null : [id, ...a]; };

// R369 (fra Rune): Dodraugen «Titteren». Når tiny står høyt oppe på badet, kikker to store øyne over dokanten og følger ham. Går han nærmere, blunker den og dukker med et plask.
// R414 (fra Rune): Dodraugen er «noen» som har flyttet på alt. I hvert av de seks rommene dukker den opp med én ting den har tatt (doen, lekebøtta, kjøkkenvasken); svaret kommer i slutten.
// Bare pynt: ingen fysikk, ingen fare, ingen poeng. Ren logikk (node-testet i test_draug.mjs); modellen ligger i draug_view.js.
export const DRAUG = {
  key: 'tlm.draug', seenKey: 'tlm.draugrooms', def: 'sjelden', chance: 0.4,   // første gang i hvert rom kommer den alltid; siden i 4 av 10 runder
  high: 11,                    // så høyt over gulvet må tiny stå (enheter à 5 cm: kurven er 12)
  settle: 0.9,                 // s: så lenge må han ha sikt til doen der oppe (til sammen)
  near: 13, far: 75,           // nærmere enn near: den dukker; lenger unna enn far: den kommer ikke
  rise: 0.8, dive: 0.45, blink: 0.35,
  seen: 4.5,                   // s i synsfeltet før den gir seg
  wait: 20, again: 18, tries: 4,   // så lenge venter den på å bli sett; pause før neste forsøk; så mange forsøk per runde
};
export const draugMode = (v) => (['av', 'sjelden', 'alltid'].includes(v) ? v : DRAUG.def);
export const draugRoll = (mode, seenBefore, rnd = Math.random) => mode === 'alltid' || (mode === 'sjelden' && (!seenBefore || rnd() < DRAUG.chance));
// det den har tatt i hvert rom (tegnes i draug_view.js, tekst: draug.saw.<ting>)
export const DRAUG_THINGS = { bad: 'borste', barnerom: 'sokk', kjokken: 'skje', bad2: 'and', barnerom2: 'bamse', kjokken2: 'drops' };
// hvor den sitter: i do-skåla, lekebøtta eller kjøkkenvasken. Andre brett får ingen
const HOMES = [['do', (q) => q.kind === 'toilet_bowl', (q) => q.group === 'do'], ['leke', (q) => /^lekebotte_/.test(q.id || '')], ['vask', (q) => q.id === 'vaskeskap_k']];
export function draugSpot(level) {
  const home = HOMES.find(([, f]) => (level.boxes || []).some(f)); if (!home) return null; const b = level.boxes.filter(home[1]), own = level.boxes.filter(home[2] || home[1]);
  const mn = [0, 1, 2].map((i) => Math.min(...b.map((q) => q.min[i]))), mx = [0, 1, 2].map((i) => Math.max(...b.map((q) => q.max[i])));
  return { x: (mn[0] + mx[0]) / 2, y: mx[1], z: (mn[2] + mx[2]) / 2, rx: (mx[0] - mn[0]) / 2, rz: (mx[2] - mn[2]) / 2, home: home[0], own };
}
// fri sikt fra a til b ([x, y, z])? Do-delene (eller `own`: bøtta den sitter i) og byggede ting teller ikke
export function clearSight(boxes, a, b, own = null) {
  for (const q of boxes) {
    if (q.group === 'do' || q.gone || own?.includes(q)) continue; let t0 = 0, t1 = 1;
    for (let i = 0; i < 3 && t0 <= t1; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-9) { if (a[i] < q.min[i] || a[i] > q.max[i]) t1 = -1; continue; } const u = (q.min[i] - a[i]) / d, v = (q.max[i] - a[i]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (t0 < t1 && t0 > 0.001) return false;
  }
  return true;
}
// skjuler tiny den på skjermen? d og q er skjermpunktene (−1..1) til draugen og tiny
export const behindTiny = (d, q, aspect = 1) => Math.hypot((d.x - q.x) * aspect, d.y - q.y) < 0.13;
// state: 'hvile' → 'opp' → 'titter' → ('blunk' →) 'ned' → 'hvile'. step svarer med hendelser: 'opp', 'sett', 'plask'
export function createDraug(spot) {
  let st = 'hvile', t = 0, still = 0, seen = 0, pause = 0, tries = 0, done = false, on = false, up = 0, told = false;
  const go = (s) => { st = s; t = 0; };
  return {
    get state() { return st; }, get up() { return up; }, get done() { return done; }, get t() { return t; }, get active() { return st !== 'hvile'; },
    reset(armed) { on = !!armed; done = false; tries = seen = still = pause = up = 0; told = false; go('hvile'); },
    // p = tiny, ok = vanlig spilling (ikke meny, film, bygging), look = do-skåla er midt i bildet og ingenting står foran, wet = doen er under vann, view = doen kan ses herfra (ingenting i veien)
    step(dt, { p, ok = true, look = false, wet = false, view = true }) {
      const ev = [], dist = Math.hypot(p.x - spot.x, p.y - spot.y, p.z - spot.z); t += dt; pause = Math.max(0, pause - dt);
      if (st === 'hvile') {
        const fit = on && !done && ok && !wet && view && p.onGround && p.y >= DRAUG.high && dist > DRAUG.near + 3 && dist < DRAUG.far && tries < DRAUG.tries;
        still = fit ? still + dt : p.y < DRAUG.high - 2 ? 0 : still;   // tiden med sikt telles sammen til tiny er nede igjen
        if (still > DRAUG.settle && !pause) { tries++; seen = still = 0; go('opp'); ev.push('opp'); }
      } else if (st === 'opp') { up = Math.min(1, t / DRAUG.rise); if (up === 1) go('titter'); }
      else if (st === 'titter') {
        if (look && ok) seen += dt; if (seen > 0.7 && !told) { told = done = true; ev.push('sett'); }
        if (dist < DRAUG.near || wet) go('blunk'); else if (seen > DRAUG.seen) go('blunk'); else if (seen === 0 && t > DRAUG.wait) { pause = DRAUG.again; go('ned'); }
      } else if (st === 'blunk') { if (t > DRAUG.blink) { go('ned'); ev.push('plask'); } }
      else if (st === 'ned') { up = Math.max(0, 1 - t / DRAUG.dive); if (!up) { if (!done && !pause) pause = DRAUG.again; go('hvile'); } }
      return ev;
    },
  };
}

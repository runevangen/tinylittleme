// R346: PRØV i 3D hakker fortsatt, særlig når broen ryker (Fra tester: Rune, v2.427). Ren logikk uten three og DOM (test_r346.mjs).
//  1. Fasene i målingen (tools/live_r346_hakk.cjs): start, last på, første brudd, kollaps, etter prøven.
//  2. Krav: ingen bilder over 50 ms, færre enn 3 over 33 ms rundt brudd og kollaps, ingen nye shadere i PRØV eller rett etter.
//  3. Planen for forvarmingen ved PRØV (hva som tegnes skjult før første bilde, så ingen ny shader kommer midt i filmen).

export const R346 = {
  on: true,          // ⚙ → Admin «Jevn PRØV (R346)»: forvarm og spar ved PRØV-start og brudd. Av = som før, til sammenligning
  js33: 33, js50: 50,
  maxNear33: 2,      // rundt brudd og kollaps: høyst 2 bilder over 33 ms («færre enn 3»)
  startN: 30,        // de første bildene av prøven
  brkPre: 5, brkPost: 30,
  settleAt: 0.75,    // R334-forberedelsen (bygget i verden) starter først etter 0,75 s PRØV (før: i første bilde, sammen med starten av prøven)
  settleK: 1,        // og tar 1 fysikksteg per bilde (før: 3); 90 steg er ferdige etter 2,25 s, lenge før en last kommer over
};

// R346: når forberedelsen av bygget i verden (R334, createSettler i build_phys.js) skal lages og hvor mange steg den tar i dette bildet.
// t = fysikkens tid i prøven, made = settleren finnes, k = admin-valget fra R334 (brukes når R346 er av). make: lag den nå (eget bilde, ingen steg),
// steps: antall steg nå. Av = som før: lages straks og tar k steg per bilde.
// R346: fysikkoden er «kald» første gang PRØV trykkes i en økt (det første fysikksteget kostet 30–70 ms på iPhone-profilen).
// Mens byggeskjermen står i ro (ingen prøve) varmes den opp én gang per økt: etter warmIdle s lages en kopi av bygget (eget bilde) som tar
// warmK steg per bilde til warmSteps; resultatet kastes. idle = sekunder i ro, made = kopien finnes, steps = steg tatt, parts = deler i bygget.
export const JITWARM = { idle: 0.6, k: 2, steps: 24, minParts: 3 };
export function jitWarmPace({ on = R346.on, idle = 0, made = false, steps = 0, parts = 0, done = false } = {}) {
  if (!on || done) return { make: false, steps: 0, done };
  if (!made) return { make: idle >= JITWARM.idle && parts >= JITWARM.minParts, steps: 0, done: false };
  const left = JITWARM.steps - steps;
  return { make: false, steps: Math.max(0, Math.min(JITWARM.k, left)), done: left <= JITWARM.k };
}

export function settlePace({ on = R346.on, t = 0, made = false, k = 3 } = {}) {
  if (!on) return { make: !made, steps: made ? Math.max(1, k | 0) : 0, eager: true };
  if (!made) return { make: t >= R346.settleAt, steps: 0 };
  return { make: false, steps: R346.settleK };
}

const BRK = /^bygg: (knakk|revnet|knust|brakk)|^bro_brudd/;
export const isBreak = (f) => !!(f && f.ev && f.ev.some((e) => BRK.test(e)));

// frames: [{ i, js, run, c3, ev, prog, comp, alloc, calls, tris }] → fase per bilde
export function phaseOf(frames) {
  const fr = frames || [], off = fr.filter((f) => f && f.pre).length, first = fr.findIndex(isBreak), lastRun = fr.reduce((a, f, k) => (f.run || f.c3 ? k : a), -1);
  return fr.map((f, k) => {
    if (f.pre) return 'byggeskjerm';
    if (!(f.run || f.c3)) return k > lastRun ? 'etter prøven' : 'pause';
    if (k - off < R346.startN) return 'start';
    if (first < 0 || k < first - R346.brkPre) return 'last på';
    if (k <= first + R346.brkPost) return 'første brudd';
    return 'kollaps';
  });
}

const PH = ['byggeskjerm', 'start', 'last på', 'første brudd', 'kollaps', 'etter prøven'];
export function phaseReport(frames, stats) {
  const fr = (frames || []).filter((f) => f && Number.isFinite(f.js)), ph = phaseOf(fr), brk = fr.filter(isBreak).length;
  const phases = PH.map((name) => {
    const list = fr.filter((f, k) => ph[k] === name), s = stats(list);
    const alloc = list.reduce((a, f) => a + (+f.alloc || 0), 0), drawn = list.filter((f) => f.calls != null);
    return { name, n: list.length, jsMed: s.jsMed, jsWorst: s.jsWorst, js33: s.js33, js50: s.js50, prog: s.prog, comp: s.comp,
      kbPerFrame: list.length ? Math.round(alloc / list.length / 1024) : 0, gc: list.filter((f) => f.gcDrop).length,
      callsMax: Math.max(0, ...drawn.map((f) => f.calls)), trisMax: Math.max(0, ...drawn.map((f) => f.tris)),
      strainMax: Math.max(0, ...list.map((f) => +f.strain || 0)), top: s.top.slice(0, 2) };
  });
  const near = fr.filter((f, k) => ph[k] === 'første brudd' || ph[k] === 'kollaps'), prov = fr.filter((f, k) => ph[k] !== 'etter prøven' && ph[k] !== 'pause' && ph[k] !== 'byggeskjerm');
  const sn = stats(near), sp = stats(prov);
  return { phases, summary: { frames: fr.length, breaks: brk, prov: { worst: sp.jsWorst, js33: sp.js33, js50: sp.js50 }, near: { n: sn.n, worst: sn.jsWorst, js33: sn.js33, js50: sn.js50 },
    prog: phases.reduce((a, p) => a + p.prog, 0), comp: phases.reduce((a, p) => a + p.comp, 0) } };
}

export const phaseLine = (p) => `${p.name.padEnd(13)} ${String(p.n).padStart(4)} bilder · JS median ${p.jsMed} ms, verste ${p.jsWorst} ms, ${p.js33} over 33 ms, ${p.js50} over 50 ms · ${p.prog} nye shadere · ${p.kbPerFrame} kB minne per bilde, ${p.gc} GC · tegnekall ≤ ${p.callsMax}, trekanter ≤ ${p.trisMax}, belastningsbiter ≤ ${p.strainMax}${p.top.length ? ' · ' + p.top.join(' / ') : ''}`;

export function checkR346(res) {
  const bad = [], s = res.summary;
  if (!s.breaks) bad.push('ingen brudd i målingen (bygget skulle ryke)');
  if (s.prov.js50 > 0) bad.push(`${s.prov.js50} bilder over 50 ms i PRØV (verste ${s.prov.worst} ms)`);
  if (s.near.js33 > R346.maxNear33) bad.push(`${s.near.js33} bilder over 33 ms rundt brudd og kollaps (tak ${R346.maxNear33})`);
  const bs = (res.phases || []).find((p) => p.name === 'byggeskjerm'); if (bs && bs.js50 > 0) bad.push(`${bs.js50} bilder over 50 ms i byggeskjermen før PRØV (oppvarmingen skal ikke hakke)`);
  if (s.prog > 0 || s.comp > 0) bad.push(`nye shadere i PRØV eller rett etter (${s.prog} program, ${s.comp} kompileringer)`);
  return bad;
}

export const r346Line = (site, r) => `R346 jevn PRØV ${site || ''}: ${R346.on ? 'på' : 'av'}${r ? `, ${r}` : ''}`;

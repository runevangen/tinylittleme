// R346: PRØV i 3D hakker fortsatt, særlig når broen ryker (Fra tester: Rune, v2.427). Logikken i build_r346_logic.js og koblingen i build.js / main.js.
// Live-målingen: tools/live_r346_hakk.cjs (Playwright, iPhone 14, lab16 med Runes bygg, fasene start, last på, første brudd, kollaps, etter prøven).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from './build_r346_logic.js';
import { hitchStats } from './build_hitch_logic.js';
import { createSettler, settledPlaced } from './build_phys.js';

assert.equal(R.R346.on, true, 'på som standard');

// 1) forberedelsen av bygget i verden (R334) venter til tiny er i gang og tar ett steg per bilde
{
  assert.deepEqual(R.settlePace({ t: 0 }), { make: false, steps: 0 }, 'ikke i bildet der PRØV starter');
  assert.deepEqual(R.settlePace({ t: R.R346.settleAt }), { make: true, steps: 0 }, 'lages etter 0,75 s, i et eget bilde uten steg');
  assert.deepEqual(R.settlePace({ t: 3, made: true }), { make: false, steps: 1 }, 'ett steg per bilde');
  const off = R.settlePace({ on: false, t: 0, k: 3 }); assert.equal(off.make, true, 'av: lages straks (som før)');
  assert.equal(R.settlePace({ on: false, made: true, k: 3 }).steps, 3, 'av: tre steg per bilde (som før)');
  // 90 steg fra 0,75 s med ett per bilde er ferdige ved 2,25 s (lenge før en last kommer over)
  let t = 0, made = false, steps = 0, doneAt = null; for (let i = 0; i < 600 && doneAt === null; i++) { t += 1 / 60; const p = R.settlePace({ t, made }); if (p.make) made = true; steps += p.steps; if (steps >= 90) doneAt = t; }
  assert.ok(doneAt !== null && doneAt < 2.4, `ferdig ved ${doneAt?.toFixed(2)} s`);
}

// 2) samme resultat: settleren gir nøyaktig det samme med ett steg per bilde (R346) som alt på én gang (alle Bygglab-stedenes referansebygg)
{
  const L = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')); let checked = 0;
  for (const site of L.build.sites) {
    if (!site.ref?.placed?.length) continue; const def = { site, placed: site.ref.placed, links: site.ref.links || [] };
    const whole = settledPlaced(def, { strength: 1 }), s = createSettler(def, { strength: 1 }); let frames = 0;
    while (!s.step(R.R346.settleK)) frames++;
    assert.equal(JSON.stringify(s.result()), JSON.stringify(whole), site.id); assert.ok(frames >= s.steps - 2, `${site.id}: ett steg per bilde`);
    checked++;
  }
  assert.ok(checked >= 4, `minst fire steder sjekket (${checked})`);
}

// 3) oppvarming av fysikken i byggeskjermen: én gang per økt, først etter 0,6 s i ro, i små biter
{
  const J = R.JITWARM;
  assert.equal(R.jitWarmPace({ idle: 0.1, parts: 10 }).make, false, 'ikke straks');
  assert.equal(R.jitWarmPace({ idle: J.idle, parts: 1 }).make, false, 'ikke for et nesten tomt bygg');
  assert.equal(R.jitWarmPace({ idle: J.idle, parts: 10 }).make, true, 'etter 0,6 s i ro');
  let steps = 0, done = false, n = 0; while (!done && n++ < 100) { const p = R.jitWarmPace({ idle: 1, made: true, steps, parts: 10 }); assert.ok(p.steps <= J.k, 'høyst k steg per bilde'); steps += p.steps; done = p.done; }
  assert.equal(steps, J.steps, `${J.steps} steg i alt`); assert.ok(n <= Math.ceil(J.steps / J.k) + 1);
  assert.equal(R.jitWarmPace({ on: false, idle: 5, parts: 10 }).make, false, 'av: ingen oppvarming');
  assert.equal(R.jitWarmPace({ done: true, idle: 5, parts: 10 }).make, false, 'bare én gang');
}

// 4) fasene og kravene i målingen
{
  const f = (i, js, o = {}) => ({ i, js, run: true, c3: true, ev: [], prog: 0, comp: 0, ...o });
  const fr = [f(-2, 2, { pre: true, run: false, c3: false }), f(-1, 3, { pre: true, run: false, c3: false })];
  for (let i = 0; i < 200; i++) fr.push(f(i, i === 100 ? 40 : 10, i === 100 ? { ev: ['bro_brudd: st1 (tear) nr 1'] } : {}));
  for (let i = 200; i < 220; i++) fr.push(f(i, 3, { run: false, c3: false }));
  const ph = R.phaseOf(fr);
  assert.equal(ph[0], 'byggeskjerm'); assert.equal(ph[2], 'start'); assert.equal(ph[2 + 40], 'last på'); assert.equal(ph[2 + 100], 'første brudd'); assert.equal(ph[2 + 150], 'kollaps'); assert.equal(ph[2 + 210], 'etter prøven');
  const res = R.phaseReport(fr, hitchStats);
  assert.equal(res.summary.breaks, 1); assert.equal(res.summary.near.js33, 1); assert.equal(res.summary.prov.js50, 0);
  assert.deepEqual(R.checkR346(res), [], 'ett bilde over 33 ms rundt bruddet er innenfor (færre enn 3)');
  const bad = fr.map((q) => (q.i >= 101 && q.i <= 103 ? { ...q, js: 36 } : q)); assert.ok(R.checkR346(R.phaseReport(bad, hitchStats)).some((m) => /over 33 ms rundt brudd/.test(m)), '4 bilder over 33 ms rundt bruddet = feil');
  const b50 = fr.map((q) => (q.i === 5 ? { ...q, js: 60 } : q)); assert.ok(R.checkR346(R.phaseReport(b50, hitchStats)).some((m) => /over 50 ms/.test(m)), 'et bilde over 50 ms i PRØV = feil');
  const sh = fr.map((q) => (q.i === 210 ? { ...q, prog: 1, comp: 2 } : q)); assert.ok(R.checkR346(R.phaseReport(sh, hitchStats)).some((m) => /nye shadere/.test(m)), 'ny shader rett etter prøven = feil');
  assert.ok(R.checkR346(R.phaseReport(fr.filter((q) => !q.ev.length), hitchStats)).some((m) => /ingen brudd/.test(m)));
  assert.match(R.phaseLine(res.phases[1]), /^start/);
}

// 5) koblingen: build.js bruker tempoet, hopper over første fysikksteg, forvarmer broen i verden skjult; main.js har admin-valget; index.html laster modulen
{
  const b = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), m = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), h = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(b, /from '\.\/build_r346_logic\.js'/);
  assert.match(b, /settlePace\(\{ on: R346\.on/, 'settleTick følger R346-tempoet');
  assert.match(b, /if \(simSkip > 0\) \{ simSkip--; return; \}/, 'ingen fysikksteg i bildet der PRØV trykkes');
  assert.match(b, /simSkip = R346\.on \? 1 : 0/);
  assert.match(b, /wm\.name = 'r346-forvarm'/, 'skjult bit med materialet til broen i verden');
  assert.match(b, /jitWarmTick\(dt\); wzStep\(dt\); stepSim\(dt\)/, 'oppvarming i byggeskjermen');
  assert.match(m, /fl\('r346', 'admin'/, 'admin-valg i SETTINGS');
  assert.match(m, /R346\.on = store\.get\('tlm\.r346', true\) !== false/);
  assert.ok(m.indexOf("R346.on = store.get('tlm.r346'") < m.indexOf('const bld = createBuildMode('), 'valget leses før byggemodusen lages (forvarmingen avgjøres der)');
  assert.match(h, /'build_r346_logic'/, 'modulen i files i index.html');
  assert.ok(fs.existsSync(new URL('./tools/live_r346_hakk.cjs', import.meta.url)), 'målingen kan kjøres igjen');
}

console.log('test_r346: ok');

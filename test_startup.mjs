// node test_startup.mjs: R403/R404, startspråk, «Reduser bevegelse», vanlig glass på mobil og minst 13 px tekst
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { glassT } from './perf2_logic.js';
import { startLang, hasPlayed, motionDefaults } from './startup_logic.js';
for (const l of ['nb-NO', 'nn', 'no', 'sv-SE', 'da']) assert.deepEqual(startLang({ languages: [l] }), { lang: 'nb', save: true }, l);
for (const l of ['en-US', 'de', 'fr-FR', 'nl']) assert.equal(startLang({ languages: [l, 'nb'] }).lang, 'en', l);
assert.deepEqual(startLang({ stored: 'nb', languages: ['en'] }), { lang: 'nb', save: false }, 'eget valg går foran');
assert.equal(startLang({ languages: ['en'], keys: ['tlm.cleared'] }).lang, 'nb', 'den som har spilt før, får ikke nytt språk'); assert.equal(startLang({}).lang, 'nb');
assert.ok(hasPlayed(['tlm.progress.bad']) && !hasPlayed(['tlm.platform', 'x']));
assert.deepEqual(motionDefaults(true), { introSweep: false, shake: 0, cine: false, cine3d: 'off', wizard: false }); assert.equal(motionDefaults(false).cine3d, 'on');
const m = fs.readFileSync('main.js', 'utf8'), h = fs.readFileSync('index.html', 'utf8');
assert.ok(/prefers-reduced-motion:reduce/.test(m) && /prefers-reduced-motion:reduce/.test(h) && h.includes("'startup_logic'"));
for (const f of ['main.js', 'props.js']) for (const x of fs.readFileSync(f, 'utf8').matchAll(/transmission: ([^,}]+)/g)) assert.ok(/^glassT\(/.test(x[1]), `${f}: ${x[0]} (glass med transmission tegner rommet to ganger på mobil)`);
// minst 13 px i alt spilleren leser. Unntak: tall i små runde merker, tastenavn på PC og PRØVEBENK (bare admin)
const small = /font(?:-size)?:[^;}"'`]*?\b(?:[5-9]|1[0-2])(?:\.\d+)?px/g, okay = /qbadge|#qcnt|data-k\]::before|badge|\.tbn\{/;
for (const f of ['index.html', ...fs.readdirSync('.').filter((x) => /\.js$/.test(x) && x !== 'bench_view.js')]) fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => { for (const x of l.matchAll(small)) assert.ok(okay.test(l.slice(Math.max(0, x.index - 260), x.index)), `${f}:${i + 1}: ${x[0]}`); });
assert.equal(glassT(0.6, true), 0); assert.equal(glassT(0.6, false), 0.6);
console.log('test_startup ok');

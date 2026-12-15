// R261: Dagens bro (ren logikk)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DAILY, dayKey, validKey, dayNum, dailyOf, reqMet, doneToday, streakNow, afterPass, startedToday, markStarted, shareText } from './dagens_logic.js';

assert.equal(dayKey(new Date(2026, 11, 5)), '2026-12-05'); assert.ok(validKey('2026-12-05')); assert.ok(!validKey('5.12.2026')); assert.ok(!validKey(null));
assert.equal(dayNum('2026-12-15') - dayNum('2026-12-14'), 1); assert.equal(dayNum('2027-01-01') - dayNum('2026-12-31'), 1, 'årsskifte'); assert.ok(Number.isNaN(dayNum('tull')));
assert.equal(dailyOf('tull'), null);
// samme dato gir samme svar; stedene finnes i Byggeskolen
const lvl = fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8');
for (const id of DAILY.sites) { assert.ok(lvl.includes(`"id": "${id}"`) || lvl.includes(`"id":"${id}"`), `${id} finnes i bygglab`); assert.ok(DAILY.names[id], `${id} har navn`); }
const i18n = fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8'); for (const k of Object.values(DAILY.names)) assert.ok(i18n.includes(`'lab.name.${k}'`), `lab.name.${k} finnes`);
const seen = new Set(), reqs = new Set(); let prev = null;
for (let i = 0; i < 400; i++) {
  const d = new Date(2026, 11, 1 + i), k = dayKey(d), a = dailyOf(k), b = dailyOf(k);
  assert.deepEqual(a, b, 'lik for samme dato'); assert.ok(DAILY.sites.includes(a.site)); assert.equal(a.n, DAILY.sites.indexOf(a.site) + 1);
  assert.notEqual(a.site, prev, `ikke samme sted to dager på rad (${k})`); prev = a.site; seen.add(a.site); reqs.add(a.req);
  if (a.req === 'convoy') assert.ok(DAILY.convoyOk.includes(a.site), 'kolonne bare der den er prøvd');
  if (a.req === 'wood') assert.ok(DAILY.woodOk.includes(a.site), 'bare tre bare der det er prøvd');
}
assert.equal(seen.size, DAILY.sites.length, 'alle steder kommer i løpet av et år'); assert.deepEqual([...reqs].sort(), ['convoy', 'stars2', 'stars3', 'wood'], 'alle fire kravene kommer i løpet av et år'); for (const r of reqs) assert.ok(i18n.includes(`'daily.req.${r}'`), `tekst for ${r}`);
// krav
assert.ok(reqMet('stars2', { stars: 2 })); assert.ok(!reqMet('stars2', { stars: 1 })); assert.ok(!reqMet('stars2', { stars: 3, over: true }), 'over budsjett teller ikke');
assert.ok(reqMet('stars3', { stars: 3 })); assert.ok(!reqMet('stars3', { stars: 2 }));
assert.ok(reqMet('wood', { stars: 1, mats: ['wood', 'wood'] })); assert.ok(!reqMet('wood', { stars: 3, mats: ['wood', 'steel'] })); assert.ok(!reqMet('wood', { stars: 3, mats: [] })); assert.ok(!reqMet('wood', { stars: 3 })); assert.ok(!reqMet('wood', { stars: 3, mats: ['wood'], over: true }));
assert.ok(reqMet('convoy', { load: 'convoy', stars: 1 })); assert.ok(!reqMet('convoy', { load: 'car', stars: 3 })); assert.ok(!reqMet('stars2', null));
// rekke
let s = null; assert.equal(streakNow(s, '2026-12-15'), 0); assert.ok(!doneToday(s, '2026-12-15'));
s = afterPass(s, '2026-12-15', { cost: 9, stars: 2, parts: 5 }); assert.equal(s.streak, 1); assert.ok(doneToday(s, '2026-12-15')); assert.equal(s.res.cost, 9);
s = afterPass(s, '2026-12-15', { cost: 7, stars: 3, parts: 4 }); assert.equal(s.streak, 1, 'samme dag teller én gang'); assert.equal(s.res.cost, 7, 'beste resultat beholdes');
s = afterPass(s, '2026-12-15', { cost: 12, stars: 2 }); assert.equal(s.res.cost, 7);
s = afterPass(s, '2026-12-16', { cost: 5, stars: 3 }); assert.equal(s.streak, 2); assert.equal(streakNow(s, '2026-12-17'), 2, 'rekken står til dagen etter');
assert.equal(streakNow(s, '2026-12-18'), 0, 'en dag uten bro bryter rekken');
s = afterPass(s, '2026-12-19', { cost: 5, stars: 3 }); assert.equal(s.streak, 1); assert.equal(s.best, 2, 'beste rekke huskes');
assert.equal(streakNow({ last: 'tull', streak: 9 }, '2026-12-19'), 0); assert.equal(streakNow('ødelagt', '2026-12-19'), 0);
s = markStarted(s, '2026-12-20'); assert.ok(startedToday(s, '2026-12-20')); assert.ok(!startedToday(s, '2026-12-21')); assert.equal(s.streak, 1, 'start rører ikke rekken');
// deling: ingen personopplysninger, bare dato, sted, resultat og kode
const t = shareText({ key: '2026-12-15', title: 'Dagens bro', site: 'Sted 8: Materialer', req: 'minst ★★', cost: 7, stars: 3, streak: 4, code: 'TLM1.abc' });
assert.equal(t, 'Dagens bro 2026-12-15\nSted 8: Materialer · minst ★★\n★★★ · 7 · 🔥4\nTLM1.abc'); assert.ok(!/@/.test(t));
assert.equal(shareText({ key: 'k', title: 'T', site: 'S', req: 'R', stars: 2, streak: 1 }), 'T k\nS · R\n★★');
// koblet inn: modul i index.html, knapp på hovedmenyen, innstilling og logging
const idx = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'), main = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
assert.ok(idx.includes("'dagens_logic'"), 'dagens_logic i index.html'); assert.ok(main.includes('id="mDaily"'), 'knapp på hovedmenyen'); assert.ok(main.includes("fl('menudaily'"), 'innstilling'); assert.ok(/logEv\('dagens'/.test(main), 'logges');
console.log('test_dagens: ok');

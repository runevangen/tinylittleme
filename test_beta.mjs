// R322: BETA 1 og BETA 2 (Byggeskolens sted 8 og 16) har navn og en gyldig dato for siste endring, og datoen er ikke eldre
// enn siste CHANGELOG-linje som nevner stedene (lab8/lab16, sted 8/16, BETA), så den huskes oppdatert.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BETA_SITES } from './beta_data.js';
import * as B from './beta_logic.js';
import { CHANGES } from './changes_data.js';
import { nameInfo } from './buildname_logic.js';
import { BRO_DEF } from './build_bridge.js';
import { QUICK_SITE, QUICK_SITE16 } from './byggeskole_logic.js';

const rd = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
// data: begge betastedene, navn og gyldig dato
assert.deepEqual(B.BETA_IDS, ['lab8', 'lab16']);
assert.equal(BETA_SITES.lab8.name, 'BETA 1'); assert.equal(BETA_SITES.lab16.name, 'BETA 2');
assert.equal(QUICK_SITE, 'lab8'); assert.equal(QUICK_SITE16, 'lab16');
const lab = JSON.parse(rd('levels/bygglab.level.json')), ids = lab.build.sites.map((s) => s.id);
for (const id of B.BETA_IDS) {
  const b = BETA_SITES[id];
  assert.ok(ids.includes(id), `${id} finnes i Byggeskolen`);
  assert.ok(typeof b.name === 'string' && /^BETA \d$/.test(b.name), `${id}: navn`);
  assert.ok(B.validDate(b.date), `${id}: gyldig dato (${b.date})`);
}
// datoen er ikke eldre enn siste CHANGELOG-linje som nevner betastedene (versjon -> dato via NYTT-radene)
const v = B.lastBetaVersion(rd('CHANGELOG.md')); assert.ok(v, 'CHANGELOG nevner betastedene');
const vd = B.versionDate(CHANGES, v); assert.ok(B.validDate(vd), `dato for v${v}`);
for (const id of B.BETA_IDS) assert.ok(BETA_SITES[id].date >= vd, `${id}: datoen ${BETA_SITES[id].date} er eldre enn siste endring i CHANGELOG (v${v}, ${vd}): oppdater beta_data.js`);

// logikk
assert.equal(B.validDate('2026-12-19'), true); assert.equal(B.validDate('2026-02-30'), false); assert.equal(B.validDate('19.12.2026'), false); assert.equal(B.validDate(''), false);
assert.equal(B.shortDate('2026-12-19'), '19.12'); assert.equal(B.shortDate('2026-03-05'), '5.03'); assert.equal(B.shortDate('2026-12-19', 'en'), 'Dec 19'); assert.equal(B.shortDate('tull'), '');
assert.equal(B.isBeta('lab8'), true); assert.equal(B.isBeta('lab9'), false); assert.equal(B.isBeta(undefined), false); assert.equal(B.isBeta('toString'), false);
assert.equal(B.betaSiteName('lab8', 'Materialer'), 'BETA 1 · Materialer');
assert.equal(B.betaSiteName('lab16', 'Langt spenn', { date: true }), `BETA 2 · ${B.shortDate(BETA_SITES.lab16.date)} · Langt spenn`);
assert.equal(B.betaSiteName('lab3', 'Vippe', { date: true }), 'Vippe', 'andre steder uendret');
assert.deepEqual(B.betaMenu('lab16', 'en'), { name: 'BETA 2', date: B.shortDate(BETA_SITES.lab16.date, 'en') });
assert.equal(B.betaMenu('lab3').name, '');
assert.equal(B.lastBetaVersion('# x\n- **2.5** – noe annet\n- **2.4** – sted 8 endret\n- **2.3** – lab16'), '2.4');
assert.equal(B.lastBetaVersion('- **2.5** – BETA 2 fikk ny last'), '2.5'); assert.equal(B.lastBetaVersion('- **2.5** – sted 80'), '');
assert.equal(B.versionDate([{ version: '2.3', date: '2026-01-01' }, { version: '2.10', date: '2026-02-01' }, { version: '2.4', date: '2026-01-05' }], '2.4'), '2026-01-05');
// toppraden: «8/16 BETA 1 · Materialer» (datoen står i stjernelinja stående / kostnadsplaten liggende), ingen ord kuttes
const top = nameInfo({ n: 8, of: 16, name: B.betaSiteName('lab8', 'Materialer'), id: 'lab8', levelId: 'bygglab' });
assert.equal(top.short, '8/16 BETA 1 · Materialer'); assert.equal(top.line, 'bygglab/lab8 · 8/16 BETA 1 · Materialer');
assert.equal(B.betaTag('lab16'), `BETA 2 · ${B.shortDate(BETA_SITES.lab16.date)}`); assert.equal(B.betaTag('lab2'), '');
assert.match(rd('buildux_view.js'), /info\.betaDate/); assert.match(rd('buildux_land_view.js'), /bxpbeta/); assert.match(rd('buildux_classic_view.js'), /info\.betaDate/);
// Bro-modus virker som før
assert.deepEqual(BRO_DEF.sites, ['*']);   // R361: Bro på alle steder i rutenettet
// koblingene: hovedmenyen og byggeskjermen bruker dataene, ikke faste tekster
const main = rd('main.js'), build = rd('build.js'), html = rd('index.html');
assert.match(main, /betaBtn\('mLab8', QUICK_SITE,/); assert.match(main, /betaBtn\('mLab16', QUICK_SITE16,/); assert.match(main, /fl\('menubetadate', 'spill'/);
assert.match(main, /logEv\('byggeskole', `BETA 1 trykket/);
assert.match(build, /function labNm\(s, date = false\) \{ return betaSiteName\(/); assert.doesNotMatch(build, /T\(labNameKey\(active\)\)/);
assert.ok(!/19\.12/.test(main.split('betaBtn = ')[1].split('\n')[0]), 'datoen står ikke fast i UI-koden');
assert.match(html, /'beta_data', 'beta_logic'/);
assert.match(rd('docs/NIVAER.md'), /beta_data\.js/);
assert.match(build, /stageLockedFor = \(site\) => [^\n]*!\(lab && isBeta\(site\.id\)\)/, 'R344: BETA-stedene er aldri låst');
console.log('test_beta: OK');

// R236: «Lite tekst» i byggeskjermen: logikk (ordene bak (i), chipen, ikoner), valget i SETTINGS, delt kode og tekster.
// Ekte layout (iPhone 14, Byggeskolen Bro og Trapp, Hyllebroen): tools/live_buildlite.cjs (Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './buildlite_logic.js';
import { liteCss, steelSvg, copySvg } from './buildlite_view.js';

assert.ok(L.LITE.touch >= 44 && L.LITE.iBtn >= 44, 'treffflater minst 44 px');
// (2) ordene vises bare i begynnelsen, ellers bak (i)
assert.equal(L.liteWords({ lite: false, laid: true }), true, 'av: alltid ord');
assert.equal(L.liteWords({ lite: true, laid: false }), true, 'i begynnelsen vises ordene');
assert.equal(L.liteWords({ lite: true, laid: true }), false, 'etter første stav skjules de');
let s = L.liteInit();
s = L.liteNext(s, { type: 'rods', n: 0 }); assert.equal(s.laid, false);
s = L.liteNext(s, { type: 'rods', n: 1 }); assert.equal(s.laid, true);
assert.equal(L.liteNext(s, { type: 'rods', n: 0 }).laid, true, 'ordene kommer ikke tilbake når staver fjernes (samme økt)');
s = L.liteNext(s, { type: 'toggle' }); assert.equal(s.open, true); assert.equal(L.liteNext(s, { type: 'outside' }).open, false); assert.equal(L.liteNext(s, { type: 'toggle' }).open, false);
// (3) chipen vises kort ved valg
assert.equal(L.chipShown({ lite: true, selAt: 10, now: 11 }), true); assert.equal(L.chipShown({ lite: true, selAt: 10, now: 10 + L.LITE.chipSecs + 0.1 }), false);
assert.equal(L.chipShown({ lite: false, selAt: 10, now: 11 }), false); assert.equal(L.chipShown({ lite: true, selAt: null, now: 11 }), false);
assert.equal(L.chipAlpha({ selAt: 10, now: 11 }), 1); assert.ok(L.chipAlpha({ selAt: 10, now: 10 + L.LITE.chipSecs - 0.1 }) < 0.5);
assert.deepEqual(L.chipText({ len: 3.5355, cost: 2 }), { len: '3,54', cost: '2' }, 'lengde med komma, poeng som tall');
assert.equal(L.plusText(2), '+2'); assert.equal(L.plusText(2, '1/2'), '+2 1/2'); assert.ok(!/poeng/i.test(L.plusText(4, '1/2')), 'ordet poeng er borte');
// (4) MÅL n blir et flagg med tallet
assert.equal(L.markLabel(true, 'MÅL', 8), '8'); assert.equal(L.markLabel(false, 'MÅL', 8), 'MÅL 8');
// (i)-teksten: steg, hjelp og forklaring uten tomme linjer
assert.equal(L.helpText({ step: 'A', hint: '', legend: 'C' }), 'A\nC');
// delt flagg
L.setLiteOn(true); assert.equal(L.isLite(), true); L.setLiteOn(false); assert.equal(L.isLite(), false);
assert.match(L.liteLog('på'), /lite tekst/);
// CSS og ikoner
const css = liteCss(); assert.match(css, /\.litei\{[^}]*width:48px;height:48px/); assert.match(css, /\.rolebtn b\{display:none\}/); assert.match(css, /orientation:landscape/);
assert.match(css, /\.hint,#bld\.lite:not\(\.litewords\) \.bhstep\{display:none!important\}/);
assert.match(steelSvg(), /<svg/); assert.match(copySvg(), /<svg/);
// (5) valget i ⚙ Bygging, dokumentert; tekster på begge språk; modulene i index.html; delt kode
const main = fs.readFileSync('main.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8'), doc = fs.readFileSync('docs/INNSTILLINGER.md', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), i18n = fs.readFileSync('i18n.js', 'utf8');
assert.match(main, /fl\('buildlite', 'bygging',/); assert.match(main, /store\.get\('tlm\.buildlite', true\)/); assert.match(st, /buildlite:/); assert.match(doc, /`buildlite`/);
assert.match(idx, /'buildlite_logic', 'buildlite_view'/);
for (const k of ['lite.aria', 'lite.legend']) assert.equal((i18n.match(new RegExp(`'${k.replace('.', '\\.')}'`, 'g')) || []).length, 2, k + ' på norsk og engelsk');
assert.ok(!/\b(trykk|tast)\b.*\[A-Z\]\b/i.test(i18n.match(/'lite\.legend': '[^']*'/)[0]), 'ingen taster i forklaringen');
for (const f of ['build.js', 'grid_view.js', 'grid_swap_view.js', 'grid_mirror_view.js', 'grid_truss_view.js', 'build_flag_view.js']) assert.match(fs.readFileSync(f, 'utf8'), /buildlite_/, f + ' bruker den delte modulen');
const bd = fs.readFileSync('build.js', 'utf8'); assert.match(bd, /createLite\(/); assert.match(bd, /liteCss\(\)/); assert.match(bd, /lite\.frame\(\)/); assert.match(bd, /getLite = \(\) => true/);
// aria-label på ikonene (ordene er skjult)
assert.match(fs.readFileSync('build_roles_view.js', 'utf8'), /f\.setAttribute\('aria-label'/); assert.match(fs.readFileSync('grid_mirror_view.js', 'utf8'), /cb\.setAttribute\('aria-label'/); assert.match(fs.readFileSync('grid_swap_view.js', 'utf8'), /sw\.aria'\) \+ \(lt/);
console.log('test_buildlite: ok');

// R230: (i)-knapp for «Største belastning» og fjernede FRA/TIL-merker i byggeskjermen: logikk, CSS, tekster og delt kode.
// Ekte layout (iPhone 14, Bygglab Bro og Trapp): tools/live_peakinfo.cjs (Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './peakinfo_logic.js';
import { peakInfoCss } from './peakinfo_view.js';

assert.ok(L.PK.touch >= 48, 'treffflate minst 48 px');
// (3) vises bare når prøven er ferdig og det finnes tekst
assert.equal(L.pkShown({ done: true, enabled: true, text: 'Største belastning: tre 3,5' }), true);
assert.equal(L.pkShown({ done: false, enabled: true, text: 'x' }), false, 'ikke under prøven');
assert.equal(L.pkShown({ done: true, enabled: true, text: '' }), false, 'ingen tekst, ingen knapp');
assert.equal(L.pkShown({ done: true, enabled: false, text: 'x' }), false, 'valget «største belastning» av');
// (2) trykk åpner, nytt trykk lukker, trykk utenfor lukker, ny tekst lukker
let s = L.pkInit();
assert.equal(L.pkNext(s, { type: 'toggle' }).open, false, 'uten tekst er det ingenting å åpne');
s = L.pkNext(s, { type: 'text', text: 'A' }); s = L.pkNext(s, { type: 'toggle' }); assert.equal(s.open, true);
assert.equal(L.pkNext(s, { type: 'text', text: 'A' }), s, 'samme tekst endrer ingenting');
assert.equal(L.pkNext(s, { type: 'toggle' }).open, false); assert.equal(L.pkNext(s, { type: 'outside' }).open, false);
assert.equal(L.pkNext(s, { type: 'text', text: 'B' }).open, false, 'ny prøve lukker boblen');
assert.match(L.pkLog(true, 'Største belastning: tre'), /åpnet/); assert.match(L.pkLog(false, ''), /lukket/);
// CSS: hjørne nede til venstre, 48 px, ikke over brettet; egen plass i liggende
const css = peakInfoCss();
assert.match(css, /\.pkinfo\.on\{[^}]*width:48px;height:48px/); assert.match(css, /\.pkbub\.on\{[^}]*max-width:min\(300px/); assert.match(css, /orientation:landscape/);
// tekster på begge språk, ingen taster, delt kode, modul i index.html, FRA/TIL borte fra byggeskjermen
const i18n = fs.readFileSync('i18n.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), bd = fs.readFileSync('build.js', 'utf8');
assert.equal((i18n.match(/'pk\.aria'/g) || []).length, 2, 'pk.aria på norsk og engelsk');
assert.match(idx, /'peakinfo_logic', 'peakinfo_view'/);
assert.match(bd, /createPeakInfo\(/); assert.match(bd, /peakInfoCss\(\)/); assert.match(bd, /pki\.sync\(/);
assert.ok(!/function drawSpanTags/.test(bd) && !/drawSpanTags\(/.test(bd), 'FRA/TIL-merkene er fjernet fra byggeskjermen');
assert.ok(!/setHint\(simText\(\) \+ \(gSum/.test(bd), 'belastningsteksten står ikke lenger i hintet');
assert.ok(!/q\.y - 46/.test(bd), 'den gule boblen over broen er fjernet');
assert.ok(/#bld:has\(\.pkinfo\.on\) \.hint\{padding-left:calc\([^}]*\+ \d+px\);padding-right:/.test(css), 'R288: linja øverst får luft på begge sider når (i) vises, så den ikke starter bak knappen');
console.log('test_peakinfo: ok');

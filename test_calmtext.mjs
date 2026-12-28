// node test_calmtext.mjs: R419, instrukser bare når spilleren ber om dem; ⓘ blinker etter 20 s; oppdraget krymper
import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as C from './calmtext_logic.js';
import { compose, panelModel, createQueue, push, PRIO } from './topband_logic.js';
import { liteWords, helpText } from './buildlite_logic.js';
import { showRoadTag } from './roadhint_logic.js';
import { DICT_KEYS } from './i18n.js';
// blink: først etter 20 s, ikke på Ekspert, og klokka begynner på nytt når spilleren har åpnet ⓘ
const a = C.createAsk();
assert.equal(C.askBlink(a, 1e6, { stallMs: 19999 }), false); assert.equal(C.askBlink(a, 1e6, { stallMs: 20000 }), true); assert.equal(C.askBlink(a, 1e6, { on: false, stallMs: 9e4 }), false);
C.askTap(a, 1e6); assert.equal(C.askBlink(a, 1e6 + 5000, { stallMs: 9e4 }), false); assert.equal(C.askBlink(a, 1e6 + 20000, { stallMs: 9e4 }), true);
C.setCalmText(false); assert.equal(C.askBlink(a, 2e6, { stallMs: 9e4 }), false); C.setCalmText(true);
// byggeskjermen: ny del, PRØV og lukket skjerm nullstiller
const b = C.createAsk(); let t = 0, st = 0; const run = (ms, o) => { for (const e = t + ms; t < e;) { t += 100; st = C.askStall(b, t, o); } return st; };
assert.ok(run(21000, { sig: 'x|0' }) >= 20000); assert.ok(run(100, { sig: 'x|1' }) === 0); assert.ok(run(9000, { sig: 'x|1', busy: true }) === 0); assert.ok(run(5000, { sig: 'x|1' }) >= 4900); t += 6000; assert.equal(C.askStall(b, t, { sig: 'x|1' }), 0);
// oppdraget: 6 s, så ikon; nytt mål viser det igjen; telling og neste hylle gjør det ikke
const s = C.createBrief(), g = (key, src = 'goal') => ({ icon: '🔨', text: key, key, src });
assert.equal(C.stepBrief(s, 0, g('bro')).full, true); assert.equal(C.stepBrief(s, 5999, g('bro')).full, true);
let r = C.stepBrief(s, 6000, g('bro')); assert.equal(r.full, false); assert.equal(C.briefLine(r), '🔨');
r = C.stepBrief(s, 7000, g('bro'), true); assert.equal(C.briefLine(r), '🔨 bro', 'trykk på ikonet viser teksten');
assert.equal(C.stepBrief(s, 8000, g('smuler 1/5')).full, true); assert.equal(C.stepBrief(s, 15000, g('smuler 2/5')).full, false);
assert.equal(C.stepBrief(s, 16000, g('hylle', 'route')).full, true); assert.equal(C.stepBrief(s, 23000, g('kasse', 'route')).full, false); assert.equal(C.stepBrief(s, 23000, null), null);
// båndet: bare ett oppdrag, og farer går foran
const q = createQueue(), ctx = { calm: true, nextText: 'NESTE', goalHead: 'mål', levelLabel: 'Nivå 1', nextAng: 0.5 };
let c = compose(q, { ...ctx, brief: { text: '🔨', full: false } }, 0); assert.ok(c.mini && c.text === '🔨' && c.arrow === 0.5); assert.equal(compose(q, ctx, 0).kind, 'rest'); assert.equal(compose(q, { ...ctx, calm: false }, 0).text, 'NESTE');
push(q, { id: 'boss', prio: PRIO.danger, text: 'FARE', ttl: 5, kind: 'danger' }, 0); assert.equal(compose(q, { ...ctx, brief: { text: '🔨' } }, 1).text, 'FARE');
// R420: panelet: brett, delmål og én linje; ingen svar, tellinger eller «NESTE»
const pc = { ...ctx, version: '1', nextAction: 'Hopp opp', goals: [{ text: 'a', active: true }], send: 'x', reply: 'y', counts: ['z'] };
assert.deepEqual(panelModel(pc).map((x) => x.k), ['head', 'goals', 'do']); assert.equal(panelModel(pc)[2].text, 'Hopp opp'); assert.deepEqual(panelModel({ ...pc, goals: [], nextAction: '' }).map((x) => x.text).slice(1), ['NESTE']);
// byggeskjermen: ingen ord av seg selv, men alt ligger bak ⓘ
assert.equal(liteWords({ lite: true, laid: false, calm: true }), false); assert.equal(showRoadTag({ fixedDeck: false, userRods: 0, calm: true }), false); assert.equal(helpText({ task: 'a', step: 'b', hint: 'c' }), 'a\nb\nc');
// koblingen
const m = fs.readFileSync('main.js', 'utf8'), bd = fs.readFileSync('build.js', 'utf8'), lv = fs.readFileSync('buildlite_view.js', 'utf8');
for (const x of [/fl\('calmtext', 'hjelp'/, /!isCalmText\(\) && !infoOpen/, /!isCalmText\(\) && !tb\.push\('guide'/, /askTap\(askS/, /helpNow\(\)/]) assert.ok(x.test(m), String(x));
assert.ok(/progress: \(\) =>/.test(bd) && /T\('grid\.roadGhost'\)/.test(bd)); assert.ok(/askBlink\(ask/.test(lv));
for (const f of ['buildlite_view.js', 'topband_view.js']) { const sec = +/ask ([\d.]+)s/.exec(fs.readFileSync(f, 'utf8'))?.[1]; assert.ok(sec >= 0.34, f + ': under tre blink i sekundet'); }
assert.ok(fs.readFileSync('index.html', 'utf8').includes("'calmtext_logic'")); for (const l of ['nb', 'en']) assert.ok(DICT_KEYS[l].includes('ct.now'));
console.log('test_calmtext ok');

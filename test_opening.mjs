// node test_opening.mjs: R401, åpningen som tegneserie (tre bilder, ett trykk)
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { openingPanels, figure, showOpening } from './opening_view.js'; import { makeT, DICT_KEYS } from './i18n.js';
for (const k of ['op.not', 'op.take', 'op.one', 'op.ohno', 'op.goal', 'op.go', 'op.a1', 'op.a2', 'op.a3']) for (const l of ['nb', 'en']) assert.ok(new Set(DICT_KEYS[l]).has(k), `${l} ${k}`);
const T = (k) => ({ 'op.not': 'IKKE', 'op.one': 'Bare én …', 'op.ohno': 'Å nei.' }[k] || k), p = openingPanels(T);
assert.equal(p.length, 3); assert.ok(p[0].includes('>IKKE<') && p[1].includes('Bare én …') && p[2].includes('Å nei.')); for (const s of p) assert.ok(/role="img" aria-label="op\.a\d"/.test(s) && !/NaN|undefined/.test(s));
assert.ok(openingPanels(() => '<b>"x').every((s) => !s.includes('<b>')), 'teksten renses');
assert.notEqual(figure(0, 0, 50, 'hi', 'redd'), figure(0, 0, 50, 'hi', 'x'), 'uttrykket byttes'); assert.ok(!figure(0, 0, 50, 'hi', 'redd').includes('M32 41 Q40 49'));
const cl = new Set(['hide']), btn = {}, el = { classList: { add: (c) => cl.add(c), remove: (c) => cl.delete(c) }, querySelector: () => btn }, doc = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } }; let n = 0;
showOpening(el, { T, doc, onDone: () => n++ }); assert.ok(cl.has('sop') && !cl.has('hide')); const ev = { stopPropagation() {}, preventDefault() {} }, go = btn.onclick; go(ev); go(ev); assert.equal(n, 1, 'ett trykk, én gang'); assert.ok(cl.has('hide') && !cl.has('sop'));
const m = fs.readFileSync('main.js', 'utf8'); assert.ok(/n === OPENING\.level \? showOpening\(\$\('story'\)/.test(m)); assert.ok(fs.readFileSync('index.html', 'utf8').includes("'opening_view'")); assert.ok(fs.readFileSync('opening_view.js', 'utf8').includes('prefers-reduced-motion'));
console.log('test_opening ok');

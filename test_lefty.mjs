// node test_lefty.mjs: R430 (fra Rune) «Bytt side»: stikka til høyre og TA, HOPP og GREP til venstre når du går. Alle knappene som er plassert mot høyre kant har en speilet regel, også liggende.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { LEFTY, stickHalf, flagSide, leftyKeys } from './lefty_logic.js'; import { makeT } from './i18n.js';
const html = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8');
assert.equal(LEFTY.def, false); assert.ok(stickHalf(100, 390, false) && !stickHalf(300, 390, false) && stickHalf(300, 390, true) && !stickHalf(100, 390, true)); assert.equal(flagSide(-0.7, false), -0.7); assert.equal(flagSide(-0.7, true), 0.7);
const ids = [...new Set([...html.matchAll(/#(btn(?:Jump|Grab|Carry|Center|Map|Fly|Tags|List|LightUp|LightDn))\b[^{}]*\{[^}]*right:max/g)].map((m) => m[1]))]; assert.ok(ids.length >= 8, ids.join());
const all = html.split('\n').filter((l) => l.includes('body.lefty')).join('\n'), land = all.split('\n').find((l) => l.includes('landscape')), port = all.replace(land, '');
for (const id of ['btnJump', 'btnGrab', 'btnCarry', 'btnCenter', 'btnMap', 'btnFly', 'btnTags', 'btnList', 'btnLightUp', 'btnLightDn']) assert.ok(new RegExp(`body\\.lefty #${id}\\b[^{}]*\\{[^}]*right:auto;left:max`).test(port), `${id}: speilet`);
assert.ok(/body\.lefty #stick\{left:auto;right:max/.test(port));
assert.ok(/body\.lefty #topband\{left:max\(122px/.test(fs.readFileSync('topband_view.js', 'utf8')), 'liggende: toppbåndet viker for knappene til venstre');
// liggende: samme avstand fra kanten som på vanlig side
for (const m of html.matchAll(/@media \(orientation:landscape\) and \(max-height:520px\)\{(#btn[^\n]*)/g)) for (const q of m[1].matchAll(/#(btn\w+),body\.mobile #\1\{right:max\((\d+)px/g)) assert.ok(new RegExp(`body\\.lefty #${q[1]}\\b[^{}]*\\{left:max\\(${q[2]}px`).test(land), `${q[1]}: liggende ${q[2]} px`);
for (const l of ['nb', 'en']) { const { T } = makeT(() => l), a = T(leftyKeys(true).move), b = T(leftyKeys(false).move); assert.ok(a !== b && !/^manual/.test(a), a); }
assert.ok(/venstre/.test(leftyKeys(true).drag) && fs.readFileSync('rest_text.js', 'utf8').includes(leftyKeys(true).drag), 'hintet finnes på engelsk'); assert.ok(/fl\('lefty', 'styring'/.test(main) && /stickHalf\(e\.clientX, innerWidth, lefty\)/.test(main));
assert.ok(fs.readFileSync('docs/INNSTILLINGER.md', 'utf8').includes('tlm.lefty')); assert.ok(!/lefty/.test(fs.readFileSync('build.js', 'utf8') + fs.readFileSync('buildux_view.js', 'utf8')), 'byggeskjermen er lik for alle');
console.log('ok test_lefty (Bytt side)');

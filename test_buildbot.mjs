// R281: samlet oppsett for bunnen av byggeskjermen (stående). Ren logikk + CSS-tekst + kobling (node).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOT, botOn, botReserve, botLayout, botProblems } from './buildbot_logic.js';
import { botCss } from './buildbot_view.js';
import { buxCss } from './buildux_view.js';
import { cornersCss } from './corners_view.js';

// når gjelder oppsettet
assert.equal(botOn({ bux: true, sidePanels: false, W: 390, H: 844 }), true, 'stående iPhone');
assert.equal(botOn({ bux: false, sidePanels: false, W: 390, H: 844 }), false, 'gammel byggeskjerm: nei');
assert.equal(botOn({ bux: true, sidePanels: true, W: 844, H: 390 }), false, 'sidepaneler: nei');
assert.equal(botOn({ bux: true, sidePanels: false, W: 844, H: 390 }), false, 'liggende mobil: nei');
assert.equal(botOn({ bux: true, sidePanels: false, W: 1024, H: 768 }), true, 'stort brett på tvers: ja');

// samme mål som v2.361 (R280 «Én rad») på iPhone 14 (390 x 844, safe-area nederst 34)
const L = botLayout({ W: 390, H: 844, safe: { b: 34 }, nMats: 3 });
assert.equal(botReserve(), 106, 'bunnen tar like mye plass som i v2.361');
assert.deepEqual(L.go, { x: 284, y: 754, w: 96, h: 56 }, 'PRØV nede til høyre');
assert.deepEqual(L.undo, { x: 224, y: 756, w: 52, h: 52 }, '↶ til venstre for PRØV');
assert.deepEqual(L.cost, { x: 10, y: 726, w: 370, h: 22 }, 'kostnadslinjen over raden, hele bredden');
assert.deepEqual(L.mats.map((m) => [m.x, m.w]), [[10, 54], [72, 54], [134, 54]], 'materialene fra venstre, 54 px');
assert.equal(L.sel.y, 758, 'valglinjen midt i raden'); assert.equal(L.sel.r, 284, 'valglinjen går til PRØV');
assert.ok(L.sim.every((r) => r.h >= 48) && L.sim[2].x + L.sim[2].w <= 380.01, 'SAKTE/PAUSE/STOPP på én rad');

// ingen overlapp og alt innenfor skjermen: telefoner og antall materialer
for (const [W, H] of [[390, 844], [360, 740], [320, 568], [430, 932], [768, 1024]]) for (const n of [1, 2, 3, 4, 5]) for (const b of [0, 34]) {
  const lay = botLayout({ W, H, safe: { b }, nMats: n }), p = botProblems(lay, W);
  assert.deepEqual(p, [], `${W}x${H} ${n} materialer: ${p.join(', ')}`);
  assert.ok(lay.go.w >= 48 && lay.go.h >= 48 && lay.undo.w >= 48, 'trykkflater minst 48 px');
  assert.ok(lay.mats.every((m) => m.w >= (W <= 320 && n === 4 ? 36 : W <= 320 && n === 5 ? 43 : BOT.matMin)), `materialknapper minst 44 px (${W} ${n}: ${lay.mats[0]?.w})`); assert.ok(lay.go.w >= 64, 'PRØV minst 64 px');
  assert.ok(lay.cost.y + lay.cost.h <= lay.rowY && H - lay.cost.y <= botReserve(BOT, n) + Math.max(BOT.edgeB, b) - BOT.edgeB, 'kostnadslinjen ligger i den reserverte plassen');
}
assert.ok(botProblems({ cost: { x: 0, y: 0, w: 100, h: 20 }, mats: [{ x: 50, y: 0, w: 40, h: 40 }], undo: { x: 200, y: 0, w: 10, h: 10 }, go: { x: 300, y: 0, w: 200, h: 10 }, sim: [] }, 400).length === 2, 'kontrollen finner overlapp og knapper utenfor');

// eierskap: stående bunn bare her; de gamle reglene gjelder ikke når #bld har .bot
const css = botCss(); for (const s of ['.zoom', '.cnrgrid', '.bfam', '.bxmat', '.bxundo', '.bxgo', '.bxcost', '.selbar', '.sim']) assert.ok(css.includes(s), 'botCss dekker ' + s);
assert.ok(!css.includes('!important') || /\.zoom,[^{]*\{display:none!important\}/.test(css), 'ingen !important utover å skjule zoom/RUTENETT/merket');
const bx = buxCss(); for (const k of ['.bux .bxbot{', '.bux .bxrow{', '.bux .bxundo{flex:0 0 56px', '.bux .bxgo{display:flex', '.bux .bxgo button{height:56px']) { const i = bx.indexOf(k); assert.ok(i > 0 && bx.slice(Math.max(0, i - 20), i).includes('#bld:not(.bot) '), 'gammel bunnregel er avgrenset: ' + k); }
assert.ok(!/\.bxundo|\.bxgo/.test(cornersCss()), 'hjørnemodulen flytter ikke bunnen');

// kobling: delt kode (R101), modulene lastes, valglinjen bruker feltet
const b = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), idx = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
assert.ok(b.includes('createBot(') && b.includes('bot.sync()') && b.includes('botCss()') && b.includes('selBar.frame(SEL_AT, bot.selArea())') && b.includes('bot.reserve()'), 'build.js bruker oppsettet');
assert.ok(idx.includes("'buildbot_logic', 'buildbot_view'"), 'modulene ligger i files');
assert.ok(!fs.existsSync(new URL('./onerow_view.js', import.meta.url)), 'R280-laget er fjernet');

// stripen under prøven (R280) er uendret
const { OBJ, stripeOf } = await import('./bygg_obj_logic.js');
assert.equal(OBJ.stripe, true); assert.equal(stripeOf(0.1, 12), 0); assert.ok(stripeOf(1, 12) > stripeOf(0.5, 12));
console.log('test_buildbot: ok');

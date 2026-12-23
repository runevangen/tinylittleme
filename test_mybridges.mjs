// node test_mybridges.mjs: R370 Mine broer: en bro som holder lagres på stedet, kan legges tilbake med ett trykk og angres, og skuffen er lik i Byggeskolen og på vanlige brett
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MYB, placeKey, sigOf, listOf, readAll, trim, saveBridge, removeBridge, gridOf, useBridge, thumbOf } from './mybridges_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRodTo, gUndo, siteHasGrid, gridStep } from './grid_logic.js';
import { isProgressKey, isNewGameKey, isExportKey, isSettingKey } from './storage_logic.js';
import { DICT_KEYS } from './i18n.js';
const userRods = (G) => G.rods.filter((r) => !r.deck);
const rd = (f) => fs.readFileSync(f, 'utf8');
const mem = () => { const m = {}; return { get: (k, d) => (k in m ? JSON.parse(m[k]) : d), set: (k, v) => { m[k] = JSON.stringify(v); } }; };
const sitesOf = (n) => { const L = JSON.parse(rd(`levels/${n}.level.json`)); return L.buildSites || L.build.sites; };
const siteL = sitesOf('bygglab').find((s) => s.id === 'lab8'), sites = [siteL, sitesOf('bro').find(siteHasGrid)];
for (const site of sites) {
  assert.ok(siteHasGrid(site), site.id); const mk = () => { const B = createBuild(site); setMode(B, 'grid'); return B; };
  const add = (B, du, mat = 'wood') => { const a = [...B.rg.nodes].filter((n) => n.deck || n.fixed).sort((p, q) => p.u - q.u)[du]; for (const [x, y] of [[1, 1], [0, 1], [1, 0], [-1, 1], [0, -1], [1, -1]]) { const s = gridStep(site), r = gAddRodTo(B, a.id, a.u + x * s, a.v + y * s, mat); if (r?.ok !== false && userRods(B.rg).length) return; } };
  const st = mem(), K = placeKey('x', site.id), A = mk(), C = mk(); assert.equal(saveBridge(st, K, A), null, 'tomt brett lagres ikke');
  add(A, 0); add(C, 0, 'steel'); C.rg.dbl = { w: 'smal', brace: 'x' }; assert.ok(userRods(A.rg).length && userRods(C.rg).length); assert.notEqual(sigOf(A.rg), sigOf(C.rg));
  assert.deepEqual([saveBridge(st, K, A, { stars: 2, cost: 7, parts: 1, date: '2026-12-23' }).added, saveBridge(st, K, C, { stars: 3, cost: 9 }).n], [true, 2]);
  const again = saveBridge(st, K, A, { stars: 1, cost: 7 }); assert.ok(!again.added && again.n === 2, 'samme bro to ganger er én'); assert.equal(listOf(st, K)[0].o, undefined); assert.equal(listOf(st, K)[0].st, 2, 'beste stjerner beholdes');
  assert.deepEqual(listOf(st, placeKey('x', 'annet')), [], 'bare broene fra dette stedet');
  // legg C over A: bredden følger med, og ett ANGRE gir A tilbake
  const sa = sigOf(A.rg), eC = listOf(st, K).find((e) => e.st === 3); assert.ok(useBridge(A, eC)); assert.equal(sigOf(A.rg), sigOf(C.rg)); assert.deepEqual(A.rg.dbl, { w: 'smal', brace: 'x' }); assert.ok(A.placed.length >= 1); assert.ok(gUndo(A)); assert.equal(sigOf(A.rg), sa);
  const t = thumbOf(gridOf(site, eC)); assert.ok(t.lines.length >= 1 && t.lines.every((l) => [l.x1, l.x2].every((x) => x >= 0 && x <= t.w) && [l.y1, l.y2].every((y) => y >= 0 && y <= t.h)), 'bildet holder seg i ramma'); assert.ok(t.ends.length >= 1); assert.equal(t.lines.some((l) => l.deck), !!C.rg.deck);
  assert.equal(gridOf(site, { ...eC, g: { ...eC.g, rods: [...eC.g.rods, ['st99', 'borte', 'a0', 'wood']] } }), null, 'passer ikke lenger: vises ikke');
  assert.ok(removeBridge(st, K, eC.id) && !removeBridge(st, K, eC.id) && removeBridge(st, K, sa)); assert.deepEqual(readAll(st), {}, 'tomme steder tar ingen plass');
}
{ const l = Array.from({ length: 14 }, (_, i) => ({ id: 'b' + i, st: i === 13 ? 3 : 1, c: i })), t = trim(l); assert.equal(t.length, MYB.max); assert.ok(t.some((e) => e.id === 'b13') && t[0].id === 'b0' && !t.some((e) => e.id === 'b12'), 'eldste ut, men aldri den beste'); }
{ const s = mem(); s.set(MYB.key, [1]); assert.deepEqual(listOf(s, 'a'), []); s.set(MYB.key, { a: [null, { id: 'x' }, 3] }); assert.deepEqual(listOf(s, 'a'), [], 'ødelagt lagring tåles'); }
assert.ok(isProgressKey(MYB.key) && !isNewGameKey(MYB.key) && !isExportKey(MYB.key) && !isSettingKey(MYB.key), '«Nytt spill» beholder broene');
const view = rd('mybridges_view.js'), bjs = rd('build.js'); assert.match(bjs, /myb\.held\(/); assert.match(bjs, /myb\.frame\(\)/); assert.match(bjs, /mybCss\(\)/); for (const f of ['mybridges_logic', 'mybridges_view']) assert.ok(rd('index.html').includes(`'${f}'`), f); assert.match(rd('main.js'), /fl\('buildmine', 'admin'/);
for (const k of new Set([...view.matchAll(/'(myb\.[a-z.]+)'/g)].map((m) => m[1]))) for (const L of ['nb', 'en']) assert.ok(DICT_KEYS[L].includes(k), `${L}: ${k}`);
console.log('test_mybridges: ok');

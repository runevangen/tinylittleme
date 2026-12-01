// node test_buildinfo.mjs: R198, forstå delene. Kortene finnes for alle åpne deler på begge språk, hver del har egen farge og form, animasjonene er rene og løkker,
// hjelpenivået (Nybegynner/Medium/Ekspert) styrer hva som vises, PRØV-linjene stemmer med ekte fysikk (slakt tau, ustrukket gummi), og hekter og filer er på plass.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as I from './buildinfo_logic.js';
import * as BP from './build_phys.js';
import { LINK_KINDS } from './build_logic.js';
import { DICT_KEYS, tl } from './i18n.js';
import { CBX } from './buildux_classic_logic.js';

// 1) kort for alle delene som er åpne, på begge språk
assert.deepEqual(I.INFO_KINDS, LINK_KINDS, 'ett kort per festedel');
assert.deepEqual(I.cardKinds(false), ['tape', 'hinge', 'rope', 'band'], 'uten fjær og trinse: fire kort');
assert.deepEqual(I.cardKinds(true), LINK_KINDS);
assert.deepEqual([...CBX.tools, ...CBX.extra].map((t) => t.id), I.INFO_KINDS, 'knappene og kortene er samme deler');
for (const lang of ['nb', 'en']) {
  const T = (k) => tl(lang, k);
  for (const k of [...I.infoKeys(), ...I.useKeys(), 'bi.use.head']) { assert.ok(T(k) && T(k) !== k, `${lang}: ${k} finnes`); }
  for (const k of I.INFO_KINDS) assert.ok(T(I.sentenceKey(k)).startsWith(T('build.tool.' + k)), `${lang}: setningen for ${k} starter med knappens navn`);
  for (const k of [...I.infoKeys(), ...I.useKeys()]) assert.ok(!/\b(tast|taster|tastatur|keyboard|press the key)\b/i.test(T(k)), `${lang}: ${k} nevner ikke taster`);
}
{ const T = (k) => tl('nb', k); assert.equal(T('bi.say.tape'), 'TAPE: holder to deler fast'); assert.equal(T('bi.say.pulley'), 'TRINSE: snur kraften'); assert.equal(T('bi.use.rope.off'), 'Tauet var slakt: det trakk ikke i noe.'); }
for (const k of [...I.infoKeys(), ...I.useKeys(), 'bi.use.head']) for (const l of ['nb', 'en']) assert.ok(DICT_KEYS[l].includes(k), `${l}: ${k} i ordlisten`);

// 2) egen farge og form per del
{ const cols = new Set(Object.values(I.PART_INFO).map((p) => p.col)), shapes = new Set(Object.values(I.PART_INFO).map((p) => p.shape)); assert.equal(cols.size, 6, 'seks ulike farger'); assert.equal(shapes.size, 6, 'seks ulike former');
  const b = fs.readFileSync('build.js', 'utf8'); for (const k of I.INFO_KINDS) assert.ok(b.includes(`${k}: '${I.PART_INFO[k].col}'`), `${k}: samme farge i bygget (LINK_COL) som på knappen`); }

// 3) animasjon: ren, løkker på 2 s, beveger seg, holder seg i rommet
for (const k of I.INFO_KINDS) {
  const a0 = JSON.stringify(I.animScene(k, 0.3)), a2 = JSON.stringify(I.animScene(k, 0.3 + I.LOOP_S));
  assert.equal(a0, a2, `${k}: løkke på ${I.LOOP_S} s`); assert.notEqual(a0, JSON.stringify(I.animScene(k, 0.8)), `${k}: noe beveger seg`);
  assert.equal(a0, JSON.stringify(I.animScene(k, 0.3)), `${k}: deterministisk`);
  for (let t = 0; t < 2; t += 0.1) for (const s of I.animScene(k, t)) for (const v of [s.x, s.y, s.x1, s.y1, s.x2, s.y2]) if (v !== undefined) assert.ok(Number.isFinite(v) && v > -2 && v < 125, `${k}: ${JSON.stringify(s)} i rommet`);
}

// 4) hjelpenivå: Nybegynner alt, Medium kort ved hold uten animasjon, Ekspert ingenting
assert.equal(I.normInfoMode('søppel'), 'full'); assert.equal(I.normInfoMode('off'), 'off');
assert.deepEqual(['full', 'some', 'off'].map((m) => [I.infoCard(m), I.infoHold(m), I.infoAnim(m), I.infoUse(m)]), [[true, true, true, true], [false, true, false, true], [false, false, false, false]]);

// 5) PRØV-linjer mot ekte fysikk
const P = (id, type, u, v) => ({ id, type, u, v, rot: 0 });
const wide = { id: 'w', w: 13, h: 12, deck: [{ u0: -9.5, u1: -3.5 }, { u0: 3.5, u1: 9.5 }] };
const gnd = (id, kind, a, u, v) => ({ id, kind, a, la: { x: 0, y: 0 }, b: null, lb: null, g: { u, v } });
const use = (placed, links) => { const sim = BP.createSim({ site: wide, placed, links }, { hold: true }), u = I.createUse(); for (let i = 0; i < 360; i++) { sim.step(); if (i % 3 === 0) I.feedUse(u, sim.pose().links); } return I.useSummary(u); };
for (const k of ['rope', 'band', 'spring']) {
  const hang = use([P('k', 'block', 0, 6)], [gnd('s', k, 'k', 0, 9)]), slack = use([P('k', 'block', -8, 0.75)], [gnd('s', k, 'k', -8, 3)]);
  assert.deepEqual(hang, [{ kind: k, used: 1, unused: 0 }], `${k}: hengende del bruker den`);
  assert.deepEqual(slack, [{ kind: k, used: 0, unused: 1 }], `${k}: slakk del gjorde ikke noe`);
}
{ const s = [{ kind: 'rope', used: 0, unused: 1 }, { kind: 'tape', used: 1, unused: 0 }, { kind: 'band', used: 1, unused: 1 }], L = I.useLines(s);
  assert.deepEqual(L.map((l) => l.key), ['bi.use.rope.off', 'bi.use.band.off', 'bi.use.tape.on'], 'det som ikke gjorde noe først'); assert.equal(I.useLines(s, 1).length, 1); assert.deepEqual(I.useLines([]), []);
  assert.match(I.logUse(L), /rope ikke brukt/); assert.equal(I.logForklart('rope', 'valgt'), 'forklart: rope (valgt)'); }
{ const u = I.createUse(); I.feedUse(u, [{ id: 'a', kind: 'rope', stress: 0, broken: true }]); assert.deepEqual(I.useSummary(u), [{ kind: 'rope', used: 1, unused: 0 }], 'et tau som røk bar'); }

// 6) hekter og filer
const idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), cv = fs.readFileSync('buildux_classic_view.js', 'utf8'), bj = fs.readFileSync('build.js', 'utf8'), iv = fs.readFileSync('buildinfo_view.js', 'utf8');
for (const f of ['buildinfo_logic', 'buildinfo_view']) assert.ok(idx.includes(`'${f}'`), `${f} i files`);
assert.match(main, /sl\('buildinfo', 'spill'/); assert.match(main, /logEv\('bygg', `forklaring:/); assert.match(main, /getInfoMode: \(\) => effectiveInfo\(buildInfo,/);
assert.match(cv, /pinfo\.show\(t\.id, 'valgt'\)/); assert.match(cv, /pinfo\.swallowClick\(\)/); assert.match(cv, /pinfo\.done\(\)/); assert.match(cv, /\$\{infoMarkup\(\)\}/); assert.match(cv, /\$\{infoCss\(\)\}/);
assert.match(bj, /cbx\.feedRun\(sim\.pose\(\)\.links\)/); assert.match(bj, /getInfoMode: \(\) => getInfoMode\(\)/);
assert.match(iv, /logEv\('bygg', logForklart/); assert.match(iv, /logEv\('bygg', logUse/); assert.ok(I.HOLD_MS >= 300 && I.HOLD_MS <= 700, 'lang trykk 0,3–0,7 s');
console.log('test_buildinfo: ok');

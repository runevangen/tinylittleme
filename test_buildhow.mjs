// node test_buildhow.mjs: R202, «vis meg hvordan». Eksempel og steg-tekst finnes for alle delene på begge språk, eksempelet vises bare første gang (og kan hentes fram med lang trykk),
// hjelpenivået (Nybegynner/Medium/Ekspert) styrer hva som vises, stegene byttes når spilleren gjør steget, feilmeldingen bruker spøkelseslinjens årsaker, og hekter og filer er på plass.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as H from './buildhow_logic.js';
import { INFO_KINDS } from './buildinfo_logic.js';
import { LINK_KINDS } from './build_logic.js';
import { fromDifficulty, helpLevelOf } from './buildlevel_logic.js';
import { DICT_KEYS, tl } from './i18n.js';

// 1) tekster på begge språk, ingen taster, knappene nevnes
assert.deepEqual(H.HOW_KINDS.slice(0, 6), LINK_KINDS, 'ett eksempel per festedel (og staven)'); assert.equal(H.HOW_KINDS.at(-1), 'rod');
for (const lang of ['nb', 'en']) {
  for (const k of H.howKeys()) { assert.ok(DICT_KEYS[lang].includes(k), `${lang}: ${k} i ordlisten`); assert.ok(tl(lang, k) && tl(lang, k) !== k, `${lang}: ${k} har tekst`); assert.ok(!/\b(tast|taster|tastatur|keyboard|press the key|Space)\b/i.test(tl(lang, k)), `${lang}: ${k} nevner ikke taster`); }
  for (const k of INFO_KINDS) assert.ok(tl(lang, H.egKey(k)).includes(tl(lang, 'build.tool.' + k)), `${lang}: eksempelet for ${k} nevner knappen`);
}
assert.equal(tl('nb', 'bhow.s.pick1', { name: 'TAPE' }), 'TAPE: trykk første planke.'); assert.match(tl('nb', 'bhow.s.done'), /Ferdig: trykk PRØV/); assert.match(tl('nb', 'bhow.s.pick2', { name: 'TAU' }), /andre planke/);
assert.match(tl('en', 'bhow.s.done'), /tap TRY/);

// 2) hjelpenivå: Nybegynner eksempel og steg, Medium bare steg, Ekspert ingenting; ⚙ overstyrer
assert.deepEqual(['much', 'some', 'none'].map(H.howModeOf), ['full', 'steps', 'off']);
assert.deepEqual(['beginner', 'medium', 'expert'].map((d) => H.effectiveHow('auto', helpLevelOf('auto', d))), ['full', 'steps', 'off'], 'auto følger vanskelighetsgraden');
assert.equal(H.effectiveHow('off', 'much'), 'off'); assert.equal(H.effectiveHow('full', 'none'), 'full'); assert.equal(H.normHowSetting('søppel'), 'auto');
assert.deepEqual(H.HOW_MODES.map((m) => [H.howExample(m), H.howSteps(m)]), [[true, true], [false, true], [false, false]]);
assert.equal(fromDifficulty('beginner'), 'much');

// 3) eksempel bare første gang
{
  let seen = []; const due = (mode, kind) => H.exampleDue({ mode, seen, kind });
  for (const k of H.HOW_KINDS) assert.ok(due('full', k), `${k}: due første gang`);
  assert.ok(!due('steps', 'tape') && !due('off', 'tape'), 'Medium og Ekspert: aldri eksempel'); assert.ok(!due('full', 'søppel'));
  seen = H.seenAdd(seen, 'tape'); assert.ok(!due('full', 'tape'), 'tape er sett'); assert.ok(due('full', 'rope')); assert.deepEqual(H.seenAdd(seen, 'tape'), ['tape'], 'ingen duplikat'); assert.deepEqual(H.seenAdd(seen, 'x'), ['tape']);
  assert.deepEqual(H.seenRead('x'), []); assert.deepEqual(H.seenRead(['tape', 'x']), ['tape']);
  assert.ok(!H.exampleDue({ mode: 'full', seen: [], kind: 'spring', allowed: (k) => k !== 'spring' }), 'fjær av: ingen eksempel');
  assert.ok(H.HOLD_OK('full', 'tape') && !H.HOLD_OK('steps', 'tape') && !H.HOLD_OK('off', 'tape'), 'lang trykk henter fram eksempelet bare på Nybegynner');
}

// 4) steg byttes når spilleren gjør steget
assert.equal(H.classicStep({}), null); assert.equal(H.classicStep({ tool: 'tape', sim: true, parts: 3 }), null, 'ingen steg under PRØV');
assert.equal(H.classicStep({ tool: 'tape', parts: 0 }), 'need'); assert.equal(H.classicStep({ tool: 'tape', parts: 2 }), 'pick1');
assert.equal(H.classicStep({ tool: 'tape', parts: 2, linkFrom: 'a' }), 'pick2'); assert.equal(H.classicStep({ tool: 'tape', parts: 2, justLinked: true }), 'done');
assert.equal(H.classicStep({ tool: 'rope', parts: 2, linkFrom: 'a', justLinked: true }), 'pick2', 'nytt første trykk går foran «ferdig»');
for (const k of INFO_KINDS) assert.equal(H.classicStep({ tool: k, parts: 2 }), 'pick1', `${k}: første steg`);
assert.equal(H.gridStep({}), 'gstart'); assert.equal(H.gridStep({ rods: 3 }), 'gdone'); assert.equal(H.gridStep({ rods: 3, dragging: true }), 'gdrag'); assert.equal(H.gridStep({ sim: true }), null);
for (const s of [...H.STEPS, ...H.GSTEPS]) for (const l of ['nb', 'en']) assert.ok(tl(l, H.stepKey(s), { name: 'TAPE' }), `${l}: ${s}`);
// neste riktige sted lyser
{ const placed = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]; assert.deepEqual(H.glowIds({ step: 'pick1', placed }), ['a', 'b', 'c']); assert.deepEqual(H.glowIds({ step: 'pick2', placed, linkFrom: 'b' }), ['a', 'c']); assert.deepEqual(H.glowIds({ step: 'done', placed }), []); }
// kan ikke festes: samme årsaker som spøkelseslinjen
assert.deepEqual(['far', 'dup', 'part', 'kind'].map(H.whyKey), ['cbx.far', 'cbx.dup', 'cbx.bad', 'cbx.bad']);
assert.match(tl('nb', 'bhow.s.cant', { why: tl('nb', 'cbx.far') }), /Kan ikke festes her: For langt unna/);

// 5) eksempelet: ren funksjon, 4 s løkke, noe beveger seg, alt holder seg i rommet, hånd og festet vises
for (const k of H.HOW_KINDS) {
  const a = JSON.stringify(H.howScene(k, 0.5)); assert.equal(a, JSON.stringify(H.howScene(k, 0.5 + H.LOOP_S)), `${k}: løkke på ${H.LOOP_S} s`); assert.ok(H.LOOP_S >= 2 && H.LOOP_S <= 4, 'eksempelet er 2–4 s');
  assert.notEqual(a, JSON.stringify(H.howScene(k, 1.7)), `${k}: noe beveger seg`); assert.equal(a, JSON.stringify(H.howScene(k, 0.5)), `${k}: deterministisk`);
  let hand = false, ring = false;
  for (let t = 0; t < H.LOOP_S; t += 0.1) for (const s of H.howScene(k, t)) { if (s.k === 'finger') hand = true; if (s.k === 'ring') ring = true; for (const v of [s.x, s.y, s.x1, s.y1, s.x2, s.y2]) if (v !== undefined) assert.ok(Number.isFinite(v) && v > -12 && v < 132, `${k}: ${JSON.stringify(s)} i rommet`); }
  assert.ok(hand && ring, `${k}: finger og trykk-ring vises`);
}
{ const festet = (k) => H.howScene(k, 1.8).some((s) => s.c === { tape: '#f3e36b', hinge: '#ffffff', rope: '#c79a5a', band: '#ff7a8a', spring: '#7fe0c0', pulley: '#a98bff' }[k]); for (const k of INFO_KINDS) assert.ok(festet(k), `${k}: festet i delens farge etter trykkene`); }

// 6) visningen med en liten DOM: eksempel første gang, FORSTÅTT, lang trykk, steg-linje som skifter, feilmelding
const mkEl = () => { const e = { cls: new Set(), style: { setProperty() {} }, children: [], _l: {}, textContent: '', innerHTML: '', className: '', attrs: {}, dataset: {},
  classList: { add: (c) => e.cls.add(c), remove: (c) => e.cls.delete(c), toggle: (c, on) => (on ? e.cls.add(c) : e.cls.delete(c)), contains: (c) => e.cls.has(c) },
  setAttribute: (k, v) => { e.attrs[k] = v; }, addEventListener: (t, f) => { e._l[t] = f; }, appendChild: (c) => { e.children.push(c); }, getContext: () => null,
  querySelector: (s) => (e._q[s] ||= mkEl()), _q: {} }; return e; };
globalThis.document = { createElement: () => mkEl() };
{
  const { createHow } = await import('./buildhow_view.js');
  const root = mkEl(), logs = [], mem = {}, store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  const S = { mode: 'full', screen: 'classic', tool: null, from: null, sim: false, B: { placed: [{ id: 'a', u: 0, v: 0 }, { id: 'b', u: 3, v: 0 }], links: [], rg: null }, ghost: null, drag: false };
  const how = createHow({ root, T: (k, p) => tl('nb', k, p), logEv: (t, d) => logs.push(`${t}: ${d}`), store, getMode: () => S.mode, getB: () => S.B, siteId: () => 's1', isSim: () => S.sim, screen: () => S.screen, getTool: () => S.tool, getLinkFrom: () => S.from, getGhost: () => S.ghost, isDragging: () => S.drag, allowed: () => true });
  const stepText = () => how.step && root.children[0].textContent;
  S.tool = 'tape'; assert.ok(how.pick('tape'), 'første gang: eksempel'); assert.ok(root.cls.has('bh-card')); assert.ok(logs.includes('bygg: eksempel: tape (første gang)'), logs.join('|'));
  how.frame(); assert.equal(root.children[0].textContent, 'TAPE: trykk første planke.'); assert.ok(root.cls.has('bh-step'));
  how.hideCard('forstått'); assert.ok(!root.cls.has('bh-card')); assert.ok(logs.includes('bygg: eksempel: tape (forstått)'));
  assert.ok(!how.pick('tape'), 'andre gang: ikke eksempel'); assert.deepEqual(mem['tlm.howseen'], ['tape'], 'huskes lokalt');
  assert.ok(how.hold('tape') && root.cls.has('bh-card'), 'lang trykk henter det fram igjen'); assert.ok(logs.includes('bygg: eksempel: tape (lang trykk)')); how.hideCard();
  S.from = 'a'; how.frame(); assert.equal(root.children[0].textContent, 'TAPE: trykk andre planke (eller bakken).'); assert.equal(how.step, 'pick2');
  S.from = null; how.linked(); S.B.links.push({ id: 'l' }); how.frame(); assert.match(root.children[0].textContent, /Ferdig: trykk PRØV/); assert.equal(how.step, 'done');
  S.from = 'b'; how.frame(); assert.equal(how.step, 'pick2', 'neste første trykk tar bort «ferdig»'); S.from = null; how.frame(); assert.equal(how.step, 'pick1');
  S.ghost = { show: true, ok: false, why: 'far' }; how.frame(); assert.match(root.children[0].textContent, /Kan ikke festes her: For langt unna/); assert.ok(root.children[0].cls.has('cant')); S.ghost = null;
  how.failed('dup'); how.frame(); assert.match(root.children[0].textContent, /Allerede festet/);
  assert.ok(logs.some((l) => l.startsWith('bygg: steg: tape pick1')), 'steg logges'); assert.ok(logs.some((l) => /steg: tape done/.test(l)));
  S.sim = true; how.frame(); assert.ok(!root.cls.has('bh-step'), 'ingen linje under PRØV'); S.sim = false;
  // Medium: bare steg, aldri eksempel. Ekspert: ingenting
  S.mode = 'steps'; S.tool = 'rope'; assert.ok(!how.pick('rope') && !how.hold('rope')); how.frame(); assert.ok(root.cls.has('bh-step'));
  S.mode = 'off'; how.frame(); assert.ok(!root.cls.has('bh-step') && !root.cls.has('bh-card'), 'Ekspert: ingenting');
  // rutenett: eksempel for staven første gang skjermen åpnes uten staver, og steg-tekst
  S.mode = 'full'; S.screen = 'grid'; S.tool = null; S.B = { placed: [], links: [], rg: { rods: [{ deck: true }] } }; how.reset(); how.frame(); assert.ok(root.cls.has('bh-card'), 'rutenett: eksempel for staven'); assert.ok(logs.includes('bygg: eksempel: rod (første gang)'));
  assert.equal(root.children[0].textContent, 'Trykk et punkt og dra til neste punkt.'); S.drag = true; how.frame(); assert.equal(how.step, 'gdrag'); S.drag = false; S.B.rg.rods.push({}); how.frame(); assert.equal(how.step, 'gdone');
  how.hideCard(); how.reset(); how.frame(); assert.ok(!root.cls.has('bh-card'), 'staven er sett: ikke igjen');
}

// 7) delt kode (R101), hekter og filer
const rd = (f) => fs.readFileSync(f, 'utf8'), logic = rd('buildhow_logic.js'), view = rd('buildhow_view.js'), bj = rd('build.js'), main = rd('main.js'), idx = rd('index.html'), cv = rd('buildux_classic_view.js'), bux = rd('buildux_view.js'), iv = rd('buildinfo_view.js');
assert.ok(!/levelId|lab1|lab\.key|bygglab|hylle/i.test(logic + view), 'ingen enkeltbrett i koden');
assert.match(idx, /'buildhow_logic', 'buildhow_view'/, 'modulene er i files');
assert.match(bj, /createHow\(/); assert.match(bj, /screen: \(\) => \(!active \? null : bux\.on\(\) \? 'grid' : cbx\.on\(\) \? 'classic' : null\)/, 'begge byggeskjermene'); assert.match(bj, /how\.frame\(\)/); assert.match(bj, /howCss\(\)/); assert.match(bj, /how\.failed\(r\.why\)/); assert.match(bj, /how\.linked\(\)/);
assert.match(cv, /ctx\.onPick\?\.\(t\.id\)/); assert.match(cv, /ctx\.howDraw\?\.\(g2, sx, tNow\)/); assert.match(iv, /ctx\.onHold\?\.\(k\)/); assert.match(bux, /ctx\.howOn\?\.\(\)/);
assert.match(main, /sl\('buildhow', 'spill'/); assert.match(main, /getHow: \(\) => effectiveHow\(buildHow,/); assert.match(main, /logEv\('bygg', `vis meg hvordan:/); assert.match(main, /store\.get\('tlm\.buildhow', 'auto'\)/);
assert.match(view, /logEv\('bygg', logExample/); assert.match(view, /logEv\('bygg', logStep/); assert.match(view, /min-height:48px/, 'FORSTÅTT er stor nok for en tommel');
assert.match(rd('settings_text.js'), /buildhow: \[/, 'forklaring til ⚙-valget på begge språk'); assert.match(rd('docs/INNSTILLINGER.md'), /buildhow/);
console.log('test_buildhow: ok');

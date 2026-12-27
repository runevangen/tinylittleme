// node test_dukkehus.mjs: R364 Dukkehuset: rommenes plass, hvilke rom som lyser, neste rom, tiny sin vei, hva et trykk gjør, tegningen, tekster (norsk og engelsk) og hektene i main.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { houseModel, roomPos, roomAction } from './dukkehus_logic.js';
import { houseSVG } from './dukkehus_view.js';
import { makeT } from './i18n.js';
import { starCount } from './story.js';
const rd = (f) => fs.readFileSync(f, 'utf8'), ids = ['bad', 'barnerom', 'kjokken', 'bad2', 'barnerom2', 'kjokken2', 'leke', 'stue', 'verksted'], levels = [...ids.map((id, i) => ({ id, n: i + 1, ...(i > 5 ? { extra: true } : {}) })), { id: 'bro' }];
const run = (crumbs, total = 6) => ({ t: 60, crumbs, total });

// 1) huset: seks rom (nivå 1 nederst til venstre) og tre ekstrarom i kjelleren (R413), ingen overlapp
{
  const p = ids.map((_, i) => (i < 6 ? roomPos(i) : roomPos(i - 6, 6, true))); assert.ok(p[6].y > p[0].y && p[0].y > p[3].y && p[0].x < p[1].x && p[1].x < p[2].x);
  p.forEach((a, i) => p.forEach((b, j) => { if (i < j) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `rom ${i + 1} og ${j + 1} overlapper ikke`); }));
}
// 2) ny spiller, etter nivå 3, omspilling, siste nivå
{
  const m0 = houseModel({ levels }); assert.equal(m0.total, 6, 'seks dråper: ekstrarom og byggebrett teller ikke'); assert.equal(m0.rooms.length, 9); assert.equal(m0.lit, 0); assert.equal(m0.next.id, 'bad'); assert.ok(!m0.all); assert.equal(m0.from, m0.to, 'fra menyen går ikke tiny');
  const runs = { bad: run(6), barnerom: run(3), kjokken: run(1) }, m = houseModel({ levels, runs, cleared: { bad: 1, barnerom: 1, kjokken: 1 }, done: 'kjokken', next: 'bad2' });
  assert.equal(m.lit, 3); assert.deepEqual(m.rooms.slice(0, 4).map((r) => r.stars), [3, 2, 1, 0]); assert.equal(m.rooms[1].stars, starCount({ crumbs: 3, total: 6 }), 'samme stjerner som målskjermen');
  assert.ok(m.rooms[2].fresh && m.from.id === 'kjokken' && m.to.id === 'bad2' && m.next.id === 'bad2');
  assert.deepEqual(m.rooms.map(roomAction), ['replay', 'replay', 'replay', 'next', null, null, null, null, null], 'mørke rom kan ikke åpnes');
  const again = houseModel({ levels, runs, done: 'bad', next: 'barnerom' }); assert.equal(again.next.id, 'barnerom', 'spiller du nivå 1 igjen, er nivå 2 neste, som på målskjermen');
  assert.equal(houseModel({ levels, cleared: { bad: 900 } }).rooms[0].stars, 1, 'gammel fremgang uten løpsdata: minst én stjerne');
  const six = Object.fromEntries(ids.slice(0, 6).map((id) => [id, run(6)])), e = houseModel({ levels, runs: six, done: 'kjokken2', last: true }); assert.ok(e.all && e.drop && e.lit === 6 && e.next === null && e.to.id === 'kjokken2', 'seks rom: flasken er full, avslutningen er neste');
  const h = houseModel({ levels, runs: six }); assert.equal(h.next.id, 'leke', 'etterpå er første ekstrarom neste'); assert.deepEqual(h.rooms.slice(6).map(roomAction), ['next', 'replay', 'replay'], 'alle tre ekstrarom kan åpnes');
  const x = houseModel({ levels, runs: { ...six, leke: run(2) }, done: 'leke', next: 'stue' }); assert.ok(!x.drop && x.lit === 6 && x.next.id === 'stue' && x.from.id === 'leke', 'et ekstrarom gir ingen dråpe');
  assert.deepEqual(houseModel({}).rooms, []); assert.equal(roomAction(null), null);
}
// 3) tegningen på begge språk: trykkbare rom er knapper med navn, ingen manglende tekst
for (const l of ['nb', 'en']) {
  const { T } = makeT(() => l), names = Object.fromEntries(ids.map((id) => [id, `Rom <${id}>`]));
  for (const k of ['dh.title', 'dh.done', 'dh.sub', 'dh.sub.all', 'dh.all', 'dh.next', 'dh.nextTag', 'dh.go', 'dh.ending', 'dh.back', 'dh.menu', 'dh.a.on', 'dh.a.next', 'dh.a.off', 'dh.ax.on', 'dh.ax.next', 'dh.ax.open', 'dh.ax.off', 'dh.doneExtra', 'dh.goExtra', 'dh.bridge']) { const s = T(k, { n: 3, total: 9, name: 'x', stars: 2 }); assert.notEqual(s, k, `${l}:${k}`); assert.ok(!/\{\w+\}/.test(s) && !/\b(tast|mellomrom|space|enter)\b/i.test(s), `${l}:${k}`); }
  const m = houseModel({ levels, runs: { bad: run(6), barnerom: run(6) }, done: 'barnerom', next: 'kjokken' }), svg = houseSVG(m, { T, names });
  assert.equal((svg.match(/role="button"/g) || []).length, 3, 'to klare rom og neste rom'); assert.equal((svg.match(/class="room/g) || []).length, 9); assert.ok(svg.includes('class="tiny"') && svg.includes(T('dh.nextTag')) && !svg.includes('<bad>'), 'navn er escapet'); assert.ok(!/undefined|NaN/.test(svg));
  const jy = (n) => +houseSVG({ ...m, lit: n, drop: false }, { T, names }).match(/class="juice" style="transform:translateY\(([-\d.]+)px/)[1]; for (let n = 1; n <= 6; n++) assert.ok(jy(n) < jy(n - 1), 'flasken stiger for hver dråpe'); assert.ok(svg.includes('class="fall drp"') && !houseSVG(m, { T, names, drop: false }).includes('class="fall drp"'), 'dråpen faller bare første gang');
}
// 4) hekter: målskjermen og hovedmenyen, logg, valg, filer
{
  const main = rd('main.js'); assert.ok(rd('index.html').includes("'dukkehus_logic'") && rd('index.html').includes("'dukkehus_view'")); assert.ok(rd('index.html').includes('id="dukkehus"'));
  assert.ok(/logEv\('dukkehus'/.test(main) && /id="mHouse"/.test(main) && /openHouse\(\{ done: levelId/.test(main) && /'dukkehus', 'spill'/.test(main)); assert.ok(rd('docs/INNSTILLINGER.md').includes('dukkehus'));
}
{ // R410: NYTT SPILL: huset starter mørkt, men brettene er fortsatt åpne i Velg brett
  const M = rd('main.js'); assert.ok(/store\.set\('tlm\.newgame', true\)/.test(M) && (M.match(/cleared: clearedNow\(\)/g) || []).length === 2 && !/if \(gameDone\) store\.set\('tlm\.cleared'/.test(M), 'huset og framgangslinja teller bare dette spillet'); assert.ok(/cleared: store\.get\('tlm\.cleared', \{\}\), current: difficulty/.test(M), 'Velg brett bruker fortsatt alle klarte brett');
  const lv = [1, 2, 3].map((n) => ({ id: 'n' + n, n })), hm = houseModel({ levels: lv, runs: { n1: { crumbs: 0, total: 5 } }, cleared: {}, done: 'n1', next: 'n2' }); assert.equal(hm.lit, 1); assert.equal(hm.next.id, 'n2');
}
console.log('test_dukkehus: ok');
// R397: huset står opplyst etter avslutningen (til Nytt spill), det du står på tones ikke ut, beskjeder dekker ikke BYGG, og ingen merkenavn i tekstene
{
  const f = (await import('node:fs')).readFileSync, rd = (n) => f(new URL('./' + n, import.meta.url), 'utf8'), m = rd('main.js'), end = m.slice(m.indexOf('function showEnding()'), m.indexOf('// ---------- startskjerm'));
  assert.ok(!/store\.set\('tlm\.cleared', \{\}\)/.test(end)); assert.ok(/!\(st && !segHitsBox\(a, dh, b/.test(m) && /beskjeden dekker aldri BYGG/.test(m));
  const words = rd('i18n.js') + rd('settings_text.js') + rd('kindnames.js'); assert.ok(!/\b(Lego|Mario|PUBG|Prince)\b/.test(words) && !/[^a-z'_]lego(kloss|plate|knott)/i.test(words.replace(/legoblock/g, '')), 'ingen andres merkenavn');
}

// node test_settings_ctx.mjs: R332 · ⚙ viser det som hører til der du er øverst (bygging først når du bygger)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUPS, applyLayout } from './settings_util.js';
import { HOMES, homesOf, tagHomes, ctxNow, panelSections, ctxLogLine } from './settings_ctx.js';
import { PANEL_TEXT, SETTING_TEXT } from './settings_text.js';

// Den ekte lista: id og gruppe fra SETTINGS i main.js, gruppert og sortert slik spillet gjør det
const src = fs.readFileSync('main.js', 'utf8');
const real = [...src.matchAll(/\b(?:fl|rg|sl)\('([A-Za-z0-9_]+)', '([a-z]+)'/g)].map(([, id, group]) => ({ id, group }));
assert.ok(real.length > 300, `fant ${real.length} innstillinger i main.js`);
const S = tagHomes(applyLayout(real));
const visible = (d) => d.group !== 'admin';   // admin låst (vanlig spiller)
const G = GROUPS.filter(([g]) => g !== 'admin');
const keep = ['spill', 'test', 'lyd', 'admin'];
const ids = (xs) => xs.map((d) => d.id);

// 1) Utenfor bygging: nøyaktig samme grupper og rekkefølge som før (som gruppe-filteret i panelet)
const before = G.map(([g, t]) => ({ g, title: t, items: S.filter((d) => d.group === g && visible(d)) }));
for (const opt of [{ ctx: null }, { ctx: 'build', on: false }, { ctx: 'ukjent' }]) {
  const secs = panelSections(S, G, { ...opt, visible, keep });
  assert.deepEqual(secs.map((x) => x.g), before.map((x) => x.g), `gruppene i samme rekkefølge (${JSON.stringify(opt)})`);
  secs.forEach((x, i) => assert.deepEqual(ids(x.items), ids(before[i].items), `gruppa ${x.g} er uendret`));
  assert.ok(!secs.some((x) => x.ctx), 'ingen stedsgruppe');
}
console.log('utenfor bygging: rekkefølgen er uendret');

// 2) I bygging: «Bygging og broer» øverst med alle byggevalg, resten under i samme rekkefølge
{
  // R363: en vanlig spiller ser ingen byggevalg, heller ikke i byggeskjermen; panelet er da som ellers
  const pl = panelSections(S, G, { ctx: 'build', visible, keep }); assert.ok(!pl.some((x) => x.ctx)); assert.deepEqual(pl.map((x) => x.g), before.map((x) => x.g));
  assert.deepEqual(pl.flatMap((x) => x.items).filter((d) => /^(build|grid)/.test(d.id)), [], 'ingen byggevalg for spillere');
  // Admin på: byggevalgene løftes øverst i byggeskjermen
  const beforeA = GROUPS.map(([g, t]) => ({ g, title: t, items: S.filter((d) => d.group === g) }));
  const secs = panelSections(S, GROUPS, { ctx: 'build', visible: () => true, keep });
  const top = secs[0];
  assert.equal(top.ctx, 'build'); assert.equal(top.g, 'ctx.build'); assert.equal(top.title, 'g.ctx.build');
  const t = new Set(ids(top.items));
  for (const id of ['buildphys', 'buildcine', 'buildcine3d', 'buildsack', 'buildinworld', 'buildgait', 'buildhelp', 'labhint', 'labpieces', 'buildjuice', 'buildsway', 'buildguide', 'buildtrh', 'mix_build', 'buildhero3d', 'gridplaylock', 'squaretip'])
    assert.ok(t.has(id), `«${id}» står i Bygging og broer`);
  for (const id of ['buildstiff', 'steelcalm', 'pencilcomp', 'buildwind']) assert.ok(!t.has(id), `admin-valget «${id}» blir i Admin`);
  for (const id of ['lang', 'vol', 'fov', 'menulab8', 'menudaily']) assert.ok(!t.has(id), `«${id}» hører ikke til bygging`);
  // byggegruppa (med sine undermenyer) kommer først i samme rekkefølge, så valgene hentet fra andre grupper
  const own = S.filter((d) => d.bygg);
  assert.deepEqual(ids(top.items.slice(0, own.length)), ids(own), 'byggegruppa først, i vanlig rekkefølge');
  // alle andre grupper under, i samme rekkefølge, minus det som er flyttet opp
  const rest = secs.slice(1);
  assert.deepEqual(rest.map((x) => x.g), beforeA.map((x) => x.g), 'de andre gruppene i samme rekkefølge');
  for (const x of rest) assert.deepEqual(ids(x.items), ids(beforeA.find((b) => b.g === x.g).items.filter((d) => !t.has(d.id))), `gruppa ${x.g} beholder rekkefølgen`);
  // ingenting forsvinner og ingenting står to ganger
  const all = secs.flatMap((x) => ids(x.items));
  assert.equal(new Set(all).size, all.length, 'ingen dobbel rad');
  assert.equal(all.length, beforeA.flatMap((x) => x.items).length, 'alle valg er med');
  // alle synlige build*-valg er merket som bygging (nye byggevalg havner der av seg selv)
  for (const d of S.filter((x) => /^build/.test(x.id))) assert.ok(d.home.includes('build'), `«${d.id}» merket bygging`);
  assert.match(ctxLogLine(top), /^⚙ åpnet: bygging øverst \(\d+ valg\)$/);
  console.log(`bygging: ${top.items.length} valg øverst (${own.length} fra Bygging, ${top.items.length - own.length} hentet fra andre grupper)`);
}

// 3) Admin på: admin-gruppa står fortsatt sist og beholder byggevalgene sine
{
  const secs = panelSections(S, GROUPS, { ctx: 'build', visible: () => true, keep });
  assert.equal(secs.at(-1).g, 'admin'); assert.ok(ids(secs.at(-1).items).includes('buildstiff'));
  assert.ok(!ids(secs[0].items).includes('buildstiff'));
}

// 4) Samme mønster for kamera i fri kameramodus (Plan/oversikt): Kamera øverst
{
  const secs = panelSections(S, G, { ctx: 'cam', visible, keep });
  assert.equal(secs[0].ctx, 'cam'); assert.ok(ids(secs[0].items).includes('fov') && ids(secs[0].items).includes('caminvy'));
  assert.deepEqual(secs.slice(1).map((x) => x.g), before.map((x) => x.g).filter((g) => g !== 'kamera'));
  console.log('kamera: Kamera øverst i fri kameramodus');
}

// 5) Hvor er du? og merking
assert.equal(ctxNow({ building: true }), 'build'); assert.equal(ctxNow({ lab3d: true }), 'build');
assert.equal(ctxNow({ plan: true }), 'cam'); assert.equal(ctxNow({ overview: true }), 'cam');
assert.equal(ctxNow({ building: true, plan: true }), 'build', 'bygging går foran kamera'); assert.equal(ctxNow({}), null);
assert.deepEqual(homesOf({ id: 'x', group: 'spill', home: 'build' }), ['build'], 'eksplisitt merke på innstillingen');
assert.deepEqual(homesOf({ id: 'vol', group: 'lyd' }), []);
assert.ok(HOMES.build && HOMES.cam);

// 6) Koblet inn i spillet, tekster på begge språk, modulen lastes
for (const k of ['g.ctx.build', 'g.ctx.cam']) assert.ok(PANEL_TEXT[k]?.[0] && PANEL_TEXT[k]?.[1], `PANEL_TEXT ${k} på norsk og engelsk`);
assert.ok(SETTING_TEXT.setctx?.[1], 'setctx har engelsk tekst');
assert.match(src, /panelSections\(SETTINGS/); assert.match(src, /tagHomes\(SETTINGS\)/); assert.match(src, /ctxLogLine\(ctxSec\)/); assert.match(src, /fl\('setctx', 'spill'/);
assert.match(src, /ctxNow\(\{ building: bld\.active/);
assert.ok(fs.readFileSync('index.html', 'utf8').includes("'settings_ctx'"), 'settings_ctx i files i index.html');
console.log('R332 ⚙ sted øverst: ok');

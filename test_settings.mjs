// node test_settings.mjs: endrede innstillinger, eksport/import og testrapport
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { changedSettings, exportSettings, parseSettings, formatReport, GROUPS, LAYOUT, layoutIds, applyLayout, isBuildSetting, resetHiddenBuild, TOP, bumpUse, topIds, FAV, favIds, toggleFav } from './settings_util.js';

let a = true, b = 0.5, c = 'both';
const defs = [
  { id: 'a', label: 'Valg A', type: 'bool', def: true, get: () => a },
  { id: 'b', label: 'Valg B', type: 'range', min: 0, max: 1, def: 0.5, get: () => b },
  { id: 'c', label: 'Valg C', type: 'select', options: [['both', 'Begge'], ['off', 'Av']], def: 'both', get: () => c },
];
assert.equal(changedSettings(defs).length, 0, 'alt på standard');
b = 0.9; c = 'off';
assert.deepEqual(changedSettings(defs).map((x) => x.id), ['b', 'c']);

const txt = exportSettings(defs, { v: '1' });
const r = parseSettings(`her er mine:\n${txt}\ntakk`, defs);
assert.equal(r.error, undefined); assert.deepEqual(r.values, { a: true, b: 0.9, c: 'off' });
// ugyldige verdier hoppes over / klemmes
const bad = JSON.stringify({ tag: 'tinylittleme-innstillinger', values: { a: 'ja', b: 7, c: 'xx', z: 1 } });
const r2 = parseSettings(bad, defs);
assert.deepEqual(r2.values, { b: 1 }); assert.deepEqual(r2.skipped.sort(), ['a', 'c', 'z']);
assert.ok(parseSettings('bare tull', defs).error);
assert.ok(parseSettings('{"tag":"annet","values":{}}', defs).error);

const rep = formatReport({
  version: '9.9', level: 'Bad', when: 'i dag', device: 'iPhone', screen: '390×844 @3x', touch: true, preset: 'Prince', clock: 120, points: 950,
  fps: '58 fps snitt, verste bilde 40 ms', pos: [1, 2, 3], state: 'ground', target: 'håndkle', stats: { saves: 1, respawns: 2, broken: 0, resets: 0, hard: 1, flew: false },
  changed: changedSettings(defs), marks: [{ c: 33, pos: [1, 2, 3], detail: 'kom ikke opp', lv: 'Nivå 4 · Bad', v: '9.9' }, { c: 50, pos: [4, 5, 6], detail: 'gammel feil', lv: 'Nivå 2 · Barnerom', v: '9.1' }],
  events: [{ c: 30, type: 'tilbake', detail: 'falt', pos: [0, 0, 0], st: 'air' }],
});
for (const s of ['v9.9', 'Bad', 'Valg B: 0.9 (standard 0.5)', 'kom ikke opp', 'tilbake falt', 'neste: håndkle', '58 fps', '[33 s · Nivå 4 · Bad]', '[50 s · Nivå 2 · Barnerom · fra v9.1, kan være rettet]']) assert.ok(rep.includes(s), `rapporten har «${s}»`);
console.log('innstillings-tester grønne');

// ---- gruppering (applyLayout) ----
{
  const ids = layoutIds(); assert.equal(new Set(ids).size, ids.length, 'ingen innstilling står to ganger i LAYOUT');
  const gids = GROUPS.map((g) => g[0]); assert.equal(new Set(gids).size, gids.length, 'gruppe-id-er er unike');
  for (const g of Object.keys(LAYOUT)) if (g !== 'bygging') assert.ok(gids.includes(g), `LAYOUT-gruppe «${g}» finnes i GROUPS`);
  const src = fs.readFileSync('main.js', 'utf8');
  for (const id of ids) assert.ok(src.includes(`'${id}'`), `innstilling «${id}» i LAYOUT finnes ikke i main.js`);
  const list = [{ id: 'zzz_ny', group: 'spill' }, { id: 'vol', group: 'lyd' }, { id: 'lang', group: 'lyd' }, { id: 'buildstrength', group: 'admin' }, { id: 'buildsnap', group: 'spill' }];
  applyLayout(list);
  assert.deepEqual(list.map((d) => d.id), ['lang', 'buildsnap', 'vol', 'zzz_ny', 'buildstrength'], 'sortert etter oppsettet, ukjente sist');
  const by = Object.fromEntries(list.map((d) => [d.id, d]));
  assert.equal(by.lang.group, 'spill'); assert.equal(by.vol.group, 'lyd'); assert.equal(by.buildsnap.group, 'admin', 'R363: byggevalg ligger i Admin'); assert.equal(by.buildsnap.sub, 'Bygging: Visning og regler'); assert.ok(by.buildsnap.bygg && !by.buildstrength.bygg);
  assert.ok(!gids.includes('bygging'), 'ingen byggegruppe i panelet'); assert.ok(isBuildSetting({ id: 'buildnytt', group: 'spill' }) && isBuildSetting({ id: 'brofart', group: 'spill' }) && !isBuildSetting({ id: 'mix_build', group: 'lyd' }) && !isBuildSetting({ id: 'missing', group: 'innhold' }), 'nye build-valg havner i Admin av seg selv; lyd og målskjerm blir stående');
  {   // skjulte valg settes til standard én gang for spillere, aldri for admin
    const mk = () => { const v = { buildfam: 'gammel', vol: 3 }; return { v, s: [{ id: 'buildfam', bygg: true, type: 'select', def: 'ny', get: () => v.buildfam, set: (x) => { v.buildfam = x; } }, { id: 'vol', type: 'range', def: 5, get: () => v.vol, set: (x) => { v.vol = x; } }] }; }, st = () => { const m = {}; return { get: (k, d) => (k in m ? m[k] : d), set: (k, x) => { m[k] = x; } }; };
    const a = mk(), sa = st(); assert.deepEqual(resetHiddenBuild(a.s, sa, false), ['buildfam']); assert.equal(a.v.buildfam, 'ny'); assert.equal(a.v.vol, 3, 'andre valg røres ikke'); a.v.buildfam = 'x'; assert.deepEqual(resetHiddenBuild(a.s, sa, false), [], 'bare én gang');
    const b = mk(); assert.deepEqual(resetHiddenBuild(b.s, st(), true), []); assert.equal(b.v.buildfam, 'gammel', 'admin beholder sine valg');
  }
  assert.equal(by.zzz_ny.group, 'spill', 'ukjent innstilling beholder sin gruppe'); assert.equal(by.buildstrength.group, 'admin', 'admin røres ikke');
  console.log('gruppering: ok');
}

{ // R188: Topp 10 etter bruk
  const avail = ['a', 'b', 'c', 'd', 'e', 'difficulty', 'lang', 'vol'];
  assert.deepEqual(topIds({}, avail, ['lang', 'vol', 'zzz'], 10), ['lang', 'vol'], 'uten bruk: startlista (ukjente hoppes over)');
  let u = {}; u = bumpUse(u, 'c'); u = bumpUse(u, 'c'); u = bumpUse(u, 'b'); assert.equal(u.c, 2);
  assert.deepEqual(topIds(u, avail, ['lang', 'vol'], 10), ['c', 'b', 'lang', 'vol'], 'mest brukt først, så startlista');
  assert.equal(topIds(u, avail, ['lang', 'vol'], 3).length, 3, 'maks n'); assert.deepEqual(topIds({ gone: 5 }, avail, ['lang'], 10), ['lang'], 'ukjent/skjult innstilling vises ikke');
  assert.equal(TOP.n, 10); assert.deepEqual(bumpUse(null, 'x'), { x: 1 });
  const src = fs.readFileSync('main.js', 'utf8'); assert.match(src, /data-g="top"/); assert.match(src, /pOpenAll/); assert.match(src, /bumpUse\(store\.get\(TOP\.key/);
  console.log('topp 10: ok');
}

{ // R193: favoritter
  assert.deepEqual(toggleFav([], 'a'), ['a']); assert.deepEqual(toggleFav(['a', 'b'], 'a'), ['b']); assert.deepEqual(toggleFav(null, 'x'), ['x']);
  assert.deepEqual(favIds(['b', 'zzz', 'a', 'b'], ['a', 'b', 'c']), ['b', 'a'], 'ukjente og dobbelt fjernes, rekkefølgen beholdes'); assert.deepEqual(favIds('x', ['a']), []);
  const src = fs.readFileSync('main.js', 'utf8'); assert.match(src, /data-g="fav"/); assert.match(src, /data-fav=/); assert.match(src, /toggleFav\(store\.get\(FAV\.key/); assert.equal(FAV.key, 'tlm.setfav');
  assert.ok(src.indexOf('${favHtml}') < src.indexOf('${topHtml}'), 'Favoritter står over Topp 10');
  console.log('favoritter: ok');
}
// R400 (fra Rune): ti valg framme, resten bak «Flere valg»; prøveverktøy bare med kode fra Rune; poeng og merker skjult
{
  const { FRONT, frontIds } = await import('./settings_util.js'), { winHTML, noPoints } = await import('./story.js'), m = fs.readFileSync('main.js', 'utf8'), T = (k) => k;
  assert.equal(FRONT.ids.length, 10); for (const id of FRONT.ids) assert.ok(new RegExp(`(fl|sl|rg)\\('${id}'`).test(m), `${id} finnes i SETTINGS`);
  assert.equal(frontIds(FRONT.ids).length, 10); assert.ok(!frontIds(FRONT.ids, false).includes('gyro'), 'PC: ikke gyro'); assert.deepEqual(frontIds(['lang']), ['lang']);
  { const { panelText } = await import('./settings_text.js'); for (const id of FRONT.ids) for (const l of ['nb', 'en']) assert.ok(panelText('f.' + id, l) !== 'f.' + id && panelText('f.' + id, l).length < 42, `kort navn: ${id}`); }
  const main = m.indexOf('id="setMain"'), more = m.indexOf('id="setMore"'); assert.ok(main > 0 && main < more && m.indexOf('id="pSearch"') < main && more < m.indexOf('${topHtml}'), 'søket øverst (R474), resten ligger bak Flere valg');
  assert.ok(/devShow\(\) \? `<button class="mbtn sec" id="mDev"/.test(m) && /const devShow = \(\) => adminOn \|\| givenCode\(testerCode\(\)\);/.test(m) && !/getBeta/.test(m) /* R450: ingen BETA-navn lenger */);
  const h = winHTML({ stars: 2, time: '1:23', squashed: 4, crumbs: 3, total: 5, points: 912, record: true }, T, false); assert.ok(h.includes('1:23') && h.includes('3/5') && !h.includes('912') && !h.includes('win.points') && !h.includes('win.record'));
  for (const [a, b] of [['Falt: tilbake til lagringspunkt  −10 poeng', 'Falt: tilbake til lagringspunkt'], ['Au! En maur støtet deg  −4 poeng. Hopp på ryggen', 'Au! En maur støtet deg. Hopp på ryggen'], ['Crumb 2/9  +5 points', 'Crumb 2/9'], ['Den siste smula! +25 poeng', 'Den siste smula!'], ['Koster 5 poeng', 'Koster 5 poeng']]) assert.equal(noPoints(a), b);
}

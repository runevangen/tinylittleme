// node test_gaps.mjs: R428 (fra Rune) «Nye gap» fra Byggeskolen (sted 17–21) står i rommene: Stuen (øya), Badebroen (stangen), Lekerommet (tårnet), Kjøkkenet på nivå 6 (bare din side, speilvendt) og Verkstedet (skjeve fester).
// Bevis: samme oppgave som i skolen; fasiten holder med tre stjerner (R452: i standardfysikken, med samme styrke som i skolen); en rett rad ryker; øya kan ikke hoppes til; ruta går over broen; gamle broer (gamle id-er) leses ikke.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { labSites, buildSpec, tryBuild, G, GS } from './tools/lab_measure.mjs';
import { walkRoute, walkRouteAny } from './tools/walk_route.mjs'; import { GAP_IDEAS, hintKey, hintKind } from './buildhelp_logic.js'; import { looseRods } from './grid_brace_logic.js'; import { makeT } from './i18n.js'; import { BUX } from './buildux_logic.js'; import { newPlayer, step } from './physics.js';
const idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grab: false, run: false };
const lv = (id) => JSON.parse(fs.readFileSync(`levels/${id}.level.json`, 'utf8')), cl = (o) => JSON.parse(JSON.stringify(o)), schools = labSites();
export const ROOMS = [['stue', 'stue_oy', 'oy', 60], ['badebro', 'badebro_stang', 'stang', 40], ['leke', 'leke_taarn', 'taarn', 40], ['kjokken2', 'kjk6_enside', 'enside', 40], ['verksted', 'verksted_skjev', 'skjev', 40]];
assert.deepEqual(ROOMS.map((r) => r[2]).sort(), [...GAP_IDEAS].sort());
const nb = makeT(() => 'nb').T, en = makeT(() => 'en').T;
for (const [level, id, idea, cm] of ROOMS) {
  const L = lv(level), s = L.build.sites[0], school = schools.find((q) => q.lab.key === idea); assert.equal(L.build.sites.length, 1); assert.equal(s.id, id); assert.equal(s.grid.idea, idea); assert.ok(L.goals.some((g) => g.flag === id), `${id}: delmålet peker på stedet`);
  // 1) samme oppgave som i skolen (speilvendt der Tiny kommer fra høyre)
  const m = s.walkDir === -1 ? -1 : 1, flip = (l) => l.map(([u, v]) => [m * u || 0, v]), pts = (l) => (l || []).map((q) => ({ u: m * q.u || 0, v: q.v }));
  for (const k of ['step', 'mats', 'stars', 'stage', 'loseKey', 'road', 'cable']) assert.deepEqual(s.grid[k], school.grid[k], `${id}: ${k} som i Byggeskolen (kjør make_gaps/make_stue/make_leke/make_verksted/make_variants)`);
  assert.deepEqual(s.grid.solution.nodes, flip(school.grid.solution.nodes)); assert.deepEqual(s.grid.solution.rods, school.grid.solution.rods); assert.deepEqual(G.extraAnchors(s).map((q) => ({ u: q.u, v: q.v })), pts(G.extraAnchors(school)));
  assert.equal(GS.stageOf(s).mats.includes('steel'), idea === 'enside', `${id}: bare kranen har stål (R451)`); assert.ok(!s.need, `${id}: ikke noe gammelt krav`);
  // 2) fasiten holder overalt med tre stjerner og uten «løs støtte»-merke; en rett rad av tre ryker
  const B = buildSpec(cl(s), s.grid.solution), r = tryBuild(s, B); assert.deepEqual(r.won, { bro: true }, `${id}: fasiten holder`); assert.equal(r.stars, 3); assert.ok(!r.over);
  assert.deepEqual(looseRods(B, G.roadRodIds(B)), [], `${id}: ingen støtte i fasiten merkes som løs`);
  const a = G.roadAnchors(s).slice().sort((p, q) => p.u - q.u), xs = []; for (let u = a[0].u; u <= a[1].u + 1e-6; u += 2) xs.push([u, +(a[0].v + (u - a[0].u) * (a[1].v - a[0].v) / (a[1].u - a[0].u)).toFixed(4)]);
  if (idea !== 'taarn') { const main = G.mainAnchors(s), idx = (p) => main.findIndex((q) => Math.abs(q.u - p[0]) < 1e-6 && Math.abs(q.v - p[1]) < 1e-6), nodes = [], ref = xs.map((p) => { const i = idx(p); if (i >= 0) return i; nodes.push(p); return main.length + nodes.length - 1; });
    const w = tryBuild(s, buildSpec(cl(s), { nodes, rods: ref.slice(1).map((c, i) => [ref[i], c, 'wood']) })).won; assert.deepEqual(w, { bro: false }, `${id}: en rett rad av tre ryker`); }
  else { const w = tryBuild(s, buildSpec(cl(s), { nodes: [[0, 2]], rods: [[0, 2, 'wood'], [2, 1, 'wood']] })).won; assert.deepEqual(w, { bro: false }, `${id}: den rette veien uten støtte ryker`); }
  // 3) rommet: gapets bredde, og ruta går over den ferdige broen, men ikke uten den
  const an = s.deck.filter((d) => d.u1 - d.u0 > 3).sort((p, q) => p.u0 - q.u0); assert.equal((an.at(-1).u0 - an[0].u1) * 5, cm, `${id}: ${cm} cm`);
  if (L.required) { const w = walkRouteAny(null, { level: L }); assert.ok(w.ok && w.built, `${id}: ruta over broen: ${w.why}`); assert.ok(!walkRoute(null, { level: L }).ok, `${id}: ikke uten bro`); }
  // 4) hint og tekster på begge språk, STÅL bare der stedet har det, og uten taster
  assert.equal(hintKind(s, true), idea); for (const T of [nb, en]) { const t = T(hintKey(s, true)); assert.ok(t.length > 20 && !/^bh\./.test(t) && /STÅL|STEEL/.test(t) === (idea === 'enside'), t); } assert.ok(s.en, `${id}: engelsk navn`);
  for (const h of L.hints.filter((q) => /BYGG/.test(q.text))) assert.ok(idea === 'enside' || !/STÅL/.test(h.text), `${level}: gammelt råd om stål: ${h.text}`);
  assert.ok(!['stue1', 'bad1', 'leke1', 'kjk6', 'verksted1'].includes(s.id), 'ny id: gamle broer og stjerner leses ikke');
}
assert.equal(BUX.levels.badebro[0], 'badebro_stang'); assert.equal(BUX.levels.kjokken2[0], 'kjk6_enside');
{ // øya i stua er for langt unna sofaen til å hoppe til, også med full fart, perfekt tidspunkt og fra sofaryggen (Tiny får heller ikke tak i kanten)
  const L = lv('stue'); let n = 0; const nadd = [];
  for (const [y, zs] of [[16, [-24.3, -25, -26]], [8, [-23, -20, -16, -14, -12, -9]]]) for (const z of zs) for (const tz of [-20, -18, -16, -14, -11]) for (const jx of [0.2, 0, -0.2, -0.4, -0.7]) for (const run of [true, false]) for (const hold of [60, 10]) {
    const p = newPlayer(-5, y + 0.05, z); let at = -1; n++;
    for (let i = 0; i < 400; i++) { let mx = 1, mz = 0; if (at >= 0 || p.x > -1) { const dx = 9.4 - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1; mx = dx / l; mz = dz / l; } const jp = at < 0 && p.x >= 1.95 + jx; if (jp) at = i;
      step(p, { ...idle, mx, mz, run, jumpPressed: jp, jumpHeld: at >= 0 && i - at < hold }, 1 / 60, L); if (at < 0 || i < at + 5) continue; if (p.x > 5 && p.y > 4 && p.state !== 'air') { nadd.push([y, z, tz, jx, run, p.state]); break; } if (p.onGround) break; } }
  assert.ok(n > 700); assert.deepEqual(nadd, [], 'boka kan ikke nås fra sofaen'); }
// R429 (fra Rune: «tau ser ut som det henger på lufta»): hvert høye feste sitter i en arm som går ut over hele broen og henger sammen med stolpen eller stangen
{ let n = 0; for (const [level, ids] of [['bygglab', ['lab18', 'lab20', 'lab21']], ['badebro', ['badebro_stang']], ['kjokken2', ['kjk6_enside']], ['verksted', ['verksted_skjev']]]) { const L = lv(level); for (const id of ids) { const s = L.build.sites.find((q) => q.id === id);
    const pts = [...G.extraAnchors(s).map((a) => [a.u, a.v]), ...G.gridAnchors(s).map((a) => [a.u, a.v]), ...s.grid.solution.nodes].filter((p) => p[1] >= 4), dec = L.decor.map((d) => ({ id: d.id, min: d.pos.map((v, i) => v - d.size[i] / 2), max: d.pos.map((v, i) => v + d.size[i] / 2) }));
    assert.ok(pts.length, `${id}: har et høyt feste`); for (const [u, v] of pts.filter((p, i) => pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i)) { const x = s.x + u, y = s.y + v, arm = dec.find((d) => /arm/.test(d.id) && d.min[0] <= x && d.max[0] >= x && d.min[1] <= y && d.max[1] >= y); assert.ok(arm, `${id}: ingen arm ved festet (${u}, ${v})`); assert.ok(arm.min[2] <= s.z - 2 && arm.max[2] >= s.z + 2, `${id}: armen dekker hele broen`);
      assert.ok(dec.some((d) => /stolpe|stang/.test(d.id) && !/flagg/.test(d.id) && [0, 1, 2].every((i) => d.min[i] <= arm.max[i] + 0.01 && d.max[i] >= arm.min[i] - 0.01)), `${id}: armen henger sammen med stolpen`); n++; } } } assert.equal(n, 6); }
console.log('ok test_gaps (fem nye gap i rommene)');

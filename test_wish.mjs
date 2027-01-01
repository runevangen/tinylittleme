// R455: «Dette har jeg lyst til» (wish_logic.js): batteriet i Stuen, hjemturen over broen, og skjøten til boka i gapet (build_world.js).
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { WISH, WISHES, wishOf, applyWish, homeBox, addWishGoal, wishState, wishStep, wishTarget, placeThing, panStart, panStep, PAN, carryGen, heavyBreak, heavyStage } from './wish_logic.js';
import { buildSeams } from './build_world.js';
import { stageOf, stageIn } from './grid_stage.js';
import { initBodies, findCarryTarget, P } from './physics.js';
import { initGoals, stepGoals, setGoalFlag, goalTarget, goalFlagList, restoreGoals } from './goals.js';
import { tl } from './i18n.js';
import * as LM from './tools/lab_measure.mjs';
import { applyRequired } from './buildreq_logic.js';
import { famOpts } from './build_family.js';
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
const load = () => JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')), w = wishOf('stue'), site = load().build.sites[0];
const run = (rods, massK) => { const q = site.grid.solution, d = LM.G.simDefAuto(LM.buildSpec(site, { nodes: q.nodes, rods })).def, g = carryGen(d, { strength: 1, load: 'car', walk: true, massK, ...famOpts(site) }); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
const base = stageIn(stageOf(site), true).massK, rods = site.grid.solution.rods;

t('bare rom i lista har et ønske', () => { assert.equal(wishOf('hylle'), null); assert.ok(w); });
t('batteriet ligger på TV-benken, på den andre siden av broen, og kan tas med TA', () => {
  const L = load(); assert.ok(applyWish(L, w)); initBodies(L); const b = L.bodies.find((q) => q.id === 'batteri'), bench = L.boxes.find((q) => q.id === 'tv_benk');
  assert.equal(b.weight, 'light'); assert.equal(b.min[1], bench.max[1]); for (const i of [0, 2]) assert.ok(b.min[i] >= bench.min[i] && b.max[i] <= bench.max[i], 'på benken');
  assert.ok(b.min[0] > site.x + 6); assert.equal(findCarryTarget({ x: b.min[0] - 0.6, y: b.min[1], z: w.thing.at[2], fx: 1, fz: 0 }, L), b); assert.ok(WISH.slow < 1 && P.carrySpeed * WISH.slow > 0.45, 'saktere, men ikke seigt');
});
t('fjernkontrollen ligger fritt i sofaen', () => {
  const L = load(), h = homeBox(w), sofa = L.boxes.find((q) => q.max[1] === 8 && q.min[0] < h.min[0] && q.max[0] > h.max[0] && q.min[2] < h.min[2] && q.max[2] > h.max[2]); assert.ok(sofa);
  for (const b of L.boxes) if (b !== sofa) assert.ok(b.min[0] >= h.max[0] || b.max[0] <= h.min[0] || b.min[1] >= h.max[1] || b.max[1] <= h.min[1] || b.min[2] >= h.max[2] || b.max[2] <= h.min[2], `dekkes av ${b.id}`);
});
t('ønsket er et frivillig delmål rett etter broen, og lagres', () => {
  const L = load(); initGoals(L); const k0 = L.goalList.length; assert.ok(addWishGoal(L, w, tl)); assert.equal(addWishGoal(L, w, tl), false); assert.equal(L.goalList.length, k0 + 1);
  const i = L.goalList.findIndex((g) => g.flag === w.flag); assert.equal(L.goalList[i - 1].id, 'bygg'); assert.ok(L.goalList[i].label && L.goalList[i].en && L.goalList[i].label !== L.goalList[i].en);
  L.goalList[i].at = { x: 1, y: 2, z: 3 }; assert.deepEqual(goalTarget(L, L.goalList[i], { x: 0, y: 0, z: 0 }), { x: 1, y: 2, z: 3 }); setGoalFlag(L, w.flag); assert.ok(goalFlagList(L).includes(w.flag));
});
t('gangen: ser, tar, bærer hjem, ferdig, og start på nytt', () => {
  const s = wishState(), b = { min: [0, 0, 0], max: [1.5, 0.8, 0.8], alive: true, carried: false }, p = { x: -3, y: 9.4, z: -13, onGround: true }, c = { body: b, player: p, flag: false }; placeThing(b, w.thing.at);
  assert.deepEqual(wishTarget(w, b), { x: w.thing.at[0], y: w.thing.at[1], z: w.thing.at[2] }); assert.equal(wishStep(s, w, c, 0.1), 'see'); assert.equal(wishStep(s, w, c, 0.1), null);
  assert.equal(wishStep(wishState(), w, { ...c, player: { ...p, x: 90 }, body: { ...b, min: [-4, 8, -11], max: [-2.5, 8.8, -10.2] } }, 0.1), 'home', 'også når den ble kastet hjem'); b.carried = true; assert.equal(wishStep(s, w, c, 0.1), 'take'); assert.equal(wishTarget(w, b).x, w.home.at[0]);
  placeThing(b, [7, 0, -14]); let e = null; for (let i = 0; i < 30 && !e; i++) e = wishStep(s, w, c, 0.1); assert.equal(e, 'back');
  placeThing(b, [w.home.at[0] + 1.5, 8.5, w.home.at[2]]); assert.equal(wishStep(s, w, c, 0.1), 'home'); c.flag = true; assert.equal(wishStep(s, w, c, 0.1), null); c.flag = false; assert.equal(wishStep(s, w, c, 0.1), 'reset'); c.flag = true; assert.equal(wishStep(s, w, c, 0.1), 'put');
});
t('hjemturen: fasiten holder, men en bro som består PRØV kan ryke med batteriet', () => {
  const H = +(base * WISH.heavy).toFixed(2); assert.equal(run(rods, base).ok, true); assert.equal(run(rods, H).ok, true);
  const weak = rods.filter((_, i) => i !== 10); assert.equal(run(weak, base).ok, true); const r = run(weak, H); assert.equal(r.ok, false); assert.ok(Math.abs(r.u) <= 6, 'ryker i gapet');
  assert.equal(heavyBreak(r, r.u + 0.2), true); assert.equal(heavyBreak(r, r.u - 2, r.u + 2), true, 'også når et bilde er langt'); assert.equal(heavyBreak(r, r.u + 3, r.u + 2), false); assert.equal(heavyBreak({ ok: true, u: null }, 0), false);
});
t('PRØV blir like tung mens batteriet skal hjem, og lett igjen etterpå', () => {
  const s = load().build.sites[0], k = (q) => stageIn(stageOf(q), true).massK; assert.ok(heavyStage(s, true)); assert.equal(heavyStage(s, true), false); assert.equal(k(s), +(base * WISH.heavy).toFixed(2)); assert.ok(heavyStage(s, false)); assert.equal(k(s), base); assert.equal(heavyStage({}, true), false);
});
t('skjøten: boka i gapet er smalere enn dekket, og broen når helt fram', () => {
  const L = load(), bok = L.boxes.find((b) => b.id === 'gap_bok'); assert.equal(buildSeams(L, site).length, 0, 'uten bro er gapet som før');
  L.boxes.push({ id: 'bygg_x', built: site.id, min: [2, 7.8, -16], max: [8, 8.2, -12] }); const s = buildSeams(L, site); assert.equal(s.length, 1); assert.equal(s[0].min[0], site.x); assert.equal(s[0].max[0], bok.min[0]); assert.equal(s[0].max[1], 8);
});
t('kameraet svinger rolig mot TV-en og slipper straks', () => {
  const cam = { yaw: 1.5, pitch: 0.5 }, at = w.screen.at, p = panStart(cam, { x: 0, z: -11 }, at); let y = 0, big = 0, far = 0, r = null; for (let i = 0; i < 600; i++) { r = panStep(p, 1 / 60, false); big = Math.max(big, Math.abs(r.yaw - y)); y = r.yaw; if (Math.abs(y) > Math.abs(far)) far = y; if (r.done) break; }
  assert.ok(r.done && Math.abs(r.yaw) < 1e-6 && Math.abs(r.pitch) < 1e-6, 'tilbake der det var'); assert.ok(big < 0.05, `rykk ${big}`); const Y = cam.yaw + far; assert.ok(-Math.sin(Y) * at[0] - Math.cos(Y) * (at[2] + 11) > 0.99 * Math.hypot(at[0], at[2] + 11), 'ser mot TV-en');
  const q = panStart(cam, { x: 0, z: -11 }, at); for (let i = 0; i < 120; i++) panStep(q, 1 / 60, false); let n2 = 0; while (!panStep(q, 1 / 60, true).done) n2++; assert.ok(n2 / 60 <= PAN.quick + 0.05, 'slipper når du styrer');
});
t('lett variant: batteriet og fjernkontrollen står riktig der også', () => {
  const L = load(); applyRequired(L, false); for (const [q, name] of [[w.thing, 'batteri'], [w.home, 'fjernkontroll']]) assert.ok(L.boxes.some((b) => Math.abs(b.max[1] - q.at[1]) < 0.01 && b.min[0] <= q.at[0] - q.size[0] / 2 && b.max[0] >= q.at[0] + q.size[0] / 2 && b.min[2] <= q.at[2] - q.size[2] / 2 && b.max[2] >= q.at[2] + q.size[2] / 2), name);
});
t('tekstene finnes på begge språk og nevner knapper', () => {
  for (const x of Object.values(WISHES)) for (const k of ['goal', 'see', 'take', 'broke', 'back', 'done']) for (const l of ['nb', 'en']) assert.notEqual(tl(l, `wish.${x.id}.${k}`), `wish.${x.id}.${k}`, `${l} ${x.id} ${k}`);
  assert.match(tl('nb', 'wish.tv.broke'), /BYGG/); assert.match(tl('en', 'wish.tv.broke'), /BUILD/);
});
t('koblingene', () => { const m = fs.readFileSync('main.js', 'utf8'), b = fs.readFileSync('build.js', 'utf8'); assert.match(m, /addWishGoal\(LEVEL, wish, tl\)/); assert.match(m, /onHeavyBreak: \(\) =>/); assert.match(b, /onHeavyBreak\?\.\(site\.id\)/); assert.match(b, /buildSeams\(LEVEL, site\)/); });
console.log(`${n} ok`);

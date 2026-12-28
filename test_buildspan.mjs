// node test_buildspan.mjs: R118 FRA og TIL ved byggestedet: spenn fra brettdataene i alle steder, når markørene vises, tekst (gap og høyde), første-gang-veiledning,
// Ekspert uten hjelp, nærmeste sted i Bygglab, minikart og veilederpil, i18n, SETTINGS, kobling i build.js/main.js og tegnebudsjett (ingen skygge).
import { klassiskText, klassiskUrl } from './testdata/klassisk.mjs';   // R362: klassiske steder som testdata
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPAN, spanOf, spanInRange, spanSite, spanVisible, spanHidden, spanGuideShould, fmtLen, spanParts, spanLine, arcPoints, spanMapDots, spanArrowTarget } from './buildspan_logic.js';
import { makeT, DICT_KEYS } from './i18n.js';

const T = makeT(() => 'nb').T, Te = makeT(() => 'en').T;
const sitesOf = (f) => JSON.parse(fs.readFileSync(`levels/${f}`, 'utf8')).build?.sites || [];
const all = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).flatMap((f) => sitesOf(f).map((s) => ({ f, s })));
assert.ok(all.length >= 15, 'alle byggesteder lest');

// ---- spennet i alle steder: FRA til venstre for TIL, positive tall, punktene ligger innenfor stedet ----
for (const { f, s } of all) {
  const sp = spanOf(s);
  assert.ok(sp.to.u - sp.from.u >= SPAN.minGap, `${f} ${s.id}: FRA står til venstre for TIL`);
  assert.ok(sp.gap > 0 && Number.isFinite(sp.rise), `${f} ${s.id}: gap og høyde`);
  for (const q of [sp.from, sp.to]) assert.ok(Math.abs(q.u) <= s.w / 2 && q.v >= 0 && q.v <= s.h, `${f} ${s.id}: punktet ligger i stedet`);
  assert.equal(sp.w.from.x, s.x + sp.from.u); assert.equal(sp.w.to.y, s.y + sp.to.v); assert.equal(sp.w.to.z, s.z);
}
// kjente steder
const bro = spanOf(JSON.parse(klassiskText('bro')).build.sites[0]);
{ const t = spanOf(sitesOf('trapp.level.json')[0]); assert.equal(t.src, 'grid'); assert.deepEqual([t.from.u, t.from.v, t.to.u, t.to.v], [-1.75, 0, 4.25, 6], 'R362: stigen går fra festet i gulvet til hyllekanten'); }
assert.deepEqual([bro.from.u, bro.to.u, bro.src], [-3.5, 3.5, 'deck']); assert.ok(Math.abs(bro.gap - 0.35) < 1e-9); assert.equal(bro.rise, 0);
const vippe = spanOf(sitesOf('vippe.level.json')[0]); assert.equal(vippe.to.v, 2); assert.ok(vippe.rise > 0, 'vippa: TIL er høyere');
const lab2 = spanOf(sitesOf('bygglab.level.json').find((s) => s.id === 'lab2')); assert.equal(lab2.src, 'grid'); assert.deepEqual([lab2.from.u, lab2.to.u, lab2.to.v], [-2, 4.25, 5]);
const trapp = spanOf({ ...JSON.parse(klassiskText('trapp')).build.sites[0] }); assert.equal(trapp.src, 'fixed'); assert.equal(trapp.to.u - trapp.from.u, SPAN.fallbackGap); assert.ok(trapp.rise > 0, 'trappa går opp');
assert.deepEqual(spanOf({ x: 0, y: 0, z: 0, w: 20, h: 12 }).from, { u: -10, v: 0 }, 'uten deck: kantene');

// ---- tekst: gap og høydeforskjell, norsk og engelsk ----
assert.equal(fmtLen(0.35), '35 cm'); assert.equal(fmtLen(1.2), '1,2 m'); assert.equal(fmtLen(-0.05), '5 cm');
assert.equal(spanParts(bro).dir, 'level'); assert.equal(spanParts(vippe).dir, 'up'); assert.equal(spanParts({ gap: 1, rise: -0.1 }).dir, 'down');
assert.equal(spanLine(bro, T), 'gap 35 cm, like høyt'); assert.equal(spanLine(vippe, T), 'gap 33 cm, 10 cm høyere');
assert.equal(spanLine({ gap: 3.5, rise: -1 }, T), 'gap 3,5 m, 1,0 m lavere'); assert.equal(spanLine(vippe, Te), 'gap 33 cm, 10 cm higher');
assert.equal(T('span.from'), 'FRA'); assert.equal(T('span.to'), 'TIL'); assert.ok(/brostump/.test(T('span.guide')) && /stub/.test(Te('span.guide')), 'R393: teksten viser til stumpene, ikke til skiltene som er borte');
for (const k of ['span.from', 'span.to', 'span.gapUp', 'span.gapDown', 'span.gapLevel', 'span.guide']) assert.ok(DICT_KEYS.nb.includes(k) && DICT_KEYS.en.includes(k), `i18n ${k}`);

// ---- når markørene vises ----
const site = sitesOf('bro.level.json')[0], P = (dx, dz = 0, y = site.y) => ({ x: site.x + dx, y, z: site.z + dz });
assert.ok(spanInRange(site, P(0))); assert.ok(spanInRange(site, P(SPAN.showR + site.w / 2 - 1))); assert.ok(!spanInRange(site, P(SPAN.showR + site.w / 2 + 3)), 'for langt unna');
assert.ok(!spanInRange(site, P(0, 0, site.y + 60)), 'langt over');
const V = (o) => spanVisible({ on: true, buildOpen: false, playing: true, expert: false, help: 'normal', inRange: true, ...o });
assert.ok(V({})); assert.ok(!V({ on: false }), 'valget av'); assert.ok(!V({ buildOpen: true }), 'skjult når byggeskjermen er åpen'); assert.ok(!V({ playing: false })); assert.ok(!V({ inRange: false }));
assert.ok(V({ expert: true }), 'Ekspert med hjelp: markørene står'); assert.ok(!V({ expert: true, help: 'none' }), 'Ekspert uten hjelp: skjult'); assert.ok(V({ help: 'none' }), 'bare Ekspert + ingen hjelp skjuler');
assert.ok(spanHidden({ expert: true, help: 'none' }) && !spanHidden({ expert: true, help: 'much' }));
// veiledning: én gang per sted, bort på Ekspert
assert.ok(spanGuideShould({ id: 'bro:bro1' })); assert.ok(!spanGuideShould({ id: 'bro:bro1', seen: ['bro:bro1'] })); assert.ok(!spanGuideShould({ id: 'x', expert: true })); assert.ok(!spanGuideShould({ id: 'x', on: false }));
// flere steder i Bygglab: nærmeste velges
const lab = sitesOf('bygglab.level.json');
for (const s of lab) assert.equal(spanSite(lab, { x: s.x + 2, y: s.y, z: s.z + 1 })?.id, s.id, `${s.id}: nærmeste sted`);
assert.equal(spanSite(lab, { x: lab[0].x + 15, y: 3, z: 0 })?.id, 'lab1', 'nærmere lab1 enn lab2 (30 enheter fra hverandre)'); assert.equal(spanSite(lab, { x: lab[0].x - 80, y: 3, z: 0 }), null);

// ---- minikart og veilederpil ----
const md = spanMapDots(lab); assert.equal(md.length, 21); assert.ok(md.every((d) => d.to.x > d.from.x));
assert.equal(spanArrowTarget(site, P(0)), null, 'nær: ingen pil'); const far = spanArrowTarget(site, P(60)); assert.deepEqual(far, { x: bro.w.from.x, y: bro.w.from.y, z: bro.w.from.z }, 'pila peker mot FRA');
const ap = arcPoints(bro.w.from, bro.w.to); assert.equal(ap.length, 17); assert.ok(ap[8].y > ap[0].y, 'buen løfter seg i midten');

// ---- kobling og budsjett (kildekode) ----
const bsrc = fs.readFileSync('build.js', 'utf8'), msrc = fs.readFileSync('main.js', 'utf8'), vsrc = fs.readFileSync('buildspan_view.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
for (const m of ['buildspan_logic', 'buildspan_view']) assert.ok(idx.includes(`'${m}'`), `${m} i files`);
assert.ok(/createSpanView\(/.test(bsrc) && !/drawSpanTags/.test(bsrc) && /fra\/til-markør vist/.test(bsrc), 'build.js: markører, byggeskjermen har ingen FRA/TIL-etiketter lenger (R230), logg');
assert.ok(/id: 'btnBuild'|btnBuildSpan/.test(bsrc) && /spanLine\(/.test(bsrc), 'BYGG-knappen med sted og spenn');
assert.ok(/'buildfromto'/.test(msrc) && /tlm\.buildfromto/.test(msrc) && /getSpan:/.test(msrc) && /spanMapDots/.test(msrc) && /spanArrow/.test(msrc), 'main.js: SETTINGS, minikart, pil');
assert.ok(!/SpriteMaterial|RingGeometry|span\.from/.test(vsrc) && !/span\.from/.test(bsrc), 'R393: ingen skilt eller ringer');
assert.ok(/isDone: \(q\) => solved\.has\(q\.id\) \|\| gPass\(\)\.has\(q\.id\)/.test(bsrc), 'borte når broen står der');
assert.ok(!/castShadow\s*=\s*true|receiveShadow\s*=\s*true/.test(vsrc), 'ingen skygge i view');
assert.ok(/castShadow = false/.test(vsrc), 'nd() slår av skygge');
// R393: brostumpene. Ett mesh per sted, på hver side av gapet, aldri mer enn en fjerdedel av gapet, og aldri så lange at de ser ut som en ferdig bro
import { stubBoxes, STUB } from './buildspan_logic.js';
let nSites = 0;
for (const f of fs.readdirSync('levels')) for (const s of JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []) {
  const sp = spanOf(s), b = stubBoxes(sp), W = sp.w, gap = W.to.x - W.from.x; nSites++;
  assert.ok(b.length >= 8 && b.length <= 40, `${f} ${s.id}: ${b.length} kasser`); assert.ok(b.every((q) => [q.x, q.y, q.z, q.l, q.h, q.d, q.a, q.r].every(Number.isFinite) && q.l > 0));
  const mid = b.filter((q) => q.x > W.from.x + gap * 0.42 && q.x < W.to.x - gap * 0.42); assert.equal(mid.length, 0, `${s.id}: midten av gapet er tom`);
  assert.ok(b.some((q) => q.x > W.from.x && q.x < W.from.x + gap / 2) && b.some((q) => q.x < W.to.x && q.x > W.to.x - gap / 2), `${s.id}: planker ut fra begge sider`);
  assert.ok(b.every((q) => Math.abs(q.z - s.z) <= STUB.halfZ + 0.2), `${s.id}: innenfor bredden av broen`);
}
assert.ok(nSites >= 34, `${nSites} steder`);
console.log('buildspan: ok');

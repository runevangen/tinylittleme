// R251: Byggeskolen i virkeligheten (pilot sted 8): valg, diorama (deterministisk, statisk tegnebudsjett), gjenstander som materialer, delt kode og at fysikk/kode er urørt.
// Ekte FPS og følelse: testes på iPhone (ingen GPU i testmiljøet).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REAL, realOn, REAL_ITEMS, realItem, matName, matProp, matSub, dioramaPlan, shapeCount } from './bygg_real_logic.js';
import { GRID_MATS } from './build_materials.js';
import { BUX_MAT_IDS } from './buildux_logic.js';
import { tl } from './i18n.js';
const read = (f) => fs.readFileSync(f, 'utf8');
const L = JSON.parse(read('levels/bygglab.level.json')), sites = L.buildSites || L.build.sites, s8 = sites.find((s) => s.lab && s.lab.key === 'materialer');
assert.ok(s8, 'sted 8 finnes');
// valget: alle steder i Byggeskolen (R265; piloten var bare sted 8), bare når på
assert.equal(realOn({ on: true, site: s8 }), true); assert.equal(realOn({ on: false, site: s8 }), false);
assert.equal(sites.length, 21); for (const s of sites) { assert.equal(realOn({ on: true, site: s }), true, `${s.id} har virkelighets-utseendet (R265)`); assert.equal(realOn({ on: false, site: s }), false, `${s.id}: av i ⚙ gir vanlig visning`); }
assert.equal(realOn({ on: true, site: { id: 'bro1' } }), false, 'vanlige brett uendret'); assert.equal(realOn({ on: true, site: null }), false);
assert.deepEqual(REAL.keys, ['bro', 'trapp', 'vippe', 'fagverk', 'tau', 'last', 'taaler', 'materialer', 'bred', 'henge', 'faa', 'tung', 'hull', 'skraa', 'slutt', 'langt', 'oy', 'stang', 'taarn', 'enside', 'skjev'], 'R265, R296, R423: alle 21 steder');
// gjenstander: alle tre materialer, interne verdier uendret
assert.deepEqual(Object.keys(REAL_ITEMS).sort(), [...GRID_MATS].filter((m) => m !== 'cable' && m !== 'spring').sort()); assert.deepEqual(BUX_MAT_IDS, ['wood', 'steel', 'rope']);
const T = (lang) => (k) => tl(lang, k);
for (const lang of ['nb', 'en']) {
  const t = T(lang);
  for (const m of BUX_MAT_IDS) { assert.ok(realItem(m)); assert.notEqual(t(realItem(m).name), realItem(m).name, `${lang} ${m} navn`); assert.notEqual(t(realItem(m).prop), realItem(m).prop, `${lang} ${m} egenskap`); }
  assert.equal(matName(t, 'wood', false), t('grid.mat.wood'), 'uten real: dagens navn'); assert.equal(matProp(t, 'wood', false), '');
  assert.equal(matSub(t, 'steel', false, 'x'), 'x'); assert.ok(matSub(t, 'steel', true, 'x').endsWith('\nx'));
}
assert.equal(matName(T('nb'), 'wood', true), 'BLYANT'); assert.equal(matName(T('nb'), 'steel', true), 'JERNLIST'); assert.equal(matName(T('nb'), 'rope', true), 'SNOR');
assert.equal(matProp(T('nb'), 'wood', true), 'stiv · lett'); assert.equal(matProp(T('nb'), 'rope', true), 'trekker');
assert.equal(matName(T('nb'), 'cable', true), T('nb')('grid.mat.cable'), 'kabel har ingen gjenstand: som før');
// diorama: deterministisk, innenfor budsjett, ingen tilfeldighet, bare enkle former
const p1 = dioramaPlan(s8), p2 = dioramaPlan(s8); assert.deepEqual(p1, p2, 'deterministisk');
assert.ok(shapeCount(p1) > 8 && shapeCount(p1) <= REAL.maxShapes, `tegnebudsjett: ${shapeCount(p1)} <= ${REAL.maxShapes} flate polygoner (ingen skygger, én gradient)`);
const kinds = new Set(p1.shapes.map((q) => q.kind)); for (const k of ['wall', 'floor', 'book', 'block', 'pencil']) assert.ok(kinds.has(k), k);
for (const q of p1.shapes) assert.ok(q.u1 > q.u0 && q.v1 > q.v0 && Number.isFinite(q.u0 + q.v0), `${q.kind} er et gyldig rektangel`);
assert.ok(p1.glow && p1.glow.r > 0);
assert.deepEqual(dioramaPlan(null), { shapes: [], glow: null });
// bøker og klosser står på hyllene (v ≥ hylletoppen), ikke i gapet
const gap = [Math.max(...s8.deck.map((d) => d.u0).filter((u) => u < 0).concat(-99)), 0];
for (const q of p1.shapes.filter((x) => ['book', 'block', 'pencil'].includes(x.kind))) assert.ok(q.v0 >= 0, `${q.kind} står på hylla`);
for (const q of p1.shapes.filter((x) => ['book', 'block', 'pencil'].includes(x.kind))) assert.ok(!(q.u0 < 3.5 && q.u1 > -3.5), `${q.kind} ligger ikke over gapet (ankrene ±3,5)`);
// fysikk, priser, koder og stedets data er urørt: filene vi ikke skal røre er ikke nevnt av modulen
const logic = read('bygg_real_logic.js'); assert.ok(!/build_phys|build_materials|TLM1|rodPrice/.test(logic.replace(/\/\/.*$/gm, '')), 'logikken rører ikke fysikk/pris/kode');
// delt kode (R101/R226) og hekter
const bux = read('buildux_view.js'), gv = read('grid_view.js'), bld = read('build.js'), main = read('main.js'), idx = read('index.html');
assert.match(bux, /matName[\s\S]*realItem|realItem[\s\S]*matName/, 'byggeskjermen bruker gjenstandsnavnene'); assert.match(bux, /getReal/); assert.match(gv, /getReal/); assert.match(bld, /realV\.back/); assert.match(bld, /realV\.props/);
assert.ok(!/lab8|materialer/.test(bux + gv + read('bygg_real_view.js')), 'ingen enkeltsted i visningskoden: nøkkelen står bare i REAL.keys');
for (const f of ['bygg_real_logic', 'bygg_real_view']) assert.ok(idx.includes(`'${f}'`), `${f} står i files i index.html`);
// innstilling i ⚙ → Spill, logging, tekster, dokumentasjon
assert.match(main, /fl\('buildreal', 'spill'[^\n]*, true, \(\) => buildReal/); assert.match(main, /R251: Byggeskolen i virkeligheten/); assert.match(bld, /logEv\('bygg', `R251: virkeligheten/);
assert.match(read('settings_util.js'), /'buildreal'/); assert.match(read('settings_text.js'), /buildreal:/); assert.match(read('docs/INNSTILLINGER.md'), /buildreal/);
assert.ok(read('changes_data.js').includes("id: 'r251-virkeligheten'") && read('changes_text.js').includes("'r251-virkeligheten'"));
console.log('test_bygg_real grønn');

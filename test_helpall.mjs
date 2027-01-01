// node test_helpall.mjs: R313 (fra Rune) hjelp og VIS MEG på alle brobrett, ikke bare stedet brettet krever.
// Bevis: hvilke steder som får hjelpen (helpFor: alle byggesteder på vanlige brett, ikke Byggeskolen, valgene buildhelp og buildhelpall), at hvert sted har en ferdig løsning
// (rutenett: fasiten `grid.solution` fra R310 legges med VIS MEG og består alle lastene; klassisk: referansebygget består prøven og delene finnes i brettet), hinttekster på
// norsk og engelsk som nevner knappene (ikke taster), og hektene i build.js og main.js (delt kode, ingen kode per brett). VIS LØSNING i Byggeskolen er uendret (labhint_logic.js).
import * as FB from './build_family.js';
import { KLASSISK, klassiskText } from './testdata/klassisk.mjs';   // R362: klassiske steder som testdata
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './buildhelp_logic.js';
import * as BL from './build_logic.js';
import * as G from './grid_logic.js';
import * as BP from './build_phys.js';
import * as GS from './grid_stage.js';
import * as LH from './labhint_logic.js';
import { requiredOf } from './buildreq_logic.js';
import * as GP from './grid_play.js';
import { makeT, DICT_KEYS } from './i18n.js';
import { CHANGES } from './changes_data.js';
import { SETTING_TEXT } from './settings_text.js';

const rd = (f) => fs.readFileSync(f, 'utf8'), clone = (o) => JSON.parse(JSON.stringify(o));
const T = makeT(() => 'nb').T, TE = makeT(() => 'en').T;
const files = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).map((f) => f.replace('.level.json', ''));
const all = [];   // [brett, sted]
for (const id of files) { const L = JSON.parse(rd(`levels/${id}.level.json`)); for (const s of (L.build && L.build.sites) || []) { assert.ok(s.grid, `${id}/${s.id}: rutenett (R362)`); all.push({ id, L, s }); } }
for (const id of KLASSISK) { const L = JSON.parse(klassiskText(id)); for (const s of L.build.sites) all.push({ id: id + ' (klassisk)', L, s }); }   // R362: den klassiske hjelpen sjekkes på de gamle brettene
const plain = all.filter((q) => q.id !== 'bygglab'), labs = all.filter((q) => q.id === 'bygglab');
assert.ok(plain.length >= 19 && labs.length === 21, `vanlige steder ${plain.length}, Byggeskole-steder ${labs.length}`);

// 1) hvem får hjelpen
for (const { id, L, s } of plain) {
  const req = requiredOf(L)?.site || null;
  assert.equal(H.helpFor({ on: true, site: s, required: req, all: true }), true, `${id}/${s.id}: hjelp på alle steder`);
  assert.equal(H.helpFor({ on: false, site: s, required: req, all: true }), false, `${id}/${s.id}: buildhelp av = ingen hjelp`);
  assert.equal(H.helpFor({ on: true, site: s, required: req, all: false }), s.id === req, `${id}/${s.id}: buildhelpall av = bare det påkrevde (som før)`);
  assert.equal(H.helpFor({ on: true, site: s, required: req, all: true, lab: true }), false, `${id}/${s.id}: aldri i Byggeskolen`);
}
for (const { s } of labs) { assert.equal(H.helpFor({ on: true, site: s, all: true }), false, `${s.id}: Byggeskolen har sin egen VIS LØSNING`); assert.equal(H.helpFor({ on: true, site: s, required: s.id, all: true, lab: true }), false); }
assert.equal(H.helpFor({ on: true, site: null }), false); assert.equal(H.helpFor(), false);
// de stedene Rune nevnte (fikk ingen hjelp før R313): Hyllebroen runde 2, kjøkkenbroen runde 2, badebroen, Hyllebroen, kjøkkenbroen, trapp og vippe
const named = [['bro2', 'hylle2'], ['kjokkenbro2', 'kjk2'], ['badebro', 'badebro_stang'], ['bro', 'bro1'], ['kjokkenbro', 'kjokken1'], ['trapp', 'trapp1'], ['trapp2', 'trapp2a'], ['vippe', 'vippe1'], ['vippe2', 'vippe2a'], ['kontroll', 'bro1'], ['kontroll', 'trapp1']];
for (const [lv, sid] of named) { const q = plain.find((x) => x.id === lv && x.s.id === sid); assert.ok(q, `${lv}/${sid} finnes`); assert.notEqual(requiredOf(q.L)?.site, sid, `${lv}/${sid}: ikke påkrevd (fikk ingen hjelp før)`); assert.ok(H.helpFor({ on: true, site: q.s, required: requiredOf(q.L)?.site || null })); }

// 2) hvert vanlige sted har en ferdig løsning som VIS MEG kan legge, og den holder
const kinds = {}; let nGrid = 0, nClassic = 0;
for (const { id, L, s } of plain) {
  const tag = `${id}/${s.id}`, sp = H.showSpecOf(s); assert.ok(sp, `${tag}: VIS MEG har en løsning`);
  const k = H.hintKind(s); kinds[tag] = k; assert.ok(['plank', 'block', 'seesaw', 'truss', 'mat', 'any', 'slope', 'prop', ...H.GAP_IDEAS].includes(k), `${tag}: hint-type ${k}`);
  for (const t of [T(H.hintKey(s)), TE(H.hintKey(s))]) { assert.ok(t.length > 20 && !t.startsWith('bh.'), `${tag}: hinttekst`); assert.ok(!/\b(tast|taster|mellomrom|space|key|enter)\b/i.test(t), `${tag}: hint nevner ikke taster`); }
  if (s.grid) {
    assert.equal(sp.kind, 'grid', `${tag}: rutenett-sted viser rutenett`); assert.equal(sp.spec, s.grid.solution, `${tag}: VIS MEG bruker fasiten fra R310 (grid.solution)`);
    const st = GS.stageOf(s), B = BL.createBuild(clone(s), {}, []); B.gridDeck = false; G.setMode(B, 'grid');
    assert.equal(H.refPartsReady(s, { have: [], types: {} }), true, `${tag}: rutenett trenger ingen funne deler`);
    const res = H.applyShowGrid(B, s); assert.ok(res.ok && res.rods === s.grid.solution.rods.length, `${tag}: VIS MEG legger ${res.rods} staver`); assert.ok(B.history.length >= 1, `${tag}: kan angres`);
    const def = G.simDefAuto(B).def; for (const l of st.loads) { const r = BP.runSim(def, { load: l, massK: st.massK, ...FB.famOpts(s), walk: true }); assert.equal(r.result, 'won', `${tag}: løsningen bærer ${l} (${r.reason})`); }
    assert.equal(GS.judge(s, st, B.placed, B.links, { loadsDone: true }).over, false, `${tag}: innenfor budsjettet`);
    nGrid++;
  } else {
    assert.equal(sp.kind, 'classic', `${tag}: klassisk sted bruker referansebygget`);
    for (const q of s.ref.placed) assert.ok(L.build.parts.filter((p) => p.type === q.type).length >= s.ref.placed.filter((x) => x.type === q.type).length, `${tag}: delene (${q.type}) finnes i brettet`);
    const loads = (s.loads && s.loads.length ? s.loads : [null]);
    for (const l of loads) { const r = BP.runSim({ site: s, placed: s.ref.placed, links: s.ref.links || [] }, l ? { load: l } : {}); assert.equal(r.result, 'won', `${tag}: referansebygget klarer prøven ${l || ''} (${r.reason})`); assert.equal(r.breaks.length, 0); }
    assert.equal(BP.runSim({ site: s, placed: [], links: [] }, {}).result, 'lost', `${tag}: uten bygg går det ikke`);
    { const types = {}, have = []; L.build.parts.forEach((p, i) => { types['x' + i] = p.type; have.push('x' + i); });
      assert.equal(H.refPartsReady(s, { have, types }), true, `${tag}: med delene i brettet kan VIS MEG legge referansebygget`);
      assert.equal(H.refPartsReady(s, { have: [], types: {} }), false, `${tag}: uten funne deler vises ikke VIS MEG-knappen (teksten sier at delene må finnes)`); }
    nClassic++;
  }
}
assert.ok(nGrid >= 8 && nClassic >= 11, `rutenett ${nGrid}, klassiske ${nClassic}`);
assert.equal(kinds['bro2/hylle2'], 'truss'); assert.equal(kinds['vippe (klassisk)/vippe1'], 'seesaw'); assert.equal(kinds['trapp (klassisk)/trapp1'], 'block'); assert.equal(kinds['bro (klassisk)/bro1'], 'plank'); assert.equal(kinds['vippe/vippe1'], 'slope'); assert.equal(kinds['trapp/trapp1'], 'prop'); assert.equal(kinds['trapp2/trapp2a'], 'prop'); assert.equal(kinds['bro/bro1'], 'any');
assert.ok(!/vann|water/i.test(T('bh.hint.seesaw') + TE('bh.hint.seesaw')), 'vippe-hintet passer også der det ikke er vann');

// 2b) Hyllebroen og kjøkkenbroen får rutenett i minnet (grid_play.js, `grid.play`) og åpner i rutenett med det nye skallet: da viser VIS MEG en rutenett-bro (raden som beviser
// rutenett der, rowSpec), og hintet er fagverk; i klassisk modus er det planken som før. Det samme gjelder leke1 og stue1 når det påkrevde bygget er av.
{
  for (const [lv, sid] of [['bro', 'bro1'], ['kjokkenbro', 'kjokken1']]) {
    const L = JSON.parse(klassiskText(lv)), s = L.build.sites.find((q) => q.id === sid); assert.deepEqual(GP.ensurePlayGrid([s]), [sid], `${sid}: rutenett i minnet`);
    assert.equal(H.hintKind(s, true), 'any', 'rutenett i minnet: bind sidene sammen (VIS MEG viser en rad)'); assert.equal(H.hintKind(s, false), 'plank'); assert.equal(H.hintKind(s), 'plank', 'ukjent modus: som før');
    assert.equal(H.showSpecOf(s, false).kind, 'classic'); assert.equal(H.showSpecOf(s).kind, 'classic');
    const sp = H.showSpecOf(s, true); assert.equal(sp.kind, 'grid', `${sid}: rutenett-løsning i rutenett`);
    const B = BL.createBuild(clone(s), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); const res = H.applyShowGrid(B, s); assert.ok(res.ok && res.rods >= 4, `${sid}: VIS MEG legger ${res.rods} staver`);
    for (const l of (s.loads && s.loads.length ? s.loads : ['figure'])) assert.equal(BP.runSim(G.simDef(B), { load: l }).result, 'won', `${sid}: rutenett-løsningen bærer ${l}`);
    assert.ok(H.refPartsReady(s, { have: [], types: {} }, true), 'rutenett trenger ingen funne deler'); assert.equal(H.refPartsReady(s, { have: [], types: {} }, false), false);
  }
  const tr = JSON.parse(klassiskText('trapp')).build.sites[0]; assert.equal(H.showSpecOf(tr, true), null, 'trapp har ikke rutenett: ingen rutenett-løsning'); assert.equal(H.showSpecOf(tr, false).kind, 'classic');
}

// 3) Byggeskolen: VIS LØSNING er som før (R233), og VIS MEG-hjelpen kommer ikke dit
for (const { s } of labs) { assert.ok(LH.hintAvailable({ on: true, lab: true, site: s, fails: 1, sim: false, grid: true }), `${s.id}: VIS LØSNING etter ett mislykket forsøk`); assert.equal(LH.hintAvailable({ on: true, lab: false, site: s, fails: 9, grid: true }), false); }

// 4) hekter (delt kode, R101), valg, tekster, logg, NYTT, dokumentasjon
{
  const main = rd('main.js'), build = rd('build.js'), docs = rd('docs/INNSTILLINGER.md'), pkg = rd('package.json');
  assert.ok(build.includes('helpFor({ on: h.on, site: s, required: h.site, all: h.all !== false, lab: !!lab })'), 'build.js: hjelpen avgjøres av helpFor');
  assert.ok(/reqSite\(s\)\) \{ audio\?\.breq\?\.\('open'\)/.test(build) && /reqSite\(active\)\) audio\?\.breq\?\.\('close'\)/.test(build), 'lyden for nødvendig bygg gjelder fortsatt bare det påkrevde stedet');
  assert.ok(main.includes("getHelp: () => ({ on: buildHelpOn, site: needsBuild(LEVEL, buildRequiredOn) ? requiredOf(LEVEL)?.site || null : null, all: buildHelpAll })"), 'main.js: getHelp gir alle steder');
  assert.ok(/fl\('buildhelpall', 'admin'/.test(main) && main.includes("store.get('tlm.buildhelpall', true)") && main.includes("logEv('bygg', v ? 'hjelp på alle byggesteder på'"), 'valget buildhelpall (⚙ → Admin, standard på, logges)');
  assert.ok(SETTING_TEXT.buildhelpall && SETTING_TEXT.buildhelpall.length >= 2, 'tekst for buildhelpall på norsk og engelsk');
  assert.ok(docs.includes('tlm.buildhelpall'), 'dokumentert i INNSTILLINGER.md');
  assert.ok(/VIS MEG/.test(T('bh.parts')) && /SHOW ME/.test(TE('bh.parts')), 'tekst når delene ikke er funnet');
  assert.ok(build.includes('refPartsReady(active, getB(active), gOn)') && build.includes('showSpecOf(active, !!grid.on())') && build.includes('hintKey(active, gOn)'), 'build.js: knappen bare når delene finnes, og løsningen følger rutenett/klassisk');
  for (const k of ['bh.show', 'bh.done', 'bh.none', 'bh.parts']) assert.ok(DICT_KEYS.nb.includes(k) && DICT_KEYS.en.includes(k), k);
  assert.ok(/PRØV/.test(T('bh.done')) && /TRY/.test(TE('bh.done')), 'teksten nevner knappen PRØV');
  assert.ok(pkg.includes('test_helpall.mjs'), 'testen står i npm test');
  const ct = rd('changes_text.js'); assert.ok(CHANGES.some((c) => c.id === 'r313-hjelp-alle'), 'NYTT-rad'); assert.ok(ct.includes("'r313-hjelp-alle'"), 'NYTT-rad på engelsk');
}
console.log(`test_helpall: ok (${plain.length} vanlige steder: ${nGrid} rutenett, ${nClassic} klassiske; ${labs.length} Byggeskole-steder uendret)`);

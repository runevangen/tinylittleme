// node test_buildhelp.mjs: R142, sikkerhetsnett og belønning for nødvendig bygging (buildhelp_logic.js, buildhelp_view.js, hekter i build.js og main.js).
// Bevis: terskler (3 feil = hint, 5 = VIS MEG), lagret telling, hint per brett, VIS MEG legger en ferdig løsning som består alle laster (rutenett) eller finnes som referansebygg (klassisk) for alle åtte påkrevde steder,
// sekvensen (bane, start, avbrudd, hopp, tidsgrense), ekstra stjerner (runde 2) for Nivå 5–9, tekster, valg, loggfører og dokumentasjon.
// Ekte FPS/følelse på telefon er ikke målt her (miljøet har ingen GPU): testes på iPhone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './buildhelp_logic.js';
import * as BL from './build_logic.js';
import * as G from './grid_logic.js';
import * as BP from './build_phys.js';
import * as GS from './grid_stage.js';
import * as FB from './build_family.js';
import { STARS2_DATA } from './stars2_data.js';
import { requiredOf } from './buildreq_logic.js';
import { makeT, DICT_KEYS } from './i18n.js';
import { CHANGES } from './changes_data.js';

const rd = (f) => fs.readFileSync(f, 'utf8'), lv = (id) => JSON.parse(rd(`levels/${id}.level.json`)), clone = (o) => JSON.parse(JSON.stringify(o));
const LEVELS = ['barnerom', 'kjokken', 'bad2', 'barnerom2', 'kjokken2', 'leke', 'stue', 'verksted'];
const mem = () => { const m = new Map(); return { get: (k, d) => (m.has(k) ? clone(m.get(k)) : d), set: (k, v) => m.set(k, clone(v)) }; };

// 1) terskler
assert.equal(H.HELP.hintAt, 3); assert.equal(H.HELP.showAt, 5);
assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map((n) => H.helpLevel(n)), [0, 0, 0, 1, 1, 2, 2]); assert.equal(H.helpLevel(9, false), 0, 'av = ingen hjelp');

// 2) tellingen lagres per brett og sted, overlever ny økt, nullstilles ved bestått, ugyldig lagring ignoreres
{
  const st = mem(), a = H.createFailBook(st); assert.equal(a.count('barnerom', 'barn1'), 0);
  assert.equal(a.add('barnerom', 'barn1'), 1); a.add('barnerom', 'barn1'); a.add('kjokken', 'kjokk1');
  const b = H.createFailBook(st); assert.equal(b.count('barnerom', 'barn1'), 2, 'ny økt husker'); assert.equal(b.count('kjokken', 'kjokk1'), 1);
  b.clear('barnerom', 'barn1'); assert.equal(b.count('barnerom', 'barn1'), 0); assert.equal(b.count('kjokken', 'kjokk1'), 1);
  for (const bad of ['x', 5, null, [], { barnerom: { barn1: 'a' } }, { barnerom: { barn1: -3 } }]) assert.equal(H.createFailBook({ get: () => bad, set() {} }).count('barnerom', 'barn1'), 0);
  assert.equal(H.createFailBook({ get() { throw new Error('x'); }, set() { throw new Error('x'); } }).add('a', 'b'), 1, 'lagring som kaster stopper ikke spillet');
}

// 3) hver av de åtte påkrevde stedene: hint, VIS MEG-løsning
const T = makeT(() => 'nb').T, TE = makeT(() => 'en').T;
const kinds = {};
for (const id of LEVELS) {
  const L = lv(id), r = requiredOf(L), site = L.build.sites.find((s) => s.id === r.site);
  const k = H.hintKind(site); kinds[id] = k; assert.ok(['plank', 'block', 'seesaw', 'truss', 'mat', 'any', 'slope', 'prop', ...H.GAP_IDEAS].includes(k), `${id}: hint-type ${k}`);
  assert.ok(T(H.hintKey(site)).length > 20 && !T(H.hintKey(site)).startsWith('bh.'), `${id}: hinttekst nb`); assert.ok(TE(H.hintKey(site)).length > 20 && !TE(H.hintKey(site)).startsWith('bh.'), `${id}: hinttekst en`);
  assert.ok(!/\b(trykk|taster?|mellomrom|space)\b.*\b(tast|key)\b/i.test(T(H.hintKey(site))), 'ingen taster');
  const sp = H.showSpecOf(site); assert.ok(sp, `${id}: finnes en ferdig løsning`);
  if (sp.kind === 'grid') {
    const st = GS.stageOf(site), B = BL.createBuild(clone(site), {}, []); B.gridDeck = false; G.setMode(B, 'grid');
    assert.equal(B.rg.rods.filter((q) => !q.deck).length, 0, `${id}: tomt før VIS MEG`);
    const res = H.applyShowGrid(B, site); assert.ok(res.ok && res.rods >= (site.need ? 5 : 2), `${id}: VIS MEG legger ${res.rods} staver`);
    assert.ok(st.loads.every((l) => BP.runSim(G.simDefAuto(B).def, { load: l, massK: st.massK, ...FB.famOpts(site), walk: true }).result === 'won'), `${id}: løsningen består alle laster`);
    // ett steg for ANGRE: tilbake til tomt
    assert.ok(B.history.length >= 1, `${id}: kan angres`);
  } else {
    assert.equal(sp.kind, 'classic'); const types = site.ref.placed.map((p) => p.type); assert.ok(types.length >= 1 && types.every(Boolean), `${id}: referansedeler`);
    assert.ok(H.applyShowGrid({ site }, site).ok === false, 'klassisk legges ikke som rutenett');
  }
}
assert.deepEqual([kinds.barnerom, kinds.kjokken, kinds.bad2, kinds.barnerom2, kinds.kjokken2, kinds.leke, kinds.stue, kinds.verksted], ['truss' /* R452: en rett vei holder ikke bilen */, 'prop', 'slope', 'truss', 'enside', 'taarn', 'oy', 'skjev']); assert.ok(H.hintKind(null) === 'any');
assert.ok(/trekant/i.test(T('bh.hint.truss')), 'Prøv en trekant her');

// 4) sekvensen
{
  const L = lv('barnerom'), site = L.build.sites[0], plan = H.seqPlan(site);
  assert.ok(plan && plan.dir === 1 && plan.x1 > plan.x0 && Math.abs(plan.x1 - plan.x0 - (site.deck[1].u0 + site.deck[1].u1) / 2 + (site.deck[0].u0 + site.deck[0].u1) / 2) < 1e-6, 'bane fra første til siste dekk');
  const L6 = lv('kjokken2'), p6 = H.seqPlan(L6.build.sites.find((s) => s.id === requiredOf(L6).site)); assert.equal(p6.dir, -1, 'Nivå 6 går mot venstre'); assert.ok(p6.x1 < p6.x0);
  assert.equal(H.seqPlan(null), null); assert.equal(H.seqPlan({ deck: [] }), null);
  const me = { x: plan.x0, y: plan.y, z: plan.z, vx: 0, vz: 0 };
  assert.ok(H.seqShould({ on: true, plan, p: me })); assert.ok(!H.seqShould({ on: false, plan, p: me }), 'valget av'); assert.ok(!H.seqShould({ on: true, plan, p: me, cinema: true }), 'ikke i kinomodus'); assert.ok(!H.seqShould({ on: true, plan, p: me, play: false }));
  assert.ok(!H.seqShould({ on: true, plan, p: { ...me, x: plan.x1 } }), 'står allerede over'); assert.ok(!H.seqShould({ on: true, plan, p: { ...me, y: plan.y - 20 } }), 'falt');
  // går fram: simulert figur med fart 10 enheter/s
  { const sq = H.seqStart(plan), p = { ...me }; let r, n = 0; do { r = H.seqStep(sq, p, 1 / 30); if (!r.done) { if (r.dx === 0) continue; assert.equal(r.dx, 1); p.x += 10 / 30; p.vx = 10; } n++; } while ((!r || !r.done) && n < 2000); assert.equal(r.why, 'fram'); assert.ok(sq.t < H.HELP.seqMax); assert.equal(sq.jumps, 0); }
  // stikka avbryter
  { const sq = H.seqStart(plan); assert.equal(H.seqStep(sq, me, 1 / 30, 0.8).why, 'avbrutt'); }
  // står fast: hopper, og gir opp etter tidsgrensen
  { const sq = H.seqStart(plan); let jumped = 0, r; for (let i = 0; i < 2000; i++) { r = H.seqStep(sq, me, 1 / 30); if (r.done) break; if (r.jump) jumped++; } assert.equal(r.why, 'tid'); assert.ok(jumped >= 3, 'hopper når den står fast'); assert.ok(sq.t <= H.HELP.seqMax + 0.1); }
  // faller: gir opp
  { const sq = H.seqStart(plan); assert.equal(H.seqStep(sq, { ...me, y: plan.y - 9 }, 1 / 30).why, 'falt'); }
  // verdensretning til stikkeakser: samme definisjon som update() i main.js
  for (const yaw of [0, 0.35, 1.2, -2]) for (const [dx, dz] of [[1, 0], [-1, 0], [0.7, 0.3]]) {
    const [ix, iz] = H.toAxes(dx, dz, yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    assert.ok(Math.abs(rx * ix + fx * iz - dx) < 1e-9 && Math.abs(rz * ix + fz * iz - dz) < 1e-9, `akser gir retningen (${yaw})`);
  }
}

// 5) ekstra stjerne (runde 2) også i Nivå 5–9; Nivå 2–4 har de tre vanlige
for (const [id, lvl] of [['barn2', 'barnerom2'], ['kjk6_enside', 'kjokken2'], ['stue_oy', 'stue'], ['verksted_skjev', 'verksted'] /* R428: leke_taarn har ingen veilinje, se STARS2_SKIP */]) {
  const d = STARS2_DATA[id]; assert.ok(d && d.level === lvl && d.cheap > 0 && d.light > 0, `${id}: runde 2 (billigst og lettest)`);
  const site = lv(lvl).build.sites.find((s) => s.id === id), st = GS.stageOf(site); assert.ok(d.cheap <= st.budget, `${id}: billigst innenfor budsjettet`);
}
for (const id of ['barnerom', 'kjokken', 'bad2']) { const s = lv(id).build.sites.find((q) => q.id === requiredOf(lv(id)).site); const st = s.grid.stars || s.stars; assert.ok(st.three && st.two, `${id}: de tre vanlige stjernene`); }

// 6) hekter, valg, tekster, logg, NYTT og dokumentasjon
{
  const main = rd('main.js'), build = rd('build.js'), idx = rd('index.html'), docs = rd('docs/INNSTILLINGER.md'), pkg = rd('package.json');
  for (const f of ['buildhelp_logic', 'buildhelp_view']) assert.ok(idx.includes(`'${f}'`), `${f} står i files i index.html`);
  assert.ok(/fl\('buildhelp', 'spill'/.test(main) && /fl\('buildseq', 'spill'/.test(main), 'valg i ⚙ → Spill'); assert.ok(docs.includes('tlm.buildhelp') && docs.includes('tlm.buildseq'));
  assert.ok(main.includes('seqTryStart') && main.includes('seqTick') && main.includes('seqIn') && main.includes("getHelp: () =>"), 'hekter i main.js');
  assert.ok(build.includes('helpAfterTry') && build.includes('showMe') && build.includes('setBoost'), 'hekter i build.js');
  assert.ok(pkg.includes('test_buildhelp.mjs'), 'testen står i npm test');
  const logs = [H.logLines.hint('barn1', 3), H.logLines.show('barn1', 5), H.logLines.shown('barn1', 5, 'knapp'), H.logLines.seq('barn1', 'fram', 3.2)];
  assert.ok(logs[0].startsWith('hjelp:') && logs[1].startsWith('hjelp:') && logs[2].startsWith('hjelp:') && logs[3].startsWith('påkrevd bygg:'));
  assert.ok(main.includes("logEv('bygg', `påkrevd bygg: sekvens start"), 'sekvensen logges'); assert.ok(main.includes('solvedLine(reqTries.solved(id))'), 'bestått etter N forsøk logges (R138)');
  for (const k of ['bh.show', 'bh.done', 'bh.none', 'bh.seq']) { assert.ok(DICT_KEYS.nb.includes(k) && DICT_KEYS.en.includes(k), k); }
  assert.equal(T('bh.show'), 'VIS MEG'); assert.equal(TE('bh.show'), 'SHOW ME');
  assert.ok(CHANGES.some((c) => c.id === 'r142-bygg-hjelp') && CHANGES.some((c) => c.id === 'r142-bygg-sekvens'), 'NYTT-rader');
  const ct = rd('changes_text.js'); assert.ok(ct.includes("'r142-bygg-hjelp'") && ct.includes("'r142-bygg-sekvens'"));
}
console.log('test_buildhelp: ok');

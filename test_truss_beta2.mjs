// node test_truss_beta2.mjs: R335 (fra tester: Rune, «fagverket i BETA 2 holder ikke», etter R330). Typiske fagverk slik en spiller tegner dem på sted 16 (BETA 2), med veibanen på
// (slik spillet starter), stiv Familie/Bro-fysikk. Før: de holdt runde 1 (×7), men bare fasiten holdt STOR SEKK (×14); det som røk først var en enkelt stav i fagverket som ble dratt i
// stykker (strekk), ikke festene mot kanten. Nå er lasten på sted 16 lettere (famMassK 7 -> 5: ×5, STOR ×10, KJEMPE ×25): alle de typiske fagverkene holder runde 1 med god margin og
// STOR SEKK, mens en flat rad fortsatt ryker i runde 1 (R330 holder). Alle tallene: node tools/truss_beta2_measure.mjs (og --old). Ekte følelse i PRØV: testes på iPhone.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const M = await import('./tools/truss_beta2_measure.mjs');   // registrerer three-oppslaget
const BM = await import('./build_materials.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js'), SK = await import('./build_sack_logic.js'), ST = await import('./build_stress.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');

// 1) tallene og valgene
assert.deepEqual({ ...BM.TRUSS_MEMBER_DEF }, { on: true, wood: 1, steel: 1 }, 'fagverksstaver: merkes, faktoren er 1 (som en løs stav; admin til finjustering)');
BM.setTrussMemberCfg({ wood: 9, steel: 'x' }); assert.deepEqual({ ...BM.TRUSS_MEMBER }, { ...BM.TRUSS_MEMBER_DEF }, 'ugyldige verdier forkastes');
BM.setTrussMemberCfg({ wood: 1.5 }); assert.equal(BM.trussMemberK('wood'), 1.5); BM.setTrussMemberCfg({ on: false }); assert.equal(BM.trussMemberK('wood'), 1, 'av = 1'); BM.resetTrussMemberCfg(); assert.equal(BM.trussMemberK('rope'), 1, 'tau er ingen fagverksstav');
assert.deepEqual(M.ROUNDS.slice(0, 3).map((r) => r.k), [5, 10, 25], 'rundene på sted 16 i Familie/Bro: ×5, STOR ×10, KJEMPE ×25');
assert.deepEqual(M.roundsOf(M.OLD_FAM_K).slice(0, 3).map((r) => r.k), [7, 14, 35], 'før R335: ×7, ×14, ×35');
assert.equal(JSON.parse(read('tools/ref/bygglab_rom.level.json')).build.sites.find((q) => q.id === 'lab16').grid.stage.famMassK, 5); assert.ok(/langt: \{.*massK: 5, budget: 100/.test(read('tools/make_bygglab.mjs')), 'lasten står i make_bygglab.mjs (scenen og nivået lages derfra)');

// 2) hvilke staver som er fagverksstaver: ingen i en flat rad eller en stige uten skråstaver, alle i et fagverk (også veibanen under trekanttoppene)
const s = M.site(), sim = (def) => BP.createSim(def, { load: 'car', massK: 5, ...F.famOpts(s), walk: true });
assert.deepEqual(sim(M.build(M.FLAT.rods)).members(), [], 'flat rad: ingen fagverksstaver');
const ladder = []; for (let i = 0; i < 8; i++) ladder.push([[-7 + 1.75 * i, 1.75], [-7 + 1.75 * (i + 1), 1.75]]); for (let i = 1; i < 8; i++) ladder.push([[-7 + 1.75 * i, 0], [-7 + 1.75 * i, 1.75]]); ladder.push([[-7, 0], [-7, 1.75]], [[7, 0], [7, 1.75]]);
assert.deepEqual(sim(M.build(ladder)).members(), [], 'stige av rektangler uten skråstaver: ingen fagverksstaver');
{ const m = sim(M.build(M.TRUSSES.warrenLav.rods)).members(); assert.ok(m.length >= 11 + 6 && m.some((id) => /^dk/.test(id)), `Warren: alle stavene og veibanen er fagverksstaver (${m.length})`); }
BP.setStiff(false); assert.deepEqual(sim(M.build(M.TRUSSES.prattLav.rods)).members(), [], 'stiv fysikk av: uendret'); BP.setStiff(true);
assert.deepEqual(BP.createSim(M.build(M.TRUSSES.prattLav.rods), { load: 'car', walk: true }).members(), [], 'Ingeniør (uten Familie/Bro): uendret');

// 3) før R335 (×7, ×14): Pratt av blyant holdt runde 1, men røk på STOR SEKK, og det første som røk var en fagverksstav i strekk (ikke et feste mot kanten)
{ const def = M.build(M.TRUSSES.prattLav.rods), r1 = M.trial(def, 7), r2 = M.trial(def, 14);
  assert.equal(r1.won, true, 'før: runde 1 holdt'); assert.equal(r2.won, false, 'før: STOR SEKK røk');
  assert.ok(r2.first && r2.first.type === 'break' && r2.first.mode === 'tear' && r2.first.member && !r2.anchor, `før: først røk en fagverksstav i strekk (${r2.firstText})`); }

// 4) nå: typiske fagverk av blyant holder runde 1 (med margin: også ×7, den gamle lasten) og STOR SEKK; KJEMPESEKK ryker fortsatt (stigen har et mål)
for (const n of ['prattLav', 'howeLav', 'warrenVHoy', 'warrenLav']) {
  const def = M.build(M.TRUSSES[n].rods);
  for (const k of [7, 10]) assert.equal(M.trial(def, k).won, true, `${M.TRUSSES[n].name} holder ×${k}`);
}
{ const t = M.trial(M.build(M.TRUSSES.prattLav.rods), 25); assert.equal(t.won, false, 'KJEMPESEKK (×25) ryker fortsatt'); }
// stål (der stedet tillater det): veibanen av blyant er bunngurten, så stål-fagverket holder også STOR SEKK
assert.equal(M.trial(M.build(M.TRUSSES.prattLav.rods, 'steel'), 10).won, true, 'Pratt av stål holder STOR SEKK');
// 5) R330 holder: bare veibanen (flat rad) ryker i runde 1
assert.equal(M.trial(M.build(M.FLAT.rods), 5).won, false, 'flat rad ryker i runde 1');

// 6) forståelse: forklaringen sier at en stav i fagverket røk og hvorfor; sekk-runden sier hvorfor og gir et fagverkstips
assert.equal(ST.whyBroke([{ kind: 'tear', id: 'st3', t: 1, u: 0, v: 0, member: true }]).key, 'build.why.trusstear');
assert.equal(ST.whyBroke([{ kind: 'buckle', id: 'st3', t: 1, u: 0, v: 0, member: true }]).key, 'build.why.trusspress');
assert.equal(ST.whyBroke([{ kind: 'tear', id: 'st3', t: 1, u: 0, v: 0 }]).key, 'build.why.tear', 'en løs stav: som før');
assert.equal(ST.whyBroke([{ kind: 'run', id: 'st3', t: 1, u: 0, v: 0 }]).key, 'build.why.run');
{ const b = SK.sackBreakInfo({ kind: 'tear', id: 'st5', u: -4.6, v: 0.8, member: true }, [{ u: -7, v: 0 }, { u: 7, v: 0 }], 'rod_wood_175'); assert.deepEqual([b.part, b.how, b.truss, b.where], ['rod', 'tear', true, 'mid']); }
{ const b = SK.sackBreakInfo({ kind: 'hinge', id: 'h1', u: -6.8, v: 0 }, [{ u: -7, v: 0 }, { u: 7, v: 0 }]); assert.deepEqual([b.part, b.how ?? null, !!b.truss, b.where], ['joint', null, false, 'left']); }
const i18n = read('i18n.js');
for (const k of ['build.why.run', 'build.why.trusstear', 'build.why.trusspress', 'sack.how.tear', 'sack.how.crush', 'sack.how.buckle', 'sack.how.run', 'sack.tip.truss', 'sack.inTruss']) assert.equal(i18n.split(`'${k}':`).length - 1, 2, `${k}: norsk og engelsk`);
const build = read('build.js');
assert.ok(/sack\.how\./.test(build) && /sack\.tip\.truss/.test(build) && /sack\.inTruss/.test(build) && /member: true/.test(build), 'sekk-runden og forklaringen bruker hvorfor og fagverkstipset');
assert.ok(/fagverksstaver \$\{TRUSS_MEMBER\.on/.test(build) && /stav i fagverk, R335/.test(build), 'PRØV-loggen sier hvordan fagverksstavene står, og når en fagverksstav ryker');

// 7) innstillinger, logg, tekster og dokumentasjon
const main = read('main.js');
for (const id of ['trussmemberwood', 'trussmembersteel']) assert.ok(new RegExp(`rg\\('${id}', 'admin'`).test(main), `${id} i SETTINGS (admin)`);
for (const id of ['trussmemberwood', 'trussmembersteel']) assert.ok(read('settings_text.js').includes(id + ':'), `${id}: tekst`);
assert.ok(/setTrussMemberCfg\(\{ wood: trussMemNum\('wood'\)/.test(main) && /logEv\('bygg', `R335 fagverksstaver/.test(main), 'verdiene settes ved oppstart og logges');
assert.ok(/trussmember/.test(read('docs/INNSTILLINGER.md')), 'docs/INNSTILLINGER.md');
assert.ok(/test_truss_beta2\.mjs/.test(read('package.json')), 'i npm test');
console.log('fagverket i BETA 2 holder (R335) grønn');

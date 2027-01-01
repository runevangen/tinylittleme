// node test_buildtpl.mjs: R201, ferdige maler i bygging. Malene lager gyldige bygg som vinner i den deterministiske fysikken, kan angres i ett trinn, koster som delene i dem,
// vises etter hjelpenivå (Nybegynner alle med forklaring, Medium færre uten, Ekspert ingen), er like for Brobygger og Byggeskolen (delt kode), og finnes på begge språk.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const FB = await import('./build_family.js');
const T = await import('./buildtpl_logic.js'), BL = await import('./build_logic.js'), BP = await import('./build_phys.js'), LG = await import('./bygglab_logic.js'), G = await import('./grid_logic.js'), BB = await import('./build_budget.js');
const { classicDef } = await import('./build_roles.js'), PG = await import('./grid_play.js'), BH = await import('./buildlevel_logic.js');
const { DICT_KEYS, tl } = await import('./i18n.js');
const rd = (n) => fs.readFileSync(new URL(`./${n}`, import.meta.url), 'utf8');
const lvl = (n) => JSON.parse(rd(`levels/${n}.level.json`)), clone = (x) => JSON.parse(JSON.stringify(x));
const lab = lvl('bygglab'), site = (id) => lab.build.sites.find((s) => s.id === id);
const labB = (id) => { const s = clone(site(id)), types = {}, B = BL.createBuild(s, types, []); LG.labFill(B, types); return B; };
const sim = (B, ld) => BP.runSim(classicDef(B.site, B.placed, B.links), ld ? { load: ld } : {});
const loadsOf = (s) => (s.loads?.length ? s.loads : [undefined]);

// 1) klassiske maler: gyldige bygg som vinner (Bygglab har alle deler), samme resultat hver gang, ett trinn i ANGRE
const WIN = { bridge: ['lab1', 'lab4', 'lab5', 'lab7', 'lab8', 'lab9'], spring: ['lab1', 'lab4', 'lab5', 'lab6', 'lab7', 'lab8', 'lab9', 'lab10'], draw: ['lab1', 'lab4', 'lab5', 'lab7', 'lab8', 'lab9'], seesaw: ['lab3'] };
for (const [id, sites] of Object.entries(WIN)) for (const sid of sites) {
  const B = labB(sid), r = T.applyClassic(B, id); assert.ok(r.ok, `${id} på ${sid}: ${r.why}`);
  assert.ok(r.placed.length >= 1 && B.placed.length === r.placed.length && B.links.length === r.links.length, `${id}/${sid}: delene og feste ligger inne`);
  for (const ld of loadsOf(B.site)) { const a = sim(B, ld), b = sim(B, ld); assert.equal(a.result, 'won', `${id} på ${sid} ${ld || ''}: vinner (${a.reason})`); assert.deepEqual(a, b, 'fysikken er deterministisk'); assert.equal(a.breaks.length + a.linkBreaks.length, 0, 'ingen brudd'); }
  assert.equal(B.history.length, 1, `${id}/${sid}: hele malen er ETT trinn i ANGRE`); assert.ok(BL.undo(B) && B.placed.length === 0 && B.links.length === 0, 'ANGRE tar hele malen bort');
  const B2 = labB(sid); T.applyClassic(B2, id); const B3 = labB(sid); T.applyClassic(B3, id); assert.deepEqual([B2.placed, B2.links], [B3.placed, B3.links], 'samme mal gir samme bygg');
}
// Vippe-brettene (egne deler i brettet): malen vinner der også
for (const [n, sid] of [['vippe', 'vippe1'], ['vippe2', 'vippe2a']]) {
  const L = lvl(n), s = clone(L.build.sites.find((q) => q.id === sid)), types = Object.fromEntries(L.build.parts.map((p) => [p.id, p.type])), B = BL.createBuild(s, types, L.build.parts.map((p) => p.id));
  assert.ok(T.applyClassic(B, 'seesaw').ok, `${n}: vippa legges inn`); assert.equal(sim(B).result, 'won', `${n}: malen vinner`);
}
// malene kan justeres del for del: flytt, roter og fjern virker som på egne deler
{ const B = labB('lab5'); T.applyClassic(B, 'bridge'); const [a, b] = B.placed.map((p) => p.id); assert.ok(BL.place(B, a, -3, 1, 0), 'flytt en del'); assert.ok(BL.rotate(B, b, BL.ROT_STEP), 'roter'); assert.ok(BL.remove(B, a) && !B.links.some((l) => l.a === a || l.b === a), 'slett en del tar festene med'); assert.equal(B.history.length, 4); }

// 2) pris: malen koster som delene (ingen gratis løsning), og forhåndsprisen = pris etter innlegging
{ const B = labB('lab5'), d = T.dryRun(B, 'bridge'); assert.ok(d.ok && B.placed.length === 0, 'prøv-bygget rører ikke det ekte'); const c0 = BB.starsFor(B.site, B.placed, B.links).cost; T.applyClassic(B, 'bridge');
  const c1 = BB.starsFor(B.site, B.placed, B.links).cost, cd = BB.starsFor(d.B.site, d.B.placed, d.B.links).cost; assert.ok(c1 > c0, 'malen koster noe'); assert.equal(cd, c1, 'forhåndsprisen stemmer');
}

// 3) når vises hvilken mal: stedet, delene i brettet, åpne festedeler, prøve og hjelpenivå
{ const B = labB('lab5'), ids = (o) => T.listTemplates({ B, ...o }).map((t) => t.id);
  assert.deepEqual(ids({ level: 'much' }), ['bridge', 'spring', 'draw'], 'Nybegynner: alle maler som passer stedet'); assert.deepEqual(ids({ level: 'some' }), ['bridge'], 'Medium: færre (bare de grunnleggende)'); assert.deepEqual(ids({ level: 'none' }), [], 'Ekspert: MALER skjules');
  assert.ok(T.listTemplates({ B, level: 'much' }).every((t) => t.say === true) && T.listTemplates({ B, level: 'some' }).every((t) => t.say === false), 'forklaring bare på Nybegynner');
  assert.deepEqual(ids({ level: 'much', on: false }), [], 'innstillingen av: ingen maler'); assert.deepEqual(ids({ level: 'much', sim: true }), [], 'ingen maler under prøven');
  assert.deepEqual(ids({ level: 'much', kindOpen: (k) => k !== 'spring' && k !== 'pulley' }), ['bridge'], 'bare maler med festedeler som er åpne i brettet');
  for (const lv of BH.BHELP) assert.deepEqual(T.listTemplates({ B, level: lv }).length > 0, BH.templatesOf(lv).show, 'samme regel som R199 (templatesOf)');
  const e = BL.createBuild(clone(site('lab5')), {}, []); assert.deepEqual(ids.call(null, { level: 'much' }).length, 3); assert.deepEqual(T.listTemplates({ B: e, level: 'much' }), [], 'tomt delebrett: ingen maler');
  assert.equal(T.classicOk('bridge', e).why, 'parts'); assert.equal(T.classicOk('seesaw', B).why, 'site', 'vippe passer ikke et sted uten eget anker');
  // delene mangler: bare korte planker nok til en bro? to korte (8) dekker 7 + 0,8: ja, men uten planker: nei
  const few = BL.createBuild(clone(site('lab5')), { x: 'block', y: 'block' }, ['x', 'y']); assert.deepEqual(T.listTemplates({ B: few, level: 'much' }), [], 'uten planker finnes ingen bro-mal');
  assert.ok(T.TPL.max <= 5 && T.listTemplates({ B, level: 'much' }).length <= T.TPL.max, '3–5 maler om gangen');
}
// maler bruker delene fra brettet (id-ene), ikke nye: en brukt del brukes ikke to ganger
{ const types = {}, B = BL.createBuild(clone(site('lab5')), types, []); for (const [i, t] of [['a', 'plank_l'], ['b', 'plank_s'], ['c', 'plank_l']]) { types[i] = t; B.have.push(i); } B.types = types;
  assert.ok(T.applyClassic(B, 'bridge').ok); assert.deepEqual(B.placed.map((p) => p.id).sort(), ['a', 'b']); assert.ok(!T.applyClassic(B, 'bridge').ok, 'nå er det bare én lang planke igjen: ingen ny bro'); assert.equal(B.history.length, 1, 'mislykket mal legger ikke igjen spor'); }

// 4) rutenett: fagverk over kjøredekket, ett trinn i ANGRE, dekket står, alle laster vinner
const mkG = (s, deck = true) => { const B = BL.createBuild(clone(s), {}, []); B.gridDeck = deck; G.setMode(B, 'grid'); return B; };
for (const [name, sid] of [['bygglab', 'lab1'], ['bygglab', 'lab8'], ['bro', 'bro1'], ['kjokkenbro', 'kjokken1']]) {
  const L = lvl(name); PG.ensurePlayGrid?.(L.build.sites); const s = L.build.sites.find((q) => q.id === sid);
  for (const id of ['truss', 'tall', ...(sid === 'lab8' ? [] : ['cheap'])]) {
    const B = mkG(s), r = T.applyGrid(B, id); assert.ok(r.ok && r.rods >= 9, `${id} på ${sid}`); assert.equal(B.history.length, 1, 'ett trinn i ANGRE');
    G.GRIDOPT.pass = true; for (const ld of id === 'tall' || name !== 'bro' ? ['ball', 'car', 'robot', 'figure'] : ['ball', 'robot', 'figure']) assert.equal(BP.runSim(G.simDefAuto(B).def, { load: ld, ...(name === 'bygglab' ? { ...FB.famOpts(s), walk: true } : {}) }).result, 'won', `${id} på ${sid} ${ld}`);
    assert.ok(G.gUndo(B) && B.rg.rods.every((q) => q.deck) && B.rg.rods.length >= 4, 'ANGRE tar malen bort, dekket står');
    const B2 = mkG(s); T.applyGrid(B2, id); const B3 = mkG(s); T.applyGrid(B3, id); assert.equal(JSON.stringify(B2.rg), JSON.stringify(B3.rg), 'samme mal gir samme bygg');
  }
  const B = mkG(s), c = (m) => { T.applyGrid(B, m); const r = BB.starsFor(B.site, B.placed, B.links).cost; G.gUndo(B); return r; };
  assert.ok(c('cheap') < c('truss') && c('truss') < c('tall'), 'billig < fagverk < høy');
}
{ const B = mkG(site('lab1')), ids = (level) => T.listTemplates({ B, level }).map((t) => t.id); assert.deepEqual(ids('much'), ['truss', 'cheap', 'tall']); assert.deepEqual(ids('some'), ['truss']); assert.deepEqual(ids('none'), []);
  const C = BL.createBuild(clone(site('lab1')), {}, []); assert.ok(!T.applyGrid(C, 'truss').ok, 'klassisk modus: rutenett-malen passer ikke'); assert.deepEqual(T.listTemplates({ B: mkG(site('lab1'), false), level: 'much' }).map((t) => t.id), ['truss', 'cheap', 'tall'], 'dekk legges til av malen selv'); }
// steder uten kjøredekk eller uten bro: ingen mal
{ const t = lvl('trapp'); const B = BL.createBuild(clone(t.build.sites[0]), Object.fromEntries(t.build.parts.map((p) => [p.id, p.type])), t.build.parts.map((p) => p.id)); assert.deepEqual(T.listTemplates({ B, level: 'much' }), [], 'Trapp: ingen bro-maler'); }

// 5) delt kode (R101): modulene vet ikke om enkeltbrett; begge byggeskjermene bruker dem; Ekspert skjuler knappen
const logic = rd('buildtpl_logic.js'), view = rd('buildtpl_view.js'), bld = rd('build.js'), main = rd('main.js'), idx = rd('index.html');
assert.ok(!/levelId|lab1|lab\.key|bygglab/.test(logic + view), 'ingen enkeltbrett i malkoden');
assert.match(bld, /createTemplates\(/); assert.match(bld, /screenOn: \(\) => !!active && bux\.on\(\)/, 'byggeskjermen'); assert.match(bld, /tpl\.frame\(\)/); assert.match(bld, /tplCss\(\)/);
assert.match(idx, /'buildtpl_logic', 'buildtpl_view'/, 'modulene er i files'); assert.match(main, /fl\('buildtpl', 'spill'/, 'valget i SETTINGS (Bygging og Byggeskolen)'); assert.match(main, /getTpl: \(\) => buildTplOn/);
assert.match(view, /logEv\('bygg', logLine\(id, 'valgt'/); assert.equal(T.logLine('bridge', 'valgt', '2 deler, 1 feste'), 'mal: bridge (valgt, 2 deler, 1 feste)');
assert.match(view, /min-height:52px/, 'store trykkflater'); assert.match(view, /height:44px/);
// 6) tekster på begge språk (nb og en), nevner knappene, ikke taster
for (const k of [...T.tplKeys(), 'bt.btn', 'bt.aria', 'bt.head', 'bt.close', 'bt.cost', 'bt.done', 'bt.none']) { assert.ok(DICT_KEYS.nb.includes(k), `nb: ${k}`); assert.ok(DICT_KEYS.en.includes(k), `en: ${k}`); }
assert.ok(/ANGRE/.test(tl('nb', 'bt.head')) && /UNDO/.test(tl('en', 'bt.head')) && !/\b(tast|key|Space)\b/i.test(tl('nb', 'bt.done') + tl('en', 'bt.done')));
assert.ok(/buildtpl: \[/.test(rd('settings_text.js')), 'forklaring til ⚙-valget på begge språk');
console.log('test_buildtpl: ok');

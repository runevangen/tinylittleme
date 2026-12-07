// node test_labhint.mjs: R233, VIS LØSNING i Byggeskolen (labhint_logic.js, labhint_view.js, hekter i build.js og main.js).
// Alle ti steder har forklaring (nb og en) og en løsning innen budsjett; knappen kommer først etter et mislykket forsøk; Tau og gummi forklarer at broen må henges opp.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as H from './labhint_logic.js';
import { tl } from './i18n.js';
import { labSitesOf, labTaskKey } from './bygglab_logic.js';
import * as BP from './build_phys.js';

const L = JSON.parse(fs.readFileSync('./levels/bygglab.level.json', 'utf8')), sites = labSitesOf(L);
assert.equal(sites.length, 15, 'femten steder (R237)');
const nb = (k, v) => tl('nb', k, v), en = (k, v) => tl('en', k, v);

// 1) forklaring og løsning på alle steder
for (const s of sites) {
  for (const [name, T] of [['nb', nb], ['en', en]]) { const t = T(labTaskKey(s), { n: 8 }); assert.ok(t && t !== labTaskKey(s) && t.length > 20, `${s.id} ${name}: oppgavetekst`); assert.ok(!/\b(mellomrom|space|tast|key press)\b/i.test(t), `${s.id}: ingen taster`); }
  const sol = H.solutionOf(s); assert.ok(sol, `${s.id}: har en løsning å vise`);
  assert.ok(H.ghostBuildOf(s).placed.length === sol.placed.length, `${s.id}: ghost-bygg`);
  assert.notEqual(H.ghostBuildOf(s).placed, sol.placed, `${s.id}: ghosten er en kopi (spillerens deler røres aldri)`);
  const c = H.solutionCheck(s);
  if (c.budget) assert.ok(c.within, `${s.id}: første løsning (kostnad ${c.cost}) innen budsjett ${c.budget}`);
}
// 2) Tau og gummi: forklaringen sier at broen må henges opp; to stjerner og tre stjerner kan nås med oppgitte løsninger
{
  const t = sites.find((s) => s.lab.key === 'tau');
  assert.match(nb(labTaskKey(t)), /Tau og gummi holder bare strekk: heng broen opp i taket\./); assert.match(en(labTaskKey(t)), /Rope and band only hold when pulled: hang the bridge from the ceiling\./);
  assert.equal(H.solutionCheck(t).budget, 6); const stars = t.lab.solutions.map((q) => ({ n: q.name, ...H.solutionCheck(t, q) }));
  assert.ok(stars.some((q) => q.stars === 3 && q.cost <= H.solutionCheck(t).budget), 'tre stjerner nås med en oppgitt løsning');
  const band = t.lab.solutions.find((q) => q.links.some((l) => l.kind === 'band')); assert.ok(band, 'løsning med gummistrikk finnes');
  const bc = H.solutionCheck(t, band); assert.ok(bc.stars >= 2 && bc.cost <= 6, `gummistrikk-løsningen gir minst to stjerner innen budsjett 6 (kostnad ${bc.cost}, ${bc.stars} stjerner)`);
  for (const q of t.lab.solutions) assert.equal(BP.runSim({ site: t, placed: q.placed, links: q.links }, { load: t.loads?.[0] || undefined }).result, 'won', `«${q.name}» vinner med dagens fysikk`);
}
// 3) når knappen vises
const s5 = sites[4], base = { on: true, lab: true, site: s5, fails: 1, sim: false };
assert.ok(H.hintAvailable(base)); assert.ok(!H.hintAvailable({ ...base, fails: 0 }), 'ikke før et mislykket forsøk');
assert.ok(!H.hintAvailable({ ...base, on: false }) && !H.hintAvailable({ ...base, lab: false }) && !H.hintAvailable({ ...base, sim: true }) && !H.hintAvailable({ ...base, site: { lab: {} } }));
assert.ok(H.hintShown({ ...base, toggled: true }) && !H.hintShown({ ...base, toggled: false }));
// 4) tellingen (med og uten lagring, ugyldig lagring)
{
  const mem = {}, st = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } }, f = H.createLabFails(st);
  assert.equal(f.count('lab5'), 0); assert.equal(f.add('lab5'), 1); assert.equal(f.add('lab5'), 2); assert.equal(f.count('lab5'), 2); assert.equal(f.count('lab1'), 0); f.clear('lab5'); assert.equal(f.count('lab5'), 0);
  const bad = H.createLabFails({ get: () => 'rot', set: () => { throw new Error('x'); } }); assert.equal(bad.count('x'), 0); assert.equal(bad.add('x'), 1);
  assert.equal(H.createLabFails(null).add('a'), 1);
}
// 5) ghost-tegning (uten DOM): tegner delene og koblingene, ingen tester av piksler
{
  const { drawLabGhost } = await import('./labhint_view.js'), calls = [], g = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 40 }) : (...a) => calls.push(k)), set: () => true });
  const n = drawLabGhost(g, H.ghostBuildOf(s5), (u, v) => ({ x: 100 + u * 20, y: 300 - v * 20 }), 20, 'x'); assert.equal(n, H.solutionOf(s5).placed.length + H.solutionOf(s5).links.length); assert.ok(calls.includes('save') && calls.includes('restore'));
  assert.equal(drawLabGhost(g, null, () => ({ x: 0, y: 0 })), 0);
}
// 6) hektene: valg i SETTINGS, build.js, index.html, logging og tekster
{
  const main = fs.readFileSync('./main.js', 'utf8'), build = fs.readFileSync('./build.js', 'utf8'), idx = fs.readFileSync('./index.html', 'utf8');
  assert.ok(/fl\('labhint', 'spill'/.test(main) && main.includes('getLabHint'), 'valget i SETTINGS og koblet');
  assert.ok(build.includes('createLabHint') && build.includes('drawLabGhost') && build.includes("logEv('bygglab', lhOpen"), 'build.js bruker modulene og logger');
  for (const f of ['labhint_logic', 'labhint_view']) assert.ok(idx.includes(`'${f}'`), `${f} står i files i index.html`);
  for (const k of H.KEYS) { assert.ok(nb(k) !== k, `nb ${k}`); assert.ok(en(k) !== k, `en ${k}`); }
  assert.ok(!/taste|mellomrom/i.test(nb('lab.hint.show') + nb('lab.hint.hide')));
}
console.log('test_labhint ok');

// node test_buildramp.mjs: R218 (fra Rune, Kjøkken `kjokk1`): «figuren går gjennom planke». Årsak: en planke brattere enn 30° uten valgt rolle er BJELKE (R157), og lasten går forbi bjelker.
// Bevis: (1) reproduksjon i PRØV (build_phys.js): bratt planke går figuren gjennom, med GULV valgt står den på/stoppes av planken; (2) varselet før PRØV finner akkurat disse plankene;
// (3) valg, tekster, logg og dokumentasjon er på plass. Ekte følelse på telefon testes på iPhone.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as BP from './build_phys.js';
import * as R from './build_roles.js';
import { makeT } from './i18n.js';
const src = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const site = JSON.parse(src('levels/kjokken.level.json')).build.sites[0];
assert.equal(site.id, 'kjokk1');
const deg = (d) => d * Math.PI / 180;
const ramp = (d, role) => { const rot = deg(d), len = 4, cx = -1.5 + len / 2 * Math.cos(rot), cy = 0.35 + len / 2 * Math.sin(rot); return { id: 'bx1', type: 'plank_s', u: cx, v: cy, rot, ...(role ? { role } : {}) }; };
const tape = (p) => ({ id: 'k1', kind: 'tape', a: 'bx1', la: { x: -1.9, y: 0 }, b: null, lb: null, g: { u: p.u - 2 * Math.cos(p.rot), v: p.v - 2 * Math.sin(p.rot) } });
// antall bilder der figuren sitter oppå selve planken (gjennom = inne i linjen)
function run(p, linked) {
  const sim = BP.createSim(R.classicDef(site, [p], linked ? [tape(p)] : [])); let inside = 0, maxY = 0;
  while (sim.state.state === 'run' && sim.t < 8) {
    sim.step(); const F = sim.figure; maxY = Math.max(maxY, F.y); const ps = sim.pose().parts[0];
    for (let i = 0; i + 1 < ps.pts.length; i++) { const a = ps.pts[i], b = ps.pts[i + 1], dx = b.u - a.u, dy = b.v - a.v, t = Math.max(0, Math.min(1, ((F.x - a.u) * dx + (F.y - a.v) * dy) / (dx * dx + dy * dy))); if (Math.hypot(a.u + t * dx - F.x, a.v + t * dy - F.y) < 0.25) { inside++; break; } }
  }
  return { inside, maxY };
}
for (const linked of [false, true]) {
  const beam = ramp(40), floor = ramp(40, 'gulv');
  assert.equal(R.partRole(beam), 'bjelke', 'bratt planke er bjelke av seg selv');
  assert.ok(run(beam, linked).inside > 30, `reproduksjon (${linked ? 'med bånd til underlaget' : 'uten bånd'}): figuren går gjennom en bratt planke uten valgt rolle`);
  const f = run(floor, linked); assert.ok(f.inside === 0 && f.maxY > 1, `med GULV valgt stoppes figuren av planken og går opp på den (${linked}, høyde ${f.maxY.toFixed(2)})`);
}
assert.equal(run(ramp(20), true).inside, 0, 'flat nok planke er gulv: figuren går ikke gjennom');
// varselet
const P = (id, type, u, v, rot = 0, role) => ({ id, type, u, v, rot, ...(role ? { role } : {}) });
assert.deepEqual(R.classicRamps([ramp(40)]), ['bx1'], '40° uten valgt rolle varsles');
assert.deepEqual(R.classicRamps([ramp(40, 'bjelke')]), [], 'valgt BJELKE er med vilje: ingen varsel');
assert.deepEqual(R.classicRamps([ramp(40, 'gulv')]), [], 'valgt GULV: ingen varsel');
assert.deepEqual(R.classicRamps([ramp(25), ramp(30)]), [], 'flatere enn 30° er gulv');
assert.deepEqual(R.classicRamps([ramp(85)]), [], 'nesten loddrett er støttestav, ikke rampe');
assert.deepEqual(R.classicRamps([P('b', 'block', 0, 0.75, deg(40))]), [], 'klosser er alltid gulv');
assert.deepEqual(R.classicRamps([ramp(-40)]), ['bx1'], 'også skrått den andre veien');
R.ROLEOPT.ramp = false; assert.deepEqual(R.classicRamps([ramp(40)]), [], 'av = ingen varsel'); R.ROLEOPT.ramp = true;
R.ROLEOPT.pass = false; assert.deepEqual(R.classicRamps([ramp(40)]), [], 'rolleordningen av = ingen varsel'); R.ROLEOPT.pass = true;
// hekter, tekster, innstilling, dokumentasjon
const bld = src('build.js'), main = src('main.js');
assert.match(bld, /classicRamps\(B\.placed\)/, 'startSim bruker varselet (delt kode: broene og Byggeskolen)'); assert.match(bld, /simRamp \? T\('role\.rampHint'\)/, 'hint-linjen under prøven nevner det (toast ligger bak byggeskjermen)');
assert.match(bld, /varsel før prøven \$\{active\.id\}: bratt planke/, 'logges');
assert.match(main, /fl\('buildrampwarn', 'admin'/); assert.match(main, /tlm\.buildrampwarn/);
for (const l of ['nb', 'en']) { const { T } = makeT(() => l); assert.ok(T('role.rampHint') && T('role.rampHint') !== 'role.rampHint', l); assert.ok(/GULV|FLOOR/.test(T('role.rampHint')), 'nevner knappen'); assert.ok(!/[Tt]ast|key/.test(T('role.rampHint'))); }
assert.match(src('docs/INNSTILLINGER.md'), /tlm\.buildrampwarn/);
console.log('test_buildramp: ok');

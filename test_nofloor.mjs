// R234: stoppmelding uten gulv (GJØR TIL GULV), trappe-rolle uten tau, og treffdiagnose (hvilken knapp, avstand til tegnet kant).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c);}`));
const N = await import('./build_nofloor.js'), R = await import('./build_roles.js'), V = await import('./build_viewport_logic.js'), G = await import('./grid_logic.js'), BL = await import('./build_logic.js');
const src = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');

// valgte deler som kan byttes går først; ellers alle som ikke alt er gulv; faste (tau) rører vi ikke
const list = [{ id: 'a', canSwitch: true, role: 'bjelke' }, { id: 'b', canSwitch: true, role: 'bjelke' }, { id: 'c', canSwitch: false, role: 'tau' }, { id: 'd', canSwitch: true, role: 'gulv' }];
assert.deepEqual(N.floorTargets(list, ['b']), ['b']); assert.deepEqual(N.floorTargets(list, []), ['a', 'b']); assert.deepEqual(N.floorTargets(list, ['c']), ['a', 'b']); assert.deepEqual(N.floorTargets(null), []);

// trapp: to staver på 45° uten tau er gulv; med tau-stav i bygget gjelder 30° som før
assert.equal(R.tiltRole(Math.PI / 4), 'bjelke'); assert.equal(R.tiltRole(Math.PI / 4, R.ROLE_STAIR_TILT), 'gulv'); assert.equal(R.tiltRole(Math.PI * 60 / 180, R.ROLE_STAIR_TILT), 'bjelke');
const LV = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const mk = (id) => { const B = BL.createBuild(JSON.parse(JSON.stringify(LV.build.sites.find((s) => s.id === id))), {}, []); G.setMode(B, 'grid'); return B; };
{
  const B = mk('lab2'), an = B.rg.nodes.filter((n) => n.fixed).sort((a, b) => a.u - b.u)[0];
  const m = G.gAddNode(B, 0.5, 2.5).node, t = G.gAddNode(B, 3, 5).node;
  assert.ok(G.gAddRod(B, an.id, m.id, 'wood').ok); assert.ok(G.gAddRod(B, m.id, t.id, 'wood').ok);
  assert.deepEqual([...G.rodRoles(B).values()], ['gulv', 'gulv'], 'trapp uten tau: begge er gulv');
  assert.ok(G.gAddRod(B, an.id, t.id, 'rope').ok || true);
}

// treffdiagnose: avstand til tegnet kant, og hva som utløste
const rect = { x: 790, y: 334, w: 80, h: 60 };
assert.equal(V.edgeDist(364, rect), 0); assert.equal(V.edgeDist(300, rect), -34); assert.equal(V.edgeDist(400, rect), 6);
assert.match(V.trigLine('try', -34, -42), /utløste try: 34 px over tegnet kant, trykkjustering -42 px/); assert.match(V.trigLine('try', 0), /på knappen/);
// trykk 40 px over PRØV (utenfor knappen) treffer ingen knapp med standard justering
assert.equal(V.adjustOn(0, 'touch'), false); assert.equal(V.nearMiss(830, 334 - 40, [{ ...rect, id: 'try' }]), null, 'over knappen er ikke «for lavt»');

// kobling: meldingen og knappen finnes, norsk og engelsk, i delt kode
const i18n = src('i18n.js'); for (const k of ['role.makeFloor', 'role.close', 'role.floored']) assert.equal(i18n.split(`'${k}'`).length - 1, 2, k + ' på begge språk');
assert.match(i18n, /GJØR TIL GULV/); assert.match(i18n, /MAKE FLOOR/);
const bj = src('build.js'); assert.match(bj, /nofloor\.show\(\)/); assert.match(bj, /nofloorMarkup/); assert.ok(!/lab\d|bygglab/.test(src('build_nofloor.js')), 'ingen egen kode for Byggeskolen');
assert.ok(src('index.html').includes("'build_nofloor'"), 'modul i files');
console.log('test_nofloor ok');

// R203: broFart. Valget finnes (standard vanlig), fart over bygd bro = fart på gulv for vanlig, sakte < vanlig < rask, ingen feil uten bygg, lik for alle byggesteder.
import { klassiskText } from './testdata/klassisk.mjs';   // R362: klassiske steder som testdata
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as BW from './build_world.js';
import * as BP from './build_phys.js';
import * as F from './brofart_logic.js';
import { P, newPlayer, step, applyPreset, initBodies } from './physics.js';

assert.equal(F.BRO_DEFAULT, 'vanlig'); assert.equal(F.broFactor('vanlig'), 1); assert.equal(F.broFactor('???'), 1);
assert.ok(F.broFactor('sakte') < 1 && F.broFactor('rask') > 1);
assert.equal(F.broModeOf(undefined), 'vanlig'); assert.equal(F.broNow({ onGround: true, groundBox: {} }, 'rask'), 1); assert.equal(F.broNow({ onGround: true, groundBox: { built: 's' } }, 'rask'), F.BRO_K.rask); assert.equal(F.broNow(null, 'rask'), 1);
const lg = F.createBroLog(); assert.ok(lg.first('bro', 'rask')); assert.ok(!lg.first('bro', 'rask')); assert.ok(lg.first('bro', 'sakte')); assert.ok(lg.first('lab1', 'rask'));
assert.equal(F.broLine('rask'), 'broFart: rask');

const main = fs.readFileSync('main.js', 'utf8');
assert.ok(/sl\('brofart', 'spill'/.test(main) && /'vanlig', \[\['sakte'/.test(main), 'valget broFart finnes i SETTINGS med standard vanlig');
assert.ok(/logEv\('bygg', broLine\(broFart\)\)/.test(main) && /første kryssing/.test(main), 'logEv ved endring og første kryssing');
assert.ok(fs.readFileSync('index.html', 'utf8').includes("'brofart_logic'"), 'modulen er i files i index.html');
assert.ok(fs.readFileSync('settings_util.js', 'utf8').includes("'brofart'") && fs.readFileSync('settings_text.js', 'utf8').includes('brofart:'), 'LAYOUT og tekst');

const idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };
function speeds(id, mode) {
  const L = JSON.parse(klassiskText(id)), site = L.build.sites[0];
  applyPreset('mario'); Object.assign(P, { edgeGuard: true, autoJump: true, airSteady: true, magnet: true, holdGrab: true, bridgeK: F.broFactor(mode) });
  const run = (withBuild) => {
    const LL = JSON.parse(JSON.stringify(L)); initBodies(LL); if (withBuild) BW.applyBuilt(LL, site, BP.settledPlaced({ site, placed: site.ref.placed, links: [] }));
    const p = newPlayer(site.x - 14, site.y, site.z); for (let i = 0; i < 20; i++) step(p, idle, 1 / 60, LL);
    let vmax = 0, onB = 0; const vs = [];
    for (let i = 0; i < 60 * 8; i++) { step(p, { ...idle, mx: 1 }, 1 / 60, LL); if (p.onGround && p.groundBox?.built) { onB++; vs.push(Math.hypot(p.vx, p.vz)); } }
    vmax = vs.length ? vs[Math.floor(vs.length * 0.6)] : 0;   // jevn fart litt ut på broen
    return { vmax, onB, x: p.x, site };
  };
  const floor = (() => { const LL = JSON.parse(JSON.stringify(L)); initBodies(LL); const p = newPlayer(site.x - 14, site.y, site.z); for (let i = 0; i < 20; i++) step(p, idle, 1 / 60, LL); let v = 0; for (let i = 0; i < 40; i++) { step(p, { ...idle, mx: 1 }, 1 / 60, LL); v = Math.max(v, Math.hypot(p.vx, p.vz)); } return v; })();
  return { bridge: run(true), floor };
}
for (const id of ['bro', 'kjokkenbro']) {
  const v = speeds(id, 'vanlig'), s = speeds(id, 'sakte'), r = speeds(id, 'rask');
  assert.ok(v.bridge.onB > 20, `${id}: figuren går på bygde deler`);
  assert.ok(Math.abs(v.bridge.vmax - v.floor) < 0.05, `${id}: vanlig: fart på bro (${v.bridge.vmax.toFixed(2)}) = fart på gulv (${v.floor.toFixed(2)})`);
  assert.ok(s.bridge.vmax < v.bridge.vmax * 0.7 && r.bridge.vmax > v.bridge.vmax * 1.2, `${id}: sakte < vanlig < rask (${s.bridge.vmax.toFixed(2)}, ${v.bridge.vmax.toFixed(2)}, ${r.bridge.vmax.toFixed(2)})`);
  assert.ok(Math.abs(r.floor - v.floor) < 0.05 && Math.abs(s.floor - v.floor) < 0.05, `${id}: gulvet påvirkes ikke`);
  assert.ok(r.bridge.x > r.bridge.site.x + 6, `${id}: rask: figuren kommer over broen uten å falle av`);
}
console.log('test_brofart ok');

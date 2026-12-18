// R299: frys og zoom (Brobygging 2.0, prøve)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const F = await import('./build_freeze.js');
assert.equal(F.freezeOn({}), false, 'av som standard');
assert.equal(F.freezeOn({ on: true, lab: false }), false, 'bare i Byggeskolen');
assert.equal(F.freezeOn({ on: true, lab: true, cine: true }), false, 'ikke i kinomodus');
assert.equal(F.freezeOn({ on: true, lab: true }), true);
const sites = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites;
for (const s of sites) { const p = F.gapPoint(s); assert.ok(p && [p.x, p.y, p.z].every(Number.isFinite), `punkt for ${s.id}`); assert.ok(Math.abs(p.x - s.x) <= s.w / 2, `${s.id}: punktet ligger på stedet`); }
assert.deepEqual(F.originOf({ x: 0, y: 0, z: 0.5 }), { x: 50, y: 50 });
assert.deepEqual(F.originOf({ x: 0, y: 0, z: 2 }), { x: 50, y: 50 }, 'bak kameraet: midt på');
const o = F.originOf({ x: 5, y: -5, z: 0.5 }); assert.ok(o.x <= 88 && o.y <= 88, 'holdt unna kantene');
assert.equal(F.gapPoint(null), null);
const main = fs.readFileSync('main.js', 'utf8');
assert.ok(/fl\('buildfreeze', 'bygging'/.test(main) && /tlm\.buildfreeze', false\) === true/.test(main), 'valget ligger under Bygging, av som standard');
console.log('frys og zoom (R299) grønn');

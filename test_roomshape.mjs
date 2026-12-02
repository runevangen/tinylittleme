// node test_roomshape.mjs: R206 romform (room_shape_logic.js, room_shape.js): bjelker, lavere tak, avfasede hjørner og nisje i Stuen, Verkstedet og Barnerommet.
// Ren pynt: ingenting i LEVEL.boxes, kollisjon og rute uendret, delene ligger over det figuren når og ikke over vinduer/gjenstander/rute, ett tegnekall, valget i ⚙ og loggen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RS_SPECS, RS_FAMILIES, RS_DEFAULT, RS_BUDGET, shapeKey, shapeFor, checkShape, bounds, normOn, effectiveOn, logLine, triCount } from './room_shape_logic.js';
import { makeRoomShape } from './room_shape.js';
import { LAYOUT } from './settings_util.js';

assert.equal(RS_DEFAULT, true); assert.equal(normOn(undefined), true); assert.equal(normOn(false), false); assert.equal(normOn('off'), false);
assert.equal(effectiveOn(true, { gfxLow: true }), false, 'Enkel grafikk = av'); assert.equal(effectiveOn(true), true); assert.equal(effectiveOn(false), false);
assert.equal(logLine('stue'), 'romform: stue');
// høyst tre rom, de andre er uberørt
assert.deepEqual(Object.keys(RS_SPECS).sort(), ['barnerom', 'barnerom2', 'stue', 'verksted']); assert.deepEqual(Object.keys(RS_FAMILIES).sort(), ['barnerom', 'stue', 'verksted'], 'tre rom (nivå 5 er samme rom som nivå 2)');
assert.equal(shapeKey('bad'), null); assert.equal(shapeKey('kjokken'), null); assert.equal(shapeKey('bro'), null); assert.equal(shapeKey('lab1'), null); assert.equal(shapeKey('barnerom2'), 'barnerom2'); assert.equal(shapeKey('constructor'), null);
assert.equal(shapeFor('bad', { x0: -1, x1: 1, z0: -1, z1: 1, height: 48 }), null);

const ids = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).map((f) => f.replace('.level.json', ''));
for (const id of ids) {
  const L = JSON.parse(fs.readFileSync(`levels/${id}.level.json`, 'utf8')), sh = shapeFor(id, L.room);
  if (!shapeKey(id)) { assert.equal(sh, null, `${id}: ikke berørt`); continue; }
  assert.ok(sh && sh.pieces.length >= 9, `${id}: har deler`);
  assert.deepEqual(checkShape(sh, L), [], `${id}: trygg plassering`);
  assert.deepEqual(shapeFor(id, L.room), sh, `${id}: deterministisk`);
  // alle fire formene finnes
  const kinds = new Set(sh.pieces.map((p) => p.k)); for (const k of ['beam', 'soffit', 'cove', 'inset', 'frame', 'shelf']) assert.ok(kinds.has(k), `${id}: ${k}`);
  assert.equal(sh.pieces.filter((p) => p.k === 'cove').length, 4, `${id}: fire hjørner`);
  assert.ok(triCount(sh.pieces) <= RS_BUDGET.tris, `${id}: ${triCount(sh.pieces)} trekanter innenfor budsjettet`);
  // ingenting av dette havner i kollisjonsboksene: logikken tar bare brettet og returnerer deler, aldri bokser
  const before = JSON.stringify(L.boxes); shapeFor(id, L.room); assert.equal(JSON.stringify(L.boxes), before, `${id}: LEVEL.boxes uendret`);
  // takdelene ligger høyere enn høyeste flate + figurhøyde
  const reach = Math.max(...L.boxes.filter((b) => b.type !== 'floor' && b.type !== 'wall').map((b) => b.max[1]));
  for (const p of sh.pieces.filter((q) => ['beam', 'soffit', 'cove', 'trim'].includes(q.k))) assert.ok(bounds(p).y0 >= reach + 6, `${id}: ${p.k} over rekkevidden`);
}
// checkShape fanger feil: en del over et vindu, en del for lavt, en del over en gjenstand
{
  const L = JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')), sh = shapeFor('stue', L.room), w = L.windows[0];
  const lowBeam = { ...sh, pieces: [{ k: 'beam', x: 0, y: 6, z: 0, sx: 3, sy: 3, sz: 3, ry: 0, c: 0 }] }; assert.ok(checkShape(lowBeam, L).some((e) => /for lavt/.test(e)));
  const onWin = { ...sh, pieces: [{ k: 'frame', x: w.pos[0], y: w.pos[1], z: w.pos[2], sx: 4, sy: 4, sz: 1, ry: 0, c: 0 }] }; assert.ok(checkShape(onWin, L).some((e) => /vindu/.test(e)));
  const onBox = { ...sh, pieces: [{ k: 'frame', x: 20, y: 5, z: -15, sx: 3, sy: 3, sz: 3, ry: 0, c: 0 }] }; assert.ok(checkShape(onBox, L).some((e) => /ligger over/.test(e)));
}
{ // dører og annen veggdekor (decor) regnes med
  const L = JSON.parse(fs.readFileSync('levels/barnerom.level.json', 'utf8')), sh = shapeFor('barnerom', L.room);
  const onDoor = { ...sh, pieces: [{ k: 'frame', x: 2, y: 20, z: 27.5, sx: 8, sy: 8, sz: 1, ry: 0, c: 0 }] }; assert.ok(checkShape(onDoor, L).some((e) => /dekor door/.test(e)), 'nisje over døra fanges');
}
// tegningen: ett tegnekall (én mesh), ett materiale, riktig antall trekanter, skjules i plan-visning og med valget av
{
  const THREE = await import('./lib/three.module.min.js').catch(() => null);
  if (THREE) {
    const L = JSON.parse(fs.readFileSync('levels/verksted.level.json', 'utf8')), scene = new THREE.Scene();
    const rs = makeRoomShape({ THREE, scene, levelId: 'verksted', room: L.room, on: true }); assert.ok(rs);
    assert.equal(scene.children.length, 1, 'én mesh = ett tegnekall'); assert.ok(Array.isArray(rs.mesh.material) === false);
    assert.equal(rs.mesh.geometry.index.count / 3, rs.tris, 'trekanter'); assert.ok(rs.mesh.visible && rs.mesh.userData.noDetail);
    rs.update(false); assert.equal(rs.mesh.visible, false, 'skjult i plan-visning'); rs.update(true); assert.equal(rs.mesh.visible, true);
    rs.setOn(false); rs.update(true); assert.equal(rs.mesh.visible, false, 'valget av'); rs.setOn(true); assert.equal(rs.mesh.visible, true);
    assert.equal(makeRoomShape({ THREE, scene: new THREE.Scene(), levelId: 'bad', room: L.room }), null);
    const off = makeRoomShape({ THREE, scene: new THREE.Scene(), levelId: 'stue', room: JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')).room, on: true, gfxLow: true }); assert.equal(off.mesh.visible, false, 'Enkel grafikk: av');
  }
}
// hekter: modul i index.html, valg i SETTINGS (riktig gruppe, standard på, tekster nb/en), logging, plan-visning
const main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8');
assert.ok(/'room_shape_logic', 'room_shape'/.test(idx), 'modulene i index.html');
assert.ok(/fl\('romform', 'spill'.*?true, \(\) => roomShapeOn/.test(main), 'valget romform, standard på'); assert.ok(LAYOUT.grafikk.includes('romform'), 'i gruppen Grafikk');
assert.ok(/romform: \['.+', '.+'\]/.test(st), 'tekst på norsk og engelsk');
assert.ok(/logEv\('grafikk', `\$\{rsLog\(rshape\.key\)\}/.test(main), "logEv('grafikk', 'romform: <rom>')"); assert.ok(/rshape\.update\(mode !== 'plan'\)/.test(main), 'skjules i plan');
assert.ok(/gfxLow \|\| scanVis \|\| isRoomId\(levelId\) \? null : makeRoomShape/.test(main), 'ikke i Enkel grafikk, skannet rom eller egne brett');
console.log('test_roomshape: ok');

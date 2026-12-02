// node test_wallthings.mjs: R207 ting på veggene (wall_things_logic.js, wall_things.js): bilder, speil, klokke, plakat, knagger, små hyller og gardin.
// Ren pynt: ingenting i LEVEL.boxes, plassering stabil fra brett-id, aldri over dører/vinduer/grep/mål/rute, få tegnekall og trekanter, valget i ⚙ og loggen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WT_VALUES, WT_DEFAULT, WT_BUDGET, WT_MAX_DEPTH, WT_STEPS, normLevel, effectiveLevel, logLine, wallThingsKey, thingsFor, selectThings, checkThings, triCount, piecesOf, wallsOf, bounds, counts, obstacles } from './wall_things_logic.js';
import { makeWallThings } from './wall_things.js';
import { LAYOUT } from './settings_util.js';

assert.deepEqual(WT_VALUES, ['off', 'few', 'many']); assert.equal(WT_DEFAULT, 'few'); assert.equal(normLevel(undefined), 'few'); assert.equal(normLevel('many'), 'many'); assert.equal(normLevel('xx'), 'few'); assert.equal(WT_STEPS.length, 3);
assert.equal(effectiveLevel('many', { gfxLow: true }), 'off', 'Enkel grafikk = av'); assert.equal(effectiveLevel('many', { lowOn: true }), 'few', 'Lav profil gir høyst få'); assert.equal(effectiveLevel('many'), 'many'); assert.equal(effectiveLevel('off'), 'off');
assert.equal(logLine('few', 3), 'veggting: few (3 ting)'); assert.equal(logLine('off'), 'veggting: off');
assert.equal(wallThingsKey('lab3'), null, 'ikke i Byggeskolen'); assert.equal(wallThingsKey('bygglab'), null); assert.equal(wallThingsKey('room_abc-1'), null, 'ikke i egne brett'); assert.equal(wallThingsKey('stue'), 'stue');
assert.equal(thingsFor('stue', { boxes: [] }), null, 'uten rom: ingen pynt');

const ids = fs.readdirSync('levels').filter((f) => f.endsWith('.level.json')).map((f) => f.replace('.level.json', '')).filter((id) => id !== 'bygglab');
const seenTypes = new Set();
for (const id of ids) {
  const L = JSON.parse(fs.readFileSync(`levels/${id}.level.json`, 'utf8')), set = thingsFor(id, L), before = JSON.stringify(L);
  assert.ok(set, `${id}: har pynt`);
  const few = selectThings(set, 'few'), many = selectThings(set, 'many'), c = counts(L.room);
  assert.ok(few.length >= 2 && few.length <= 3, `${id}: få = 2–3 ting (${few.length})`); assert.ok(many.length >= 3 && many.length <= 6, `${id}: mange = 3–6 ting (${many.length})`); assert.ok(many.length >= few.length);
  assert.ok(c.many >= 3 && c.many <= 6 && c.few >= 2 && c.few <= 3);
  assert.deepEqual(few, many.slice(0, few.length), `${id}: «få» er de første av «mange»`); assert.deepEqual(selectThings(set, 'off'), []);
  assert.deepEqual(checkThings(many, L, id), [], `${id}: trygg plassering (ikke over vindu, dør, grep, mål, rute eller gjenstand)`);
  assert.deepEqual(thingsFor(id, L), set, `${id}: stabil plassering fra brett-id`); assert.equal(JSON.stringify(L), before, `${id}: brettet er uendret (ingen boks, dekor eller rute lagt til)`);
  assert.ok(triCount(many) <= WT_BUDGET.tris && piecesOf(many).length <= WT_BUDGET.maxPieces, `${id}: ${triCount(many)} trekanter innenfor budsjettet`); assert.ok(wallsOf(many).length <= WT_BUDGET.calls, `${id}: høyst ${WT_BUDGET.calls} tegnekall`);
  for (const t of many) { seenTypes.add(t.type); for (const p of t.pieces) { const W = { N: [L.room.z0, 1], S: [L.room.z1, -1], W: [L.room.x0, 1], E: [L.room.x1, -1] }[p.wall]; const bb = bounds(p), depth = (p.wall === 'N' || p.wall === 'S') ? (p.wall === 'N' ? bb.z1 : -bb.z0) - (p.wall === 'N' ? W[0] : -W[0]) : (p.wall === 'W' ? bb.x1 - W[0] : W[0] - bb.x0); assert.ok(depth > 0 && depth <= WT_MAX_DEPTH + 0.01, `${id}: ${p.k} ligger mot veggen (dybde ${depth.toFixed(2)})`); } }
  // alle boksene i brettet ligger utenfor pynten: kollisjon er uendret
  const bad = checkThings(many, { ...L, boxes: [...L.boxes, { id: 'proev', type: 'wood', min: [-1000, 0, -1000], max: [1000, 100, 1000] }] }, id); assert.ok(bad.length > 0, 'checkThings fanger en boks som overlapper');
}
for (const t of ['picture', 'clock', 'shelf', 'curtain', 'mirror', 'poster', 'pegs']) assert.ok(seenTypes.has(t), `typen ${t} brukes et sted`);
// gardin hører til et vindu og ligger ved siden av det
{
  const L = JSON.parse(fs.readFileSync('levels/vippe.level.json', 'utf8')), set = thingsFor('vippe', L), cu = set.things.find((t) => t.type === 'curtain'); assert.ok(cu && cu.pieces.length === 3, 'gardin = stang + to bredder');
  const win = L.windows[cu.win], ww = win.size[0], rod = cu.pieces.find((p) => p.k === 'rod'); assert.ok(rod.sx > ww, 'stanga er bredere enn vinduet');
  for (const d of cu.pieces.filter((p) => p.k === 'drape')) assert.ok(Math.abs(d.x - win.pos[0]) > ww / 2 + 1, 'bredden står ved siden av vinduet, ikke foran det');
}
// sjekken fanger feil
{
  const L = JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')), w = L.windows[0];
  const onWin = [{ type: 'picture', win: undefined, pieces: [{ k: 'frame', wall: 'N', x: w.pos[0], y: w.pos[1], z: w.pos[2] + 1, sx: 4, sy: 4, sz: 1, ry: 0, c: 0 }] }]; assert.ok(checkThings(onWin, L, 'stue').some((e) => /vindu/.test(e)), 'bilde foran vindu fanges');
  const onTv = [{ type: 'picture', pieces: [{ k: 'frame', wall: 'N', x: 39, y: 24.5, z: -27, sx: 4, sy: 4, sz: 1, ry: 0, c: 0 }] }]; assert.ok(checkThings(onTv, L, 'stue').some((e) => /dekor tv/.test(e)), 'bilde foran TV fanges');
  const out = [{ type: 'picture', pieces: [{ k: 'frame', wall: 'N', x: 0, y: 20, z: -29, sx: 4, sy: 4, sz: 1, ry: 0, c: 0 }] }]; assert.ok(checkThings(out, L, 'stue').some((e) => /utenfor/.test(e)), 'utenfor rommet fanges');
  const nish = obstacles(L, 'stue').filter((o) => /romform/.test(o.id)); assert.ok(nish.length >= 9, 'romformen (R206) holdes fri');
}
// tegningen: én mesh per vegg, delt materiale, riktig antall trekanter, skjules med plan/utoning, av med Enkel grafikk
{
  const THREE = await import('./lib/three.module.min.js').catch(() => null);
  if (THREE) {
    const L = JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')), scene = new THREE.Scene();
    const wt = makeWallThings({ THREE, scene, levelId: 'stue', level: L, setting: 'many' }); assert.ok(wt);
    assert.equal(scene.children.length, wt.calls); assert.ok(wt.calls <= WT_BUDGET.calls && wt.calls >= 1, 'høyst ett tegnekall per vegg');
    let tris = 0; const mats = new Set(); for (const m of wt.meshes.values()) { tris += m.geometry.index.count / 3; mats.add(m.material); assert.ok(m.userData.noDetail && !m.castShadow); } assert.equal(tris, wt.tris); assert.equal(mats.size, 1, 'delt materiale');
    assert.equal(wt.count, 6); wt.setLevel('few'); assert.equal(wt.count, 3); assert.equal(scene.children.length, wt.calls, 'gamle meshes fjernes'); wt.setLevel('off'); assert.equal(scene.children.length, 0); assert.equal(wt.count, 0);
    wt.setLevel('many'); const w0 = [...wt.meshes.keys()][0]; wt.update(true, (w) => (w === w0 ? 0.8 : 0)); assert.equal(wt.meshes.get(w0).visible, false, 'vegg som toner ut skjuler pynten'); wt.update(true, () => 0); assert.equal(wt.meshes.get(w0).visible, true); wt.update(false); assert.ok([...wt.meshes.values()].every((m) => !m.visible), 'plan-visning');
    wt.setLevel('many', { lowOn: true }); assert.equal(wt.level, 'few', 'Lav profil gir høyst få');
    const off = makeWallThings({ THREE, scene: new THREE.Scene(), levelId: 'stue', level: L, gfxLow: true, setting: 'many' }); assert.equal(off.calls, 0, 'Enkel grafikk: ingenting tegnes'); assert.equal(off.level, 'off');
    assert.equal(makeWallThings({ THREE, scene: new THREE.Scene(), levelId: 'lab1', level: L }), null);
  }
}
// hekter: modul i index.html, valg i SETTINGS (gruppe Grafikk, standard få, tekster nb/en), logging, skjuling
const main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8');
assert.ok(/'wall_things_logic', 'wall_things'/.test(idx), 'modulene i index.html'); assert.ok(LAYOUT.grafikk.includes('veggting'), 'i gruppen Grafikk');
assert.ok(/sl\('veggting', 'spill'.*?'few', WT_STEPS/.test(main), 'valget veggting, standard få'); assert.ok(/veggting: \['.+', '.+'\]/.test(st), 'tekst på norsk og engelsk');
assert.ok(/logEv\('grafikk', wtLog\(wthings \? wthings\.level : 'off'/.test(main), "logEv('grafikk', 'veggting: <verdi>')"); assert.ok(/wthings\.update\(mode !== 'plan'/.test(main), 'skjules i plan og når veggen toner ut');
assert.ok(/gfxLow \|\| scanVis \|\| isRoomId\(levelId\) \? null : makeWallThings/.test(main), 'ikke i Enkel grafikk, skannet rom eller egne brett'); assert.ok(/wthings\.setLevel\(wallThings, \{ lowOn: on \}\)/.test(main), 'Lav profil');
console.log('test_wallthings: ok');

// node test_nextgfx.mjs: ny grafikk i Barnerommet (beta): valget, filene, oppdelingen og at shaderbitene i three er som ventet
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createHash } from 'node:crypto'; import { crc32 } from 'node:zlib';
import { NEXT_STILL } from './nextgfx_toys.js';
import { NEXT, drawIds, NEXT_ROOMS, nextRoom, nextParam, nextWanted, nextActive, checkRoom, binBytes, splitBin, groupParts, groupBuffers, probeMap, texMemMB, overNext, sunOf, shadowOf, fitBox, FREE, keepClutter, keepDetail, shelfGlow } from './nextgfx_logic.js';

// valget: av som standard, adressen går foran, bare rom med ny utgave, aldri med Enkel grafikk eller Lav profil «På»
assert.equal(nextWanted(undefined), false); assert.equal(nextWanted(true), true); assert.equal(nextWanted(true, '?level=barnerom&nextgfx=0'), false); assert.equal(nextWanted(false, '?nextgfx=1'), true); assert.equal(nextParam('?xnextgfx=1'), null);
const A = (o) => nextActive({ want: true, levelId: 'barnerom', ...o });
assert.ok(A({})); for (const o of [{ want: false }, { levelId: 'barnerom2' }, { levelId: 'bad2' }, { gfxLow: true }, { lowMode: 'on' }, { webgl2: false }]) assert.equal(A(o), false);
{ const su = await import('./settings_util.js'), m0 = fs.readFileSync('main.js', 'utf8'); assert.ok(su.GROUPS.some(([g]) => g === 'rom')); assert.deepEqual(su.LAYOUT.rom, ['nextgfx', 'nextgfx_stue', 'nextgfx_bad']); assert.ok(!/id="mNext"/.test(m0), 'valget ligger bare i ⚙ (R473)'); assert.ok(m0.includes("setNext(v === true || v === 'true', 'innstilling')"), 'nedtrekkslisten gir tekst; det som lagres er sant/usant'); assert.ok(/sl\('nextgfx', 'rom', 'Barnerommet', false, \[\[false, 'Gammel'\], \[true, 'Ny \(beta\)'\]\]/.test(m0)); }

// lite rom: to trekanter i hver sin ting, og én ting i to deler
const j = { v: 1, verts: 9, tris: 3, objects: [{ id: 'a', box: 'seng', mat: 'tre', v0: 0, vn: 3, i0: 0, in: 3 }, { id: 'b', box: 'gulv', mat: 'tre', v0: 3, vn: 3, i0: 3, in: 3 }, { id: 'c', box: 'seng', mat: 'tre', v0: 6, vn: 3, i0: 6, in: 3 }],
  materials: { tre: { map: 't' } }, textures: { t: { file: 't.webp', w: 512, h: 512 } }, lm: { file: 'lys.webp', w: 2048, h: 1024, range: 4 }, probes: { file: 'probe.bin', nx: 3, ny: 2, nz: 3, min: [-10, 0, -10], max: [10, 4, 10] } };
assert.deepEqual(checkRoom(j), []); const mut = (fn) => { const k = structuredClone(j); fn(k); return checkRoom(k).length; };
assert.ok(mut((k) => { k.v = 2; }) && mut((k) => { k.objects[0].mat = 'x'; }) && mut((k) => { k.objects[1].vn = 99; }) && mut((k) => { k.textures.t.file = '../main.js'; }) && mut((k) => { delete k.lm; }) && mut((k) => { k.probes.nx = 1; }) && mut((k) => { delete k.textures.t; }));
const buf = new ArrayBuffer(binBytes(j)), b = splitBin(buf, j); b.pos.forEach((_, i) => { b.pos[i] = i; }); b.uv1.fill(65535); b.idx.set([0, 1, 2, 0, 1, 2, 2, 1, 0]);
assert.throws(() => splitBin(new ArrayBuffer(12), j));
const g = groupParts(j.objects); assert.equal(g.length, 2); assert.deepEqual([g[0].box, g[0].vn, g[0].in], ['seng', 6, 6]);
const q = groupBuffers(b, g[0]); assert.deepEqual([...q.idx], [0, 1, 2, 5, 4, 3]); assert.equal(q.pos[9], 18); assert.equal(q.idx.constructor, Uint16Array); assert.equal(groupBuffers(b, g[1]).pos.buffer, buf, 'én del kopieres ikke');
b.idx[0] = 7; assert.throws(() => groupBuffers(b, g[0]), /utenfor/);
// ting uten egen boks (plakater, lister) samles i ett kall per materiale; bokser tones ut hver for seg og holdes fra hverandre
{ const f = groupParts([...j.objects, { ...j.objects[0], box: 'plakat_1' }, { ...j.objects[0], box: 'list' }], new Set(['seng', 'gulv'])); assert.deepEqual(f.map((x) => [x.box, x.parts.length]), [['seng', 2], ['gulv', 1], [FREE, 2]]); }
assert.ok(keepClutter(0.05) && !keepClutter(2.4)); assert.ok(!keepDetail('PlaneGeometry', 0) && keepDetail('DodecahedronGeometry', 0.1) && !keepDetail('DodecahedronGeometry', 3) && keepDetail('SphereGeometry', 3), 'faste perler blir alltid tegnet'); assert.ok(shelfGlow(0) > 0.3 && shelfGlow(30) === 0);
// prober: første og siste står på min og max (midten av ytterste celle)
const m = probeMap(j.probes), uvw = (p) => p.map((v, i) => v * m.k[i] + m.o[i]); assert.ok(Math.abs(uvw([-10, 0, -10])[0] - 0.5 / 3) < 1e-9 && Math.abs(uvw([10, 4, 10])[1] - 1.5 / 2) < 1e-9 && Math.abs(uvw([0, 2, 0])[2] - 0.5) < 1e-9);
assert.ok(Math.abs(texMemMB(j) - 8 - 4 / 3) < 0.01); assert.ok(texMemMB(j, true) < texMemMB(j)); assert.equal(overNext({ calls: 100, tris: 1, texMB: 1 }).length, 0); assert.equal(overNext({ calls: 999, tris: 1e6, texMB: 99 }).length, 3);
assert.deepEqual(sunOf(j), NEXT.sunE); 
{ const b = (y, o) => ({ min: [0, y, 0], max: [1, y + 1, 1], ...o }), g = shadowOf(b(0), 0), up = shadowOf(b(1), 0), ball = shadowOf(b(0, { round: true }), 0);   // R464: skyggene
  assert.equal(shadowOf(b(5), 0).a, 0, 'høyt oppe: ingen skygge'); assert.ok(g.hit === 1 && up.hit === 0, 'mørk kant bare der tingen berører'); assert.ok(up.a < g.a && up.soft > g.soft && up.len < g.len, 'løftet: svakere og mykere');
  assert.ok(g.dx < 0 && g.len > 0.2, 'halen går bort fra vinduet'); assert.ok(Math.abs(Math.hypot(g.dx, g.dz) - 1) < 1e-9); assert.ok(ball.hx < g.hx && ball.r === ball.hx, 'kulen berører bare i midten'); assert.equal(shadowOf(b(0, { rot: 0.7, hx: 2 }), 0).hx, 2); }

{ const a = { min: [4.4, 0, -24], max: [11, 12.4, -16.4] }, b = { min: [2.4, 0, -24], max: [10, 12.4, -16.4] }, f = fitBox(a, b); assert.equal(fitBox(a, a), null); assert.equal(fitBox(null, b), null); for (const k of ['min', 'max']) assert.ok(a[k].every((v, i) => Math.abs(v * f.s[i] + f.p[i] - b[k][i]) < 1e-9)); }   // krakken på Lett

// three: bitene vi bytter finnes, og andre materialer (hagen bruker Lambert) er urørt
{ const src = fs.readFileSync('nextgfx_view.js', 'utf8'), T = await import('./lib/three.module.min.js'), body = src.slice(src.indexOf('const PARS ='), src.indexOf('let patched')) + src.slice(src.indexOf('export function patchChunks'), src.indexOf('// Speilbildet')).replace('export ', '').replace('= THREE.ShaderChunk', '');
  const C = { ...T.ShaderChunk }, old = C.lights_fragment_begin; new Function('C', 'win', body + '\npatchChunks(C, win);')(C, NEXT_ROOMS.stue.winGl);
  assert.ok(Object.values(C).some((x) => String(x).includes(NEXT_ROOMS.stue.winGl)), 'rommets egne vinduer når shaderen');
  assert.ok(C.lights_fragment_begin.includes('NG_STATIC') && C.lights_fragment_begin.includes(`#else\n${old}`)); assert.ok(C.lights_pars_begin.includes('sampler3D ngProbe')); assert.ok(C.lights_fragment_maps.includes('radiance *= ngSpec') && C.lights_fragment_maps.includes('material.roughness < ngMatt') && C.shadowmap_pars_fragment.includes(') / 9.0;') && C.lights_fragment_begin.includes('NG_LIFT')); assert.ok(T.ShaderChunk.normal_fragment_begin.includes('nonPerturbedNormal')); }

// av = ingenting hentes: tegningen lastes bare med import(), bak valget
const main = fs.readFileSync('main.js', 'utf8');
assert.ok(!/from '\.\/nextgfx_(view|toys)/.test(main)); assert.ok(/nextActive\(\{ want: nextWant, levelId, \.\.\.nextLow \}\) \? Promise\.race\(\[import\('\.\/nextgfx_view\.js'\)/.test(main)); assert.ok(main.includes("store.get(NEXT.key, false)"));

// filene til hvert rom: gyldige, riktig størrelse, tar opp mindre enn avtalt, og merket stemmer med innholdet (merket holder dem i mellomlageret mellom versjoner)
for (const R of Object.values(NEXT_ROOMS)) {
  const D = R.dir, r = JSON.parse(fs.readFileSync(D + 'rom.json', 'utf8')), opt = r.optional || []; assert.deepEqual(checkRoom(r), [], D);
  assert.ok(!r.lm.rask, 'lyset er bare en rask prøve: kjør tools/beta_lys.py uten --rask for ' + D); assert.equal(crc32(fs.readFileSync(D + 'rom.bin')), r.lm.rom, 'lyset er bakt for en annen rom.bin: kjør tools/beta_lys.py for ' + D);
  const lev = JSON.parse(fs.readFileSync(`levels/${R.level}.level.json`, 'utf8')), easy = lev.required?.easy?.boxes?.add || [], ids = new Set([...lev.boxes, ...lev.decor, ...(lev.gates?.doors || []), ...easy].map((x) => x.id)), boxes = new Set(lev.boxes.map((x) => x.id)), n0 = groupParts(r.objects, null).filter((g) => !opt.includes(g.box)).length;
  const bin = fs.readFileSync(D + 'rom.bin'), d = splitBin(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), r); for (const x of groupParts(r.objects)) groupBuffers(d, x);
  assert.ok(r.tris <= 32000, `${r.tris} trekanter`); assert.ok(n0 <= 55, `${n0} tegnekall i det faste rommet`); assert.ok(texMemMB(r) <= 50, `${texMemMB(r)} MB`);
  const files = [...(r.view ? [r.view.file] : []), 'rom.bin', r.lm.file, r.probes.file, ...Object.values(r.textures).map((t) => t.file)].sort(), h = createHash('sha256'); let n = 0; for (const f of files) { const s = fs.readFileSync(D + f); n += s.length; h.update(f); h.update(s); }
  assert.ok(n <= 3.2 * 1048576, `${(n / 1048576).toFixed(1)} MB å hente`); assert.equal(r.rev, h.digest('hex').slice(0, 10), `kjør node tools/nextgfx_rev.mjs (filene i ${D} er endret)`);
  for (const o of r.objects) assert.ok(ids.has(o.box) || ['tak', 'vindu', 'list', 'pynt', 'gardin', 'teppe', 'tv', 'bokhylle_bak', 'bokrygger'].includes(o.box), `ukjent box ${o.box}`);
  for (const [id, l] of Object.entries(r.with || {})) for (const k of [id, ...l]) assert.ok(boxes.has(k) && (k === id ? r.objects.some((o) => o.box === k) : !r.objects.some((o) => o.box === k)), `${k}: tegnes samlet med ${id}`);   // R476
  for (const id of [...opt, ...(r.moving || [])]) assert.ok(ids.has(id) && r.objects.some((o) => o.box === id), `${id} må finnes både i brettet og i rommet`); for (const id of r.hide || []) assert.ok(ids.has(id), `${id} finnes ikke i brettet`);
  // alt som står fast i brettet, må ha ny form, bli tegnet av lekene eller være pynt som er byttet ut: ellers mangler det i det nye rommet
  for (const id of boxes) assert.ok(r.objects.some((o) => o.box === id) || (r.hide || []).includes(id) || Object.hasOwn(NEXT_STILL, id) || /^bokstav_/.test(id), `${id} mangler i ${D}`);
  const files2 = files.filter((f) => !fs.existsSync(D + f)); assert.deepEqual(files2, []);
  console.log(`${D}: ${r.tris} trekanter, ${n0} deler, ${texMemMB(r).toFixed(1)} MB på GPU, ${(n / 1048576).toFixed(2)} MB å hente`);
}
// ting som bare finnes i noen utgaver, tegnes ikke når boksen mangler, men andre løse ting samles som pynt
{ const o = [{ ...j.objects[0], box: 'hylle_1' }, j.objects[1]]; assert.deepEqual(groupParts(o, new Set(['gulv']), ['hylle_1']).map((x) => x.box), ['gulv']); assert.deepEqual(groupParts(o, new Set(['gulv', 'hylle_1']), ['hylle_1']).map((x) => x.box), ['hylle_1', 'gulv']); assert.equal(groupParts(o, new Set(['gulv']))[0].box, FREE); }
// Lett: boka i gapet er borte og trinnene er kommet til, selv om brettfila har boka
{ const lev = JSON.parse(fs.readFileSync('levels/stue.level.json', 'utf8')), r = JSON.parse(fs.readFileSync('beta3d/stue/rom.json', 'utf8')), e = lev.required.easy.boxes, was = lev.boxes.map((b) => b.id), now = [...lev.boxes.filter((b) => !e.del.some((d) => d.id === b.id)), ...e.add];
  const on = (b) => { const s = new Set(groupParts(r.objects, drawIds(was, b, r.optional, ['d1']), r.optional).map((g) => g.box)); return ['gap_bok', 'hylle_1', 'hylle_2', 'hylle_3', 'sofa', 'd1'].map((k) => +s.has(k)).join(''); }; assert.equal(on(lev.boxes), '100011'); assert.equal(on(now), '011111'); }
// hvert rom har sitt eget valg, og nøkkelen til lasteskjermen er den samme
{ const ix = fs.readFileSync('index.html', 'utf8'), keys = Object.values(NEXT_ROOMS).map((R) => R.key); assert.equal(new Set(keys).size, keys.length); for (const R of Object.values(NEXT_ROOMS)) { assert.ok(ix.includes(`${R.level}: '${R.key}'`), R.level); assert.ok(R.sun[1] > 0 && R.win.length && R.garden.length === R.win.length); assert.equal(nextRoom(R.level), R); } assert.ok(A({ levelId: 'stue' }) && !A({ levelId: 'stue_oy' })); }
console.log('ny grafikk: ok');

// R440: FJÆR som materiale: gir etter og spretter tilbake, er aldri vei, og finnes bare der stedet tillater den (Verkstedet).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VERK, verkSites } from './verk_logic.js';
import { GRID_MATS, GRID_MAT, rodType, parseRod } from './build_materials.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, allowedMats, rodRole, rodCanSwitch, simDefAuto, gridSnapshot } from './grid_logic.js';
import { createSim } from './build_phys.js';
import { famOpts } from './build_family.js';
import { coilsOf, coilLine, coilMesh, COIL, isSpringRod } from './build_spring_logic.js';
import { SP_ROD, springRodLinks, createSpringSound } from './audio_events_logic.js';
import { shownMats } from './buildux_logic.js';
import { DICT_KEYS, tl } from './i18n.js';

// materialet: sist i lista, så koder og lagrede broer betyr det samme som før
assert.deepEqual(GRID_MATS, ['wood', 'steel', 'rope', 'cable', 'spring']); assert.deepEqual(parseRod(rodType('spring', 3.5)), { mat: 'spring', len: 3.5 });

// bare Verkstedet: ingen steder i noe brett tillater den
for (const f of fs.readdirSync('levels').filter((q) => q.endsWith('.level.json'))) for (const s of JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []) assert.ok(!allowedMats(s).includes('spring'), `${f} ${s.id}: ingen fjær`);
const S = verkSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites); for (const s of S) assert.equal(shownMats(allowedMats(s)).length, 5, s.id); assert.ok(VERK.mats.includes('spring'));

function bygg(mat) {
  const B = createBuild(S[1], {}, []); setMode(B, 'grid'); const G = B.rg, at = (u, v) => G.nodes.find((n) => Math.abs(n.u - u) < 0.01 && Math.abs(n.v - v) < 0.01)?.id || (G.nodes.push({ id: 'kn' + G.nodes.length, u, v }), G.nodes[G.nodes.length - 1].id);
  const road = [-4.5, -2.25, 0, 2.25, 4.5].map((u) => at(u, 0)); for (let i = 1; i < 5; i++) assert.ok(gAddRod(B, road[i - 1], road[i], 'wood').ok !== false);
  for (const u of [-2.25, 2.25]) assert.ok(gAddRod(B, at(u, -3.5), at(u, 0), mat).ok !== false); return B;
}
const B = bygg('spring'), r = B.rg.rods.find((q) => q.mat === 'spring'); assert.equal(rodRole(B, r), 'tau', 'aldri gulv'); assert.equal(rodCanSwitch(r), false); assert.equal(gridSnapshot(B.rg).rods.filter((q) => q.includes('spring')).length, 2, 'lagres');

// høyden til veien rett over den ene fjæren mens tiny går over
function gaa(mat, massK) {
  const sim = createSim(simDefAuto(bygg(mat)).def, { load: 'figure', walk: true, ...famOpts(S[1]), massK }), ys = [], L = [], snd = createSpringSound(SP_ROD); let brudd = 0, lyd = 0;
  while (sim.state.state === 'run' && ys.length < 60 * 40) { sim.step(); for (const e of sim.drain()) if (e.type === 'break') brudd++; const ps = sim.pose().parts, ln = springRodLinks(ps); lyd += snd.step(ln, sim.t).length; if (ln[0]) L.push(Math.hypot(ln[0].a.u - ln[0].b.u, ln[0].a.v - ln[0].b.v));
    let y = 9; for (const p of ps) if (/wood/.test(p.type)) for (const q of p.pts) if (Math.abs(q.u + 2.25) < 0.4 && q.v > -1) y = Math.min(y, q.v); ys.push(y); }
  let snu = 0, sist = ys[0], ned = true; for (const y of ys) { if (ned ? y > sist + 0.03 : y < sist - 0.03) { snu++; ned = !ned; sist = y; } else if (ned ? y < sist : y > sist) sist = y; }
  return { state: sim.state.state, lav: Math.min(...ys), slutt: ys[ys.length - 1], snu, brudd, lyd, kort: L.length ? Math.min(...L) : 0, lang: L.length ? Math.max(...L) : 0 };
}
const f1 = gaa('spring', 1), f12 = gaa('spring', 12), t1 = gaa('wood', 1);
for (const f of [f1, f12]) { assert.equal(f.state, 'won'); assert.equal(f.brudd, 0, 'fjæren ryker ikke'); assert.ok(f.snu >= 6, `gynger: ${f.snu}`); }
assert.ok(f1.lav < -0.12 && f1.lav > -0.45, `gir etter under tiny: ${f1.lav}`); assert.ok(t1.lav - f1.lav > 0.1 || t1.snu < f1.snu / 2, 'mykere enn en trestav'); assert.ok(f12.lav < f1.lav - 0.2, 'tyngre sekk = dypere');
assert.ok(f12.kort > 3.5 * GRID_MAT.spring.minFrac * 0.8, `klemmes aldri helt sammen: ${f12.kort}`); assert.ok(f12.lang < 3.5 * 1.4, `strekkes ikke ut av form: ${f12.lang}`); assert.ok(f12.lyd >= 1 && f12.lyd < 30, `lyd: ${f12.lyd}`);

// tegningen
assert.ok(isSpringRod('rod_spring_350') && !isSpringRod('rod_steel_350')); assert.ok(coilsOf(1) >= 3 && coilsOf(3.5) > coilsOf(1.75) && coilsOf(99) <= 14);
const ln = coilLine(2, 5); assert.deepEqual(ln[0], [-1, 0, 0]); assert.deepEqual(ln[ln.length - 1], [1, 0, 0]); assert.ok(ln.every((p) => Math.hypot(p[1], p[2]) <= COIL.r + 1e-9));
const m = coilMesh(2); assert.equal(m.position.length, m.normal.length); assert.equal(m.position.length / 3, m.uv.length / 2); assert.ok(m.index.every((i) => i < m.position.length / 3)); assert.ok(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite));
for (const k of ['grid.mat.spring', 'role.cantSpring']) { assert.ok(DICT_KEYS.nb.includes(k) && DICT_KEYS.en.includes(k)); assert.notEqual(tl('nb', k), tl('en', k)); }
console.log('fjær ok', JSON.stringify({ f1, f12 }));

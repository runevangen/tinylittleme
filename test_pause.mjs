// R453 PAUSE (fra Rune): tiny stopper midt på broen, setter ned sekken og hviler. Bare i Verkstedet, av fra start.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verkSites, readVerk, writeVerk, PAUSE, pauseOpts, cleanGaps } from './verk_logic.js';
import { BT_SOL, BT_KINDS } from './brotype_logic.js';
import { createBuild } from './build_logic.js';
import { setMode, gAddRod, gSetKind, simDefAuto } from './grid_logic.js';
import { createSim, REST } from './build_phys.js';
import { restPose } from './build_walk_logic.js';
import { famOpts } from './build_family.js';
import { sackK, SACK } from './build_sack_logic.js';
import { headlines } from './avis_logic.js';
import { tl } from './i18n.js';

const S = verkSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites), D = { verk1: 1.75, verk2: 2.25, verk3: 1.75 };
function prov(s, rods, kinds, lv, pause) {
  const B = createBuild(s, {}, []); setMode(B, 'grid'); const G = B.rg, at = (p) => { const e = G.nodes.find((q) => Math.hypot(q.u - p[0], q.v - p[1]) < 0.01); if (e) return e.id; const id = 'kn' + G.n++; G.nodes.push({ id, u: p[0], v: p[1] }); return id; };
  for (const [a, b, m] of rods) assert.ok(gAddRod(B, at(a), at(b), m).ok); for (const [p, k] of kinds || []) gSetKind(B, at(p), k);
  const sim = createSim(simDefAuto(B).def, { load: 'figure', walk: true, ...famOpts(s), massK: sackK(lv), ...(pause ? pauseOpts(lv) : {}) }), ev = []; let us = [], n = 0;
  while (sim.state.state === 'run' && n++ < 2600) { sim.step(); const f = sim.pose().figure; if (f.rest !== undefined) us.push(f.u); ev.push(...sim.drain().filter((e) => ['rest', 'putdown', 'break'].includes(e.type))); }
  return { st: sim.state.state, t: sim.t, us, ev, br: ev.filter((e) => e.type === 'break').length };
}
// lagring: av fra start, og merkene står per gap
{ const m = {}, store = { get: (k, d) => m[k] ?? d, set: (k, v) => { m[k] = JSON.parse(JSON.stringify(v)); } }, st = readVerk(store); assert.equal(st.pause, false); assert.deepEqual(st.paused, []); st.pause = true; st.paused = ['verk2']; writeVerk(store, st); const q = readVerk(store); assert.equal(q.pause, true); assert.deepEqual(q.paused, ['verk2']); assert.deepEqual(cleanGaps(['x', 'verk3', 'verk3', 'verk1']), ['verk1', 'verk3']); }
assert.equal(PAUSE.kick.length, SACK.max + 1);
// turen: stopper på midten, sekken ned, tre sekunder, og så videre
{ const s = S[0], a = prov(s, BT_SOL.verk1.bue, null, 0, true), b = prov(s, BT_SOL.verk1.bue, null, 0, false); assert.equal(a.st, 'won'); assert.deepEqual(a.ev.map((e) => e.type), ['rest', 'putdown', 'rest']); assert.ok(Math.abs(a.us[0]) < 0.3, `midt på: ${a.us[0]}`); assert.ok(Math.max(...a.us) - Math.min(...a.us) < 0.3, 'han står stille'); assert.ok(a.t - b.t > REST.secs - 0.3 && a.t - b.t < REST.secs + 2); assert.equal(b.us.length, 0, 'uten Pause er alt som før'); assert.deepEqual(a, prov(s, BT_SOL.verk1.bue, null, 0, true), 'samme bygg, samme svar'); }
// dunket: en flat trebro med KJEMPESEKK holder når han går over, men ryker når han setter den ned. En ordentlig bro holder med MONSTERSEKK.
for (const s of S) { const h = Math.abs(s.anchors[0].u), d = D[s.id], flat = Array.from({ length: Math.round(2 * h / d) }, (_, i) => [[-h + i * d, 0], [-h + (i + 1) * d, 0], 'wood']);
  assert.equal(prov(s, flat, null, 2, false).st, 'won', s.id); assert.ok(prov(s, flat, null, 2, true).br > 0, `${s.id}: flat bro ryker`);
  for (const t of ['bue', 'vinde']) { const a = prov(s, BT_SOL[s.id][t], BT_KINDS[s.id][t], 3, true); assert.equal(a.st, 'won', `${s.id} ${t}`); assert.equal(a.br, 0); } }
// tegningen: sekken på ryggen før og etter, på planken i midten
{ const p = (t) => restPose(t, REST); assert.equal(p(0).put, 0); assert.equal(p(1.5).put, 1); assert.equal(p(REST.secs).put, 0); assert.equal(p(REST.drop).crouch, 1); assert.equal(p(1.5).crouch, 0); for (let t = 0; t < REST.secs; t += 0.02) assert.ok(Math.abs(p(t + 0.02).put - p(t).put) < 0.13); }
assert.deepEqual(headlines({ type: 'bue', pause: true }), ['avis.pause', 'avis.bue']);
for (const l of ['nb', 'en']) { for (const k of ['pause.head', 'pause.say', 'pause.off', 'pause.on', 'pause.won', 'avis.pause']) assert.ok(tl(l, k) && tl(l, k) !== k, `${l} ${k}`); assert.ok(tl(l, 'avis.pause').length <= 34); }
const b = fs.readFileSync('build.js', 'utf8'); assert.match(b, /\.\.\.\(verk \? \{ massK: sackK\(verk\.lv\), \.\.\.\(isGrid\(B\) \? \{ \.\.\.verk\.leap\(\), \.\.\.verk\.pause\(\) \}/, 'bare i Verkstedet');
console.log('pause ok');

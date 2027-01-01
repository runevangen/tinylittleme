// R458: alt som sitter i samme knute, svaier sammen i tegningen (staver, tau, kabel, fjær, TRINSE, LODD og VINSJ), og fysikken er urørt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mcSites, mcSim } from './matcourse_logic.js';
import { createSway, pinEnds, resetSwayCfg } from './build_sway_logic.js';
import { famPose } from './build_family.js';
import { solidPose } from './build_solid.js';
import { chainEnds } from './build_chain_draw.js';

resetSwayCfg(); const S = mcSites(JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites), d = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
const pts = (po) => [...po.parts.flatMap((p) => { if (p.kind !== 'chain') return [[p.id, p]]; const e = chainEnds(p.segs[0], p.pts); return [[p.id, e[0]], [p.id, e[e.length - 1]]]; }), ...po.links.flatMap((l) => (l.path || []).map((q) => [l.id, q]))];
for (const s of S) {
  const { sim } = mcSim(s, 'good'), sway = createSway(); let prs = null, gap = 0, full = 0, loads = 0, n = 0;
  while (sim.state.state === 'run' && n++ < 1500) {
    sim.step(); const hold = !!sim.state.hoist?.on, t = sim.pose(), was = JSON.stringify(t), y = sway.apply(t, 1 / 60, { hold }); assert.equal(JSON.stringify(t), was, 'posen fra fysikken endres ikke'); if (hold) { assert.equal(y, t, 'heises: rett fra fysikken'); continue; }
    const a = pts(t), b = pts(y), c = pts(pinEnds(solidPose(famPose(y, n / 60)), y));
    prs ||= a.flatMap((p, i) => a.slice(i + 1).map((q, k) => [i, i + 1 + k])).filter(([i, j]) => a[i][0] !== a[j][0] && d(a[i][1], a[j][1]) < (/^lo_/.test(a[i][0] + a[j][0]) ? 1.1 : 0.35)); loads = prs.filter(([i, j]) => /^lo_/.test(a[i][0] + a[j][0])).length;
    for (const [i, j] of prs) { const r = d(a[i][1], a[j][1]); gap = Math.max(gap, d(b[i][1], b[j][1]) - r); full = Math.max(full, d(c[i][1], c[j][1]) - r); }
  }
  assert.equal(sim.state.state, 'won', s.id); assert.ok(prs.length, s.id); if (s.id === 'mat7') assert.ok(loads, 'loddet er med');
  assert.ok(gap < 0.01, `${s.id}: glipe i knuten ${gap}`); assert.ok(full < 0.01, `${s.id}: glipe med risting og rette staver ${full}`); if (s.id !== 'mat2') assert.ok(sway.peak > 0.1, `${s.id}: broen svaier fortsatt`); console.log(s.id, 'glipe', gap.toFixed(4), 'i hele tegningen', full.toFixed(3));
}
// 3D-filmen: tau, hjul og vinsjer jevnes ut mellom fysikkstegene som resten av broen
const c3 = fs.readFileSync('build_cine3d_view.js', 'utf8'); for (const k of ['ROPE_COL, l.stress || 0', 'HUB_COL, 0', 'AXLE_COL, 0', 'ROPE_COL, 0']) assert.ok(c3.includes(`${k}, false, key())`), k);
console.log('knutesvai ok');

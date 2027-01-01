// node test_buildsolid.mjs: R250, solide staver (build_solid.js). Tegnet bøy er begrenset i Familie; fysikken og utfallet er uendret; varselfarge; tau røres ikke.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const S = await import('./build_solid.js'), F = await import('./build_family.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), GS = await import('./grid_stage.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lab = JSON.parse(read('tools/ref/bygglab_rom.level.json')), site = lab.build.sites.find((s) => s.id === 'lab8');
const SOL8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDFdLFsyLDMsMV0sWzMsNCwxXSxbNCwxLDFdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1coag8h';
const mkDef = () => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; const r = G.gridImport(SOL8, B); G.gApplyImport(B, r); return G.simDefAuto(B).def; };

// 1) hjelpere
{
  const arc = Array.from({ length: 9 }, (_, i) => ({ u: i, v: 2 * Math.sin((Math.PI * i) / 8) }));   // tydelig bue
  const { sag, len } = S.sagOf(arc); assert.ok(S.bendDeg(sag, len) > 30);
  for (const d of [0, 2, 4, 8]) { const st = S.straighten(arc, d), m = S.sagOf(st); assert.ok(S.bendDeg(m.sag, m.len) <= d + 1e-6, `høyst ${d} grader`); assert.equal(st[0].u, arc[0].u); assert.equal(st[8].v, arc[8].v, 'endene står'); }
  const flat = arc.map((q) => ({ u: q.u, v: 0.01 * q.v })); assert.equal(S.straighten(flat, 4), flat, 'allerede rett: samme objekt');
  assert.equal(S.straighten(arc, -1), arc, 'ugyldig verdi: uendret');
  assert.equal(S.warnCss('#c98a45', 0), 'rgb(201,138,69)'); assert.equal(S.warnCss('#c98a45', 1), 'rgb(232,44,36)'); assert.equal(S.warnCss('#c98a45', 0.45), 'rgb(255,205,50)');
  S.resetSolidCfg(); assert.equal(S.SOLID.maxDeg, 4); S.setSolidCfg({ maxDeg: 999, tint: 0 }); assert.equal(S.SOLID.maxDeg, 45); assert.equal(S.SOLID.tint, false); S.resetSolidCfg();
}
// 2) i en ekte prøve (sted 8, Familie): råposen bøyer, solidPose gjør alle staver rette, utfallet er uendret
{
  const st = GS.stageOf(site), o = { load: st.loads[0], massK: st.massK, ...F.famOptsOf('familie') };
  const sim = BP.createSim(mkDef(), o); let rawMax = 0, solMax = 0, ropes = 0;
  for (let i = 0; i < 2400 && sim.state.state === 'run'; i++) {
    sim.step(); if (i % 4) continue; const raw = sim.pose(), sol = S.solidPose(raw, 4);
    for (const p of raw.parts) if (p.kind === 'chain') { const m = S.sagOf(p.segs[0]); rawMax = Math.max(rawMax, S.bendDeg(m.sag, m.len)); }
    for (const p of sol.parts) if (p.kind === 'chain') for (const s of p.segs) { const m = S.sagOf(s); solMax = Math.max(solMax, S.bendDeg(m.sag, m.len)); }
  }
  assert.ok(rawMax > 8, 'uten tiltak bøyer staver tydelig (' + rawMax.toFixed(1) + '°)'); assert.ok(solMax <= 4 + 1e-6, 'med solid tegning høyst 4° (' + solMax.toFixed(2) + ')');
  const a = BP.runSim(mkDef(), o); S.setSolidCfg({ maxDeg: 0 }); const b = BP.runSim(mkDef(), o); S.resetSolidCfg();
  assert.equal(JSON.stringify(a), JSON.stringify(b), 'tegneinnstillingen endrer ikke fysikken'); assert.equal(a.result, 'won', 'sted 8 vinnes som før');
}
// 3) tau røres ikke, og en brukket stav blir to rette biter
{
  const rope = { id: 'r', type: 'rod_rope_300', kind: 'chain', pts: [{ u: 0, v: 0 }, { u: 1, v: -1 }, { u: 2, v: 0 }], segs: [[{ u: 0, v: 0 }, { u: 1, v: -1 }, { u: 2, v: 0 }]] };
  const pose = { parts: [rope] }; assert.equal(S.solidPose(pose, 4), pose, 'tau: uendret');
  const broken = { id: 'w', type: 'rod_wood_300', kind: 'chain', broken: true, pts: [], segs: [[{ u: 0, v: 0 }, { u: 1, v: 0.5 }, { u: 2, v: 0 }], [{ u: 2.4, v: -0.5 }, { u: 3.2, v: -1.2 }, { u: 4, v: -0.5 }]] };
  const out = S.solidPose({ parts: [broken] }, 4).parts[0]; assert.equal(out.segs.length, 2); for (const s of out.segs) { const m = S.sagOf(s); assert.ok(S.bendDeg(m.sag, m.len) <= 4 + 1e-6); }
  assert.notDeepEqual([out.segs[0][2].u, out.segs[0][2].v], [out.segs[1][0].u, out.segs[1][0].v], 'bitene henger ikke sammen: tydelig brudd');
}
// 4) kobling: modul i index.html, valg i SETTINGS, bruk i byggeskjermen
{
  assert.ok(/'build_family_view', 'build_solid'/.test(read('index.html'))); const main = read('main.js'); assert.ok(/rg\('buildsolid_deg', 'admin'/.test(main) && /fl\('buildsolid_tint', 'bygging'/.test(main) && /logEv\('bygg', `solide staver/.test(main));
  const b = read('build.js'); assert.ok(/solidPose\(pose0, SOLID\.maxDeg\)/.test(b) && /warnCss\(t\.color, p\.warn\)/.test(b));
}
console.log('test_buildsolid: ok');

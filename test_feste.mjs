// R269: enden av broen hviler der den er festet: ingen drakamp mellom festet og hyllekanten (Byggeskolen, stiv fysikk)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const [BL, G, GP, BP, F] = await Promise.all(['build_logic', 'grid_logic', 'grid_play', 'build_phys', 'build_family'].map((f) => import(`./${f}.js`)));
const lab = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')).build.sites;
const mk = (site) => { const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods; const r = GP.applySpec(B, site.grid.solution); assert.ok(r.ok); return B; };
const rest = (def, mode, near = () => true, n = 300) => {   // broen hviler i n/60 s uten last: største sig og største bevegelse per steg i det siste sekundet
  const s = BP.createSim(def, { load: 'figure', walk: true, hold: true, ...F.famOptsOf(mode) }), y0 = s.pose().parts.map((p) => p.pts.map((a) => a.v)), u0 = s.pose().parts.map((p) => p.pts.map((a) => a.u)); let sag = 0, jit = 0, pv = null;
  for (let i = 0; i < n; i++) { s.step(); const y = s.pose().parts.map((p) => p.pts.map((a) => a.v)); if (i > n - 61) { if (pv) y.forEach((q, k) => q.forEach((v, j) => { jit = Math.max(jit, Math.abs(v - pv[k][j])); })); pv = y; } y.forEach((q, k) => q.forEach((v, j) => { if (near(u0[k][j])) sag = Math.max(sag, Math.abs(v - y0[k][j])); })); }
  return { sag, jit };
};
const out = [];
for (const site of lab) {
  if (!site.grid?.solution) continue; const B = mk(site), fixed = B.links.filter((l) => l.kind === 'hinge' && !l.b);
  for (const l of fixed) { const rod = B.placed.find((p) => p.id === l.a); const ex = G.extraAnchors(site).some((e) => Math.abs(e.u - l.g.u) < 1e-6 && Math.abs(e.v - l.g.v) < 1e-6); assert.equal(!!(l.seat || l.rock), ex /* R267: ekstra fester er boltet, også for tau */ || !/rope|cable|tau/.test(rod.type), `${site.id}: stive staver hviler i festet, tau er som før (${rod.type})`); }
  if (['lab2', 'lab3', 'lab6', 'lab8', 'lab9', 'lab14', 'lab16'].includes(site.id)) {
    const r = rest(G.simDef(B), 'bro'); out.push(`${site.id} ${r.sag.toFixed(3)}`); assert.ok(r.sag < 0.12, `${site.id}: hvilende bro synker ikke ved kanten (${r.sag.toFixed(3)}; før R269 0,24–0,43)`); assert.ok(r.jit < 0.002, `${site.id}: ingen sitring (${r.jit})`);
  }
}
// Ingeniør (gammel løser) ser ikke på merket: samme svar med og uten
{ const B = mk(lab.find((s) => s.id === 'lab16')), d = G.simDef(B), e = JSON.parse(JSON.stringify(d)); for (const l of e.links) delete l.seat; assert.ok(d.links.some((l) => l.seat)); assert.deepEqual(rest(d, 'ingenior'), rest(e, 'ingenior'), 'Ingeniør er som før'); }
// R361: de vanlige brettene har samme feste som Byggeskolen, og fasitene ligger i ro ved kanten
for (const f of fs.readdirSync('levels').filter((x) => x.endsWith('.level.json') && !x.startsWith('bygglab'))) for (const s of JSON.parse(fs.readFileSync('levels/' + f, 'utf8')).build?.sites || []) if (s.grid?.solution) {
  const B = mk(s); for (const l of B.links.filter((q) => q.kind === 'hinge' && !q.b)) { const rod = B.placed.find((p) => p.id === l.a); const ex = G.extraAnchors(s).some((e) => Math.abs(e.u - l.g.u) < 1e-6 && Math.abs(e.v - l.g.v) < 1e-6); /* R428: ekstra fester i rommene er boltet også for tau, som i skolen */ assert.equal(!!(l.seat || l.rock), ex || !/rope|cable|tau/.test(rod.type), `${f} ${s.id}: stive staver hviler i festet`); }
  const an = G.roadAnchors(s).map((a) => a.u), r = rest(G.simDef(B), 'bro', (u) => an.some((a) => Math.abs(a - u) < 0.6), 600); /* R362: 10 s, en enkel trebro (også sted 1 i Byggeskolen) svinger seg i ro på seks–ni sekunder */ out.push(`${s.id} ${r.sag.toFixed(3)}`); assert.ok(r.sag < 0.12, `${f} ${s.id}: synker ikke ved kanten (${r.sag.toFixed(3)})`); assert.ok(r.jit < 0.002, `${f} ${s.id}: ingen sitring (${r.jit})`);
}
console.log('OK test_feste: sig i ro ' + out.join(', '));

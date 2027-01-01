// R326 (fra tester: rune): figuren går ikke gjennom støtteplanker (bjelker, skråstag) på en bygd bro i 3D-verdenen. Byggeskolen sted 16 (fasiten) med samme fysikk som spillet.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BS = await import('./build_beamsolid_logic.js'), PH = await import('./physics.js'), BW = await import('./build_world.js');
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js');
const RV = await import('./build_roles_view.js');

// ---- ren logikk ----
{
  assert.equal(BS.BEAMSOLID_DEF.narrow, RV.BEAM_NARROW, 'kollisjonen har samme høyde som den tegnede bjelken');
  const st = BS.beamStrip(0, 3.96); assert.ok(Math.abs(st.z1 - st.z0 - 3.96 * 0.36) < 1e-9 && st.z0 > 0.4 && st.z1 < 1.98, `stripa ligger bak veibanen (${st.z0.toFixed(2)}–${st.z1.toFixed(2)})`);
  const roles = { a: 'gulv', b: 'bjelke', c: 'tau' }, sp = BS.splitPass(['b', 'c'], (id) => roles[id]);
  assert.deepEqual([...sp.beams], ['b']); assert.deepEqual([...sp.skip], ['c'], 'tau stopper fortsatt ingenting');
  assert.deepEqual(BS.splitPass([], (id) => roles[id]), { skip: null, beams: null });
  BS.setBeamSolid({ on: false }); assert.equal(BS.splitPass(['b'], (id) => roles[id]).beams, null, 'av: som før (alt går forbi)'); BS.resetBeamSolid(); assert.equal(BS.BEAMSOLID.on, true, 'på som standard');
  const b = { id: 'x', built: 's', beam: true, min: [0, 0, 0], max: [1, 1, 1] };
  assert.ok(BS.deepInside({ x: 0.5, y: 0.2, z: 0.5 }, b, 0.3, 1)); assert.ok(!BS.deepInside({ x: 0.5, y: 1, z: 0.5 }, b, 0.3, 1), 'å stå oppå er ikke inne'); assert.ok(!BS.deepInside({ x: 1.28, y: 0.2, z: 0.5 }, b, 0.3, 1), 'å røre siden er ikke inne');
  const w = BS.createInsideWatch(), ev = []; const f = (x) => { const e = BS.insideStep(w, { x, y: 0.2, z: 0.5 }, [b], 0.3, 1); if (e) ev.push(e); };
  f(-2); f(0.5); f(0.6); f(0.5); assert.equal(ev.length, 1, 'én linje per hendelse'); f(-2); f(0.5); assert.equal(ev.length, 2, 'ny hendelse etter at han var ute');
  assert.match(BS.insideLine(ev[0]), /^R326 figuren inne i bygd bjelke x ved x 0\.5/);
}

// ---- sted 16 med fasiten, som i spillet (build.js commitWorld): delene der de lander, gulv i hele dybden, bjelker i stripa ----
PH.applyPreset('prince'); PH.P.stepUp = 0.15;
const HW = PH.P.w / 2, H = PH.P.h, idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };
const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8'));
function setup(sid) {
  const site = lab.build.sites.find((q) => q.id === sid);
  const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  assert.ok(GP.applySpec(B, site.grid.solution).ok, `${sid}: fasiten lagt`);
  const wp = BP.settledPlaced(G.simDef(B)), pass = G.passAny(B), opts = BS.splitPass(pass, (id) => G.roleOfId(B, id));
  const level = () => { const L = JSON.parse(JSON.stringify(lab)); PH.initBodies(L); BW.applyBuilt(L, site, wp, opts); return L; };
  return { site, B, wp, opts, level, strip: BS.beamStrip(site.z, BW.worldMeshDepth(site)) };
}
// gå med stikken (mx, mz) i `sec` sekunder; tell rammer der figuren er dypt inne i en bjelke
function walk(L, p, mx, mz, sec, probe = L.boxes.filter((b) => b.beam)) {
  let inside = 0, maxZ = -Infinity; const w = BS.createInsideWatch(), events = [];
  for (let i = 0; i < 60 * sec; i++) {
    PH.step(p, { ...idle, mx, mz }, 1 / 60, L); maxZ = Math.max(maxZ, p.z);
    if (probe.some((b) => BS.deepInside(p, b, HW, H))) inside++;
    const e = BS.insideStep(w, p, L.boxes, HW, H); if (e) events.push(e);
  }
  return { inside, maxZ, events, p };
}
{
  const S = setup('lab16'), L0 = S.level(), beams = L0.boxes.filter((b) => b.beam), floor = L0.boxes.filter((b) => b.built && !b.beam);
  assert.ok(S.opts.beams?.size >= 6, `sted 16: fasiten har bjelker/skråstag (${S.opts.beams?.size})`);
  assert.ok(beams.length > 0 && beams.every((b) => b.min[2] >= S.strip.z0 - 1e-9 && b.max[2] <= S.strip.z1 + 1e-9), 'bjelkene er faste bare i stripa bak veibanen');
  assert.ok(floor.length > 0 && floor.every((b) => Math.abs(b.max[2] - b.min[2] - BW.siteDepth(S.site)) < 1e-9), 'gulvet er fast i hele dybden (R321 uendret)');
  // et sted på broen der en støtteplanke står høyt over veibanen
  const deckTop = (x) => Math.max(...floor.filter((b) => b.min[0] <= x && b.max[0] >= x).map((b) => b.max[1]));
  let target = null;
  for (const b of beams) { const x = (b.min[0] + b.max[0]) / 2, t = deckTop(x); if (Number.isFinite(t) && b.max[1] - t > 1 && b.min[1] <= t + 0.1) { target = { x, top: t }; break; } }
  assert.ok(target, 'fant en støtteplanke over veibanen');

  // 1) fra siden: står på veibanen foran stripa og går inn mot støtteplanken (+z)
  const side = (on) => { BS.setBeamSolid({ on }); const S2 = setup('lab16'), L = S2.level(), p = PH.newPlayer(target.x, target.top + 0.05, S2.site.z - 0.8); walk(L, p, 0, 0, 1); const r = walk(L, p, 0, 1, 3, beams); BS.resetBeamSolid(); return { ...r, strip: S2.strip }; };
  const now = side(true);
  assert.equal(now.inside, 0, `fra siden: aldri inne i støtteplanken (${now.inside} rammer)`);
  assert.ok(now.maxZ + HW <= now.strip.z0 + 0.03, `fra siden: stopper mot støtteplanken (z ${now.maxZ.toFixed(2)}, stripa fra ${now.strip.z0.toFixed(2)})`);
  assert.equal(now.events.length, 0, 'fra siden: vakta logger ingenting');
  const old = side(false);
  assert.ok(old.maxZ - HW > old.strip.z1 && old.inside > 0, `uten R326 går han rett gjennom støtteplanken (z ${old.maxZ.toFixed(2)}, ${old.inside} rammer inne): feilen er gjenskapt`);

  // 2) langs broen inne i stripa (der testeren gikk, z ≈ 1): kommer aldri inn i en bjelke
  const along = (on, dir) => { BS.setBeamSolid({ on }); const S2 = setup('lab16'), L = S2.level(), zc = (S2.strip.z0 + S2.strip.z1) / 2, xs = L.boxes.filter((b) => b.built).map((b) => [b.min[0], b.max[0]]).flat();
    const x0 = Math.min(...xs), x1 = Math.max(...xs), p = PH.newPlayer(dir > 0 ? x0 + 1 : x1 - 1, target.top + 0.05, zc); walk(L, p, 0, 0, 1); const r = walk(L, p, dir, 0, 12, beams); BS.resetBeamSolid(); return r; };
  for (const dir of [1, -1]) {
    const r = along(true, dir); assert.equal(r.inside, 0, `langs stripa ${dir > 0 ? '→' : '←'}: aldri inne i en bjelke (${r.inside} rammer)`); assert.equal(r.events.length, 0, 'vakta logger ingenting');
  }
  assert.ok(along(false, 1).inside > 20, 'uten R326 går han gjennom bjelkene langs stripa');
}

// 3) R321 holder: alle fasitene i Byggeskolen kan gås over på veibanen foran fagverket (midt i dybden) uten hopp, og vakta logger ingenting
{
  let n = 0;
  for (const site of lab.build.sites.filter((q) => q.lab && q.grid?.solution)) {
    if (site.id === 'lab2') continue;   // Trapp: ender mot en høy hylle som krever hopp (som i test_buildstep3d.mjs)
    const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) continue; delete B.rg.maxRods;
    if (!GP.applySpec(B, site.grid.solution).ok) continue;
    const wp = BP.settledPlaced(G.simDef(B)), opts = BS.splitPass(G.passAny(B), (id) => G.roleOfId(B, id));
    const L = JSON.parse(JSON.stringify(lab)); PH.initBodies(L); BW.applyBuilt(L, site, wp, opts);
    const fl = L.boxes.filter((b) => b.built && !b.beam), x0 = Math.min(...fl.map((b) => b.min[0])), x1 = Math.max(...fl.map((b) => b.max[0]));
    const p = PH.newPlayer(x0 + 1.5, site.y + 3, site.z); walk(L, p, 0, 0, 1); const r = walk(L, p, 1, 0, 30);
    for (let i = 0; i < 60 * 30 && p.x < x1 + 1; i++) PH.step(p, { ...idle, mx: 1 }, 1 / 60, L);
    assert.ok(p.x >= x1 + 1 - 0.05 || p.x > x1, `${site.id}: går over veibanen foran fagverket (x ${p.x.toFixed(2)} av ${x1.toFixed(2)})`);
    assert.equal(r.inside, 0, `${site.id}: aldri inne i en bjelke`); n++;
  }
  assert.ok(n >= 12, `fasitene er prøvd (${n})`);
}

// 4) koblingene
{
  const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  assert.ok(/splitPass\(pass, \(id\) => worldRoles\.get\(site\.id\)\.get\(id\)\)/.test(bj), 'build.js: bjelkene blir faste med samme roller som tegningen');
  assert.ok(/fl\('buildbeamsolid', 'admin'/.test(mj) && /setBeamSolid\(\{ on: v \}\)/.test(mj) && /logEv\('bygg', insideLine\(e\)\)/.test(mj), 'main.js: valg i ⚙ (admin) og logg');
  assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'build_beamsolid_logic'"), 'index.html laster modulen');
  assert.ok((await import('./settings_text.js')).SETTING_TEXT.buildbeamsolid?.length >= 2, 'tekst nb+en');
}
console.log('faste bjelker i en bygd bro (R326) grønn');

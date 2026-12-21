// R350 (fra tester: Rune, v2.433): tiny og plankene faller ikke gjennom gulvet når broen ryker i 3D-filmen.
// Logikken i build_floor3d_logic.js, en ekte prøve i fysikken (build_phys.js) som ryker og der tiny faller (Bygglab: gulvet 3 enheter under dekket),
// og koblingen i build.js / build_cine3d_view.js / main.js. Live-målingen i Playwright (iPhone 14, lab16): tools/live_r350_gulv.cjs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const FL = await import('./build_floor3d_logic.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js'), H = await import('./build_hero3d_logic.js'), CD = await import('./build_chain_draw.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
const lab = JSON.parse(read('levels/bygglab.level.json')), siteOf = (id) => lab.build.sites.find((s) => s.id === id);
const floorY = Math.max(0, ...lab.boxes.filter((b) => b.type === 'floor').map((b) => b.max[1]));
const lowOf = (y, a, len, h) => y - (Math.abs(Math.sin(a)) * len / 2 + Math.abs(Math.cos(a)) * h / 2);

// 1) det som ligger under byggestedet: i Bygglab er det gulvet (sokkelen broen står på er ikke gulv)
{
  const s16 = siteOf('lab16'), g = FL.groundUnder(s16, lab.boxes, floorY);
  assert.equal(g.y, 0, 'gulvet i Byggeskolen er y = 0'); assert.equal(g.list.length, 0, 'sokkelen (toppen i høyde med dekket) er ikke gulv');
  assert.equal(FL.groundAt(g, s16.x), 0);
  const box = { type: 'wood', id: 'kasse', min: [s16.x - 1, 0, -2], max: [s16.x + 1, 1.2, 2] }, g2 = FL.groundUnder(s16, [...lab.boxes, box], floorY);
  assert.equal(FL.groundAt(g2, s16.x), 1.2, 'en ting som står under kløften: tiny og delene lander oppå den'); assert.equal(FL.groundAt(g2, s16.x + 3), 0, 'ved siden av: gulvet');
  assert.equal(FL.groundUnder(s16, [{ ...box, built: 'lab16' }], floorY).list.length, 0, 'bygde deler er ikke gulv');
  assert.equal(FL.groundUnder(s16, [{ ...box, min: [s16.x - 1, 0, 3], max: [s16.x + 1, 1.2, 6] }], floorY).list.length, 0, 'en ting foran stedet (i z) er ikke under det');
  assert.equal(FL.groundUnder({ ...s16, y: -1 }, [], floorY).y, -Infinity, 'et gulv over byggestedet er ikke gulvet under det');
}

// 2) føttene og bitene: aldri under gulvet, myk landing (ingen hopp ved berøring), flate når de ligger
{
  const g = { y: 0, list: [] };
  assert.deepEqual(FL.feetOn(g, 0, -2.5), { y: 0, landed: true }); assert.deepEqual(FL.feetOn(g, 0, 1), { y: 1, landed: false });
  const out = [0, 0, 0];
  assert.equal(FL.restBit(out, g, 0, 2, 0.4, 3, 0.3), false, 'i lufta: urørt'); assert.deepEqual(out, [0, 2, 0.4]);
  const a = 0.6, len = 3, h = 0.3, yTouch = -lowOf(0, a, len, h);
  FL.restBit(out, g, 0, yTouch - 1e-4, a, len, h); assert.ok(Math.abs(out[2] - a) < 0.01 && Math.abs(out[1] - yTouch) < 0.01, 'idet den treffer gulvet: nesten ingen endring (ingen hopp)');
  FL.restBit(out, g, 0, -5, a, len, h); assert.ok(Math.abs(Math.sin(out[2])) < 1e-9 && Math.abs(out[1] - h / 2) < 1e-9, 'dypt under: ligger flatt på gulvet');
  let worst = 0, jump = 0, prev = null;
  for (let i = 0; i <= 400; i++) {   // en planke som faller og snurrer gjennom gulvet
    const y = 3 - i * 0.02, ang = 0.2 + i * 0.01; FL.restBit(out, g, 0, y, ang, len, h);
    worst = Math.min(worst, lowOf(out[1], out[2], len, h)); if (prev) { const da = Math.abs(((out[2] - prev[1]) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); jump = Math.max(jump, Math.abs(out[1] - prev[0]), da); }   // en boks snudd en halv runde ser lik ut prev = [out[1], out[2]];
  }
  assert.ok(worst > -1e-9, `aldri under gulvet (${worst})`); assert.ok(jump < 0.08, `ingen rykk (største endring per bilde ${jump.toFixed(3)})`);
  FL.setFloor3dCfg({ on: false }); assert.equal(FL.restBit(out, g, 0, -5, a, len, h), false); assert.equal(FL.feetOn(g, 0, -2).y, -2, 'av: som før'); FL.setFloor3dCfg({ on: true });
}

// 3) en ekte prøve som ryker (sted 8 i Byggeskolen, svakt bygg i Bro-fysikken): fysikken slipper tiny og delene til 6 enheter under dekket,
// gulvet ligger 3 under. Uten R350 havner de under gulvet (feilen Rune så); med R350 aldri.
{
  const BMp = await import('./build_materials.js'); BMp.setPencilCfg({ comp: 1, tens: 1, bend: 1 });
  const s8 = siteOf('lab8'), B = BL.createBuild(JSON.parse(JSON.stringify(s8)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  const SOL8 = 'TLM1.WzIsImxhYjgiLFtbLTE3NTAsMF0sWzAsMF0sWzE3NTAsMF0sWzAsMTc1MF1dLFtbMCwyLDFdLFsyLDMsMV0sWzMsNCwxXSxbNCwxLDFdLFswLDUsMF0sWzUsMSwwXSxbNSwzLDBdXV0.1coag8h';
  const r = G.gridImport(SOL8, B); G.gApplyImport(B, r);
  const GS = await import('./grid_stage.js'), st = GS.stageIn(GS.stageOf(s8), true), sim = BP.createSim(G.simDefAuto(B).def, { load: st.loads[0], massK: st.massK, strength: 0.08, ...F.famOptsOf('bro') }), g = FL.groundUnder(s8, lab.boxes, floorY), out = [0, 0, 0];
  let rawFig = 0, fig = Infinity, rawPart = 0, part = Infinity, n = 0;
  const bit = (x, y, ang, len, h) => { rawPart = Math.min(rawPart, lowOf(y, ang, len, h)); FL.restBit(out, g, x, y, ang, len, h); part = Math.min(part, lowOf(out[1], out[2], len, h)); };
  while (sim.state.state === 'run' && n++ < 1800) {
    sim.step(); sim.drain(); const p = sim.pose(), fp = H.heroPos(s8, p.figure);
    rawFig = Math.min(rawFig, fp[1]); fig = Math.min(fig, FL.feetOn(g, fp[0], fp[1]).y);
    for (const q of p.parts) {
      const t = BL.partType(q.type), hh = Math.max(0.03, t.h);
      if (q.kind === 'chain') { for (const seg of q.segs || []) { const pts = CD.chainEnds(seg, q.pts); if (!pts) continue; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1]; bit(s8.x + (a.u + b.u) / 2, s8.y + (a.v + b.v) / 2, Math.atan2(b.v - a.v, b.u - a.u), Math.hypot(b.u - a.u, b.v - a.v) + hh * 0.5, hh); } } } else if (!q.broken) bit(s8.x + q.u, s8.y + q.v, q.rot || 0, t.w, hh);
    }
  }
  assert.equal(sim.state.reason, 'fell', 'broen ryker og tiny faller');
  assert.ok(rawFig < floorY - 1, `uten R350: tiny under gulvet (${rawFig.toFixed(2)})`); assert.ok(rawPart < floorY - 0.5, `uten R350: en del under gulvet (${rawPart.toFixed(2)})`);
  assert.ok(fig >= floorY - 1e-9, `med R350: tiny aldri under gulvet (${fig.toFixed(3)})`); assert.ok(part >= floorY - 1e-9, `med R350: ingen del under gulvet (${part.toFixed(3)})`);
}

// 4) koblingen: delt kode (alle Bygglab-steder), valget i ⚙ (admin), logg, modulen i index.html
{
  const bj = read('build.js'), vj = read('build_cine3d_view.js'), mj = read('main.js'), ix = read('index.html'), T = (await import('./settings_text.js')).SETTING_TEXT;
  assert.ok(/floorFig\(S\);/.test(bj) && /function floorFig\(S\)/.test(bj) && /ground: active \? gndOf\(active\) : null/.test(bj), 'build.js: 3D-tiny og 3D-broen får gulvet');
  assert.ok(/fig\[1\] = feetOn\(gndOf\(S\), fig\[0\], fig\[1\]\)\.y/.test(bj), 'filmkameraet følger tiny på gulvet');
  assert.ok(/restBit\(RB, gnd, x, y, ang, len/.test(vj) && /floorLine\(site\?\.id, 'deler'/.test(vj), 'build_cine3d_view.js: bitene lander, og det logges');
  assert.ok(/floorLine\(S\.id, 'tiny'\)/.test(bj), 'tiny på gulvet logges');
  assert.ok(/fl\('buildfloor3d', 'admin'/.test(mj) && /setFloor3dCfg\(\{ on: buildFloor3d \}\)/.test(mj), 'admin-valg og oppstart');
  assert.ok(T.buildfloor3d?.[0] && T.buildfloor3d?.[1], 'tekst på norsk og engelsk');
  assert.ok(/'build_floor3d_logic'/.test(ix), 'modulen ligger i files i index.html');
  assert.match(FL.floorLine('lab16', 'tiny'), /^R350 tiny landet på gulvet/); assert.match(FL.floorLine('lab16', 'deler', 3), /^R350 3 deler landet/);
}
console.log('test_floor3d: ok');

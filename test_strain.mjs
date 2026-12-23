// R340: belastningen synes uten fargeskift (sprekker og fliser i tre, gnister i stål, frynser i tau). Ren logikk, 3D-visningen med three.js i node,
// og en ekte prøve på sted 16 (BETA 2) som ryker: stavene som ryker viser sprekker like før.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const S = await import('./build_strain_logic.js'), THREE = await import('three'), V = await import('./build_cine3d_view.js');
const BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), GP = await import('./grid_play.js'), BP = await import('./build_phys.js'), SV = await import('./build_strain_view.js');

// ---- materialet og nivået ----
{
  assert.equal(S.strainMat('rod_wood_175'), 'wood'); assert.equal(S.strainMat('rod_steel_200'), 'steel');
  assert.equal(S.strainMat('rod_rope_150'), 'rope'); assert.equal(S.strainMat('rod_cable_300'), 'rope'); assert.equal(S.strainMat('plank'), 'wood');
  assert.equal(S.STRAIN.from, 0.8, 'R345: terskelen er 80 % av grensen'); assert.equal(S.STRAIN.max, 3, 'R345: høyst 3 staver');
  assert.equal(S.strainLevel(0.5), 0, 'under terskelen: ingenting'); assert.equal(S.strainLevel(0.8), 0); assert.equal(S.strainLevel(0.75), 0, 'R345: 75 % viser ingenting');
  assert.ok(Math.abs(S.strainLevel(0.9) - 0.5) < 1e-9, 'halvveis mellom terskel og brudd'); assert.equal(S.strainLevel(1.3), 1); assert.equal(S.strainLevel(NaN), 0);
  assert.ok(Math.abs(S.strainLevel(0.7, 0.4) - 0.5) < 1e-9, 'egen terskel (admin)');
}
// ---- stedet på staven: der den bøyer mest ----
{
  const straight = [0, 1, 2, 3, 4].map((u) => ({ u, v: 0 })), h = S.hotSpot(straight);
  assert.equal(h.u, 2, 'rett stav: midten'); assert.ok(Math.abs(h.ang) < 1e-9);
  const bent = [{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 2, v: -0.01 }, { u: 3, v: -0.4 }, { u: 4, v: -0.4 }], hb = S.hotSpot(bent);
  assert.ok(hb.u === 2 || hb.u === 3, `bøyd stav: stedet med størst knekk (u ${hb.u})`);
  assert.equal(S.hotSpot([]), null); assert.equal(S.hotSpot([{ u: 1, v: 2 }]).u, 1);
}
// ---- de mest belastede, høyst max, ingen for knuste/fallende deler ----
{
  const mk = (id, type, stress, extra = {}) => ({ id, type, kind: 'chain', stress, pts: [{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 2, v: 0 }], ...extra });
  const parts = [mk('a', 'rod_wood_200', 0.97), mk('b', 'rod_steel_200', 0.85), mk('c', 'rod_rope_200', 0.92), mk('d', 'rod_wood_200', 0.3), mk('e', 'rod_wood_200', 1.2, { broken: true }), mk('f', 'rod_wood_200', 1, { fall: 1 })];
  for (let i = 0; i < 10; i++) parts.push(mk('x' + i, 'rod_wood_200', 0.81 + i * 0.001));
  for (let i = 0; i < 20; i++) parts.push(mk('y' + i, 'rod_wood_200', 0.6 + i * 0.008));   // R345: mange staver mellom 60 og 80 %: ingen merker
  const sp = S.strainSpots(parts);
  assert.equal(sp.length, 3, 'R345: høyst 3 staver om gangen, selv med 13 over terskelen');
  assert.deepEqual(sp.map((q) => q.id), ['a', 'c', 'b'], 'nærmest brudd først');
  assert.ok(sp.every((q) => q.s > 0.8), 'R345: alle over terskelen (80 %)');
  assert.equal(S.strainSpots(parts, { ...S.STRAIN, max: 12 }).length, 3, 'R345: aldri flere enn 3, selv med en høyere verdi');
  assert.equal(S.setStrainCfg({ max: 9 }).max, 3); S.resetStrainCfg();
  assert.deepEqual(S.strainSpots(parts.filter((q) => /^y/.test(q.id))), [], 'R345: under 80 %: ingen merker');
  // hysterese: en stav som vises holder seg litt under terskelen og går foran en like belastet, så merkene ikke hopper mellom staver
  const hp = [mk('h1', 'rod_wood_200', 0.78), mk('h2', 'rod_wood_200', 0.9), mk('h3', 'rod_wood_200', 0.905), mk('h4', 'rod_wood_200', 0.908), mk('h5', 'rod_wood_200', 0.909)];
  assert.ok(!S.strainSpots(hp).some((q) => q.id === 'h1'), 'ny stav under terskelen vises ikke');
  const held = S.strainSpots(hp, S.STRAIN, new Set(['h1', 'h2', 'h3'])).map((q) => q.id);
  assert.ok(held.includes('h2') && held.includes('h3') && held.length === 3, `de som vises holder seg (${held})`);
  assert.ok(!S.strainSpots([mk('h1', 'rod_wood_200', 0.7)], S.STRAIN, new Set(['h1'])).length, 'godt under terskelen: borte');
  assert.ok(!sp.some((q) => q.id === 'd' || q.id === 'e' || q.id === 'f'), 'ikke slappe, knuste eller fallende deler');
  assert.deepEqual(sp.slice(0, 3).map((q) => q.mat), ['wood', 'rope', 'steel']);
  assert.deepEqual(S.strainSpots(parts, { ...S.STRAIN, on: false }), [], 'av: ingenting');
}
// ---- merkene: tre sprekker (flere og dypere nær brudd), tau frynser, stål ingen merker (gnister) ----
{
  const spot = (mat, k) => ({ id: 's1', mat, k, u: 0, v: 0, ang: 0, h: 0.5 });
  const w1 = S.strainMarks(spot('wood', 0.1)), w9 = S.strainMarks(spot('wood', 0.95));
  assert.equal(w1.length, 1, 'R345: tre langt fra brudd: én sprekk'); assert.ok(w9.length > w1.length && w9.length <= 4, `tre: litt mer rett før brudd, ett tydelig tegn (${w1.length} → ${w9.length})`);
  assert.equal(S.strainMarks(spot('wood', 0.5)), S.strainMarks(spot('wood', 0.5)), 'R345: samme liste gjenbrukes (ingen nye objekter per bilde)');
  for (const m of w9) assert.ok(Math.abs(m.p[0]) < 0.3 && Math.abs(m.p[4]) < 0.3, 'R345: merkene sitter samlet på stedet på staven');
  assert.ok(w9.some((m) => m.kind === 'splinter'), 'tre nær brudd: fliser som står ut');
  const depth = (ms) => Math.max(...ms.filter((m) => m.kind === 'crack').map((m) => 1 - Math.abs(m.p[5])));
  assert.ok(depth(w9) > depth(w1), 'sprekkene går dypere nær brudd');
  for (const m of w9) assert.ok(m.p.every(Number.isFinite) && m.p.length === 6);
  assert.deepEqual(S.strainMarks(spot('steel', 1)), [], 'stål: ingen sprekker (gnister i stedet)');
  const r = S.strainMarks(spot('rope', 0.8)); assert.ok(r.length >= 2 && r.length <= 4 && r.every((m) => m.kind === 'fray' && Math.abs(m.p[5]) > 1), 'tau: frynser som står ut');
  assert.deepEqual(S.strainMarks(spot('wood', 0.7)), S.strainMarks(spot('wood', 0.7)), 'samme hver gang (ingen tilfeldighet)');
  assert.ok(S.creakShake(spot('rope', 0.9), 0.3) !== 0 && S.creakShake(spot('wood', 0.9), 0.3) === 0, 'knirk: bare tau skjelver');
  const q = S.toSite({ u: 1, v: 2, ang: Math.PI / 2, h: 0.5 }, 1, 1); assert.ok(Math.abs(q.u - 0.75) < 1e-9 && Math.abs(q.v - 3) < 1e-9, 'fra stavens mål til stedet');
}
// ---- biter: gnister for stål, støv og fliser for tre, fibre for tau; tak, ferdig etter levetiden, logg én gang per materiale ----
{
  const st = S.createStrain({ ...S.STRAIN, glow: false }), sp = [{ id: 'a', mat: 'steel', k: 1, u: 0, v: 0, ang: 0, h: 0.5, s: 1 }, { id: 'b', mat: 'wood', k: 1, u: 2, v: 0, ang: 0, h: 0.5, s: 0.99 }, { id: 'c', mat: 'rope', k: 0.8, u: 4, v: 0, ang: 0, h: 0.3, s: 0.9 }];
  const fresh = st.step(1 / 60, sp); assert.deepEqual(fresh.map((x) => x.mat), ['steel', 'wood', 'rope'], 'første gang per materiale (til logEv)');
  assert.match(S.strainLog(fresh[1]), /^R340 belastning synes: tre sprekker \(b, 99 % av grensen\)$/);
  for (let i = 0; i < 60; i++) assert.deepEqual(st.step(1 / 60, sp), [], 'bare én logglinje per materiale i en prøve');
  const kinds = new Set(st.bits().map((b) => b.kind));
  for (const k of ['spark', 'dust', 'splinter', 'fiber']) assert.ok(kinds.has(k), `${k} finnes`);
  assert.ok(st.count <= S.STRAIN.maxBits, 'tak på biter');
  const spark = st.bits().find((b) => b.kind === 'spark'); assert.ok(S.STRAIN_BIT.spark.cols.includes(spark.col));
  for (let i = 0; i < 120; i++) st.step(1 / 60, []);
  assert.equal(st.count, 0, 'bitene forsvinner når belastningen er borte');
  st.clear(); assert.equal(st.step(1 / 60, sp).length, 3, 'ny prøve: logges igjen');
  const a = S.createStrain({ ...S.STRAIN, glow: false }), b = S.createStrain({ ...S.STRAIN, glow: false }); for (let i = 0; i < 30; i++) { a.step(1 / 60, sp); b.step(1 / 60, sp); }
  assert.deepEqual(a.bits(), b.bits(), 'samme prøve ser lik ut (ingen tilfeldighet)');
  const gl = S.createStrain(); for (let i = 0; i < 60; i++) gl.step(1 / 60, sp); assert.equal(gl.count, 0, 'R348: med rød glød (standard) ingen støv, fliser eller gnister');
  assert.ok(S.STRAIN_DEF.glow === true && S.glowK(0) === 0 && S.glowK(0.1) > 0.2 && S.glowK(1) > S.glowK(0.5) && S.glowK(1) <= 0.8, 'R348: glød på som standard, sterkere mot brudd');
  const off = S.createStrain({ ...S.STRAIN, on: false }); off.step(1 / 60, sp); assert.equal(off.count, 0, 'av: ingen biter');
}
// ---- byggeskjermen (canvas): tegner merker og biter, og ingen fyll av staven ----
{
  const calls = { stroke: 0, fill: 0, fillRect: 0 }, g = new Proxy({}, { get: (o, k) => (k in calls ? () => calls[k]++ : typeof k === 'string' && /^(save|restore|beginPath|moveTo|lineTo|arc|stroke)$/.test(k) ? () => {} : o[k]), set: (o, k, v) => { o[k] = v; return true; } });
  const sx = (u, v) => ({ x: u * 40, y: -v * 40 }), sp = [{ id: 'a', type: 'rod_wood_200', mat: 'wood', k: 0.9, u: 0, v: 0, ang: 0, h: 0.5 }];
  assert.ok(SV.drawStrain(g, sp, sx, 40, 0, { ...S.STRAIN, glow: false }) >= 3, 'sprekker tegnes (glød av)');
  const s0 = calls.stroke; assert.equal(SV.drawStrain(g, [{ ...sp[0], w: 2, rot: 0 }], sx, 40, 0), 1, 'R348: én rød glød per stav (standard)'); assert.equal(calls.stroke - s0, 1, 'R348: ett strøk, ingen sprekker'); assert.equal(calls.fillRect, 0, 'staven fylles ikke på nytt (ingen ny farge)');
  const st = S.createStrain({ ...S.STRAIN, glow: false }); for (let i = 0; i < 40; i++) st.step(1 / 60, sp); assert.ok(SV.drawStrainBits(g, st.bits(), sx, 40) > 0);
}
// ---- 3D: egen InstancedMesh med samme geometri og materiale som broen (samme shader), ingen rødfarge med valget på ----
{
  const scene = new THREE.Scene(), v = V.createCine3dView({ THREE, scene, root: null });
  assert.ok(scene.children.includes(v.sMesh) && v.sMesh.visible === false && v.sMesh.instanceColor, 'merkene i 3D ligger skjult i scenen fra start (forvarmes)');
  assert.equal(v.sMesh.material, v.mesh.material, 'samme materiale som broen: ingen ny shader i PRØV');
  for (const k of ['position', 'normal', 'uv']) assert.equal(v.sMesh.geometry.attributes[k], v.mesh.geometry.attributes[k], 'R372: samme buffere (bare materialvalget aT er eget)');
  assert.equal(v.sMesh.geometry.index, v.mesh.geometry.index); assert.deepEqual(Object.keys(v.sMesh.geometry.attributes).sort(), Object.keys(v.mesh.geometry.attributes).sort(), 'samme sett av attributter = samme shader');
  const sp = [{ id: 'r1', type: 'rod_wood_200', mat: 'wood', k: 0.9, u: 0, v: 1, ang: 0, h: 0.5, s: 0.95 }, { id: 'r2', type: 'rod_steel_200', mat: 'steel', k: 0.9, u: 1, v: 1, ang: 0, h: 0.5, s: 0.95 }];
  const st = S.createStrain({ ...S.STRAIN, glow: false }); for (let i = 0; i < 20; i++) st.step(1 / 60, sp);
  S.setStrainCfg({ glow: false });
  const n = v.drawStrain3d({ spots: sp, bits: st.bits() }, 0, 0, 0, 4, null, 0);
  assert.ok(n > 5 && n <= V.C3_STRAIN_MAX && v.sMesh.visible && v.sMesh.count === n, `merker og biter i 3D (${n})`);
  assert.equal(v.drawStrain3d(null, 0, 0, 0, 4, null, 0), 0); assert.equal(v.sMesh.visible, false);
  S.setStrainCfg({ glow: true }); assert.equal(v.drawStrain3d({ spots: sp, bits: null }, 0, 0, 0, 4, null, 0), 0, 'R348: med rød glød ingen merker i 3D'); S.setStrainCfg({ glow: false });
  const site = { id: 'lab16', x: 0, y: 0, z: 0 }, pose = { parts: [{ id: 'r1', type: 'rod_wood_200', kind: 'chain', stress: 1, pts: [{ u: 0, v: 1 }, { u: 1, v: 1 }, { u: 2, v: 1 }], segs: [[{ u: 0, v: 1 }, { u: 1, v: 1 }, { u: 2, v: 1 }]] }], links: [] };
  const colOf = () => { const c = new THREE.Color(); v.mesh.getColorAt(0, c); return c; };
  const wood = new THREE.Color('#c98a45');
  v.begin({ site, env: { site: { x: 0, y: 0, z: 0, w: 4, h: 4, d: 4 }, span: { x0: 0, x1: 2, y: 1 }, room: { x0: -10, x1: 10, z0: -10, z1: 10, height: 8 }, floorY: -2, boxes: [], aspect: 0.6, mid: 1, side: -1 } });
  v.frame(1 / 60, { pose, depth: 4, strain: { spots: S.strainSpots(pose.parts), bits: null } });
  assert.ok(Math.abs(colOf().r - wood.r) < 0.02 && Math.abs(colOf().g - wood.g) < 0.02, 'valget på: staven beholder treets farge i 3D (ingen rødfarge)');
  assert.ok(v.sMesh.visible && v.strainCount > 0, 'sprekkene i 3D');
  S.setStrainCfg({ glow: true }); v.frame(1 / 60, { pose, depth: 4, strain: { spots: S.strainSpots(pose.parts), bits: null } });
  assert.ok(colOf().r > colOf().g * 1.6 && colOf().g < wood.g - 0.1, 'R348: rød glød på staven nær brudd i 3D'); assert.equal(v.sMesh.visible, false, 'R348: ingen sprekker i 3D');
  S.setStrainCfg({ glow: false });
  v.frame(1 / 60, { pose, depth: 4, strain: null });
  assert.ok(colOf().g < wood.g - 0.1, 'valget av: som før (rødere nær brudd)');
  assert.equal(v.sMesh.visible, false);
  v.end('test', true); assert.equal(v.sMesh.visible, false, 'skjult når filmen er over'); S.setStrainCfg({ glow: true });
}
// ---- en ekte prøve på sted 16 (BETA 2) som ryker: stavene viser belastningen like før ----
{
  const lab = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')), site = lab.build.sites.find((q) => q.id === 'lab16');
  const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); delete B.rg.maxRods;
  assert.ok(GP.applySpec(B, site.grid.solution).ok, 'fasiten lagt');
  let broke = null, seenBefore = new Map(), steps = 0, st = S.createStrain(), mats = new Set(), maxSpots = 0, maxBits = 0, maxInst = 0, frames = 0, lit = 0; const prev = new Set();
  const v3 = V.createCine3dView({ THREE, scene: new THREE.Scene(), root: null });   // R345: kostnaden i 3D (antall biter i merke-meshen) per bilde
  for (const massK of [20, 30, 45]) {
    const sim = BP.createSim(G.simDef(B), { load: 'figure', walk: true, massK }); seenBefore = new Map(); st.clear();
    for (let i = 0; i < 60 * 40 && sim.state.state === 'run'; i++) {
      sim.step(); steps++; const pose = sim.pose(), sp = S.strainSpots(pose.parts, S.STRAIN, prev); prev.clear(); for (const q of sp) prev.add(q.id);
      for (const f of st.step(1 / 60, sp)) mats.add(f.mat);
      for (const q of sp) assert.ok(q.s > S.STRAIN.from - S.STRAIN.hold - 1e-9, 'R345: bare staver nær brudd');
      const ni = v3.drawStrain3d({ spots: sp, bits: st.bits() }, 0, 0, 0, 4, null, steps / 60);
      frames++; if (sp.length) lit++; maxSpots = Math.max(maxSpots, sp.length); maxBits = Math.max(maxBits, st.count); maxInst = Math.max(maxInst, ni);
      for (const q of sp) seenBefore.set(q.id, Math.max(seenBefore.get(q.id) || 0, q.k));
      const br = sim.breaks(); if (br.length) { broke = br[0]; break; }
    }
    if (broke) break;
  }
  assert.ok(broke, 'broen ryker med tung nok last');
  assert.ok(seenBefore.size > 0 && mats.size > 0, `sprekker/gnister før bruddet (${seenBefore.size} staver, ${[...mats].join(', ')})`);
  assert.ok(maxSpots <= 3 && maxBits <= S.STRAIN.maxBits && maxInst <= V.C3_STRAIN_MAX, `R345: fast lite budsjett (høyst ${maxSpots} staver, ${maxBits} biter, ${maxInst} 3D-biter av ${V.C3_STRAIN_MAX})`);
  assert.ok(V.C3_STRAIN_MAX <= 88 && S.STRAIN.maxBits <= 12, 'R345: budsjett mot v2.427 (400 3D-biter, 70 biter, 6 staver)');
  console.log(`test_strain R345 lab16: ${frames} bilder, merker i ${lit}, høyst ${maxSpots} staver, ${maxBits} biter, ${maxInst} 3D-biter`);
  const bid = typeof broke === 'string' ? broke : broke.id; assert.ok((seenBefore.get(bid) || 0) > 0.3, `staven som røk (${bid}) viste belastningen før den røk (nivå ${(seenBefore.get(bid) || 0).toFixed(2)})`);
}
// ---- koblingen: SETTINGS, index.html, tekst ----
{
  const mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
  assert.ok(/fl\('buildstrain', 'bygging'/.test(mj) && /rg\('buildstrainfrom', 'admin'/.test(mj), 'main.js: valg i ⚙ → Bygging (og admin-terskel)');
  assert.ok(/setStrainCfg\(\{ on: buildStrain/.test(mj), 'valget settes ved oppstart');
  assert.ok(/strainSpots\(pose\.parts, STRAIN, strainPrev\)/.test(bj) && /drawStrain\(g2/.test(bj) && /strain: STRAIN\.on \?/.test(bj) && /logEv\('bygg', strainLog/.test(bj), 'build.js: byggeskjermen, 3D-filmen og logEv');
  assert.ok(/logEv\('bygg', `R345 belastningsmerker/.test(bj), 'R345: logEv etter prøven');
  assert.ok(bj.split('\n').some((l) => /strain\.step\(frameDt, strainNow\)/.test(l.split('//')[0])), 'biter og logEv kjøres hvert bilde (ikke i en kommentar)');
  assert.ok(/STRAIN_OLD_FROM\) buildStrainFrom = STRAIN_DEF\.from/.test(mj), 'R345: lagret gammel standard (0,6) løftes til ny');
  const ih = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8'); assert.ok(ih.includes("'build_strain_logic'") && ih.includes("'build_strain_view'"), 'index.html laster modulene');
  const T = (await import('./settings_text.js')).SETTING_TEXT; assert.ok(T.buildstrain?.[0] && T.buildstrain?.[1] && T.buildstrainglow?.[0] && T.buildstrainglow?.[1], 'tekst på norsk og engelsk');
  assert.ok(/fl\('buildstrainglow', 'admin'/.test(mj) && /setStrainCfg\(\{ glow: buildStrainGlow \}\)/.test(mj), 'R348: admin-valg og oppstart');
  assert.ok(!/\b(tast|key)\b/i.test(T.buildstrain.join(' ')), 'ingen taster i teksten');
}
console.log('test_strain: ok');

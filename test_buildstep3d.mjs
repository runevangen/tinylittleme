// R321 (fra tester: rune): figuren går jevnt over en bygd bro i 3D-verdenen, over skjøter og knekker, også med live-vekt, og skyves aldri bakover.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const BS = await import('./build_beamsolid_logic.js'), S3 = await import('./build_step3d_logic.js'), PH = await import('./physics.js'), BW = await import('./build_world.js'), LV = await import('./build_live_logic.js');
const GP = await import('./grid_play.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), BP = await import('./build_phys.js');

// ---- ren logikk ----
{
  const gb = { built: 's', sag: 0.5 }, nb = { built: 's', sag: 0.1 }, wall = { min: [0, 0, 0], max: [1, 1, 1] };
  assert.equal(S3.builtStepLimit(0.15, gb, nb), 0.15 + 0.4, 'trinn mellom bygde deler regnes fra designposen');
  assert.ok(Math.abs(S3.builtStepLimit(0.15, gb, wall) - 0.65) < 1e-12, 'også til kanten der broen slutter (synker ikke)');
  assert.equal(S3.builtStepLimit(0.15, { built: 's' }, wall), S3.STEP3D.edge, 'R362: fra broen og opp på kanten uten hopp');
  assert.equal(S3.builtStepLimit(0.15, { id: 'hylle' }, nb), S3.STEP3D.edge, 'R362: fra kanten og opp på broen uten hopp');
  assert.equal(S3.builtStepLimit(0.15, { built: 's' }, { built: 's' }), 0.15, 'mellom to bygde deler uten nedbøyning: som før (en bratt stav er en vegg)');
  assert.equal(S3.builtStepLimit(0.15, { id: 'hylle' }, { ...nb, beam: true }), 0.15, 'en bjelke tråkkes ikke opp på'); assert.equal(S3.builtStepLimit(0, { id: 'hylle' }, nb), 0, '«ingen hjelp»: må hoppe som før');
  assert.ok(S3.STEP3D.edge <= 0.6, 'aldri høyere enn en stav er tykk (klosser på 1,5 er fortsatt en vegg)');
  assert.equal(S3.builtStepLimit(0.15, null, nb), 0.15, 'står han ikke på noe: som før');
  assert.equal(S3.builtStepLimit(0.15, { id: 'bok' }, wall), 0.15, 'vanlige hindringer: som før');
  assert.equal(S3.builtStepLimit(0, gb, nb), 0, '«ingen hjelp» (stepUp 0): ingen tråkking');
  assert.equal(S3.builtStepLimit(0.15, gb, { ...nb, dyn: true }), 0.15, 'ting som kan dyttes: som før');
  const bb = { built: 's', max: [1, 1.1, 1] };
  assert.equal(S3.builtStepMin(), 0, 'mikrotrinn på bygde deler tas'); assert.equal(S3.preOverlap(bb, true, 1), true); assert.equal(S3.preOverlap({ id: 'bok', max: [1, 1.1, 1] }, true, 1), false, 'bare bygde deler'); assert.equal(S3.preOverlap(bb, false, 1), false);
  assert.equal(S3.preOverlap(bb, true, 0.5), false, 'bare ved føttene (ikke kantgrep eller en del over hodet)');
  S3.setStep3d({ on: false }); assert.equal(S3.builtStepLimit(0.15, gb, nb), 0.15); assert.equal(S3.builtStepMin(), 0.002); assert.equal(S3.preOverlap(bb, true, 1), false, 'av: som før'); S3.resetStep3d(); assert.equal(S3.STEP3D.on, true, 'på som standard');
  // sagBoxes: samme regel som før (build.js liveMove), og boksene husker nedbøyningen
  const bx = [{ min: [0, 0, 0], max: [1, 1, 1] }], pl = { y: 1, groundBox: bx[0] };
  assert.equal(S3.sagBoxes(bx, 0.3, 0, pl), 0.3); assert.ok(Math.abs(bx[0].max[1] - 0.7) < 1e-12 && bx[0].sag === 0.3 && Math.abs(pl.y - 0.7) < 1e-12, 'figuren følger delen ned');
  assert.equal(S3.sagBoxes(bx, 0.3, 0.3, pl), 0, 'ingen endring');
  const other = { y: 5, groundBox: null }; S3.sagBoxes(bx, 0, 0.3, other); assert.equal(other.y, 5, 'står han ikke på delen, flyttes han ikke');
  // vakta: én linje per gang, ikke per ramme
  const w = S3.createBackWatch(); let ev = [];
  const feed = (x, ix = 1, built = 's') => { const e = S3.backStep(w, { x, z: 0, ix, iz: 0, built }); if (e) ev.push(e); };
  feed(0); feed(0.05); feed(0.1); assert.equal(ev.length, 0, 'framover: ingenting');
  feed(0.08); feed(0.06); feed(0.04); feed(0.0); feed(-0.1); assert.equal(ev.length, 1, 'skyves bakover: én hendelse');
  assert.match(S3.backLine(ev[0]), /^R321 skjøvet bakover på bygd del s: 0\.\d\d/);
  feed(-0.2); feed(-0.3); assert.equal(ev.length, 1, 'samme hendelse logges ikke per ramme');
  feed(0); feed(0.1); feed(0.0); feed(-0.1); assert.equal(ev.length, 1, 'rykker han igjen på samme sted, logges det ikke på nytt'); assert.equal(w.n, 2, 'men det telles');
  feed(1.5); feed(1.6); feed(1.4); feed(1.3); assert.equal(ev.length, 2, 'nytt sted: ny linje'); assert.equal(ev[1].n, 3);
  feed(4, 1, null); feed(1.4); feed(1.5); feed(1.3); assert.equal(ev.length, 3, 'har han vært unna og kommer tilbake, logges samme sted igjen');
  ev = []; const w2 = S3.createBackWatch(); for (const x of [0, -0.2, -0.4]) { const e = S3.backStep(w2, { x, z: 0, ix: 1, iz: 0, built: null }); if (e) ev.push(e); } assert.equal(ev.length, 0, 'ikke på en bygd del: ingenting');
  for (const x of [0, -0.2, -0.4]) { const e = S3.backStep(w2, { x, z: 0, ix: 0, iz: 0, built: 's' }); if (e) ev.push(e); } assert.equal(ev.length, 0, 'stikken sluppet: ingenting');
}

// ---- gå over en bygd bro med fysikken (samme som spillet: physics.step, build_world.buildSolids, live-vekt som build.js) ----
PH.applyPreset('prince'); PH.P.stepUp = 0.15;   // hjelpenivå «normal» med den lille tråkkegrensen (hero_move.js MOVE.stepOverMax)
const idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };
const TOL = 0.02;
// L: brettet; site og wp: bygget; dir: +1/-1 langs x; live: null eller { cap, k }; pauses: x-er der han stopper et sekund (på en skjøt)
function walk(L, site, wp, { from, to, dir, live = null, pauses = [] }) {
  const parts = new Map(), pre = `bygg_${site.id}_`;
  for (const b of L.boxes) if (b.built === site.id && b.id.startsWith(pre)) { const id = b.id.slice(pre.length); (parts.get(id) || parts.set(id, { boxes: [], applied: 0 }).get(id)).boxes.push(b); }
  const p = PH.newPlayer(from, site.y + 3, site.z), st = LV.liveState(), w = S3.createBackWatch(), events = [];
  const tick = (mx) => {
    if (live) { const gb = p.onGround ? p.groundBox : null, part = gb?.built === site.id ? gb.id.slice(pre.length) : null;
      LV.liveStep(st, wp, part ? [{ part, u: p.x - site.x, v: p.y - site.y, load: LV.FIG_LOAD }] : [], live.cap, 1 / 60, { k: live.k });
      for (const [id, q] of parts) { const d = st.defl.get(id) || 0; S3.sagBoxes(q.boxes, d, q.applied, p); q.applied = d; } }
    PH.step(p, { ...idle, mx }, 1 / 60, L);
    const gb = p.onGround ? p.groundBox : null, e = S3.backStep(w, { x: p.x, z: p.z, ix: mx, iz: 0, built: gb?.built || null }); if (e) events.push(e);
  };
  for (let i = 0; i < 60; i++) tick(0);
  let back = 0, prev = p.x, n = 0; const todo = pauses.slice().sort((a, b) => dir * (a - b));
  for (let i = 0; i < 60 * 30 && dir * (to - p.x) > 0; i++) {
    if (todo.length && dir * (p.x - todo[0]) >= 0) { todo.shift(); for (let k = 0; k < 60; k++) tick(0); prev = p.x; }
    tick(dir); const d = dir * (p.x - prev); if (d < -1e-4) { n++; back = Math.max(back, -d); } prev = p.x;
  }
  return { x: p.x, y: p.y, back, n, events, broke: st.broken.size, reached: dir * (p.x - to) >= 0 };
}

// 1) knekt dekke av planker (flat, opp, ned): skjøter og to knekker, begge veier, stiv og med live-vekt, og stans midt på skjøtene
{
  const site = { id: 't', x: 0, y: 0, z: 0, w: 24, h: 8 };
  const placed = [{ id: 'a', type: 'plank_l', u: -6, v: 0.25, rot: 0 }, { id: 'b', type: 'plank_l', u: 1.9, v: 0.85, rot: 0.15 }, { id: 'c', type: 'plank_l', u: 9.8, v: 0.85, rot: -0.15 }];
  const level = () => { const L = { boxes: [PH.box('floor', -14, -10, -2, 0.5, -5, 5), PH.box('floor', 14, 18, -2, 0.5, -5, 5)], ropes: [] }; BW.applyBuilt(L, site, placed); return L; };
  const joints = [-2, 5.85];
  const cases = [];
  for (const live of [null, { cap: 1, k: 2 }, { cap: 3, k: 2 }, { cap: 2, k: 4 }]) for (const dir of [1, -1]) for (const pauses of [[], joints]) {
    const r = walk(level(), site, placed, { from: dir > 0 ? -11 : 15.5, to: dir > 0 ? 14.5 : -10.5, dir, live, pauses });
    cases.push(r); const tag = `${live ? `live cap ${live.cap} ×${live.k}` : 'stiv'} ${dir > 0 ? '→' : '←'}${pauses.length ? ' med stans' : ''}`;
    assert.ok(r.reached, `${tag}: kommer over broen (x ${r.x.toFixed(2)})`);
    assert.ok(r.back <= TOL, `${tag}: aldri bakover (største ${r.back.toFixed(3)}, ${r.n} rammer)`);
    assert.equal(r.events.length, 0, `${tag}: vakta logger ingenting`);
  }
  // uten rettelsen (av): samme bro med live-vekt stopper ved første skjøt (den sunkne planken gjør neste del til en vegg). Dette var feilen.
  S3.setStep3d({ on: false });
  const old = walk(level(), site, placed, { from: -11, to: 14.5, dir: 1, live: { cap: 3, k: 2 } });
  assert.ok(!old.reached && old.x < -1.5, `uten R321 stopper han ved skjøten (x ${old.x.toFixed(2)})`);
  S3.resetStep3d();
}

// 2) alle fasitene i Byggeskolen (sted 1–16, rutenett), som i spillet: delene der de lander (settledPlaced), gulvet fast i hele dybden og bjelkene i stripa bak (R326). Stiv og med live-vekt.
{
  const lab = JSON.parse(fs.readFileSync(new URL('./tools/ref/bygglab_rom.level.json', import.meta.url), 'utf8'));
  let n = 0, oldBack = 0, oldStuck = 0; const lines = [];
  for (const site of lab.build.sites.filter((q) => q.lab && q.grid?.solution)) {
    const B = BL.createBuild(JSON.parse(JSON.stringify(site)), {}, []); B.gridDeck = false; G.setMode(B, 'grid'); if (!B.rg) continue; delete B.rg.maxRods;
    if (!GP.applySpec(B, site.grid.solution).ok) continue;
    const wp = BP.settledPlaced(G.simDef(B)), pass = G.passAny(B), skip = pass.length ? new Set(pass) : null;
    const level = () => { const L = JSON.parse(JSON.stringify(lab)); PH.initBodies(L); BW.applyBuilt(L, site, wp, BS.splitPass(pass, (id) => G.roleOfId(B, id))); return L; };   // R326: som i spillet (bjelkene faste i stripa bak veibanen)
    const solids = BW.buildSolids(site, wp, { skip }), x0 = Math.min(...solids.map((b) => b.min[0])), x1 = Math.max(...solids.map((b) => b.max[0]));
    for (const live of [null, { cap: 2, k: 2 }]) for (const dir of [1, -1]) {
      const r = walk(level(), site, wp, dir > 0 ? { from: x0 + 1.5, to: x1 + 1, dir, live } : { from: x1 - 1.5, to: x0 - 1, dir, live }), tag = `${site.id} ${live ? 'live' : 'stiv'} ${dir > 0 ? '→' : '←'}`; n++;
      lines.push(`${tag}: ${r.reached ? 'over' : `stopp ${r.x.toFixed(1)}`}, bakover ${r.back.toFixed(3)}`);
      assert.ok(r.back <= TOL, `${tag}: aldri bakover mens stikken holdes framover (største ${r.back.toFixed(3)} i ${r.n} rammer)`);
      assert.equal(r.events.length, 0, `${tag}: vakta logger ingenting`);
      // sted 2 (Trapp) ender mot en høy hylle som krever hopp; de andre går han over uten hopp
      if (site.id !== 'lab2') assert.ok(r.reached, `${tag}: går over hele broen uten hopp (stoppet ved x ${r.x.toFixed(2)})`);
    }
    S3.setStep3d({ on: false });
    const o = walk(level(), site, wp, { from: x0 + 1.5, to: x1 + 1, dir: 1, live: { cap: 2, k: 2 } }); if (o.back > 0.05) oldBack++; if (!o.reached) oldStuck++;
    S3.resetStep3d();
  }
  assert.ok(n >= 60, `fasitene er prøvd (${n})`);
  assert.ok(oldBack >= 8, `uten R321 skyves han bakover på mange steder med live-vekt (${oldBack}): feilen er gjenskapt`);
  if (process.env.VERBOSE) console.log(lines.join('\n'), `\nuten R321: bakover på ${oldBack} steder, stopp på ${oldStuck}`);
}

// 3) koblingene: physics.js bruker reglene, build.js flytter boksene med sagBoxes, main.js har valget og logger vakta, modulen lastes i index.html
{
  const ph = fs.readFileSync(new URL('./physics.js', import.meta.url), 'utf8'), bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'), mj = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  assert.ok(/builtStepLimit\(P\.stepUp, p\.gb0, b\)/.test(ph) && /preOverlap\(b, overlaps\(b, x0, y0, p\.z\), y0\)/.test(ph) && /preOverlap\(b, overlaps\(b, p\.x, y0, z0\), y0\)/.test(ph), 'physics.js: trinn og sidekollisjon for bygde deler');
  assert.ok(/sagBoxes\(q\.boxes, d, q\.applied, player\)/.test(bj), 'build.js: live-vekt flytter boksene med sagBoxes');
  assert.ok(/fl\('buildstep3d', 'admin'/.test(mj) && /setStep3d\(\{ on: v \}\)/.test(mj) && /logEv\('bygg', backLine\(e\)\)/.test(mj), 'main.js: valg i ⚙ (admin) og logg');
  assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'build_step3d_logic'"), 'index.html laster modulen');
  assert.ok((await import('./settings_text.js')).SETTING_TEXT.buildstep3d?.length >= 2, 'tekst nb+en');
}
console.log('jevn gange over bygd bro (R321) grønn');

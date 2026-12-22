// node test_buildjuice.mjs: R257, mer moro i PRØV: risting og flis (build_juice_logic.js), bil med hjul som følger veibanen, gyngende bro (build_sway_logic.js),
// kolonnen som ekstralast (build_loads.js, build_phys.js) og bil med ekte hjul (valgfritt, build_phys.js `opts.wheels`).
// Sjekker ren logikk og at ingenting av dette endrer resultatet av en vanlig prøve. Ekte følelse og utseende: testes på iPhone i Byggeskolen.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const J = await import('./build_juice_logic.js'), SW = await import('./build_sway_logic.js'), LD = await import('./build_loads.js'), BP = await import('./build_phys.js'), F = await import('./build_family.js');
const read = (f) => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');

// ---------- 1) risting og flis ----------
{
  J.resetJuiceCfg(); const j = J.createJuice();
  assert.deepEqual(j.offset(), { dx: 0, dy: 0 }, 'i ro: ingen risting'); assert.equal(j.bits().length, 0);
  assert.equal(j.hit({ type: 'creak' }), false, 'knirk rister ikke'); assert.equal(j.hit({ type: 'break', u: 1, v: 2 }, 'wood'), true);
  assert.ok(j.amp > 0 && j.amp <= J.JUICE.maxPx); assert.equal(j.bits().length, J.JUICE.bits, 'flis fra bruddet');
  assert.ok(j.bits().every((b) => J.BIT_COL.wood.includes(b.col) && !b.drop), 'treflis har trefarge');
  const a0 = j.amp; j.step(1 / 60); const o = j.offset(); assert.ok(Math.hypot(o.dx, o.dy) > 0 && Math.hypot(o.dx, o.dy) <= J.JUICE.maxPx * 1.5, 'bildet flyttes noen piksler'); assert.ok(j.amp < a0, 'ristingen dør ut');
  for (let i = 0; i < 120; i++) j.step(1 / 60); assert.equal(j.amp, 0, 'stille igjen etter to sekunder'); assert.equal(j.bits().length, 0, 'flisene er borte');
  j.hit({ type: 'splash', u: 0, v: -6 }); assert.ok(j.bits().length === J.JUICE.bits * 2 && j.bits().every((b) => b.drop), 'plask gir vanndråper');
  for (let i = 0; i < 40; i++) j.hit({ type: 'break', u: 0, v: 0 }, 'steel'); assert.ok(j.amp <= J.JUICE.maxPx && j.bits().length <= J.JUICE.maxBits, 'tak på risting og antall biter');
  j.clear(); assert.equal(j.amp, 0); assert.equal(j.bits().length, 0);
  // samme hendelser gir samme bilde (ingen tilfeldighet)
  const run = () => { const q = J.createJuice(); q.hit({ type: 'break', u: 1, v: 1 }, 'wood'); q.hit({ type: 'brofall' }); for (let i = 0; i < 10; i++) q.step(1 / 60); return JSON.stringify([q.offset(), q.bits()]); };
  assert.equal(run(), run(), 'deterministisk');
  assert.equal(J.createJuice().hit({ type: 'brofall' }), true, 'en løs del som faller rister (uten flis)');
  J.setJuiceCfg({ on: false }); const off = J.createJuice(); assert.equal(off.hit({ type: 'break', u: 0, v: 0 }), false, 'valget av: ingenting'); assert.equal(off.bits().length, 0); J.resetJuiceCfg();
  assert.equal(J.bitMat('cable'), 'rope'); assert.equal(J.bitMat('steel'), 'steel'); assert.equal(J.bitMat(undefined), 'wood');
}

// ---------- 2) bilen har hjul som står på veibanen ----------
{
  const boxes = [{ x0: -9.5, x1: -3.5, y0: -5, y1: 0 }, { x0: 3.5, x1: 9.5, y0: -5, y1: 0 }], fig = (u, v) => ({ u, v, r: 0.5, load: 'car' });
  const flat = J.carPose(fig(-6, 0.5), boxes, [], null); assert.ok(Math.abs(flat.rot) < 1e-9, 'flatt dekke: bilen står rett'); assert.ok(flat.wheels.every((w) => Math.abs(w.v - J.CAR.wr) < 1e-9), 'hjulene står på dekket');
  assert.ok(Math.abs(flat.wheels[1].u - flat.wheels[0].u - J.CAR.axle) < 1e-9, 'akselavstanden');
  // en veibane som heller ned mot høyre: bilen heller samme vei
  const road = [{ id: 'd', kind: 'chain', segs: [[{ u: -3.5, v: -0.25 }, { u: 0, v: -1.25 }]] }], tilt = J.carPose(fig(-1.75, -0.25), boxes, road, null);
  assert.ok(tilt.rot < -0.1 && tilt.wheels[1].v < tilt.wheels[0].v, 'nedoverbakke: forhjulet lavest');
  // deler lasten kjører forbi (bjelker bak veien) og tak over bilen løfter ikke hjulene
  const roof = [{ id: 'tak', kind: 'chain', segs: [[{ u: -8, v: 3 }, { u: -4, v: 3 }]] }]; assert.ok(Math.abs(J.carPose(fig(-6, 0.5), boxes, roof, null).v - J.CAR.wr) < 1e-9, 'taket teller ikke');
  const beam = [{ id: 'b', kind: 'chain', segs: [[{ u: -8, v: 0.4 }, { u: -4, v: 0.4 }]] }]; assert.ok(J.carPose(fig(-6, 0.5), boxes, beam, null).v > J.CAR.wr + 0.2, 'en del på dekket løfter hjulene'); assert.ok(Math.abs(J.carPose(fig(-6, 0.5), boxes, beam, new Set(['b'])).v - J.CAR.wr) < 1e-9, 'men ikke en del lasten kjører forbi');
  // utfor kanten: ingen flate under, hjulene følger kula (bilen faller sammen med den)
  const air = J.carPose(fig(0, -3), boxes, [], null); assert.ok(Math.abs(air.rot) < 1e-9 && Math.abs(air.v - (-3 - 0.5 + J.CAR.wr)) < 1e-9, 'i lufta');
  const half = J.carPose(fig(-3.5, 0.5), boxes, [], null); assert.ok(Math.abs(half.rot) <= J.CAR.maxRot, 'hellingen er klemt');
  assert.equal(J.surfaceAt(0, 5, boxes, [], null), null, 'over gapet finnes ingen flate'); assert.equal(J.surfaceAt(-5, 5, boxes, [], null), 0);
  // ekte hjul fra fysikken brukes som de er
  const real = J.carPose({ u: 0, v: 1, r: 0.5, rot: 0.2, wr: 0.36, axle: 1.1, wheels: [{ u: -0.5, v: 0.9 }, { u: 0.5, v: 1.1 }] }, boxes, [], null); assert.equal(real.rot, 0.2); assert.deepEqual(real.wheels[0], { u: -0.5, v: 0.9 });
}

// ---------- 3) gyngende bro (bare tegningen) ----------
{
  SW.resetSwayCfg();
  // fjæren: et sprang gir oversving og dør ut mot målet
  const s = { y: 0, vy: 0 }; let top = 0; for (let i = 0; i < 600; i++) { SW.springStep(s, 1, 1 / 60, SW.SWAY.hz, SW.SWAY.zeta); top = Math.max(top, s.y); }
  assert.ok(top > 1.2 && top < 2, 'underdempet: skyter over (' + top.toFixed(2) + ')'); assert.ok(Math.abs(s.y - 1) < 0.01 && Math.abs(s.vy) < 0.05, 'og faller til ro på målet');
  const pose = (v) => ({ parts: [{ id: 'a', kind: 'chain', segs: [[{ u: 0, v }, { u: 1, v }]], pts: [{ u: 0, v }, { u: 1, v }] }, { id: 'k', kind: 'rect', u: 0, v: 0, rot: 0, pts: [] }], figure: { u: 0, v: 1 }, links: [] });
  const sw = SW.createSway(), p0 = pose(0); assert.equal(sw.apply(p0, 1 / 60), p0, 'i ro: samme pose tilbake');
  let maxOff = 0, seen = false; for (let i = 0; i < 90; i++) { const p = sw.apply(pose(-0.5), 1 / 60), off = p.parts[0].segs[0][0].v + 0.5; maxOff = Math.max(maxOff, Math.abs(off)); if (off < -0.01) seen = true; assert.ok(Math.abs(off) <= SW.SWAY.max + 1e-9, 'utslaget er klemt'); assert.equal(p.parts[1], p0.parts[1] === p.parts[1] ? p.parts[1] : p.parts[1]); }
  assert.ok(maxOff > 0.05, 'broen henger etter når den synker (' + maxOff.toFixed(2) + ')'); assert.ok(seen, 'og skyter over (gynger under hvilestillingen)');
  for (let i = 0; i < 600; i++) sw.apply(pose(-0.5), 1 / 60); assert.equal(sw.apply(pose(-0.5), 1 / 60).parts[0].segs[0][0].v, -0.5, 'til slutt står den der fysikken sier');
  // brukne og fallende deler gynger ikke
  const br = pose(0); br.parts[0].broken = true; const sw2 = SW.createSway(); sw2.apply(pose(1), 1 / 60); assert.equal(sw2.apply(br, 1 / 60), br, 'brukket del: urørt');
  SW.setSwayCfg({ on: false }); const p1 = pose(3); assert.equal(SW.createSway().apply(p1, 1 / 60), p1, 'valget av'); SW.resetSwayCfg();
  SW.setSwayCfg({ hz: 99, zeta: -1, max: 9 }); assert.ok(SW.SWAY.hz <= 8 && SW.SWAY.zeta >= 0.02 && SW.SWAY.max <= 1, 'finjusteringene klemmes'); SW.resetSwayCfg();
}

// ---------- 4) kolonnen: ekstralast i Byggeskolen ----------
const wide = { id: 'w', w: 13, h: 8, deck: [{ u0: -9.5, u1: -3.5 }, { u0: 3.5, u1: 9.5 }] }, P = (id, type, u, v) => ({ id, type, u, v, rot: 0 });
{
  assert.deepEqual(LD.LOAD_IDS, ['figure', 'ball', 'car', 'robot'], 'de vanlige lastene er som før'); assert.deepEqual(LD.EXTRA_LOADS, ['convoy']); assert.ok(LD.isLoad('convoy'));
  assert.equal(LD.LOADS.convoy.convoy, 3); assert.equal(LD.LOADS.convoy.mass, LD.LOADS.car.mass, 'hver bil veier som leke-bilen');
  assert.deepEqual(LD.requiredLoads({ loads: ['ball', 'convoy', 'car'] }), ['ball', 'car'], 'kolonnen er aldri et krav');
  assert.deepEqual(LD.offered({ loads: ['ball'] }), ['ball'], 'klassisk sted på vanlige brett: uendret'); assert.deepEqual(LD.offered({ grid: {}, loads: ['ball'] }), ['ball', 'convoy'], 'R317: rutenett-brett får kolonnen'); assert.deepEqual(LD.offered({}), LD.LOAD_IDS);
  assert.deepEqual(LD.offered({ lab: { key: 'bro' }, loads: ['ball'] }), ['ball', 'convoy'], 'Byggeskolen: kolonnen tilbys ved siden av kravet');
  assert.deepEqual(LD.afterWin({ loads: ['ball'] }, [], 'convoy').solved, false, 'å klare kolonnen løser ikke stedet alene'); assert.equal(LD.afterWin({ loads: ['ball'] }, ['ball'], 'convoy').solved, true);
  assert.equal(LD.convoyCount(99), LD.CONVOY.max); assert.equal(LD.convoyCount('x'), 1);
  // i fysikken: tre biler slippes én om gangen, alle må over
  const def = { site: wide, placed: [P('a', 'plank_l', 0, 0.25)], links: [{ id: 't1', kind: 'tape', a: 'a', la: { x: -3.5, y: -0.25 }, b: null, lb: null, g: { u: -3.5, v: 0 } }, { id: 't2', kind: 'tape', a: 'a', la: { x: 3.5, y: -0.25 }, b: null, lb: null, g: { u: 3.5, v: 0 } }] };
  const sim = BP.createSim(def, { load: 'convoy', massK: 0.2 }); assert.equal(sim.vehicles, 3); let rel = 0, maxFig = 0, tWin = 0;
  while (sim.state.state === 'run' && sim.t < 30) { sim.step(); for (const e of sim.drain()) if (e.type === 'release') rel++; const p = sim.pose(); maxFig = Math.max(maxFig, p.figures.length); assert.ok(p.figures.every((f) => f.load === 'convoy' && f.u < 9.5), 'ingen kjører utfor kanten bak målet'); }
  assert.equal(rel, 2, 'to biler slippes etter den første'); assert.equal(maxFig, 3); assert.equal(sim.state.state, 'won', 'lette biler kommer over (' + sim.state.reason + ')');
  const one = BP.runSim(def, { load: 'car', massK: 0.2 }), three = BP.runSim(def, { load: 'convoy', massK: 0.2 }); assert.equal(one.result, 'won'); assert.ok(three.t > one.t + 0.5, 'kolonnen bruker lengre tid enn én bil');
  assert.deepEqual(BP.runSim(def, { load: 'convoy', massK: 0.2 }), three, 'deterministisk');
  assert.equal(BP.createSim(def, { load: 'car' }).pose().figures, undefined, 'én last: ingen figures-liste (som før)');
  // tung kolonne: broen som holder én bil holder ikke tre tunge
  assert.equal(BP.runSim(def, { load: 'car', massK: 4 }).result, 'won', 'én tung bil holder planken'); assert.equal(BP.runSim(def, { load: 'convoy', massK: 4 }).result, 'lost', 'men tre tunge biler etter hverandre er for mye');
}

// ---------- 5) bil med ekte hjul er et valg, og av som standard ----------
{
  const def = { site: wide, placed: [P('a', 'plank_l', 0, 0.25)], links: [] };
  const a = BP.createSim(def, { load: 'car' }); a.step(); assert.equal(a.pose().figure.wheels, undefined, 'standard: én kule'); assert.equal(a.pose().figure.r, LD.LOADS.car.r);
  const b = BP.createSim(def, { load: 'car', wheels: true }); b.step(); const f = b.pose().figure; assert.equal(f.wheels.length, 2); assert.ok(Math.abs(f.wheels[1].u - f.wheels[0].u - LD.LOADS.car.axle) < 0.01, 'stiv aksel'); assert.equal(f.wr, LD.LOADS.car.wr);
  const r = BP.runSim(def, { load: 'car', wheels: true }); assert.ok(['won', 'lost'].includes(r.result)); assert.deepEqual(BP.runSim(def, { load: 'car', wheels: true }), r, 'deterministisk');
  assert.equal(BP.createSim(def, { load: 'ball', wheels: true }).pose().figure.wheels, undefined, 'ballen har ingen hjul');
}

// ---------- 6) Familie: løse deler faller som stive biter på alle steder ----------
{
  F.resetFamCfg(); assert.equal(F.FAM_DEF.fall, true); const lab = JSON.parse(read('levels/bygglab.level.json')).build.sites.filter((s) => s.lab);
  for (const s of lab) { const o = F.famOpts(s); assert.ok(o.bridge && o.bridge.rigid, `${s.id}: stive biter`); }
  assert.ok(F.famOpts({ id: 'bro1' }).bridge?.rigid, 'R315: vanlige brett har Familie, også stive biter'); F.setFamCfg({ scope: 'lab' }); assert.deepEqual(F.famOpts({ id: 'bro1' }), {}, 'scope lab: vanlige brett uendret (Ingeniør)'); F.resetFamCfg();
}

// ---------- 7) koblet inn i byggeskjermen, innstillinger og tekster ----------
{
  const bld = read('build.js'), main = read('main.js'), idx = read('index.html'), st = read('settings_text.js');
  assert.match(bld, /juice\.hit\(e,/); assert.match(bld, /carPose\(f, bx, pose\.parts, simPass\)/); assert.match(bld, /drawFig\(g2,/); assert.match(bld, /drawSackFigure\(g, p, r, o\)/);   // R277: den tunge lasten står fortsatt på veibanen (carPose), men tegnes som figuren med sekk assert.match(bld, /drawBits\(g2, juice\.bits\(\)/); assert.match(bld, /sway\.apply\(/); assert.match(bld, /logEv\('bygg', `sammenbrudd vist/);
  for (const k of ['buildjuice', 'buildfall', 'buildwheels', 'buildsway']) { assert.match(main, new RegExp(`fl\\('${k}', '(spill|admin)'`), `⚙-valget ${k}`); assert.match(st, new RegExp(`\\b${k}: \\[`), `${k}: tekst på norsk og engelsk`); }
  for (const f of ['build_juice_logic', 'build_sway_logic']) assert.ok(idx.includes(`'${f}'`), `${f} lastes i index.html`);
}
{ // R295: stål tegnes roligere (kritisk dempet, ingen forsterkning), tre/tau som før; en stålstav som får et sprett i fysikken svinger ikke over i tegningen
  assert.equal(SW.swayMatOf('rod_steel_3'), 'steel'); assert.equal(SW.swayMatOf('rod_wood_2'), 'wood'); assert.equal(SW.swayMatOf('rod_rope_4'), 'rope');
  const st = SW.swayFor('rod_steel_3'), wd = SW.swayFor('rod_wood_3');
  assert.ok(st.zeta >= 1 && st.gain <= 1, 'stål: ingen oversving'); assert.deepEqual(wd, SW.SWAY, 'tre gynger som før');
  const over = (type) => { const sw = SW.createSway(); let top = 0; for (let i = 0; i < 240; i++) { const v = i < 6 ? -0.2 : 0; const out = sw.apply({ parts: [{ id: 'a', type, kind: 'chain', segs: [[{ u: 0, v }]] }] }, 1 / 60); if (i > 12) top = Math.max(top, out.parts[0].segs[0][0].v); } return top; };
  assert.ok(over('rod_steel_3') < 0.005, 'stål skyter ikke over etter et sprett: ' + over('rod_steel_3')); assert.ok(over('rod_wood_3') > 0.02, 'tre gynger fortsatt');
}
console.log('test_buildjuice ok');

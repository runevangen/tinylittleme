// Går ruta i et brett med den ekte fysikken (Mario-stil med hjelpemidlene på), slik en øvet spiller ville gjort:
// gå mot neste flate, hopp når den ligger høyere eller over et gap, hold GREP mot klatreflater og hiv deg opp fra kanten.
// Bruk: node tools/walk_route.mjs levels/bad.level.json [--verbose]
// Finner den frem, er ruta gjennomførbar. Finner den ikke frem, er det enten for vanskelig eller verktøyet er for dumt: se hvor det stopper.
import fs from 'node:fs';
import { P, newPlayer, step, applyPreset, airKFor, SPEED_DEF, initBodies, inHazard } from '../physics.js';
import { initGates, openAllGates } from '../plates_logic.js';
import { decorAllBoxes } from '../solid_decor_logic.js';
import { shortcutsOf, shortcutRoute, gateRoute, toolBoxes } from '../shortcut.js';
import { refRoute, buildSolids } from '../build_world.js';
import * as BP from '../build_phys.js';
import { settledPlaced } from '../build_phys.js';
import { createBuild } from '../build_logic.js';
import { applySpec, gridRefRoute } from '../grid_play.js';
import { classicDef, classicSkip } from '../build_roles.js';   // R157
import { simDef as gridSimDef, simDefAuto as gridSimDefAuto, loadPass as gridLoadPass, setMode as gridSetMode } from '../grid_logic.js';
import { stageOf } from '../grid_stage.js';
import { MOVE } from '../hero_move.js';
import { requiredOf } from '../buildreq_logic.js';
import { famOpts } from '../build_family.js';   // R452: prøves slik spillet gjør

export function walkRoute(levelPath, { verbose = false, preset = 'mario', level = null, route = null, extraBoxes = [], helpers = true, only = null, wallJump = true, trace = null, traceEvery = 6, closedGates = false, solidDecor = true, stepUp = null, fart = null } = {}) {   // R26: level/route/extraBoxes = gå en annen rute i et brett med et bygg (se test_buildworld.mjs)
  applyPreset(preset); { const k = fart ?? +(process.env.FART || SPEED_DEF); P.speed *= k; P.airK = airKFor(k); }   // R469: gås med farten spillerne har som standard
  Object.assign(P, { edgeGuard: helpers, autoJump: helpers, airSteady: helpers, magnet: helpers, holdGrab: helpers, shimmy: helpers, rollOn: helpers, carefulOn: helpers, ropeHeavy: helpers }); if (only) for (const k of only) P[k] = true;   // R32: helpers=false = streng modus (ingen sikte-hjelp)
  if (stepUp != null) P.stepUp = stepUp;                                                                                              // R119: løs modus kan ha spillets lille tråkkegrense (MOVE.stepOverMax) så en skrå rutenett-bro ikke har usynlige trinn
  if (!wallJump) Object.assign(P, { wallKick: 0, wallUp: 0 });                                                                      // R32: wallJump=false = ingen veggsprang
  const L = level ? JSON.parse(JSON.stringify(level)) : JSON.parse(fs.readFileSync(levelPath, 'utf8')); initBodies(L); if (L.gates) { initGates(L); if (!closedGates) openAllGates(L); } for (const b of extraBoxes) L.boxes.push(JSON.parse(JSON.stringify(b))); if (solidDecor) L.boxes.push(...decorAllBoxes(L));   // R91: solid dekor (glass på hylla …) er på som i spillet
  const R = route || L.route || []; if (R.length < 2) return { ok: false, why: 'brettet har ingen rute' };
  const p = newPlayer(...L.start), idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };
  let t = 0, fail = null; const log = [];
  const tick = (inp) => { step(p, { ...idle, ...inp }, 1 / 60, L); t++; if (trace && t % traceEvery === 0) trace.push([+(t / 60).toFixed(2), +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), p.state, +p.fx.toFixed(3), +p.fz.toFixed(3)]); if (inHazard(L, p)) fail = `fare: ${inHazard(L, p).id}`; else if (p.knockout) fail = 'for hardt fall'; else if (p.y < L.deathY) fail = 'falt ut'; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const near = (n, m = 0.35) => [clamp(p.x, Math.min(n.x0 + m, (n.x0 + n.x1) / 2), Math.max(n.x1 - m, (n.x0 + n.x1) / 2)), clamp(p.z, Math.min(n.z0 + m, (n.z0 + n.z1) / 2), Math.max(n.z1 - m, (n.z0 + n.z1) / 2))];
  const on = (n) => p.onGround && Math.abs(p.y - n.top) < (n.tol || 0.06) && p.x > n.x0 - 0.32 && p.x < n.x1 + 0.32 && p.z > n.z0 - 0.32 && p.z < n.z1 + 0.32;
  for (let i = 0; i < 20; i++) tick({});
  const baseStep = P.stepUp;   // R140: noder kan ha egen tråkkegrense (`stepUp`): langs et rutenett-bygg tråkker spillet over små trinn (MOVE.stepOverMax), ellers som før
  for (let i = 1; i < R.length && !fail; i++) {
    P.stepUp = R[i].stepUp != null ? R[i].stepUp : baseStep;
    const B = R[i], t0 = t; let jumpT = -99, tries = 0, lastPos = [p.x, p.z], lastT = t, detour = 0, side = 1, stuckN = 0;
    if (B.grip) {                                              // klatreflate: gå inntil, hold GREP, klatre til toppen av neste flate
      const C = R[i + 1]; i++;
      for (let k = 0; k < 600 && p.onGround && p.stam < P.stamina - 0.1 && !fail; k++) tick({});       // hvil til kreftene er fulle før du klatrer (som en spiller ville gjort)
      // gå til den åpne siden av klatreflaten (den som vender bort fra flaten du skal opp på), om nødvendig rundt enden av den
      { const thinX = B.x1 - B.x0 < B.z1 - B.z0, gc = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2], cc = [(C.x0 + C.x1) / 2, (C.z0 + C.z1) / 2];
        const sgn = (thinX ? gc[0] - cc[0] : gc[1] - cc[1]) >= 0 ? 1 : -1, half = (thinX ? B.x1 - B.x0 : B.z1 - B.z0) / 2;
        const side = (q) => ((thinX ? q[0] - gc[0] : q[1] - gc[1]) * sgn);
        const mk = (off, along) => (thinX ? [gc[0] + sgn * off, along] : [along, gc[1] + sgn * off]);
        const walkTo = (w, n = 360) => { for (let k = 0; k < n && !fail && Math.hypot(w[0] - p.x, w[1] - p.z) > 0.25 && p.onGround; k++) { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz); tick({ mx: dx / d * 0.7, mz: dz / d * 0.7 }); } };
        if (B.id !== C.id && p.onGround && Math.abs(p.y - C.top) > 0.06 && side([p.x, p.z]) < half + 0.25) {       // (en kurv du klatrer rett opp på har ingen «riktig» side)
          const lo = thinX ? B.z0 : B.x0, hi = thinX ? B.z1 : B.x1, me = thinX ? p.z : p.x, end = Math.abs(me - lo) < Math.abs(me - hi) ? lo - 0.75 : hi + 0.75;
          walkTo(mk(-(half + 0.7), end)); walkTo(mk(half + 0.7, end)); walkTo(mk(half + 0.7, thinX ? gc[1] : gc[0]));
        } }
      while (!fail && !on(C) && t - t0 < 60 * 40) {
        const [tx, tz] = near(B, 0.2), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1;
        if (p.state === 'hang') tick({ jumpPressed: t % 20 === 0 });
        else if (p.state === 'mantle') tick({});
        else if (p.state === 'climb') { const c = p.climb; tick({ mx: -c.nx, mz: -c.nz }); }
        else if (p.onGround && Math.abs(p.y - C.top) < 0.06) { const [cx, cz] = near(C), ex = cx - p.x, ez = cz - p.z, e = Math.hypot(ex, ez) || 1; tick({ mx: ex / e, mz: ez / e }); }
        else tick({ mx: dx / d, mz: dz / d, grabPressed: t % 30 === 0, grabHeld: true });
      }
      if (!on(C) && !fail) fail = `kom ikke opp klatreflaten ${B.id} til ${C.id} (y=${p.y.toFixed(1)}, ${p.state}, krefter ${p.stam.toFixed(1)})`;
      log.push(`${(t / 60).toFixed(1)}s  klatret ${B.id} → ${C.id} (krefter igjen ${p.stam.toFixed(1)})`);
      continue;
    }
    if (B.ramp) {                                              // R362: skrå bygg (stige, skrå bro): still deg ved foten midt på, og gå rett opp med stikka fram, uten å hoppe
      const dir = Math.sign(B.ramp[1] - B.ramp[0]), A = R[i - 1], foot = clamp(B.ramp[0] - dir * 0.6, A.x0 + 0.3, A.x1 - 0.3), z = clamp(B.z, A.z0 - 0.2, A.z1 + 0.2);
      const go = (gx, gz, n = 600) => { for (let k = 0; k < n && !fail && Math.hypot(gx - p.x, gz - p.z) > 0.2; k++) { const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz), sp = Math.min(1, 0.4 + d * 0.4); tick({ mx: dx / d * sp, mz: dz / d * sp }); } };
      if ((p.x - foot) * dir > 0.5) { const hd = (B.z1 - B.z0) / 2 + 0.6, zs = [B.z - hd, B.z + hd].filter((q) => q > A.z0 + 0.2 && q < A.z1 - 0.2).sort((a, b) => Math.abs(a - p.z) - Math.abs(b - p.z))[0]; if (zs !== undefined) { go(p.x, zs); go(foot, zs); } }   // står han under bygget: rundt siden til foten
      go(foot, z, 900);
      P.stepUp = MOVE.stepOverMax;   // spillets egen tråkkegrense
      for (let k = 0; k < 900 && !fail && !on(B); k++) tick({ mx: dir, mz: clamp(z - p.z, -0.3, 0.3) });
      if (!on(B) && !fail) fail = `kom ikke opp rampen fra ${A.id} (står på y=${p.y.toFixed(1)} ved ${p.x.toFixed(1)}, ${p.z.toFixed(1)}; ${p.state})`;
      log.push(`${(t / 60).toFixed(1)}s  ${A.id} → rampe${fail ? '  FEIL: ' + fail : ''}`); continue;
    }
    // gå først til det stedet på flaten du står på som ligger nærmest neste flate, og gå/hopp over derfra (ikke på skrå utfor kanten)
    const A = R[i - 1], cl = (v, a, b) => (a > b ? (a + b) / 2 : clamp(v, a, b)), m = 0.35;
    const b0 = [clamp((A.x0 + A.x1) / 2, B.x0, B.x1), clamp((A.z0 + A.z1) / 2, B.z0, B.z1)];
    let a1 = [cl(b0[0], A.x0 + m, A.x1 - m), cl(b0[1], A.z0 + m, A.z1 - m)];
    if (B.top > A.top + 0.3 && a1[0] > B.x0 - 0.3 && a1[0] < B.x1 + 0.3 && a1[1] > B.z0 - 0.3 && a1[1] < B.z1 + 0.3) {      // neste flate henger over denne (skuffetrapp): still deg på den delen som stikker frem, ikke under
      const inA = ([x, z]) => x >= A.x0 + m - 1e-6 && x <= A.x1 - m + 1e-6 && z >= A.z0 + m - 1e-6 && z <= A.z1 - m + 1e-6;
      const c = [[B.x0 - 0.45, a1[1]], [B.x1 + 0.45, a1[1]], [a1[0], B.z0 - 0.45], [a1[0], B.z1 + 0.45]].filter(inA).sort((u, v) => Math.hypot(u[0] - a1[0], u[1] - a1[1]) - Math.hypot(v[0] - a1[0], v[1] - a1[1]))[0];
      if (c) a1 = c;
    }
    let staged = A.id === 'gulv' || B.id === 'gulv';
    const last = i === R.length - 1, there = () => on(B) || (last && p.onGround && Math.hypot(p.x - L.goal[0], p.z - L.goal[2]) < 2 && Math.abs(p.y - L.goal[1]) < 2.5);   // ved målet gjelder spillets egen regel
    const legMax = 60 * Math.max(30, 15 + 0.35 * Math.hypot(p.x - (B.x0 + B.x1) / 2, p.z - (B.z0 + B.z1) / 2));   // R67: tid per etappe vokser med avstanden (Bygglab er 230 enheter langt); alle vanlige brett holder seg på 30 s
    while (!fail && !there() && t - t0 < legMax) {
      if (!staged && (Math.hypot(a1[0] - p.x, a1[1] - p.z) < 0.25 || !(p.onGround && Math.abs(p.y - A.top) < 0.06) || Math.max(B.x0 - p.x, p.x - B.x1, B.z0 - p.z, p.z - B.z1) < 0.45)) staged = true;   // fremme ved kanten, falt av, eller står allerede inntil neste flate
      const inB = p.x > B.x0 && p.x < B.x1 && p.z > B.z0 && p.z < B.z1, [tx, tz] = staged ? (inB && p.onGround && Math.abs(p.y - B.top) > 0.06 && (Math.abs(p.y - B.top) < 0.8 || (p.y > B.top && staged && t - t0 > 90)) ? [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2] : near(B)) : a1, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, rise = B.hop && B.top - p.y > 0.015 ? Math.max(0.5, B.top - p.y) : B.top - p.y;   // R26: står du på noe som stikker inn over flata (enden av en planke), gå mot midten av flata
      if (p.state === 'hang') { tick({ jumpPressed: t % 20 === 0 }); continue; }
      const spd = staged ? 1 : Math.min(1, 0.45 + d * 0.4);       // rolig mot kanten, full fart over
      if (p.state === 'mantle') { tick({}); continue; }
      let jump = false;
      if (staged && p.onGround && p.recover <= 0 && t - jumpT > 50) {
        const edge = Math.max(0, Math.max(B.x0 - p.x, p.x - B.x1), Math.max(B.z0 - p.z, p.z - B.z1));     // avstand til nærmeste kant av neste flate
        if (rise > 0.45 && edge < 0.9 + 0.25 * tries) jump = true;                                        // høyere flate: hopp når du er inntil
        const gapAB = Math.hypot(Math.max(0, Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1)), Math.max(0, Math.max(A.z0, B.z0) - Math.min(A.z1, B.z1)));
        const offA = Math.max(A.x0 - p.x, p.x - A.x1, A.z0 - p.z, p.z - A.z1);                            // > -0.3: tærne er ved kanten av flaten du står på
        if (rise <= 0.45 && gapAB > 0.7 && Math.abs(p.y - A.top) < 0.06 && offA > -0.32 && edge > 0.3) jump = true;   // gap til en flate som ikke er høyere: sats fra kanten
        if (p.onGround && p.y < R[i - 1].top - 0.5 && rise > 0.45 && edge >= 0.9 && t - t0 > 60 * 12) fail = `falt ned før ${B.id}`;
      }
      if (!jump && staged && p.onGround && p.recover <= 0 && B.top < p.y - 0.5 && t - lastT >= 49 && t - jumpT > 50 && Math.hypot(p.x - lastPos[0], p.z - lastPos[1]) < 0.25) jump = true;   // R67: kanthjelpen holder deg igjen ved en kant mer enn en halv enhet ned: hopp ned (som en spiller ville gjort)
      if (!jump && B.hop && p.onGround && p.recover <= 0 && t - lastT >= 30 && t - jumpT > 40 && Math.hypot(p.x - lastPos[0], p.z - lastPos[1]) < 0.12) jump = true;   // R140: en skrå stav i et rutenett-bygg er en trapp av små trinn: står du fast mot dem, hopp (HOPP) som en spiller ville gjort
      if (jump) { jumpT = t; tries++; }
      if (t - lastT >= 50) {                                    // står du fast bak noe (en kran, en flaske): gå rundt, annenhver side og litt lenger for hver gang
        const edgeB = Math.max(0, Math.max(B.x0 - p.x, p.x - B.x1), Math.max(B.z0 - p.z, p.z - B.z1));
        if (p.onGround && (rise <= 0.45 || edgeB > 1.3) && Math.hypot(p.x - lastPos[0], p.z - lastPos[1]) < 0.25 && d > 0.3) { stuckN++; side = -side; detour = 25 + 12 * stuckN; }   // ikke når du står inntil en høyere flate: da skal du hoppe, ikke gå til siden
        lastPos = [p.x, p.z]; lastT = t;
      }
      if (detour > 0) { detour--; tick({ mx: (-dz / d * side * 0.9 - dx / d * 0.25) * 0.7, mz: (dx / d * side * 0.9 - dz / d * 0.25) * 0.7 }); continue; }
      tick({ mx: dx / d * spd, mz: dz / d * spd, jumpPressed: jump, jumpHeld: t - jumpT < 40, grabHeld: !p.onGround });
    }
    if (!there() && !fail) fail = `nådde ikke ${B.id} fra ${R[i - 1].id} (står på y=${p.y.toFixed(1)} ved ${p.x.toFixed(1)}, ${p.z.toFixed(1)}; ${p.state})`;
    log.push(`${(t / 60).toFixed(1)}s  ${R[i - 1].id} → ${B.id}${fail ? '  FEIL: ' + fail : ''}`);
  }
  const g = L.goal, won = !fail && Math.hypot(p.x - g[0], p.z - g[2]) < 2 && Math.abs(p.y - g[1]) < 2.5;
  if (!fail && !won) {                                         // gå det siste stykket bort til målet på samme flate
    for (let k = 0; k < 600 && Math.hypot(p.x - g[0], p.z - g[2]) >= 1.5; k++) { const dx = g[0] - p.x, dz = g[2] - p.z, d = Math.hypot(dx, dz) || 1; tick({ mx: dx / d * 0.6, mz: dz / d * 0.6 }); if (fail) break; }
  }
  const ok = !fail && Math.hypot(p.x - g[0], p.z - g[2]) < 2 && Math.abs(p.y - g[1]) < 2.5;
  if (verbose) for (const l of log) console.log('  ' + l);
  return { ok, why: fail || (ok ? '' : `sto ikke ved målet (avstand ${Math.hypot(p.x - g[0], p.z - g[2]).toFixed(1)}, høyde ${p.y.toFixed(1)} mot ${g[1]})`), secs: +(t / 60).toFixed(1), steps: R.length - 1 };
}

// R138: brett med påkrevd bygg (L.required): ruta må gås over det ferdige referansebygget (planken ligger over gapet); uten bygg stopper den ved gapet (se test_buildreq.mjs).
// Brett uten påkrevd bygg går som vanlig. Gir { ok, why, secs, steps, built: true } for påkrevd bygg.
// Referansebygget og ruta over det for et brett med påkrevd bygg (null for andre brett og når valget er av). R140: også rutenett-referanse (fagverk/materialer, site.ref.grid): bygges, prøves med oppdragets laster og tunge vekt, ruta går over det ferdige bygget.
export function builtBase(L) {
  const req = requiredOf(L); if (!req || req.eased) return null;
  const site = (L.build?.sites || []).find((s) => s.id === req.site);
  if (site && site.ref?.grid && !(site.ref.placed || []).length) { const g = gridBuiltRoute(L, site); return { site, route: g.route, solids: g.solids, why: g.why, grid: true }; }
  const route = site && refRoute(L, site);
  if (!route) return { site, route: null, solids: [], why: 'finner ikke referansebygget eller ruta' };
  return { site, route, solids: buildSolids(site, settledPlaced(classicDef(site, site.ref.placed, site.ref.links || [])), { skip: classicSkip(site.ref.placed) }) };   // R157: bare gulv er faste flater
}
export const builtContext = builtBase;   // R140: samme (boten og verktøy-genveier)
export function walkRouteAny(levelPath, opts = {}) {
  const L = opts.level || JSON.parse(fs.readFileSync(levelPath, 'utf8')), req = requiredOf(L), bb = builtBase(L);
  if (!bb) return walkRoute(levelPath, { ...opts, level: L });
  if (!bb.route) return { ok: false, why: `påkrevd bygg ${req.site}: ${bb.why}`, secs: 0, steps: 0 };
  return { ...walkRoute(levelPath, { ...opts, level: L, route: bb.route, extraBoxes: bb.solids }), built: true, ...(bb.grid ? { grid: true } : {}) };
}

// R140: rutenett-referansen (site.ref.grid) legges, prøves med alle oppdragets laster og tunge vekt, og settes inn i verden. Gir { route, solids, why }.
export function gridBuiltRoute(L, site0, spec = null) {
  const stg = stageOf(site0), s = spec || site0.ref?.grid; if (!s || !stg || !site0.ref?.route) return { route: null, solids: [], why: 'stedet har ikke rutenett-referanse og oppdrag' };
  const site = JSON.parse(JSON.stringify(site0)), B = createBuild(site, {}, []); B.gridDeck = false; gridSetMode(B, 'grid');
  const ok = applySpec(B, s).ok; if (!ok) return { route: null, solids: [], why: 'fagverk-referansen kan ikke legges' };
  const def = gridSimDefAuto(B).def, bad = stg.loads.map((l) => BP.runSim(def, { load: l, massK: stg.massK, ...famOpts(site), walk: true }).result).find((r) => r !== 'won');
  if (bad) return { route: null, solids: [], why: `referansen består ikke PRØV (${bad})` };
  const solids = buildSolids(site, settledPlaced(gridSimDef(B), famOpts(site)), { skip: new Set(gridLoadPass(B)) }), gr = gridRefRoute(site, solids), route = gr && refRoute(L, { ...site, ref: { ...site.ref, ...gr } });
  if (!route) return { route: null, solids, why: 'finner ikke ruta over bygget' };
  route.forEach((n, i) => { if (n.id.startsWith('@rutenett')) { n.stepUp = MOVE.stepOverMax; if (n.top > route[i - 1].top + 0.01) n.hop = true; } });   // langs bygget tråkker figuren over små trinn (spillets tråkkegrense), og trinn opp tas med hopp (også første stav)
  return { route, solids, why: '' };
}

// R29: verktøy-genveier. Bevis at (1) første trinn ikke kan nås uten verktøyet, (2) målet nås via genveien med verktøyet (gelfeltet lages av den ekte fysikken),
// og (3) den vanlige ruta uten verktøy også når målet, og er lengre (secs) enn genveien.
export function walkShortcut(levelPath, sc, { level = null, ...opts } = {}) {   // R32: opts (helpers, only, wallJump, trace) går videre til walkRoute
  // R139: påkrevd bygg: genveien og den vanlige ruta går over det ferdige bygget
  const L = level || JSON.parse(fs.readFileSync(levelPath, 'utf8')), out = { id: sc.id, ok: false, why: '' };
  const bb = builtBase(L); if (bb && !bb.route) return { ...out, why: `påkrevd bygg ${bb.site?.id}: ${bb.why}` };
  const gate = gateRoute(L, sc), route = shortcutRoute(L, sc, bb && bb.route); if (!gate || !route) return { ...out, why: 'finner ikke trinnene eller flata genveien ender på' };
  const plain = walkRouteAny(levelPath, { ...opts, level: L }), noTool = walkRoute(levelPath, { ...opts, level: L, route: gate }), tb = toolBoxes(L, sc);
  if (!tb.boxes.length) return { ...out, why: tb.why };
  const withTool = walkRoute(levelPath, { ...opts, level: L, route, extraBoxes: [...tb.boxes, ...(bb ? bb.solids : [])] });
  Object.assign(out, { plain, noTool, withTool, gel: tb.boxes.length });
  if (!plain.ok) out.why = `den vanlige ruta går ikke: ${plain.why}`;
  else if (noTool.ok) out.why = 'første trinn kan nås uten verktøyet (for lavt)';
  else if (!withTool.ok) out.why = `med verktøyet: ${withTool.why}`;
  else if (!(withTool.secs < plain.secs)) out.why = `genveien (${withTool.secs} s) er ikke raskere enn den vanlige ruta (${plain.secs} s)`;
  else out.ok = true;
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) (async () => {   // (async: Bygglab-beviset importerer denne filen, så en top-level await ville låst seg)
  const file = process.argv[2]; if (!file) { console.error('bruk: walk_route.mjs <level.json> [--verbose]'); process.exit(1); }
  const r = walkRouteAny(file, { verbose: process.argv.includes('--verbose') });
  console.log(r.ok ? `RUTA GÅR${r.built ? ' (over det ferdige bygget, påkrevd bygg R138)' : ''}: ${r.steps} steg på ${r.secs} s` : `RUTA GÅR IKKE: ${r.why}`);
  let bad = !r.ok;
  if (r.built) { const w0 = walkRoute(file, {}); console.log(w0.ok ? 'PÅKREVD BYGG FEILER: ruta går også uten bygg' : `PÅKREVD BYGG: uten bygg stopper ruta ved gapet (${w0.why})`); if (w0.ok) bad = true; }
  for (const sc of shortcutsOf(JSON.parse(fs.readFileSync(file, 'utf8')))) {
    const w = walkShortcut(file, sc);
    console.log(w.ok ? `GENVEI ${sc.id}: uten verktøy kommer du ikke opp på første trinn; med ${sc.tool} går ruta på ${w.withTool.secs} s; den vanlige veien tar ${w.plain.secs} s` : `GENVEI ${sc.id} FEILER: ${w.why}`);
    if (!w.ok) bad = true;
  }
  for (const a of JSON.parse(fs.readFileSync(file, 'utf8')).alts || []) {            // R42: harde veier uten klatring
    const w = walkRoute(file, { route: a.route });
    console.log(w.ok ? `HARD VEI ${a.id}: går uten klatring på ${w.secs} s` : `HARD VEI ${a.id} FEILER: ${w.why}`);
    if (!w.ok) bad = true;
  }
  const LV = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (LV.lab) {                                                                     // R67: Bygglab: hvert sted uten bygging og med hver kjente løsning, og hele banen på sokkelen med alle byggene (tools/walk_bygglab.mjs)
    const { walkLab } = await import('./walk_bygglab.mjs'), w = walkLab(LV, { verbose: process.argv.includes('--verbose') });
    console.log(w.ok ? `BYGGLAB: ${w.hard.length} steder kan gås uten bygging, ${w.built.length} løsninger går over bygget, hele banen på sokkelen tar ${w.chain.secs} s` : `BYGGLAB FEILER: ${[...w.hard.filter((q) => !q.ok).map((q) => `sted ${q.k} uten bygging: ${q.why}`), ...w.built.filter((q) => !q.ok).map((q) => `sted ${q.k} «${q.name}»: ${q.why}`), ...(w.chain.ok ? [] : [`hele banen: ${w.chain.why}`])].join('; ')}`);
    if (!w.ok) bad = true;
  }
  process.exit(bad ? 2 : 0);
})();

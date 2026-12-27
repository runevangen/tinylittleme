// node tinylittleme/test_physics.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { P, box, newPlayer, step, freeAt, applyPreset, stepLength, inHazard, initBodies, surfaceBelow, returnBody, resetBodies, drainEvents, toolHint } from './physics.js';
import { LEVEL } from './level.js';
import { initAnts, stepAnts, resetAnts, ANT } from './ants.js';
import { SPIDER, CARRIER } from './foes.js';

applyPreset('klassisk');
const floor = box('floor', -50, 50, -2, 0, -50, 50);
const run = (L, p, frames, inpFn) => {
  for (let i = 0; i < frames; i++) step(p, inpFn(i, p), 1 / 60, L);
};
const idle = { mx: 0, mz: 0, jumpPressed: false, jumpHeld: false, grabPressed: false, grabHeld: false };

// 1. enkelthopp når ca. v²/2g
{
  const L = { boxes: [floor], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let max = 0;
  run(L, p, 90, (i) => { max = Math.max(max, p.y); return { ...idle, jumpPressed: i === 0, jumpHeld: true }; });
  const expect = P.jump ** 2 / (2 * -P.gravity);
  assert.ok(Math.abs(max - expect) < 0.15, `hopphøyde ${max} vs ${expect}`);
  assert.equal(p.state, 'ground');
}

// 2. dobbelthopp gir klart høyere enn enkelthopp
{
  const L = { boxes: [floor], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let max = 0;
  run(L, p, 120, (i) => { max = Math.max(max, p.y); return { ...idle, jumpPressed: i === 0 || i === 22, jumpHeld: true }; });
  assert.ok(max > 4.3, `dobbelthopp ${max}`);
}

// 3. kort trykk gir lavere hopp (variabel hopphøyde)
{
  const L = { boxes: [floor], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let max = 0;
  run(L, p, 90, (i) => { max = Math.max(max, p.y); return { ...idle, jumpPressed: i === 0, jumpHeld: false }; });
  assert.ok(max < 1.6, `kort hopp ${max}`);
}

// 4. kantgrep + opphiving på blokk 4.4 høy (krever dobbelthopp mot kanten)
{
  const L = { boxes: [floor, box('wood', 3, 45, 0, 4.4, -5, 5)], ropes: [] };
  const p = newPlayer(2, 0, 0);
  run(L, p, 10, () => idle);
  let hung = false;
  run(L, p, 160, (i) => {
    if (p.state === 'hang') hung = true;
    return { ...idle, mx: 1, jumpPressed: i === 0 || i === 14 || (p.state === 'hang' && i > 30), jumpHeld: true };
  });
  assert.ok(hung, 'burde hengt i kanten');
  assert.equal(p.state, 'ground');
  assert.ok(Math.abs(p.y - 4.4) < 0.01 && p.x > 3, `oppe på blokka (${p.x}, ${p.y})`);
}

// 5. veggsprang: to vegger, spilleren kommer høyere enn et enkelt dobbelthopp
{
  const L = { boxes: [floor, box('w', -2, -1, 0, 30, -5, 5), box('w', 1, 2, 0, 30, -5, 5)], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let max = 0, cool = 0;
  run(L, p, 420, (i) => {
    max = Math.max(max, p.y); cool--;
    const touching = p.wallT > 0 && !p.onGround && p.wallN;
    const jp = i === 0 || (touching && cool <= 0 && p.vy <= 0);
    if (jp && i > 0) cool = 8;
    // inn mot veggen når den er nær, ellers mot motsatt vegg (blikkretning = utkast)
    const mx = i < 5 ? -1 : touching ? -p.wallN.nx : p.fx;
    return { ...idle, mx, jumpPressed: jp, jumpHeld: true };
  });
  assert.ok(max > 8, `veggsprang høyde ${max}`);
}

// 6. start og mål ligger fritt i brettet, og start står på gulvet
{
  const [sx, sy, sz] = LEVEL.start;
  assert.ok(freeAt(LEVEL, sx, sy, sz), 'start inni boks');
  const [gx, gy, gz] = LEVEL.goal;
  assert.ok(freeAt(LEVEL, gx, gy + 0.01, gz), 'mål inni boks');
}

// 7. tau: å gripe i lufta gir pendel, hopp slipper med fart
{
  const L = { boxes: [floor], ropes: [{ x: 0, y: 12, z: 0, len: 8 }] };
  const p = newPlayer(1, 5, 0);
  p.vx = -4;
  let swung = false;
  run(L, p, 120, (i) => {
    if (p.state === 'swing') swung = true;
    return { ...idle, grabPressed: i === 0, grabHeld: i < 60 };
  });
  assert.ok(swung, 'burde svinge');
  assert.notEqual(p.state, 'swing');
}

// ---- «Spenning»-innstillingen ------------------------------------------
applyPreset('spenning');

// 8. enkelthopp, og et ekstra trykk i lufta gjør ingenting (ingen dobbelthopp)
{
  const L = { boxes: [floor], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let max = 0;
  run(L, p, 150, (i) => { max = Math.max(max, p.y); return { ...idle, jumpPressed: i === 0 || i === 20, jumpHeld: true }; });
  const expect = P.jump ** 2 / (2 * -P.gravity);
  assert.ok(Math.abs(max - expect) < 0.2, `spenning hopp ${max} vs ${expect}`);
}

// 9. kant grips bare når man rekker ut (GRIP) – ellers faller man
{
  const L = { boxes: [floor, box('wood', 3, 45, 0, 4.5, -5, 5)], ropes: [] };
  const trial = (reachAt) => {
    const p = newPlayer(2, 0, 0);
    run(L, p, 10, () => idle);
    let hung = false;
    run(L, p, 120, (i) => {
      if (p.state === 'hang') hung = true;
      return { ...idle, mx: 1, jumpPressed: i === 0, jumpHeld: true, grabPressed: i === reachAt, grabHeld: false };
    });
    return hung;
  };
  assert.equal(trial(-1), false, 'uten utrekning skal man ikke gripe kanten');
  assert.equal(trial(15), true, 'med utrekning i riktig øyeblikk skal man gripe kanten');
  assert.equal(trial(0), false, 'for tidlig utrekning (vinduet er over før kanten) skal bomme');
}

// 10. utrekning har pause: to trykk rett etter hverandre gir bare ett vindu
{
  const p = newPlayer(0, 5, 0);
  step(p, { ...idle, grabPressed: true }, 1 / 60, { boxes: [floor], ropes: [] });
  const first = p.reach;
  for (let i = 0; i < 40; i++) step(p, idle, 1 / 60, { boxes: [floor], ropes: [] });
  step(p, { ...idle, grabPressed: true }, 1 / 60, { boxes: [floor], ropes: [] });
  assert.ok(first > 0 && p.reach === 0, 'andre utrekning under pausen skal ignoreres');
}

// 11. glatt underlag: du bruker lengre tid på å stoppe enn på vanlig gulv
{
  const stopDist = (slick) => {
    const L = { boxes: [{ ...floor, slick }], ropes: [] };
    const p = newPlayer(0, 0, 0);
    run(L, p, 10, () => idle);
    run(L, p, 40, () => ({ ...idle, mx: 1 }));
    const x0 = p.x;
    run(L, p, 90, () => idle);
    return p.x - x0;
  };
  assert.ok(stopDist(true) > stopDist(false) * 3, 'glatt gulv skal gi lang bremselengde');
}

// 12. fare-volum oppdages
{
  const L = { boxes: [floor], ropes: [], hazards: [box('pit', 5, 10, 0, 6, -5, 5)] };
  assert.equal(inHazard(L, { x: 0, y: 0, z: 0 }), null);
  assert.ok(inHazard(L, { x: 7, y: 0, z: 0 }), 'burde treffe faren');
}

// ---- Bevegelige ting -----------------------------------------------------
const mv = (id, weight, x0, x1, y0, y1, z0, z1, extra = {}) => ({ id, material: 'plastic', weight, min: [x0, y0, z0], max: [x1, y1, z1], ...extra });
const world = (movables, boxes = [], hazards = []) => { const L = { boxes: [floor, ...boxes], ropes: [], movables, hazards }; initBodies(L); return L; };
const body = (L, id) => L.bodies.find((b) => b.id === id);

// 13. dytting: lett flytter seg mest, tung minst
{
  const dist = (w) => {
    const L = world([mv('k', w, 3, 5, 0, 2, -1, 1)]);
    const p = newPlayer(0, 0, 0);
    run(L, p, 10, () => idle);
    const x0 = body(L, 'k').min[0];
    run(L, p, 90, () => ({ ...idle, mx: 1 }));
    return body(L, 'k').min[0] - x0;
  };
  const l = dist('light'), m = dist('medium'), h = dist('heavy');
  assert.ok(l > m * 1.4 && m > h * 1.4 && h > 0.3, `dytting lett ${l.toFixed(2)} medium ${m.toFixed(2)} tung ${h.toFixed(2)}`);
}

// 14. tyngdekraft og stabling
{
  const L = world([mv('a', 'medium', 0, 2, 5, 7, 0, 2), mv('b', 'medium', 0, 2, 9, 11, 0, 2)]);
  const p = newPlayer(20, 0, 20);
  run(L, p, 120, () => idle);
  assert.ok(Math.abs(body(L, 'a').min[1]) < 1e-6 && Math.abs(body(L, 'b').min[1] - 2) < 1e-6, 'a på gulvet, b oppå a');
}

// 15. skjøre ting knuses ved fall, robuste ikke; lavt fall er trygt
{
  const L = world([mv('glass', 'light', 0, 1, 12, 13, 0, 1, { breakable: true }), mv('plast', 'light', 5, 6, 12, 13, 0, 1), mv('lavt', 'light', 9, 10, 2.5, 3.5, 0, 1, { breakable: true })]);
  const p = newPlayer(20, 0, 20);
  run(L, p, 120, () => idle);
  assert.equal(body(L, 'glass').alive, false, 'glass skal knuses');
  assert.equal(body(L, 'plast').alive, true, 'plast skal tåle fallet');
  assert.equal(body(L, 'lavt').alive, true, 'lavt fall skal ikke knuse');
  assert.ok(drainEvents(L).some((e) => e.type === 'broke' && e.id === 'glass'));
  resetBodies(L, p);
  assert.equal(body(L, 'glass').alive, true, 'nullstilling gjenoppretter');
}

// 16. ting som faller på deg: knust
{
  const L = world([mv('tung', 'heavy', -1, 1, 8, 10, -1, 1)]);
  const p = newPlayer(0, 0, 0);
  run(L, p, 90, () => idle);
  assert.equal(p.crushed, 'tung', 'skal registrere klemt');
}

// 17. bæring: lett kan bæres og slippes, tung kan ikke
{
  const L = world([mv('lett', 'light', 1, 2.5, 0, 1.5, -0.7, 0.7), mv('tung', 'heavy', 6, 8, 0, 2, -1, 1)]);
  const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0;
  run(L, p, 10, () => idle);
  step(p, { ...idle, carryPressed: true }, 1 / 60, L);
  assert.equal(p.carry?.id, 'lett', 'skal ta tak i den lette');
  const x0 = body(L, 'lett').min[0];
  run(L, p, 40, () => ({ ...idle, mx: 1 }));
  assert.ok(body(L, 'lett').min[0] > x0 + 1.5, 'bæres med');
  step(p, { ...idle, carryPressed: true }, 1 / 60, L);
  assert.equal(p.carry, null, 'slippes');
  run(L, p, 60, () => idle);
  assert.ok(Math.abs(body(L, 'lett').min[1]) < 1e-6, 'lander på gulvet');
  const L2 = world([mv('tung', 'heavy', 6, 8, 0, 2, -1, 1)]);
  const p2 = newPlayer(4.5, 0, 0); p2.fx = 1; p2.fz = 0;
  step(p2, { ...idle, carryPressed: true }, 1 / 60, L2);
  assert.equal(p2.carry, null, 'tung kan ikke bæres');
}

// 18. ting som havner i en fare forsvinner
{
  const L = world([mv('k', 'light', 5, 6, 3, 4, 0, 1)], [], [box('pit', 4, 8, 0, 2, -2, 2)]);
  const p = newPlayer(20, 0, 20);
  run(L, p, 120, () => idle);
  assert.equal(body(L, 'k').alive, false);
  assert.ok(drainEvents(L).some((e) => e.type === 'lost'));
}

// 19. spiller kan stå på en dyttet kasse og komme opp på noe høyere
{
  const L = world([mv('kasse', 'medium', 4, 8, 0, 3, -2, 2)], [box('wood', 12, 20, 0, 7, -5, 5)]);
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  run(L, p, 150, () => ({ ...idle, mx: 1 }));                   // dytt kassa inntil hylla
  assert.ok(body(L, 'kasse').max[0] > 10.5, `kassa dyttet fram (${body(L, 'kasse').max[0].toFixed(2)})`);
  // hopp opp på kassa
  p.x = body(L, 'kasse').min[0] - 1.2; p.y = 0; p.vx = p.vy = 0;
  run(L, p, 15, () => idle);
  run(L, p, 60, (i) => ({ ...idle, mx: 1, jumpPressed: i === 0, jumpHeld: true }));
  assert.ok(p.y >= 2.9, `på kassa (y=${p.y.toFixed(2)})`);
}

// 20. stabel: dytter du den nedre ut, glir den øvre av og faller; står du i veien blir du klemt
{
  const L = world([mv('ned', 'medium', 0, 4, 0, 3, -2, 2), mv('opp', 'light', 0.5, 3.5, 3, 5, -1.5, 1.5)]);
  const p = newPlayer(-3, 0, 0);
  run(L, p, 20, () => idle);
  assert.ok(Math.abs(body(L, 'opp').min[1] - 3) < 1e-6, 'oppe på den nedre mens den står');
  let crushed = null;
  run(L, p, 400, () => { if (p.crushed) crushed = p.crushed; return { ...idle, mx: body(L, 'opp').min[1] < 2.99 ? 0 : 1 }; });   // blir stående når den begynner å falle
  assert.ok(Math.abs(body(L, 'opp').min[1]) < 1e-6, 'øvre har falt ned');
  assert.equal(crushed, 'opp', 'du ble stående under og klemt');
}

// ---- «Prince»: gange med skritt ------------------------------------------
applyPreset('prince');
const emptyL = () => ({ boxes: [floor], ropes: [] });
const stand = (x = 0, z = 0) => { const p = newPlayer(x, 0, z); return p; };      // blikk mot +z
const fwd = { ...idle, mz: 1 };

// 21. fart bygges opp, forsiktig gange, og full fart nås
{
  const L = emptyL(), p = stand();
  run(L, p, 10, () => idle);
  run(L, p, 6, () => fwd);                                              // 0,1 s
  assert.ok(p.vz > 0.3 && p.vz < P.speed * 0.5, `fart etter 0,1 s: ${p.vz.toFixed(2)}`);
  run(L, p, 120, () => fwd);
  assert.ok(Math.abs(p.vz - P.speed) < 0.01, `full fart (${p.vz.toFixed(2)})`);
  const q = stand(10, 0);
  run(L, q, 120, () => ({ ...fwd, walk: true }));
  assert.ok(Math.abs(q.vz - P.speed * P.walkFactor) < 0.01, `gå forsiktig: ${q.vz.toFixed(2)}`);
}

// 22. snu på stedet: du går ikke før kroppen peker riktig vei
{
  const L = emptyL(), p = stand();                                      // blikk +z
  run(L, p, 10, () => idle);
  run(L, p, 6, () => ({ ...idle, mz: -1 }));                            // 0,1 s mot motsatt vei
  assert.ok(Math.abs(p.z) < 0.02 && p.fz > -0.9, `snur først (z=${p.z.toFixed(3)}, blikk ${p.fz.toFixed(2)})`);
  run(L, p, 60, () => ({ ...idle, mz: -1 }));
  assert.ok(p.fz < -0.95, 'kroppen har snudd');
  run(L, p, 120, () => ({ ...idle, mz: -1 }));
  assert.ok(p.vz < -1, 'går nå i den nye retningen');
}

// 23. retningsskifte i fart tar tid: bremser og svinger, mye tregere enn «klassisk»
{
  const timeToReverse = (preset) => {
    applyPreset(preset);
    const L = emptyL(), p = stand();
    run(L, p, 10, () => idle);
    run(L, p, 150, () => fwd);
    let t = 0;
    for (; t < 600 && p.vz > -0.5; t++) step(p, { ...idle, mz: -1 }, 1 / 60, L);   // til du går motsatt vei
    return t;
  };
  const classic = timeToReverse('klassisk'), prince = timeToReverse('prince');
  assert.ok(prince > classic * 3 && prince > 30, `prince ${prince} vs klassisk ${classic} bilder`);
  applyPreset('prince');
}

// 24. ingen sideveis gliding: farten er alltid langs blikkretningen mens du går
{
  const L = emptyL(), p = stand();
  run(L, p, 10, () => idle);
  run(L, p, 120, () => fwd);
  let maxSlip = 0;
  run(L, p, 120, () => { maxSlip = Math.max(maxSlip, Math.abs(p.vx * p.fz - p.vz * p.fx)); return { ...idle, mx: 1 }; });   // 90° sving
  assert.ok(maxSlip < 1e-6, `sideveis fart ${maxSlip}`);
  assert.ok(p.fx > 0.9, 'svingte');
}

// 25. ett trykk = ett skritt: et kort trykk gir en liten, avsluttet bevegelse som stopper på skrittgrensen
{
  const L = emptyL();
  const tap = (frames) => {
    const p = stand();
    run(L, p, 10, () => idle);
    run(L, p, frames, () => fwd);
    run(L, p, 150, () => idle);
    return p;
  };
  const p1 = tap(3), p2 = tap(30);
  assert.ok(p1.z > 0.1 && p1.z < 0.9, `et kort trykk gir ett skritt (z=${p1.z.toFixed(2)})`);
  assert.ok(p2.z > p1.z + 0.3, `et lengre trykk går lengre (z=${p2.z.toFixed(2)})`);
  for (const p of [p1, p2]) {
    const r = p.gait % Math.PI;
    assert.ok(Math.hypot(p.vx, p.vz) < 0.01 && (r < 0.06 || r > Math.PI - 0.06), `stopper på skrittgrensen (fase ${p.gait.toFixed(2)})`);
  }
}

// 26. skrittlengde vokser med farten
{
  assert.ok(stepLength(3.6) > stepLength(1.5) && stepLength(1.5) > stepLength(0.2) - 1e-9 && stepLength(0.2) >= P.stepMin);
}

// 27. løpehopp går lengre enn stående hopp
{
  const jumpDist = (run0) => {
    const L = emptyL(), p = stand();
    run(L, p, 10, () => idle);
    run(L, p, run0, () => fwd);
    const z0 = p.z;
    step(p, { ...fwd, jumpPressed: true, jumpHeld: true }, 1 / 60, L);
    run(L, p, 150, (i) => ({ ...(run0 ? fwd : idle), jumpHeld: i < 60 }));
    return p.z - z0;
  };
  const standing = jumpDist(0), running = jumpDist(150);
  assert.ok(running > standing + 3 && running > 5, `løpehopp ${running.toFixed(2)} vs stående ${standing.toFixed(2)}`);
}

// 28. hopp har forberedelse: ingen fart opp rett etter trykket, men hopper like etter
{
  const L = emptyL(), p = stand();
  run(L, p, 10, () => idle);
  step(p, { ...idle, jumpPressed: true, jumpHeld: true }, 1 / 60, L);
  run(L, p, 2, () => ({ ...idle, jumpHeld: true }));
  assert.ok(p.windup > 0 && p.y === 0, 'i hurk, ikke løftet ennå');
  let max = 0;
  run(L, p, 90, () => { max = Math.max(max, p.y); return { ...idle, jumpHeld: true }; });
  assert.ok(max > 3, `hoppet tar av etter forberedelsen (${max.toFixed(2)})`);
}

// 29. landing etter høyt fall tar tid (hurk), men lavt fall gjør ingenting
{
  const fall = (y0) => {
    const L = emptyL(), p = newPlayer(0, y0, 0);
    let recover = 0;
    for (let i = 0; i < 200; i++) { step(p, idle, 1 / 60, L); recover = Math.max(recover, p.recover); if (p.onGround) break; }
    return recover;
  };
  assert.ok(fall(12) > 0.1, 'høyt fall gir hurk');
  assert.equal(fall(2), 0, 'lavt fall gir ingen hurk');
  const L = emptyL(), p = newPlayer(0, 12, 0);
  for (let i = 0; i < 200 && !p.onGround; i++) step(p, idle, 1 / 60, L);
  run(L, p, 14, () => fwd);
  assert.ok(p.vz <= P.speed * P.landSlow + 0.01, `i hurk går du tregt (${p.vz.toFixed(2)})`);
}

// 30. å hive seg opp på en kant tar tid og er en jevn bevegelse
{
  const L = { boxes: [floor, box('wood', 3, 45, 0, 4.5, -5, 5)], ropes: [] };
  const p = newPlayer(0.3, 0, 0); p.fx = 1; p.fz = 0;
  run(L, p, 10, () => idle);
  let hungAt = -1, mantleFrames = 0, lastY = -1, monotone = true;
  run(L, p, 420, (i) => {
    if (p.state === 'hang' && hungAt < 0) hungAt = i;
    if (p.state === 'mantle') { mantleFrames++; if (p.y < lastY - 1e-9) monotone = false; lastY = p.y; }
    return { ...idle, mx: 1, jumpPressed: i === 30 || (p.state === 'hang' && i > hungAt + 8), jumpHeld: true, grabPressed: i === 50 };
  });
  assert.ok(hungAt > 0, 'grep kanten');
  assert.ok(mantleFrames > 40 && mantleFrames < 60, `oppstigning ca. ${P.mantleTime} s (${mantleFrames} bilder)`);
  assert.ok(monotone, 'jevn stigning');
  assert.ok(Math.abs(p.y - 4.5) < 0.01 && p.state === 'ground', `oppe (y=${p.y.toFixed(2)}, ${p.state})`);
}

// 31. landing registreres med styrke og tid (brukes til å animere demping)
{
  const L = emptyL(), p = newPlayer(0, 8, 0);
  for (let i = 0; i < 200 && !p.onGround; i++) step(p, idle, 1 / 60, L);
  const expect = Math.sqrt(2 * -P.gravity * 8);
  assert.ok(Math.abs(p.landImpact - expect) < 1.5 && p.landT < 0.05, `landing ${p.landImpact.toFixed(1)} vs ${expect.toFixed(1)}`);
  run(L, p, 30, () => idle);
  assert.ok(p.landT > 0.45, 'tid siden landing teller opp');
  assert.ok(p.airT === 0, 'tid i lufta nullstilles på bakken');
}

// 32. dytting registreres (animasjon: lener seg inn)
{
  const L = world([mv('k', 'medium', 1.5, 3.5, 0, 2, -1, 1)]);
  const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0;
  run(L, p, 10, () => idle);
  assert.ok(p.pushT === 0, 'ikke dyttet ennå');
  run(L, p, 40, () => ({ ...idle, mx: 1 }));
  assert.ok(p.pushT > 0, 'dytter');
}

// 33. en tommel som hviler på stikken gir ingen mikroskritt; en tydelig retning starter gange, og svak retning holder den gående
{
  const L = emptyL();
  const p = stand();
  run(L, p, 10, () => idle);
  run(L, p, 120, () => ({ ...idle, mz: 0.2 }));
  assert.ok(Math.abs(p.z) < 0.01, `lett berøring flytter ikke (z=${p.z.toFixed(3)})`);
  run(L, p, 40, () => ({ ...idle, mz: 0.6 }));
  assert.ok(p.z > 0.1, 'tydelig retning starter gange');
  const z1 = p.z;
  run(L, p, 40, () => ({ ...idle, mz: 0.2 }));
  assert.ok(p.z > z1 + 0.1, 'holder seg i gang når input faller til svak verdi (hysterese)');
}

// 20. ujevne bildetider (telefon): å stå stille skal aldri flimre mellom «står» og «luft»
{
  const L = { boxes: [floor], ropes: [] };
  const p = newPlayer(0, 0, 0);
  run(L, p, 10, () => idle);
  let seed = 12345, air = 0;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const dts = [(r) => (1 / 120) * (0.95 + 0.1 * r), (r) => (1 / 60) * (0.9 + 0.2 * r), (r) => 0.001 + 0.049 * r, (r) => 1e-5 * r + 1e-6];
  for (const f of dts) for (let i = 0; i < 3000; i++) { step(p, idle, f(rnd()), L); if (!p.onGround) air++; }
  assert.equal(air, 0, `stod i lufta i ${air} bilder med ujevne bildetider`);
  assert.equal(p.y, 0);
}

// 21. sett på: bære en ting og sette den på en hylle/bord foran deg, oppå en annen ting, men ikke på en flate som er for liten
{
  const table = box('table', 1.6, 4, 0, 1.2, -1.5, 1.5);
  const L = world([mv('lett', 'light', 0.5, 1.5, 0, 1, -0.5, 0.5)], [table]);
  const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0;
  run(L, p, 10, () => idle);
  step(p, { ...idle, carryPressed: true }, 1 / 60, L);
  assert.equal(p.carry?.id, 'lett');
  step(p, { ...idle, carryPressed: true }, 1 / 60, L);
  assert.equal(p.carry, null);
  const b = body(L, 'lett');
  assert.ok(Math.abs(b.min[1] - 1.2) < 1e-6, `skal stå på bordet (y=${b.min[1]})`);
  assert.ok(b.min[0] >= 1.6 - 1e-6 && b.max[0] <= 4 + 1e-6, 'innenfor bordplaten');
  run(L, p, 60, () => idle);
  assert.ok(Math.abs(b.min[1] - 1.2) < 1e-6, 'blir stående');

  // oppå en annen ting
  const L2 = world([mv('lett', 'light', 0.4, 1.0, 0, 1, -0.3, 0.3), mv('kasse', 'medium', 1.3, 2.7, 0, 1.2, -0.7, 0.7)]);
  const p2 = newPlayer(0, 0, 0); p2.fx = 1; p2.fz = 0;
  run(L2, p2, 10, () => idle);
  step(p2, { ...idle, carryPressed: true }, 1 / 60, L2); step(p2, { ...idle, carryPressed: true }, 1 / 60, L2);
  assert.ok(Math.abs(body(L2, 'lett').min[1] - 1.2) < 1e-6, 'stables oppå kassen');

  // for liten flate: faller til gulvet i stedet
  const pole = box('pole', 1.6, 1.7, 0, 1.2, -0.1, 0.1);
  const L3 = world([mv('lett', 'light', 0.5, 1.5, 0, 1, -0.5, 0.5)], [pole]);
  const p3 = newPlayer(0, 0, 0); p3.fx = 1; p3.fz = 0;
  run(L3, p3, 10, () => idle);
  step(p3, { ...idle, carryPressed: true }, 1 / 60, L3); step(p3, { ...idle, carryPressed: true }, 1 / 60, L3);
  run(L3, p3, 60, () => idle);
  assert.ok(Math.abs(body(L3, 'lett').min[1]) < 1e-6, 'for smal støtte: på gulvet');
}

// 22. kast: kort trykk slipper, hold + slipp kaster; lengre hold gir lengre kast
{
  const held = (h, pressed = false) => ({ ...idle, carryHeld: h, carryPressed: pressed });
  const throwWith = (frames) => {
    const L = world([mv('lett', 'light', 0.5, 1.2, 0, 0.7, -0.3, 0.3)]);
    const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0;
    run(L, p, 10, () => held(false));
    step(p, held(true, true), 1 / 60, L);                       // ta
    run(L, p, 6, () => held(true)); run(L, p, 2, () => held(false));
    assert.equal(p.carry?.id, 'lett', 'tatt');
    step(p, held(true, true), 1 / 60, L);                       // trykk igjen: begynner å lade
    run(L, p, frames, () => held(true));
    step(p, held(false), 1 / 60, L);                            // slipp
    run(L, p, 120, () => held(false));
    return { L, p, b: body(L, 'lett') };
  };
  const tap = throwWith(3);
  assert.equal(tap.p.carry, null);
  assert.ok(tap.b.min[0] < 1.6, `kort trykk = slipp foran deg (x=${tap.b.min[0]})`);
  const weak = throwWith(26), strong = throwWith(60);
  assert.ok(weak.b.min[0] > tap.b.min[0] + 1, 'hold = kast');
  assert.ok(strong.b.min[0] > weak.b.min[0] + 1.5, `sterkere kast går lenger (${weak.b.min[0].toFixed(1)} vs ${strong.b.min[0].toFixed(1)})`);
  assert.ok(Math.abs(strong.b.min[1]) < 1e-6 && strong.b.vx === 0, 'stopper og blir liggende');
}

// 23. harde landinger (Prince): moderat fall = ok, høyt fall = bedøvet, veldig høyt = tilbake; myk flate demper
{
  applyPreset('prince');
  const fall = (h, boxes = []) => {
    const L = { boxes: [floor, ...boxes], ropes: [] };
    const p = newPlayer(0, h, 0);
    run(L, p, 200, () => idle);
    return p;
  };
  const low = fall(3), mid = fall(10), high = fall(25);
  assert.equal(low.hardLands, 0, 'lite fall: ingen straff');
  assert.equal(mid.hardLands, 1, 'middels fall: bedøvet');
  assert.ok(!mid.knockout && !low.knockout);
  assert.ok(high.knockout, 'høyt fall: tilbake til lagringspunktet');
  const soft = box('soft', -3, 3, 0, 2, -3, 3, { soft: true });
  const pad = fall(25 + 2, [soft]);
  assert.ok(!pad.knockout && pad.hardLands === 0, `myk flate fra 27: ${pad.knockout} ${pad.hardLands}`);
  applyPreset('klassisk');
  const kl = fall(25);
  assert.ok(!kl.knockout && kl.hardLands === 0, 'klassisk har ikke harde landinger');
}

// 24. stavhopp: med stav og fart kommer du opp på en hylle som er for høy for vanlig hopp
{
  applyPreset('prince');
  const hylle = box('hylle', 0, 12, 0, 5.6, -3, 3);
  const attempt = (withPole, lead) => {
    const L = world(withPole ? [{ id: 'stav', kind: 'qtip', pole: 1.5, material: 'plastic', weight: 'light', min: [-9.4, 0, -0.07], max: [-7.9, 0.14, 0.07] }] : [], [hylle]);
    const p = newPlayer(-9, 0, 0); p.fx = 1; p.fz = 0;
    run(L, p, 10, () => idle);
    if (withPole) { step(p, { ...idle, carryPressed: true, carryHeld: true }, 1 / 60, L); run(L, p, 6, () => ({ ...idle, carryHeld: true })); run(L, p, 4, () => ({ ...idle, carryHeld: false })); assert.equal(p.carry?.id, 'stav'); }
    let jumped = false, ij = 0;
    for (let i = 0; i < 500; i++) {
      const j = !jumped && p.x > -lead;
      if (j) { jumped = true; ij = i; }
      step(p, { ...idle, mx: 1, carryHeld: false, jumpPressed: j, jumpHeld: jumped && i - ij < 60 }, 1 / 60, L);
      if (p.onGround && p.y > 5.5 && p.x > 0 && p.x < 12) p.top = true;      // stod på hyllen
    }
    return p;
  };
  let ok = 0; for (const lead of [2.0, 3.0, 3.8]) { const p = attempt(true, lead); if (p.top) ok++; }
  assert.ok(ok >= 2, `med stav og fart kommer du opp på 5,6 (${ok}/3)`);
  assert.equal(ok, 3, 'alle tre anløp');
  const no = attempt(false, 3.4);
  assert.ok(!no.top, 'uten stav kommer du ikke opp');
  applyPreset('klassisk');
}

// 24b. R397: sømmen mellom to badekåper (nivå 1): hele veggen fører til en ledig kant, også der tingen ved siden av sperrer rett over figuren
{
  applyPreset('mario'); const src = JSON.parse((await import('node:fs')).readFileSync(new URL('./levels/bad.level.json', import.meta.url), 'utf8'));
  for (const [id, zs] of [['badekape_bla', [4.2, 5.2, 6.1]], ['badekape_lilla', [6.7, 6.9, 7.6, 8.3, 9.2, 9.6]]]) for (const z of zs) {
    const L = { ...src, boxes: src.boxes.map((b) => ({ ...b, min: [...b.min], max: [...b.max] })), events: [], ropes: [] }, b = L.boxes.find((q) => q.id === id), p = newPlayer(b.min[0] - P.w / 2, b.max[1] - 3, z);
    p.state = 'climb'; p.climb = { box: b, nx: -1, nz: 0 }; let i = 0; for (; i < 420 && p.state === 'climb'; i++) step(p, { ...idle, mx: 1 }, 1 / 60, L);
    assert.ok(['hang', 'mantle'].includes(p.state), `${id} z ${z}: når kanten (${p.state} y ${p.y.toFixed(1)})`);
  }
  applyPreset('klassisk');
}

// 25. klatring på grep-flater: fest med REKK UT, klatre opp og over kanten, sidelengs, ned igjen, stamina, hopp løs
{
  applyPreset('prince');
  const tower = box('grip', 0, 1, 0, 9, -3, 3, { grip: true });
  const wall = box('wall', 5, 6, 0, 10, -3, 3);
  const mk = () => { const L = { boxes: [floor, tower, wall], ropes: [] }; const p = newPlayer(-0.3, 0, 0); p.fx = 1; p.fz = 0; return { L, p }; };
  const go = (L, p, n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof inp === 'function' ? inp(i) : inp) }, 1 / 60, L); };
  // fest
  let { L, p } = mk(); go(L, p, 10, {});
  go(L, p, 2, (i) => ({ mx: 1, grabPressed: i === 0 }));
  assert.equal(p.state, 'climb', 'REKK UT mot en grep-flate fester deg');
  // opp
  go(L, p, 60, { mx: 1 });
  assert.ok(p.y > 1.5, `klatrer opp (y=${p.y})`);
  assert.ok(p.stam < P.stamina - 0.5, 'stamina går ned');
  // sidelengs
  const z0 = p.z; go(L, p, 30, { mz: 1 });
  assert.ok(Math.abs(p.z - z0) > 0.3 && p.state === 'climb', 'beveger seg langs flaten');
  // ned til bakken og slipp
  go(L, p, 200, { mx: -1 });
  assert.equal(p.state, 'ground', `kommer ned til bakken (${p.state})`);
  p.stam = 1; go(L, p, 300, {}); assert.ok(p.stam > P.stamina - 1e-6, 'stamina henter seg inn på bakken');
  // helt opp og over kanten
  ({ L, p } = mk()); go(L, p, 10, {}); go(L, p, 2, (i) => ({ mx: 1, grabPressed: i === 0 }));
  go(L, p, 60 * 10, { mx: 1 });
  assert.ok(['hang', 'mantle', 'ground'].includes(p.state) && p.y > 7, `kommer til toppen (${p.state}, y=${p.y.toFixed(1)})`);
  if (p.state === 'hang') { go(L, p, 120, (i) => ({ mx: i < 3 ? 1 : 0, jumpPressed: i === 0 })); }
  assert.equal(p.state, 'ground'); assert.ok(Math.abs(p.y - 9) < 0.05, `står oppå (y=${p.y})`);
  // stamina tom: du glir av
  ({ L, p } = mk()); go(L, p, 10, {}); go(L, p, 2, (i) => ({ mx: 1, grabPressed: i === 0 }));
  p.stam = 0.2; go(L, p, 40, { mx: 1 });
  assert.notEqual(p.state, 'climb', 'tom stamina: slipper');
  // hopp løs
  ({ L, p } = mk()); go(L, p, 10, {}); go(L, p, 2, (i) => ({ mx: 1, grabPressed: i === 0 })); go(L, p, 40, { mx: 1 });
  go(L, p, 2, (i) => ({ jumpPressed: i === 0 }));
  assert.equal(p.state, 'air'); assert.ok(p.vx < -1, 'sparker bort fra flaten');
  // vanlig vegg: ingen feste
  ({ L, p } = mk()); p.x = 4.7; p.fx = 1; go(L, p, 10, {}); go(L, p, 4, (i) => ({ mx: 1, grabPressed: i === 0 }));
  assert.notEqual(p.state, 'climb', 'vanlig vegg er ikke klatrbar');
  applyPreset('klassisk');
}

// 26. prøverom «klatring»: håndklerute fra papirhaugen til toppen av tårnet (klatre, hvile, hoppe og gripe)
{
  applyPreset('prince');
  const LV = JSON.parse(fs.readFileSync(new URL('./levels/klatring.level.json', import.meta.url), 'utf8'));
  const L = { boxes: LV.boxes, ropes: [], movables: [], hazards: [] };
  const p = newPlayer(-1.6, 2.01, -4); p.fx = 1; p.fz = 0;
  for (let i = 0; i < 30; i++) step(p, idle, 1 / 60, L);
  let phase = 0, done = false;
  for (let i = 0; i < 60 * 40 && !done; i++) {
    let inp = {}; const gnd = p.state === 'ground';
    if (phase === 0) { inp = { mx: 1, grabPressed: i % 20 === 0 }; if (p.state === 'hang' || (gnd && p.y > 8.5)) phase = 1; }
    if (phase === 1) { inp = { mx: 1, jumpPressed: p.state === 'hang' && i % 30 === 0 }; if (gnd && p.y > 8.5) phase = 2; }
    if (phase === 2) { inp = { mz: 1 }; if (p.z > 2.5) phase = 25; }
    if (phase === 25) { inp = { mx: -1 }; if (p.x < -1.15) phase = 3; }
    if (phase === 3) { if (p.stam > 9.9) phase = 4; }
    if (phase === 4) { inp = { mx: 1, jumpPressed: gnd && i % 40 === 0, jumpHeld: true, grabPressed: !gnd && i % 40 === 12 }; if (p.state === 'climb') phase = 5; }
    if (phase === 5) { inp = { mx: 1, jumpPressed: p.state === 'hang' && i % 30 === 0 }; if (gnd && p.y > 17) done = true; }
    step(p, { ...idle, ...inp }, 1 / 60, L);
  }
  assert.ok(done, `håndklerute til toppen (fase ${phase}, ${p.state}, y=${p.y.toFixed(1)})`);
  applyPreset('klassisk');
}

// 27. hårgelé: smør et grep-felt på veggen, slipp flasken, klatre opp (vått gel koster mer stamina og sklir), gelen tørker
{
  applyPreset('prince');
  const hylle = box('hylle', 0, 12, 0, 5.6, -4, 4), skap = box('skap', 12, 16, 0, 12, -4, 4);
  const flaske = { id: 'gele', kind: 'gel_bottle', tool: 'gel', material: 'plastic', weight: 'light', min: [10.4, 5.6, -0.2], max: [11.0, 7.0, 0.2] };
  const L = world([flaske], [hylle, skap]);
  const p = newPlayer(9.5, 5.6, 0); p.fx = 1; p.fz = 0;
  const tap = (n = 3) => { step(p, { ...idle, carryHeld: true, carryPressed: true }, 1 / 60, L); for (let i = 0; i < n; i++) step(p, { ...idle, carryHeld: true }, 1 / 60, L); step(p, { ...idle, carryHeld: false }, 1 / 60, L); };
  run(L, p, 20, () => idle);
  tap(); assert.equal(p.carry?.id, 'gele', 'tok flasken');
  run(L, p, 100, () => ({ ...idle, mx: 1 }));                                  // gå inntil veggen
  tap(); assert.equal(L.made.length, 1, 'smurte et felt');
  const g = L.made[0];
  assert.ok(g.grip && g.wet && g.max[1] - g.min[1] > 5, `felt ${g.min[1].toFixed(1)}–${g.max[1].toFixed(1)}`);
  tap(); assert.equal(p.carry, null, 'neste trykk ved samme vegg slipper flasken');
  run(L, p, 30, () => idle);
  // klatre opp
  step(p, { ...idle, mx: 1, grabPressed: true }, 1 / 60, L); run(L, p, 20, () => ({ ...idle, mx: 1 }));
  assert.equal(p.state, 'climb', `festet i gelen (${p.state})`);
  let top = false; for (let i = 0; i < 60 * 8 && !top; i++) { step(p, { ...idle, mx: 1, jumpPressed: p.state === 'hang' && i % 30 === 0 }, 1 / 60, L); if (p.state === 'ground' && p.y > 11.9) top = true; }
  assert.ok(top, `kom opp på skapet (${p.state}, y=${p.y.toFixed(1)}, stam ${p.stam.toFixed(1)})`);
  // tørker
  run(L, p, 60 * 21, () => idle);
  assert.ok(!g.wet && g.gripDrain < 0.5 && !g.gripSlide, 'gelen har tørket til et fast grep');
  // nullstilling fjerner feltet
  resetBodies(L, p); assert.equal(L.made.length, 0); assert.ok(!L.boxes.includes(g));
  applyPreset('klassisk');
}

// 28. dopapirrull: ruller ut et bånd ned over kanten; du kan klatre i det, men det revner
{
  applyPreset('prince');
  const tarn = box('tarn', 0, 10, 0, 10, -4, 4);
  const rull = { id: 'rull', kind: 'roll', tool: 'roll', material: 'paper', weight: 'light', min: [7.0, 10, -0.5], max: [8.0, 12, 0.5] };
  const L = world([rull], [tarn]);
  const p = newPlayer(6, 10, 0); p.fx = 1; p.fz = 0;
  const tap = () => { step(p, { ...idle, carryHeld: true, carryPressed: true }, 1 / 60, L); run(L, p, 3, () => ({ ...idle, carryHeld: true })); step(p, { ...idle, carryHeld: false }, 1 / 60, L); };
  run(L, p, 20, () => idle);
  tap(); assert.equal(p.carry?.id, 'rull');
  run(L, p, 100, () => ({ ...idle, mx: 1 }));                                   // frem til kanten (x≈9.7)
  assert.ok(p.x > 9.3 && p.y === 10, `ved kanten (${p.x.toFixed(2)}, ${p.y})`);
  tap(); assert.equal(L.made.length, 1, 'bånd rullet ut');
  const b = L.made[0]; assert.ok(b.min[1] === 0 && b.max[1] === 10 && b.grip && b.max[0] > 10, 'henger fra kanten ned til gulvet');
  tap(); assert.equal(p.carry, null, 'neste trykk slipper rullen');
  // hopp av kanten og grip båndet, klatre ned
  p.x = 10.4; p.y = 9.5; p.vx = p.vy = 0; p.onGround = false; p.state = 'air'; p.fx = -1; p.fz = 0;         // hoppet av kanten og faller forbi båndet
  let attached = false; for (let i = 0; i < 60 && !attached; i++) { step(p, { ...idle, mx: -1, grabPressed: i === 0 }, 1 / 60, L); if (p.state === 'climb') attached = true; }
  assert.ok(attached, `grep båndet (${p.state}, y=${p.y.toFixed(1)}, x=${p.x.toFixed(2)})`);
  // henger du for lenge, revner det
  run(L, p, 60 * 10, () => idle);
  assert.equal(L.made.length, 0, 'båndet revnet');
  assert.notEqual(p.state, 'climb');
  applyPreset('klassisk');
}

// 29. tilgivelse: REKK UT griper det som er innenfor rekkevidde (ikke bare det du allerede berører); hopp trykket under hurk huskes
{
  applyPreset('prince');
  const go = (L, p, n, f) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof f === 'function' ? f(i) : f) }, 1 / 60, L); };
  // grep-flate 0,3 unna: REKK UT uten å styre mot den
  const tower = box('grip', 0, 1, 0, 9, -3, 3, { grip: true });
  let L = { boxes: [floor, tower], ropes: [] }, p = newPlayer(-0.6, 0, 0); p.fx = 1; p.fz = 0;
  go(L, p, 10, {}); go(L, p, 3, (i) => ({ grabPressed: i === 0 }));
  assert.equal(p.state, 'climb', `snapper til grep-flaten (${p.state})`);
  // for langt unna (1,0): ingenting
  ({ L, p } = { L, p: newPlayer(-1.4, 0, 0) }); p.fx = 1; p.fz = 0; go(L, p, 10, {}); go(L, p, 3, (i) => ({ grabPressed: i === 0 }));
  assert.notEqual(p.state, 'climb', 'for langt unna');
  // kant i lufta 0,3 unna uten at du styrer mot den
  const ledge = box('hylle', 0, 6, 0, 5.4, -3, 3);
  L = { boxes: [floor, ledge], ropes: [] }; p = newPlayer(-0.6, 3.6, 0); p.fx = 1; p.fz = 0; p.state = 'air';
  go(L, p, 4, (i) => ({ grabPressed: i === 0 }));
  assert.equal(p.state, 'hang', `kantgrep via snap (${p.state})`);
  // hoppbuffer under hurk: hopp trykket mens du fortsatt er i hurk etter landing, utføres når hurken er over
  L = { boxes: [floor], ropes: [] }; p = newPlayer(0, 9, 0);
  let pressedAt = -1, maxY = 0;
  for (let i = 0; i < 240; i++) {
    const press = pressedAt < 0 && p.onGround && p.recover > 0.12;                      // trykker hopp midt i hurken
    if (press) pressedAt = i;
    step(p, { ...idle, jumpPressed: press, jumpHeld: pressedAt >= 0 && i - pressedAt < 120 }, 1 / 60, L);
    if (pressedAt >= 0) maxY = Math.max(maxY, p.y);
  }
  assert.ok(pressedAt >= 0, 'hurk etter landing oppstod');
  assert.ok(maxY > 2, `hoppet huskes og utføres når hurken er over (maks høyde ${maxY.toFixed(2)})`);
  applyPreset('klassisk');
}

// 30. verktøy uten riktig sted: første trykk veileder (flasken beholdes), neste trykk legger den fra seg; kort trykk (under throwMin) kaster ikke
{
  applyPreset('prince');
  const flaske = { id: 'gele', kind: 'gel_bottle', tool: 'gel', material: 'plastic', weight: 'light', min: [1.0, 0, -0.2], max: [1.6, 1.4, 0.2] };
  const L = world([flaske]);
  const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0;
  const tap = (frames = 6) => { step(p, { ...idle, carryHeld: true, carryPressed: true }, 1 / 60, L); for (let i = 0; i < frames; i++) step(p, { ...idle, carryHeld: true }, 1 / 60, L); step(p, { ...idle, carryHeld: false }, 1 / 60, L); };
  run(L, p, 10, () => idle);
  tap(); assert.equal(p.carry?.id, 'gele', 'tok flasken');
  run(L, p, 12, () => idle);
  tap(10);                                                         // 10 bilder = 0,17 s: et avslappet trykk, ikke et kast
  assert.equal(p.carry?.id, 'gele', 'ikke ved en vegg: flasken beholdes (veiledning i stedet for å slippe)');
  assert.ok(L.events.some((e) => e.type === 'toolhint'), 'veiledning sendt');
  assert.equal(toolHint(p, L), 'need-gel');
  tap(10);
  assert.equal(p.carry, null, 'neste trykk legger den fra seg');
  applyPreset('klassisk');
}

// 31. tom for krefter: først et kontrollert skli (ikke et brått fall), så slipper du; bånd koster lite stamina
{
  applyPreset('prince');
  const tower = box('grip', 0, 1, 0, 9, -3, 3, { grip: true });
  const L = { boxes: [floor, tower], ropes: [] }; const p = newPlayer(-0.3, 0, 0); p.fx = 1; p.fz = 0;
  const go = (n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof inp === 'function' ? inp(i) : inp) }, 1 / 60, L); };
  go(10, {}); go(2, (i) => ({ mx: 1, grabPressed: i === 0 })); go(60, { mx: 1 });
  const y0 = p.y; p.stam = 0.05; go(10, { mx: 1 });
  assert.equal(p.state, 'climb', 'fortsatt festet rett etter at kreftene tok slutt');
  assert.ok(p.stam === 0 && p.exhaust > 0, 'utmattet');
  go(5, { mx: 1 }); assert.ok(p.y < y0 + 0.1, 'glir nedover, klatrer ikke');
  go(40, {}); assert.notEqual(p.state, 'climb', 'slipper etter skliet');
  assert.ok(drainEvents(L).some((e) => e.type === 'exhausted'), 'melder utmattelse');
  applyPreset('klassisk');
}

// 32. badet (nytt fra v0.66): den flettede vaskekurven kan klatres, og fra lokket når du sisternen og vasken
{
  applyPreset('prince');
  const LV = JSON.parse(fs.readFileSync(new URL('./levels/bad.level.json', import.meta.url), 'utf8'));
  const L = { boxes: LV.boxes, ropes: LV.ropes || [] }; initBodies?.(L, LV);
  const tw = LV.boxes.find((b) => b.id === 'vaskekurv'), top = tw;
  assert.ok(tw?.grip && tw.onto === 'vaskekurv', 'vaskekurven er grep og du kommer opp på lokket');
  const p = newPlayer((tw.min[0] + tw.max[0]) / 2, 0, tw.max[2] + 0.6); p.fx = 0; p.fz = -1;
  const go = (n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof inp === 'function' ? inp(i) : inp) }, 1 / 60, L); };
  go(20, {}); go(3, (i) => ({ mz: -1, grabPressed: i === 0 }));
  assert.equal(p.state, 'climb', `festet i kurven (${p.state})`);
  let minStam = 99; for (let i = 0; i < 60 * 14 && p.state === 'climb'; i++) { go(1, { mz: -1 }); minStam = Math.min(minStam, p.stam); }
  go(200, (i) => ({ mz: i < 4 ? -1 : 0, jumpPressed: p.state === 'hang' && i % 30 === 5 }));
  assert.equal(p.state, 'ground', `oppe (${p.state}, y=${p.y.toFixed(2)})`);
  assert.ok(Math.abs(p.y - top.max[1]) < 0.1, `står på kurven (y=${p.y.toFixed(2)} vs ${top.max[1]})`);
  assert.ok(minStam > 1, `kreftene rekker (laveste ${minStam.toFixed(1)})`);
  applyPreset('klassisk');
}

// 33. nål + tråd = taubane: træ nålen (TA ved trådsnellen), fest tråden øverst, gå ned og fest nederst, heng deg i øvre ende (GREP) og skli ned
{
  applyPreset('prince');
  const hylle = box('wood', 0, 12, 0, 6, -3, 3);                       // 6 enheter høy plattform
  const mkL = () => {
    const L = { boxes: [floor, hylle], ropes: [], movables: [
      { id: 'nal', kind: 'needle', material: 'metal', color: 0xcccccc, min: [-4, 0, 0], max: [-3, 0.14, 0.14], weight: 'light', tool: 'needle' },
      { id: 'snelle', kind: 'spool', material: 'plastic', color: 0xd04a4a, min: [-4, 0, 1.2], max: [-3.2, 0.7, 2], weight: 'light', tool: 'spool' },
    ] };
    initBodies(L); return L;
  };
  const L = mkL(); const p = newPlayer(-2.2, 0, 0.1); p.fx = -1; p.fz = 0;
  const go = (n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof inp === 'function' ? inp(i) : inp) }, 1 / 60, L); };
  const tap = (f) => { go(1, { carryPressed: true, carryHeld: true }); go(2, { carryHeld: false }); if (f) f(); };
  go(20, {});
  tap(); assert.equal(p.carry?.id, 'nal', 'tok nålen');
  assert.equal(toolHint(p, L), 'thread', 'trådsnellen er innen rekkevidde');
  go(2, { carryHeld: false, carryPressed: false }); tap();
  assert.equal(p.carry?.tool, 'zip', 'nålen er trædd'); assert.ok(!L.bodies.find((b) => b.id === 'snelle').alive, 'snella er brukt opp');
  // opp på hylla: sett en tråd fra kanten
  p.x = 11.5; p.y = 6; p.z = 0; p.fx = 1; p.fz = 0; p.vx = p.vy = p.vz = 0; p.state = 'air'; go(10, {});
  assert.ok(p.onGround && Math.abs(p.y - 6) < 0.01, 'står på hylla');
  tap(); assert.ok(p.carry?.zipA, 'første trykk fester tråden'); const ya = p.carry.zipA[1];
  // for flatt: samme høyde
  p.x = 3; go(5, {}); tap(); assert.equal(L.zips.length, 0, 'ingen tråd uten høydeforskjell (eller for langt)');
  // ned på gulvet, 8 enheter unna
  p.x = 14.5; p.y = 0; p.state = 'air'; go(20, {}); assert.ok(p.onGround && p.y < 0.01);
  assert.equal(L.zips?.length || 0, 0); tap();
  assert.equal(L.zips.length, 1, `tråden er festet (hi ${ya.toFixed(1)})`); assert.ok(!p.carry, 'nålen legges igjen');
  // tilbake til øvre ende og heng deg i
  p.x = 11.5; p.y = 6; p.z = 0; p.fx = 1; p.state = 'air'; go(10, {});
  go(2, (i) => ({ grabPressed: i === 0 }));
  assert.equal(p.state, 'zip', 'hang i tråden');
  go(300, {});
  assert.notEqual(p.state, 'zip', 'kom til enden');
  go(120, {}); assert.ok(p.onGround && p.y < 0.05 && Math.abs(p.x - L.zips[0].b[0]) < 2.5, `landet nede ved enden (x=${p.x.toFixed(1)}, y=${p.y.toFixed(2)})`);
  assert.equal(p.hardLands, 0, 'ingen hard landing');
  applyPreset('klassisk');
}

// 34. kast med dra og slipp: retning og kraft fra aim; ting som forsvant kommer tilbake gratis
{
  applyPreset('prince');
  const L = { boxes: [floor], ropes: [], movables: [{ id: 'k', kind: 'cup', material: 'plastic', color: 0xffffff, min: [0.6, 0, 0], max: [1.2, 0.6, 0.6], weight: 'light' }] }; initBodies(L);
  const p = newPlayer(0, 0, 0); p.fx = 0; p.fz = 1;
  const go = (n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...(typeof inp === 'function' ? inp(i) : inp) }, 1 / 60, L); };
  go(10, {}); go(1, { carryPressed: true, carryHeld: true }); go(2, { carryHeld: false });
  assert.ok(p.carry, 'tok tingen');
  go(1, { carryHeld: true, aim: { dx: -1, dz: 0, k: 1 } }); go(5, { carryHeld: true, aim: { dx: -1, dz: 0, k: 1 } });
  assert.ok(p.charge >= P.throwMin, 'ladet av draget'); assert.ok(Math.abs(p.fx + 1) < 1e-6, 'snur mot siktet');
  go(1, { carryHeld: false });
  assert.ok(!p.carry, 'kastet'); const b = L.bodies[0]; assert.ok(b.vx < -3, `kastet mot siktet (vx=${b.vx.toFixed(1)})`);
  // forsvunnet ting kommer tilbake
  b.alive = false; L.boxes.splice(L.boxes.indexOf(b), 1);
  assert.ok(returnBody(L, 'k', { x: 20, y: 0, z: 20 }), 'kommer tilbake'); assert.ok(b.alive && L.boxes.includes(b));
  b.alive = false; L.boxes.splice(L.boxes.indexOf(b), 1);
  assert.equal(returnBody(L, 'k', { x: 0.9, y: 0, z: 0.3 }), false, 'ikke oppå figuren');
  applyPreset('klassisk');
}

// 35. PUBG-styring: blikket følger kameraet (inp.face); du går sidelengs og bakover uten å snu deg
{
  applyPreset('pubg');
  const L = { boxes: [floor], ropes: [] }; const p = newPlayer(0, 0, 0);
  const go = (n, inp) => { for (let i = 0; i < n; i++) step(p, { ...idle, ...inp }, 1 / 60, L); };
  go(10, {});
  const face = { dx: 0, dz: -1 };                                   // kameraet ser mot -z
  go(60, { mx: 1, mz: 0, face });                                  // stikken til høyre = sidelengs (+x)
  assert.ok(p.vx > 3, `går sidelengs (vx=${p.vx.toFixed(1)})`); assert.ok(Math.abs(p.vz) < 0.2, 'ikke fremover');
  assert.ok(Math.abs(p.fx) < 1e-6 && Math.abs(p.fz + 1) < 1e-6, 'ser fortsatt dit kameraet ser');
  go(60, { mx: 0, mz: 1, face });                                  // bakover (+z) mens blikket er -z
  assert.ok(p.vz > 3 && p.fz < -0.99, `rygger (vz=${p.vz.toFixed(1)}, fz=${p.fz.toFixed(2)})`);
  go(60, { mx: 0, mz: 0, face }); assert.ok(Math.hypot(p.vx, p.vz) < 0.1, 'stopper raskt');
  const y0 = p.y; go(1, { jumpPressed: true, jumpHeld: true, face }); go(3, { jumpHeld: true, face }); assert.ok(p.vy > 5 || p.y > y0, 'hopper uten forberedelse');
  applyPreset('prince'); assert.equal(P.faceCam, false, 'andre stiler slår av faceCam');
  applyPreset('klassisk');
}

// 36. skygge/landingsmarkør: flaten under figuren; Mario-stil snur figuren mot gangretningen
{
  const boxA = box('wood', 0, 10, 0, 6, 0, 10), boxB = box('soft', 0, 4, 6, 8, 0, 4, { soft: true });
  const L = { boxes: [floor, boxA, boxB], ropes: [] };
  assert.equal(surfaceBelow(L, 5, 20, 5, 0.3).top, 6, 'høyeste flate under'); assert.equal(surfaceBelow(L, 2, 20, 2, 0.3).top, 8, 'myk flate');
  assert.ok(surfaceBelow(L, 2, 20, 2, 0.3).soft); assert.equal(surfaceBelow(L, 30, 20, 30, 0.3).top, 0, 'gulvet');
  assert.equal(surfaceBelow(L, 5, 3, 5, 0.3).top, 0, 'ikke flaten du står inni/over deg');
  applyPreset('mario'); assert.equal(P.faceCam, false); assert.equal(P.gaitMode, false);
  const p = newPlayer(0, 0, 0); p.fx = 0; p.fz = -1;
  for (let i = 0; i < 40; i++) step(p, { ...idle }, 1 / 60, { boxes: [floor], ropes: [] });
  for (let i = 0; i < 40; i++) step(p, { ...idle, mx: 1 }, 1 / 60, { boxes: [floor], ropes: [] });
  assert.ok(p.fx > 0.95, `snur mot gangretningen (fx=${p.fx.toFixed(2)})`);
  applyPreset('klassisk');
}

// 37. trinnhopp: små hindre tråkkes opp på uten å hoppe (Mario-stil), høye hindre stopper deg
{
  applyPreset('mario');
  const mk = (h) => ({ boxes: [floor, box('wood', 2, 6, 0, h, -3, 3)], ropes: [] });
  const walk = (L) => { const p = newPlayer(0, 0, 0); p.fx = 1; p.fz = 0; for (let i = 0; i < 20; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 120; i++) step(p, { ...idle, mx: 1 }, 1 / 60, L); return p; };
  let p = walk(mk(0.4)); assert.ok(p.x > 3, `går opp på 0,4 høyt hinder (x=${p.x.toFixed(1)})`); assert.ok(Math.abs(p.y - 0.4) < 0.05 || p.x > 6, 'står oppå');
  p = walk(mk(1.5)); assert.ok(p.x < 2, `stoppes av 1,5 høyt hinder (x=${p.x.toFixed(1)})`);
  applyPreset('prince'); p = walk(mk(0.4)); assert.ok(p.x < 2, 'Prince tråkker ikke opp (stepUp 0)');
  applyPreset('klassisk');
}

// kanthjelp (v0.62): forsiktig gange stopper ved kanten, løp hopper selv over et gap, og uten landingsflate løper du utfor som før
{
  applyPreset('mario');
  const mk = (gap, top2 = 4) => ({ boxes: [floor, box('wood', -5, 5, 0, 4, -3, 3), ...(gap ? [box('wood', 5 + gap, 14 + gap, 0, top2, -3, 3)] : [])], ropes: [] });
  const go = (L, mag, frames = 240) => { const p = newPlayer(0, 4, 0); for (let i = 0; i < 20; i++) step(p, { ...idle }, 1 / 60, L); let minY = 9; for (let i = 0; i < frames; i++) { step(p, { ...idle, mx: mag }, 1 / 60, L); minY = Math.min(minY, p.y); } return { p, minY }; };
  let r = go(mk(0), 0.5); assert.ok(r.p.y < 1, 'uten kanthjelp går du utfor (som før)');
  P.edgeGuard = true;
  r = go(mk(0), 0.5); assert.ok(Math.abs(r.p.y - 4) < 0.01 && r.p.x > 4.5 && r.p.x <= 5.01, `forsiktig gange stopper ved kanten (x=${r.p.x.toFixed(2)}, y=${r.p.y.toFixed(2)})`);
  r = go(mk(0), 1); assert.ok(r.p.y < 1, 'full stikke går utfor kanten');
  { const L = mk(0); const p = newPlayer(0, 4, 0); for (let i = 0; i < 20; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 200; i++) step(p, { ...idle, mx: 0.5 }, 1 / 60, L); for (let i = 0; i < 90; i++) step(p, { ...idle, mx: -0.5 }, 1 / 60, L); assert.ok(p.x < 3, 'kan gå tilbake fra kanten'); }
  { const L = { boxes: [floor, box('wood', -5, 5, 0, 4, -3, 3), box('wood', 5, 9, 0, 3.6, -3, 3)], ropes: [] }; const q = go(L, 0.5); assert.ok(q.p.x > 6, 'små trinn ned (0,4) stopper deg ikke'); }
  P.autoJump = true;
  r = go(mk(3), 1); assert.ok(r.p.x > 8.2 && Math.abs(r.p.y - 4) < 0.01 && r.minY > 3.9, `løp hopper selv over et gap på 3 (x=${r.p.x.toFixed(2)}, y=${r.p.y.toFixed(2)}, minY=${r.minY.toFixed(2)})`);
  r = go(mk(3, 5.5), 1); assert.ok(r.p.x > 8.2 && Math.abs(r.p.y - 5.5) < 0.01, `… også opp på en høyere flate (y=${r.p.y.toFixed(2)})`);
  r = go(mk(3, 2.8), 1); assert.ok(r.p.x > 8.2 && Math.abs(r.p.y - 2.8) < 0.01 && r.minY > 2.7, '… og ned på en lavere flate');
  r = go(mk(0), 1); assert.ok(r.p.y < 1, 'ingen landingsflate: løper utfor som før');
  r = go(mk(12), 1); assert.ok(r.p.y < 1, 'for langt gap: ikke noe hopp');
  r = go(mk(3), 0.5); assert.ok(r.p.x <= 5.01 && Math.abs(r.p.y - 4) < 0.01, 'forsiktig gange hopper ikke, men stopper');
  { const L = { boxes: [floor, box('wood', -5, 5, 0, 4, -3, 3), box('book', 8, 9, 0, 20, -3, 3)], ropes: [] }; const q = go(L, 1, 60); assert.ok(q.p.y <= 4.01, 'hopper ikke mot en høy vegg'); }
  P.edgeGuard = false; P.autoJump = false;
  applyPreset('klassisk');
}

// stabilisering i lufta (v0.65): demping av skjelving, sikte-hjelp mot grep/flate, og hold GREP
{
  applyPreset('mario');
  // demping: en stikke som skjelver sidelengs under hoppet flytter figuren mindre
  const jitter = () => { const L = { boxes: [floor], ropes: [] }; const p = newPlayer(0, 0, 0); for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L); let dev = 0;
    for (let i = 0; i < 70; i++) { step(p, { ...idle, mx: 1, mz: i < 12 ? 0 : 0.15 * Math.sign(Math.sin(i * 1.3)), jumpPressed: i === 10, jumpHeld: true }, 1 / 60, L); dev = Math.max(dev, Math.abs(p.z)); } return dev; };
  const d0 = jitter(); P.airSteady = true; const d1 = jitter(); P.airSteady = false;
  assert.ok(d1 < d0 * 0.4 && d1 < 0.05, `demping i lufta: sideavvik ${d1.toFixed(3)} mot ${d0.toFixed(3)} uten`);
  // … men en tydelig styring i lufta virker fortsatt
  { P.airSteady = true; const L = { boxes: [floor], ropes: [] }; const p = newPlayer(0, 0, 0); for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L);
    for (let i = 0; i < 60; i++) step(p, { ...idle, mx: i < 25 ? 1 : 0, mz: i < 25 ? 0 : 1, jumpPressed: i === 10, jumpHeld: true }, 1 / 60, L); assert.ok(p.z > 0.8, `tydelig styring i lufta følges (z=${p.z.toFixed(2)})`); P.airSteady = false; }
  // sikte-hjelp: hopp mot en smal plattform, 0,45 utenfor rekkevidde til siden for banen. Uten hjelp bommer du, med hjelp lander du på den.
  const narrow = () => { const L = { boxes: [floor, box('wood', -5, 5, 0, 4, -3, 3), box('wood', 8, 12, 0, 4, 0.8, 1.4)], ropes: [] }; const p = newPlayer(3, 4, 0.05);
    for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 150; i++) step(p, { ...idle, mx: i < 110 ? 1 : 0, jumpPressed: i === 14, jumpHeld: true }, 1 / 60, L); return p; };
  let q = narrow(); assert.ok(q.y < 1, `uten sikte-hjelp bommer du på den smale plattformen (y=${q.y.toFixed(2)})`);
  P.magnet = true; q = narrow(); assert.ok(Math.abs(q.y - 4) < 0.01 && q.x > 7.5, `med sikte-hjelp lander du på den (x=${q.x.toFixed(2)}, y=${q.y.toFixed(2)}, z=${q.z.toFixed(2)})`);
  // … og styrer du tydelig bort, lar den deg være
  { const L = { boxes: [floor, box('wood', -5, 5, 0, 4, -3, 3), box('wood', 8, 12, 0, 4, 0.8, 1.4)], ropes: [] }; const p = newPlayer(3, 4, 0.05);
    for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 150; i++) step(p, { ...idle, mx: 1, mz: i > 14 ? -0.6 : 0, jumpPressed: i === 14, jumpHeld: true }, 1 / 60, L); assert.ok(p.y < 1, 'styrer du bort fra flaten, trekkes du ikke dit'); }
  // rett frem uten noe å bomme på: banen endres ikke
  { const fly = () => { const L = { boxes: [floor, box('wood', 20, 30, 0, 2, 5, 9)], ropes: [] }; const p = newPlayer(0, 0, 0); for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 80; i++) step(p, { ...idle, mx: 1, jumpPressed: i === 10, jumpHeld: true }, 1 / 60, L); return p.z; }; assert.ok(Math.abs(fly()) < 1e-6, 'ingenting i nærheten: ingen sidedrift'); }
  P.magnet = false;
  // hold GREP: uten automatisk kantgrep må GREP trykkes i riktig øyeblikk; holder du den inne fra avsparket, griper du kanten likevel
  const ledge = (hold) => { P.autoGrab = false; const L = { boxes: [floor, box('wood', 3.5, 8, 0, 4.2, -3, 3)], ropes: [] }; const p = newPlayer(0, 0, 0); let hung = false;
    for (let i = 0; i < 10; i++) step(p, { ...idle }, 1 / 60, L); for (let i = 0; i < 90; i++) { step(p, { ...idle, mx: 1, jumpPressed: i === 5, jumpHeld: true, grabPressed: i === 5, grabHeld: hold }, 1 / 60, L); hung ||= p.state === 'hang' || p.state === 'mantle'; } P.autoGrab = true; return hung; };
  assert.ok(!ledge(true), 'uten hold-valget rekker ikke ett tidlig trykk frem til kanten');
  P.holdGrab = true; assert.ok(ledge(true), 'hold GREP: griper kanten når du når den'); assert.ok(!ledge(false), 'slipper du GREP, griper du ikke');
  P.holdGrab = false;
  applyPreset('klassisk');
}

// soverommet: bøker skal ikke gå inn i hverandre (de tegnes som ekte bøker)
{
  const bk = LEVEL.boxes.filter((b) => b.type === 'book');
  for (const a of bk) for (const b of bk) if (a !== b) assert.ok(!(a.min[0] < b.max[0] - 1e-6 && a.max[0] > b.min[0] + 1e-6 && a.min[1] < b.max[1] - 1e-6 && a.max[1] > b.min[1] + 1e-6 && a.min[2] < b.max[2] - 1e-6 && a.max[2] > b.min[2] + 1e-6), `bøker overlapper: ${a.min} / ${b.min}`);
}

// kule (ballen, v0.74): ekte kulekollisjon. Hjørnene av boksen rundt er luft, og toppen er bare ett punkt høyt
{
  const L = world([{ id: 'ball', kind: 'ball', material: 'plastic', color: 0xff0000, min: [-1.6, 0, -1.6], max: [1.6, 3.2, 1.6], weight: 'medium' }]);
  const drop = (x, z) => { const p = newPlayer(x, 6, z); run(L, p, 240, () => idle); return p; };
  const top = drop(0, 0), corner = drop(1.5, 1.5);
  assert.ok(Math.abs(top.y - 3.2) < 0.05, `står på toppen av kula: ${top.y}`);
  assert.ok(corner.y < 0.05 && corner.groundBox?.type === 'floor', `hjørnet av boksen er luft: y=${corner.y}`);
  assert.equal(surfaceBelow(L, 1.5, 6, 1.5, 0.04)?.top, 0, 'kulas hjørne gir ikke støtte');
  const side = newPlayer(-5, 0, 0); run(L, side, 120, () => ({ ...idle, mx: 1 }));        // går mot kula: dytter den, ingen kantgrep
  const bl = L.bodies[0], bc = (bl.min[0] + bl.max[0]) / 2;
  assert.ok(side.x < bc - 1 && bl.min[0] > -1.6 && side.state !== 'hang' && side.state !== 'climb', `dytter kula, går ikke gjennom: x=${side.x} kule ${bc} ${side.state}`);
}

// maur (v0.77): patruljerer, ser deg, støter deg tilbake; hopp på ryggen knuser den og spretter deg opp; knust maur kommer tilbake
{
  const L = { boxes: [floor], ropes: [], ants: [{ id: 'm', a: [0, 0, 0], b: [10, 0, 0] }] }; initAnts(L);
  const far = newPlayer(0, 0, 20), ant = L.antList[0], x0 = ant.x;
  for (let i = 0; i < 120; i++) stepAnts(L, far, 1 / 60);
  assert.ok(ant.x !== x0 && ant.x >= 0 && ant.x <= 10, `maura går langs streken: ${ant.x}`);
  // møter deg på bakken: støt tilbake, bare én gang per «ufarlig» tid
  const p = newPlayer(ant.x, 0, ant.z); p.state = 'ground'; p.onGround = true;
  const ev = stepAnts(L, p, 1 / 60); assert.ok(ev.some((e) => e.type === 'hurt'), 'støt'); assert.ok(p.vy > 0 && Math.hypot(p.vx, p.vz) > 5 && p.lock > 0);
  assert.equal(stepAnts(L, { ...p, x: ant.x, z: ant.z, vy: 0 }, 1 / 60).filter((e) => e.type === 'hurt').length, 0, 'ufarlig rett etter støt');
  // hopp på ryggen
  resetAnts(L); const a2 = L.antList[0], q = newPlayer(a2.x, a2.y + ANT.hgt * 0.8, a2.z); q.state = 'air'; q.vy = -6;
  const ev2 = stepAnts(L, q, 1 / 60); assert.ok(ev2.some((e) => e.type === 'stomp'), 'knus'); assert.equal(q.vy, ANT.bounce); assert.equal(a2.alive, false);
  for (let i = 0; i < 60 * ANT.respawn + 60; i++) stepAnts(L, far, 1 / 60);
  assert.equal(a2.alive, true, 'knust maur kommer tilbake');
  // sikt: går mot deg langs streken når du er nær
  const near = newPlayer(8, 0, 3); resetAnts(L); stepAnts(L, near, 1 / 60); assert.equal(L.antList[0].alerted, true);
}

// R6: edderkopp-vakt og bærer-maur
{
  const mk = (ants) => { const L = { boxes: [floor], ropes: [], ants }; initAnts(L); return L; };
  const far = newPlayer(0, 0, 40);
  // edderkopp: står på stedet, ser deg, varsler (dukker), hopper mot deg, aldri lenger enn leash, hviler og går hjem
  {
    const L = mk([{ id: 's', type: 'spider', a: [0, 0, 0], b: [0, 0, 0] }]), sp = L.antList[0];
    assert.equal(sp.type, 'spider');
    for (let i = 0; i < 120; i++) stepAnts(L, far, 1 / 60);
    assert.ok(sp.x === 0 && sp.z === 0 && sp.mode === 'idle', 'edderkoppen står stille når du er langt unna');
    const p = newPlayer(0, 0, 5); p.state = 'ground'; p.onGround = true;       // 5 enheter unna: innenfor synsvidde, utenfor leash
    const evs = []; let hurt = false;
    const q = { ...p };
    for (let i = 0; i < 20; i++) evs.push(...stepAnts(L, q, 1 / 60));
    assert.ok(evs.some((e) => e.type === 'alert' && e.kind === 'spider'), 'varsler');
    assert.equal(sp.mode, 'crouch'); assert.ok(sp.crouchK > 0.2, 'dukker først');
    assert.ok(!evs.some((e) => e.type === 'leap'), 'ingen hopp før varselet er over');
    for (let i = 0; i < 60 * SPIDER.crouch; i++) evs.push(...stepAnts(L, q, 1 / 60));
    assert.ok(evs.some((e) => e.type === 'leap'), 'hopper');
    let maxR = 0, maxY = 0;
    for (let i = 0; i < 60; i++) { const e = stepAnts(L, { ...q, z: 9, y: 0 }, 1 / 60); if (e.some((x) => x.type === 'land')) break; maxR = Math.max(maxR, Math.hypot(sp.x, sp.z)); maxY = Math.max(maxY, sp.y); }
    assert.ok(maxR <= SPIDER.leash + 1e-6, `hopper aldri lenger enn leash: ${maxR}`); assert.ok(maxY > 0.5, 'hopper opp i lufta');
    assert.ok(Math.hypot(sp.x, sp.z) <= SPIDER.leash + 1e-6);
    for (let i = 0; i < 60 * 6; i++) stepAnts(L, far, 1 / 60);
    assert.ok(Math.hypot(sp.x, sp.z) < 0.2 && sp.mode === 'idle', 'går hjem etter hoppet');
    // rygger du før varselet er halvveis, avblåses hoppet
    resetAnts(L); const w = newPlayer(0, 0, 5); stepAnts(L, w, 1 / 60); assert.equal(sp.mode, 'crouch');
    for (let i = 0; i < 6; i++) stepAnts(L, far, 1 / 60); assert.equal(sp.mode, 'idle', 'avblåst');
    // treffer deg: støt tilbake; hopp fra oven: knus og sprett
    resetAnts(L); const h = newPlayer(0.5, 0, 0); h.state = 'ground'; h.onGround = true;
    const ev = stepAnts(L, h, 1 / 60); assert.ok(ev.some((e) => e.type === 'hurt' && e.kind === 'spider') && h.vy > 0, 'støt');
    resetAnts(L); const t2 = newPlayer(0, SPIDER.hgt * 0.8, 0); t2.state = 'air'; t2.vy = -6;
    const e2 = stepAnts(L, t2, 1 / 60); assert.ok(e2.some((e) => e.type === 'stomp' && e.kind === 'spider'), 'knust fra oven'); assert.equal(t2.vy, ANT.bounce); assert.equal(sp.alive, false);
    for (let i = 0; i < 60 * SPIDER.respawn + 60; i++) stepAnts(L, far, 1 / 60);
    assert.ok(sp.alive && sp.mode === 'idle', 'kommer tilbake');
  }
  // bærer-maur: tregere enn vanlig maur, slipper smula ved knusing, smula plukkes bare én gang
  {
    const L = mk([{ id: 'c', type: 'carrier', a: [0, 0, 0], b: [20, 0, 0] }, { id: 'a', a: [0, 0, 10], b: [20, 0, 10] }]), c = L.antList[0], a = L.antList[1];
    assert.ok(c.carry && !a.carry && c.speed < a.speed, 'bærer bærer og går tregere');
    for (let i = 0; i < 60; i++) stepAnts(L, far, 1 / 60);
    assert.ok(Math.abs(c.x - 10) < Math.abs(a.x - 10) + 3 && Math.hypot(c.x - 10, 0) <= 10, 'går på streken');
    const q = newPlayer(c.x, c.y + CARRIER.hgt * 0.8, c.z); q.state = 'air'; q.vy = -6;
    const ev = stepAnts(L, q, 1 / 60);
    assert.ok(ev.some((e) => e.type === 'stomp' && e.kind === 'carrier') && ev.some((e) => e.type === 'drop'), 'slipper smula');
    assert.ok(c.drop && !c.drop.taken && !c.carry);
    const away = newPlayer(c.drop.x, 0, c.drop.z + 5); assert.equal(stepAnts(L, away, 1 / 60).filter((e) => e.type === 'crumb').length, 0, 'ikke plukket langt unna');
    const on = newPlayer(c.drop.x, 0, c.drop.z); on.vy = 0;
    assert.equal(stepAnts(L, on, 1 / 60).filter((e) => e.type === 'crumb').length, 0, 'smula er først klar etter et lite øyeblikk');
    for (let i = 0; i < 60; i++) stepAnts(L, far, 1 / 60);
    assert.equal(stepAnts(L, on, 1 / 60).filter((e) => e.type === 'crumb').length, 1, 'plukkes opp');
    assert.equal(stepAnts(L, on, 1 / 60).filter((e) => e.type === 'crumb').length, 0, 'bare én gang');
    resetAnts(L); assert.ok(L.antList[0].carry && !L.antList[0].drop, 'reset: bærer smula igjen');
  }
}

console.log('alle fysikktester grønne');





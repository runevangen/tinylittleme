// node test_fpsrun.mjs: R217 Fps-runde (fpsrun_logic.js, fpsrun_view.js, hekter i main.js): plan, løper, tabell, dom, lysutvalg, startprøve, av som standard.
// Alt er statisk/logikk; ekte fps og GPU-dom tas på iPhone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FPSRUN, normSec, prFor, planRun, planSeconds, createRunner, verdict, tableText, saveRun, reportText, createStartProbe, pickLightsOff, kindOfLight } from './fpsrun_logic.js';

// plan: 15 s per oppløsning (lav, middels, høy) + A/B
assert.equal(FPSRUN.sec, 15); assert.equal(normSec('rart'), 15); assert.equal(normSec(30), 30);
assert.equal(prFor('lav', 3), 1); assert.equal(prFor('mid', 3), 2.25); assert.equal(prFor('hoy', 3), 3); assert.equal(prFor('lav', 1), 1);
const plan = planRun({ basePr: 2 });
assert.deepEqual(plan.map((s) => s.id), ['lav', 'mid', 'hoy', 'skyggeav', 'lys4']); assert.ok(plan.every((s) => s.sec === 15));
assert.equal(plan[3].shadow, false); assert.equal(plan[4].lights, 4); assert.equal(plan[2].lights, 'alle'); assert.equal(plan[0].pr, 1); assert.equal(plan[2].pr, 2);
assert.equal(planRun({ ab: false }).length, 3); assert.equal(planSeconds(plan), 75); assert.equal(FPSRUN.lightsFrom, 6);

// løper: hopper over de første sekundene, teller fps/verste/kall per trinn og gir 'done'
{
  const r = createRunner(); assert.equal(r.active, false, 'av før start');
  assert.deepEqual(r.feed(16, {}), { event: null }, 'ingenting skjer uten start');
  r.start(planRun({ basePr: 2, ab: false, sec: 5 })); assert.equal(r.active, true); assert.equal(r.left, 15);
  const evs = []; let k = 0;
  while (r.active && k++ < 5000) { const ms = r.index === 0 ? 20 : r.index === 1 ? 30 : 50; const e = r.feed(k === 400 ? 300 : ms, { calls: 100 + r.index, tris: 5000 }); if (e.event) evs.push(e); }
  assert.deepEqual(evs.map((e) => e.event), ['step', 'step', 'done']);
  const res = r.results; assert.equal(res.length, 3);
  assert.ok(Math.abs(res[0].fps - 50) < 1 && Math.abs(res[1].fps - 32) < 2 && Math.abs(res[2].fps - 20) < 1, 'fps per trinn: ' + res.map((x) => x.fps.toFixed(1)));
  assert.equal(res[2].calls, 102); assert.equal(res[0].tris, 5000);
  assert.ok(res.some((x) => x.worst === 300), 'verste bilde fanges');
  assert.ok(res[0].n < 5 * 50 && res[0].n > 5 * 50 - 100, 'de første 1,5 s teller ikke');
  assert.equal(r.feed(20).event, null, 'ferdig: ingen flere hendelser');
  const t = tableText('stue', res, { version: '9.9' }); assert.ok(t.includes('Fps-runde stue v9.9') && t.includes('fps') && t.includes('Dom:') && t.split('\n').length === 5);
  const s = createRunner(); s.start(plan); s.feed(16); assert.equal(s.stop().length, 0); assert.equal(s.active, false);
}

// dom: GPU-bundet eller ikke
const R = (id, fps, pr = 2) => ({ id, label: id, pr, fps, worst: 40, calls: 150, tris: 17000 });
assert.ok(verdict([R('lav', 40, 1), R('mid', 30, 1.5), R('hoy', 25, 2)]).startsWith('GPU-bundet'));
assert.ok(verdict([R('lav', 26, 1), R('hoy', 25, 2)]).startsWith('ikke fyllrate-bundet'));
assert.ok(verdict([R('lav', 26, 1), R('hoy', 25, 1)]).includes('1×-skjerm'));
assert.ok(verdict([R('lav', 26, 1), R('hoy', 25, 2), R('skyggeav', 33, 2), R('lys4', 25.5, 2)]).includes('skyggen koster') && verdict([R('lav', 26, 1), R('hoy', 25, 2), R('skyggeav', 33, 2), R('lys4', 25.5, 2)]).includes('lysantallet er ikke'));
assert.equal(verdict([]), 'for lite data');

// lagring og rapporttekst
{
  let all = {}; for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) all = saveRun(all, id, [R('lav', 30, 1), R('hoy', 25, 2)], '1.0');
  assert.equal(Object.keys(all).length, FPSRUN.keep); assert.ok(!all.a && all.g);
  assert.ok(reportText(all).includes('Fps-runde g v1.0')); assert.equal(reportText(null), ''); assert.equal(reportText({}), '');
}

// lysutvalg: 6 mot 4, ikke sola/omgivelse/himmel
{
  const L = [{ kind: 'dir', sun: true, visible: true, intensity: 3 }, { kind: 'ambient', visible: true, intensity: 1 }, { kind: 'hemisphere', visible: true, intensity: 1 }, { kind: 'point', visible: true, intensity: 30 }, { kind: 'spot', visible: true, intensity: 5 }, { kind: 'point', visible: true, intensity: 5 }];
  const off = pickLightsOff(L, 4); assert.equal(off.length, 2); assert.deepEqual(off, [3, 5], 'punktlys først, ikke sola/omgivelse');
  assert.deepEqual(pickLightsOff(L.slice(0, 4), 4), [], 'allerede 4 eller færre');
  assert.deepEqual(pickLightsOff([{ kind: 'ambient', visible: true, intensity: 1 }, { kind: 'dir', sun: true, visible: true, intensity: 1 }], 0), [], 'rører ikke sola og omgivelse');
  assert.equal(kindOfLight({ isPointLight: true }), 'point'); assert.equal(kindOfLight({}), 'other');
}

// startprøve: brettlasting og første 10 bilder, størst enkeltbilde
{
  const p = createStartProbe(); assert.equal(p.done, false); p.markLoad(812); p.markLoad(1);
  for (const ms of [349, 20, 18, 17, 16, 16, 17, 16, 16]) assert.equal(p.feed(ms), false);
  assert.equal(p.feed(16), true); assert.equal(p.done, true); p.feed(999);
  const s = p.summary(); assert.equal(s.loadMs, 812); assert.equal(s.frames, 10); assert.equal(s.worst, 349); assert.equal(s.worstAt, 1);
  assert.ok(p.line().includes('brettlasting 812 ms') && p.line().includes('størst 349 ms'));
}

// hekter i main.js: av som standard, ⚙ Admin med knapp, logging, ingen auto-kvalitet under runden, modul i index.html
const main = fs.readFileSync('./main.js', 'utf8'), html = fs.readFileSync('./index.html', 'utf8');
assert.ok(/fl\('fpsrunab', 'admin'/.test(main) && /sl\('fpsrunsec', 'admin'/.test(main), 'valg i SETTINGS, gruppe admin');
assert.ok(/id="bFpsRun"/.test(main) && /\$\('bFpsRun'\)\.onclick = \(\) => frunStart\(\)/.test(main), 'knapp (ikke tast)');
assert.ok(/logEv\('ytelse', `fps-runde/.test(main) && /startProbe\.line\(\)/.test(main), 'logEv ytelse');
assert.ok(/!menuOpen && !frun\.active \? autoQC\.decide/.test(main) && /!frun\.active \? lowP\.decide/.test(main), 'auto-oppløsning og lav profil står stille under runden');
assert.ok(/let frunSaved = null/.test(main) && /function frunRestore/.test(main), 'alt settes tilbake');
assert.ok(html.includes("'fpsrun_logic'") && html.includes("'fpsrun_view'"), 'moduler i files i index.html');
assert.ok(!/key\('.*fps-?runde/i.test(main), 'ingen tast nevnt');
// kortet og linjen
{
  class El { constructor() { this.style = {}; this.kids = new Map(); this.children = []; this.textContent = ''; this._h = ''; } set innerHTML(h) { this._h = h; } get innerHTML() { return this._h; } querySelector(q) { if (!this.kids.has(q)) this.kids.set(q, new El()); return this.kids.get(q); } remove() { this.gone = true; } }
  const body = { appendChild() {} }; const doc = { body, createElement: () => new El() };
  const { makeFpsRunView } = await import('./fpsrun_view.js');
  let stopped = 0; const v = makeFpsRunView({ doc, onStop: () => stopped++, text: (k) => k });
  assert.equal(v.barOn, false); v.showBar(); assert.equal(v.barOn, true); v.setBar('1/5'); v.hideBar(); assert.equal(v.barOn, false);
  v.showCard('tabell', 'Fps-runde'); assert.equal(v.cardOn, true); v.hideCard(); assert.equal(v.cardOn, false);
}
// R355: snitt per rom: riktig også etter mange økter (før: alltid 25), og nyere økter teller mest
{
  const { ROOM_FPS, addRoomFps, roomFps } = await import('./fpsrun_logic.js');
  for (const fps of [20, 25, 45, 60, 120]) { let q = null; for (let i = 0; i < 200; i++) q = addRoomFps(q, 3600, 3600 * 1000 / fps); assert.ok(Math.abs(roomFps(q) - fps) < 1e-6, `${fps} fps forblir ${fps}`); assert.ok(q.n <= ROOM_FPS.cap + 1e-6); }
  let q = null; for (let i = 0; i < 20; i++) q = addRoomFps(q, 3600, 3600 * 40); for (let i = 0; i < 20; i++) q = addRoomFps(q, 3600, 3600 * 1000 / 60); assert.ok(roomFps(q) > 57, 'nye målinger slår gjennom');
  assert.equal(roomFps(addRoomFps(null, 30, 500)), 0, 'for få bilder: vises ikke'); assert.deepEqual(addRoomFps({ n: 5, sum: 80 }, 0, 0), { n: 5, sum: 80 });
  const mj = fs.readFileSync('main.js', 'utf8'); assert.ok(/fpsRooms\[levelId\] = addRoomFps\(fpsRooms\[levelId\], perf\.n, perf\.sum\)/.test(mj) && !/20000 \* 40/.test(mj), 'main.js bruker ett felles tak');
}
console.log('OK test_fpsrun');

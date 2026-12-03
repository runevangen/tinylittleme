// node test_goalglance.mjs: R215 målblikk (ren logikk + kildesjekk)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepGlance, glanceYaw, newState, glanceOn, GG_HOLD_S, GG_SHOW_S, GG_MAX_YAW } from './goalglance_logic.js';
import { diffProfile } from './difficulty.js';
const dt = 1 / 60, base = { enabled: true, grab: true, speed: 0, onGround: true, input: false, play: true, climbing: false };
const run = (st, inp, s) => { const evs = [], ks = []; for (let i = 0; i < Math.round(s / dt); i++) { const e = stepGlance(st, inp, dt); if (e) evs.push(e); ks.push(st.k); } return { evs, ks }; };
// holder GREP stille: venter 2 s, så blikk, så tilbake av seg selv
{ const st = newState(); st.diff = 1; const a = run(st, base, GG_HOLD_S - 0.1); assert.deepEqual(a.evs, []); assert.equal(st.k, 0, 'ingen bevegelse før 2 s');
  const b = run(st, base, 0.3); assert.deepEqual(b.evs, ['inn']);
  const m = run(st, base, 1.5); assert.ok(st.k > 0.9, 'ute mot målet'); assert.ok(Math.abs(glanceYaw(st)) > 0.9 && Math.abs(glanceYaw(st)) <= 1);
  const c = run(st, base, GG_SHOW_S + 1); assert.deepEqual(c.evs, ['ut']); assert.ok(st.k < 0.001, 'tilbake'); assert.equal(glanceYaw(st), 0);
  let mx = 0; for (let i = 1; i < a.ks.length; i++) mx = Math.max(mx, Math.abs(a.ks[i] - a.ks[i - 1])); const all = [...a.ks, ...b.ks, ...m.ks, ...c.ks]; for (let i = 1; i < all.length; i++) mx = Math.max(mx, Math.abs(all[i] - all[i - 1])); assert.ok(mx < 0.06, `glatt (maks steg ${mx.toFixed(3)})`);
  assert.deepEqual(run(st, base, 4).evs, [], 'ingen ny start før GREP er sluppet'); st.latched || assert.fail(); run(st, { ...base, grab: false }, 0.1); assert.deepEqual(run(st, base, 2.2).evs, ['inn'], 'ny start etter slipp'); }
// beveger du deg: tilbake og avbrutt; teller starter på nytt
{ const st = newState(); st.diff = -2; run(st, base, 3); const r = run(st, { ...base, input: true }, 3); assert.deepEqual(r.evs, ['avbrutt']); assert.ok(st.k < 0.001, 'tilbake'); }
for (const x of [{ grab: false }, { input: true }, { speed: 2 }, { onGround: false }, { climbing: true }, { play: false }, { enabled: false }]) { const st = newState(); const r = run(st, { ...base, ...x }, 8); assert.deepEqual(r.evs, [], `ingen blikk: ${JSON.stringify(x)}`); assert.equal(st.k, 0); }
// aldri mer enn en halv omdreining; dreier ikke styringen (kun glanceYaw leses)
{ const st = newState(); st.k = 1; st.diff = 9; assert.equal(glanceYaw(st), GG_MAX_YAW); st.diff = -9; assert.equal(glanceYaw(st), -GG_MAX_YAW); }
// av på Ekspert, på på Nybegynner/Medium; valget kan slå av
assert.equal(diffProfile('beginner').goalGlance, true); assert.equal(diffProfile('medium').goalGlance, true); assert.equal(diffProfile('expert').goalGlance, false);
assert.equal(glanceOn(true, diffProfile('expert').goalGlance), false); assert.equal(glanceOn(true, diffProfile('medium').goalGlance), true); assert.equal(glanceOn(false, true), false);
// kilde
const html = readFileSync('./index.html', 'utf8'), main = readFileSync('./main.js', 'utf8'), txt = readFileSync('./settings_text.js', 'utf8');
assert.ok(html.includes("'goalglance_logic'"), 'i files');
assert.ok(/fl\('maalblikk', 'kamera'/.test(main) && main.includes("logEv('kamera', ggLog("), 'SETTINGS (Kamera) + logEv');
assert.ok(txt.includes('maalblikk:'), 'engelsk tekst');
assert.ok(!/cam\.yaw\s*[+-]?=[^=].*ggYaw/.test(main) && main.includes('const yawV = cam.yaw + ggYaw(ggSt)'), 'rører ikke cam.yaw');
console.log('goalglance-tester grønne');

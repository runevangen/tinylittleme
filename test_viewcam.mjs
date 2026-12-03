// node test_viewcam.mjs: R213 utsiktskamera (ren logikk + kildesjekk)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepView, viewExtra, newState, normLevel, VC_MAX, VC_MIN_H, VC_STILL_S } from './viewcam_logic.js';
const dt = 1 / 60, base = { level: 'light', height: 3, speed: 0, onGround: true, input: false, play: true };
const run = (st, inp, s) => { const ks = []; for (let i = 0; i < s / dt; i++) { stepView(st, inp, dt); ks.push(st.k); } return ks; };

// står stille høyt: trekker ut, glatt, innenfor fast grense
{ const st = newState(), ks = run(st, base, 8); assert.ok(ks[Math.floor(VC_STILL_S / dt) - 3] === 0, 'venter før den begynner');
  assert.ok(st.k > 0.95 && st.k <= 1, `ender ute (${st.k.toFixed(3)})`);
  let mx = 0; for (let i = 1; i < ks.length; i++) mx = Math.max(mx, Math.abs(ks[i] - ks[i - 1])); assert.ok(mx < 0.02, `myk overgang (maks steg ${mx.toFixed(4)})`);
  const x = viewExtra(st, 'full'); assert.ok(x.dist <= 1 + VC_MAX.full.dist + 1e-9 && x.pitch <= VC_MAX.full.pitch + 1e-9 && x.fov <= VC_MAX.full.fov + 1e-9, 'fast grense'); }
// går: kameraet beveger seg ALDRI (feiler hvis noe dras ut mens figuren går)
for (const walk of [{ speed: 3 }, { input: true }, { onGround: false }]) { const st = newState(), ks = run(st, { ...base, ...walk }, 10); assert.ok(ks.every((k) => k === 0), `ingen utsikt mens figuren går (${Object.keys(walk)})`); const x = viewExtra(st, 'full'); assert.deepEqual([x.dist, x.pitch, x.fov], [1, 0, 0]); }
// lavt: ingenting
{ const st = newState(); run(st, { ...base, height: VC_MIN_H - 0.1 }, 10); assert.equal(st.k, 0, 'under 2 enheter: ingen utsikt'); }
// beveger du deg: tilbake til vanlig, glatt og raskt
{ const st = newState(); run(st, base, 6); const ks = run(st, { ...base, input: true }, 3); assert.ok(st.k < 0.001, 'tilbake'); let mx = 0, p = 1; for (const k of ks) { mx = Math.max(mx, Math.abs(k - p)); p = k; } assert.ok(mx < 0.1, 'uten sprang'); }
// av/på
{ const st = newState(); run(st, { ...base, level: 'off' }, 8); assert.equal(st.k, 0, 'av: ingenting'); assert.equal(viewExtra(st, 'off').dist, 1); }
{ const a = newState(), b = newState(); run(a, { ...base, level: 'light' }, 8); run(b, { ...base, level: 'full' }, 8); assert.ok(viewExtra(b, 'full').dist > viewExtra(a, 'light').dist, 'full er sterkere enn lett'); }
assert.equal(normLevel('rart'), 'light', 'standard lett'); assert.equal(normLevel('off'), 'off');
// manuelt synsfelt: ingen fov-økning, men avstand beholdes
{ const st = newState(); run(st, base, 8); const x = viewExtra(st, 'light', { fovManual: true }); assert.equal(x.fov, 0); assert.ok(x.dist > 1); }
// hendelser til loggen: én 'inn' og én 'ut'
{ const st = newState(), ev = []; for (let i = 0; i < 600; i++) { const e = stepView(st, base, dt); if (e) ev.push(e); } for (let i = 0; i < 300; i++) { const e = stepView(st, { ...base, input: true }, dt); if (e) ev.push(e); } assert.deepEqual(ev, ['inn', 'ut']); }

// kilde: modul i files, SETTINGS (gruppe kamera), logEv, ingen yaw-endring
const html = readFileSync('./index.html', 'utf8'), main = readFileSync('./main.js', 'utf8'), txt = readFileSync('./settings_text.js', 'utf8');
assert.ok(html.includes("'viewcam_logic'"), 'i files i index.html');
assert.ok(/sl\('utsikt', 'kamera'/.test(main) && main.includes("logEv('kamera', vcLog("), 'SETTINGS (Kamera) + logEv');
assert.ok(txt.includes('utsikt:'), 'engelsk tekst');
assert.ok(!/cam\.yaw\s*[+-]?=[^=].*vcX/.test(main), 'utsikt rører ikke yaw');
console.log('viewcam-tester grønne');

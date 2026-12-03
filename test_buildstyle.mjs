// R219: Byggestil (buildstyle_logic.js, buildstyle_view.js): valg, hva som tegnes, treffflate, og at koden er delt av Brobygger og Byggeskolen.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './buildstyle_logic.js';
import { drawRealRod, drawSkelLine } from './buildstyle_view.js';

assert.deepEqual(L.BUILD_STYLES, ['both', 'bridge', 'skeleton']); assert.equal(L.DEFAULT_STYLE, 'both');
assert.equal(L.normStyle('xx'), 'both'); assert.equal(L.normStyle(undefined), 'both'); assert.equal(L.normStyle('bridge'), 'bridge');
assert.deepEqual(L.styleParts('both'), { plain: false, real: true, skel: true });
assert.deepEqual(L.styleParts('bridge'), { plain: true, real: false, skel: false });
assert.deepEqual(L.styleParts('skeleton'), { plain: false, real: false, skel: true });
for (const s of L.BUILD_STYLES) assert.deepEqual(L.styleParts(s, true), { plain: true, real: false, skel: false }, 'skjelettet skjules når PRØV kjører: ' + s);
assert.ok(L.nodeTouchPx(24, 0) >= L.MIN_TOUCH_PX, 'minst 44 px treffflate'); assert.ok(L.nodeTouchPx(24, 100) >= L.MIN_TOUCH_PX);
assert.ok(L.latticeCells(300, 10) > L.latticeCells(60, 10) && L.latticeCells(1e5, 10) <= 40 && L.latticeCells(1, 10) >= 1);
assert.ok(L.grainLines(14) > L.grainLines(5));
assert.ok(L.skelLineWidth(true) > L.skelLineWidth(false) && L.skelNodeRadius(false, true) > L.skelNodeRadius(false, false));
assert.equal(L.nodeFill({ fixed: false }, true, false), L.SKEL.node); assert.equal(L.nodeFill({ fixed: true }, true, false), L.SKEL.anchor); assert.equal(L.nodeFill({}, false, false), L.SKEL.bad); assert.equal(L.nodeFill({}, true, true), L.SKEL.nodeSel);

// tegnekall: telles mot et falskt canvas; en stav skal holde seg på få kall (ingen ny tegneflate, ingen eksplosjon i linjer)
const calls = []; const g = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { calls.push(k); }), set: (t, k, v) => { t[k] = v; return true; } });
for (const mat of ['steel', 'wood', 'rope']) { calls.length = 0; drawRealRod(g, { x: 0, y: 0 }, { x: 200, y: 40 }, 10, mat, '#888', false); assert.ok(calls.length > 6 && calls.length < 70, mat + ' tegnekall ' + calls.length); assert.ok(calls.filter((c) => c === 'stroke').length <= 8, mat + ' få stroke'); }
calls.length = 0; drawSkelLine(g, { x: 0, y: 0 }, { x: 50, y: 0 }, true, false); assert.ok(calls.includes('stroke'));

// delt kode og hekter
const gv = fs.readFileSync('grid_view.js', 'utf8'), bd = fs.readFileSync('build.js', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(gv.includes("from './buildstyle_logic.js'") && gv.includes('drawRealRod') && gv.includes('styleParts'), 'grid_view.js (delt av Brobygger og Byggeskolen) bruker Byggestil');
assert.ok(bd.includes('getBuildStyle') && main.includes("'tlm.buildstyle'") && main.includes('logEv(\'bygg\', `byggestil'), 'build.js og main.js kobler valget og logger');
for (const f of ['buildstyle_logic', 'buildstyle_view']) assert.ok(idx.includes(`'${f}'`), f + ' i files i index.html');
assert.ok(JSON.stringify(fs.readFileSync('settings_text.js', 'utf8')).includes('buildstyle:'), 'tekst for valget');
console.log('buildstyle ok');

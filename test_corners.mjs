// R221: hjørneknapper i byggeskjermen (corners_logic.js, corners_view.js): logikk, CSS-krav og at koden er delt av Brobygger og Byggeskolen.
// Ekte layout (iPhone 14 stående/liggende, ingen noder under knappene, berøring): node tools/live_corners.cjs (Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './corners_logic.js';
import { cornersCss, cornersMarkup } from './corners_view.js';

assert.ok(L.CORNER.touch >= 48);
assert.equal(L.cornersOn(true, true), true); assert.equal(L.cornersOn(undefined, true), true); assert.equal(L.cornersOn(false, true), false, 'valget av = dagens plassering'); assert.equal(L.cornersOn(true, false), false, 'bare i den forenklede skjermen');
assert.equal(L.gridAction({ gridOn: true }), 'dots'); assert.equal(L.gridAction({ gridOn: false }), 'snap');
assert.equal(L.gridState({ gridOn: true, dots: false, snap: true }), false); assert.equal(L.gridState({ gridOn: false, dots: false, snap: true }), true);
assert.equal(L.gridLabelKey(true), 'cnr.gridOn'); assert.equal(L.gridLabelKey(false), 'cnr.gridOff');
assert.match(L.gridLog('dots', true), /rutenett punkter på/); assert.match(L.gridLog('snap', false), /snap av/);
const r = { x: 10, y: 10, w: 48, h: 48 };
assert.equal(L.coversPoint(r, { x: 30, y: 30 }), true); assert.equal(L.coversPoint(r, { x: 100, y: 30 }), false); assert.equal(L.coversPoint(r, { x: 62, y: 30 }), true, 'margin');
assert.deepEqual(L.coveredPoints([r], [{ x: 30, y: 30 }, { x: 300, y: 300 }]).length, 1);
assert.equal(L.tooSmall([{ w: 40, h: 48 }, { w: 48, h: 48 }]).length, 1);

// CSS: zoom nede til venstre, de andre til høyre, ikke oppå brettet i stående (over materialraden); landskap bruker sidepanelene
const css = cornersCss();
assert.match(css, /\.zoom\{[^}]*left:calc\(var\(--bxl/); assert.match(css, /\.cnrgrid\{[^}]*right:/);
// R281: stående bunn eies av buildbot_view.js; her står bare liggende (alt etter første linje ligger i @media-blokken)
assert.ok(!/\.bxundo|\.bxgo|\.bxbot/.test(css), 'hjørnemodulen flytter ikke ANGRE/PRØV lenger'); assert.ok(css.indexOf('@media') < css.indexOf('.zoom'), 'zoom-reglene gjelder bare liggende');
assert.ok(!css.includes('[data-bx="dots"]'), 'R282: RUTENETT ligger i ⋯ (hjørneknappen er skjult i liggende med sidepaneler)');
{ const land = fs.readFileSync('buildux_land_view.js', 'utf8'); assert.ok(land.includes('#bld.bux.bxland .cnrgrid,#bld.bux.bxland .bux .bxgear{display:none!important}'), 'R282: RUTENETT og ⚙ ligger i ⋯ i liggende'); }
assert.ok(cornersMarkup().includes('data-cn="grid"'));

// i18n på begge språk, innstilling, tekst, delt kode, modul i index.html
const i18n = fs.readFileSync('i18n.js', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), bd = fs.readFileSync('build.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8');
for (const k of ['cnr.gridOn', 'cnr.gridOff', 'cnr.gridAria']) assert.equal((i18n.match(new RegExp("'" + k.replace('.', '\\.') + "'", 'g')) || []).length, 2, k + ' på norsk og engelsk');
assert.match(main, /fl\('buildcorners', 'spill'/); assert.match(main, /getCorners: \(\) => buildCorners/); assert.match(st, /buildcorners:/);
assert.match(idx, /'corners_logic', 'corners_view'/);
assert.match(bd, /createCorners\(/); assert.match(bd, /cornersCss\(\)/); assert.match(bd, /cnr\.sync\(\)/);
assert.ok(!/ctrl|Tab|tast/i.test(cornersCss() + cornersMarkup()), 'ingen taster nevnt');
const ux = fs.readFileSync('buildux_view.js', 'utf8'); assert.ok(ux.includes('bxundo') && ux.includes('bxgo'), 'ANGRE og PRØV gjenbrukes (ikke duplisert)');
console.log('test_corners: ok');
import('./corners_logic.js').then((M) => { assert.ok(M.cornerReserve(false) > M.cornerReserve(true));  });

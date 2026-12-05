// R231: byggeskjermen mot synlig viewport, trykkdiagnose og Trykkjustering (build_viewport_logic.js, build_viewport_view.js).
// Ekte layout (iPhone 14 stående/liggende med emulert viewport-avvik): node tools/live_viewport.cjs (Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as L from './build_viewport_logic.js';

// vpBox: synlig viewport vinner, avvik regnes ut
let b = L.vpBox({ w: 390, h: 844 }, { width: 390, height: 844, offsetTop: 0, offsetLeft: 0 }); assert.equal(b.skew, 0); assert.equal(L.isSkewed(b), false);
b = L.vpBox({ w: 390, h: 844 }, { width: 390, height: 797, offsetTop: 47, offsetLeft: 0 }); assert.equal(b.height, 797); assert.equal(b.top, 47); assert.equal(L.isSkewed(b), true); assert.match(L.boxCss(b), /top:47px;left:0px;width:390px;height:797px/);
b = L.vpBox({ w: 390, h: 844 }, null); assert.deepEqual([b.width, b.height, b.vv], [390, 844, false]);
assert.equal(L.vpBox({ w: 390, h: 844 }, { width: 0, height: 0 }).height, 844, 'ugyldig vv faller tilbake');

// justering: begrenset, ikke for mus
assert.equal(L.normAdj(-42), -42); assert.equal(L.normAdj(-500), -80); assert.equal(L.normAdj('x'), 0); assert.equal(L.adjustY(100, -42), 58);
assert.equal(L.adjustOn(0, 'touch'), false); assert.equal(L.adjustOn(-42, 'touch'), true); assert.equal(L.adjustOn(-42, 'mouse'), false);

// nearMiss: under en knapp innenfor 70 px = for lavt; på knappen = ingen; til siden/for langt = ingen
const rects = [{ x: 100, y: 700, w: 60, h: 48, id: 'try' }];
assert.deepEqual(L.nearMiss(120, 790, rects), { dy: 42, id: 'try' });
assert.equal(L.nearMiss(120, 720, rects), null); assert.equal(L.nearMiss(300, 790, rects), null); assert.equal(L.nearMiss(120, 900, rects), null); assert.equal(L.nearMiss(120, 690, rects), null, 'over knappen er ikke «for lavt»');
assert.equal(L.nearMiss(120, 790, [{ x: 100, y: 700, w: 0, h: 0 }]), null);
assert.match(L.missLine({ dy: 42, id: 'try' }, { ih: 844, vh: 797, vt: 47, vp: 47, sy: 0, sh: 844 }), /trykk-forskyvning dy=42 .*innerHeight=844 vv\.h=797 vv\.offsetTop=47 vv\.pageTop=47 scrollY=0 screen\.h=844/);

// diagnose: logging begrenses, linja til rapporten har median og avvik
const d = L.createDiag(); let logged = 0; for (let i = 0; i < 40; i++) { d.tap(); if (d.miss({ dy: 40 + (i % 5) }, { ih: 844, vh: 797, vt: 47, vp: 47, sy: 0, sh: 844 })) logged++; }
assert.equal(logged, L.VP.logCap + 3, 'de første loggføres, så hver tiende (20, 30, 40)'); const st = d.stats(); assert.equal(st.misses, 40); assert.ok(st.median >= 40 && st.max === 44);
assert.match(d.line(-42, L.vpBox({ w: 390, h: 844 }, { width: 390, height: 797, offsetTop: 47 })), /for lavt under knapp: 40.*trykkjustering -42 px.*avvik 47 px.*scrollY 0/);
assert.match(L.createDiag().line(0), /for lavt under knapp: 0/);

// kobling: delt kode, innstilling i Admin, rapport, modul i index.html, ingen taster nevnt
const bd = fs.readFileSync('build.js', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), view = fs.readFileSync('build_viewport_view.js', 'utf8'), su = fs.readFileSync('settings_util.js', 'utf8'), stx = fs.readFileSync('settings_text.js', 'utf8');
assert.match(bd, /createViewportGuard\(/); assert.match(bd, /vpg\.attach\(\)/); assert.match(bd, /vpg\.detach\(\)/); assert.match(bd, /vpg\.sync\(\)/); assert.match(bd, /vpg\.adjY\(e\)/);
assert.match(main, /rg\('buildtapadj', 'admin'/); assert.match(main, /getTapAdj: \(\) => buildTapAdj/); assert.match(main, /buildTap:/); assert.match(su, /info\.buildTap/); assert.match(stx, /buildtapadj:/);
assert.match(idx, /'build_viewport_logic', 'build_viewport_view'/);
assert.match(view, /visualViewport/); assert.match(view, /scrollTo\(0, 0\)/); assert.ok(!/innerHeight\s*[-+*]/.test(view), 'ingen plassering fra innerHeight alene');
assert.match(fs.readFileSync('changes_data.js', 'utf8'), /r231-trykk-byggeskjerm/);
console.log('test_buildviewport: ok');

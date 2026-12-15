// R253: staver som gjenstander (pilot sted 8): planer (blyant, jernlist, snor), tegnebudsjett, SVG-ikoner, delt kode, valg og at fysikk/pris/kode er urørt.
// Ekte FPS og følelse: testes på iPhone (ingen GPU i testmiljøet); her bevises budsjettet statisk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OBJ, objOn, isObjMat, objThick, pencilPlan, rulerPlan, objPlan, ropeLayers, objIconSvg } from './bygg_obj_logic.js';
import { realOn } from './bygg_real_logic.js';
const read = (f) => fs.readFileSync(f, 'utf8');
assert.equal(objOn({ on: true, real: true }), true); assert.equal(objOn({ on: false, real: true }), false); assert.equal(objOn({ on: true, real: false }), false, 'bare der virkeligheten er på (sted 8)');
assert.ok(isObjMat('wood') && isObjMat('steel') && isObjMat('rope') && !isObjMat('cable'));
assert.equal(objThick(2), OBJ.minThick); assert.equal(objThick(20), 20);
// blyant: viskelær (rosa), tvinge, gul kropp, tresatt kjegle, grafitt; spissen peker mot +x og ligger helt til slutt
for (const [L, t] of [[200, 16], [60, 14], [24, 8], [400, 20]]) {
  const p = pencilPlan(L, t), fills = p.map((s) => s.fill);
  for (const c of ['#ec8fa5', '#b5bcc6', '#f7d94f', '#efcf9f', '#34343a']) assert.ok(fills.includes(c), `blyant ${L}: ${c}`);
  assert.ok(p.length <= OBJ.maxShapes, `blyant ${L} innenfor budsjett (${p.length})`);
  const xs = p.flatMap((s) => (s.pts || []).map((q) => q[0])); assert.ok(Math.min(...xs) >= -1e-9 && Math.max(...xs) <= L + 1e-9 && Math.max(...xs) === L, 'planen ligger langs staven og spissen er i enden');
  const lead = p.find((s) => s.fill === '#34343a'), eraser = p.find((s) => s.fill === '#ec8fa5'); assert.ok(Math.max(...eraser.pts.map((q) => q[0])) < Math.min(...lead.pts.map((q) => q[0])), 'viskelæret er bak spissen');
  const tipW = Math.max(...lead.pts.map((q) => Math.abs(q[1]))); assert.ok(tipW <= t / 2, 'spissen er ikke bredere enn staven');
}
// spiss og viskelær skaleres ikke stygt: begrenset av både tykkelse og lengde
{ const long = pencilPlan(1000, 16), short = pencilPlan(60, 16), len = (p, c) => { const s = p.find((q) => q.fill === c), x = s.pts.map((q) => q[0]); return Math.max(...x) - Math.min(...x); };
  assert.ok(Math.abs(len(long, '#efcf9f') - len(short, '#efcf9f')) <= 16 * 1.25, 'lang og kort blyant har omtrent lik spiss'); assert.ok(len(short, '#efcf9f') < 60 * 0.23); }
// jernlist: grå, blank kant, tegnmerker (hver femte lengre), hull i enden når lang nok
for (const [L, t] of [[200, 16], [40, 10], [500, 18]]) {
  const p = rulerPlan(L, t), ticks = p.find((s) => s.k === 'lines'); assert.ok(p.length <= OBJ.maxShapes, `jernlist ${L} innenfor budsjett`);
  assert.ok(ticks.segs.length > 3, 'tegnmerker'); const lens = new Set(ticks.segs.map((q) => Math.round(Math.abs(q[3] - q[1])))); assert.ok(lens.size >= 2, 'hver femte merke er lengre');
  assert.equal(p.some((s) => s.k === 'circle'), L > t * 3.2, 'hull bare på lange nok lister'); assert.ok(p.some((s) => s.fill === '#d3dce6'), 'blank kant');
  for (const q of ticks.segs) assert.ok(q[0] >= 0 && q[0] <= L, 'merkene ligger på lista');
}
assert.deepEqual(objPlan('rope', 100, 10), [], 'tau tegnes som lag langs kurven'); assert.ok(objPlan('wood', 100, 10).length && objPlan('steel', 100, 10).length);
// snor: fire lag (kant, tau, to flettestriper), stripene er stiplet og forskjøvet
{ const l = ropeLayers(12); assert.equal(l.length, 4); assert.ok(l[0].lw > l[1].lw && !l[0].dash && !l[1].dash && l[2].dash && l[3].dash); assert.notEqual(l[2].off, l[3].off); assert.ok(l[2].oy !== l[3].oy); }
// SVG-miniatyr: samme plan som på byggeflaten; kabel og ukjent gir null
for (const m of ['wood', 'steel', 'rope']) { const s = objIconSvg(m); assert.match(s, /^<svg [^>]*viewBox="0 0 38 14"/); assert.ok(s.endsWith('</svg>')); assert.ok(!/NaN|undefined/.test(s), `${m} ikon uten NaN`); assert.ok(s.length < 2200, `${m} ikon er liten`); }
assert.ok(objIconSvg('wood').includes('#ec8fa5') && objIconSvg('wood').includes('#f7d94f')); assert.ok(objIconSvg('steel').includes('#9eacbb')); assert.ok(objIconSvg('rope').includes('stroke-dasharray'));
assert.equal(objIconSvg('cable'), null); assert.equal(objIconSvg(null), null);
// R265: valget følger R251-stedene, som nå er alle steder i Byggeskolen (piloten var bare sted 8); av i ⚙ gir vanlig visning
const L8 = JSON.parse(read('levels/bygglab.level.json')), sites = L8.buildSites || L8.build.sites;
for (const s of sites) { assert.equal(objOn({ on: true, real: realOn({ on: true, site: s }) }), !!s.lab, `${s.id}`); assert.equal(objOn({ on: true, real: realOn({ on: false, site: s }) }), false, `${s.id}: av`); }
// fysikk, priser og koder urørt; ingen enkeltsted i visningskoden; delt kode og hekter
const strip = (x) => x.replace(/\/\/.*$/gm, '');
assert.ok(!/build_phys|build_materials|TLM1|rodPrice|GRID_MAT/.test(strip(read('bygg_obj_logic.js') + read('bygg_obj_view.js'))), 'ingen fysikk/pris/kode');
assert.ok(!/gradient|shadowBlur|createRadial|createLinear/i.test(strip(read('bygg_obj_logic.js') + read('bygg_obj_view.js'))), 'ingen skygger eller gradienter');
const gv = read('grid_view.js'), bld = read('build.js'), bux = read('buildux_view.js'), main = read('main.js'), idx = read('index.html');
assert.ok(!/lab8|materialer/.test(gv + bux + read('bygg_obj_view.js') + read('bygg_obj_logic.js')), 'nøkkelen står bare i REAL.keys');
assert.match(gv, /getObj\?\.\(\)[^\n]*drawObjRod/); assert.match(bld, /drawObjRod\(g2, a0, a1/); assert.match(bld, /drawObjRope/); assert.match(bux, /objIconSvg/);
for (const f of ['bygg_obj_logic', 'bygg_obj_view']) assert.ok(idx.includes(`'${f}'`), `${f} i files`);
assert.match(main, /fl\('buildobj', 'spill'[^\n]*, true, \(\) => buildObj/); assert.match(main, /getObj: \(\) => buildObj/); assert.match(bld, /logEv\('bygg', `R253: staver som gjenstander/);
assert.match(read('settings_util.js'), /'buildobj'/); assert.match(read('settings_text.js'), /buildobj:/); assert.match(read('docs/INNSTILLINGER.md'), /buildobj/);
assert.ok(read('changes_data.js').includes("id: 'r253-staver-gjenstander'") && read('changes_text.js').includes("'r253-staver-gjenstander'"));
console.log('test_bygg_obj grønn');

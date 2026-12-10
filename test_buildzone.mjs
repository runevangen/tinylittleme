// R242: faste soner i liggende byggeskjerm (buildzone_logic.js): ingen overlapp (8 px), trykkflater >= 44 px, alt innenfor skjermen, byggende og under prøven,
// iPhone 14 (844x390) og iPhone 14 Pro Max (932x430), med og uten sikre kanter. Og at CSS-en dekker alle soner og ikke gjelder stående.
import assert from 'node:assert/strict';
import { zoneRects, checkZones, zoneCss, zonesFor, ZONE, ZONE_SEL } from './buildzone_logic.js';
import { readFileSync } from 'node:fs';
for (const [w, h] of [[844, 390], [932, 430], [896, 414]]) for (const ins of [{}, { insetL: 47, insetR: 47, insetT: 0, insetB: 21 }]) for (const sim of [false, true]) {
  const o = { w, h, ...ins }, r = zoneRects(o), bad = checkZones(r, o, sim);
  assert.deepEqual(bad, { overlap: [], small: [], outside: [] }, `${w}x${h} ${JSON.stringify(ins)} sim=${sim}: ${JSON.stringify(bad)}`);
}
const o = { w: 844, h: 390 }, r = zoneRects(o);
assert.ok(r.back.x < r.plate.x && r.try.x > r.plate.x + r.plate.w, 'venstre kolonne, midtre topp, høyre kolonne');
assert.ok(r.name.y >= r.plate.y + r.plate.h + ZONE.gap, 'navnet i egen linje under kostnadsboksen');
assert.ok(r.tpl.y + r.tpl.h <= r.hint.y, 'MALER ligger utenfor kostnadsboksen og hinttekst-sonen');
assert.ok(r.lhint.h <= 48 && r.lhint.w <= 150, 'VIS LØSNING er en liten knapp, ikke en stripe');
assert.ok(Object.keys(zonesFor(r, true)).includes('slow') && !Object.keys(zonesFor(r, true)).includes('wood') && !Object.keys(zonesFor(r, false)).includes('pause'), 'SLOW/PAUSE bare under prøven, materialer bare ved bygging');
assert.ok(ZONE_SEL.hint.includes('.lhsteps'), 'steg-linja (R243) ligger i samme sone som hjelpelinja: ingen ny overlapp');
const css = zoneCss(r, o);
assert.ok(css.includes('.lhsteps'), 'CSS for steg-linja');
for (const k of Object.keys(r)) assert.ok(ZONE_SEL[k] && css.includes(ZONE_SEL[k].split(',')[0]), `CSS for ${k}`);
assert.ok(css.split('\n').every((l) => l.startsWith('#bld.bux.bxland ')), 'bare liggende');
assert.ok(/buildzone_logic/.test(readFileSync('index.html', 'utf8')) && /buildzone_view/.test(readFileSync('index.html', 'utf8')), 'modulene ligger i files i index.html');
console.log('test_buildzone ok');

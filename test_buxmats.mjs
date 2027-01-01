// node test_buxmats.mjs: R252, materialknappene i byggeskjermen viser bare det stedet tillater; KABEL har egen knapp der den er tillatt (Hengebro, lab10).
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { shownMats, matSlots, matRejectInfo, BUX_VIEW_MATS, BUX, matInfo } from './buildux_logic.js';
import { allowedMats } from './grid_logic.js';
const sites = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8')).build.sites;
const by = (k) => sites.find((s) => s.lab?.key === k);
const henge = by('henge'), mat8 = by('materialer');
assert.ok(henge && mat8, 'sted 10 og sted 8 finnes');
assert.deepEqual(shownMats(allowedMats(henge, true)), ['wood', 'rope', 'cable'], 'sted 10: tau er med som felle (R451), kabel må til');
assert.deepEqual(shownMats(allowedMats(henge, false)), ['wood', 'rope'], 'kabel av i ⚙: ingen kabelknapp');
assert.deepEqual(shownMats(allowedMats(mat8, true)), ['wood', 'steel', 'rope'], 'sted 8: tre, stål og tau som før');
assert.deepEqual(matSlots(allowedMats(henge, true)), { wood: 1, rope: 2, cable: 3 });
let noCable = 0;
for (const s of sites) { const a = shownMats(allowedMats(s, true)); if (!s.grid?.cable) { noCable++; assert.ok(!a.includes('cable'), s.lab?.key + ' har ikke kabel'); } assert.ok(a.length >= 1, s.lab?.key + ' har minst ett materiale'); }
assert.ok(noCable >= 1, 'minst ett sted uten kabel');
assert.equal(BUX.mats.length, 3, 'BUX.mats uendret'); assert.ok(BUX_VIEW_MATS[3].id === 'cable' && matInfo('cable').price > 0); assert.ok(BUX_VIEW_MATS.length === 5 && BUX_VIEW_MATS[4].id === 'spring' && matInfo('spring').price > 0, 'R440: fjær sist'); for (const s of sites) assert.ok(!shownMats(allowedMats(s, true)).includes('spring'), s.lab?.key + ' har ikke fjær');
const r = matRejectInfo('steel', allowedMats(henge, true)); assert.equal(r.key, 'bux.matNo'); assert.ok(r.log.includes('steel') && r.log.includes('cable'));
const src = fs.readFileSync(new URL('./buildux_view.js', import.meta.url), 'utf8'); assert.ok(src.includes("logEv('material_avvist'") && src.includes('cable: () => pickM'), 'avvisning logges og kabel har handler');
console.log('test_buxmats ok');

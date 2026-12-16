// R280: én rad nederst i byggeskjermen og stripen under prøven (ren logikk og CSS-tekst; node)
import assert from 'node:assert/strict';
import { ONEROW, onerowOn, onerowReserve, onerowCss } from './onerow_view.js';
import { cornerReserve } from './corners_logic.js';
import { OBJ, stripeOf } from './bygg_obj_logic.js';

assert.equal(onerowOn({ setting: true, cnr: true, land: false, sidePanels: false }), true, 'stående med ny skjerm: på');
assert.equal(onerowOn({ setting: undefined, cnr: true, land: false, sidePanels: false }), true, 'standard på');
assert.equal(onerowOn({ setting: false, cnr: true, land: false, sidePanels: false }), false, 'valget av');
assert.equal(onerowOn({ setting: true, cnr: false, land: false, sidePanels: false }), false, 'uten hjørneknapper/ny skjerm: av');
assert.equal(onerowOn({ setting: true, cnr: true, land: true, sidePanels: false }), false, 'liggende: uendret');
assert.equal(onerowOn({ setting: true, cnr: true, land: false, sidePanels: true }), false, 'sidepaneler: uendret');
assert.ok(onerowReserve() < cornerReserve(false) - 60, 'bunnen tar mye mindre plass enn hjørnekolonnen');
assert.ok(onerowReserve() >= ONEROW.cost + ONEROW.row, 'plass til kostnadslinje og rad');
assert.ok(ONEROW.row >= 48 && ONEROW.undo >= 48, 'knappene er minst 48 px');
const css = onerowCss();
for (const s of ['.zoom', '.cnrgrid', '.bfam', '[data-bx="dots"]', '.selbar', '.sim']) assert.ok(css.includes(s), `CSS dekker ${s}`);
assert.ok(!css.includes('@media'), 'liggende røres ikke');
assert.equal(OBJ.stripe, true, 'stripen er på');
assert.equal(stripeOf(0.1, 12), 0, 'slapp: ingen stripe');
assert.ok(stripeOf(0.5, 12) > 0 && stripeOf(1, 12) > stripeOf(0.5, 12), 'tykkere nær brudd');
assert.ok(stripeOf(1, 12) < 12 * 0.5, 'stripen er tynnere enn gjenstanden');
assert.equal(stripeOf(NaN, 12), 0);
console.log('test_onerow: ok');

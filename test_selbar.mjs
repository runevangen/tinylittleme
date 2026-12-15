// R276: fast valglinje i byggeskjermen. Plassene regnes ut i selbarSlots (ren logikk); CSS-en flytter de eksisterende knappene dit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SELBAR, selbarSlots, selbarCss } from './selbar_view.js';

// iPhone 14: zoom slutter på x=58, PRØV starter på x=304; raden står over kostnadslinjen (y=488)
const free = { l: 58, r: 304 }, all = selbarSlots({ role: true, swap: true, copy: true, del: true }, free, 488);
assert.deepEqual(all.keys, ['role', 'swap', 'copy', 'del'], 'fast rekkefølge: rolle, stål, kopier, slett');
assert.equal(all.y, 488);
for (const k of all.keys) { assert.ok(all[k].x >= free.l && all[k].x + all[k].w <= free.r, `${k} ligger mellom zoom og PRØV`); assert.ok(all[k].w >= SELBAR.min, `${k} er bred nok til å treffe`); }
for (let i = 1; i < all.keys.length; i++) { const a = all[all.keys[i - 1]], b = all[all.keys[i]]; assert.ok(b.x >= a.x + a.w, 'knappene overlapper ikke'); }
assert.ok(all.role.w > all.swap.w && all.swap.w > all.del.w, 'GULV/BJELKE er bredest, så stål, så kopier og slett');

// færre knapper: samme rad, større knapper (høyst max per enhet), fortsatt midtstilt
const two = selbarSlots({ role: false, swap: false, copy: true, del: true }, free, 488);
assert.deepEqual(two.keys, ['copy', 'del']); assert.equal(two.copy.w, SELBAR.max);
const mid = (two.copy.x + two.del.x + two.del.w) / 2; assert.ok(Math.abs(mid - (free.l + free.r) / 2) <= 1, 'midtstilt i det ledige feltet');
assert.equal(selbarSlots({}, free, 488), null, 'ingenting å vise: ingen rad');
// samme valg gir samme plass hver gang
assert.deepEqual(selbarSlots({ role: true, swap: true, copy: true, del: true }, free, 488), all);
// smal skjerm: knappene blir aldri smalere enn min
const smal = selbarSlots({ role: true, swap: true, copy: true, del: true }, { l: 58, r: 240 }, 400); assert.ok(smal.del.w >= SELBAR.min);

// CSS: de fire eksisterende knappene flyttes (ingen nye knapper), og kostnadsteksten byttes ut mens noe er valgt
const css = selbarCss();
for (const s of ['.rolebtn.show', '.gsw.show', '.bxcopy.show', '.bxdel.show']) assert.ok(css.includes('#bld.selbar ' + s) || css.includes('#bld.selbar .bux ' + s), `${s} flyttes til raden`);
assert.ok(css.includes('.sbtxt') && css.includes('.bxct'), 'kostnadslinjen viser det valgte');
// koblet inn i delt kode (R101): build.js, ikke i enkeltbrett; modulen lastes av index.html
const b = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8');
assert.ok(b.includes("from './selbar_view.js'") && b.includes('selStep()'), 'build.js bruker valglinjen');
assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'selbar_view'"), 'selbar_view ligger i files');
// R278: trykk på den valgte staven en gang til bytter gulv <-> bjelke (delt kode, ikke i enkeltbrett)
const ux = fs.readFileSync(new URL('./buildux_view.js', import.meta.url), 'utf8'), gv = fs.readFileSync(new URL('./grid_view.js', import.meta.url), 'utf8');
assert.ok(/grid\.selRod === id && ctx\.rodAgain\?\.\(id\)/.test(ux) && /selRod === rod\.id && ctx\.rodAgain\?\.\(rod\.id\)/.test(gv), 'begge trykk-veiene spør rodAgain');
assert.ok(/function rodAgain\(id\)/.test(b) && b.includes("T('role.cantRope')") && b.includes('roleToggle()'), 'rodAgain bytter rolle eller sier fra');
console.log('test_selbar: ok');

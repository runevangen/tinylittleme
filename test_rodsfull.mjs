// R283 (fra Rune): tom for staver gir tips om lange staver; «⚑ Meld feil» sender til Claude i samme trykk.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { tl } from './i18n.js';
const ux = readFileSync('./buildux_view.js', 'utf8'), main = readFileSync('./main.js', 'utf8');
for (const l of ['nb', 'en']) {
  const T = (k, v) => tl(l, k, v);
  const t = T('grid.err.rods', { max: 3, n: '5,25' });
  assert.ok(/3/.test(t) && !/\{max\}/.test(t), `${l}: stavtallet står i beskjeden: ${t}`);
  assert.ok(l === 'nb' ? /lang stav/.test(t) : /long rod/.test(t), `${l}: tipset om lang stav: ${t}`);
  assert.ok(/Claude/.test(T('fq.mark')), `${l}: Meld feil-knappen sier at den sender til Claude`);
}
assert.ok(/function errTxt\(why\)[\s\S]{0,200}why === 'rods'[\s\S]{0,80}rodsFlash\(\)/.test(ux), 'tom for staver: telleren blinker');
assert.ok(/g\.why !== 'rods' \? T\('bg\.cant'/.test(ux), 'med festehjelp på: stavtipset vises i stedet for «kan ikke festes her»');
assert.ok(!/ghostText[\s\S]{0,300}errTxt\(/.test(ux), 'spøkelsesteksten (hvert bilde) logger og blinker ikke');
const mark = main.slice(main.indexOf('if (b.dataset.mark)'), main.indexOf('if (b.dataset.backlog)'));
assert.ok(/markHere\(txt, true\)/.test(mark) && /sendToClaude\(txt\)/.test(mark), 'Meld feil lagrer og sender');
assert.ok(/fq\.markedNoCode/.test(mark), 'uten tester-kode: lagret, og ber om koden');
console.log('stavtips og meld-og-send (R283) grønne');

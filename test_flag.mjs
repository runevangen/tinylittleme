// node test_flag.mjs: R71, ⚑ på alle skjermer (flag_logic.js): skjermvalg, når den flytende knappen vises, og at hektene finnes i index.html og main.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { screenOf, floatOn, FLAG_SCREENS } from './flag_logic.js';
import { formatReport } from './settings_util.js';

const cases = [
  [{}, 'spill'], [{ more: true }, 'meny'], [{ start: true }, 'start'], [{ start: true, pick: true }, 'brettvalg'], [{ building: true }, 'bygg'],
  [{ ov: true }, 'oversikt'], [{ win: true }, 'mal'], [{ intro: true }, 'intro'], [{ story: true, win: true }, 'historie'],
  [{ panel: true, building: true, start: true }, 'innstillinger'], [{ building: true, ov: true }, 'bygg'], [{ start: true, win: true }, 'start'],
];
for (const [s, id] of cases) assert.equal(screenOf(s).id, id, JSON.stringify(s));
assert.equal(screenOf({ building: true, buildSite: 'bro1' }).label, 'byggeskjerm (bro1)', 'byggested i etiketten');
assert.equal(screenOf({}).label, 'spill');
for (const id of FLAG_SCREENS) assert.ok(screenOf({ start: id === 'start' }).label, id);

// flytende ⚑: alle skjermer unntatt spill/meny med toppbånd (⚑ ligger i båndet) og innstillinger (⚑ i panelhodet)
for (const id of ['start', 'brettvalg', 'bygg', 'oversikt', 'mal', 'intro', 'historie']) {
  assert.ok(floatOn(id, { tbOn: true }), `${id}: flytende ⚑ også med toppbånd`);
  assert.ok(floatOn(id, { tbOn: false }), `${id}: flytende ⚑ uten toppbånd`);
  assert.ok(!floatOn(id, { qbtnOn: false }), `${id}: av når innstillingen er av`);
  assert.ok(!floatOn(id, { cinema: true }), `${id}: kinomodus skjuler`);
}
assert.ok(!floatOn('spill', { tbOn: true }) && floatOn('spill', { tbOn: false }), 'spill: som før (bånd eller flytende)');
assert.ok(!floatOn('meny', { tbOn: true }) && floatOn('meny', { tbOn: false }));
assert.ok(!floatOn('innstillinger', {}), 'panelet har egen ⚑ i hodet');
assert.ok(!floatOn('ukjent', {}));

// rapporten sier hvilken skjerm
const base = { version: '1', level: 'L', when: 'n', device: 'd', screen: '390×844 @3x', touch: true, fps: 'f', preset: 'p', clock: 1, points: 0, pos: [0, 0, 0], state: 's', stats: { saves: 0, respawns: 0, broken: 0, resets: 0, hard: 0 }, changed: [], marks: [], events: [] };
assert.match(formatReport({ ...base, where: 'byggeskjerm (bro1)' }), /Skjerm oppe: byggeskjerm \(bro1\)/);
assert.doesNotMatch(formatReport(base), /Skjerm oppe/);

// hektene
const idx = fs.readFileSync('./index.html', 'utf8'), main = fs.readFileSync('./main.js', 'utf8'), build = fs.readFileSync('./build.js', 'utf8');
assert.match(idx, /'flag_logic'/, 'flag_logic i files');
assert.match(idx, /html body\.flagscr #qbtn\{display:flex!important/, 'CSS for flytende ⚑');
assert.doesNotMatch(idx, /body\.ovview #qbtn/, 'oversikten skjuler ikke ⚑');
const z = (sel) => +(idx.match(new RegExp(sel + '[^}]*z-index:(\\d+)'))?.[1]);
const zq = Math.max(z('#qpop\\{'), +(idx.match(/#qpop\{z-index:(\d+)\}/)?.[1] || 0)), zb = +(idx.match(/body\.flagscr #qbtn\{[^}]*z-index:(\d+)/)[1]);
for (const [name, v] of [['#start', 9], ['#story', 9], ['#win', 8], ['#introsw', 8], ['#panel', 10]]) assert.ok(zb > v, `⚑-knappen over ${name}`);
assert.ok(zq > zb, '⚑-boksen over knappen og alle lag');
assert.match(main, /id="pFlag"/, '⚑ i ⚙-panelhodet'); assert.match(main, /where: currentScreen\(\)\.label/, 'rapporten har skjerm');
assert.match(main, /pointerdown[^\n]*#qbtn, #pFlag, #topband[^\n]*true\)/, 'lukkes ved trykk utenfor (capture)');
assert.match(build, /body\.flagscr #bld \.bt\.top\{right:/, 'plass til ⚑ i byggeskjermens øverste rad');
assert.match(build, /tagName === 'INPUT'/, 'skriving i ⚑-boksen trigger ikke byggetaster');
console.log('flag ok');

// R225: SJEKKET i ⚑-boksen (flag_fixes.js), samme tilstand og tall som RETTELSER
{
  const { toggleCheck, applyUndone, boxRows, boxHtml, cleanIds } = await import('./flag_fixes.js');
  const { uncheckedCount, stateOf } = await import('./fixes_logic.js');
  const L = [{ id: 'a', at: '2026-01-01T10:00:00Z', message: 'A', version: '2.1', level: 'barnerom' }, { id: 'b', at: '2026-02-01T10:00:00Z', message: 'B <x>' }, { id: 'c', at: '2026-03-01T10:00:00Z', message: 'C', check: 'ok' }];
  assert.equal(uncheckedCount(L), 2);
  let t = toggleCheck(L, 'a', []);
  assert.equal(t.send, 'ok'); assert.equal(stateOf(t.list[0]), 'ok'); assert.equal(uncheckedCount(t.list), 1, 'tallet synker'); assert.equal(uncheckedCount(L), 2, 'original uendret');
  const t2 = toggleCheck(t.list, 'a', t.undone);
  assert.equal(t2.send, null); assert.equal(stateOf(t2.list[0]), 'ikke'); assert.equal(uncheckedCount(t2.list), 2, 'angre gir samme tall'); assert.deepEqual(t2.undone, ['a']);
  assert.deepEqual(toggleCheck(t2.list, 'a', t2.undone).undone, [], 'ny avkryssing fjerner angre-merket');
  assert.equal(stateOf(applyUndone([{ id: 'a', check: 'ok' }, { id: 'z', check: 'ok' }], ['a'])[0]), 'ikke', 'server-ok overstyres av lokal angring');
  assert.equal(stateOf(applyUndone([{ id: 'z', check: 'ok' }], ['a'])[0]), 'ok');
  assert.deepEqual(cleanIds('x'), []); assert.equal(toggleCheck(L, 'finnes-ikke', []).send, null);
  assert.deepEqual(boxRows(L).map((r) => r.id), ['b', 'a', 'c'], 'ikke sjekkede først');
  const T = (k, v) => ({ 'fx.box': `${v?.n} å sjekke`, 'fx.go': 'GÅ DIT', 'fx.checked': 'SJEKKET', 'fx.checkedUndo': 'SJEKKET · ANGRE' }[k] || k);
  const h = boxHtml(L, T, (x) => x);
  assert.ok(h.includes('data-fxck="a"') && h.includes('data-fxgo="a"') && !h.includes('data-fxgo="b"'), 'GÅ DIT bare med brett');
  assert.ok(h.includes('B &lt;x&gt;') && h.includes('SJEKKET · ANGRE') && h.includes('2 å sjekke'));
  const src = fs.readFileSync('./main.js', 'utf8'); assert.ok(src.includes("data.fxck") === false && src.includes('b.dataset.fxck') && src.includes('toggleInboxFix') && src.includes("from './flag_fixes.js'"), 'hektene i main.js');
  // sjekk -> angre -> hent på nytt -> sjekk i RETTELSER (samspill fetchFixes/refreshInbox/UNDO_KEY)
  {
    const { dropUndone } = await import('./flag_fixes.js');
    const server = [{ id: 'a', message: 'A' }, { id: 'b', message: 'B' }]; let undone = [];
    let box = toggleCheck(server, 'a', undone); undone = box.undone; server[0] = { ...server[0], check: 'ok' };   // sjekk: serveren får ok
    box = toggleCheck(box.list, 'a', undone); undone = box.undone;                                                // angre: bare lokalt
    assert.equal(uncheckedCount(box.list), 2);
    assert.equal(uncheckedCount(applyUndone(server, undone)), 2, 'meny (fetchFixes) og boks (refreshInbox) viser samme tall etter angre');
    undone = dropUndone(undone, 'a');                                                                               // sjekk i RETTELSER
    assert.equal(uncheckedCount(applyUndone(server, undone)), 1, 'sjekk i RETTELSER vinner over gammel angre');
  }
  assert.ok(/fixList = applyUndone\(got\.replies/.test(src) && src.includes('dropUndone(store.get(UNDO_KEY'), 'fetchFixes bruker applyUndone, RETTELSER fjerner angre');
  for (const k of ['fx.box', 'fx.go', 'fx.checked', 'fx.checkedUndo']) assert.ok(fs.readFileSync('./i18n.js', 'utf8').split(`'${k}'`).length >= 3, `${k} på norsk og engelsk`);
}
console.log('R225 ok');

// R232: faner MELD / RETTELSER i ⚑-boksen
{
  const { startTab, validTab, fixCounts, tabsHtml, maxBoxHeight, FLAG_TABS } = await import('./flag_tabs_logic.js');
  assert.deepEqual(FLAG_TABS, ['meld', 'fix']);
  assert.equal(startTab(''), 'meld'); assert.equal(startTab(undefined), 'meld'); assert.equal(startTab('fix'), 'fix'); assert.equal(validTab('x'), 'meld');
  const L = [{ id: 'a' }, { id: 'b', check: 'ok' }, { id: 'c', fresh: true }];
  assert.deepEqual(fixCounts(L), { unchecked: 2, unread: 1 }); assert.deepEqual(fixCounts(L, false), { unchecked: 0, unread: 0 }); assert.deepEqual(fixCounts(null), { unchecked: 0, unread: 0 });
  const T = (k, v) => ({ 'fq.tab.meld': 'MELD', 'fq.tab.fix': 'RETTELSER', 'fq.tab.unread': `${v?.n} nye` }[k] || k);
  const h = tabsHtml('meld', { unchecked: 2, unread: 1 }, T);
  assert.ok(h.includes('data-qtab="meld"') && h.includes('RETTELSER 2') && h.includes('class="qbadge"') && /class="on"[^>]*>MELD/.test(h) === false || h.includes('class="on">MELD'), 'faner med tall og merke');
  assert.ok(!tabsHtml('fix', { unchecked: 0, unread: 0 }, T).includes('qbadge') && tabsHtml('fix', { unchecked: 0, unread: 0 }, T).includes('>RETTELSER<'), 'ingen merke/tall når 0');
  assert.equal(maxBoxHeight(844, 54), 675); assert.ok(maxBoxHeight(390, 54) <= 390 * 0.8 && maxBoxHeight(100, 90) >= 160, 'liggende og minimum');
  const src = fs.readFileSync('./main.js', 'utf8'), idx2 = fs.readFileSync('./index.html', 'utf8');
  assert.ok(src.includes("from './flag_tabs_logic.js'") && src.includes('data-tab') === false || src.includes('b.dataset.qtab'), 'hektene i main.js');
  assert.ok(src.includes('id="qpmeld"') && src.includes('id="qpfix"') && src.includes('visualViewport'), 'to paneler og synlig skjerm');
  assert.ok(idx2.includes("'flag_tabs_logic'") && /#qpop \.qtabs button\{flex:1;min-height:44px/.test(idx2) && idx2.includes('#qpop .qpane{'), 'modul i files og 44 px faner med eget rullefelt');
  const i18n = fs.readFileSync('./i18n.js', 'utf8'); assert.equal((i18n.match(/'fq\.tab\.fix'/g) || []).length, 2, 'norsk og engelsk');
  assert.ok(src.includes("logEv('flagg', `fane ${qtab}`)"), 'logg');
  console.log('flag tabs ok');
}

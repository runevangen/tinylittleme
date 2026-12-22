// R351 (fra tester: Rune): si tidlig hvorfor tiny går runde på runde. Logikk (build_sackcap_logic.js), tekstene på norsk og engelsk,
// og at den er koblet inn i delt byggekode (build.js), innstillingen (main.js) og index.html.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SACKCAP, sackCapOn, sackCapText, sackCapAlpha, createSackCap, sackCapLine, sackCapScope } from './build_sackcap_logic.js';
import { SACK } from './build_sack_logic.js';
import { makeT } from './i18n.js';

// hvor den vises: Byggeskolen som standard (R227), alle brobrett på valg, aldri uten sekk-stigen
const lab = { scope: 'lab', lab: true, sack: true, grid: true, replay: false };
assert.equal(sackCapOn(lab), true, 'Bygglab-sted med sekk-stigen: forklaringen vises');
assert.equal(sackCapOn({ ...lab, lab: false, scope: undefined }), true, 'R361: vanlig brobrett som standard');
assert.equal(sackCapOn({ ...lab, lab: false, scope: 'lab' }), false, 'valget «Bare Byggeskolen»');
assert.equal(sackCapOn({ ...lab, lab: false, scope: 'all' }), true, 'valget «Alle brobrett»');
assert.equal(sackCapOn({ ...lab, scope: 'off' }), false, 'av');
assert.equal(sackCapOn({ ...lab, sack: false }), false, 'Sekken vokser av: ingen sekkrunder å forklare');
assert.equal(sackCapOn({ ...lab, grid: false }), false, 'klassisk bygg har ikke sekk-stigen');
assert.equal(sackCapOn({ ...lab, replay: true }), false, 'avspilling');
assert.equal(sackCapOn({ ...lab, scope: 'tull' }), true, 'ukjent verdi = standard (alle)'); assert.equal(sackCapScope('tull'), 'all'); assert.equal(sackCapScope('all'), 'all');
assert.equal(sackCapOn(), false);

// tekstene: antallet fra sekk-stigen, knappen PRØV/TRY (ikke taster), norsk og engelsk
for (const [lang, btn, of, held] of [['nb', 'PRØV', 'av', 'Holdt!'], ['en', 'TRY', 'of', 'It held!']]) {
  const { T } = makeT(() => lang);
  const intro = sackCapText(T, 'intro');
  assert.ok(intro.startsWith(btn + ':'), `${lang}: starten nevner knappen ${btn}: ${intro}`);
  assert.ok(intro.includes(String(SACK.max)), `${lang}: antallet runder (${SACK.max}) står i starten`);
  assert.ok(intro.includes(`1 ${of} ${SACK.max}`), `${lang}: «1 ${of} ${SACK.max}» som i rundene`);
  assert.ok(!/\{|\}/.test(intro), `${lang}: ingen tomme felt`);
  assert.ok(!/tast|key|\bB\b|Enter|mellomrom|space/i.test(intro), `${lang}: ingen taster`);
  assert.ok(intro.length <= 140, `${lang}: kort (${intro.length} tegn)`);
  for (let lv = 1; lv <= SACK.max; lv++) {
    const name = T('sack.lv.' + lv), nx = sackCapText(T, 'next', { lv, name });
    assert.ok(nx.startsWith(held), `${lang}: overgangen sier at broen holdt: ${nx}`);
    assert.ok(nx.includes(name) && nx.includes(`${lv} ${of} ${SACK.max}`), `${lang}: navn og «${lv} ${of} ${SACK.max}»: ${nx}`);
    assert.ok(!/\{|\}/.test(nx) && nx.length <= 80, `${lang}: kort og hel: ${nx}`);
  }
}
assert.notEqual(makeT(() => 'nb').T('sack.intro'), makeT(() => 'en').T('sack.intro'), 'egen engelsk tekst');

// synlighet: myk inn og ut, aldri over 1, null etter tiden
assert.equal(sackCapAlpha(0, 4), 0); assert.equal(sackCapAlpha(2, 4), 1); assert.equal(sackCapAlpha(4, 4), 0); assert.equal(sackCapAlpha(-1, 4), 0); assert.equal(sackCapAlpha(NaN, 4), 0);
assert.ok(sackCapAlpha(0.1, 4) > 0 && sackCapAlpha(0.1, 4) < 1 && sackCapAlpha(3.9, 4) > 0 && sackCapAlpha(3.9, 4) < 1, 'toner inn og ut');
let prev = 0, jumps = 0; for (let t = 0; t <= 4; t += 1 / 60) { const a = sackCapAlpha(t, 4); if (Math.abs(a - prev) > 0.06) jumps++; prev = a; } assert.equal(jumps, 0, 'ingen hopp i synligheten (60 bilder/s)');

// tilstanden: intro står lenger enn overgangen, blekner av seg selv (ingen sperre), hide() fjerner den
const c = createSackCap();
assert.equal(c.visible, false);
c.show('intro', 'a'); assert.equal(c.visible, true); assert.equal(c.kind, 'intro');
let s = c.tick(1); assert.equal(s.a, 1); assert.equal(s.text, 'a');
for (let i = 0; i < 60 * SACKCAP.introT; i++) c.tick(1 / 60); assert.equal(c.visible, false, 'introen blekner av seg selv');
assert.ok(SACKCAP.introT > SACKCAP.nextT && SACKCAP.introT >= 3.5 && SACKCAP.nextT >= 2.5, 'lenge nok til å lese');
c.show('next', 'b'); c.tick(0.5); assert.equal(c.text, 'b'); c.hide(); assert.equal(c.visible, false); assert.equal(c.tick(0.1).a, 0); assert.equal(c.shown, 2);
assert.match(sackCapLine('lab16', 'intro'), /^R351 sekkrundene forklart lab16: PRØV starter .*3 runder til/);
assert.match(sackCapLine('lab16', 'next', 2), /runde 2 av 3/);

// koblet inn i delt byggekode (alle Bygglab-steder), innstilling og index.html
const b = fs.readFileSync('build.js', 'utf8'), m = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(/import \{ sackCapOn, sackCapText, sackCapLine \} from '\.\/build_sackcap_logic\.js'/.test(b), 'build.js bruker logikken');
const start = b.slice(b.indexOf('function startSim()'), b.indexOf('const loadThe ='));
assert.ok(/sackCapV\.show\('intro'/.test(start) && /logEv\('bygg', sackCapLine\(active\.id, 'intro'/.test(start), 'PRØV: forklaringen før første runde, med logEv');
assert.ok(start.indexOf("sackCapV.show('intro'") > start.indexOf('sack = { lv: 0'), 'introen vises etter at sekk-stigen er satt opp (grid kjent)');
const ss = b.slice(b.indexOf('function sackStart('), b.indexOf('function sackStep('));
assert.ok(/sackCapV\.show\('next'/.test(ss) && /sackCapLine\(active\.id, 'next', lv/.test(ss), 'ny sekkrunde: overgangen, med logEv');
assert.ok(/else toast\(T\('sack\.next'/.test(ss), 'av: kort melding som før');
assert.ok(/function resetRunState\(why\) \{\n\s+camStop\(\);[^\n]*\n\s+sackCapV\.hide\(\);/.test(b), 'STOPP / ny prøve: teksten forsvinner');
assert.ok(/sackCapV\.tick\(dt\)/.test(b), 'blekner med byggeskjermens tid');
{ // update() må fortsatt kalle bounceFeed og liveUpdate (en kommentar midt på linja slo dem av en gang)
  const up = b.slice(b.indexOf('function update(dt, playing) {'), b.indexOf('near = enabled && playing', b.indexOf('function update(dt, playing) {')));
  const code = up.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  assert.ok(/sackCapV\.tick\(dt\)/.test(code) && /bounceFeed\(bw,/.test(code) && /liveUpdate\(dt, playing\)/.test(code), 'update(): sackCapV.tick, bounceFeed og liveUpdate kjøres (ikke kommentert bort)');
}
assert.ok(/root\.querySelector\('\.hint'\)/.test(fs.readFileSync('build_sackcap_view.js', 'utf8')), 'hintlinja skjules mens boksen synes');
assert.ok(/sl\('buildsackcap', 'spill'/.test(m) && /getSackCap: \(\) => buildSackCap/.test(m), 'innstilling i SETTINGS (Spill) og koblet til byggeskjermen');
assert.ok(/logEv\('bygg', `R351 forklar sekkrundene/.test(m), 'logEv når valget endres');
assert.ok(/'build_sackcap_logic', 'build_sackcap_view'/.test(idx), 'modulene står i files i index.html');
const v = fs.readFileSync('build_sackcap_view.js', 'utf8');
assert.ok(/pointer-events:none/.test(v), 'ingen sperre: teksten tar ikke imot trykk');

console.log('sackcap: ok');

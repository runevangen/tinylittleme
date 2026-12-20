// node test_hitch.mjs: R334, hakk i BETA 2. Ren logikk: målestatistikk og tak (build_hitch_logic.js), hakk-linja i rapporten,
// DOM bare når noe er endret (dom_write.js), og at bygget i verden regnet i biter (createSettler) gir nøyaktig samme resultat som før (settledPlaced).
import { register } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const H = await import('./build_hitch_logic.js');
const D = await import('./dom_write.js');
const BP = await import('./build_phys.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };

t('hitchStats teller lange bilder, nye shadere, geometrier og DOM', () => {
  const fr = [{ js: 4, prog: 0, geo: 0, mut: 2 }, { js: 40, prog: 0, geo: 3, mut: 10, ev: ['bygg: x'] }, { js: 120, prog: 2, geo: 0, mut: 0, kb: 48 }, { js: 5, comp: 1 }];
  const s = H.hitchStats(fr);
  assert.equal(s.n, 4); assert.equal(s.js33, 2); assert.equal(s.js50, 1); assert.equal(s.prog, 2); assert.equal(s.geo, 3); assert.equal(s.mut, 12); assert.equal(s.mutWorst, 10); assert.equal(s.comp, 1); assert.equal(s.kbWorst, 48);
  assert.ok(s.top[0].startsWith('120 ms JS, 2 nye shadere'), s.top[0]); assert.equal(s.top.length, 3, 'bildet med en kompilering er med');
  assert.equal(H.hitchStats([]).n, 0); assert.equal(H.hitchStats(null).jsWorst, 0);
});
t('checkHitchBudget finner brudd per scenario (PRØV med antall runder i navnet)', () => {
  assert.deepEqual(H.checkHitchBudget([{ scen: 'byggeskjerm i ro', js50: 0, geo: 0, prog: 0 }]), []);
  const bad = H.checkHitchBudget([{ scen: 'PRØV 3D-film (3 runder)', js50: 2, prog: 0 }, { scen: 'byggeskjerm i ro', js50: 0, geo: 4, prog: 0 }]);
  assert.equal(bad.length, 2, bad.join(' | ')); assert.ok(bad[0].includes('js50 2'));
  assert.deepEqual(H.checkHitchBudget([{ scen: 'ukjent', js50: 99 }]), []);
  assert.ok(H.HAKK.budget.PRØV.js50 === 0, 'PRØV: ingen bilder med over 50 ms JS (før R334: ett på 108–156 ms da bygget ble satt ut i verdenen)');
});
t('hakk-linja sier hvor tiden gikk og hva som skjedde', () => {
  const l = H.hitchLine({ ms: 130.4, js: 95, phase: 'byggeskjerm PRØV 3D-film', prog: 2, geo: 40, tex: 0, mut: 120, shaders: 71, calls: 53, near: ['bygg', 'vis løsning'] });
  assert.equal(l, '130 ms (JS 95 ms, mest JS) · byggeskjerm PRØV 3D-film · 2 nye shadere · 40 nye geometrier · 120 DOM · 71 shadere, 53 tegnekall · etter: bygg, vis løsning');
  assert.ok(H.hitchLine({ ms: 80, js: 10 }).includes('resten tegning/GPU'));
  assert.ok(H.hitchLine({ ms: 80 }).includes('JS ukjent'));
  assert.equal(H.hitchPhase({ build: true, sim: true, cine3d: true }), 'byggeskjerm PRØV 3D-film');
  assert.equal(H.hitchPhase({ build: true }), 'byggeskjerm'); assert.equal(H.hitchPhase({}), 'spill'); assert.equal(H.hitchPhase({ build: true, trans: true }), 'byggeskjerm overgang 3D');
  assert.equal(H.hitchPhase({ flag: true, build: true }), 'rapport (⚑) åpnes');
});
t('hakk logges fra 50 ms (før 90 ms), høyst hvert andre sekund, og som før når valget er av', () => {
  assert.equal(H.HAKK.logMs, 50);
  assert.ok(H.shouldLogHitch(60, 10, 0)); assert.ok(!H.shouldLogHitch(60, 10, 0, { on: false }), 'av = som før (over 90 ms)');
  assert.ok(H.shouldLogHitch(95, 10, 0, { on: false })); assert.ok(!H.shouldLogHitch(60, 10, 9)); assert.ok(!H.shouldLogHitch(4000, 10, 0), 'fanen i bakgrunnen');
});
t('dom_write skriver bare når verdien er ny', () => {
  let writes = 0;
  const el = { _t: '', get textContent() { return this._t; }, set textContent(v) { writes++; this._t = v; }, _a: {}, getAttribute(k) { return k in this._a ? this._a[k] : null; }, hasAttribute(k) { return k in this._a; }, setAttribute(k, v) { writes++; this._a[k] = String(v); }, removeAttribute(k) { writes++; delete this._a[k]; },
    _d: false, get disabled() { return this._d; }, set disabled(v) { writes++; this._d = !!v; }, classList: { s: new Set(), contains(c) { return this.s.has(c); }, add(c) { writes++; this.s.add(c); }, remove(c) { writes++; this.s.delete(c); } },
    style: { p: {}, getPropertyValue(k) { return this.p[k] || ''; }, setProperty(k, v) { writes++; this.p[k] = v; } } };
  assert.ok(D.setText(el, 'PRØV')); assert.ok(!D.setText(el, 'PRØV')); assert.ok(D.setText(el, 'STOPP'));
  assert.ok(D.setAttr(el, 'aria-disabled', 'false')); assert.ok(!D.setAttr(el, 'aria-disabled', 'false')); assert.ok(D.setAttr(el, 'aria-disabled', null)); assert.ok(!D.setAttr(el, 'aria-disabled', null));
  assert.ok(D.setDisabled(el, true)); assert.ok(!D.setDisabled(el, 1));
  assert.ok(!D.setClass(el, 'show', false), 'remove på en klasse som ikke er der skriver ikke'); assert.ok(D.setClass(el, 'show', true)); assert.ok(!D.setClass(el, 'show', true)); assert.ok(D.setClass(el, 'show', false));
  assert.ok(D.setStyle(el, '--lhb', '170px')); assert.ok(!D.setStyle(el, '--lhb', '170px'));
  assert.equal(writes, 8, 'åtte ekte skrivinger, resten hoppet over');
  for (const f of [D.setText, D.setAttr, D.setDisabled, D.setClass, D.setStyle]) assert.equal(f(null, 'x', 'y'), false);
  const fake = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); } }, style: {} };   // node-testenes enkle elementer (uten contains/getPropertyValue)
  D.setClass(fake, 'a', true); assert.ok(fake.classList.s.has('a')); D.setStyle(fake, 'width', '5%'); assert.equal(fake.style.width, '5%');
});
t('createSettler i biter gir nøyaktig samme resultat som settledPlaced (alle Bygglab-stedenes referansebygg)', () => {
  const L = JSON.parse(fs.readFileSync('./levels/bygglab.level.json', 'utf8')); let checked = 0;
  for (const site of L.build.sites) {
    if (!site.ref?.placed?.length) continue; const def = { site, placed: site.ref.placed, links: site.ref.links || [] };
    const whole = BP.settledPlaced(def, { strength: 1 }), s = BP.createSettler(def, { strength: 1 }); let frames = 0;
    while (!s.step(3)) frames++;
    assert.equal(JSON.stringify(s.result()), JSON.stringify(whole), site.id); assert.ok(s.steps <= s.n && frames > 0, `${site.id}: tok flere bilder (${frames})`);
    const half = BP.createSettler(def, { strength: 1 }); half.step(5); assert.equal(JSON.stringify(half.result()), JSON.stringify(whole), `${site.id}: halvferdig regnes ferdig likt`);
    checked++;
  }
  assert.ok(checked >= 4, `minst fire steder sjekket (${checked})`);
});
t('koblet inn: ny modul i index.html, SETTINGS-valg og logg i main.js, build.js bruker forberedelsen', () => {
  const idx = fs.readFileSync('./index.html', 'utf8'), main = fs.readFileSync('./main.js', 'utf8'), b = fs.readFileSync('./build.js', 'utf8');
  for (const f of ['dom_write', 'build_hitch_logic']) assert.ok(idx.includes(`'${f}'`), f);
  for (const k of ["fl('hakklog', 'admin'", "fl('buildsettle', 'admin'", "rg('buildsettlek', 'admin'", "logEv('hakk', hitchLine(", 'lange bilder: ${perf.h33} over 33 ms']) assert.ok(main.includes(k), k);
  assert.ok(b.includes('settlePrep(active, B)') && b.includes('settleTick()') && b.includes('settleFor(site, B)'));
  assert.ok(fs.existsSync('./tools/live_hakk_beta2.cjs'));
});
console.log(`test_hitch: ${n} ok`);

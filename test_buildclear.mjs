// R239: «Slett alt»: logikk (synlighet, hasBuilt), tøm/angre mot grid_logic og build_logic, tekster, SETTINGS, delt kode. Ekte layout: tools/live_buildclear.cjs (Playwright).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const C = await import('./buildclear_logic.js'), V = await import('./buildclear_view.js'), BL = await import('./build_logic.js'), G = await import('./grid_logic.js'), P = await import('./grid_play.js');
const lvl = (n) => JSON.parse(fs.readFileSync(new URL(`./levels/${n}.level.json`, import.meta.url), 'utf8'));
const L = lvl('bygglab'); P.ensurePlayGrid(L.build.sites);
const site = JSON.parse(JSON.stringify(L.build.sites[0]));
const B = BL.createBuild(site, {}, []); B.gridDeck = false; G.setMode(B, 'grid');

assert.ok(C.CLEAR.touch >= 44, 'treffflate minst 44 px');
assert.equal(C.hasBuilt(null), false);
assert.equal(C.hasBuilt(B), false, 'tom bygging: ikonet skjules');
assert.equal(C.clearVisible({ on: true, built: false, sim: false }), false);
assert.equal(C.clearVisible({ on: true, built: true, sim: false }), true);
assert.equal(C.clearVisible({ on: true, built: true, sim: true }), false, 'ikke under prøven');
assert.equal(C.clearVisible({ on: false, built: true, sim: false }), false, 'valget av = ingen ikon');
// bygg en stav i rutenettet
const fx = B.rg.nodes.filter((n) => n.fixed); assert.ok(fx.length >= 2);
const n1 = G.gAddNode(B, fx[0].u + 1, fx[0].v + 1).node; assert.ok(n1);
const r = G.gAddRodTo ? G.gAddRodTo(B, fx[0].id, n1.id, 'wood') : null;
assert.equal(C.hasBuilt(B), true, 'noe bygget: ikonet vises');
const before = G.gridStats(B), nodesBefore = B.rg.nodes.length;
assert.ok(C.clearLog(B).startsWith('slett alt'));
// slett: tomt, ankre står igjen
assert.equal(G.gReset(B), true);
assert.equal(C.hasBuilt(B), false, 'etter sletting er bygget tomt');
assert.equal(G.gridStats(B).rods, 0); assert.equal(G.gridStats(B).nodes, 0);
assert.ok(B.rg.nodes.filter((n) => n.fixed).length >= 2, 'ankrene (oppdraget) står igjen');
// angre gir alt tilbake i ett trinn
assert.equal(G.gUndo(B), true);
assert.equal(B.rg.nodes.length, nodesBefore); assert.deepEqual(G.gridStats(B), before); assert.equal(C.hasBuilt(B), true);
// klassisk modus
const B2 = BL.createBuild(JSON.parse(JSON.stringify(lvl('bygglab').build.sites[0])), {}, []);
assert.equal(C.hasBuilt(B2), false);
// visningen: DOM-stubb
const classes = new Set(); const els = {};
const mk = (k) => (els[k] = { textContent: '', attrs: {}, setAttribute(a, v) { this.attrs[a] = v; }, listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } });
const root = { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) }, querySelector: (s) => { const m = /data-clr="(\w+)"/.exec(s); return m ? (els[m[1]] || mk(m[1])) : (els.q || mk('q')); } };
let built = false, sim = false, cleared = 0; const logs = [];
const T = (k) => k;
const clr = V.createClear({ root, T, logEv: (t, d) => logs.push(d), buzz: () => {}, getOn: () => true, hasBuilt: () => built, isSim: () => sim, onClear: () => { cleared++; built = false; return true; } });
clr.sync(); assert.ok(classes.has('clrhide'), 'skjult når tomt'); assert.equal(clr.open(), false, 'kan ikke spørre når tomt');
built = true; clr.sync(); assert.ok(!classes.has('clrhide')); assert.equal(els.open.attrs['aria-label'], 'clr.aria');
assert.equal(clr.open(), true); assert.ok(classes.has('clrask')); assert.equal(clr.no(), true); assert.ok(!classes.has('clrask')); assert.equal(cleared, 0, 'AVBRYT sletter ikke');
clr.open(); assert.equal(clr.yes(), true); assert.equal(cleared, 1); assert.ok(!classes.has('clrask'));
assert.ok(logs.some((l) => l === 'slett alt: spør') && logs.some((l) => l === 'slett alt: avbrutt'));
built = true; clr.sync(); clr.open(); sim = true; clr.sync(); assert.ok(!classes.has('clrask'), 'prøve i gang lukker spørsmålet');
// tekster, SETTINGS, delt kode
const i18n = fs.readFileSync('./i18n.js', 'utf8');
for (const k of ['clr.aria', 'clr.ask', 'clr.yes', 'clr.no', 'clr.done']) assert.equal((i18n.match(new RegExp(`'${k.replace('.', '\\.')}'`, 'g')) || []).length, 2, `${k} på norsk og engelsk`);
assert.ok(!/\btast\b|Enter|Esc/i.test(i18n.match(/'clr\.ask'[^,]*/g).join('')), 'ingen taster nevnt');
assert.match(fs.readFileSync('./main.js', 'utf8'), /fl\('buildclear', 'bygging'/);
assert.match(fs.readFileSync('./settings_text.js', 'utf8'), /buildclear:/);
assert.match(fs.readFileSync('./index.html', 'utf8'), /'buildclear_logic', 'buildclear_view'/);
const bj = fs.readFileSync('./build.js', 'utf8'); assert.match(bj, /logEv\('bygg', 'slett alt'\)/); assert.match(bj, /clearAll:/);
assert.match(bj, /labels\(\); staleSync\(true\); onChange\?\.\(\); toast\(T\('clr\.done'\)\)/, 'R445: den gamle 3D-broen skjules straks når alt slettes'); assert.match(bj, /g\.visible = committed\.get\(active\.id\) === sigOf\(getB\(active\)\)/); assert.match(bj, /wtrTick\(\); staleSync\(\);/, 'og ellers når broen endres');
console.log('test_buildclear: ok');

// node test_buildguide.mjs: R200, guidet plassering. Treffsoner per hjelpenivå (minst 44 px på berøring), magnet (nærmeste punkt fanger), forhåndsvisning = resultat (determinisme),
// like nære mål, regel delt med R198/R201, hekter (Brobygger og Byggeskolen), filer og tekster på begge språk.
import fs from 'node:fs';
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)},shortCircuit:true}; return n(s,c); }`));
const L = await import('./buildguide_logic.js'), BL = await import('./buildlevel_logic.js'), BX = await import('./buildux_logic.js'), GL = await import('./grid_logic.js'), BLg = await import('./build_logic.js'), Z = await import('./build_zoom.js');
const { DICT_KEYS, tl } = await import('./i18n.js');
const lvl = (n) => JSON.parse(fs.readFileSync(new URL(`./levels/${n}.level.json`, import.meta.url), 'utf8'));

// 1) spec per nivå: Nybegynner størst og sterkest lys, Ekspert = dagens verdier, av = dagens uansett nivå
const much = L.guideSpec('much', true), some = L.guideSpec('some', true), none = L.guideSpec('none', true), off = L.guideSpec('much', true, false);
assert.equal(much.glow, 'strong'); assert.equal(some.glow, 'soft'); assert.equal(none.glow, 'off');
assert.ok(much.snapPx > some.snapPx && some.snapPx > none.snapPx, 'sonene vokser med hjelpen');
assert.equal(none.snapPx, 30); assert.equal(none.grabPx, 28); assert.equal(none.rodPx, 16); assert.equal(none.maxUnits, 0.7, 'Ekspert = dagens tak');
assert.deepEqual(off.hit, none.hit); assert.equal(off.glow, 'off'); assert.equal(off.snapPx, 30, 'innstillingen av = dagens, uansett nivå');
assert.deepEqual(none.hit, { node: GL.NODE_HIT_PX, rod: GL.ROD_HIT_PX, near: 28, tapRod: 14 }, 'Ekspert gir rutenettets gamle treffsoner');
assert.equal(much.dim, true); assert.equal(some.dim, false);
// samme regel som R199/R198/R201: lyset kommer fra guideOf
for (const lv of BL.BHELP) assert.equal(L.guideSpec(lv, true).glow, BL.guideOf(lv).glow);
// minst 44 px (diameter) på berøring på Nybegynner og Medium: ved vanlige skalaer på iPhone (25–120 px per enhet)
for (const sc of [25, 30, 40, 60, 90, 120]) for (const sp of [much, some]) assert.ok(2 * L.zonePxAt(sc, sp) >= 44, `sone ≥ 44 px ved skala ${sc}: ${2 * L.zonePxAt(sc, sp)}`);
for (const sp of [much, some]) assert.ok(2 * sp.rodPx >= 44 - 1 && 2 * sp.grabPx >= 44, 'stav og knute: minst 44 px bred sone');
// dagens (Ekspert) er aldri større enn nye nivåer
for (const sc of [25, 40, 80]) assert.ok(L.snapRadius(sc, none) <= L.snapRadius(sc, some) + 1e-9 && L.snapRadius(sc, some) <= L.snapRadius(sc, much) + 1e-9);
assert.equal(L.snapRadius(40, none), Z.anchorRadius(40), 'Ekspert gir nøyaktig dagens anchorRadius');
assert.ok(L.snapRadius(5, much) <= much.maxUnits, 'taket i enheter holder');
// mus (ikke berøring): mindre enn berøring
assert.ok(L.guideSpec('much', false).snapPx <= much.snapPx);

// 2) magnet og forhåndsvisning = plassering (determinisme: samme tall)
const site = { id: 't', label: 't', x: 0, y: 0, z: 0, w: 6, h: 3 };   // ankre ved (-3,0) og (3,0)
const grid = 0.5, scale = 30;
const near = L.previewOf(site, 2.4, 0.6, { scale, spec: much, grid }), far = L.previewOf(site, 0, 1.2, { scale, spec: much, grid });
assert.ok(near.anchored && near.u === 3 && near.v === 0, 'fingeren fanges av nærmeste festepunkt');
assert.ok(!far.anchored, 'langt unna: rutenett');
for (const sp of [much, some, none]) for (const [u, v] of [[2.9, 0.1], [2.2, 0.5], [-2.7, 0.3], [0.1, 0.9], [4, -1]]) {
  const pv = L.previewOf(site, u, v, { scale, spec: sp, grid }), B = BLg.createBuild(site, { a: 'block' }, ['a']); B.grid = grid; B.snapR = L.snapRadius(scale, sp);
  const p = BLg.place(B, 'a', u, v, 0);
  assert.equal(p.u, pv.u); assert.equal(p.v, pv.v); assert.equal(!!p.anchored, pv.anchored, 'forhåndsvisningen viser nøyaktig det place() gjør');
}
assert.equal(L.previewOf(site, 1, 1, { scale, spec: much, grid, overTray: true }).why, 'tray');
assert.equal(L.previewOf(site, 9, 1, { scale, spec: much, grid }).why, 'out'); assert.equal(L.previewOf(site, 1, 1, { scale, spec: much, grid }).ok, true);
// sonen fanger bare innenfor radius
const R = L.snapRadius(scale, much); assert.ok(L.previewOf(site, 3 - R * 0.9, 0, { scale, spec: much, grid }).anchored); assert.ok(!L.previewOf(site, 3 - R * 1.3, 0.2, { scale, spec: much, grid }).anchored);
assert.deepEqual(L.anchorsNear(site, 2.9, 0, scale, much).map((a) => a.i), [1, 0], 'nærmeste først'); assert.equal(L.anchorsNear(site, 2.9, 0, scale, much)[0].inZone, true);

// 3) like nære mål: den som ikke alt har stav vinner; ellers nærmeste; deterministisk
assert.equal(L.pickEnd([{ id: 'a', d: 10, linked: true }, { id: 'b', d: 10.5, linked: false }]).id, 'b');
assert.equal(L.pickEnd([{ id: 'a', d: 10, linked: false }, { id: 'b', d: 20, linked: false }]).id, 'a');
assert.equal(L.pickEnd([{ id: 'a', d: 10, linked: true }, { id: 'b', d: 20, linked: false }]).id, 'a', 'ikke like nære: nærmeste');
assert.equal(L.pickEnd([{ id: 'b', d: 5, linked: false }, { id: 'a', d: 5, linked: false }]).id, 'a'); assert.equal(L.pickEnd([]), null);
// i rutenettet (resolveTarget): fingeren midt mellom to knuter velger knuten uten stav fra før
{
  const S = lvl('bro').build.sites.find((s) => GL.siteHasGrid(s)) || null;
  const G = { nodes: [{ id: 'f', u: 0, v: 0 }, { id: 'p', u: 1, v: 0 }, { id: 'q', u: 1, v: 0.0 }], rods: [{ id: 'r1', a: 'f', b: 'p', mat: 'wood' }] };
  const t = BX.resolveTarget({ id: 'x', w: 8, h: 4 }, G, 1, 0, 40, 'f');
  assert.equal(t.kind, 'node'); assert.equal(t.node.id, 'q', 'p har alt stav fra f: q vinner');
}
// treffsoner: applyZones setter BUX etter hjelpenivået og Ekspert gir dagens tilbake
BX.applyZones(much); assert.ok(BX.BUX.snapPx >= 48 && BX.BUX.grabPx >= 48 && BX.BUX.rodPx >= 28);
BX.applyZones(none); assert.deepEqual([BX.BUX.snapPx, BX.BUX.pointPx, BX.BUX.grabPx, BX.BUX.rodPx], [30, 34, 28, 16], 'Ekspert = dagens');
{ const G = { nodes: [{ id: 'a', u: 0, v: 0 }, { id: 'b', u: 3, v: 0 }], rods: [{ id: 'r', a: 'a', b: 'b', mat: 'wood' }] };
  const px = (d) => BX.pickAt(G, 1.5, d / 40, 40).kind;   // d px over midten av staven (skala 40)
  BX.applyZones(none); assert.equal(px(18), 'empty'); BX.applyZones(much); assert.equal(px(18), 'rod'); assert.equal(BX.pickAt(G, 1.5, 0.5, 40).kind, 'rod'); BX.applyZones(none); }
// grid_logic: HIT styrer hitNode/hitRod
{ const G = { nodes: [{ id: 'a', u: 0, v: 0 }], rods: [] }; const old = { ...GL.HIT }; assert.equal(GL.hitNode(G, 30 / 40, 0, 40), null); Object.assign(GL.HIT, much.hit); assert.ok(GL.hitNode(G, 30 / 40, 0, 40)); Object.assign(GL.HIT, old); }

// 4) logg og puls
assert.equal(L.guideLine('fanget', 'festepunkt 1'), 'guide: fanget (festepunkt 1)'); assert.equal(L.guideLine('ikke festet'), 'guide: ikke festet');
assert.equal(L.pulse(0, none).a, 0); assert.ok(L.pulse(0.3, much).a > L.pulse(0.3, some).a);
assert.deepEqual(L.pulse(1, much, true), L.pulse(1, much, true), 'ren funksjon');

// 5) tekster på begge språk
for (const k of ['bg.here', 'bg.cant', 'bg.why.tray', 'bg.why.out', 'bg.r.far', 'bg.r.short', 'bg.r.dup', 'bg.r.over', 'bg.r.max', 'bg.r.fixed', 'bg.r.taken', 'bg.r.same', 'bg.r.out', 'bg.r.mat']) for (const lg of ['nb', 'en']) assert.ok(tl(lg, k) && tl(lg, k) !== k, `${lg} ${k}`);
assert.match(tl('nb', 'bg.cant', { why: 'x' }), /kan ikke festes her: x/); assert.match(tl('en', 'bg.cant', { why: 'x' }), /attach here: x/);
assert.ok(!/\b(tast|tastatur)\b/i.test(tl('nb', 'bg.here') + tl('nb', 'bg.cant')), 'ingen taster');

// 6) hekter: build.js (klassisk og via buxCtx), buildux_view (rutenett), filer i index.html, innstilling og tekst
const bj = fs.readFileSync('build.js', 'utf8'), bv = fs.readFileSync('buildux_view.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8'), gv = fs.readFileSync('grid_view.js', 'utf8');
assert.match(bj, /guideDraw\(S, sx, gs\)/); assert.match(bj, /snapRn\(\)/); assert.ok(!/anchorRadius\(view\.scale\)/.test(bj), 'forhåndsvisning, glass og plassering bruker samme fangradius'); assert.match(bj, /getGuide: \(\) => gspec\(\)/, 'rutenett-skjermen får samme hjelp');
assert.match(bj, /Object\.assign\(HIT, gspec\(\)\.hit\)/); assert.match(bv, /drawGlow/); assert.match(bv, /applyZones\(gspec\(\)\)/); assert.match(gv, /HIT\.near/);
for (const f of ['buildguide_logic', 'buildguide_view']) assert.ok(idx.includes(`'${f}'`), `${f} i index.html`);
assert.match(main, /fl\('buildguide', 'spill'/); assert.match(main, /logEv\('bygg', `lysende festepunkter/); assert.match(st, /buildguide:/); assert.match(bj, /guideLine\('fanget'/); assert.match(bv, /guideLine\('ikke festet'/);
assert.match(main, /getGuide: \(\) => buildGuideOn/);
console.log('test_buildguide: ok');

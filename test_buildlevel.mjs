// node test_buildlevel.mjs: R199, færre valg om gangen og byggehjelp som følger vanskelighetsgraden.
// Hvilke delknapper som vises på hvilket brett og nivå, nivået følger vanskelighetsgraden, overstyring virker, migrering beholder valg, R198/R200/R201 bruker samme regel, hekter og filer.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as L from './buildlevel_logic.js';
import { LINK_KINDS } from './build_logic.js';
import { DIFFS } from './difficulty.js';
import { DICT_KEYS, tl } from './i18n.js';
import { INFO_MODES } from './buildinfo_logic.js';

const lvl = (n) => JSON.parse(fs.readFileSync(new URL(`./levels/${n}.level.json`, import.meta.url), 'utf8'));
const all = () => true, noExtra = (k) => k !== 'spring' && k !== 'pulley';

// 1) nivået følger vanskelighetsgraden; fast valg overstyrer
assert.deepEqual(DIFFS.map(L.fromDifficulty), ['much', 'some', 'none'], 'Nybegynner = mye, Medium = noe, Ekspert = ingen');
for (const d of DIFFS) assert.equal(L.helpLevelOf('auto', d), L.fromDifficulty(d));
for (const d of DIFFS) for (const f of L.BHELP) assert.equal(L.helpLevelOf(f, d), f, 'overstyring per spiller virker uansett vanskelighet');
assert.equal(L.helpLevelOf('tull', 'expert'), 'none'); assert.equal(L.normBhelp('tull'), 'auto'); assert.equal(L.normBhelp('much'), 'much');
assert.equal(L.helpLevelOf('auto', 'ukjent'), 'some', 'ukjent vanskelighet = Medium (standard)');

// 2) knapper per brett og nivå: første byggebrett viser bare TAPE
const lab = lvl('bygglab').build.sites, bro = lvl('bro').build.sites[0], trapp = lvl('trapp').build.sites[0];
const needs = (s) => L.siteNeeds(s, null);
assert.deepEqual([...needs(bro)], ['tape']); assert.deepEqual([...needs(trapp)], ['tape']);
assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(bro), allowed: all }), ['tape'], 'første brett: TAPE alene (Nybegynner)');
assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(lab[0]), allowed: all }), ['tape'], 'Byggeskolen sted 1: TAPE alene');
assert.deepEqual(L.visibleKinds({ level: 'some', needs: needs(bro), allowed: all }), ['tape', 'hinge', 'rope', 'band'], 'Medium: fire grunndeler, ikke fjær og trinse');
assert.deepEqual(L.visibleKinds({ level: 'none', needs: needs(bro), allowed: all }), LINK_KINDS, 'Ekspert: alle');
assert.deepEqual(L.visibleKinds({ level: 'none', needs: needs(bro), allowed: noExtra }), LINK_KINDS.slice(0, 4), 'fjær og trinse av i innstillingene: aldri vist');
const lab5 = lab.find((s) => s.lab.key === 'tau'), lab4 = lab.find((s) => s.lab.key === 'fagverk');
assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(lab4), allowed: all }), ['tape', 'hinge'], 'fagverk krever LEDD');
assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(lab5), allowed: all }), LINK_KINDS, 'Tau og gummi (vindebro, fjærbro) krever alle seks');
assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(lab5), allowed: noExtra }), ['tape', 'hinge', 'rope', 'band']);
{ const v = L.visibleKinds({ level: 'much', needs: new Set(['tape', 'spring']), allowed: all }); assert.ok(v.includes('spring') && v.includes('pulley'), 'fjær og trinse følger hverandre'); }
// del brukt i bygget vises alltid (kan ikke gjemmes bort)
assert.ok(L.siteNeeds(bro, { links: [{ kind: 'rope' }] }).has('rope'));
// ukjente deler i lagret data ignoreres
assert.deepEqual(L.unlockedRead(['rope', 'x', 5]), ['rope']); assert.deepEqual(L.unlockedRead(null), []);

// 3) FLERE DELER: knappen vises bare når noe er skjult, og åpner alt (uten tastatur: en knapp)
{ const shown = L.visibleKinds({ level: 'much', needs: needs(bro), allowed: all });
  assert.equal(L.moreShown(shown, all), true); assert.deepEqual(L.hiddenKinds(shown, all), LINK_KINDS.slice(1));
  const open = L.visibleKinds({ level: 'much', needs: needs(bro), all: true, allowed: all }); assert.deepEqual(open, LINK_KINDS); assert.equal(L.moreShown(open, all), false, 'ingen knapp når alt vises');
  assert.equal(L.moreShown(LINK_KINDS, all), false); }

// 4) åpne etter hvert som steder krever dem (lagres per spiller)
{ let u = L.unlockFor([], needs(bro)); assert.deepEqual(u.list, ['tape']); assert.deepEqual(u.added, ['tape']);
  u = L.unlockFor(u.list, needs(lab4)); assert.deepEqual(u.list, ['tape', 'hinge']); assert.deepEqual(u.added, ['hinge']);
  u = L.unlockFor(u.list, needs(lab4)); assert.deepEqual(u.added, [], 'ingen ny åpning ved samme sted');
  assert.deepEqual(L.visibleKinds({ level: 'much', needs: needs(bro), unlocked: u.list, allowed: all }), ['tape', 'hinge'], 'LEDD forblir åpen på senere brett'); }
// ingen sted kan trenge en del som ikke finnes
for (const f of fs.readdirSync(new URL('./levels/', import.meta.url))) { if (!f.endsWith('.level.json')) continue; for (const s of lvl(f.replace('.level.json', '')).build?.sites || []) for (const k of L.siteNeeds(s)) assert.ok(LINK_KINDS.includes(k), `${f}/${s.id}: ${k}`); }
// hvert sted: de synlige delene dekker det stedet trenger (på alle nivåer), så ingen løsning blir umulig
for (const f of fs.readdirSync(new URL('./levels/', import.meta.url))) { if (!f.endsWith('.level.json')) continue; for (const s of lvl(f.replace('.level.json', '')).build?.sites || []) for (const l of L.BHELP) { const v = L.visibleKinds({ level: l, needs: L.siteNeeds(s), allowed: all }); for (const k of L.siteNeeds(s)) assert.ok(v.includes(k), `${f}/${s.id}/${l}: ${k} vises`); } }

// 5) liggende: plass i høyre kolonne (fem), også med FLERE DELER
for (const l of L.BHELP) for (const s of [bro, lab4, lab5]) for (const ex of [all, noExtra]) { const v = L.visibleKinds({ level: l, needs: needs(s), allowed: ex }), more = L.moreShown(v, ex); assert.ok(L.fitsLand(v, more), `${l}/${s.id}: høyre kolonne rekker (${L.rightCount(v, more)})`); }

// 6) R198, R200 og R201 bruker samme regel
assert.deepEqual(L.BHELP.map(L.infoModeOf), ['full', 'some', 'off']); for (const m of L.BHELP.map(L.infoModeOf)) assert.ok(INFO_MODES.includes(m));
assert.equal(L.guideOf('much').glow, 'strong'); assert.equal(L.guideOf('none').glow, 'off'); assert.equal(L.guideOf('much').zone, 'big');
assert.equal(L.templatesOf('none').show, false, 'Ekspert skjuler MALER'); assert.equal(L.templatesOf('much').explain, true); assert.equal(L.templatesOf('some').explain, false);
// migrering: et valg spilleren allerede har gjort beholdes; uten valg følger forklaringen byggehjelpen
assert.equal(L.effectiveInfo('full', 'none'), 'full'); assert.equal(L.effectiveInfo('off', 'much'), 'off'); assert.equal(L.effectiveInfo('auto', 'much'), 'full'); assert.equal(L.effectiveInfo('auto', 'none'), 'off');
assert.equal(L.normInfoSetting('some'), 'some'); assert.equal(L.normInfoSetting(undefined), 'auto');

// 7) tekster på begge språk, ingen taster
for (const lang of ['nb', 'en']) for (const k of L.KEYS) { const t = tl(lang, k); assert.ok(t && t !== k, `${lang}: ${k}`); assert.ok(DICT_KEYS[lang].includes(k)); assert.ok(!/\b(tast|taster|tastatur|keyboard)\b/i.test(t), `${lang}: ${k} nevner ikke taster`); }
assert.equal(tl('nb', 'bl.more'), 'FLERE DELER'); assert.equal(tl('en', 'bl.more'), 'MORE PARTS');
assert.match(L.helpLine('much', 'auto'), /^hjelp: much/); assert.match(L.helpLine('none', 'none'), /valgt/);

// 8) hekter og filer
const idx = fs.readFileSync('index.html', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), cv = fs.readFileSync('buildux_classic_view.js', 'utf8'), bj = fs.readFileSync('build.js', 'utf8'), st = fs.readFileSync('settings_text.js', 'utf8');
assert.ok(idx.includes("'buildlevel_logic'"), 'buildlevel_logic i files');
assert.match(main, /sl\('buildlevel', 'spill'/); assert.match(main, /getHelpLevel: \(\) => helpLevelOf\(buildLevelSet, difficulty\)/); assert.match(main, /logEv\('bygg', `hjelp: /); assert.match(st, /^  buildlevel:/m);
assert.match(cv, /data-cx="moreparts"/); assert.match(cv, /actions\.moreparts/); assert.match(cv, /visibleKinds\(/); assert.match(cv, /logEv\('bygg', helpLine/); assert.match(cv, /logEv\('bygg', moreLine/);
assert.match(bj, /getHelpLevel: \(\) => getHelpLevel\(\)/);
console.log('test_buildlevel: ok');

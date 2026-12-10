// R241: brunavn og stedsnummer på byggeskjermen: logikk (tekst, forhåndsutfylling, rapportlinje), alle 15 Bygglab-steder og vanlige brett har navn, delt kode (R101), rapportfelt tillatt.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const N = await import('./buildname_logic.js'), V = await import('./buildname_view.js');
assert.equal(N.siteTag(8, 15, 'Materialer'), '8/15 Materialer');
assert.equal(N.siteTag(0, 0, ' Hullet  mellom '), 'Hullet mellom');
assert.equal(N.siteTag(3, 3, ''), '3/3');
const i = N.nameInfo({ n: 8, of: 15, name: 'Materialer', id: 'lab8', levelId: 'bygglab' });
assert.equal(i.tag, '8/15 Materialer'); assert.equal(i.line, 'bygglab/lab8 · 8/15 Materialer'); assert.equal(N.reportLine(i), 'Bro: bygglab/lab8 · 8/15 Materialer');
assert.equal(N.reportLine(N.nameInfo({})), '', 'ingen bro oppe: ingen linje');
const long = N.nameInfo({ n: 1, of: 2, name: 'x'.repeat(100), id: 'bro1', levelId: 'kontroll' }); assert.ok(long.short.length <= N.NAME.maxLen && long.short.endsWith('…'), 'langt navn kortes');
const T = (k, p) => ({ 'bn.about': 'Gjelder: {tag} · ' }[k] || k).replace(/\{(\w+)\}/g, (_, q) => p[q]);
const pre = N.prefillText(T, i); assert.equal(pre, 'Gjelder: 8/15 Materialer · ');
assert.equal(N.userText(pre, pre), '', 'bare forhåndsutfyllingen = tom tekst');
assert.equal(N.userText(pre.trim(), pre), '');
assert.equal(N.userText(pre + 'bilen faller', pre), 'Gjelder: 8/15 Materialer · bilen faller', 'brukerens tekst beholder navnet');
assert.equal(N.userText('hei', ''), 'hei');
assert.equal(N.prefillText(T, null), '');
// tekster nb + en
const src = fs.readFileSync(new URL('./i18n.js', import.meta.url), 'utf8');
assert.equal((src.match(/'bn\.about'/g) || []).length, 2, 'bn.about finnes på norsk og engelsk'); assert.equal((src.match(/'bn\.tap'/g) || []).length, 2);
// alle Bygglab-steder og vanlige brett har navn (lab: nøkkel i i18n; vanlige: label eller id)
const L = JSON.parse(fs.readFileSync(new URL('./levels/bygglab.level.json', import.meta.url), 'utf8'));
const sites = (L.build?.sites || L.buildSites || []).filter((s) => s.lab);
assert.ok(sites.length >= 15, 'minst 15 Bygglab-steder: ' + sites.length);
for (const s of sites) assert.ok(src.includes(`'lab.name.${s.lab.key || s.id}'`), 'navn for ' + s.id);
// delt kode (R101): begge toppradene bruker info.tag; build.js eksponerer navnet og rapporten bruker det
for (const f of ['buildux_view.js', 'buildux_classic_view.js']) assert.ok(fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8').includes('info.tag'), f + ' viser tag');
const bj = fs.readFileSync(new URL('./build.js', import.meta.url), 'utf8'); assert.ok(bj.includes('nameLine:') && bj.includes('nameBind('));
assert.ok(fs.readFileSync(new URL('./settings_util.js', import.meta.url), 'utf8').includes('info.buildName'));
assert.ok(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').includes("'buildname_logic', 'buildname_view'"), 'modulene i files');
assert.ok(V.nameCss().includes('.bxname') && V.nameCss().includes('.cxname') && V.nameCss().includes('.lab .nm'), 'navnemerket er trykkbart i alle tre toppradene');
console.log('test_buildname: ok');

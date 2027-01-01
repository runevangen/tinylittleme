// node test_kunde.mjs: R454, roboten er kunden: bestilling på alle steder, svar etter det som er bygd, hint om det som røk (ekte prøver), tekster på begge språk og koblingene i build.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KUNDE, orderKey, orderStep, winReply, loseReply, WIN_KEYS, LOSE_KEYS } from './kunde_logic.js';
import { labSites, buildSpec, G, GS } from './tools/lab_measure.mjs';
import * as BP from './build_phys.js';
import { famOpts } from './build_family.js';
import { tl as T } from './i18n.js';
const sites = labSites(), site = (id) => sites.find((s) => s.id === id);
const prov = (s, spec) => { const B = buildSpec(s, spec), st = GS.stageOf(s); let r; for (const load of st.loads) { r = BP.runSim(G.simDefAuto(B).def, { load, massK: st.massK, strength: 1, ...famOpts(s), walk: true }); if (r.result !== 'won') break; } return { B, r }; };
const bytt = (s, a, b) => ({ nodes: s.grid.solution.nodes, rods: s.grid.solution.rods.map(([x, y, m]) => [x, y, m === a ? b : m]) });
const svar = (s, r, B) => loseReply(B, { breaks: [...r.breaks, ...r.linkBreaks.map((l) => ({ ...l, id: 'ledd' + l.id }))], mats: s.grid.mats || null });

// 1) fasiten på hvert sted: broen holder, og svaret nevner det som bærer den
const vant = {}; for (const s of sites) { const { B, r } = prov(s, s.grid.solution); assert.equal(r.result, 'won', s.id); vant[s.id] = winReply(B).slice(8); }
console.log('  ' + JSON.stringify(vant));
assert.equal(vant.lab1, 'plain'); assert.equal(vant.lab2, 'plain'); assert.equal(vant.lab3, 'plain'); assert.equal(vant.lab4, 'truss'); assert.equal(vant.lab5, 'rope'); assert.equal(vant.lab8, 'trussSteel'); assert.equal(vant.lab6, 'steel'); assert.equal(vant.lab10, 'cable'); assert.equal(vant.lab18, 'cable'); assert.equal(vant.lab14, 'steel');
{ const B = buildSpec(site('lab6'), site('lab6').grid.solution); assert.equal(winReply(B, { more: true }), 'kunde.w.more'); assert.equal(winReply(B, { over: true }), 'kunde.w.over'); }

// 2) feil materiale: svaret peker på det som røk først, og foreslår bare materialer stedet har
const tapt = {}; for (const [id, a, b] of [['lab6', 'steel', 'wood'], ['lab9', 'steel', 'wood'], ['lab14', 'steel', 'wood'], ['lab10', 'cable', 'rope'], ['lab18', 'cable', 'rope']]) { const s = site(id), { B, r } = prov(s, bytt(s, a, b)); assert.equal(r.result, 'lost', id); tapt[id] = svar(s, r, B).slice(8); }
console.log('  ' + JSON.stringify(tapt));
assert.equal(tapt.lab6, 'longWood'); assert.equal(tapt.lab18, 'ropeCable'); assert.equal(tapt.lab10, 'ropeCable');
let rader = 0; for (const s of sites) { const n = s.grid.solution.nodes.filter((q) => Math.abs(q[1]) < 1e-6).sort((a, b) => a[0] - b[0]); if (!n.length || G.roadLevel(s) == null) continue; const ch = [0, ...n.map((_, i) => i + 2), 1]; let pr; try { pr = prov(s, { nodes: n, rods: ch.slice(1).map((c, i) => [ch[i], c, 'wood']) }); } catch { continue; /* gapet trenger flere knuter enn fasitens vei har */ } rader++; const { B, r } = pr; if (r.result === 'won') continue; const k = svar(s, r, B); assert.ok(['kunde.l.roadBare', 'kunde.l.stop', 'kunde.l.joint'].includes(k), `${s.id}: en rett rad mangler støtte (${k})`); }
assert.ok(rader >= 10, 'rette rader prøvd: ' + rader);
{ const s = site('lab4'), B = buildSpec(s, s.grid.solution), rope = { ...B.rg.rods[2], mat: 'rope' }; B.rg.rods[2] = rope; const ikkeVei = B.rg.rods.find((r) => r.mat === 'rope'); assert.ok(['kunde.l.rope', 'kunde.l.road'].includes(loseReply(B, { breaks: [{ id: ikkeVei.id, t: 1 }], mats: s.grid.mats })), 'KABEL foreslås ikke der den ikke finnes'); }
assert.equal(loseReply(buildSpec(site('lab1'), site('lab1').grid.solution), { loose: true }), 'kunde.l.loose'); assert.equal(loseReply(buildSpec(site('lab1'), site('lab1').grid.solution)), 'kunde.l.stop');

// 3) tekstene: begge språk, korte nok til to linjer, og bestillingene er ulike
for (const lang of ['nb', 'en']) { const seen = new Set(); for (const s of sites) { const t = T(lang, orderKey(s)); assert.ok(t && t !== orderKey(s) && t.length <= 75, `${lang} ${s.id}: ${t}`); seen.add(t); } assert.equal(seen.size, 21);
  for (const k of [...WIN_KEYS, ...LOSE_KEYS]) { const t = T(lang, k); assert.ok(t && t !== k && t.length <= 75, `${lang} ${k}: ${t}`); } }

assert.equal(orderStep(7000, 16), 6984); assert.equal(orderStep(7000, 5000), 6900, 'et hopp i bildene spiser ikke opp bestillingen'); assert.equal(orderStep(7000, 16, true), 7000, 'klokka står under lasteskjermen'); assert.equal(orderStep(5, 16), 0);

// 4) koblingene og visningen
const bj = fs.readFileSync('build.js', 'utf8'), v = fs.readFileSync('kunde_view.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(KUNDE.orderMs >= 5000 && /kundeOpen\(s\.id\)/.test(bj) && /kundeOpen\(next\.id\)/.test(bj) && /kundeDone\(\); peakFinish\(\)/.test(bj) && /kundeFrame\(sx\)/.test(bj), 'bestilling ved åpning og svar etter PRØV');
assert.ok(/kundeNow = \(\) => storyNow\(\) && !verk && !mcourse/.test(bj), 'følger valget for oppdrag, ikke i Verkstedet og materialstedene');
assert.ok(/kt = kundeTalks\(\), tx = \(kt \? \[simText\(\), sim\.state\.state === 'won' \? '' : kundeLose\(\), pl\]/.test(bj), 'forklaringen står bak (i) når roboten snakker'); assert.ok(/pointer-events:none/.test(v) && /font:700 15px/.test(v), 'boblen tar ikke trykk og er lesbar');
assert.ok(idx.includes("'kunde_logic'") && idx.includes("'kunde_view'"));
console.log('roboten som kunde (R454) grønn');

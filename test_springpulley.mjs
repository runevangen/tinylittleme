// R51: fjær og trinse i byggefysikken (build_phys.js): fjær (likevekt, svinger og dempes, bunner ut, ryker), trinse (lik spenning, lengden bevares, motvekt løfter last), determinisme.
import assert from 'node:assert/strict';
import * as BP from './build_phys.js';
import * as BM from './build_materials.js';
import fs from 'node:fs';
import * as BL from './build_logic.js';
import * as BB from './build_budget.js';
import * as SL from './build_spring_logic.js';
import { DICT_KEYS, makeT } from './i18n.js';
const P = (id, type, u, v, rot = 0) => ({ id, type, u, v, rot });
const wide = { id: 'w', w: 13, h: 12, deck: [{ u0: -9.5, u1: -3.5 }, { u0: 3.5, u1: 9.5 }] };
const gnd = (id, kind, a, u, v, extra = {}) => ({ id, kind, a, la: { x: 0, y: 0 }, b: null, lb: null, g: { u, v }, ...extra });
const lnk = (id, kind, a, b, g) => ({ id, kind, a, la: { x: 0, y: 0 }, b, lb: { x: 0, y: 0 }, ...(g ? { g } : {}) });
const run = (placed, links, T, probe, o = {}) => { const sim = BP.createSim({ site: wide, placed, links }, { ...o, hold: true }); for (let i = 0; i < T * 60; i++) { sim.step(); if (probe) probe(sim, i / 60); } return sim; };
const body = (sim, id) => sim.pose().parts.find((p) => p.id === id);
const cy = (sim, id) => { const q = body(sim, id); return q.kind === 'rect' ? q.v : q.pts.reduce((s, p) => s + p.v, 0) / q.pts.length; };
const BIG = { site: wide }; void BIG;

// 1) fjær: en kloss henger i en fjær fra et punkt i lufta. Hvilelengde = avstanden ved plassering (3). Likevekt: K · utstrekning = vekt
{
  const links = [gnd('s', 'spring', 'k', 0, 9)], placed = [P('k', 'block', 0, 6)];   // kloss 9 kuler à 1/… = masse 9: vekt = 9 · 32 = 288
  const rest = 3, m = 9, expect = m * BP.G / BM.SPRING.K;
  let lo = 99, hi = -99; const sim = run(placed, links, 12, (s, t) => { if (t > 9) { const y = cy(s, 'k'); lo = Math.min(lo, y); hi = Math.max(hi, y); } });
  const y = cy(sim, 'k'), ext = 9 - y - rest;
  assert.ok(Math.abs(ext - expect) < 0.12, `likevekt: utstrekning ${ext.toFixed(3)} ≈ ${expect.toFixed(3)} (vekt / K)`);
  assert.ok(hi - lo < 0.02, 'dempet: ingen evig svinging');
  assert.equal(sim.pose().links[0].broken, false);
  // svinger først: mindre demping gir synlig svinging, og den dør ut
  const d0 = BM.SPRING.damp; BM.setSpringCfg({ damp: 0.02 });   // lett demping: svinger tydelig, og dør likevel ut
  let amp = 0, ampLate = 0; const s2 = run(placed.map((p) => ({ ...p })), links, 20, (s, t) => { const dy = Math.abs(cy(s, 'k') - (9 - rest - expect)); if (t > 0.3 && t < 2) amp = Math.max(amp, dy); if (t > 18) ampLate = Math.max(ampLate, dy); });
  BM.setSpringCfg({ damp: d0 }); assert.ok(amp > 0.2 && ampLate < amp / 8, `svinger og dempes (${amp.toFixed(2)} -> ${ampLate.toFixed(3)})`); void s2;
  // uavhengig av antall runder og massen: dobbel masse gir dobbel utstrekning (kraft = K · utstrekning)
  const heavy = run([P('k', 'weight', 0, 6)], links, 12), eh = 9 - cy(heavy, 'k') - rest;   // vekt: masse 5 per kule · 9 = 45
  assert.ok(Math.abs(eh - 45 * BP.G / BM.SPRING.K) < 0.25 || heavy.pose().links[0].broken, `tung vekt: utstrekning ${eh.toFixed(2)}`);
}
// 2) fjær i trykk: den skyver (kloss over en fjær som står på «bakken» i et punkt), og bunner ut som en stopper (minFrac)
{
  const links = [gnd('s', 'spring', 'k', 0, 0)], placed = [P('k', 'weight', 0, 4)];   // fjæren hviler på et punkt i bakken, 4 lang, tung vekt over
  const sim = run(placed, links, 8); const y = cy(sim, 'k'), len = y - 0;
  assert.ok(len < 4 - 0.5, `trykk: fjæren er presset sammen (${len.toFixed(2)})`);
  assert.ok(len >= 4 * BM.SPRING.minFrac - 0.3, `bunner ut: lengden ${len.toFixed(2)} går ikke under ${(4 * BM.SPRING.minFrac).toFixed(2)}`);
  const light = run([P('k', 'block', 0, 4)], links, 8), l2 = cy(light, 'k'); assert.ok(l2 > len && l2 < 4.1, 'lett kloss presser mindre sammen enn tung vekt (kraft ∝ utslag)');
}
// 3) fjær ryker ved ekstrem strekk (som tau), og logges som linkbreak
{
  const sim = BP.createSim({ site: wide, placed: [P('k', 'weight', 0, 6)], links: [gnd('s', 'spring', 'k', 0, 9, { k: 0.05 })] }); let broke = null;
  for (let i = 0; i < 600 && !broke; i++) { sim.step(); broke = sim.drain().find((e) => e.type === 'linkbreak'); }
  assert.ok(broke && broke.kind === 'spring', 'fjæren ryker når den strekkes for mye');
}
// 4) trinse: motvekt. Last (lett) på gulvet på den ene siden, tung vekt høyt på den andre. Tauet går over et fast hjul; lengden bevares; vekten faller og løfter lasten
const flat = { id: 'f', w: 13, h: 14, deck: [{ u0: -6.5, u1: 6.5 }] };
const mid = (sim, id) => { const q = body(sim, id); const n = q.pts.length; return { u: q.pts.reduce((a, p) => a + p.u, 0) / n, v: q.pts.reduce((a, p) => a + p.v, 0) / n }; };
const WHEEL = { u: 0, v: 12 };
const ropeLen = (sim) => { const a = mid(sim, 'L'), b = mid(sim, 'W'); return Math.hypot(a.u - WHEEL.u, a.v - WHEEL.v) + Math.hypot(b.u - WHEEL.u, b.v - WHEEL.v); };
{
  const placed = [P('L', 'block', -1, 0.75), P('W', 'weight', 1, 7)], links = [lnk('p', 'pulley', 'L', 'W', WHEEL)];
  const sim = BP.createSim({ site: flat, placed, links }, { hold: true }); const len0 = sim.pose().links[0].len; assert.ok(len0 > 14, 'tauets lengde er med i visningen');
  let maxOver = 0; const l0 = ropeLen(sim);
  for (let i = 0; i < 10 * 60; i++) { sim.step(); if (i > 20) maxOver = Math.max(maxOver, ropeLen(sim) - l0 - 0.3); }
  assert.ok(maxOver < 0.25, `lengden bevares: avstandene over hjulet overstiger ikke tauet (${maxOver.toFixed(3)})`);
  assert.ok(cy(sim, 'L') > 5.5, `motvekten løfter lasten (${cy(sim, 'L').toFixed(2)} fra 0,75)`); assert.ok(cy(sim, 'W') < 2.5, 'motvekten faller til gulvet');
  assert.equal(sim.pose().links[0].broken, false);
}
// 5) trinse: lik spenning på begge sider. To like vekter henger i balanse; en tyngre side synker og løfter den lette
{
  const links = [lnk('p', 'pulley', 'A', 'B', WHEEL)];
  const sim = BP.createSim({ site: flat, placed: [P('A', 'weight', -1, 6), P('B', 'weight', 1, 6)], links }, { hold: true }); let tA = 0, tB = 0;
  for (let i = 0; i < 6 * 60; i++) sim.step();
  assert.ok(Math.abs(cy(sim, 'A') - cy(sim, 'B')) < 0.2 && cy(sim, 'A') > 4, `lik masse: balanse, ingen av dem faller (${cy(sim, 'A').toFixed(2)} / ${cy(sim, 'B').toFixed(2)})`); void tA; void tB;
  const sim2 = BP.createSim({ site: flat, placed: [P('A', 'weight', -1, 6), P('B', 'block', 1, 6)], links }, { hold: true }); for (let i = 0; i < 5 * 60; i++) sim2.step();
  assert.ok(cy(sim2, 'A') < 4 && cy(sim2, 'B') > 8, `den tunge siden synker og den lette stiger (${cy(sim2, 'A').toFixed(2)} / ${cy(sim2, 'B').toFixed(2)})`);
  // spenningen er lik: i likevekt (en vekt i hver ende) bærer tauet vekten av én vekt, ikke to
  const st = sim.pose().links[0].stress; assert.ok(st > 0.15 && st < 0.9, `spenning ${st.toFixed(2)} (en vekts tyngde 1440 av grensen 2600 ≈ 0,55)`);
}
// 6) trinse: tauet kan henge slakt (ensidig): uten last strammes ingenting, og et tau uten hjul (mangler g) ignoreres uten krasj
{
  const sim = BP.createSim({ site: flat, placed: [P('A', 'block', -3, 3), P('B', 'block', 3, 3)], links: [{ id: 'q', kind: 'pulley', a: 'A', la: { x: 0, y: 0 }, b: 'B', lb: { x: 0, y: 0 } }] }, { hold: true }); for (let i = 0; i < 120; i++) sim.step(); assert.equal(sim.pose().links.length, 0, 'trinse uten hjul gir ingen kobling');
}
// 7) determinisme: to kjøringer gir lik tilstand (fjær og trinse sammen, fire hundre steg)
{
  const mk = () => BP.createSim({ site: flat, placed: [P('H', 'plank_l', 0, 0.25), P('W', 'weight', 5, 5), P('K', 'block', -4, 4)], links: [gnd('h', 'hinge', 'H', -4, 0.25), lnk('p', 'pulley', 'H', 'W', { u: 0, v: 12 }), gnd('s', 'spring', 'K', -4, 8)] });
  const a = mk(), b = mk(); for (let i = 0; i < 400; i++) { a.step(); b.step(); }
  assert.deepEqual(a.pose(), b.pose(), 'samme bygg gir samme tilstand'); assert.equal(a.figure.x, b.figure.x);
  const r1 = BP.runSim({ site: wide, placed: [P('H', 'plank_l', 0, 0.25)], links: [] }), r2 = BP.runSim({ site: wide, placed: [P('H', 'plank_l', 0, 0.25)], links: [] }); assert.deepEqual(r1, r2);
}
// 8) valg i SETTINGS/admin: setSpringCfg endrer stivhet, demping og trinsefriksjon (og avviser tull)
{
  const K0 = BM.SPRING.K, d0 = BM.SPRING.damp, f0 = BM.PULLEY.fric; BM.setSpringCfg({ K: 400, damp: 0.3, fric: 0.1 }); assert.equal(BM.SPRING.K, 400); assert.equal(BM.SPRING.damp, 0.3); assert.equal(BM.PULLEY.fric, 0.1);
  BM.setSpringCfg({ K: -3, damp: NaN, fric: 'x' }); assert.equal(BM.SPRING.K, 400); BM.setSpringCfg({ K: K0, damp: d0, fric: f0 }); assert.equal(BM.SPRING.K, K0);
}
// 9) byggelogikk: fjær og trinse som koblinger (addLink), lagring, delekoder (gamle koder leses som før) og kostnad
const lab = JSON.parse(fs.readFileSync('levels/bygglab.level.json', 'utf8')), site5 = lab.build.sites.find((q) => q.lab.key === 'tau');
{
  assert.deepEqual(BL.LINK_KINDS.slice(0, 4), ['tape', 'hinge', 'rope', 'band'], 'de gamle festene har samme plass i koder'); assert.deepEqual(BL.LINK_KINDS.slice(4), ['spring', 'pulley']);
  const mkB = () => { const types = { a: 'plank_l', b: 'weight', c: 'block' }, B = BL.createBuild(site5, types, ['a', 'b', 'c']); BL.place(B, 'a', 0, 0.25, 0); BL.place(B, 'b', 6, 0.75, 0); BL.place(B, 'c', -6, 0.75, 0); return B; };
  const B = mkB();
  let r = BL.addLink(B, 'spring', 'c', null, { u: -6, v: 6 }); assert.ok(r.ok && r.link.kind === 'spring' && r.link.g, 'fjær fra del til underlag (hvor som helst)');
  r = BL.addLink(B, 'spring', 'a', 'c'); assert.ok(r.ok, 'fjær mellom to deler'); assert.equal(BL.addLink(B, 'spring', 'a', 'c').why, 'dup', 'ikke to like fjærer');
  assert.equal(BL.addLink(B, 'pulley', 'a', null, { u: 0, v: 5 }).why, 'part', 'trinsen går mellom to deler');
  r = BL.addLink(B, 'pulley', 'a', 'b'); assert.ok(r.ok && r.link.b === 'b' && r.link.g && r.link.g.v > 1.5, 'trinse mellom to deler: hjulet henger over delene'); assert.ok(r.link.g.v <= site5.h, 'hjulet ligger innenfor stedet');
  assert.ok(Math.abs(r.link.la.x) > 3, 'tauet festes i enden av planken (ikke midt på)'); assert.equal(BL.addLink(B, 'pulley', 'b', 'a').why, 'dup', 'ikke to trinser mellom samme deler');
  assert.deepEqual(BL.linkTargets(B, 'pulley', 'a'), { parts: ['c'], ground: false }, 'trinsen: ingen underlag-mål, og deler som alt har trinse mellom dere er ikke mål'); assert.equal(BL.linkTargets(B, 'spring', 'a').ground, true);
  const pul = B.links.find((l) => l.kind === 'pulley'), e = BL.linkEnds(B, pul); assert.equal(e.length, 2);
  assert.equal(BL.topLink(B, pul.g.u, pul.g.v, 0.6)?.id, pul.id, 'trinsen kan velges på hjulet');
  // lagring og «Fortsett»
  const data = JSON.parse(JSON.stringify(BL.serialize(B))); const B2 = BL.createBuild(site5, { a: 'plank_l', b: 'weight', c: 'block' }, ['a', 'b', 'c']); BL.restore(B2, data);
  assert.deepEqual(B2.links.map((l) => [l.kind, l.a, l.b, l.g]), B.links.map((l) => [l.kind, l.a, l.b, l.g].map((x) => (x && x.u !== undefined ? { u: +x.u.toFixed(3), v: +x.v.toFixed(3) } : x))), 'fjær og trinse (med hjul) overlever lagring');
  // delekode: rundtur, og trinsen har ti tall
  const code = BL.exportCode(B); assert.ok(code && code.startsWith('TLM1.'), 'koden får plass'); const imp = BL.importCode(code, B); assert.ok(imp.ok, 'koden leses: ' + imp.why); assert.deepEqual(imp.links.map((l) => [l.kind, l.a, l.b]), B.links.map((l) => [l.kind, l.a, l.b]));
  assert.deepEqual(imp.links.find((l) => l.kind === 'pulley').g, { u: +pul.g.u.toFixed(3), v: +pul.g.v.toFixed(3) }, 'hjulet i koden');
  // gamle koder (uten fjær og trinse) leses som før
  const Bo = mkB(); BL.addLink(Bo, 'hinge', 'a', 'c', null); BL.addLink(Bo, 'rope', 'a', null, { u: 0, v: 8 }); BL.addLink(Bo, 'band', 'b', null, { u: 6, v: 6 }); const old = BL.exportCode(Bo); assert.ok(BL.importCode(old, Bo).ok, 'kode uten fjær og trinse leses som før');
  const body = JSON.parse(Buffer.from(old.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); assert.ok(body[3].every((l) => l.length === 8), 'gamle koblinger har fortsatt åtte tall');
  // en trinse med bare åtte tall (uten hjul) avvises
  const bad = JSON.parse(JSON.stringify(body)); bad[3].push(['k9', 5, 'a', 0, 0, 'b', 0, 0]); const enc = (j) => { const b = BL.toB64(JSON.stringify(j)); return `TLM1.${b}.${BL.fnv(b)}`; }; assert.equal(BL.importCode(enc(bad), Bo).why, 'verdi', 'trinse uten hjul avvises');
  // kostnad: dyrere enn tau
  assert.ok(BB.linkCost('spring') > BB.linkCost('rope') && BB.linkCost('pulley') > BB.linkCost('rope') && BB.linkCost('tape') === 0, 'fjær og trinse er ikke billigere enn tau');
}
// 10) vindebro (Bygglab sted «Tau og gummi»): lett motvekt senker broen flatt og figuren kommer over; tung motvekt holder broen oppe; bak valget; deterministisk
{
  const sol = site5.lab.solutions.find((q) => q.links.some((l) => l.kind === 'pulley')), spr = site5.lab.solutions.find((q) => q.links.some((l) => l.kind === 'spring'));
  assert.ok(sol && spr && site5.lab.solutions.length >= 5, 'vindebro og fjærbro er løsninger på stedet'); assert.ok(sol.placed.some((p) => p.id === 'br') && sol.links.some((l) => l.kind === 'hinge'), 'broen sitter på et ledd');
  const tipV = (def) => { const sim = BP.createSim(def, { hold: true }); for (let i = 0; i < 420; i++) sim.step(); const br = sim.pose().parts.find((p) => p.id === 'br'); return br.pts[br.pts.length - 1].v; };
  const mk = (type) => ({ site: site5, placed: sol.placed.map((p) => (p.id === 'W' ? { ...p, type, v: type === 'pencil' ? 0.45 : 0.75 } : p)), links: sol.links });
  const light = BP.runSim(mk('pencil')), a = BP.runSim(mk('pencil')); assert.equal(light.result, 'won', 'lett motvekt: broen kommer ned og figuren går over'); assert.equal(light.linkBreaks.length + light.breaks.length, 0); assert.deepEqual(light, a, 'deterministisk');
  assert.ok(tipV(mk('pencil')) < 0.8, 'broen ligger flatt'); assert.ok(tipV(mk('weight')) > 2.5, 'tung motvekt (vekt) holder broen oppe som en rampe'); assert.ok(tipV(mk('block')) > 2.5, 'kloss også');
  assert.equal(BP.runSim({ site: site5, placed: sol.placed.filter((p) => p.id === 'br'), links: sol.links.filter((l) => l.kind === 'hinge') }).result, 'won', 'uten tau faller broen også ned (kutte tauet)');
  assert.equal(BP.runSim({ site: site5, placed: spr.placed, links: spr.links }).result, 'won', 'fjærbroen vinner');
  assert.equal(BP.runSim({ site: site5, placed: [...spr.placed, { id: 'w', type: 'weight', u: 0, v: 1.75, rot: 0 }], links: spr.links }).result, 'lost', 'for tung last brekker selv fjærbroen');
}
// 11) verktøy og tekster: bak valget; nb og en nevner knappene; filene ligger i lista i index.html
{
  assert.deepEqual(SL.toolKinds(false), ['tape', 'hinge', 'rope', 'band']); assert.deepEqual(SL.toolKinds(true), ['tape', 'hinge', 'rope', 'band', 'spring', 'pulley']);
  assert.ok(!SL.toolAllowed('spring', false) && SL.toolAllowed('spring', true) && SL.toolAllowed('rope', false) && !SL.toolAllowed('xx', true), 'valget skjuler bare de nye verktøyene');
  const pts = SL.springPoints({ x: 0, y: 0 }, { x: 100, y: 0 }); assert.ok(pts.length >= 8 && pts[0].x === 0 && pts.at(-1).x === 100, 'fjær: sikksakk fra ende til ende'); assert.ok(pts.some((q) => q.y > 3) && pts.some((q) => q.y < -3), 'sikksakk til begge sider');
  const g = SL.pulleyGeom({ x: 0, y: 100 }, { x: 50, y: 20 }, { x: 100, y: 100 }, 10); assert.ok(g.ta.y < 100 && Math.hypot(g.ta.x - 50, g.ta.y - 20) - 10 < 1e-6, 'tangentpunkt ligger på hjulet');
  assert.equal(SL.tensionMix(0), 0); assert.equal(SL.tensionMix(1.5), 1);
  for (const lang of ['nb', 'en']) { const { T } = makeT(() => lang); for (const k of ['build.tool.spring', 'build.tool.pulley', 'build.why.spring', 'build.why.pulley', 'build.link.pulley']) assert.ok(DICT_KEYS[lang].includes(k) && T(k) !== k, `${lang}:${k}`);
    assert.ok(!/\b(tast|taster|keyboard|mellomrom|space)\b/i.test(T('build.link.pulley') + T('build.why.pulley')), 'ingen taster nevnt'); assert.match(T('build.why.spring'), /STOPP|STOP/); }
  const html = fs.readFileSync('index.html', 'utf8'), list = (html.match(/const files = \[([^\]]+)\]/) || [])[1] || ''; for (const f of ['build_spring_logic', 'build_spring_view']) assert.ok(list.includes(`'${f}'`), `index.html: ${f} i lista`);
  const main = fs.readFileSync('main.js', 'utf8'); assert.match(main, /fl\('buildspring', 'spill'/); assert.match(main, /rg\('springk', 'admin'/); assert.match(main, /rg\('springdamp', 'admin'/); assert.match(main, /rg\('pulleyfric', 'admin'/);
  for (const f of ['build_spring_logic.js', 'build_spring_view.js']) assert.ok(!/from 'three'|THREE\./.test(fs.readFileSync(f, 'utf8')), `${f} bruker ikke three (ingen nye tegnekall eller shadere)`);
}
console.log('test_springpulley: ok');

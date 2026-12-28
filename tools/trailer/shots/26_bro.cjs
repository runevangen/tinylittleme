// 26_bro a-c: broen mellom sofaen og sofabordet (stue1), samme trekantbro i tre og i stål. a: byggeskjermen der stavene kommer én for én. b: trebroen ryker (PRØV). c: stålbroen holder. Broen, fysikken og bruddet er spillets egne; bare kameraet er vårt.
// R428: dette opptaket ble laget med v2.504 eller eldre (Stuen hadde da 60 cm uten øy, sted stue1). Vil du ta det opp på nytt, må STED og broen byttes til stue_oy.
// «Bygg i verden» er av i kinomodus; cine_opt tlm.buildinworld:true slår den på. Da driver cine.render(dt) byggetiden, så klippet tegner selv (tegner: true).
const V = require('./_staaende.cjs'), path = require('path');
const X = 8, Y = 8, Z = -14, STED = 'stue1', KN = [[-2000, 0], [2000, 0], [-4000, 2000], [0, 2000], [4000, 2000]];
const VEI = [[0, 2], [2, 3], [3, 1]], OPP = [[0, 4], [4, 2], [4, 5], [2, 5], [5, 3], [5, 6], [3, 6], [6, 1]];
const kode = async (n, stav) => { const e = await import(path.resolve(__dirname, '../../../build_logic.js')), b = e.toB64(JSON.stringify([2, STED, KN.slice(0, n), stav])); return e.CODE_PREFIX + b + '.' + e.fnv(b); };
const sett = async (cine, n, stav) => { if (!(await cine.build.import(await kode(n, stav)))) throw new Error('brokoden ble ikke tatt imot'); };
const alle = (mv, mo) => [...VEI.map((s) => [...s, mv]), ...OPP.map((s) => [...s, mo])];
const kam = (page, k) => page.evaluate((k) => { const w = window.__game.bld.world; w.cine3d = () => (k ? { k: 1, pos: k.pos, look: k.look, fov: k.fov, side: 1, shot: 'trailer' } : null); }, k);
const fig = (page) => page.evaluate(() => { const w = window.__game.bld.world, f = w.fig?.(), h = window.__trlH; return { f: f ? { x: f.x ?? f.u, y: f.y ?? f.v } : h || null, r: window.__game.bld.result?.state || '' }; });
async function aapne({ page, cine }, ui) { await cine.seed(1); await cine.step(5, 1 / 60); if (await page.evaluate(() => window.__game.bld.active)) await cine.build.close(); await cine.build.open(STED); for (let k = 0; k < 45; k++) await cine.render(1 / 30); if (!ui) await page.addStyleTag({ content: '#bld{opacity:0!important}' }); }
// forspillet går i en liten rute (raskt); før første bilde får siden full størrelse igjen
async function forspill({ page, cine }, lag) { const v = page.viewportSize(); await page.setViewportSize({ width: 108, height: 192 }); await page.waitForTimeout(200); await lag(); await page.setViewportSize(v); await page.waitForTimeout(600); await cine.render(0); }
const URL = ';tlm.buildinworld:true;tlm.difficulty:medium', base = { tegner: true, ticksPerFrame: 0.0001 }, sh = (n) => { const s = V.shot('stue', n); return { ...s, url: s.url + URL }; };
let l = null, sist = -1;
async function folg(page) { const q = await fig(page); if (q.f) l = l ? { x: V.mix(l.x, q.f.x, 0.2), y: V.mix(l.y, Math.min(0, q.f.y), 0.16) } : { x: q.f.x, y: 0 }; if (process.env.CLIP_DEBUG) console.log(JSON.stringify(q)); return l || { x: 0, y: 0 }; }
const ALL = {
  '26a_bygg': { ...base, format: { ...V.FORMAT, dsf: 1080 / 390, touch: true }, shot: sh(72), async setup(c) { await aapne(c, true); sist = -1; },
    async frame({ page, cine }, i) { const s = alle(0, 0), n = Math.max(0, Math.min(s.length, Math.floor((i - 6) / 4))); if (n !== sist && n > 0) { sist = n; await sett(cine, 5, s.slice(0, n)); } await cine.render(1 / 30); await V.text(page, i, [{ t: 'Så bygg.', a: 4, b: 70 }]); } },
  '26b_ryker': { ...base, format: V.FORMAT, shot: sh(108), async setup(c) { await forspill(c, async () => { await aapne(c); await c.cine.set('buildstrength', 0.7); await sett(c.cine, 2, VEI.map((s) => [...s, 0])); await c.cine.build.start(); for (let k = 0; k < 96; k++) await c.cine.render(1 / 30); }); l = null; },   // styrke 0,7 (innstillingen i Admin): plankene ryker midt på
    async frame({ page, cine }, i, n) { const p = await folg(page), e = V.sm(i / (n - 1)); await kam(page, { pos: [X + p.x + V.mix(1.9, 2.6, e), Y + V.mix(1.5, 0.4, e) + p.y * 0.35, Z + V.mix(6.4, 7.4, e)], look: [X + p.x + 0.35, Y + 0.3 + p.y * 0.75, Z], fov: 62 }); await cine.render(1 / 30); await V.text(page, i, [{ t: 'Ok. Prøv igjen.', a: 74, b: 106 }]); } },
  '26c_holder': { ...base, format: V.FORMAT, shot: sh(114), async setup(c) { await forspill(c, async () => { await aapne(c); await sett(c.cine, 5, alle(1, 1)); await c.cine.build.start(); for (let k = 0; k < 82; k++) await c.cine.render(1 / 30); }); l = null; },
    async frame({ page, cine }, i, n) { const p = await folg(page), e = V.sm(i / (n - 1)); await kam(page, { pos: [X + p.x + V.mix(0.35, 0.1, e), Y + V.mix(0.5, 1.3, e), Z + V.mix(6.0, 9.2, e)], look: [X + p.x + 0.1, Y + V.mix(1.0, 0.7, e), Z], fov: 60 }); await cine.render(1 / 22); await V.text(page, i, [{ t: 'Nå holder den.', a: 16, b: 84 }]); } },
  '26d_slutt': { ...base, format: V.FORMAT, shot: sh(150), async setup(c) { await forspill(c, async () => { await aapne(c); await sett(c.cine, 5, alle(1, 1)); await c.cine.build.start(); for (let k = 0; k < 236; k++) await c.cine.render(1 / 30); }); l = null; },
    async frame({ page, cine }, i, n) { const e = V.sm(V.cl(i / 105)); await folg(page); await kam(page, { pos: [X + V.mix(9.6, 10.6, e), Y + V.mix(1.6, 3.4, e), Z + V.mix(4.6, 10.4, e)], look: [X + V.mix(6.2, 6.8, e), Y + V.mix(1.0, 2.9, e), Z], fov: V.mix(58, 66, e) }); await cine.render(1 / 30); await V.text(page, i, [], { logo: V.seg(i, 58, 76), sub: V.seg(i, 82, 98), black: V.cl((i - (n - 14)) / 13) }); } },
};
module.exports = (id) => ({ id, ...ALL[id] });

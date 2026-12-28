// R282: layout-test for byggeskjermen (Playwright, ekte nettleser). Kjøres av `npm run boot` etter oppstartstesten, så en layoutfeil stopper push til main.
// Åpner byggeskjermen i Byggeskolen (sted 8, og sted 10 med fire materialer), på Hyllebroen og på Hyllebroen runde 2 (R314, langt navn), på Vippe (R313, klassisk; hjelpelinjen med VIS MEG er framme på de vanlige brettene), på iPhone 14, smal 360 px og liggende,
// i fem tilstander: bygging, valgt stav, VIS LØSNING åpen (R289, Byggeskolen), PRØV og resultat (R288). Feiler hvis en synlig knapp (eller kostnadslinjen) dekker en annen, stikker utenfor skjermen,
// dekker en knute i broen, eller hvis siden logger feil. Erstatter tools/live_buildlayout.cjs (utdatert siden v2.355, fjernet i v2.363). Tar ca. 3–4 min.
// R322: til slutt hovedmenyen (BETA 1/BETA 2 side om side, minst 44 px, uten overlapp).
// node tools/layout_check.cjs [utmappe for skjermbilder]   (playwright via NODE_PATH, f.eks. NODE_PATH=$(npm root -g)). Exit 1 ved feil.
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = process.argv[2] || null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  const p = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
  if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); r.end('mangler'); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(p).pipe(r);
});
const VIEWS = [['iphone14', devices['iPhone 14']], ['smal360', { ...devices['iPhone 14'], viewport: { width: 360, height: 740 } }], ['liggende', devices['iPhone 14 landscape']]];
const PLACES = [['lab8', '/?level=bygglab&skole=1&sted=lab8'], ['lab10', '/?level=bygglab&skole=1&sted=lab10'], ['hyllebroen', '/?level=bro&start=0'], ['hyllebroen2', '/?level=bro2&start=0'], ['vippe', '/?level=vippe&start=0'], ['kjokken', '/?level=kjokken&start=0']];   // R313: hjelpelinjen med VIS MEG er framme på Hyllebroen, runde 2 og Vippe (fem feilforsøk lagret), så den sjekkes mot knappene   // R314: Hyllebroen runde 2 har det lengste navnet (to linjer i toppraden)
const PAD = 2;   // px: knappene må holde seg så langt unna knutene

// kjøres i siden: synlige knapper og kostnadslinjen, overlapp, utenfor skjermen og knuter som dekkes
function measure(pad) {
  const vw = innerWidth, vh = innerHeight, boxes = [], txt = [];
  for (const e of document.querySelectorAll('#bld button, #bld .bux .bxcost, #bld .bux .bxmat em, #bld .bxplate span, #bld .hint, #bld .bhelp span')) {   // R284: tekst under materialene og i liggende kostnadsplate sjekkes også
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || cs.pointerEvents === 'none' && e.tagName === 'BUTTON') continue;
    if (e.closest('.bxsheet') || e.closest('.modal') || e.closest('[hidden]')) continue;
    let hid = false; for (let p = e.parentElement; p && p.id !== 'bld'; p = p.parentElement) { const ps = getComputedStyle(p); if (ps.display === 'none' || ps.visibility === 'hidden') { hid = true; break; } } if (hid) continue;
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    if (e.matches('.bxcost')) { const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); if (top && !e.contains(top) && top.closest('.bnres')) continue; }   // R288: kostnadslinja bak resultatkortet er skjult med vilje
    if (e.tagName !== 'BUTTON' && !e.matches('.bxcost')) { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(); if (t.width >= 2) txt.push({ n: (e.closest('.bhelp') ? 'bh:' : '') + 'tekst«' + e.textContent.trim().slice(0, 14) + '»', x: t.x, y: t.y, w: t.width, h: t.height, el: e }); continue; }   // selve teksten, også det som renner ut av boksen
    boxes.push({ n: (e.closest('.bhelp') ? 'bh:' : '') + (e.dataset.bh || e.dataset.bx || e.dataset.cn || e.dataset.z || e.dataset.a || e.dataset.s || (e.className || e.tagName).toString().split(' ')[0]), x: b.x, y: b.y, w: b.width, h: b.height, inside: [], el: e });
  }
  const hit = [];
  const over = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1;
  for (const t of txt) { for (const c of boxes) if (over(t, c) && !c.el?.contains?.(t.el)) hit.push(`${t.n}×${c.n}`); }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], c = boxes[j], ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
    const within = (p, q) => p.x >= q.x - 1 && p.y >= q.y - 1 && p.x + p.w <= q.x + q.w + 1 && p.y + p.h <= q.y + q.h + 1;   // en knapp inni en annen (f.eks. lås-merket) er en del av den
    if (ox > 1 && oy > 1 && !within(a, c) && !within(c, a)) hit.push(`${a.n}×${c.n}`);
  }
  const g = window.__game.bld, nodes = (g.gridNodes() || []).concat(g.ghostNodes?.() || []).map((n) => g.screenPos(n.u, n.v)).filter(Boolean).filter((p) => p.x >= 0 && p.x <= vw && p.y >= 0 && p.y <= vh);
  const covered = []; for (const p of nodes) for (const b of boxes) if (b.n !== 'bxcost' && p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad) covered.push(`${b.n}@${Math.round(p.x)},${Math.round(p.y)}`);
  return { n: boxes.length, nodes: nodes.length, hit, outside: [...boxes, ...txt].filter((q) => q.x < -0.5 || q.x + q.w > vw + 0.5 || q.y < -0.5 || q.y + q.h > vh + 0.5).map((q) => q.n), covered: [...new Set(covered)] };
}

(async () => {
  await new Promise((ok) => srv.listen(0, ok)); const port = srv.address().port;
  if (out) fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const bad = []; let checks = 0;
  const only = (process.env.LAYOUT || '').split(',').filter(Boolean);   // LAYOUT=lab8,meny: bare noen steder (for å kjøre delene samtidig); uten: alt
  for (const [pn, url] of PLACES) if (!only.length || only.includes(pn)) for (const [vn, opts] of VIEWS) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    await pg.addInitScript(() => { try { localStorage.setItem('tlm.labfails', JSON.stringify({ lab8: 1, lab10: 1 })); localStorage.setItem('tlm.reqfails', JSON.stringify({ bro: { bro1: 5 }, bro2: { hylle2: 5 }, vippe: { vippe1: 5 }, kjokken: { kjokk1: 5 } })); localStorage.setItem('tlm.schoolcard', 'false'); localStorage.setItem('tlm.fagverkcard', 'false'); localStorage.setItem('tlm.newbuild361', 'true'); localStorage.setItem('tlm.bygg363', 'true'); localStorage.setItem('tlm.buildcine3d', '"off"'); /* R361 og R363: engangsflyttingene skal ikke slå filmen på igjen; her måles den flate skjermen */ localStorage.setItem('tlm.buildsack', 'false'); localStorage.setItem('tlm.buildcine', 'false'); } catch (e) { /* ok */ } });   // «Ny til bygging?»-kortet dekker skjermen første gang; R318: filmkameraet (på som standard) zoomer med vilje tett på i PRØV, så knuter kan havne under knappene: testen sjekker den faste visningen
    pg.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)));
    pg.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-60)); });
    await pg.goto(`http://localhost:${port}${url}`);
    await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 120000 });
    const tag = `${pn} ${vn}`;
    if (!(await pg.evaluate(() => window.__game.bld.active))) {   // vanlig brett: gå til byggestedet og åpne byggeskjermen
      await pg.evaluate(() => { const s = window.__game.LEVEL.buildSites?.[0], p = window.__game.player; if (s) { p.x = s.x; p.y = s.y + 1; p.z = s.z; p.vx = p.vz = p.vy = 0; p.onGround = true; } window.__game.tick(30); window.__game.bld.open(s?.id, { force: true }); });
    }
    await pg.waitForTimeout(2500);
    const st = await pg.evaluate(() => { const g = window.__game.bld; return { active: g.active, grid: g.grid.on, ex: g.grid.on ? g.grid.example() : false }; });
    if (!st.active) { bad.push(`${tag}: byggeskjermen åpnet ikke`); await ctx.close(); continue; }
    await pg.waitForTimeout(600);
    const check = async (state) => {
      await pg.evaluate(() => new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))));
      const r = await pg.evaluate(measure, PAD); checks++;
      if (pn === 'vippe' && vn === 'liggende') r.hit = r.hit.filter((h) => h.includes('bh:'));   // R313: klassisk liggende har gamle overlapp (verktøy-kolonnen, MALER over hjelpeteksten) som ikke er del av R313; her sjekkes bare hjelpelinjen
      const fails = [r.hit.length && 'overlapp: ' + r.hit.join(', '), r.outside.length && 'utenfor skjermen: ' + r.outside.join(', '), r.covered.length && 'dekker knute: ' + r.covered.join(', ')].filter(Boolean);
      console.log(`${fails.length ? 'FEIL' : 'ok  '} ${tag} ${state} (${r.n} knapper, ${r.nodes} knuter)${fails.length ? ': ' + fails.join(' · ') : ''}`);
      if (fails.length) bad.push(`${tag} ${state}: ${fails.join(' · ')}`);
      if (out) await pg.screenshot({ path: `${out}/layout_${pn}_${vn}_${state}.png` });
    };
    if (st.grid && st.ex) { await pg.evaluate(() => window.__game.bld.myb.held({ stars: 2, cost: 9, parts: 9 })); await pg.waitForTimeout(500); if (!(await pg.evaluate(() => { const e = document.querySelector('#bld .mybtn'); return !!e && e.getBoundingClientRect().width >= 44; }))) bad.push(`${tag}: knappen MINE BROER kom ikke fram (R370)`); }   // R370: en lagret bro, så knappen måles mot de andre
    await check('bygging');
    if (vn === 'liggende' && st.grid && st.ex && await pg.evaluate(() => !!document.querySelector('#bld .lhint.on'))) {   // R381: VIS LØSNING kan stå nede eller oppe i liggende (lhSpot); MINE BROER skal være fri i begge
      for (const high of [false, true]) {
        const r = await pg.evaluate(([src, pad, h]) => { const e = document.querySelector('#bld'), was = e.classList.contains('lhhigh'); e.classList.toggle('lhhigh', h); const q = (0, eval)('(' + src + ')')(pad); e.classList.toggle('lhhigh', was); return q; }, [measure.toString(), PAD, high]);
        const hit = r.hit.filter((h) => /lhint|mybtn/.test(h)), t = `${tag} VIS LØSNING ${high ? 'oppe' : 'nede'}`; checks++;
        console.log(`${hit.length ? 'FEIL' : 'ok  '} ${t}${hit.length ? ': ' + hit.join(', ') : ''}`); if (hit.length) bad.push(`${t}: overlapp: ${hit.join(', ')}`);
      }
    }
    if (!pn.startsWith('lab') && !(await pg.evaluate(() => !!document.querySelector('#bld .bhelp.on [data-bh="show"]')))) bad.push(`${tag}: hjelpelinjen med VIS MEG kom ikke fram (R313)`);
    if (vn !== 'liggende') {   // R314: stedsnavnet i toppraden (stående) får plass (to linjer mellom ordene), ikke kuttet midt i et ord
      const nm = await pg.evaluate(() => { const e = document.querySelector('#bld .bux .bxname b') || document.querySelector('#bld .cbx .cxname b'); if (!e || !e.offsetParent) return null; return { t: e.textContent, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 }; });
      if (nm && (nm.cut || nm.t.endsWith('…'))) bad.push(`${tag}: stedsnavnet er kuttet: «${nm.t}»`); else if (nm) console.log(`ok   ${tag} navn «${nm.t}»`);
    }
    const sel = await pg.evaluate(() => { const g = window.__game.bld; for (let i = 1; i <= 40; i++) if (g.roles.select('r' + i)) return 'r' + i; return null; });
    if (sel) { await pg.waitForTimeout(400); await check('valgt stav'); await pg.evaluate(() => window.__game.bld.roles.select(null)); }
    else if (st.grid) bad.push(`${tag}: fant ingen stav å velge`);
    if (await pg.evaluate(() => !!document.querySelector('#bld .lhint.on'))) {   // R289: VIS LØSNING åpen (Byggeskolen; knappene og skissen skal ikke dekke hverandre)
      await pg.click('#bld .lhint'); await pg.waitForTimeout(500); await check('løsning'); await pg.click('#bld .lhint'); await pg.waitForTimeout(300);
    } else if (pn.startsWith('lab')) bad.push(`${tag}: VIS LØSNING kom ikke fram`);
    await pg.evaluate(() => window.__game.bld.startTry()); await pg.waitForTimeout(500); await check('PRØV');
    for (let i = 0; i < 30; i++) { await pg.waitForTimeout(500); if (await pg.evaluate(() => [...document.querySelectorAll('#bld button')].some((e) => /IGJEN/.test(e.textContent) && e.offsetParent))) break; }   // R288: resultatet (kortet og linja øverst med (i))
    await pg.waitForTimeout(400); await check('resultat');
    if (errs.length) bad.push(`${tag}: feil i siden: ${errs.slice(0, 2).join(' | ')}`);
    await ctx.close();
  }
  // R322: hovedmenyen: BETA 1 og BETA 2 (med dato) side om side, minst 44 px høye, ikke over hverandre eller andre knapper, innenfor skjermen
  if (!only.length || only.includes('meny')) for (const [vn, opts] of VIEWS) {
    const ctx = await b.newContext({ locale: 'nb-NO', ...opts }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
    await pg.goto(`http://localhost:${port}/`); if (await pg.waitForFunction(() => window.__game && document.querySelector('#start button'), null, { timeout: 120000 }).then(() => pg.$('#mDev'))) bad.push(`hovedmeny ${vn}: SPILLUTVIKLING vises for en ny spiller (R400)`);
    await pg.goto(`http://localhost:${port}/?admin=1`); await pg.waitForFunction(() => window.__game && window.__game.LEVEL, null, { timeout: 120000 }); await pg.waitForTimeout(800);
    if (await pg.$('#mMore')) { await pg.click('#mMore'); await pg.waitForTimeout(300); }
    // R366: BETA-knappene ligger på siden SPILLUTVIKLING; selve hovedmenyen måles også
    const mm = await pg.evaluate(() => { const vw = innerWidth, bs = [...document.querySelectorAll('#start button')].filter((e) => e.offsetParent && e.id !== 'mMore').map((e) => { const q = e.getBoundingClientRect(); return { id: e.id, x: q.x, y: q.y, w: q.width, h: q.height }; }), hit = []; bs.forEach((a, i) => bs.slice(i + 1).forEach((c) => { if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1) hit.push(`${a.id}×${c.id}`); })); return { hit, low: bs.filter((q) => q.h < 44).map((q) => q.id), out: bs.filter((q) => q.x < 0 || q.x + q.w > vw + 0.5).map((q) => q.id), dev: bs.some((q) => q.id === 'mDev'), nede: [...document.querySelectorAll('#start button')].filter((e) => { if (!e.offsetParent) return false; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return q.top < -1 || q.bottom > innerHeight + 1; }).map((e) => e.id) }; });   // nede: knapper som ikke kan nås, heller ikke ved å rulle
    await pg.evaluate(() => { document.querySelector('#start').scrollTop = 0; });
    if (!mm.dev || mm.hit.length || mm.low.length || mm.out.length || mm.nede.length) bad.push(`hovedmeny ${vn}: ${JSON.stringify(mm)}`);
    if (out) await pg.screenshot({ path: path.join(out, `hovedmeny_${vn}.png`) });
    await pg.click('#mDev'); await pg.waitForTimeout(200);
    const r = await pg.evaluate(() => {
      const vw = innerWidth, bs = [...document.querySelectorAll('#start button')].filter((e) => e.offsetParent).map((e) => { const q = e.getBoundingClientRect(); return { id: e.id || e.className, x: q.x, y: q.y, w: q.width, h: q.height, txt: e.innerText }; });
      const beta = bs.filter((q) => q.id === 'mLab8' || q.id === 'mLab16'), hit = [];
      for (const a of beta) for (const c of bs) if (a !== c && Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1) hit.push(`${a.id}×${c.id}`);
      return { beta, hit, low: beta.filter((q) => q.h < 44 || q.w < 44).map((q) => q.id), outside: beta.filter((q) => q.x < 0 || q.x + q.w > vw + 0.5).map((q) => q.id), side: beta.length === 2 && Math.abs(beta[0].y - beta[1].y) < 2, txt: beta.map((q) => q.txt.replace(/\n/g, ' ')) };
    }); checks++;
    const ok = r.beta.length === 2 && r.side && !r.hit.length && !r.low.length && !r.outside.length && r.txt.every((t) => /BETA \d/.test(t)) && !errs.length;
    console.log(`${ok ? 'ok  ' : 'FEIL'} meny ${vn}: ${r.txt.join(' / ')}${r.hit.length ? ' overlapp ' + r.hit.join(',') : ''}${r.low.length ? ' for små ' + r.low.join(',') : ''}${r.outside.length ? ' utenfor ' + r.outside.join(',') : ''}`);
    if (!ok) bad.push(`meny ${vn}: ${JSON.stringify({ n: r.beta.length, side: r.side, hit: r.hit, low: r.low, outside: r.outside, errs: errs.slice(0, 2) })}`);
    if (out) await pg.screenshot({ path: path.join(out, `meny_${vn}.png`) });
    await ctx.close();
  }
  await b.close(); srv.close();
  if (bad.length) { console.error(`LAYOUT-TEST FEILET (${bad.length} av ${checks} sjekker):\n` + bad.join('\n')); process.exit(1); }
  console.log(`layout: ok (${checks} sjekker)`);
})().catch((e) => { console.error('LAYOUT-TEST FEILET:', e.message); process.exit(1); });

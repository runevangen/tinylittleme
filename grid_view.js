// R72: rutenett-bygging, visning og berøring (DOM + canvas 2D). Logikken ligger i grid_logic.js; byggeskjermen (build.js) kobler inn med createGridUI().
// Alt går med trykk: trykk et punkt = knute, trykk en knute og så et punkt (eller en annen knute) = stav i valgt materiale, dra en knute = flytt, FJERN = slett valgt knute/stav.
// Målene er skjermbaserte (minst ca. 44 px: nærmeste rutenettpunkt innen en halv rute treffes), så en finger treffer også når brettet er zoomet ut (R70).
import { hasKinds, ropePaths, winchLack } from './grid_wheel_logic.js';   // R441
import { drawWheel, drawLoad, drawWinch, drawHoist } from './grid_wheel_view.js';
import { drawSpring } from './build_spring_view.js';   // R440
import { coilsOf } from './build_spring_logic.js';
import { looseShown, tiltPx, LOOSE } from './loose_end_logic.js';   // R431
import { GRID_MATS, GRID_MAT, ropeDrop, rodPrice } from './build_materials.js';
import { REAL, matName } from './bygg_real_logic.js';   // R251
import { isObjMat } from './bygg_obj_logic.js';   // R253
import { drawObjRod, drawObjRope } from './bygg_obj_view.js';
import { rodDepth25, nodeBall25, bridgeBack25, backDepth25 } from './build_view25_view.js';   // R137
import { guideCss } from './grid_guide_view.js';   // R75
import { shouldTipMode, showHelpBtn, shouldRestoreMode, getMode, setModeMem, KEY_TIP } from './grid_guide_logic.js';
import { applyExample, hasExample } from './grid_example.js';   // R73
import { darken, BEAM_NARROW } from './build_roles_view.js';
import { isLite, chipShown, chipAlpha, chipText, chipFlag, ROW } from './buildlite_logic.js';   // R236: Lite tekst
import { drawChip } from './buildlite_view.js';   // R157: bjelker tegnes mørkere og smalere
import { GRIDOPT, rodRoles } from './grid_logic.js';
import { isCalmText } from './calmtext_logic.js';   // R419
import { ROADHINT, ROADHINT_STYLE, roadHintSpans, floorSpans, showRoadTag, userRodCount } from './roadhint_logic.js';   // R325
import { styleParts, skelNodeRadius, nodeFill } from './buildstyle_logic.js';   // R219: Byggestil
import { drawRealRod, drawSkelLine } from './buildstyle_view.js';
import { allowedMats, gridAnchors, roadAnchors, extraAnchors, roadLevel, isGrid, setMode, isDeckRod, gridStep, siteHasGrid, latticePoints, nearestPoint, nodeOf, rodOf, nodeAt, rodLen, hitNode, hitRod, HIT, NODE_HIT_PX, gAddNode, gAddRod, gAddRodTo, gRemoveNode, gRemoveRod, gMoveNode, canMoveTo, maxLenOf } from './grid_logic.js';
import { dec } from './rest_text.js';

export const GRID_PX = 44;   // minste avstand (px) mellom rutenettpunkter i standardvisningen
export const gridCss = () => `
#bld .share button.bmode{display:none;white-space:normal;line-height:1.1;font-size:13px;max-width:120px}
#bld.hasgrid .share button.bmode{display:block}
#bld.sim .share button.bmode{display:none}
#bld.gridmode .bt.bot button[data-a="del"]{flex:0 1 240px}
#bld .gtools{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px);display:none;gap:6px;justify-content:center;padding:0 8px;pointer-events:none}
#bld.gridmode .gtools{display:flex}
#bld.gridmode.sim .gtools{display:none}
#bld .gsim{position:absolute;left:0;right:0;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px);display:none;gap:6px;justify-content:center;padding:0 8px;pointer-events:none}
#bld.gridmode.sim .gsim{display:flex}
#bld .gsim button{height:50px;flex:1 1 0;max-width:130px;font-size:15px}
#bld .gsim button.on{background:#7a4a14;border-color:#fff}
#bld .gsim button[disabled]{opacity:.35}
#bld .gtools button.ex{border-color:#3df0b0;color:#c9ffe8;flex:1.2 1 0;max-width:130px}
#bld:not(.gridex) .gtools button.ex{display:none}
#bld .gtools button{height:50px;flex:1 1 0;max-width:110px;font-size:14px}
#bld .gtools button.on{background:#7a4a14;border-color:#fff}
#bld .gtools button{box-shadow:inset 0 -7px 0 var(--mc,#c98a45)}
#bld.gridmode .tray,#bld.gridmode .tools,#bld.gridmode button[data-a="rotl"],#bld.gridmode button[data-a="rotr"],#bld.gridmode button[data-a="snap"]{display:none}
#bld.gridmode:not(.sim) .share,#bld.gridmode:not(.sim) .loads{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 56px)}
#bld.gridmode.hasloads:not(.sim) .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 56px + 56px + 48px)}
${guideCss()}
@media (orientation:landscape) and (max-height:520px){#bld .gtools{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px)}#bld .gtools button{height:40px}#bld.gridmode:not(.sim) .share,#bld.gridmode:not(.sim) .loads{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 44px)}#bld.gridmode.hasloads:not(.sim) .share{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 48px + 44px + 44px)}}
`;
export const gridMarkup = () => `<div class="gtools"><button data-g="wood"></button><button data-g="steel"></button><button data-g="rope"></button><button data-g="cable"></button><button data-g="spring"></button><button data-g="example" class="ex"></button></div><div class="gsim"><button data-gs="slow"></button><button data-gs="pause"></button></div>`;

const COMMA = (x) => dec(+x.toFixed(2));
export const colRow = (site, p) => { const a = gridAnchors(site), st = gridStep(site); return { c: Math.round((p.u - (a[0]?.u ?? 0)) / st), r: Math.round(p.v / st) }; };

export function createGridUI(ctx) {
  const tagGone = new Set();   // R325: steder der vei-lappen er skjult (logges én gang)
  let roadTag = null;   // R289: plassen til «VEI: lasten skal over her» (skjerm), så VIS LØSNING-lappene kan unngå den
  const { root, T, toast, logEv, buzz, audio, onChange } = ctx;   // ctx.store, ctx.guide (R75)
  let chipRod = null, chipAt = null;
  let mat = 'wood', selNode = null, selRod = null, gd = null, cursor = null, tHint = 0, dots = true;

  const B = () => ctx.getB(), site = () => ctx.site();
  const enabledHere = () => !!site() && siteHasGrid(site()) && ctx.getOn();
  const on = () => !!site() && enabledHere() && isGrid(B());
  const G = () => B().rg;
  const clearSel = () => { selNode = null; selRod = null; };
  const scale = () => ctx.view().scale;
  const logPt = (n) => { const q = colRow(site(), n); return `(${q.c}, ${q.r})`; };

  function sync() {   // knapper og klasser etter modus
    const s = site(); root.classList.toggle('hasgrid', !!s && enabledHere()); root.classList.toggle('gridmode', on());
    root.classList.toggle('gridex', on() && !!ctx.getHint() && hasExample(s) && !ctx.stageOn?.());   // R73: «SÅ SLIK» er en hjelp: borte på Ekspert og på steder uten kjøredekk
    const eb = root.querySelector('[data-g="example"]'); if (eb) eb.textContent = T('grid.example');
    simSync(speed, simDone);
    root.classList.toggle('gguidebtn', showHelpBtn({ enabled: enabledHere(), hint: !!ctx.getHint() }));   // R75: ?-knapp og MODUS-hint følger hjelpenivået
    root.classList.toggle('gmodetip', tipOn());
    const gb = root.querySelector('[data-a="gguide"]'); if (gb) gb.textContent = T('gguide.btn');
    if (s && B()) { B().gridMaxLen = ctx.getMaxLen(); B().gridCable = ctx.getCable ? ctx.getCable() !== false : true; B().gridPrune = ctx.getPrune ? ctx.getPrune() !== false : true; }
    const mb = root.querySelector('[data-a="mode"]'); if (mb) mb.textContent = !on() && enabledHere() && ctx.locked?.() ? T('grid.modeLocked') : T('grid.modeBtn', { m: T(on() ? 'grid.mode.grid' : 'grid.mode.classic') });
    const okMats = s ? allowedMats(s, ctx.getCable ? ctx.getCable() !== false : true) : GRID_MATS;   // R127: kabel bare på steder som har den (og når valget er på); site.grid.mats kan snevre inn
    if (on() && !okMats.includes(mat)) mat = okMats[0] || 'wood';
    for (const m of GRID_MATS) { const b = root.querySelector(`[data-g="${m}"]`); if (!b) continue; if (b.style) b.style.display = okMats.includes(m) ? '' : 'none'; b.textContent = matName(T, m, !!ctx.getReal?.()); b.style?.setProperty?.('--mc', GRID_MAT[m].color); b.classList.toggle('on', mat === m); b.setAttribute?.('aria-pressed', mat === m ? 'true' : 'false'); }
  }
  const tipOn = () => !!site() && ctx.store && shouldTipMode({ enabled: enabledHere(), inGrid: on(), hint: !!ctx.getHint() && ctx.getGuideOn?.() !== false, tipped: !!ctx.store.get(KEY_TIP, 0), locked: !!ctx.locked?.() });
  function toggleMode(why = 'knapp') {
    if (!site() || !enabledHere() || ctx.isSim()) return false;
    B().gridDeck = !!ctx.getDeck?.();   // R73: kjøredekk mellom ankrene (nytt bygg i rutenett-modus)
    const to = on() ? 'classic' : 'grid';
    if (to === 'grid' && ctx.locked?.()) { toast(ctx.lockText()); logEv('bygg', `rutenett låst ${site().id}: bestå forrige sted først`); buzz?.(12); return false; }   // R74: neste sted åpnes når forrige er bestått
    if (!setMode(B(), to)) return false;
    clearSel(); gd = null; cursor = null;
    if (ctx.store) { setModeMem(ctx.store, to); if (to === 'grid') ctx.store.set(KEY_TIP, 1); }   // R75: valget huskes, og MODUS-hintet har gjort nytten sin
    ctx.trayRender(); sync(); logEv('bygg', `modus ${to === 'grid' ? 'rutenett' : 'klassisk'} (${why}) ${site().id}`); onChange?.();
    if (to === 'grid') ctx.guide?.auto();   // R75: «Så slik» første gang
    return true;
  }
  // R75: ved inngang til et sted: rutenett igjen hvis det var sist valgt (og klassisk bygg er tomt, stedet er åpent)
  function restoreMode() {
    if (!site() || !ctx.store || !shouldRestoreMode({ mem: getMode(ctx.store), enabled: enabledHere(), inGrid: on(), locked: !!ctx.locked?.(), placed: B().placed.length > 0 })) return false;
    return toggleMode('husket');
  }
  const modeTip = () => (tipOn() ? T('gguide.modeTip') : '');
  // R73: SÅ SLIK: legger et ferdig fagverk på stedet (kan angres)
  function example() {
    if (!on() || ctx.isSim()) return false;
    const r = applyExample(B()); if (!r.ok) { toast(T('grid.example.none')); return false; }
    clearSel(); gd = null; logEv('bygg', `eksempelbro lagt inn: ${r.rods} staver (${site().id})`); toast(T('grid.example.done')); buzz?.(10); ctx.trayRender(); onChange?.(); return true;
  }
  // R73: SLOW og PAUSE under prøven (bare tempoet i visningen; fysikken er uberørt)
  let speed = 'play', simDone = false;
  function simSync(sp = speed, done = simDone) {
    speed = sp; simDone = done;
    for (const k of ['slow', 'pause']) { const b = root.querySelector(`[data-gs="${k}"]`); if (!b) continue; const act = speed === k; b.textContent = k === 'pause' ? T(act ? 'grid.resume' : 'grid.pause') : T('grid.slow'); b.classList.toggle('on', act); b.disabled = !!done; b.setAttribute?.('aria-pressed', act ? 'true' : 'false'); }
  }
  function setSpeed(k) {
    if (simDone) return speed; const to = k === 'play' ? 'play' : speed === k ? 'play' : k;
    if (to !== speed) { simSync(to, simDone); logEv('bygg', `tempo ${to === 'play' ? 'vanlig' : to === 'slow' ? 'sakte' : 'pause'}`); }
    return speed;
  }
  function setMat(m) { if (m === 'example') { example(); return; } if (!GRID_MATS.includes(m)) return; if (site() && !allowedMats(site(), ctx.getCable ? ctx.getCable() !== false : true).includes(m)) { logEv('material_avvist', `${m} ikke tillatt på ${site().id}`); try { toast(T('bux.matNo', { mat: T('grid.mat.' + m), list: allowedMats(site(), ctx.getCable ? ctx.getCable() !== false : true).map((x) => T('grid.mat.' + x)).join(', ') })); } catch { /* ok */ } return; } mat = m; sync(); logEv('bygg', `materiale ${m}`); }
  const fail = (r) => toast(T('grid.err.' + (r.why || 'same'), { n: COMMA(maxLenOf(B())), max: B()?.rg?.maxRods || '' }));

  // ---- trykk ----
  function pickNode(x, y) { const w = ctx.toWorld(x, y); return hitNode(G(), w.u, w.v, scale(), Math.min(HIT.node, Math.max(NODE_HIT_PX, 0.5 * gridStep(site()) * scale()))); }
  function down(e, x, y) {
    cursor = null; const n = pickNode(x, y), w = ctx.toWorld(x, y);
    const p = nearestPoint(site(), w.u, w.v); if (p) cursor = { u: p.u, v: p.v, down: true, t0: ctx.now() };
    if (n) { gd = { id: n.id, pid: e.pointerId, x0: x, y0: y, x, y, moved: false }; try { root.setPointerCapture(e.pointerId); } catch { /* ok */ } return true; }
    ctx.startPan(e, x, y); return false;
  }
  function move(e) {
    if (!gd || e.pointerId !== gd.pid) return false;
    const r = ctx.loc(e); gd.x = r.x; gd.y = r.y; if (Math.hypot(r.x - gd.x0, r.y - gd.y0) > 10) gd.moved = true;
    if (gd.moved) { const w = ctx.toWorld(r.x, r.y), p = nearestPoint(site(), w.u, w.v); if (p) cursor = { u: p.u, v: p.v, down: true, t0: ctx.now() }; }
    return true;
  }
  function up(e) {
    if (!gd || e.pointerId !== gd.pid) return false;
    const d = gd; gd = null; if (cursor) cursor.down = false;
    if (!d.moved) { tapNode(d.id); return true; }
    const w = ctx.toWorld(d.x, d.y), n = nodeOf(G(), d.id); if (!n) return true;
    if (n.fixed) { toast(T('grid.anchorFixed')); return true; } if (n.deck) { toast(T('grid.deckFixed')); return true; }
    const r = gMoveNode(B(), d.id, w.u, w.v);
    if (r.ok && r.moved) { logEv('bygg', `knute ${d.id} flyttet til ${logPt(r.node)}`); buzz?.(8); audio?.bknot?.(); selNode = d.id; selRod = null; ctx.trayRender(); onChange?.(); }
    else if (!r.ok) { fail(r); buzz?.(12); }
    return true;
  }
  function release() { if (cursor) cursor.down = false; }
  function tapNode(id) {
    const n = nodeOf(G(), id); if (!n) return;
    if (!selNode || !nodeOf(G(), selNode)) { selNode = id; selRod = null; buzz?.(5); return; }
    if (selNode === id) { selNode = null; return; }
    const r = gAddRod(B(), selNode, id, mat);
    if (r.ok) { added(r); selNode = id; } else { fail(r); if (r.why === 'dup') selNode = id; }
  }
  function added(r) {
    if (r.rod.mat === 'cable') logEv('bygg', `kabel ${r.rod.id} lengde ${COMMA(r.len)} sted ${site()?.id}`);   // R127
    logEv('bygg', `stav ${r.rod.id} ${r.rod.mat} lengde ${COMMA(r.len)} kost ${r.cost}${r.newNode ? ' (ny knute ' + logPt(r.node) + ')' : ''}`);
    { const ex = extraAnchors(site()), hit = [r.rod.a, r.rod.b].map((id) => nodeOf(G(), id)).find((n) => n?.fixed && ex.some((e) => Math.abs(e.u - n.u) < 1e-3 && Math.abs(e.v - n.v) < 1e-3)); if (hit) logEv('bygg', `stav festet i ekstra feste (${hit.v < 0 ? 'i bakken under broen' : 'bak på kanten'}) ${logPt(hit)}`); }   // R266
    buzz?.(10); audio?.brod?.(r.rod.mat); selRod = null; ctx.trayRender(); onChange?.();
  }
  // trykk på et sted uten knute (build.js kaller denne når fingeren slippes uten å ha panorert)
  function tapPoint(x, y) {
    const w = ctx.toWorld(x, y), sc = scale(), near = nearestPoint(site(), w.u, w.v, Math.max(0.62 * gridStep(site()), Math.min(HIT.near, Math.max(28, 0.5 * gridStep(site()) * sc)) / sc)), pxTo = (p) => Math.hypot(p.u - w.u, p.v - w.v) * sc;
    const rod = hitRod(G(), w.u, w.v, sc, HIT.tapRod);
    if (rod && (!near || pxTo(near) > 18)) { if (selRod === rod.id && ctx.rodAgain?.(rod.id)) return; selRod = rod.id; selNode = null; buzz?.(5); return; }   // R278: samme stav en gang til = gulv <-> bjelke
    if (!near) { clearSel(); return; }
    const ex = nodeAt(G(), near.u, near.v);
    if (ex) { tapNode(ex.id); return; }
    if (selNode && nodeOf(G(), selNode)) {
      const r = gAddRodTo(B(), selNode, near.u, near.v, mat);
      if (r.ok) { added(r); selNode = r.node ? r.node.id : selNode; } else fail(r);
      return;
    }
    const r = gAddNode(B(), near.u, near.v);
    if (r.ok) { selNode = r.node.id; selRod = null; logEv('bygg', `knute ${r.node.id} ${logPt(r.node)}`); buzz?.(8); ctx.trayRender(); onChange?.(); } else fail(r);
  }
  const pruned = () => { const n = B().lastPruned?.length || 0; if (n) logEv('bygg', `R154: ryddet ${n} løse knuter etter fjerning`); };   // R154: loggføres så rapporten viser at rydding skjedde
  function del() {
    if (selRod && rodOf(G(), selRod)) { const id = selRod; if (isDeckRod(rodOf(G(), id))) { toast(T('grid.deckFixed')); return false; } gRemoveRod(B(), id); audio?.bpop?.(); selRod = null; logEv('bygg', `fjernet stav ${id}`); pruned(); ctx.trayRender(); onChange?.(); return true; }
    if (selNode) { const n = nodeOf(G(), selNode); if (n?.fixed) { toast(T('grid.anchorFixed')); return false; } if (n?.deck) { toast(T('grid.deckFixed')); return false; } if (n && gRemoveNode(B(), selNode)) { logEv('bygg', `fjernet knute ${selNode}`); pruned(); audio?.bpop?.(); selNode = null; ctx.trayRender(); onChange?.(); return true; } }
    toast(T('grid.delNone')); return false;
  }

  // ---- tegning ----
  const posOf = (n) => {
    if (gd && gd.id === n.id && gd.moved) { const w = ctx.toWorld(gd.x, gd.y), p = canMoveTo(B(), n.id, w.u, w.v); return p ? { u: p.u, v: p.v, ok: true } : { u: w.u, v: w.v, ok: false }; }
    return { u: n.u, v: n.v, ok: true };
  };
  function draw(sx, tNow, g2) {
    const S = site(), Gd = G(), sc = scale(), t25 = !!ctx.getTilt?.(), sp = styleParts(ctx.getStyle ? ctx.getStyle() : 'bridge', ctx.isSim()), skelOnly = sp.skel && !sp.real;   // R219
    // rutenettpunkter (små prikker)
    g2.fillStyle = `rgba(255,255,255,${ctx.getReal?.() ? REAL.dotAlpha : REAL.dotAlphaOff})`; g2.beginPath();   // R251: svakere punkter i virkeligheten
    if (dots) for (const p of latticePoints(S)) { const q = sx(p.u, p.v); g2.moveTo(q.x + 2.5, q.y); g2.arc(q.x, q.y, 2.5, 0, 7); }
    g2.fill();
    // staver
    const p2 = new Map(Gd.nodes.map((n) => [n.id, posOf(n)]));
    // R100: veien går mellom de to ankrene (samme høyde). Uten fast dekk tegnes en blass «vei» her som peker ut hvor lasten skal over; staver du legger langs den blir veibane, resten er konstruksjonen som bærer
    const anAll = gridAnchors(S).slice().sort((a, b) => a.u - b.u), an2 = roadAnchors(S).slice().sort((a, b) => a.u - b.u), roadV = roadLevel(S);   // R266: veien går mellom de to FØRSTE ankrene; ekstra fester (bakke, bak på kanten, tårn) tegnes for seg
    const roles = GRIDOPT.pass ? rodRoles(B()) : null;   // R157: rollen styrer tegningen: gulv = veibane (lys kant), bjelke = mørkere og smalere, tau som før. Av (⚙ → Admin) = som før (veilinjen)
    const onRoad = (r) => { if (roles) return roles.get(r.id) === 'gulv' && r.mat !== 'rope' && r.mat !== 'cable' && r.mat !== 'spring'; if (r.deck) return true; if (roadV == null || r.mat === 'rope' || r.mat === 'cable' || r.mat === 'spring') return false; const a = p2.get(r.a), b = p2.get(r.b); return !!a && !!b && Math.abs(a.v - roadV) < 1e-6 && Math.abs(b.v - roadV) < 1e-6; };
    roadTag = null;
    if (roadV != null && !ctx.isSim() && ROADHINT.thin && !Gd.deck) {   // R325: én tynn, svak stiplet linje der lasten skal gå, borte der det ligger gulv; lappen bare før første del
      g2.lineCap = 'butt'; g2.setLineDash(ROADHINT_STYLE.dash); g2.strokeStyle = ROADHINT_STYLE.color; g2.lineWidth = ROADHINT_STYLE.width; g2.beginPath();
      for (const [ua, ub] of roadHintSpans(an2[0].u, an2[1].u, floorSpans(Gd.rods, onRoad, (id) => p2.get(id)))) { const qa = sx(ua, roadV), qb = sx(ub, roadV); g2.moveTo(qa.x, qa.y); g2.lineTo(qb.x, qb.y); }
      g2.stroke(); g2.setLineDash([]); g2.lineCap = 'round';
      const pa = sx(an2[0].u, roadV), pb = sx(an2[1].u, roadV), n = userRodCount(Gd.rods, isDeckRod), key = S.id || S.name || '?';
      if (showRoadTag({ fixedDeck: !!Gd.deck, userRods: n, calm: isCalmText() })) { const tx = T('grid.roadGhost'); tag(g2, tx, (pa.x + pb.x) / 2, pa.y + 26); const w = g2.measureText(tx).width + 12; roadTag = { x0: (pa.x + pb.x) / 2 - w / 2, y0: pa.y + 13, x1: (pa.x + pb.x) / 2 + w / 2, y1: pa.y + 33 }; tagGone.delete(key); }   // R289: VIS LØSNING-lappene unngår denne
      else if (!tagGone.has(key)) { tagGone.add(key); logEv('bygg', 'R325: vei-lappen skjult etter første del'); }
    } else if (roadV != null && !ctx.isSim()) {   // fast veibane (grid.deckFixed) eller ⚙ av: som før (R100)
      const pa = sx(an2[0].u, roadV), pb = sx(an2[1].u, roadV), dw = 16;
      g2.lineCap = 'butt'; g2.globalAlpha = 0.8; g2.strokeStyle = '#59606d'; g2.lineWidth = dw; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();
      g2.setLineDash([7, 6]); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.setLineDash([]); g2.globalAlpha = 1; g2.lineCap = 'round';
      if (!Gd.deck) { const tx = T('grid.roadGhost'); tag(g2, tx, (pa.x + pb.x) / 2, pa.y + 26); const w = g2.measureText(tx).width + 12; roadTag = { x0: (pa.x + pb.x) / 2 - w / 2, y0: pa.y + 13, x1: (pa.x + pb.x) / 2 + w / 2, y1: pa.y + 33 }; }   // R289: VIS LØSNING-lappene unngår denne
    }
    const inWall = (e) => roadV != null && e.v < roadV - 1e-6 && anAll.some((a) => Math.abs(a.u - e.u) < 1e-6 && Math.abs(a.v - roadV) < 1e-6);   // R466: rett under en veikant er det vegg, ikke gulv
    if (roadV != null) for (const e of extraAnchors(S)) {   // R266: fundament under fester som ikke er veien: en liten sokkel, så de leses som «her kan du feste» (søyle fra bakken, bakstag til et tårn)
      const q = sx(e.u, e.v), below = e.v < roadV - 1e-6;
      if (inWall(e)) { g2.fillStyle = '#1a1208'; g2.fillRect(q.x - 9, q.y - 16, 18, 32); g2.fillStyle = '#8b8f99'; g2.fillRect(q.x - 7, q.y - 14, 14, 28); g2.fillStyle = '#3a3f4a'; for (const d of [-11, 9]) g2.fillRect(q.x - 1.5, q.y + d, 3, 3); continue; }   // R466: beslag i siden av møbelet, ingen søyle
      const wf = below && ctx.getWorld?.() ? sx(e.u, -(S.y || 0)).y : null, hh = below ? (wf === null ? g2.canvas.height : Math.max(10, wf - q.y - 3)) : 11;   // R306: i «Bygg i verden» står sokkelen på det ekte 3D-gulvet (y = 0), ikke ned til bunnen av skjermen   // under veien: en steinsokkel som står på bunnen av hullet (festet svever ikke)
      g2.fillStyle = '#1a1208'; g2.fillRect(q.x - 15, q.y + (below ? 3 : 5), 30, hh); g2.fillStyle = below ? '#6f7480' : '#7a6a58'; g2.fillRect(q.x - 13, q.y + (below ? 5 : 7), 26, below ? hh : 7); if (below) { g2.fillStyle = '#8b8f99'; g2.fillRect(q.x - 17, q.y + 3, 34, 8); }
    }
    for (const lo of anAll) for (const hi of anAll) if (hi !== lo && !inWall(lo) && Math.abs(hi.u - lo.u) < 1e-6 && hi.v > lo.v + 1e-6) {   // R127: tårn (ankre rett over hverandre) tegnes som en stolpe, så Hengebro leses som to tårn
      const pa = sx(lo.u, lo.v), pb = sx(hi.u, hi.v); g2.lineCap = 'butt'; g2.strokeStyle = '#1a1208'; g2.lineWidth = 12; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.strokeStyle = '#7a6a58'; g2.lineWidth = 8; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.lineCap = 'round';
    }
    const dblOn = !!(Gd.dbl && (ctx.getDouble ? ctx.getDouble() : true)); let backV = null;
    if (dblOn && t25) backV = bridgeBack25(g2, { rods: Gd.rods, nodes: Gd.nodes, p2, sx, matCol: (m) => GRID_MAT[m]?.color, z: backDepth25(sc) });   // R244: bakflaten FØR forsiden: én bred 3D-bro
    const ld = ctx.isSim() ? null : looseShown(B(), p2), lpv = ld && sx(p2.get(ld.pivot).u, p2.get(ld.pivot).v), lend = ld && sx(p2.get(ld.end).u, p2.get(ld.end).v);   // R431: løs ende tegnes stiplet og på skrå ned fra hengslet
    const lp = (id) => { const n = p2.get(id), q = sx(n.u, n.v); return ld.nodes.has(id) ? { x: q.x, y: q.y + tiltPx(q.x - lpv.x, lend.x - lpv.x) } : q; };
    for (const r of Gd.rods) {
      if (ld && ld.rods.has(r.id) && onRoad(r) && p2.get(r.a) && p2.get(r.b)) { const pa = lp(r.a), pb = lp(r.b), w = Math.max(10, GRID_MAT[r.mat].h * sc); g2.lineCap = 'butt';
        for (const [c, lw, d] of [['rgba(26,18,8,.75)', w + 4, []], [selRod === r.id ? '#ffffff' : LOOSE.color, w, LOOSE.dash]]) { g2.setLineDash(d); g2.strokeStyle = c; g2.lineWidth = lw; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); } g2.setLineDash([]); g2.lineCap = 'round'; continue; }
      const a = p2.get(r.a), b = p2.get(r.b); if (!a || !b) continue; const m = GRID_MAT[r.mat], pa = sx(a.u, a.v), pb = sx(b.u, b.v), beam = !!roles && roles.get(r.id) === 'bjelke', w = Math.max(r.mat === 'rope' ? 3 : beam ? 4 : 5, m.h * sc * (beam ? BEAM_NARROW : 1)), isSel = selRod === r.id, mcol = beam ? darken(m.color, 0.28) : m.color;
      g2.lineCap = 'round';
      if (onRoad(r) && ctx.getObj?.() && isObjMat(r.mat) && r.mat !== 'rope') {   // R256: veistaven tegnes som gjenstanden (jernlist) også i redigeringen, med en tynn stiplet midtlinje så det fortsatt leses som vei
        drawObjRod(g2, pa, pb, w, r.mat, { sel: isSel }); g2.setLineDash([7, 6]); g2.strokeStyle = 'rgba(255,210,63,.9)'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.setLineDash([]); g2.lineCap = 'round'; continue;
      }
      if (onRoad(r)) {   // R100: veibanen ser ut som en vei (grå asfalt, lys kant, gul midtstripe) så den ikke blandes med konstruksjonen som bærer den
        const dw = Math.max(w + 6, 13);
        if (t25) rodDepth25(g2, pa, pb, dw, '#4a505c', () => { g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); }, true);   // R137: tykk plate
        g2.lineCap = 'butt'; g2.strokeStyle = isSel ? '#ffffff' : '#e9eef7'; g2.lineWidth = dw + 4; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();
        g2.strokeStyle = '#4a505c'; g2.lineWidth = dw; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();
        g2.setLineDash([7, 6]); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.setLineDash([]);
        g2.lineCap = 'round'; continue;
      }
      const drop = ropeDrop(r.mat, pb.x - pa.x, pb.y - pa.y), cab = drop > 0, cx = (pa.x + pb.x) / 2, cy = (pa.y + pb.y) / 2 + drop;   // R127/R246: tau og kabel henger ned (kvadratisk kurve), mest når de ligger vannrett; fysikken har samme slakk (ropeLen)
      if (r.mat === 'spring' && !skelOnly) { drawSpring(g2, pa, pb, { base: m.color, scale: sc, sel: isSel, coils: coilsOf(Math.hypot(b.u - a.u, b.v - a.v)) }); continue; }   // R440
      const seg = () => { g2.beginPath(); g2.moveTo(pa.x, pa.y); if (cab) g2.quadraticCurveTo(cx, cy, pb.x, pb.y); else g2.lineTo(pb.x, pb.y); };
      if (skelOnly) continue;   // R219: bare skjelett: stavene tegnes som gule linjer etterpå
      if (t25) rodDepth25(g2, pa, pb, w, mcol, seg, false, !!(ctx.getObj?.() && isObjMat(r.mat)));   // R279: gjenstander får bare skygge, ingen brun bakside   // R137: tykkelse og skygge (samme linje som før)
      if (ctx.getObj?.() && isObjMat(r.mat)) { if (r.mat === 'rope') drawObjRope(g2, pa, pb, w, seg, { sel: isSel }); else drawObjRod(g2, pa, pb, w, r.mat, { sel: isSel }); continue; }   // R253: staven tegnes som gjenstanden (blyant, jernlist, snor)
      if (sp.real && !cab) { drawRealRod(g2, pa, pb, w, r.mat, mcol, isSel); continue; }   // R219: ekte materialtegning (skjelettet legges over etterpå)
      g2.strokeStyle = isSel ? '#ffffff' : '#1a1208'; g2.lineWidth = w + (isSel ? 6 : beam ? 3 : 4); seg(); g2.stroke();
      g2.strokeStyle = mcol; g2.lineWidth = w; seg(); g2.stroke();
      if (cab && r.mat === 'cable') { g2.setLineDash([2, 5]); g2.strokeStyle = '#5b6672'; g2.lineWidth = Math.max(1, w * 0.4); seg(); g2.stroke(); g2.setLineDash([]); }
      if (r.mat === 'steel') { g2.strokeStyle = beam ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.55)'; g2.lineWidth = Math.max(1.5, w * 0.25); const oy = beam ? 0 : w * 0.18; g2.beginPath(); g2.moveTo(pa.x, pa.y - oy); g2.lineTo(pb.x, pb.y - oy); g2.stroke(); }   // R157: bjelker har ingen lys kant på oversiden (glansen ligger midt i)
      if (r.mat === 'rope') { g2.setLineDash([4, 4]); g2.strokeStyle = '#6b4a1a'; g2.lineWidth = Math.max(1.5, w * 0.5); seg(); g2.stroke(); g2.setLineDash([]); }
    }
    if (sp.skel) for (const r of Gd.rods) {   // R219: tynn gul skjelettlinje over hver stav (veibanen har sin egen stripe); valgt stav lyser sterkere
      if (onRoad(r)) continue; const a = p2.get(r.a), b = p2.get(r.b); if (!a || !b) continue; const pa = sx(a.u, a.v), pb = sx(b.u, b.v);
      if (ropeDrop(r.mat, pb.x - pa.x, pb.y - pa.y) > 0) { const cx = (pa.x + pb.x) / 2, cy = (pa.y + pb.y) / 2 + ropeDrop(r.mat, pb.x - pa.x, pb.y - pa.y); drawSkelLine(g2, pa, pb, selRod === r.id, skelOnly, () => { g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.quadraticCurveTo(cx, cy, pb.x, pb.y); }); }
      else drawSkelLine(g2, pa, pb, selRod === r.id, skelOnly);
    }
    if (dblOn && !t25) {   // R123: dobbel bro: planet bak vises svakt, litt forskjøvet, med stiplede tverrstag fra hver knute
      const off = Math.max(14, Math.min(24, sc * 0.5)); g2.save(); g2.lineCap = 'round'; g2.globalAlpha = 0.55; g2.strokeStyle = '#9fd0ff'; g2.lineWidth = 4;
      for (const r of Gd.rods) { if (r.deck) continue; const a = p2.get(r.a), b = p2.get(r.b); if (!a || !b) continue; const pa = sx(a.u, a.v), pb = sx(b.u, b.v); g2.beginPath(); g2.moveTo(pa.x + off, pa.y - off); g2.lineTo(pb.x + off, pb.y - off); g2.stroke(); }
      g2.setLineDash([3, 4]); g2.lineWidth = 2; for (const n of Gd.nodes) { if (n.fixed) continue; const q = sx(n.u, n.v); g2.beginPath(); g2.moveTo(q.x, q.y); g2.lineTo(q.x + off, q.y - off); g2.stroke(); } g2.setLineDash([]); g2.restore(); { const an = Gd.nodes.filter((n) => n.fixed).sort((x, y) => y.u - x.u)[0], q = an && sx(an.u, an.v); if (q) tag(g2, T('d25.back'), q.x + off, q.y - off - 16); }
    }
    if (backV) { const an = Gd.nodes.filter((n) => n.fixed), qs = an.map((n) => sx(n.u, n.v)); if (qs.length) tag(g2, T('d25.back'), qs.reduce((t, q) => t + q.x, 0) / qs.length + backV.x, Math.min(...qs.map((q) => q.y)) + backV.y - 16); }   // midt bak, så den ikke havner på flaggene   // R244
    // R100: «VEI»-merke midt på veibanen
    { const dr = Gd.rods.filter((r) => r.deck); if (dr.length) { const m = dr[Math.floor(dr.length / 2)], a = p2.get(m.a), b = p2.get(m.b); if (a && b) { const q = sx((a.u + b.u) / 2, (a.v + b.v) / 2); tag(g2, T('grid.deckLabel'), q.x, q.y + 20); } } }
    // knuter
    const wheelsOk = hasKinds(Gd) ? new Set(ropePaths(Gd).flatMap((p) => p.nodes.slice(1, -1))) : null;   // R441
    if (wheelsOk) drawHoist(g2, Gd, sx);   // R443
    if (wheelsOk) for (const n of Gd.nodes) if (n.kind === 'load') { const p = p2.get(n.id); drawLoad(g2, sx(p.u, p.v), sc); }
    for (const n of Gd.nodes) {
      const p = p2.get(n.id), q = sx(p.u, p.v), isSel = selNode === n.id, rr = sp.skel ? skelNodeRadius(n.fixed, isSel, skelOnly) : n.fixed ? 8 : 7;
      if (isSel) { g2.beginPath(); g2.arc(q.x, q.y, 13 + 2 * Math.sin(tNow * 6), 0, 7); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 3; g2.stroke(); }
      const nf = sp.skel ? nodeFill(n, p.ok, isSel) : !p.ok ? '#ff6a5a' : n.fixed ? '#3df0b0' : n.deck ? '#cfd8ff' : '#ffffff';   // R219: gule noder i skjelettvisningen
      if (t25 && n.kind !== 'wheel' && n.kind !== 'winch') nodeBall25(g2, q.x, q.y, rr, nf);   // R137: kule
      else if (n.kind === 'wheel') drawWheel(g2, q, sc, wheelsOk.has(n.id)); else if (n.kind === 'winch') drawWinch(g2, q, sc, !winchLack(Gd, n.id));
      else { g2.beginPath(); g2.arc(q.x, q.y, rr, 0, 7); g2.fillStyle = nf; g2.fill(); g2.strokeStyle = '#0b1020'; g2.lineWidth = 2; g2.stroke(); }
    }
    if (ld) tag(g2, T('grid.looseEnd'), Math.min(Math.max((lpv.x + lend.x) / 2, 110), (g2.canvas?.clientWidth || 390) - 110), Math.max(lpv.y, lend.y) + 38);   // R431: veien når over og ser ferdig ut, men ingenting holder ytterst
    // mål for flytting: det punktet knuten lander på
    if (gd && gd.moved) { const n = nodeOf(Gd, gd.id), w = ctx.toWorld(gd.x, gd.y), p = n && canMoveTo(B(), gd.id, w.u, w.v); if (p) { const q = sx(p.u, p.v); g2.beginPath(); g2.arc(q.x, q.y, 11, 0, 7); g2.strokeStyle = '#3df0b0'; g2.lineWidth = 3; g2.stroke(); } }
    // opplysning om valgt stav
    if (selRod !== chipRod) { chipRod = selRod; chipAt = selRod ? ctx.now() : null; }   // R236: «Lite tekst»: chipen vises kort etter at staven er valgt
    chipFlag.on = false;
    const docked = !!root.classList?.contains?.('selbar');   // R276: valglinjen viser det samme på fast plass, så merket ved staven utgår
    if (docked) { /* ingen merkelapp ved staven */ }
    else if (selRod && isLite()) { const r = rodOf(Gd, selRod), now = ctx.now(); if (r && chipShown({ lite: true, selAt: chipAt, now })) { chipFlag.on = true; const a = nodeOf(Gd, r.a), b = nodeOf(Gd, r.b), q = sx((a.u + b.u) / 2, (a.v + b.v) / 2), c = chipText({ len: rodLen(Gd, r), cost: rodPrice(r.mat, rodLen(Gd, r)) }); drawChip(g2, { mat: r.mat, len: c.len, cost: c.cost, x: Math.min(Math.max(q.x, 70), (g2.canvas?.clientWidth || 400) - 70), y: Math.max((ctx.topY ? ctx.topY() : 60) + 14, q.y - ROW.dy - ROW.chipDy), alpha: chipAlpha({ selAt: chipAt, now }) }); } }
    else if (selRod) { const r = rodOf(Gd, selRod); if (r) { const a = nodeOf(Gd, r.a), b = nodeOf(Gd, r.b), q = sx((a.u + b.u) / 2, (a.v + b.v) / 2); tag(g2, T('grid.rodInfo', { mat: T('grid.mat.' + r.mat), len: COMMA(rodLen(Gd, r)), cost: rodPrice(r.mat, rodLen(Gd, r)) }) + (roles && r.mat !== 'spring' ? ' · ' + T('role.' + roles.get(r.id)) : ''), q.x, q.y - 22); } }   // R157: rollen står i klartekst ved valgt stav
    // koordinater ved berøring (hjørnet nede til venstre) og ved punktet
    if (cursor && (cursor.down || ctx.now() - cursor.t0 < 1.6)) {
      const q = sx(cursor.u, cursor.v), c = colRow(S, cursor); g2.beginPath(); g2.arc(q.x, q.y, 11, 0, 7); g2.strokeStyle = '#ffffffcc'; g2.lineWidth = 2; g2.stroke();
      tag(g2, pointText(cursor), 12 + 4, ctx.botY() - 18, 'left');
    }
  }
  function tag(g2, text, x, y, align = 'center') {
    g2.font = '800 12px system-ui'; g2.textAlign = align; const w = g2.measureText(text).width + 12, x0 = align === 'left' ? x - 6 : x - w / 2;
    g2.fillStyle = 'rgba(14,20,36,.88)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x0, y - 13, w, 20, 7) : g2.rect(x0, y - 13, w, 20); g2.fill(); g2.fillStyle = '#ffe9a8'; g2.fillText(text, x, y + 2); g2.textAlign = 'start';
  }
  // teksten for et punkt: koordinater, og lengde/pris når en knute er valgt (brukes av koordinatlinja og av hjørneglasset, R106)
  function pointText(p) {
    const Gd = G(), c = colRow(site(), p); let t = T('grid.coord', { c: c.c, r: c.r });
    if (selNode && nodeOf(Gd, selNode) && !nodeAt(Gd, p.u, p.v)) { const a = nodeOf(Gd, selNode), L = Math.hypot(a.u - p.u, a.v - p.v); t += ' · ' + T('grid.rodInfo', { mat: T('grid.mat.' + mat), len: COMMA(L), cost: rodPrice(mat, L) }); }
    return t;
  }
  // R106: hjørneglasset: fyller `out` når fingeren flytter en knute ({x, y} = fingeren, {tu, tv} = punktet knuten lander på) eller holder på et tomt punkt (holdAt)
  function touchInto(out) {
    if (!on() || !gd || !gd.moved) return false;
    const w = ctx.toWorld(gd.x, gd.y), p = canMoveTo(B(), gd.id, w.u, w.v);
    out.x = gd.x; out.y = gd.y; out.tu = p ? p.u : w.u; out.tv = p ? p.v : w.v; out.ok = !!p; out.text = p ? pointText(p) : ''; out.kind = 'flytt knute'; return true;
  }
  function holdInto(out, x, y) {
    if (!on()) return false;
    const w = ctx.toWorld(x, y), p = nearestPoint(site(), w.u, w.v); if (!p) return false;
    out.x = x; out.y = y; out.tu = p.u; out.tv = p.v; out.ok = true; out.text = pointText(p); out.kind = 'hold punkt'; return true;
  }
  // teksten øverst: hjelp for nybegynner (R69) og ellers kort beskjed
  function hint() {
    if (!on()) return '';
    if (selRod) return T('grid.hint.rod');
    if (selNode) return T('grid.hint.sel', { mat: T('grid.mat.' + mat) });
    return ctx.getHint() ? T('grid.hint.start') : T('grid.hint.short');
  }
  function reset() { clearSel(); gd = null; cursor = null; }
  const cancel = () => { gd = null; };
  const select = (nodeId = null, rodId = null) => { selNode = nodeId; selRod = rodId; };   // R92: den forenklede byggeskjermen styrer markeringen selv
  const setDots = (v) => { dots = !!v; };
  const tap = (x, y) => { const n = pickNode(x, y); if (n) tapNode(n.id); else tapPoint(x, y); };   // samme veivalg som en ekte berøring (til tester)
  return {
    get roadTag() { return roadTag; },   // R289
    on, enabledHere, down, move, up, release, tapPoint, del, draw, hint, sync, setMat, toggleMode, restoreMode, modeTip, example, simSync, setSpeed, get speed() { return speed; }, reset, clearSel, cancel, select, setDots, get dots() { return dots; }, get moving() { return !!gd && gd.moved; }, touchInto, holdInto,
    get mat() { return mat; }, get selNode() { return selNode; }, get selRod() { return selRod; },
    tapNode: (id) => tapNode(id), pickNode, tap,
  };
}

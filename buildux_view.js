// R92: forenklet byggeskjerm for rutenett (PROTOTYPE bak ⚙-valget `buildux`). DOM + canvas; logikken ligger i buildux_logic.js og rutenett-koden i grid_logic.js / grid_view.js.
// Skjermen: topplinje (← · stedsnavn med n/N og stjerner · ⋯), byggeområdet (ca. 70 % av høyden), og nederst budsjettlinje, tre runde materialvalg, ↶ og én stor PRØV (STOPP under prøven, med SLOW og PAUSE).
// Alt annet ligger i ⋯-arket (last, KODE/LIM INN/BESTE, ◀ ▶ og NULLSTILL i Bygglab, tilpass, rutenett av/på). De gamle knappene flyttes ikke eller endres: de skjules med CSS mens skjermen er på.
// Bygging: trykk et tomt punkt = knute; dra fra en knute = stav med spøkelsesstav (snapper, viser lengde og pris, grønn/rød); dra en VALGT knute = flytt; trykk stav/knute = ✕-boble som sletter.
import { BUX, resolveTarget, ghostOf, deletable, bubbleAnchor, pickAt, nearRod, NEAR_ROD, dragMeaning, budgetOf, COMMA, matInfo, BUX_VIEW_MATS, matSlots, shownMats, matRejectInfo, strengthBars, createTimer, timerOpen, timerRod, timerTry, timerWin, shouldShowHand, handAt, handPath, buxSite, applyZones, capZone } from './buildux_logic.js';
import { setClass } from './dom_write.js';   // R334: DOM bare når noe er endret
import { matName, matSub, realItem } from './bygg_real_logic.js';   // R251
import { objIconSvg } from './bygg_obj_logic.js';   // R253
import { isLite, rowSlots } from './buildlite_logic.js';   // R236
import { drawGlow } from './buildguide_view.js';   // R200: lysende festepunkter og forhåndsvisning (delt med klassisk skjerm)
import { guideLine } from './buildguide_logic.js';
import { allowedMats, rodCheck, nearestPoint, nodeOf, nodeAt, gAddNode, gAddRod, gAddRodTo, gridStep, maxLenOf, rodOf, rodLen } from './grid_logic.js';
import { starText } from './build_budget.js';
import { isDoubleTap } from './build_zoom.js';
import { GRID_MAT, rodPrice } from './build_materials.js';
import { mirrorCss, mirrorBubbleMarkup, mirrorSheetMarkup, createMirrorUI } from './grid_mirror_view.js';   // R121: speiling og kopi
import { landCss, landMarkup, createLand } from './buildux_land_view.js';   // R93: liggende utgave (sidepaneler)

const SAFE_T = 'max(8px,env(safe-area-inset-top))', SAFE_B = 'max(8px,env(safe-area-inset-bottom))';
export const BUX_TOP = 62, BUX_BOT = 188, BUX_TOP_LAND = 54, BUX_BOT_LAND = 84;   // px som topp- og bunnfeltet tar av byggeområdet (build.js: TOPPX/BOTPX)
export const buxCss = () => landCss() + mirrorCss() + `
#bld .bux,#bld .bxsheet{display:none}
#bld.bux .bux{display:block}
#bld.bux .bt.top,#bld.bux .zoom,#bld.bux .tools,#bld.bux .tray,#bld.bux .bt.bot,#bld.bux .gtools,#bld.bux .gsim,#bld.bux:not(.bxopen) .lab,#bld.bux:not(.bxopen) .loads,#bld.bux:not(.bxopen) .share,#bld.bux .gg{display:none!important}
#bld.bux .hint{top:calc(${SAFE_T} + 56px);font-size:13px;line-height:1.3;z-index:2}
#bld .bux .bxtop{position:absolute;left:0;right:0;top:${SAFE_T};height:48px;display:flex;gap:8px;padding:0 8px;padding-right:max(52px,calc(env(safe-area-inset-right) + 52px));align-items:stretch;pointer-events:none;z-index:3}
#bld .bux button{pointer-events:auto;font-family:system-ui}
#bld .bux .bxback,#bld .bux .bxmore{flex:0 0 52px;height:48px;border-radius:14px;border:2px solid #6ab8ff;background:#121a2ce6;color:#cfe8ff;font:800 24px/1 system-ui;padding:0}
#bld .bux .bxname{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;align-items:center;border-radius:14px;background:#0b1020cc;border:2px solid #3df0b0;color:#e8fff6;padding:0 6px;text-align:center;line-height:1.1}
#bld .bux .bxname b{font:800 13px/1.08 system-ui;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;word-break:normal;overflow-wrap:normal;hyphens:manual}
#bld .bux .bxname.long b{font-size:13px}   /* lange navn får plass på to linjer på smale telefoner */
#bld .bux .bxname i{font:700 13px system-ui;font-style:normal;color:#ffd23f;letter-spacing:1px}
#bld:not(.bot) .bux .bxbot{position:absolute;left:0;right:0;bottom:${SAFE_B};padding:0 10px;display:flex;flex-direction:column;gap:6px;pointer-events:none;z-index:3}
#bld .bux .bxcost{display:flex;align-items:center;gap:8px;color:#fff;font:800 13px system-ui;pointer-events:none;background:rgba(14,20,36,.82);border-radius:9px;padding:2px 9px}
#bld:not(.bot) .bux .bxcost{height:22px;justify-content:center}
#bld .bux .bxbar{border-radius:4px;background:#0b1020;border:1px solid #ffffff55;overflow:hidden}
#bld:not(.bot) .bux .bxbar{flex:0 1 120px;height:8px}
#bld .bux .bxbar i{display:block;height:100%;width:0;background:#3df0b0}
#bld .bux .bxbar.over i{background:#ff6a5a}
#bld .bux .bxcost.over{color:#ff9a8a}
#bld .bux .bxct{white-space:nowrap}
@keyframes bxflash{0%,100%{color:inherit}20%,60%{color:#ff5a4e}}
#bld .bxflash{animation:bxflash 1.4s ease-in-out 1}
#bld:not(.bot) .bux .bxrow{display:flex;gap:10px;align-items:flex-start;justify-content:center}
#bld.sim:not(.bot) .bux .bxrow.mats{display:none}
#bld .bux .bxmat{display:flex;flex-direction:column;align-items:center;gap:2px;pointer-events:none}
#bld:not(.bot) .bux .bxmat{flex:0 0 auto;width:84px}
#bld:not(.bot) .bux .bxmat button{flex:0 0 auto;width:60px;height:60px;min-width:60px}
#bld .bux .bxmat button{border-radius:50%;padding:0;border:3px solid #ffffff55;background:#121a2ce6;font:800 13px/1.05 system-ui;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;box-shadow:inset 0 -6px 0 var(--mc,#c98a45)}
#bld .bux .bxmat button span{font-size:20px;line-height:1}
#bld .bux .bxmat button span svg{display:block;max-width:100%;height:auto}
#bld .bux .bxmat button.on{border-color:#ffd23f;background:#2b3552;box-shadow:inset 0 -6px 0 var(--mc,#c98a45),0 0 0 3px #ffd23f66}
#bld .bux .bxmat button b.real{font-size:13px;letter-spacing:-.2px}
#bld.bxfive:not(.bot):not(.bxland) .bux .bxrow{gap:4px}
#bld.bxfive:not(.bot):not(.bxland) .bux .bxmat{flex:1 1 0;min-width:0;width:auto}
#bld.bxfive:not(.bot):not(.bxland) .bux .bxmat button{width:52px;height:52px;min-width:0}
#bld.bxfive:not(.bot):not(.bxland) .bux .bxundo{flex:0 0 50px;width:50px;height:50px;min-width:50px;margin-top:3px}
#bld .bux .bxmat em.real{white-space:pre-line;line-height:1.15}
#bld .bux .bxmat em{font:700 13px/1.1 system-ui;font-style:normal;color:#ffd9a0;text-align:center;white-space:nowrap}
#bld:not(.bot) .bux .bxundo{flex:0 0 56px;width:56px;height:56px;min-width:56px;margin-top:2px}
#bld .bux .bxundo{border-radius:50%;padding:0;border:2px solid #ffa940;background:#121a2ce6;color:#ffd9a0;font:800 26px/1 system-ui}
#bld .bux .bxundo[disabled]{opacity:.35}
#bld:not(.bot) .bux .bxgo{display:flex;gap:8px;align-items:stretch}
#bld:not(.bot) .bux .bxgo button{height:56px;border-radius:28px;font-size:18px;flex:1 1 0;padding:0 6px}
#bld .bux .bxgo button{font:800 18px system-ui;border:3px solid #3df0b0;background:#2a7f62;color:#fff;min-width:0}
#bld:not(.bot) .bux .bxgo button.bxsp{flex:0 0 28%}
#bld .bux .bxgo button.bxsp{background:#121a2ce6;border:2px solid #ffa940;color:#ffd9a0;font-size:14px;display:none}
#bld .bux .bxgo button.bxsp.on{background:#7a4a14;border-color:#fff}
#bld .bux .bxgo button.bxsp[disabled]{opacity:.35}
#bld.sim .bux .bxgo button.bxsp{display:block}
#bld.sim .bux .bxgo button.try{background:#8a3a2a;border-color:#ff9a8a}
#bld .bux .bxdel{position:absolute;display:none;width:52px;height:52px;border-radius:50%;border:3px solid #fff;background:#d6422f;color:#fff;font:800 24px/1 system-ui;padding:0;margin:-26px 0 0 -26px;z-index:4;box-shadow:0 3px 10px #0008;pointer-events:auto}
#bld .bux .bxdel.show{display:block}
#bld.sim .bux .bxdel{display:none}
#bld .bux .bxgear{position:absolute;right:12px;top:106px;width:44px;height:44px;border-radius:50%;border:3px solid #7fb0ff;background:#121a2ce6;color:#fff;font:800 22px/1 system-ui;padding:0;z-index:3;pointer-events:auto}
#bld.sim .bux .bxgear,#bld.bxopen .bux .bxgear{display:none}
#bld .bxsheet{position:absolute;inset:0;z-index:40;align-items:flex-end;justify-content:center;background:#0009}
#bld.bux.bxopen .bxsheet{display:flex}
#bld .bxsheet .card>*{flex:0 0 auto}
#bld .bxsheet .card{width:min(460px,100%);max-height:86%;overflow:auto;background:#17203a;border:2px solid #6ab8ff;border-radius:18px 18px 0 0;padding:12px 12px calc(${SAFE_B} + 8px);display:flex;flex-direction:column;gap:10px;color:#fff}
#bld .bxsheet h3{margin:0;font:800 16px system-ui;color:#cfe8ff}
#bld .bxsheet .bxsec{display:flex;flex-direction:column;gap:6px}
#bld .bxsheet .bxsec small{font:700 13px system-ui;color:#9fb0d8;text-transform:uppercase;letter-spacing:.5px}
#bld .bxsheet .bxgrid{display:flex;flex-wrap:wrap;gap:8px}
#bld .bxsheet .bxgrid button,#bld .bxsheet .loads button,#bld .bxsheet .share button,#bld .bxsheet .lab button{height:52px;min-width:48px;flex:1 1 40%;max-width:none;font:800 14px system-ui;border-radius:14px;white-space:normal;line-height:1.1}
#bld .bxsheet .loads,#bld .bxsheet .share,#bld .bxsheet .lab{position:static;display:flex;flex-wrap:wrap;gap:8px;padding:0;pointer-events:auto}
#bld .bxsheet .lab .nm{flex:1 1 100%;order:-1;min-height:44px}
#bld .bxsheet .lab button[data-lb="prev"],#bld .bxsheet .lab button[data-lb="next"]{flex:1 1 40%;font-size:22px}
#bld .bxsheet .bxshare.bxempty,#bld .bxsheet .bxgrid button[data-bx="settings"],#bld .bxsheet .bxgrid button[data-bx="fit"],#bld .bxsheet .bxgrid button[data-bx="menu"]{display:none!important}   /* R272: ⚙ står som egen knapp på byggeskjermen */
#bld .bxsheet .share button.bmode,#bld .bxsheet .share button.bguide,#bld .bxsheet .share button[data-s="copy"],#bld .bxsheet .share button[data-s="paste"]{display:none!important}
#bld .bxsheet .loads:empty{display:none}
#bld .bxsheet .bxclose{height:54px;border-radius:14px;border:2px solid #3df0b0;background:#1f7a52;color:#fff;font:800 16px system-ui}
#bld .bxsheet .bxtrh{display:none}
#bld .bxsheet .lab .nm,#bld .bxsheet .lab button[data-lb="prev"],#bld .bxsheet .lab button[data-lb="next"],#bld .bxsheet .lab button[data-lb="all"]{display:none}
#bld .bxsheet .bxgrid button{border:2px solid #6ab8ff;background:#121a2ce6;color:#cfe8ff;pointer-events:auto}
@media (orientation:landscape) and (max-height:520px){
#bld .bux .bxtop{height:42px}
#bld .bux .bxback,#bld .bux .bxmore{height:42px;flex-basis:48px}
#bld.bux .hint{top:calc(${SAFE_T} + 46px);font-size:13px}
#bld:not(.bot) .bux .bxbot{left:auto;right:0;width:min(62%,520px);bottom:${SAFE_B};gap:4px}
#bld:not(.bot) .bux .bxrow{gap:6px}
#bld:not(.bot) .bux .bxmat{width:64px}#bld:not(.bot) .bux .bxmat button{width:48px;height:48px;min-width:48px}#bld .bux .bxmat button span{font-size:16px}#bld .bux .bxmat em{display:none}
#bld:not(.bot) .bux .bxundo{width:48px;height:48px;flex-basis:48px;min-width:48px}
#bld:not(.bot) .bux .bxgo button{height:48px;font-size:16px}
#bld .bxsheet .card{max-height:96%}
}
`;
export const buxMarkup = () => `<div class="bux"><div class="bxtop"><button data-bx="back" class="bxback"></button><div class="bxname"><b></b><i></i></div><button data-bx="more" class="bxmore">⋯</button></div><button data-bx="gear" class="bxgear" aria-label="⚙">⚙</button><button data-bx="del" class="bxdel">✕</button>${mirrorBubbleMarkup()}<div class="bxbot"><div class="bxcost"><span class="bxct"></span><span class="bxbar"><i></i></span></div><div class="bxrow mats">${BUX_VIEW_MATS.map((m, i) => `<div class="bxmat" data-slot="${Math.min(i + 1, 3)}"><button data-bx="${m.id}"><span>${m.icon}</span><b></b><u class="bxlock">🔒</u></button><em></em></div>`).join('')}<button data-bx="undo" class="bxundo" aria-label="↶">↶</button></div><div class="bxgo"><button data-bx="slow" class="bxsp"></button><button data-bx="pause" class="bxsp"></button><button data-bx="try" class="try"></button></div></div></div><div class="bxsheet"><div class="card"><h3 class="bxst"></h3>${mirrorSheetMarkup()}<div class="bxsec bxd25"><div class="bxgrid"><button data-bx="dbl" class="bxdbl"></button></div></div><div class="bxsec bxloads"><small></small></div><div class="bxsec bxshare"><small></small></div><div class="bxsec bxlab"><small></small></div><div class="bxsec"><div class="bxgrid"><button data-bx="cost"></button><button data-bx="fit"></button><button data-bx="dots"></button><button data-bx="reset" class="bxreset"></button><button data-bx="settings"></button><button data-bx="tpl" class="bxtpl"></button><button data-bx="menu"></button><button data-bx="sugg"></button><button data-th="toggle" class="bxtrh"></button></div></div><button data-bx="close" class="bxclose"></button></div></div>${landMarkup()}`;

export function createBuildUx(ctx) {
  const { root, T, toast, logEv, buzz, audio, grid } = ctx;
  const q = (s) => root.querySelector(s);
  const timer = createTimer(); let timerSite = null;
  let glow = [], lastKey = '', st = null, ghost = null, tgt = null, lastTap = null, hand = null, handSeen = false, lastSig = '', opened = false, armed = null;   // armed: knuten som kan flyttes (valgt ved å trykke på en eksisterende knute)
  const wall = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  const site = () => ctx.site(), B = () => ctx.getB(), G = () => B()?.rg, scale = () => ctx.view().scale;
  // R283 (fra Rune): tom for staver (stavbudsjett) gir et tips om lange staver, og telleren ▬ n/max blinker
  function errTxt(why) {
    if (why === 'rods') { rodsFlash(); logEv('bygg', `stavbudsjett brukt opp (${G()?.maxRods || '?'} staver), tips om lang stav vist`); }
    return errMsg(why);
  }
  const errMsg = (why) => T('grid.err.' + why, { n: COMMA(maxLenOf(B())), max: G()?.maxRods || '' });   // ren tekst (brukes også hvert bilde i spøkelsesstaven)
  function rodsFlash() { for (const el of root.querySelectorAll('.bxct,.bxpc')) { el.classList.remove('bxflash'); void el.offsetWidth; el.classList.add('bxflash'); } }
  const wanted = () => !!ctx.getOn() && !!site() && buxSite({ levelId: ctx.levelId, site: site() });
  const on = () => wanted() && grid.on();
  const moved = new Map();
  const land = createLand({ root, T, logEv, store: ctx.store, site: () => site(), getB: () => B(), view: () => ctx.view(), isSim: () => ctx.isSim(), toast, buzz, getHelp: () => (ctx.getHelp ? ctx.getHelp() : { labels: true, suggest: false }), getGuideOn: () => ctx.getGuideOn?.(), getHint: () => ctx.getHint(), getCrumbs: () => ctx.getCrumbs?.() || 0, budgetNow: () => ctx.budgetNow?.(), getMat: () => grid.mat, setMat: (m) => grid.setMat(m), rodCount: () => G()?.rods.filter((r) => !r.deck).length || 0, fit: () => ctx.fit(), cancelDrag: () => cancel() });
  let tipsBound = false;
  const mir = createMirrorUI({ root, T, toast, logEv, buzz, audio, grid, getOn: () => (ctx.getMirror ? ctx.getMirror() : true), site: () => ctx.site(), getB: () => ctx.getB(), toWorld: (x, y) => ctx.toWorld(x, y), scale: () => ctx.view().scale, loc: (e) => ctx.loc(e), isSim: () => ctx.isSim(), budget: () => budgetOf({ site: ctx.site(), cost: 0, stageBudget: ctx.budgetNow ? ctx.budgetNow() : null }).budget, width: () => ctx.width(), topY: () => ctx.topY(), act: () => land.act(), trayRender: () => ctx.trayRender?.(), onChange: () => ctx.onChange?.(), lang: () => ctx.lang?.() });   // R121
  const mat = () => grid.mat;
  const allowedNow = () => { const s = site(); return s ? allowedMats(s, ctx.getCable ? ctx.getCable() !== false : true) : ['wood', 'steel', 'rope']; };   // R252
  const handDone = () => { try { return !!ctx.store?.get(BUX.handKey, 0); } catch { return false; } };

  // ---- ark med de sjeldne tingene: de gamle beholderne (last, deling, Bygglab-rad) flyttes dit mens skjermen er på ----
  const homes = new Map();
  const slots = { loads: '.bxloads', share: '.bxshare', lab: '.bxlab' };
  function attach() {
    for (const [cls, slot] of Object.entries(slots)) {
      const el = root.querySelector(`:scope > .${cls}`), box = q(slot); if (!el || !box) continue;
      homes.set(cls, { el, next: el.nextSibling }); box.appendChild(el);
    }
  }
  function detach() {
    for (const [cls, h] of homes) { const el = h.el; if (el.parentNode !== root) { const ref = h.next && h.next.parentNode === root ? h.next : null; if (root.insertBefore) root.insertBefore(el, ref); else root.appendChild(el); } homes.delete(cls); }
  }
  let attached = false;
  function layout() {
    const want = on(); root.classList.toggle('bux', want); land.sync(want); if (want && !tipsBound) { tipsBound = true; land.bindTips(); }
    if (want && !attached) { attach(); attached = true; } else if (!want && attached) { detach(); attached = false; root.classList.remove('bxopen'); }
    if (want && !opened) { opened = true; timerOpen(timer, wall()); timerSite = site()?.id; logEv('byggux', `skjerm på ${site()?.id} (${land.isLand() ? 'liggende' : 'stående'})`); }
    if (!want) opened = false;
    if (want && !handSeen && !handDone() && !hand && !ctx.isSim()) maybeHand();
    return want;
  }

  // ---- tekster og knapper (bare når noe er endret) ----
  function labelsNow(info) {
    const sig = [info.sim, info.done, info.speed, info.cost, info.budget, info.rods, info.maxRods, info.beat, info.costOff, info.canFree, info.best, info.on, mat(), ctx.getReal?.() ? 'R' : '', ctx.getReal?.() && ctx.getObj?.() ? 'O' : '', info.canUndo, info.name, info.tag, info.nOf, ctx.lang?.(), shownMats(allowedNow()).join(), land.isLand() ? 'L' : 'P', ctx.hasDouble?.() ? 'D' : '', ctx.getDouble?.() === false ? 'x' : ''].join('|');
    if (sig === lastSig) return; lastSig = sig;
    q('.bxback').setAttribute('aria-label', T('build.back')); q('.bxback').textContent = '←'; q('.bxmore').setAttribute('aria-label', T('bux.more'));
    const nm = q('.bxname b'), stars = q('.bxname i'); nm.textContent = info.tag || (info.nOf ? T('bux.site', { name: info.name, n: info.nOf.n, of: info.nOf.of }) : info.name); nm.parentNode?.classList?.toggle?.('long', String(nm.textContent || '').length > 32); nm.parentNode?.setAttribute?.('aria-label', T('bn.tap')); nm.parentNode?.setAttribute?.('role', 'button'); stars.textContent = info.free ? '' : starText(info.best || 0);   /* R395: stjernene lyser først når du har bestått */
    // R237: stavbudsjett som ikon og tall. R395: kommentaren sto midt på linja og slo av kostnadslinja
    const ct = q('.bxct'); ct.textContent = (info.costOff ? T('bux.costFree') : info.budgetShown ? T('bux.cost', { c: info.cost, budget: info.budget }) : T('bux.costPlain', { c: info.cost })) + (info.maxRods ? ' · ' + T('bux.rods', { n: info.rods, max: info.maxRods }) : '') + (info.beat ? ' · ' + T('ch.beat', { c: info.beat }) : ''); ct.setAttribute('aria-label', info.maxRods ? T('bux.rodsAria', { n: info.rods, max: info.maxRods }) : '');
    q('.bxcost').classList.toggle('over', !!info.over); q('.bxbar').classList.toggle('over', !!info.over); q('.bxbar i').style.width = Math.round(100 * info.ratio) + '%';
    const okM = allowedNow(), slots = matSlots(okM); root.classList.toggle('bxfour', shownMats(okM).length > 3); root.classList.toggle('bxfive', shownMats(okM).length > 4);   // R439: alle fire materialene (Verkstedet)
    for (const m of BUX_VIEW_MATS) {
      const b = q(`[data-bx="${m.id}"]`), mi = matInfo(m.id), em = b.parentNode.querySelector('em');
      const real = !!ctx.getReal?.(), it = real ? realItem(m.id) : null, nm = matName(T, m.id, real);   // R251: gjenstand (blyant, jernlist, snor) i stedet for materialnavn på piloten
      b.querySelector('b').textContent = nm; b.style.setProperty('--mc', mi.color); { const box = b.parentNode, ok = !!slots[m.id]; if (box.style) box.style.display = ok ? '' : 'none'; box.setAttribute?.('data-slot', String(slots[m.id] || 3)); box.setAttribute?.('data-ok', ok ? '1' : '0'); } b.classList.toggle('on', mat() === m.id); b.setAttribute('aria-pressed', mat() === m.id ? 'true' : 'false'); b.setAttribute('aria-label', nm);
      const span = b.querySelector('span'); if (span) { const svg = it && ctx.getObj?.() ? objIconSvg(m.id) : m.svg || null; if (svg) span.innerHTML = svg; else span.textContent = it ? it.icon : m.icon; }   // R253: samme tegning som på byggeflaten
      em.textContent = land.isLand() ? `${COMMA(mi.price)} ${strengthBars(mi.strength)}` : matSub(T, m.id, real, real ? `${COMMA(mi.price)} ${strengthBars(mi.strength)}` : `${COMMA(mi.price)} ${T('bux.perUnit')} ${strengthBars(mi.strength)}`); b.querySelector('b').classList.toggle('real', real); em.classList.toggle('real', real);
      b.setAttribute('aria-label', nm + (real && it ? ' (' + T(it.prop) + ')' : '') + ' ' + COMMA(mi.price) + ' ' + T('bux.perUnit'));
    }
    q('.bxundo').disabled = !info.canUndo; q('.bxundo').setAttribute('aria-label', T('build.undo'));
    q('.bxgo .try').innerHTML = `<span class="bxi">${info.sim ? '■' : '▶'}</span> <span class="bxt">${T(info.sim ? 'build.stop' : 'build.try')}</span>`; q('.bxgo .try').setAttribute('aria-label', T(info.sim ? 'build.stop' : 'build.try'));
    for (const k of ['slow', 'pause']) { const b = q(`.bxgo [data-bx="${k}"]`); b.textContent = k === 'pause' ? T(info.speed === 'pause' ? 'grid.resume' : 'grid.pause') : T('grid.slow'); b.classList.toggle('on', info.speed === k); b.disabled = !!info.done; b.setAttribute('aria-pressed', info.speed === k ? 'true' : 'false'); }
    q('.bxst').textContent = T('bux.sheet');
    q('.bxloads small').textContent = T('bux.sec.load'); q('.bxshare small').textContent = T('bux.sec.share'); q('.bxlab small').textContent = T('bux.sec.lab');
    q('[data-bx="fit"]').textContent = '⤢ ' + T('bux.fit'); { const tb = q('[data-bx="tpl"]'); if (tb) tb.textContent = T('bt.btn'); { const sb = q('[data-bx="settings"]'); if (sb) sb.textContent = '⚙ ' + T('bux.settings'); } } q('[data-bx="dots"]').textContent = T(grid.dots ? 'bux.dotsOn' : 'bux.dotsOff'); { const bd = q('[data-bx="dbl"]'); if (bd) { bd.textContent = T(ctx.hasDouble?.() ? 'd25.btnOn' : 'd25.btn'); const dOn = ctx.getDouble?.() !== false && (ctx.getDblBtn?.() !== false || !!ctx.hasDouble?.()); bd.style.display = dOn ? '' : 'none'; const ds = q('.bxd25'); if (ds?.style) ds.style.display = dOn ? '' : 'none';   /* R260: DOBBEL BRO vises bare når den er slått på i ⚙ (eller broen alt er dobbel) */ } } q('.bxreset').textContent = T('build.reset'); q('[data-bx="menu"]').textContent = T('build.menu'); q('[data-bx="settings"]').textContent = '⚙ ' + T('bux.settings'); q('[data-bx="close"]').textContent = T('bux.close');
    { const cb = q('[data-bx="cost"]'); if (cb) { cb.style.display = info.canFree ? '' : 'none'; cb.textContent = T(info.costOff ? 'bux.costBtnOff' : 'bux.costBtnOn'); cb.setAttribute('aria-pressed', info.costOff ? 'false' : 'true'); } }   // R468
    q('.bxreset').style.display = info.lab ? 'none' : ''; q('[data-bx="sugg"]').textContent = T(land.skipped ? 'buxl.suggOff' : 'buxl.suggOn');
    q('.bxdel').setAttribute('aria-label', T('bux.del'));
    q('.bxloads').style.display = root.querySelector('.bxloads .loads')?.children.length ? '' : 'none'; q('.bxlab').style.display = info.lab ? '' : 'none';
  }
  const invalidate = () => { lastSig = ''; };

  // ---- spøkelsesstav og håndanimasjon ----
  function maybeHand() {
    const p = handPath(site(), G()); if (!p) return;
    if (!shouldShowHand({ seen: handDone(), hint: ctx.getHint(), guideOn: ctx.getGuideOn?.(), wanted: true })) return;
    hand = { p, t0: null }; logEv('byggux', 'hånd-animasjon vist');
  }
  function endHand(how) {
    if (!hand) return; hand = null; handSeen = true; try { ctx.store?.set(BUX.handKey, 1); } catch { /* ok */ }
    logEv('byggux', `hånd-animasjon ${how}`);
  }
  const tag = (g2, text, x, y, color) => {
    g2.font = '800 13px system-ui'; g2.textAlign = 'center'; const w = g2.measureText(text).width + 14;
    g2.fillStyle = 'rgba(14,20,36,.92)'; g2.beginPath(); g2.roundRect ? g2.roundRect(x - w / 2, y - 14, w, 24, 8) : g2.rect(x - w / 2, y - 14, w, 24); g2.fill();
    g2.strokeStyle = color; g2.lineWidth = 2; g2.stroke(); g2.fillStyle = '#fff'; g2.fillText(text, x, y + 3); g2.textAlign = 'start';
  };
  const gspec = () => (ctx.getGuide ? ctx.getGuide() : { on: false, glow: 'off' });
  function ghostText(g) {
    if (!g.ok && g.why && gspec().on) return T('bg.cant', { why: T('bg.r.' + g.why) });   // R200: «kan ikke festes her: <kort grunn>»
    if (!g.ok && g.why && g.why !== 'out') return errMsg(g.why);
    return T('grid.rodInfo', { mat: matName(T, g.mat, !!ctx.getReal?.()), len: COMMA(g.len), cost: g.cost });
  }
  // R449: lappen ved staven tegnes etter at hjørneglasset har kopiert bildet, så den ikke havner inni glasset
  let late = null;
  function drawLate(g2) { const f = late; late = null; if (f && on() && ghost && ghost.show) f(g2); }
  function draw(sx, tNow, g2) {
    late = null; if (!on()) return;
    updateBubble(sx); land.draw(sx, tNow, g2); mir.draw(sx, tNow, g2); mir.place(sx);
    const gs = gspec();
    if (st && st.kind === 'node' && st.moved && gs.glow !== 'off' && glow.length) {   // R200: stedene staven kan festes til lyser opp (og dempes ellers)
      const near = ghost && ghost.show && ghost.ok && tgt && tgt.kind === 'node' ? tgt.node.id : null;
      drawGlow(g2, glow.map((n) => { const p = sx(n.u, n.v); return { x: p.x, y: p.y, near: n.id === near }; }), tNow, gs, { W: ctx.width(), H: ctx.height ? ctx.height() : 0, label: near ? T('bg.here') : '', zone: 0 });
    }
    if (ghost && ghost.show) {
      const pa = sx(ghost.a.u, ghost.a.v), pb = sx(ghost.b.u, ghost.b.v), m = GRID_MAT[ghost.mat], w = Math.max(5, m.h * scale()), ok = ghost.ok, col = ok ? '#3df0b0' : '#ff6a5a';
      g2.save(); g2.lineCap = 'round'; g2.globalAlpha = ok ? 0.85 : 0.5;
      g2.strokeStyle = col; g2.lineWidth = w + 5; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke();
      g2.strokeStyle = ok ? m.color : '#8a3a2a'; g2.lineWidth = w; g2.beginPath(); g2.moveTo(pa.x, pa.y); g2.lineTo(pb.x, pb.y); g2.stroke(); g2.restore();
      g2.beginPath(); g2.arc(pb.x, pb.y, 13, 0, 7); g2.strokeStyle = col; g2.lineWidth = 3; g2.stroke();
      late = (g) => tag(g, ghostText(ghost), Math.min(Math.max(90, (pa.x + pb.x) / 2), ctx.width() - 90), Math.max(ctx.topY() + 18, Math.min(pa.y, pb.y) - 26), col);
    }
    if (hand) {
      if (hand.t0 == null) hand.t0 = tNow; const a = sx(hand.p.a.u, hand.p.a.v), b = sx(hand.p.b.u, hand.p.b.v), h = handAt(tNow - hand.t0, a, b);
      g2.save(); g2.lineCap = 'round'; g2.strokeStyle = 'rgba(61,240,176,.7)'; g2.lineWidth = 6; g2.setLineDash([2, 10]); g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(h.x, h.y); g2.stroke(); g2.setLineDash([]);
      g2.beginPath(); g2.arc(a.x, a.y, 16 + 3 * Math.sin(tNow * 8), 0, 7); g2.strokeStyle = '#ffd23f'; g2.lineWidth = 3; g2.stroke();
      g2.font = '34px system-ui'; g2.textAlign = 'center'; g2.fillText('👆', h.x, h.y + 38); g2.restore();
      if (h.done) endHand('ferdig');
    }
  }
  // R106: hjørneglasset: fingeren drar en spøkelsesstav ut fra en knute; målet er sluttpunktet (grønn/rød ring) og teksten er den samme som ved staven
  function touchInto(out) {
    if (!on() || !st || st.kind !== 'node' || !st.moved) return false;
    out.x = st.x; out.y = st.y; out.kind = 'spøkelsesstav';
    if (ghost && ghost.show) { out.tu = ghost.b.u; out.tv = ghost.b.v; out.ok = ghost.ok; out.text = ghostText(ghost); } else { out.tu = null; out.tv = null; out.ok = true; out.text = ''; }
    return true;
  }
  const bubbleEl = () => q('.bxdel');
  let bubbleSig = '', lastDel = -1e9;   // lastDel: R438, sist noe ble slettet
  function updateBubble(sx) {
    const el = bubbleEl(); if (!el) return; const d = ctx.isSim() || root.classList.contains('bxopen') || mir.pasting() ? null : deletable(G(), grid.selNode, grid.selRod), a = d && bubbleAnchor(G(), d);
    if (!a) { setClass(el, 'show', false); bubbleSig = ''; return; }   // R334
    const p = sx(a.u, a.v), x = isLite() && d.kind === 'rod' ? rowSlots(p.x, ctx.width()).del : Math.min(Math.max(p.x, 34), ctx.width() - 34), y = Math.max(ctx.topY() + 36, p.y - (d.kind === 'rod' ? 66 : 44)), sig = `${d.kind}${d.id}${Math.round(x)}${Math.round(y)}`;
    el.classList.add('show'); if (sig !== bubbleSig) { bubbleSig = sig; el.style.left = x + 'px'; el.style.top = y + 'px'; }
  }
  function doDelete() {
    const d = deletable(G(), grid.selNode, grid.selRod); if (!d) return false;
    const n = d.kind === 'node' ? G().rods.filter((r) => r.a === d.id || r.b === d.id).length : 0;
    const ok = grid.del(); if (ok) { lastDel = wall(); land.act(); armed = null; logEv('byggux', `slett ${d.kind === 'node' ? 'knute' : 'stav'} ${d.id}${n ? ` (${n} staver fulgte med)` : ''}`); buzz?.(12); bubbleEl().classList.remove('show'); bubbleSig = ''; }
    return ok;
  }

  // ---- berøring ----
  // R278: trykk på en stav velger den; trykk på den SAMME staven en gang til bytter gulv <-> bjelke (ctx.rodAgain i build.js; snor og kabel sier fra at de ikke kan bli gulv)
  function pickRod(id) { armed = null; if (grid.selRod === id && ctx.rodAgain?.(id)) return; grid.select(null, id); buzz?.(5); logEv('byggux', `valgte stav ${id}`); }
  const W = (x, y) => ctx.toWorld(x, y);
  function down(e, x, y) {
    applyZones(gspec()); glow = []; lastKey = '';   // R200: treffsonene følger hjelpenivået
    endHand('avbrutt av berøring'); if (mir.pasting()) { if (mir.down(e, x, y)) { st = { kind: 'paste', pid: e.pointerId }; return true; } }
    const w = W(x, y), p = pickAt(G(), w.u, w.v, scale(), { nodePx: capZone(BUX.grabPx, 28, gridStep(site()) * scale()), rodPx: BUX.rodPx });
    if (p.kind === 'node') {
      const n = p.node;
      if (dragMeaning(n, armed && armed === grid.selNode ? armed : null) === 'move') { const was = { u: n.u, v: n.v }; st = { kind: 'move', id: n.id, pid: e.pointerId, was }; grid.down(e, x, y); return true; }
      st = { kind: 'node', id: n.id, pid: e.pointerId, x0: x, y0: y, x, y, moved: false }; ghost = null; tgt = null;
      try { root.setPointerCapture(e.pointerId); } catch { /* ok */ }
      return true;
    }
    ctx.startPan(e, x, y); return false;   // stav eller tomt: panorering, og et trykk (uten å dra) kommer som tap()
  }
  function move(e) {
    if (!st || e.pointerId !== st.pid) return false;
    if (st.kind === 'move') return grid.move(e);
    if (st.kind === 'paste') return mir.move(e);
    const r = ctx.loc(e); st.x = r.x; st.y = r.y;
    if (!st.moved && Math.hypot(r.x - st.x0, r.y - st.y0) > BUX.dragPx) { st.moved = true; armed = null; grid.select(st.id, null); }
    if (st.moved) { const w = W(r.x, r.y); tgt = resolveTarget(site(), G(), w.u, w.v, scale(), st.id); ghost = ghostOf(B(), st.id, tgt, mat()); if (gspec().glow !== 'off') { if (!glow.length) glow = G().nodes.filter((n) => n.id !== st.id && rodCheck(G(), st.id, n.id, maxLenOf(B())).ok); const key = tgt && tgt.kind === 'node' && ghost.ok ? 'node ' + tgt.node.id : ''; if (key !== lastKey) { lastKey = key; if (key) logEv('bygg', guideLine('fanget', key)); } } }
    return true;
  }
  function up(e) {
    if (!st || e.pointerId !== st.pid) return false;
    const s = st; st = null;
    if (s.kind === 'paste') return mir.up(e);
    if (s.kind === 'move') {
      const n = nodeOf(G(), s.id); const had = s.was; grid.up(e);
      const n2 = nodeOf(G(), s.id); if (n && n2 && (Math.abs(n2.u - had.u) > 1e-6 || Math.abs(n2.v - had.v) > 1e-6)) { land.act(); logEv('byggux', `flytt knute ${s.id}`); }
      return true;
    }
    const g = ghost, t = tgt; ghost = null; tgt = null; glow = [];
    if (!s.moved) {
      const w = W(s.x0, s.y0), p = pickAt(G(), w.u, w.v, scale(), { nodePx: BUX.tapPx });   // kort stav: midt på staven er den, ikke knuten, som er trykket
      if (p.kind === 'rod') { pickRod(p.rod.id); return true; }
      const by = p.kind === 'empty' ? nearRod(G(), w.u, w.v, scale(), { node: nodeOf(G(), s.id), del: wall() - lastDel < NEAR_ROD.delS }) : null;   // R438: grepet rundt en knute er stort (grabPx), men et trykk ved siden av gjelder staven
      if (by) { logEv('byggux', `trykk nær stav ${by.id}`); if (grid.selRod !== by.id) pickRod(by.id); return true; }
      grid.select(s.id, null); armed = s.id; buzz?.(5); return true;   // trykk på en eksisterende knute: valgt, og kan nå flyttes
    }   // trykk på en eksisterende knute: valgt, og kan nå flyttes
    if (g && g.show && g.ok) { commit(s.id, t); return true; }
    if (g && g.show) { toast(gspec().on && g.why !== 'rods' ? T('bg.cant', { why: T('bg.r.' + (g.why || 'same')) }) : errTxt(g.why || 'same')); buzz?.(12); if (gspec().on) logEv('bygg', guideLine('ikke festet', g.why || 'same')); }
    logEv('byggux', `spøkelsesstav avbrutt (${g && g.show ? g.why : 'ingen mål'})`); grid.select(null, null);
    return true;
  }
  function cancel() {
    if (st && st.kind === 'node' && st.moved) logEv('byggux', 'spøkelsesstav avbrutt (to fingre)');
    if (st && st.kind === 'paste') mir.cancelDrag();
    if (st && st.kind === 'move') grid.cancel(); st = null; ghost = null; tgt = null; glow = [];
  }
  function commit(fromId, t) { lastDel = -1e9;
    const b = B(), m = mat(), r = t.kind === 'node' ? gAddRod(b, fromId, t.node.id, m) : gAddRodTo(b, fromId, t.u, t.v, m);
    if (!r.ok) { toast(errTxt(r.why || 'same')); buzz?.(12); return false; }
    land.act(); buzz?.(14); audio?.brod?.(m); logEv('byggux', `stav ${m} lengde ${COMMA(r.len)} kost ${r.cost}${r.newNode ? ', ny knute' : ''}`);
    const f = timerRod(timer, wall()); if (f.first) logEv('byggux', `første stav etter ${f.secs.toFixed(1)} s`);
    armed = null; grid.select(null, null); ctx.trayRender?.(); ctx.onChange?.(); return true;   // ingenting valgt: neste dra fra sluttknuten fortsetter kjeden
  }
  // trykk på tomt eller en stav (build.js kaller denne når fingeren slippes uten å ha panorert)
  function tap(x, y, ts = performance.now()) {
    const w = W(x, y), p = pickAt(G(), w.u, w.v, scale(), { nodePx: BUX.tapPx });
    if (p.kind === 'rod') { lastTap = null; pickRod(p.rod.id); return; }
    if (p.kind === 'node') { grid.select(p.node.id, null); armed = p.node.id; return; }
    const cur = { t: ts, x, y };
    if (ctx.getDbl?.() !== false && isDoubleTap(lastTap, cur)) {   // dobbelttrykk på tomt = tilpass (og angre knuten det første trykket la)
      const added = lastTap.added; lastTap = null; if (added && ctx.undo) ctx.undo(true); ctx.fit(); logEv('byggux', 'tilpass (dobbelttrykk)'); return;
    }
    const sc = scale(), near = nearestPoint(site(), w.u, w.v, Math.max(0.62 * gridStep(site()), 30 / sc));
    const by = nearRod(G(), w.u, w.v, sc, { free: near && !nodeAt(G(), near.u, near.v) ? near : null, node: near && nodeAt(G(), near.u, near.v), del: wall() - lastDel < NEAR_ROD.delS }); if (by) { lastTap = null; logEv('byggux', `trykk nær stav ${by.id}`); if (grid.selRod !== by.id) pickRod(by.id); return; }   // R438
    if (!near) { armed = null; grid.select(null, null); lastTap = { ...cur, added: false }; return; }
    const ex = nodeAt(G(), near.u, near.v); if (ex) { grid.select(ex.id, null); armed = ex.id; lastTap = { ...cur, added: false }; return; }
    const r = gAddNode(B(), near.u, near.v);
    if (!r.ok) { const rb = nearRod(G(), w.u, w.v, sc); if (rb) { lastTap = null; logEv('byggux', `trykk nær stav ${rb.id}`); pickRod(rb.id); return; } toast(errTxt(r.why || 'out')); lastTap = null; return; }
    land.act(); buzz?.(10); audio?.bknot?.(); armed = null; grid.select(r.node.id, null); logEv('byggux', `knute ${r.node.id}`); lastTap = { ...cur, added: true }; ctx.trayRender?.(); ctx.onChange?.();
  }

  // ---- knapper ----
  function sheet(open) { root.classList.toggle('bxopen', !!open && on()); invalidate(); if (open) logEv('byggux', 'meny åpnet');
    if (open) try { const sh = root.querySelector('.bxshare'); if (sh?.querySelectorAll) sh.classList.toggle('bxempty', ![...sh.querySelectorAll('button')].some((b) => getComputedStyle(b).display !== 'none')); } catch { /* uten DOM (tester): ingenting å skjule */ } }   // R270: seksjonen skjules når KODE/LIM INN (nå i ⚙) var det eneste i den
  // R252: materialknapp: bare tillatte stoffer velges; ellers kort melding (med knappene) og logg
  function pickM(id) {
    const ok = allowedNow(); if (!ok.includes(id)) { const r = matRejectInfo(id, ok); toast(T(r.key, { mat: T('grid.mat.' + id), list: r.mats.map((m) => T('grid.mat.' + m)).join(', ') })); buzz?.(12); logEv('material_avvist', r.log); return; }
    if (land.tryMat(id)) grid.setMat(id);
  }
  const act = {
    back: () => ctx.act.back(), more: () => sheet(!root.classList.contains('bxopen')), close: () => sheet(false),
    undo: () => ctx.act.undo(), try: () => ctx.act.try(), menu: () => { sheet(false); ctx.act.menu(); }, settings: () => { sheet(false); ctx.act.settings?.(); }, tpl: () => { sheet(false); logEv('byggux', 'MALER fra ⋯'); ctx.act.tpl?.(); }, gear: () => { sheet(false); logEv('byggux', '⚙ på byggeskjermen'); ctx.act.settings?.(); }, reset: () => { sheet(false); ctx.act.reset(); },
    cost: () => { ctx.toggleCost?.(); sheet(false); invalidate(); }, fit: () => { ctx.fit(); sheet(false); }, dots: () => { grid.setDots(!grid.dots); invalidate(); logEv('byggux', `rutenett ${grid.dots ? 'på' : 'av'}`); },
    dbl: () => { sheet(false); ctx.openDouble?.(); }, slow: () => ctx.speed('slow'), pause: () => ctx.speed('pause'), del: () => { doDelete(); },
    wood: () => pickM('wood'), steel: () => pickM('steel'), rope: () => pickM('rope'), cable: () => pickM('cable'), spring: () => pickM('spring'),
    mirrorAdd: () => { if (mir.mirror('add')) sheet(false); }, mirrorFlip: () => { if (mir.mirror('flip')) sheet(false); }, copy: () => { if (mir.pasting()) mir.commit(); else mir.copyStart(); }, copyx: () => { mir.cancel(); },
    banner: () => land.dismissBanner(), sugg: () => land.toggleSugg(),
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-bx]'), k = b?.dataset?.bx; if (!k || !Object.hasOwn(act, k)) return; e.stopPropagation(); if (land.tipJustShown()) { land.hideTip(); return; } act[k](); invalidate();
  }, true);
  const sh = q('.bxsheet');
  if (sh) {
    for (const ev of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel']) sh.addEventListener(ev, (e) => e.stopPropagation());
    sh.addEventListener('click', (e) => {
      if (e.target === sh) { sheet(false); return; }
      const b = e.target.closest?.('button'); if (b && (b.dataset.s === 'copy' || b.dataset.s === 'paste' || b.dataset.s === 'best' || b.dataset.s === 'replay' || b.dataset.lb === 'site' || b.dataset.lb === 'gap' || b.dataset.lb === 'all')) setTimeout(() => sheet(false), 0);
    });
  }
  for (const el of root.querySelectorAll('.bux button, .bxrail, .bxbanner')) el.addEventListener('pointerdown', (e) => e.stopPropagation());   // knappene skal ikke starte panorering/berøring på brettet

  // ---- tilstand fra build.js hver tegning ----
  function frame() {
    if (!layout()) return;
    if (!mir.avail() && mir.state) mir.cancel('avbrutt (prøve eller av)'); mir.sync();
    const b = B(), info = ctx.info(), bd = budgetOf({ site: site(), cost: info.cost, stageBudget: info.stageBudget });
    const full = { ...info, ...bd, ...(info.noBudget ? { ratio: 0, over: false } : {}), budgetShown: !info.noBudget, canUndo: !!b.history.length, speed: grid.speed };
    labelsNow(full); land.plate({ ...full, starsText: info.free ? '' : starText(info.best || 0) }, full.over); land.applyLocks(); land.fixMat();
  }
  function hint() {
    if (!on() || ctx.isSim()) return '';
    if (st && st.moved) return '';
    if (mir.pasting()) return mir.hint();
    if (grid.selRod) return T('bux.hint.rod'); if (grid.selNode && deletable(G(), grid.selNode, null)) return armed === grid.selNode ? T('bux.hint.node') : T('bux.hint.new');
    if (ctx.squareTip?.()) return T('bux.hint.square');   // R119: firkant uten diagonal
    if (!G().rods.some((r) => !r.deck) && ctx.getHint() && !ctx.howOn?.()) return T('bux.hint.start');   // R202: steg-linjen sier det samme når den er på
    return '';
  }
  // PRØV og resultat: tid til første bro (logg)
  function onTry() { if (!on()) return; const n = timerTry(timer); land.tryNo(); logEv('byggux', `prøv nr. ${n}${land.isLand() ? ' (liggende)' : ' (stående)'}`); }
  function onResult(won, secs) {
    if (!on() && !opened) return; if (!won) { logEv('byggux', 'prøve feilet'); return; }
    land.win(); const w = timerWin(timer, wall()); if (w.first) logEv('byggux', `første bro klarte det etter ${w.secs.toFixed(0)} s (${w.tries} prøver, ${w.rods} staver)`); else logEv('byggux', 'prøve klarte det');
  }
  const reset = () => { mir.cancel('avbrutt (nullstilt)'); armed = null; st = null; ghost = null; tgt = null; lastTap = null; sheet(false); bubbleSig = ''; invalidate(); };
  return {
    mirrorOk: () => mir.availSheet(), mirror: (how) => !!mir.mirror(how),   // R272: speil fra ⚙
    land, topPx: () => land.topPx() ?? (innerHeight <= 520 ? BUX_TOP_LAND : BUX_TOP), botPx: () => land.botPx() ?? (innerHeight <= 520 ? BUX_BOT_LAND : BUX_BOT), insets: () => land.insets(),
    get site() { return site(); },
    mir, on, wanted, layout, frame, draw, drawLate, touchInto, down, move, up, cancel, tap, hint, onTry, onResult, reset, invalidate, sheet,
    get ghost() { return ghost; }, get dragging() { return !!st; }, get handOn() { return !!hand; }, get timer() { return timer; }, get timerSite() { return timerSite; }, replayHand: () => { const p = handPath(site(), G()); if (p && !hand && !G().rods.some((r) => !r.deck)) hand = { p, t0: null }; }, skipHand: () => endHand('hoppet over'), showHand: maybeHand, bubbleEl,
  };
}

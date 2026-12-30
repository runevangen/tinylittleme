// R370: skuffen «MINE BROER» på byggeskjermen: små bilder av broene som holdt på dette stedet. Ett trykk legger broen på brettet, ANGRE gir tilbake den du hadde.
// Delt av Byggeskolen og alle vanlige brett (R101). Reglene ligger i mybridges_logic.js.
import { MYB, placeKey, listOf, saveBridge, removeBridge, gridOf, useBridge, thumbOf, sigOf } from './mybridges_logic.js';
const COL = { wood: '#e0a75a', steel: '#9fc0da', rope: '#f1e2b8', cable: '#ff9d6e', spring: '#ff8f4a' }, SAFE_T = 'max(8px,env(safe-area-inset-top))', SAFE_B = 'max(10px,env(safe-area-inset-bottom))';
export const mybCss = () => `
#bld .mybtn,#bld .mybox{display:none;position:absolute;box-sizing:border-box;font-family:system-ui}
#bld.myb-on .mybtn{display:flex;align-items:center;justify-content:center;z-index:5;left:calc(env(safe-area-inset-left) + 10px);top:calc(${SAFE_T} + 158px);width:48px;min-width:48px;height:48px;padding:0;border-radius:50%;border:2px solid #6ab8ff;background:#121a2cee;color:#fff;touch-action:manipulation;-webkit-user-select:none;user-select:none}
#bld .mybtn svg{width:28px;height:20px;pointer-events:none}
#bld .mybtn u{position:absolute;right:-5px;top:-5px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:10px;background:#ffd23f;color:#1b2234;font:800 13px/20px system-ui;text-decoration:none;text-align:center;pointer-events:none}
#bld.myb-new .mybtn{border-color:#ffd23f;animation:mybp 1s ease-in-out 3}
@keyframes mybp{50%{transform:scale(1.14)}}
#bld.myb-on.myb-open .mybox{display:flex}
#bld .mybox{z-index:30;left:0;right:0;bottom:0;flex-direction:column;gap:10px;padding:12px 12px calc(${SAFE_B} + 2px);background:#17203a;border-top:2px solid #6ab8ff;border-radius:18px 18px 0 0;color:#fff}
#bld .mybox h4{margin:0 4px;font:800 16px system-ui;color:#cfe8ff}
#bld .mybox p{margin:-6px 4px 0;font:600 13px/1.3 system-ui;color:#cfe0ff}
#bld .mybox .mybl{display:flex;gap:10px;overflow-x:auto;padding:4px;-webkit-overflow-scrolling:touch;touch-action:pan-x}
#bld .mybox .mybl button{flex:0 0 106px;width:106px;min-width:0;height:auto;padding:6px 4px;display:block;border-radius:12px;border:2px solid #ffffff33;background:#22304f;color:#fff;font:800 13px/1.25 system-ui;touch-action:pan-x}
#bld .mybox .mybl button.on{border-color:#ffd23f;background:#31507a}
#bld .mybox .mybl svg{display:block;margin:0 auto 3px;width:92px;height:48px;pointer-events:none}
#bld .mybox .mybl button.over span{color:#ff9a8a}
#bld .mybox .mybl i{display:block;font:700 14px/1.1 system-ui;color:#ffd23f;letter-spacing:1px}
#bld .mybox .myba{display:flex;gap:10px}
#bld .mybox .myba button{flex:1 1 0;min-width:0;height:50px;border-radius:14px;border:2px solid #6ab8ff;background:#121a2c;color:#cfe8ff;font:800 15px system-ui}
#bld .mybox .myba button[data-mb="del"]{border-color:#ff9a8a;color:#ffc9bf}
#bld .mybox .myba button[data-mb="close"]{border-color:#3df0b0;background:#1f7a52;color:#fff}
#bld .mybox .myba button:disabled{opacity:.4}
#bld.sim .mybtn,#bld.sim .mybox{display:none!important}
#bld.bux.bxland .mybtn{left:calc(var(--bxl) + 166px);top:auto;bottom:max(8px,env(safe-area-inset-bottom));width:44px;min-width:44px;height:44px}
#bld.bux.bxland:not(.lhhigh):has(.lhint.on) .mybtn{left:calc(var(--bxl) + 8px);bottom:calc(max(8px,env(safe-area-inset-bottom)) + 52px)}
#bld.bux.bxland .mybox{left:var(--bxl);right:var(--bxr);padding:8px 10px 10px;gap:10px;flex-direction:row;align-items:center}
#bld.bux.bxland .mybox h4,#bld.bux.bxland .mybox p{display:none}
#bld.bux.bxland .mybox .mybl{flex:1 1 0;min-width:0}
#bld.bux.bxland .mybox .myba{flex:0 0 132px;flex-direction:column;gap:8px}
#bld.bux.bxland .mybox .myba button{flex:0 0 44px;height:44px}
#bld.bux.myb-on .bhelp{top:calc(${SAFE_T} + 212px)}
#bld.bux.bxland.myb-on .bhelp{top:auto;left:calc(var(--bxl) + 218px)}
@media (prefers-reduced-motion:reduce){#bld.myb-new .mybtn{animation:none}}
`;
const svg = (t) => `<svg viewBox="0 0 ${t.w} ${t.h}" fill="none" stroke-linecap="round">${t.lines.map((l) => `<path d="M${l.x1} ${l.y1}L${l.x2} ${l.y2}" stroke="${l.deck ? '#c98a45' : COL[l.mat] || '#fff'}" stroke-width="${l.deck ? 3.4 : 2.4}"/>`).join('')}${t.ends.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#3df0b0"/>`).join('')}</svg>`;
const ICON = '<svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14H26M5 14L10 5H18L23 14M10 5L14 14L18 5"/></svg>';

export function createMyBridges(ctx) {
  const { root, T, toast, logEv, buzz, store } = ctx;
  let btn = null, box = null, open = false, sig = '', sure = null, fresh = false, list = [], last = '';
  const site = () => ctx.getSite?.() || null, B = () => ctx.getB?.() || null, key = () => placeKey(ctx.levelId, site().id);
  const usable = () => { const s = site(), b = B(); return s && b ? listOf(store, key()).map((e) => ({ e, G: gridOf(s, e, ctx.maxLen?.(b)) })).filter((q) => q.G) : []; };
  const now = () => { const b = B(); return b?.rg ? sigOf(b.rg) : ''; };
  function mk() {
    if (btn || typeof document === 'undefined' || !root?.appendChild) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mybtn'; btn.innerHTML = ICON + '<u></u>';
    box = document.createElement('div'); box.className = 'mybox'; box.setAttribute?.('role', 'dialog'); root.appendChild(btn); root.appendChild(box);
    for (const el of [btn, box]) for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) el.addEventListener?.(ev, (e) => e.stopPropagation());
    btn.addEventListener?.('click', (e) => { e.stopPropagation(); toggle(); });
    box.addEventListener?.('click', (e) => { e.stopPropagation(); const b = e.target.closest?.('button'); if (!b) return; if (b.dataset.mb === 'close') toggle(false); else if (b.dataset.mb === 'del') del(); else use(b.dataset.id); });
  }
  function toggle(v = !open) {
    open = !!v && list.length > 0; sure = null; root.classList.toggle('myb-open', open); if (open) { fresh = false; root.classList.remove('myb-new'); render(); logEv('bygg', `mine broer: åpnet (${list.length})`); }
  }
  function render() {
    const cur = now(), at = box.querySelector?.('.mybl')?.scrollLeft || 0;
    box.innerHTML = `<h4></h4><p></p><div class="mybl"></div><div class="myba"><button type="button" data-mb="del"></button><button type="button" data-mb="close"></button></div>`;
    box.querySelector('h4').textContent = T('myb.head'); box.querySelector('p').textContent = T('myb.say');
    const l = box.querySelector('.mybl');
    for (const { e, G } of list) {
      const b = document.createElement('button'), n = Math.max(0, Math.min(3, e.st | 0)); b.type = 'button'; b.dataset.id = e.id; b.className = e.id === cur ? 'on' : '';
      b.innerHTML = `${svg(thumbOf(G))}<span></span><i>${'★'.repeat(n)}${'☆'.repeat(3 - n)}</i>`; b.querySelector('span').textContent = T('myb.cost', { n: e.c }); if (e.o) b.classList.add('over'); b.setAttribute('aria-label', T('myb.aria.one', { n: e.c, s: n })); b.setAttribute('aria-pressed', e.id === cur ? 'true' : 'false'); l.appendChild(b);
    }
    l.scrollLeft = at; const d = box.querySelector('[data-mb="del"]'), has = list.some((q) => q.e.id === cur); d.disabled = !has; d.textContent = T(sure && sure === cur ? 'myb.sure' : 'myb.del'); box.querySelector('[data-mb="close"]').textContent = T('myb.close');
  }
  function use(id) {
    const q = list.find((z) => z.e.id === id), b = B(); if (!q || !b || ctx.isSim?.()) return false; sure = null;
    if (id === now()) { render(); return false; }
    if (!useBridge(b, q.e)) { toast?.(T('myb.nofit')); return false; }
    ctx.afterApply?.(); logEv('bygg', `mine broer: valgt (${q.e.p} deler, kostnad ${q.e.c})`); buzz?.(10); toast?.(T('myb.used')); sig = ''; frame(); return true;
  }
  function del() {   // to trykk: det første spør
    const id = now(); if (!list.some((q) => q.e.id === id)) return false; if (sure !== id) { sure = id; render(); return false; }
    sure = null; removeBridge(store, key(), id); logEv('bygg', 'mine broer: slettet én'); toast?.(T('myb.gone')); sig = ''; frame(); return true;
  }
  // kalles når broen har klart PRØV
  function held(res, date) {
    if (ctx.getOn?.() === false || !site() || !B()) return null; const r = saveBridge(store, key(), B(), { ...res, date }); if (!r) return null;
    if (r.added) { fresh = true; logEv('bygg', `mine broer: lagret (${r.n} av ${MYB.max} på stedet)`); } sig = ''; return r;
  }
  function frame() {
    try { mk(); } catch { /* ingen DOM (tester) */ } if (!btn || !box) return;
    const s = site(), on = !!s && ctx.getOn?.() !== false && !!ctx.screenOn?.(), k = `${s?.id || ''}|${on}|${ctx.isSim?.() ? 1 : 0}|${ctx.lang?.() || ''}|${open && on ? now() : ''}`; if (k === sig) return; sig = k; if ((s?.id || '') !== last) { last = s?.id || ''; fresh = open = false; sure = null; root.classList.remove('myb-open'); root.classList.remove('myb-new'); }
    list = on ? usable() : []; const show = list.length > 0; root.classList.toggle('myb-on', show); btn.setAttribute?.('aria-label', T('myb.aria', { n: list.length })); const u = btn.querySelector?.('u'); if (u) u.textContent = String(list.length);
    if (!show || ctx.isSim?.()) { open = false; root.classList.remove('myb-open'); } else { if (fresh) { root.classList.add('myb-new'); if (!store.get('tlm.mybridges.tip', false)) { store.set('tlm.mybridges.tip', true); toast?.(T('myb.saved')); } } if (open) render(); }
  }
  const reset = () => { sig = ''; open = false; sure = null; root.classList.remove('myb-open'); };
  return { frame, toggle, use, del, held, reset, get list() { return list.map((q) => q.e); }, get open() { return open; } };
}

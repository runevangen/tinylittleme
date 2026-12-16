// R201: MALER (visning). En liten knapp i byggeskjermen åpner et kort med ferdige maler (buildtpl_logic.js); ett trykk på en mal legger den inn, ANGRE (↶) tar den bort i ett trinn.
// Brukes av begge byggeskjermene (klassisk: buildux_classic_view.js og rutenett: buildux_view.js), så Brobygger og Byggeskolen får den likt (R101).
import { listTemplates, applyTemplate, dryRun, nameKey, sayKey, logLine } from './buildtpl_logic.js';

const SAFE_T = 'max(8px,env(safe-area-inset-top))';
export const tplCss = () => `
#bld .btpl,#bld .btplcard{display:none;position:absolute;z-index:6;box-sizing:border-box;font-family:system-ui}
#bld.btpl-on .btpl{display:flex;align-items:center;justify-content:center;gap:6px;right:calc(env(safe-area-inset-right) + 10px);top:calc(${SAFE_T} + 150px);min-width:96px;height:44px;padding:0 14px;border-radius:22px;border:2px solid #ffd23f;background:#121a2cee;color:#ffe9a8;font:800 14px system-ui;touch-action:manipulation;-webkit-user-select:none;user-select:none}
#bld.btpl-on.btpl-built:not(.btpl-open) .btpl{display:none}
#bld .bxsheet .bxgrid button[data-bx="tpl"]{display:none}
#bld.btpl-on.btpl-built .bxsheet .bxgrid button[data-bx="tpl"]{display:block}
#bld.btpl-on.btpl-open .btpl{background:#ffd23f;color:#1b2234}
#bld .btplcard{right:calc(env(safe-area-inset-right) + 10px);top:calc(${SAFE_T} + 200px);width:min(330px,calc(100% - 20px));max-height:calc(100% - ${SAFE_T} - 270px);overflow:auto;padding:8px;border-radius:16px;background:#0b1020f2;border:2px solid #ffd23f;color:#fff;flex-direction:column;gap:6px;-webkit-overflow-scrolling:touch}
#bld.btpl-on.btpl-open .btplcard{display:flex}
#bld .btplcard h4{margin:2px 4px 0;font:800 12px/1.25 system-ui;color:#ffd23f}
#bld .btplcard button{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:6px 10px;border-radius:12px;border:2px solid #6ab8ff;background:#16213a;color:#fff;text-align:left;font:700 14px/1.2 system-ui;touch-action:manipulation;white-space:normal;position:relative;flex:0 0 auto;height:auto;min-width:0;box-sizing:border-box}
#bld .btplcard button>div{position:static;inset:auto;transform:none;margin:0;padding:0;background:none;border:0;box-shadow:none}
#bld .btplcard button .bti{flex:0 0 34px;font-size:24px;text-align:center}
#bld .btplcard button .btt{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
#bld .btplcard button .btt b{display:block;font:800 14px/1.2 system-ui}
#bld .btplcard button .btt i{display:block;font:600 12px/1.25 system-ui;font-style:normal;color:#cfe0ff;margin-top:2px}
#bld .btplcard button .btc{flex:0 0 auto;font:800 12px system-ui;color:#ffe9a8;text-align:right;max-width:76px}
#bld .btplcard button.over .btc{color:#ff9a8a}
#bld .btplcard .btclose{min-height:48px;justify-content:center;border-color:#ffffff55;background:#0b1020;color:#cfe0ff;position:sticky;bottom:0}
#bld.sim .btpl,#bld.sim .btplcard{display:none!important}
#bld.cbx.cxland .btpl,#bld.bux.bxland .btpl{right:auto;left:50%;top:calc(${SAFE_T} + 48px);margin-left:-48px}
#bld.cbx.cxland .btplcard,#bld.bux.bxland .btplcard{right:auto;left:50%;top:calc(${SAFE_T} + 96px);margin-left:-165px;max-height:calc(100% - ${SAFE_T} - 130px)}
`;

export function createTemplates(ctx) {
  const { root, T, toast, logEv, buzz } = ctx;
  let btn = null, card = null, sig = '', list = [], open = false, shownLogged = '';
  const mk = () => {
    if (btn || typeof document === 'undefined' || !root?.appendChild) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btpl'; btn.dataset.bt = 'open';
    card = document.createElement('div'); card.className = 'btplcard'; card.setAttribute?.('role', 'dialog');
    root.appendChild(btn); root.appendChild(card);
    for (const el of [btn, card]) for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) el.addEventListener?.(ev, (e) => e.stopPropagation());   // ikke start panorering eller berøring på brettet
    btn.addEventListener?.('click', (e) => { e.stopPropagation(); toggle(); });
    card.addEventListener?.('click', (e) => {
      e.stopPropagation(); const b = e.target.closest?.('button'); if (!b) return;
      if (b.dataset.bt === 'close') { toggle(false); return; }
      choose(b.dataset.bt);
    });
  };
  const level = () => ctx.getLevel?.() || 'some', B = () => ctx.getB?.() || null;
  const opts = () => ({ kindOpen: (k) => (ctx.kindOpen ? ctx.kindOpen(k) : true) });
  // listen over gyldige maler nå (bare når byggeskjermen er på, og ingen prøve går)
  function compute() {
    if (!ctx.screenOn?.() || ctx.isSim?.()) return [];
    return listTemplates({ B: B(), level: level(), on: ctx.getOn?.() !== false, kindOpen: opts().kindOpen, sim: !!ctx.isSim?.() });
  }
  function toggle(v = !open) {
    open = !!v && list.length > 0; root.classList.toggle('btpl-open', open);
    if (open) { render(); logEv('bygg', `mal: liste åpnet (${list.map((t) => t.id).join(', ')})`); }
  }
  function render() {
    if (!card) return; card.innerHTML = '';
    const h = document.createElement('h4'); h.textContent = T('bt.head'); card.appendChild(h);
    for (const t of list) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.bt = t.id; b.setAttribute('aria-label', T(nameKey(t.id)));
      const cost = ctx.costOf ? costText(t.id) : '';
      b.innerHTML = `<div class="bti"></div><div class="btt"><b></b><i></i></div><div class="btc"></div>`;
      b.querySelector('.bti').textContent = t.icon; b.querySelector('b').textContent = T(nameKey(t.id));
      const i = b.querySelector('i'); if (t.say) i.textContent = T(sayKey(t.id)); else i.style.display = 'none';
      b.querySelector('.btc').textContent = cost.text; if (cost.over) b.classList.add('over');
      card.appendChild(b);
    }
    const c = document.createElement('button'); c.type = 'button'; c.dataset.bt = 'close'; c.className = 'btclose'; c.textContent = T('bt.close'); card.appendChild(c);
  }
  // pris og delantall slik det blir (prøv-bygg på en kopi): malen koster som delene i den
  function costText(id) {
    try { const d = dryRun(B(), id, opts()); if (!d.ok) return { text: '', over: false }; const c = ctx.costOf(d.B); return { text: T('bt.cost', { n: c.cost }), over: !!c.over }; } catch { return { text: '', over: false }; }
  }
  function choose(id) {
    if (!id || ctx.isSim?.()) return false;
    const b = B(); if (!b) return false;
    const r = applyTemplate(b, id, opts());
    if (!r.ok) { toast?.(T('bt.none')); logEv('bygg', logLine(id, 'ikke lagt inn', r.why || '')); return false; }
    toggle(false); ctx.afterApply?.(r);
    logEv('bygg', logLine(id, 'valgt', r.rods != null ? `${r.rods} staver` : `${r.placed.length} deler, ${r.links.length} feste`));
    toast?.(T('bt.done', { name: T(nameKey(id)) })); buzz?.(10); return true;
  }
  // kalles hver tegning: viser og skjuler knappen, og bygger listen på nytt bare når noe har endret seg
  function frame() {
    try { mk(); } catch { /* ingen DOM (tester): ingen knapp */ } if (!btn || !card) return;
    const b = B(), s = `${ctx.siteId?.() || ''}|${level()}|${ctx.getOn?.() !== false}|${ctx.screenOn?.() ? 1 : 0}|${ctx.isSim?.() ? 1 : 0}|${b ? b.placed.length + ':' + b.links.length + ':' + (b.rg ? b.rg.rods.length : 0) + ':' + b.have.length : ''}|${ctx.lang?.() || ''}`;
    if (s === sig) return; sig = s; list = compute();
    const on = list.length > 0; root.classList.toggle('btpl-on', on);
    root.classList.toggle('btpl-built', !!b && (b.rg ? b.rg.rods.some((r) => !r.deck) : b.placed.length > 0));   // R282: når noe er bygget står MALER i ⋯ (knappen dekket knuter høyt oppe)
    btn.textContent = T('bt.btn'); btn.setAttribute?.('aria-label', T('bt.aria'));
    if (!on) { open = false; root.classList.remove('btpl-open'); } else if (open) render();
    const key = `${ctx.siteId?.() || ''}|${list.map((t) => t.id).join(',')}`;
    if (on && key !== shownLogged) { shownLogged = key; logEv('bygg', `mal: ${list.length} maler vises (${level()})`); }
  }
  const reset = () => { sig = ''; open = false; root.classList.remove('btpl-open'); };
  return { frame, choose, toggle, reset, get list() { return list; }, get open() { return open; } };
}

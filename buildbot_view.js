// R281: samlet oppsett for bunnen av byggeskjermen (stående), DOM-delen. Plassene regnes ut i buildbot_logic.js og settes rett på de
// eksisterende knappene (left/top/width/height). Denne modulen eier all CSS for bunnen i stående: de gamle reglene i buildux_view.js
// gjelder bare når #bld ikke har klassen `bot`, og corners_view.js har bare liggende regler. Delt kode (R101): broene og Byggeskolen likt.
import { BOT, botOn, botReserve, botLayout } from './buildbot_logic.js';

const S = '#bld.bot';
export const botCss = () => `
${S} .zoom,${S} .cnrgrid,${S} .bfam{display:none!important}
${S} .bux .bxbot,${S} .bux .bxrow.mats,${S} .bux .bxgo{display:contents}
${S} .bux .bxcost,${S} .bux .bxmat,${S} .bux .bxundo,${S} .bux .bxgo button{position:fixed;z-index:3;margin:0;box-sizing:border-box}
${S} .bux .bxcost{display:flex;align-items:center;justify-content:flex-start;gap:8px}
${S} .bux .bxcost .bxbar{flex:1 1 auto;height:6px}
${S} .bux .bxcost .bmat{flex:0 1 auto;color:#fff;font:700 13px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S}.selbar .bux .bxcost .bmat,${S}.sim .bux .bxcost .bmat{display:none}
${S} .bux .bxmat{flex:none;gap:0}
${S} .bux .bxmat button{width:100%;height:100%;min-width:0}
${S} .bux .bxmat em{display:none}
${S}.bot2 .bux .bxmat button{border-radius:16px}
${S} .bux .bxundo{flex:none;min-width:0}
${S} .bux .bxgo button.try{border-radius:16px;font-size:16px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:4px;padding:0 4px;min-width:0}
${S}.sim .bux .bxgo button,${S}.sim .bux .bxgo button.bxsp{border-radius:16px;font-size:14px;min-width:0;padding:0 4px}
${S}.selbar .bux .bxmat,${S}.selbar .bux .bxundo,${S}.sim .bux .bxmat,${S}.sim .bux .bxundo{visibility:hidden}
`;

export function createBot({ root, buxOn }) {
  let was = null, sig = '', matSig = '', lay = null, probe = null;
  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const safe = () => {   // env(safe-area-inset-*) lest fra et usynlig element
    try {
      if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;left:0;top:0;padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; root.appendChild(probe); }
      const cs = getComputedStyle(probe); return { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0 };
    } catch { return { l: 0, r: 0, b: 0 }; }   // uten ekte DOM (node-tester med stubb)
  };
  const want = () => typeof innerWidth === 'number' && botOn({ bux: root.classList.contains('bux') && !!buxOn(), sidePanels: root.classList.contains('bxland'), W: innerWidth, H: innerHeight });
  const put = (el, r) => { if (!el) return; const s = el.style; if (!r) { s.left = s.top = s.width = s.height = ''; return; } s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px'; };
  const mats = () => qa('.bux .bxmat').filter((m) => m.style.display !== 'none');
  function clear() { for (const el of qa('.bux .bxmat, .bux .bxundo, .bux .bxcost, .bux .bxgo button')) put(el, null); }
  function sync() {
    const on = want();
    if (on !== was) { was = on; root.classList.toggle('bot', on); sig = ''; if (!on) { clear(); lay = null; } }
    if (!on) return;
    const sf = safe(), ms = mats(), sim = root.classList.contains('sim'), k = [innerWidth, innerHeight, sf.l, sf.r, sf.b, ms.length, sim].join('|');
    if (k !== sig) {
      sig = k; lay = botLayout({ W: innerWidth, H: innerHeight, safe: sf, nMats: ms.length });
      ms.forEach((m, i) => put(m, lay.mats[i])); put(q('.bux .bxundo'), lay.undo); put(q('.bux .bxcost'), sim && lay.costSim ? lay.costSim : lay.cost); root.classList.toggle('bot2', !!lay.two);
      const [slow, pause, go] = ['[data-bx="slow"]', '[data-bx="pause"]', '.try'].map((s) => q('.bux .bxgo ' + s));
      if (sim) { put(slow, lay.sim[0]); put(pause, lay.sim[1]); put(go, lay.sim[2]); } else { put(go, lay.go); put(slow, null); put(pause, null); }
    }
    const c = q('.bux .bxcost'); if (!c) return; let m = c.querySelector('.bmat'); if (!m) { m = document.createElement('span'); m.className = 'bmat'; c.insertBefore(m, c.querySelector('.sbtxt')); }
    const b = q('.bux .bxmat button.on'), em = b && b.parentNode.querySelector('em'), nm = b && b.querySelector('b'), t = [nm?.textContent || '', (em?.textContent || '').split('\n').pop()].filter(Boolean).join(' ').trim();
    if (t !== matSig) { matSig = t; m.textContent = t; }
  }
  // feltet valglinjen bruker i stående (selbar_view.js), eller null når oppsettet ikke gjelder
  const selArea = () => (was && lay ? lay.sel : null);
  return { sync, get on() { return !!was; }, reserve: () => botReserve(BOT, mats().length), selArea, get layout() { return lay; } };
}

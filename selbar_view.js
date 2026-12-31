// R276: fast valglinje i byggeskjermen (DOM). Når en stav eller knute er valgt, samles knappene som før fløt rundt det valgte
// (GULV / BJELKE, BYTT TIL STÅL, KOPIER, ✕) på ÉN fast rad rett over kostnadslinjen, og kostnadslinjen viser hva som er valgt.
// Knappene og handlingene er de samme som før (build_roles_view.js, grid_swap_view.js, grid_mirror_view.js, buildux_view.js):
// denne modulen bare flytter dem (CSS med !important over de innebygde posisjonene) og regner ut plassene.
// Delt kode (R101): gjelder alle rutenett-steder med den nye byggeskjermen (broene og Byggeskolen).
export const SELBAR = { h: 48, gap: 4, pad: 6, max: 56, min: 36, units: { wheel: 2, winch: 2, load: 1.8, role: 2, swap: 1.5, copy: 1, del: 1 } };
const SEL = { wheel: '.gwheel', winch: '.gwinch', load: '.gload', role: '.rolebtn', swap: '.gsw', copy: '.bux .bxcopy', del: '.bux .bxdel' };
const NOT = { copy: ':not(.put)' };   // KOPIER i lim inn-modus (LEGG HER) følger fortsatt kopien på brettet
const dock = (k) => `#bld.selbar ${SEL[k]}.show${NOT[k] || ''}{position:fixed!important;left:var(--sb-${k}-x)!important;top:var(--sb-y)!important;width:var(--sb-${k}-w)!important;height:${SELBAR.h}px!important;transform:none!important;margin:0!important;padding:0!important;border-radius:14px!important;min-width:0!important;z-index:6!important;overflow:hidden}`;
export const selbarCss = () => `
${Object.keys(SEL).map(dock).join('\n')}
#bld.selbar .gsw.show,#bld.selbar .bux .bxcopy.show:not(.put){display:flex!important;align-items:center;justify-content:center;gap:3px;font-size:13px}
#bld.selbar .bux .bxdel.show{font-size:22px}
#bld .bux .bxcost .sbtxt{display:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}
#bld.selbar .bux .bxcost .sbtxt{display:block}
#bld.selbar .bux .bxcost .bxct,#bld.selbar .bux .bxcost .bxbar{display:none}
#bld.sim.selbar .bux .bxcost .sbtxt{display:none}
#bld.sim.selbar .bux .bxcost .bxct{display:inline}
#bld.sim.selbar .bux .bxcost .bxbar{display:block}
`;

// Ren utregning (testes i node): hvilke knapper som vises -> plassene deres. free = { l, r } (ledig bredde mellom zoom og PRØV), y = toppen av raden.
// Bredden deles etter units; hver enhet er høyst max og minst min piksler. Raden er midtstilt i det ledige feltet.
export function selbarSlots(shown, free, y) {
  const keys = Object.keys(SEL).filter((k) => shown[k]); if (!keys.length) return null;
  const W = Math.max(0, free.r - free.l - 2 * SELBAR.pad), units = keys.reduce((s, k) => s + SELBAR.units[k], 0), gaps = (keys.length - 1) * SELBAR.gap;
  const u = Math.max(SELBAR.min, Math.min(SELBAR.max, (W - gaps) / units)), total = units * u + gaps; let x = (free.l + free.r) / 2 - total / 2; const out = { y: Math.round(y), keys, u };
  for (const k of keys) { const w = SELBAR.units[k] * u; out[k] = { x: Math.round(x), w: Math.round(w) }; x += w + SELBAR.gap; }
  return out;
}

export function createSelBar({ root, T, logEv }) {
  const q = (s) => root.querySelector(s); let sig = '', txtSig = '', lastOn = false;
  const cost = () => q('.bux .bxcost');
  if (cost() && !q('.bux .bxcost .sbtxt')) { const s = document.createElement('span'); s.className = 'sbtxt'; cost().appendChild(s); }
  const off = () => { if (sig !== '') { sig = ''; txtSig = ''; root.classList.remove('selbar'); } if (lastOn) { lastOn = false; } };
  // sel: null eller { text } (det valgte, til kostnadslinjen). Kalles hver ramme etter at de andre knappene har fått sin tilstand.
  function frame(sel, area = null) {   // area: feltet fra det samlede oppsettet i stående (R281, buildbot_logic.js), ellers regnes det ut fra knappene
    const c = cost(); if (!c || !sel || root.classList.contains('sim') || root.classList.contains('bxopen')) { off(); return; }
    const shown = {}; let any = false; for (const k of Object.keys(SEL)) { const e = q(SEL[k]); shown[k] = !!e && e.classList.contains('show') && !(k === 'copy' && e.classList.contains('put')); any = any || shown[k]; }
    if (!any) { off(); return; }
    const cr = c.getBoundingClientRect(), zr = q('.zoom')?.getBoundingClientRect(), tr = q('.bux .bxgo')?.getBoundingClientRect(), y = area ? area.y : cr.top - SELBAR.h - 6;
    // ledig felt: mellom zoom-knappene og PRØV hvis de står i veien for raden, ellers hele bredden
    const hit = (r) => !!r && r.width > 0 && r.bottom > y && r.top < y + SELBAR.h;
    const free = area ? { l: area.l, r: area.r } : { l: hit(zr) && zr.left < innerWidth / 2 ? zr.right : 0, r: hit(tr) && tr.left > innerWidth / 2 ? tr.left : innerWidth };
    const sl = selbarSlots(shown, free, y), s = JSON.stringify(sl); if (!sl) { off(); return; }
    if (s !== sig) { sig = s; root.classList.add('selbar'); root.style.setProperty('--sb-y', sl.y + 'px'); for (const k of sl.keys) { root.style.setProperty(`--sb-${k}-x`, sl[k].x + 'px'); root.style.setProperty(`--sb-${k}-w`, sl[k].w + 'px'); } }
    if (sel.text !== txtSig) { txtSig = sel.text; const t = q('.bux .bxcost .sbtxt'); if (t) t.textContent = sel.text; }
    if (!lastOn) { lastOn = true; logEv?.('bygg', `valglinje vist: ${sl.keys.join(', ')}`); }
  }
  return { frame, get on() { return sig !== ''; }, get slots() { return sig ? JSON.parse(sig) : null; } };
}

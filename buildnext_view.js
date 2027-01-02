// R107: «Neste sted» tydelig i byggeren, visning (DOM). To ting, felles for den nye byggeskjermen i begge skall (buildux_view.js: broer og Byggeskolen, buildux_classic_view.js: Trapp m.fl.):
//  1) resultatkortet etter en prøve: «Bestått ★★☆», stor primærknapp (NESTE STED ▶ med navn og nummer, eller TILBAKE TIL SPILLET / FERDIG) og en mindre PRØV IGJEN. Kortet erstatter PRØV-raden mens resultatet vises.
//  2) en ▶-knapp med navnet på neste sted i topplinjen (🔒 når det er låst; trykk viser hvorfor).
// Stående: kortet ligger nederst over PRØV-raden. Liggende: kortet står i høyre panel der PRØV står. Logikken ligger i buildnext_logic.js. Ingen taster nevnes.
import { r2Css, r2CardHtml, r2Sig } from './stars2_view.js';   // R126
import { siteMissingText } from './missing_logic.js';   // R149
import { weightText } from './stars2_logic.js';
import { BN, cardOf, titleKey, primaryKey, starLine, createUse } from './buildnext_logic.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SAFE_B = 'max(8px,env(safe-area-inset-bottom))';

export const bnCss = () => r2Css() + `
#bld .bnres,#bld .bnnext{display:none;font-family:system-ui}
#bld.bnshow .bnres{display:flex}
#bld.bnser .bnnext{display:flex}
#bld.bnshow.bux .bux .bxgo{display:none!important}
#bld .bnres{position:absolute;left:10px;right:10px;bottom:${SAFE_B};z-index:5;box-sizing:border-box;padding:8px 10px 10px;border-radius:18px;background:#0b1020;border:2px solid #3df0b0;color:#e8fff6;flex-direction:column;gap:5px;text-align:center;pointer-events:auto;box-shadow:0 -4px 18px #0007}
#bld .bnres.bad{border-color:#ff9a8a}
#bld .bnres .bnt{font:800 17px/1.2 system-ui}
#bld .bnres .bnt .bnst{color:#ffd23f;letter-spacing:2px;white-space:nowrap}
#bld .bnres .bnh{font:700 13px/1.25 system-ui;color:#ffd9a0}
#bld .bnres button{pointer-events:auto;font-family:system-ui;margin:0}
#bld .bnres .bnp{min-height:${BN.touch + 6}px;border-radius:16px;border:3px solid #3df0b0;background:#2a7f62;color:#fff;font:800 18px/1.1 system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 8px}
#bld .bnres .bnp small{font:700 13px/1.2 system-ui;color:#d8fff0;max-width:100%}
#bld .bnres .bnheavy{border-color:#ffd23f;background:#6b4a12}
#bld .bnres .bnheavy small{color:#ffe9a8}
#bld .bnres.bad .bnp{border-color:#ffa940;background:#7a4a14}
#bld .bnres .bnq{min-height:${BN.touch}px;border-radius:14px;border:2px solid #ffa940;background:#121a2ce6;color:#ffd9a0;font:800 14px/1.1 system-ui;padding:0 8px}
#bld .bnres .bnrow{display:flex;gap:6px}
#bld .bnres .bnrow .bnq{flex:1 1 0;min-width:0;white-space:normal;line-height:1.15;overflow-wrap:break-word}
#bld .bnres .bnshare{border-color:#6ab7ff;color:#d8ecff}
#bld .bnres .bnduel{color:#ffe07a;font-size:15px}
#bld .bnres.bnmore{gap:8px}
#bld .bnnext{flex:0 0 auto;min-width:56px;max-width:96px;height:48px;box-sizing:border-box;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0 4px;border-radius:14px;border:2px solid #3df0b0;background:#0f3b2c;color:#e8fff6;line-height:1;pointer-events:auto}
#bld .bnnext .bna{font:800 20px/1 system-ui}
#bld .bnnext small{font:800 13px/1.1 system-ui;max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#bld .bnnext.lock{border-color:#ffa940;background:#2b2415;color:#ffd9a0}
#bld .bnnext.lock .bna{font-size:17px}
#bld.sim .bnnext{opacity:.6}
#bld.bux.bxland .bnnext{position:absolute;z-index:3;margin:0;flex:none;max-width:none;padding:0}
#bld.bux.bxland .bnnext{left:calc(env(safe-area-inset-left) + (var(--pw,80px) - var(--bxb,52px))/2);top:calc(max(8px,env(safe-area-inset-top)) + var(--bxb,52px) + 8px);width:var(--bxb,52px);height:var(--bxb,52px);min-width:var(--bxb,52px)}
#bld.bux.bxland .bnnext small{max-width:var(--bxb,52px);font-size:13px}
#bld.bux.bxland .bnnext.vk small{overflow:visible;letter-spacing:-1px}
/* liggende: kortet står i høyre panel der PRØV står */
#bld.bux.bxland .bnres{left:auto;right:calc(env(safe-area-inset-right) + 4px);padding:6px 4px;gap:4px;border-radius:14px}
#bld.bux.bxland .bnres{width:calc(var(--pw,80px) - 8px);bottom:max(8px,env(safe-area-inset-bottom))}
#bld.bux.bxland .bnres .bnt{font-size:13px}
#bld.bux.bxland .bnres .bnh{display:none}
#bld.bux.bxland .bnres .bnrow{flex-direction:column;gap:4px}
#bld.bux.bxland .bnres.bnmore{width:min(270px,46vw);padding:10px}
#bld.bux.bxland .bnres.bnmore .bnh{display:block}
#bld.bux.bxland .bnres.bnmore .bnt{font-size:16px}
#bld.bux.bxland .bnres .bnp{font-size:13px;min-height:62px;padding:3px 2px;border-radius:12px;border-width:2px}
#bld.bux.bxland .bnres .bnp small{display:none}
#bld.bux.bxland .bnres .bnq{font-size:13px;padding:0 1px;border-radius:12px;min-width:0;overflow:hidden;white-space:normal;text-align:center}
#bld.bux.bxland .bnres .bnp{min-width:0;overflow:hidden;font-size:13px}
#bld.bux.bxland .bnres .bnp span{max-width:100%;letter-spacing:-.6px;white-space:normal;text-align:center;overflow-wrap:anywhere}
`;
export const bnMarkup = () => '<div class="bnres" role="group"></div>';

// ctx: root, T, logEv, toast, state() -> se build.js (skin, series, nextLocked, nextName, nextTitle, prevName, curName, phase, won, solved, over, loadMore, stars, nextStar, allDone),
//      goNext(how), again(), back()
export function createBuildNext(ctx) {
  const { root, T, logEv } = ctx;
  const res = root.querySelector('.bnres'), use = createUse();
  let sig = '', cardNow = null, more = false;   // more: ruta bak KLARER DU BEDRE? er åpen
  const tops = [];
  for (const top of root.querySelectorAll('.bxtop,.cxtop')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bnnext'; b.dataset.bn = 'top';
    const more = top.querySelector('.bxmore,.cxmore'); if (more) top.insertBefore(b, more); else top.appendChild(b);
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); tops.push(b);
  }
  res?.addEventListener('pointerdown', (e) => e.stopPropagation());

  function paintTop(s, tn) {
    for (const b of tops) {
      b.classList.toggle('lock', tn.state === 'locked'); b.classList.toggle('vk', tn.state === 'verk');
      b.innerHTML = `<span class="bna">${tn.state === 'verk' ? '🧰' : tn.state === 'locked' ? '🔒' : '▶'}</span><small>${esc(s.nextName)}</small>`;
      if (tn.state === 'verk') b.setAttribute('aria-label', T('verk.btn')); else b.setAttribute('aria-label', T(tn.state === 'locked' ? 'bn.topLocked' : 'bn.topAria', { name: s.nextName }));
    }
  }
  // R425 (fra Rune: «blir distrahert av å se dette»): kortet viser bare stjernene. Merker, beste bygg, det som mangler og utfordringen ligger i en egen rute bak KLARER DU BEDRE?
  const canMore = (s, c) => !s.free && !s.noStars && c.kind === 'passed' && !!(s.share || (s.round2 && s.round2.ev) || (s.stars || 0) < 3);
  function paintMore(s) {
    const star = (s.missing || []).filter((m) => m.k === 'star'), sl = starLine(s.stars, s.nextStar);
    res.className = 'bnres bnmore';
    res.innerHTML = `<div class="bnt">${esc(T('bn.moreTitle'))}</div>${r2CardHtml(T, s.round2)}${star.length ? `<div class="bnh bnmiss">${esc(siteMissingText(star, T, weightText))}</div>` : sl ? `<div class="bnh">${esc(T('bn.starHint', { cost: sl.cost, parts: sl.parts ?? '' }))}</div>` : ''}`
      + (s.share ? `<button type="button" class="bnq bnshare" data-bn="share">${esc(T('bn.challenge'))}</button>` : '')
      + `<button type="button" class="bnq" data-bn="less">${esc(T('bn.less'))}</button>`;
  }
  function paintCard(s, c) {
    if (more && canMore(s, c)) { paintMore(s); return; }
    const stars = '★'.repeat(s.stars || 0) + '☆'.repeat(3 - (s.stars || 0));
    const t = esc(s.note && c.kind === 'over' ? T('mc.held') : s.free && c.kind === 'passed' ? s.title : T(titleKey(c))), stTag = c.kind === 'passed' && !s.free && !s.noStars ? ` <span class="bnst">${stars}</span>` : '';
    const sub = c.primary === 'next' ? `<small>${esc(T('bn.nextSub', { name: s.nextName, n: s.series.nextN, of: s.series.of }))}</small>` : '';
    const label = c.primary === 'next' ? T('bn.next') : T(primaryKey(c.primary));
    res.className = `bnres${c.kind === 'passed' ? '' : ' bad'}`;
    res.innerHTML = `<div class="bnt">${t}${stTag}</div>${c.kind === 'failed' && s.loseKey ? `<div class="bnh">${esc(T(s.loseKey))}</div>` : ''}${s.note && c.kind === 'over' ? `<div class="bnh">${esc(s.note)}</div>` : ''}${c.kind === 'passed' && s.duel ? `<div class="bnh bnduel">${esc(s.duel)}</div>` : ''}${c.kind === 'passed' && s.bonus ? `<div class="bnh bnbonus">${esc(s.sackMsg || T('sack.bonus', s.bonus))}</div>` : ''}${c.kind === 'more' && s.nextLoadName ? `<div class="bnh">${esc(T('bn.nextLoad', { name: s.nextLoadName, n: (s.loadDone || 0) + 1, of: s.loadTotal || 0 }))}</div>` : ''}`
      + `<button type="button" class="bnp" data-bn="${c.primary}"><span>${esc(label)}</span>${sub}</button>`
      + (c.kind === 'over' && s.canFree && !s.note ? `<button type="button" class="bnq" data-bn="free">${esc(T('bn.free'))}</button>` : '')   // R468
      + (c.kind === 'passed' && s.heavier ? `<button type="button" class="bnp bnheavy" data-bn="heavier"><span>${esc(T('bn.heavier'))}</span><small>${esc(s.heavier)}</small></button>` : '')
      + (c.secondary || s.clip ? `<div class="bnrow">${c.secondary ? `<button type="button" class="bnq" data-bn="${c.secondary}">${esc(T(c.secondary === 'save' ? 'verk.save' : 'bn.again'))}</button>` : ''}${c.primary === 'tasks' ? `<button type="button" class="bnq" data-bn="again">${esc(T('bn.again'))}</button>` : ''}${canMore(s, c) ? `<button type="button" class="bnq bnshare" data-bn="more">${esc(T('bn.share'))}</button>` : ''}${s.clip ? `<button type="button" class="bnq" data-bn="clip">${esc(T('clip.btn'))}</button>` : ''}</div>` : '');
  }

  // hver tegning: oppdaterer bare når noe er endret
  function frame() {
    const s = ctx.state(), skin = s && s.skin, tn = skin ? (s.topState ? { state: s.topState } : null) : null, c = skin ? cardOf(s) : null;
    if (!c) more = false;
    const sg = [skin, more, tn && tn.state, s && s.title, s && s.note, s && s.nextName, s && s.series && s.series.n, c && c.kind, c && c.primary, c && c.secondary, c && c.final, s && s.loseKey, s && s.stars, s && s.nextStar && s.nextStar.cost, s && s.loadMore, s && s.nextLoadName, s && s.loadDone, T('bn.again'), r2Sig(s && s.round2), s && s.bonus ? s.bonus.n : -1, s && s.heavier, s && s.clip, s && s.sackMsg, s && s.share, s && s.noStars, s && s.canFree, s && s.duel, s && s.missing ? s.missing.length : -1].join('|');
    if (sg === sig) return; sig = sg;
    root.classList.toggle('bnser', !!tn); root.classList.toggle('bnshow', !!c);
    if (tn) paintTop(s, tn);
    if (c && res) { paintCard(s, c); if (!cardNow || cardNow.kind !== c.kind) logEv('bygg', `resultatkort ${c.kind}${c.primary === 'next' ? ' med NESTE STED' : ''}`); }
    cardNow = c;
  }
  function click(e) {
    const b = e.target.closest?.('[data-bn]'), k = b?.dataset?.bn; if (!k) return;
    e.stopPropagation(); e.preventDefault?.();
    const s = ctx.state(); if (!s) return;
    if (k === 'top') {
      if (s.topState === 'verk') { ctx.verk?.(); return; }   // R439
      if (s.topState === 'locked') { ctx.toast(T('bn.lockedMsg', { name: s.curName, next: s.nextName })); logEv('bygglab', 'neste sted låst (topplinje)'); return; }
      if (s.topState === 'open' && ctx.goNext('topplinje')) logEv('bygglab', 'neste sted via topplinje'); return;
    }
    if (k === 'free') { ctx.free?.(); return; }   // R468
    if (k === 'more' || k === 'less') { more = k === 'more'; sig = ''; frame(); if (more) logEv('bygg', 'åpnet KLARER DU BEDRE?'); return; }   // R425
    use.hit();
    if (k === 'next') { if (ctx.goNext('resultatknapp')) logEv('bygglab', 'neste sted via resultatknapp'); return; }
    if (k === 'heavier') { ctx.heavier?.(); return; }   // R405
    if (k === 'clip') { ctx.clip?.(); return; }   // R447
    if (k === 'tasks') { ctx.verk?.(); return; }   // R446
    if (k === 'save') { ctx.save?.(); return; }   // R439
    if (k === 'share') { ctx.share?.(); return; }   // R409
    if (k === 'again') { ctx.again(); logEv('bygg', 'prøv igjen via resultatknapp'); return; }
    if (k === 'back' || k === 'finish') { logEv('bygg', 'tilbake til spillet via resultatknapp'); ctx.back(); }
  }
  root.addEventListener('click', click, true);
  const reset = () => { sig = ''; more = false; cardNow = null; root.classList.remove('bnshow', 'bnser'); };
  return { frame, reset, takeUsed: use.take, get card() { return cardNow; }, get topEls() { return tops; }, resEl: res, click };
}

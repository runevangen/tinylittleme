// R197: «Hva nå?»-valgene på målskjermen (DOM). Logikken ligger i whatnow_logic.js. Bruker knappene som allerede står i #winBtns:
//  #nextLevel = hovedvalget (stor), #again og #winExtra = mindre valg, #winMenu = tilbake til menyen (liten lenke når det er fullt).
//  #winNow = framgangslinja (liten, dempet). Av i ⚙ → Spill: kalleren bruker den gamle oppførselen og kaller reset().
import { choices, labelKey } from './whatnow_logic.js';

const CSS = `#win #winNow{font:600 12px/1.3 system-ui;opacity:.72;margin:2px 12px 0}
#win #nextLevel.wnmain{font-size:17px;padding:13px 26px}
#win #winBtns button.wnsub{font-size:13px;padding:8px 14px}
#win #winBtns{gap:8px}#win #winBr{flex-basis:100%;height:0;margin:0}
#win #winMenu.wnlink{background:none;text-decoration:underline;opacity:.75;padding:8px 10px;font-size:13px}`;

export function createWhatNow({ $, T, logEv }) {
  if (!document.getElementById('wncss')) { const s = document.createElement('style'); s.id = 'wncss'; s.textContent = CSS; document.head.appendChild(s); }
  let ex = $('winExtra');
  if (!ex) { ex = document.createElement('button'); ex.id = 'winExtra'; ex.style.display = 'none'; $('winBtns').insertBefore(ex, $('winMenu')); }
  const slots = () => ({ main: $('nextLevel'), a: $('again'), b: ex, menu: $('winMenu') });
  const clear = (b) => { b.classList.remove('wnmain', 'wnsub', 'wnlink'); b.style.display = 'none'; b.onclick = null; };
  return {
    // ctx: { hasNext, ending, retry, build, school, fixes, flew, prog: {n,total,stars,max}, act: { id: () => void } }
    show(ctx) {
      const s = slots(), ch = choices(ctx), act = ctx.act || {};
      for (const b of Object.values(s)) clear(b);
      const put = (b, id, cls) => { b.textContent = id === 'next' ? `${T(labelKey(id))} →` : T(labelKey(id)); b.style.display = ''; b.classList.add(cls); b.onclick = () => { logEv('mål', `hva nå: ${id}`); act[id]?.(); }; };
      put(s.main, ch.main, 'wnmain'); const br = $('winBr'); if (br) br.style.display = '';
      if (ch.extras[0]) put(s.a, ch.extras[0], 'wnsub');
      if (ch.extras[1]) put(s.b, ch.extras[1], 'wnsub');
      if (ch.menu === 'btn') put(s.menu, 'menu', 'wnsub'); else if (ch.menu === 'link') put(s.menu, 'menu', 'wnlink');
      let el = $('winNow');
      if (!el) { el = document.createElement('div'); el.id = 'winNow'; $('winTitle').after(el); }
      const p = ctx.prog;
      el.textContent = p && p.total ? T('wn.prog', { n: p.n, total: p.total, stars: p.stars, max: p.max }) : '';
      el.style.display = el.textContent ? '' : 'none';
      logEv('mål', `hva nå vist: ${[ch.main, ...ch.extras].join('+')}${ch.menu === 'main' ? '' : '+meny'}`);
      return ch;
    },
    reset() { const s = slots(); for (const b of [s.a, s.b]) clear(b); s.main.classList.remove('wnmain'); s.menu.classList.remove('wnlink', 'wnsub'); s.menu.style.display = ''; const el = $('winNow'); if (el) el.style.display = 'none'; const br = $('winBr'); if (br) br.style.display = 'none'; ex.style.display = 'none'; },
  };
}

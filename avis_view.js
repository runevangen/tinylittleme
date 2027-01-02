// R456: GULVPOSTEN, visning (DOM): en avisforside med et ekte bilde av Tiny midt på broen din. Reglene står i avis_logic.js. Trykk på avisen legger den bort.
import { AVIS, photoRect, paperBox, besideWiz } from './avis_logic.js';
export const avisCss = () => `
#bld .avis{display:none;position:absolute;z-index:4;box-sizing:border-box;padding:8px 12px 12px;background:#f4ecd8;color:#1b1712;box-shadow:0 8px 24px #0009;transform:translateX(-50%) rotate(-2.5deg);pointer-events:auto;cursor:pointer;touch-action:manipulation;text-align:center;font-family:Georgia,'Times New Roman',serif}
#bld .avis.on{display:block}
#bld .avis .avm{border-bottom:3px double #1b1712;margin:0 18px 6px;font-weight:700;font-size:18px;line-height:1.25;letter-spacing:1px}
#bld .avis h3{margin:0 0 8px;font:900 24px/1.06 Georgia,'Times New Roman',serif;color:#1b1712;overflow-wrap:break-word}
#bld .avis canvas{display:block;position:static;inset:auto;touch-action:manipulation;width:100%;height:auto;object-fit:cover;filter:sepia(.3) contrast(1.05);pointer-events:none}
#bld .avis .avx{position:absolute;right:4px;top:2px;width:26px;height:26px;font:800 16px/26px system-ui;color:#1b1712}
@media (prefers-reduced-motion:no-preference){#bld .avis.on{animation:avisin .6s cubic-bezier(.2,1.2,.4,1)}}
@keyframes avisin{from{transform:translate(calc(-50% + var(--fx,0px)),var(--fy,0px)) rotate(-740deg) scale(.04);opacity:.4}}
`;
// ctx: root, T, logEv, buzz
export function createAvis({ root, T, logEv, buzz }) {
  const st = document.createElement('style'); st.textContent = avisCss(); document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'avis'; el.setAttribute?.('role', 'button'); el.tabIndex = 0;
  const m = document.createElement('div'); m.className = 'avm'; const h = document.createElement('h3'), x = document.createElement('span'); x.className = 'avx'; x.textContent = '✕';
  const cv = document.createElement('canvas'); cv.width = AVIS.w; cv.height = AVIS.h; for (const q of [m, h, cv, x]) el.appendChild(q); root.appendChild(el);
  let of = null, shot = false, on = false, away = false, n = 0, miss = 0;
  const put = (k, v) => { if (el.style[k] !== v) el.style[k] = v; };
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) el.addEventListener?.(ev, (e) => e.stopPropagation());
  el.addEventListener?.('click', (e) => { e.stopPropagation(); away = true; hide(); buzz?.(8); logEv('bygg', 'avisen lagt bort'); });
  // run: turen bildet hører til. src: lerretet med avisens bilde midt i (rett etter at det er tegnet)
  function shoot(run, src) {
    if (!src?.width) return false; const g = cv.getContext('2d'); if (!g) return false; const r = photoRect(src.width, src.height);
    g.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, cv.width, cv.height);
    of = run; shot = true; return true;
  }
  const has = (run) => shot && of === run;
  function hide() { if (!on) return; on = false; el.classList?.remove('on'); }
  let wiz = null;   // R471: trollmannen på skjermen { x0, x1, y0, y1, tx, ty } (tx, ty = toppen av staven), eller null
  function place() {   // under det som står øverst, over kortet; liggende: mellom de to sidene
    const o = root.getBoundingClientRect?.(), card = root.querySelector('.bnres')?.getBoundingClientRect?.(); if (!o || !card?.width) return false;
    const land = o.width > o.height, q = (s) => root.querySelector(s)?.getBoundingClientRect?.(), i = q('.pkinfo.on'), b = q('.kunde.on p'), t = [...root.querySelectorAll('.bxtop button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    let top = o.top, left = o.left, right = o.right, bottom = o.bottom;
    if (land) { right = card.left; for (const r of t) if (r.right < o.width / 2) left = Math.max(left, r.right); if (i?.width) left = Math.max(left, i.right); if (b?.width) top = Math.max(top, b.bottom + 8); }
    else { bottom = card.top; for (const r of [...t, b, i]) if (r?.width && r.bottom < o.top + o.height * 0.45) top = Math.max(top, r.bottom); }
    const z = paperBox(besideWiz({ left: left - o.left, right: right - o.left, top: top - o.top, bottom: bottom - o.top }, wiz)); if (!z) return false;
    put('left', z.x + 'px'); put('width', z.w + 'px'); put('top', z.y + 'px'); if (cv.style.height !== z.photo + 'px') cv.style.height = z.photo + 'px';
    h.style.fontSize = ''; if (el.offsetHeight > z.h) h.style.fontSize = '19px'; else if (!land) put('top', Math.round(z.y + (z.h - el.offsetHeight) * 0.35) + 'px'); return true;
  }
  // want: null eller { run, title }. Kalles hvert bilde; måler plassen bare når avisen er ny og av og til etterpå (snudd telefon, boble som kommer)
  function frame(want, at = null) {
    wiz = at;
    if (!want) { hide(); away = false; miss = 0; return; } if (away) return; if (!on && miss > 3 && ++miss % 15) return;   /* ingen plass: prøver igjen av og til */
    if (!on) { m.textContent = T('avis.name'); h.textContent = want.title; cv.style.display = has(want.run) ? 'block' : 'none'; el.setAttribute?.('aria-label', `${want.title} ${T('avis.close')}`); el.style.visibility = 'hidden'; el.classList?.add('on'); if (!place()) { el.classList?.remove('on'); miss = Math.max(1, miss + 1); return; } el.style.visibility = ''; if (wiz) { el.style.setProperty?.('--fx', Math.round(wiz.tx - el.offsetLeft) + 'px'); el.style.setProperty?.('--fy', Math.round(wiz.ty - el.offsetTop - el.offsetHeight / 2) + 'px'); } on = true; n = 0; logEv('bygg', `avis: ${want.title}${has(want.run) ? '' : ' (uten bilde)'}`); return; }
    if (++n % 15 === 0 && !place()) hide();
  }
  return { shoot, has, frame, get on() { return on; }, get told() { return on || away; }, get title() { return on ? h.textContent : ''; }, el };
}

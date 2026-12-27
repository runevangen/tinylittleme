// R395: beskjeder i byggeskjermen («Legg ut noen deler først …», «Bestått! Sted 2 er åpnet»). Spillets egen beskjed (#toast) er skjult mens du bygger, så PRØV uten bro ga ikke noe svar.
export const SAY = { ms: 2600, perChar: 45, max: 7000 };
export const sayMs = (m) => Math.min(SAY.max, Math.max(SAY.ms, String(m).length * SAY.perChar));
export const SAY_CSS = `#bld .bsay{position:absolute;left:50%;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 104px);transform:translate(-50%,8px);z-index:7;box-sizing:border-box;width:max-content;max-width:min(calc(100% - 32px),420px);padding:9px 14px;border-radius:14px;border:2px solid #ffd23f;background:#141b2ef2;color:#fff;font:700 14px/1.3 system-ui;text-align:center;pointer-events:none;opacity:0;transition:opacity .2s,transform .2s}
#bld .bsay.show{opacity:1;transform:translate(-50%,0)}
@media (orientation:landscape) and (max-height:480px){#bld .bsay{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 14px);max-width:46vw;font-size:13px}}`;
export function createSay({ root, doc = document, later = setTimeout, stop = clearTimeout }) {
  let el = null, id = 0;
  return { show(m) {
    if (!m) return true;
    if (!el) { const s = doc.createElement('style'); s.textContent = SAY_CSS; doc.head.appendChild(s); el = doc.createElement('div'); el.className = 'bsay'; el.setAttribute('role', 'status'); root.appendChild(el); }
    el.textContent = m; el.classList.add('show'); stop(id); id = later(() => el.classList.remove('show'), sayMs(m)); return true;
  }, hide() { stop(id); el?.classList.remove('show'); } };
}

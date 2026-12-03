// R217: visning for Fps-runden: en liten statuslinje med STOPP mens den kjører, og et resultatkort med tabellen (KOPIER, LUKK). Bare DOM; logikken ligger i fpsrun_logic.js.
export function makeFpsRunView({ doc = document, onStop, onCopy, text = (k) => k } = {}) {
  let bar = null, card = null;
  const mk = (tag, css, html) => { const e = doc.createElement(tag); e.style.cssText = css; if (html != null) e.innerHTML = html; doc.body.appendChild(e); return e; };
  const btn = 'font:inherit;font-weight:700;border:0;border-radius:10px;padding:8px 14px;background:#ffb703;color:#1d2433;min-height:40px';
  return {
    showBar() {
      if (bar) return; bar = mk('div', 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 96px);white-space:nowrap;z-index:9;display:flex;gap:10px;align-items:center;background:#141a2cdd;color:#fff;padding:6px 10px;border-radius:14px;font:600 13px system-ui,sans-serif', `<span id="frunTxt"></span><button type="button" id="frunStop" style="${btn}">${text('stop')}</button>`);
      bar.id = 'frunBar'; bar.querySelector('#frunStop').onclick = () => onStop && onStop();
    },
    setBar(s) { const t = bar && bar.querySelector('#frunTxt'); if (t) t.textContent = s; },
    hideBar() { if (bar) { bar.remove(); bar = null; } },
    showCard(table, head = '') {
      this.hideCard(); card = mk('div', 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;width:min(94vw,520px);max-height:80vh;overflow:auto;background:#fffffff2;color:#1d2433;padding:12px 14px;border-radius:14px;font:13px system-ui,sans-serif', `<b>${head}</b><pre id="frunTab" style="white-space:pre-wrap;font:10.5px/1.5 ui-monospace,monospace;margin:8px 0"></pre><small>${text('note')}</small><div style="display:flex;gap:10px;margin-top:10px"><button type="button" id="frunCopy" style="${btn}">${text('copy')}</button><button type="button" id="frunClose" style="${btn}">${text('close')}</button></div>`);
      card.id = 'frunCard'; card.querySelector('#frunTab').textContent = table;
      card.querySelector('#frunCopy').onclick = () => onCopy && onCopy(table); card.querySelector('#frunClose').onclick = () => this.hideCard();
    },
    hideCard() { if (card) { card.remove(); card = null; } },
    get barOn() { return !!bar; }, get cardOn() { return !!card; },
  };
}

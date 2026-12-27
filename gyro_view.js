// R356 (v2.443): kortet som slår på gyroen. iPhone spør bare om lov når spørsmålet kommer rett fra et trykk på en knapp, så kortet har én stor knapp,
// sier hva telefonen svarte, og viser en prikk som flytter seg når telefonen vris (da vet du at den virker før du går videre).
export function createGyroView({ T, onAsk, onClose }) {
  let el = null, dot = null, x = 0, y = 0;
  const css = `#gycard{position:fixed;left:12px;right:12px;top:50%;transform:translateY(-50%);max-width:360px;margin:0 auto;z-index:60;box-sizing:border-box;padding:16px;border-radius:18px;border:3px solid #ffd23f;background:#141b2ef5;color:#fff;font:700 16px/1.35 system-ui;text-align:center;touch-action:manipulation}
#gycard b{display:block;font-size:19px;margin-bottom:6px}#gycard p{margin:0 0 12px}#gycard button{display:block;width:100%;min-height:54px;margin-top:10px;border-radius:14px;border:3px solid #3ee6a5;background:#1e7a56;color:#fff;font:800 18px system-ui}
#gycard button.gyx{border-color:#7fb6ff;background:#2b3552}#gycard .gym{position:relative;height:96px;border-radius:12px;background:#0b1020;display:none;overflow:hidden}#gycard.on .gym{display:block}#gycard.on .gyask{display:none}
#gycard .gym i{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px;border-radius:50%;background:#ffd23f}#gycard .gym:before{content:"";position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-18px;border:2px solid #ffffff66;border-radius:50%}`;
  const text = (k) => { if (el) el.querySelector('p').textContent = T(k); };
  return {
    get open() { return !!el; },
    show(offer = false) {   // offer = R391: spillet tilbyr titting selv (du har ikke valgt den)
      if (el) return; if (!document.getElementById('gycss')) { const s = document.createElement('style'); s.id = 'gycss'; s.textContent = css; document.head.appendChild(s); }
      el = document.createElement('div'); el.id = 'gycard'; el.innerHTML = '<b></b><p role="status"></p><div class="gym"><i></i></div><button type="button" class="gyask"></button><button type="button" class="gyx"></button>';
      el.querySelector('b').textContent = T(offer ? 'gy.offerT' : 'gy.title'); el.querySelector('.gyask').textContent = T('gy.ask'); el.querySelector('.gyx').textContent = T('gy.close'); dot = el.querySelector('i'); x = y = 0; text(offer ? 'gy.offer' : 'gy.intro');
      el.querySelector('.gyask').addEventListener('click', () => onAsk());          // spørsmålet må stilles direkte her (ingen await, ingen timer foran)
      el.querySelector('.gyx').addEventListener('click', () => { this.hide(); onClose(); }); document.body.appendChild(el);
    },
    hide() { el?.remove(); el = dot = null; },
    state(s) { if (!el) return; el.classList.toggle('on', s === 'paa'); text({ venter: 'gy.intro', starter: 'gy.wait', paa: 'gy.test', avvist: 'gy.blocked', nektet: 'gy.denied', stille: 'gy.none', mangler: 'gy.none' }[s] || 'gy.intro'); },
    move(yaw, pitch) { if (!dot) return; x = Math.max(-1, Math.min(1, (x - yaw * 1.6) * 0.995)); y = Math.max(-1, Math.min(1, (y - pitch * 1.6) * 0.995)); dot.style.transform = `translate(${x * 130}px,${y * 36}px)`; },
  };
}

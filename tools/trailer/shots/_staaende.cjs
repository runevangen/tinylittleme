// Felles for de stående trailerklippene (1080 x 1920, 30 bilder/s): tekst- og logolaget i siden, og små hjelpere.
const sm = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, cl = (t) => Math.max(0, Math.min(1, t)), seg = (i, a, b) => sm(cl((i - a) / (b - a)));
const pose = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
const overlay = (o) => { let e = document.getElementById('trl'); if (!e) { e = document.createElement('div'); e.id = 'trl'; e.style.setProperty('display', 'block', 'important'); document.body.appendChild(e); const st = document.createElement('style');
    st.textContent = `#trl{position:fixed;inset:0;z-index:9999;pointer-events:none;font-family:"Inter Display",Inter,sans-serif;background:radial-gradient(ellipse 75% 62% at 50% 50%,transparent 55%,#05081488 100%)}
#trl p{position:absolute;left:8%;right:8%;top:13%;margin:0;text-align:center;font-weight:800;font-size:9.4vw;line-height:1.08;letter-spacing:-.02em;color:#fff;text-shadow:0 .4vw 1.2vw #000b,0 0 6vw #0008;text-wrap:balance}
#trl p span{display:inline-block;margin:0 .13em}#trl b{position:absolute;inset:0;background:linear-gradient(#060a18e6 0%,#060a18b3 38%,transparent 62%)}#trl img{position:absolute;left:14%;width:72%;top:11%;filter:drop-shadow(0 1vw 3vw #000a)}#trl p.sub{top:38%;font-size:5vw;font-weight:700;letter-spacing:0}#trl i{position:absolute;inset:0;background:#05070f}`;
    document.head.appendChild(st); e.innerHTML = '<b></b><p class="c"></p><img src="brand/logo-mork.svg"><p class="sub">Snart til en telefon nær deg.</p><i></i>'; }
  const c = e.querySelector('.c'); if (c.dataset.t !== o.t) { c.dataset.t = o.t; c.innerHTML = ''; for (const w of o.t.split(' ')) { const s = document.createElement('span'); s.textContent = w; c.appendChild(s); } }
  [...c.children].forEach((s, j) => { const k = Math.max(0, Math.min(1, (o.age - j * 3) / 7)), q = 1 - Math.pow(1 - k, 3); s.style.opacity = q * o.out; s.style.transform = `translateY(${(1 - q) * 45}%)`; });
  const im = e.querySelector('img'), su = e.querySelector('.sub'); im.style.opacity = o.logo; e.querySelector('b').style.opacity = o.logo; im.style.transform = `scale(${0.92 + 0.08 * o.logo})`; su.style.opacity = o.sub; e.querySelector('i').style.opacity = o.black || 0; };
// tekstkort per bilde: cards = [{ t, a, b }]; ekstra felter (logo, sub, black) går rett til laget
async function text(page, i, cards = [], extra = {}) {
  const c = cards.find((q) => i >= q.a && i < q.b);
  await page.evaluate(`(${overlay})(${JSON.stringify({ t: c ? c.t : '', age: c ? i - c.a : 0, out: c ? cl((c.b - i) / 6) : 0, logo: 0, sub: 0, black: 0, ...extra })})`);
}
const FORMAT = { w: 1080, h: 1920, fps: 30 };
const shot = (level, bilder, extra = '') => ({ bilder, url: `?level=${level}&start=0&cine_opt=tlm.herodetail:1${extra}`, innstillinger: { 'tlm.story': 'false', 'tlm.introsweep': 'false' } });
const key = (page, code, down) => page.evaluate(([c, d]) => window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })), [code, down]);
module.exports = { sm, mix, cl, seg, pose, overlay, text, FORMAT, shot, key };

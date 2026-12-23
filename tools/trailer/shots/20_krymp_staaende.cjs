// 20_krymp_staaende: prøve på ny trailer i stående format (1080 x 1920, 30 bilder/s, 11 s). Tre innstillinger: lappen, speilet, og krympingen i ett tak ned til gulvet, der mauren sniker seg innpå og logoen kommer.
// Tekst og logo legges som et lag i siden (skarpe i full oppløsning), ikke i montasjen. Hvert bilde er et ekte spillbilde; ingen bilder regnes ut mellom dem.
const L = require('./_leggetid.cjs');
const S = L.S, CUT = [45, 102], N = 330;
const seg = (i, a, b) => L.sm(L.cl((i - a) / (b - a)));
const pose = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, L.mix(a[k], b[k], t)]));
const NOTE = [{ x: 3.4, y: 31.6, z: -7.5, tx: 6.2, ty: 30.2, tz: -21, fov: 36 }, { x: 5.0, y: 30.6, z: -10.6, tx: 6.5, ty: 29.7, tz: -21, fov: 36 }];
const MIRROR = [{ x: -9, y: 27, z: 6, tx: -2.5, ty: 23.4, tz: -20, fov: 50 }, { x: -8.4, y: 26.4, z: 3.4, tx: -2.7, ty: 23.2, tz: -20, fov: 48 }];
const FLOOR = { x: -3.2, y: 0.3, z: -11.5, tx: -0.4, ty: 1.9, tz: -12.6, fov: 75 };
const norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
// krympingen: kameraet følger brystet; retning og avstand (målt i figurhøyder) glir fra speilvinkelen til gulvet
const CH = 0.55, P0 = MIRROR[1], o0 = [P0.x - S.x, P0.y - CH * L.HS, P0.z - S.z], o1 = [FLOOR.x - S.x, FLOOR.y - CH, FLOOR.z - S.z], u0 = norm(o0), u1 = norm(o1), k0 = Math.hypot(...o0) / L.HS, k1 = Math.hypot(...o1);
function shrink(i) {
  const e = L.sm(L.cl((i - 116) / 74)), s = Math.pow(L.HS, 1 - e), c = L.sm(L.cl((i - 110) / 86)), u = norm(u0.map((q, j) => L.mix(q, u1[j], c))), d = s * Math.exp(L.mix(Math.log(k0), Math.log(k1), c)), w = L.sm(L.cl(c / 0.45)), r = Math.sqrt(s);
  const up = L.sm(L.cl((i - 252) / 40)); const hit = i > 188 ? Math.exp(-(i - 188) / 5) * Math.sin((i - 188) * 1.9) * 0.05 : 0, drift = Math.max(0, i - 196) * 0.004;
  return { s, cam: { x: S.x + u[0] * d - drift + up * 0.35, y: Math.max(0.24, CH * s + u[1] * d) + hit, z: S.z + u[2] * d + drift,
    tx: L.mix(P0.tx, S.x + (FLOOR.tx - S.x) * r, w), ty: L.mix(P0.ty, CH * s + (FLOOR.ty - CH) * r, w) + hit + up * 0.3, tz: L.mix(P0.tz, S.z + (FLOOR.tz - S.z) * r, w), fov: L.mix(P0.fov, FLOOR.fov, c) } };
}
const CARDS = [{ t: 'Bare én.', a: 54, b: 98 }, { t: 'Å nei.', a: 124, b: 166 }, { t: 'Du har blitt 3 cm høy.', a: 200, b: 244 }];
const overlay = (o) => { let e = document.getElementById('trl'); if (!e) { e = document.createElement('div'); e.id = 'trl'; e.style.setProperty('display', 'block', 'important'); document.body.appendChild(e); const st = document.createElement('style');
    st.textContent = `#trl{position:fixed;inset:0;z-index:9999;pointer-events:none;font-family:"Inter Display",Inter,sans-serif;background:radial-gradient(ellipse 75% 62% at 50% 50%,transparent 55%,#05081488 100%)}
#trl p{position:absolute;left:8%;right:8%;top:13%;margin:0;text-align:center;font-weight:800;font-size:9.4vw;line-height:1.08;letter-spacing:-.02em;color:#fff;text-shadow:0 .4vw 1.2vw #000b,0 0 6vw #0008;text-wrap:balance}
#trl p span{display:inline-block;margin:0 .13em}#trl b{position:absolute;inset:0;background:linear-gradient(#060a18e6 0%,#060a18b3 38%,transparent 62%)}#trl img{position:absolute;left:14%;width:72%;top:11%;filter:drop-shadow(0 1vw 3vw #000a)}#trl p.sub{top:38%;font-size:5vw;font-weight:700;letter-spacing:0}#trl i{position:absolute;inset:0;background:#05070f}`;
    document.head.appendChild(st); e.innerHTML = '<b></b><p class="c"></p><img src="brand/logo-mork.svg"><p class="sub">Snart til en telefon nær deg.</p><i></i>'; }
  const c = e.querySelector('.c'); if (c.dataset.t !== o.t) { c.dataset.t = o.t; c.innerHTML = ''; for (const w of o.t.split(' ')) { const s = document.createElement('span'); s.textContent = w; c.appendChild(s); } }
  [...c.children].forEach((s, j) => { const k = Math.max(0, Math.min(1, (o.age - j * 3) / 7)), q = 1 - Math.pow(1 - k, 3); s.style.opacity = q * o.out; s.style.transform = `translateY(${(1 - q) * 45}%)`; });
  const im = e.querySelector('img'), su = e.querySelector('.sub'); im.style.opacity = o.logo; e.querySelector('b').style.opacity = o.logo; im.style.transform = `scale(${0.92 + 0.08 * o.logo})`; su.style.opacity = o.sub; e.querySelector('i').style.opacity = o.black; };
// mauren: står langt bak til figuren er landet, og går så i rykk og napp mot ryggen
const A0 = { x: 7.4, z: -14.6 }, A1 = { x: 1.75, z: -12.0 }, AL = Math.hypot(A0.x - A1.x, A0.z - A1.z);
const ANT = (i) => { const k = 0.45 * seg(i, 176, 200) + 0.55 * seg(i, 207, 226); return { i, ant: { x: L.mix(A0.x, A1.x, k), z: L.mix(A0.z, A1.z, k), dx: (A0.x - A1.x) / AL, dz: (A0.z - A1.z) / AL } }; };
let ids = null;
module.exports = {
  id: '20_krymp_staaende', format: { w: 1080, h: 1920, fps: 30 }, ticksPerFrame: 2,
  shot: { bilder: N, url: '?level=bad&start=0&cine_opt=tlm.herodetail:1', innstillinger: { 'tlm.story': 'false', 'tlm.introsweep': 'false' } },
  async setup(ctx) { ids = await L.build(ctx); await ctx.cine.step(30, 1 / 60); },
  async frame(ctx, i) {
    const { cine, page } = ctx; let s = L.HS, cam;
    if (i < CUT[0]) cam = pose(NOTE[0], NOTE[1], seg(i, -20, CUT[0] + 14)); else if (i < CUT[1]) cam = pose(MIRROR[0], MIRROR[1], (i - CUT[0]) / (CUT[1] - CUT[0]));
    else ({ s, cam } = shrink(i));
    await cine.setHero({ x: S.x, y: 0, z: S.z, yaw: Math.PI * (1 + 0.42 * seg(i, 229, 240)) }); await cine.heroScale(s);
    await L.night(page, i < CUT[1] ? 0.8 : L.mix(0.8, 0.6, seg(i, 130, 190)));
    await cine.setCam(cam);
    if (i < 150) await L.reflect(ctx, ids, cam, i >= 86 && i < 92 ? 1 : 0, L.HERO, s); else await cine.prop.set(ids.refl, { sx: 0, sy: 0, sz: -0.001 });
    const card = CARDS.find((c) => i >= c.a && i < c.b);
    await page.evaluate(({ i, ant }) => { const t = window.__game.antMeshes[0].t; Object.assign(t, { a: [ant.x, 0, ant.z], b: [ant.x + 6 * ant.dx, 0, ant.z + 6 * ant.dz], len: 6, s: 0.02, dir: -1, wait: 0, alerted: false, x: ant.x, z: ant.z, fx: -ant.dx, fz: -ant.dz }); const h = window.__game.hero; h.mood.name = i > 96 ? 'worry' : ''; h.mood.t = 1; h.blink.t = (i >= 78 && i < 80) || i === 214 || i === 222 ? 0 : 9; h.look.t = 9; h.look.tx = i > 246 && i < 268 ? 1 : 0; h.look.ty = 0; }, ANT(i));
    await page.evaluate(`(${overlay})(${JSON.stringify({ t: card ? card.t : '', age: card ? i - card.a : 0, out: card ? L.cl((card.b - i) / 6) : 0, logo: seg(i, 268, 286), sub: seg(i, 284, 300), black: Math.max(1 - L.cl(i / 8), L.cl((i - (N - 10)) / 9)) })})`);
  },
};

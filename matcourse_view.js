// R444: «Slik bruker du materialene», visning (DOM): kortet i VELG BRETT, og kortet i byggeskjermen med film (ekte fysikk i 2D), råd og de åtte materialene. Reglene står i matcourse_logic.js.
import { MC, MC_IDS, mcSim, mcReels, mcSeen, mcMark, specOf } from './matcourse_logic.js';
import { GRID_MAT, parseRod } from './build_materials.js';
import { WHEEL } from './grid_wheel_logic.js';
import { drawWheel, drawLoad, drawWinch, drawRopePath } from './grid_wheel_view.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const mcMenuHtml = (T, p) => `<button class="mbtn sec" id="mMat">🧱 ${esc(T('mc.btn'))}<small>${esc(p.done ? T('mc.subDone') : T('mc.sub', { n: p.n, total: p.total }))}</small></button>`;
// R448: neste steg i rutenettet: ring og kort tekst der du skal trykke, og stiplet linje der du skal dra. sel: knuten er alt valgt (da står det hva du velger)
export function drawMcStep(g, st, sx, T, t = 0, o = {}) {
  if (!st) return; const a = sx(st.a[0], st.a[1]), b = st.b ? sx(st.b[0], st.b[1]) : null, r = 17 + 4 * Math.sin(t * 5), W = o.w || 390;
  g.save(); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; if (b) { g.setLineDash([9, 7]); g.lineDashOffset = -t * 30; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); }
  for (const q of b ? [a, b] : [a]) { g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke(); }
  const tx = `${st.n}/${st.of} ` + (st.kind ? T(o.sel ? 'mc.step.pick' : 'mc.step.tap', { name: T('kind.' + st.kind) }) : T(o.mat && o.mat !== st.mat ? 'mc.step.swap' : 'mc.step.drag', { name: String(T('grid.mat.' + st.mat)).toUpperCase() })); g.font = '800 15px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(tx).width + 20, x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, b ? (a.x + b.x) / 2 : a.x)), y = st.kind && st.a[1] < 3 ? a.y + 35 : Math.min(a.y, b ? b.y : a.y) - 42; g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 15, w, 30, 10) : g.rect(x - w / 2, y - 15, w, 30); g.fill(); g.fillStyle = '#141b2e'; g.fillText(tx, x, y + 1); g.restore();
}
export const mcCss = () => `
#bld .mcbox{display:none;position:absolute;inset:0;z-index:41;align-items:flex-end;justify-content:center;background:#0009;font-family:system-ui}
#bld.mc-open .mcbox{display:flex}
#bld .mccard{box-sizing:border-box;width:min(460px,100%);max-height:94%;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:8px;padding:12px 12px calc(max(10px,env(safe-area-inset-bottom)) + 4px);background:#17203a;border:2px solid #6ab8ff;border-radius:18px 18px 0 0;color:#fff}
#bld .mccard h4{margin:0;font:800 19px system-ui}
#bld .mcfilm{position:relative;border-radius:12px;overflow:hidden;background:#dcd3c2;aspect-ratio:2/1;flex:0 0 auto}
#bld .mcfilm canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y}
#bld .mccap{position:absolute;left:8px;top:8px;padding:4px 10px;border-radius:10px;font:800 14px system-ui;background:#0f5a3c;color:#fff}
#bld .mccap.no{background:#8e2a20}
#bld .mccard p{margin:0;font:600 15px/1.35 system-ui;color:#e6efff}
#bld .mccard p b{color:#ffd23f}
#bld .mcchips{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#bld .mccard button{pointer-events:auto;box-sizing:border-box;min-width:0;margin:0;font-family:system-ui;font-weight:800;touch-action:manipulation}
#bld .mcchips button{min-height:44px;padding:2px;border-radius:12px;border:2px solid #ffffff33;background:#22304f;color:#fff;font-size:13px}
#bld .mcchips button.on{border-color:#ffd23f;background:#31507a}
#bld .mcchips button.ok{color:#8dffc4}
#bld .mccard .mcgo{min-height:52px;border-radius:14px;border:2px solid #3df0b0;background:#1f7a52;color:#fff;font-size:17px}
@media (orientation:landscape) and (max-height:520px){#bld .mccard{width:min(720px,94%);max-height:98%;display:grid;grid-template-columns:1.1fr 1fr;grid-template-areas:"f h" "f t" "f w" "c g";gap:6px 12px;align-content:start}#bld .mcfilm{grid-area:f;align-self:start}#bld .mccard h4{grid-area:h}#bld .mct{grid-area:t}#bld .mcw{grid-area:w}#bld .mcchips{grid-area:c}#bld .mccard .mcgo{grid-area:g}#bld .mccard p{font-size:14px}}
`;

// hvor føttene står: på bakken eller på veien under figuren (kulen i fysikken hopper litt på kantene, det skal ikke synes). Er veien borte, faller Tiny med kulen.
export function filmFeet({ B, sim }, pose = sim.pose()) {
  const f = pose.figure, low = f.v - (f.r || 0.4), at = (id) => B.rg.nodes.find((n) => n.id === id); if (B.site.deck.some((d) => f.u >= d.u0 - 9 && f.u <= d.u1 + 9 && (d.u0 < 0 ? f.u <= d.u1 : f.u >= d.u0)) && low > -0.6) return 0;
  let y = null; for (const r of B.rg.rods) { if (r.deck || Math.abs(at(r.a).v) > 0.01 || Math.abs(at(r.b).v) > 0.01) continue; const p = pose.parts.find((x) => x.id === r.id); if (!p || p.broken) continue; const q = reach(p.pts); for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], d = b.u - a.u; if (Math.abs(d) > 0.02 && (f.u - a.u) * (f.u - b.u) <= 0) y = Math.max(y ?? -99, a.v + (b.v - a.v) * (f.u - a.u) / d + 0.17); } }
  return y !== null && low > y - 1 ? y : low;
}
// tegner ett bilde av filmen: bakken, delene og figuren. run: { B, sim } fra mcSim
const reach = (q) => { const n = q.length; if (n < 2) return q; const ext = (a, b) => ({ u: a.u + (a.u - b.u) * 0.5, v: a.v + (a.v - b.v) * 0.5 }); return [ext(q[0], q[1]), ...q, ext(q[n - 1], q[n - 2])]; };   // kulene ligger litt inn på staven: tegn helt ut til knuten
const VIEW = { u0: -8, u1: 8, v0: -2.6, v1: 5.4 };
export function drawFilm(g, W, H, run) {
  const k = Math.min(W / (VIEW.u1 - VIEW.u0), H / (VIEW.v1 - VIEW.v0)), px = (u, v) => ({ x: W / 2 + u * k, y: H - (v - VIEW.v0) * k }), { B, sim } = run, pose = sim.pose(), G = B.rg;
  g.clearRect(0, 0, W, H); g.fillStyle = '#dcd3c2'; g.fillRect(0, 0, W, H); g.fillStyle = '#9a6b3c';
  for (const d of B.site.deck) { const a = px(d.u0 < 0 ? -20 : d.u0, 0), b = px(d.u1 > 0 ? 20 : d.u1, 0); g.fillRect(a.x, a.y, b.x - a.x, H - a.y); }
  g.lineCap = 'round'; g.lineJoin = 'round'; const line = (q, col, w) => { if (q.length < 2) return; for (const [c, x] of [['#241a10', w + 2.4], [col, w]]) { g.beginPath(); q.forEach((p, i) => { const s = px(p.u, p.v); i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y); }); g.strokeStyle = c; g.lineWidth = x; g.stroke(); } };
  for (const p of pose.parts) { const r = parseRod(p.type); if (!r) continue; const M = GRID_MAT[r.mat], w = Math.max(2.5, k * (M.rope ? 0.16 : 0.34)); if (r.mat === 'spring') { const a = p.pts[0], b = p.pts[p.pts.length - 1], L = Math.hypot(b.u - a.u, b.v - a.v) || 1, nx = -(b.v - a.v) / L * 0.22, ny = (b.u - a.u) / L * 0.22; line(p.broken ? [] : Array.from({ length: 17 }, (_, i) => { const t = i / 16, s = i === 0 || i === 16 ? 0 : i % 2 ? 1 : -1; return { u: a.u + (b.u - a.u) * t + nx * s, v: a.v + (b.v - a.v) * t + ny * s }; }), M.color, 2.5); } else for (const s of p.broken && p.segs ? p.segs : [p.pts]) line(p.broken ? s : reach(s), M.color, w); }
  for (const l of pose.links) if (l.path && !l.broken) drawRopePath(g, l.path.map((q) => px(q.u, q.v)), { scale: k });
  for (const n of G.nodes) { const q = px(n.u, n.v); if (n.fixed) { g.beginPath(); g.arc(q.x, q.y, 4.5, 0, 7); g.fillStyle = '#27c28a'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0b1020'; g.stroke(); } if (n.kind === 'wheel') drawWheel(g, q, k * 1.3); if (n.kind === 'winch') drawWinch(g, q, k); if (n.kind === 'load') { const p = pose.parts.find((x) => x.id === 'lo_' + n.id); drawLoad(g, p ? px(p.u, p.v + WHEEL.size / 2) : q, k); } }
  const f = pose.figure, s = k * 0.95, to = filmFeet(run, pose), q = px(f.u, run.feet = run.feet === undefined ? to : run.feet + (to - run.feet) * 0.35); g.save(); g.translate(q.x, q.y - s * 0.7);   // Tiny med stor sekk
  g.fillStyle = '#7a4a22'; g.fillRect(-s * 0.95, -s * 1.05, s * 0.7, s * 1.15); g.fillStyle = '#ff7a2f'; g.fillRect(-s * 0.32, -s * 0.75, s * 0.64, s * 0.85); g.fillStyle = '#23407a'; g.fillRect(-s * 0.3, s * 0.1, s * 0.24, s * 0.6); g.fillRect(s * 0.06, s * 0.1, s * 0.24, s * 0.6); g.beginPath(); g.arc(0, -s * 1.05, s * 0.32, 0, 7); g.fillStyle = '#f2c79a'; g.fill(); g.beginPath(); g.arc(0, -s * 1.13, s * 0.34, Math.PI, 0); g.fillStyle = '#ffd23f'; g.fill(); g.restore();
}

// ctx: root, T, logEv, store, sites, getSite(), goTo(site), passed() -> Set, isSim(), stopSim()
export function createMatCourse(ctx) {
  const { root, T, logEv, store } = ctx; let box = null, open = false, reel = 0, run = null, endT = 0, raf = 0, last = 0, acc = 0;
  const site = () => ctx.getSite(), sp = () => specOf(site()?.id), name = (id) => T('lab.name.' + specOf(id).key);
  function mk() {
    if (box) return; const s = document.createElement('style'); s.textContent = mcCss(); document.head.appendChild(s); box = document.createElement('div'); box.className = 'mcbox'; root.appendChild(box);
    for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'wheel']) box.addEventListener(ev, (e) => e.stopPropagation());
    box.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === box) { toggle(false); return; } const b = e.target.closest?.('[data-mc]'); if (!b) return; if (b.dataset.mc === 'go') toggle(false); else if (b.dataset.mc === 'site') { const n = ctx.sites.find((q) => q.id === b.dataset.id); if (n && n !== site()) { ctx.goTo(n); } show(); } });
  }
  function start(i) { const l = mcReels(site().id); reel = i % l.length; run = mcSim(site(), l[reel]); endT = 0; acc = 0; const c = box.querySelector('.mccap'), good = l[reel] === 'good'; if (c) { c.textContent = T((good ? 'mc.with' : 'mc.without') + (sp().need === 'wood' ? '.' + sp().key : ''), { name: name(site().id) }); c.classList.toggle('no', !good); } }
  function render() {
    const s = sp(), done = ctx.passed(); if (!s) return;
    box.innerHTML = `<div class="mccard" role="dialog" aria-label="${esc(name(s.id))}"><h4>${esc(name(s.id))}</h4><div class="mcfilm"><canvas></canvas><span class="mccap"></span></div><p class="mct"><b>${esc(T('mc.good'))}</b> ${esc(T('mc.good.' + s.key))}</p><p class="mcw"><b>${esc(T('mc.warn'))}</b> ${esc(T('mc.warn.' + s.key))}</p>`
      + `<div class="mcchips">${MC_IDS.map((id) => `<button type="button" data-mc="site" data-id="${id}" class="${id === s.id ? 'on' : ''}${done.has(id) ? ' ok' : ''}" aria-pressed="${id === s.id}">${done.has(id) ? '✓ ' : ''}${esc(name(id))}</button>`).join('')}</div><button type="button" class="mcgo" data-mc="go">${esc(T('mc.go'))}</button></div>`;
  }
  function tick(t) {
    if (!open) { raf = 0; return; } raf = requestAnimationFrame(tick); if (!run) return; const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (run.sim.state.state === 'run') { acc += dt * MC.speed * 60; let n = Math.min(4, Math.floor(acc)); acc -= Math.floor(acc); while (n-- > 0 && run.sim.state.state === 'run') { run.sim.step(); run.sim.drain(); } }
    else { if (endT < 0.7) { run.sim.step(); run.sim.drain(); } endT += dt; if (endT > MC.hold) { start(reel + 1); return; } }
    const cv = box.querySelector('canvas'); if (!cv) return; const r = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); } const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); drawFilm(g, w, h, run);
  }
  function show() { render(); start(0); mcMark(store, site().id); }
  function toggle(v = !open) {
    if (v && (!site() || !sp())) return; if (v === open) return; if (v && ctx.isSim()) ctx.stopSim(); mk(); open = v; root.classList.toggle('mc-open', open);
    if (open) { show(); last = 0; if (!raf) raf = requestAnimationFrame(tick); logEv('materialkurs', `kort åpnet: ${site().id}`); } else { run = null; box.innerHTML = ''; }
  }
  // kalles når et sted åpnes: kortet kommer av seg selv første gang
  const enter = () => { if (site() && sp() && !mcSeen(store).has(site().id)) { if (open) show(); else toggle(true); } };
  return { toggle, enter, get open() { return open; }, get film() { return run ? { reel: mcReels(site().id)[reel], state: run.sim.state.state, t: run.sim.t } : null; } };
}

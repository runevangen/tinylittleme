// R364: tegningen av Dukkehuset (SVG) og trykkene. Logikken ligger i dukkehus_logic.js. `showHouse(el, …)` fyller et fast lag over spillet; ett trykk på den gule knappen går videre med en gang (animasjonen kan alltid hoppes over).
import { roomAction, HUS } from './dukkehus_logic.js';
import { heroSVG } from './story.js';
import { DAY } from './dag_logic.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const WALL = ['#bfe3ef', '#ffe3b0', '#f9d2c4'];
// én ting per rom (samme rekkefølge som nivåene), tegnet rundt (0, 0)
const ICON = [
  '<path d="M-22 -4h44v8q0 14-14 14h-16q-14 0-14-14z" fill="#f4f8fb"/><path d="M14-4v-16q0-6-7-6t-7 5" stroke="#b9c7d3" stroke-width="4" fill="none"/>',
  '<rect x="-20" width="18" height="18" rx="2" fill="#e5484d"/><rect x="1" width="18" height="18" rx="2" fill="#3b82f6"/><rect x="-10" y="-19" width="18" height="18" rx="2" fill="#fbbf24"/>',
  '<path d="M-18-4h30v12q0 10-10 10h-10q-10 0-10-10z" fill="#e5484d"/><path d="M12 0q12 0 8 8-2 4-9 4" stroke="#e5484d" stroke-width="4" fill="none"/><path d="M-9-10q-4-6 0-11M1-10q-4-6 0-11" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none"/>',
  '<ellipse cx="2" cy="10" rx="18" ry="10" fill="#ffd23f"/><circle cx="-9" cy="-6" r="10" fill="#ffd23f"/><path d="M-18-6l-9 3 9 3z" fill="#f97316"/><circle cx="-12" cy="-8" r="2" fill="#222"/>',
  '<circle r="17" fill="#c98b4e"/><circle cx="-13" cy="-14" r="7" fill="#c98b4e"/><circle cx="13" cy="-14" r="7" fill="#c98b4e"/><ellipse cy="6" rx="8" ry="6" fill="#f0d3ab"/><circle cx="-6" cy="-3" r="2.2" fill="#222"/><circle cx="6" cy="-3" r="2.2" fill="#222"/><circle cy="3" r="2.6" fill="#222"/>',
  '<path d="M-14-18h28l-3 36h-22z" fill="#86c9e8"/><path d="M-12-2h24l-2 20h-20z" fill="#ff9f43"/>',
  '<rect x="-22" y="-2" width="44" height="20" rx="2" fill="#22c55e"/><rect x="-17" y="-8" width="9" height="6" fill="#22c55e"/><rect x="-4" y="-8" width="9" height="6" fill="#22c55e"/><rect x="9" y="-8" width="9" height="6" fill="#22c55e"/>',
  '<rect x="-24" y="-8" width="48" height="18" rx="6" fill="#8b5cf6"/><rect x="-28" width="12" height="18" rx="5" fill="#7c3aed"/><rect x="16" width="12" height="18" rx="5" fill="#7c3aed"/><rect x="-16" y="4" width="32" height="12" fill="#a78bfa"/>',
  '<rect x="-4" y="-8" width="8" height="28" rx="3" fill="#b45309"/><rect x="-18" y="-20" width="34" height="14" rx="3" fill="#94a3b8"/>',
];
const text = (x, y, s, c, t, w = 700, a = 'middle') => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}" font-weight="${w}">${esc(t)}</text>`;
// R412: flasken på loftet. Den fylles med én dråpe per rom: nivået stiger fra `was` til `n` av `total` (hele dråper, med strek for hver)
const FBODY = 'M-6-17h12v6q12 5 12 17 0 14-18 14t-18-14q0-12 12-17z', FLOW = 19.6, FTOP = -9.5;
const flask = (n, total, was = n) => { const y = (k) => (FLOW - (FLOW - FTOP) * (total ? k / total : 0)).toFixed(1), marks = Array.from({ length: Math.max(0, total - 1) }, (_, i) => `<path d="M10 ${y(i + 1)}h${i + 1 > total * 0.75 ? 3 : 7}" stroke="#0f5132" stroke-opacity=".55" stroke-width="1.4"/>`).join('');
  return `<clipPath id="dhfl"><path d="${FBODY}"/></clipPath><rect x="-6" y="-26" width="12" height="9" rx="2" fill="#a16207"/><path d="${FBODY}" fill="#d1fae5"/><g clip-path="url(#dhfl)"><g class="juice" style="transform:translateY(${y(was)}px)" data-to="translateY(${y(n)}px)"><rect x="-20" y="0" width="40" height="40" fill="#22c55e"/><path d="M-20 0q5-3 10 0t10 0 10 0 10 0v3h-40z" fill="#4ade80"/></g>${marks}</g><path d="${FBODY}" fill="none" stroke="#e9fff4" stroke-width="1.6"/>`; };
// vindu med himmelen den tida på døgnet
const win = (x, y, d) => (d ? `<rect x="${x}" y="${y}" width="27" height="25" rx="2" fill="${d.sky}" stroke="#fff" stroke-width="2.5"/>${d.moon ? `<circle cx="${x + 15}" cy="${y + 11}" r="6" fill="#fff3c4"/><circle cx="${x + 18}" cy="${y + 9}" r="5" fill="${d.sky}"/>` : `<circle cx="${x + 13}" cy="${y + (d.mood === 'day' ? 9 : d.mood === 'afternoon' ? 12 : d.mood === 'late' ? 16 : 21)}" r="5" fill="${d.mood === 'dawn' ? '#ffe08a' : '#fff1a8'}"/>`}<path d="M${x + 13.5} ${y}v25M${x} ${y + 12.5}h27" stroke="#fff" stroke-width="1.2" opacity=".75"/>` : '');
const LOCK = '<g fill="none" stroke="#7f8aa6" stroke-width="3.5"><path d="M-6-2v-6q0-7 6-7t6 7v6"/></g><rect x="-10" y="-3" width="20" height="16" rx="3" fill="#7f8aa6"/>';

export const HOUSE_CSS = `#dukkehus{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:calc(12px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(14px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));background:linear-gradient(#0f1a35,#2c3f66);color:#fff;text-align:center;touch-action:manipulation;font-family:Inter,system-ui,sans-serif}
#dukkehus{outline:none}#dukkehus.hide{display:none}#dukkehus .dhinfo{display:contents}
#dukkehus h2{margin:0;font-size:25px;line-height:1.15}#dukkehus p{margin:0;font-size:15px;line-height:1.35;color:#dbe4f0}
#dukkehus svg.hus{flex:1 1 0;min-height:0;width:100%;max-width:460px}
#dukkehus svg text{font-family:inherit}
#dukkehus button{font-family:inherit;font-weight:800;font-size:19px;line-height:1.2;min-height:56px;width:100%;max-width:340px;border:0;border-radius:17px;background:#ffb703;color:#1d2433;cursor:pointer}
#dukkehus button.sec{min-height:48px;font-size:16px;background:none;color:#fff;border:2px solid #7f90b3}
#dukkehus .room{cursor:default}#dukkehus .room[data-act]{cursor:pointer}#dukkehus .room:focus-visible .hit{stroke:#fff;stroke-width:4}#dukkehus .room{outline:none}
#dukkehus .dark{pointer-events:none}#dukkehus .fresh .dark{transition:opacity ${HUS.lightMs}ms ease-out}#dukkehus .fresh .st{transition:opacity .4s ${HUS.lightMs}ms}
#dukkehus.pre .fresh .st{opacity:0}#dukkehus:not(.pre) .fresh .dark{opacity:0}
#dukkehus .tiny{transition:transform ${HUS.walkMs}ms cubic-bezier(.45,.05,.4,1) ${HUS.lightMs + 200}ms}
#dukkehus .juice{transition:transform 900ms ease-out ${HUS.lightMs + 250}ms}#dukkehus .fall{opacity:0}#dukkehus:not(.pre) .fall.drp{animation:dhf .55s ease-in ${HUS.lightMs - 150}ms both}@keyframes dhf{0%{opacity:0;transform:translateY(-34px)}25%{opacity:1}90%{opacity:1}100%{opacity:0;transform:translateY(30px)}}
#dukkehus .glow{animation:dhp 1.4s ease-in-out infinite alternate}@keyframes dhp{from{stroke-opacity:1}to{stroke-opacity:.35}}
@media (orientation:landscape) and (max-height:520px){#dukkehus{flex-direction:row;gap:22px}#dukkehus svg.hus{flex:0 1 auto;height:100%;width:auto;max-width:52vw}#dukkehus .dhinfo{display:flex;flex-direction:column;gap:10px;align-items:center;flex:0 1 330px}#dukkehus .dhinfo h2{order:-3}#dukkehus .dhinfo .dhsub{order:-2}}
@media (prefers-reduced-motion:reduce){#dukkehus .tiny,#dukkehus .fresh .dark,#dukkehus .fresh .st,#dukkehus .juice{transition:none}#dukkehus:not(.pre) .fall.drp{animation:none}#dukkehus .glow{animation:none}}`;

// names: { id: romnavn }, T: tekstfunksjon
export function houseSVG(m, { T, names = {}, drop = true }) {
  const tinyAt = (r) => `translate(${(r.x + 76).toFixed(1)}px,${r.y + 128}px)`;
  let s = '<path d="M22 132L195 12 368 132z" fill="#9a3b34"/><path d="M22 132L195 12 368 132" stroke="#c85a50" stroke-width="7" fill="none"/>';
  s += `<circle cx="195" cy="88" r="38" fill="${m.all ? '#fff7cc' : '#0f172a'}" stroke="${m.all ? '#ffb703' : '#c85a50'}" stroke-width="4"/><g transform="translate(195 90) scale(1.3)">${flask(m.lit, m.total, m.drop && drop ? m.lit - 1 : m.lit)}${m.drop && drop ? '<path class="fall drp" d="M0-30q6 8 0 13q-6-5 0-13z" fill="#4ade80" stroke="#fff" stroke-width="1"/>' : ''}</g>`;
  s += `<rect x="34" y="132" width="322" height="444" fill="#5b3b2a"/>`;
  if (m.extras) { const y = m.rooms.find((r) => r.extra).y - 7; s += `<path d="M16 ${y}h18v150h-18zM356 ${y}h18v150h-18z" fill="#3f2d20"/><path d="M16 ${y}h18v7h-18zM356 ${y}h18v7h-18z" fill="#4d9a4a"/><rect x="34" y="${y}" width="322" height="6" fill="#8a7a6a"/>`; }   // R413: kjelleren med ekstrarommene
  for (const r of m.rooms) {
    const act = roomAction(r), k = r.i % ICON.length, name = names[r.id] || '', lab = T((r.extra ? 'dh.ax.' : 'dh.a.') + (r.on ? 'on' : r.next ? 'next' : r.open ? 'open' : 'off'), { n: r.extra ? r.k : r.n, name, stars: r.stars }), num = r.extra ? '+' + r.k : r.n, day = DAY[r.id];
    s += `<g class="room${r.fresh ? ' fresh' : ''}" data-id="${esc(r.id)}"${act ? ` data-act="${act}" role="button" tabindex="0"` : ' role="img"'} aria-label="${esc(lab)}">`;
    const lit = `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${WALL[k % 3]}"/><rect x="${r.x}" y="${r.y + 118}" width="${r.w}" height="20" fill="#c08a55"/><circle cx="${r.x + 50}" cy="${r.y + 22}" r="26" fill="#fff" opacity=".45"/><circle cx="${r.x + 50}" cy="${r.y + 12}" r="6" fill="#fff7cc"/><g transform="translate(${r.x + 34} ${r.y + 97}) scale(1.05)">${ICON[k]}</g>${text(r.x + 13, r.y + 21, 15, '#1d2433', num)}${win(r.x + 64, r.y + 9, day)}<g class="st">${[0, 1, 2].map((i) => text(r.x + 33 + i * 17, r.y + 50, 18, i < r.stars ? '#b45309' : '#8a93a8', i < r.stars ? '★' : '☆')).join('')}</g>`;
    const dim = (cls, nx) => `<g class="${cls}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${nx ? '#46506b' : '#1c2233'}"/><rect x="${r.x}" y="${r.y + 118}" width="${r.w}" height="20" fill="${nx ? '#5c5348' : '#262a38'}"/><g transform="translate(${r.x + 34} ${r.y + 97}) scale(1.05)" ${nx ? 'opacity=".8"' : 'style="filter:brightness(0) invert(.3)"'}>${ICON[k]}</g>${text(r.x + 13, r.y + 21, 15, '#c4cddd', num)}</g>`;
    s += r.on ? lit + (r.fresh ? dim('dark', false) : '') : dim('off', r.next || r.open);
    if (r.extra && !r.on && !r.open) s += `<g transform="translate(${r.x + 72} ${r.y + 34})">${LOCK}</g>`;
    s += `<rect class="hit${r.next ? ' glow' : ''}" x="${r.x + 1.5}" y="${r.y + 1.5}" width="${r.w - 3}" height="${r.h - 3}" fill="transparent" stroke="${r.next ? '#ffb703' : 'none'}" stroke-width="4"/>`;
    if (r.next && !r.on) s += text(r.x + 49, r.y + 50, 14, '#ffd166', T('dh.nextTag'), 800);
    s += '</g>';
  }
  if (m.from) s += `<g class="tiny" style="transform:${tinyAt(m.from)}" data-to="${m.to ? tinyAt(m.to) : ''}" pointer-events="none">${heroSVG('cheer').replace('<svg ', '<svg x="-22" y="-50" width="43.3" height="52" ')}</g>`;
  return `<svg class="hus" viewBox="16 6 358 576" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
}

// o: { T, names, model, done (nivånummer eller null), onGo(id, 'next'|'replay'), onClose, closeLabel, onEnding }
export function showHouse(el, o) {
  const { T, model: m, names = {} } = o;
  if (!document.getElementById('dhcss')) { const s = document.createElement('style'); s.id = 'dhcss'; s.textContent = HOUSE_CSS; document.head.appendChild(s); }
  const title = m.all && !o.doneExtra && !(o.done && !o.onEnding) ? T('dh.all') : o.doneExtra ? T('dh.doneExtra') : o.done ? T('dh.done', { n: o.done }) : T('dh.title'), sub = T(m.all ? 'dh.sub.all' : 'dh.sub', { n: m.lit, total: m.total });
  const next = m.next ? `${m.next.extra ? '' : `<p class="dhnext">${esc(T('dh.next', { name: names[m.next.id] || '' }))}</p>`}<button class="go">${esc(m.next.extra ? T('dh.goExtra', { name: (names[m.next.id] || '').toUpperCase() }) : T('dh.go', { n: m.next.n }))}</button>` : o.onEnding ? `<button class="go">${esc(T('dh.ending'))}</button>` : '';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="dhinfo"><h2>${esc(title)}</h2><p class="dhsub">${esc(sub)}</p></div>${houseSVG(m, { ...o, drop: !!o.newDrop })}<div class="dhinfo">${next}${o.bridge ? `<button class="sec bridge">${esc(T('dh.bridge', { name: o.bridge.toUpperCase() }))}</button>` : ''}${o.onToys ? `<button class="sec toys">${esc(o.toysLabel)}</button>` : ''}${o.onClose ? `<button class="sec close">${esc(o.closeLabel)}</button>` : ''}</div>`;
  // liggende: all tekst i én spalte ved siden av huset
  const [a, b] = el.querySelectorAll('.dhinfo'); if (globalThis.matchMedia?.('(orientation:landscape) and (max-height:520px)').matches) { a.append(...b.children); b.remove(); el.append(a); }
  let used = false; const once = (f) => () => { if (used) return; used = true; hideHouse(el); f(); };
  const go = el.querySelector('.go'); if (go) go.onclick = m.next ? once(() => o.onGo(m.next.id, 'next')) : once(() => o.onEnding());
  const br = el.querySelector('.bridge'); if (br) br.onclick = once(() => o.onBridge());
  const toys = el.querySelector('.toys'); if (toys) toys.onclick = once(() => o.onToys());
  const sec = el.querySelector('.close'); if (sec) sec.onclick = once(() => o.onClose());
  for (const g of el.querySelectorAll('.room[data-act]')) { const f = once(() => o.onGo(g.dataset.id, g.dataset.act)); g.onclick = f; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; }
  el.classList.toggle('pre', !!o.done); el.classList.remove('hide'); el.tabIndex = -1; el.focus?.({ preventScroll: true });   // skjermleser og tastatur starter i dialogen, uten fokusring på knappen
  if (o.done) requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove('pre'); const t = el.querySelector('.tiny'); if (t?.dataset.to) t.style.transform = t.dataset.to; const j = el.querySelector('.juice'); if (j) j.style.transform = j.dataset.to; }));
  return el;
}
export function hideHouse(el) { el.classList.add('hide'); el.innerHTML = ''; }

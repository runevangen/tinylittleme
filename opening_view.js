// R401 (fra Rune): åpningen av spillet som tegneserie: «IKKE ta denne», «Bare én …», «KRYMP!» og «Å nei.». Alle bildene på én skjerm; ett trykk hvor som helst går videre.
// Rene SVG-strenger (test_opening.mjs); tekstene ligger i i18n.js (op.*). Gule drops, ikke piller: barn kan også spille.
import { heroSVG } from './story.js';

export const OPENING = { level: 1, w: 340, h: 184 };
const CSS = `#story.sop{padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:#f4ead6}
#story .opw{height:100%;width:100%;max-width:460px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px}
#story .opr{flex:0 1 auto;min-height:0;width:100%;display:flex;flex-direction:column;gap:8px}
#story .opr div{flex:0 1 auto;min-height:0;aspect-ratio:340/184;border:4px solid #1d2433;border-radius:3px;overflow:hidden;background:#fff}
#story .opr section{flex:0 1 auto;min-height:0;aspect-ratio:340/184;display:flex;gap:8px}#story .opr section div{flex:1 1 0;min-width:0;aspect-ratio:auto}
#story .opr.o4{max-width:calc((100dvh - 200px)*.7)}#story .o4>div,#story .o4>section{aspect-ratio:340/156}
#story .opr svg.op{display:block;width:100%;height:100%}
#story .opr>:first-child{transform:rotate(-.5deg)}#story .opr>:last-child{transform:rotate(.5deg)}
#story .opw p{text-wrap:balance;color:#1d2433;font:700 16px/1.3 system-ui}#story .opw small{color:#5d5138;font-size:13px}#story .opw button{padding:12px 30px}
@media (orientation:landscape){#story .opr.o4{max-width:none}#story .opw{max-width:none}#story .opr{flex-direction:row;justify-content:center}#story .opr>div,#story .opr>section{flex:1 1 0;max-width:calc((100dvh - 150px)*1.8)}#story .opr section div{max-width:none}}
@media (prefers-reduced-motion:no-preference){#story .opr div{animation:opin .32s ease-out both;animation-delay:calc(var(--i,0)*.45s)}@keyframes opin{from{opacity:0;translate:0 10px}}}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FACE = { lur: '<path d="M33 42 Q42 46 48 39" stroke="#222" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M28 26 L37 26 M43 22 Q48 17 53 22" fill="none" stroke="#7a4a22" stroke-width="2.5" stroke-linecap="round"/>', redd: '<ellipse cx="40" cy="43" rx="5" ry="4" fill="#222"/><path d="M28 27 L36 24 M44 24 L52 27" stroke="#7a4a22" stroke-width="2.5" stroke-linecap="round"/>' };
// spillets egen figur (heroSVG) i en gitt høyde, med nytt ansiktsuttrykk; (x, y) er mellom føttene
export function figure(x, y, h, pose, face) {
  const mouth = /<path d="M32 41 Q40 49 48 41"[^>]*\/>/;
  return heroSVG(pose).replace(/<svg [^>]*>/, `<svg x="${x - h * 5 / 12}" y="${y - h * 0.94}" width="${h * 5 / 6}" height="${h}" viewBox="0 0 80 96">`).replace(mouth, FACE[face] || '$&');
}
const tiles = (w, h, a, b) => `<rect width="${w}" height="${h}" fill="${a}"/><path d="${Array.from({ length: Math.ceil(w / 44) }, (_, i) => `M${i * 44 + 22} 0V${h}`).join('')}${Array.from({ length: Math.ceil(h / 44) }, (_, i) => `M0 ${i * 44 + 20}H${w}`).join('')}" stroke="${b}" stroke-width="2" fill="none"/>`;
const DROPS = [[-14, -9], [2, -8], [16, -10], [-8, -21], [9, -22], [-16, -33], [2, -35], [16, -33]];
const drop = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb31a" stroke="#c97c00" stroke-width="${Math.max(1.5, r / 9)}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.2}" fill="#fff" opacity=".7"/>`;
const jar = (x, y, s, T) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-60" width="52" height="60" rx="9" fill="#fff6d8" stroke="#8a6a2a" stroke-width="2.5"/><rect x="-22" y="-72" width="44" height="14" rx="4" fill="#c8452f" stroke="#7d2516" stroke-width="2"/>${DROPS.map(([a, b]) => drop(a, b, 7)).join('')}<g transform="rotate(-7) translate(-33 -60)"><rect width="66" height="30" fill="#fff" stroke="#999"/><rect x="23" y="-5" width="20" height="9" fill="#e8d48c" opacity=".9"/><text x="33" y="14" font-size="11" font-weight="900" text-anchor="middle" fill="#c22">${esc(T('op.not'))}</text><text x="33" y="25" font-size="9" font-weight="800" text-anchor="middle" fill="#333">${esc(T('op.take'))}</text></g></g>`;
const bottle = (x, y, w, h, c) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="6" fill="${c}" stroke="#0004" stroke-width="2"/><rect x="${x + w / 4}" y="${y - h - 10}" width="${w / 2}" height="11" rx="2" fill="#fff" stroke="#0004" stroke-width="2"/><rect x="${x + 4}" y="${y - h * 0.65}" width="${w - 8}" height="${h * 0.3}" fill="#fff9"/>`;
const HAND = `<path d="M390 142L262 92" stroke="#d9692a" stroke-width="42" stroke-linecap="round"/><path d="M284 100L246 88" stroke="#f2c29b" stroke-width="30" stroke-linecap="round"/><path d="M246 80L216 74M246 88L212 88M246 96L216 100" stroke="#f2c29b" stroke-width="10" stroke-linecap="round"/>`;
// snakkeboble med spiss mot (tx, ty)
function bubble(x, y, text, tx, ty) {
  const w = text.length * 13 + 30, a = 9;
  return `<g stroke="#1d2433" stroke-width="3" stroke-linejoin="round" fill="#fff"><path d="M${x - a} ${y + 14}L${tx} ${ty}L${x + a} ${y + 14}Z"/><rect x="${x - w / 2}" y="${y - 21}" width="${w}" height="40" rx="19"/></g><path d="M${x - a + 2} ${y + 12}h${a * 2 - 4}v7h${-(a * 2 - 4)}Z" fill="#fff"/><text x="${x}" y="${y + 6.5}" text-anchor="middle" font-size="22" font-weight="900" fill="#1d2433">${esc(text)}</text>`;
}
// ordet «KRYMP!» med hvit kant, og pilen mellom figurene
const word = (x, y, size, t) => `<text transform="translate(${x} ${y}) rotate(-8)" font-size="${size}" font-weight="900" text-anchor="middle" fill="#e5484d" stroke="#fff" stroke-width="${size / 5}" paint-order="stroke">${esc(t)}</text>`;
const arrow = (x, y) => `<path d="M${x} ${y}h16m-7-6l7 6-7 6" stroke="#1d2433" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const rays = (x, y, bg, c) => `<rect width="340" height="184" fill="${bg}"/>${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, q = (b) => `${(x + Math.cos(b) * 400).toFixed(0)} ${(y + Math.sin(b) * 400).toFixed(0)}`; return `<path d="M${x} ${y}L${q(a)}L${q(a + 0.19)}Z" fill="${c}"/>`; }).join('')}`;
// Bildene er 340 × 156 (lavere enn slutten), så tre rader får plass i høyden på en mobil uten at noe kuttes.
// R418 (fra Rune: vanskelig å forstå at du er krympet): fire bilder i tre rader. Krympingen har sitt eget bilde, og glasset fra bilde én er kjempestort i det siste
export function openingPanels(T) {
  const { w, h } = OPENING, H = 166, S = (label, s, vw = w) => `<div><svg class="op" viewBox="0 28 ${vw} ${h - 28}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}" font-family="system-ui,sans-serif">${s}</svg></div>`;
  const tiny = (x, size) => figure(x, 172, size, 'cheer', 'redd');
  return [
    '<section>' + S(T('op.a1'), tiles(H, h, '#cfe3e0', '#b9d3d0') + `<rect x="-4" y="150" width="${H + 8}" height="40" fill="#f7f3ea" stroke="#8b7d63" stroke-width="4"/><circle cx="58" cy="98" r="66" fill="#ffd23f" opacity=".28"/>` + jar(58, 151, 1.42, T) + `<g transform="translate(-122 14)">${HAND}</g>`, H)
      + S(T('op.a2'), tiles(H, h, '#d9e6f2', '#c3d5e6') + figure(62, 260, 192, 'hi', 'lur') + '<circle cx="125" cy="166" r="19" fill="#ffd23f" opacity=".45"/>' + drop(125, 166, 10) + bubble(80, 56, T('op.one'), 70, 86), H) + '</section>',
    S(T('op.a3'), rays(60, 100, '#fff1c9', '#ffe08a') + '<path d="M0 172H340" stroke="#c9a24a" stroke-width="4"/>' + tiny(56, 142) + arrow(108, 134) + tiny(166, 92) + arrow(204, 146) + tiny(248, 54) + arrow(274, 156) + tiny(316, 28) + word(186, 70, 34, T('op.shrink')) + word(262, 104, 21, T('op.shrink').toLowerCase().replace('!', '')) + word(312, 134, 13, T('op.shrink').toLowerCase().replace('!', ''))),
    S(T('op.a4'), tiles(w, 140, '#b8cfd0', '#a3bdbe') + '<rect y="140" width="340" height="44" fill="#d8c3a0"/><path d="M0 140H340" stroke="#a98f66" stroke-width="5"/>' + jar(256, 174, 1.9, T) + drop(166, 158, 15) + loot('brush', 122, 175, 0.86, 5) + figure(72, 173, 45, 'cheer', 'redd') + bubble(78, 66, T('op.ohno'), 73, 120)),
  ];
}
// R414 (fra Rune): slutten: hvem «noen» var, flasken er full, og Tiny blir stor igjen
const DGREEN = '#4f9d69';
export const draugFace = (x, y, r, up = 1) => `<g transform="translate(${x} ${y}) scale(${r / 40})"><path d="M-40 40V0Q-40-44 0-44T40 0V40Z" fill="${DGREEN}"/><path d="M-6-42Q-14-60-26-62M4-43Q6-62 0-70M12-41Q22-54 32-54" stroke="#2f6b46" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-16" cy="-10" r="15" fill="#fffbe6"/><circle cx="16" cy="-10" r="15" fill="#fffbe6"/><circle cx="${-16 + 5 * up}" cy="-10" r="7" fill="#1c2630"/><circle cx="${16 + 5 * up}" cy="-10" r="7" fill="#1c2630"/><path d="M-12 14Q0 24 12 14" stroke="#1c2630" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
const wc = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-34" y="-128" width="68" height="60" rx="6" fill="#f4f8fb" stroke="#1d2433" stroke-width="3"/>${inner}<path d="M-52-62H52Q50-16 24-8V0H-24V-8Q-50-16-52-62Z" fill="#fff" stroke="#1d2433" stroke-width="3"/><rect x="-57" y="-70" width="114" height="13" rx="6" fill="#e6edf5" stroke="#1d2433" stroke-width="3"/></g>`;
const LOOT = { sock: '<path d="M-7-26H7V-8Q22-6 22 2H-7Z" fill="#e5484d"/><rect x="-8" y="-31" width="16" height="7" fill="#fff"/>', brush: '<rect x="-4" y="-52" width="8" height="54" rx="3" fill="#3b82f6"/><rect x="4" y="-50" width="8" height="15" fill="#fff" stroke="#9aa6b8"/>', spoon: '<rect x="-2.5" y="-34" width="5" height="36" rx="2" fill="#aeb9c7"/><ellipse cy="-42" rx="9" ry="12" fill="#cfd8e3" stroke="#8a96a6"/>',
  duck: '<ellipse cy="-9" rx="19" ry="11" fill="#ffd23f"/><circle cx="12" cy="-24" r="10" fill="#ffd23f"/><path d="M20-26l11 3-11 4z" fill="#f97316"/><circle cx="14" cy="-26" r="2" fill="#222"/>', bear: '<circle cx="-10" cy="-40" r="6" fill="#a9713c"/><circle cx="10" cy="-40" r="6" fill="#a9713c"/><ellipse cy="-11" rx="15" ry="13" fill="#a9713c"/><circle cy="-31" r="13" fill="#a9713c"/><ellipse cy="-27" rx="6" ry="4.5" fill="#f0d3ab"/><circle cx="-5" cy="-33" r="1.8" fill="#222"/><circle cx="5" cy="-33" r="1.8" fill="#222"/><circle cy="-29" r="2" fill="#222"/>' };
const loot = (k, x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${LOOT[k]}</g>`;
export function endingPanels(T) {
  const { w, h } = OPENING, S = (label, s) => `<div><svg class="op" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}" font-family="system-ui,sans-serif">${s}</svg></div>`;
  const floor = (y) => `<rect y="${y}" width="${w}" height="${h - y}" fill="#d8c3a0"/><path d="M0 ${y}H${w}" stroke="#a98f66" stroke-width="5"/>`;
  return [
    S(T('end.a1'), tiles(w, 140, '#cfe3e0', '#b9d3d0') + floor(140) + wc(236, 176, 1.12, draugFace(0, -78, 32, -1)) + loot('brush', 134, 172, 1, -28) + loot('sock', 150, 176, 0.95) + loot('spoon', 176, 174, 0.8, 24) + loot('duck', 306, 176, 0.95) + loot('bear', 122, 178, 0.8) + jar(326, 150, 0.5, T) + figure(46, 176, 62, 'hi', 'redd') + bubble(104, 54, T('end.you'), 54, 112)),
    S(T('end.a2'), `<rect width="${w}" height="${h}" fill="#ffe3b0"/>${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<path d="M170 120L${(170 + Math.cos(a) * 330).toFixed(0)} ${(120 + Math.sin(a) * 330).toFixed(0)}L${(170 + Math.cos(a + 0.2) * 330).toFixed(0)} ${(120 + Math.sin(a + 0.2) * 330).toFixed(0)}Z" fill="#ffd07a"/>`; }).join('')}` + figure(66, 176, 46, 'cheer') + figure(126, 178, 92, 'cheer') + figure(214, 196, 178, 'cheer') + '<g transform="translate(306 146) rotate(18) scale(1.15)"><rect x="-6" y="-26" width="12" height="9" rx="2" fill="#a16207"/><path d="M-6-17h12v6q12 5 12 17 0 14-18 14t-18-14q0-12 12-17z" fill="#d1fae5" stroke="#1d2433" stroke-width="2"/><path d="M-17 11q17-5 34 0-2 9-17 9t-17-9z" fill="#22c55e"/></g>' + bubble(82, 54, T('end.tickle'), 176, 84)),
    S(T('end.a3'), tiles(w, 132, '#ffe9cf', '#f3d6b4') + floor(132) + '<rect x="24" y="14" width="74" height="86" rx="6" fill="#bfe6ff" stroke="#8b7d63" stroke-width="5"/><path d="M36 74L72 26M54 88L88 44" stroke="#fff" stroke-width="5" opacity=".7"/>' + wc(270, 176, 0.72, draugFace(0, -72, 30, -1)) + figure(136, 260, 252, 'hi') + bubble(246, 48, T('end.back'), 264, 92)),
  ];
}
// felles visning: bildene, én kort tekst og én knapp; ett trykk hvor som helst går videre
export const showOpening = (el, o) => showComic(el, { panels: openingPanels(o.T), text: o.T('op.goal'), btn: o.T('op.go'), skip: o.T('story.skip'), ...o });
export const showEndingComic = (el, o) => showComic(el, { panels: endingPanels(o.T), text: o.T('story.end'), btn: o.T('story.endBtn'), skip: o.time ? `${o.T('story.endTotal')}: ${o.time}` : '', ...o });
export function showComic(el, { panels, text, btn, skip, onDone, doc = document }) {
  if (!doc.getElementById('opcss')) { const st = doc.createElement('style'); st.id = 'opcss'; st.textContent = CSS; doc.head.appendChild(st); }
  let i = 0; const pics = panels.join('').replace(/<div>/g, () => `<div style="--i:${i++}">`);   // bildene kommer ett for ett, i leserekkefølge
  el.innerHTML = `<div class="opw"><div class="opr${/<section>/.test(pics) ? ' o4' : ''}">${pics}</div><p>${esc(text)}</p><button class="sgo">${esc(btn)}</button>${skip ? `<small>${esc(skip)}</small>` : ''}</div>`;
  el.classList.add('sop'); el.classList.remove('hide'); let done = false;
  const end = (e) => { if (e) { e.stopPropagation(); e.preventDefault?.(); } if (done) return; done = true; el.classList.add('hide'); el.classList.remove('sop'); el.onclick = null; onDone?.(); };
  el.onclick = end; el.querySelector('.sgo').onclick = end; return end;
}

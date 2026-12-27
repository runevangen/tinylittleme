// R401 (fra Rune): åpningen av spillet som tegneserie: «IKKE ta denne», «Bare én …» og «Å nei.». Alle tre bildene på én skjerm; ett trykk hvor som helst går videre.
// Rene SVG-strenger (test_opening.mjs); tekstene ligger i i18n.js (op.*). Gule drops, ikke piller: barn kan også spille.
import { heroSVG } from './story.js';

export const OPENING = { level: 1, w: 340, h: 184 };
const CSS = `#story.sop{padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:#f4ead6}
#story .opw{height:100%;width:100%;max-width:460px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px}
#story .opr{flex:0 1 auto;min-height:0;width:100%;display:flex;flex-direction:column;gap:8px}
#story .opr div{flex:0 1 auto;min-height:0;aspect-ratio:340/184;border:4px solid #1d2433;border-radius:3px;overflow:hidden;background:#fff}
#story .opr svg.op{display:block;width:100%;height:100%}
#story .opr div:nth-child(1){transform:rotate(-.5deg)}#story .opr div:nth-child(3){transform:rotate(.5deg)}
#story .opw p{color:#1d2433;font:700 16px/1.3 system-ui}#story .opw small{color:#5d5138;font-size:13px}#story .opw button{padding:12px 30px}
@media (orientation:landscape){#story .opw{max-width:none}#story .opr{flex-direction:row;justify-content:center}#story .opr div{flex:1 1 0;max-width:calc((100dvh - 150px)*1.8)}}
@media (prefers-reduced-motion:no-preference){#story .opr div{animation:opin .32s ease-out both}#story .opr div:nth-child(2){animation-delay:.45s}#story .opr div:nth-child(3){animation-delay:.9s}@keyframes opin{from{opacity:0;translate:0 10px}}}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FACE = { lur: '<path d="M33 42 Q42 46 48 39" stroke="#222" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M28 26 L37 26 M43 22 Q48 17 53 22" stroke="#7a4a22" stroke-width="2.5" stroke-linecap="round"/>', redd: '<ellipse cx="40" cy="43" rx="5" ry="4" fill="#222"/><path d="M28 27 L36 24 M44 24 L52 27" stroke="#7a4a22" stroke-width="2.5" stroke-linecap="round"/>' };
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
export function openingPanels(T) {
  const { w, h } = OPENING, S = (label, s) => `<div><svg class="op" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}" font-family="system-ui,sans-serif">${s}</svg></div>`;
  return [
    S(T('op.a1'), tiles(w, h, '#cfe3e0', '#b9d3d0') + '<rect x="22" y="10" width="296" height="166" rx="8" fill="#f7f3ea" stroke="#8b7d63" stroke-width="5"/><rect x="33" y="21" width="274" height="144" fill="#dcd0b6"/><rect x="33" y="156" width="274" height="9" fill="#a8936a"/><circle cx="160" cy="100" r="74" fill="#ffd23f" opacity=".28"/>' + bottle(44, 156, 32, 74, '#7fb7d9') + bottle(82, 156, 24, 52, '#8ccf9f') + jar(160, 156, 1.42, T) + HAND),
    S(T('op.a2'), tiles(w, h, '#d9e6f2', '#c3d5e6') + figure(120, 256, 250, 'hi', 'lur') + '<circle cx="196" cy="134" r="22" fill="#ffd23f" opacity=".45"/>' + drop(196, 134, 11) + bubble(250, 40, T('op.one'), 168, 84) + jar(296, 182, 0.95, T)),
    S(T('op.a3'), tiles(w, 112, '#b8cfd0', '#a3bdbe') + '<rect y="112" width="340" height="72" fill="#d8c3a0"/><path d="M0 112H340" stroke="#a98f66" stroke-width="5"/><path d="M40 112L-30 184M125 112L95 184M215 112L245 184M300 112L370 184" stroke="#b79f78" stroke-width="3"/><path d="M214 172Q204 116 246 106Q332 94 362 152V172Z" fill="#5b7fc7" stroke="#32508c" stroke-width="4"/><path d="M224 158Q234 126 276 126" stroke="#dfe8ff" stroke-width="5" fill="none" stroke-linecap="round"/>' + drop(66, 150, 21) + figure(140, 165, 52, 'cheer', 'redd') + bubble(140, 52, T('op.ohno'), 140, 106)),
  ];
}
export function showOpening(el, { T, onDone, doc = document }) {
  if (!doc.getElementById('opcss')) { const st = doc.createElement('style'); st.id = 'opcss'; st.textContent = CSS; doc.head.appendChild(st); }
  el.innerHTML = `<div class="opw"><div class="opr">${openingPanels(T).join('')}</div><p>${esc(T('op.goal'))}</p><button class="sgo">${esc(T('op.go'))}</button><small>${esc(T('story.skip'))}</small></div>`;
  el.classList.add('sop'); el.classList.remove('hide'); let done = false;
  const end = (e) => { if (e) { e.stopPropagation(); e.preventDefault?.(); } if (done) return; done = true; el.classList.add('hide'); el.classList.remove('sop'); el.onclick = null; onDone?.(); };
  el.onclick = end; el.querySelector('.sgo').onclick = end; return end;
}

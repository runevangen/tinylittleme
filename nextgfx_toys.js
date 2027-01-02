// Beta av ny grafikk: tingene som kan flyttes i Barnerommet og Badet (bamse, viskelær, ball, bokstavkloss, buss, robot, tennisball, gyngehest, sprettboks).
// buildNextToy(THREE, b, ctx) gir en gruppe med origo i boksens midte og samme userData.toy-deler som lekene i toys_view.js, så animateToy virker uendret.
// Alt er utseende: kollisjonen er fortsatt boksen. Hver del som beveger seg er ETT mesh: farge og myk skygge ligger i hjørnepunktene, mønster i ett felles atlas.
// Uten document (node) bygges alt likt, bare uten teksturer.

export const NEXT_TOYS = { bamse: 'bag', viskelar: 'sponge', ball: 'ball', bokstav_m: 'letterblock', leke_bil: 'toycar', leke_robot: 'windup', leke_tennisball: 'tennisball', leke_hest: 'rockinghorse', leke_sprettboks: 'jackbox',
  saapepumpe: 'bottle', munnskyll: 'bottle', flaske_gronn: 'bottle', flaske_hvit: 'bottle', dusjsaape: 'bottle', tannkrem: 'tube', toalettveske: 'bag' };   // R476: flaskene, tuben og toalettvesken i Badet

const PI = Math.PI, TAU = PI * 2, { sin, cos, min, max, abs, sqrt, hypot, floor } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = (s) => () => { s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (h) => [lin((h >> 16 & 255) / 255), lin((h >> 8 & 255) / 255), lin((h & 255) / 255)];   // sRGB → lineær (hjørnefarger er lineære)
const mixC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- atlas (512 px farge, 256 px relieff, 128 px ruhet/metall) ----------
const AT = 512;
const REG = { M: [0, 0, 168, 168], JACK: [168, 0, 168, 168], LID: [336, 0, 168, 168], WOOD: [0, 168, 168, 168], CHEST: [168, 168, 128, 128], TIN: [296, 168, 128, 128], GLASS: [424, 168, 88, 88], PLATE: [424, 256, 88, 40], SLEEVE: [0, 336, 256, 84], RUB: [256, 336, 128, 128], CLOTH: [384, 336, 128, 128] };
const SW = { paint: [0.38, 0], gloss: [0.12, 0], metal: [0.27, 0.9], rubber: [0.82, 0], satin: [0.58, 0], brass: [0.3, 0.85] }, SWN = Object.keys(SW), SWY = 472;   // rene felt: [ruhet, metall]
const swUV = (n) => [(SWN.indexOf(n) * 40 + 20) / AT, 1 - (SWY + 20) / AT];
const rect = (n, pad = 3) => { const [x, y, w, h] = REG[n]; return [(x + pad) / AT, 1 - (y + h - pad) / AT, (x + w - pad) / AT, 1 - (y + pad) / AT]; };

function paintAtlas(c, h, o) {
  const R = rng(11), all = [c, h, o], grey = (v) => `rgb(${v},${v},${v})`, orm = (r, m) => `rgb(255,${Math.round(r * 255)},${Math.round(m * 255)})`;
  const rr = (k, x, y, w, hh, r) => { k.beginPath(); k.roundRect(x, y, w, hh, r); };
  const fill = (k, s) => { k.fillStyle = s; k.fill(); };
  const star = (k, x, y, r, r2 = r * 0.5, a0 = -PI / 2, n = 5) => { k.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i & 1 ? r2 : r, a = a0 + (i * PI) / n; k.lineTo(x + cos(a) * q, y + sin(a) * q); } k.closePath(); };
  const inReg = (n, fn) => { const [x, y, w, hh] = REG[n]; for (const k of all) { k.save(); k.beginPath(); k.rect(x, y, w, hh); k.clip(); k.translate(x, y); } fn(w, hh); for (const k of all) k.restore(); };
  const grain = (w, hh, col, n, amp) => { for (let i = 0; i < n; i++) { const y = R() * hh, a = R() * 0.5 + 0.15, d = (R() - 0.5) * 6, x0 = R() * w * 0.5 - 20, x1 = x0 + w * (0.4 + R()), lw = 0.5 + R() * 1.6; for (const [k, s] of [[c, col], [h, '0,0,0']]) { k.strokeStyle = `rgba(${s},${a * (k === c ? amp : 0.25)})`; k.lineWidth = lw; k.beginPath(); k.moveTo(x0, y); k.bezierCurveTo(mix(x0, x1, 0.3), y + d, mix(x0, x1, 0.6), y - d, x1, y + d * 0.3); k.stroke(); } } };
  const specks = (k, w, hh, n, s, r0, r1) => { k.fillStyle = s; for (let i = 0; i < n; i++) { k.beginPath(); k.arc(R() * w, R() * hh, mix(r0, r1, R() * R()), 0, 7); k.fill(); } };
  const wear = (w, hh, n, s, inset) => { for (let i = 0; i < n; i++) { const e = floor(R() * 4), t = R(), d = R() * R() * inset, x = e < 2 ? t * w : e === 2 ? d : w - d, y = e >= 2 ? t * hh : e === 0 ? d : hh - d, a = 1.2 + R() * 3.4, b = 0.8 + R() * 1.6; for (const [k, q] of [[c, s], [h, 'rgba(70,70,70,.5)'], [o, orm(0.75, 0)]]) { k.fillStyle = q; k.beginPath(); k.ellipse(x, y, e < 2 ? a : b, e < 2 ? b : a, 0, 0, 7); k.fill(); } } };
  c.fillStyle = '#fff'; c.fillRect(0, 0, AT, AT); h.fillStyle = grey(128); h.fillRect(0, 0, AT, AT); o.fillStyle = orm(0.6, 0); o.fillRect(0, 0, AT, AT);
  SWN.forEach((n, i) => { o.fillStyle = orm(...SW[n]); o.fillRect(i * 40, SWY, 40, 40); });

  inReg('M', (w, hh) => {                                            // trekloss: malt ramme, innfelt felt i lyst tre, opphøyd malt M
    c.fillStyle = '#a98ad0'; c.fillRect(0, 0, w, hh); h.fillStyle = grey(190); h.fillRect(0, 0, w, hh); o.fillStyle = orm(0.42, 0); o.fillRect(0, 0, w, hh);
    grain(w, hh, '70,40,110', 50, 0.35);
    const g = c.createLinearGradient(0, 0, w, hh); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(60,20,90,.16)'); c.fillStyle = g; c.fillRect(0, 0, w, hh);
    wear(w, hh, 190, '#dcb98a', 7); wear(w, hh, 60, '#caa170', 3);
    rr(c, 20, 20, w - 40, hh - 40, 15); fill(c, '#5f4488'); rr(h, 20, 20, w - 40, hh - 40, 15); fill(h, grey(90));
    c.save(); rr(c, 23, 23, w - 46, hh - 46, 13); fill(c, '#f1dfbf'); c.clip(); h.save(); rr(h, 24, 24, w - 48, hh - 48, 12); fill(h, grey(110)); h.clip(); grain(w, hh, '150,100,50', 90, 0.42);
    const sh = c.createLinearGradient(0, 22, 0, 46); sh.addColorStop(0, 'rgba(90,55,20,.5)'); sh.addColorStop(1, 'rgba(90,55,20,0)'); c.fillStyle = sh; c.fillRect(0, 0, w, hh); c.restore(); h.restore();
    rr(o, 24, 24, w - 48, hh - 48, 12); fill(o, orm(0.62, 0));
    for (const [k, s, lw, dy] of [[c, 'rgba(95,60,30,.45)', 25, 3], [c, '#7a4fb0', 22, 0], [h, grey(215), 21, 0], [o, orm(0.33, 0), 22, 0]]) { k.strokeStyle = s; k.lineWidth = lw; k.lineJoin = 'round'; k.lineCap = 'round'; k.beginPath(); k.moveTo(48, 119 + dy); k.lineTo(54, 51 + dy); k.lineTo(84, 92 + dy); k.lineTo(114, 51 + dy); k.lineTo(120, 119 + dy); k.stroke(); }
    c.strokeStyle = 'rgba(214,186,245,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(43, 110); c.lineTo(48, 52); c.stroke(); c.beginPath(); c.moveTo(108, 51); c.lineTo(86, 81); c.stroke();
    for (let i = 0; i < 14; i++) { const x = 40 + R() * 88, y = 45 + R() * 78; c.strokeStyle = `rgba(241,223,191,${0.25 + R() * 0.4})`; c.lineWidth = 0.7 + R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.3) * 13, y + (R() - 0.5) * 8); c.stroke(); }
  });
  inReg('JACK', (w, hh) => {                                         // sprettboks, side: ruter, blå skive med stjerne, rød ramme med gullnagler
    c.fillStyle = '#f2b134'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.36, 0); o.fillRect(0, 0, w, hh);
    const s = 24; for (let j = -1; j < 9; j++) for (let i = -1; i < 9; i++) if (i & 1 && j & 1) { const x = i * s + 12, y = j * s + 12; c.fillStyle = '#fbe3a4'; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.fill(); }
    for (const [k, a, b] of [[c, '#c93a33', '#8f2320'], [h, grey(200), grey(100)], [o, orm(0.32, 0), orm(0.4, 0)]]) { k.lineWidth = 3; k.strokeStyle = b; k.strokeRect(16.5, 16.5, w - 33, hh - 33); k.lineWidth = 30; k.strokeStyle = a; k.strokeRect(0, 0, w, hh); }
    for (const [r, a, v] of [[53, '#8f5d12', 100], [50, '#fff4d8', 190], [45, '#2f6fc0', 170]]) { c.beginPath(); c.arc(84, 84, r, 0, 7); fill(c, a); h.beginPath(); h.arc(84, 84, r, 0, 7); fill(h, grey(v)); }
    star(c, 84, 87, 41, 19); fill(c, '#1f4f92'); star(c, 84, 85, 39, 18); fill(c, '#fff4d8'); star(h, 84, 85, 39, 18); fill(h, grey(215)); star(c, 84, 85, 24, 11); fill(c, '#e0483e');
    for (const t of [0, 1, 2, 3, 4]) for (const [x, y] of [[8, 8 + t * 38], [w - 8, 8 + t * 38], [8 + t * 38, 8], [8 + t * 38, hh - 8]]) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); fill(c, '#ffd873'); h.beginPath(); h.arc(x, y, 4, 0, 7); fill(h, grey(255)); o.beginPath(); o.arc(x, y, 4, 0, 7); fill(o, orm(0.28, 0.6)); }
    wear(w, hh, 60, '#e9cf9c', 3);
  });
  inReg('LID', (w, hh) => {                                          // lokket: solstråler og stjerne
    c.fillStyle = '#c93a33'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.34, 0); o.fillRect(0, 0, w, hh); c.save(); rr(c, 14, 14, w - 28, hh - 28, 12); c.clip();
    for (let i = 0; i < 16; i++) { c.fillStyle = i & 1 ? '#fbe3a4' : '#f2b134'; c.beginPath(); c.moveTo(84, 84); c.lineTo(84 + cos((i * PI) / 8) * 160, 84 + sin((i * PI) / 8) * 160); c.lineTo(84 + cos(((i + 1) * PI) / 8) * 160, 84 + sin(((i + 1) * PI) / 8) * 160); c.fill(); } c.restore();
    h.fillStyle = grey(190); h.fillRect(0, 0, w, hh); rr(h, 14, 14, w - 28, hh - 28, 12); fill(h, grey(120)); rr(c, 14, 14, w - 28, hh - 28, 12); c.strokeStyle = '#8f2320'; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.arc(84, 84, 40, 0, 7); fill(c, '#2f6fc0'); c.strokeStyle = '#fff4d8'; c.lineWidth = 5; c.stroke(); h.beginPath(); h.arc(84, 84, 42, 0, 7); fill(h, grey(175)); star(c, 84, 86, 31, 14); fill(c, '#fff4d8'); wear(w, hh, 80, '#e9cf9c', 4);
  });
  inReg('WOOD', (w, hh) => { c.fillStyle = '#f4ead8'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.5, 0); o.fillRect(0, 0, w, hh); grain(w, hh, '120,70,30', 170, 0.45); for (const [x, y] of [[50, 60], [130, 120]]) for (let i = 6; i > 0; i--) { c.strokeStyle = `rgba(110,62,26,${0.5 - i * 0.06})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, i * 3.4, i * 1.5, 0, 0, 7); c.stroke(); } });
  inReg('CHEST', (w, hh) => {                                        // robotens brystplate: måler, knapper og lamper trykt på blikk
    c.fillStyle = '#f0cf63'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.34, 0.35); o.fillRect(0, 0, w, hh); c.strokeStyle = '#a3322b'; c.lineWidth = 9; c.strokeRect(0, 0, w, hh); h.strokeStyle = grey(200); h.lineWidth = 9; h.strokeRect(0, 0, w, hh);
    const dial = (x, y, r, a) => { c.beginPath(); c.arc(x, y, r + 3, 0, 7); fill(c, '#39424e'); h.beginPath(); h.arc(x, y, r + 3, 0, 7); fill(h, grey(220)); c.beginPath(); c.arc(x, y, r, 0, 7); fill(c, '#fdf8e8'); h.beginPath(); h.arc(x, y, r, 0, 7); fill(h, grey(120)); c.strokeStyle = '#39424e'; c.lineWidth = 1.6; for (let i = 0; i <= 8; i++) { const q = PI * 0.8 + (i / 8) * PI * 1.4; c.beginPath(); c.moveTo(x + cos(q) * r * 0.72, y + sin(q) * r * 0.72); c.lineTo(x + cos(q) * r * 0.9, y + sin(q) * r * 0.9); c.stroke(); } c.strokeStyle = '#d2332b'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * r * 0.75, y + sin(a) * r * 0.75); c.stroke(); c.beginPath(); c.arc(x, y, 3.5, 0, 7); fill(c, '#39424e'); };
    dial(40, 42, 23, -2); dial(90, 42, 19, -0.7);
    [['#d2332b', 24], ['#3f9c5a', 50], ['#2f6fc0', 76], ['#f6f1e2', 102]].forEach(([q, x]) => { c.beginPath(); c.arc(x, 83, 10, 0, 7); fill(c, '#39424e'); c.beginPath(); c.arc(x, 82, 8, 0, 7); fill(c, q); c.beginPath(); c.arc(x - 2.5, 79, 2.4, 0, 7); fill(c, 'rgba(255,255,255,.8)'); h.beginPath(); h.arc(x, 82, 9, 0, 7); fill(h, grey(230)); });
    for (let i = 0; i < 9; i++) { c.fillStyle = '#39424e'; c.fillRect(18 + i * 10.5, 101, 5, 14); h.fillStyle = grey(40); h.fillRect(18 + i * 10.5, 101, 5, 14); }
  });
  inReg('TIN', (w, hh) => { c.fillStyle = '#fbfbfb'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.33, 0.45); o.fillRect(0, 0, w, hh); specks(c, w, hh, 130, 'rgba(70,70,80,.16)', 0.4, 2.2); for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * hh; c.strokeStyle = `rgba(${R() < 0.5 ? '255,255,255' : '70,70,80'},${0.15 + R() * 0.25})`; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 26, y + (R() - 0.5) * 12); c.stroke(); } specks(o, w, hh, 60, orm(0.5, 0.35), 2, 8); });
  inReg('GLASS', (w, hh) => {                                        // bussvindu med gummilist og himmelspeil
    c.fillStyle = '#23272e'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.7, 0); o.fillRect(0, 0, w, hh); h.fillStyle = grey(200); h.fillRect(0, 0, w, hh); rr(h, 9, 9, w - 18, hh - 18, 12); fill(h, grey(90)); rr(o, 8, 8, w - 16, hh - 16, 12); fill(o, orm(0.07, 0.1));
    c.save(); rr(c, 8, 8, w - 16, hh - 16, 12); c.clip(); const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#cfe9f5'); g.addColorStop(0.5, '#6fa6c4'); g.addColorStop(1, '#28465c'); c.fillStyle = g; c.fillRect(0, 0, w, hh); c.fillStyle = 'rgba(255,255,255,.34)'; for (const [x, d] of [[22, 15], [46, 6]]) { c.beginPath(); c.moveTo(x + 22, 0); c.lineTo(x + 22 + d, 0); c.lineTo(x + d - 14, hh); c.lineTo(x - 14, hh); c.fill(); } c.restore();
  });
  inReg('PLATE', (w, hh) => { c.fillStyle = '#fdf8e8'; c.fillRect(0, 0, w, hh); c.strokeStyle = '#26344a'; c.lineWidth = 5; c.strokeRect(1, 1, w - 2, hh - 2); c.fillStyle = '#26344a'; c.font = 'bold 27px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TUT 1', w / 2, hh / 2 + 1); o.fillStyle = orm(0.35, 0); o.fillRect(0, 0, w, hh); });
  inReg('SLEEVE', (w, hh) => {                                       // papirhylsen på viskelæret
    c.fillStyle = '#2f63ad'; c.fillRect(0, 0, w, hh); c.fillStyle = '#f7f3e8'; c.fillRect(0, hh * 0.24, w, hh * 0.52); c.fillStyle = '#e0483e'; c.fillRect(0, hh * 0.76, w, 4); c.fillRect(0, hh * 0.24 - 4, w, 4);
    c.fillStyle = '#26344a'; c.font = 'bold 36px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VISK', 92, hh / 2 + 2); star(c, 172, hh / 2, 15, 7); fill(c, '#f2b134'); star(c, 210, hh / 2, 10, 5); fill(c, '#f2b134');
    o.fillStyle = orm(0.7, 0); o.fillRect(0, 0, w, hh); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * hh; c.fillStyle = `rgba(${R() < 0.6 ? '255,255,255' : '60,50,40'},${R() * 0.16})`; c.fillRect(x, y, R() * 18, 0.8); } for (const x of [30, 226]) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x, 0, 1, hh); h.fillStyle = grey(95); h.fillRect(x, 0, 2, hh); }
  });
  inReg('RUB', (w, hh) => { c.fillStyle = '#fdfafa'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.85, 0); o.fillRect(0, 0, w, hh); specks(c, w, hh, 240, 'rgba(120,60,70,.13)', 0.5, 2.4); specks(h, w, hh, 160, 'rgba(0,0,0,.07)', 0.8, 3.4); specks(h, w, hh, 120, 'rgba(255,255,255,.07)', 0.8, 3); for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(90,70,82,${0.02 + R() * 0.07})`; c.lineWidth = 1 + R() * 5; const y = R() * hh, x = R() * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + R() * 26, y + (R() - 0.5) * 10); c.stroke(); } });
  inReg('CLOTH', (w, hh) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, hh); o.fillStyle = orm(0.92, 0); o.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 4) for (let x = 0; x < w; x += 4) { const u = ((x + y) >> 2) & 1, v = R(); c.fillStyle = `rgba(0,0,0,${(u ? 0.16 : 0.03) + v * 0.08})`; c.fillRect(x, y, 4, 4); h.fillStyle = grey(u ? 88 : 168); h.fillRect(x, y, 4, 4); } });
}
const canvas = (n) => { const k = document.createElement('canvas'); k.width = k.height = n; return k; };
function normalCanvas(src, bump) {                                   // relieff → normal-kart (+y opp i bildet)
  const n = src.width, s = src.getContext('2d').getImageData(0, 0, n, n).data, k = canvas(n), x = k.getContext('2d'), im = x.createImageData(n, n), d = im.data, H = (i, j) => s[(clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (H(i - 1, j) - H(i + 1, j)) * bump, b = (H(i, j + 1) - H(i, j - 1)) * bump, l = 1 / hypot(a, b, 1), q = (j * n + i) * 4; d[q] = (a * l * 0.5 + 0.5) * 255; d[q + 1] = (b * l * 0.5 + 0.5) * 255; d[q + 2] = (l * 0.5 + 0.5) * 255; d[q + 3] = 255; }
  x.putImageData(im, 0, 0); return k;
}
// lodd (bamse, tennisball): sømløs flis der A = hvor langt håret er. Rolig med vilje: brede strå, lav kontrast og svakt relieff, ellers gnistrer den når kameraet rører seg.
// Flatene selv er tette (ingen alfa). Bare bamsen har ett løst skall ytterst; det klippes på A ganger hjørnefargens alfa og tynnes ut på avstand (furFade).
function fuzzData(n = 256) {
  const R = rng(5), h = new Float32Array(n * n), lum = new Float32Array(n * n).fill(0.5);
  for (let i = 0; i < 3600; i++) {
    const x0 = R() * n, y0 = R() * n, a = sin((x0 / n) * TAU) * 1.3 + cos((y0 / n) * TAU) * 1.3 + (R() - 0.5) * 1.5, L = 5 + R() * 8, top = 0.35 + 0.65 * R(), l = R(), cx = R() - 0.5;
    for (let t = 0; t <= L; t += 0.6) { const q = a + cx * (t / L), px = x0 + cos(q) * t, py = y0 + sin(q) * t, v = top * (0.35 + 0.65 * (t / L)); for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const k = (((floor(py) + dy) % n + n) % n) * n + ((floor(px) + dx) % n + n) % n, w = v * (dx + dy ? 0.72 : 1); if (w > h[k]) { h[k] = w; lum[k] = l; } } }
  }
  for (let k = 0; k < 2; k++) { const b = h.slice(), c = lum.slice(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let a = 0, l = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = ((j + y + n) % n) * n + (i + x + n) % n, w = (2 - abs(x)) * (2 - abs(y)) / 16; a += b[q] * w; l += c[q] * w; } h[j * n + i] = a; lum[j * n + i] = l; } }   // myk opp
  const col = new Uint8Array(n * n * 4), nor = new Uint8Array(n * n * 4), H = (i, j) => h[((j + n) % n) * n + (i + n) % n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, v = h[q], s = 255 * clamp(0.72 + 0.22 * v + 0.1 * (lum[q] - 0.5)); col[q * 4] = s; col[q * 4 + 1] = s * 0.985; col[q * 4 + 2] = s * 0.96; col[q * 4 + 3] = 255 * max(0.06, v); const a = (H(i - 1, j) - H(i + 1, j)) * 1.1, b = (H(i, j - 1) - H(i, j + 1)) * 1.1, l = 1 / hypot(a, b, 1); nor[q * 4] = (a * l * 0.5 + 0.5) * 255; nor[q * 4 + 1] = (b * l * 0.5 + 0.5) * 255; nor[q * 4 + 2] = (l * 0.5 + 0.5) * 255; nor[q * 4 + 3] = 255; }
  return { col, nor };
}
let TEX = null;
function textures(THREE) {
  if (TEX || typeof document === 'undefined' || !document.createElement) return TEX || {};
  const ks = [512, 256, 128].map(canvas), cx = ks.map((k) => { const x = k.getContext('2d', { willReadFrequently: true }); x.scale(k.width / AT, k.width / AT); return x; }); paintAtlas(...cx);
  const T = (k, srgb) => { const t = new THREE.CanvasTexture(k); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const f = fuzzData(), D = (d, srgb) => { const t = new THREE.DataTexture(d, 256, 256, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return (TEX = { map: T(ks[0], true), normal: T(normalCanvas(ks[1], 2.2)), orm: T(ks[2]), fuzz: D(f.col, true), fuzzN: D(f.nor) });
}
// for minnebudsjettet: alle delte teksturer (tom liste i node eller før første leke)
export const nextToyTextures = () => (TEX ? Object.values(TEX) : []);

// Materialer: hver leke får sitt eget (spillet kan gjøre en våt ting mørkere), men teksturene er delte.
function mat(THREE, kind) {
  const t = textures(THREE), b = { color: 0xffffff, vertexColors: true };
  if (kind === 'fuzz' || kind === 'fur') return new THREE.MeshStandardMaterial({ ...b, roughness: 1, map: t.fuzz || null, normalMap: t.fuzzN || null, ...(kind === 'fur' ? { alphaTest: 0.5 } : {}) });
  if (kind === 'ball') return new THREE.MeshPhysicalMaterial({ ...b, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.09 });
  const o = { ...b, map: t.map || null, normalMap: t.normal || null, roughnessMap: t.orm || null, metalnessMap: t.orm || null, roughness: t.orm ? 1 : 0.5, metalness: t.orm ? 1 : 0 };
  return kind === 'car' ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: 0.07 }) : new THREE.MeshStandardMaterial(o);
}

// Pelsskallet tynnes ut når kameraet går bort, og tegnes ikke lenger bort enn FUR[1]: da er stråene mindre enn en piksel og ville bare flimret.
const FUR = [6, 13];
export const furFade = (d) => 1 - clamp((d - FUR[0]) / (FUR[1] - FUR[0]));
function furMesh(m) { const e = m.matrixWorld.elements; m.onBeforeRender = (r, sc, cam, geo, ma) => { const c = cam.matrixWorld.elements, k = furFade(hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14])); geo.setDrawRange(0, k > 0 ? Infinity : 0); ma.opacity = 0.45 + 0.55 * k; }; m.castShadow = false; m.name = 'pels'; return m; }

// ---------- form ----------
// Samler alle deler av et mesh i ett sett hjørnepunkter. Hver primitiv: { p: [[x,y,z]], n: [[..]] | null, uv: [[u,v]], f: [[a,b,c]] }
class Acc {
  constructor(THREE, alpha = false) { this.T = THREE; this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.tag = []; this.alpha = alpha; this.part = 0; }
  // m: Matrix4 | null. c: [r,g,b] eller funksjon(p lokal, n lokal). uv: 'paint' (rent felt) | 'WOOD' (område i atlaset) | {k} (gjentas, lodd). a: alfa (bare lodd)
  add(g, { m = null, c = [1, 1, 1], uv = 'satin', a = 40, open = false } = {}) {
    const T = this.T, v = new T.Vector3(), n = new T.Vector3(), nm = m ? new T.Matrix3().getNormalMatrix(m) : null, vo = this.P.length / 3, N = g.n || weld(g, open), sw = SW[uv] ? swUV(uv) : null, r = REG[uv] ? rect(uv) : null; this.part++;
    g.p.forEach((p, i) => {
      const col = typeof c === 'function' ? c(p, N[i], g.uv[i]) : c; v.set(...p); n.set(...N[i]); if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
      this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); this.C.push(...col); if (this.alpha) this.C.push(a); this.tag.push(this.part);
      const q = g.uv[i]; if (sw) this.U.push(...sw); else if (r) this.U.push(mix(r[0], r[2], clamp(q[0])), mix(r[1], r[3], clamp(q[1]))); else this.U.push(q[0] * uv.k, q[1] * uv.k);
    });
    const fl = m && m.determinant() < 0; for (const [x, y, z] of g.f) this.I.push(vo + x, vo + (fl ? z : y), vo + (fl ? y : z)); return this;
  }
  each(fn) { const k = this.alpha ? 4 : 3; for (let i = 0; i < this.P.length / 3; i++) { const s = fn([this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]], [this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]], this.tag[i]); if (Array.isArray(s)) for (let j = 0; j < 3; j++) this.C[i * k + j] *= s[j]; else for (let j = 0; j < 3; j++) this.C[i * k + j] *= s; } return this; }
  ground(y0, h, k = 0.45) { return this.each((p, n) => 1 - k * (1 - smooth(y0, y0 + h, p[1])) * (0.55 - 0.45 * n[1])); }   // mørkere ned mot gulvet og under
  bounds() { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < this.P.length; i++) { const k = i % 3; a[k] = min(a[k], this.P[i]); b[k] = max(b[k], this.P[i]); } return [a, b]; }
  apply(m) { const T = this.T, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < this.P.length; i += 3) { v.fromArray(this.P, i).applyMatrix4(m).toArray(this.P, i); v.fromArray(this.N, i).applyMatrix3(nm).normalize().toArray(this.N, i); } return this; }
  mesh(material, shadow = true) {
    const T = this.T, g = new T.BufferGeometry(), F = (a, s) => new T.BufferAttribute(new Float32Array(a), s);
    g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3)); g.setAttribute('uv', F(this.U, 2)); g.setAttribute('color', F(this.C, this.alpha ? 4 : 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(this.I), 1));
    g.computeBoundingBox(); g.computeBoundingSphere(); const m = new T.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = true; m.userData.noDetail = true; return m;
  }
}
// myke normaler med punkter på samme sted slått sammen; lukkede former vendes riktig vei
function weld(g, open) {
  const key = new Map(), id = g.p.map((p) => { const k = p.map((x) => Math.round(x * 2e4)).join(); if (!key.has(k)) key.set(k, key.size); return key.get(k); }), S = [...key].map(() => [0, 0, 0]); let vol = 0;
  for (const [a, b, c] of g.f) { const A = g.p[a], B = g.p[b], C = g.p[c], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; vol += n[0] * A[0] + n[1] * A[1] + n[2] * A[2]; for (const i of [a, b, c]) for (let j = 0; j < 3; j++) S[id[i]][j] += n[j]; }
  const s = !open && vol < 0 ? -1 : 1; if (s < 0) for (const f of g.f) { const t = f[1]; f[1] = f[2]; f[2] = t; }
  return id.map((i) => { const n = S[i], l = (hypot(...n) || 1) * s; return [n[0] / l, n[1] / l, n[2] / l]; });
}
// kuberutenett foldet ut på ellipsoide: jevne trekanter og lite strekk i teksturen. fn(p enhet) kan forme den.
function ell(rx, ry, rz, n = 5, fn = null) {
  const g = { p: [], n: null, uv: [], f: [] };
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const o = g.p.length; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const a = Math.tan(((i / n) * 2 - 1) * PI / 4), b = Math.tan(((j / n) * 2 - 1) * PI / 4), q = [0, 0, 0]; q[ax] = s; q[(ax + 1) % 3] = a; q[(ax + 2) % 3] = b; const l = hypot(...q); let e = q.map((x) => x / l); if (fn) e = fn(e);
    g.p.push([e[0] * rx, e[1] * ry, e[2] * rz]); g.uv.push([(i / n) * (rx + ry + rz) * 0.52 + ax * 0.37, (j / n) * (rx + ry + rz) * 0.52 + s * 0.21]);
  } grid(g.f, o, n, n, s < 0); }
  return g;
}
const grid = (f, o, nu, nv, flip) => { const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i, b = a + 1, c = a + w, d = c + 1; flip ? f.push([a, c, b], [b, c, d]) : f.push([a, b, c], [b, d, c]); } };
// boks med runde kanter; origo i midten. uv 0–1 per side, rett vei sett utenfra. skip: sider som ikke tegnes ('+y' …). fn former punktene.
function rbox(w, h, d, r = 0.1, k = 1, { skip = [], fn = null, inset = 0 } = {}) {
  const g = { p: [], n: [], uv: [], f: [] }, H = [w / 2, h / 2, d / 2]; r = k ? min(r, ...H) : 0;
  const line = (L) => { if (!k) return [-L, L]; const a = []; for (let i = 0; i <= k; i++) a.push(-L + r - r * Math.tan((1 - i / k) * PI / 4)); return [...a, ...a.map((x) => -x).reverse()]; };
  for (const [nm, ax, s, U, V, us] of [['+x', 0, 1, 2, 1, -1], ['-x', 0, -1, 2, 1, 1], ['+y', 1, 1, 0, 2, 1], ['-y', 1, -1, 0, 2, 1], ['+z', 2, 1, 0, 1, 1], ['-z', 2, -1, 0, 1, -1]]) {
    if (skip.includes(nm)) continue; const lu = line(H[U]), lv = line(H[V]), o = g.p.length, n = lu.length - 1, vs = nm === '+y' ? -1 : 1;
    for (const b of lv) for (const a of lu) { const q = [0, 0, 0]; q[ax] = s * H[ax]; q[U] = a; q[V] = b; const c = q.map((x, i) => clamp(x, -H[i] + r, H[i] - r)), e = q.map((x, i) => x - c[i]), l = hypot(...e) || 1, N = k ? e.map((x) => x / l) : e.map((x, i) => (i === ax ? s : 0)); g.p.push(c.map((x, i) => x + N[i] * r)); g.n.push(N); g.uv.push([0.5 + (us * a) / (2 * H[U]) * (1 - inset), 0.5 + (vs * b) / (2 * H[V]) * (1 - inset)]); }
    grid(g.f, o, n, n, (nm === '+x') || (nm === '+y') || (nm === '-z'));
  }
  if (fn) { g.p = g.p.map(fn); g.n = null; } return g;
}
// omdreiningsform rundt y: prof = [[r, y], …] nedenfra og opp (r = 0 i endene lukker)
function lathe(prof, seg = 16) { const g = { p: [], n: null, uv: [], f: [] }; prof.forEach(([r, y], j) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * TAU; g.p.push([i === seg ? r : cos(a) * r, y, i === seg ? 0 : sin(a) * r]); g.uv.push([i / seg, j / (prof.length - 1)]); } }); grid(g.f, 0, seg, prof.length - 1, true); g.f = g.f.filter(([a, b, c]) => tri(g, a, b, c)); return g; }
const dot = (r, h, seg = 7) => lathe([[r, 0], [r * 0.72, h * 0.8], [0, h]], seg);   // liten knapp/nagle/prikk, ut av flaten (y)
const tri = (g, a, b, c) => { const A = g.p[a], B = g.p[b], C = g.p[c], e = (x, y) => abs(x[0] - y[0]) + abs(x[1] - y[1]) + abs(x[2] - y[2]) > 1e-7; return e(A, B) && e(B, C) && e(A, C); };
// rør langs punkter: pts = [[x,y,z,ry,rz?]], sider = seg, n = ledd per strekning (Catmull-Rom). ref = retningen rz måles langs. Runde ender.
function sweep(pts, { seg = 8, n = 4, ref = [0, 0, 1], closed = false, cap = true, capN = 1 } = {}) {
  const K = pts.length, P = (i) => (closed ? pts[(i + K) % K] : pts[clamp(i, 0, K - 1)]), S = [], tot = (closed ? K : K - 1) * n;
  const at = (t) => { const i = min(floor(t), closed ? K - 1 : K - 2), f = t - i, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return [0, 1, 2, 3, 4].map((j) => { const A = a[j] ?? a[3], B = b[j] ?? b[3], C = c[j] ?? c[3], D = d[j] ?? d[3]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); }); };
  for (let i = 0; i <= tot; i++) S.push(at(i / n));
  const g = { p: [], n: null, uv: [], f: [] }, rings = [];
  S.forEach((s, i) => {
    const a = closed ? S[(i - 1 + tot) % tot] : S[max(0, i - 1)], b = closed ? S[(i + 1) % tot] : S[min(tot, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hypot(...t) || 1; t = t.map((x) => x / l);
    const d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2]; let B = ref.map((x, j) => x - t[j] * d); const bl = hypot(...B) || 1; B = B.map((x) => x / bl); const N = [B[1] * t[2] - B[2] * t[1], B[2] * t[0] - B[0] * t[2], B[0] * t[1] - B[1] * t[0]];
    const ring = (k, off) => rings.push({ c: s.slice(0, 3).map((x, j) => x + t[j] * off), N, B, a: max(1e-4, s[3] * k), b: max(1e-4, (s[4] ?? s[3]) * k) });
    if (!closed && cap && i === 0) for (let q = 0; q < capN; q++) { const e = (q / capN) * PI / 2; ring(sin(e), -cos(e) * s[3] * 0.9); }
    ring(1, 0);
    if (!closed && cap && i === tot) for (let q = capN - 1; q >= 0; q--) { const e = (q / capN) * PI / 2; ring(sin(e), cos(e) * s[3] * 0.9); }
  });
  rings.forEach((r, j) => { for (let i = 0; i <= seg; i++) { const q = ((i % seg) / seg) * TAU; g.p.push(r.c.map((x, k) => x + r.N[k] * cos(q) * r.a + r.B[k] * sin(q) * r.b)); g.uv.push([j / (rings.length - 1), i / seg]); } });
  grid(g.f, 0, seg, rings.length - 1, false); return g;
}

// ---------- lekene ----------
function flaske(T, [sx, sy, sz], farge, lapp, kork, pumpe = false) {
  const A = new Acc(T), { M } = kit(T), r = min(sx, sz) / 2, y = -sy / 2, H = sy * (pumpe ? 0.7 : 0.72), c = rgb(farge), P = (k, h) => [r * k, y + H * h];
  A.add(lathe([[0, y], P(0.9, 0), P(1, 0.05), P(1, 0.72), P(0.93, 0.82), P(0.62, 0.93), P(0.4, 0.98), P(0.4, 1.02)], 20), { c: (p, n) => mul(c, 0.84 + 0.16 * clamp(0.6 + 0.4 * n[1])), uv: 'gloss', open: true }); A.add(lathe([P(1, 0.2), P(1.018, 0.22), P(1.018, 0.58), P(1, 0.6)], 20), { c: rgb(lapp), uv: 'satin', open: true }); A.add(lathe([P(1.02, 0.31), P(1.03, 0.32), P(1.03, 0.37), P(1.02, 0.38)], 20), { c: mul(c, 0.8), uv: 'satin', open: true });
  if (pumpe) { const t = sy / 2; A.add(lathe([[r * 0.5, y + H], [r * 0.52, y + H * 1.02], [r * 0.5, y + H * 1.12], [r * 0.14, y + H * 1.16], [r * 0.14, t - sy * 0.05]], 14), { c: rgb(kork), uv: 'satin', open: true }); A.add(rbox(r * 1.3, sy * 0.06, r * 0.5, 0.06, 2), { m: M(r * 0.35, t - sy * 0.03), c: rgb(kork), uv: 'satin' }); } else { const t = sy / 2; A.add(lathe([[r * 0.5, y + H], [r * 0.52, y + H * 1.03], [r * 0.48, t - 0.05], [r * 0.42, t], [0, t]], 14), { c: rgb(kork), uv: 'satin', open: true }); }
  A.ground(y, sy * 0.25, 0.3); const [a, b] = half([sx, sy, sz]); a[0] = a[2] = -r; b[0] = b[2] = r; fit(A, a, b); const g = new T.Group(); g.add(A.mesh(mat(T, 'atlas'))); return g;
}
const COL = { cream: rgb(0xf7ecd2), white: rgb(0xfaf6ea), red: rgb(0xcf3a31), navy: rgb(0x2a4674), black: rgb(0x17171b), steel: rgb(0xc3c9d0), gold: rgb(0xe8b64a), teal: rgb(0x2f8f92) };
function kit(THREE) {
  const V = (...a) => new THREE.Vector3(...a), E = new THREE.Euler(), Q = new THREE.Quaternion();
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => new THREE.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)).clone(), V(s, sy, sz));
  const along = (a, b, up = [0, 0, 1]) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = V().crossVectors(d, V(...up)).normalize(), z = V().crossVectors(x, d); return new THREE.Matrix4().makeBasis(x, d, z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };   // lokal y peker fra a til b
  const face = (p, n, up = [0, 1, 0]) => { const z = V(...n).normalize(), x = V().crossVectors(V(...up), z).normalize(), y = V().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p); };   // lokal z ut av flaten
  return { M, along, face };
}
// strekk/flytt så formen fyller [min, max] nøyaktig
const fit = (A, lo, hi) => { const [a, b] = A.bounds(), m = new A.T.Matrix4(), s = a.map((x, i) => (hi[i] - lo[i]) / (b[i] - x)); m.makeScale(...s).setPosition(...a.map((x, i) => lo[i] - x * s[i])); return A.apply(m); };
const half = (s) => [s.map((x) => -x / 2), s.map((x) => x / 2)];

const B = {
  bamse(T, [sx, sy, sz], col) {                                       // sittende bamse: lodd i skall, knappeøyne, sydd snute og sømmer, sløyfe, lapp på magen
    const A = new Acc(T), S = new Acc(T, true), D = new Acc(T), { M, along, face } = kit(T), base = mixC(col, rgb(0xc98a4b), 0.45), pale = rgb(0xf0d9ae), fz = { k: 0.6 };
    const parts = [   // [matrise, radier, farge, ruter i grunnform, ruter i skall, senter for skygge, radius]
      [M(0, 1.72, -0.35), [1.62, 1.78, 1.42], base, 5, 1, (e) => { const k = 1 - 0.1 * smooth(0.1, 0.9, e[1]); return [e[0] * k, e[1], e[2] * k]; }],
      [M(0, 4.05, -0.1), [1.62, 1.38, 1.34], base, 5, 1, (e) => [e[0] * (1 + 0.07 * (1 - smooth(-0.6, 0.3, e[1]))), e[1], e[2]]],
      [M(0, 3.68, 1.02, 0.1), [0.74, 0.55, 0.52], pale, 4, 1, null],
      ...[-1, 1].flatMap((s) => [
        [M(s * 1.22, 5.02, -0.18, -0.1, s * 0.2, s * -0.5), [0.6, 0.6, 0.3], base, 3, 1, null],
        [along([s * 1.25, 2.95, 0.05], [s * 2.1, 1.25, 1.1]), [0.56, 1.28, 0.6], base, 3, 3, (e) => { const k = 0.88 + 0.16 * smooth(0.6, -0.7, -e[1]); return [e[0] * k, e[1], e[2] * k]; }],
        [along([s * 0.8, 0.72, 0.1], [s * 1.5, 0.74, 2.45]), [0.7, 1.7, 0.7], base, 3, 3, (e) => { const k = 0.9 + 0.16 * smooth(-0.2, 0.7, e[1]); return [e[0] * k, e[1] > 0.72 ? 0.72 + (e[1] - 0.72) * 0.3 : e[1], e[2] * k]; }]]),
    ];
    const pads = [[M(0, 1.66, 0.34), [1.12, 1.24, 0.95], pale, 3, 0, null], ...[-1, 1].flatMap((s) => [[M(s * 1.17, 4.99, 0.09, -0.1, s * 0.2, s * -0.5), [0.4, 0.4, 0.2], pale, 2, 0, null]])];
    const own = new Map(), ownS = new Map();   // delnummer i nettet → plass i lista (til skyggen mellom delene)
    [...parts, ...pads].forEach(([m, r, c, n0, n1, fn], i) => { A.add(ell(...r.map((x) => x + 0.05), n0, fn), { m, c: mul(c, 0.94), uv: fz }); own.set(A.part, i); if (n1) { S.add(ell(...r.map((x) => x + 0.1), n0, fn), { m, c: mul(c, 1.02), uv: fz, a: 1.45 }); ownS.set(S.part, i); } });
    const occ = parts.map(([m, r], i) => { const e = m.elements, big = r[1] > 1.1 && r[0] < 1; return big ? [-0.5, 0.5].map((q) => ({ c: [e[12] + e[4] * r[1] * q, e[13] + e[5] * r[1] * q, e[14] + e[6] * r[1] * q], r: r[0], i })) : [{ c: [e[12], e[13], e[14]], r: (r[0] + r[1] + r[2]) / 3 * 0.96, i }]; }).flat();
    // skygge mellom kroppsdelene (egne skall teller som samme del)
    const shade = (acc, k, mine) => acc.each((p, n, tag) => { const me = mine ? mine.get(tag) : -1; let s = 1; for (const o of occ) { if (o.i === me || (me >= parts.length && o.i < 2) || (me === 2 && o.i === 1) || (me > 2 && !((me - 3) % 3) && o.i === 1)) continue; const d = [o.c[0] - p[0], o.c[1] - p[1], o.c[2] - p[2]], l = hypot(...d) || 1, f = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l; s *= 1 - k * clamp(f * 0.8 + 0.15) * clamp((o.r * o.r) / (l * l)) ** 1.5; } return [s ** 0.8, s, s * mix(0.85, 1, s)]; });
    shade(A, 0.75, own); shade(S, 0.75, ownS); A.ground(0, 1.3, 0.5); S.ground(0, 1.3, 0.5);
    // ansikt
    const E0 = [0, 4.05, -0.1], onHead = (x, y) => { const q = 1 - (x / 1.62) ** 2 - ((y - 4.05) / 1.38) ** 2; return [x, y, -0.1 + 1.34 * sqrt(max(0, q))]; }, nH = (p) => [(p[0] - E0[0]) / 2.6, (p[1] - E0[1]) / 1.9, (p[2] - E0[2]) / 1.8];
    for (const s of [-1, 1]) { const p = onHead(s * 0.66, 4.42), n = nH(p), q = p.map((x, i) => x + n[i] * 0.11), m = face(q, n);
      D.add(lathe([[0.25, -0.07], [0.27, 0.02], [0.23, 0.09], [0.17, 0.06], [0, 0.05]], 12), { m: m.clone().multiply(M(0, 0, 0, PI / 2)), c: rgb(0x2a1710), uv: 'gloss', open: true });
      for (const r of [0.78, -0.78]) D.add(rbox(0.045, 0.2, 0.05, 0.02, 0), { m: m.clone().multiply(M(0, 0, 0.07, 0, 0, r)), c: rgb(0xe9cf9a), uv: 'satin' });
      D.add(dot(0.05, 0.02), { m: m.clone().multiply(M(0.1, 0.13, 0.1, PI / 2)), c: [1, 1, 1], uv: 'gloss' });
      const bz = (x, y, r) => { const q2 = onHead(x, y); return [x, y, q2[2] + 0.13, r]; }; D.add(sweep([bz(s * 0.42, 4.84, 0.045), bz(s * 0.66, 4.92, 0.055), bz(s * 0.9, 4.8, 0.045)], { seg: 4, n: 1 }), { c: rgb(0x6b3c1c), uv: 'satin' }); }
    D.add(ell(0.28, 0.2, 0.17, 2, (e) => [e[0] * (1 + 0.28 * e[1]), e[1], e[2]]), { m: M(0, 3.99, 1.53, -0.25), c: rgb(0x2a1710), uv: 'satin' });
    D.add(sweep([[0, 3.82, 1.63, 0.03], [0, 3.58, 1.64, 0.03]], { seg: 4, n: 1 }), { c: rgb(0x3a2115), uv: 'satin' });
    D.add(sweep([[-0.34, 3.62, 1.5, 0.03], [-0.18, 3.5, 1.57, 0.032], [0, 3.58, 1.64, 0.032], [0.18, 3.5, 1.57, 0.032], [0.34, 3.62, 1.5, 0.03]], { seg: 3, n: 2 }), { c: rgb(0x3a2115), uv: 'satin' });
    // sømmer: små sting midt på hode og mage
    const st = (p, n, up, w = 0.16, c = 0x6b3c1c) => D.add(rbox(w, 0.045, 0.05, 0.022, 0), { m: face(p, n, up), c: rgb(c), uv: 'satin' });
    for (let i = 0; i < 4; i++) { const a = 0.62 + i * 0.13, y = 4.05 + sin(a) * 1.52, z = -0.1 + cos(a) * 1.48; st([0, y, z], [0, sin(a), cos(a)], [0, cos(a), -sin(a)]); }
    for (let i = 0; i < 6; i++) { const a = -0.45 + i * 0.2; st([0, 1.66 + sin(a) * 1.27, 0.34 + cos(a) * 0.975], [0, sin(a) * 0.8, cos(a)], [0, cos(a), -sin(a)], 0.15); }
    // føtter: såle i lyst tøy med tær
    for (const s of [-1, 1]) { const m = along([s * 0.8, 0.72, 0.1], [s * 1.5, 0.74, 2.45]); D.add(lathe([[0.5, 0], [0.5, 0.07], [0.4, 0.12], [0, 0.13]], 13), { m: m.clone().multiply(M(0, 1.36, 0)), c: pale, uv: 'satin' }); for (const q of [-1, 0, 1]) D.add(dot(0.12, 0.05, 6), { m: m.clone().multiply(M(q * 0.27, 1.48, 0.24 - abs(q) * 0.08)), c: rgb(0xc98a6a), uv: 'satin' }); D.add(dot(0.21, 0.05, 9), { m: m.clone().multiply(M(0, 1.485, -0.14)), c: rgb(0xc98a6a), uv: 'satin' }); }
    // lapp på magen
    { const m = face([0.66, 2.05, 1.13], [0.52, 0.2, 0.84]).multiply(M(0, 0, 0, 0, 0, 0.18)); D.add(rbox(0.66, 0.62, 0.09, 0.04, 0), { m, c: rgb(0x4f83bd), uv: 'CLOTH' }); for (let i = 0; i < 6; i++) { const e = i >> 1, t = (i & 1 ? 1 : -1) * 0.16, h = [[t, 0.3], [0.32, t], [t, -0.3]][e]; D.add(rbox(0.035, 0.12, 0.035, 0.015, 0), { m: m.clone().multiply(M(h[0], h[1], 0.05, 0, 0, e === 1 ? PI / 2 : 0)), c: COL.cream, uv: 'satin' }); } }
    // sløyfe
    const red = (p, n) => mul(COL.red, 0.72 + 0.34 * clamp(n[1] * 0.5 + 0.5));
    D.add(lathe([[1.1, 2.7], [1.27, 2.78], [1.27, 2.94], [1.1, 3.02]], 13), { m: M(0, 0, -0.18), c: red, uv: 'satin' });
    for (const s of [-1, 1]) { D.add(ell(0.5, 0.36, 0.17, 3, (e) => { const t = smooth(-1, 0.5, e[0]); return [e[0], e[1] * (0.25 + 0.85 * t), e[2] * (0.5 + 0.6 * t) * (1 - 0.35 * cos(e[1] * 7) * t)]; }), { m: M(s * 0.52, 2.84, 1.2, 0, s > 0 ? 0.3 : PI - 0.3, 0.1), c: red, uv: 'CLOTH' }); D.add(rbox(0.28, 0.62, 0.07, 0.03, 0), { m: M(s * 0.26, 2.44, 1.25, -0.12, s * 0.2, s * 0.32), c: red, uv: 'CLOTH' }); }
    D.add(ell(0.19, 0.21, 0.16, 2), { m: M(0, 2.84, 1.27), c: red, uv: 'CLOTH' });
    shade(D, 0.5, null);
    // fyll boksen (begge nettene får samme flytting)
    const ry = M(0, 0, 0, 0, 1.05); for (const X of [A, S, D]) X.apply(ry);
    const [a0, a1] = S.bounds(), [d0, d1] = D.bounds(), lo = a0.map((x, i) => min(x, d0[i])), hi = a1.map((x, i) => max(x, d1[i])), [L, H] = half([sx, sy, sz]), s = lo.map((x, i) => (H[i] - L[i]) / (hi[i] - x)), m = new T.Matrix4().makeScale(...s).setPosition(...lo.map((x, i) => L[i] - x * s[i])); for (const X of [A, S, D]) X.apply(m);
    const g = new T.Group(); g.add(A.mesh(mat(T, 'fuzz')), furMesh(S.mesh(mat(T, 'fur'))), D.mesh(mat(T, 'atlas'), false)); return g;
  },

  viskelar(T, [sx, sy, sz], col) {                                    // viskelær: slitt gummi i papirhylse
    const A = new Acc(T), { M } = kit(T), pink = mixC(col, rgb(0xee8fa4), 0.5);
    const wear = ([x, y, z]) => { const t = smooth(0.35, 1, x / (sx / 2)); return [x - 0.07 * t * (y / sy + 0.5) * (1 + z / sz), y - 0.07 * t * t * (y > 0 ? 1 : 0) * (0.6 + 0.8 * (z / sz + 0.5)), z]; };
    A.add(rbox(sx, sy * 0.965, sz * 0.97, 0.15, 2, { fn: wear }), { c: (p) => mixC(pink, rgb(0x8d7f86), 0.55 * smooth(0.72, 1, p[0] / (sx / 2)) * (0.6 + 0.4 * sin(p[2] * 9 + p[1] * 7))), uv: 'RUB' });
    const sl = rbox(sx * 0.56, sy, sz, 0.075, 1, { skip: ['+x', '-x'] }); A.add(sl, { m: M(-sx * 0.12), c: (p) => mul([1, 1, 1], abs(p[0]) > sx * 0.25 ? 0.9 : 1), uv: 'SLEEVE' });
    A.ground(-sy / 2, sy * 0.5, 0.35); fit(A, ...half([sx, sy, sz])); const g = new T.Group(); g.add(A.mesh(mat(T, 'atlas'))); return g;
  },

  ball(T, s, col) {                                                   // blank gummiball: skarpe malte striper, svak støpesøm og ventil
    const A = new Acc(T), { M, face } = kit(T), r = min(...s) / 2, tilt = M(0, 0, 0, 0.42, 0.3, -0.5), lines = [-PI / 2, -0.98, -0.9, -0.34, -0.26, 0.26, 0.34, 0.9, 0.98, PI / 2], cs = [rgb(0x2f6fc0), COL.white, col, COL.gold, COL.white, COL.gold, col, COL.white, rgb(0x2f6fc0)], seg = 30, st = [3, 1, 3, 1, 1, 1, 3, 1, 3];
    cs.forEach((c, k) => { const a = lines[k], b = lines[k + 1], g = { p: [], n: [], uv: [], f: [] }; for (let j = 0; j <= st[k]; j++) for (let i = 0; i <= seg; i++) { const la = mix(a, b, j / st[k]), lo = (i / seg) * TAU, n = [cos(la) * cos(lo), sin(la), -cos(la) * sin(lo)]; g.p.push(n.map((x) => x * r)); g.n.push(n); g.uv.push([0, 0]); } grid(g.f, 0, seg, st[k], false); g.f = g.f.filter(([x, y, z]) => tri(g, x, y, z)); A.add(g, { m: tilt, c }); });
    const v = [0, sin(1.28), cos(1.28)].map((x) => x * r * 0.988), m = tilt.clone().multiply(face(v, v, [0, 0, 1])).multiply(M(0, 0, 0, PI / 2));
    A.add(lathe([[0.2, 0], [0.19, 0.022], [0.15, 0.024], [0.13, 0.008], [0.1, 0.008], [0.085, 0.02], [0.04, 0.02], [0.03, 0], [0, -0.01]], 9), { m, c: (p) => mul(COL.white, hypot(p[0], p[2]) < 0.045 ? 0.1 : p[1] < 0.012 ? 0.6 : 0.95) });
    A.each((p, n) => 0.8 + 0.2 * smooth(-1, 0.1, n[1])); const g = new T.Group(); g.add(A.mesh(mat(T, 'ball'))); return g;
  },

  bokstav_m(T, [sx, sy, sz]) {                                        // trekloss: malt ramme, innfelt felt med bokstav på alle sider
    const A = new Acc(T); A.add(rbox(sx, sy, sz, 0.15, 1), { c: (p, n) => { const e = [abs(p[0]) / sx, abs(p[1]) / sy, abs(p[2]) / sz].sort((a, b) => b - a), w = smooth(0.468, 0.492, e[1]); return mixC([1, 1, 1], [1.32, 1.12, 0.72], w); }, uv: 'M' });
    A.ground(-sy / 2, 0.9, 0.3); const g = new T.Group(); g.add(A.mesh(mat(T, 'atlas'))); return g;
  },

  // R476, Badet: farget flaske med etikett. pumpe: spissen peker mot +x, ellers skrukork
  saapepumpe: (T, s) => flaske(T, s, 0x6fb8a8, 0xf4ead0, 0xf4ead0, true), munnskyll: (T, s) => flaske(T, s, 0x4f9fc4, 0xf0c058, 0xf0b040), flaske_gronn: (T, s) => flaske(T, s, 0x7cc06a, 0xf4ead0, 0xfaf6ea), flaske_hvit: (T, s) => flaske(T, s, 0x2f6f96, 0xf4ead0, 0xf0b040), dusjsaape: (T, s) => flaske(T, s, 0xe8785a, 0xf4ead0, 0xfaf6ea),
  tannkrem(T, [sx, sy, sz]) {                                         // tube som står på korken, flatklemt øverst
    const A = new Acc(T), r = sx / 2, y = -sy / 2, body = lathe([[r * 0.7, y + sy * 0.2], [r, y + sy * 0.26], ...[0.365, 0.375, 0.625, 0.635, 0.9].map((k) => [r, y + sy * k]), [r, y + sy]], 18); body.p = body.p.map(([x, yy, z]) => [x * (1 + 0.1 * smooth(0, 1, (yy / sy + 0.5))), yy, z * (1 - 0.86 * smooth(0.25, 1, yy / sy + 0.5))]);
    A.add(body, { c: (p) => (p[1] > sy * 0.45 ? rgb(0xf4ead0) : abs(p[1]) < sy * 0.13 ? rgb(0xf8f2e2) : rgb(0xd8483a)), uv: 'satin', open: true }); A.add(lathe([[r * 0.78, y], [r * 0.82, y + 0.05], [r * 0.74, y + sy * 0.2], [0, y + sy * 0.205]], 16), { c: COL.white, uv: 'gloss' });
    A.add(rbox(sx, sy * 0.1, sz * 0.16, 0.04, 1), { m: kit(T).M(0, sy * 0.45), c: rgb(0xf4ead0), uv: 'satin' }); A.ground(y, sy * 0.3, 0.3); fit(A, ...half([sx, sy, sz])); const g = new T.Group(); g.add(A.mesh(mat(T, 'atlas'))); return g;
  },
  toalettveske(T, [sx, sy, sz]) {                                     // korallrød veske: myk kropp, messingglidelås og reim
    const A = new Acc(T), { M } = kit(T), col = rgb(0xe0644c), sew = rgb(0xf4ead0), h = sy * 0.9;
    A.add(rbox(sx, h, sz, 0.45, 3, { fn: ([x, y, z]) => { const t = y / h + 0.5, k = 1 - 0.3 * smooth(0.45, 1, t); return [x * k, y + 0.06 * sin(z * 2.1) * t, z * (1 - 0.06 * smooth(0.5, 1, t))]; } }), { m: M(0, -sy * 0.05), c: (p, n) => mul(col, 0.86 + 0.14 * n[1]), uv: 'rubber' });
    A.add(sweep([[0, h * 0.42, -sz * 0.42, 0.07], [0, h * 0.45, 0, 0.07], [0, h * 0.42, sz * 0.42, 0.07]], { seg: 6, n: 4, ref: [1, 0, 0] }), { c: COL.gold, uv: 'brass' }); A.add(rbox(0.1, 0.07, 0.34, 0.03, 1), { m: M(0.16, h * 0.46, sz * 0.3, 0, 0.5), c: COL.gold, uv: 'brass' });
    for (const s of [-1, 1]) A.add(sweep([[s * sx * 0.47, -h * 0.2, -sz * 0.43, 0.035], [s * sx * 0.5, -h * 0.2, 0, 0.035], [s * sx * 0.47, -h * 0.2, sz * 0.43, 0.035]], { seg: 4, n: 3 }), { c: sew, uv: 'satin' });
    A.ground(-sy / 2, sy * 0.5, 0.4); fit(A, ...half([sx, sy, sz])); const g = new T.Group(); g.add(A.mesh(mat(T, 'atlas'))); return g;
  },

  leke_bil(T, [sx, sy, sz], col) {                                    // rund liten buss: taket er flatt (han står på det). To meshes: blank lakk, og resten
    const A = new Acc(T), D = new Acc(T), { M, face } = kit(T), L = sx, W = sz, r = min(sy * 0.26, sx * 0.14, sz * 0.3), xs = [-sx * 0.3, sx * 0.3], wy = -sy / 2 + r, top = sy / 2, belt = top - sy * 0.42, bot = -sy / 2 + r * 0.42, cream = rgb(0xfbf1d8), bw = W * 0.955, bl = L * 0.955;
    const taper = (y) => 1 - 0.05 * clamp((y - belt) / (top - belt)), slant = (y) => 0.1 * clamp((y - belt) / (top - belt));
    const shape = (oy) => ([x, y, z]) => { const Y = y + oy, k = x > 0 ? slant(Y) * 1.5 : slant(Y) * 0.6, e = (z / (bw / 2)) ** 2, f = smooth(0.75, 1, abs(x) / (bl / 2)); return [x - Math.sign(x) * smooth(0.3, 1, abs(x) / (bl / 2)) * k - Math.sign(x) * 0.1 * f * e, y, z * taper(Y)]; };
    const lo = belt - bot, up = top - belt;
    A.add(rbox(bl, lo, bw, 0.2, 2, { skip: ['+y'], fn: shape((bot + belt) / 2) }), { m: M(0, (bot + belt) / 2), c: (p, n) => mul(col, n[1] < -0.5 ? 0.25 : 1), uv: 'paint', open: true });
    A.add(rbox(bl, up + 0.24, bw, 0.24, 2, { skip: ['-y'], fn: ([x, y, z]) => shape(top - (up + 0.24) / 2)([x, y, z]) }), { m: M(0, top - (up + 0.24) / 2), c: cream, uv: 'paint', open: true });
    // pynteliste rundt beltet og V foran
    { const sh = shape(0), pts = []; for (let i = 0; i < 12; i++) { const c4 = floor(i / 3), a = (c4 + (i % 3) / 2) * PI / 2, sx2 = c4 === 0 || c4 === 3 ? 1 : -1, sz2 = c4 < 2 ? 1 : -1, p = sh([sx2 * (bl / 2 - 0.2) + cos(a) * 0.205, belt, sz2 * (bw / 2 - 0.2) + sin(a) * 0.205]); pts.push([...p, 0.04, 0.05]); } A.add(sweep(pts, { closed: true, seg: 5, n: 1, ref: [0, 1, 0] }), { c: COL.white, uv: 'paint' }); }
    // takribber (bitte små), skjermer over hjulene
    for (const z of [-0.5, 0, 0.5]) A.add(rbox(L * 0.66, 0.03, 0.1, 0.014, 0), { m: M(-0.08, top - 0.005, z * W * 0.5), c: mul(cream, 0.96), uv: 'paint' });
    for (const s of [-1, 1]) for (const x of xs) { const pts = []; for (let i = 0; i <= 6; i++) { const a = -0.1 + (i / 6) * (PI + 0.2); pts.push([x + cos(a) * r * 1.16, wy + sin(a) * r * 1.16, s * (bw / 2 - 0.01), 0.07, 0.07]); } A.add(sweep(pts, { seg: 4, n: 1 }), { c: mul(col, 0.92), uv: 'paint' }); const arch = lathe([[r * 1.14, 0], [0, 0]], 14); arch.p = arch.p.map(([a, y, z]) => [a, y, s > 0 ? min(z, r * 0.85) : max(z, -r * 0.85)]); D.add(arch, { m: M(x, wy, s * (bw / 2 + 0.006), s * PI / 2), c: rgb(0x0d0e11), uv: 'rubber', open: true }); }
    // hjul: avrundet dekk med spor, kremfelg og kromkapsel
    for (const s of [-1, 1]) for (const x of xs) { const m = M(x, wy, s * (W / 2 - 0.13), s * PI / 2); D.add(lathe([[r * 0.98, -0.1], [r, 0.05], [r * 0.93, 0.15], [r * 0.62, 0.15]], 16), { m, c: rgb(0x24262b), uv: 'rubber', open: true }); D.add(lathe([[r * 0.64, 0.15], [r * 0.5, 0.09], [r * 0.26, 0.14], [0, 0.17]], 13), { m, c: (p) => (hypot(p[0], p[2]) < r * 0.31 ? COL.steel : COL.cream), uv: 'paint', open: true }); }
    // vinduer med gummilist
    const win = (w, h, m) => { D.add(rbox(w + 0.08, h + 0.08, 0.05, 0, 0, { skip: ['-z'] }), { m, uv: 'GLASS', open: true }); };
    const wyy = belt + up * 0.46, wh = up * 0.56, zt = (bw / 2) * taper(wyy) + 0.004, lean = 0.05 * (bw / 2) / up;
    for (const s of [-1, 1]) for (const [x, w] of [[-1.42, 0.86], [-0.37, 0.86], [0.68, 0.86], [1.52, 0.5]]) win(w * L / 4.8, wh, face([x * L / 4.8, wyy, s * zt], [0, lean, s]));
    for (const s of [-1, 1]) win(W * 0.36, wh * 1.02, face([bl / 2 - slant(wyy) * 1.5 - 0.066, wyy, s * W * 0.205], [1, 0.15 / up, 0]));
    win(W * 0.55, wh * 0.9, face([-bl / 2 + slant(wyy) * 0.6 + 0.052, wyy, 0], [-1, 0.07, 0]));
    // dører, håndtak
    for (const s of [-1, 1]) { for (const x of [0.17, 1.2]) D.add(rbox(0.025, lo * 0.72, 0.02, 0.008, 0), { m: M(x * L / 4.8, belt - lo * 0.42, s * (bw / 2 + 0.001)), c: mul(col, 0.22), uv: 'satin' }); D.add(rbox(0.24, 0.06, 0.06, 0.025, 0), { m: M(0.38 * L / 4.8, belt - 0.16, s * (bw / 2 + 0.02)), c: COL.steel, uv: 'metal' }); }
    // front: lykter, smil, skilt, støtfangere, baklys
    const fx = bl / 2 - 0.05; for (const s of [-1, 1]) { const m = M(fx, belt - lo * 0.36, s * W * 0.31, 0, 0, -PI / 2); D.add(lathe([[0.27, -0.03], [0.28, 0.07], [0.22, 0.08]], 13), { m, c: COL.steel, uv: 'metal', open: true }); D.add(lathe([[0.225, 0.05], [0.14, 0.125], [0, 0.15]], 12), { m, c: rgb(0xfff3c4), uv: 'gloss' }); D.add(ell(0.05, 0.085, 0.085, 1), { m: M(fx + 0.05, belt - lo * 0.1, s * W * 0.33), c: rgb(0xff9d2e), uv: 'gloss' }); D.add(rbox(0.14, 0.24, 0.13, 0.03, 0), { m: M(-bl / 2 + 0.07, belt - lo * 0.38, s * W * 0.325), c: rgb(0xe2291f), uv: 'gloss' }); }
    D.add(sweep([[fx + 0.07, belt - lo * 0.34, -W * 0.16, 0.035], [fx + 0.075, belt - lo * 0.5, 0, 0.05], [fx + 0.07, belt - lo * 0.34, W * 0.16, 0.035]], { seg: 5, n: 2 }), { c: COL.steel, uv: 'metal' });
    for (const s of [-1, 1]) { const X = s * (L / 2 - 0.09), y = bot + 0.1; D.add(sweep([[X - s * 0.3, y, -W * 0.475, 0.085, 0.05], [X - s * 0.06, y, -W * 0.42, 0.095, 0.06], [X, y, 0, 0.095, 0.06], [X - s * 0.06, y, W * 0.42, 0.095, 0.06], [X - s * 0.3, y, W * 0.475, 0.085, 0.05]], { seg: 6, n: 1, ref: [1, 0, 0] }), { c: COL.steel, uv: 'metal' }); }
    D.add(rbox(0.5, 0.2, 0.05, 0.012, 0), { m: face([L / 2 - 0.02, bot + 0.1, 0], [1, 0, 0]), uv: 'PLATE' });
    const ao = (X) => X.ground(-sy / 2, sy * 0.42, 0.55); ao(A); ao(D);
    const g = new T.Group(), car = new T.Group(); car.add(A.mesh(mat(T, 'car')), D.mesh(mat(T, 'atlas'))); g.add(car); return g;
  },

  leke_robot(T, [sx, sy, sz], col) {                                  // opptrekksrobot av blikk. Leddene er de samme som før: body, arms, key, feet
    const { M, face } = kit(T), g = new T.Group(), root = new T.Group(), body = new T.Group(); root.position.y = -sy / 2; g.add(root); const mt = mat(T, 'atlas'), legH = sy * 0.2, bodyH = sy * 0.42, bw = sx * 0.8, bd = sz * 0.78, hw = bw * 0.78, hh = sy * 0.3, hy = bodyH + 0.09 + hh / 2, hd = bd * 0.86, blue = mixC(col, rgb(0x2f78d8), 0.3), lt = rgb(0xdfe4ea), red = rgb(0xd8443a);
    body.position.y = legH; root.add(body);
    const A = new Acc(T);
    A.add(rbox(bw, bodyH, bd, 0.055, 1), { m: M(0, bodyH / 2), c: blue, uv: 'TIN' });
    for (const y of [0.09, bodyH - 0.09]) A.add(rbox(bw + 0.008, 0.07, bd + 0.008, 0.03, 0, { skip: ['+y', '-y'] }), { m: M(0, y), c: lt, uv: 'metal' });
    A.add(rbox(bw * 0.72, bodyH * 0.6, 0.05, 0.02, 0), { m: M(0, bodyH * 0.5, bd / 2 + 0.012), uv: 'CHEST' });
    const riv = (x, y, z, rx = 0, ry = 0) => A.add(dot(0.04, 0.028, 5), { m: M(x, y, z, rx, 0, ry), c: lt, uv: 'metal' });
    for (const s of [-1, 1]) for (const y of [0.25, 0.55, 0.85]) { riv(s * bw * 0.43, y * bodyH + 0.03, bd / 2, PI / 2); riv(s * bw / 2, y * bodyH + 0.03, bd * 0.38, 0, -s * PI / 2); }
    A.add(lathe([[0.3, bodyH - 0.02], [0.25, bodyH + 0.04], [0.25, bodyH + 0.12]], 10), { c: lt, uv: 'metal', open: true });
    // hode
    A.add(rbox(hw, hh, hd, 0.15, 1), { m: M(0, hy), c: lt, uv: 'TIN' }); A.add(rbox(hw * 0.84, hh * 0.68, 0.05, 0.022, 0), { m: M(0, hy + 0.01, hd / 2 + 0.006), c: blue, uv: 'TIN' });
    for (const s of [-1, 1]) { const m = M(s * hw * 0.21, hy + hh * 0.11, hd / 2 + 0.03, PI / 2); A.add(lathe([[0.165, 0], [0.165, 0.05], [0.13, 0.06], [0.125, 0.045]], 12), { m, c: lt, uv: 'metal', open: true }); A.add(lathe([[0.13, 0.03], [0.085, 0.068], [0, 0.08]], 12), { m, c: rgb(0xffe28a), uv: 'gloss', open: true }); A.add(lathe([[0.066, 0.06], [0.05, 0.088], [0, 0.096]], 8), { m: M(s * hw * 0.21 - s * 0.02, hy + hh * 0.11, hd / 2 + 0.03, PI / 2), c: rgb(0x191c22), uv: 'gloss', open: true }); A.add(ell(0.02, 0.02, 0.012, 1), { m: M(s * hw * 0.21 - s * 0.02 + 0.022, hy + hh * 0.11 + 0.028, hd / 2 + 0.13), c: [1.2, 1.2, 1.2], uv: 'gloss' }); }
    A.add(rbox(hw * 0.5, 0.11, 0.04, 0.018, 0), { m: M(0, hy - hh * 0.22, hd / 2 + 0.03), c: rgb(0x23272e), uv: 'satin' }); for (let i = -1; i <= 1; i++) A.add(rbox(0.03, 0.1, 0.04, 0.012, 0), { m: M(i * hw * 0.125, hy - hh * 0.22, hd / 2 + 0.042), c: lt, uv: 'metal' });
    for (const s of [-1, 1]) { A.add(lathe([[0.16, 0], [0.15, 0.05], [0.07, 0.11], [0, 0.13]], 10), { m: M(s * hw / 2, hy, 0, 0, 0, -s * PI / 2), c: red, uv: 'paint' }); A.add(lathe([[0.018, 0], [0.016, sy - legH - hy - 0.06]], 5), { m: M(s * (hw / 2 + 0.085), hy), c: lt, uv: 'metal', open: true }); A.add(ell(0.055, 0.055, 0.055, 2), { m: M(s * (hw / 2 + 0.085), sy - legH - 0.055), c: red, uv: 'gloss' }); }
    A.ground(-0.05, 0.8, 0.32); A.each((p, n) => 1 - 0.45 * clamp(1 - abs(p[1] - bodyH - 0.05) / 0.16) * clamp(1 - abs(n[1]) * 0.2)); body.add(A.mesh(mt));
    const arms = [], ax = bw / 2 + 0.03; for (const s of [-1, 1]) { const arm = new T.Group(), R = new Acc(T); arm.position.set(s * ax, bodyH * 0.85, 0); const out = sx / 2 - ax; R.add(lathe([[0.15, 0], [0.14, 0.06], [0, 0.1]], 10), { m: M(0, 0, 0, 0, 0, -s * PI / 2), c: red, uv: 'paint', open: true });
      const prof = []; for (let i = 0; i < 4; i++) prof.push([0.058, -0.64 + i * 0.155], [0.088, -0.565 + i * 0.155]); R.add(lathe(prof, 7), { m: M(s * (out - 0.09), 0.03), c: rgb(0x6d757f), uv: 'metal', open: true });
      const y = -0.66; R.add(lathe([[0, -0.03], [0.09, -0.02], [0.09, 0.05], [0, 0.06]], 7), { m: M(s * (out - 0.09), y + 0.02), c: red, uv: 'paint' }); for (const q of [-1, 1]) R.add(sweep([[s * (out - 0.09), y - 0.01, q * 0.05, 0.035], [s * (out - 0.09), y - 0.1, q * 0.13, 0.036], [s * (out - 0.09), y - 0.21, q * 0.06, 0.026]], { seg: 4, n: 1, ref: [1, 0, 0] }), { c: red, uv: 'paint' });
      R.ground(-0.95, 1.1, 0.2); arm.add(R.mesh(mt)); body.add(arm); arms.push(arm); }
    const key = new T.Group(), K = new Acc(T); key.position.set(0, bodyH * 0.6, -bd / 2 - 0.02); const kz = -(sz / 2 - bd / 2 - 0.02) + 0.045; K.add(lathe([[0.1, 0], [0.1, 0.03], [0.045, 0.04], [0.04, -kz]], 6), { m: M(0, 0, 0.01, -PI / 2), c: COL.gold, uv: 'brass', open: true });
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; pts.push([s * (0.235 + cos(a) * 0.165), sin(a) * 0.15, kz, 0.044]); } K.add(sweep(pts, { closed: true, seg: 5, n: 1 }), { c: COL.gold, uv: 'brass' }); } K.add(ell(0.08, 0.08, 0.045, 2), { m: M(0, 0, kz), c: COL.gold, uv: 'brass' }); key.add(K.mesh(mt, false)); body.add(key);
    const feet = []; for (const s of [-1, 1]) { const foot = new T.Group(), F = new Acc(T); foot.position.set(s * bw * 0.25, legH, 0); F.add(lathe([[0.13, -legH + 0.15], [0.13, 0.02]], 10), { c: rgb(0x6d757f), uv: 'metal', open: true }); const z0 = -bd * 0.42, z1 = sz / 2; F.add(rbox(bw * 0.42, legH * 0.62, z1 - z0, 0.12, 1, { fn: ([x, y, z]) => [x * (1 - 0.12 * smooth(0, 1, z / (z1 - z0) + 0.5) * 0), y > 0 ? y * (1 - 0.45 * smooth(0.1, 0.5, z / (z1 - z0))) : y, z] }), { m: M(0, -legH + legH * 0.31, (z0 + z1) / 2), c: red, uv: 'paint' }); F.add(rbox(bw * 0.44, 0.07, z1 - z0, 0.03, 0), { m: M(0, -legH + 0.035, (z0 + z1) / 2), c: rgb(0x2b2f36), uv: 'rubber' }); F.ground(-legH, legH, 0.3); foot.add(F.mesh(mt)); root.add(foot); feet.push(foot); }
    g.userData.toy = { body, arms, key, feet }; return g;
  },

  leke_tennisball(T, s, col) {                                        // tennisball: filt (tett flate, rolig) og én sammenhengende, innsunket søm
    const A = new Acc(T), r = min(...s) / 2, g = new T.Group(), ball = new T.Group(), c = mixC(col, rgb(0xd0e43a), 0.5), fz = { k: 0.8 };
    const dist = (e) => { let m = 9; for (let i = 0; i < 96; i++) { const t = (i / 96) * TAU, d = hypot(e[0] - 0.75 * cos(t) - 0.25 * cos(3 * t), e[1] - 0.75 * sin(t) + 0.25 * sin(3 * t), e[2] - 0.866 * sin(2 * t)); if (d < m) m = d; } return m; };
    const tone = (k) => (p) => { const l = hypot(...p), d = dist(p.map((x) => x / l)); return mul(c, k * (0.62 + 0.38 * smooth(0.06, 0.2, d))); };
    A.add(ell(r * 0.985, r * 0.985, r * 0.985, 8), { c: tone(1.02), uv: fz });
    // sømmen: flatt bånd på kuleflaten
    const S = { p: [], n: [], uv: [], f: [] }, N = 48, at = (t) => [0.75 * cos(t) + 0.25 * cos(3 * t), 0.75 * sin(t) - 0.25 * sin(3 * t), 0.8660254 * sin(2 * t)];
    for (let i = 0; i <= N; i++) { const t = (i / N) * TAU, e = at(t), e2 = at(t + 1e-3), d = [e2[0] - e[0], e2[1] - e[1], e2[2] - e[2]], l = hypot(...d), u = d.map((x) => x / l), w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]]; for (let j = 0; j < 4; j++) { const o = [-0.06, -0.035, 0.035, 0.06][j], h = [0.97, 1, 1, 0.97][j], b = e.map((x, k) => x + w[k] * o), bl = hypot(...b), nn = e.map((x, k) => x + w[k] * [-0.9, -0.25, 0.25, 0.9][j]), nl = hypot(...nn); S.p.push(b.map((x) => (x / bl) * r * h)); S.n.push(nn.map((x) => x / nl)); S.uv.push([0.02 * j, i * 0.02]); } }
    grid(S.f, 0, 3, N, false); { const [a, b, d] = S.f[0], A0 = S.p[a], u = S.p[b].map((x, i) => x - A0[i]), v = S.p[d].map((x, i) => x - A0[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * A0[0] + n[1] * A0[1] + n[2] * A0[2] < 0) S.f = S.f.map(([x, y, z]) => [x, z, y]); }
    A.add(S, { c: rgb(0xfdfbf0).map((x) => x * 1.25), uv: { k: 0.35 } });
    ball.add(A.mesh(Object.assign(mat(T, 'fuzz'), { normalScale: new T.Vector2(0.6, 0.6) }))); g.add(ball); g.userData.toy = { ball }; return g;
  },

  leke_hest(T, [sx, sy, sz], col) {                                   // gyngehest i malt tre: salen er toppen av boksen (han står der), hodet rager opp foran som før
    const A = new Acc(T), { M, face } = kit(T), g = new T.Group(), inner = new T.Group(), pivot = new T.Group(), long = sx >= sz, L = long ? sx : sz, W = long ? sz : sx, top = sy, wood = mixC(col, rgb(0xd79a58), 0.6), red = rgb(0xc8392f), cr = rgb(0xf8ecd0);
    pivot.position.y = -sy / 2; inner.add(pivot); const by = top - 0.775, tone = (c) => (p, n) => mul(c, 0.72 + 0.3 * clamp(0.5 + 0.5 * n[1]));
    // meier: malt, bøyd liste med tuppen opp, og tverrpinner
    const Rk = L * 0.72, rock = (x) => 0.1 + Rk - sqrt(Rk * Rk - x * x), teal = mixC(COL.teal, COL.navy, 0.25);
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const x = mix(-0.455, 0.455, i / 10) * L; pts.push([x, rock(x) + 0.02, s * W * 0.42, 0.115, 0.085]); } A.add(sweep(pts, { seg: 6, n: 1 }), { c: tone(teal), uv: 'paint' }); }
    for (const x of [-0.3, 0, 0.3]) A.add(sweep([[x * L, rock(x * L) + 0.13, -W * 0.42, 0.06], [x * L, rock(x * L) + 0.13, W * 0.42, 0.06]], { seg: 5, n: 1, ref: [1, 0, 0] }), { c: tone(wood), uv: 'satin' });
    // kropp i ett dreid stykke
    const body = sweep([[-1.3, by + 0.08, 0, 0.42, 0.4], [-1.12, by + 0.06, 0, 0.58, 0.54], [-0.72, by + 0.01, 0, 0.72, 0.66], [-0.1, by - 0.02, 0, 0.67, 0.61], [0.5, by + 0.02, 0, 0.7, 0.64], [0.86, by + 0.06, 0, 0.6, 0.55], [1.02, by + 0.08, 0, 0.44, 0.4]], { seg: 11, n: 1, capN: 2 }); A.add(body, { c: tone(wood), uv: 'WOOD' });
    // hals, hode med kjeve og mule
    A.add(sweep([[0.66, by + 0.1, 0, 0.52, 0.44], [0.98, by + 0.44, 0, 0.44, 0.34], [1.2, by + 0.72, 0, 0.36, 0.27], [1.34, by + 0.92, 0, 0.3, 0.24]], { seg: 9, n: 1 }), { c: tone(wood), uv: 'WOOD' });
    const H = [[1.2, by + 1.12, 0, 0.27, 0.24], [1.42, by + 1.07, 0, 0.33, 0.28], [1.7, by + 0.93, 0, 0.27, 0.225], [1.95, by + 0.8, 0, 0.22, 0.195], [2.12, by + 0.73, 0, 0.215, 0.2]]; A.add(sweep(H, { seg: 9, n: 1, capN: 2 }), { c: (p, n) => mul(mixC(wood, cr, smooth(1.9, 2.1, p[0])), 0.75 + 0.27 * clamp(0.5 + 0.5 * n[1])), uv: 'WOOD' });
    for (const s of [-1, 1]) { A.add(ell(0.085, 0.21, 0.065, 2, (e) => [e[0] * (1 - 0.5 * clamp(e[1])), e[1], e[2]]), { m: M(1.25, by + 1.41, s * 0.17, s * 0.25, 0, 0.2), c: tone(wood), uv: 'WOOD' });
      A.add(ell(0.09, 0.105, 0.05, 2), { m: M(1.5, by + 1.13, s * 0.25, s * -0.12), c: rgb(0x1b1210), uv: 'gloss' }); A.add(ell(0.022, 0.026, 0.012, 1), { m: M(1.53, by + 1.17, s * 0.298), c: [1, 1, 1], uv: 'gloss' }); 
      // malte prikker på låret
      for (const [x, y, r] of [[-0.98, 0.14, 0.1], [-0.76, 0.3, 0.075], [-0.74, 0.02, 0.065]]) { const z = sqrt(max(0.01, 1 - (y / 0.7) ** 2)) * (x < -0.9 ? 0.62 : 0.655); A.add(dot(r, 0.014), { m: face([x, by + y, s * z], [0, y * 1.1, s * z]).multiply(M(0, 0, 0, PI / 2)), c: cr, uv: 'paint' }); } }
    // hodelag og tøyler, håndtak tvers gjennom hodet
    const band = (x, y, a, r, rz) => { const pts = []; for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU; pts.push([x + sin(a) * cos(q) * r, y + cos(a) * cos(q) * r, sin(q) * rz, 0.045, 0.02]); } A.add(sweep(pts, { closed: true, seg: 3, n: 1, ref: [sin(a), cos(a), 0] }), { c: red, uv: 'satin' }); }; band(1.9, by + 0.83, 0.48, 0.245, 0.215); band(1.33, by + 1.1, -0.15, 0.33, 0.29);
    A.add(sweep([[1.36, by + 0.72, -0.56, 0.055], [1.36, by + 0.72, 0.56, 0.055]], { seg: 6, n: 1, ref: [1, 0, 0] }), { c: tone(red), uv: 'paint' }); for (const s of [-1, 1]) { A.add(ell(0.09, 0.09, 0.08, 2), { m: M(1.36, by + 0.72, s * 0.58), c: cr, uv: 'paint' }); A.add(sweep([[1.9, by + 0.72, s * 0.22, 0.022], [1.55, by + 0.36, s * 0.42, 0.022], [1.0, by + 0.34, s * 0.46, 0.022], [0.42, by + 0.72, s * 0.2, 0.022]], { seg: 3, n: 2 }), { c: red, uv: 'satin' }); }
    // man og hale: tvunnet garn
    const yarn = (pts, c = cr) => A.add(sweep(pts, { seg: 5, n: 2 }), { c: (p, n) => mul(c, 0.66 + 0.38 * clamp(0.5 + 0.5 * n[1]) + 0.05 * sin(p[1] * 40)), uv: 'rubber' });
    for (let i = 0; i < 4; i++) { const t = i / 3, x = mix(1.18, 0.6, t), y = by + mix(1.27, 0.72, t), s = i & 1 ? 1 : -1; yarn([[x + 0.06, y, 0, 0.13, 0.12], [x - 0.08, y + 0.02, s * 0.13, 0.16, 0.13], [x - 0.12, y - 0.2, s * 0.28, 0.12, 0.09], [x - 0.04, y - 0.44, s * 0.35, 0.04, 0.035]]); } yarn([[1.16, by + 1.36, 0, 0.11], [1.4, by + 1.43, 0.03, 0.11], [1.62, by + 1.3, 0.05, 0.04]]);
    for (const [dz, d] of [[0.07, 0], [-0.07, 0.12]]) yarn([[-1.36, by + 0.2, 0, 0.08], [-1.68 - d * 0.5, by + 0.22 - d, dz, 0.14, 0.12], [-1.9, by - 0.25 - d, dz * 1.5, 0.15, 0.12], [-1.86 + d, by - 0.72 - d, dz * 1.6, 0.045]]); A.add(lathe([[0.11, -0.06], [0.12, 0], [0.11, 0.06]], 8), { m: M(-1.46, by + 0.23, 0, 0, 0, PI / 2 - 0.1), c: red, uv: 'satin', open: true });
    // bein på skrå ned i meiene, høver
    for (const q of [-1, 1]) for (const s of [-1, 1]) { const x = q > 0 ? 0.66 : -0.88, X = q * L * 0.27, y = rock(X) + 0.15; A.add(sweep([[x, by - 0.14, s * 0.33, 0.3, 0.24], [mix(x, X, 0.5), mix(by, y, 0.52), s * mix(0.33, W * 0.42, 0.52), 0.175, 0.15], [X - 0.03, y + 0.26, s * W * 0.41, 0.115, 0.1]], { seg: 7, n: 1 }), { c: tone(wood), uv: 'WOOD' }); A.add(lathe([[0.17, 0], [0.12, 0.25], [0, 0.26]], 8), { m: M(X, y - 0.05, s * W * 0.415), c: rgb(0x4a2a18), uv: 'paint', open: true }); }
    // sal: teppe, sete som buer opp foran og bak, messingstifter, bukgjord
    const wrap = (x0, x1, a1, r, c, uv, thick, hi) => { const us = [0, 0.09, 0.0901, 0.5, 0.9099, 0.91, 1], vs = [0, 0.07, 0.0701, 0.25, 0.42, 0.58, 0.75, 0.9299, 0.93, 1], nu = us.length - 1, nv = vs.length - 1, sh = { p: [], n: null, uv: [], f: [] }; for (const o of [thick, 0]) { const b = sh.p.length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = us[i], v = vs[j], a = mix(-a1, a1, v), e = 1 - (o ? 0 : 0), rr = r + o * e + hi * (abs(u * 2 - 1) ** 3) * cos(a * 0.9) ** 2; sh.p.push([mix(x0, x1, u), by - 0.02 + cos(a) * rr * 1.04, sin(a) * rr * 0.97]); sh.uv.push([u, v]); } if (o) grid(sh.f, b, nu, nv, true); }
      const w = nu + 1, off = w * (nv + 1); for (const [k0, st2, cnt, fl] of [[0, 1, nu, 0], [nv * w, 1, nu, 1], [0, w, nv, 1], [nu, w, nv, 0]]) for (let i = 0; i < cnt; i++) { const a = k0 + i * st2, b2 = a + st2, e0 = sh.p.length; for (const q of [a, b2, a + off, b2 + off]) { sh.p.push(sh.p[q].map((x) => x)); sh.uv.push(sh.uv[q]); } fl ? sh.f.push([e0, e0 + 2, e0 + 1], [e0 + 1, e0 + 2, e0 + 3]) : sh.f.push([e0, e0 + 1, e0 + 2], [e0 + 1, e0 + 3, e0 + 2]); } sh.f = sh.f.filter(([a, b2, c2]) => { const d = (x, y) => hypot(...sh.p[x].map((v, k) => v - sh.p[y][k])) > 2e-3; return d(a, b2) && d(b2, c2) && d(a, c2); }); sh.n = weld(sh, true); A.add(sh, { c, uv, open: true }); };
    wrap(-0.62, 0.42, 1.7, 0.69, (p, n, u) => mul(u[1] < 0.07005 || u[1] > 0.92995 || u[0] < 0.09005 || u[0] > 0.90995 ? COL.gold : COL.navy, 0.8 + 0.3 * clamp(n[1])), 'CLOTH', 0.03, 0); wrap(-0.46, 0.28, 1.05, 0.715, (p, n) => mul(red, 0.72 + 0.38 * clamp(0.5 + 0.5 * n[1])), 'satin', 0.06, 0.035);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 0.95; A.add(dot(0.032, 0.024, 5), { m: face([mix(-0.38, 0.2, i / 2), by - 0.02 + cos(a) * 0.775 * 1.04, s * sin(a) * 0.775 * 0.97], [0, cos(a), s * sin(a)]).multiply(M(0, 0, 0, PI / 2)), c: COL.gold, uv: 'brass' }); }
    // mål: tuppen av meiene og halen til sidene, bunnen på gulvet
    { const [a, b] = A.bounds(), m = new T.Matrix4(), kx = L / (b[0] - a[0]), kz = (W * 0.985) / (b[2] - a[2]); m.makeScale(kx, 1, kz).setPosition(-L / 2 - a[0] * kx, -a[1], 0); A.apply(m); }
    A.ground(0, 2.2, 0.3); A.each((p, n) => 1 - 0.4 * clamp(-n[1]) * smooth(0.5, 1.5, p[1]) * (p[1] < by ? 1 : 0.4)); pivot.add(A.mesh(mat(T, 'atlas')));
    if (!long) inner.rotation.y = -PI / 2; g.add(inner); g.userData.toy = { pivot }; return g;
  },

  leke_sprettboks(T, [sx, sy, sz]) {                                  // sprettboks: mønstret kasse med hulrom, lokk på hengsel, sveiv og klovn på spiralfjær (samme rekkefølge i head som animateToy bruker)
    const g = new T.Group(), { M, face } = kit(T), mt = mat(T, 'atlas'), lidH = sy * 0.12, bodyH = sy - lidH, y0 = -sy / 2, hx = y0 + bodyH, red = rgb(0xc93a33), A = new Acc(T), t = 0.16;
    A.add(rbox(sx * 0.985, bodyH + 0.1, sz * 0.985, 0.1, 1, { skip: ['+y'], fn: ([x, y, z]) => [x, min(y, bodyH / 2 - 0.06), z] }), { m: M(0, y0 + bodyH / 2 + 0.05), uv: 'JACK', open: true });
    const ix = sx / 2 - t, iz = sz / 2 - t, yt = hx - 0.012, yb = y0 + 0.5, dark = rgb(0x3a2018), q4 = (a, b, c, d) => ({ p: [a, b, c, d], n: null, uv: [[0, 0], [1, 0], [1, 1], [0, 1]], f: [[0, 1, 2], [0, 2, 3]] });
    for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { const P = (c, X, Z, y) => [c[0] * X, y, c[1] * Z], ox = sx * 0.484, oz = sz * 0.484; A.add(q4(P(a, ox, oz, yt), P(b, ox, oz, yt), P(b, ix, iz, yt), P(a, ix, iz, yt)), { c: mul(red, 0.9), uv: 'paint', open: true }); A.add(q4(P(a, ix, iz, yt), P(b, ix, iz, yt), P(b, ix, iz, yb), P(a, ix, iz, yb)), { c: (p) => mul(dark, p[1] < yt - 0.1 ? 0.35 : 1.5), uv: 'satin', open: true }); }
    A.add(q4([-ix, yb, iz], [ix, yb, iz], [ix, yb, -iz], [-ix, yb, -iz]), { c: mul(dark, 0.3), uv: 'satin', open: true });
    // hengsel bak, lås foran
    for (const s of [-1, 1]) A.add(sweep([[s * sx * 0.3 - 0.2, hx, -sz / 2 + 0.02, 0.045], [s * sx * 0.3 + 0.2, hx, -sz / 2 + 0.02, 0.045]], { seg: 5, n: 1, ref: [0, 1, 0] }), { c: COL.gold, uv: 'brass' }); A.add(rbox(0.3, 0.22, 0.05, 0.02, 0), { m: M(0, hx - 0.14, sz / 2), c: COL.gold, uv: 'brass' });
    // sveiv på høyre side: messingplate, arm, trekule
    const cy = y0 + bodyH * 0.5, X = sx / 2; A.add(lathe([[0.24, -0.02], [0.24, 0.015], [0.2, 0.03], [0.07, 0.03]], 12), { m: M(X, cy, 0, 0, 0, -PI / 2), c: COL.gold, uv: 'brass', open: true }); A.add(rbox(0.045, 0.52, 0.11, 0.02, 0), { m: M(X + 0.06, cy + 0.13, 0.13, 0.6), c: COL.steel, uv: 'metal' }); A.add(ell(0.065, 0.13, 0.13, 2), { m: M(X + 0.082, cy + 0.31, 0.255), c: red, uv: 'gloss' });
    A.ground(y0, 1, 0.3); g.add(A.mesh(mt));
    // hodet: barn 0 fjær, 1 ansikt, 2 nese, 3 hatt (animateToy flytter dem hver for seg)
    const head = new T.Group(), S = new Acc(T), f = sx * 0.2, pts = [], turns = 5; for (let i = 0; i <= turns * 6; i++) { const a = (i / 6) * TAU; pts.push([cos(a) * 0.3, i / (turns * 6) - 0.5, sin(a) * 0.3, 0.018, 0.035]); } S.add(sweep(pts, { seg: 3, n: 1, ref: [0, 1, 0] }), { c: COL.steel, uv: 'metal' }); head.add(S.mesh(mt, false));
    const F = new Acc(T), skin = rgb(0xf7d2b0); F.add(ell(f, f * 0.98, f * 0.96, 4), { c: (p) => { const k = max(...[-1, 1].map((s) => 1 - smooth(0.08, 0.2, hypot(p[0] - s * f * 0.58, p[1] + f * 0.12)))) * (p[2] > 0 ? 1 : 0); return mixC(skin, rgb(0xe8705c), k * 0.75); }, uv: 'satin' });
    for (const s of [-1, 1]) { F.add(ell(0.115, 0.145, 0.05, 2), { m: M(s * f * 0.36, f * 0.3, f * 0.86, -0.25, s * 0.38), c: [1, 1, 1], uv: 'gloss' }); F.add(ell(0.06, 0.075, 0.035, 1), { m: M(s * f * 0.35, f * 0.28, f * 0.925, -0.25, s * 0.38), c: rgb(0x1b2c55), uv: 'gloss' }); F.add(sweep([[s * f * 0.18, f * 0.63, f * 0.77, 0.02], [s * f * 0.38, f * 0.7, f * 0.66, 0.026], [s * f * 0.56, f * 0.61, f * 0.62, 0.02]], { seg: 3, n: 1 }), { c: rgb(0xb4512a), uv: 'satin' });
      for (const [x, y, z, r] of [[1.0, 0.08, 0, 0.23], [0.9, 0.46, -0.1, 0.18]]) F.add(ell(r, r, r, 2), { m: M(s * f * x, f * y, f * z), c: (p, n) => mul(rgb(0xf0852c), 0.7 + 0.35 * clamp(0.5 + 0.5 * n[1])), uv: 'rubber' }); }
    F.add(sweep([[-f * 0.5, -f * 0.22, f * 0.8, 0.028], [-f * 0.28, -f * 0.46, f * 0.85, 0.042], [0, -f * 0.55, f * 0.83, 0.05], [f * 0.28, -f * 0.46, f * 0.85, 0.042], [f * 0.5, -f * 0.22, f * 0.8, 0.028]], { seg: 5, n: 2 }), { c: red, uv: 'gloss' });
    const ruf = lathe([[f * 0.35, -f * 0.8], [f * 1.16, -f * 1.0], [f * 1.2, -f * 0.94], [f * 0.5, -f * 0.72]], 20); ruf.p = ruf.p.map(([x, y, z]) => { const a = Math.atan2(z, x), r = hypot(x, z); return [x, y + sin(a * 5) * 0.08 * smooth(f * 0.4, f, r), z]; }); F.add(ruf, { c: (p) => (hypot(p[0], p[2]) > f * 1.05 ? rgb(0x2f6fc0) : COL.white), uv: 'satin', open: false }); F.ground(-f * 1.1, f * 0.9, 0.3); head.add(F.mesh(mt));
    const No = new Acc(T).add(ell(sx * 0.055, sx * 0.05, sx * 0.05, 2), { c: rgb(0xe02b22), uv: 'gloss' }).mesh(mt, false); No.position.set(0, f, sx * 0.2); head.add(No);
    const Ha = new Acc(T), hk = sx * 0.3; Ha.add(lathe([[sx * 0.165, -hk / 2 + 0.04], [sx * 0.155, -hk / 2 + 0.13], [sx * 0.085, 0.06], [0.02, hk / 2]], 11), { c: rgb(0x2f6fc0), uv: 'satin', open: true }); Ha.add(lathe([[sx * 0.15, -hk / 2 + 0.02], [sx * 0.19, -hk / 2 + 0.03], [sx * 0.19, -hk / 2 + 0.1], [sx * 0.15, -hk / 2 + 0.12]], 11), { c: COL.white, uv: 'rubber', open: true }); Ha.add(ell(0.13, 0.13, 0.13, 2), { m: M(0, hk / 2 + 0.03), c: COL.gold, uv: 'rubber' });
    for (const [a, y, r] of [[1.57, -0.1, 0.055], [0.75, 0.03, 0.045], [2.4, 0.05, 0.045]]) { const R = mix(sx * 0.15, 0.02, (y + hk / 2 - 0.14) / (hk - 0.14)) + 0.004; Ha.add(dot(r, 0.016), { m: face([cos(a) * R, y, sin(a) * R], [cos(a), 0.3, sin(a)]).multiply(M(0, 0, 0, PI / 2)), c: COL.gold, uv: 'satin' }); } const ham = Ha.mesh(mt); ham.position.y = f + hk; head.add(ham);
    head.position.y = hx; g.add(head);
    const lid = new T.Group(), Li = new Acc(T); lid.position.set(0, hx, -sz / 2); const lb = rbox(sx, lidH, sz, 0.09, 1); lb.uv = lb.uv.map((u, i) => (abs(lb.n[i][1]) > 0.5 ? u : [u[0], 0.03])); Li.add(lb, { m: M(0, lidH / 2, sz / 2), c: (p, n) => mul([1, 1, 1], n[1] < -0.5 ? 0.45 : 1), uv: 'LID' }); Li.add(rbox(0.22, lidH * 0.5, 0.05, 0.02, 0), { m: M(0, lidH * 0.3, sz), c: COL.gold, uv: 'brass' }); lid.add(Li.mesh(mt)); g.add(lid);
    g.userData.toy = { head, spring: head.children[0], lid, hx, sx, sy }; head.visible = false; return g;
  },
};
// b: tingen fra brettet (id, kind, min, max, color). ctx er valgfri: { onMaterial(material) } kalles for hvert nytt materiale (lys, filter …).
// leker som står fast i et brett: samme form som lekene i Barnerommet
export const NEXT_STILL = { lekebil: 'leke_bil', vippehest: 'leke_hest' };
export const buildNextStill = (THREE, b, ctx = null) => (Object.hasOwn(NEXT_STILL, b?.id) ? buildNextToy(THREE, { ...b, id: NEXT_STILL[b.id] }, ctx) : null);
export function buildNextToy(THREE, b, ctx = null) {
  if (!THREE || !b || !Object.hasOwn(NEXT_TOYS, b.id) || NEXT_TOYS[b.id] !== b.kind || !b.min || !b.max) return null;
  const s = b.max.map((x, i) => x - b.min[i]); if (!(min(...s) > 0)) return null;
  const g = B[b.id](THREE, s, rgb(b.color ?? 0xcccccc));
  if (ctx?.onMaterial) { const seen = new Set(); g.traverse((o) => { if (o.isMesh && !seen.has(o.material)) { seen.add(o.material); ctx.onMaterial(o.material); } }); }
  return g;
}

// ---------- løse byggedeler og smuler ----------
// Delt mellom alle: ett materiale, og én geometri per slag og størrelse. Ikke dispose eller endre dem per del.
const PART = new Map(), PARTM = new Map(), LAST = { T: null };
const shared = (T, key, make) => { if (LAST.T !== T) { PART.clear(); PARTM.clear(); LAST.T = T; } const m = key[0] === '#' ? PARTM : PART; if (!m.has(key)) m.set(key, make()); return m.get(key); };
const partMat = (T) => shared(T, '#del', () => { const m = mat(T, 'atlas'); m.emissive.set(0xffb060); m.emissiveIntensity = 0.05; return m; });   // så vidt varmt lys: delene er til å plukke opp
const plank = (c, pegs) => (A, [w, h, d], { M }) => {                 // planke: runde kanter, årringer og mørkere endeved, treplugger i endene
  const g = rbox(w, h, d, min(0.07, h * 0.2), 1); g.uv = g.uv.map(([u, v], i) => (abs(g.p[i][0]) > w / 2 - 0.01 ? [0.2 + 0.1 * u, v] : [u, 0.06 + 0.88 * v]));
  A.add(g, { c: (p, n) => mul(c, (abs(n[0]) > 0.8 ? 0.62 : 1) * (0.84 + 0.16 * clamp(0.5 + 0.5 * n[1]))), uv: 'WOOD' });
  for (const x of [-1, 1]) for (const z of pegs) A.add(dot(0.075, 0.014, 7), { m: M(x * (w / 2 - 0.3), h / 2 - 0.002, z * d * 0.24), c: mul(c, 0.42), uv: 'satin' });
};
const PARTS = {
  plank_s: plank(rgb(0xe9b46c), [0]), plank_l: plank(rgb(0xd9974f), [-1, 1]), plank_t: plank(rgb(0xb8743a), [-1, 1]), seesaw: plank(rgb(0x3fa89b), [-1, 1]),
  block(A, [w, h, d]) { A.add(rbox(w, h, d, 0.085, 1), { c: (p, n) => mul([1, 1, 1], 0.82 + 0.18 * clamp(0.5 + 0.5 * n[1])), uv: 'LID' }); },   // malt kloss i samme mønster som sprettboksen
  weight(A, [w, h, d], { M }) {                                       // lodd av støpejern med messingbånd og knott
    const r = min(w, d) / 2, y = -h / 2, iron = rgb(0x66748a), sc = M(0, 0, 0, 0, 0, 0, w / 2 / r, 1, d / 2 / r);
    A.add(lathe([[0, y], [r * 0.9, y], [r, y + 0.07], [r, y + h * 0.56], [r * 0.86, y + h * 0.66], [r * 0.32, y + h * 0.71], [r * 0.27, y + h * 0.77]], 12), { m: sc, c: (p) => mul(iron, 0.7 + 0.3 * smooth(y, y + h * 0.4, p[1])), uv: 'metal', open: true });
    A.add(lathe([[r * 0.27, y + h * 0.765], [r * 0.5, y + h * 0.84], [r * 0.46, y + h * 0.95], [0, y + h]], 8), { m: sc, c: iron, uv: 'metal', open: true });
    A.add(lathe([[r * 1.0, y + h * 0.2], [r * 1.025, y + h * 0.22], [r * 1.025, y + h * 0.38], [r * 1.0, y + h * 0.4]], 12), { m: sc, c: COL.gold, uv: 'brass', open: true });
  },
  pencil(A, [w, h, d], { M }) {                                       // flat tømmermannsblyant: fyller boksen, men er tydelig en blyant
    const R = h / 2, m = M(0, 0, 0, 0, 0, -PI / 2).multiply(M(0, 0, 0, 0, 0, 0, 1, 1, d / h)), X = w / 2, L = (pr, c, uv) => A.add(lathe(pr, 8), { m, c, uv, open: true });   // lokal y = lengden, spissen mot +x
    L([[0, -X], [R * 0.72, -X], [R * 0.86, -X + 0.05], [R * 0.86, -X + 0.24]], rgb(0xee8fa4), 'rubber'); L([[R * 0.86, -X + 0.2], [R, -X + 0.22], [R, -X + 0.44], [R * 0.95, -X + 0.46]], COL.gold, 'brass');
    L([[R, -X + 0.45], [R, X - 0.68]], (p) => mul(rgb(0xf0b722), abs(p[2]) > R * 0.8 ? 0.8 : 1), 'paint'); L([[R * 1.0, X - 0.68], [R * 0.34, X - 0.2]], rgb(0xeac38c), 'WOOD'); L([[R * 0.34, X - 0.2], [R * 0.1, X - 0.02], [0, X]], rgb(0x2b2b31), 'satin');
  },
  lego(A, [w, h, d], { M }) {                                         // byggekloss med to knotter, blank plast
    const st = h * 0.17, b = h - st, c = rgb(0xd8362f); A.add(rbox(w, b, d, 0.05, 1), { m: M(0, -st / 2), c: (p, n) => mul(c, 0.78 + 0.22 * clamp(0.5 + 0.5 * n[1])), uv: 'gloss' });
    const r = min(w * 0.19, d * 0.3); for (const x of [-1, 1]) A.add(lathe([[r, h / 2 - st - 0.01], [r, h / 2 - 0.03], [r * 0.87, h / 2], [0, h / 2]], 12), { m: M(x * w * 0.25), c, uv: 'gloss', open: true });
  },
};
export const NEXT_PARTS = Object.keys(PARTS);
// kind: typen i build.parts. size: [lengde x, høyde y, dybde z] = boksen delen tegnes som i dag. Gruppe med ett mesh og origo i midten, eller null.
export function buildNextPart(THREE, kind, size, ctx = null) {
  if (!THREE || !Object.hasOwn(PARTS, kind) || !size || size.length !== 3 || !(min(...size) > 0)) return null;
  const m = partMat(THREE), proto = shared(THREE, `${kind}|${size.map((x) => x.toFixed(3))}`, () => { const A = new Acc(THREE); PARTS[kind](A, size, kit(THREE)); return A.mesh(m).geometry; });
  const g = new THREE.Group(), o = new THREE.Mesh(proto, m); o.castShadow = o.receiveShadow = true; o.userData.noDetail = true; g.add(o); ctx?.onMaterial?.(m); return g;
}

// Smule: liten stjernekjeks med gyllen sukkerglasur og strøssel, og en myk glød bak. Samme kontrakt som buildCrumb i props.js: { root, update(t, got) }.
function haloTex(T) { if (typeof document === 'undefined') return null; const k = canvas(64), c = k.getContext('2d'), g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,120,.85)'); g.addColorStop(0.45, 'rgba(255,196,90,.3)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; }
export function buildNextCrumb(THREE) {
  const T = THREE, geo = shared(T, 'smule', () => {
    const A = new Acc(T), { M } = kit(T), up = M(0, 0, 0, PI / 2), star = (pr) => { const g = lathe(pr, 20); g.p = g.p.map(([x, y, z]) => { const r = hypot(x, z), k = 0.8 + 0.2 * cos(Math.atan2(z, x) * 5 + PI / 2); return [x * k, y, z * k]; }); return g; };
    A.add(star([[0.4, -0.11], [0.5, 0], [0.4, 0.11]]), { m: up, c: (p) => mixC(rgb(0xe9a548), rgb(0xb8692a), smooth(0.3, 0.5, hypot(p[0], p[2]))), uv: 'satin', open: true });
    for (const s of [1, -1]) A.add(star([[0.425, 0.085], [0.365, 0.165], [0, 0.19]]), { m: s > 0 ? up : M(0, 0, 0, -PI / 2), c: rgb(0xffcf45), uv: 'gloss', open: true });   // glasur på begge sider: den snurrer
    for (const s of [1, -1]) for (const [x, z, a, c] of [[0.1, 0.1, 0.5, 0xffffff], [-0.13, -0.04, 1.7, 0xff6a58]]) A.add(rbox(0.13, 0.035, 0.05, 0, 0, { skip: ['-y'] }), { m: (s > 0 ? up : M(0, 0, 0, -PI / 2)).clone().multiply(M(x, 0.187, z, 0, a)), c: rgb(c), uv: 'paint', open: true });
    return A.mesh(partMat(T)).geometry; });
  const m = shared(T, '#smule', () => { const q = mat(T, 'atlas'); q.emissive.set(0xff9a1e); q.emissiveIntensity = 0.3; return q; }), hm = shared(T, '#glo', () => new T.SpriteMaterial({ map: haloTex(T), color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }));
  const root = new T.Group(), body = new T.Group(), o = new T.Mesh(geo, m), glow = new T.Sprite(hm); o.castShadow = o.receiveShadow = true; o.userData.noDetail = true; glow.scale.setScalar(1.7); body.add(o); root.add(body, glow);
  const update = (t, got = false) => { body.rotation.y = t * 2.2; body.position.y = glow.position.y = sin(t * 2.6) * 0.12; body.rotation.z = sin(t * 1.7) * 0.12; root.visible = !got; };
  update(0, false); return { root, update };
}

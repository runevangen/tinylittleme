// R242: liggende byggeskjerm med FASTE SONER. Ren logikk (ingen DOM, ingen three.js, kjøres i node: test_buildzone.mjs).
// Hvert element har en fast plass: venstre kolonne (tilbake, spill/«Bred bro», ⋯, (i), søppelbøtte, angre nederst), midtre topp (kostnadsboksen, navnet i egen linje under, hint),
// høyre kolonne (⚑, materialene, RUTENETT, PRØV; under prøven SLOW og PAUSE), nederst (zoom, VIS LØSNING, valgt-stav-verktøyene ✕ / GULV-BJELKE / KOPIER) og øverst til høyre i byggeområdet (MALER).
// Visningen (buildzone_view.js) gjør rektanglene om til CSS som vinner over de eldre reglene. Gjelder alle Bygglab-steder og Hyllebroen (felles kode); stående er uendret.
import { landMetrics, LAND } from './buildux_land_logic.js';

export const ZONE = {
  gap: 8,           // minste mellomrom mellom to elementer (px)
  touch: 44,        // minste trykkflate (px)
  edge: 8,          // avstand til skjermkanten
  btn: 52,          // vanlig knapp i venstre kolonne (krymper ned til touch på lave skjermer)
  mat: 48,          // materialknapp; sporet er 14 px høyere (pris og styrke under)
  matLabel: 14,
  tryH: 56,         // PRØV
  spH: 48,          // SLOW / PAUSE under prøven
  flagTop: 7, flagSize: 34,   // ⚑ (#qbtn) ligger her i byggeskjermen (se index.html)
  plateW: 320, plateH: 44,    // kostnadsboksen: reservert bredde (den er tilpasset teksten, aldri bredere)
  nameH: 18, nameW: 220,
  hintH: 34,
  tplW: 100, tplH: 44,        // MALER
  lhintW: 136, lhintH: 44,    // VIS LØSNING / SKJUL LØSNING
  zoomBtn: 44,                // zoom-knappene
  delSize: 52, roleW: 160, roleH: 46, copyW: 100, copyH: 44, copyxSize: 44,   // valgt-stav-verktøy
};

const R = (x, y, w, h, ax = 'l', ay = 't') => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ax, ay });

// alle soner (px, i byggeskjermens koordinater). o: { w, h, insetL, insetR, insetT, insetB }. sim: SLOW/PAUSE under prøven (egne soner over PRØV).
export function zoneRects(o = {}) {
  const w = o.w, h = o.h, E = ZONE.edge, G = ZONE.gap, m = landMetrics(o), pw = m.pw;
  const iL = Math.max(0, o.insetL || 0), iR = Math.max(0, o.insetR || 0), iT = Math.max(0, o.insetT || 0), iB = Math.max(0, o.insetB || 0);
  const top = Math.max(E, iT), bot = Math.max(E, iB);
  // venstre kolonne: seks knapper (fem ovenfra, angre nederst)
  const btn = Math.max(ZONE.touch, Math.min(ZONE.btn, Math.floor((h - top - bot - 5 * G) / 6)));
  const lx = iL + Math.round((pw - btn) / 2), step = btn + G, out = {};
  ['back', 'next', 'more', 'info', 'trash'].forEach((k, i) => { out[k] = R(lx, top + i * step, btn, btn); });
  out.undo = R(lx, h - bot - btn, btn, btn, 'l', 'b');
  // høyre kolonne: ⚑, materialene, RUTENETT og PRØV
  const rx = w - iR - pw, flagBottom = top + ZONE.flagTop + ZONE.flagSize;
  const slotH = ZONE.mat + ZONE.matLabel, mx = rx + Math.round((pw - 64) / 2);
  let y = flagBottom + G;
  ['wood', 'steel', 'rope'].forEach((k) => { out[k] = R(mx, y, 64, slotH, 'r'); y += slotH + G; });
  out.grid = R(rx + Math.round((pw - ZONE.mat) / 2), y, ZONE.mat, ZONE.mat, 'r');
  const tw = pw - 8, tx = rx + 4;
  const tryH = Math.max(ZONE.touch, Math.min(ZONE.tryH, h - bot - (out.grid.y + out.grid.h) - G));   // lav skjerm / sikker kant nederst: PRØV krymper (minst 44)
  out.try = R(tx, h - bot - tryH, tw, tryH, 'r', 'b');
  out.pause = R(tx, out.try.y - G - ZONE.spH, tw, ZONE.spH, 'r', 'b');
  out.slow = R(tx, out.pause.y - G - ZONE.spH, tw, ZONE.spH, 'r', 'b');
  // byggeområdet i midten
  const ax0 = m.left + 2, ax1 = w - m.right - 2, cx = (ax0 + ax1) / 2;
  out.plate = R(cx - ZONE.plateW / 2, Math.max(6, iT), ZONE.plateW, ZONE.plateH, 'c');
  out.name = R(cx - ZONE.nameW / 2, out.plate.y + ZONE.plateH + G, ZONE.nameW, ZONE.nameH, 'c');
  out.hint = R(ax0 + E, out.name.y + ZONE.nameH + G, Math.max(0, ax1 - ax0 - 2 * E), ZONE.hintH, 'c');
  out.tpl = R(ax1 - E - ZONE.tplW, top, ZONE.tplW, ZONE.tplH, 'r');
  // nederst i området: zoom, VIS LØSNING, valgt-stav-verktøy
  const zb = ZONE.zoomBtn, zy = h - bot - zb, zx = ax0 + E;
  out.zoom = R(zx, zy, 3 * zb + 2 * G, zb, 'l', 'b');
  out.lhint = R(out.zoom.x + out.zoom.w + G, h - bot - ZONE.lhintH, ZONE.lhintW, ZONE.lhintH, 'l', 'b');
  const tx0 = out.lhint.x + out.lhint.w + G, ty = (hh) => h - bot - hh;
  out.del = R(tx0, ty(ZONE.delSize), ZONE.delSize, ZONE.delSize, 'l', 'b');
  out.copyx = R(tx0, ty(ZONE.copyxSize), ZONE.copyxSize, ZONE.copyxSize, 'l', 'b');   // samme plass som ✕ (vises aldri samtidig: bare mens du limer inn)
  const avail = ax1 - E - (tx0 + ZONE.delSize + G) - G;   // plass til GULV/BJELKE og KOPIER (smalere med sikre kanter)
  let copyW = ZONE.copyW, roleW = Math.max(120, Math.min(ZONE.roleW, avail - copyW)); if (roleW + copyW > avail) copyW = Math.max(52, avail - roleW);
  out.role = R(tx0 + ZONE.delSize + G, ty(ZONE.roleH), roleW, ZONE.roleH, 'l', 'b');
  { const kw = Math.floor((roleW - G) / 2); out.wheel = R(out.role.x, ty(ZONE.roleH), kw, ZONE.roleH, 'l', 'b'); out.load = R(out.role.x + roleW - kw, ty(ZONE.roleH), kw, ZONE.roleH, 'l', 'b'); out.winch = out.wheel; }   // R441: TRINSE og LODD for en knute deler plassen til GULV/BJELKE for en stav
  out.copy = R(out.role.x + roleW + G, ty(ZONE.copyH), copyW, ZONE.copyH, 'l', 'b');
  return out;
}

// hvilke soner kan vises samtidig? (✕ og slett-i-innliming deler plass; SLOW/PAUSE bare under prøven; materialene og RUTENETT bare mens du bygger)
export const SIM_ONLY = ['slow', 'pause'], BUILD_ONLY = ['wood', 'steel', 'rope', 'grid'], SHARED = [['del', 'copyx'], ['role', 'wheel'], ['role', 'load'], ['role', 'winch'], ['wheel', 'winch']];
export const zonesFor = (rects, sim) => Object.fromEntries(Object.entries(rects).filter(([k]) => (sim ? !BUILD_ONLY.includes(k) : !SIM_ONLY.includes(k))));

// trykkbare knapper (minst ZONE.touch i begge retninger). ⚑ regnes ikke (appens egen knapp).
export const BUTTONS = ['back', 'next', 'more', 'info', 'trash', 'undo', 'wood', 'steel', 'rope', 'grid', 'try', 'pause', 'slow', 'tpl', 'lhint', 'del', 'copyx', 'role', 'wheel', 'load', 'winch', 'copy'];

// kontroll: overlapp (med mellomrom), for små trykkflater og alt innenfor skjermen. Gir lister med navn.
export function checkZones(rects, o = {}, sim = false) {
  const z = zonesFor(rects, sim), names = Object.keys(z), G = ZONE.gap, bad = { overlap: [], small: [], outside: [] };
  const shared = (a, b) => SHARED.some((s) => s.includes(a) && s.includes(b));
  const flag = { x: o.w - Math.max(0, o.insetR || 0) - ZONE.edge - ZONE.flagSize, y: Math.max(ZONE.edge, o.insetT || 0) + ZONE.flagTop, w: ZONE.flagSize, h: ZONE.flagSize };
  const all = { ...z, flag };
  const keys = Object.keys(all);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = all[keys[i]], b = all[keys[j]]; if (shared(keys[i], keys[j])) continue;
    const gx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), gy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);   // negativ = overlapp, ellers avstand
    if (gx < G && gy < G) bad.overlap.push(`${keys[i]}×${keys[j]}`);
  }
  for (const k of names) { const r = z[k]; if (BUTTONS.includes(k) && (r.w < ZONE.touch || r.h < ZONE.touch)) bad.small.push(k); if (r.x < 0 || r.y < 0 || r.x + r.w > o.w || r.y + r.h > o.h) bad.outside.push(k); }
  return bad;
}

// CSS-selektorene til hver sone (alt under #bld.bux.bxland)
export const ZONE_SEL = {
  back: '.bux .bxback', next: '.bnnext', more: '.bux .bxmore', info: '.litei', trash: '.clrbtn', undo: '.bux .bxundo',
  wood: '.bux .bxmat[data-slot="1"]', steel: '.bux .bxmat[data-slot="2"]', rope: '.bux .bxmat[data-slot="3"]',   /* R252: plassene følger de synlige materialene */ grid: '.cnrgrid',
  try: '.bux .bxgo .try', pause: '.bux .bxgo [data-bx="pause"]', slow: '.bux .bxgo [data-bx="slow"]',
  plate: '.bxplate', name: '.bux .bxname', hint: '.hint,.lhsteps', tpl: '.btpl', zoom: '.zoom', lhint: '.lhint',
  del: '.bux .bxdel', copyx: '.bux .bxcopyx', role: '.rolebtn', wheel: '.gwheel', load: '.gload', winch: '.gwinch', copy: '.bux .bxcopy',
};
const SIZED = new Set(['back', 'next', 'more', 'info', 'trash', 'undo', 'grid', 'try', 'pause', 'slow', 'del', 'copyx', 'role', 'wheel', 'load', 'winch', 'copy', 'tpl', 'wood', 'steel', 'rope']);   // fast bredde og høyde
// ett CSS-sett for rektangelet r: anker til venstre/høyre og topp/bunn så det følger det synlige viewport (R231) og sikre kanter
export function ruleOf(key, r, o = {}) {
  const imp = '!important', side = r.ax === 'r' ? `right:${Math.round(o.w - r.x - r.w)}px${imp};left:auto${imp}` : `left:${r.x}px${imp};right:auto${imp}`, vert = r.ay === 'b' ? `bottom:${Math.round(o.h - r.y - r.h)}px${imp};top:auto${imp}` : `top:${r.y}px${imp};bottom:auto${imp}`;
  const size = SIZED.has(key) ? `width:${r.w}px${imp};height:${r.h}px${imp};min-width:0${imp};min-height:0${imp};` : '';
  if (key === 'plate') return `left:${Math.round(r.x + r.w / 2)}px${imp};right:auto${imp};top:${r.y}px${imp};margin:0${imp};width:max-content${imp};max-width:${r.w}px${imp};height:${r.h}px${imp};transform:translateX(-50%)${imp};box-sizing:border-box${imp}`;
  if (key === 'name') return `left:${r.x}px${imp};right:auto${imp};top:${r.y}px${imp};margin:0${imp};width:${r.w}px${imp};max-width:${r.w}px${imp};height:${r.h}px${imp};text-align:center${imp};display:flex${imp};justify-content:center${imp};align-items:center${imp};transform:none${imp};box-sizing:border-box${imp};padding:0${imp}`;
  if (key === 'hint') return `left:${r.x}px${imp};right:auto${imp};top:${r.y}px${imp};width:${r.w}px${imp};max-height:${r.h}px${imp};overflow:hidden${imp};padding:0${imp};margin:0${imp}`;
  if (key === 'zoom') return `${side};${vert};gap:${ZONE.gap}px${imp};margin:0${imp};transform:none${imp}`;
  if (key === 'lhint') return `${side};${vert};min-width:0${imp};width:auto${imp};max-width:${r.w}px${imp};height:${r.h}px${imp};min-height:0${imp};padding:0 10px${imp};margin:0${imp};transform:none${imp};font-size:13px${imp};box-sizing:border-box${imp}`;
  return `${side};${vert};${size}margin:0${imp};transform:none${imp};box-sizing:border-box${imp}`;
}
export function zoneCss(rects, o = {}) {
  const pre = '#bld.bux.bxland ', z = [];
  for (const [k, r] of Object.entries(rects)) {
    const sel = ZONE_SEL[k]; if (!sel) continue;
    const full = sel.split(',').map((s) => pre + s.trim()).join(',');
    z.push(`${full}{${ruleOf(k, r, o)}}`);
  }
  const zb = ZONE.zoomBtn;
  z.push(`${pre}.zoom button{width:${zb}px!important;height:${zb}px!important;min-width:0!important}`);
  z.push(`${pre}.bux .bxmat button{width:${ZONE.mat}px!important;height:${ZONE.mat}px!important;min-width:0!important}`);
  z.push(`${pre}.bux .bxmat{display:flex;flex-direction:column;align-items:center}`);
  z.push(`${pre}.gkind{padding:0 2px!important}${pre}.gkind svg{display:none}`);   // R441
  z.push(`${pre}.bux .bxcopy{padding:0 8px!important;white-space:nowrap}`);
  // MALER-kortet åpner rett under knappen i øvre høyre hjørne av byggeområdet
  const t = rects.tpl; if (t) z.push(`${pre}.btplcard{left:auto!important;margin:0!important;right:${Math.round(o.w - t.x - t.w)}px!important;top:${t.y + t.h + ZONE.gap}px!important;max-height:calc(100% - ${t.y + t.h + 2 * ZONE.gap}px)!important}`);
  return z.join('\n');
}
export const zoneSig = (rects, o) => `${o.w}|${o.h}|${Object.values(rects).map((r) => `${r.x},${r.y}`).join(';')}`;
export const ZONE_LOG = (o, bad) => `soner liggende ${o.w}×${o.h}: ${bad.overlap.length + bad.small.length + bad.outside.length === 0 ? 'ingen overlapp' : `overlapp ${bad.overlap.join(', ')} små ${bad.small.join(', ')} utenfor ${bad.outside.join(', ')}`}`;
export { LAND };

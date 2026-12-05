// R229: tydelig negativ markering av glatte flater. Ren logikk (ingen THREE, ingen DOM).
//  1) `slickGrabNear`: en glatt flate (slick) rett foran figuren, innen rekkevidde, i håndhøyde: GREP ville ha tatt den hvis den var vanlig.
//  2) `createSlickWarn`: gir ett kort «Glatt – kan ikke gripes»-varsel per trykk (med pause), og sier fra at armen ikke skal rekkes ut.
// Selve tegningen (lilla skimmer med dråpe-symbol, også på sidene) ligger i readable_view.js; teksten i i18n.js (`slick.nograb`).
export const SLICKMARK = {
  range: 0.9,     // enheter fra kanten av figuren til flaten (litt lenger enn REKK UT-rekkevidden, så varselet kommer før du er helt inntil)
  minFace: 0.3,   // flaten må stikke minst så mye over føttene for å være noe du kan gripe (olje på gulvet går du bare på)
  cooldown: 1.6,  // s mellom varslene
  color: 0xb48cff, edge: 0xcdb0ff,   // lilla (ikke oransje grep, ikke teal hylle, ikke rød ✕)
};

export function slickGrabNear(p, L, k = {}, opt = SLICKMARK) {
  if (!p || !L || p.carry) return null;
  const HW = k.HW ?? 0.3, H = k.H ?? 1;
  const ax = Math.abs(p.fx) >= Math.abs(p.fz) ? 0 : 2, sgn = Math.sign(ax === 0 ? p.fx : p.fz) || 1, o = 2 - ax;
  const pa = ax === 0 ? p.x : p.z, po = ax === 0 ? p.z : p.x;
  let best = null;
  for (const b of L.boxes || []) {
    if (!b.slick || b.carried || b.dyn || b.type === 'floor' || b.type === 'wall') continue;
    if (b.max[1] - p.y < opt.minFace || p.y + H < b.min[1]) continue;
    if (po < b.min[o] - 0.05 || po > b.max[o] + 0.05) continue;
    const gap = ((sgn > 0 ? b.min[ax] : b.max[ax]) - pa) * sgn - HW;
    if (gap < -0.05 || gap > opt.range) continue;
    if (!best || gap < best.gap) best = { b, id: b.id, gap };
  }
  return best;
}

// Varselet: kalles med `now` (sekunder) når GREP trykkes. Gir {id} (vis varsel, ikke rekk ut armen) eller null.
export function createSlickWarn(opt = SLICKMARK) {
  let last = -1e9, count = 0;
  return {
    press(now, target) {
      if (!target) return null;
      const show = now - last >= opt.cooldown; if (show) { last = now; count++; }
      return { id: target.id, show, count };
    },
    get count() { return count; },
  };
}

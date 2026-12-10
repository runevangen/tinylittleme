// R242: kobler de faste sonene (buildzone_logic.js) til skjermen: ett <style>-element inni byggeskjermen med regler som vinner over de eldre posisjonsreglene (!important),
// bare når liggende (bxland) er på. Stående røres ikke. Følger størrelsen på byggeskjermen selv (synlig viewport, R231) og sikre kanter. Logger avvik med logEv.
import { zoneRects, zoneCss, zoneSig, checkZones, ZONE_LOG } from './buildzone_logic.js';

export function createZones({ root, logEv }) {
  let el = null, sig = '', logged = '';
  const ensure = () => {
    if (el || typeof document === 'undefined') return el;
    el = document.createElement('style'); el.setAttribute?.('data-zones', '1'); (root.appendChild ? root : document.head).appendChild(el); return el;
  };
  function sync(land, o) {
    if (!land) { if (sig !== '' && el) { el.textContent = ''; } sig = ''; return null; }
    const w = Math.round((root.clientWidth || o.w)), h = Math.round((root.clientHeight || o.h)), oo = { ...o, w, h }, rects = zoneRects(oo), s = zoneSig(rects, oo);
    if (s === sig) return rects;
    sig = s; const st = ensure(); if (st) st.textContent = zoneCss(rects, oo);
    const bad = [false, true].map((sim) => checkZones(rects, oo, sim)), n = bad[0].overlap.length + bad[0].small.length + bad[0].outside.length + bad[1].overlap.length;
    if (n || logged !== `${w}x${h}`) { logged = `${w}x${h}`; try { logEv?.('byggux', ZONE_LOG(oo, n ? bad[0] : { overlap: [], small: [], outside: [] })); } catch { /* logg er valgfri */ } }
    return rects;
  }
  return { sync, get sig() { return sig; }, reset() { sig = ''; if (el) el.textContent = ''; } };
}

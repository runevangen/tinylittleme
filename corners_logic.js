// R221: faste hjørneknapper i byggeskjermen (ren logikk, ingen DOM; testes i node: test_corners.mjs).
// Zoom + − (og tilpass) nede til venstre, RUTENETT, ANGRE og PRØV nede til høyre. Alle knappene finnes fra før (zoom: build_zoom.js, angre og PRØV: buildux_view.js);
// her ligger valget, hva RUTENETT-knappen gjør, tekstene og kontrollen av at knappene ikke dekker noder.
export const CORNER = { touch: 48, gap: 8, edge: 10, pad: 6 };   // minste treffflate (px), mellomrom, avstand til skjermkanten, margin rundt knappene ved nodekontroll

export const cornersOn = (setting, buxOn) => setting !== false && !!buxOn;   // bare i den forenklede byggeskjermen; valget av = dagens plassering
// RUTENETT-knappen: i rutenett-modus viser/skjuler den punktene; i klassisk modus slår den snapping av/på
export const gridAction = ({ gridOn }) => (gridOn ? 'dots' : 'snap');
export const gridState = ({ gridOn, dots, snap }) => (gridOn ? !!dots : !!snap);
export const gridLabelKey = (state) => (state ? 'cnr.gridOn' : 'cnr.gridOff');
export const gridLog = (action, state) => `hjørneknapp rutenett ${action === 'dots' ? 'punkter' : 'snap'} ${state ? 'på' : 'av'}`;

// et rektangel {x,y,w,h} dekker et punkt (med margin)
export const coversPoint = (r, p, pad = CORNER.pad) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
// punkter (skjermkoordinater) som dekkes av minst én av knappene
export const coveredPoints = (rects, pts, pad = CORNER.pad) => pts.filter((p) => rects.some((r) => coversPoint(r, p, pad)));
export const tooSmall = (rects, min = CORNER.touch) => rects.filter((r) => r.w < min - 0.5 || r.h < min - 0.5);
// plass (px) nederst i byggeområdet som knappene trenger: stående = materialrad (108) + høyre kolonne PRØV 56 + ANGRE 48 + RUTENETT 48 + mellomrom, liggende = en rad med knapper
export const cornerReserve = (land) => (land ? 4 + CORNER.touch + 14 : 108 + 56 + 6 + 48 + 6 + 48 + 8 + 8 + 10);

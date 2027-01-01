// R133: BYGGING-gruppen i VELG BRETT (BYGGESKOLE og 3D-LAB flyttet fra hovedmenyen). Ren logikk (ingen DOM/three, testes i node: test_bygging.mjs);
// visning i bygging_view.js, hekter i main.js.
export const BYGGING = {
  seenKey: 'tlm.menu366.moved',   // engangsvarselet er sett (eller ikke aktuelt)
  lab3dUrl: (path) => `${path}?level=bygglab&lab3d=1`,
};
// Hvilke kort gruppen har: BYGGESKOLE (ikke i kinomodus).
export const buildingCards = ({ cinema = false } = {}) => (cinema ? [] : ['school']);
// R366: TESTLAB på siden SPILLUTVIKLING: 3D-LAB (bak sitt valg), og tallet på knappen på hovedmenyen (ikke sjekket i NYTT + RETTELSER).
export const labItems = ({ build3d = true, cinema = false } = {}) => (cinema ? [] : [build3d && 'lab3d'].filter(Boolean));
export const devCount = (...n) => n.reduce((s, v) => s + (v > 0 ? v : 0), 0);
// Skal engangsvarselet om hva som er flyttet (R366: SPILLUTVIKLING) vises nå? Ikke for nye spillere (de har aldri sett knappene),
// ikke i kinomodus, ikke når det er sett, ikke når valget er av.
export const movedNoticeShould = ({ on = true, seen = false, firstRun = false, cinema = false } = {}) => !!on && !seen && !firstRun && !cinema;

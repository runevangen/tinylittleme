// R332: ⚙ viser det som hører til der du er øverst. Ren logikk (ingen DOM), testes i test_settings_ctx.mjs.
// Hver innstilling merkes med hvor den hører hjemme (`d.home`: liste av steder, f.eks. ['build']).
// Når ⚙ åpnes i et slikt sted (bygging, fri kamera), samles valgene for stedet i én gruppe øverst; alle andre grupper står under i vanlig rekkefølge.
// Admin-valg flyttes aldri (de blir i Admin), unntatt byggevalgene (`d.bygg`, R363). Utenfor et sted er panelet helt som før.

// Steder: hvilke grupper som hører til (hele gruppa tas med), hvilke id-er (prefiks eller liste) som også hører til, og tittelnøkkel i PANEL_TEXT.
export const HOMES = {
  build: {   // byggeskjermen (Byggeskolen/Bygglab, et brett med bro, PRØV/3D-film, 3D-lab)
    title: 'g.ctx.build',
    groups: ['bygging'],
    prefix: /^(build|lab(hint|pieces)$)/,
    ids: ['mix_build'],
    skip: [],   // unntak (tom: alt som starter med build hører hjemme i bygging)
  },
  cam: {   // fri kameramodus (Plan / oversikt)
    title: 'g.ctx.cam',
    groups: ['kamera'],
    prefix: null,
    ids: ['caminvy'],   // styring: dra opp/ned hører til kameraet
    skip: [],
  },
};

// Hvilke steder hører en innstilling hjemme? (eksplisitt `home` på innstillingen vinner i tillegg til reglene)
export function homesOf(d, homes = HOMES) {
  const out = new Set(Array.isArray(d.home) ? d.home : d.home ? [d.home] : []);
  for (const [h, c] of Object.entries(homes)) {
    if (c.skip?.includes(d.id)) continue;
    if (c.groups.includes(d.group) || c.ids.includes(d.id) || (c.prefix && c.prefix.test(d.id))) out.add(h);
  }
  return [...out];
}
// Merker hele lista (kalles etter applyLayout, så gruppene er de endelige). Returnerer lista.
export function tagHomes(settings, homes = HOMES) {
  for (const d of settings) d.home = homesOf(d, homes);
  return settings;
}

// Hvor er spilleren nå? s: {building, lab3d, plan, overview}. Bygging går foran kamera.
export function ctxNow(s = {}) {
  if (s.building || s.lab3d) return 'build';
  if (s.plan || s.overview) return 'cam';
  return null;
}

// Seksjonene i panelet i rekkefølge. groups: GROUPS ([[id, tittel]]); visible(d): synlig nå; keep: grupper som vises selv om de blir tomme (har egne knapper).
// Returnerer [{g, title, items, ctx?}]. Uten ctx (eller ctx av) er resultatet nøyaktig gruppene som før.
export function panelSections(settings, groups, { ctx = null, visible = () => true, on = true, keep = [] } = {}, homes = HOMES) {
  const vis = settings.filter(visible);
  const c = on && ctx && homes[ctx] ? ctx : null;
  const moved = new Set();
  const out = [];
  if (c) {
    const home = homes[c];
    const own = vis.filter((d) => (d.bygg && c === 'build') || (d.group !== 'admin' && home.groups.includes(d.group)));   // R363: byggevalgene ligger i Admin, men løftes øverst i byggeskjermen når Admin er på
    const pulled = vis.filter((d) => d.group !== 'admin' && !home.groups.includes(d.group) && (d.home || homesOf(d, homes)).includes(c));
    const items = own.length ? [...own, ...pulled] : [];   // uten egne valg (vanlig spiller i byggeskjermen): ingen stedsgruppe
    for (const d of items) moved.add(d);
    if (items.length) out.push({ g: 'ctx.' + c, title: home.title, items, ctx: c });
  }
  for (const [g, title] of groups) {
    const all = vis.filter((d) => d.group === g), items = all.filter((d) => !moved.has(d));
    if (c && all.length && !items.length && !keep.includes(g)) continue;   // gruppa er flyttet helt opp
    out.push({ g, title, items });
  }
  return out;
}
// Kort logglinje når ⚙ åpnes med et sted øverst
export const ctxLogLine = (sec) => (sec?.ctx ? `⚙ åpnet: ${sec.ctx === 'build' ? 'bygging' : 'kamera'} øverst (${sec.items.length} valg)` : '');

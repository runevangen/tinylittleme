// Rene hjelpefunksjoner for innstillinger og testrapport (ingen DOM, så de kan testes i node).
// Selve innstillingslista (SETTINGS) bor i main.js, siden hver innstilling henger i variabler der.

// defs: [{id, label, def, get}] → liste over det som er endret fra standard
export function changedSettings(defs) {
  const out = [];
  for (const d of defs) {
    const v = d.get();
    if (!sameValue(v, d.def)) out.push({ id: d.id, label: d.label, value: v, def: d.def });
  }
  return out;
}
const sameValue = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : a === b);

// Eksport/import av innstillinger som tekst (kan limes inn i en melding og tilbake)
export const SETTINGS_TAG = 'tinylittleme-innstillinger';
export function exportSettings(defs, extra = {}) {
  const values = {};
  for (const d of defs) values[d.id] = d.get();
  return JSON.stringify({ tag: SETTINGS_TAG, ...extra, values });
}
// Returnerer {values} eller {error}. Ukjente nøkler og verdier av feil type hoppes over (rapporteres som `skipped`).
export function parseSettings(text, defs) {
  let o;
  try { o = JSON.parse(String(text).trim().replace(/^[^{]*/, '').replace(/[^}]*$/, '')); } catch { return { error: 'Ikke gyldig tekst' }; }
  if (!o || o.tag !== SETTINGS_TAG || typeof o.values !== 'object') return { error: 'Ikke innstillinger fra tinylittleme' };
  const values = {}, skipped = [];
  for (const [k, v] of Object.entries(o.values)) {
    const d = defs.find((x) => x.id === k);
    if (!d) { skipped.push(k); continue; }
    if (d.type === 'bool' && typeof v === 'boolean') values[k] = v;
    else if (d.type === 'range' && typeof v === 'number' && Number.isFinite(v)) values[k] = Math.min(d.max, Math.max(d.min, v));
    else if (d.type === 'select' && d.options.some(([val]) => val === v)) values[k] = v;
    else skipped.push(k);
  }
  return { values, skipped };
}

const fmt = (v) => (typeof v === 'number' ? String(+v.toFixed(3)) : typeof v === 'boolean' ? (v ? 'på' : 'av') : String(v));

// Testrapport som kan limes inn i en melding. info: se main.js (buildReportInfo).
export function formatReport(info) {
  const L = [];
  L.push(`tinylittleme testrapport · v${info.version} · ${info.level}`);
  L.push(`${info.when} · ${info.device}`);
  if (info.difficulty) L.push(`Vanskelighet: ${info.difficulty}`);
  if (info.where) L.push(`Skjerm oppe: ${info.where}`);
  if (info.buildName) L.push(info.buildName);   // R241: «Bro: bygglab/lab8 · 8/15 Materialer»
  if (info.buildCode) L.push(`Bygg (kode, kan limes inn med LIM INN): ${info.buildCode}`);
  if (info.buildTap) L.push(`Bygg (trykk): ${info.buildTap}`);   // R231
  if (info.buildRoles) L.push(`Bygg (roller): ${info.buildRoles}`);   // R157
  if (info.buildPhys) L.push(`Bygg (fysikk): ${info.buildPhys}`);   // R247
  if (info.verCheck) L.push(`Versjonsjekk: ${info.verCheck}`);
  L.push(`Skjerm ${info.screen} · ${info.platform || (info.touch ? 'touch' : 'tastatur/mus')} · ${info.fps}`);
  L.push(`Hoppvalg: ${info.preset} · tid ${info.clock} s · poeng ${info.points}`);
  if (info.camera) L.push(`Kamera: ${info.camera}`);
  if (info.metrics) L.push(`Kamera og styring: ${info.metrics}`);
  if (info.perf) L.push(`Scene: ${info.perf}`);
  if (info.fpsRun) L.push(`Fps-runde (R217):\n${info.fpsRun}`);
  L.push(`Figuren: (${info.pos.join(', ')}) · ${info.state}${info.target ? ` · neste: ${info.target}` : ''}`);
  L.push(`Lagret ${info.stats.saves} · tilbake ${info.stats.respawns} · knust ${info.stats.broken} · nullstilt ${info.stats.resets} · hard landing ${info.stats.hard}${info.stats.flew ? ' · FLYMODUS BRUKT' : ''}`);
  L.push('');
  if (info.changed.length) {
    L.push(`Innstillinger endret fra standard (${info.changed.length}):`);
    for (const c of info.changed) L.push(`- ${c.label}: ${fmt(c.value)} (standard ${fmt(c.def)})`);
  } else L.push('Innstillinger: alle på standard');
  L.push('');
  if (info.marks.length) {
    L.push('Markert av testeren:');
    for (const m of info.marks) {                         // v0.87: hver markering viser brettet og versjonen den ble gjort i (tiden starter på 0 for hvert brett), og eldre versjoner er merket, siden de kan være rettet
      const tag = [m.lv, m.v && m.v !== info.version ? `fra v${m.v}, kan være rettet` : ''].filter(Boolean).join(' · ');
      L.push(`- [${m.c} s${tag ? ' · ' + tag : ''}] (${m.pos.join(', ')}) ${m.detail || '(ingen tekst)'}`);
    }
    L.push('');
  }
  if (info.backlog?.length) {
    L.push('Til backloggen (idéer, ikke feil):');
    for (const m of info.backlog) L.push(`- [${m.c} s] ${m.detail}`);
    L.push('');
  }
  if (info.ratings?.length) {
    L.push('Vurderinger:');
    for (const r of info.ratings) L.push(`- [${r.c} s] ${r.detail} (${r.pos.join(', ')})`);
    L.push('');
  }
  L.push(`Siste hendelser (${info.events.length}):`);
  for (const e of info.events) L.push(`${String(e.c).padStart(6)} s  ${e.type}${e.detail ? ' ' + e.detail : ''}  (${e.pos.join(', ')}) ${e.st}`);
  return L.join('\n');
}

// ---------- gruppering av innstillingspanelet ----------
// Rekkefølgen her er det spilleren ser. En streng er én innstilling (id i SETTINGS i main.js); {sub, ids} er en sammenfoldet undermeny i gruppa.
// Nye innstillinger som ikke står her havner sist i sin egen `group` (fra SETTINGS), så det er trygt å glemme dem, men legg dem gjerne inn her.
 // R188: «Topp 10»: de innstillingene du endrer oftest (telles i tlm.setuse), fylt opp med en fast startliste
export const TOP = { n: 10, key: 'tlm.setuse', defaults: ['difficulty', 'lang', 'vol', 'music', 'camsens', 'btnscale', 'fov', 'gfx', 'minimap', 'help'] };
// R400 (fra Rune): disse ti står framme i ⚙; alt annet ligger bak «Flere valg». Knappestørrelse og gyro vises bare på mobil.
export const FRONT = { key: 'tlm.setmore', ids: ['difficulty', 'lang', 'vol', 'music', 'gyro', 'camsens', 'btnscale', 'camdist', 'gfx', 'help'], touch: ['gyro', 'btnscale'] };
export const frontIds = (avail, touch = true) => FRONT.ids.filter((id) => avail.includes(id) && (touch || !FRONT.touch.includes(id)));
export const bumpUse = (use, id) => ({ ...(use && typeof use === 'object' ? use : {}), [id]: ((use && +use[id]) || 0) + 1 });
export function topIds(use, avail, defaults = TOP.defaults, n = TOP.n) {
  const ok = new Set(avail), u = use && typeof use === 'object' ? use : {};
  const used = Object.keys(u).filter((id) => ok.has(id) && +u[id] > 0).sort((a, b) => u[b] - u[a] || avail.indexOf(a) - avail.indexOf(b));
  return [...new Set([...used, ...defaults.filter((id) => ok.has(id))])].slice(0, n);
}
// R193: favoritter (stjerne på hver innstilling): egen liste øverst, over Topp 10
export const FAV = { key: 'tlm.setfav' };
export const favIds = (favs, avail) => { const ok = new Set(avail); return (Array.isArray(favs) ? favs : []).filter((id, i, a) => ok.has(id) && a.indexOf(id) === i); };
export const toggleFav = (favs, id) => { const a = Array.isArray(favs) ? favs.filter((x) => typeof x === 'string') : []; return a.includes(id) ? a.filter((x) => x !== id) : [...a, id]; };
export const GROUPS = [
  ['spill', 'Spill'], ['innhold', 'Innhold og utfordring'], ['styring', 'Styring'], ['figur', 'Figuren'], ['kamera', 'Kamera'],
  ['rom', 'Rom: ny eller gammel utgave'], ['grafikk', 'Grafikk og ytelse'], ['hjelp', 'Hjelp og veiledning'], ['lyd', 'Lyd og stemme'], ['test', 'Test og tilbakemelding'], ['admin', 'Admin'],
];
export const LAYOUT = {
  spill: ['lang', 'setctx', 'autosave', 'startscreen', 'confirm2', 'lostreturn', 'showlogo', 'firstrun'],
  innhold: ['puzzles', 'gates', 'goals', 'missing', 'crumbs', 'rewards', 'story', 'dukkehus', 'draug', 'ants', 'boss', 'creatures', 'wasp', 'wasplevel', 'toys', 'varmood', 'vartwist', 'combo', 'kick', 'flood', 'beadsolid', 'lego'],
  bygging: ['buildphys', { sub: 'Byggeskjerm', ids: ['buildcost', 'builduxland', 'buildcap', 'brofart', 'buildlive', 'boyningsforsterkning', 'buildliveants', 'buildbounce', 'buildstress', 'buildbreakfx', 'buildfine', 'builddbl', 'buildloupe', 'buildloupezoom', 'buildloupesize', 'buildtex', 'buildlego', 'buildghost', 'buildloads', 'buildcine', 'buildshare', 'buildprune', 'buildtruss', 'buildsee', 'squaretip', 'buildcard', 'buildfromto', 'partsfromstart', 'autonextload', 'buildnext'] },
    { sub: 'Rutenett (broene og Byggeskolen)', ids: ['gridguide', 'buildgridstress', 'buildgridpeak', 'buildmirror', 'buildswapsteel', 'buildbrace', 'buildtruss2', 'gridplaylock'] },
    { sub: 'Byggeskolen og Bygglab', ids: ['schoolcard', 'gridstage', 'gridlock', 'buildround2', 'fagverkcard', 'buildmoved', 'buildreal', 'buildobj', 'buildstory', 'buildinworld', 'buildworldtrans', 'buildhero3d', 'buildgait', 'builddeckwalk'] },
    { sub: '3D-lab', ids: ['build3d', 'build3dlock', 'buildghostworld'] },
    { sub: 'Visning og regler', ids: ['buildstars2', 'build25d', 'buildview25', 'buildtilt', 'buildstyle', 'buildcable', 'buildsnap', 'buildslow', 'buildbudget', 'buildbonus', 'labstart'] }],
  styring: ['steermode', 'calmspeed', 'calmback', 'calmside', 'oneturn', 'onefine', 'onelook', 'preset', 'gyro', 'help', 'lefty', 'stickfloat', 'stickcurve', 'stickdead', 'btnscale', 'speedscale', 'inertia', 'autograb', 'magnet', 'aimthrow', 'lookturn', 'dbltap', 'showcenter', 'showmapbtn', 'vib',
    { sub: 'Mus og tastatur (PC)', ids: ['pcbtns', 'mousesens', 'mouselook'] }],
  figur: ['stepadapt', 'reactanim', 'idlewink', 'shimmy', 'roll', 'careful', 'ropeheavy', 'turnsteps', 'stepover', 'climbfeel', 'gripposes', 'vaultanim'],
  kamera: ['camglide', 'followstr', 'camdist', 'fov', 'pitchbase', 'lookahead', 'camassist', 'fade', 'fadeop', 'camsens', 'camrelay', 'blob', 'view', 'fovauto',
    { sub: 'Skulderkamera', ids: ['shdist', 'shoff', 'shside', 'xhair'] }],
  rom: ['nextgfx', 'nextgfx_stue', 'nextgfx_bad'],   // R473: ett valg per rom som har ny utgave
  grafikk: ['gfx', 'grade', 'gradefilter', 'softlight', 'ao', 'rays', 'dust', 'floordetail', 'walldetail', 'veggting', 'romform', 'romlys', 'fallhoyde', 'clutter', 'resq', 'texsmall', 'lowprofile', 'herolod', 'fps'],
  hjelp: ['difficulty', 'tband', 'tbsize', 'guide', 'goalarrow', 'shortcuthint', 'compassmode', 'beacon', 'minimap', 'markers', 'markrank', 'drawercue', 'griphi', 'failhint', 'bubbles', 'hudtech', 'puzcam', 'gatecam', 'questline', 'waypeek', 'slickhint', 'slickmark', 'keyhelp', 'stuehint', 'floodwarn', 'landwarn', { sub: 'Nivåstart', ids: ['introsweep', 'intromark', 'introhint'] }],
  lyd: ['sound', 'vol', 'music', 'musicvol', 'spotifymix', 'musicduck', 'voice', 'voicespeech', 'voicevol', { sub: 'Pust og lydnivåer', ids: ['restbreath', 'mix_breath', 'mix_steps', 'mix_move', 'mix_things', 'mix_toys', 'mix_room'] }],
  test: ['bench', 'qbtn', 'stats', 'replies'],
};
// R363 (fra Rune): byggevalgene er for finjustering: alt i LAYOUT.bygging, og alt som heter build…/grid…, flyttes til Admin (undermenyer «Bygging: …»). Spillerne får det nye som standard og ser ingen byggevalg.
export const BUILD_IDS = new Set(LAYOUT.bygging.flatMap((e) => (typeof e === 'string' ? [e] : e.ids)));
export const isBuildSetting = (d) => d.group === 'bygging' || BUILD_IDS.has(d.id) || /^(build|grid|lab(hint|pieces)$)/.test(d.id);
// En spiller som har endret et byggevalg før det ble skjult, får standarden tilbake én gang (det kan ikke lenger endres uten Admin). Admin beholder sine. Returnerer id-ene som ble satt.
export function resetHiddenBuild(settings, store, admin) {
  if (!store || store.get('tlm.bygg363', false) === true) return [];
  store.set('tlm.bygg363', true); if (admin) return [];
  const ch = settings.filter((d) => d.bygg && !sameValue(d.get(), d.def)); for (const d of ch) d.set(d.def); return ch.map((d) => d.id);
}
export const layoutIds = () => Object.values(LAYOUT).flatMap((l) => l.flatMap((e) => (typeof e === 'string' ? [e] : e.ids)));
// Setter group/sub på hver innstilling og sorterer lista etter oppsettet (ukjente id-er beholder sin gruppe og står sist). Admin røres ikke.
export function applyLayout(settings) {
  const rank = new Map(); let i = 0;
  for (const [g, list] of Object.entries(LAYOUT)) for (const e of list) for (const id of (typeof e === 'string' ? [e] : e.ids)) {
    rank.set(id, { g, sub: typeof e === 'string' ? null : e.sub, r: i++ });
  }
  for (const d of settings) { const r = rank.get(d.id); if (r && d.group !== 'admin') { d.group = r.g; d.sub = r.sub; } }
  for (const d of settings) if (d.group !== 'admin' && isBuildSetting(d)) { d.group = 'admin'; d.sub = `Bygging: ${rank.has(d.id) && d.sub ? d.sub : 'annet'}`; d.bygg = true; }   // R363
  const order = new Map(settings.map((d, k) => [d, k]));
  settings.sort((a, b) => (rank.get(a.id)?.r ?? 1e6 + order.get(a)) - (rank.get(b.id)?.r ?? 1e6 + order.get(b)));
  return settings;
}

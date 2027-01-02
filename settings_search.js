// Søket i ⚙ (R474, fra Rune): ren logikk uten DOM (test_settings_search.mjs). Tåler skrivefeil, flere ord i vilkårlig rekkefølge og lignende ord, på norsk og engelsk, uten nett.
// Ord spillere bruker → innstillingene de trolig leter etter. De første i hver liste kommer øverst.
export const WORDS = [
  ['rask raskere treg tregt sakte fart hastighet tempo løpe gå går speed fast slow run walk', ['speedscale', 'calmspeed', 'camsens', 'inertia', 'oneturn', 'followstr']],
  ['mørk mørkt lys lysere lyst dark bright light brightness', ['varmood', 'grade', 'gradefilter', 'softlight', 'rays', 'fallhoyde', 'romlys']],
  ['hakk hakker hakking lag lagg ytelse treig batteri varm stutter performance laggy battery fps', ['fps', 'gfx', 'lowprofile', 'resq', 'texsmall', 'nextgfx', 'nextgfx_stue', 'nextgfx_bad']],
  ['kvalme svimmel uvel urolig rolig nausea dizzy sick calm motion', ['calmspeed', 'calmback', 'calmside', 'followstr', 'landwarn', 'gyro']],
  ['zoom avstand nærmere lenger nær unna vidvinkel distance closer far', ['camdist', 'fov', 'fovauto', 'shdist']],
  ['stille mute demp bråk støy volum volume quiet loud høyt', ['vol', 'sound', 'music', 'musicvol', 'voicevol', 'musicduck']],
  ['lenke sang låt spotify song', ['music', 'musicvol', 'spotifymix', 'musicduck']],
  ['snakke prate prat tale talk speech', ['voice', 'bubbles', 'voicespeech', 'voicevol']],
  ['stikke joystick tommel styre kontroll controls thumb stick', ['steermode', 'stickfloat', 'stickcurve', 'stickdead', 'oneturn', 'camrelay']],
  ['vri vippe titte snu hodet tilt look head', ['gyro', 'lookturn', 'camsens']],
  ['knapp knapper store små størrelse button size big small', ['btnscale', 'tbsize', 'showmapbtn', 'showcenter', 'pcbtns']],
  ['lett vanskelig enklere hjelp nybegynner ekspert easy hard help beginner expert difficulty', ['difficulty', 'help', 'buildlevel', 'buildhelp']],
  ['penger dyrt gratis pris koster budsjett money free price cost', ['buildcost', 'buildbudget', 'buildstars2']],
  ['ny nye gammel gamle utgave rom barnerom barnerommet stue stua bad badet beta utseende version old new room nursery living bathroom', ['nextgfx', 'nextgfx_stue', 'nextgfx_bad', 'gfx']],
  ['norsk engelsk språk english norwegian language', ['lang']],
  ['insekt insekter kryp skummel redd edderkopp insects bugs scary spider', ['creatures', 'ants', 'wasp', 'wasplevel', 'boss', 'draug']],
  ['klær hatt pynt utseende clothes hat outfit', ['rewards']],
  ['pil piler retning vei finne arrow direction way', ['goalarrow', 'compassmode', 'guide', 'markers', 'beacon', 'minimap']],
  ['tekst bokser beskjed meldinger forstyrrer text boxes messages', ['calmtext', 'calmhelp', 'bubbles', 'tband', 'hudtech']],
  ['film sakte slowmotion slowmo movie cinema', ['buildcine', 'buildcine3d', 'calmfilm', 'buildbreakfx', 'camtake', 'buildslow']],
  ['lupe glass forstørrelse magnifier', ['buildloupe', 'buildloupezoom', 'buildloupesize']],
  ['lagre lagring fremgang fortsett save progress continue', ['autosave', 'confirm2']],
  ['grafikk bilde pen penere graphics pretty', ['gfx', 'nextgfx', 'nextgfx_stue', 'nextgfx_bad', 'grade', 'walldetail']],
].map(([w, ids]) => ({ w: w.split(' '), ids }));

const STOP = new Set('er for og i på til av en et å det den de med the a an is too to of and my jeg vil ha min mitt mye litt alt så tiny spillet game'.split(' '));
export const fold = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/é/g, 'e').replace(/[^a-z0-9æøå]+/g, ' ').trim();
// æøå kan skrives ae, o, a: samme nøkkel for begge
const plain = (s) => s.replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a');
// Avstand i tastetrykk (bokstav for mye, for lite, feil eller to byttet om); stopper når den er over max
export function typoDist(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= b.length; j++) { const e = a[i - 1] === b[j - 1] ? 0 : 1; c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + e); if (p2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); if (c[j] < lo) lo = c[j]; }
    if (lo > max) return max + 1; p2 = p; p = c;
  }
  return p[b.length];
}
const room = (n) => (n >= 8 ? 2 : n >= 4 ? 1 : 0);   // hvor mange skrivefeil et ord tåler
// Hvor godt treffer ordet q ordet w? 0 = ikke. Begge er ferdig forenklet med plain(fold())
export function wordScore(q, w) {
  if (q === w) return 10; if (w.startsWith(q)) return q.length > 1 ? 8 : 3; if (q.length > 2 && w.includes(q)) return 6;
  if (w.length >= 4 && q.length - w.length <= 3 && q.startsWith(w)) return 5;   // bøyde former: «kameraet» → kamera
  const r = room(q.length); if (r && w.length > 3 && w[0] === q[0]) { const d = Math.min(typoDist(q, w, r), w.length > q.length ? typoDist(q, w.slice(0, q.length), r) : 9); if (d <= r) return 5 - d; }
  return 0;
}
// Forbereder innstillingene én gang: [{ id, name, more, group }] (name = det som står på raden, more = lang forklaring)
export const indexSettings = (items) => items.map((d, n) => { const cut = (s) => plain(fold(s)).split(' ').filter(Boolean), all = cut(d.name); return { id: d.id, n, head: all.slice(0, 5), name: all.slice(5), group: cut(d.group), more: cut(`${d.more || ''} ${d.id}`) }; });
const best = (q, ws) => { let b = 0; for (const w of ws) { const s = wordScore(q, w); if (s > b) b = s; if (b === 10) break; } return b; };
// Ut: id-ene, beste treff først. Alle ordene må treffe; gjør ingen det, holder det med noen av dem.
export function searchSettings(index, query, max = 20) {
  const all = fold(query).split(' ').filter(Boolean), kept = all.filter((w) => !STOP.has(w)), qs = (kept.length ? kept : all).map(plain); if (!qs.length) return [];
  const syn = qs.map((q) => { const m = new Map(); for (const g of WORDS) { const s = best(q, g.w.map(plain)); if (s >= 4 && (s >= 8 || q.length > 3)) g.ids.forEach((id, i) => m.set(id, Math.max(m.get(id) || 0, s * 1.3 - i * 0.9))); } return m; });
  const hits = index.map((d) => {
    let sum = 0, n = 0;
    qs.forEach((q, i) => { const s = Math.max(best(q, d.head) * 1.5, best(q, d.name), best(q, d.group) * 0.6, best(q, d.more) * 0.5, syn[i].get(d.id) || 0); if (s >= 2) { sum += s; n++; } });
    return { id: d.id, n: d.n, hit: n, s: sum };
  }).filter((h) => h.hit);
  const top = Math.max(0, ...hits.map((h) => h.hit)), ok = hits.filter((h) => h.hit === top).sort((a, b) => b.s - a.s || a.n - b.n), lim = ok.length ? ok[0].s * 0.3 : 0;
  return ok.filter((h) => h.s >= lim).slice(0, max).map((h) => h.id);
}

// Ny grafikk i Barnerommet (beta): ren logikk uten DOM og three (testes i node: test_nextgfx.mjs). Tegningen er nextgfx_view.js, som bare lastes når valget er på.
// Filene ligger i beta3d/: rom.json (former, materialer, teksturer), rom.bin (hjørnepunkter), lys.webp (ferdig utregnet lys) og probe.bin (lyset i lufta, til alt som beveger seg).
// bounce: hvor mye relieffet synes i lyset; maxTris/maxCalls: tak for hele bildet; waitMs: så lenge ventes det på filene før det gamle rommet brukes.
export const NEXT = { key: 'tlm.nextgfx', level: 'barnerom', dir: 'beta3d/', sun: [40.5, 45, -33], sunE: [2.9, 2.01, 1.02], exposure: 1.1, env: 0.4, waitMs: 25000, blobs: 120, lift: 0.88, liftFoe: 1.4, caps: { calls: 156, tris: 80000, texMB: 60 } };
// R475: ett oppsett per rom. key: valget i ⚙, win: rutene (midten, til skyggene i lufta), winGl: det samme i shaderen, env: speilbildet (fargene på gulv, tak og vegger, og rutene), ute: gulvbordene utenfor veggen (uv = x * a + b), garden: hagen bak hver rute.
export const NEXT_ROOMS = {
  barnerom: { ...NEXT, win: [[29, 31, -9]], winGl: 'vec3( 29.0, 31.0, - 9.0 )', size: [60, 56, 48], ute: { s: 20, x: 30, z: 28, u: 0.62, v: 0.63 },
    spec: { floor: [0.62, 0.36, 0.18], wall: [0.42, 0.56, 0.66], panes: [[14, 17, 29.5, 18, -9, 'E']] }, garden: [{ x: 30.05, z: -9, face: 'E', r: 13 }] },
  stue: { ...NEXT, key: 'tlm.nextgfx.stue', level: 'stue', dir: 'beta3d/stue/', sun: [-16.8, 50.4, -55.6], sunE: [3.1, 2.3, 1.35], win: [[-3, 31, -27], [-49, 31, -27]], winGl: 'vec3( ngW.x < - 23.8 ? - 49.0 : - 3.0, 31.0, - 27.0 )', size: [134, 56, 52], ute: { s: 26, x: 67, z: 28, u: 0.2, v: 0.1 },
    spec: { floor: [0.5, 0.3, 0.16], wall: [0.6, 0.54, 0.42], panes: [[30, 18, -3, 18, -27.5, 'N'], [20, 18, -49, 18, -27.5, 'N']] }, garden: [{ x: -3, z: -28.05, face: 'N', r: 21 }, { x: -49, z: -28.05, face: 'N', r: 15 }] },
  bad: { ...NEXT, key: 'tlm.nextgfx.bad', level: 'bad', dir: 'beta3d/bad/', sun: [58, 51.4, -5], sunE: [3.0, 2.25, 1.35], win: [[25.5, 30.6, -14.8]], winGl: 'vec3( 25.5, 30.6, - 14.8 )', size: [53, 50, 48], ute: { s: 24, x: 0, z: 0, u: 0, v: 0 },
    spec: { floor: [0.6, 0.42, 0.32], wall: [0.36, 0.55, 0.5], panes: [[11, 12, 26, 18, -14.8, 'E']] }, garden: [{ x: 26.55, z: -14.8, face: 'E', r: 12 }] },
};
export const nextRoom = (levelId) => NEXT_ROOMS[levelId] || NEXT_ROOMS.barnerom;

// Er valget på? ?nextgfx=1/0 i adressen går foran det lagrede valget (og lagres av main.js).
export function nextParam(search = '') { const m = /[?&]nextgfx=([01])(?:&|$)/.exec(String(search)); return m ? m[1] === '1' : null; }
export const nextWanted = (stored, search = '') => nextParam(search) ?? stored === true;
// Skal det nye rommet brukes nå? Bare i rom som har ny utgave, og aldri med Enkel grafikk eller Lav profil «På» (da er poenget å spare telefonen)
export const nextActive = ({ want, levelId, gfxLow = false, lowMode = 'auto', webgl2 = true }) => !!want && Object.hasOwn(NEXT_ROOMS, levelId) && !gfxLow && lowMode !== 'on' && webgl2;
export const nextBlocked = ({ gfxLow = false, lowMode = 'auto' }) => gfxLow || lowMode === 'on';

const num = (v) => Number.isInteger(v) && v >= 0;
const vec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
// Sjekker rom.json. Ut: liste med feil (tom = i orden). Filnavn må ligge i samme mappe.
export function checkRoom(j, { light = true } = {}) {
  const e = [], file = (f) => typeof f === 'string' && /^[\w.-]+$/.test(f);
  if (!j || j.v !== 1) return ['ukjent format'];
  if (!num(j.verts) || !num(j.tris) || !j.verts || !j.tris) e.push('mangler verts/tris');
  if (!Array.isArray(j.objects) || !j.objects.length) return [...e, 'ingen objekter'];
  const M = j.materials || {}, T = j.textures || {};
  for (const o of j.objects) {
    if (!o.box) e.push(`objekt ${o.id}: mangler box`);
    if (!M[o.mat]) e.push(`objekt ${o.id}: ukjent materiale ${o.mat}`);
    if (![o.v0, o.vn, o.i0, o.in].every(num) || o.v0 + o.vn > j.verts || o.i0 + o.in > j.tris * 3 || o.in % 3) e.push(`objekt ${o.id}: tallene går utenfor`);
  }
  for (const [n, m] of Object.entries(M)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && !T[m[k]]) e.push(`materiale ${n}: ukjent tekstur ${m[k]}`);
  for (const [n, t] of Object.entries(T)) if (!file(t.file)) e.push(`tekstur ${n}: ugyldig fil`);
  if (light) {
    if (!j.lm || !file(j.lm.file) || !(j.lm.range > 0)) e.push('mangler lyskart');
    const p = j.probes; if (!p || !file(p.file) || ![p.nx, p.ny, p.nz].every((n) => num(n) && n > 1) || (p.range !== undefined && !(p.range > 0)) || !vec3(p.min) || !vec3(p.max)) e.push('mangler prober');
  }
  return e;
}
export const binBytes = (j) => j.verts * 28 + j.tris * 12;   // pos 12, nrm 4, uv 8, uv1 4, og 4 byte per indeks
// Deler rom.bin i utsnitt (ingen kopiering). Kaster hvis lengden ikke stemmer.
export function splitBin(buf, j) {
  if (buf.byteLength !== binBytes(j)) throw new Error(`rom.bin er ${buf.byteLength} byte, ventet ${binBytes(j)}`);
  const n = j.verts; return { pos: new Float32Array(buf, 0, n * 3), nrm: new Int8Array(buf, n * 12, n * 4), uv: new Float32Array(buf, n * 16, n * 2), uv1: new Uint16Array(buf, n * 24, n * 2), idx: new Uint32Array(buf, n * 28, j.tris * 3) };
}
// Objekter med samme box og materiale er ett tegnekall: [{ box, mat, vn, in, parts }] i fast rekkefølge
// boxes: id-ene til boksene i brettet. Det som ikke er en boks (lister, plakater, dør, håndtak, pynt) tones aldri ut hver for seg, så like materialer går i ett tegnekall.
export const FREE = 'pynt';
// optional: ting som bare finnes i noen utgaver av brettet (Lett mot Medium); de tegnes ikke når boksen mangler
// id-ene som skal tegnes hver for seg: boksene i brettfila, men valgfrie ting bare når de står i brettet slik det spilles (was: brettfila, boxes: brettet nå)
export const drawIds = (was, boxes, optional = [], extra = []) => new Set([...[...was].filter((id) => !optional.includes(id)), ...boxes.map((b) => b.id), ...extra]);
export function groupParts(objects, boxes = null, optional = []) {
  const m = new Map(); for (const o0 of objects) { if (boxes && !boxes.has(o0.box) && optional.includes(o0.box)) continue; const o = boxes && !boxes.has(o0.box) ? { ...o0, box: FREE } : o0, k = `${o.box}|${o.mat}`; let g = m.get(k); if (!g) m.set(k, g = { box: o.box, mat: o.mat, vn: 0, in: 0, parts: [] }); g.parts.push(o); g.vn += o.vn; g.in += o.in; }
  return [...m.values()];
}
// Bufferne for én gruppe. Ett objekt: utsnitt av fila. Flere: kopiert sammen med flyttede indekser.
export function groupBuffers(b, g) {
  const I = g.vn > 65535 ? Uint32Array : Uint16Array, idx = new I(g.in), one = g.parts.length === 1, p0 = g.parts[0];
  const cut = (a, s) => { if (one) return a.subarray(p0.v0 * s, (p0.v0 + p0.vn) * s); const o = new a.constructor(g.vn * s); let at = 0; for (const p of g.parts) { o.set(a.subarray(p.v0 * s, (p.v0 + p.vn) * s), at); at += p.vn * s; } return o; };
  let vo = 0, io = 0; for (const p of g.parts) { for (let i = 0; i < p.in; i++) { const q = b.idx[p.i0 + i]; if (q >= p.vn) throw new Error(`indeks utenfor i ${p.id}`); idx[io++] = q + vo; } vo += p.vn; }
  return { pos: cut(b.pos, 3), nrm: cut(b.nrm, 4), uv: cut(b.uv, 2), uv1: cut(b.uv1, 2), idx };
}
// Fra verdenspunkt til plass i probe-rutenettet (0–1): uvw = p * k + o. Den første og siste proben står helt ute på min og max.
export function probeMap(p) {
  const n = [p.nx, p.ny, p.nz], s = n.map((c, i) => (c - 1) / c / (p.max[i] - p.min[i]));
  return { k: s, o: n.map((c, i) => 0.5 / c - p.min[i] * s[i]) };
}
// Teksturminnet på GPU i MB (RGBA8 med mipmap-kjede; lyskartet har ikke mipmap)
export function texMemMB(j, half = false) { let b = j.lm ? j.lm.w * j.lm.h * 4 : 0; for (const t of Object.values(j.textures || {})) b += t.w * t.h * 4 * 4 / 3 / (half ? 4 : 1); if (j.probes) b += j.probes.nx * j.probes.ny * j.probes.nz * 4; return b / 1048576; }
// Budsjett for hele bildet: liste med det som er over
export function overNext(s, c = NEXT.caps) { const w = []; if (s.calls > c.calls) w.push(`tegnekall ${s.calls} > ${c.calls}`); if (s.tris > c.tris) w.push(`trekanter ${s.tris} > ${c.tris}`); if (s.texMB > c.texMB) w.push(`teksturminne ${Math.round(s.texMB)} > ${c.texMB} MB`); return w; }
// Solas styrke der den treffer rett på (samme tall som i lyskartet: 1 = flaten viser sin egen farge)
export const sunOf = (j) => (vec3(j.lm?.sun) ? j.lm.sun : NEXT.sunE);
// Skyggen av en ting på underlaget (R464): formen under tingen (hx, hz, avrundet r, dreid rot), mørk og skarp der den berører (soft), og en myk hale bort fra vinduet (len, retning dx, dz).
// b = { min, max, rot?, hx?, hz?, round?, tail? }, top = flaten under. Løftes tingen, blir skyggen mykere, svakere og uten berøringskant.
// Leker som ikke fyller boksen sin: delene som berører underlaget, som andeler av boksen [x, z, halv bredde, halv dybde, ekstra]
export const SHAPES = {
  rockinghorse: [[0.5, 0.17, 0.3, 0.05, { tail: 0.5 }], [0.5, 0.83, 0.3, 0.05, { tail: 0.5 }], [0.5, 0.5, 0.34, 0.3, { r: 0.6, soft1: 0.8, a: 0.5, edge: 0, tail: 1.2 }]],
  bag: [[0.5, 0.5, 0.36, 0.34, { r: 1.9, soft1: 1, a: 0.72, edge: 0.3, tail: 1.4 }]],
  windup: [[0.5, 0.5, 0.42, 0.4, { r: 0.2, tail: 1.2 }]],
  toycar: [[0.5, 0.5, 0.45, 0.42, { r: 0.4, tail: 0.8 }]],
};
export function shapesOf(b) {
  const S = SHAPES[b.kind]; if (!S) return [b]; const w = b.max[0] - b.min[0], d = b.max[2] - b.min[2];
  return S.map(([x, z, hx, hz, o]) => { const cx = b.min[0] + x * w, cz = b.min[2] + z * d; return { min: [cx - hx * w, b.min[1], cz - hz * d], max: [cx + hx * w, b.max[1], cz + hz * d], ...o }; });
}
export const winAt = (w, x) => w.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));   // nærmeste rute
export function shadowOf(b, top, wins = NEXT_ROOMS.barnerom.win) {
  const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, h = Math.max(0, b.min[1] - top), H = b.max[1] - b.min[1], hx = b.hx ?? (b.max[0] - b.min[0]) / 2, hz = b.hz ?? (b.max[2] - b.min[2]) / 2, m = Math.min(hx, hz);
  const WINDOW = winAt(wins, x), wx = x - WINDOW[0], wz = z - WINDOW[2], d = Math.hypot(wx, wz) || 1, up = Math.max(0.5, WINDOW[1] - top), far = b.far ?? 3, k = Math.max(0, 1 - h / far);
  const len = Math.min(b.tail ?? 1.6, H * 0.8 * Math.min(1.4, d / up)), kr = b.round ? 0.62 : 1;   // en kule berører bare i midten
  return { x, y: top, z, hx: hx * kr, hz: hz * kr, r: b.round ? m * kr : Math.min(m, b.r ?? 0.18), rot: b.rot || 0, dx: wx / d, dz: wz / d, len: len * k, soft: (b.soft1 ?? Math.min(0.5, 0.1 + m * 0.14)) + h * 0.22 + (b.round ? m * 0.3 : 0), a: (b.a ?? 1) * k * k, hit: (b.edge ?? 1) * Math.max(0, 1 - h / 0.35) };
}
// En boks kan være flyttet eller gjort bredere av vanskelighetsgraden (krakken på Lett). Formen følger boksen: p = flytt, s = skaler, eller null når den står som i brettfila.
export function fitBox(from, to) {
  if (!from || !to || [0, 1, 2].every((i) => Math.abs(from.min[i] - to.min[i]) < 1e-4 && Math.abs(from.max[i] - to.max[i]) < 1e-4)) return null;
  const s = [0, 1, 2].map((i) => (to.max[i] - to.min[i]) / (from.max[i] - from.min[i] || 1)); return { s, p: [0, 1, 2].map((i) => to.min[i] - from.min[i] * s[i]) };
}
// Småting som skal vekk i den nye grafikken: alt som ligger oppå møbler og leker (der skjærer det gjennom de nye formene). Litt blir igjen på gulvet.
export const keepClutter = (y, floorY = 0) => y < floorY + 0.3;
// Gulvdetaljer: flekker og fuger (flate) er allerede i det nye gulvet; smuler oppå ting skal vekk. Perler, blyanter og viskelær er faste i fysikken og blir alltid stående.
export const keepDetail = (type, y, floorY = 0) => type !== 'PlaneGeometry' && (type !== 'DodecahedronGeometry' || y < floorY + 0.6);
// Kantlys på hyller: svakt, og bare nær figuren
export const shelfGlow = (d) => 0.34 * Math.max(0, Math.min(1, (17 - d) / 7));

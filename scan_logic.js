// R194: skannet rom (LiDAR, GLB) som bane, trinn 1. Ren logikk (ingen DOM, ingen three), testes i node: test_scan.mjs.
// Inn: trekanter i verdensrom (meter, y opp) = { pos: [x,y,z, …], idx?: [a,b,c, …] }. Ut: en scene (docs/scene.schema.json, cm) med faste bokser (voxel, flettet),
// slik at `sceneToRoom` (leditor_logic.js) gjør den om til et brett. GLB-en tegnes som utseende (scan_view.js) med `transform` (skala 20 = meter → enheter, 1 enhet = 5 cm).
// Deterministisk: samme trekanter og valg gir samme scene. Skannefiler og bilder lagres aldri her (bare tall).

// R195: figurens hopprekkevidde i cm. Samme som banebyggeren: RISE_MAX 4,5 enheter (scene2level_core.js) × 5 cm. En flate høyere enn dette over en annen kan ikke hoppes opp på.
export const FIG_HOP = 22;
export const SCAN = {
  maxFileMB: 80,            // større filer avvises (velg lavere detalj i Scaniverse/Polycam)
  maxTris: 1500000,         // flere trekanter avvises
  cellCm: 8,                // voxel-celle (5–10 cm er normalt)
  minCellCm: 5, maxCellCm: 40,
  maxBoxes: 450,            // tak på antall bokser; over det brukes grovere celle. (Brett lagres lokalt og valideres til maks 600 bokser / 150 kB, se rooms_logic.js)
  maxDimM: 30,              // rommet kan ikke være større enn dette (x/z)
  minHeightCm: 120, maxHeightCm: 600,
  maxCells: 40e6,           // tak på voxelnettet (minne)
  floorBinM: 0.02, floorMinAreaM2: 0.5, floorFrac: 0.12,   // gulvet: laveste horisontale lag med minst 12 % av det tetteste laget
  clearCm: 12,              // fri høyde for startpunktet
  unitsPerM: 20,            // meter → spillenheter (1 enhet = 5 cm)
  goalMinTopCm: 12, goalMinAreaCm2: 100, goalMax: 8,
  // R195: finere kollisjon og klatring
  hopCm: FIG_HOP,           // høyeste hopp opp fra én flate til en annen
  dropCm: 120,              // lengste fall figuren regnes å ta seg ned fra (nåbarhet)
  stepCm: 18,               // trinnhøyde i trapper som hugges ut av høye klosser (hele ruter, minst én)
  stairMaxCm: 90,           // klosser (median-høyde) høyere enn dette får ikke trapp (skap, vegger)
  lowCm: 6,                 // tynne ting under denne høyden (tepper, kabler, lister) fjernes fra kollisjon: de blir bare utseende
  fillMaxM3: 3,             // lukkede hulrom (innsiden av en sofa) opp til dette volumet fylles; større er rommet selv
  detail: 'normal',
};
// kollisjonsdetalj → rutestørrelse (cm). FIN 5, NORMAL 8, GROV 12 (samme som valget på skannskjermen)
export const DETAIL = { fin: 5, normal: 8, grov: 12 };
export const detailCell = (d) => DETAIL[d] || DETAIL.normal;
export const detailOf = (cell) => (cell <= 6 ? 'fin' : cell >= 11 ? 'grov' : 'normal');
const R1 = (n) => Math.round(n * 10) / 10;

// Trekantene som en liste (ax,ay,az, bx,by,bz, cx,cy,cz). `idx` er valgfri (uten: tre og tre hjørner).
export function triCount(m) { const n = m && m.idx ? m.idx.length : m && m.pos ? Math.floor(m.pos.length / 3) : 0; return Math.floor(n / 3); }
function vertsOf(m, t, o) { const i = m.idx ? [m.idx[t * 3], m.idx[t * 3 + 1], m.idx[t * 3 + 2]] : [t * 3, t * 3 + 1, t * 3 + 2], p = m.pos; for (let k = 0; k < 3; k++) { o[k * 3] = p[i[k] * 3]; o[k * 3 + 1] = p[i[k] * 3 + 1]; o[k * 3 + 2] = p[i[k] * 3 + 2]; } return o; }
// persentil som trimmer minst 3 punkter i hver ende (en løs støytrekant har tre hjørner), ellers q·n
const pct = (arr, q) => { const a = Float64Array.from(arr).sort(), n = a.length, t = n < 30 ? 0 : Math.max(3, Math.round((q < 0.5 ? q : 1 - q) * n)); return q < 0.5 ? a[Math.min(n - 1, t)] : a[Math.max(0, n - 1 - t)]; };

// 1) gulvnivå (meter): laveste tette, horisontale lag (ikke støypunkter under gulvet). null hvis ingen.
export function findFloor(m, o = {}) {
  const S = { ...SCAN, ...o }, n = triCount(m), v = new Float64Array(9), bin = new Map();
  let maxA = 0;
  for (let t = 0; t < n; t++) {
    vertsOf(m, t, v);
    const ux = v[3] - v[0], uy = v[4] - v[1], uz = v[5] - v[2], wx = v[6] - v[0], wy = v[7] - v[1], wz = v[8] - v[2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, len = Math.hypot(nx, ny, nz); if (!(len > 1e-12)) continue;
    if (Math.abs(ny) / len < 0.85) continue;   // bare omtrent horisontale flater
    const a = len / 2, y = (v[1] + v[4] + v[7]) / 3, k = Math.floor(y / S.floorBinM);
    const e = bin.get(k) || { a: 0, ay: 0 }; e.a += a; e.ay += a * y; bin.set(k, e); if (e.a > maxA) maxA = e.a;
  }
  if (!(maxA >= S.floorMinAreaM2)) return null;
  const keys = [...bin.keys()].sort((p, q) => p - q);
  for (const k of keys) {
    if (bin.get(k).a < S.floorFrac * maxA) continue;
    let a = 0, ay = 0; for (let d = -2; d <= 2; d++) { const e = bin.get(k + d); if (e) { a += e.a; ay += e.ay; } }   // snitt over naboene: jevn flate
    return { y: ay / a, area: a };
  }
  return null;
}

// 2) hele jobben. opts: { cellCm?, maxBoxes?, name? }. Gir { ok:true, scene, transform, info } eller { ok:false, reason: 'tom'|'mange'|'ingen_gulv'|'stor'|'liten' }.
export function scanToScene(m, opts = {}) {
  const S = { ...SCAN, ...opts }, n = triCount(m);
  if (!n || !m.pos || m.pos.length < 9) return { ok: false, reason: 'tom' };
  if (n > S.maxTris) return { ok: false, reason: 'mange', tris: n };
  const fl = findFloor(m, S); if (!fl) return { ok: false, reason: 'ingen_gulv', tris: n };
  const fy = fl.y;
  // rommets rammer fra hjørnene (persentiler: noen støypunkter får ikke gjøre rommet stort)
  const nv = Math.floor(m.pos.length / 3), step = Math.max(1, Math.floor(nv / 200000)), xs = [], ys = [], zs = [];
  for (let i = 0; i < nv; i += step) { if (m.pos[i * 3 + 1] < fy - 0.1) continue; xs.push(m.pos[i * 3]); ys.push(m.pos[i * 3 + 1]); zs.push(m.pos[i * 3 + 2]); }
  if (xs.length < 3) return { ok: false, reason: 'ingen_gulv', tris: n };
  const minX = pct(xs, 0.002), maxX = pct(xs, 0.998), minZ = pct(zs, 0.002), maxZ = pct(zs, 0.998), topY = pct(ys, 0.998);
  const W = (maxX - minX), D = (maxZ - minZ);
  if (W > S.maxDimM || D > S.maxDimM) return { ok: false, reason: 'stor', tris: n };
  if (W < 0.6 || D < 0.6) return { ok: false, reason: 'liten', tris: n };
  const widthCm = R1(W * 100), depthCm = R1(D * 100), heightCm = R1(Math.min(S.maxHeightCm, Math.max(S.minHeightCm, (topY - fy) * 100)));

  let cell = Math.min(S.maxCellCm, Math.max(S.minCellCm, opts.detail ? detailCell(opts.detail) : S.cellCm)), vox = null, boxes = null, cells = 0, shape = null, before = 0;
  for (let round = 0; round < 12; round++) {
    const nx = Math.ceil(widthCm / cell), ny = Math.ceil(heightCm / cell), nz = Math.ceil(depthCm / cell);
    if (nx * ny * nz > S.maxCells) { cell = Math.min(S.maxCellCm, Math.ceil(cell * 1.25)); continue; }
    vox = voxelize(m, { minX, minZ, fy, cell, nx, ny, nz });
    before = mergeBoxes(vox, cell, { widthCm, depthCm, heightCm }).length;   // R194-oppskriften: bokser uten finere kollisjon (til loggen)
    shape = shapeVox(vox, cell, S);
    boxes = mergeBoxes(vox, cell, { widthCm, depthCm, heightCm });
    cells = vox.count;
    if (boxes.length <= S.maxBoxes || cell >= S.maxCellCm) break;
    cell = Math.min(S.maxCellCm, Math.max(cell + 1, Math.ceil(cell * 1.2)));
  }
  let truncated = 0;
  if (boxes.length > S.maxBoxes) { truncated = boxes.length - S.maxBoxes; boxes = boxes.map((b, i) => ({ b, i, v: (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) })).sort((p, q) => q.v - p.v || p.i - q.i).slice(0, S.maxBoxes).sort((p, q) => p.i - q.i).map((e) => e.b); }

  const objects = boxes.map((b, i) => ({ id: `skann_${i + 1}`, kind: 'box', material: 'wood', color: '#c8b89a', box: b, confidence: 0.6 }));
  const start = pickStart(vox, cell, S);
  const reach = start.free ? reachMap(vox, cell, start, S) : null;   // R195: hva figuren faktisk kan nå fra start
  const all = goalOptions(objects, heightCm, { ...S, goalMax: 1e9 });
  const isReach = (g) => !reach || reachesTop(reach, objects.find((o) => o.id === g.on).box, cell);
  const spread = (list) => list.filter((g, i) => !list.slice(0, i).some((h) => Math.abs(h.top - g.top) < 1 && Math.hypot(h.x - g.x, h.z - g.z) < 40));   // flater i samme høyde tett på hverandre er ett forslag
  const goals = spread(all.filter(isReach)).slice(0, S.goalMax), unreachable = spread(all.filter((g) => !isReach(g))).slice(0, 4);
  const g0 = goals[0] || unreachable[0] || { x: widthCm / 2, y: 0, z: depthCm / 2, on: '' };   // ingen nåbar flate: målet legges på den høyeste, med advarsel (fra JUSTER kan en hjelpetrapp legges til)
  const warnings = unreachable.length ? [{ key: goals.length ? 'unreachable' : 'noreach', tops: unreachable.map((g) => Math.round(g.top)), at: unreachable.map((g) => ({ x: g.x, z: g.z, top: g.top, on: g.on })) }] : [];
  const scene = {
    name: opts.name || 'Skannet rom', units: 'cm', frame: 'Origo i hjørnet (minst x, minst z) av skannet, gulvet er y = 0. Laget av scan_logic.js.',
    source: { photos: 0, views: [], interpreted_by: 'scan_logic.js (voxel av skannet mesh)', scale_anchors: ['skannet i meter (LiDAR)'], uncertainty: 'kollisjon er grove bokser fra skannet; selve skannet vises som utseende' },
    room: { width: widthCm, depth: depthCm, height: heightCm, floor: { material: 'wood', color: '#b99b78' }, walls: { material: 'plaster', color: '#e9e1d3' }, ceiling: { material: 'plaster', color: '#f2ede2' } },
    start: { x: start.x, z: start.z }, goal: { x: g0.x, y: g0.y, z: g0.z, ...(g0.on ? { on: g0.on } : {}) }, objects,
  };
  // meter → enheter: spillkoordinat = (verdens − min) · 20 − halv romstørrelse (enheter); gulvet er y = 0
  const U = S.unitsPerM, transform = { scale: U, offset: [-minX * U - widthCm / 10, -fy * U, -minZ * U - depthCm / 10].map((v) => Math.round(v * 1000) / 1000) };
  return { ok: true, scene, transform, goals, unreachable, warnings, info: { detail: detailOf(cell), boxesBefore: before, shape, reachShare: reach ? reach.share : null, tris: n, cellCm: cell, voxels: cells, boxes: objects.length, truncated, widthCm, depthCm, heightCm, floorM: Math.round(fy * 1000) / 1000, goalCount: goals.length } };
}

// Voxeloverflaten: hver trekant prøves tett nok til at ingen celle på overflaten hoppes over. Gulv-laget, takets øverste lag og ytterste lag mot veggene tas ikke med
// (rommets gulv, vegger og tak lages av sceneToLevel). Enkeltceller uten naboer (støy) fjernes.
function voxelize(m, g) {
  const { minX, minZ, fy, cell, nx, ny, nz } = g, c = cell / 100, n = triCount(m), v = new Float64Array(9), grid = new Uint8Array(nx * ny * nz);
  const idx = (ix, iy, iz) => (iy * nz + iz) * nx + ix;
  const put = (x, y, z) => {
    const ix = Math.floor((x - minX) / c), iy = Math.floor((y - fy) / c), iz = Math.floor((z - minZ) / c);
    if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return; grid[idx(ix, iy, iz)] = 1;
  };
  const step = c * 0.5;
  for (let t = 0; t < n; t++) {
    vertsOf(m, t, v);
    const e = Math.max(Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]), Math.hypot(v[6] - v[0], v[7] - v[1], v[8] - v[2]), Math.hypot(v[6] - v[3], v[7] - v[4], v[8] - v[5]));
    const k = e <= step ? 1 : Math.ceil(e / step);
    for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) {
      const a = i / k, b = j / k, d = 1 - a - b;
      put(v[0] * d + v[3] * a + v[6] * b, v[1] * d + v[4] * a + v[7] * b, v[2] * d + v[5] * a + v[8] * b);
    }
  }
  // rydd: gulv (nederste lag), tak (øverste lag), ytterste ring mot veggene
  for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const p = idx(ix, iy, iz); if (!grid[p]) continue;
    if (iy === 0 || iy >= ny - 1 || ix === 0 || iz === 0 || ix === nx - 1 || iz === nz - 1) grid[p] = 0;
  }
  // støy: celler uten en eneste nabo (26) fjernes (leses fra en kopi, så resultatet ikke avhenger av rekkefølgen)
  const copy = grid.slice();
  for (let iy = 1; iy < ny - 1; iy++) for (let iz = 1; iz < nz - 1; iz++) for (let ix = 1; ix < nx - 1; ix++) {
    const p = idx(ix, iy, iz); if (!copy[p]) continue;
    let nb = 0; for (let dy = -1; dy <= 1 && !nb; dy++) for (let dz = -1; dz <= 1 && !nb; dz++) for (let dx = -1; dx <= 1; dx++) { if ((dx || dy || dz) && copy[idx(ix + dx, iy + dy, iz + dz)]) { nb = 1; break; } }
    if (!nb) grid[p] = 0;
  }
  let count = 0; for (let i = 0; i < grid.length; i++) if (grid[i]) count++;
  return { grid, nx, ny, nz, count, idx };
}

// Grådig sammenslåing: utvid i x, så z, så y så lenge alle cellene er brukt og ledige. Rekkefølge y, z, x (deterministisk).
function mergeBoxes(vox, cell, R) {
  const { grid, nx, ny, nz, idx } = vox, seen = new Uint8Array(grid.length), out = [];
  const free = (ix, iy, iz) => grid[idx(ix, iy, iz)] && !seen[idx(ix, iy, iz)];
  for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    if (!free(ix, iy, iz)) continue;
    let x1 = ix; while (x1 + 1 < nx && free(x1 + 1, iy, iz)) x1++;
    let z1 = iz; for (;;) { if (z1 + 1 >= nz) break; let ok = true; for (let x = ix; x <= x1; x++) if (!free(x, iy, z1 + 1)) { ok = false; break; } if (!ok) break; z1++; }
    let y1 = iy; for (;;) { if (y1 + 1 >= ny) break; let ok = true; for (let z = iz; z <= z1 && ok; z++) for (let x = ix; x <= x1; x++) if (!free(x, y1 + 1, z)) { ok = false; break; } if (!ok) break; y1++; }
    for (let y = iy; y <= y1; y++) for (let z = iz; z <= z1; z++) for (let x = ix; x <= x1; x++) seen[idx(x, y, z)] = 1;
    out.push([R1(ix * cell), R1(Math.min(R.widthCm, (x1 + 1) * cell)), R1(iy * cell), R1(Math.min(R.heightCm, (y1 + 1) * cell)), R1(iz * cell), R1(Math.min(R.depthCm, (z1 + 1) * cell))]);
  }
  return out;
}

// ---- R195: finere kollisjon (leses av scanToScene etter voxelize, før sammenslåing) ----
// Rekkefølge: (1) fjern lave ting, (2) fyll lukkede hulrom (en sofa er hul i en skann), (3) hugg trapper i høye, frittstående klosser. Alt deterministisk (faste løkker).
export function shapeVox(vox, cell, o = {}) {
  const S = { ...SCAN, ...o }, out = { low: 0, grounded: 0, filled: 0, stairs: 0 };
  out.low = removeLow(vox, cell, S.lowCm);
  out.grounded = groundColumns(vox);
  out.filled = fillHollow(vox, cell, S.fillMaxM3);
  out.stairs = carveStairs(vox, cell, S);
  let c = 0; for (let i = 0; i < vox.grid.length; i++) if (vox.grid[i]) c++; vox.count = c;
  return out;
}
// (1) en sammenhengende søyle av celler hvis øverste celle starter under `lowCm` over gulvet er en lav ting (teppe, kabel, list): fjernes (blir bare utseende)
export function removeLow(vox, cell, lowCm) {
  const { grid, nx, ny, nz, idx } = vox; let n = 0; if (!(lowCm > 0)) return 0;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    for (let iy = 1; iy < ny; iy++) {
      if (!grid[idx(ix, iy, iz)]) continue; let b = iy; while (b + 1 < ny && grid[idx(ix, b + 1, iz)]) b++;
      if (b * cell < lowCm) for (let y = iy; y <= b; y++) { grid[idx(ix, y, iz)] = 0; n++; }
      iy = b;
    }
  }
  return n;
}
// gulvlaget (celle 0) er tomt etter voxeleringen: søyler som står på gulvet (celle 1 er tett) trekkes ned til gulvet, så en sofa ikke svever 5–12 cm over det
export function groundColumns(vox) {
  const { grid, nx, ny, nz, idx } = vox; let n = 0;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) if (ny > 1 && grid[idx(ix, 1, iz)] && !grid[idx(ix, 0, iz)]) { grid[idx(ix, 0, iz)] = 1; n++; }
  return n;
}
// (2) luft som ikke henger sammen med utsiden (6-nabo) er et hulrom; fylles hvis det er lite nok (ikke selve rommet). Laget under (gulv) regnes som tett.
export function fillHollow(vox, cell, maxM3) {
  const { grid, nx, ny, nz, idx } = vox, N = grid.length, seen = new Uint8Array(N), q = new Int32Array(N); let h = 0, t = 0;
  const air = (p) => !grid[p] && !seen[p];
  const push = (ix, iy, iz) => { const p = idx(ix, iy, iz); if (air(p)) { seen[p] = 1; q[t++] = p; } };
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) push(ix, ny - 1, iz);
  for (let iy = 1; iy < ny; iy++) for (let k = 0; k < nx; k++) { push(k, iy, 0); push(k, iy, nz - 1); }
  for (let iy = 1; iy < ny; iy++) for (let k = 0; k < nz; k++) { push(0, iy, k); push(nx - 1, iy, k); }
  const nb = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const flood = (mark) => { while (h < t) { const p = q[h++], ix = p % nx, iz = Math.floor(p / nx) % nz, iy = Math.floor(p / (nx * nz)); for (const [dx, dy, dz] of nb) { const x = ix + dx, y = iy + dy, z = iz + dz; if (x < 0 || y < 1 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const r = idx(x, y, z); if (air(r)) { seen[r] = mark; q[t++] = r; } } } };
  flood(1);
  const cap = Math.max(1, Math.ceil(maxM3 * 1e6 / (cell * cell * cell))); let filled = 0;
  for (let iy = 1; iy < ny - 1; iy++) for (let iz = 1; iz < nz - 1; iz++) for (let ix = 1; ix < nx - 1; ix++) {
    const p = idx(ix, iy, iz); if (grid[p] || seen[p]) continue;
    h = t = 0; seen[p] = 2; q[t++] = p; flood(2); const comp = q.slice(0, t);   // ett lukket hulrom
    if (comp.length <= cap) { for (const r of comp) grid[r] = 1; filled += comp.length; }
  }
  return filled;
}
// (3) trapper: søyler som står på gulvet (celle 0 er tett, se groundColumns) og er høyere enn hoppet henger sammen i klumper. For hver klump (median-høyde ≤ stairMaxCm, minst 2 ruter bred, dyp nok)
// velges den siden som har mest fritt gulv utenfor; fra den kappes høyden i trinn (stepCm, minst en rute): 1., 2., 3. rute inn fra kanten får høyde 1·, 2·, 3· trinn til full høyde nås.
export function carveStairs(vox, cell, o = {}) {
  const S = { ...SCAN, ...o }, { grid, nx, ny, nz, idx } = vox, stepC = Math.max(1, Math.floor(S.stepCm / cell)), hopC = Math.floor(S.hopCm / cell);
  const top = new Int16Array(nx * nz), col = (ix, iz) => iz * nx + ix;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { if (!grid[idx(ix, 0, iz)]) continue; let y = 0; while (y < ny && grid[idx(ix, y, iz)]) y++; top[col(ix, iz)] = y; }
  const free = (ix, iz) => ix > 0 && iz > 0 && ix < nx - 1 && iz < nz - 1 && top[col(ix, iz)] === 0 && !grid[idx(ix, 1, iz)];
  const comp = new Int32Array(nx * nz).fill(-1); let nComp = 0, carved = 0;
  const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const c0 = col(ix, iz); if (comp[c0] >= 0 || top[c0] <= hopC) continue;
    const id = nComp++, cols = [c0]; comp[c0] = id;
    for (let h = 0; h < cols.length; h++) { const c = cols[h], x = c % nx, z = Math.floor(c / nx); for (const [dx, dz] of DIRS) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const r = col(X, Z); if (comp[r] < 0 && top[r] > hopC) { comp[r] = id; cols.push(r); } } }
    const hs = cols.map((c) => top[c]).sort((a, b) => a - b), med = hs[hs.length >> 1];
    if (med * cell > S.stairMaxCm) continue;
    let x0 = nx, x1 = 0, z0 = nz, z1 = 0; for (const c of cols) { const x = c % nx, z = Math.floor(c / nx); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 - x0 < 1 || z1 - z0 < 1) continue;   // smalere enn to ruter (bordben): ingen trapp
    const n = Math.ceil(med / stepC);
    let best = -1, bf = 1;   // siden med mest fritt gulv rett utenfor
    DIRS.forEach(([dx, dz], d) => { let f = 0; for (const c of cols) { const x = c % nx, z = Math.floor(c / nx); if (comp[col(x + dx, z + dz)] !== id && free(x + dx, z + dz)) f++; } if (f > bf) { bf = f; best = d; } });
    if (best < 0) continue;
    const [dx, dz] = DIRS[best], kOf = new Map(); let depth = 0;
    const kk = (c) => { if (kOf.has(c)) return kOf.get(c); const x = c % nx + dx, z = Math.floor(c / nx) + dz; const r = x < 0 || z < 0 || x >= nx || z >= nz ? -1 : col(x, z); const k = r >= 0 && comp[r] === id ? kk(r) + 1 : 0; kOf.set(c, k); return k; };
    for (const c of cols) depth = Math.max(depth, kk(c) + 1);
    if (depth < n + 1) continue;
    let did = 0;
    for (const c of cols) {
      const cap = (kk(c) + 1) * stepC, x = c % nx, z = Math.floor(c / nx);   // øverste celle (utelatt) = cap; toppen ligger cap ruter over gulvet
      for (let y = cap; y < top[c]; y++) { if (grid[idx(x, y, z)]) { grid[idx(x, y, z)] = 0; did++; } }
    }
    if (did) carved++;
  }
  return carved;
}

// ---- R195: nåbarhet (voxel) ----
// Figuren står på nivå s (høyde s·celle over gulvet) i en søyle når cellene s..s+hi-1 er frie og (s = 0 eller celle s−1 er tett). Gå til nabosøyle: opp høyst `hopCm`, ned høyst `dropCm`.
// Gir { share, reached, total, stand: Map søyle → Int16Array av nåbare nivåer }, eller null uten start. Ren funksjon: ingen tilfeldighet.
export function reachMap(vox, cell, start, o = {}) {
  const S = { ...SCAN, ...o }, { grid, nx, ny, nz, idx } = vox, hi = Math.max(1, Math.ceil(S.clearCm / cell)), hop = Math.floor(S.hopCm / cell + 1e-6), drop = Math.floor(S.dropCm / cell);
  const cache = new Map();
  const levels = (c) => {
    let L = cache.get(c); if (L) return L; const x = c % nx, z = Math.floor(c / nx); L = [];
    for (let s = 0; s + hi <= ny; s++) {
      if (s > 0 && !grid[idx(x, s - 1, z)]) continue; let ok = true; for (let y = s; y < s + hi; y++) if (grid[idx(x, y, z)]) { ok = false; break; } if (ok) L.push(s);
    }
    cache.set(c, L); return L;
  };
  const sx = Math.min(nx - 1, Math.max(0, Math.floor(start.x / cell))), sz = Math.min(nz - 1, Math.max(0, Math.floor(start.z / cell))), s0 = sz * nx + sx;
  if (!levels(s0).includes(0)) return null;
  const seen = new Map([[s0, new Set([0])]]), queue = [[s0, 0]];
  for (let h = 0; h < queue.length; h++) {
    const [c, s] = queue[h], x = c % nx, z = Math.floor(c / nx);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue; const r = Z * nx + X;
      for (const s2 of levels(r)) {
        if (s2 - s > hop || s - s2 > drop) continue;
        if (s2 < s) { let ok = true; for (let y = s2 + hi; y < s + hi && y < ny; y++) if (grid[idx(X, y, Z)]) { ok = false; break; } if (!ok) continue; }
        let set = seen.get(r); if (!set) { set = new Set(); seen.set(r, set); } if (set.has(s2)) continue; set.add(s2); queue.push([r, s2]);
      }
    }
  }
  let total = 0; for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) if (levels(iz * nx + ix).length) total++;
  const stand = new Map(); for (const [c, set] of seen) stand.set(c, Int16Array.from([...set].sort((a, b) => a - b)));
  return { share: total ? Math.round(1000 * seen.size / total) / 1000 : 0, reached: seen.size, total, stand, nx, nz, cell };
}
// Kan figuren stå oppå denne boksen (cm: [x0,x1,y0,y1,z0,z1])? Nåbart nivå i søylene under toppen, med høyde = boksens topp (±halv rute)
export function reachesTop(R, box, cell) {
  if (!R) return true; const [x0, x1, , y1, z0, z1] = box, c = R.cell || cell;
  for (let iz = Math.floor(z0 / c); iz <= Math.min(R.nz - 1, Math.ceil(z1 / c) - 1); iz++) for (let ix = Math.floor(x0 / c); ix <= Math.min(R.nx - 1, Math.ceil(x1 / c) - 1); ix++) {
    const L = R.stand.get(iz * R.nx + ix); if (L) for (const s of L) if (Math.abs(s * c - y1) <= c * 0.51) return true;
  }
  return false;
}
// Hjelpetrapp (R195): en stabel av lave bokser (cm) opp mot en flate som ikke kan nås. Går fra gulvet og opp til toppen av `target` (en { x, z, top, on }) langs den siden som har
// mest ledig plass. `tb` er målflatens boks (cm). Gir objekter som kan legges rett inn i scenen (`objects`), eller [] hvis det ikke er plass. `boxes`: alle bokser (cm), `room`: { width, depth }.
export function stairHelper(boxes, tb, room, o = {}) {
  const S = { ...SCAN, ...o }; if (!tb) return [];
  // flaten kan være del av en større ting (flere bokser som henger sammen): trappa starter ved kanten av hele klumpen
  let cb; { const cl = [tb.slice()]; let grew = true; while (grew) { grew = false; for (const q of boxes) { if (cl.some((c) => c === q)) continue; if (cl.some((c) => q[0] <= c[1] + 1 && q[1] >= c[0] - 1 && q[4] <= c[5] + 1 && q[5] >= c[4] - 1 && q[2] <= c[3] + 1 && q[3] >= c[2] - 1)) { cl.push(q); grew = true; } } }
    cb = [Math.min(...cl.map((c) => c[0])), Math.max(...cl.map((c) => c[1])), 0, tb[3], Math.min(...cl.map((c) => c[4])), Math.max(...cl.map((c) => c[5]))]; const inCl = new Set(cl); boxes = boxes.filter((q) => !inCl.has(q)); }
  tb = cb;
  const step = Math.max(8, Math.min(S.stepCm, S.hopCm - 4)), n = Math.max(1, Math.ceil(tb[3] / step)) - 1, w = Math.min(60, Math.max(20, Math.min(tb[1] - tb[0], tb[5] - tb[4]))), depth = 14;
  if (n < 1 || n > 12) return [];
  const hit = (b) => boxes.some((q) => b[0] < q[1] && b[1] > q[0] && b[4] < q[5] && b[5] > q[4] && b[2] < q[3] - 0.5 && b[3] > q[2] + 0.5);
  const cx = (tb[0] + tb[1]) / 2, cz = (tb[4] + tb[5]) / 2, out = [];
  const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dz]) => ({ dx, dz, room: dx ? (dx > 0 ? room.width - tb[1] : tb[0]) : (dz > 0 ? room.depth - tb[5] : tb[4]) })).sort((a, b) => b.room - a.room);
  for (const { dx, dz } of sides) {
    const list = []; let ok = true;
    for (let i = 1; i <= n; i++) {   // trinn i ligger (n − i + 1) trinndybder fra kanten; høyden er i·step
      const off = (n - i + 1) * depth, hgt = Math.min(tb[3] - 1, i * step);
      const bx = dx ? (dx > 0 ? [tb[1] + off - depth, tb[1] + off] : [tb[0] - off, tb[0] - off + depth]) : [cx - w / 2, cx + w / 2], bz = dz ? (dz > 0 ? [tb[5] + off - depth, tb[5] + off] : [tb[4] - off, tb[4] - off + depth]) : [cz - w / 2, cz + w / 2];
      const b = [Math.max(0, bx[0]), Math.min(room.width, bx[1]), 0, R1(hgt), Math.max(0, bz[0]), Math.min(room.depth, bz[1])];
      if (b[1] - b[0] < 4 || b[5] - b[4] < 4 || hit(b)) { ok = false; break; } list.push(b);
    }
    if (ok) { list.forEach((b, i) => out.push({ id: `trapp_${i + 1}`, kind: 'box', material: 'wood', color: '#d8c1b9', box: b.map(R1), confidence: 1 })); break; }
  }
  return out;
}

// Start: en ledig gulvflekk (fri høyde `clearCm` og to celler fri rundt) så nær hjørnet (minst x, størst z) som mulig. Midt i rommet hvis ingenting er fritt.
function pickStart(vox, cell, S) {
  const { grid, nx, ny, nz, idx } = vox, hi = Math.max(1, Math.min(ny - 1, Math.ceil(S.clearCm / cell)));
  const colFree = (ix, iz) => { if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return false; for (let iy = 0; iy <= hi; iy++) if (grid[idx(ix, iy, iz)]) return false; return true; };
  let best = null, bd = Infinity;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    if (!colFree(ix, iz)) continue; let ok = true; for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -2; dx <= 2; dx++) if (!colFree(ix + dx, iz + dz)) { ok = false; break; }
    if (!ok) continue;
    const d = ix * ix + (nz - 1 - iz) * (nz - 1 - iz); if (d < bd) { bd = d; best = [ix, iz]; }
  }
  if (!best) return { x: R1(nx * cell / 2), z: R1(nz * cell / 2), free: false };
  return { x: R1((best[0] + 0.5) * cell), z: R1((best[1] + 0.5) * cell), free: true };
}

// Målforslag: de høyeste, brede flatene (cm). Rekkefølge: høyest først, så størst. { x, y, z, on, top, area }
export function goalOptions(objects, heightCm, o = {}) {
  const S = { ...SCAN, ...o }, out = [];
  for (const ob of objects) {
    const [x0, x1, , y1, z0, z1] = ob.box, area = (x1 - x0) * (z1 - z0);
    if (y1 < S.goalMinTopCm || area < S.goalMinAreaCm2 || y1 > heightCm - 20) continue;
    out.push({ x: R1((x0 + x1) / 2), y: R1(y1), z: R1((z0 + z1) / 2), on: ob.id, top: y1, area });
  }
  out.sort((a, b) => b.top - a.top || b.area - a.area || (a.on < b.on ? -1 : 1));
  return out.slice(0, S.goalMax);
}
// Samme scene med et annet mål (ett av goalOptions).
export function withGoal(scene, g) { const s = JSON.parse(JSON.stringify(scene)); s.goal = { x: g.x, y: g.y, z: g.z, on: g.on }; return s; }

// ---- grenser og tekst-nøkler (visningen oversetter) ----
export function fileCheck(bytes, o = {}) { const S = { ...SCAN, ...o }; if (!(bytes > 0)) return 'tom'; if (bytes > S.maxFileMB * 1048576) return 'fil_stor'; return ''; }
export const scanLog = (what, d = {}) => `${what}${d.bytes != null ? `, ${(d.bytes / 1048576).toFixed(1)} MB` : ''}${d.tris != null ? `, ${d.tris} trekanter` : ''}${d.boxes != null ? `, ${d.boxes} bokser` : ''}${d.cellCm != null ? `, celle ${d.cellCm} cm` : ''}${d.ms != null ? `, ${Math.round(d.ms)} ms` : ''}${d.err ? `, feil: ${String(d.err).slice(0, 80)}` : ''}`;
export const fitLog = (i) => `kollisjon: ${i.boxesBefore} → ${i.boxes} bokser, detalj ${i.detail} (${i.cellCm} cm), lave fjernet ${i.shape ? i.shape.low : 0}, hulrom fylt ${i.shape ? i.shape.filled : 0}, trapper ${i.shape ? i.shape.stairs : 0}, nåbar andel ${i.reachShare == null ? 'ukjent' : Math.round(i.reachShare * 100) + ' %'}${i.ms != null ? `, ${Math.round(i.ms)} ms` : ''}`;
export const SCAN_ID_RE = /^scan-[a-z0-9]{6,12}$/;
export const newScanId = (rnd = Math.random) => { let s = 'scan-'; for (let i = 0; i < 8; i++) s += 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(rnd() * 31)]; return s; };
// Utseendet som følger brettet: { id, scale, offset:[x,y,z] } (tall, aldri filen). Hentes opp av main.js via `level.scan`.
export function scanInfo(id, transform, heightCm) { return { id, scale: transform.scale, offset: transform.offset.slice(), ...(heightCm ? { cut: Math.round((heightCm / 5 - 1.5) * 100) / 100 } : {}) }; }   // cut: taket klippes bort (y i enheter)
export const scanOk = (s) => !!s && SCAN_ID_RE.test(String(s.id)) && Number.isFinite(s.scale) && s.scale > 0 && Array.isArray(s.offset) && s.offset.length === 3 && s.offset.every(Number.isFinite);

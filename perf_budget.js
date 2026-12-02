// R15: ytelsesbudsjett for eldre telefoner. Ren logikk (ttar three som argument, så den testes i node):
//  - målinger av scenen (tegnekall, trekanter, lys) fra renderer.info, og budsjett-sjekk
//  - mergeStatic: slår sammen statiske meshes med samme materiale til ett tegnekall (flere kall = tregt på gamle telefoner)
//  - createLowProfile: avgjør når «Lav profil» (ingen skygge-kart, støv, korn, ekstra lys) slås på av seg selv

export const BUDGET = { calls: 220, tris: 60000, lights: 7 };   // 7 lys: hjelmlykta i nivå 4–6 står alltid i scenen (styrke 0) så antall lys aldri endres (ellers kompileres alle materialer på nytt). Anbefalt tak per bilde (inkl. skyggepass); over det logges en advarsel

// R85 → R94: tak per rom (nivå 1–9 og byggebrettene), satt 8 % over målingen i docs/ytelse_etter.json (tools/perf_rank.cjs, hovedpasset ved startposisjonen, full kvalitet, standardinnstillinger). Over taket logges en advarsel (logEv 'budsjett') og test_ytelse.mjs/test_perf2.mjs feiler. texMB teller hvert bilde én gang (delte kilder, se memStats): det er det som ligger på GPU-en. R94 satte teksturtaket for gulvet til 512 (se TEX_MAX i perf2_logic.js); R85-tallene (74 MB osv.) telte klonede teksturer flere ganger. Se docs/YTELSE.md.
export const ROOM_CAPS = {
  bad: { calls: 220, tris: 29400, texMB: 10 },
  barnerom: { calls: 152, tris: 20100, texMB: 11 },
  kjokken: { calls: 188, tris: 21700, texMB: 7 },
  bad2: { calls: 275, tris: 40300, texMB: 10 },
  barnerom2: { calls: 155, tris: 19900, texMB: 11 },
  kjokken2: { calls: 225, tris: 23500, texMB: 8 },
  leke: { calls: 142, tris: 31000, texMB: 3 },
  stue: { calls: 193, tris: 25300, texMB: 11 },
  verksted: { calls: 155, tris: 20800, texMB: 6 },
  bro: { calls: 145, tris: 17600, texMB: 10 },
  trapp: { calls: 151, tris: 16100, texMB: 10 },
  vippe: { calls: 150, tris: 17400, texMB: 10 },
  kjokkenbro: { calls: 151, tris: 16400, texMB: 6 },
  badebro: { calls: 145, tris: 17400, texMB: 9 },   // R119: målt 133 kall, 16240 trekanter, 7,7 MB (samme bad-teksturer; tak med luft for nytt bygg)
  bro2: { calls: 143, tris: 15500, texMB: 10 },   // R124: runde 2 (Hyllebroen): målt 132 kall, 14308 trekanter, 9,0 MB (som bro + en lav hylle)
  kjokkenbro2: { calls: 150, tris: 17500, texMB: 6 },   // R124: målt 139 kall, 16124 trekanter, 5,8 MB (som kjokkenbro + en lav hylle)
  bygglab: { calls: 147, tris: 14700, texMB: 11 },
};
// R206: romform (room_shape.js) er ett tegnekall og under 200 trekanter per rom: tak for kall +2 i Barnerommet, Stuen og Verkstedet (målt 192 og 153 mot 191 og 153 før)
// R210: tak for skyggepasset i Stue (målt med figurens smådeler uten skygge: 51 kall, 7916 trekanter; før 80 kall, 13266 trekanter). Kall i hovedpasset + skyggepasset samlet: målt 239 (før 251).
export const SHADOW_CAPS = { stue: { calls: 55, tris: 8600, total: 245 } };
// R211: figurens kostnad (hero.js, heroQ 0,6, sammenslått som i main.js; test_r211.mjs). Målt: 71 kall og 7298 trekanter i lavt LOD-trinn (telefon), 10934 trekanter i høyt; R210 hadde 88 kall. Tak ca. 5 % over.
export const HERO_CAPS = { calls: 75, trisHigh: 11500, trisLow: 7700, shadowCalls: 30 };
export const roomCaps = (id) => ROOM_CAPS[id] || {};

// R21: minnebudsjett (MB) for teksturer og geometrier; iPhone 8-klassen; målt i full kvalitet: 41 MB (bad) og 66 MB (kjokken2), med små teksturer 7 og 10 MB. Over det logges en advarsel.
export const MEM_BUDGET = { texMB: 80, texMBLow: 24, geoMB: 20 };
export const LOW_TEX_CUT = 0.4;                         // «Lav profil» skal bruke minst 40 % mindre teksturminne

// R21: ett teksturminne-anslag i byte (RGBA8 + mipmap-kjede), uavhengig av GPU
export function texBytes(t) {
  const im = t && t.image; if (!im) return 0;
  const w = im.width || im.videoWidth || 0, h = im.height || im.videoHeight || 0; if (!w || !h) return 0;
  return Math.round(w * h * 4 * (t.generateMipmaps === false || t.minFilter === 1003 || t.minFilter === 1006 ? 1 : 4 / 3));
}
export const geoBytes = (g) => { let n = 0; for (const a of Object.values(g.attributes || {})) n += (a.array ? a.array.byteLength : 0); if (g.index && g.index.array) n += g.index.array.byteLength; return n; };
const TEXKEYS = ['map', 'emissiveMap', 'roughnessMap', 'normalMap', 'bumpMap', 'alphaMap', 'aoMap', 'metalnessMap', 'clearcoatMap'];
// Teller unike teksturer, materialer og geometrier under en node (delte ting telles én gang)
export function memStats(root) {
  const tex = new Set(), geo = new Set(), mat = new Set();
  root.traverse((o) => {
    if (o.geometry) geo.add(o.geometry);
    for (const m of [].concat(o.material || [])) { mat.add(m); for (const k of TEXKEYS) if (m[k]) tex.add(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) tex.add(u.value); }
  });
  // R94: klonede teksturer (repeat/offset per flate) deler samme bilde (`source`), og three laster det bare opp én gang til GPU: tell hver kilde én gang (ekte teksturminne). `textures` = Texture-objekter, `sources` = ulike bilder.
  const src = new Map(); for (const t of tex) { const k = t.source || t; if (!src.has(k) || texBytes(t) > texBytes(src.get(k))) src.set(k, t); }
  let tb = 0, gb = 0; for (const t of src.values()) tb += texBytes(t); for (const g of geo) gb += geoBytes(g);
  return { textures: tex.size, sources: src.size, geometries: geo.size, materials: mat.size, texMB: tb / 1048576, geoMB: gb / 1048576 };
}
export function memOver(s, low = false, b = MEM_BUDGET) {
  const w = []; const lim = low ? b.texMBLow : b.texMB;
  if (s.texMB > lim) w.push(`teksturminne ${s.texMB.toFixed(1)} MB > ${lim} MB`);
  if (s.geoMB > b.geoMB) w.push(`geometriminne ${s.geoMB.toFixed(1)} MB > ${b.geoMB} MB`);
  return w;
}
export const memLine = (s) => `teksturer ${s.textures} (${s.sources !== undefined && s.sources !== s.textures ? s.sources + ' bilder, ' : ''}${s.texMB.toFixed(1)} MB), geometrier ${s.geometries} (${s.geoMB.toFixed(1)} MB), materialer ${s.materials}`;
// Frigjør alt under en node (geometrier, materialer, teksturer) og fjerner den fra scenen: brukes ved nivåbytte i samme side
export function disposeTree(root) {
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m); for (const k of TEXKEYS) if (m[k] && !seen.has(m[k])) { seen.add(m[k]); m[k].dispose(); } m.dispose(); }
  });
  if (root.parent) root.parent.remove(root);
  return seen.size;
}
// Lav profil: tegn teksturen i full størrelse, men lag GPU-versjonen i halv størrelse (sider fra 256 og opp, ned til minst 128). Returnerer samme lerret hvis ingenting gjøres.
export function lowSide(side) { return side >= 256 ? Math.max(128, side >> 1) : side; }
export function shrinkCanvas(c, low, make) {
  if (!low) return c;
  const w = lowSide(c.width), h = lowSide(c.height); if (w === c.width && h === c.height) return c;
  const o = make(w, h), g = o.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); return o;
}

// R21: krymper teksturene som allerede finnes i scenen (Lav profil slått på midt i spillet, f.eks. av Auto ved lav FPS). Hver tekstur krympes bare én gang; GPU-kopien frigjøres og lastes opp igjen i liten størrelse.
export function shrinkSceneTextures(root, make) {
  const seen = new Set(); let before = 0, after = 0, n = 0;
  root.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of TEXKEYS) { const t = m[k]; if (!t || seen.has(t)) continue; seen.add(t);
    const im = t.image; if (!im || t.userData.shrunk || !im.getContext) continue;
    const c = shrinkCanvas(im, true, make); t.userData.shrunk = true; if (c === im) continue;
    before += texBytes(t); t.dispose(); t.image = c; t.needsUpdate = true; after += texBytes(t); n++; } });
  return { n, savedMB: (before - after) / 1048576 };
}

// mål fra renderer.info etter at et bilde er tegnet
export function sceneStats(renderer, scene) {
  let meshes = 0, lights = 0, shadowLights = 0;
  scene.traverse((o) => { if (o.isMesh) meshes++; if (o.isLight && o.visible) { lights++; if (o.castShadow) shadowLights++; } });
  const i = renderer.info;
  return { calls: i.render.calls, tris: i.render.triangles, meshes, lights, shadowLights, gpuGeos: i.memory.geometries, gpuTex: i.memory.textures, ...memStats(scene) };
}
export function overBudget(s, b = BUDGET) {
  const w = [];
  if (s.calls > b.calls) w.push(`tegnekall ${s.calls} > ${b.calls}`);
  if (s.tris > b.tris) w.push(`trekanter ${s.tris} > ${b.tris}`);
  if (s.lights > b.lights) w.push(`lys ${s.lights} > ${b.lights}`);
  return w;
}
export const statsLine = (s, merged) => `tegnekall ${s.calls}, trekanter ${s.tris}, lys ${s.lights} (${s.shadowLights} med skygge), meshes ${s.meshes}${merged ? ` (sammenslått ${merged.before} til ${merged.after})` : ''}`;

// nøkkel for «samme materiale»: to materialer med lik nøkkel ser likt ut og kan deles
export function matSig(m, noColor = false) {
  const h = (c) => (c && c.getHex ? c.getHex() : 0);
  return [m.type, noColor ? 'vc' : h(m.color), h(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.opacity, +m.transparent, m.side, m.map?.uuid, m.normalMap?.uuid, m.roughnessMap?.uuid, m.bumpMap?.uuid, m.bumpScale,
    m.transmission, +m.depthWrite, +m.depthTest, +m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, +m.flatShading, +m.toneMapped, m.envMapIntensity, m.userData?.detailed ? 1 : 0, m.customProgramCacheKey ? m.customProgramCacheKey() : ''].join('|');
}

const ATTRS = new Set(['position', 'normal', 'uv']), FLAG_KEYS = new Set(['noDetail', 'merged', 'antId']);   // userData-flagg som ikke hindrer sammenslåing (alt annet = funksjoner/tilstand som main.js bruker)
const blocked = (o) => !!o.userData && Object.keys(o.userData).some((k) => !FLAG_KEYS.has(k));
// R85: kan fargen bakes inn i hjørnepunktene (vertexColors), så meshes som bare skiller seg i farge kan bli ett tegnekall? Bare ugjennomsiktige materialer (teksturer går bra: de gangeres med hjørnefargen, og meshes med ulike teksturer havner uansett i hver sin gruppe).
export function colorBakeable(m) {
  if (!m || Array.isArray(m) || !m.color || m.transparent || m.vertexColors || m.alphaMap || m.transmission || m.userData?.detailed === false) return false;
  return !!(m.isMeshStandardMaterial || m.isMeshBasicMaterial);
}
// kan geometrien slås sammen? (bare position/normal/uv, ett materiale, ingen morph)
function mergeable(o) {
  const g = o.geometry, mt = o.material;
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(mt) || !mt || !g || !g.attributes.position || !g.attributes.normal) return false;
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
  for (const k of Object.keys(g.attributes)) if (!ATTRS.has(k)) return false;
  return !blocked(o);
}

// Slår sammen meshes under `root` (statiske relativt til roten!) med samme materiale og skyggevalg til ett mesh per gruppe, i rotens lokale koordinater.
// opts.cell: rutestørrelse (enheter); meshes i ulike ruter slås ikke sammen (så usynlige deler kan kulles bort).
// opts.keep: Set med noder som beveger seg eller styres av koden (ledd, ansiktsdeler, deler som skjules): de og alt under en kept gruppe røres ikke her (slås sammen for seg i sin egen gruppe, se mergeRigid).
// Returnerer { before, after } (antall meshes under roten, kept grupper medregnet ikke).
export function mergeStatic(THREE, root, opts = {}) {
  const foldTris = opts.foldTris || 0, cell = opts.cell || 0, keep = opts.keep || null, vcolor = !!opts.vcolor, protect = opts.protect || null;   // vcolor (R85): meshes som bare er ulike i farge slås sammen med fargen i hjørnepunktene
  if (blocked(root)) { let n = 0; root.traverse((x) => { if (x.isMesh) n++; }); return { before: n, after: n }; }
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), sigMat = new Map(); let before = 0;
  const visit = (o) => {
    for (const c of o.children) {
      if (keep && keep.has(c) && !c.isMesh) continue;                    // egen gruppe: slås sammen for seg
      if (!c.visible || (!c.isMesh && blocked(c))) { c.traverse((x) => { if (x.isMesh) before++; }); continue; }   // skjult eller styrt av koden: ikke rør
      if (c.isMesh) {
        before++;
        if (!(keep && keep.has(c)) && mergeable(c)) {
          const prot = protect && protect.has(c.material), vc = vcolor && !prot && colorBakeable(c.material), sig = prot ? 'P' + c.material.uuid : matSig(c.material, vc);   // protect: materialer som koden endrer fargen på senere (skjerf, sekk) blir egne grupper
          if (!sigMat.has(sig)) sigMat.set(sig, c.material);
          const rel = new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld);
          let key = `${sig}#${+c.castShadow}${+c.receiveShadow}#${c.renderOrder}`, base = `${sig}#${+c.receiveShadow}#${c.renderOrder}`;
          if (cell) { const e = rel.elements, cs = `#${Math.floor(e[12] / cell)},${Math.floor(e[13] / cell)},${Math.floor(e[14] / cell)}`; key += cs; base += cs; }
          if (!buckets.has(key)) buckets.set(key, { sig, base, cast: !!c.castShadow, list: [] });
          buckets.get(key).list.push({ o: c, rel });
        }
      }
      if (c.children.length) visit(c);
    }
  };
  visit(root);
  if (foldTris) {   // R211: små grupper uten skygge (ellers egne tegnekall) slås inn i gruppen med samme materiale som kaster skygge, hvis de har høyst foldTris trekanter (skyggepasset får høyst så mange trekanter ekstra per sammenslåing)
    const tr = (b) => { let t = 0; for (const { o } of b.list) { const g = o.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } return t; };
    const cast = new Map(); for (const [k, b] of buckets) if (b.cast) cast.set(b.base, k);
    for (const [k, b] of [...buckets]) if (!b.cast && cast.has(b.base) && tr(b) <= foldTris) { buckets.get(cast.get(b.base)).list.push(...b.list); buckets.delete(k); }
  }
  let after = before;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { sig, list } of buckets.values()) {
    if (list.length < 2) continue;
    let nv = 0, ni = 0; for (const { o } of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const colors = new Set(list.map(({ o }) => o.material.color && o.material.color.getHex())), baked = vcolor && !(protect && protect.has(list[0].o.material)) && colorBakeable(list[0].o.material) && colors.size > 1;
    const col = baked ? new Float32Array(nv * 3) : null;
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const { o, rel } of list) {
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; nm.getNormalMatrix(rel);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(rel); pos.set([v.x, v.y, v.z], (vo + i) * 3);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([n.x, n.y, n.z], (vo + i) * 3);
        if (U) uv.set([U.getX(i), U.getY(i)], (vo + i) * 2);
        if (col) { const mc = o.material.color; col[(vo + i) * 3] = mc.r; col[(vo + i) * 3 + 1] = mc.g; col[(vo + i) * 3 + 2] = mc.b; }
      }
      const flip = rel.determinant() < 0, cnt = g.index ? g.index.count : P.count;
      for (let i = 0; i < cnt; i += 3) {
        const a = g.index ? g.index.getX(i) : i, b = g.index ? g.index.getX(i + 1) : i + 1, c = g.index ? g.index.getX(i + 2) : i + 2;
        idx[io++] = vo + a; idx[io++] = vo + (flip ? c : b); idx[io++] = vo + (flip ? b : c);
      }
      vo += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
    let mat = vcolor && !(protect && protect.has(list[0].o.material)) && colorBakeable(list[0].o.material) ? list[0].o.material : sigMat.get(sig);
    if (col) {   // egen kopi av materialet med vertexColors (de andre meshene bruker fortsatt originalen); fargen ligger nå i hjørnepunktene
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const o2 = mat; mat = o2.clone(); mat.color.setRGB(1, 1, 1); mat.vertexColors = true;
      mat.onBeforeCompile = o2.onBeforeCompile; mat.customProgramCacheKey = o2.customProgramCacheKey; mat.userData = { ...o2.userData };
    }
    const first = list[0].o, m = new THREE.Mesh(geo, mat);
    m.castShadow = first.castShadow; m.receiveShadow = first.receiveShadow; m.renderOrder = first.renderOrder; m.userData.merged = list.length;
    root.add(m);
    for (const { o } of list) { o.parent.remove(o); o.geometry.dispose(); }
    after -= list.length - 1;
  }
  return { before, after };
}

// Alt som beveger seg: slår sammen i roten og i hver kept gruppe (hver for seg). Returnerer samlet { before, after }.
export function mergeRigid(THREE, root, keep, opts = {}) {
  const tot = { before: 0, after: 0 };
  const groups = [root]; root.traverse((o) => { if (o !== root && !o.isMesh && keep.has(o)) groups.push(o); });
  for (const g of groups) { const r = mergeStatic(THREE, g, { ...opts, keep }); tot.before += r.before; tot.after += r.after; }
  return tot;
}

// Alle Object3D (ledd, deler) som koden holder referanse til i et vanlig objekt (f.eks. hero): disse styres av animasjonen
export function refsIn(obj, out = new Set(), seen = new Set(), depth = 0) {
  if (!obj || typeof obj !== 'object' || seen.has(obj) || depth > 4) return out;
  seen.add(obj);
  if (obj.isObject3D) { out.add(obj); return out; }
  for (const k of Array.isArray(obj) ? obj.keys() : Object.keys(obj)) { let v; try { v = obj[k]; } catch { continue; } refsIn(v, out, seen, depth + 1); }
  return out;
}

// Finn ut hva som beveger seg ved å kjøre animasjonen i noen ulike stillinger: noder der matrise eller synlighet endres. `poses` = liste av funksjoner som setter stilling.
export function movingNodes(root, poses) {
  const snaps = poses.map((pose) => { pose(); const m = new Map(); root.traverse((o) => { m.set(o, o.matrix.elements.join(',') + (o.visible ? 'v' : 'h') + (o.material && !Array.isArray(o.material) ? o.material.opacity : '')); }); return m; });
  const moving = new Set(); root.traverse((o) => { if (o !== root && snaps.some((m) => m.get(o) !== snaps[0].get(o))) moving.add(o); });
  return moving;
}

// «Lav profil»: av = aldri, on = alltid, auto = slås på når FPS er lav og oppløsningen allerede er på bunnen (bare ett vindu «bra» skrur den ikke av igjen)
export function createLowProfile({ limit = 22, runs = 3 } = {}) {
  let bad = 0, active = false;
  return {
    get active() { return active; },
    reset() { bad = 0; active = false; },
    // fr = { fps }, pr = nåværende pikselforhold, minPr = laveste, mode = 'off' | 'auto' | 'on'. Returnerer true/false ved endring, ellers null.
    decide(fr, pr, minPr, mode, warm = true) {
      const want = mode === 'on' ? true : mode === 'off' ? false : active;
      if (mode !== 'auto') { bad = 0; if (want !== active) { active = want; return active; } return null; }
      if (active || !fr || !warm) return null;
      if (fr.fps < limit && pr <= minPr + 0.01) bad++; else bad = 0;
      if (bad >= runs) { active = true; bad = 0; return true; }
      return null;
    },
  };
}

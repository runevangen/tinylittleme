// Ny grafikk (beta), tegningen, ett rom om gangen (NEXT_ROOMS). Lastes med import() bare når valget er på, så ingenting hentes når det er av. Logikken er nextgfx_logic.js.
// Det faste rommet er former fra beta3d/rom.bin med ferdig utregnet lys (lyskart). Det som beveger seg (Tiny, leker, maur, byggedeler) får lyset fra prober i lufta: omgivelseslys, og om sola treffer.
// Lysbitene i three (ShaderChunk) byttes ut for hele siden før noe er tegnet. Da gjelder det alle materialer som lages senere også (byggedeler, skår, tilbehør), ingen materialer trenger egen nøkkel, og det blir ikke flere shadere. Valget bytter alltid med omlasting.
import * as THREE from 'three';
import { NEXT_ROOMS, checkRoom, splitBin, drawIds, groupParts, groupBuffers, probeMap, sunOf, shadowOf, shapesOf, FREE, fitBox, texMemMB } from './nextgfx_logic.js';

const img = async (url, half, on) => {   // hentes som byte, så lasteskjermen kan telle dem
  const im = new Image(), u = URL.createObjectURL(new Blob([await get(url, 'arrayBuffer', on)], { type: 'image/webp' })); try { im.src = u; await im.decode(); } finally { URL.revokeObjectURL(u); } if (!half) return im;
  const c = document.createElement('canvas'); c.width = Math.max(1, im.width >> 1); c.height = Math.max(1, im.height >> 1); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); return c;
};
const get = async (url, kind, on) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url.split('/').pop().split('?')[0]}`); 
  if (!on || kind !== 'arrayBuffer') return r[kind]();
  if (!r.body?.getReader) { const b = await r.arrayBuffer(); on(b.byteLength); return b; }
  const rd = r.body.getReader(), ps = []; let n = 0; for (;;) { const x = await rd.read(); if (x.done) break; ps.push(x.value); n += x.value.length; on(x.value.length); }
  const b = new Uint8Array(n); let o = 0; for (const p of ps) { b.set(p, o); o += p.length; } return b.buffer;
};

let NEXT = NEXT_ROOMS.barnerom;   // oppsettet for rommet som er åpent (byttes alltid med omlasting)
// Henter alt. Kaster ved feil; main.js bruker da det gamle rommet.
export async function loadNext({ room = NEXT, on = () => {}, version = '', aniso = 4, half = false } = {}) {
  NEXT = room;
  const t0 = performance.now(), toysP = import('./nextgfx_toys.js').catch((e) => ({ err: e }));
  const j = await get(`./${NEXT.dir}rom.json?v=${encodeURIComponent(version)}`, 'json'), bad = checkRoom(j); if (bad.length) throw new Error(bad.slice(0, 3).join(', '));
  const at = (f) => `./${NEXT.dir}${f}?v=${encodeURIComponent(j.rev || version)}`, used = new Set(); for (const o of j.objects) for (const k of ['map', 'normalMap', 'roughnessMap']) if (j.materials[o.mat][k]) used.add(j.materials[o.mat][k]);
  const fs = ['rom.bin', j.probes.file, j.lm.file, ...(j.view?.file ? [j.view.file] : []), ...[...used].map((n) => j.textures[n].file)], sum = fs.reduce((a, f) => a + (j.bytes?.[f] || 0), 0); let got = 0;
  const C = (n) => { got += n; if (sum) on(Math.min(got, sum), sum); };
  const [bin, probe, lm, toys, view, ...ims] = await Promise.all([get(at('rom.bin'), 'arrayBuffer', C), get(at(j.probes.file), 'arrayBuffer', C), img(at(j.lm.file), false, C), toysP, j.view?.file ? img(at(j.view.file), half, C).catch(() => null) : null, ...[...used].map((n) => img(at(j.textures[n].file), half, C))]);
  const np = j.probes.nx * j.probes.ny * j.probes.nz * 4; if (probe.byteLength !== np) throw new Error(`probe.bin er ${probe.byteLength} byte, ventet ${np}`);
  const tex = {}; [...used].forEach((n, i) => {
    const t = j.textures[n], x = tex[n] = new THREE.Texture(ims[i]), w = t.repeat === 'mirror' ? THREE.MirroredRepeatWrapping : t.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    x.wrapS = x.wrapT = w; x.anisotropy = aniso; if (t.srgb) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true;
  });
  const viewT = view ? new THREE.Texture(view) : null; if (viewT) { viewT.colorSpace = THREE.SRGBColorSpace; viewT.needsUpdate = true; }
  const lmT = new THREE.Texture(lm); lmT.channel = 1; lmT.generateMipmaps = false; lmT.minFilter = THREE.LinearFilter; lmT.needsUpdate = true;
  const pr = new THREE.Data3DTexture(new Uint8Array(probe), j.probes.nx, j.probes.ny, j.probes.nz); pr.minFilter = pr.magFilter = THREE.LinearFilter; pr.needsUpdate = true;
  return makeNext(j, splitBin(bin, j), { tex, lmT, pr, toys, viewT, half, ms: Math.round(performance.now() - t0) });
}

// ---------- shader ----------
const PARS = `
#ifdef STANDARD
uniform highp sampler3D ngProbe; uniform vec3 ngPk, ngPo; uniform vec4 ngR;
vec3 ngWorld() { return ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz + cameraPosition; }
vec4 ngAt( vec3 p ) { vec4 a = texture( ngProbe, p * ngPk + ngPo ); return vec4( a.rgb * a.rgb * ngR.y, a.a ); }
const float ngMatt = 0.88;   // ruere enn dette: ingen speiling (en grein, ikke en ny shader)
float ngLum( vec3 c ) { return dot( c, vec3( 0.3, 0.59, 0.11 ) ); }
#endif
`;
// Faste flater: alt lys fra lyskartet. Skyggen av det som beveger seg tar bort soldelen (lyset går ned til det som er i lufta der uten sol). Relieffet i normalkartet lyses fra vinduet.
const STATIC = `
vec3 geometryPosition = - vViewPosition; vec3 geometryNormal = normal; vec3 geometryViewDir = normalize( vViewPosition ); vec3 geometryClearcoatNormal = vec3( 0.0 );
vec3 ngW = ngWorld(), ngG = inverseTransformDirection( nonPerturbedNormal, viewMatrix );
vec3 ngL = texture2D( lightMap, vLightMapUv ).rgb; ngL *= ngL * ngR.x;
vec4 ngA = ngAt( ngW + ngG * 0.8 );
float ngSun = smoothstep( 0.02, 0.3, ngA.a );
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
if ( receiveShadow && ngSun > 0.0 ) {
	float ngS = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
	ngL = mix( ngL, min( ngL, max( ngA.rgb * 0.7, ngL * 0.16 ) ), ( 1.0 - ngS ) * ngSun );
}
#endif
#ifdef USE_NORMALMAP_TANGENTSPACE
vec3 ngD = normalize( NG_WIN - ngW );
ngL *= clamp( 1.0 + ngR.z * dot( inverseTransformDirection( normal, viewMatrix ) - ngG, ngD ), 0.35, 1.7 );
#endif
float ngY = ngLum( diffuseColor.rgb * ngL ); ngL *= ngY > 0.5 ? ( 0.5 + ( ngY - 0.5 ) / ( 1.0 + ( ngY - 0.5 ) * 1.5 ) ) / ngY : 1.0;   // lyse flater i sola: mykt tak, så malingen på karmen ikke brenner ut
vec3 iblIrradiance = vec3( 0.0 ), irradiance = ngL * PI, radiance = vec3( 0.0 ), clearcoatRadiance = vec3( 0.0 );
float ngSpec = clamp( ngLum( ngL ) * 1.5, 0.04, 1.4 );
IncidentLight directLight;
#if NUM_POINT_LIGHTS > 0
PointLight pointLight;
#pragma unroll_loop_start
for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
	pointLight = pointLights[ i ]; getPointLightInfo( pointLight, geometryPosition, directLight );
	irradiance += directLight.color * saturate( dot( geometryNormal, directLight.direction ) );
}
#pragma unroll_loop_end
#endif
`;
const cutOnce = (s, a, b) => { if (!s.includes(a)) throw new Error('three er endret: fant ikke ' + a.slice(0, 50)); return s.replace(a, b); };
let patched = false;
export function patchChunks(C = THREE.ShaderChunk, win = 'vec3( 29.0, 31.0, - 9.0 )') {
  const begin = C.lights_fragment_begin, maps = C.lights_fragment_maps;
  let dyn = cutOnce(begin, 'IncidentLight directLight;', `IncidentLight directLight;
vec3 ngN = inverseTransformDirection( geometryNormal, viewMatrix ); vec4 ngA = ngAt( ngWorld() + ngN * 0.6 ); float ngM = ngLum( ngA.rgb ), ngSpec = clamp( ngM * 1.6 + ngA.a * 0.35, 0.05, 1.4 );`);
  dyn = cutOnce(dyn, 'getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
		#if UNROLLED_LOOP_INDEX == 0
		directLight.color *= ngA.a; directLight.visible = ngA.a > 0.01;
		#else
		directLight.color *= min( ngM * 1.6, 1.2 );
		#endif`);   // lys 0 er sola (lys med skygge står alltid først); de andre er fyll og kantlys
  // litt løft i mørke kroker så figuren synes, og gjenskinn fra den lyse flekken rundt når noe står i sola
  dyn = cutOnce(dyn, 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = ( ngA.rgb * ( 1.0 + 0.55 * ( 1.0 - smoothstep( 0.1, 0.35, ngM ) ) ) + vec3( 0.42, 0.33, 0.24 ) * ngA.a ) * PI * ( 0.92 + 0.12 * ngN.y );');
  // figuren, fiendene og broene du bygger (materialer merket NG_LIFT): lyset går aldri under et gulv, og en tynn lys kant skiller dem fra bakgrunnen. Gulvet trekker fra det som alt er lyst, så ingenting gløder i sola.
  dyn = cutOnce(dyn, '#if ( NUM_HEMI_LIGHTS > 0 )', `#ifdef NG_LIFT
	irradiance += vec3( 1.06, 0.99, 0.9 ) * max( 0.0, NG_LIFT * PI * ( 0.88 + 0.22 * ngN.y ) * ( 1.0 - 0.35 * ngA.a ) - ngLum( irradiance ) );
	totalEmissiveRadiance += ( diffuseColor.rgb * 0.5 + vec3( 0.16, 0.125, 0.085 ) ) * NG_LIFT * pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 3.0 ) * ( 1.0 - 0.6 * ngA.a );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )`);
  dyn = cutOnce(dyn, 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', '');
  let m = cutOnce(maps, '#ifdef USE_LIGHTMAP', '#if defined( USE_LIGHTMAP ) && ! defined( STANDARD )');
  m = cutOnce(m, 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `\n\t#ifdef STANDARD\n\tif ( material.roughness < ngMatt )\n\t#endif\n\tradiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`);
  m = cutOnce(m, 'iblIrradiance += getIBLIrradiance( geometryNormal );', '') + '\n#if defined( STANDARD ) && defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )\n\tradiance *= ngSpec; clearcoatRadiance *= ngSpec;\n#endif\n';
  // skyggekartet: 9 oppslag i stedet for 17
  const sp = C.shadowmap_pars_fragment, i0 = sp.indexOf('float dx2 = dx0 / 2.0;'), end = ') * ( 1.0 / 17.0 );', i1 = sp.indexOf(end); if (i0 < 0 || i1 < i0) throw new Error('three er endret: skyggeoppslag');
  const tap = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`, X = ['dx0', '0.0', 'dx1'], Y = ['dy0', '0.0', 'dy1'];
  C.shadowmap_pars_fragment = `${sp.slice(0, i0)}shadow = ( ${X.flatMap((x) => Y.map((y) => tap(x, y))).join(' + ')} ) / 9.0;${sp.slice(i1 + end.length)}`;
  C.lights_pars_begin += PARS;
  C.lights_fragment_begin = `#if defined( STANDARD ) && defined( NG_STATIC )\n${STATIC.replace('NG_WIN', win)}\n#elif defined( STANDARD )\n${dyn}\n#else\n${begin}\n#endif\n`;
  C.lights_fragment_maps = m;
  return C;
}

// Speilbildet: en enkel utgave av rommet (vegger, gulv, tak og et lyst vindu i øst), så blanke ting speiler vinduet og ikke et studio
function envScene() {
  const s = new THREE.Scene(), g = new THREE.PlaneGeometry(1, 1);
  const p = (c, k, w, h, x, y, z, rx, ry) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.scale.set(w, h, 1); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  const q = Math.PI / 2, [W, D, H] = NEXT.size, { floor, wall, panes } = NEXT.spec, x = W / 2, z = D / 2, c = H / 2 - 12;
  const lit = (side) => (panes[0][5] === side ? 0.45 : { E: 'W', W: 'E', N: 'S', S: 'N' }[side] === panes[0][5] ? 1.2 : 0.8);   // veggen med ruta er mørkest, veggen midt imot lysest
  p(floor, 0.9, W, D, 0, -12, 0, -q, 0); p([1, 0.95, 0.86], 1.1, W, D, 0, H - 12, 0, q, 0);
  p(wall, lit('N'), W, H, 0, c, -z, 0, 0); p(wall, lit('S'), W, H, 0, c, z, 0, 0); p(wall, lit('W'), D, H, -x, c, 0, 0, q); p(wall, lit('E'), D, H, x, c, 0, 0, q);
  for (const [w, h, a, b, d, f] of panes) p([1, 0.95, 0.85], 14, w, h, a, b, d, 0, f === 'E' || f === 'W' ? q : 0);
  p([1, 0.75, 0.45], 5, 9, 14, 3, -11.9, 12, -q, 0); p([1, 0.7, 0.35], 6, 3, 3, -8, 4, -20, 0, 0);
  return s;
}

function makeNext(j, buf, { tex, lmT, pr, toys, viewT, half, ms }) {
  const ids = new Set([...j.objects.map((g) => g.box), ...(j.hide || [])]), pm = probeMap(j.probes), env = { tex: null };
  const fixed = (v) => { v.clone = () => v; return v; };   // three kloner verdiene per materiale; lyset er felles for alle
  const U = { ngProbe: fixed(pr), ngPk: fixed(new THREE.Vector3(...pm.k)), ngPo: fixed(new THREE.Vector3(...pm.o)), ngR: fixed(new THREE.Vector4(j.lm.range, j.probes.range ?? j.lm.range, 0.9, 0)) };
  const mats = new Map(), std = THREE.MeshStandardMaterial.prototype.clone;
  const mark = (m) => { m.defines.NG_STATIC = ''; m.clone = function () { return mark(std.call(this)); }; return m; };   // three tar ikke med defines i kopien som brukes når noe tones ut
  const rep = (t, r) => { const c = t.clone(); c.repeat.set(r[0], r[1]); c.needsUpdate = true; return c; };   // samme bilde på GPU-en, egen gjentakelse
  const matOf = (name) => {
    if (mats.has(name)) return mats.get(name); const s = j.materials[name], c = (v) => new THREE.Color().setRGB(...v, THREE.LinearSRGBColorSpace);
    const o = { color: c(s.color || [1, 1, 1]), roughness: s.roughness ?? 1, metalness: s.metalness ?? 0, lightMap: lmT, envMap: env.tex, envMapIntensity: NEXT.env * (s.envMapIntensity ?? 1), side: s.doubleSide ? THREE.DoubleSide : THREE.FrontSide };
    for (const k of ['map', 'normalMap', 'roughnessMap']) if (s[k]) o[k] = s.normalRepeat && k === 'normalMap' ? rep(tex[s[k]], s.normalRepeat) : tex[s[k]];
    if (s.normalMap) o.normalScale = new THREE.Vector2(s.normalScale ?? 1, s.normalScale ?? 1);
    if (s.emissive) { o.emissive = c(s.emissive); o.emissiveIntensity = s.emissiveIntensity ?? 1; }
    const m = mark(new THREE.MeshStandardMaterial(o)); m.name = 'ng_' + name; mats.set(name, m); return m;
  };
  // det som kan klatres gløder svakt i stoffet (egen kopi av materialet, samme shader)
  const gripMats = new Map(), gripMat = (g) => { const m = matOf(g.mat).clone(); m.emissive = new THREE.Color(...(j.materials[g.mat].glow || [1, 0.42, 0.06])); m.emissiveIntensity = 0.06; m.name = `ng_grep_${g.box}`; gripMats.set(g.box, m); return m; };
  const stat = { meshes: 0, tris: j.tris, texMB: texMemMB(j, half) + (viewT ? viewT.image.width * viewT.image.height * 16 / 3 / 1048576 : 0), ms, half };
  const api = {
    json: j, stat, has: (id) => ids.has(id), textures: [lmT, pr],
    // før noe materiale er laget: bytt lysbitene i shaderne og lag speilbildet
    install({ renderer, scene, sun, pmrem }) {
      if (!patched) { patchChunks(THREE.ShaderChunk, NEXT.winGl); patched = true; for (const k of ['standard', 'physical']) for (const [n, v] of Object.entries(U)) THREE.ShaderLib[k].uniforms[n] = { value: v }; }
      const es = envScene(); env.tex = scene.environment = pmrem.fromScene(es, 0.02, 0.1, 200).texture; es.children[0].geometry.dispose(); for (const o of es.children) o.material.dispose();
      scene.fog = null; renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.radius = 1.5; if (sun.shadow.mapSize.x <= 2048) sun.shadow.mapSize.set(1024, 1024); else sun.shadow.radius = 3;
    },
    // etter fargegraderingen: lyset på det som beveger seg skal passe med lyskartet
    light({ renderer, scene, sun }) {
      const s = sunOf(j), k = Math.max(...s); sun.color.setRGB(s[0] / k, s[1] / k, s[2] / k, THREE.LinearSRGBColorSpace); sun.intensity = k * Math.PI;
      renderer.toneMappingExposure = NEXT.exposure; scene.environmentIntensity = NEXT.env;
    },
    // [{ box, meshes }] klare til å legges i scenen
    build(was = null, boxes = [], extra = []) {   // was: boksene slik de står i brettfila (id -> { min, max })
      const out = new Map(), glows = new Set(boxes.filter((b) => b.grip).map((b) => b.id));
      for (const g of groupParts(j.objects, was ? drawIds(was.keys(), boxes, j.optional, extra) : null, j.optional)) {
        const b = groupBuffers(buf, g), geo = new THREE.BufferGeometry(), A = (n, a, s, nz) => geo.setAttribute(n, new THREE.BufferAttribute(a, s, nz));
        A('position', b.pos, 3); A('normal', b.nrm, 4, true); A('uv', b.uv, 2); A('uv1', b.uv1, 2, true); geo.setIndex(new THREE.BufferAttribute(b.idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox();
        const m = new THREE.Mesh(geo, glows.has(g.box) ? gripMat(g) : matOf(g.mat)); m.name = `ng_${g.box}`; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.noDetail = true; stat.meshes++;
        const fit = was && fitBox(was.get(g.box), boxes.find((x) => x.id === g.box)); if (fit) m.matrix.makeScale(...fit.s).setPosition(...fit.p);
        if (!out.has(g.box)) out.set(g.box, { box: g.box, room: g.box === FREE, meshes: [] }); out.get(g.box).meshes.push(m);
      }
      return [...out.values()];
    },
    // Lyset (probene) kommer fra shaderbitene og gjelder alle materialer. Pels (alphaTest) får mykere kant mot flimring, og kaster bare den myke flekkskyggen: sanntidsskyggen av pels blir kornete.
    toy(b, ctx = {}) {
      if (!toys?.buildNextToy) return null;
      try {
        let fur = false; const g = toys.buildNextToy(THREE, b, { ...ctx, onMaterial: (m) => { if (m.alphaTest > 0) { fur = true; m.alphaToCoverage = true; } } }); if (!g) return null;
        g.userData.next = true; if (fur) g.traverse((o) => { o.castShadow = false; });
        if (!api.toyTex) { api.toyTex = toys.nextToyTextures?.() || []; for (const t of api.toyTex) api.stat.texMB += (t.image?.width || 0) * (t.image?.height || 0) * 4 * 4 / 3 / 1048576; }
        return g;
      } catch (e) { api.toyErr = String(e?.message || e); return null; }
    },
    still(b) { if (!toys?.buildNextStill) return null; try { return toys.buildNextStill(THREE, b); } catch (e) { api.toyErr = String(e?.message || e); return null; } },
    grip: (id) => gripMats.get(id) || null,
    lift(root, v = NEXT.lift) { root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m?.isMeshStandardMaterial && !m.defines?.NG_LIFT) { m.defines = { ...m.defines, NG_LIFT: v.toFixed(2) }; m.needsUpdate = true; } }); },
    // småmaterialer som bare skiller seg i glans får samme glans, så de kan tegnes i ett kall (fargene bakes i punktene)
    plain(root, rough, skip = []) { root.traverse((o) => { const m = o.material; if (o.isMesh && m?.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !skip.includes(m) && !m.map && !m.normalMap && !m.metalness && !m.transparent && !m.emissive.getHex() && m.roughness < 0.8) m.roughness = rough; }); },
    ant(root) { root.traverse((o) => { const m = o.material; if (m?.clearcoat > 0.3) { m.roughness = 0.62; m.clearcoat = 0.22; m.clearcoatRoughness = 0.5; } }); },   // skall, ikke glass
    part(kind, size) { try { return toys?.buildNextPart?.(THREE, kind, size) || null; } catch (e) { api.toyErr = String(e?.message || e); return null; } },
    crumb() { try { return toys?.buildNextCrumb?.(THREE) || null; } catch (e) { api.toyErr = String(e?.message || e); return null; } },
    // hagen bak ruta: et uskarpt bilde litt utenfor veggen, så det flytter seg når du går
    garden(n = 0) {
      const o = NEXT.garden[n]; if (!viewT || !o) return null; const g = new THREE.PlaneGeometry(1, 1, 16, 12), P = g.attributes.position, U = g.attributes.uv, R = o.r, north = o.face === 'N';
      for (let i = 0; i < P.count; i++) { const u = U.getX(i), y = 2 + 58 * U.getY(i), a = (u - 0.5) * Math.PI, r = R * Math.sqrt(Math.min(1, (y - 2) / 12)), v = y > 38 ? 0.767 + 0.22 * (1 - Math.exp((38 - y) / 9)) : y > 20 ? 0.5 + (y - 30) / 30 : 0.03 + (y - 2) / 18 * 0.137, ut = r * Math.cos(a), sd = r * 1.25 * Math.sin(a); if (north) P.setXYZ(i, o.x + sd, y, o.z - ut); else P.setXYZ(i, o.x + ut, y, o.z + sd); U.setXY(i, 0.5 + (u - 0.5) * 0.98, Math.min(0.99, v)); }   // buet rundt ruta, så den dekker også når du står helt inntil og ser på skrå
      g.computeBoundingSphere(); const m = new THREE.Mesh(g, api.viewMat ||= new THREE.MeshBasicMaterial({ map: viewT, toneMapped: false, fog: false, side: north ? THREE.DoubleSide : THREE.FrontSide })); m.name = 'ng_hage'; m.userData.noDetail = true; return m;
    },
    // mørkt, varmt «utenfor»: gulvbordene (samme uv som gulvet i rom.bin) fortsetter litt forbi veggen og tones ut i bakgrunnen, så bildet aldri får en ensfarget flate når kameraet står bak veggen
    outside(room) {
      const bg = new THREE.Color(0x1d130d), fl = new THREE.Color(0x4a2f1c), cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2, hx = (room.x1 - room.x0) / 2, hz = (room.z1 - room.z0) / 2, N = 48, pos = [], col = [], idx = [], K = [0.5, 1, 1.12, 1.35, 1.7, 2.4];
      K.forEach((k, r) => { for (let i = 0; i < N; i++) {
        const a = i / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = (c ** 6 + s ** 6) ** (-1 / 6), e = bg.clone().lerp(fl, Math.max(0, 1 - Math.max(0, k - 1) / 0.7) ** 1.5);
        pos.push(cx + c * q * hx * k, -0.06, cz + s * q * hz * k); col.push(e.r, e.g, e.b); if (r) { const n = (i + 1) % N, A = (r - 1) * N, B = r * N; idx.push(A + i, A + n, B + i, A + n, B + n, B + i); } } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      // bildet er kappet ved veggen når kameraet står utenfor (Rolig kamera); denne flaten tegnes først, helt bakerst og med den vanlige projeksjonen
      const pm = { value: new THREE.Matrix4() }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { pm, uf: { value: new THREE.Vector3(NEXT.ute.x, NEXT.ute.z, NEXT.ute.s) }, gulv: { value: tex.gulv }, bg: { value: bg }, r0: { value: new THREE.Vector2(bg.r, fl.r) } }, side: THREE.DoubleSide, depthWrite: false, vertexShader: `uniform vec3 uf; uniform mat4 pm; attribute vec3 color; varying vec3 vC; varying vec2 vF; void main() { vC = color; vF = ( vec2( position.x, - position.z ) + uf.xy ) / uf.z + vec2( ${NEXT.ute.u.toFixed(3)}, ${NEXT.ute.v.toFixed(3)} ); gl_Position = pm * modelViewMatrix * vec4( position, 1.0 ); gl_Position.z = gl_Position.w; }`, fragmentShader: 'uniform sampler2D gulv; uniform vec3 bg; uniform vec2 r0; varying vec3 vC; varying vec2 vF; void main() { float t = clamp( ( vC.r - r0.x ) / ( r0.y - r0.x ), 0.0, 1.0 ); gl_FragColor = vec4( mix( bg, texture2D( gulv, vF ).rgb * 0.42, t ), 1.0 ); #include <colorspace_fragment> }'.replace('; #include', ';\n#include').replace('> }', '>\n}') }));
      m.name = 'ng_ute'; m.userData.noDetail = true; m.frustumCulled = false; m.renderOrder = -10; return { mesh: m, bg, pm: pm.value };
    },
    toysOk: !!toys?.buildNextToy, toyErr: toys?.err ? String(toys.err.message || toys.err) : '',
    // R464: skygger under alt som står løst, regnet ut i shaderen: ett tegnekall, ingen tekstur. Ganges med underlaget, så mønsteret synes gjennom skyggen. fast: ting som aldri flytter seg
    makeBlobs(fast = []) {
      const N = NEXT.blobs, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
      const at = ['iP', 'iB', 'iT', 'iK'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0;
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.MultiplyBlending, toneMapped: false,
        vertexShader: `attribute vec4 iP, iB, iT, iK; varying vec2 vQ; varying vec4 vB, vT; varying vec3 vK;
void main() { float c = cos( iP.w ), s = sin( iP.w ); vec2 m = iB.xy + iK.x + iT.z * 1.15 + iK.w; vec2 q = position.xz * m; vQ = q; vB = iB; vK = iK.xyz;
	vT = vec4( c * iT.x - s * iT.y, s * iT.x + c * iT.y, iT.z, iT.w ); gl_Position = projectionMatrix * viewMatrix * vec4( iP.x + c * q.x + s * q.y, iP.y, iP.z - s * q.x + c * q.y, 1.0 ); }`,
        fragmentShader: `varying vec2 vQ; varying vec4 vB, vT; varying vec3 vK;
float bx( vec2 p ) { vec2 d = abs( p ) - vB.xy + vB.z; return length( max( d, 0.0 ) ) + min( max( d.x, d.y ), 0.0 ) - vB.z; }
void main() { float d0 = bx( vQ ), k = smoothstep( vK.x, - vK.x * 0.5, d0 ), t = 0.0;
	for ( int i = 1; i <= 5; i ++ ) { float f = float( i ) / 5.0, w = vK.x + vT.z * 0.5 * f; t = max( t, smoothstep( w, - w, bx( vQ - vT.xy * vT.z * f ) ) * ( 1.0 - 0.72 * f ) ); }
	float e = exp( - max( d0, 0.0 ) / 0.07 ) * vK.z * 0.45, a = clamp( max( k * 0.62, t * 0.5 ) + e * ( 1.0 - k * 0.5 ), 0.0, 0.86 ) * vK.y;
	gl_FragColor = vec4( mix( vec3( 1.0 ), vec3( 0.13, 0.085, 0.09 ), a ), 1.0 ); }` });
      const me = new THREE.Mesh(g, mat); me.frustumCulled = false; me.renderOrder = 1; me.name = 'ng_blobs'; me.userData.noDetail = true; const mem = new WeakMap(); let nf = -1, last = '';
      const drop = (b, below) => { if (b.top != null) return b.top; const k = b.min.join(); let m = mem.get(b); if (!m || m.k !== k) mem.set(b, m = { k, top: below((b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2) }); return m.top; };   // flaten under letes bare opp når tingen har flyttet seg
      const put = (n, b, below) => { const top = drop(b, below); if (top === null) return n; const s = shadowOf(b, top, NEXT.win); if (s.a < 0.02) return n;
        at[0].setXYZW(n, s.x, s.y + 0.02 + (n % 24) * 0.0006, s.z, s.rot); at[1].setXYZW(n, s.hx, s.hz, s.r, 0); at[2].setXYZW(n, s.dx, s.dz, s.len, 0); at[3].setXYZW(n, s.soft, s.a, s.hit, 0.3); return n + 1; };
      return { mesh: me, get count() { return g.instanceCount; }, update(list, below) {   // list: bokser { min, max, … }, below(x, y, z): høyden på flaten under
        if (nf < 0) { nf = 0; for (const b of fast) if (nf < N) nf = put(nf, b, below); }
        const key = list.map((b) => `${b.min[0].toFixed(2)},${b.min[1].toFixed(2)},${b.min[2].toFixed(2)},${(b.a ?? 1).toFixed(2)},${(b.rot || 0).toFixed(1)}`).join('|'); if (key === last) return; last = key; let n = nf;
        for (const o of list) for (const b of shapesOf(o)) if (n < N) n = put(n, b, below); g.instanceCount = n; for (const a of at) a.needsUpdate = true;
      } };
    },
  };
  return api;
}

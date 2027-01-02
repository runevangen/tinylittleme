// R327: 3D-filmkamera i PRØV: broen i 3D mens tiny går (ett tegnekall), filmkameraet (build_cine3d_logic.js) og spillerens overtakelse.
// build.js kaller begin/frame/finish/stop og videresender berøring; main.js henter kameraet med cam() (blandet med sidevisningen via k).
// Broen tegnes fra fysikkens pose hvert bilde (samme deler, nedbøyning og brudd som byggeskjermen), som ÉN InstancedMesh med farge per del:
// ingen nye shadere midt i prøven (meshen ligger i scenen fra start, så forvarmingen i main.js kompilerer den), og ingen nye objekter per bilde.
import { WINCH, HOISTCAM, hoistCam, mixCam } from './grid_winch_logic.js';
import { isLoadId, ropeBits, WHEEL } from './grid_wheel_logic.js';   // R441
import { isSpringRod, coilLine, coilsOf, COIL } from './build_spring_logic.js';   // R440
import { createCine3d, cine3dLog, CINE3D, shotName } from './build_cine3d_logic.js';
import { CALMFILM, createCalmCine } from './build_calmcine_logic.js';   // R389: ett rolig bilde fra siden
import { partType } from './build_logic.js';
import { atlasTexture, patchMaterial, kindOf, KIND } from './build_atlas.js'; import { texKind, toneFor, hash01 } from './build_tex_logic.js';   // R372: tydelig materiale på broen i PRØV (ett bilde, fortsatt ett tegnekall)
import { chainEnds } from './build_chain_draw.js';
import { BEAM_NARROW, darken } from './build_roles_view.js';
import { walkStrip, bodyHits, C3SMOOTH } from './build_c3smooth_logic.js';
import { createBang3d } from './build_bang_view.js';   // R406
import { strainMarks, toSite, creakShake, STRAIN, glowK } from './build_strain_logic.js';   // R340: sprekker, fliser, frynser og gnister i 3D (samme som byggeskjermen)
import { glideLine } from './build_cine3d_glide_logic.js';   // R347: filmatisk kamera (logglinja)
import { restBit, floorLine } from './build_floor3d_logic.js';   // R350: bitene lander på gulvet (ikke gjennom)
import { createBridgeIp, bitKey } from './build_brkflow_logic.js';   // R337: 3D-broen tegnes mellom fysikkstegene (ingen hopp i sakte film etter et brudd)   // R331: bjelkene står aldri i gangstripa til tiny; tid per bilde og «del i kroppen» til rapporten

export const C3_MAX = 640;   // tak på antall biter i 3D-broen (en stav er 4–10 biter)
export const C3_STRAIN_MAX = 88;   // R340: tak på merker og biter (sprekker, gnister, støv) i 3D; egen InstancedMesh med samme geometri og materiale (ingen ny shader). R345: 400 -> 88 (høyst 3 staver à 24, pluss 12 biter)
export const C3_CSS = `#bld>canvas{transition:opacity .5s ease}#bld.c3>canvas{opacity:0}`;

export function createCine3dView({ THREE, scene, logEv = () => {}, root = null, canTake = () => true, onTake = null, texOn = () => true, texLow = false, make = typeof document === 'undefined' ? null : (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; } }) {   // R338: canTake = valget «Ta over filmkameraet»; onTake(kind) etter en overtakelse (logg og hjelpetekst i build.js)
  const geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0.05 });
  // R372: hver bit får materiale og start langs staven (aT); merkene (sMesh) deler materialet, men er alltid ensfargede
  const aT = new THREE.InstancedBufferAttribute(new Float32Array(C3_MAX * 2).fill(KIND.plain), 2); aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT);
  const sGeo = new THREE.BufferGeometry(); sGeo.setIndex(geo.index); for (const k of ['position', 'normal', 'uv']) sGeo.setAttribute(k, geo.attributes[k]);   // samme buffere, bare egen aT
  sGeo.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(C3_STRAIN_MAX * 2).fill(KIND.plain), 2));
  let atlas = false; if (make) { try { patchMaterial(mat, atlasTexture(THREE, make, texLow)); atlas = true; } catch (e) { logEv('feil', 'R372 atlas: ' + (e && e.message)); } }
  let kd = KIND.plain, ku = 0, kt = 1, aDirty = false; const lookOf = new Map();   // materialet, starten og tonen for delen som tegnes nå
  const partLook = (p) => { let q = lookOf.get(p.id); if (!q || q.type !== p.type) { if (lookOf.size > 400) lookOf.clear(); q = { type: p.type, k: kindOf(texKind(p.type)), u: hash01(p.id, 'u') * 4, t: toneFor(p.id) }; lookOf.set(p.id, q); } if (atlas && texOn()) { kd = q.k; ku = q.u; kt = q.t; } else { kd = KIND.plain; ku = 0; kt = 1; } };
  const mesh = new THREE.InstancedMesh(geo, mat, C3_MAX); mesh.frustumCulled = false; mesh.name = 'r327-bro';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color(), RED = new THREE.Color(0xff4a3a);
  M.compose(P.set(0, -9999, 0), Q.identity(), S.set(1e-3, 1e-3, 1e-3)); mesh.setMatrixAt(0, M); mesh.setColorAt(0, C.set(0xc98a45));   // instanceColor finnes fra start (samme shadernøkkel hele tiden)
  mesh.userData.buildFilm = true; mesh.count = 1; mesh.visible = false; scene.add(mesh);   // skjult, men i scenen: forvarmingen (main.js, R324) viser også skjulte ting og kompilerer den
  const sMesh = new THREE.InstancedMesh(sGeo, mat, C3_STRAIN_MAX); sMesh.frustumCulled = false; sMesh.name = 'r340-belastning';   // R340: samme geo og materiale som broen = samme shaderprogram
  sMesh.setMatrixAt(0, M); sMesh.setColorAt(0, C.set(0xc98a45)); sMesh.count = 1; sMesh.visible = false; sMesh.userData.buildFilm = true; scene.add(sMesh);
  let ns = 0; const SC = new THREE.Color(), RIM = new THREE.Color(), WHITE = new THREE.Color(0xffffff);
  function putS(x, y, z, ang, len, h, d, col) {
    if (ns >= C3_STRAIN_MAX || !(len > 1e-4)) return;
    Q.setFromAxisAngle(Z, ang); M.compose(P.set(x, y, z), Q, S.set(len, Math.max(0.012, h), Math.max(0.012, d))); sMesh.setMatrixAt(ns, M); sMesh.setColorAt(ns, col); ns++;
  }
  // R340: merkene på stavene (sprekk = mørkere tone av stavens egen farge, flis og frynse i stavens farge) og bitene (støv, gnister, fibre) foran på broen
  const SP = { id: '', type: '', mat: '', k: 0, u: 0, v: 0, ang: 0, h: 0 };   // R345: én gjenbrukt stav (ingen nye objekter per bilde)
  function seg(sp, p, i, kind, col, fz, bz0, sx, sy) {
    const a = toSite(sp, p[i], p[i + 1]), b = toSite(sp, p[i + 2], p[i + 3]), du = b.u - a.u, dv = b.v - a.v, w = kind === 'crack' ? 0.06 : 0.07, L = Math.hypot(du, dv), ang = Math.atan2(dv, du), mx = sx + (a.u + b.u) / 2, my = sy + (a.v + b.v) / 2;
    for (let o = 1; o >= -1; o -= 2) {   // forsiden og baksiden: filmkameraet kan stå på begge sider
      const z = o > 0 ? fz : bz0;
      if (kind === 'crack') putS(mx, my, z + o * 0.008, ang, L + w * 1.6, w * 2.2, 0.012, RIM);
      putS(mx, my, z + o * 0.018, ang, L + w * 0.5, w, kind === 'crack' ? 0.02 : 0.06, col);
    }
  }
  function drawStrain3d(st, sx, sy, sz, depth, pass, t) {
    ns = 0;
    if (st && st.spots && !STRAIN.glow) for (const sp0 of st.spots) {
      const beam = !!pass && pass.has(sp0.id), ws = beam ? walkStrip(sz, depth) : null, fz = beam ? ws.z + ws.d / 2 : sz + depth / 2, bz0 = beam ? ws.z - ws.d / 2 : sz - depth / 2, col = colOf(sp0.type, beam), sh = creakShake(sp0, t);
      SP.id = sp0.id; SP.type = sp0.type; SP.mat = sp0.mat; SP.k = sp0.k; SP.ang = sp0.ang; SP.h = sp0.h * (beam ? BEAM_NARROW : 1); SP.u = sp0.u - Math.sin(sp0.ang) * sh; SP.v = sp0.v + Math.cos(sp0.ang) * sh;
      RIM.copy(col).lerp(WHITE, 0.45);   // R340: lyst, ferskt tre i kanten av sprekken (stavens egen farge, lysere), så sprekken synes også på mørke bjelker
      for (const m of strainMarks(SP)) {
        SC.copy(col); if (m.kind === 'crack') SC.multiplyScalar(0.22); else if (m.kind === 'splinter') SC.copy(RIM);
        seg(SP, m.p, 0, m.kind, SC, fz, bz0, sx, sy); seg(SP, m.p, 2, m.kind, SC, fz, bz0, sx, sy);
      }
    }
    if (st && st.bits) for (const b of st.bits) {
      if (b.a <= 0.04) continue; SC.set(b.col); const k = b.kind === 'dust' ? 0.06 : b.kind === 'spark' ? 0.035 : 0.04, sz2 = sz + depth / 2 + 0.05 - (b.z + 0.5) * Math.min(1.2, depth * 0.3);
      const ang = b.kind === 'spark' ? Math.atan2(b.dv, b.du) : b.rot, len = (b.kind === 'dust' ? k : b.len) * (0.4 + 0.6 * b.a);
      putS(sx + b.u, sy + b.v, sz2, ang, len, k * (0.5 + 0.5 * b.a), k, SC);
    }
    const was = sMesh.visible || ns > 0;
    sMesh.count = Math.max(1, ns); sMesh.visible = ns > 0; if (was) { sMesh.instanceMatrix.needsUpdate = true; if (sMesh.instanceColor) sMesh.instanceColor.needsUpdate = true; }   // R345: ingen opplasting når ingenting vises
    return ns;
  }
  const colCache = new Map();
  const colOf = (type, beam) => { const k = type + (beam ? '|b' : ''); let c = colCache.get(k); if (!c) { const t = partType(type), hex = beam ? darken(t.color) : t.color; c = new THREE.Color(String(hex || '#c98a45')); colCache.set(k, c); } return c; };
  let n = 0, no = 0, nCars = 0;
  const obs = [], obsPool = [];   // R328: de bygde delene som skrå bokser (siktlinja i build_cine3d_logic.js); gjenbrukes, ingen nye objekter per bilde
  function addObs(x, y, z, a, l, h, d) { let o = obsPool[no]; if (!o) { o = { x: 0, y: 0, z: 0, a: 0, l: 0, h: 0, d: 0 }; obsPool[no] = o; } o.x = x; o.y = y; o.z = z; o.a = a; o.l = l; o.h = h; o.d = d; obs[no++] = o; }
  const bip = createBridgeIp(C3_MAX);
  let ng = 0, glowNow = 0; const glowOf = new Map();   // R348: rød glød på stavene nær brudd (id -> andel rødt), gjenbrukt hvert bilde
  let gnd = null, nLand = 0, landLogged = false; const RB = [0, 0, 0];   // R350: det som ligger under byggestedet (build_floor3d_logic.js), biter på gulvet i dette bildet
  let plain = false;   // R340: belastningen synes som sprekker og gnister, ikke som rødfarge (staven beholder materialets farge)
  function put(x, y, z, ang, len, h, d, col, stress, solid = false, key = null) {
    if (n >= C3_MAX || !(len > 1e-4)) return;
    if (key !== null) { const q = bip.put(n, key, x, y, ang, len); x = q[0]; y = q[1]; ang = q[2]; len = q[3]; }   // R337
    if (gnd && restBit(RB, gnd, x, y, ang, len, Math.max(0.03, h))) { y = RB[1]; ang = RB[2]; nLand++; }   // R350: aldri under gulvet
    if (solid) addObs(x, y, z, ang, len, Math.max(0.03, h), Math.max(0.03, d));
    Q.setFromAxisAngle(Z, ang); M.compose(P.set(x, y, z), Q, S.set(len, Math.max(0.03, h), Math.max(0.03, d))); mesh.setMatrixAt(n, M);
    { const q = aT.array, i = n * 2; if (q[i] !== kd || Math.abs(q[i + 1] - ku) > 0.004) { q[i] = kd; q[i + 1] = ku; aDirty = true; } } C.copy(col); if (kt !== 1) C.multiplyScalar(kt); if (glowNow > 0) C.lerp(RED, glowNow); else if (!plain && stress > 0.35) C.lerp(RED, Math.min(1, (stress - 0.35) / 0.65) * 0.8); mesh.setColorAt(n, C); n++;
  }
  // R440: fjær som spiral av korte biter, i stripa til bjelkene. Jevnes ut mellom fysikkstegene som resten av broen
  const X = new THREE.Vector3(1, 0, 0), CV = new THREE.Vector3(), lines = new Map();
  function coil(a, b, ox, oy, z, len, col, key) {
    const q = bip.put(n, key, ox + (a.u + b.u) / 2, oy + (a.v + b.v) / 2, Math.atan2(b.v - a.v, b.u - a.u), Math.hypot(b.u - a.u, b.v - a.v)), cx = q[0], cy = q[1], c = Math.cos(q[2]), s = Math.sin(q[2]), L = q[3], k = coilsOf(len);
    let ln = lines.get(k); if (!ln) lines.set(k, ln = coilLine(1, k, 6));   // enhetsspiral: x strekkes med lengden nå, radien står fast
    for (let i = 1; i < ln.length && n < C3_MAX; i++) {
      const p = ln[i - 1], r = ln[i], x = (p[0] + r[0]) / 2 * L, y = (p[1] + r[1]) / 2, dx = (r[0] - p[0]) * L, dy = r[1] - p[1], dz = r[2] - p[2], l = Math.hypot(dx, dy, dz); if (l < 1e-5) continue;
      Q.setFromUnitVectors(X, CV.set((dx * c - dy * s) / l, (dx * s + dy * c) / l, dz / l)); M.compose(P.set(cx + x * c - y * s, cy + x * s + y * c, z + (p[2] + r[2]) / 2), Q, S.set(l * 1.15, COIL.wire * 1.8, COIL.wire * 1.8)); mesh.setMatrixAt(n, M);
      const t = aT.array, j = n * 2; if (t[j] !== KIND.plain || t[j + 1] !== 0) { t[j] = KIND.plain; t[j + 1] = 0; aDirty = true; } mesh.setColorAt(n, col); n++;
    }
  }
  // broen slik fysikken har den nå: pose = sim.pose() (bøyningen som tegnes), pass = id-er med rollen bjelke/tau (smalere, bak veibanen)
  const ROPE_COL = new THREE.Color(0xc79a5a), HUB_COL = new THREE.Color(0x4a4a56), AXLE_COL = new THREE.Color(0xd7c9a6);
  const CAR_COL = new THREE.Color(0xe0483a), WHEEL_COL = new THREE.Color(0x2a2a30);
  function drawBridge(site, pose, pass, depth, cars = null, ip = null) {
    n = 0; no = 0; nCars = 0; ng = 0; nLand = 0; obs.length = 0; if (!site || !pose) { mesh.count = 1; return 0; }
    bip.begin(ip ? ip.n : 1, ip ? ip.a : 1);   // R337: n fysikksteg siden forrige tegning, a = hvor langt mot neste (uten ip: rett fra fysikken)
    let pi = -1;
    const sx = site.x || 0, sy = site.y || 0, sz = site.z || 0, ws = walkStrip(sz, depth), bd = ws.d, bz = ws.z;   // R331: bjelkestripa utenfor gangstripa (før: bd = 0,36 × dybden, litt inn fra baksiden; samme når det er plass)
    for (const p of pose.parts || []) {
      pi++; glowNow = glowOf.size ? glowOf.get(p.id) || 0 : 0; if (glowNow > 0) ng++; const t = partType(p.type), beam = !!pass && pass.has(p.id), col = colOf(p.type, beam), dep = beam ? bd : depth, z = beam ? bz : sz, hh = t.h * (beam ? BEAM_NARROW : 1);
      if (isSpringRod(p.type) && p.pts?.length > 1) { const e = chainEnds(p.pts, p.pts); if (e) coil(e[0], e[e.length - 1], sx, sy, bz, t.w, colOf(p.type, false), bitKey(pi)); continue; }
      if (isLoadId(p.id)) { partLook(p); put(sx + p.u, sy + p.v, bz, p.rot || 0, t.w, t.h, bd, colOf(p.type, false), 0, true, bitKey(pi)); continue; }   // R441: loddet henger i stripa til bjelkene
      partLook(p);
      if (p.kind === 'chain') {
        let si = -1;
        for (const seg of p.segs || []) {
          si++; const pts = chainEnds(seg, p.pts); if (!pts || pts.length < 2) continue;
          for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], du = b.u - a.u, dv = b.v - a.v, L = Math.hypot(du, dv); ku += L / 2; put(sx + (a.u + b.u) / 2, sy + (a.v + b.v) / 2, z, Math.atan2(dv, du), L + hh * 0.5, hh, dep, col, p.stress || 0, true, bitKey(pi, si, i)); ku += L / 2; }
        }
      } else if (!p.broken) put(sx + p.u, sy + p.v, z, p.rot || 0, t.w, hh, dep, col, p.stress || 0, true, bitKey(pi));
    }
    glowNow = 0; kd = atlas && texOn() ? KIND.rope : KIND.plain; ku = 0; kt = 1;
    let li = 1000, lk = 0; const key = () => bitKey(li, lk >> 6, lk++ & 63);   // R458: tau, hjul, VINSJ og snorer jevnes ut mellom fysikkstegene som resten av broen
    for (const l of pose.links || []) {   // tau, strikk, fjær og trinse: tynne snorer foran
      li++; lk = 0; if (l.broken || !(l.kind === 'rope' || l.kind === 'band' || l.kind === 'spring' || l.kind === 'pulley')) continue;
      if (l.path) {   // R441: tauet over hjulene, og hvert hjul som to kryssede plater (åttekant)
        for (const q of ropeBits(l.path)) put(sx + q.u, sy + q.v, bz + bd / 2, q.a, q.len + 0.05, 0.14, 0.14, ROPE_COL, l.stress || 0, false, key());
        const k0 = kd; kd = KIND.plain; for (const w of l.path.slice(1, -1)) { for (const a of [0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4]) put(sx + w.u, sy + w.v, bz + bd / 2, a, WHEEL.r * 1.85, WHEEL.r * 0.77, 0.2, HUB_COL, 0, false, key()); put(sx + w.u, sy + w.v, bz + bd / 2 + 0.08, 0, 0.18, 0.18, 0.16, AXLE_COL, 0, false, key()); } for (const i of l.winch || []) put(sx + l.path[i].u, sy + l.path[i].v, bz + bd / 2, 0, WINCH.r * 2.6, WINCH.r * 2, 0.5, ROPE_COL, 0, false, key()); kd = k0; continue;
      }
      const a = l.a, b = l.w || l.b, du = b.u - a.u, dv = b.v - a.v; put(sx + (a.u + b.u) / 2, sy + (a.v + b.v) / 2, sz + depth / 2 - 0.1, Math.atan2(dv, du), Math.hypot(du, dv), 0.08, 0.08, colOf('rope', false), l.stress || 0, false, key());
    }
    glowNow = 0; kd = KIND.plain; obs.length = no; nCars = (cars || []).length;
    for (const cp of cars || []) {   // R328: bare en last som faktisk er et kjøretøy (c3Load = 'vehicle'): kasse og fire hjul. Tiny med sekk (også «Tung sekk») er 3D-tiny, aldri en bil
      const a = cp.wheels[0], b = cp.wheels[1], wr = cp.wr || 0.34, ang = Math.atan2(b.v - a.v, b.u - a.u), mu = (a.u + b.u) / 2, mv = (a.v + b.v) / 2, nx = -Math.sin(ang), ny = Math.cos(ang);
      put(sx + mu + nx * wr * 0.55, sy + mv + ny * wr * 0.55, sz, ang, Math.hypot(b.u - a.u, b.v - a.v) + wr * 1.8, wr * 1.5, 1.5, CAR_COL, 0);
      for (const w of cp.wheels) for (const dz of [-0.8, 0.8]) put(sx + w.u, sy + w.v, sz + dz, ang, wr * 2, wr * 2, 0.28, WHEEL_COL, 0);
    }
    mesh.count = Math.max(1, n); mesh.instanceMatrix.needsUpdate = true; if (aDirty) { aT.needsUpdate = true; aDirty = false; } if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return n;
  }

  // R453: svingbroen dreier som én ting rundt søylen (den står i stripa til bjelkene), litt løftet til den er på plass
  function turn(s, depth = 4) {
    if (!s || !site) { if (mesh.rotation.y || mesh.position.y) { mesh.rotation.y = 0; mesh.position.set(0, 0, 0); } return; }
    const px = site.x || 0, pz = walkStrip(site.z || 0, depth).z, c = Math.cos(s.ang), n = Math.sin(s.ang); mesh.rotation.y = s.ang; mesh.position.set(px - px * c - pz * n, s.lift, pz + px * n - pz * c);
  }
  const bang = createBang3d({ THREE, scene });
  let c3 = null, cur = null, site = null, runs = 0, hidden = null, logged = false, peak = 0;
  const perf = { n: 0, sum: 0, max: 0, slow: 0, hits: 0, last: 0 };   // R331: tid per bilde for filmens egen logikk (broen + kameraet), og bilder med en del i kroppen til tiny
  const touch = { two: null };
  function begin({ site: s, dir = 1, env = {}, hideGroup = null, round = false } = {}) {
    if (round && c3 && c3.active) { c3.run(); hideAgain(hideGroup); return true; }   // R338: bare en sekkrunde fortsetter (og en overtakelse gjelder fortsatt); ny PRØV = nytt filmkamera. Ny sekkrunde: kameraet blir i 3D (R328: og et bygg som nå står i verdenen skjules, ellers står det to broer oppå hverandre)
    end('ny prøve', true);
    bip.reset(); bip.clearStats(); landLogged = false; site = s; c3 = (CALMFILM.on ? createCalmCine : createCine3d)({ seed: 11 + 37 * ++runs, dir, env: { ...env, obs: env.obs || (() => obs) } }); cur = null; hoK = 0; logged = false; peak = 0; perf.n = perf.sum = perf.max = perf.slow = perf.hits = 0;
    hidden = hideGroup && hideGroup.visible ? hideGroup : null; if (hidden) hidden.visible = false;   // et bygg som alt står i verdenen skjules (3D-broen følger prøven)
    mesh.visible = true; root?.classList.add('c3');
    logEv('bygg', `R327 3D-filmkamera ${s?.id || ''}: inn (${CINE3D.inDur.toFixed(2)} s), første bilde ${shotName(c3.first)}`); return true;
  }
  function hideAgain(g) { if (!g || !g.visible) return; if (hidden && hidden !== g) hidden.visible = true; hidden = g; g.visible = false; }   // R328: et bygg som kommer i verdenen under filmen (vunnet runde) skjules også
  function logRun() { if (!c3 || logged) return; logged = true; logEv('bygg', cine3dLog(site?.id, c3.list, { taken: c3.taken, slows: c3.slows, runs: c3.runs, sight: c3.sight }) + (peak ? `, ${peak} biter i 3D-broen` : '')); if (perf.n) logEv('bygg', `R331 jevn 3D-film ${site?.id || ''}: ${C3SMOOTH.on ? 'på' : 'av'}, ${c3.cuts} klipp (${c3.sightCuts} av dem for fri sikt, ${c3.catches} myke innhentinger), filmens logikk ${(perf.sum / perf.n).toFixed(1)} ms i snitt, maks ${perf.max.toFixed(1)} ms, ${perf.slow} bilder over 4 ms, ${perf.hits} bilder med en del i kroppen til tiny`); logEv('bygg', glideLine(site?.id, { shots: c3.list.length, cuts: c3.cuts, glides: c3.glides, runs: c3.runs, maxStep: c3.maxStep, snaps: c3.gSnaps })); }
  // ett bilde: broen fra posen, kameraet fra tiny. fig = [x, y, z] (føttene til 3D-tiny)
  let tS = 0, hoK = 0;
  function frame(dt, { pose = null, cars = null, pass = null, depth = 4, fig = null, done = false, broke = false, fell = false, won = false, stress = 0, hide = null, ip = null, strain = null, ground = null, hoist = null, swing = null, xf = null, wiz = false, wizAt = null } = {}) {
    if (!c3) return null;
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    if (c3.phase !== 'off') hideAgain(hide);
    plain = !!strain; tS += dt > 0 ? dt : 0; glowOf.clear(); if (strain && strain.spots && STRAIN.glow) for (const q of strain.spots) glowOf.set(q.id, glowK(q.k));   // R348
    gnd = ground; if (c3.phase !== 'off' && pose) { const k = drawBridge(site, pose, pass, depth, cars, ip); if (k > peak) peak = k; if (nLand && !landLogged) { landLogged = true; logEv('bygg', floorLine(site?.id, 'deler', nLand)); } }
    turn(swing, depth);
    if (c3.phase !== 'off' && strain) drawStrain3d(strain, site?.x || 0, site?.y || 0, site?.z || 0, depth, pass, tS); else if (sMesh.visible) { sMesh.visible = false; sMesh.count = 1; }
    if (c3.phase !== 'off' && strain && !done) bang.show(strain.bangs || [], site?.x || 0, site?.y || 0, (site?.z || 0) + depth / 2 + 0.1); else bang.hide();   // R406
    cur = c3.step(dt, { fig, done, broke, fell, won, stress, xf, wiz, wizAt });   // R353
    hoK = Math.max(0, Math.min(1, hoK + (dt > 0 ? dt : 0) * (hoist?.on && !c3.taken ? 1 / HOISTCAM.in : -1 / HOISTCAM.out))); if (hoK > 0 && cur && cur.pos && site && hoist && c3.phase !== 'off') cur = mixCam(cur, hoistCam(site, [site.anchors[0].u, site.anchors[site.anchors.length - 1].u], hoist.aspect), hoK);   // R443: vindebroen vises mens den heises
    if (t0) { const ms = performance.now() - t0; perf.n++; perf.sum += ms; perf.last = ms; if (ms > perf.max) perf.max = ms; if (ms > 4) perf.slow++; }
    if (c3.phase === 'out') root?.classList.remove('c3');
    if (c3.phase === 'off') end('ferdig');
    return cur;
  }
  function finish(why = 'ferdig') { if (!c3 || !c3.finish(why === 'stopp')) return false; if (!c3.leaving) root?.classList.remove('c3'); logRun();   /* R353: på baksiden: byggeskjermen kommer først når kameraet er over på forsiden */ logEv('bygg', `R327 3D-filmkamera ${site?.id || ''}: tilbake til byggeskjermen (${why}, ${CINE3D.outDur.toFixed(2)} s)`); if (c3.phase === 'off') end(why, true); return true; }
  function end(why, quiet = false) {
    if (!c3) return; logRun(); c3.stop(); c3 = null; bang.hide(); turn(null); cur = null; glowOf.clear(); mesh.visible = false; mesh.count = 1; sMesh.visible = false; sMesh.count = 1; ns = 0; root?.classList.remove('c3');
    if (hidden) { hidden.visible = true; hidden = null; } pts.clear(); touch.two = null;
    if (!quiet) logEv('bygg', `R327 3D-filmkamera ${site?.id || ''}: av (${why})`);
  }
  function take(kind, fig) { if (!c3 || !c3.take(kind, fig)) return false; logEv('bygg', `R327 3D-filmkamera ${site?.id || ''}: spilleren tok over (${kind}), filmkameraet stopper resten av prøven`); try { onTake?.(kind); } catch { /* logg og hjelpetekst er ikke viktigere enn bildet */ } return true; }
  const mayTake = () => { try { return canTake() !== false; } catch { return true; } };
  // berøring under prøven (build.js sender hit før sine egne regler). down: sann = brukt her (to fingre = klyp); ett trykk går også videre
  // til build.js (SAKTE/FORT-kantene), og blir det et drag (ikke i en holdekant), tar spilleren over kameraet.
  const pts = new Map();
  function down(id, x, y, { hold = false, fig = null } = {}) {
    if (!c3 || !c3.active || (!c3.taken && !mayTake())) return false;   // R338: valget av = berøringen går til byggeskjermen som før
    pts.set(id, { x, y, hold, moved: false });
    if (pts.size >= 2) { touch.two = { d: 0 }; return true; }
    return false;
  }
  function move(id, x, y, fig = null) {
    const q = pts.get(id); if (!c3 || c3.phase === 'off' || !q) return false;
    const dx = x - q.x, dy = y - q.y;
    if (pts.size >= 2 && touch.two) {   // klyp: avstand
      q.x = x; q.y = y; const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      if (!c3.taken) take('klyp', fig); if (touch.two.d > 0) c3.zoom(d / touch.two.d); touch.two.d = d; return true;
    }
    if (q.hold) return false;
    if (!q.moved && Math.hypot(dx, dy) < CINE3D.takeMove) return !!c3.taken;
    if (!q.moved) { q.moved = true; if (!c3.taken) take('dra', fig); }
    c3.orbit(dx, dy); q.x = x; q.y = y; return true;
  }
  function up(id) { pts.delete(id); if (pts.size < 2) touch.two = null; }
  return {
    begin, frame, finish, end, take, down, move, up, drawBridge, drawStrain3d, mesh, sMesh, get atlas() { return atlas; }, get strainCount() { return ns; }, get landed() { return nLand; }, get bangCount() { return bang.n; }, get glowCount() { return ng; }, get ipStats() { return bip.stats; },
    cam: () => (c3 && cur ? cur : null),
    get on() { return !!c3; }, get active() { return !!c3 && c3.active; }, get taken() { return c3 ? c3.taken : null; },
    get tempo() { return c3 ? c3.tempo : 1; }, get calm() { return !!c3?.calm; }, get perf() { return { ...perf, cuts: c3 ? c3.cuts : 0, sightCuts: c3 ? c3.sightCuts : 0, catches: c3 ? c3.catches : 0, glides: c3 ? c3.glides : 0, maxStep: c3 ? c3.maxStep : 0 }; },
    hits: (p) => { if (!c3 || !p) return 0; const n = bodyHits(p, obs); if (n) perf.hits++; return n; },   /* R331: main.js spør hvert bilde om en del står inne i kroppen til 3D-tiny (det som vises) */ get list() { return c3 ? c3.list : []; }, get phase() { return c3 ? c3.phase : 'off'; }, get shot() { return c3 ? c3.shot : ''; }, get count() { return n; }, get obs() { return obs; }, get cars() { return nCars; }, get sight() { return c3 ? c3.sight : null; },
  };
}

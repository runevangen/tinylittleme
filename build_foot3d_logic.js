// R437 (fra Rune): mykere og ekte gange for 3D-tiny over broen. Målt i v2.513: beina ble tegnet med lange løpeskritt, men takten fulgte 2D-figurens korte
// skritt (0,45), så foten gled like langt som kroppen gikk; kroppen gikk litt på skrå mot kameraet, så føttene gled sidelengs; og hele beinet ble løftet i
// hofta når planken var høyere enn rota. Nå: takten følger distansen han går, hver fot settes på planken der den faktisk står (kneet bøyer seg), og
// hoftene fjærer når broen rister. Tung sekk: kortere skritt, mer framoverbøyd, hendene i reimene. Ren logikk (ingen DOM, ingen three.js): test_foot3d.mjs.
export const FOOT3D = {
  spT: 0.22,                        // s: farten beina ser, glattet (fysikkens fart hopper litt fra bilde til bilde)
  len0: 0.3, lenK: 0.19, lenMax: 1.15,   // skrittlengden, samme formel som i poseHero (main.js)
  hipT: 0.13, hipDn: 0.17, hipUp: 0.05, outT: 0.035, outMax: 0.1,  // hoftene: etterslep i høyden (s), hvor mye de kan synke eller heve seg (rig-enheter), og en siste mykning når et bein ikke rekker lenger
  swingT: 0.045, pitchT: 0.035,     // foten i lufta følger underlaget mykt; vinkelen også
  heel: -0.055, toe: 0.127,         // støvelen (som SOLE_PTS i build_r352_logic.js)
  maxA: 0.6,                        // brattere enn dette vris ikke foten
  inT: 0.1,
  glue: 0.45, glueIn: 0.08, glueOut: 0.15, glueV: 2.5,   // (glueV: på vei opp en kant fortere enn dette slipper han)
                                    // er dekket så nær under ham, går han på det (fysikken spretter litt); s inn og ut
  stepLoad: 0.3, leanLoad: 0.24, hipLoad: 0.03,   // full sekk: så mye kortere skritt, mer lent fram og lavere hofter
};
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), damp = (a, b, T, dt) => a + (b - a) * (1 - Math.exp(-dt / T));
export const stepTo = (a, b, d) => (b > a ? Math.min(b, a + d) : Math.max(b, a - d));
// hvor tung sekken er, 0..1 (sekkstørrelse 1 = vanlig, 6 = størst)
export const loadOf = (size = 1) => cl(((+size || 1) - 1.2) / 4);
export const stepLenOf = (sp, k = 1) => cl(FOOT3D.len0 + FOOT3D.lenK * sp, FOOT3D.len0, FOOT3D.lenMax) * k;

// takten: fasen vokser med distansen figuren faktisk flyttes (tegnet x), så en fot i bakken står stille
export function createStride() {
  const s = { ph: 0, sp: 0, x: null, len: FOOT3D.len0 };
  function step(dt, x, { ground = true, v0 = 0, k = 1 } = {}) {
    if (s.x === null) { s.x = x; s.sp = Math.abs(v0) || 0; }
    const dx = Math.abs(x - s.x); s.x = x; if (dx > 1.2 || !(dt > 0)) return s;   // flyttet (ny runde)
    s.sp = damp(s.sp, dx / dt, FOOT3D.spT, dt); s.len = stepLenOf(s.sp, k);
    if (ground) s.ph = (s.ph + Math.PI * dx / s.len) % (Math.PI * 2);
    return s;
  }
  return { step, st: s, reset: () => { s.x = null; } };
}

// underlaget under en støvel: hælen og tåa hver for seg. top(x) = høyden i verden eller null. Gir { y, a }: ankelens underlag og helningen framover
export function underFoot(out, top, x, dir, k, fallback) {
  const F = FOOT3D, h = top(x + dir * F.heel * k), t = top(x + dir * F.toe * k), m = top(x); let H = h, Q = t;
  if (H === null) H = m ?? t; if (Q === null) Q = m ?? h; if (H === null) { out.y = fallback; out.a = 0; return out; }
  out.a = cl(Math.atan2(Q - H, (F.toe - F.heel) * k), -F.maxA, F.maxA); const sl = Math.tan(out.a); out.y = Math.max(H - sl * F.heel * k, Q - sl * F.toe * k);
  if (m !== null && m > out.y) out.y = m; return out;
}

// begge føttene og hoftene for ett bilde. inp: { dt, on, rootY, x, dir, k (skala), hip (rig), paths: [{ z, y, pitch } ×2] (rig), top, reach (Lc), ankle, load }
// Gir { w, hip, legs: [{ z, y (ankel, rig), pitch } ×2] }
export function createFootPlant() {
  const out = { w: 0, hip: 0, legs: [{ z: 0, y: 0, pitch: 0 }, { z: 0, y: 0, pitch: 0 }] }, m = [{ y: null, a: 0, p: 0 }, { y: null, a: 0, p: 0 }], g = { y: 0, a: 0 }; let hy = null, ho = null;
  function step({ dt, on, rootY, x, dir, k, hip, paths, top, reach, ankle, load = 0 }) {
    const F = FOOT3D; dt = cl(dt, 0, 0.1); out.w = cl(out.w + (on ? dt : -dt) / F.inT); if (!(out.w > 0)) { hy = ho = null; m[0].y = m[1].y = null; return out; }
    let lim = Infinity, lim2 = Infinity;
    for (let i = 0; i < 2; i++) {
      const f = paths[i], q = m[i], L = out.legs[i]; underFoot(g, top, x + dir * f.z * k, dir, k, rootY);
      if (q.y === null || Math.abs(q.y - g.y) > 0.6) { q.y = g.y; q.a = g.a; q.p = f.pitch; }
      q.y = f.y < 0.002 ? g.y : Math.max(damp(q.y, g.y, F.swingT, dt), g.y); q.a = damp(q.a, g.a, F.swingT, dt); q.p = damp(q.p, f.pitch, F.pitchT, dt);   // i bakken: nøyaktig på planken
      const tilt = q.p + (g.a - q.a), dip = Math.max(0, F.toe * Math.sin(tilt), F.heel * Math.sin(tilt));   // en vridd støvel skal ikke stikke tåa eller hælen ned i planken
      L.z = f.z; L.y = (q.y - rootY) / k + ankle + Math.max(f.y, dip); L.pitch = q.p - q.a;
      const r = L.y + Math.sqrt(Math.max(1e-4, reach * reach - f.z * f.z)); if (r < lim) { lim2 = lim; lim = r; } else if (r < lim2) lim2 = r;
    }
    const sh = Math.max(0, 0.05 - (lim2 - lim)) / 0.05, far = lim - sh * sh * 0.0125, want = rootY + (hip - F.hipLoad * load) * k;
    if (hy === null || Math.abs(hy - want) > 0.8) hy = want; hy = cl(damp(hy, want, F.hipT, dt), want - F.hipDn * k, want + F.hipUp * k);
    const o = rootY + Math.max(Math.min((hy - rootY) / k, far), hip - 0.2) * k; if (ho === null || Math.abs(ho - o) > 0.8) ho = o;
    ho = cl(damp(ho, o, F.outT, dt), o - F.outMax * k, o + F.outMax * k); out.hip = (ho - rootY) / k; return out;
  }
  return { step, out, reset: () => { out.w = 0; hy = ho = null; m[0].y = m[1].y = null; } };
}

// sekken: vokser opp og bakover. Forsiden blir liggende mot ryggen og bunnen synker bare litt, så den ikke går gjennom kroppen eller beina
export const PACK3D = { x: 0.6, y: 0.75, front: 0.034, bottom: 0.175, drop: 0.3 };
export const packPose = (s = 1) => { const d = Math.max(0, s - 1); return { x: 1 + d * PACK3D.x, y: 1 + d * PACK3D.y, z: s, dy: PACK3D.bottom * d * PACK3D.y * (1 - PACK3D.drop), dz: -PACK3D.front * d }; };

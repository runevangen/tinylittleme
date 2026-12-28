// node test_r210.mjs: R210, Stue går tungt. Figurens smådeler kaster ikke skygge (heroShadowLod), og Stue holder budsjettet (hovedpass + skyggepass) i docs/ytelse_r210.json.
// Statiske mål (tegnekall, trekanter); ekte fps testes på iPhone.
import * as THREE from './lib/three.module.min.js';
import fs from 'node:fs';
import { heroShadowLod, heroShadowNorm, HERO_SHADOW } from './perf2_logic.js';
import { ROOM_CAPS, SHADOW_CAPS, mergeStatic } from './perf_budget.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEIL', m); } };

ok(heroShadowNorm('lett') === 'lett' && heroShadowNorm('full') === 'full' && heroShadowNorm('x') === HERO_SHADOW.def && HERO_SHADOW.def === 'lett', 'heroShadowNorm: standard er lett');
{
  const root = new THREE.Group(), mat = new THREE.MeshStandardMaterial();
  const mk = (s, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat); m.castShadow = cast; root.add(m); return m; };
  const big = mk(0.3), small = mk(0.03), mid = mk(0.1), noCast = mk(0.5, false); small.position.x = 1;
  const r = heroShadowLod(root, 'lett');
  ok(big.castShadow && !small.castShadow && !noCast.castShadow, 'lett: små deler kaster ikke, store gjør, ikke-kastere forblir av');
  ok(r.cut >= 1 && r.cut + r.kept === 3 && r.tris === 12, `lett: telling (${JSON.stringify(r)})`);
  heroShadowLod(root, 'full'); ok(big.castShadow && small.castShadow && mid.castShadow && !noCast.castShadow, 'full: gjenoppretter originalt valg (men aldri slår på noe som ikke kastet)');
  heroShadowLod(root, 'lett'); ok(!small.castShadow, 'lett igjen etter full');
  ok(Object.keys(small.userData).length === 0, 'userData røres ikke (ellers stopper sammenslåingen av meshes)');
  // skalerer med verdensmatrisen
  root.scale.setScalar(10); heroShadowLod(root, 'lett'); ok(small.castShadow && mid.castShadow, 'diameter regnes i verdens-størrelse');
}
{ // hero.js: formen er bevart (figuren har ca. 55–60 kastere, smådeler under 0,12 skal finnes)
  const m = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8');
  ok(/sl\('heroshadow', 'admin'/.test(m) && /store\.get\('tlm\.heroshadow', HERO_SHADOW\.def\)/.test(m), 'SETTINGS: heroshadow (admin), standard lett');
  ok(/logEv\('grafikk', `figurskygge:/.test(m), "logEv('grafikk', 'figurskygge: …') ved oppstart");
  ok(/heroShadowLod\(hero\.root, heroShadow\)/.test(m) && m.indexOf('heroShadowLod(hero.root') < m.indexOf('mergeRigid(THREE, hero.root'), 'figurskygge settes før sammenslåingen');
}
{ // budsjett: Stue før og etter
  const j = JSON.parse(fs.readFileSync(new URL('./docs/ytelse_r210.json', import.meta.url), 'utf8')), a = j.stue_etter, b = j.stue_for, cap = ROOM_CAPS.stue, sc = SHADOW_CAPS.stue;
  const n = JSON.parse(fs.readFileSync(new URL('./docs/ytelse_r426.json', import.meta.url), 'utf8')).stue;   // R426: taket følger dagens måling (senket fra 193 til 179 kall)
  ok(n.calls <= cap.calls && n.tris <= cap.tris && n.texMB <= cap.texMB && n.calls <= a.calls, `Stue hovedpass innenfor taket (${n.calls}/${cap.calls} kall, ${a.tris}/${cap.tris} trekanter)`);
  ok(a.shadowOn.calls <= sc.calls && a.shadowOn.tris <= sc.tris, `Stue skyggepass innenfor taket (${a.shadowOn.calls}/${sc.calls} kall, ${a.shadowOn.tris}/${sc.tris} trekanter)`);
  ok(a.calls + a.shadowOn.calls <= sc.total, `Stue samlet (hovedpass + skyggepass) ${a.calls + a.shadowOn.calls} ≤ ${sc.total} kall`);
  ok(a.calls + a.shadowOn.calls < b.calls + b.shadowOn.calls, `samlet færre kall enn før (${b.calls + b.shadowOn.calls} til ${a.calls + a.shadowOn.calls})`);
  ok(a.shadowOn.tris <= b.shadowOn.tris * 0.65, `skyggepasset har minst 35 % færre trekanter (${b.shadowOn.tris} til ${a.shadowOn.tris})`);
  ok(a.tris === b.tris, 'trekantene i hovedpasset er uendret (samme utseende)');
  console.log(`Stue: hovedpass ${b.calls} til ${a.calls} kall (${b.tris} trekanter), skyggepass ${b.shadowOn.calls} til ${a.shadowOn.calls} kall, ${b.shadowOn.tris} til ${a.shadowOn.tris} trekanter`);
}
if (bad) { console.log(bad + ' feil'); process.exit(1); } console.log('R210 OK');

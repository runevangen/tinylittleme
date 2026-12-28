// node test_r211.mjs: R211, andre fps-runde for figuren. LOD etter skjermstørrelse (heroLodPick, look.heroLow i hero.js),
// små grupper uten skygge slås inn i kasterne (mergeStatic foldTris), og figurens tegnekall/trekanter holder grensen i perf_budget.js (HERO_CAPS).
// Statiske mål (tegnekall, trekanter); ekte fps testes på iPhone.
import { register } from 'node:module';
import fs from 'node:fs';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: ${JSON.stringify(new URL('./lib/three.module.min.js', import.meta.url).href)}, shortCircuit: true } : n(s, c); }`));
const THREE = await import('./lib/three.module.min.js');
const { buildHero } = await import('./hero.js');
const { HERO_LOD, heroLodNorm, heroLodPick, heroShadowLod } = await import('./perf2_logic.js');
const { mergeStatic, mergeRigid, refsIn, HERO_CAPS, ROOM_CAPS, SHADOW_CAPS } = await import('./perf_budget.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEIL', m); } };

// ---- valg: standard auto, ukjent verdi faller tilbake ----
ok(HERO_LOD.def === 'auto' && heroLodNorm('x') === 'auto' && heroLodNorm('lav') === 'lav' && heroLodNorm('hoy') === 'hoy', 'heroLodNorm: standard er auto');
ok(heroLodPick('auto', { w: 390, h: 844 }) === true, 'auto: iPhone stående (390x844) = lav');
ok(heroLodPick('auto', { w: 844, h: 390 }) === true, 'auto: iPhone liggende = lav');
ok(heroLodPick('auto', { w: 1440, h: 900 }) === false, 'auto: PC = høy');
ok(heroLodPick('auto', { w: 1440, h: 900, lowProfile: true }) === true && heroLodPick('auto', { w: 1440, h: 900, gfxLow: true }) === true, 'auto: Lav profil på / Enkel grafikk = lav');
ok(heroLodPick('hoy', { w: 390, h: 844 }) === false && heroLodPick('lav', { w: 1440, h: 900 }) === true, 'hoy og lav overstyrer');

// ---- figuren: lavt trinn gir færre trekanter, samme deler, samme størrelse, ledd og materialer finnes ----
const count = (root) => { let t = 0, m = 0; root.traverse((o) => { if (o.isMesh) { m++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { t, m }; };
const hi = buildHero({ heroQ: 0.6 }), lo = buildHero({ heroQ: 0.6, heroLow: true }), ch = count(hi.root), cl = count(lo.root);
console.log(`figuren: ${ch.t} trekanter (høy), ${cl.t} (lav LOD, ${Math.round(100 * (1 - cl.t / ch.t))} % færre), ${ch.m} deler`);
ok(cl.t <= ch.t * 0.75, `lav LOD: minst 25 % færre trekanter (${cl.t} mot ${ch.t})`);
ok(cl.t <= HERO_CAPS.trisLow, `lav LOD: tak ${HERO_CAPS.trisLow} trekanter (${cl.t})`);
ok(ch.t <= HERO_CAPS.trisHigh, `høy LOD: tak ${HERO_CAPS.trisHigh} trekanter (${ch.t})`);
ok(ch.m === cl.m, 'samme antall deler');
{ const a = new THREE.Box3().setFromObject(hi.root).getSize(new THREE.Vector3()), b = new THREE.Box3().setFromObject(lo.root).getSize(new THREE.Vector3()); ok(a.distanceTo(b) < 0.02 * a.length(), 'samme størrelse'); }
ok(!!lo.M.scarf && !!lo.M.pack && lo.face && lo.armL && lo.legR, 'ledd og materialer koden bruker finnes');

// ---- sammenslåing: små grupper uten skygge slås inn i kasterne (færre tegnekall) ----
{
  const mk = (low, fold) => {
    const h = buildHero({ heroQ: 0.6, heroLow: low }); h.root.updateMatrixWorld(true);
    heroShadowLod(h.root, 'lett');
    const m = mergeRigid(THREE, h.root, refsIn(h), { vcolor: true, foldTris: fold, protect: new Set([h.M.scarf, h.M.pack]) });
    let calls = 0, tris = 0, shCalls = 0, shTris = 0; h.root.traverse((o) => { if (!o.isMesh || !o.visible) return; const t = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; calls++; tris += t; if (o.castShadow) { shCalls++; shTris += t; } });
    return { calls, tris, shCalls, shTris, m };
  };
  const before = mk(false, 0), after = mk(true, HERO_LOD.foldTris), afterHiFold = mk(false, HERO_LOD.foldTris);
  console.log(`figur etter sammenslåing: før (R210) ${before.calls} kall, ${before.tris} trekanter, skyggepass ${before.shCalls} kall/${before.shTris}; etter R211 ${after.calls} kall, ${after.tris} trekanter, skyggepass ${after.shCalls} kall/${after.shTris}`);
  ok(afterHiFold.calls < before.calls, `foldTris gir færre tegnekall (${before.calls} til ${afterHiFold.calls})`);
  ok(after.calls < before.calls, `lav LOD + fold: færre kall enn R210 (${before.calls} til ${after.calls})`);
  ok(after.tris <= before.tris * 0.75, `lav LOD + fold: minst 25 % færre trekanter i hovedpasset (${before.tris} til ${after.tris})`);
  ok(after.shTris <= before.shTris, `skyggepasset får ikke flere trekanter enn R210 (${before.shTris} til ${after.shTris})`);
  // R427: spillet bruker nå mergeHero (ett skjelett); kall- og skyggetaket for den sjekkes i test_skapninger.mjs. Her: R211-sammenslåingen er fortsatt innenfor sitt eget tak (75 kall, 30 i skyggen)
  ok(after.calls <= 75 && after.tris <= HERO_CAPS.trisLow, `figurens kall (${after.calls}/75) og trekanter (${after.tris}/${HERO_CAPS.trisLow}) innenfor HERO_CAPS`);
  ok(after.shCalls <= 30, `figurens skyggekall ${after.shCalls} ≤ 30`);
  ok(mk(true, HERO_LOD.foldTris).calls === after.calls, 'deterministisk');
}
// fold-regelen på en liten scene: bare ikke-kastere under grensen slås inn, kastere beholder skyggen
{
  const root = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
  const add = (s, cast, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat); m.castShadow = cast; m.position.x = x; root.add(m); return m; };
  add(0.3, true, 0); add(0.3, true, 1); add(0.02, false, 2); add(0.02, false, 3);
  const r0 = mergeStatic(THREE, root.clone(true), {}); ok(r0.after === 2, `uten fold: to grupper (${r0.after})`);
  const r1 = mergeStatic(THREE, root, { foldTris: 100 }); ok(r1.after === 1, `med fold: én gruppe (${r1.after})`);
  ok(root.children.length === 1 && root.children[0].castShadow, 'sammenslått gruppe kaster skygge');
}
// grensen er innenfor rombudsjettet fra R210 (Stue)
ok(SHADOW_CAPS.stue.total >= 0 && ROOM_CAPS.stue.calls > 0, 'Stue-taket finnes');

// ---- målt i spillet (docs/ytelse_r211.json): Stue, bad2, barnerom2 før og etter ----
{
  const j = JSON.parse(fs.readFileSync(new URL('./docs/ytelse_r211.json', import.meta.url), 'utf8'));
  for (const id of ['stue', 'bad2', 'barnerom2']) {
    const a = j[id + '_etter'], b = j[id + '_for'], cap = ROOM_CAPS[id];
    ok(!!a && !!b, `${id}: målt før og etter`); if (!a || !b) continue;
    // barnerom2 lå allerede over ROOM_CAPS før R211 (175 kall mot tak 155, målt med --nowarm); R211 gjør det bare billigere, taket røres ikke her
    ok(b.calls > cap.calls || a.calls <= cap.calls, `${id}: etter innenfor taket eller allerede over før (${a.calls}/${cap.calls} kall)`);
    ok(a.tris <= b.tris - 2400, `${id}: minst 2400 færre trekanter i hovedpasset (${b.tris} til ${a.tris})`);
    ok(a.calls <= b.calls - 10, `${id}: minst 10 færre tegnekall (${b.calls} til ${a.calls})`);
    ok(a.shadowOn.tris <= b.shadowOn.tris && a.shadowOn.calls <= b.shadowOn.calls, `${id}: skyggepasset ikke dyrere (${b.shadowOn.calls}/${b.shadowOn.tris} til ${a.shadowOn.calls}/${a.shadowOn.tris})`);
    console.log(`${id}: hovedpass ${b.calls} til ${a.calls} kall, ${b.tris} til ${a.tris} trekanter; skyggepass ${b.shadowOn.calls} til ${a.shadowOn.calls} kall, ${b.shadowOn.tris} til ${a.shadowOn.tris} trekanter`);
  }
}
// ---- kode: valg, logging, LAYOUT ----
{
  const m = fs.readFileSync(new URL('./main.js', import.meta.url), 'utf8'), su = fs.readFileSync(new URL('./settings_util.js', import.meta.url), 'utf8');
  ok(/sl\('herolod', 'grafikk'/.test(m) && /store\.get\('tlm\.herolod', HERO_LOD\.def\)/.test(m), 'SETTINGS: herolod (grafikk), standard auto');
  ok(/'herolod'/.test(su), 'LAYOUT: herolod');
  ok(/logEv\('grafikk', `figurlod:/.test(m) && /logEv\('grafikk', `figurlod valgt:/.test(m), "logEv('grafikk', 'figurlod …') ved oppstart og endring");
  ok(m.indexOf('look.heroLow = heroLow') < m.indexOf('buildHero(look)'), 'LOD settes før figuren bygges');
}
if (bad) { console.log(bad + ' feil'); process.exit(1); } console.log('R211 OK');

// R359: kameraet glir bak tiny når han går langt til siden; retningen hans i rommet er uendret (ingen ring), og du bestemmer når du drar selv
import assert from 'node:assert/strict';
import { GLIDE, createCamGlide } from './camglide_logic.js';
const R = Math.PI / 180, dt = 1 / 60, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const heading = (cam, G, ix, iz) => { const [x, z] = G.stick(ix, iz); return cam - Math.atan2(x, z); };   // retningen i rommet (som kamera-yaw)
const run = (G, cam, deg, s, o = {}) => { const ix = Math.sin(deg * R), iz = Math.cos(deg * R), h0 = heading(cam, G, ix, iz); let vmax = 0, dev = 0, last = 0, jerk = 0; for (let i = 0; i < s * 60; i++) { const d = G.step(dt, { enabled: true, walking: true, ground: true, moving: true, ix, iz, sinceUser: 99, ...o }); cam += d; vmax = Math.max(vmax, Math.abs(d) / dt); jerk = Math.max(jerk, (Math.abs(d) - last) / dt); last = Math.abs(d); dev = Math.max(dev, Math.abs(wrap(heading(cam, G, ix, iz) - h0))); } return { cam, vmax, dev, jerk, h0, ix, iz }; };
for (const s of [90, -90, 70, 130]) { const G = createCamGlide(), r = run(G, 0.3, s, 4); assert.ok(Math.abs(wrap(r.cam - r.h0)) <= GLIDE.done + 0.01, `${s}°: kameraet havner bak tiny`); assert.ok(r.dev < 1e-6, `${s}°: tiny går rett fram hele veien`); assert.ok(r.vmax <= GLIDE.vMax + 1e-6 && r.jerk < 0.1, 'mykt'); assert.ok(!G.gliding); }
for (const s of [0, 40, -55, 180, 160]) { const G = createCamGlide(); assert.equal(run(G, 0, s, 3).cam, 0, `${s}°: kameraet står`); }
{ const G = createCamGlide(); assert.equal(run(G, 0, 90, 3, { sinceUser: 0.2 }).cam, 0, 'du drar selv: kameraet følger ikke'); assert.equal(run(G, 0, 90, 3, { moving: false }).cam, 0, 'står fast mot en vegg'); assert.equal(run(G, 0, 90, 3, { enabled: false }).cam, 0, 'av'); }
{ const G = createCamGlide(); let r = run(G, 0, 90, 1); const off = G.off; assert.ok(off); run(G, r.cam, 90, 0.5, { sinceUser: 0 }); assert.equal(G.off, off, 'drar du midt i, holder tiny kursen');
  G.step(dt, { enabled: true, ground: true, ix: 0, iz: 0, sinceUser: 9 }); assert.equal(G.off, 0, 'slipper du stikka, regnes den fra kameraet igjen'); }
{ const G = createCamGlide(); const r = run(G, 0, 90, 4); const q = run(G, r.cam, 0, 1.5); assert.equal(G.off, 0, 'stikka rett fram etterpå: rett fram for kameraet'); assert.equal(q.cam, r.cam); }
console.log('OK test_camglide');

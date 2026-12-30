// node test_nearrod.mjs: R438, et trykk som bommer litt på en stav velger staven i stedet for å lage en ny knute
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { nearRod, pickAt, NEAR_ROD, BUX } from './buildux_logic.js';
const G = { nodes: [{ id: 'a', u: 0, v: 0, fixed: true }, { id: 'b', u: 2, v: 0 }], rods: [{ id: 'st1', a: 'a', b: 'b', mat: 'wood' }] }, S = 50;   // 50 px per enhet
const at = (px) => px / S, free = { u: 1, v: 1 };
assert.equal(pickAt(G, 1, at(24), S, { nodePx: 12, rodPx: BUX.rodPx }).kind, 'empty', 'utenfor den smale treffsonen');
assert.equal(nearRod(G, 1, at(24), S, { free })?.id, 'st1', '24 px fra staven, 26 px fra punktet: staven');
assert.equal(nearRod(G, 1, at(27), S, { free }), null, 'nærmere punktet enn staven: ny knute som før');
assert.equal(nearRod(G, 1, at(NEAR_ROD.px + 2), S, { free: { u: 1, v: 9 } }), null, 'langt fra staven: ny knute som før');
assert.equal(nearRod(G, 1, at(30), S)?.id, 'st1', 'ikke noe ledig punkt: staven');
assert.equal(nearRod(G, 1, at(24), S, { node: G.nodes[0] })?.id, 'st1', 'midt på staven, festet er punktet: staven');
assert.equal(nearRod(G, 1, at(27), S, { free, del: true })?.id, 'st1', 'rett etter en sletting vinner staven');
assert.equal(nearRod(G, at(-18), at(3), S, { node: { id: 'a', u: 0, v: 0 } }), null, 'utenfor enden av staven: knuten');
assert.equal(nearRod({ nodes: [], rods: [] }, 0, 0, S, { free }), null);
assert.equal(nearRod(G, at(-18), at(3), S, { node: G.nodes[0] })?.id, 'st1', 'et feste kan ikke slettes: staven');
const v = fs.readFileSync('buildux_view.js', 'utf8'), t = v.slice(v.indexOf('function tap(x, y'), v.indexOf('gAddNode(B(), near.u'));
assert.ok((t.match(/nearRod\(/g) || []).length === 1, 'tap() spør nearRod før en ny knute lages');
console.log('trykk nær en stav (R438) grønn');

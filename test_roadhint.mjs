// R325: vei-merket over kløften: tynn linje bare der det ikke ligger gulv, lappen bare før første del
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROADHINT, ROADHINT_STYLE, roadHintSpans, floorSpans, showRoadTag, userRodCount } from './roadhint_logic.js';

// uten gulv: hele strekningen
assert.deepEqual(roadHintSpans(0, 6), [[0, 6]]);
assert.deepEqual(roadHintSpans(6, 0), [[0, 6]]);
// gulv i midten: to biter
assert.deepEqual(roadHintSpans(0, 6, [{ a: 2, b: 4 }]), [[0, 2], [4, 6]]);
// gulv lagt baklengs (b < a) og overlappende biter slås sammen
assert.deepEqual(roadHintSpans(0, 6, [{ a: 3, b: 1 }, { a: 2, b: 4 }]), [[0, 1], [4, 6]]);
// gulv fra kant til kant: ingen linje igjen
assert.deepEqual(roadHintSpans(0, 6, [{ a: 0, b: 3 }, { a: 3, b: 6 }]), []);
// gulv som stikker utenfor ankrene klippes
assert.deepEqual(roadHintSpans(0, 6, [{ a: -2, b: 1 }, { a: 5, b: 9 }]), [[1, 5]]);
// gulv helt utenfor strekningen endrer ingenting
assert.deepEqual(roadHintSpans(0, 6, [{ a: 7, b: 9 }]), [[0, 6]]);
// en vertikal gulvstav (null bredde) kutter ikke
assert.deepEqual(roadHintSpans(0, 6, [{ a: 3, b: 3 }]), [[0, 6]]);
// ingen linjebit på bare et hårstrå
assert.deepEqual(roadHintSpans(0, 6, [{ a: 0, b: 5.9999 }]), []);

// floorSpans: bare gulvstaver, posisjoner fra knutene
const pos = new Map([['a', { u: 0, v: 0 }], ['b', { u: 1.5, v: 0 }], ['c', { u: 1.5, v: -1 }], ['d', { u: 3, v: 0 }]]);
const rods = [{ id: 1, a: 'a', b: 'b', role: 'gulv' }, { id: 2, a: 'b', b: 'c', role: 'bjelke' }, { id: 3, a: 'b', b: 'd', role: 'gulv' }, { id: 4, a: 'x', b: 'd', role: 'gulv' }];
const fl = floorSpans(rods, (r) => r.role === 'gulv', (id) => pos.get(id));
assert.deepEqual(fl, [{ a: 0, b: 1.5 }, { a: 1.5, b: 3 }]);
assert.deepEqual(roadHintSpans(0, 6, fl), [[3, 6]]);

// lappen
assert.equal(showRoadTag({ fixedDeck: false, userRods: 0 }), true);
assert.equal(showRoadTag({ fixedDeck: false, userRods: 1 }), false);
assert.equal(showRoadTag({ fixedDeck: true, userRods: 0 }), false);
assert.equal(userRodCount([{ deck: true }, { deck: true }], (r) => !!r.deck), 0);
assert.equal(userRodCount([{ deck: true }, {}], (r) => !!r.deck), 1);

// stil: tynn og svak
assert.ok(ROADHINT.thin === true && ROADHINT_STYLE.width <= 2 && ROADHINT_STYLE.dash.length === 2);

// koblet inn: delt kode i grid_view.js, innstilling, modul i index.html
const gv = fs.readFileSync('grid_view.js', 'utf8'), main = fs.readFileSync('main.js', 'utf8'), idx = fs.readFileSync('index.html', 'utf8');
assert.ok(/roadHintSpans\(an2\[0\]\.u, an2\[1\]\.u, floorSpans\(Gd\.rods, onRoad/.test(gv), 'grid_view tegner linja med roadHintSpans');
assert.ok(/ROADHINT\.thin && !Gd\.deck/.test(gv), 'faste veibaner tegnes som før');
assert.ok(main.includes("fl('buildroadthin', 'admin'") && main.includes("'tlm.buildroadthin'"), 'innstilling i SETTINGS (admin)');
assert.ok(idx.includes("'roadhint_logic'"), 'modulen er i files i index.html');
console.log('test_roadhint ok');

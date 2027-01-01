// R428: skriver gapet «Heng fra stangen» (Byggeskolen sted 18) inn i den håndskrevne Badebroen. Kan kjøres flere ganger. De andre rommene: make_stue, make_leke, make_verksted og make_variants.
import fs from 'node:fs';
import { gapSite, gapDecor } from './req_sites.mjs';
const f = new URL('../scenes/badebro.scene.json', import.meta.url), s = JSON.parse(fs.readFileSync(f, 'utf8')), at = [280, 80], old = s.build.sites[0];
s.build.sites = [gapSite({ id: 'badebro_stang', idea: 'stang', label: 'Badekaret under dusjstangen', at, y: 40, route: old.ref.route })];
s.objects = [...s.objects.filter((o) => !/^gap_/.test(o.id)), ...gapDecor('stang', at, 40)];
s.objects.find((o) => o.id === 'karkant').help = 'Badekaret er en innsjø\nBygg broen: trykk BYGG ved kanten. Festet sitter høyt oppe på dusjstangen, så heng veien i KABEL derfra. TAU ryker av bilen. Eller ta den harde veien rundt.';
for (const g of s.goals) if (g.type === 'flag') g.flag = 'badebro_stang';
s.note = 'Byggebrett (R119, bad): badekaret er en innsjø på 40 cm mellom karkanten og dusjkanten (flisgulv). R428: et feste høyt over midten (dusjstangen); en rett vei ryker, men hengt i tau bærer den. Den harde veien er langt rundt og opp den smale kasse-trappa til høyre.';
fs.writeFileSync(f, JSON.stringify(s, null, 1) + '\n'); console.log('skrev scenes/badebro.scene.json');

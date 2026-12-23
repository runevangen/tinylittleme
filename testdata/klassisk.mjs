// R362: de gamle byggestedene (klassisk bygging: planker, klosser, vippe, tape og ledd) slik de var før de fikk rutenett (v2.451).
// Den klassiske motoren finnes fortsatt (løsningene i Byggeskolen bruker den), så testene av den bruker disse brettene som faste testdata. Spillet laster dem aldri.
import fs from 'node:fs';
export const KLASSISK = fs.readdirSync(new URL('./klassisk/', import.meta.url)).map((f) => f.replace('.level.json', ''));
export const klassiskUrl = (id) => (KLASSISK.includes(id) ? new URL(`./klassisk/${id}.level.json`, import.meta.url) : new URL(`../levels/${id}.level.json`, import.meta.url));
export const klassiskText = (id) => fs.readFileSync(klassiskUrl(id), 'utf8');

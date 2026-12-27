# Kvalitetskontroll av hele spillet (v2.482, 27.12.2026)

Bestilt av Rune: gå gjennom alt fra start til slutt, rett klare feil, og svar på om spillet kan gis ut som et gratis minispill.

## Kort svar
**Teknisk: ja.** Spillet starter, alle brett kan fullføres, og jeg fant ingen feil som stopper noen.
**Som utgivelse for fremmede: ikke helt ennå.** Det som mangler, er rydding og bevis: testverktøy ligger åpent for alle, og ingen nye spillere har prøvd det uten hjelp.

## Hva som er prøvd
| Del | Resultat |
|---|---|
| Alle 9 historienivåer | Laster på 1,2–1,9 s (testmaskin), når mål, riktig målskjerm, «NESTE BRETT» virker, nivå 9 fører til avslutningen |
| Klatring, øvingsbrettet, 9 brobrett | Når mål, riktig målskjerm, ingen feil |
| 34 byggesteder (18 brobrett-steder og 16 i Byggeskolen) | Fasitbroen bygges, prøves og holder; Tiny går over i 3D |
| Tiny på broene | 0 bilder der føttene synker ned i broen, utenom ett enkelt bilde på to steder (sted 14 og en trapp) |
| Ny spiller, automatisk, nivå 1 | I mål på 40 s spilletid bare med knappene på skjermen. En som står stille, får hjelp etter 10 s |
| Nedlasting | ca. 1,5 MB komprimert ved oppstart |
| Tester | 251 av 251 grønne, oppstart og oppsett på iPhone grønn |

Ikke prøvd: lyd, bildefrekvens og varme på en ekte telefon, Android, eldre iPhone. «Når mål» er prøvd ved å flytte Tiny til målet; at brettene kan gås, er sjekket av rutetesten.

## Rettet underveis
- Hjelpekortet lå oppå BYGG-knappen.
- Knappene på målskjermen dekket de nederste linjene på korte skjermer.
- «Trykk for lyd» lå oppå delmålet.
- Historien i nivå 1 og 6 sa feil sted for motgiften.
- Gyrokortet la seg midt i spillet, også når telefonen hadde sagt nei. Nå tilbys titting én gang, rolig.
- Det automatiske kontrollsystemet på GitHub var rødt i alle de siste kjøringene, på grunn av en gammel Node-versjon.
- I v2.483: «Vis meg» og klatring på en vegg på siden av bildet virket ikke i Rolig kamera.

## Kjent, ikke rettet
- I bratte trapper går en arm gjennom trinnet i ca. et kvart sekund når Tiny hopper opp (Trapp, Kjøkkentrappa, Trapp 2).

## Før utgivelse, viktigst først
1. **Skjul testverktøyene for vanlige spillere:** SPILLUTVIKLING, PRØVEBENK, BETA-merker, versjonsnummeret og testmeldinger. De kan ligge bak testerkoden.
2. **Tre nye spillere gjennom nivå 1 uten hjelp** (`docs/BRUKERTEST.md`). Dette er ditt eget krav, og ingen automatisk test kan erstatte det.
3. **Navn på andres merker:** «Lego» og «Toy Story» står i tekster og filnavn. Bytt til egne ord («klosser») i alt spilleren ser.
4. **Prøv på en eldre iPhone og en Android,** 15 minutter hver: flyt, varme, lyd.
5. **Lisens og opphav:** Koden ligger åpent uten lisensfil. Uten den kan ingen bruke koden, men skriv det gjerne tydelig. three.js krever at MIT-teksten følger med.
6. **En fast adresse og et delebilde** når noen sender lenken videre.

## Henger ting sammen?
Ja, i hovedsak: samme figur, samme styring og samme byggeskjerm overalt, og historien går fra bad til hus. Det svakeste leddet er mengden: innstillinger, prøvefunksjoner og ekstra menyer har vokst seg større enn spillet trenger. De seks kritikerne har sett nærmere på dette i `docs/KRITIKK_2482.md`.

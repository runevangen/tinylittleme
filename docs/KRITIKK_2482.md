# Seks kritikere (v2.482, 27.12.2026)

Seks uavhengige KI-kritikere har spilt spillet hver for seg med ekte trykk på en simulert iPhone. De så ikke hverandres logger. **Dette er bare en logg. Ingenting her er bestilt eller planlagt.**

| Kritiker | Karakter | Logg |
|---|---|---|
| Helt ny spiller | 5 av 10 | [nybegynner](kritikk_2482/nybegynner.md) |
| Spillbarhet | 5 av 10 | [spillbarhet](kritikk_2482/spillbarhet.md) |
| Menyer og UI | 5 av 10 | [meny](kritikk_2482/meny.md) |
| Brobygging | 5 av 10 | [bygging](kritikk_2482/bygging.md) |
| Historie mot bilde | 4 av 10 | [historie](kritikk_2482/historie.md) |
| Kresen anmelder | 5 av 10 | [anmelder](kritikk_2482/anmelder.md) |

**Les dem med dette i bakhodet:** kritikerne er KI og ikke mennesker. De har ikke hørt lyd, ikke kjent på flyt og ikke spilt på ekte telefon. Flere steder ble Tiny flyttet for å spare tid. En karakter fra dem er et stikkord, ikke en måling. Tre ekte nye spillere vet mer.

## Det flere fant uavhengig av hverandre
Dette er det sikreste i hele runden.

| Tema | Funnet av | Funn |
|---|---|---|
| **To flate staver består nesten alt.** 13 av 16 steder i Byggeskolen med tre stjerner; trekantbroen på «Fagverk» er derimot for dyr | bygging, anmelder | BYGG-1, BYGG-2, ANM-1 |
| **Ingen vet hvorfor.** Hvorfor er Tiny liten, og hvorfor virker ikke de åtte første flaskene? | historie, anmelder, ny spiller | HIST-1, HIST-2, ANM-3 |
| **For mye på skjermen på en gang.** «Neste mål» vises på fem måter | ny spiller, meny, anmelder | NYB-5, MENY-7, ANM-8 |
| **Hintet «Trykk HOPP» er feil ved klatring.** Følger du det på veggen, faller Tiny | ny spiller, spillbarhet | NYB-1, KLATRE-2 |
| **PRØV er lang når broen er god:** 40–47 s, nesten samme tur fire ganger | bygging, ny spiller, anmelder | BYGG-3, NYB-10 |
| **Stjernene lyser før broen er bestått,** også ved «Ikke bestått» | bygging, ny spiller, anmelder | BYGG-4, NYB-7, ANM-7 |
| **Kostnadslinja er alltid tom.** En kommentar midt i linje 158 i `buildux_view.js` stanser koden | bygging, ny spiller, anmelder | BYGG-5, NYB-9, ANM-6 |
| **Nivå 1 er vanskeligere enn de siste rommene,** og nivå 7–9 er enklere og tommere | spillbarhet, ny spiller, anmelder | NIVÅ-1, ANM-4 |
| **Slutten på et nivå er en tabell,** ikke en belønning | historie, anmelder | HIST-11, ANM-3 |
| **Testverktøyene er synlige for alle** | meny, bygging, anmelder | MENY-1 |

## Viktigst ellers
- **KAMERA-1 og -2:** etter en sving stemmer ikke stikka med bildet før du løfter tommelen, og bildet svinger videre etter at du har stoppet.
- **KLATRE-3:** i sømmen mellom de to badekåpene får ikke Tiny tak i kanten på toppen, og faller.
- **KAMERA-3:** hylla under Tiny blir nesten usynlig i et halvt sekund etter høye opptrinn.
- **NYB-4:** vanlige beskjeder er skjult når byggeskjermen er åpen, så PRØV uten bro gir ikke noe svar.
- **BYGG-6:** en godkjent trapp av to trestaver kan ligge sammenrast i rommet.
- **MENY-2 og MENY-3:** 177 innstillinger, mens brobrettene ikke finnes i «Velg brett».
- **MENY-5:** engelsk mangler flere steder.
- **HIST-3:** etter «Hele huset lyser!» viser menyen «0 av 9 rom lyser».
- **HIST-4 og HIST-9:** Tiny i logoen er en annen figur enn i spillet, og andres merkenavn brukes i tekstene.
- **ANM-5:** det du deler fra Dagens bro, har ingen lenke til spillet.

## Det de vil at du ikke ødelegger
Kollapsen når broen ryker under Tiny, planken som bøyer seg, klatring med krefter som tar slutt, Barnerommet, trollmannen med sekkene, Dukkehuset og brostumpene.

## Rettet med en gang
To funn ble rettet samme dag, fordi de kom av at Rolig kamera ble standard samme dag (v2.483): «Vis meg» som ikke dreide bildet (NYB-3), og «opp» som ikke klatret når veggen sto på siden (NYB-2, KLATRE-1).

I v2.484 er fire sikre feil rettet etter avtale: hintet «Trykk HOPP» ved klatring (NYB-1, KLATRE-2), kostnadslinja (BYGG-5, NYB-9, ANM-6), stjerner før bestått (BYGG-4, NYB-7) og skjulte beskjeder i byggeskjermen (NYB-4).

## Spørsmål de vil ha svar på
Til deg, samlet fra alle seks. Issue-agenten kan starte her.
1. Er motgiften én flaske, ni dråper eller ni flasker? Resten av historien følger av svaret.
2. Skal to flate staver være nok overalt, eller bare på de første stedene?
3. Hvem er spillet for: barn som leker i rommet, eller voksne som bygger?
4. Skal nivå 1 være en klatreprøve eller en myk start?
5. Skal Rolig kamera svinge av seg selv, eller bare når du drar?
6. Skal alle se de tyngre sekkene hver gang, eller er de en frivillig utfordring?
7. Færre rom som alle er like gode som Barnerommet, eller ni?
8. Er brobrettene en del av spillet som skal ut?
9. Skal engelsk være med fra første dag?
10. Skal vanlige spillere kunne melde feil, eller bare testere med kode?

## Dristige idéer
- Start midt i fallet: første gang står Tiny på en bro med altfor tung sekk, den ryker, og så: «Bygg den bedre.»
- Motgiften virker, men feil: hver flaske forandrer Tiny på en ny måte i neste rom.
- «Min bro, din sekk»: send broen til en venn, som velger hvem som skal gå over.

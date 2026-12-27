# Issue-agent: hva avgjør om dette blir et godt gratis minispill? (v2.483, 27.12.2026)

Grunnlag: kvalitetsrapporten, de seks kritikerloggene, veikartet, backloggen og koden. Størrelse: **liten** = en kort runde, **middels** = noen punkter i runneren, **stor** = flere runder med mye testing. Kritikerne er KI: de har ikke hørt lyd eller kjent på flyt. Jeg har ikke spilt spillet selv.

## a) Kort lesning av situasjonen
1. **Teknikken er langt foran bevisene.** Spillet kan fullføres, og testene er grønne. Men ingen nye mennesker har prøvd det, og ingen har målt bildefrekvens på mange telefoner. Statistikken er av, så vi får heller ingen tall.
2. **Det sterkeste er allerede bygget:** broen som ryker under Tiny, klatring med krefter, Barnerommet, trollmannen og Dukkehuset. Spillet trenger ikke flere funksjoner. Det må slutte å gjemme disse.
3. **Problemet er mengde.** Fem visninger av neste mål, 177 innstillinger, over 300 NYTT-kort, 16 byggesteder og stjerner, poeng, merker, smuler og delmål samtidig.
4. **To ting avgjør mest:** om det er et mål å jobbe mot, og hva hvert rom og hver bro skal kreve. Nesten alt annet følger av det.
5. **Rettes allerede:** «Vis meg», klatring på vegg på siden, hintet «Trykk HOPP», kostnadslinja, stjerner for tidlig og skjulte beskjeder. Karakterene fra kritikerne gjelder før dette.

### Egen kontroll av bro-funnet
Jeg kjørte bygge-kritikerens regneprogram på nytt (spillets egen fysikk, uten skjerm), og sjekket brettfilene.
- To rette staver slår igjennom som meldt, men saken er mer delt enn «alt er for lett»:
  - **Sted 1–3:** greit. Det er de første stedene.
  - **Sted 4, 7, 8, 9 og 10:** her er det et problem. Stedet heter noe annet enn det krever. For sted 10 bygger det på kritikerens egen bro av fem trestaver.
  - **Sted 11–15:** dette er **med vilje**. Fasiten er to stålstaver, og brettet tillater høyst to eller tre staver (`maxRods`, R237). Trekant er umulig her. Problemet er gjentakelse, ikke feil i fysikken.
  - **Sted 5, 6 og 16:** krever mer, slik de skal.
- **Broen ryker oftest i de tunge sekkrundene.** Eksempel: to trestaver på sted 4, i nivå 2 og på Kjøkkenbroen klarer de to første turene og ryker på KJEMPESEKK. Kutter vi rundene, kutter vi også det beste øyeblikket. Se spørsmål 9.
- **Rommene:** Lekerommet har 18 klosser/flater og 0 pynteting i brettfila. Verkstedet har 17 og 0. Badet har 64 og 27. Dette støtter kritikken av nivå 7–9.

## b og c) Spørsmålene, i prioritert rekkefølge

### Runde 1: retningen (avgjør mest)

**1. Hva jobber vi mot de neste ukene?**
- *Hvorfor:* uten mål kan alt vente, eller alt haster. Svaret bestemmer om nye idéer skal vente.
- *Gjelder:* F1, F3, F14, F16, `BRUKERTEST.md`, beslutning 21.12, KVALITET punkt 2 og 4.
- *Valg:* (A) tre nye spillere først, så dato (liten) · (B) fast dato i januar (middels: mye må legges bort) · (C) bygg videre uten dato (ingen ny jobb, men ingen slutt).
- *Anbefaling: A.* Du sa at brukertesten venter til datoen er satt. Snu det: testen er billig og forteller hvor langt unna datoen er. En dato først gir press uten kunnskap.

**2. Hvem tenker vi på først?**
- *Hvorfor:* avgjør tekstmengde, hvor strenge broene er, og om Dodraugen kan være skummel. Punktet «hvem er spilleren» har stått som min antakelse siden 18. november. Du har aldri bekreftet det.
- *Gjelder:* NYB-5, BYGG-7, ANM-7, ANM-8, NIVÅ-1, vanskelighet Medium (R84).
- *Valg:* (A) barn og voksne sammen (middels) · (B) voksne byggere (middels) · (C) unge plattformspillere (stor).
- *Anbefaling: A.* Figuren, humoren og leketøyene peker dit. Harde krav kan ligge i frivillige broer.

**3. Hvilke rom skal historien ha?**
- *Hvorfor:* den dyreste avgjørelsen. Den bestemmer om nivå 7–9 skal bygges om, hvor slutten er, og hvordan Dukkehuset ser ut.
- *Gjelder:* NIVÅ-1, ANM-4, HIST-3, HIST-5, HIST-6, MÅL-1, L1.
- *Valg:* (A) seks rom gjennom ett døgn, og 7–9 som ekstrarom (middels) · (B) ni rom, løft 7–9 (stor) · (C) fem ulike rom (stor, Stuen og Verkstedet må fortsatt løftes) · (D) som nå (ingen jobb).
- *Anbefaling: A.* Dag, dag, dag, kveld, natt og morgen gir en rød tråd nesten gratis. Nivå 6 må endres fra skumring til morgen, Dukkehuset må tåle seks pluss tre rom, og slutten kan foregå på badet der alt begynte. Ingen brett slettes. Ulempe: den som allerede har klart nivå 7–9, må beholde det. Dette endrer din beslutning fra 18.11 om nivå 1–9.
- *Uenig med anmelderen:* han vil kutte nivå 4–6. Historiekritikeren fant det mest stemningsfulle øyeblikket nettopp i nivå 5. 7–9 er det svake leddet.

**4. Når skal to rette staver slutte å holde?**
- *Hvorfor:* uten feil ingen latter, ingen læring og ingen grunn til trekanter. Svaret bestemmer om stedene og stjernene stilles på nytt.
- *Gjelder:* BYGG-1, -2, -9, -10, ANM-1, ANM-6, NYB-8, MENY-9, prinsippet i R330.
- *Valg:* (A) etter sted tre (middels) · (B) stjerner for hvor tung sekk broen bar (middels) · (C) det holder alltid (ingen jobb).
- *Anbefaling: A*, med en automatisk test: «den rette broen skal ryke her». Start med sted 4, 7, 8, 9 og 10. Rør bare vekt, budsjett og fester på stedet, ikke den felles fysikken. Den er stilt inn mange ganger, og alle fasitbroer avhenger av den.
- *Verdt å merke seg:* B passer med din egen linje «kostnad er ikke i fokus». Den kan komme senere, men løser ikke alt alene: på sted 9 og 14 bar to stålstaver alle sekkene.

### Runde 2: de første minuttene

**5. Hva ser en ny spiller de første ti sekundene?** (kreativt valg)
- *Hvorfor:* avgjør om historien får en årsak, og om starten viser spillets styrke.
- *Gjelder:* HIST-2, ANM-2, NYB spørsmål 5, forhistorien «Leggetid», L8.
- *Valg:* (A) tre bilder av krympingen (liten) · (B) broen som ryker (middels) · (C) rett inn i rommet (liten).
- *Anbefaling: A*, i stedet for dagens tekstkort og ikke i tillegg. Kamerasveipet må også flyttes fri fra kurven uansett valg (liten).
- *Uenig med anmelderen* om B som første grep: den lover broer, men nivå 1 har ingen. Løftet innfris først i nivå 2. B er bedre i traileren og i lenken som deles, eller når Barnerommet eventuelt blir først.

**6. Hva gjør vi med resten av nivå 1?**
- *Hvorfor:* tre av kritikerne kunne stoppet her. Men to av de tre viktigste årsakene rettes nå.
- *Gjelder:* NIVÅ-1, NYB-1, -2, -11, KLATRE-1, -2, -3, L1.
- *Valg:* (A) fjern den siste fellen i sømmen mellom badekåpene, og la tre nye spillere prøve (liten) · (B) kort hoppevei først (middels) · (C) bytt rom 1 og 2 (middels).
- *Anbefaling: A.* Ellers bygger vi om et rom på grunn av feil som ikke finnes lenger. Du har alt en plan: feiler tre nye spillere, får første rom Nybegynner-hjelp. Går også det dårlig, velg B.

**7. Skal Rolig kamera svinge av seg selv?**
- *Hvorfor:* dette er nå standard for alle på mobil, og påvirker alle rom.
- *Gjelder:* KAMERA-1, KAMERA-2, R382, R386, R387, R391, R27.
- *Valg:* (A) sving, men stopp når stikka slippes (middels) · (B) bare når spilleren drar (liten: av-valgene `calmback` og `calmside` finnes) · (C) som nå.
- *Anbefaling: A.* Du ba selv om svingene (R386 og R387), og de løser at du går mot noe du ikke ser. Feilen er at de fortsetter etterpå.
- *Delvis uenig med kritikeren:* at retningen skal gli om mens tommelen er i ro, vil få Tiny til å svinge av hylla. La kursen stå til tommelen flytter seg eller slippes. KAMERA-3 (gulvet blir usynlig) er en feil og bør rettes uten spørsmål, etter samme regel som ellers.

**8. Hvor mye hjelp skal stå fast på skjermen?**
- *Hvorfor:* tre kritikere fant det samme, og det avgjør både oppsettet på skjermen og eventyrfølelsen.
- *Gjelder:* NYB-5, MENY-6, MENY-7, ANM-8, MÅL-1, R64, R66.
- *Valg:* (A) én linje og én pil, resten når du står fast (middels) · (B) ingenting før du står fast (middels) · (C) som nå.
- *Anbefaling: A.* Hjelpen finnes og er laget fordi testere ikke fant veien. Behold den, men la den vente. Pila må peke på det som sperrer veien, ikke på smuler.

### Runde 3: byggingen

**9. Hvordan skal sekkrundene være?**
- *Hvorfor:* avgjør tempoet i hele byggespillet, og hvor ofte spilleren ser en kollaps.
- *Gjelder:* BYGG-3, BYGG-13, BYGG-15, NYB-10, ANM-7, R277, R319, R351, R353.
- *Valg:* (A) knapp TYNGRE SEKK (middels) · (B) vanlig, så rett til MONSTERSEKK (liten) · (C) sekken vokser under én tur (stor) · (D) som nå.
- *Anbefaling: A*, med TYNGRE SEKK som den største knappen. Da er kollapsen et eget valg («hvor mye tåler den?») og ikke ventetid.
- *Advarsel mot en ren forkorting:* mange enkle broer ryker først på sekk to eller tre. Forsvinner sekkene, forsvinner det beste øyeblikket.

**10. Hvor mange steder skal Byggeskolen ha?**
- *Hvorfor:* bestemmer hvor mange steder svaret på spørsmål 4 gjelder, og hvor mye som må testes ved hver byggeendring.
- *Gjelder:* BYGG-8, BYGG-9, L2, R237, regelen om at alt skal sjekkes i alle steder.
- *Valg:* (A) åtte ulike, resten som ekstra (middels) · (B) alle 16 ulike (stor) · (C) som nå.
- *Anbefaling: A.* Ikke slett noe: Dagens bro og lagret fremgang bruker stedene. Behold de tekniske navnene, og endre bare hva som vises først. Sted 16 bør være blant de åtte. Vis oppgaven som én linje når stedet åpnes.

**11. Hvor skal brobrettene være?**
- *Hvorfor:* ni ferdige brett er nesten umulige å finne. Enten vis dem, eller slutt å bruke tid på dem.
- *Gjelder:* MENY-3, MENY-8, MENY-13, R133.
- *Valg:* (A) egen side BROER (liten) · (B) belønning etter hvert rom (middels) · (C) ta dem ut foreløpig (liten).
- *Anbefaling: A.* Mye innhold for lite arbeid. Ikke lås dem i første omgang.

**12. Hva får en venn når du deler?** (kreativt valg)
- *Hvorfor:* eneste vei et gratis spill uten reklame sprer seg på.
- *Gjelder:* ANM-5, «Del en bro som kode eller lenke», «Lagre et videoklipp», KVALITET punkt 6.
- *Valg:* (A) «Klarer du bedre?» med lenke til samme gap (liten til middels) · (B) min bro, din sekk (stor) · (C) klipp av fallet (stor, usikkert på iPhone) · (D) bare en lenke (liten).
- *Anbefaling: A.* Lenke rett til et byggested finnes fra før (`?sted=`). B er bedre moro, men trenger A først.

### Runde 4: historien og det som er synlig

**13. Hvorfor virker ikke flaskene?**
- *Hvorfor:* samme svar brukes i alle tekster, på målskjermen, i Dukkehuset og i slutten.
- *Gjelder:* HIST-1, HIST-3, HIST-11, ANM-3, «Åpne spørsmål om motgift-biter» i backloggen.
- *Valg:* (A) én dråpe per flaske (liten) · (B) virker, men feil (middels som pynt, stor hvis den endrer spillet) · (C) én ekte flaske (liten).
- *Anbefaling: A nå, B som pynt senere.* `CONCEPT.md` sier allerede at motgiften ligger i biter. Virker flaskene på bevegelsen, må alle ruter bevises på nytt.
- Uansett svar: huset må bli stående opplyst etter slutten (HIST-3). Det er nesten en feil, ikke et valg.

**14. Hvem er «noen» som flytter på alt?** (kreativt valg)
- *Hvorfor:* gjør gjenbrukte rom til en gåte, særlig hvis du velger seks rom.
- *Gjelder:* HIST-5, HIST-6, HIST-8, R369.
- *Valg:* (A) Dodraugen (liten til middels) · (B) speilbildet (middels) · (C) familien (liten til middels) · (D) fjern setningen (liten).
- *Anbefaling: A.* Dodraugen titter alt fram på badet i nivå 1 og 4, altså akkurat der ting er flyttet. Ingen av kritikerne så den sammenhengen. Gi den en ting den har tatt, og la den levere siste dråpe.

**15. Hva skal vanlige spillere ikke se?** (flere valg)
- *Hvorfor:* fjerner «uferdig»-følelsen uten å fjerne noe for deg.
- *Gjelder:* MENY-1, MENY-2, MENY-13, NYB-12, HIST-11, BYGG spørsmål 5.
- *Valg:* prøveverktøyene (liten) · de fleste innstillingene bak «Flere valg» (middels) · versjonsnummeret under spill (liten) · poeng og merker (liten til middels).
- *Anbefaling: alle fire*, i den rekkefølgen.
- *Uenig med meny-kritikeren:* han vil ha feilmelding bare for testere. Du åpnet flagget for alle (R336) fordi en ny spiller prøvde å melde feil og ikke kom fram. Behold det, men gjør fire nesten like knapper om til ett felt og én SEND-knapp. Beholder vi versjonen i meldingen, mister vi ingenting.

**16. Skal engelsk være med?**
- *Hvorfor:* hver endring skrives i dag på to språk, mens engelsk står som første kutt.
- *Gjelder:* MENY-5, F12, NYTT-regelen.
- *Valg:* (A) ja, tett hullene (liten) · (B) norsk først (liten) · (C) som nå.
- *Anbefaling: A.* Oversettelsen er nesten ferdig, og de fleste hullene ligger i innstillinger som bør skjules.

## d) Motsigelser jeg fant
1. **Trekanten.** Du ba om at trekanter skal bære som i virkeligheten (R330). Det stemmer i fysikken og på sted 16. Men på sted 4, som heter Fagverk, koster trekantbroen 9 og budsjettet er 7, mens to rette staver koster 4 og gir tre stjerner. Stedet lærer bort det motsatte.
2. **Testen og datoen.** Kravet er tre nye spillere før lansering. 21.12 ble testen utsatt til det finnes en dato. Kvalitetsrapporten sier at testen er det viktigste som mangler. Dermed venter de på hverandre.
3. **Ni rom, men tid til broer.** Planen er nivå 1–9 «ferdig polert» (L1). Ukesstatusen 21.12 sier at rommene nesten ikke har fått tid på tre uker. Kritikerne finner det samme: nivå 7–9 er svakest.
4. **«Dreier aldri av seg selv».** Slik ble Rolig kamera beskrevet (R382). To av de neste ønskene dine (R386 og R387) ga svinging likevel, og kritikerens to kamerafunn kommer derfra. Den ble standard for alle samme dag som den ble kritisert.
5. **Kollaps mot ventetid.** Kritikerne vil ha færre sekkrunder, men elsker bruddet, trollmannen og MONSTERSEKK. For mange broer kommer bruddet først i de rundene.
6. **«Ett spill, ikke tre».** Visjonen sier at bygging skal vokse ut av rommet. Men nye byggeting testes og vises i Byggeskolen, og historien gir ingen grunn til å bygge (HIST-8).
7. **Fortelling er neste kutt** (18.11), mens to av seks kritikere sier at mangelen på fortelling er noe av det som trekker mest ned. De billigste grepene er tekst og tre bilder, så de trenger ikke kuttes.
8. **NYTT-regelen.** Hver synlige endring gir et kort. Regelen er god for testere, men vanlige spillere ser over 300 uleste kort.
9. **BETA åpen for alle** (R344) mot «skjul testverktøy». Løsning: behold stedene åpne, fjern bare BETA-navnet og datoen.
10. **Filmen.** Backloggen («Brobygging 2.0», punkt 2) vil ha ny vinkel hver gang. Standard er nå ett rolig bilde fra siden (R389). Det siste gjelder, så det gamle ønsket bør strykes.
11. **Mellom kritikerne:** én vil fjerne kortet på nivå 1, én vil ha et nytt. Tre bilder som kan hoppes over, løser begge.

## e) Kreative forslag
1. **«Knakk!» i stedet for «Ikke bestått»** (liten). Ett ord, én setning og sakte film av staven som røk. Løser ANM-7 og BYGG-7. Tiny kan holde plankebiten igjen som bevis.
2. **Bruddhylla i Dukkehuset** (liten til middels). Den morsomste bruddbiten fra hver bro havner på en hylle med lapp: «Kjøkkenet, KJEMPESEKK». Da er det gøy å feile, og «Mine broer» (R370) har alt lagring å bygge på.
3. **Tiny blir bittelitt høyere** (middels). Etter hver dråpe får dørkarmen i Dukkehuset en ny strek, som når foreldre måler barn. Løser HIST-1 og gir et bilde å slutte med: siste strek er vanlig høyde.
4. **Dodraugen som tyv** (middels). Den har tatt én ting i hvert rom, og tingen står fram et annet sted neste gang. På natta i Barnerommet ser du bare to øyne. Løser HIST-6, og gir gjenbrukte rom en vits.
5. **Trollmannens veddemål** (liten til middels). Etter første tur sier trollmannen: «Den tåler ikke denne.» Spilleren velger TYNGRE SEKK eller går videre. Løser ventetiden (BYGG-3) og beholder humoren.
6. **Samme krefter på broen som i veggen** (stor). Når broen ryker, henger Tiny i en stump med kraftmåleren gående, og GREP får Tiny opp hvis du er rask. Binder klatring og bygging sammen, altså selve visjonen. Prøv på ett sted først.
7. **Roboten går igjen** (liten til middels). Den venter på en pakke ved hver nødvendige bro. Gir broene en grunn (HIST-8), og robotens oppdrag er alt skrevet i Byggeskolen.
8. **Badet når du er stor** (middels). Slutten er samme bad, men kameraet stiger til vanlig høyde, og hele nivå 1 blir en liten kurv og en flaske i et skap. Løser HIST-3 og er et sterkt siste bilde.

## f) Saker som virker utdaterte eller doble
| Sak | Hvorfor |
|---|---|
| `BACKLOG.md`: R49b og R51 står åpne under «Teknisk», og som gjenstår under «Byggeskjerm» | Begge er ferdige i veikartet (v2.207 og v2.213) |
| `BACKLOG.md`: «Roller for byggedeler», og F23 i prioritert liste | R157 er ferdig (v2.188); sjekk hva som eventuelt gjenstår |
| `BACKLOG.md`: «Brobygging 2.0» punkt 1 og 2 | Mesteparten er bygd (R299, R300, R327, R361). Bare «Tiny finner materialene selv» gjenstår, og punkt 2 strider mot R389 |
| `BACKLOG.md`: R233 og R235 står som påbegynt | Ferdige i veikartet (v2.283 og v2.288) |
| `BACKLOG.md`: «R54 står åpen» (kamera), «Mobil-test», «Spenning vs Klassisk», og R27 | Skrevet for gammel styring. Lag én ny spilletest for Rolig kamera |
| `BACKLOG.md`: Gyro, forslag 3–5 | Bør prøves på nytt mot Rolig kamera, der gyro bare er til å titte |
| «Del en bro som kode eller lenke», «Del med andre spillere», «Lagre et videoklipp», L7 og ANM-5 | Fem saker om deling. Samle dem i én, og start med lenken |
| `PRIORITERT_BACKLOGG.md`: F16 brukes to ganger | Både Android-test og Live-vekt |
| `PRIORITERT_BACKLOGG.md`: seksukersplanen, rekkefølgen, L2 «8 steder» og F19 daglig utfordring | Planen er opphevet, skolen har 16 steder, og Dagens bro finnes (R261) |
| `i18n.js`: «Alle åtte steder er bestått», MENY-4 | Skolen har 16. Blir det åtte (spørsmål 10), stemmer teksten igjen, så vent med den |
| `CLAUDE.md`: R101 sier `lab1`–`lab8`, R226 sier `lab1`–`lab16` | Samme regel med to omfang |
| R169 (LiDAR) og Unity/Godot, flerspiller | Riktig parkert. Flytt ut av køen, så den viser det som faktisk er neste |

## Kan rettes uten å spørre om retning
KLATRE-3 (sømmen), KAMERA-3 (hylla som forsvinner), BYGG-6 (trappa som ligger sammenrast), HIST-3 (huset slukner), HIST-7 (tre feil tekster), HIST-9 (andres merkenavn), MENY-4 punkt 3–4 (personvern), MENY-12 (uleselig personverntekst), «ta mutter_4» og BYGG-14 (tekst over BYGG). De har ett klart riktig svar. Rune bør likevel bekrefte rekkefølgen, siden arbeidsreglene krever det.

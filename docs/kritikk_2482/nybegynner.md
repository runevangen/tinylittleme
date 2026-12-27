# Logg: nybegynner (v2.482, iPhone 14 stående)

## 1. Kort dom
Menyen er ryddig, rommene er innbydende, og første gang broen bøyer seg under Tiny er skikkelig gøy. Men nivå 1 lærer meg ikke det ene jeg må kunne: **holde GREP for å klatre**. Jeg sto rett foran kurven og fikk beskjed om å trykke HOPP. Forklaringen om GREP kom da jeg var oppe. På badekåpa etterpå dyttet jeg stikka opp, og Tiny ble hengende til kreftene tok slutt. Jeg falt fem–seks ganger uten å skjønne hvorfor. En som sjelden spiller gir seg trolig her, og da er nivå 2 fortsatt låst, selv om nivå 2 begynner mye lettere.

**Karakter: 5 av 10** (forstår en ny spiller hva, hvor og hvordan?)
- **+1:** Rett GREP-hintet (NYB-1), klatringen på siden av kåpa (NYB-2) og «Vis meg» (NYB-3).
- **+2:** I tillegg: én beskjed om gangen det første minuttet, og synlige beskjeder i byggeskjermen (NYB-4, NYB-5).

## Det første minuttet, sekund for sekund
Tidene er spilletid og omtrentlige. Selve tankene er mine, i rollen som ny spiller.

| Tid | Det jeg ser | Det jeg tenker |
|---|---|---|
| 0 s | Logo, én setning, stor START | Fint. Jeg er liten og skal opp til en motgift. Mot hva? |
| 2 s | «Nivå 1 · Badet», KJØR PÅ, «Trykk hvor som helst for å hoppe over» | Nesten samme setning en gang til. Hoppe over hva? |
| 4 s | Nærbilde av en brun flate. Alle knappene ligger allerede oppå | Hva ser jeg på? Er jeg i gang? |
| 5 s | «Trykk for å hoppe over», rett ved en rød knapp som heter HOPP | Skal jeg trykke HOPP? |
| 7–12 s | Kameraet flyr gjennom rommet | Pent, men jeg så ingen flaske. |
| 14 s | Tiny, flagg, og «Klatre opp på kurven ved knaggene» to ganger øverst | Hvilken kurv? Hvilke knagger? Det er en brun vegg til høyre. |
| 15 s | «MÅL OVER», «0,6 m», pil, bleikere pil, kart, ★ 0/3, v2.482, i, flagg | Hvilken pil gjelder? |
| 17 s | «Dra stikka for å gå» | Bra! Den hjalp. |
| 19 s | «Glatt! Uten grep sklir du. Stikka styrer, men bremsene virker nesten ikke: gå sakte, og hold…» | Jeg har gått i to sekunder. Teksten er kuttet midt i setningen. |
| 22 s | «Trykk HOPP for å hopp» (kuttet i høyre kant) | Jeg hopper. Ingenting å hoppe på. |
| 25–40 s | Jeg står foran kurven. HOPP lyser | Jeg hopper mot kurven. Ingenting skjer. |
| 40–60 s | Jeg går forbi kurven og havner bak kassene. «▲ Vis meg» | Jeg trykker på «Vis meg». Ingenting skjer. |

**Hvor mye på en gang?** Da jeg fikk styre, sto det omtrent 15 ting på skjermen: samme oppgave to ganger, avstand, «MÅL OVER», to slags piler, kart, stjerner, versjonsnummer, i, flagg, stikke, TA, HOPP, GREP, Tilbake, ⋯ og ⚙. Bare stikka og HOPP ble forklart.

## 2. Funn

### NYB-1 · Nivå 1 sier HOPP der jeg må holde GREP; GREP-forklaringen kommer for sent
- **Hvor:** Badet, kurven ved knaggene (første oppgave).
- **Gjorde:** Gikk inntil kurven. Ett forsøk uten å ha hoppet først, ett der jeg hadde brukt HOPP.
- **Så:** Uten hopp: HOPP lyser gult med «Trykk HOPP for å hoppe», også mens jeg klatrer. Med hopp: ingen knappehjelp på rundt 13 sekunder, bare «Klatre opp på kurven … Pilen viser veien» og «Dra … for å se deg rundt». Kortet «Klatre opp på kurven (GREP)» kom først da jeg hang i toppkanten. Det samme på badekåpa: «start med fulle krefter» kom nær toppen, med nesten tom kraftmåler.
- **Hvorfor det betyr noe:** Dette er den første oppgaven i spillet. Uten GREP kommer man ikke videre.
- **Alvor:** stopper. **Sikkerhet:** sett selv flere ganger. Lest i koden: målet «kurven» er ikke merket som gripeflate, så hintet blir HOPP (`main.js` ca. 3403), og kortene er plassert på toppen (`bad.level.json`, y 12,9 og 27,9).
- **Bilde:** [nybegynner_kurv_sier_hopp.jpg](bilder/nybegynner_kurv_sier_hopp.jpg), [nybegynner_hint_grep_for_sent.jpg](bilder/nybegynner_hint_grep_for_sent.jpg), [nybegynner_kaape_hint_for_sent.jpg](bilder/nybegynner_kaape_hint_for_sent.jpg)
- **Forslag:** Vis «Hold GREP og skyv stikka mot kurven» ved foten av kurven, og flytt de to kortene ned til der klatringen starter.

### NYB-2 · På siden av badekåpa klatrer ikke Tiny når jeg skyver stikka opp
- **Hvor:** Badet, badekåpa (oppgave 2).
- **Gjorde:** Gikk fra kurven rett bort til kåpa, holdt GREP, skjøv stikka opp.
- **Så:** Tiny ble hengende i samme høyde mens kraftmåleren tømte seg, og så falt han. Måling: 4 s stikke opp ga 0 i høyde (han gled sidelengs), 3 s stikke mot kåpa ga jevn klatring. På kurvens forside er opp = opp, så regelen virker å skifte. Nær forkanten av kåpa stoppet klatringen dessuten like under toppen, og jeg falt der også.
- **Hvorfor:** Alle som ser en vegg dytter opp. Spillet sier ikke hva som er galt. Den grønne målsøylen ligger rett oppå kåpa og gjør Tiny nesten usynlig.
- **Alvor:** stopper. **Sikkerhet:** sett selv, gjentatt i flere økter.
- **Bilde:** [nybegynner_kaape_staar_stille.jpg](bilder/nybegynner_kaape_staar_stille.jpg)
- **Forslag:** La stikke opp alltid klatre opp når Tiny henger på en vegg, og demp målsøylen når Tiny er inni den.

### NYB-3 · «Vis meg» gjør ingenting
- **Hvor:** Nivå 1, merket ved pilen.
- **Gjorde:** Gikk meg bort og trykket på merket flere ganger, i to økter.
- **Så:** Kameraet rørte seg ikke. Spillets egen hendelseslogg skriver likevel «vis meg: ferdig».
- **Hvorfor:** Dette er nødhjelpen for den som er lost. At den er død, er verre enn at den mangler.
- **Alvor:** skader. **Sikkerhet:** sett selv, og målt (kameravinkelen er uendret). Lest i koden: Rolig kamera, som er standard på mobil, nullstiller kameradreiningen hver ramme (`calmFrame` i `main.js`, `camAnim = null`). Andre knapper som dreier kameraet på samme måte bør sjekkes.
- **Bilde:** ingen egen (bildet er likt før og etter).
- **Forslag:** La Rolig kamera vente mens «Vis meg» kjører. Pilen og merket legger seg også oppå HOPP, TA og kartet; flytt dem unna.

### NYB-4 · Vanlige beskjeder er usynlige i byggeskjermen
- **Hvor:** Byggeskolen sted 1, Hyllebroen og nivå 2.
- **Gjorde:** Trykket PRØV uten bro, trykket SÅ SLIK, og fullførte sted 1.
- **Så:** PRØV uten bro: ingenting skjer. Spillet prøver å si «Legg ut noen deler først, så kan du trykke PRØV», men teksten er skjult. Det samme gjelder «Hull i gulvet: det er for langt å hoppe …», «Eksempelbro lagt inn … Trykk PRØV» og «Bestått! Sted 2 er åpnet».
- **Hvorfor:** Nettopp nybegynnerfeilene får ikke svar. Knappen virker ødelagt.
- **Alvor:** skader. **Sikkerhet:** sett selv, og målt (`#toast` har `visibility: hidden` når byggeskjermen er åpen).
- **Bilde:** [nybegynner_prov_uten_bro.jpg](bilder/nybegynner_prov_uten_bro.jpg), [nybegynner_saa_slik.jpg](bilder/nybegynner_saa_slik.jpg)
- **Forslag:** Send disse beskjedene til den gule linja øverst i byggeskjermen.

### NYB-5 · For mange beskjeder det første minuttet, og noen er kuttet
- **Hvor:** Nivå 1.
- **Så:** Samme oppgave står to ganger øverst, og den andre linja dekker ofte selve pilen. «Glatt! …» kommer etter to sekunders gange, er skrevet for noe jeg ikke har møtt, og kuttes med «…». «Trykk HOPP for å hoppe» går ut av høyre kant. «En maur støtet deg −4 poeng» viser til poeng jeg ikke ser noe sted. Vanlige beskjeder står alltid 1,7 sekunder, også de lange.
- **Hvorfor:** Den viktige beskjeden drukner.
- **Alvor:** skader. **Sikkerhet:** sett selv; 1,7 s er lest i koden (`toast()` i `main.js`).
- **Bilde:** [nybegynner_glatt_kuttet_tekst.jpg](bilder/nybegynner_glatt_kuttet_tekst.jpg), [nybegynner_kurv_sier_hopp.jpg](bilder/nybegynner_kurv_sier_hopp.jpg)
- **Forslag:** Vis oppgaven ett sted, vent med Glatt, poeng og kart til første delmål er nådd, og la lange tekster stå lenger.

### NYB-6 · Oppgaven ber om BYGG-knappen, men knappen finnes ikke der jeg er
- **Hvor:** Hyllebroen (`?level=bro`). Samme oppgavetekst i nivå 2.
- **Gjorde:** Fulgte pilen fra start.
- **Så:** Den ledet meg inn i selve gapet, nede på gulvet: «0,4 m · MÅL OVER». Ingen BYGG-knapp, og ingenting om at jeg må opp trappa først. Bruksanvisningen nevner ikke BYGG. Da jeg endelig sto riktig, la beskjeden «Her mangler det en bro …» seg oppå BYGG-knappen, og toppen sa «NESTE: KASSE» mens linja under sa «Bygg en bro».
- **Alvor:** skader. **Sikkerhet:** sett selv; at knappen dekkes er sett i begge brett (varer 1,7 s).
- **Bilde:** [nybegynner_byggknapp_dekket.jpg](bilder/nybegynner_byggknapp_dekket.jpg), [nybegynner_nivaa2_byggknapp.jpg](bilder/nybegynner_nivaa2_byggknapp.jpg)
- **Forslag:** Si «Gå opp på hylla» først, og bytt til «Trykk BYGG» når knappen er synlig.

### NYB-7 · Stjernene i byggeskjermen lover for mye
- **Hvor:** Byggeskolen sted 1 og Hyllebroen.
- **Gjorde:** La ut én skrå stav som ikke går over gapet. Prøvde og feilet.
- **Så:** ★★★ øverst med én gang, også ved siden av «Ikke bestått». Da broen ble hel, gikk den ned til ★★☆. Etterpå sto det «Støtten gjorde gulvet sterkere», enda støtten var løs og hang ned.
- **Hvorfor:** Jeg tror jeg er ferdig, og jeg lærer feil om støtter.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [nybegynner_tre_stjerner_en_stav.jpg](bilder/nybegynner_tre_stjerner_en_stav.jpg), [nybegynner_stotte_feil.jpg](bilder/nybegynner_stotte_feil.jpg)
- **Forslag:** Tomme stjerner til broen er hel, og ros bare støtter som sitter fast.

### NYB-8 · Første byggehjelp viser det vanskelige, ikke det enkle
- **Hvor:** Byggeskolen sted 1 og nivå 2.
- **Så:** Hånda viser en skrå stav opp i lufta, og følger jeg den får jeg «Hull i gulvet». Broen trenger bare to staver bortover. Det naturlige, å dra fra grønt punkt til grønt punkt, gir «for lang stav» mens jeg drar, men ikke hva jeg skal gjøre i stedet. SÅ SLIK legger inn en stor fagverksbro som koster **35 av 14** og gir én stjerne.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [nybegynner_saa_slik.jpg](bilder/nybegynner_saa_slik.jpg)
- **Forslag:** La hånda og SÅ SLIK vise de to stavene, og skriv «For langt for én stav. Stopp på midten.»

### NYB-9 · Kostnadslinja fylles aldri
- **Hvor:** Byggeskjermen, alle tre steder jeg prøvde.
- **Så:** Linja er tom ved 4 av 8, 6 av 14 og til og med 35 av 14.
- **Alvor:** irriterer. **Sikkerhet:** sett selv, målt (bredde 0) og lest i koden: i `buildux_view.js` linje 158 har koden som fyller linja havnet bak `//` på samme linje, så den kjører ikke. Rødt ved overforbruk er borte av samme grunn.
- **Bilde:** [nybegynner_saa_slik.jpg](bilder/nybegynner_saa_slik.jpg)
- **Forslag:** Flytt koden ned på egen linje.

### NYB-10 · Lang venting etter at den enkleste broen holder
- **Hvor:** Byggeskolen sted 1.
- **Så:** Broen er godkjent etter ca. 12 s, men så går Tiny tre runder til. Resultatkortet kom etter ca. 55 s. På Hyllebroen er det i tillegg en egen prøvetur først, og da heter knappen PRØV IGJEN enda jeg klarte det.
- **Hvorfor:** Første gang er gøy, fjerde gang er venting. Jeg fikk heller ikke vite at jeg alt hadde bestått.
- **Alvor:** irriterer. **Sikkerhet:** sett selv og tatt tiden på (maskin uten skjermkort, ca. 15 bilder i sekundet, så tiden på telefon kan være en annen).
- **Forslag:** Vis «Bestått» etter første runde, med valget NESTE STED eller TYNGRE SEKK.

### NYB-11 · «Tilbake» betyr noe annet enn jeg tror
- **Hvor:** Nivå 1.
- **Gjorde:** Falt ned etter delmål 1 og trykket Tilbake, for å komme til menyen.
- **Så:** «Sikker? −10». Etterpå sto jeg helt ved start på gulvet, selv om jeg hadde klart delmål 1 og bruksanvisningen sier at fremgangen lagres automatisk.
- **Alvor:** irriterer. **Sikkerhet:** knappeteksten er sett flere ganger; at jeg havnet ved start etter delmål 1 er sett én gang.
- **Forslag:** Kall knappen «Til flagget», og sett et flagg på kurven når delmål 1 er nådd.

### NYB-12 · Småting
Alvor: pirk. Sikkerhet: sett selv.
- «Ny vei til motgiften» og «ligger **nå** på toppen» gir ikke mening for en som aldri har spilt.
- «Trykk for å hoppe over» står rett ved HOPP. «Hopp over» kan forstås på to måter.
- Hjelpekortet blir liggende oppå Innstillinger når jeg åpner ⚙ med hjelpen oppe ([nybegynner_hjelp_over_innstillinger.jpg](bilder/nybegynner_hjelp_over_innstillinger.jpg)).
- Bruksanvisningen forklarer knappen ◎, men jeg fant ingen slik knapp.
- «Smuler» ser ut som gullklumper.
- Innstillinger sier «1 innstilling endret fra standard» til en som ikke har rørt noe.
- Under «mer» ligger «SPILLUTVIKLING · 316», og versjonsnummeret står på skjermen hele tiden. Det er for utviklere, ikke spillere.

## 3. Det som er bra (ikke ødelegg dette)
1. **Startmenyen:** ett bilde, én setning, én knapp. Ingen tvil om hva jeg trykker på.
2. **Broprøven:** broen bøyer seg, Tiny går over i nærbilde, og når den ryker faller både planker og Tiny. Feilen er morsom, og jeg vil prøve igjen med én gang.
3. **Forstørrelsesglasset når jeg drar en stav:** grønt og rødt, og kort tekst om hvorfor det ikke går.
4. **Starten på nivå 2:** bokstavklosser som trapp. Jeg skjønte det av å se på det, og hoppet opp på første forsøk.
5. **Forlate og komme tilbake:** etter at siden ble lastet på nytt, sto FORTSETT klar, og jeg sto på nøyaktig samme sted.
6. **Det store kartet** med DU og MÅL. Det var det eneste som hjalp meg da jeg var lost.
7. **Konfettien** ved første delmål, og resultatkortet i Byggeskolen med tydelig NESTE STED.

## 4. Spørsmål til eieren
1. Må nivå 1 begynne med to klatringer? Nivå 2 begynner med enkle hopp og føles lettere. Kan de bytte plass, eller kan Badet starte med noe å hoppe på?
2. Nye spillere starter på Medium, som har mindre hjelp enn Nybegynner. Er det ønsket når spillet skal ut til fremmede?
3. Hva er det lilla mønsteret på gulvet som følger Tiny? Jeg trodde først at det var et sted jeg skulle stå.
4. Skal Velg brett vise låste rom? Nå ser jeg bare Badet og Byggeskolen, og vet ikke at det finnes åtte rom til.
5. Hvorfor er Tiny liten, og hva er motgiften mot? Én setning eller ett bilde ville gitt meg en grunn til å klatre.

## 5. Hva jeg ikke fikk prøvd, og hvordan jeg spilte
- Nivå 1 er spilt bare ut fra bilder og synlig tekst til jeg satt fast på badekåpa. Etterpå brukte jeg posisjonstall for å finne ut hvorfor. Jeg kom til knaggrekka, ikke helt til motgiften, så slutten på nivå 1 er ikke vurdert.
- Nivå 2 var låst for meg, så jeg åpnet det med lenke. Jeg spilte starten, og **hoppet så over spilling** ved å flytte Tiny fra lekekassen til nattbordet for å se byggestedet. Resten av nivå 2 er ikke prøvd.
- Hyllebroen er spilt fra start til mål, men er ikke nivå 2.
- Noe av rotingen med kameraet skyldes at jeg styrer i steg og ikke med tommel. Det er ikke regnet som feil i spillet.
- Lyd, flyt i sanntid, liggende skjerm, sted 2–16 og vanskelighetsgradene Nybegynner og Ekspert er ikke prøvd. «Lav profil» slo seg på fordi maskinen er treg, og er ikke regnet som feil.
- Kode er lest først etter spillingen, bare for å bekrefte NYB-1, 3, 5 og 9.

Alle bilder ligger i `krit/` og begynner med `nybegynner_`.

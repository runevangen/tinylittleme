# Logg fra kritiker «meny»: menyer og grensesnitt (v2.482)

## 1. Kort dom
Karakter: **5 av 10** på menyer og brukergrensesnitt.

Den aller første skjermen er god: logo, én gul START, ferdig. Dukkehuset er det fineste i hele menyen. Men ett trykk lenger inn møter en vanlig spiller arbeidsrommet til utvikleren: «SPILLUTVIKLING · 316», «Send til Claude», «Legg til backloggen», «Tester-kode», «Skannet rom (GLB)». Innstillingene har 177 ulike valg, og mange av dem er forklaringer på flere linjer. Samtidig ligger fem ferdige brobrett nesten gjemt.

- **+1 (til 6):** skjul alt for utviklere og testere for vanlige spillere (MENY-1), rett tekstene som viser feil vei (MENY-4), og oversett det som er igjen på engelsk (MENY-5).
- **+2 (til 7):** i tillegg en enkel innstillingsside med ca. ti valg (MENY-2), og alle brobrettene inn i Velg brett (MENY-3).

Slik ble det gjort: 18 oppstarter av spillet og 107 skjermbilder, stående 390x664, liggende 750x340 og liten skjerm 360x640. I menyene er de fleste knappene trykket med skript, ikke med finger. Målskjermen fikk jeg ved å flytte Tiny rett til flasken, og fremgang (3 og 9 klarte brett) la jeg inn for hånd. Mål på trykkflater er lest av siden.

## 2. Funn

### MENY-1 Verktøy for utvikler og testere vises for alle
- **Hvor:** hovedmenyen «mer», ⚑, toppbåndet, innstillingene.
- **Gjorde:** åpnet spillet som helt ny spiller, uten tester-kode.
- **Så:**
  - «🛠 SPILLUTVIKLING · 316». Bak den: NYTT med 316 kort merket «IKKE SJEKKET», PRØVEBENK, BETA 1, BETA 2, 3D-LAB.
  - ⚑ står på menyene, i spillet og i byggeskjermen. Boksen har «Meld feil og send til Claude», «Legg til backloggen», «Send til Claude» og «Kopier tilbakemeldinger»: fire knapper for nesten det samme.
  - Versjonsnummeret står fast i toppbåndet under spill.
  - Innstillingene har «Tester-kode (får du av Rune)», «Skannet rom (GLB): kollisjonsdetalj», «Lag brett fra bilder (testere)», og prøverom i lista «Brett».
- **Hvorfor:** spilleren vet ikke hvem Claude er eller hva en backlog er. 316 ser ut som 316 uleste meldinger. Spillet virker uferdig.
- **Alvor:** skader (viktigst før utgivelse). **Sikkerhet:** sett selv.
- **Bilde:** [meny_ark_a.jpg](bilder/meny_ark_a.jpg), [meny_ark_b.jpg](bilder/meny_ark_b.jpg), [meny_ark_e.jpg](bilder/meny_ark_e.jpg), [meny_12_flagg.jpg](bilder/meny_12_flagg.jpg)
- **Forslag:** vis alt dette bare når en gyldig tester-kode er lagret; vanlige spillere får én linje i innstillingene, «Si fra om en feil», med ett tekstfelt og én SEND-knapp.

### MENY-2 Innstillingene er en arbeidsliste, ikke en innstillingsside
- **Hvor:** Innstillinger.
- **Så:** 177 ulike valg i ni grupper, pluss Favoritter og «Topp 10». Alt åpnet er siden 12 000 punkter høy, altså rundt 20 skjermer. Navnene er forklaringer, opptil 221 tegn, for eksempel «Rolig kamera: går figuren mot deg i ca. ett sekund, svinger kameraet mykt bak figuren». Seks store gule knapper og et søkefelt kommer før eller mellom valgene, og det første ekte valget er «Gyro: finsikte». En helt ny spiller får også «1 innstilling endret fra standard» uten å ha rørt noe.
- **Hvorfor:** den som bare vil skru ned lyden eller bytte språk, må lete. Språk er det andre valget i Topp 10 og ligger under skjermkanten.
- **Alvor:** skader. **Sikkerhet:** sett selv, valgene er telt på siden.
- **Bilde:** [meny_07_innst.jpg](bilder/meny_07_innst.jpg), [meny_11_styring.jpg](bilder/meny_11_styring.jpg)
- **Forslag:** se «Enklere innstillinger» under.

### MENY-3 Brobrettene finnes ikke i Velg brett
- **Hvor:** Velg brett og Innstillinger → Spill → Brett.
- **Gjorde:** la inn alle ni nivåene som klart og åpnet Velg brett.
- **Så:** ni nivåer og Byggeskolen. Bygg 1–5 (Hyllebroen, Stigen til hylla, Den skrå broen, Bro til kjøleskapet, Broen over badekaret) og fire Runde 2-brett står ikke der. Jeg fant dem bare i en nedtrekksliste i innstillingene, sammen med «Prøverom» og «Kontrollbanen».
- I samme nedtrekksliste kan en helt ny spiller også velge Nivå 9, selv om Velg brett bare viser Nivå 1.
- **Hvorfor:** det beste byggeinnholdet er i praksis borte for vanlige spillere.
- **Alvor:** skader. **Sikkerhet:** sett selv. Koden viser bare brett med nivånummer i Velg brett (`difficulty.js`, `unlockedLevels`). Lenker fra enkelte kort i NYTT kan også føre til et brobrett.
- **Bilde:** [meny_42_velg9.jpg](bilder/meny_42_velg9.jpg), [meny_07_innst.jpg](bilder/meny_07_innst.jpg)
- **Forslag:** gi Velg brett to faner, ROM og BROER, og fjern brettlista fra innstillingene.

### MENY-4 Tekster som viser feil vei
Alle er sett på skjermen og sjekket mot der tingen faktisk ligger:
1. Meldingen «Lav profil på for jevnere bilde. ⚙ → Test → Lav profil styrer det». Valget ligger under «Grafikk og ytelse». Meldingen kommer av seg selv når bildet går tregt, så eldre telefoner kan få den.
2. RETTELSER i ⚑: «Skriv inn tester-koden under MELD». Det er ikke noe felt for kode under MELD. Det ligger i innstillingene under «Test og tilbakemelding».
3. Personvern: slett «i ⚙ (Nullstill)». Knappen «Nullstill alt» ligger bare i den skjulte admin-delen (sju trykk på overskriften). Vanlige spillere har bare «Alt til standard», som gjelder innstillingene.
4. Personvern: «Be om sletting og oppgi tester-koden», men det står ikke hvor man skal be, og vanlige spillere har ingen kode.
5. Bruksanvisningen forklarer «◎: sentrer kameraet». Den knappen er skjult som standard.
6. Lekerommet: «Bestå alle åtte steder i BYGGESKOLE». Byggeskolen har 16.
- **Hvorfor:** spilleren leter etter noe som ikke er der. Punkt 3 og 4 handler om personvern og bør være riktige før utgivelse.
- **Alvor:** skader (3 og 4), irriterer (resten). **Sikkerhet:** sett selv; at Nullstill er i admin er lest i koden.
- **Bilde:** [meny_41_resultat.jpg](bilder/meny_41_resultat.jpg), [meny_50_rettelser.jpg](bilder/meny_50_rettelser.jpg), [meny_10_personvern.jpg](bilder/meny_10_personvern.jpg), [meny_43_i.jpg](bilder/meny_43_i.jpg), [meny_24_lekerom.jpg](bilder/meny_24_lekerom.jpg)
- **Forslag:** rett de seks tekstene, flytt «Nullstill alt» ut av admin, og skriv en måte å ta kontakt på.

### MENY-5 Norsk tekst igjen på engelsk
- **Gjorde:** byttet språk til engelsk og gikk gjennom menyene, spill og bygging. Et enkelt søk etter norske ord fant dem.
- **Så:** det meste er oversatt. Men:
  - Når Tiny dør, står det «Skylt ned!» eller «Fanget i badekaret» på rødt øverst, og «Skylt ned! −10 poeng» som melding.
  - Valgene i nedtrekkslistene i innstillingene er norske: «Av», «Rolig kamera (fast side, dreier aldri av seg selv)», «Hodet, så kroppen», «Få», «Mobil (berøring)». Minst 30 stykker.
  - Avstand skrives «0,6 m» og kostnad «0,5» med komma.
- **Hvorfor:** dødsmeldingen er blant det første en ny spiller får lese. Den skal si hva som gikk galt.
- **Alvor:** skader for engelske spillere. **Sikkerhet:** sett selv.
- **Bilde:** [meny_60_fare.jpg](bilder/meny_60_fare.jpg), [meny_30_en_fare.jpg](bilder/meny_30_en_fare.jpg), [meny_en_02_innst.jpg](bilder/meny_en_02_innst.jpg)
- **Forslag:** oversett faremeldingene og valgene, og la en test feile når et valg eller en faremelding mangler engelsk.

### MENY-6 Hint legger seg oppå annen tekst
- **Så:**
  - Liggende: «Dra stikka for å gå» dekker starten av målteksten, så det bare står «…ven ved knaggene».
  - Bruksanvisningen: det samme hintet og den gule ringen ligger midt over teksten når du åpner den i starten.
  - Målskjermen liggende: «NESTE BRETT» ligger over «Poeng: 1000». Delmålene kommer bak knappene.
  - «Trykk for å hoppe over» dekker ⋯-menyen hvis den åpnes under kamerasveipet, og to ⚑ tegnes oppå hverandre i samme periode.
- **Hvorfor:** dette skjer i første minutt, akkurat når spilleren skal lære.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [meny_land_07spill.jpg](bilder/meny_land_07spill.jpg), [meny_sm_09i.jpg](bilder/meny_sm_09i.jpg), [meny_land_11maal.jpg](bilder/meny_land_11maal.jpg), [meny_15_mer.jpg](bilder/meny_15_mer.jpg)
- **Forslag:** skjul hint når et kort eller en meny er åpen, og flytt stikkehintet under stikka når telefonen ligger.

### MENY-7 «Neste mål» vises på fem måter samtidig
- **Hvor:** Nivå 1, stående, vanskelighet Medium (standard).
- **Så:** «NESTE: KLATRE OPP PÅ KURVEN VED KNAGGENE · 0,6 m» i båndet, samme setning en gang til rett under, oransje pil, «MÅL OVER» og minikart. I tillegg versjon, stjerner, i og ⚑. Setningen sto fortsatt to ganger etter rundt 40 sekunder spilletid. På 360 punkter bredde kuttes den øverste med «…».
- **Hvorfor:** rundt den øverste tredelen av skjermen brukes til å si det samme, der spilleren skal se opp og finne veien.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [meny_50_hud30s.jpg](bilder/meny_50_hud30s.jpg), [meny_sm_07spill.jpg](bilder/meny_sm_07spill.jpg)
- **Forslag:** behold båndet og pila; fjern linja under, og flytt versjonen til innstillingene.

### MENY-8 Trykk på navnet på byggestedet åpner feilmelding
- **Hvor:** Byggeskolen, «1/16 Bro ☆☆☆» øverst.
- **Så:** ⚑-boksen kommer opp med «Gjelder: 1/16 Bro ·». Jeg ventet en liste over de 16 stedene. Jeg fant heller ingen slik liste i ⋯-menyen.
- **Hvorfor:** knappen ser ut som en velger. En spiller som vil tilbake til et sted med få stjerner, finner et skjema i stedet.
- **Alvor:** irriterer. **Sikkerhet:** sett selv, trykket med skript.
- **Bilde:** [meny_40_b_navn.jpg](bilder/meny_40_b_navn.jpg)
- **Forslag:** la knappen åpne en oversikt over alle 16 steder med stjerner.

### MENY-9 Eneste mal på første byggested koster 35 når budsjettet er 8
- **Hvor:** Byggeskolen sted 1, MALER.
- **Så:** «Fagverksbro, Kostnad 35» er eneste valg. Den legges rett inn, og det står «Kostnad 35 av 8». Raden øverst går likevel fra ingen til én stjerne før broen er prøvd.
- **Hvorfor:** en ny spiller som ber om hjelp, får en løsning som er fire ganger for dyr, og stjernen forvirrer.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [meny_40_b_maler.jpg](bilder/meny_40_b_maler.jpg), [meny_41_mal.jpg](bilder/meny_41_mal.jpg)
- **Forslag:** vis bare maler som passer budsjettet, ellers skjul MALER på stedet.

### MENY-10 Søket i innstillingene gir tom side og treffer lite
- **Så:** «mute», «skru av lyd», «farger», «stor tekst» og «finger» gir en tom side uten et ord om at det ikke var treff. Søker du på «kamera», står «Brett», «Start på nytt» og «Avslutt til meny» mellom treffene.
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [meny_09_sok_farger.jpg](bilder/meny_09_sok_farger.jpg), [meny_09_sok_kamera.jpg](bilder/meny_09_sok_kamera.jpg)
- **Forslag:** skriv «Ingen treff», legg til vanlige ord som «mute» og «skru av», og skjul knappene mens man søker.

### MENY-11 Små trykkflater
- **Så (under 44 punkter):** i og ⚑ i toppbåndet 32x32 med 6 punkter mellom, ⚑ på menyene 34x34, «mer» 50x32, ✕ Lukk 72x33, ÅPNE/LUKK ALLE 34 høye, stjernene i innstillingene 40x40. På målskjermen er PRØV IGJEN og TILBAKE TIL MENYEN 32 høye. ⋯ og ⚙ under spill er 42, altså nesten bra nok.
- **Hvorfor:** «mer» er eneste vei til resten av menyen, og den ser ut som en liten lenke. i og ⚑ er lette å forveksle med tommelen.
- **Alvor:** irriterer. **Sikkerhet:** målt på siden.
- **Bilde:** [meny_01_meny.jpg](bilder/meny_01_meny.jpg), [meny_26_maal.jpg](bilder/meny_26_maal.jpg)
- **Forslag:** 44 punkter som minstemål i den felles knappestilen, og «mer» som en vanlig grå knapp.

### MENY-12 Personverntekst nesten usynlig i innstillingene
- **Så:** «Sendes til utvikleren. Ikke skriv navn eller andre personopplysninger.» står med lysegrå skrift på nesten hvit bunn. Fargene er rgb(207,215,230) på hvitt, som gir rundt 1,4 til 1. Anbefalt er minst 4,5 til 1.
- **Alvor:** irriterer, men det er akkurat denne teksten som må kunne leses. **Sikkerhet:** sett selv og målt.
- **Bilde:** [meny_11_bunn.jpg](bilder/meny_11_bunn.jpg)
- **Forslag:** bruk den mørkegrå fargen resten av panelet har.

### MENY-13 Uklare valg i hovedmenyen og ulik stil
- **Så:**
  - Ny spiller ser START og «Nytt spill» som to gule knapper over hverandre. Trykker han på Nytt spill, får han velge vanskelighet; START velger Medium uten å si det.
  - «Slett og start nytt» er gul som AVBRYT, bare litt lysere. Uten lagret spill står det «ingenting slettes», og knappen heter likevel SLETT OG START NYTT.
  - Velg brett, Dukkehuset og Fortsett er tre veier til de samme ni nivåene.
  - «Tilbake» under spill betyr «gå til lagringspunktet og mist 10 poeng». I menyene betyr det forrige side. «Ting ↺» forklarer ikke seg selv.
  - Overskriftene i noen menyer er i kursiv skrift med seriffer, mens Dukkehuset og logoen har rund, moderne skrift. Innstillingene er hvite mens resten er mørkeblått. Store og små bokstaver blandes (Innstillinger, DUKKEHUSET).
- **Alvor:** irriterer. **Sikkerhet:** sett selv.
- **Bilde:** [meny_ark_a.jpg](bilder/meny_ark_a.jpg), [meny_ark_j.jpg](bilder/meny_ark_j.jpg), [meny_60_nytt.jpg](bilder/meny_60_nytt.jpg)
- **Forslag:** se under; kall knappen under spill «Lagringspunkt», og gi slett-knappen en rød kant.

## Forslag: enklere hovedmeny
1. **START** (senere **FORTSETT · Nivå 4**)
2. **ROMMENE** (Dukkehuset tar over for Velg brett; trykk på et rom for å spille det igjen og velge vanskelighet)
3. **BROENE** (Byggeskolen, Dagens bro og de fem brobrettene på ett sted)
4. En liten rad nederst: ⚙ og 🧸 Lekerom.

Fjern «mer». Nytt spill flyttes til innstillingene. Spillutvikling vises bare med tester-kode.

## Forslag: enklere innstillinger
Én side uten rulling i grupper, med korte navn (høyst tre–fire ord) og en liten grå forklaring under ved behov:
- **Språk**
- **Lyd:** alt av/på, musikk, lydstyrke
- **Vanskelighet**
- **Styring:** Rolig kamera eller Én tommel, kamerafart, gyro av/på, knappestørrelse, vibrasjon
- **Grafikk:** Fin eller Enkel
- **Fremgang:** kopier, lim inn, nytt spill, nullstill alt
- **Om:** personvern, si fra om en feil, versjon

Nederst én knapp «Flere valg» som åpner dagens liste med søk. Da mister ingen noe, og Rune og testerne beholder alt.

## 3. Det som er bra
1. **Første skjerm:** én setning, én START. Ingen konto, ingen valg først.
2. **Dukkehuset:** ni rom som lyser opp ett for ett, tydelig «NESTE», store knapper, fungerer fint også liggende. Dette bør være hovedmenyen.
3. **Målskjermen stående:** sier hva som mangler («10 av 10 smuler for tre stjerner») og har ett tydelig hovedvalg.
4. **Byggeskjermen:** store verktøyknapper, tydelig PRØV, hånd som viser hva du skal gjøre, og låst sted forklarer seg selv («Bestå Bro for å åpne Trapp»). Alt får plass på 360x640 og liggende.
5. **Trygt å avslutte:** «Fremgang lagret» på menyen, og en rute som viser hva som slettes og beholdes før nytt spill. ⚑-boksen lukkes når man trykker utenfor.
6. **Personvernsiden** er kort og lett å lese, og statistikken er av fra start.

## 4. Spørsmål til eieren
1. Skal vanlige spillere kunne melde feil i spillet, eller bare testere med kode?
2. Er Bygg 1–5 og Runde 2 tenkt som en del av spillet som gis ut? Er de gjemt med vilje?
3. Hvilke av de 177 valgene har noen andre enn deg faktisk endret?
4. Skal engelsk være med fra første dag? Da bør språket også følge telefonen (det har jeg ikke prøvd).
5. Hvor skal en spiller uten tester-kode henvende seg om personvern og sletting?

## 5. Hva jeg ikke fikk prøvd
- Ekte telefon: hakket øverst, linja nederst på iPhone, tastaturet over tekstfeltene, og om knappene treffes godt med tommelen.
- Lyd, stemme og flyt i bildet.
- Menyene med tester-kode (Mine brett, Lag brett fra bilder, svar i RETTELSER) og selve sendingen av meldinger.
- Ekte målgang etter en hel runde. Målskjermen er sett etter at jeg flyttet Tiny.
- Resultatarket etter at en bro har holdt alle rundene, og alle byggestedene utenom 1, 4 og 6.
- Alle 177 valgene ett for ett, og PC-versjonen.
- Skjermleser og stor skrift på telefonen.

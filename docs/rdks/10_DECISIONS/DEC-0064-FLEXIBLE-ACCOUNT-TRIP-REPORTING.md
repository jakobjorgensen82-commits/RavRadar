# DEC-0064: Fleksibel kontoindberetning uden falske vejrdata eller dobbeltlagring

## Tillæg 2026-10-20 — selvrapportering er ikke samtykke eller vejrautenticitet

Den lokale 585-kandidat mærker nye almindelige ture og nye manuelle kontoindberetninger `self-reported` gennem de normale producenter og validatorer. Markøren beskriver indberetningsoprindelse alene; den udsteder ikke samtykke, ægte historisk snapshot, statistikpolicy eller modelautoritet. Fravær på gamle payloads forbliver fysisk fravær, og gamle payloadhashes/originaler omskrives ikke. `unknown` og `synthetic-test` beholder deres afgrænsning. Manuel efterregistrerings valg af tid, manglende historisk snapshot, `calibration_eligible=false`, dataminimering og ejeradgang ændres ikke af dette tillæg.

Den samme normale 585-levering skal opdatere og verificere den eksisterende Worker på uændret D1-schema med aggregate eksplicit OFF før de tre Edge-funktioner og den offentlige klient. 004/005-installation og statistikrelease er særskilte og følger ikke med. Den private positive producent→lagret original→job→consumer→charge-prøve er lokal evidens, ikke hosted drift eller anonym offentlig statistik. Pseudonymisering er ikke anonymisering; fravalg, testdata og ejersletning skal respekteres. Rollover/hosted kontrol og automatisk retention er åbne; automatisk sletning aktiveres ikke uden den manglende mailafsender til det aftalte varsel. 585 er ikke installeret eller offentligt bevist. De oprindelige krav og historiske kvitteringer nedenfor bevares for deres eget scope. Se håndbog 89.259.

21. oktober: En særskilt privat `TARGET_TESTED`-kandidat lukker leveringskalderens manglende 005-trin. Det eksisterende `allow_004` beholder sit omfang; nyt `allow_005` er eksplicit false som standard. Kun kontrol0 kan modtage hver godkendt DDL én gang efter eksakt 001/002/003-kontrol og den uændrede 004-policy. Fravær, kun 004, hele 004+005, ændret schema og statistikobjekter på de øvrige ni shards skelnes. Ukendt skriveudfald stopper uden gentagelse; Worker-reparation kan ikke gentage DDL. Alle gamle SQL-bytes, lifetime-budgettet og aggregate OFF bevares.

Fire valgte normale mål består på Node22.23.3 i en privat Git-LF-kildehost; begge JavaScript-syntakskontroller består. YAML-formatkontrollen er ikke gennemført, fordi den lokale Python mangler PyYAML. Dette er ikke samlet kildekontrol, D1-installation, faktisk netværks-/DDL-fejlgenopretning eller produktionslevering. 004/005 er fortsat uinstallerede. Faktisk Worker-/Free-CPU og hukommelse, anonymitet og gentagne rapporters spor, tur-/vejroprindelse samt statistikrelease er fortsat åbne; pseudonymer eller `self-reported` lukker ikke disse krav. Ingen automatisk retention eller mailafsender aktiveres. Se håndbog 89.260; aktuel vejrstatus ændres ikke her.

**Status:** PRODUKTIONSVERIFICERET

**Dato:** 2026-08-23

**Scorepåvirkning:** Nej. Ændringen indsamler bedre brugerobservationer, men ændrer ikke RavScore, Candidate G eller den aktive `20/50/30`-profil.

## Beslutning

En indlogget bruger kan under kontoen vælge **Indberet tur eller fund** uden først at have startet en tur i RavRadar. Kontoindberetningen bruger de samme spørgsmål om jagtform, faktisk område, kyststrækning, søgegrundighed og fund eller intet fund som den almindelige afslutning af en startet tur.

Brugeren vælger selv turens korrekte startdato, starttid og varighed. Dato og klokkeslæt må ikke være forudfyldt, så rapporten kan ikke indsendes, før brugeren aktivt har valgt dem. RavRadar gemmer den valgte start, den beregnede afslutning og turens midtpunkt. En efterregistrering må aldrig få vejr eller RavScore fra indberetningstidspunktet, fordi det ville beskrive den forkerte situation.

Den offentlige klient kan ikke sikkert genskabe et vilkårligt historisk vejr- og scoresnapshot. Derfor gemmes kontoindberetningen i den eksisterende `observations`-tabel med schema 1, tomme forecast-/snapshotfelter, `calibration_eligible=false` og entydige kvalitetsmarkører for manuel efterregistrering og manglende historisk snapshot. Rapporten er fortsat nyttig som brugerens erfaring og som grundlag for en senere kontrolleret sammenstilling med historiske data, men den må ikke bruges direkte til at justere scoreregler.

Den lokale sandsynlighedsberegning må heller ikke medtage en observation, når `calibration_eligible=false`. Historiske rækker uden dette nyere felt bevarer deres hidtidige adfærd; det er kun udtrykkeligt uegnede rækker, der sorteres fra.

Der oprettes ingen ny Supabase-tabel, ekstra serverrække eller særskilt fundkopi. Samme række er både brugerens private logpost og det dataminimerede observationsgrundlag. `user_id` bruges fortsat kun til ejerens private RLS-adgang og må ikke bruges i modelanalyse.

Det afhængige valg af zone og kyststrækning genbruges i begge rapportveje. En kyststrækning må kun gemmes, når den tilhører den valgte zone. GPS-spor, rute, præcis position, fri tekst og billeder indsamles ikke.

Når en startet tur afsluttes, har brugeren tre ærlige valg:

- **Indsend tur** gemmer den komplette rapport.
- **Svar senere** lukker formularen og bevarer den aktive tur lokalt.
- **Afslut uden at indberette** kræver bekræftelse og rydder kun den lokale aktive tur. Der oprettes ingen lokal observationspost, outboxpost eller Supabase-række.

## Forhold til aktive ture

En tur, som er startet i RavRadar, beholder DEC-0042's schema-2-kontrakt og det faktiske vejr-/scoresnapshot fra turens start. Kontoens efterregistrering er en særskilt indgang til samme `observations`-tabel, men den må ikke foregive at have et sådant snapshot.

## Kontrolkrav

- Kontrakttest skal låse brugerens valgte tid, afvisning af fremtidig afslutning, zone→kyststrækning og tomme vejr-/scorefelter.
- Servicetesten skal låse samme `observations`-endpoint, eksisterende klient-id-deduplikering, indlogget ejer og `calibration_eligible=false`.
- Den direkte sandsynlighedsberegning skal bevise, at rækker med `calibration_eligible=false` hverken ændrer stikprøvestørrelse eller resultat.
- Fravalgstesten skal bevise, at den aktive lokale tur ryddes, og at nul observations-/outbox-/serverposter oprettes.
- Den fælles formular og de forståelige danske forklaringer skal være kontraktlåst.
- En rigtig autentificeret indsendelse må kun udføres som en bevidst interaktiv ejerprøve, fordi den opretter en virkelig Supabase-række.

## Testomfang

Under udvikling køres kun de målrettede tests for denne kontrakt samt nødvendige versions- og RDKS-kontroller. Den fulde `validate:source` skal bestå én gang på PR'ens eksakte head i GitHub. Fuld produktionsvalidering og releasegate køres først i den faktiske produktionskæde, som bygger det nye artifact.

## Uændrede grænser

- Candidate G, `20/50/30`, scorelogik, vejrdata og profilvalg ændres ikke.
- Der ændres ingen geometri, land-/vandpunkter, artifact, protected-dirty-data eller private cachedata.
- Der tilføjes ingen ny Supabase-tabel eller særskilt tur-/fundrække. DEC-0065/4.0.266 tilføjer den manglende eksisterende kontraktkolonne `data_quality_flags`, som denne beslutning allerede krævede, uden at ændre eller slette observationer.

## Produktionsbevis

PR #111 bestod exact-head `32658661075` og blev merged som `cb7d2232`. Produktion `32658724861` bestod frisk vejr, fuld validering, releasegate, Supabase og Pages. Live `rr-20260823184330-210` er version 4.0.265 på 210 zoner og 673 kystdele. Den målrettede, ikke-dataskrivende livekontrol bekræfter den udgivne efterregistreringsformular, dens krævede selvvalgte dato og tid uden forudfyldning samt **Afslut uden at indberette**.

Den efterfølgende interaktive ejerprøve viste, at den autentificerede upload og turlog ikke var omfattet af dette produktionsbevis: den aktive tabel manglede `data_quality_flags` og ejerens SELECT-policy. DEC-0065/4.0.266 er den bindende produktionskorrektion. Formular- og fravalgskontrakten ovenfor består uændret.

## Tillæg 2026-11-25 — markering af testture

Manuelle indberetninger kan mærkes som testture i den eksisterende turlog. Markeringen er frivillig og som udgangspunkt slået fra. Den gemmes med turen og bevares ved genforsøg. Ture med den eksisterende oprindelsesmarkør vises som »Testtur« i den personlige turlog og filtreres fra den samlede statistik. Ældre umærkede ture skal ikke ommærkes ud fra gæt. Statistikfunktionen har fortsat sin egen kvalifikation og aktivering. Den normale kildekontrol vælger de eksisterende prøver af turlog og gemmekvitteringer for denne dialog.

Den offentlige app bruger nye cacheadresser fra forsiden til konto- og turdialogerne i samme appversion. Indberetning fra kontoen og almindelig turstart og -afslutning henter det samme turdialogmodul. Browseren kan derfor hente ændringen, selv om den har gemt de tidligere 4.0.603-moduler.

Den eksisterende kortprøve af cacheidentiteten kontrollerer appversionen samt udgaverne af transport og kort. Prøven af den nye turlogadresse efterprøver, at en tidligere cache ikke leverer den gamle formular.

## Tillæg 2026-11-29 — prognosebevis til nye private statistikjob

Et nyt privat statistikjob fastholder kravet om verificeret prognosematch ved oprettelsen. Kun et match, som serveren har registreret før jobbets oprindelige skæringsdato, kan bidrage. Beviset gælder den offentliggjorte prognoses værdier ved turstart. En national advarsel om kildealder eller opbygning af historik udelukker ikke i sig selv et præcist match til de fire viste vejrdata for kystdelen. Kystdelens egen score skal fortsat have fuld historik og en verificeret binding. Sted, faktisk vejr under turen og fund forbliver brugerens indberetning. De oprindelige advarsler bevares, og RavScores kalibreringsregler gælder fortsat.

Eksisterende jobs og gemte rapporter beholder deres oprindelige regler. Månedsnøglen, samtykke, udelukkelse af testture, sletning og det fælles privatlivsbudget gælder fortsat. Det samme gælder kravet om højst ét bidrag per konto per måned. Den private installation udgiver den eksisterende turlogfunktion med indsamling slået fra og genlæser tilstanden. Aktiveringsforløbet genlæser prognosebevisfeltet i alle ti databaser før det åbner for behandling.

Den målrettede lokale afprøvning omfatter gemning af jobbets krav, genoptagelse, genlæsning og afvisning af bevis ved eller efter skæringsdatoen. Indsamling og statistik er fortsat slået fra i drift. Installation, gendannelse og måling under Cloudflare Free afventer verifikation.

En særskilt lokal driftsrettelse føjer `witness-on` og `witness-off` til det eksisterende private workflow. Bekræftelsesfeltet skal matche den valgte handling. Handlingen kræver aktuel kildekontrol, samme `main`, begge driftslåse, eksakt 004–007, 008 på alle ti lagre, aktiv D1 og bekræftet Worker-OFF. Det eksisterende Supabase-projekt og token ændrer kun `TRIP_FORECAST_WITNESS_ENABLED`. Den normale Edge-genlæsning skal vise den ønskede tilstand. Hvis den allerede står der, udføres ingen skrivning. Et uafklaret svar på skrivning giver en fejl og ingen automatisk gentagelse. En senere kørsel starter med en frisk tilstandslæsning. Indsamling er fortsat slået fra som standard, og aggregering og eksport berøres ikke af de to handlinger.

Efter den normale turlogs bekræftede gemning kan browseren sende to tur-id’er til kontrollen. Serveren genlæser den aktuelle præference, den præcise nyligt gemte tur og den udgivne prognose. Den aktuelle præference kontrolleres igen før skrivning. En tur kan kun få et bevis én gang, inden for to minutter efter gemning og mens samme prognose stadig er aktiv. Ved kontoskift, sletning, manglende match eller et afbrudt opslag bevarer turens gemning sin egen status. Prøveture og indberetninger fra andre klienter uden kaldet bidrager ikke. Installation, driftstilstande og et match gennem en autentisk tur skal fortsat bekræftes. Den eksisterende turmodtagelse og de udstedte RavScore-bindinger anvendes videre.

Før turlageret modtager et match, skal de to præferenceopslag vise samme kilde og revisionsnummer. Et fravalg efterfulgt af et nyt tilvalg under prognoseopslaget standser derfor den igangværende kontrol. Statistikjobbet kontrollerer fortsat de aktuelle præferencer særskilt.

Når prognosekontrollen er slået fra, afsluttes dens særskilte kald uden loginopslag, kvotetræk eller databaselæsning. Ved aktivering bruger kaldet sin egen grænse på højst 24 godkendte anmodninger pr. UTC-døgn, også når en tur viser sig at skulle springes over. Grænsen kontrolleres før præferenceopslag, turlæsning og prognosehentning. Turloggens normale kvote bruges ikke. En særskilt kvittering gives kun til den indloggede ejer, når turlageret har bekræftet, at det gemte det præcise prognosematch. Kvitteringen indeholder hverken turdata eller ejeroplysninger.

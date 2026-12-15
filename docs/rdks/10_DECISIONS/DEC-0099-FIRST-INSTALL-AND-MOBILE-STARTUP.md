# DEC-0099 – Én prioriteret mobilopstart og let første service-worker-installation

- **Status:** Produktions- og fysisk verificeret i 4.0.303.
- **Dato:** 2026-08-28
- **Erstatter:** 4.0.302's parallelle manifest-/conditions-start.
- **Bevarer:** DEC-0098's historikretur og DEC-0092/0093's kompakte, indholdsadresserede startdata.

## Evidens

4.0.301 var funktionel på ejerens iPhone, inklusive retur via RavRadar-knappen på **Om RavRadar**, men første indlæsning tog cirka 14 sekunder. 4.0.302 paralleliserede kort-/kystprojektion med manifest og prognosestart. PR #207, exact-head og produktion var grønne på desktop, men fysisk iPhone Safari blev markant langsommere: cirka 30 sekunder koldt, 7–8 sekunder varmt og langsom første åbning af **Om RavRadar**. 4.0.302 er derfor fysisk afvist trods grøn CI.

Service workerens første installation kunne samtidig konkurrere med den synlige opstart ved at forhåndshente kortfilen og store Om-billeder. Når `clients.claim()` gav den nye worker kontrol, udløste den generelle `controllerchange`-handler desuden en fuld genindlæsning, selv om det blot var første installation.

## Beslutning

1. Den offentlige start bruger igen den dokumenterede sekvens: zoner/kystprojektion, dernæst frisk manifest og til sidst den eksakt manifestbundne startpakke. De store detaljedata forbliver behovsstyrede.
2. Første `controllerchange`, hvor en hidtil ukontrolleret side blot overtages af den nyinstallerede worker, må ikke genindlæse siden. En senere reel workeropdatering på en allerede kontrolleret side genindlæser fortsat højst én gang.
3. Første service-worker-installation må ikke forhåndshente den store kortfil eller Om-sidens responsive billeder. De hentes og cachelagres fortsat, når siden faktisk bruger dem.
4. Om-returen fra DEC-0098 bevares. Ingen timer, watchdog, nonce-navigation eller mobil hard reload genindføres.
5. Grøn desktop-CI er ikke fysisk mobilbevis. Kold og varm iPhone Safari samt den interne Om-retur skal godkendes af ejeren, før problemet lukkes.

## Produktionsbevis

PR #209 bestod exact-head `33178940206`/job `98874825239` på commit `23940e21` og blev merged som `19886fc0`. Produktion `33179036658`, build `98875217073` og Pages `98877901727` bestod central hydrering, frisk vejr/proveniens, fuld validering, releasegate, artifact og deploy. Offentlig 4.0.303 viste 210 interaktive zoner, fem **Bedste områder** og fem resultater på alle fem prognosedage; varm isoleret desktopstart var cirka 1,6 sekunder, første Om-åbning cirka 0,9 sekund og retur cirka 1,7 sekunder.

Ejeren bekræftede derefter korrekt version og fungerende Om-retur på fysisk iPhone Safari. Både kold og varm start tog 4–5 sekunder mod 4.0.302's cirka 30 sekunder koldt og 7–8 sekunder varmt. Kravet i punkt 5 er dermed opfyldt.

## Afviste alternativer

- Fortsat parallel opstart er afvist af den konkrete iPhone-latenstid.
- Endnu en automatisk reload eller timeout er afvist, fordi tidligere forsøg gjorde en færdig side langsommere eller tom.
- Kunstig opvarmning, privat payloadinspektion eller ændring af data/geografi er uden for problemet og forbudt.

## Grænser

Ændringen påvirker kun offentlig opstartsorkestrering og service-worker-cache. Candidate G, RavScore, vejr, prognoseværdier, sortering, konto-/turdata, assistent, privatliv, geometri og land-/vandpunkter er uændrede. Geodatafiler må kun få topversion 4.0.303. Sibirien forbliver privat staged og uaktiveret.

## Tillæg 14. december 2026 — genoptag en afbrudt opstart

En frisk browser fik tomme HTTP 200-svar for fire nødvendige, offentlige RavScore-moduler og stoppede før første prognoselæsning. Den almindelige første worker-overtagelse fortsætter uden automatisk genindlæsning. Hvis appens modulindlæsning allerede er gået i stå med en fejl, må forsiden vente højst fem sekunder på, at den præcist forventede service worker får kontrol. Fejlede moduler ligger i sidens modulregister, så den afbrudte start må genindlæses én gang per fane og workeradresse. Hvis en ældre worker stadig kontrollerer siden, kan den afbrudte opstart bede den præcist forventede ventende worker om at aktivere. Genindlæsning afventer fortsat kontrol fra den nye worker.

Kun på et tomt JavaScript-svar for de fire afgrænsede adresser henter workeren en enkelt fælles, SHA-256-bundet reserve. Filen består af en nulbyte efterfulgt af de fire originale, publicerede modulers byteintervaller i samme rækkefølge som i service-workerens tabel. Prøven af den normale browservej kontrollerer kopien mod kildefilerne, og prøven af Pages-pakken kontrollerer dens kontrolsum. En tom eller beskadiget kopi forbliver afvist, og brugerfladen viser en indlæsningsfejl, hvis opstarten fortsat svigter. Model- og prognosebindingerne håndhæves fortsat i de samme moduler.

Versionsparametre og ukomprimerede læseforsøg blev fravalgt som eneste reserve, fordi de ikke kunne genskabe alle fire filer ved måling. Resultatet er afprøvet lokalt. Offentlig udgivelse og fysisk mobilkontrol udestår.

## Tillæg 14. december 2026 — genopretning før opdateringsmodulet

En efterfølgende frisk browser viste, at HTTP 200 uden indhold også rammer bootstrapens lagerbeskyttelse og kortfanernes tekster. Den tidligere reserve med fire RavScore-filer kan ikke alene genoprette et stop før opdateringsmodulet. Bootstrap indlæser de samme otte moduler sideløbende med dynamiske importer og tjekker, at de særskilte offentlige tekster er tilgængelige. Om nødvendigt registrerer bootstrap den præcist forventede service worker og genindlæser én gang efter kontrol, også når opdateringsmodulet selv er utilgængeligt.

Den kontrolsumbundne reserve omfatter nu seks filer. Andre allerede efterspurgte offentlige programfiler kan få højst to genlæsninger efter et tomt HTTP 200-svar. Genlæsningen bevarer origin, den afkodede filsti og query og accepterer højst to MiB ikke-tomt JavaScript fra et fuldt HTTP 200-svar uden redirect. De seks kendte filer skal også matche deres egne SHA-256-værdier, hvis de læses fra en tilsvarende adresse. Workeren leverer genvundne bytes under den oprindelige programadresse og lader browseren gemme den gyldige kopi færdig, efter at programmet igen kan indlæses. En sund start henter ingen reserve eller alternativ adresse. Den offentlige kontrol af prognosefiler har sit eget forløb og sin egen evidens.

## 14. december — kortets første start og genindlæsning

Efter færdig lokal lagerbeskyttelse kan bootstrap begynde én frisk læsning af det offentlige manifest, mens appens moduler indlæses. Appen bruger den samme læsning. Et mislykket forspring lader det ordinære manifestkald prøve som hidtil. Nyt besøg, senere vejrfornyelse og admin har stadig en frisk læsning.

Ingen kort-, kyst- eller prognosefil hentes fra en ubekræftet generation. Kortets eksakte byte-, SHA-, zone- og modelkontroller består. Workeren respekterer den eksisterende browsercache for zoneregisteret, når både datasæt og hash er angivet. Hvis den første læsning af registret fejler, genlæses samme adresse én gang fra netværket med samme kontrol af filstørrelse og hash. Ikke-adresserede registre og manifest læses som hidtil fra netværket. Ingen ny vedvarende cache indføres.

## 15. december — hent kortets registre tidligere

Forsiden starter zoneregistret og kystdelspakken, så snart det aktuelle prognosemanifest er kontrolleret. Kortet genbruger den samme læsning og kontrollerer fortsat indholdet mod manifestet. Når en senere prognose peger på præcis samme register, kan browseren genbruge de samme bytes. Hvis første læsning fejler, genlæses den samme adresse én gang med samme kontrol af størrelse og SHA-256.

Det tidlige registerkald bruges kun til den kompakte offentlige startvisning. Den normale kalder overtager læsningen, når den har det samme manifestobjekt. Der gemmes ingen ekstra workerkopi af registrene. Ny kontrolsum giver en ny cacheadresse. En tidligere aktiv service worker behandler den nye adresse som en frisk læsning og kan derfor også genlæse et forkert eller tomt svar. Et eventuelt datasætfelt i registret og modelbindingen kontrolleres fortsat. Oplysninger fra selve prognosen bruger fortsat dens egen datageneration.

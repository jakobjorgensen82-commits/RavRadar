## 10. december — samme verificerede PR-grundlag i den fulde kildekontrol

I #2083 kom en allerede leveret backupændring med i den fulde kontrol, fordi hændelsen stadig nævnte den gamle base. Backupprøven tog 39 sekunder. En gammel base kan også overse, at den aktuelle PR ændrer en fil tilbage til dens gamle indhold. Når planlæggeren har verificeret første forælder til GitHubs faktiske merge-commit, bruger den fulde plan og dens udførelse dette anker. Driveren genberegner den entydige fælles forfader til testens eksakte head, kontrollerer forælderen mod main og bruger hændelsens grundlag ved manglende eller modstridende evidens. [Kildekontrol #2083](https://github.com/jakobjorgensen82-commits/RavRadar/actions/runs/48550722402)

## 5. december — registrér selvstændige Python-prøver i kildedriveren

De to DMI-prøver for checkpoints og bølgeopstart køres fortsat som hele Python-filer, når deres egen kilde ændres. Registreringen ligger i kildedriveren. Ændringer af denne liste følger driverens eksisterende kontrol. Grupperede prøver, ukendte filer og ændringer af den målrettede kontrolplan følger deres hidtidige kontrol. I #1986 valgte registrering i den delte plan otte kontroller. Den selvstændige PostgreSQL-bevisprøve var allerede påkrævet, og de syv øvrige tog 9 minutter og 19 sekunder tilsammen. Den nye tidsgevinst skal måles ved en senere GitHub-levering.

## 4. december — vis hvorfor kildekontrollen vælger den fulde vej

Kildekontrollen får en kort årsagslinje, når den aktuelle eller samlede ændring afvises af den målrettede plan. Den viser kun planens faste årsagskategori. Den hidtidige kvalifikationsgrænse og de normale kontroller består. GitHub-kvalifikation afventer.

## 4. december — kortere kontrol for et afgrænset skift i kildeproducenten

En ændring af kildeproducenten kan bruge de samme seks eksisterende prøver som en afgrænset ændring af bevislæseren. Det gælder producentfilen med dens egne præcise prøver og Markdown-noter. Den gennemgående prøve af producent, modtager og kvalificeret baseline består. Den selvstændige prøve af PostgreSQL-kvitteringer og den selvstændige baselineprøve vælges bredt ved ændringer i de fælles filer, de to ender samtidig, workflowet eller øvrige kildefiler. De to prøver tog samlet 2 minutter og 38 sekunder i #1932. Datakrav og uafhængig gennemgang består. Faktisk tidsbesparelse afventer en sammenlignelig GitHub-kørsel. [Kørsel #1932](https://github.com/jakobjorgensen82-commits/RavRadar/actions/runs/46951942076/job/143715432835)

## 2. december – afgræns kontrollen for selve bevislæseren

I den beståede kildekørsel #1932 brugte de selvstændige prøver af baseline og PostgreSQL-kvitteringer samlet cirka 2 minutter og 38 sekunder på uændrede moduler. Den lokale ændring lader en rettelse af bevislæseren med dens egne prøver og eventuelle Markdown-noter bruge de eksisterende integrations-, læser- og kontrolprøver. Hvis producenten, kvitteringsformatet, workflowet eller øvrige kildefiler berøres, beholder den eksisterende kontrol sit bredere omfang. Den verificerede baseline indlæses stadig gennem det normale bevisforløb. GitHub-kvalifikation og den næste sammenlignelige leveringsmåling afventer. [Kørsel #1932](https://github.com/jakobjorgensen82-commits/RavRadar/actions/runs/46951942076/job/143715432835)

## 26. november – brug pull request-kørslens faktiske grundlag

GitHubs metadata for et allerede åbent pull request kan vise hovedgrenen, som den så ud ved oprettelsen. I #1762 fik det den normale kildeplan til at medtage allerede leverede SQL- og vejrændringer. Den målrettede kildekontrol skal i stedet bruge første forælder til den merge-commit, GitHub har givet det konkrete job. Anden forælder skal være det præcise pull request-head. Den afsluttende genlæsning skal stadig finde den samme merge-commit, og leveringskontrollen skal stadig genkende dens faktiske base i den leverede historik.

Råcachekontrollen bevarer sin egen positive verifikation af workflowet. Ændringen af kildeplanens grundlag giver ingen adgang til råcachen.

## 26. november – ændret produktion af PostgreSQL-kvitteringen

Ændres koden, der faktisk kører PostgreSQL-prøven og skriver kvitteringen, kræver den almindelige kildekontrol én ny udførelse af prøven. En prøvekørsel af læseren kan stadig gå den korte vej. Uændrede SQL- og modelinput dokumenteres stadig som uændrede. Når den første faktiske udførelse på den nye kode er verificeret, kan efterfølgende ændringer måles mod det nye kildegrundlag. De tidligere kvitteringer bevarer deres form og betydning.

### Fremadrettet genbrug af den målte 601-PostgreSQL-fase

Den lokale efterfølger kan afgive en særskilt REUSED-V2-kvittering for en tidligere faktisk EXECUTED-V2-fase. V1 og den oprindelige kvittering ændres ikke. Genbrug kræver samme komplette SQL-/native-/modelinput, pakkeresolution, frosne Git-ankre og observerede runtime samt samme almindelige producentfil med samme Git-mode. Den eksisterende begrænsede origin-/historiklæser binder den oprindelige kørsel, forsøg, job og artifact og genlæser friske identiteter. Senere negativ, ændret eller ukendt evidens vælger den normale SQL-prøve. En genbrugslocator må kun føre tilbage til faktisk udførelse og bliver ikke selv en ny SQL-origin.

Producentens egen første ændringskvalifikation udfører fortsat SQL. Lokale syntetiske transport-, input- og decoderprøver er ikke faktisk PostgreSQL, GitHub-genbrug eller produktionsbevis. Relevante kildeprøver og den øvrige FULL-vej bevares.

Når inputtet omfatter de 82 SQL-filer med migration `20261126152500`, kræver genbrug en faktisk udført V2-kvittering med migrationens præcise SHA-256 og den særskilte kontrol af katalog, databevarelse og CAS. Den første udførelse med den samlede producent leverer dette bevis til senere kompatible kørsler.

## 24. november – Candidate G-prøver ud af den almindelige kildekontrol

Candidate G er pensioneret som offentligt rollbackvalg efter DEC-0213. Den isolerede rollback-prøve brugte 8 min. 46 sek. i GitHub-kørslen til #1054 og 12 min. 35 sek. til #1053. Den lokale efterfølger fjerner de to direkte Candidate G-kald fra den almindelige fulde PR-kontrol. Prøverne kan fortsat køres med `npm run test:candidate-g-operational-rollback`. Tidligere kvitteringer læses efter den arbejdsgang, der faktisk kørte, og den aktuelle kildekontrol og den almindelige produktionskontrol skal fortsat bestås. Gevinsten måles igen på den nye arbejdsgang.

## 23. november – historisk nationalprøve ud af den almindelige kildekontrol

Den fastfrosne nationalprøve for 584 køres særskilt, når den præcise historiske undersøgelse kræver den. Den almindelige fulde PR-kontrol bevarer den aktuelle kildekontrol, den native PostgreSQL-prøve og de nuværende Copernicus- og DMI-mål. Kildelæseren binder den faktisk kørte workflowform til GitHubs job og de to artefakter. Gamle kvitteringer beholder deres historiske status. Nye kvitteringer viser, at den historiske prøve er udeladt.

Bekræft den nye vej gennem én almindelig fuld GitHub-kontrol og efterfølgende genbrug i en egnet målrettet rettelse. Prøven af den aktuelle prognose sker ved almindelig produktion.

## 23. november – den selvstændige kontoskemaprøve

En ændring i den eksisterende kontoskemaprøve vælger prøvens egen Node-kommando i den normale kildeplan. Den skal være en ændring af en eksisterende almindelig fil og indgår fortsat i kontrolgennemgangen. Ændringer i de faktiske PostgreSQL-input, herunder katalogverifikatoren, følger fortsat PostgreSQL-kontrollen. Den lokale plan er et valg af prøver. Tidsbesparelsen kræver en faktisk målrettet GitHub-kørsel.

## 22. november – offentlig Pages-kontrol og ejerprøver

Den eksisterende Pages-prøve har to afgrænsede indgange til offentlig artifactverifikation og ejerens afslutning og genoptagelse. Den brede Pages-ejer kører begge sæt med alle deres hidtidige positive og negative tilfælde. Standardindgangen bevarer hele forløbet. Ændring af den offentlige verifier vælger artifactprøverne og den eksisterende ægte delingsprojektion. Transportens og ejerhjælpernes snævre valg bevarer deres hidtidige ansvar. Hver kommando beholder sin normale tidsgrænse, og ændring af planlæggeren kræver de eksisterende kontrolmål og uafhængig gennemgang.

## 22. november – test af planlægning af vejrfelter

Den eksisterende weatherScalarPlanning-ejer omfatter runtimeprøven og Copernicus-prøven af det byteverificerede indeks. Den separate hele wireup-prøve bevarer sin normale Copernicus-klargøring. Området deler updaterens eksisterende fire-fils runtimekommando og kører hele indeksprøven. Den fælles kommandoliste kører hver berørt prøve én gang.

Ændringen af planlæggeren kræver de fire eksisterende kontrolmål og uafhængig gennemgang. Ændrede beskyttede input og ukendte stier sendes til den relevante fulde kontrol. Kildekvalifikation og faktisk vejrvirkning dokumenteres særskilt.

## 22. november — bevist uudført PostgreSQL i grøn CURRENT-kontrol

Den normale after599-genbrugslæser må passere et nyere, faktisk grønt CURRENT-forløb, når den fælles normale workflow-/stepformslæser beviser udført relevant kildekontrol samt legitimt sprunget PostgreSQL og native-upload. Det er ingen ny SQL-origin: den autentiske EXECUTED-fase, input, runtime, artifact og friske identiteter skal fortsat kvalificeres. Rød eller ukendt relevant source-/PostgreSQL-fase, blandet stepform og identitetsafvigelse giver fortsat faktisk SQL. Et senere grønt CURRENT-forløb ophæver ikke en sådan tidligere afvisning. Lokale syntetiske prøver er ikke hosted kvalifikation.

## 22. november — præcis læsekobling i Pages-transporten

Den eksisterende transportkontrol med fire hele Pages-mål dækker også det ene additive `readPublicTarget: readPublic`-kald i den normale CLI. Den rigtige Gitbygger skal bevise, at dette er hele ændringen i en eksisterende almindelig CLI-fil; en sti eller prøveflag er ikke bevis. Andre ændringer i ejer, læser, verifier, lagring eller workflow beholder deres normale bredere kontrol. Kravet om uafhængig ROOT-kontrol består. Katalogvalg er ikke et bestået mål eller produktionsaccept.

## Drift frem for brede historiske kontrolkrav

Standardkildekontrollen består nu af otte faste kommandoer og de relevante hele prøver for de faktisk ændrede funktioner. Den eksisterende CURRENT-fortegnelse vælger disse fra den faktiske Git-diff; kun bytebeviste rene versionsskift fritages for en særskilt funktionsprøve. Et ukendt testansvar bliver tydeligt afvist frem for automatisk at starte 82 historiske kommandoer. Den store samlede601-ændring kan derfor stadig vælge væsentligt flere end otte mål; en lille delingsændring vælger tre relevante ekstra mål. Der påstås ingen historisk blanketudførelse eller SQL-kvalifikation fra denne kerne. Eksisterende native- og nationalfaser bevarer deres eget faktiske bevis. Den aktuelle pakkelæser kræver relevante entrypoints og bindinger, mens historiske whole-map-prøver bruger deres eget autentiske gamle input.

GitHubs trin til installation af afhængigheder starter ikke længere de otte kontrolprogrammer som en fast blok. Relevante prøver vælges i selve kildekontrollen. Den aktuelle læser kontrollerer PR-jobbets adgang, rækkefølge og beviser direkte. Historiske prøver beholder deres eget workflow. Den tidligere faste 480-sekunders prøve i installationstrinnet er erstattet af denne ændring. Den nye kode kræver sin egen GitHub-kontrol. Kildekontrollen bruger nu de fem assistentprøvers udstedte aktuelle tilstand. Den daterede fejllogprøve hører kun til sin egen læser. Pages-prøven bruger samme kvalificerede kilde til den positive genoptagelse, mens afvisning af afvigende input bevares.

App-ejet offentlig hjælp besvarer generelle høj-/lavvandsspørgsmål, offentlig ophavsmand og Facebook-gruppe, begynderhjælp og uklare sammensatte navne. Hele praktiske spørgsmål om ravkese på stranden kan også omfatte almindelige forholdsregler; de sammensættes af eksisterende godkendte udstyrs- og strandtekster. Hele spørgsmålet skal være dækket. Private oplysninger, ukendte tillæg, lokale tid-/stedspørgsmål og fundgarantier bliver ikke klippet væk. Den normale AI-vej og prognoserangering bevares. Dette ændrer ingen numerisk model eller SQL og er ikke en påstand om samlet ekstern AI-kvalitet.

Præcis samlet kildekvalifikation og faktisk levering er fortsat åbne. Alle fem mål og sikker Free bevares; automatisk retention, gendannelse og målt kontoforbrug skal fortsat verificeres gennem deres normale forløb.

## Forberedt driftsforenkling og sammenhængende arkividentitet

Den forberedte normale produktionskontrol undersøger den faktisk nye vejrpakke med ti artifactkommandoer og én versionskontrol i stedet for 55 og tre kommandoer. Den bevarer data, vejrhelbred, kyst- og zoneplan, geometri, offentlig deterministisk projektion og filintegritet, strøm-/cacheforhold, state-reference og adskilte kystdele. UI-, udviklings- og kildefixtures hører til ændringer af deres egne funktioner frem for hver vejrhentning. De øvrige private, offentlige, no-loss-, B/S/T-, ene-skriver- og leveringskontroller er uændrede. Der er 47 færre processtarter; den faktiske tidsbesparelse og næste normale produktionsvirkning er endnu ikke målt.

Den primære arkivgendannelse bruger den allerede kontrollerede lokale supabase_admin-session, fordi de oprindelige leverandørrelationer kræver denne ejeradgang. Den normale CHECK-suspension og -genoprettelse skal derfor bindes til samme præcise session_user, current_user og lokale postgres-database. Den afgrænsede rettelse ændrer ingen grants, originale SQL-filer eller CHECK-semantik. HISTORY og den syntetiske vej beholder den hidtidige postgres-kontrol. Den kildegennemgang fandt en konkret rollekonflikt før næste forsøg; de målrettede kalderprøver består, men faktisk original SQL-/Auth-gendannelse, autonom kvittering/rotation og samlet Free-klarhed er stadig åbne.

## 17. november — én faktisk kvalifikation af samlet app602

De gennemgåede apprettelser til deling/LF7 og inaktiv kontoopsætning samles før næste kildekvalifikation for at undgå endnu en versions- og databasekontrolrunde alene ved senere sammenføring. Kombinationen har 79 SQL-filer og kræver en ny faktisk kvalifikation af de to nye appends og deres normale kaldere. Gamle77-/manuelle beviser bevares med deres eget katalog; de ommærkes ikke. Uændrede mål gentages kun ved relevante nye input. Dette giver ingen undtagelse fra konkret relevant fejl eller ukendt påvirkning. Kildekontrollen vælger de eksisterende prøver af delingsdata, Pages-pakkens privatliv, kontoschema og turlog, når de tilhørende filer ændres. Database- og produktionskontrollerne kører fortsat på deres egne trin.

## LF7-audit læser den autentiske gemte timeprojektion

Den private LF7-audit læser de eksisterende 118 public-hour-filer én ad gangen, fordi den normale gemte PART-form ikke længere indeholder hourly-rækker. Hver fil skal bestå de normale descriptor-, størrelses-, hash-, transport-, generations-, model-, time- og PART-/zonekontroller. Kun de to allerede beregnede vandstandstal indgår i den uændrede digest; der genskabes ingen PART-historik eller score, og der faldes ikke tilbage til tilsyneladende korrekte in-memory-rækker.

Manglende eller ukvalificeret observation forbliver UNKNOWN; en korrekt bundet værdiafvigelse bliver OBSERVED_VIOLATION. OBSERVED_CONFORMANT er ikke i sig selv komplet dækning eller bevist T+3-støtte: de særskilte coverageComplete- og allRoutedT3Comparable-felter skal fortsat læses. De 121 private kildetimer giver støtte til de 118 offentlige timer; nævneren udvides ikke. Rå værdier, private navne og koordinater kommer ikke i rapporten. Dette er lokal kildeforberedelse på endnu ikke merget601; præcis kvalifikation og en ny faktisk generation kræves fortsat.

## Færre gentagelser og klar adskillelse af historiske prøveinput

Ejerens instruktion er at fjerne alle overflødige kontrolkrav og uvedkommende stop. En historisk workflowfortegnelse er prøveinput, ikke en ekstra global teststarter. Den eksisterende historiske læser bevarer sit autentiske grundlag og kontrollerer en begrænset, sikker aktuel fortegnelsesform; den starter ikke aktuelle målprocesser og kræver ikke, at pensionerede workflows fortsat findes. Den normale CURRENT-producent og -forbruger vælger og udfører fortsat relevante hele mål for den faktiske ændring. Månedskalderen har ét naturligt account-callers-mål, som allerede importerer månedsskifte og controller; tre identiske starter er ikke nødvendige.

En faktisk bestået after599-PostgreSQL-fase kan kvalificeres særskilt som REUSED-V2, også når den oprindelige kørsel senere stoppede i nationalprøven. Den oprindelige EXECUTED-V1-kvittering ændres ikke. Genbrug kræver positivt samme faktiske native-/SQL-/model-/frosne Git-input, relevante pakkeresolverfelter og observerede runtime samt autentisk oprindelig fase, artifact, kørsel, job og forsøg. En fremrykket PR kræver også korrekt stamrelation. Relevante senere fejl, ændrede input eller ukendt evidens giver ikke genbrug. Nye SQL-filer kræver deres egen udførelse. Nationalkalderen og FULL-læseren bevarer samme komplette konto-appfacit og frigiver kun det allerede kvalificerede CHECK-facit.

Den almindelige updater og den særskilte DMI-kontrol vælger samme selvstændige prøve for de operationelle Python-kaldere. Når begge er berørt, kører GitHub prøven én gang sammen med de øvrige relevante mål. I #1865 tog den ekstra start 167 sekunder. De tre øvrige prøver af integration, kontinuitet og samling af strøm kører fortsat. Den nationale release- og databasekontrol følger deres egne indgange.

Det eksisterende hele CURRENT-prøvemål får 480 sekunder i FULL-forløbet, så en langsommere testvært ikke dræber en fortsat aktiv prøve ved 300 sekunder. Dette er alene prøvens maksimum; det er ikke en ny ventetid eller en ændring af vejrhentningens frister. De gamle historiske 300-sekunders input beholder deres oprindelige betydning. Fjernelse af dobbeltarbejde og gyldigt fasegenbrug er de egentlige tidsbesparelser. Ingen ny tjeneste, kontrolramme, per-head-kohorte eller generel spring-over-markør indføres.

En særskilt kildegruppe gentager dokumenteret 124 completed-runtime-cases, som også importeres gennem den normale reusable-workflowprøve. Den direkte starter fjernes ikke som en løs packageændring, fordi den nuværende nationale pakkelæser samtidig låser hele den historiske scriptmap. Denne kobling er fortsat kontrolgæld; den skal afgrænses ved sin normale ejer frem for med endnu en specialinverse. Denne leverance påstår derfor ikke, at alle gentagelser er fjernet. Den normale native-forprøve er ikke en sådan dublet og bevares.

Dette beskriver den sammenhængende kildekandidat. Præcis kildekvalifikation og normal levering er fortsat nødvendige. Alle fem mål, originaler, numeriske regler, kildeprioritet, adgang og databevarelse består.

## Samme aktuelle appfacit ved alle601-admissionskald

Den navngivne601-families normale FULL-læser kontrollerer producentens egen appversion og hele releasekontrakt. Dens eksporterede nativeprojektion og receiptadmission kræver samme komplette aktuelle77-filers konto-appfacit med49 udførte cases og28 typed CHECK-definitioner, som execute/record allerede kræver. Manglende eller undefined appfelt, gamle76-/75-former og ændret version, SQL-hash, caseantal eller CHECK-reference afvises. Kun den normale kvalificerede FULL-returnerings opaque token kan frigive CHECK-referencen; kopier og påståede flag giver ingen autoritet. De gamle familiers historiske75-/76-betydning bevares i deres egne læsere.

Den generiske migrationsgenlæsning vælger præcis én navngiven familievalidator. En allerede godkendt after598-gren falder ikke bagefter igennem til public587. De konkrete familie-, parser-, ledger-, pending- og ukendt-version-afslag består. De almindelige sourceejere og testomfang bevares; der indføres ingen ny valideringsramme eller genbrugsvej. Lokale protokolprøver er fortsat ikke faktisk PostgreSQL eller kilde-CI for601.

De tidlige normale593/591-orakler registrerer også den navngivne after599-familie med autentiske594-/599-kildeinput; historiske facit, den særskilte SQL-forberedelsesguard og de rå aktuelle ordinary-runtimeafslag bevares.

## Lukket after599-register og nativeledgerens bevisgrænse

En ny navngiven familie udvider kun eksisterende normale source-, factory-, runtime-, retention-, reconcile-, installerings- og kvitteringsejere. Den ændrer ikke historiske ankre eller facit. En snæver semantisk registerinverse rekonstruerer hele det allerede kvalificerede after598-førbillede gennem den eksisterende regel; den almindelige lexer afviser nye imports i fragmenterne, og manglende/dublerede/fremmede registerdele samt ændret generisk loader eller cleanup afvises. De oprindelige leaf-orakler bruger deres egne autentiske reader-/lexer-/sourcebytes. Aktuelle ejere prøves særskilt råt; historisk input giver ingen aktuel genbrugsautoritet.

Den lukkede601-familie kræver nye normale FULL/PG/native-beviser. Kildeinventar er ikke antal hele migrationer udført. I den eksisterende isolerede nativevært skal historiske ledger-fixtureposter og faktisk udførte hele migrationsfiler bindes og kvitteres særskilt; ingen syntetisk post bliver produktionshistorik. Den præcise app600-ledgerguard lempes ikke. Ukendte, beskyttede og ændrede model-/SQL-/kontrolinput beholder FULL eller afslag og frisk uafhængigt review. Private konstruktorpreviews og mutable afledninger er forberedelse, ikke udstedelse eller installation.

## Snæver appmigration med faktisk PG-kvalifikation

Den samlede manuelle slettefeature tilføjer kun én uudstedt appmigration efter den installerede599-familie. Reader og nativeadapter indgår i det reelle udvidede PG-inventar; gamle inputprofiler og75SQL-originaler genudstedes ikke. Den eksisterende native599-fase udfører de faktiske SQL/ACL/RC/RR/SERIAL/resume/Storagecases og udsteder sourcebundet typedfacit for præcis28 constraintnavne og pg_get_constraintdef-strenge. Postinstallmetadata skal matche strengene uden normalisering; PG-major registreres ærligt, men forskellig major alene afviser ikke identiske bytes. Samme CHECK-antal med ændret udtryk skal afvises.

Den eksisterende normale FULL-reference er eneste locator til dette facit før appwrite og ved readback. Selvskrevet facit, kopierede flags eller gamle75SQL-beviser giver ingen appautoritet. Default65filsview kan ikke skjule pendingSQL; kun appmode kan installere denne ene migration og udfører ingen Edge/vejr/D1deploy. Ukendt write kræver list/dryrun/readback før en ny handling. Kildekvalifikation, installation og faktisk ejer-/lagerforløb holdes adskilt. Automatisk inaktivitet og statistik er egne efterfølgende leverancer.

## Uafhængig levering og konkrete historiske prøveejere

### Lever uafhængige rettelser gennem deres faktiske kaldere

En uafhængigt leveringsklar rettelse må ikke vente på en særskilt observations-, dokumentations- eller historisk prøverest. Del efter faktisk produktpåvirkning og nødvendige afhængigheder, mens alle oprindelige mål og reelle kendte fejl bevares. En uafklaret fejl i den berørte funktion må fortsat ikke omgås.

Kode, der kun bruges ved GitHubs leverandørhentning eller i en isoleret backupprøve, kræver ingen særskilt Pages- eller Edge-udrulning, når app-, serverfunktions- og offentlige runtimefiler er uændrede. Leveringen følger stadig præcis kildekvalifikation, sikkert mergevindue og normal kvalifikation af faktisk main. Virkningen bevises derefter gennem den næste relevante normale kalder; kildegrøn er ikke faktisk vejrhentning eller originalgendannelse.

### Historiske updaterinput og LF7-observation efter oprydning

Historiske updaterprøver læser deres allerede faste SOURCE598-kilde og kontrollerer den mod scalar-prøvens eksisterende efterbillede, før de uændrede inverser bruges. Helfilkrav, mutationer og facit bevares uden ny headkohorte eller normalisering. Aktuelle produktgrene læser fortsat rå aktuel kode; den frosne followers-kalder og dens egne originale input ændres ikke.

Den eksisterende testhelper har permanent CURRENT-ansvar for alle sine aktuelle forbrugere gennem de fire hele normale mål: den fælles syvfilskæde, updaterens entrypoint, historikretention og audit af gemt vejr. De seks kendte orakeltestblade vælger deres relevante hele mål; audit beholder også sin eksisterende ejer. Kommandoer deduplikeres. Kun ændring af en eksisterende almindelig fil får denne vej; nye, slettede, modeændrede, ukendte eller beskyttede input beholder FULL eller afslag og frisk uafhængig kontrolgennemgang. Nye planmål udvider ikke den gamle protokol-fixtures ubrugte kunstige filtræ.

Den normale updater bevarer kun den allerede beregnede, begrænsede LF7-observation før den store produktions-/recoveryejer frigives. Den senere private diagnostik bruger denne lille metadata, mens ukendt observation fortsat er null. Den eksisterende production-chain-prøve udfører den rå aktuelle oprydning og diagnostikskrivning og kontrollerer både bevaret observation og fortsat null-ejer. Scoreregler, beregnede resultater, kildeprioritet, storejerens frigivelse og PG/C/I/T bevares.

Dette er kildeforberedelse. Historiske input, lokale mål og en plan er ikke præcis samlet kildekvalifikation, PostgreSQL-eksekvering, installation eller faktisk LF7-/SOURCE-/T+3-dækning. Den næste normale generation skal stadig observeres og bindes til faktisk konfiguration og beregnede slutværdier; ukendt routing eller tidsstøtte må ikke kaldes komplet.

### Forbered kun protokolprøvens egne kunstige mål

Den gamle producer-/consumer-protokolprøve forbereder kun de kunstige mål, dens egne scenarier kan udføre. De separate aktuelle Git-prøver for vandstandsudvælgelse, updater og runtime-audit bevarer deres hele normale mållister og afslag; de rigtige produktprøver udføres fortsat af kildekontrollen. Fælles mål bevares også i protokol-fixturen. Dermed ændrer en ny katalogpost ikke unødigt alle ældre prøveinput. Ingen assertion, forventet fejl, normal produktkommando eller femminuttersgrænse ændres. Kildekvalifikation skal fortsat dokumentere faktisk afslutning af hele de valgte mål.

### Naturligt testansvar for vandstandsrouting og normal vejrproduktion

Den eksisterende CURRENT-plan har permanent ansvar for de konkrete routing-, updater- og runtime-auditfiler. Routingbiblioteket vælger både de hele vandstandsmål og runtime-auditmål, fordi auditten importerer dets tællere og konfigurationsbinding. Den normale updater vælger desuden sine eksisterende bredere kaldermål. Der oprettes ingen ny testvej, per-head-kohorte eller manuel spring-over-regel.

Den normale wireupprøve køres som sit allerede kendte hele solomål, så den eksisterende credentialfri Copernicus-forberedelse faktisk udføres. De fire øvrige filer fra den tidligere fælles Nodekommando køres samlet én gang; wireup gentages ikke. Den hele nationale runtime-audit beholdes ufiltreret. Ukendte, beskyttede, tilføjede, slettede eller modeændrede produktinput bevarer deres normale udvidede kontrol eller afslag.

Registreringen kræver frisk uafhængig kontrolgennemgang. Den eksisterende kapacitetskontrol køres før målene, og alle kvitterings-, proces- og tidsgrænser bevares. Lokal selektion eller en lokal hel runtimeprøve er ikke præcis kilde-CI, installation eller faktisk revisionsaccept i en almindelig vejrkørsel.

## Arkivets komplette CHECK-kontrol og afgrænsede udsættelse

Den lokale arkivlæser skelner nu mellem det komplette CHECK-katalog og det mindre sæt, som skal udsættes under DATA. Kun oprindeligt ikke-validerede CHECKs på katalogbeviste selvstændige almindelige tabeller i den pågældende fases direkte COPY-inventar udsættes og genetableres. Hele kataloget før og efter, inklusive validerede og urørte ikke-validerede regler, skal fortsat være identisk. Udsatte, bevarede ikke-validerede og validerede regler tælles særskilt; deres sum skal være det komplette antal.

Kendte lokale arve- og partitionsregler forbliver urørte og aktive. En REPLICA- eller ALWAYS-trigger kan stadig skrive uden for de direkte COPY-mål; den skrivning møder de bevarede CHECKs og skal ved en reel overtrædelse stoppe med sin oprindelige fejl. Direkte COPY til ikke-understøttede familier samt foreign-/ukendt relationstype, domæne, system, extension og for stor metadata afvises fortsat. Der tilføjes ingen familiegenopbygning eller specialcase på en bestemt relation.

Baggrunden er et faktisk lukket afslag før DATA: det komplette katalog indeholdt én ikke-valideret arve-/partitionsregel, som den tidligere globale guard krævede udsættelsesstøtte for. Den præcise relation og dens berøring er ikke identificeret. Den samme reader og SQL-fixture har faktisk bestået den eksisterende normale syntetiske Linux-B-vej, inklusive bevarede arve-/partitionsregler, direkte og triggerudløste afslag, katalogmismatch og rollback. Den ejede proces-/Dockerlukning er bekræftet i dette forløb. Det kvalificerer den syntetiske lokale kæde; det er ikke faktisk original-/Auth-gendannelse, tab af hele runneren, autonom kvittering, rotation eller samlet Free-accept. Frisk kildekontrol og uafhængigt review af den endelige samling kræves fortsat.

## Allerede afsluttet prognose før kontrol af ny backendbinding

En allerede centralt afsluttet almindelig Pages-prognose kvalificeres som en skrivefri no-op før parathed for en nyere checkoutbinding. Hele den oprindelige producent-, deployment-, datasæt-, referencetime-, manifest-, implementation- og modelbinding skal stadig matche, og en afventende overgang får ingen afslutningsret. Den normale kalder kontrollerer fortsat alle faktiske Pages-skrivere bagefter; aktiv eller ændret ejer stopper ny drift. En uafsluttet prognose beholder frisk kilde-/database-/Edge-parathed, offentlig målverifikation, genlæsninger og atomisk CAS. Originaler, model, SQL og vejr ændres ikke. Præcis kildekvalifikation og efterfølgende almindelig vejrhentning kræves før produktionsaccept.

Readiness-prøvens positive matrix bruger nu sin faktisk committed forgænger og aktuelle checkout i samme familie. Den normale produktlæser skal først bevise uændrede PostgreSQL-, C/I/T- og kontrolinput på det rene træ. De tidligere 598-originaler bevares som afslag mod den aktuelle familie; deres tidligere positive bevis gælder fortsat kun deres oprindelige kontekst. Ingen produktguard eller kontrakt ændres af testkonteksten.

## CI-hint til SDK må ikke følge isoleret PostgreSQL- og nationalprøve

Den tidligere SDK-klargøring gemmer stien til Node24 i RAVRADAR_SOURCE_NODE24. Skiftet tilbage til Node22 fjerner ikke jobvariablen. Den isolerede PostgreSQL- og nationalprøve afviser korrekt enhver ukendt RAVRADAR_-override; hintet kunne derfor stoppe den normale prøve før SQL, selv efter bestået kildekontrol.

Kun de to direkte CLI-indgange fjerner nu netop dette allerede forbrugte SDK-hint, før deres main kaldes. Modulimporter renser intet, og alle eksporterede miljøkontroller samt afslag på øvrige overrides og forkert Nodeversion bevares. SDK-prøvens forudgående faktiske Node24-valg og den isolerede prøves faktiske Node22-krav er uændrede. Ingen workflow-inverse, hashkohorte, SQL eller modelregel ændres.

Den normale hele kildeprøve for native-evidens har bestået med den additive regressionscase for begge faktiske CLI-grænser, friske importer og uændrede strikte guards. Det er ikke en udført PostgreSQL-prøve. Præcis samlet kildekvalifikation, faktisk nødvendig native SQL, installation og offentlig effekt mangler fortsat.

## Historiske prøvers eget input og aktuelle sikkerhedsrammer

De historiske workflowprøver læser deres egne allerede fastlagte Git-originaler. RAW-retention bruger sit f644-grundlag; Pages-/arkivprøverne bruger deres egne senere originaler. Ingen ny helfilkohorte, nuværende produktionsadgang eller genbrugstilladelse opstår af læsningen.

Python-prøvens to gamle WAM-workflowkaldere bruger samme allerede gennemgåede læser og projektionsrækkefølge som JavaScript-prøven. Autentisk historisk input læses før den eksisterende completed-runtime-inverse. Den særskilte reentry-expression læses fortsat fra det rå aktuelle DMI-trin og afprøves med sine oprindelige mutationer. Alle 71 cases og de 696 hidtidige assertions bevares; ingen produktkode, helfilhash eller skip-regel ændres. De to rettede kaldere består lokalt. Den hele Linux-prøve og præcis samlet kildekvalifikation kræves fortsat.

Den aktuelle kildegate læser fortsat rå aktuelle workflows. De eksisterende hele SQL-, original-, plan- og frisk-main-rammer, deres rækkefølge og de afgrænsede arkivkommandoer kontrolleres særskilt. Alle SQL-pushformer uden for de kendte skriverammer afvises, bortset fra den præcise eksisterende skrivefri dry-run. Den aktuelle snapshotlæser må fortsat ikke starte updater, leverandører, fuld validering eller releasegate.

Rettelsen ændrer kontrolinput og prøveforberedelse, ikke produktkode, vejr, score eller udstedte migrationer. Lokale målprøver er ikke samlet kilde-/PostgreSQL-kvalifikation, installation eller revisionsaccept. Alle fem hovedmål og revisionens resterende beviser består.

## Afgrænset forklaring af arkivlæserens CHECK_SUSPEND-afslag

Den eksisterende arkivlæser kan forklare sine tre faste P0001-afslag før CHECK_SUSPEND: ikke-understøttet eller for stor CHECK-metadata, ikke-understøttede COPY-mål og ændret CHECK-katalog. Kun præcis fejlramme, fase, inventory-hash og mættede årsagstællere må forlade den ejede lokale database. Navne, definitioner, kommentarer, rækker og rå fejltekst forbliver private. Ukendt eller modstridende diagnostic bliver UNAVAILABLE.

Årsagstællerne beregnes alene efter et allerede afvist guardresultat. En ordinær fejl i selve diagnosticen bevarer den oprindelige P0001 og dens faste årsag med tom diagnostic; query_canceled følger fortsat den eksisterende afbrydelse og tidsgrænse. Den normale ejede arkiv-B/HISTORY-kalder bruger samme lukkede verbose-format som den primære DATA-kalder med SHOW_CONTEXT=never. Alle andre psql-kald, katalog-/snapshotbytes, originaler, semantiske lighedskrav, rollback, Auth, oprydning og PASS-betingelser bevares.

Dette er diagnostic, ikke en ny accept af arkivdata eller en forklaring af det aktuelle arkivs konkrete guardafslag. Normal SQL-kvalifikation og faktisk original-/Auth-gendannelse skal fortsat gennemføres; egressbudgettets ejeraccept ændres ikke.

## 15. november — Prøveforberedelse og faktisk FULL-kontrolejerskab

Den normale CURRENT-fixture kan genbruge sin deterministiske plandel til et syntetisk PR-review ved præcis samme Git-, profil-, mappe- og namespaceidentitet. Den genopbygger fortsat reviewtekst, hash, state og API-svar ved hver læsning. Ukendte eller ændrede input og funktioner bruger den normale beregning. Alle faktiske producer-/consumerplaner, målprocesser, før-/efterkontroller og ændringsafslag er uændrede.

Den eksisterende FULL-kontrolkæde udfører nu også hele det normale CURRENT-mål én gang med samme hårde grænse på 300 sekunder. TARGETED-grenen udfører fortsat sine relevante hele mål gennem den normale producent. Den historiske workflowprøve bruger en præcis inverse til sit allerede autentiske grundlag; der tilføjes ingen ny head- eller hashkohorte.

Genbrug af prøveforberedelse er ingen genbrug af kilde-, PostgreSQL- eller produktionsaccept. Faktisk afsluttet CURRENT, nødvendig ny PostgreSQL-kvalifikation, præcis kildekontrol og normal installation skal fortsat dokumenteres; en tidligere tidsafbrudt prøve er ikke bestået.

### Den normale kæde skal kende den udstedte familie

Historiske prøver beholder deres egne originale konstruktører, migrationer og forventninger, når den aktuelle familie bliver 599. De normale kaldere vælger den allerede autentiske 594- eller 598-kontekst efter den konkrete rolle. Den aktuelle førskrivnings- og runtimekontrol bruger fortsat den faktisk udstedte 599-binding. Et nyt familienavn alene er ikke grund til at acceptere en gammel prøve på nye input. Workflow- og actionprøver læser de allerede autentiske førbilleder for hver rolle og anvender de eksisterende inverser i deres oprindelige rækkefølge. SDK-kalderen anvender først den eksisterende inverse for det ejede cache- og nativetrin; gamle forventninger og hashkrav bevares, mens aktuelle 599-ruter og afslag prøves særskilt. Den aktuelle kildebevislæser projicerer først den allerede gennemgåede FULL-CURRENT-registrering og derefter de ejede cache-/nativetrin, før hele workflowets oprindelige hash og trinforløb kontrolleres. Flaget for de ekstra cachetrin sammenlignes alene med resultatet efter den første projektion. Rå aktuelle input prøves særskilt; historiske hash-, status-, tids- og kvitteringskrav bevares uden nye head- eller versionskohorter.

Før- og efteraflæsning af PostgreSQL-programkvartetten er påkrævet, når public591, scalar597, after597 eller after598 er valgt. Den afsluttende programidentitet bekræftes efter bevist processtop og ejet oprydning og før den færdige rapport.

Den historiske efter597-CLI prøves med sin egen allerede autentiske 598-kodekæde, CODE822; dens normale læser kører selv `--assistant-after597 --check`. Den aktuelle kalder prøves særskilt med `--active --check`. De eksisterende produktguards og facit samt C/I/T- og SQL-bytes bevares. Præcis samlet CI, nødvendig PostgreSQL-kvalifikation og verificeret produktionseffekt er fortsat selvstændige åbne krav.

Det afledte 599-kildeinventar bygger på det bytevaliderede 598-inventar, den autentiske releasekontrakt og den eksisterende historiske 598-factory. Den kendte udstedte C/I-kombination, hele appreleasekontrakten, 75 originale migrationer og de faktiske transitive input bestemmer familien; intet appversionsinterval eller aktuelt head giver adgang. Gamle profiler bevares, og der indføres ingen ny JSON-profil eller per-head-kohorte. Inputanalyse er ikke et PostgreSQL- eller produktionsbevis.

Samme 599-kode og en almindelig app600 med fast modelfamilie599 kan analyseres på deres egne committed input. Kildepariteten mellem forskellige versioner må stadig afvise ændrede rå modul-, pakke-, model- eller kontrolinput. Den ældre domæneplan vælger eksplicit FULL for denne familie; den aktuelle V4-plan bruger det faktisk beregnede inventar. De fulde guards ved almindelig afslutning ændres ikke.

Den normale workflowprøve skal tilsvarende verificere den nye migrationsrække og de præcise nye kald før sine uændrede historiske projektioner. Hele den nye række, oprindelig SQL, workflowets øvrige bytes og begge rundrejser kontrolleres. Der opfindes ingen ny baseline eller generel versionsnormalisering. De relevante normale mål, faktisk Linux-kildekontrol, ny nødvendig PostgreSQL-eksekvering og sikker installation er fortsat særskilte krav.


## 15. november 2026 — lokal599-udstedelse og adskilt app-/modelfamilie

En almindelig appopdatering skal beholde den installerede modelfamilie, når modelinput er uændrede. Den aktuelle package-læser binder appversionen præcist til kildens version.json og den fulde normale releasekontrakt med de udstedte C/I-bindinger. Native-kvitteringer og direkte familiekrav beholder deres faste modelrelease. Kun de normale aktuelle kaldere fører den verificerede appkontekst til den faste familie; gamle profiler og gamle kvitteringer ommærkes ikke. FULL-genbrug læser den historiske producents egne committed appmetadata.

Den samme normale versionsprøve skal verificere uændrede C/I/T, alle gamle SQL-filer og korrekte afslag ved forkert appversion, ændrede modelmetadata og et forkert native-familieargument. Den nye current-positivfixture skal indeholde den normale CLI-afslutning; migrationslæserens strenge formatkrav består.

Den historiske CURRENT-fixture vælger sine input før importgrafen indsamles. De oprindelige model-/PG-/T-filer bevares fra deres autentiske reference; den historiske native-/national-/FULL-kontekst læses fra den allerede eksisterende verificerede kodeoprindelse. Aktuelle producer-, consumer-, receipt- og plannerkaldere forbliver aktuelle, og den faktiske nye SOURCE-familie prøves særskilt. En kontrolimport må ikke tavst overskrive et beskyttet modelinput. Modstridende input afvises før materialisering; gamle assertioner og direkte aktuelle native-/FULL-prøver består. Ingen nye head-cohorts, frosne banker, modelbindinger eller SQL følger af fixturekorrektionen.

## Præcis lokal kildematerialisering før model- og nativekontrol

Før filer materialiseres i en ny, egen isoleret kildebank, sættes bankens lokale Git-konfiguration til `core.autocrlf=false` og `core.eol=lf`. Før en builder eller nativeprøve skal de faktiske filbytes og SHA-256 sammenholdes med de eksakte indexblobs for alle uændrede PostgreSQL-, C/I/T- og profilinput, også JSON. En grøn normaliseret Git-diff eller samme tree er ikke fysisk bytebevis. Ved checkout-konvertering genskabes alene den egne banks uændrede filer fra deres autentiske blobs; ændrede kilder bevares og gennemgås særskilt. Gamle banker og global Git-konfiguration ændres ikke, og hashberegningen må ikke normalisere afvigelser væk.

## Tillæg — korrekt post-data-CHECK i den eksisterende restore-reader

Den samme manuelle arkivkalder og samme ejede lokale B-database bevares. Et komplet privat katalogsnapshot omfatter samtlige CHECKs; kun understøttede almindelige tabel-CHECKs med oprindelig convalidated=false udsættes med DROP RESTRICT. Definition, navn, NOT VALID-tilstand og kommentar genetableres efter uændret DATA, med fuld semantisk kataloglighed før commit. Validerede CHECKs berøres ikke. Domæner, partitioner, arv, extensionafhængigheder, ufuldstændig eller for stor metadata stopper før DATA. Begge eksisterende DATA-faser bruger samme mekanisme; ingen original SQL eller række omskrives.

Den normale restoreindgang kræver komplet inventory før første SQL. Den indre streamhelpers tidligere no-inventory-testadfærd bevares symmetrisk uden at give den normale indgang en genvej. Første reelle SQLSTATE, fasevis rollback, sekvensparitet, Auth og ejet oprydning består. Der indføres intet nyt workflow, testregister, fejltolerance eller numerisk model.

De relevante lokale mål er hele readerens normale selvtest og hele backup-lifecycle-prøven. De oprindelige arkiv-/workflowejere er uændrede og bliver stadig valgt normalt i præcis kilde-CI. Nye egentlige SQL-cases er placeret i den eksisterende syntetiske B-fixture og skal køres gennem det eksisterende Linux-forløb før en rettet autentisk prøve. Et lokalt Node-PASS er ikke PostgreSQL-eksekvering eller produktionsbevis. Se håndbog89.350.

## Tillæg — katalogbundet CHECK-diagnostic i den eksisterende arkivlæser

Den primære originale arkivgendannelse kan stoppe i DATA med SQLSTATE 23514, selv om relations- og systemrollekontrollerne består. Den afgrænsede diagnostic ændrer alene den eksisterende restore-reader: samme katalogaflæsning umiddelbart før DATA udleder højst 512 CHECK-fingeraftryk og deres convalidated-værdi i samme transaktion. Et fingeraftryk er SHA-256 af de tre eksakte UTF-8-navne for skema, relation og constraint, hver med sin firebyte big-endian byte-længde. Navne og definitioner udskrives ikke. For stor, manglende eller tvetydig metadata giver UNAVAILABLE.

Kun den primære RESTORE_ARCHIVE_ROLES_SCHEMA_DATA-fejl med SQLSTATE_23514 og inputOwner DATA kan få checkConstraint. Entydige verbose-serverfelter skal matche det aktuelle katalog og den faste PostgreSQL-emitter; fritekst giver ingen navneautoritet. Rapporten indeholder alene tuplehash, fast skemakategori, contype, convalidated og målepunktet BEFORE_DATA_SAME_TRANSACTION. Målepunktet er vigtigt: en efterfølgende rollback kan fjerne schema-oprettede constraints. Rapporten påstår ingen katalogtilstand efter fejlen.

De fem originale SQL-filer, deres identiteter, roles/schema/DATA/historik-rækkefølge, single-transaction, ON_ERROR_STOP, første fejl, ejet oprydning og stærke PASS-krav bevares. Der indføres ingen ny CLI-gren, workflowrolle, constraintrettelse, fejltolerance eller automatisk gentagelse. Andre gamle fejlformater er urørte. En konkret 23514-identitet og dens årsag kræver fortsat et faktisk normalt arkivforsøg; lokal diagnosticdækning er ikke en gendannelsesrettelse.

Det tidligere firemålsbehov for inventory dækkede en udvidet CLI- og workflowramme. Denne readerafgrænsning vurderes efter de faktiske afhængigheder: hele readerens normale selvtest beskytter diagnostic og SQL-/oprydningskæden; det eksisterende hele lifecycle-mål beskytter den normale restore-forbruger og dens reserve-/afslagskrav. Uændret arkivkrypto/materialisering og captureworkflow er ikke nye lokale beviser for præ-DATA-diagnostic. Den eksisterende planregistrering ændres ikke, og præcis kildekvalifikation samt uafhængigt kontrolreview består. Se håndbog 89.350.

## Tillæg — den kanoniske kilde identificeres ved hele bytes

Den afgrænsede korrektion af den normale metadataprøve fjerner alene ligheden med et forældet familienavn i fejlteksten. Den stærke kildegrænse identificeres fortsat ved ERR_ASSERTION, præcis SHA-256 af hele den muterede kanoniske kilde og præcis den aktive udstedte kanoniske SHA-256. Ingen ny familie-label, whitelist, wrapper eller generel fejltolerance tilføjes.

Alle fire oprindelige mutationer, deres historiske indre fejlregexer, kode-/hashassertions og efterfølgende immutable-/no-write-/schemaafslag bevares. Fejlafslagets snapshots omfatter fortsat de skrivbare fixturefiler og originale migrationsfiler. Produktkode, kildepins, SQL, modelbindinger og originaler ændres ikke. Den tidligere afvisning bevares som evidens; den ændrede hele normale metadataprøve og præcis kildekvalifikation skal fortsat bestå. En lokal prøve er ikke installation eller produktionsaccept.

## Tillæg — præcis katalogkontrol og Pages-delingskalder

Kun ændringer af de eksisterende regulære scripts/source-current-contract-plan.mjs og/eller scripts/test-source-current-contracts.mjs med status M og mode 100644 før og efter kan vælge de fire hele kontrolmål: CURRENT-prøven, workflowprøven, kildegaten og cadenceprøven. Standardlisten med otte sourceControls-mål bevares. Ethvert andet ændret registreret kontrolinput, også blandet med dette par, vælger alle otte; det gælder også releasevalidatoren. Andre berørte produktområder beholder deres hele normale mål, og fælles kommandoer udføres fortsat én gang.

Udvælgelsen ændrer hverken den normale PG/C/I/T-analyzer, ukendte inputs afslag, kontrolreview, kvitteringsformat, frister eller produktionsgates. Nye, slettede eller modeændrede kataloginput får ikke den snævre variant. Historiske V1/V2/V3-beviser og producenters egne autentiske kataloger bevarer deres betydning. En normal FULL-kvalifikation og senere negativ evidens læses stadig. Kun en reelt kvalificeret MAIN-frontier kan vælge den aktuelle deltaplan; uden den gælder den normale kumulative plan.

Sharing-ansvaret omfatter desuden præcis .github/workflows/deploy-forecast-share-pages.yml, scripts/deploy-forecast-share-pages.mjs og scripts/test-forecast-share-pages-deploy.mjs. Deres hele eksisterende controllerprøve vælges sammen med de hidtidige hele timeline-/projection-mål. De samme M/100644-, unknown-/protected-afslag og krav om frisk uafhængigt review gælder. Der indføres ingen generel workflow-, script- eller delingsundtagelse.

Dette er en afgrænset kildekandidat. Fokuserede lokale selektionscases er ikke et helt CURRENT-PASS eller kildeadmission; hele det normale CURRENT-mål og det præcise endelige source-head skal fortsat kvalificeres. Der loves ingen bestemt tidsgevinst eller ny timeout. Pages-adgang, faktisk installation, offentlig deling og Free-kapacitet kræver deres egne beviser. Version 4.0.598, model, originaler og migrations-SQL bevares. Se håndbog 89.342.

### Versionsmetadata uden omskrivning af historiske policyer

Det almindelige versionsværktøj omskrev tidligere to udstedte engangs- og capacity-resume-policyers egne releaseVersion-felter. Hele deres ejerblad indgår i C og I; en ren appversion kunne derfor ændre modelinput. Den afgrænsede årsagsrettelse bevarer hele de historiske policyer og deres faste run-, head- og retired-grænser. Aktuelle appmetadata og de eksisterende workflowlitteraler følger fortsat appversionen. Validatoren kan acceptere en anden appversion, når engangspolicyen er retired=true, men afviser fortsat genaktivering. Kapacitetsprøven bruger policyens egen version og afviser en nyere appversion. Den aktuelle sourceVersion-forventning for de workflowlitteraler, som den faktiske setter stadig opdaterer, bevares.

Præcis scripts/set-version.mjs, scripts/test-private-production-runtime-workflow.mjs og scripts/test-release-contract-metadata.mjs får naturligt releaseMetadata-ansvar med de to hele eksisterende normale prøver. Kun M/100644 før og efter kan bruge dette ansvar. Setter alene kræver også frisk uafhængigt kontrolreview. Den faste sikkerhedskerne består. scripts/validate-release-version.mjs forbliver sourceControls og vælger standardens otte mål, også blandet med planner-/CURRENT-parret og releaseMetadata. Ukendte nabostier og ændrede bundne policy-/PG/C/I/T-input kræver fortsat normal udvidet kvalifikation/FULL. Der indføres ingen ny suite, helfil-cohort eller normalisering.

### Fast, skrivefri Pages-schemalæsning

Den eksisterende Pages-controller får en særskilt tilstand til én fast GraphQL-schemaforespørgsel. Den læser kun de udvalgte offentlige type- og feltbeskrivelser; konto-tag, måleværdier, projekter, npm og deploy indgår ikke. Ét forsøg har højst 30 sekunder og 2 MiB. Null, fejl, ukendt typeform og manglende tilladelse afvises med faste, indholdsfrie udfald. Den normale hovedgren-, kildebevis-, attempt-, kø- og friske hovedgrenbinding før og efter kaldet består. Den præcise navngivne workflowtilføjelse skal kunne føres helt tilbage til det oprindelige workflow; ukendte rester afvises.

Dette er kildeforberedelse. Fokuserede scopeprøver og tidligere uændrede lokale produktprøver erstatter ikke de valgte hele normale mål på det endelige kilde-head. Faktisk Cloudflare-adgang, schemaets enheder og beskrivelser, installation, offentlig deling og samlet Free-klarhed er ikke bevist af denne kandidat. Ingen ny tjeneste, nøgle, plan, version, numerisk model, migrations-SQL eller produktionsaktivering følger af den.

Den efterfølgende schema-fejlprojektion bruger samme normale Pages-controller og ejerprøve. Kun faste koder, dokumenterede beskedkategorier og højst tolv offentlige query-symbolreferencer kan vises, med højst otte fejlrækker og 2.048 beskedtegn pr. række. Ukendt og kodekonflikt giver ingen ny identitet eller adgang; kategorier og symboler er kandidater, ikke rodårsagsbevis. Query, mode, credentials, transport og afslag ændres ikke.

Den hele eksisterende controllerprøve er bestået lokalt på Windows/Node24 med 127 cases, inklusive de 44 hidtidige schema-cases og 26 projektionscases. Det er relevant lokal dækning uden leverandørkald; almindeligt sharing-ejerskab, frisk kontrolreview og præcis kilde-CI består. Der tilføjes ingen testvej eller genbrugstilladelse. Faktisk schema-læsning, årsag, CPU-enhed/GET-P99, Pages599-forbruger og Cloudflare Free-accept bevises særskilt. Se DEC-0294 og håndbog 89.278/89.342.

## Tillæg — lukket backupRestore-rolle for læsende arkiv-inventory

Den nye faste `--run-archive-inventory`-gren er en reel udvidelse af kommandorammen. Kun denne entydige CLI-gren og den navngivne inventory-workflowrolle kan normaliseres før sammenligning med det eksisterende grundlag; gamle import-/dispatch-pins, oprindelse og den tidligere outerqueue-only-regel bevares. Workflowet beholder syntetisk standard, samme to arkivlåse, exact-main/commitment/bekræftelse, kildebevis før credentials og frister. Alle andre workflowbytes skal matche. Ukendt mode, argument, trin, adgang, credential eller ændret beskyttet input afvises fortsat. Der er ingen ny helfilhashgruppe eller genbrug af gammel sikkerhedsautoritet som uændret.

Fixture- og workflowændringer kræver de fire eksisterende hele backupRestore-mål og frisk uafhængigt kontrolreview; ændrede kontrolblade har deres eksisterende hele sourceControls-mål. Inventory henter og privat materialiserer alle fem autentiske originalfiler med wireforbrug, men afvikler ikke Docker, SQL eller restore og aktiverer ikke rotation. Rapporten er afgrænset hashmetadata. Kildekvalifikation, faktisk inventory og fuld arkiv-/Auth-gendannelse er særskilte beviser. De fire eksisterende hele backupmål er bestået lokalt på samme kode: fixture-selvtest, arkivprøve, workflowprøve og lifecycleprøve. Præcis kildekvalifikation på inventory-leveringens endelige head og faktisk læsning af originalarkivet er fortsat åbne. Se håndbog 89.342 og 89.350.

## Tillæg 15. november 2026 — hele SDK-native-prøven i den normale CURRENT-vej

Den kildekvalificerede vej giver området `ownedCacheNative` naturligt ansvar for de to eksisterende prøver `scripts/test-owned-dmi-cache-dependency.mjs` og `scripts/test-owned-dmi-grib-save-native.py`. Den normale plan vælger først `node scripts/test-owned-dmi-cache-dependency.mjs` og derefter `python -B scripts/test-owned-dmi-grib-save-native.py`. Hele Pythonfilens 19 cases skal udføres; en klasseudvælgelse med official-sdk-only kan ikke kvalificere ændringer i hele filen. Fast sikkerhedskerne, uafhængigt kontrolreview, den aktuelle og kumulative plan samt alle oprindelses- og kapacitetskrav består.

Den valgte native-prøve bruger den faktisk klargjorte Node24 og sin egen afgrænsede npm-cache uden credentials. Den øvrige kildevej beholder Node22. Afhængigheder klargøres først efter normal kilde-/review-/kapacitetsadmission. Producentens eksisterende kommandofrist og afvisning af ukendte argumenter bevares; der tilføjes ingen manuel specialvej eller nyt workflow. V4 accepterer kun den præcise Pythonkommando med dependency-kontrollen før den. V1/V2/V3 og de historiske FULL-kommandoers betydning ændres ikke; især må V3 ikke acceptere Pythonkommandoen. Syntetiske PASS-rækker i kvitteringsprøven er formatdata, ikke native-eksekvering.

Den historiske 598-V2-prøve læser sin samlede kontrol- og workflowkæde fra den allerede autentiske FULL-producent. Dens oprindelige V2-forventninger og beskyttede PG/C/I/T-input bevares. Den aktuelle V4-kæde prøves særskilt med aktuelle input; manglende historiske Gitobjekter afvises uden netværkshentning.

De fire eksisterende native-/FULL-kontrollæsere og deres målprøver hører til det samme sourceControls-område. Området vælger også hele test-native-postgres-evidence.mjs og test-source-impact-full-baseline.mjs. Ukendte nabostier og ændrede beskyttede PG/C/I/T-input afvises fortsat; ændrede kontrollæsere kræver frisk uafhængig gennemgang. Det er ikke en ny PostgreSQL-eksekvering eller tilladelse til genbrug.

Den historiske V1-producentprøve bruger hele sit allerede autentiske program, sine navnerum og sine ressourcer fra samme oprindelse. Gamle V1-orakler bevares. Kun syv hele, uændrede aktuelle sikkerhedsrammer sammenlignes med dette grundlag; ændrede rammer kræver en aktuel prøve. De historiske CLI-kald beviser ikke den aktuelle V4-CLI. V2-profilerne 594, 597 og 598 læser hver deres allerede faste historiske kontroltilføjelser uden aktuelle erstatningsfiler; originale PG/C/I/T-input og workflows bevares efter profilens egen kontrakt.

Den aktuelle forbruger af gamle V1-kvitteringer forbliver aktuel. Dens prøve stiller de kendte lazy-moduler, tre faktisk fraværende nyere navnerum og den aktuelle fire-producenthistorik til rådighed. Både normal opdagelse og genlæsning henter desuden den autentiske producer-heads workflow, når de præcise SDK-miljøsteps flytter de efterfølgende trinnumre. Navnene udløser kun læsning; hele workflow-inversen og alle metadata-, artifact-, review-, FULL-, race- og budgetkontroller bestemmer stadig accept. En særskilt normal SDK-kaldercase bruger reelt committed workflow og afviser forkert trinplacering eller sprunget miljøbevaring; dens syntetiske FULL-felter er ikke faktisk SQL-eksekvering.

FULL-/native-metadatalæseren får kun en ny gren for de to eksakte tidlige miljøsteps på position 4 og 5. Begge skal være faktisk succesfulde, og det øvrige sammenhængende kilde-/PG-/uploadforløb skal stadig bestå. Workflowblobben læses fra den autentificerede kørsels `run.head_sha`; den fælles hele workflow-inverse og den allerede gældende FULL-projektion skal rekonstruere det gamle autentiske grundlag. Ukendte workflowbytes, manglende eller ombyttede steps afvises. Gamle metadata uden de to miljøsteps beholder deres tidligere kontrol uden en ny workflowlæsning. Genbrugs- og FULL-kalderne viderefører deres eksisterende Gitlæser, frister og friske slutkontroller.

Den ene tilføjede SDK-case mister den styrende proces i prøvens krypterede gemmeforløb efter PUT og før afsluttende ACK. Produktet skal selv stoppe og reape sine ejede underprocesser før fixtureoprydning; samme original og skrivelås skal bevares uden uploaded/saved-kvittering. Hele nativefilens 19 cases har bestået på Linux med faktisk Node24. Den efterfølgende præcise kildekontrol bestod alle 17 valgte mål, er merget til main og har bestået normal main-admission. Det tidligere V1-fixtureafslag bevares som historik. Faktisk brug i en almindelig vejrkørsel, tab af hele runneren og holdbar fjernlagring er fortsat særskilte åbne beviser. Tidligere native-resultater omfatter ikke automatisk denne case eller den nye kontrolvej. Der påstås ingen rettet produktionsfejl eller ny PostgreSQL-eksekvering. Version 4.0.598, PG/C/I/T, gamle SQL-bytes, model, vejrdata og produktionsgates bevares. Se håndbog 89.342 og 89.232.

## Afgrænset V4-filplads og tidlig kapacitetskontrol

Den afgrænsede V4-kildekandidat bevarer alle felter og oprindelseskrav, men tillader en komplet kvitteringsfil på 48 KiB inklusive linjeskift. En konservativ byteberegning stopper en for stor plan før afhængighedsklargøring og prøver, uden at udstede resultater eller kildebevis. Begge normale læseveje bruger samme filgrænse. Ældre formater, fulde baselinebeviser og planlæseren bevarer deres tidligere grænser; ZIP-pakken er fortsat begrænset til 64 KiB. Den faktiske slutkvittering kræver stadig alle valgte resultater og de friske kilde-/job-/reviewkontroller. Præcis kildekvalifikation og uafhængigt kontrolreview kræves fortsat.

## Tillæg 15. november 2026 — naturligt ansvar for privat vejrpublicering

Det eksisterende CURRENT-katalog får ét præcist `weatherPublication`-område for den normale transportkalder, dens fælles rene workflowregel, stage-kalder/kildekontrol og deres eksisterende prøver. De normale hele R2- og stage-source-mål køres; R2-målet genbruger samme normale GCM/B/parent-CAS-case, mens stage-testens oprindelige direkte indgang og genuine origin-case bevares. Alle områdets soloændringer kræver den eksisterende uafhængige kontrolgennemgang.

Fælles pure-regel genkender kun den præcise nye publiceringsentry med samme argv i det almindelige vejrworkflow og code-only-kalderen. Alle andre workflowbytes og deres tidligere routing bevares. Ukendt code-only-drift går fortsat til sine oprindelige bredere mål; det bliver ikke ny transportadmission. PostgreSQL/C/I/T kvalificeres stadig selvstændigt på deres faktiske input.

Cross-head stage-source må kun acceptere den retningsbestemte additive ejer-operation: import, de to deklarationer, den lukkede routingtilslutning og kontrolflaget rekonstruerer hele den gamle planner byteidentisk. Ejerfjernelse, ændret gammel mapping/routing/flag eller andre controllerændringer afvises. Ingen plannerfil ignoreres, og der tilføjes ingen per-head hashgruppe. Kumulativt sammensættes kun de eksisterende Pages-/support-/DMI-inverser med den samme rene publish-inverse. Når begge kilder allerede bruger den nye entry, bevares de oprindelige områder; fjernelse af entry afvises også ved staged-kildesammenligning. Aktuel kilde-CI, autenticitet, parent-CAS, GCM, originaler og produktionsgates er fortsat nødvendige.

## Tillæg 14. november 2026 — naturligt ansvar for kilde- og cadencekontrol

Det eksisterende sourceControls-ansvar omfatter den normale kilde-CLI, dens fælles v2-læser, den eksisterende eksterne cadenceworkflow og deres to normale testfiler. Det vælger den hele normale kilde-/scopeprøve og begge hele kilde- og cadenceprøver; workflowets Actions-versioner kontrolleres desuden gennem det eksisterende actionVersions-ansvar. Der flyttes ingen cases til en ny testvej, og samme kommando udføres fortsat kun én gang.

Registreringen er konkrete ejerskaber, ikke en generel undtagelse for workflows, kildehjælpere eller tests. Andre ukendte input beholder FULL-afslaget; ændret PostgreSQL- eller C/I/T-input kræver fortsat den normale nye kvalifikation. Uafhængigt kontrolreview af ændret udvælgelse, den faste sikkerhedskerne og dokumentkontrollen består. Planlægning og syntetiske kontroller beviser ikke faktisk hosted kildefornyelse eller produktionsvirkning.

## 14. november — kumulativ kontrol af den manuelle arkivkø

Den kumulative kildekontrol tillader kun én præcis ændring af den manuelle arkivprøves yderste kø: fra vejrets kø til den isolerede arkivkø. Alle øvrige workflowbytes, fixtureimporter og kommandorammen skal være uændrede. Den syntetiske kø, trip-låsen, tidsgrænser, adgang og cleanup bevares. Hele backupområdets fire normale prøver og frisk uafhængig kontrol af kildeudvælgelsen kræves stadig. Dette giver hverken en bestået arkivgendannelse eller ret til rotation, beskæring eller Free-overgang.

## 14. november — præcis fælles assistentkontrakt under eksisterende Edge-ansvar

Den eksisterende assistantEdge-gruppe udvides med den ene faktiske kontraktejer `supabase/functions/_shared/rav-assistant-contract.ts`. Den offentlige handler importerer denne kontrakt; ingen anden aktuel Edge-funktion importerer den. Samme tre hele normale Edge-, klient-rundtur- og faste loglæsermål vælges, og den almindelige deduplikering bevares. Dette afløser alene den tidligere firestiers fortegnelse for dette ansvar; den er ikke en generel undtagelse for `_shared`.

Frisk uafhængigt kontrolreview, normale aktuelle/kumulative planer og faktisk PG/C/I/T-analyse er fortsat nødvendige. Andre fælles moduler, andre funktioner og ukendte stier afvises som før; ændret beskyttet input kræver fortsat sin egen kvalifikation. Den eksisterende normale scopeprøve dækker den ekstra præcise ejer samt blanding med et beskyttet model-/PG-input. Fokuseret lokal kontrol er ikke et helt scope-PASS. Ingen ny hashgruppe, historisk byteovergang, waiver eller ændring af analyzeren indføres. Se DEC-0091 og håndbog 89.279.

## 14. november — lukket ansvar for assistentens Edge og aktuelle logger

Den forberedte `assistantEdge`-gruppe ejer præcis disse fire eksisterende stier:

- `supabase/functions/ravradar-assistant/index.ts`
- `scripts/test-rav-assistant-edge-cloudflare-4.0.290.mjs`
- `scripts/test-rav-assistant-main-edge-roundtrip.mjs`
- `scripts/test-fixed-assistant-failure-log-20261101.mjs`

Gruppen vælger de tre eksisterende hele normale kommandoer: `node scripts/test-rav-assistant-edge-cloudflare-4.0.290.mjs`, `node scripts/test-rav-assistant-main-edge-roundtrip.mjs` og `node scripts/test-fixed-assistant-failure-log-20261101.mjs`. Der tilføjes intet særligt testflag. Roundtriptestens eget sti-ejerskab flyttes fra publicUI til assistantEdge; faktiske UI-ændringer beholder publicUI-gruppens uændrede fulde roundtripkommando. Den eksisterende kommandodeduplikering udfører samme kommando én gang ved blandede ændringer.

Alle ændringer i assistantEdge kræver frisk uafhængig kontrolgennemgang. Den normale PG/C/I/T-analyzer, originale baselinekrav, historiske planreproduktion og afslag ved ændrede beskyttede input er uændrede. Ukendte stier, andre Edge-funktioner og ukendte filer under `_shared` får ingen adgang gennem gruppen. Den faktiske fælles gateways modelbinding skal fortsat respekteres. Intet generelt Supabase-præfiks, per-head hashgruppe eller waiver indføres.

De nye positive og negative scopeassertions indgår i det eksisterende normale scopeprogram. En privat fokuseret kørsel af netop disse assertions er ikke et helt scope-PASS; det fulde normale mål skal kvalificeres på den præcise senere CI-head. Aktuelle kørselsidentiteter og målplaner føres i privat checkpoint. Dette katalogarbejde ændrer ingen frist, numerisk model, SQL, vejr eller produktionsadgang. Se DEC-0091 og håndbog 89.279.

## 14. november — normal måludvælgelse ved rene Pages-transportændringer

Den normale målplan får en snæver transportafgrænsning: kun ændringer af den eksisterende Pages-statuslæser eller dens egen normale prøve kan vælge de fire øvrige fulde Pagesmål uden den brede deploymentprøve. Den brede prøve kalder ikke statuslæseren. Fast sikkerhedskerne, dokumentkontrol og frisk uafhængig kontrol af ændret testvalg består. Transportafgrænsningen bruger ikke owner-completion-only.

Den samme pagesContractCommandsForChangedInputs accepterer her kun status M med filmode 100644 før og efter for scripts/lib/run-sealed-pages-deployment.mjs og/eller scripts/test-ordinary-pages-immediate-retry.mjs. Ledsagere kan kun være egentlig dokumentation og de to eksisterende scopecontrollerblade. Eksekverbare håndbogshelpers og andre prøver tæller ikke som dokumentation. De fire fulde mål er ordinary-immediate-retry, pages-generation-and-reentry, operational-pages-recovery og protected-operational-reentry-evidence. Kildecontrollerområdet og det friske controlQualificationRequired bevares.

Blanding med offentlig verifier, ejerafslutning, completion, workflow, den brede fixture eller andre program- og prøvefiler beholder den brede kontrol. Kun ændringer af eksisterende regulære filer kan bruge afgrænsningen; nye, slettede, omdøbte, modeændrede, dobbelte eller ukendte input giver ingen snæver adgang. Databaser, numeriske bindinger, tidsgrænser, adgang og selve Pages-transporten ændres ikke. Den tidligere ejerafgrænsning gælder fortsat kun sit eget lukkede område; blandet ejer- og transportændring vælger ikke ejerindgangen. PG/C/I/T og faktisk produktionsverifikation kvalificeres fortsat gennem deres uændrede normale kontrakter.

Den brede deploymentprøves tidsmargin er fortsat åben: en faktisk kildekørsel nåede den uændrede grænse på 300 sekunder uden en påvist assertionfejl. Rettelsen kvalificerer det relevante testomfang; den påstår ikke en forbedret køretid for den brede prøve. Hele den nye normale kildekontrol skal bestå på det præcise nye head før levering. Version 4.0.598 bevares. Nye positive og negative assertions ligger i den eksisterende scopeprøve, inklusive den normale Gitplan. En privat fokuseret kalder er kun lokal evidens og indgår ikke som en ny normal CLI, gate eller leveringsautoritet.

## 14. november — målrettet ejerprøve ved rene helperrettelser

Den afgrænsede lokale forberedelse vælger den eksisterende owner-completion-only-indgang, når ændringen kun omfatter de to eksisterende ejer-/reentryhelpers, deres fuldt udførte øvrige Pagesprøver og eventuel dokumentation eller den normale plancontroller. Kun en almindelig ændring af en eksisterende regulær helper kan vælge indgangen. Den store deploymentprøve skal være uændret. De fire øvrige Pagesmål udføres fortsat fuldt; ejerafslutning, readiness, fuld offentlig verifier, CAS, raceafslag og arkivbevarelse bevares.

Ændret deploymentprøve, workflow, transport, browserkode eller andet relevant input beholder den brede kommando. Nye eller slettede helpers, ændret filmode og ukendte inputs får ingen snæver adgang; eksisterende FULL-/afvisningsregler for model, backend og ukendt påvirkning bevares. PR911 ville fortsat blive bredprøvet, fordi den ændrede selve deploymentprøven. Der indføres ingen ny CLI-indgang, ny testpakke, per-head hashgruppe eller højere tidsgrænse.

Den normale scopeprøve og den præcise kildekvalifikation skal være afsluttet, og en faktisk tidsbesparelse skal måles, før denne forberedelse omtales som leveret optimering. Version 4.0.598, numeriske bindinger, SQL, vejrdata og produktionskontroller ændres ikke. Aktuelle prøve- og leveringsresultater føres i privat checkpoint.

# Aktuel afgrænset V4-kandidat — 12. november 2026

Den første faktiske Linux-kvalifikation bestod den nye V4-kontrolvej og mailmålet, men påviste manglende forudsætninger i scalarprøvens miljø. Den normale vejrhentning installerer allerede det eksisterende requirements-copernicus.txt før offline planlægning; den målrettede kildeproducent forbereder nu samme krav, når netop dette mål vælges. Prøvens barn bevarer Linux-/macOS-interpreterens biblioteksstier og udelukker fortsat credentials. Produktlæser, fejlafvisning, model og providerbudgetter ændres ikke af forberedelsen. Ny præcis Linux-kvalifikation kræves fortsat.

Den nye V4-kandidat vælger normale mål fra PR'ens faktiske merge-base til dens præcise head. Før tidligere godkendte områder kan genbruges, kvalificerer den den mergede bases faktiske producent, job, hele typede kvittering, træ og afsluttende upload samt senere negativ evidens. Den normale forbruger udføres på basens rigtige Git-checkout; kandidaten gendannes og kontrolleres bagefter. En verificeret direkte sammenfatning hindrer rekursiv genåbning af hele forfaderkæden. V3 beholder sin oprindelige kumulative betydning. Manglende eller udløbet basekvittering vælger kendte kumulative mål; konkret FAIL, modstrid eller ukendt kvalifikation stopper. PostgreSQL og C/I/T kvalificeres fortsat selvstændigt mod deres autentiske, uændrede input; ingen ny databaseprøve påstås.

Den eksisterende workflowprøve får én fast ægte historisk fortegnelse. Ekstra aktuelle workflows skal have en kendt ejer og et normalt mål i det samme aktuelle katalog; målet køres uden credentials, før den gamle fortegnelse bruges. Ukendte, manglende eller dobbelte navne afvises. Der indføres ingen ny per-head hashgruppe, parser eller produktionsadgang.

Den særskilte mailprøve bruger eksisterende CLI og adgang til én midlertidig, ejerbundet funktion. Den bekræfter ejerens aktuelle Auth-konto, kontrollerer fast kilde og faktisk installation og fjerner kun samme funktion efter det ti minutter lange vindue. Kun ejerens normale admin-knap kan sende den faste prøvemail; afsenderens idempotens bevarer samme notice-id. Ukendt skrive- eller sletteudfald stopper uden automatisk gentagelse. Automatisk varsling og kontosletning aktiveres ikke.

Den særskilte scalar-kapacitetskandidat giver den eksisterende offline planlægning én fælles absolut frist på 180 sekunder i stedet for 120. Tidligere faktiske kørsler har ramt PART_RETENTION/TIMEOUT omkring 120 sekunder; vandstand er stadig obligatorisk uden planen, men den kvalificerede prioritering af reelle scalarhuller og ekstra haleefterspørgsel kan da mangle. Den normale fysiske CLI-prøve afviser 120-sekundersgrænsen før rettelsen og giver byteidentisk plan efter rettelsen med simuleret forbrug over denne grænse; 180 sekunder er fortsat et hårdt loft. Ingen ny cache, ny proof-memo eller forlænget providerhentning. Det er endnu ikke bevis for, at nutidens fulde produktionsplan kan afsluttes eller for bedre offentlig dækning.

Dette er en lokalt forberedt kodeleverance. Eksakt GitHub-kvalifikation, faktisk mailinstallation, mailmodtagelse og Free-overgang er særskilte åbne beviser. Version 4.0.598, numerisk model, vejr, SQL, kildeprioritet, administratorpunkter og geometri bevares. Alle fem mål består; aktive kørsler og leveringskvitteringer føres privat.

## 12. november — præcis backupfejl og afledte håndbogsfakta

Backupprøvens fejlaflæsning viser nu syv faste offentlige Supabase-rollekategorier i stedet for kun en fælles navnerumskategori. Ingen roller oprettes eller tildeles; import af det gemte arkiv er ikke dermed rettet eller bestået. Den normale kildeplan vælger den eksisterende credential-fri selvprøve for netop denne kendte fixture, mens dens import-/dispatchramme og produktionsworkflow bevares.

Den eksisterende håndbogssynkronisering udleder nu aktuelle C/I/T-oplysninger fra de faktiske genererede kilder og releasekontrakten. Den opdaterer kun egne aktuelle blokke og installationsfilens håndbogspayload. Dateret historik, gamle afsnit og SQL uden for payloaden bevares. Den normale håndbogsprøve kontrollerer skrivefrit, at synkroniseringen er sket; dette er ikke bevis for automatisk kald fra alle modelbyggere. Version 4.0.598, model, score, vejr, administratorpunkter og geometri bevares. Kildekvalifikation, ægte backupgendannelse, Free-overgang og offentlig effekt er fortsat særskilte krav.

## 12. november — samlet leveringsgrænse før flere kontrolvarianter

Den samlede analyse skelner mellem den aktuelle programændrings normale funktionsprøver, genbrug af en faktisk tidligere databaseprøve på uændrede relevante input og beviset for den konkrete offentlige pakke. En gammel FULL-forfader må ikke i sig selv gøre alle mellemliggende, allerede leverede områder til nye ændringer. En henvisning er kun en adresse; evidensens faktiske oprindelse og input skal fortsat kvalificeres. Dette er en konstateret forbedringsopgave, ikke en leveret ny kvitteringstype.

Revisionskandidatens binding af en bred programfortegnelse til numerisk modelidentitet er en reel arkitekturkobling. En lille flytning af en hashfunktion fjerner ikke de øvrige importveje eller oprindelseskontroller. Før en efterfølger aktiveres, skal både første normale levering og den efterfølgende almindelige programrettelse være afklaret, inklusive produktionsindgangens faktiske kildebevis, SDK-forudsætninger og ærligt databasegenbrug. Den fungerende 4.0.598-produktionsvej og øvrige ubundne rettelser fortsætter imens.

Historiske kildeprøver skal bruge deres egne frosne input. Aktuel produktkode og dens faktiske kaldere afprøves separat; nye helfil-cohorts må ikke være standardvejen for en lille rettelse. Automatisk model-/håndbogssynkronisering skal ske før prøverne, der læser de afledte fakta. Hårde krav til originaler, databevarelse, kildeprioritet, eksklusiv skrivning og offentlig identitet bevares.

Den almindelige app-versionering kalder håndbogssynkroniseringen efter opdatering af version og releasekontrakt. Den samme synkronisering skriver de aktuelle håndbogsblokke og installationskopiens håndbogspayload. Den eksisterende versionstest kører den faktiske setter i en isoleret kopi og kontrollerer straks, at håndbogen er ajour. Prøven sammenligner fortsat modelidentiteter, udstedte SQL-migrationer og geodata før og efter det rene versionsløft.

Metodegrundlag: [Google SRE, Release Engineering](https://sre.google/sre-book/release-engineering/), [Simplicity](https://sre.google/sre-book/simplicity/), [SLSA Build Provenance](https://slsa.dev/spec/v1.2/build-provenance) og [Deployment Pipeline](https://martinfowler.com/bliki/DeploymentPipeline.html). Anbefalingerne er sammenholdt med faktisk kode; de er ikke i sig selv bevis for RavRadars adfærd.

## 12. november — samlet oprydning af leveringssystemet er bestilt

Ejeren kræver en samlet revurdering af rettelsesvejen, dens sikkerhedskoblinger og test-/genoptagelsesforløb med yderligere ekstern viden. Gennemgangen skal også vurdere alternative opbygninger og nødvendigheden af at koble rene deploy-/kontrolændringer til modelbinding og SQL. Gentagne tidligere testgennemgange er ikke i sig selv en løsning. Konkrete fjern/saml/flyt/bevar-forslag, faktisk normal leveringstid og sikker overgang skal dokumenteres før gennemførelse; dette afsnit aktiverer ingen ny kontrol eller svækker nogen gældende databevarelse. Den akutte vejrudgivelse fortsætter sideløbende.

## 12. november — præcis reference før en normal målrettet kilde-PR

Den eksisterende V3-forbruger kræver ved kontrolpåvirkning en uafhængigt gennemgået PR-markør på det eksakte head med plan-, inventar- og reviewhash. Den samme markør kan udpege den ægte tidligere FULL-reference som locator. Locator giver ingen kvalifikation: GitHub-kørslen skal selv genfinde og kontrollere de autentiske kilde-/nativebeviser og de uændrede beskyttede input. Hvis den ægte forgænger ligger uden for det faste seks-commit-opslag, skal locatoren være med, før kildekørslen starter; ellers vælges FULL uden at give kortvejsautoritet. En ny head kræver en ny præcis plan og markør. Ingen gamle grønne statusser ommærkes.

## 12. november — fast sikkerhedskerne og berørt område, UNDER FORBEREDELSE

<a id="normal-validation-core-domain-preparation-2026-11-12"></a>

Den nye normalvej skal køre en lille fast sikkerhedskerne sammen med prøver for ændringens faktiske område og dets normale kaldere. Kernen skal fastholde gyldige workflowdefinitioner, præcis kilde-/bevisidentitet, adgangs- og skrivegrænser samt bevaring af originaler. Det konkrete område skal dække de forbrugere, som ændringen faktisk når. Kernens endelige kommandoliste og områdevalg skal kvalificeres som én sammenhængende normal vej; en samling lokale delprøver er ikke dette bevis.

Historiske orakler skal bruge deres egne uforanderlige, autentiske historiske input. Den aktuelle produktvej skal samtidig kontrolleres med aktuel kode. En ny kalder må ikke skjult blive input til en gammel historisk prøve, og gamle orakler eller hashes må ikke omskrives for at acceptere den. Historiske pins og eksakt head-identitet bevares som integritetskrav.

Normal testudvælgelse skal følge gennemgåede område-/ejerregler og faktiske kaldere, ikke kræve nye lexer-fingeraftryk eller nye helfil-cohorts for hver head. Dette erstatter ikke kontrol af påvirkning. Ukendt eller modstridende evidens giver ingen skipautoritet og skal afklares eller udløse den nødvendige bredere kontrol. En ændring af selve udvælgelsen kræver særskilt kontrol af dens normale positive og negative kontrakter.

PG/C/I/T holdes adskilt fra det aktuelle kildebevis. Genbrug kræver verificeret uændrede relevante input, en autentisk kvalificeret forgænger og den normale bevislæser. Rapporten skal skelne mellem faktisk udført, genbrugt, sprunget over og ukendt. Et grønt målrettet kildejob må ikke beskrives som en ny PostgreSQL-, native- eller national udførelse.

De gældende produktionskrav består: central runtime-sandhed, original B før S, hård no-loss, fulde artifact- og releasegates efter hydrering samt de krævede offentlige kontroller. Denne dokumentation ændrer ingen produktionsgate, SQL, modelbinding, version eller geodata. Indtil den nye vej er implementeret og kvalificeret, gælder den eksisterende leveringsvej uændret. Samlet CI og offentlig levering af den nye normalvej er åbne; alle fem mål består.

V3's beståede syntetiske Linux-gendannelse er et afgrænset filsystem-, COPY- og Auth-bevis. Den kvalificerede 42704-ændring giver sikker rollediagnostik; den beviser ikke, at den tidligere ægte GRANT_ROLE/42704-fejl er afhjulpet. Ægte arkivgendannelse, brugbar produktionsreserve, rotation og Free-klarhed kræver deres egne faktiske beviser. Se håndbog 89.342.

## 10. november — Pages og backupprøver følger deres faktiske ændringsområde

En typisk fuld kildekontrol brugte 49 minutter på kildekode, 52 minutter på PostgreSQL og 14 minutter på nationale prøver. Den gældende Pages-rettelse ændrede ingen af de 148 registrerede PostgreSQL-input eller de tre model- og fortsættelsesbindinger. Den krævede stadig bred kontrol, fordi den også ændrede den normale vejrhentning, lagring og adgang til de beskyttede forgængere.

Den korte kontrolvej bruger den eksisterende ændringsanalyse til to afgrænsede tilfælde. Justering af ventetid, observationer og kendte Pages-statusser kan bruge de eksisterende Pages-prøver, når kaldere, adgang, skrivebetingelser og prognoseforløb er identiske. En ændring begrænset til restore-fixturen kan bruge dens syntetiske selvtest efter uafhængig gennemgang af hele den ændrede fixture. Den faste testkommando får kun nødvendige værtindstillinger.

Ændrede SQL-, model-, vejr-, tilladelses- eller andre ubundne input kræver fortsat fuld kontrol. En kumulativ sammenligning må omfatte netop denne registrerede kontrolkode og beslutning, når de fortsat bliver selvstændigt gennemgået. Et senere kort bevis påstår hverken at have kørt PostgreSQL eller national validering. Den offentlige prognoses data- og udgivelseskontroller består. Den faktiske tidsbesparelse måles først i GitHub.

Bevislæseren accepterer den allerede kendte ældre kontrolrækkefølge og den aktuelle rækkefølge med det præcise DMI-installationstrin før kildeplanen. Native- og nationalbeviser skal stadig stamme fra den faktiske, afsluttede kontrol i den krævede rækkefølge. Et ukendt eller sprunget trin godkendes ikke.

## 1. november — præcis D1-registrering og bevaret native-kontrol

Den lokale private enable-efterfølger registrerer den fælles Worker-bindingslæser som reel D1-produktkode og den eksisterende transient-retry-prøve som normal D1-prøve. De konkrete nye controller-/testkanter og ressourcer tilføjes uden at fjerne gamle grænser. Produktkode ommærkes ikke til test-only.

Syv manglende initializerhashes stammer fra den tidligere 785-lookbackrettelse: scanneren binder konservativt de nye jobs-/phase-initializere til otte allerede eksisterende læse-, kalder- og skriveforekomster. Selve udtrykkene og native-koden er uændrede i denne efterfølger. Kun de præcist gennemgåede fire dependency- og tre bindinghashes tilføjes; scannerregler, gamle hashes, kommandoer, rettigheder og afslag bevares.

En samlet statisk fortegnelse over de normale 21 kontrol-/D1-/dokumentationsmål med adminUI-forældrekalderen, 236 kildefiler og 601 ressourcer fandt kun fem yderligere dependencyflader i den uændrede assistentkontrakt. De stammer fra den tidligere identifikationsrettelse, herunder RegExp.exec og policy-/prompt-/validator-wrappers. Kun disse fem konkrete objekthashes registreres med hele deres oprindelige kildeidentitet; ingen ny I/O, ejer, ressource eller scannerregel tillades. Hele gamle kalderscope og orakler bevares. Statisk lukning er ikke en grøn kildekvalifikation, hosted effekt eller tidsgevinst.

De gamle hele registryorakler får kun en hashbundet helbyteinverse før deres oprindelige assertions; den nye rå kontrol kræver samtidig præcis de reviewede tilføjelser. PostgreSQL-/modelinput, SQL og data ændres ikke. Faktisk normal plan, kildekvalifikation og autentisk FULL-forgænger kræves fortsat; registreringen giver ingen hosted kvalifikation, aktivering eller påstået tidsgevinst.

## 1. november — find det autentiske fulde kildebevis

Den korte kildevej søgte kun seks forfædre tilbage. Et fortsat gyldigt fuldt kildebevis kunne derfor falde uden for søgningen efter flere almindelige merges, selv om alle beskyttede model- og PostgreSQL-input var uændrede.

Den lokale rettelse bruger højst én henvisning fra den eksisterende ROOT-gennemgang som et ubetroet sted at lede. Den skal være en virkelig forfader til den aktuelle fælles kilde. Derefter kontrolleres hele den kumulerede ændring samt det oprindelige fulde GitHub-bevis, native-bevis, identiteter, integritet og frister gennem præcis de normale læsere. En henvisning giver aldrig i sig selv adgang, og et målrettet bevis bliver ikke et fuldt bevis. Den eksisterende begrænsede søgning, transportbudgetter og efterfølgende komplette ROOT-gennemgang bevares. En ubrugelig henvisning må ikke ændre et eksisterende CONTROL-afslag til automatisk fuld kontrol.

Workflowets faktiske indgang bevarer desuden kun det faste valg og en lukket fejlkode, når fuld kontrol kræves. Rå fejltekst eller privat indhold udskrives ikke. Normale målprøver og præcis GitHub-kvalifikation er fortsat krav; lokal forberedelse er ikke leveret tidsgevinst. Produktionsdata, SQL, scoremodel, administratoropsætning og geometri er uændrede. Alle fem hovedmål består.

# DEC-0302 – Ændringsbaseret validering og oprydning i kontroller

## Genbrugt fixtureopsætning skal bindes til det faktisk udførte udsnit

Tre normale mål for deling og tidsskyderen bruger kun den faste, rene opsætning først i en eksisterende testfil. De må ikke kræve, at senere, ikke udførte tests i filen er uændrede. Forbrugeren kontrollerer derfor den entydige slutmarkør og hele SHA-256 for præcis den opsætning, som dens loader udfører. De oprindelige opsætningsbytes er bevaret identisk; ingen produktmodul, modeldata eller gammel funktions-/negativprøve erstattes. De nye adminsærskilte imports placeres uden for den delte opsætning.

Ukendt eller ændret kode inden for det udførte udsnit afvises stadig. Ændringer efter dets grænse giver ingen tilladelse til at udføre dem som opsætning. Denne afgrænsning fjerner en unødvendig helfilskobling; den ændrer ikke produktets kontroller. Normale relevante mål og præcis samlet kildekvalifikation skal fortsat bestå.


## 1. november — admin skal kontrollere den oprindelige modelpakke

Den lokale adminrettelse holder to læsninger af samme offentlige generation adskilt. Modelkontrollen får den oprindelige, hash- og modelbundne startpakke med dens faktiske referencetime og navne. Overblik og kysteditor beholder den normale aktuelle prognosevisning. Et senere tidspunkt eller navne, som den aktuelle projektion har omdannet til zone-IDer, må ikke udlægges som den oprindelige startpakke. Den strenge sammenligning af model, profil og scoretilgængelighed bevares; metadata omskrives ikke for at få kontrollen til at bestå.

Den nye læser bruger den eksisterende verificering og deler den normale igangværende hentning. Administratorens to importveje bruger samme særskilte cacheadresse; HTML og service-worker følger den samme adresse. Hovedkortets imports, scoreformel, kilder, vejrtal, administratorpunkter, geometri, version, modelbindinger og PostgreSQL-input er uændrede.

Den faktiske normale kalderprøve består med oprindelig referencetime og navne, uændret aktuel visning, én fælles hentning samt afvisning af afvigende metadata og blandet model. De eksisterende admin-, modulversions- og browserkildekontroller består også lokalt; det er ikke offentlig levering. Præcis kildekvalifikation, sikker levering efter afsluttet writer og målrettet administratorafprøvning på den leverede kode er fortsat åbne. Den korte kontrol skal følge den konkrete påvirkning og bevare ukendt eller bred påvirkning som udvidet prøveomfang. Alle fem mål består; skiftende kørsels- og leveringsbeviser føres i det private checkpoint.


Pages-controller og workflow registreres som delingsproduktkode med deres normale controllerprøve; produktkode er ikke test-only eller databaseudførelse. De gamle konservative import-/læse-/bindingflader og hele PG143/C100/I99/T12 bevares. Den faktiske direkte PR-plan og kumulative plan fra den kvalificerede FULL-forfader skal begge kontrolleres; kontrolændringen kræver den eksisterende CONTROL-suite og eksakt uafhængigt ROOT-review. Ukendt eller fælles påvirkning udvider prøverne. Nye præcise kildeplaner, kvalifikation og sikker levering er stadig åbne; detaljeret evidens føres privat.

En negativprøve for Git-filers executable-mode skal have samme mode på arbejdsfilen og i indeks/commit samt bevise rent checkout, før den forventer afvisning af en leveringsfils mode. Kun at ændre indekset efterlader på Linux en anden, tidligere afvisningsgrund. Testfixturen følger nu denne rækkefølge; produktets clean-head-kontrol og forventede modeafvisning bevares.

Den normale forberedelse af historiske kildepins henter kun en manglende commit og bruger ikke depth-begrænsning. En lokal Git-reproduktion påviser, at det tidligere ubetingede depth=1-kald gjorde et fuldt checkout shallow og brød forfaderkontrollen trods tilstedeværende objekter. De konkrete commit-/trækontroller består. Kun den gennemgåede hele workflowovergang er registreret; dette er ingen generel kort godkendelse af senere workflowændringer.

De syntetiske kildeprøver får nu et afgrænset host-/CI-miljø frem for vejrhentningens produktionsindstillinger og leverandørnøgler. Den normale CLI-prøve påviser arvet miljø som rødt og det samme forløb med isoleret miljø som grønt; en faktisk fejl i et valgt mål forbliver rød. Historiske updaterprøver får kun den præcise ydre helfilinverse for READY-kalderrettelsen, før deres uændrede gamle orakler. De konkrete PostgreSQL- og modelinput ændres ikke; kontrolkodens egen kvalifikation og uafhængige review består. Den uændrede Python-provenanceprøves observerede timeout er et særskilt åbent FULL-testbudgetproblem, ikke en bestået prøve eller et bevis for en produktregression.

Den korte PR-kontrol er faktisk kvalificeret. Den almindelige vejrkalder faldt imidlertid tilbage til den brede kildekontrol, fordi dens egen Git-adapter kasserede batch-input. Den afgrænsede efterfølger ændrer kun adapterens stdin til pipe. Den eksisterende integrationsprøve udfører nu også den faktiske top-level check-indgang og kræver både required=false og den skrevne præcise locator. Den normale CLI er rød før og grøn efter rettelsen; ny præcis GitHub-kvalifikation og virkning i en almindelig vejrhentning er fortsat åbne. Et vellykket kald med en injiceret Git-læser beviser ikke den normale kalder, når den ejer sin egen adapter. Bevar eksisterende byte-/tidsgrænser, offline-Git, kildekontrol og alle afslag.

De valgte mål køres fortsat én ad gangen, men producenten venter nu asynkront på hver proces’ faktiske close. Dermed kan forælderens timere og netforbindelser arbejde under prøverne. Program, argumenter, timeout og den strenge PASS-betingelse bevares. Den normale timerregression påviser den tidligere blokering; netfejlens konkrete årsag er endnu ikke bevist.

Den første faktiske målrettede Linux-kørsel gennemførte de valgte prøver uden ny native SQL, men stoppede i den efterfølgende GitHub-genlæsning før udstedelse af kvitteringen. Den afgrænsede slutdiagnose skelner nu faste transport-/HTTP-kategorier uden rå fejltekst, nøgler eller svarindhold. Samme to læsninger, grænser og røde udfald bevares; ingen automatisk gentagelse eller påstand om offentlig levering. Den oprindelige transportårsag er fortsat ukendt; en ikke-reproduceret forbindelseshypotese giver ingen rettelsesautoritet.

### Afgrænset rettelse af genoptaget beregning

Den normale beregning kan få et nyt hul i strømhistorikken, selv om den forrige gyldige tilstand var fuldt klar. Updaterens kalder skal derfor give de tre allerede validerede kompagnonkilder mulighed for den eksisterende lokale vurdering af ufuldstændig historik. Den må ikke kræve, at alle senere timer stadig er READY. Legacy-, kold- og manglende initialisering bevarer deres særskilte grænser. Den strenge rollbackkontrol, numeriske state, scoreformel og 48 reelle timers modning ændres ikke.

Fejlmekanismen er reproduceret i den normale produktionskalder. Den lokale kalderrettelse og den eksisterende strenge rollbackprøve består; deres PostgreSQL-, C/I/T- og modelbindingsinput er uændrede. En præcis helfilovergang og de to relevante normale mål registreres i den korte kontrolvej. Faktisk GitHub-kvalifikation, sikker genoptagelse, offentlig vejrlevering og tidsgevinst er fortsat åbne. De nye lokale domæne-/producent-/forbrugerkaldere er prøvet med ægte Git og syntetisk transport; det er ikke en ny SQL-eksekvering eller offentlig levering.

**Dato:** 2026-10-30
**Status:** Ejerbeslutning; første afgrænsede kontrolvej er kildeleveret; faktisk målrettet levering og målt tidsgevinst er åbne
**Besluttet af:** Ejeren gennem direkte instruktioner i den aktuelle samtale

## Den konkrete domænekontrakt — lokal integration31. oktober

Den nye særskilte type `weather-source-targeted-domains-v2` bevarer tekst-V1 og dens bevisnavne. Producent og forbruger genberegner selv hele ændringsplanen og de normale direkte/indirekte læse-, import- og kommandoforbindelser på committed Gitobjekter. En sammenligning af de143 gennemgåede PostgreSQL-input er nødvendig, men ikke alene tilstrækkelig: nye eller ukendte modul-/data-/procesforbindelser må ikke falde uden for inventaret. Hele C/I/T og de autentiske frosne ankre består. Nye migrationer og package-scopes skal medregnes. Domæne- og plandigests skal være ens på et PR-head og en faktisk merge med samme hele træ; commitidentiteten bindes særskilt.

PostgreSQL og historisk584-national kan være ikke relevante for en sådan afgrænset ændring. D1 kan samtidig have en faktisk syntetisk SQLite-prøve, og den aktuelle Candidate-G-audit kan have sit eget konkrete syntetiske mål. Disse udsagn holdes særskilt; ikke-relevans, udførelse og genbrug ommærkes ikke. Kun faste normale kommandoer med faktiske beståede resultater giver en kvittering. Parent-/childmål må ikke udføres dobbelt. De korte mål skal kunne køre i deres faktiske tidlige runnerfase uden en skjult afhængighed af senere, oversprungne installationer.

Tillidsændringer giver `CONTROL_QUALIFICATION_REQUIRED`. ROOT gennemgår hele ændringen uafhængigt og skriver en fast reviewreference i den eksisterende kilde-PR. Producent og forbruger genlæser den gennem den allerede benyttede friske GitHub-læser. Referencen binder PR/head, den kvalificerede FULL-forfader, hele inventaret, dependency-closure, planen og det private reviewdigest. Manglende eller modstridende review stopper præcist; det må hverken autorisere et skip eller automatisk starte den samme dybe prøve igen. Reviewreferencen skal være stabil inden for hvert forløb. Ved et senere forbrug kan et nyt frisk ROOT-review af samme præcise kilde og plan bruges; V2-artifactet påstår ikke at bevare et historisk reviewdigest.

Den eksisterende faktiske FULL-forfader, senere negative/ukendte kørsler, præcis PR/merge og hele kildeindholdet genkvalificeres fortsat. De normale22 workflowtrin og den lukkede64-kald/60-sekunders læseramme genbruges; oversprungne trin kaldes ikke udført. Ny kontrolkode kræver sin reelle korte kvalifikation, og en kendt relevant fejl er fortsat rød. Nye offentlige data bevarer de normale data-, privatlivs-, original-, no-loss- og deploykontroller.

Koden er under lokal integration. Første komplette V2-kalderforløb, faktisk GitHub-kvalifikation, levering og tidsgevinst er åbne. En lokal ren inputhelper, et grønt strukturmål eller en beskrevet kort profil afslutter ikke opgaven. Ingen ny service, nøgle, plan, model-/versions-/SQL-udstedelse eller produktionsaktivering følger af denne kontrakt.

## Præcisering31. oktober — tidsforbrug og fremadrettet594-V2

Ejeren afviser flere timers kontrol som acceptabel normal leveringsvej, uanset ændringstype. Det er et krav om konkret forbedring af gennemløbet, ikke tilladelse til falsk test- eller databevis. Mål faktisk tid i de nødvendige normale forløb, fjern gentaget arbejde, og dokumentér hvad en ændring reelt kan påvirke. En forklaring på, hvorfor kontrollen er langsom, afslutter ikke opgaven.

Den nye lokale594-V2 ligger i de eksisterende tre kontrollere og to normale prøver. Den kræver66 hele moduler, fem datafiler,72 SQL-filer,13 autentiske frosne ankre, egne kontrolbytes, eksplicitte package-scopes samt uændret faktisk runtime og PostgreSQL-programkvartet før og efter. Den oprindelige fase skal være faktisk EXECUTED med efterfølgende upload; en genbrugslocator skal ende dér. Senere negativ/ukendt evidens, ændret kilde, runtime, attempt eller artifact giver ingen genbrugstilladelse. V1 og593-V2 bevares særskilt og bliver ikke bagudrettet594-V2.

Den normale594-producent, nationalrollen og FULL-forbrugeren genlæser den nye type. Nationalkvitteringens syv nativekrav følger den faktiske status/oprindelse; historisk584-national må fortsat aldrig kaldes aktuel594-national. De to eksisterende lokale mål har54 PASS; en ny særskilt transportprøve har1 PASS uden rigtig SQL. Første faktiske Linux-V2-eksekvering, senere faktisk REUSED og målt tidsgevinst er åbne. Selve første dybe kvalifikations lange kæde og den brede kildematrix er ikke løst af genbrugsændringen alene.

Den nye594-læser bruger alene den eksisterende lukkede source-ramme på64 faktiske HTTP-kald og60 sekunder. Gamle593-native24/60, JSON-/ZIP-lofter, streaming og headeradskillelse bevares. En normal fysisk transportprøve viser, at en gyldig genbrugslocator med to senere kørsler kræver25 hop: den gamle24-vej gav unødigt fuld udførelse, den nye594-vej genbruger samme faktisk udførte oprindelse. Reel64-/60s-overskridelse stopper fortsat sikkert. Dette er en særskilt ny lokal prøve, ikke gentaget54-casekørsel eller målt hosted tidsgevinst.

D1-kode og007-forslag, PostgreSQL/modelkode, historisk584-national og en aktuel Candidate-G-auditfixture er forskellige domæner. Tom intersection med modelinput er ikke i sig selv bevis for, at enhver database- eller nationalprøve er irrelevant. Den aktuelle tekstprofil må ikke give blandet kode/DDL en falsk N/A-kvittering. Udvidelse skal følge faktisk normal kalder og relevante afhængigheder uden at bygge et ekstra kontrolbootstrap alene for at flytte samme ventetid.

## Beslutning

Testomfanget skal følge ændringens faktiske påvirkning og relevante afhængigheder. Uændrede, uvedkommende områder skal ikke automatisk udløse dybe prøver. Korte prøver af den normale kæde kommer tidligt; overflødige, gentagne og erstattede kontroller fjernes fra den normale leveringsvej.

Princippet gælder hele forløbet: kildekontrol, databasekontrol, nationale prøver, build, upload og deploy. En kontrol skal beskytte et konkret krav og være relevant for den aktuelle ændring. Mængden af grønne kontroller er ikke et selvstændigt kvalitetsmål.

594-efterfølgeren registrerer additivt de fem faktisk gennemgåede tekstrammer efter normal versionssynk. Hele de gamle 593-rammer bevares. Før og efter skal matche samme præcise ramme; versionsblanding eller ukendt import, selector, kode, markup og escaping giver fuldt omfang. Aktuel releaseversion er ikke i sig selv en godkendelse, og der anvendes ingen generel versionsnormalisering. Lokal rammeprøve og normale producent-/forbrugermål er ikke en faktisk målrettet GitHub-levering eller SQL-eksekvering.

## Konkret testplan for hver levering

1. Vurdér hele den faktiske kildeændring og dens reelle direkte og indirekte afhængigheder. En lille diff er ikke automatisk lille risiko.
2. Vælg de relevante eksisterende mål og nødvendige korte fælles integritetskontroller. En ny regression skal faktisk være registreret i leveringsvejen.
3. Kør en kort prøve gennem den normale berørte kalder tidligt, før de dyre kontroller. Brug eksisterende gyldige gemte data eller relevante syntetiske fixtures uden at fabrikere produktionsproveniens.
4. SQL, model-, state- og checkpointændringer får relevante dybe prøver. Et ikke-berørt databasedomæne markeres ikke relevant for denne ændring; det påstås aldrig udført eller genbrugt uden bevis.
5. Ukendt eller fælles påvirkning udvider omfanget. En kendt relevant fejl forbliver rød.
6. Samlet tidsforbrug og den normale prøves faktiske dækning skal kunne vurderes. Mål i de nødvendige kørsler frem for ekstra fulde prøver kun til måling.

## Historik og oprydning

Gennemgå og fjern eller flyt aktuelle prøver, der er gentagelser, forældede eller erstattet af bedre beskyttelse. Historiske uforanderlige kildebanker, SQL-originaler og deres autenticitet bevares. De er forskellige fra en aktuel test, der alene kræver gammel package-tekst eller en gammel workflowstreng ved en legitim ombygning. En gammel nyttig beskyttelse må først udgå, når det er konkret dokumenteret, hvordan kontrakten fortsat dækkes.

Gyldig tidligere evidens kan bruges for uændrede relevante input og forudsætninger. Udførelse, genbrug og ikke-berørt scope er tre forskellige udsagn og skal beskrives ærligt. Gamle V1-receipts ommærkes ikke til V2; et nyt testvalg er ikke et nyt SQL-bevis.

### Konkret afgrænsning af privat eksportprøve — 31. oktober 2026

En privat eksporttest skal beskytte den normale installations-/export-/adgangs- og renderkontrakt. Den må ikke kræve historiske hele dashboardfiler gennem flere versions-, label-, kontotæller- og vejrauditinverser, når disse bytes ikke er eksportens kontrakt. Workflowets præcise installationsarm, publisherens destination/adgang og deres konkrete negative mutationer bevares. Den aktuelle normale learning/render/mount-kobling testes i stedet med samme host og aktuelle adgangsobjekt, alle aktuelle faneskift og negative mutationer for fjernet, duplikeret eller ubetinget mount, forkert adgang/host/import og forkert routing. En ægte relevant fejl forbliver rød.

Historiske dashboardorakler bevares som særskilte CODE/DATA-prøver fra ét kildefast ægte Git-head/træ/stipar med hele byte-/SHA-kontroller. Ukendt sti, head, træ, ændrede bytes og caller-overrides afvises. Den aktuelle rå UI prøves selvstændigt gennem normal import/render/adgang og den eksisterende initial-dashboard-kalder; historisk kode er ingen native- eller runtimeadgang. Der tilføjes ikke en stor heltekstinverse for irrelevante aktuelle UI-tekster.

En eksisterende målprøve er først en del af leveringsbeviset, når den faktisk er kaldt i den normale CI-vej. Den allerede forberedte initial-dashboard-prøve kobles derfor én gang til den eksisterende callers-deltest; der oprettes ikke et nyt bredt workflow eller en ekstra dyb suite. Dens normale loading/failure/retry/draft-adfærd skal faktisk udføres i den næste præcise sourcekvalifikation. Historiske model-/SQL-orakler i andre tests, metadata- og produktgates, gamle originaler og uforanderlige kildebanker ændres ikke. Lokal Node-afprøvning er fortsat ikke GitHub-/Linux-/offentlig leveringsbevis.

En særskilt normal rollback-kontrol skal afvise gennem sine allerede eksisterende små metadata, før den åbner store payloads. Den konkrete lokale CLI-ændring flytter den uændrede afvisningsblok til en helper og læser tre små metadata før de seks kendte negative afvisninger og fem store payloads. Den fulde positive auditkrop, no-loss-/SQL-/modelgates og deres konkrete krav bevares byteuændret; en afvisning bliver ikke en accept. Den eksisterende normale målprøve er faktisk gennemført. Før-/efter-tidsgevinst er ikke målt og må ikke påstås. Det er en konkret failfast-forbedring, ikke tilladelse til at springe positiv kvalifikation eller datakontrol over.

### Deterministisk normal reserveprøve — 31. oktober 2026

Den afgrænsede ændringsbaserede kontrolvej har bestået sin fulde kildekvalifikation og er lagt i main. Det er ikke bevis for en faktisk senere TARGETED-levering, automatisk nativegenbrug eller målt tidsbesparelse. De første korte profiler er fortsat afgrænsede; ukendt eller fælles påvirkning vælger fuldt omfang. Vejrhentningens separate originalovergang er ikke løst af denne kontrollevering.

En efterfølgende kildekontrol fandt en tidsfølsom antagelse i Open-Meteo-PART-prøven: den krævede mindst én HTTP-start inden for 80 ms, selv om normal banklæsning og første checkpoint indgår i samme frist. Den lokale testrettelse styrer alene testens monotone ur under rigtig bank-I/O. Setup på 0/79/80/81 ms kræver præcist 1/1/0/0 starter; uændret pacing afviser næste start. Requests, udskudte opgaver, bank og cursor skal følge faktisk start. Produktkode, 800-loft, 150-ms-pacing, samlet deadline og parameterafslag ændres ikke.

Førfejlen er reproduceret gennem normal forsinket banklæsning; den rettede normale prøve og konkrete negative mutationer består lokalt. Den præcise nye GitHub-kvalifikation og offentlig effekt er åbne. Ingen SQL- eller national produktionsprøve påstås udført eller genbrugt af dette lokale testbevis. Se DEC-0302; detaljeret drifts- og testbevis føres privat.

## Produktion og leveringsgrænser

Nye friske produktionsartifact bevarer relevante fulde data-, original-, modelbindings-, privacy-, no-loss-, release- og deploykontroller. Source-/SQL-testvalg må ikke give adgang til datatab, falsk provenance, ændret kildeprioritet, admin/geometri, scoreformel eller omgåelse af konkrete afvisninger. Ingen produktionsændring under aktiv writer.

Denne beslutning erstatter ældre blanketformuleringer om samme brede source-/databasepakke ved enhver rettelse som arbejdsprincip. Den er ikke i sig selv en teknisk ændring af eksisterende gateprotokoller og giver ikke ret til at kalde en uafsluttet eller rød kvalifikation grøn. Den tekniske ændring får egen gennemgået integration og relevant kvalifikation; det igangværende vejrrettelsesforløb fortsætter på sin allerede igangsatte kvalifikation.

## Aktuel implementeringsstatus

Lokalt implementeret er stop efter ugyldig bindingpreflight, normale tidsrækker, den tidlige normale overgangsprøve samt en ændringsplan på hele den faktiske Git-diff. De første korte profiler omfatter navngivne dokumenter og præcist afgrænsede tekstfelter i Om RavRadar og læringsmodulet; fælles, ukendte og blandede ændringer vælger fuld kontrol. Dette er endnu ikke installeret testudvælgelse.

Den lokale FULL-baselinekvalifikator kræver faktisk grøn fuld kildekontrol, native- og nationaltrin, hashbundne rapporter, samme repositories/PR/merge og en rigtig Git-forfader. Den særskilte TARGETED-rapport bevarer præcist det valgte testomfang og mærker database/national som ikke relevante og ikke udført. En historisk nationalprøve bliver ikke til bevis for aktuel national drift. Producenten genberegner hele sin Git-plan; forbrugeren kræver selvstændig kvalifikation af den faktiske merge og tilsvarende kildeindhold.

Producentkoordinatoren er også implementeret lokalt. Den afleder selv PR, HEAD, job og den komplette kumulative diff, opdager og kvalificerer en fuld forfader og afvikler kun planens faste kommandoer uden shell eller caller-valgte spring. Ren kilde og identitet kræves før og efter. Utilstrækkelige forudsætninger vælger den eksisterende fulde vej; et fejlet valgt mål eller drift under prøven stopper rødt. Den lokale normale kalderprøve bruger ægte små Git-repositories og syntetiske transport-/målprocesser; den er ikke et live GitHub- eller produktbevis.

Den lokale forbrugerhelper kræver den faktiske main-merge med producenten som direkte forælder, identisk helt Git-træ og kildeindhold samt præcis grøn TARGETED-kvalifikation. Ikke-berørte trin skal faktisk være sprunget over, og den særskilte rapport må ikke kaldes fuld kilde-/SQL-eksekvering. Den fulde baseline kvalificeres på ny, den komplette kumulative plan genberegnes, og den eksisterende kontrol af senere røde eller uafklarede kildeforløb genbruges uændret. Lokale normale Git-/transportprøver er ikke live genbrug.

Workflow, normal CLI og afgrænset locator-opdagelse er nu sammenført lokalt. Den oprindelige digest forbliver skrivefri og uden netkald. Den nye udtrykkelige CI-indgang vælger kun TARGETED efter komplet plan og kvalificeret FULL-forfader; ellers bevares normal FULL. Opdagelse er alene en adresse til beviset og giver ingen selvstændig grøn status. Forbrugeren kvalificerer det fundne bevis på ny. Den normale source-adapter deler én lukket ramme på 64 faktiske HTTP-kald og 60 sekunder gennem opdagelse, forbrug og historisk FULL-kvalifikation; signed ZIP-læsninger tælles med, og bytes, afbrydelse og headeradskillelse bevares. Den almindelige native-reader beholder 24 kald og 60 sekunder. En senere relevant rød eller uafklaret kørsel må ikke skjules af en ældre grøn; den normale manuelle vejrindgang registreres med sin faktiske job-/trinkontrakt.

Historisk kvalifikation og forbrug følger den eksisterende FULL-kontrollers adskillelse mellem committed kilde og centralt hydreret runtime. Hele Git-træet, HEAD, ref-integritet, forfader og den komplette ændringsplan kontrolleres fortsat. Normal central hydrering skal ikke nulstilles eller afvises som en kildeændring. Producentens egne før-/efterkrav om ren kilde består, og friske produktionsdata kræver stadig alle normale runtimegates.

Producentens særskilte FULL-forfaderkvalifikation bruger samme eksisterende lukkede source-adapter og dens præcise callback-par. Den må ikke utilsigtet arve native-læserens mindre ramme, når senere kildeforløb skal kontrolleres. De små bevispakker gennemlæses i kvalifikatorens normale vej; der tilføjes intet cache- eller budgetlag. En normal målprøve med flere legitime senere jobtilsyn reproducerer den tidligere unødige FULL-fallback og består efter rettelsen. Overbudget, ukendt eller negativ evidens bevarer sikker FULL-fallback; ingen SQL-eksekvering påstås af målprøven.

Den lokale V2-native-opfølgning retter en påvist afvisning af en allerede kvalificeret oprindelse efter merge: GitHubs run-projektion kan legitimt have tom pull_requests. PR-nummeret bindes til de hele artifactbytes, og den rigtige PR hentes og kontrolleres selvstændigt både før genbrug og ved slutfriskhed. Manglende eller modstridende identitet afvises; ingen array ommærkes. En lokal før-/efterprøve med de samme autentiske gemte bevisbytes foreligger. Den er ikke et nyt SQL-bevis eller bevis for faktisk automatisk genbrug. De nye kontrolbytes skal selv kvalificeres; et ældre kontrolhash får ingen bagudrettet godkendelse.

De eksisterende 22 runtime-trin bevares. I TARGETED skal trin 6–20 faktisk være sprunget over; kildeidentitet, producentens rene kilde og upload af den særskilte målrapport skal stadig være gennemført. I FULL bevares de eksisterende dybe programmer og deres krav. Gamle whole-workflow-prøver, herunder V1-mutationsførbilleder, får kun deres originale helfil efter en streng inverse af netop den gennemgåede integration; andre forskelle afvises. Assertions og negative mutationer bevares. V2 kontrollerer det faktiske workflow uændret. Nye kontrollere er registreret i den normale FULL-vej.

Samlet gennemgang, den første fulde kildekvalifikation af selve kontrolændringen, sikker levering, en faktisk senere TARGETED-levering og målt tidsvirkning er fortsat åbne. Ukendte eller fælles ændringer får ikke korte profiler. Bredere relevant udtynding af UI-/databaseprøver er heller ikke afsluttet. Den akutte vejrrettelse leveres særskilt og må ikke forsinkes af denne lokale kandidat. Detaljeret, skiftende run- og testbevis føres privat.

## Placering af hukommelse

RDKS er beslutningskilden; AGENTS og CODEX_START_HERE giver kort obligatorisk indgang. Målet behøver kun et stabilt princip og henvisning, ikke kopier af hele den skiftende testplan. Checkpointet gemmer faktisk leveret/forberedt status og næste konkrete trin. Alle fem hovedmål og fristen 18. november 2026 bevares.

## 3. november — normal forælder for ændret browsercachekæde

Den fulde klientkontrol påviste, at app og delingsknap brugte den nye kontraktadresse, mens datalæseren stadig importerede den gamle. Den afgrænsede rettelse fører den samme adresse gennem datalæseren og giver appens datalæserimport en frisk cacheadresse. Zone, tidspunkt, søgemåde, sprog, vejrdata, model og scoreformel bevares.

Den eksisterende browsercacheprøve skal indeholde de faktisk allerede leverede adresser. Den samme prøve har afvist både den oprindelige kontraktforskel og genbrug af den gamle datalæser efter kun den første rettelse. Begge nødvendige produktændringer består nu gennem den normale test:map-timeline-indgang. Alle gamle assertions bevares; der tilføjes ingen testgruppe, version, binding, SQL eller produktionsændring. Præcis ny GitHub-kvalifikation og faktisk domæne-/klientlevering er fortsat åbne.

Ved ændringer af appens, bootstrapens eller delingens indlæsnings-/cachekæde bruges den eksisterende normale test:map-timeline-forælder tidligt. Den omfatter delings-/tidsskyderprøven og panel-/generationsprøverne; en enkelt vellykket bladprøve dækker ikke alene modulidentitet og allerede installeret browsercache. Kør ikke samme blad endnu en gang gennem en anden lokal indgang. Dette ændrer ikke kontrolregistret eller kravene til frisk GitHub- og offentlig kvalifikation.

## Tillæg 3. november 2026 — præcis OM-køkontrol i eksisterende kontrolvej

Den lokale registrering omfatter kun Open-Meteo-komponentproducenten, dens transport-/lagerruntime og den eksisterende runtimeprøve. Den genbruger DOMAINS_V2/controls, den lukkede import- og ressourcefortegnelse samt den normale OM-prøve. Fælles scalar-/CP-runtime får ingen ny ændringsadgang. Ukendt ejer, import, læsning eller binding kræver fortsat FULL.

Et kortere forløb kræver uændrede faktiske PG/C/I/T-input, autentificeret fuldt kontrolleret forfader, uafhængig Root-gennemgang af den præcise head og hele diff samt faktisk udførte normale mål på den erklærede runtime. Direkte og kumulerede ændringer og den friske PR-, job-, attempt-, træ- og mergeidentitet kontrolleres af de eksisterende producere og forbrugere. Et registreringsflag, en metadataanalyse eller lokal Node24-prøve er ikke et Node22-kildebevis. Ingen databaseprøve må kaldes udført, når den alene er irrelevant for ændringen.

Dette er lokal forberedelse af den præcise OM-køleverance. Registreringens, planlæggerens og det gamle helorakels bytes afgrænses samlet; tidligere historiske assertions bevares gennem den præcise helinverse. Aktuelle funktionstest følger den tilsigtede nye kanoniske køorden. Den igangværende særskilte metadata-PR får ingen ny kontrolvej af dette tillæg. Friske produktionsartifact beholder deres fulde relevante data-, integritets-, privacy- og leveringskontroller; faktisk offentlig dækningsgevinst og SOURCE-aktivering følger ikke af et kortere kildetrin.

### 3. november — den faktiske Open-Meteo-bankkalder følger med

Den korte profil valgte runtimeprøven, men ikke den eksisterende bankprøve. Den brede kontrol fandt derfor først de to gamle fixtures, som antog inputarrayorden. De tre allerede registrerede Open-Meteo-ejere vælger nu begge normale prøver præcis én gang. Kun banktestens gennemgåede importlukning og den nye normale plannerprøves konkrete afhængigheder føjes til fortegnelsen. Ingen ny ejeradgang, produktkode, budget, kildeprioritet eller ændring af plannerens algoritme.

Den normale plannerprøve har reproduceret den manglende bankkommando. Den nye prøve afviser fortsat en ukendt import, læsning og refleksion, ændrede PostgreSQL-/modelinput og ukendt ejer. Det gamle orakels helfilinverse accepterer kun den præcise nye fortegnelse og bevarer alle gamle assertions. Den samlede klient- og kadencekandidat kræver stadig FULL. Lokal plan og bankprøve er ikke udført Node 22-/Linux- eller produktionsbevis.

## Tillæg 14. november 2026 — præcise delings-, ejer- og progresskontrakter

Tre naturlige områder ejer seks eksisterende regulære stier. `sharing` ejer `scripts/forecast-share/handler.mjs` og `scripts/test-forecast-share-projection.mjs` og vælger hele normalmålene for timeline/HTTP og projektion. `ownerErasure` ejer `supabase/functions/_shared/trip-owner-erasure.js` og dens normale CLI-/readbackprøve. `weatherProgressRecovery` ejer `scripts/weather-component-progress-cache.mjs` og dens normale prøve og vælger hele den eksisterende SAVE/restore-gruppe samt audit-, native-checkpoint-, cold-wrapper- og scratchkaldernes mål. En blanding vælger unionen med almindelig deduplikering.

Kun ændringer af de eksisterende regulære filer får dette ansvar; tilføjelse, sletning og ændret mode afvises. Ukendte nabofiler og ændrede PG/C/I/T-input beholder FULL. Der tilføjes ingen head-/hash-kohorte, generel shared-undtagelse eller ny genbrugstilladelse. Ændret kontrolkode kræver fortsat frisk selvstændigt kontrolreview og hele det normale kontrolmål på det præcise CI-head.

Den valgte samlede progressprøve bruger allerede den normale CP-fixture. Producentens eksisterende credentialfri og tidsbegrænsede installation af `requirements-copernicus.txt` forberedes derfor også ved netop denne kommandostreng. Scalarprøvens adgang består, begge valgt sammen installerer kun én gang, og andre mål udløser ingen installation. Den eksisterende sanitiserede proces, 120-sekundersgrænse og fejl før måludførelse bevares. Lokal fokuseret kontrol er ikke en fuld scope-, Linux- eller PostgreSQL-kvittering.


### Historisk workflowinput og faktisk aktuelle kodeblokke

Den normale fremskridtsprøves ældre workflowasserter læser deres allerede fastlagte, autentiske workflowgrundlag. De aktuelle workflowkaldere og alle udførte Node-, Python- og Bash-blokke læses særskilt fra den aktuelle kilde. Historisk testinput giver ingen drifts- eller genbrugsautoritet. Det gamle orakel og alle sikkerhedsasserter bevares; der ændres ingen workflow, CLI, model, kvote eller produktionspolitik. Præcis kildekvalifikation og reel Linux-/Bash-afprøvning kræves fortsat.
## 24. november – kort afventning af en igangværende kildeafgørelse

I første kørsel for #1058 bestod alle 13 mål, mens den samtidige vejrhentnings kildeafgørelse stadig var uafklaret. Det udløste endnu en gennemgang af de samme mål. Ved afsluttende kvalifikation genlæser den lokale efterfølger den kendte afgørelse op til tre gange efter 10, 25 og 50 sekunder. De nye opslag bruger samme afgrænsede læsebudget og skal genfinde samme kørsel, forsøg, job og trin. Aktuelle afslag, manglende eller ændret identitet og fortsat uafsluttet kildeevidens spærrer stadig for kvitteringen. PR og gennemgang genlæses efter venten. Målingen på en almindelig GitHub-kørsel afventer.

### 24. november – afbrudt opsætning før databaseprøven

I GitHub-kørsel #1676 blev PR-jobbet afbrudt under installation af kildeafhængigheder. Den daværende prøve mistede muligheden for at genbruge en tidligere databaseafprøvning med samme input, selv om GitHub viser, at både databasen og kvitteringsuploaden blev sprunget over. Kildekontrollen medregner kun denne afbrydelse som en uudført databasefase, når workflowfilen er byteidentisk med den aktuelle, og kørslen, jobbet, det præcise opsætningstrin og alle efterfølgende trin stemmer. En tidligere gyldig kvittering og de aktuelle kildeprøver er stadig påkrævet. Afbrydelser senere i forløbet og samtidige job med uafklaret databaseaktivitet spærrer fortsat for genbrug. Virkningen i GitHub afventer.

**Tillæg 27. november.** #1776 blev afbrudt under den isolerede prøve af
råcachehåndteringen. GitHub registrerede databaseprøven og dens upload som
sprunget over. Kandidaten kan genkende det samme bevis ved afbrydelse efter
vellykket binding til Git-træet og før den fælles kildekontrol. Byteidentisk
workflow, uændrede databaseinput, fuldstændige trinstatusser og autentisk
databasekvittering med samme runtime er fortsat påkrævet. Afbrudt
kildekontrol, afbrudt databaseprøve og uafklarede trin stopper stadig genbrug.
Den aktive lokale prøve dækker forløbet. Ved ændring af selve producenten
kræves først en ny faktisk PostgreSQL-kvittering. Målt besparelse i GitHub
afventer en senere kvalificeret kørsel.

### Vejrvagtens GitHub-læser

Almindelige ændringer i vejrvagtens eksisterende skrivefri GitHub-læser
og dens egen prøve vælger hele vejrvagtprøven sammen med den faste
sikkerhedskerne. Prøven dækker de normale kaldere, genlæsning, samtidighed
og den enkelte bestilling. Producenten og læseren af kildebeviser samt
deres databasebeviser prøves, når deres egne kontrolinput er berørt.
Uafhængig gennemgang og de eksisterende krav for ændringer i tilladelser,
workflow eller beskyttede input gælder fortsat.

Den korte vej giver den hele planlæggerprøve op til otte minutter.
I den fulde kontrol #1694 bestod den efter 314 sekunder. Det tidligere
maksimum på 300 sekunder kunne afbryde samme prøve på den korte vej.

### Årsagstrin ved genbrug af databaseprøven

Når det normale GitHub-job vælger en ny databaseprøve efter afvist
genbrug, skriver det én fast kode for det senest påbegyndte kontroltrin
eller for den overskredne læsefrist. Koden skelner mellem aktuelle input,
runneren, GitHub-kørslen, oprindelsen og slutkontrollen. Loggen får ingen
fejltekst, SQL, rådata eller adgangsoplysninger. Genbrug kræver fortsat
samme bevis, og en afvisning fører stadig til den normale prøve.

I den fulde #1694 tog en ny databaseprøve 49 minutter og 16 sekunder.
Runnerens billedversion var ændret i forhold til den kendte tidligere
oprindelse #1681. De registrerede PostgreSQL-programmer var byteidentiske.
Kravet om identisk runner for netop den oprindelse var derfor ikke opfyldt.

### Vejrvagtens normale kontrol

I #1702 brugte fire kildebevisprøver 991,7 sekunder. Vejrvagtens egen
prøve tog 2,4 sekunder. De fire prøver ejer planlæggeren, genbrug af
databaseinput og kildebevisets afsendere og modtagere. De afprøver
ikke vejrvagtens beslutning eller REST-kald.

Lad den eksisterende snævre kontrolvej omfatte vejrvagtens kendte
script sammen med dens læser og hele normale prøve. Bevar RAW-gruppens
prøve, fordi RAW-rotationen bruger vejrvagtens klassifikation af gamle
køposter. Kerne, uafhængig gennemgang og kontrol af beskyttede input
gælder fortsat. En ændring af selve workflowet eller andre aktive
kildekontroller vælger stadig de relevante bredere prøver.

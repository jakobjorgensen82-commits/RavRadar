## 30. december — lille offentlig filkontrol i den eksisterende ejeralarm

Efter den ellers grønne vejrhentning #615 den 29. december viste GitHub Pages et kortvarigt gammelt manifest, en prognosefil med forkert kontrolsum og gamle kortfiladresser med HTTP 404. Tilstanden genoprettedes uden en ny udgivelse. Den eksisterende aldersalarm får en afgrænset skrivefri kontrol af den offentlige prognoseoversigt og én aktuel korttime. De to filer hentes via præcis de samme content-addressed URL’er med dataset og SHA-256 som brugerens browser. Byteantal og kontrolsum skal svare til det samme offentlige manifest. Manifestet læses igen, og generationsskifte afbryder kontrollen uden alarm. Ved uoverensstemmelse genprøves efter to adskilte pauser på 90 sekunder. En fortsat uoverensstemmelse bekræftes igen før højst én deduplikeret, tildelt ejer-issue pr. generation. Den faste offentlige issue indeholder alene reference, time, link og fast status, ingen filindhold, rådata eller personoplysninger. Ved senere faktisk bekræftet gendannelse kan en urørt issue lukkes automatisk, også for samme generation når dens berørte korttime faktisk læses korrekt. Den eksisterende fejl- og aldersalarm, cadence, vejrhentning, deploy og produktionslås er bevaret. Ingen nye nøgler, services eller produktionskørsler. Ved normalt opslag læses to små offentlige filer og to manifester; den aktuelle virkelige lokale skrivefri prøve læste 2.163.380 bytes af de to filer og bestod. Målprøver dækker vedvarende og forbigående udfald, ændret generation, afvist sti, ukendt create-resultat, deduplikering, faktisk gendannelse og uændret eksisterende alarmvej. Hosted eksakt kontrol og normal automatisk afprøvning afventer.

## 30. december — daglig backupstatus i administrationen

Ved gennemgangen 30. december viste Drift og forbrug Cloudflare D1 og Supabase-backup som ukendt, selvom den daglige måling #350 den 29. december var bestået. De tolv normale vagtkørsler pr. døgn kan betyde elleve senere kørsler, hvor selve målingen blev sprunget over. Administrationen læser nu op til 16 nylige målerkørsler og viser resultatet af den seneste faktisk udførte kontrol for hvert lager. En udført fejlet kontrol vises som fejlet. Ukendt vises, hvis et afsluttet resultat ikke kan bekræftes. Opslaget er offentlige GitHub-kørselsoplysninger, uden login eller skrivning, kun ved åbning af fanen eller manuelt opslag. Den daglige kontrol, backup, gendannelse, rotation og vejrhentning følger deres eksisterende forløb. Den målrettede lokale adminprøve dækker elleve oversprungne målinger, ny fejlet kontrol, ukendt og det afgrænsede antal opslag. Eksakt hosted kontrol og offentlig levering afventer.

## 29. december — godkendte søgetekster

Ejeren har den 29. december godkendt nye søgetitler og metabeskrivelser for forsiden, grundbogen og Jordrav. Forsiden og Jordrav bruger de samme godkendte danske metadata ved den almindelige sprogindlæsning. De tyske og engelske metadata følger deres respektive sprog. Jordrav har fået en entydig canonical-adresse, det eksisterende ikon og en post i sitemap. De syv aktuelle offentlige sider er allerede indekseret ifølge Search Console, og de tre korrekte omdirigeringer, den alternative forsideadresse og de to dynamiske noindex-visninger af grundbogen kræver ingen rettelse. Den offentlige grundbogs tekst, kort, farver, vejrdata og beregning er uændrede. Google vælger selv uddrag og søgerang.

De afgrænsede metadata- og sitemapprøver består lokalt. Hosted kildekvalifikation og offentlig levering afventer.

## 25. december — alternativ officiel Supabase-læseadgang

Ved HTTP 403 på det eksperimentelle abonnementsopslag kan den godkendte særskilte nøgle SUPABASE_USAGE_ANALYTICS_READ_TOKEN fastslå plan via det dokumenterede organisationsopslag. Nøglen har alene læseadgang til Organization settings og Usage analytics i RavRadar-organisationen, og gemmes krypteret i GitHubs eksisterende valgfrie forbrugsjob. Den har ingen skriveadgang og bruges ikke til database, konti, backup eller vejr. Den uafhængige målervej prøver højst to målere med den alternative nøgle før eventuel udvidelse. Hvis afregningsperioden ikke er kendt, vises stadig kun 31-dages aflæsning uden månedskvote. Faktisk plan og mål er adskilt. Ved afvist organisationsidentitet udføres ingen måleropslag. Ejeren godkendte den afgrænsede adgang 25. december; den er oprettet uden udløb. De relevante 26 lokale monitorprøver består. Faktisk læseadgang afventer det normale valgfrie job.

## 25. december — driftens forbrug over tid og tydeligere fejl

Forbrugsoversigten viser også lagerudviklingen for op til syv UTC-datoer med én seneste måling pr. dag. Den genbruger den daglige måling og højst 16 tidligere versioner af netop dette private dokument ved første opdatering. Målt, skøn og manglende data holdes tydeligt adskilt. Nye stigninger over 80 %, 100 % eller selve grænsen vises ved den seneste måling, hvis en sammenlignelig måling fandtes før. De ti planlagte D1-databaser i brug er almindelig drift. Ved en fejl kan fanen forklare det registrerede fejltrin, hvis det kan identificeres i den allerede hentede kørselsmetadata. Den faktiske årsag findes fortsat i kørselsloggen. Ingen automatisk ny vejrhentning eller ekstra opslag i leverandørernes forbrugsmålere. Den eksisterende private JSON-måling får en begrænset lagerhistorik og sammenlignelige nye grænsevarsler. Admin anvender målingen og eksisterende kørselsmetadata uden ekstra eksterne kald på forsiden. Kalibreringsfeltet forklarer, at lokale ture og den private samlede rapport er to forskellige datagrundlag. Ingen scoreændring, SQL-installation, ændring af abonnement, tidsplan eller vejrflow. Ejeren afviste øvrige visuelle designændringer. Lokale målrettede fixtureprøver består; yderligere kildekvalifikation og kontrol i faktisk drift afventer.

## 25. december — grundbogens linkboks på forsiden

Ejeren godkendte alene grundbogens nye linkboks fra det private designforslag. Den får titel, kort forklaring, knappen Lær ravjagt og det eksisterende 640-pixel kystbillede på ca. 70 kB. Billedet indlæses dovent og asynkront, de øvrige grundbogsbilleder og funktioner hentes ved besøg, og der tilføjes ingen opstartsprogrammer eller leverandørkald. Teksten følger de tre sprog via den samme sprogangivelse som headeren. RavScore, kort, farver, øvrigt design, grundbogens indhold og vejrhentning er uændrede. Prøven af læringsmodulet må fortsat kun tillade det ene dovent indlæste billede. Kildekvalifikation og offentlig kontrol afventer.

## 25. december — særskilt læsning af Supabase-forbrug

Supabases eksperimentelle abonnementsopslag returnerer HTTP 403 på den eksisterende afgrænsede læsenøgle. Den nye afgrænsede vej prøver højst to uafhængige målepunkter med den samme nøgle, når abonnementsopslaget er afvist uden et udtrykkeligt manglende tilladelseskrav, og det offentlige målerkatalog kan læses. Ved et bekræftet resultat læses de øvrige målere. Ved afvist adgang, 401, 429 eller manglende katalog udvides anmodningerne ikke. Hvis afregningsperioden ikke kan bekræftes, vises målingen for ca. de seneste 31 døgn med perioden tydeligt beskrevet. Løbende forbrug har ingen sammenlignelig kvotegrænse i denne visning, mens den senest rapporterede database- og fillagerstørrelse kan sammenholdes med den udtrykkeligt markerede Free-reference. Den faktiske plan bliver ved med at være ukendt, indtil leverandøren bekræfter den. Det eksisterende valgfrie forbrugsjob, dets rettigheder, skrivning af ét privat dokument og otte dages versionrotation bevares. Ingen ændring af vejr, deployment, scoremodel, kontodata, plan eller betalingsoplysninger.

## 23. december — rotation af udløbne tekniske Supabase-poster

Ejeren godkendte 23. december en fast opbevaringstid for forespørgselstællere og teknisk historik. Den ordinære dokumentvedligeholdelse får en kort, særskilt oprydning efter det verificerede vedligeholdelsestrin. Begge aldersfelter på tællere skal være over syv dage. Syntetiske prøverotationer anvender syv dage for versioner og 30 dage for audit. Tidligere versioner af driftspegeren kan fjernes efter 30 dage med de to seneste tidligere versioner bevaret. Rent automatiske dokumentlogposter fra faste driftsnøgler roteres efter 90 dage. Den aktive driftspeger genlæses, hver sletning bruger samme alders- og identitetsfiltre, og nye forsøg vælger friske rækker. Fejl i oprydningen giver en særskilt advarsel og må ikke blokere den kvalificerede vejrhentning eller backup. Der skal være mindst 40 minutter til næste vejrhentning før oprydning.

## 22. december — robust kontrol af den offentlige prognoses alder

GitHubs separate alarmjob #279 fejlede ved et metadataopslag, mens #575 fortsatte vejrhentningen. Alarmens læseopslag gentages højst to gange ved kortvarig transportfejl eller midlertidigt HTTP-afslag. Afsluttende HTTP-status fremgår nu uden at logge svarindhold. Oprettelse og lukning af fejlmeldinger kan fortsat kun forsøges én gang.

## 21. december — bekræft automatisk råcacheoprydning

#567 stoppede før leverandørhentningen, fordi GitHub endnu ikke bekræftede den forventede cachebestand efter oprydning. Den ældste kopi var væk ved den efterfølgende aflæsning. Før næste hentning kan samme kontrol nu læse ny cache- og ejerstatus op til to gange ekstra efter ét slettekald. Ved tabt svar kræves to sammenhængende præcise aflæsninger af de to forventede kopier, når der kun var én planlagt sletning. Ved ændrede kopier eller rettigheder stopper kontrollen fortsat.

## 21. december — hukommelsesplads til kontrol efter vejrhentning

Vejrkørsel #566 stoppede i Node ved standardgrænsen på ca. 4 GB, efter at vejret var beregnet. Den normale runtime-audit får samme afgrænsede heap på 8.192 MiB som den eksisterende vejrbygger. Observatørerne i audittrinnet bruger samme miljø. Det færdige resultat fra #566 blev ikke forseglet; rådata og krypteret leverandørfremgang er gemt og kan genbruges gennem den normale vej.

## 20. december — overblik over udgivelser og gamle alarmer

I administrationen viser **Drift og forbrug** nu, hvor meget den seneste kontrollerede vejrpakke fylder, og hvor meget plads de gemte udgivelsespakker optager hos GitHub. Ved manglende oplysninger står der ”Ukendt”. Ved en senere vellykket offentlig vejrprognose kan den automatiske kontrol lukke en tidligere, urørt vejrfejl på GitHub. Sager med kommentarer eller ejerens ændringer forbliver åbne.

## 20. december — datoer på kortet og i zonens prognose

Når du vælger en dag i zonens femdagesprognose, vises vandstanden for samme dato. Du kan stadig bladre i vandstanden for sig. Delingsknappen hedder nu ”Del kortets prognose”. Nederst på siden kan du se, hvilken time kortet viser, og hvornår prognosen blev lavet, når tidspunktet er tilgængeligt.

## 20. december — mere robust start af vejrhentningen

Vejrvagten og vejrhentningen bruger nu samme kontrol af GitHubs hovedgren som udgivelsen. Hvis forbindelsen kortvarigt svigter, gentages kun opslaget. En ændret kodeversion, manglende adgang eller en uklar bekræftelse stopper stadig kørslen. Tidsplan, vejrdata og beregning er uændrede.

## 19. december — genbrug af verificerede Open-Meteo-strømtimer

Den almindelige vejropdatering kan udfylde ellers manglende forløbne strømtimer fra den tidligere autentificerede prognose for præcis samme kystdel og målepunkt. DMI, Copernicus, regional strøm og verificerede holds har fortsat forrang. Scoren beregnes efter den eksisterende formel, og berørte strømtilstande er udelukket fra kalibrering. Ingen ekstra vejrrequests eller arkiver.

Det normale fulde kildevalg anvender samme filspecifikke historiske prøver som den eksisterende målrettede plan. En ændring af en enkelt historikprøve udvælger dermed dens egne afhængige prøver; ændringer af den delte historiske testkilde udvælger hele det eksisterende sæt.

## 19. december — efterprøvning af drift og forbrug

#1403 er merget som 2651fd31303b9da24b03c7d74ec936b604afb5ac efter grøn kildekvalifikation 50478870273. Code-only 50479751229 bestod; alle seks ændrede offentlige kodefiler matchede og prognosen beholdt 19. december 08Z, 210/673. Den indloggede ejeradministration blev kontrolleret. Målejob 50481634116 gemte og genlæste den private måling (OPERATIONS_USAGE_STATUS_STORED); GitHub-cache og D1-lagerantal/størrelser var målt, de øvrige leverandørkontotal var ukendte. De mørke links i den indloggede visning rettes med lys kontrast. Seneste udgivelse fra vejrjobbet er særskilt fra kodeudgivelseslisten.

## 19. december — drift og forbrug i administrationen

Fanen Drift og forbrug er tilgængelig med fuld administratoradgang. Den viser den verificerede offentlige prognosetime, den seneste gennemførte vejrbearbejdning, leverandørtrinnene, udgivelsen, fejl og den planlagte start med reservekald 20 minutter senere. Kontrollér en konkret kørsel via dens GitHub-link. Startknappen åbner GitHubs vejrvagt. Er der en aktiv vejrkørsel, afventer ejeren den. Ellers vælges Run workflow på main og flueben ved owner_start_now. De øvrige felter bevares, og ejeren trykker Run workflow. Vejrvagten håndterer den eksisterende RAW-rotation og kontrollerer et ledigt driftsvindue. Backupstatus bygger på udførte kontroltrin. Forbrug vises med måletid, skelnen mellem måling og skøn, og ukendte værdier, når dokumentet ikke kan læses. Fanen henter kun status, når den åbnes eller opdateres manuelt.

Den private måling opdateres af et særskilt, valgfrit GitHub-job højst én gang pr. døgn efter den eksisterende D1-kontrol. Den genbruger de allerede målte D1-lagertal. Målefejl markeres som ukendt eller forældet og påvirker hverken vejrhentning, turlagerkontrol eller backup. Resends præcise måling og andre utilgængelige kontotal aflæses hos leverandøren. Gemte forbrugsmålinger ældre end otte døgn fjernes kun for dette nye dokument. Automatiske kontomålinger fra Cloudflare og Supabase kræver hver sin særskilte læsecredential til statistik og fakturering. De er valgfrie. Den behovsstyrede Supabase-deploymentnøgle bruges kun ved deployment; D1-kontrollens credential ændres ikke. Uden de særskilte læsecredentials vises de relevante kontotal som ukendte og med link til leverandørens eget overblik. Ejeren godkendte 19. december, at begge læsenøgler oprettes i deres respektive konti og gemmes som krypterede GitHub Actions-hemmeligheder. Cloudflare-nøglen har alene Account Analytics Read; Supabase-nøglen har alene Organization Billing And Invoices Read only for RavRadar. Begge kan anvendes uden periodisk fornyelse. Supabases organisation vælges i GitHub-variablen RAVRADAR_SUPABASE_BILLING_ORGANIZATION; det offentlige målerkatalog læses uden credential. De ekstra Supabase-logmålinger anvender de dokumenterede Free-grænser. R2-typer uden sikker takstklassifikation medregnes i begge grupper som en forsigtig øvre grænse for hver enkelt gruppe. En normal daglig måling kan fortsat springes over, når samme dags aktuelle måleroversigt allerede er gemt og genlæst. Ved en udtrykkelig manuel monitorstart kan et afvist Supabase-opslag gentages med den allerede oprettede læsenøgle. Den normale automatiske dagsgrænse bevares. Målingen gemmer kun en fast fejlkategori, hvis leverandørens svar forklarer adgangsafslaget. Den automatiske kontovarsling og kontosletning kontrollerer desuden den faste aktivitetshook i Supabase. Ejeren godkendte 19. december, at den daglige kontrol anvender en særskilt projektbegrænset Auth Configuration Read-nøgle, SUPABASE_ACCOUNT_HOOK_READ_TOKEN, uden periodisk udløb. Nøglen må kun bruges til det eksisterende skrivefri hook-opslag. Kun ved manuel start kan monitorjobbet bekræfte samme læseopslag separat fra kontodata. Den tidligere management-nøgle anvendes fortsat ved nødvendige afgrænsede installationer og gendannelser.

## 19. december — tydeligere administration

Administrationens tal kunne se tomme ud, fordi den offentlige sides lyse målefelter blev genbrugt sammen med den mørke admins lyse tekst. Admin får derfor egne læsbare målefelter og formularfarver. Sitetestens rapport får plads under de øvrige statuskort. Hele menuen ombrydes, så fanerne er synlige. Alle 14 faner får en gennemgået vejledning; manglende data, lokal turhistorik, senest gemte månedsrapport og kildeforskelle forklares i almindeligt dansk. Kystpunktforslag bliver synlige i listen, selv når den nuværende zone er godkendt. Selve adgangen, gemmefunktionerne, de aktive punkter og beregningen af RavScore bevares.

## 19. december — robust kontrol af GitHubs aktuelle hovedgren

De aktive vejrjobs og Pages-jobbets kontroller af GitHubs hovedgren bruger en afgrænset API-læsning med genforsøg ved midlertidige forbindelsesfejl. Lokal kode og den aktuelle online-commit skal fortsat stemme før beskyttede skrivninger. Gendannelse af allerede gemt vejr følger samme kontrol.

## 18. december — sikker oprydning i håndbogens reviewkø og information ved login

Administrationen arkiverer kun automatisk mærkede systemtestposter ved masseoprydning, og den viser en fejl med antallet af bekræftede arkiveringer, hvis en ændring ikke bliver bekræftet. Kontoens eksisterende oplysninger om behandling af persondata og kontakt vises også før login eller oprettelse.

## 17. december — browseren kontrollerer kortbiblioteket

Forsiden, administrationen og Jordrav kontrollerer de eksterne Leaflet-filer mod kontrolsummerne fra Leaflets version 1.9.4.

## 17. december — admin åbner direkte i en fane

Åbn administrationen direkte i browseren. Den blokerer indlejring fra andre hjemmesider. RavRadars egen funktionstest kan stadig kontrollere admin i den interne testvisning.

## 16. december — forklaring ved en uafsluttet ravtur

Startknappen forklarer, hvordan man kommer videre, hvis en uafsluttet tur fra en anden konto eller fra før login allerede ligger i browseren. Eksisterende kladder bevares.

## 15. december — den udvidede danske grundbog

Forsidens læringslink åbner grundbogen med emnesøgning, danske kystguider, ravpindelag, metoder til vand og strand, billedguide og udstyr. Illustrationerne hentes på grundbogens egen side. Deutsch og English åbner den eksisterende oversatte udgave.

## 15. december — mindre data til de første strømpile

Prognoseudgivelsen kan medtage kystkontrollen for de præcise strømpunkter i det manifest, kortet allerede henter. Det sparer browseren en separat kystfil, når alle de viste punkter er dækket. Ved ældre prognoser eller manglende punkter bruger kortet den almindelige kystfil.

## 15. december — hent kortets registre tidligere

Forsiden starter zoneregistret og kystdelspakken, så snart det aktuelle prognosemanifest er kontrolleret. Kortet genbruger den samme læsning og kontrollerer fortsat indholdet mod manifestet. Når en senere prognose peger på præcis samme register, kan browseren genbruge de samme bytes. Hvis første læsning fejler, genlæses den samme adresse én gang med samme kontrol af størrelse og SHA-256.

## 15. december — hurtigere visning af strømpilene

Kortet springer afstandsberegningen over for kystkanter, der ligger uden for punktets tolerance. De samme kystdata og grænseregler bruges, og browseren kan genbruge den hentede kystfil.

Hvis kystfilen i browsercachen er tom eller beskadiget, henter kortet den frisk én gang inden for den eksisterende tidsgrænse.

## 15. december — bevar plads til et afbrudt vejrforløb

Når den ældre krypterede mellemfil skal bevares, kan oprydningen frigøre den anden plads efter offentlig udgivelse. Den fjerner kun den nyere kopi, hvis alle dens filer allerede er verificeret i de beskyttede vejrpakker. Tidligere fejlcheckpoint og kopier med ubekræftede filer bevares.

## 14. december — kortets første start og genindlæsning

Forsiden begynder at læse det aktuelle prognosemanifest, mens kortets programfiler indlæses. Når browseren allerede har et zoneregister til præcis samme generation og kontrolsum, må den genbruge det. Fejler læsningen, henter browseren den samme fil frisk én gang og kontrollerer den igen.

## 14. december — læs det offentlige manifest ved automatisk genoptagelse

Efter en bekræftet udgivelsesfejl kan genoptagelsen genlæse et tomt offentligt manifest inden for den eksisterende frist. Den kræver fortsat samme kontrolsum og samme gemte udgangspunkt.

## 14. december — genlæsning i den automatiske Pages-udgivelse

Den planlagte vejrkørsel kan genlæse det offentlige manifest ved et tomt svar, også ved den sidste kontrol før udgivelse. Alle opslag deler den hidtidige tidsgrænse. Kontrollen kræver fortsat den forventede prognose.

## 14. december — verificér gamle og nye udgivelsesbeviser på deres egen version

Når en vejrkørsel har gemt sin nye prognose før et Pages-stop, kan dens nyere backendbevis høre til en anden udgave af forsiden. Genoptagelsen kontrollerer hvert bevis med den kode og kontrolsum, som faktisk hører til.

## 14. december — udgiv kode med den gemte prognose efter tomme Pages-svar

Ved en dokumenteret tom komprimeret prognosefil kan ejeren bruge den forseglede udgivelsespakke igen. Kodeudgivelsen giver de komprimerede filer nye adresser og kontrollerer, at den udpakkede prognose er identisk. Den offentliggjorte pakke skal fortsat bestå sin egen kontrol, før den bliver registreret som gennemført.

Pages kan også svare tomt på selve manifestet. Før udgivelsen genlæses den samme fil via op til tre kontrollerede forsøg med uændret krav til generation og kontrolsum. Ejerens normale genoptagelse kan bruge den senest gemte og verificerede prognose uden nye leverandørkald.

## 14. december — ejeren kan starte vejrhentning ved ledig drift

Vejrvagten kan starte en ordinær vejrkørsel på ejerens anmodning, også uden for cronens automatiske startvindue. Den kontrollerer kilden og igangværende kørsler igen før bestillingen. Usikkert udfald af en tidligere bestilling i samme tidsinterval stopper et nyt forsøg.

## 14. december — kortets første programfiler kan genoprettes

Hvis de første programfiler svarer tomt, kan RavRadar nu genoptage opstarten, også før opdateringsmodulet er klar. Seks kendte programfiler har en kontrolsumbundet reserve. Andre JavaScript-filer i kortets offentlige mappe kan genlæses under en tilsvarende adresse. Ved fortsat fejl erstattes indlæsningsteksten af en fejlbesked.

## 14. december – ny vejrhentning ved en tom fil fra en tidligere kodeudgivelse

Den planlagte vejrhentning kan fortsætte efter et tomt fildownload fra en tidligere kodeudgivelse, når dens afsluttede Pages-skrivning, uændrede prognose og gemte checkpoint er bekræftet. Den nye prognose følger de sædvanlige kontroller før og efter offentlig udgivelse.

## 14. december – genlæs tomme Pages-filer under en anden cacheadresse

Efter to tomme svar kan Pages-kontrollen genlæse den samme fil via op til to tilsvarende URL-stier. Kun kodningen af filendelsen og forespørgslens observationsværdi ændres. Første læsning og kravene til filstørrelse, gyldigt indhold og kontrolsum er som før.

## 14. december – luk HTTP-forbindelsen ved genlæsning af tomme Pages-svar

De afgrænsede genlæsninger beder Pages om at lukke forbindelsen efter svaret, så næste genforsøg kan komme videre fra en forbindelse, der lige har leveret en tom fil. Det ændrer ingen valideringskrav eller antallet af genforsøg.

## 14. december – kortet kan starte efter et tomt svar på en programfil

Forsiden bruger en kontrolleret kopi, hvis GitHub Pages returnerer en tom fil for et af fire nødvendige RavScore-moduler. Kun et mislykket første forsøg kan udløse én automatisk genindlæsning, efter at den nye service worker har fået kontrol over siden. Den almindelige opstart henter ingen reservefil.

## 14. december – kortere ventetid på kystforsiden

Forsiden henter den valgte korttime, mens startpakken og zoneregistrene hentes. Kortet viser først den nye time, når fil, registre og prognosegrundlag er kontrolleret. Senere timer hentes fortsat, når de bliver valgt.

## 14. december – sidste genlæsning med en frisk Pages-forespørgsel

Hvis både den normale og den ukomprimerede læsning af en påkrævet fil giver et tomt HTTP 200-svar, læses samme fil én sidste gang uden HTTP-komprimering og med en ny forespørgselsværdi. De samme krav til filens indhold gælder.

## 14. december – genlæsning af tomme svar i hele Pages-kontrollen

Den offentlige efterkontrol genlæser én gang, når Pages svarer med HTTP 200 og nul byte på en påkrævet fil. Samme adresse genlæses uden HTTP-komprimering. Det gælder også manifestet og de faste startfiler, som fortsat skal svare til den forseglede udgivelse.

## 14. december – genlæsning af tomme delingsfiler

Den offentlige efterkontrol læser nu også delingsprognosens enkelte filer med den forseglede filstørrelse. Et tomt HTTP 200-svar kan genlæses én gang. Indhold og kontrolsum skal stadig stemme.

## 14. december – genoptag vejrhentning efter uafsluttet udgivelseskontrol

Genoptagelse bekræfter den gemte kontrolkvittering mod dens normale builder og bruger builderens identiske indhold til backendkontrollen. Det lader næste vejrhentning færdiggøre en allerede udgivet prognose gennem de normale kontroller.

## 14. december – genlæsning af tomme prognosefiler under udgivelseskontrollen

Hvis GitHub Pages svarer med HTTP 200 og en tom prognosefil, kan udgivelseskontrollen læse den samme fil én gang uden HTTP-komprimering og stadig kræve de forventede bytes og den samme kontrolsum.

## 14. december – tydelig indgang til grundbogen

Forsiden viser nu »Lær ravjagt fra havbund til fund« i en selvstændig boks lige over »Sådan læses RavScore«.

## 4.0.606 — læselige navne i zoneprognosen

Zonepanelet viser områdenavnet, når en kystdels gemte navn kun er zonekoden. Kystdele med egne navne vises fortsat med deres egne navne.

## 10. december – præcist sammenligningsgrundlag for fuld kildekontrol

- Genbrug den verificerede main-forælder fra den aktuelle GitHub-kørsel ved valg af de berørte kildeprøver.

## 4.0.605 — ny Copernicus-strømserie i Østersøen

Når DMI mangler et brugbart strømsvar for en kystdel og time, kan RavRadar hente strøm fra Copernicus’ Østersømodel. Nye opslag bruger modeludgaven 202611. Den gemte strømhistorik bevarer sin kildeidentitet. Den almindelige beregning kan genkende og genbruge den senest udgivne 4.0.603-prognose ved en senere prognosetime.

## 4.0.604 — Copernicus-vandtemperatur i Østersøen

Læs det samme godkendte øverste lag i havmasken og temperaturserien. En senere prognose kan genbruge den eksisterende gemte tilstand gennem den normale modelovergang.

## 4.0.603 — strømpile for kortets viste nu-time

Når Nu viser en senere time end prognosens start, tegner kortet strømpile fra den viste times verificerede vandpunkter.

## 10. december – databasen kan sikkerhedskopieres ved manglende driftskopi i R2

- Brug ét godkendt opslag på det præcise primære driftsarkiv, når den aktuelle R2-kopi mangler. Gem de verificerede filer sammen med den krypterede databasebackup.

## 10. december – genlæsning af kildebevis før drift

- Den almindelige driftskontrol kan gentage ét GitHub-opslag ved en midlertidig forbindelses- eller serverfejl. Kontrollen bevarer sine tids- og kaldgrænser og skriver en kort fejlkategori ved afviste opslag.

## 10. december – tydeligere kontrol før udgivelse

- Bekræft den aktive GitHub-kørsel med op til to korte genlæsninger ved ventestatus. Skriv årsagen i loggen, hvis udgivelsen fortsat skal standses.

## 8. december – kortvarige GitHub-fejl i databasebackupplanen

- Gentag højst ét midlertidigt fejlet GitHub-opslag pr. plan eller udførelse. Vis typen af opslag og fejlen, så et vedvarende stop kan undersøges ud fra loggen.

## 6. december — forbindelsen bag kontoprøven

Kontoprøven tjekker nu de nødvendige låse- og læserettigheder på den databaseforbindelse, som det beskyttede kontoforløb bruger.

## 6. december — cacheoprydning ved et midlertidigt GitHub-afslag

Oprydningen forsøger én gang mere at læse GitHubs samlede cacheforbrug ved HTTP 502, 503 eller 504. Den sletter først efter en gyldig aflæsning og de eksisterende kontroller.

## 4.0.603 — prognosekontrollen i admin

Den samlede sitetest aflæser antallet af verificerede kystdele korrekt og henter en offentlig zoneprognose gennem den almindelige læser.

## Varsling efter verificeret loginregistrering

Den eksisterende arbejdsgang kan klargøre automatisk varsling efter de to bekræftede logintrin og dokumenteret maillevering. Ved en afbrydelse kan den genbruge det gemte loginbevis fra GitHub og genlæse indstillingerne før en ny skrivning. Den daglige planlægning aktiveres særskilt. Reglen om to års inaktivitet og fristen på 30 dage består.

## 4.0.603 — spor manglende vandtemperatur i DMI-læsningen

Den almindelige vejrhentning kan registrere, om DMI-læseren bad om vandtemperatur og fandt et gyldigt overfladefelt, en celle inden for den gældende afstand og en godkendt værdi ved tre kendte kystdele. Det kræver ingen ekstra hentning.

## Kontobeskyttelse før automatisk varsling og sletning

En databaseændring kræver aktiv registrering af login, før systemet må begynde et nyt varsel eller en ny automatisk sletning. Allerede registrerede leverancer og påbegyndte sletninger kan følges op. Installationen foregår med automatikken slået fra.

## 4.0.603 — synlig kvittering for en afsluttet ravtur

Når du afslutter en ravtur, vises beskeden under topmenuen. Hvis turen endnu kun er gemt på enheden, står der, at den venter på at blive sendt. Når RavRadar har bekræftet modtagelsen, vises en kvittering.

## 4.0.603 — genlæsning ved statusskift i GitHub

Hvis GitHub viser den samme verificerede kildekontrol både i kø og aktiv, læser råcacheoprydningen hele oversigten én gang mere. Oprydningen kræver en fuldstændig ny oversigt. En mulig læser af råkopierne stopper fortsat oprydningen.

## 4.0.603 — genstart efter ufuldstændigt svar om aktive vejrjob

Hvis GitHub giver en ufuldstændig liste over aktive kørsler før vejrhentningen, kan vejrvagten bestille ét nyt almindeligt forsøg efter bekræftet stop med nul sletninger. Det nye forsøg kontrollerer læserne og kopierne på ny.

## 4.0.603 — separat oprydning af arbejdskopier til vejrhentning

Efter verificeret udgivelse kommer den ældre krypterede arbejdskopi først i oprydningen, når alle dens filer er bekræftet bevaret. Oprydningen af de rå DMI-kopier fortsætter efter bekræftet sletning af arbejdskopien, eller når kontrollen viser, at dens sletning aldrig blev sendt.

## 4.0.603 — genlæsning af GitHub-job ved oprydning af vejrkopier

Hvis opslaget efter GitHub-job overskrider tidsgrænsen under automatisk oprydning, får det ét nyt forsøg. Efter endnu en timeout stopper oprydningen uden yderligere sletning. Hvis en sletning allerede er sendt, kræver udfaldet stadig genlæsning.

## 4.0.603 — tydelig klarmelding til loginprøven

Den skrivefri loginprøve får et tydeligt klarsignal i GitHub efter gennemført førmåling og et længere vindue til at logge ind.

## 4.0.603 — håndbogens nødkladder følger kontoen

Når du sender et forslag til håndbogen, gemmes en lokal nødkladde til din konto, hvis den centrale gemning fejler. Log ind med samme konto på samme enhed for at se, hente eller sende kladden igen. Ved kontoskift lukkes det åbne formularvindue. Ældre nødkladder med ukendt ejer bevares i browseren. Når du sender nødkladden igen, undersøger RavRadar først, om forslaget allerede er gemt. Hvis det gemte forslag matcher din konto og kladdens indhold, fjerner RavRadar kun den lokale kopi. Kladden bevares, hvis gemningen fortsat er uafklaret.

## 4.0.603 — medtag færdige ture i eksporten

Filen fra **Download mine ture** medtager også dine færdige ture, der endnu kun ligger i køen på denne enhed. Downloaden sender ingen af de ventende ture.

## 4.0.603 — ét forsøg ad gangen i kontoformularen

Kontoformularen venter på svaret fra login, kontooprettelse eller loginlink. Ved fejl kan du prøve igen.

## 4.0.603 — skrivefri adminkontrol

Overblikkets lagerkontrol og den samlede sitetest læser de centrale dokumenter og deres versioner. Skriveprøven udføres med isolerede testdata i CI.

## 4.0.603 — åbn den valgte Top 20-dag

- Et klik på en zone i Top 20 åbner den samme dato i zonens femdagesprognose. Kortets tidsskyder vender fortsat tilbage til nu.

## Drift — kontrol af kontoaktivitet klargjort

- En kommende databaseændring kan opdage, at et gennemført login mangler i aktivitetsloggen. Før kontrollen kan bruges til inaktivitetsvarsling, afventer almindelig installation og kontrol af gendannelse.

## 4.0.603 — bekræft statistiktilvalg i Konto

- Når feltet er markeret som standard, kan du bekræfte dit tilvalg direkte. Kontoen kvitterer, når valget er gemt, og du kan stadig fravælge det samme sted.

## Drift — klarstatus for kystpunkter

- En delvis DMI-hentning kan opdatere klarstatus, når den samme kørsel har gemt nye og kontrollerede prøver for alle de foreslåede kystdele.
- Når prognosetimen skifter, bliver et godkendt punktforslag kontrolleret igen ud fra de eksisterende kandidatprøver. Forslaget afventer nye prøver, hvis den aktuelle time mangler grundlag.
- Hvis en punktændring bliver trukket tilbage under beregningen, bevares den senest godkendte prognose.

## 4.0.603 — start en ravtur fra den senest komplette prognose

- Turstart kan læse den valgte kystdels vejr og score fra den verificerede timefil, også når prognosen vises med ukendt kildealder.

- Hvis du bekræfter en ny tur efter et timeskifte, bruger turen den aktuelle verificerede prognosetime.
- Vælg **Testtur** ved turstart for at gemme prøveturen i turloggen uden at medtage den i den samlede statistik.
- Kontoen forklarer på dansk, tysk og engelsk, hvordan turindberetninger kan indgå i samlet statistik, og hvor du ændrer dit valg.
- Hvis en tur afbrydes, kan du fortsætte den på samme enhed med den konto, der startede den. En tur startet anonymt forbliver anonym.
- Logout og kontoskift lukker åbne turformularer i opdaterede RavRadar-faner. Kladden bevares hos dens oprindelige ejer.

## 4.0.603 — samtalens sprog i Spørg RavRadar

- Når du skifter sprog i en anden fane, fortsætter Spørg RavRadar på det sprog, den åbne fane viser. Et opfølgende spørgsmål om en anden dag bruger samme samtale og søger i prognosen for den nye dag.

- Spørg RavRadar besvarer ét samlet spørgsmål om skånsom undersøgelse og opbevaring af et revnet fund på dansk, tysk og engelsk.
- Et tysk spørgsmål om et apparat med et dansk ravnavn får det samme afklarende svar som spørgsmålet med et tysk navn.
- Spørg RavRadar besvarer også spørgsmålet om forskellen mellem et præcist landingssted for rav og en vurdering af kystområdet.
- Spørg RavRadar forklarer nu på dansk, tysk og engelsk, hvorfor almindelige bølger om vinteren kan efterlade rav blandt skaller og tang, og hvad man kan holde øje med på stranden.
- Spørg RavRadar svarer med konkrete tegn at kigge efter, når spørgsmålet handler om et opskyl med tang og træ efter en storm.
- Spørg RavRadar besvarer det gennemgåede spørgsmål om Raman-spektroskopi til at skelne rav fra plast på dansk, tysk og engelsk uden at vente på en ekstern AI-tjeneste.
- Spørg RavRadar forklarer både søgeforholdene og transporten mod kysten, når vinden skifter, mens strømmen stadig går mod land.

- Zonepanelet viser fortsat vandstandsprognosen time for time. Det særskilte felt for vandstandsændring over tre timer er fjernet.

## Drift — privatkontrol ved prognosegemning

- Et forslag reducerer gentaget kontrol af ens nøgler i en prognoses gemte beregningsdata. Det er afprøvet i en isoleret database og afventer leveringskontrol.

## Drift — installation af kontovarsling og kontosletning

- Kontoskemaet kan installeres via den afgrænsede backendvej. Kataloget kontrollerer efter installationen, at automatisk varsling og sletning står slået fra.
- Ejerens prøvemail bruger samme kontrol af leveringskvitteringen som kontovarslingen. Kvitteringsopslaget reserverer tid til at svare adminpanelet, også når leverandøren accepterer mailen sent.

## Drift — vandtemperatur fra allerede hentede DMI-filer

- Den normale sene vandstandsrunde kan genbruge sine kontrollerede IDW- og NSBS-originaler til dokumenterede temperaturhuller. Temperatur læses i en separat proces med en kort frist. Der bruges allerede beregnede gitteropslag, og resultatet skelnes fra ny hentning. Effekten skal måles i almindelig drift.

## Drift — stop af fejlupload

- En fastfrossen upload af et vejrcheckpoint får sin egen tidsstyrede Linux-procesgruppe. Gruppen bruger fejlbehandlingens fælles frist på fire minutter. Succes kræver, at uploaden er bekræftet, og at alle processer i gruppen er ophørt inden fristen.

## Drift — tid til vandstand sidst i prognosen

- Den sene vandstandsrunde får en afgrænset del af DMI's arbejdsbudget, når den kvalificerede plan viser reelle huller. De kritiske henteopgaver får deres hidtidige første mulighed, og afbrudt fillæsning bevarer originale råfiler til genbrug. Den faktiske offentlige dækning måles efter almindelig drift.

## Udvikling — genbrug af databaseprøven efter afbrudt forberedelse

- GitHub kan genbruge en tidligere databasekvittering, når en senere kontrol blev afbrudt efter binding til kildekoden og før den fælles kildekontrol. Samme workflow og databaseinput samt GitHubs kvittering for alle trin er påkrævet. Lokal afprøvning er gennemført. Måling i GitHub afventer.

## Drift — nye vandstandsfiler under DMI-hentningen

- DMI kan genlæse kataloget sent i hentevinduet for at udfylde dokumenterede vandstandshuller. Den almindelige kontrollæsning af originaler, tidsfristen og downloadgrænserne gælder fortsat.

## Drift — lokal R2-kopi af forseglede genoptagelsesbeviser

- Forbered seks private R2-pladser til bytepræcise kopier af de driftsbeviser, som den aktuelle genoptagelse kan bruge. Den normale genlæsning undersøger Supabase-lageret skrivefrit og kan hente den eksakte R2-kopi, når det autentificerede objektsvar bekræfter fravær. Kvitteringen viser, når en R2-kopi er genlæst. Kildekvalifikation og hosted gendannelsesprøve udestår.

## Drift — genlæsning af råcachekvitteringen

- Råcacherotationen venter på en entydig kvittering, hvis GitHub kortvarigt viser et antal på nul eller én, der afviger fra listen. To kvitteringer eller et fortsat uafklaret svar stopper som før.

## Drift — genlæsning efter en midlertidig Pages-fejl

- Den offentlige kontrol prøver automatisk at læse en fil igen med en ny observationsadresse, hvis de korte forsøg er opbrugt efter HTTP 502, 503 eller 504. Filen skal bestå samme indholdskontrol som før.

## Drift — versionsværktøj og håndbog

- Versionsværktøjet opdaterer håndbogens aktuelle modelfakta og installationskopien i samme kørsel. Den separate kontrol kan derefter læse det færdige resultat.

## Drift — Copernicus forsøger reelle huller først

- De manglende timer får første del af det fælles budget for Copernicus' vejrkomponenter. En allerede dækket time kan undersøges i samme svar, hvis den ligger inden for det nødvendige tidsinterval for hullerne. Øvrige opdateringer bruger den resterende tid.

## 4.0.602 — rav mellem revler

- Spørg RavRadar kan forklare, hvordan strøm kan flytte materiale mellem revler uden nyt opskyl, og hvad man kan se fra stranden. Svaret findes på dansk, tysk og engelsk.

## Drift — fast kategorilæsning efter assistentafslag

- Lokal kandidat til en fast, skrivefri læsning af fejlkategorier omkring 21. november kl. 17.12 UTC. Den ændrer hverken assistentens Edge-kode, AI-kald eller svar. Kildekvalifikation og faktisk driftslæsning udestår.

## 4.0.602 — opfølgning i Spørg RavRadar ved opstart

- Spørg RavRadar kan besvare, hvorfor rav lyser i UV-lys, og hvorfor gløden kan være sværere at se i dagslys. Svaret findes på dansk, tysk og engelsk.
- Et spørgsmål om et muligt ravfund kan følges op, selv hvis kortet først bliver færdigt med at indlæse mellem de to svar. Opfølgningen om gennemsigtighed og svag UV-reaktion besvarer begge dele.

## Drift — rotation af DMI-råcacher

- Ved modstrid mellem GitHubs antal aktive kørsler og den viste liste læser cachekontrollen hele listen én gang til. Ved fortsat afslag viser GitHub-jobbet den konkrete fejlkategori.
- Cachekontrollen angiver nu trin og fejlkategori. Oprydningsjobbet stopper med at vente, når det tilhørende byggejob er afsluttet uden at udgive et bevis.
- Før oprydning kontrolleres både den næste låste times behov og de originaler, en senere genoptagelse kan kræve. Filer med samme fysiske identitet tælles én gang. En ældre kopi fjernes først efter verificeret genlæsning.
- Når en normal kørsel har gemt og verificeret den nye kopi og udgivet prognosen, kan den afslutte rotationen samme gang. En gyldig genoptagelse, som bruger den ældste kopi, bevarer den.
- Kontrollen får samme måltime, versionsnummer og fingeraftryk fra den eksisterende checkpointudgiver, når den har valideret svaret. RavScores modelaftryk er uændret.
- Når funktionen er aktiveret, måles hele GitHub-cachebestanden før en ny upload. Hvis der allerede er to verificerede kopier, kan vejrhentningen fortsætte samtidig med andre cachelæsere.

## Drift — oprydning af private vejrpakkekopier

- En afbrudt udgivelse kan efterlade en udgået vejrpakke i R2. Oprydningen gemmer grundlaget inden den centrale opdatering og kan fortsætte ved næste udgivelse. Den aktuelle og den forrige vejrpakke er beskyttet.

## 4.0.602 — vejrets kildekontrol før driftsklargøring

- Den eksisterende kildekontrol køres på den rene Git-kilde, før de aktive driftsfiler lægges ind. Kørsel #352 stoppede, da kontrollen fandt driftsændringer i sin kildekopi.
- Den hurtige forprøve kan fortsat springe en overflødig vejropdatering over. Den færdige prognose kontrolleres efter beregning som hidtil.

## 4.0.602 — fysisk måling til Supabase Free

- Den skrivefri backupkontrol viser databaseplads og administrationshistorikkens fysiske størrelse uden at læse brugerdata.
- Kildekontrollen verificerer squash-sammenføring mod den lukkede pull request, det testede udgangspunkt og det præcise træ.
- Kildekvalifikation og måling i produktionen afventer.

## 4.0.602 — frisk vejr efter afsluttet genudgivelse

- En planlagt kørsel, der genudgiver en gemt prognose, kan bestille én selvstændig frisk vejrhentning efter sin afslutning. Rettelsen er i drift. Første faktiske genudgivelse med frisk vejrhentning afventer.

## 4.0.602 — spørgsmål om ravfund

- Korte opfølgninger om svag UV-glød og gennemsigtighed beholder fundet som samtaleemne.
- Afgrænsede sammensatte spørgsmål om skånsom vurdering bruger de eksisterende relevante fakta på dansk, tysk og engelsk.
- Kildekvalifikation og offentlig prøve af den tidligere fejl afventer.

## 4.0.602 — ændringsbaseret kildevej og offentlig hjælp, kildekandidat

- Otte kommandoers fast kildekerne med relevante ændrede funktioners eksisterende hele mål; otte er ikke et løfte om samlet antal i den store601-samling.
- GitHubs afhængighedstrin installerer kun pakker. De otte tidligere faste teststarter er fjernet, og aktuelle og historiske arbejdsgange kontrolleres på deres egne input.
- Kildekontrollen vælger den aktuelle assistentprøve, bruger historiske input til den daterede diagnostik og bevarer Pages-kontrollens afvisning af afvigende kildeinput.
- Historiske npm-scriptkort er ikke længere adgangskrav for den aktuelle app. Edge-kontrollen og prøven af næste appversion følger deres aktuelle kaldere. Gamle orakler læser deres egne autentiske kilder.
- De berørte 602-filer får målrettede prøver af prognosedeling, Pages-pakkens privatliv, kontoschema og turlog.
- App-ejede lokale hjælpe- og praktiske ravkese-/strandsvar med hele spørgsmålets vagter, uændret numerisk service og ingen AI-provenienspåstand.
- Præcis kildekvalifikation, offentlig levering og resterende samlet AI-/Free-accept er fortsat åbne.

## 4.0.602 — kortere normal driftskontrol og rettet arkivkalder, kildekandidat

- Normal artifact-/releasekontrol forkortes fra55+3 til10+1 aktuelle datakontroller; øvrige driftsværn bevares. Faktisk tidsbesparelse er ikke målt.
- Arkivets CHECK-suspension og -genoprettelse bruger samme kontrollerede lokale administrator som den primære indlæsning. HISTORY beholder postgres; ingen originale SQL eller grants ændres.
- Præcis kildekvalifikation, normal offentlig virkning og originalgendannelse er fortsat nødvendige.

## 4.0.602 — supplerende visningsrettelser, lokal kandidat

- Gyldige delingslinks åbner automatisk den samme prognose; Facebook-indhold og manuelt link bevares.
- Generelle lokale assistentsvar om vandstand, RavRadar og begynderhjælp bliver forståelige og uafhængige af valgt zone. Ukendte sammensatte navne afklares.
- Ingen ny numerisk binding, scoreformel, kildeprioritet eller geometri. Faktisk levering, ekstern AI og hosted Free-grænse er fortsat åbne.

## 4.0.602 — samlet kandidat med inaktiv kontoopsætning

Den endelige lokale sammensætning omfatter det generationsbundne delingsindeks, LF7-audit af normalt gemte timefiler og to inaktive kontoappends til aktivitetsregistrering/varsling. De77 gamle migrationer og601s C/I/T bevares; den nye kilde har 79 SQL-filer. Konto-SQL og eksakt genlæsning skal leveres før den nye aktivitetsklient og Edge.

Faktisk79-kilde-/PostgreSQL-kvalifikation, installation og offentlig effekt er åbne. Samlingen aktiverer ingen Auth-hook, automatisk mail, cron eller kontosletning. Ægte delivery-ACK, aktivitet, senere automatisk 30-dages sletning og anonym statistik kræver egne beviser. Delingens faktiske CPU-/Free-accept og revisionens faktiske LF7-/T+3-accept er fortsat åbne. Se håndbog 89.354; den tidligere delings-only 602-forberedelse nedenfor er erstattet af denne sammensætning.

## 4.0.602 — samlet delingsindeks, lokal appkandidat på 601

Delingsvisningen får ét strengt prognoseindeks og læser derefter kun den valgte eksisterende zonefil. Normal nationalparitet, uafhængig genlæsning mod hele manifestet, begge kopiveje, privacy og den forseglede offentlige implementering bevarer deres kontroller. Det gamle V1-indeks og alle 210 zonefiler bevares, så den gamle delingskode kan fortsætte under den trinvise levering. Der tilføjes ingen ny scoreberegning, tjeneste, databasebinding eller cachet friskhed.

Normal set-version602 bevarer den udstedte601-modelfamilies C/I/T og alle 77 migrationsoriginaler. Det er lokal forberedelse efter den endnu ukvalificerede601-kilde, ikke ny model-/SQL-udstedelse, installation eller offentlig levering. Først leveres normalt601-vejr og en601-kompatibel V1-Functions; derefter602-artifact med begge indekser; til sidst V2-Functions med faktisk generations-/svarparitet og kold/varm CPU samt samlet Free-måling. M5-prototypens lokale målinger er ikke601- eller Cloudflare-bevis. Hosted CPU under 10ms og selvstændig Free-drift er fortsat åbne.

LF7-auditten aflæser nu de normale gemte public-hour-slutværdier med fuld transport- og generationsbinding i stedet for fjernede PART.hourly-rækker. Den rene auditkerne, kildevalg, T+3-regler, model og SQL bevares. UNKNOWN og faktisk mismatch holdes adskilt; dette er ikke en ny produktions- eller revisionsaccept.

## 4.0.601 — afslut Pages-registrering på en uafhængig kørsel

Den normale Pages-kørsel lader den beskyttede registrering ligge, indtil GitHub har afsluttet kørslen. Den næste uafhængige kørsel verificerer den samme offentlige prognose, lukker registreringen og kan derefter hente frisk vejr.

## 4.0.601 — robust offentlig prognosekontrol, driftsrettelse

Rettelsen lader den eksisterende offentlige kontrol gentage samme filkald efter bestemte kortvarige forbindelsesfejl, før serveren har svaret. Forbindelsesfejl og HTTP 502, 503 og 504 deler de samme tre ekstra forsøg. Ved afslag angiver loggen den offentlige fil og en fast fejlkategori. Hele pakkens kontrolsummer og indhold skal stadig stemme.

## 4.0.601 — emneopfølgning og afgrænset UV-/mængdeviden, lokal kandidat

## Afgrænset kontroloprydning og privat månedskalder

Den sammenhængende kildekandidat fjerner en ekstra global testudførelse fra den historiske workflowfortegnelse, giver privat statistik ét naturligt normalt testmål og kvalificerer uændret after599-PostgreSQL som særskilt genbrug af den autentiske oprindelige fase. Hele CURRENT-prøvens maksimum er 480 sekunder; vejrets frister og numeriske kontrakter ændres ikke. Månedskalderen genlæser faktisk OFF/ON og kan ikke aktivere eller installere statistik. Se DEC-0302 og håndbog89.342/89.321. Kildekvalifikation, installation og faktisk automatisk virkning er særskilte åbne trin.

### Automatisk månedskalder og faktisk ejer-eksport

Den eksisterende private statistikvej får en fast kørsel første dag i måneden kl. 06.47 UTC for senest afsluttede UTC-måned. Kalderen genlæser den faktiske Worker og dens bindingskontrakt før konto- eller statistikdata. Bevisligt OFF giver et vellykket indholdsfrit spring over; ukendt tilstand stopper. Schedule kan ikke installere, erstatte eller aktivere Workeren. ON kræver fortsat den eksisterende præcise aktivering og dens bindingsbeviser.

Den normale beskyttede rapportvisning og JSON-eksport gennem ejerens knap er faktisk afprøvet. Eksporten indeholder de 160 faste støjtilføjede celler og ingen individuel turpayload; genlæsningen er byteidentisk. En anonym forespørgsel med den offentlige nøgle afvises uden rapportdata. Faktiske ekspert- og almindelig-bruger-JWT, første automatisk producerede måned, samlet privacy-/kalibreringsaccept og Free-klarhed har fortsat deres egne åbne beviser.

Frosne rapporter genbruges uden ny støj eller nyt budgettræk. Det eksisterende livstidsbudget giver højst to bidragsmåneder pr. konto. Ukendt skrivning giver ingen blind gentagelse; den nye planlægning påstår ikke at genoprette et gammelt uafklaret administrationswrite. Offentlig statistik, kalibrering og automatisk kontosletning aktiveres ikke.

Assistenten bevarer kvalifikationerne i et nyt emnebundet spørgsmål på dansk, tysk og engelsk. Tre offentlige fakta forklarer fluorescens, dagslyskontrast og manglende observation af ravmængder; de45 tidligere fakta og de rå sikkerhedsgrænser består. En ravkese-opfølgning skal besvare strand-/brugsleddet fremfor alene at gentage definitionen.

Kandidaten bruger den normale nye binding efter ægte599 og app600. C/I/T og privat DATA-preview er afledt normalt, mens alle76 udstedte SQL-originaler bevares. Nativeledgerens syntetiske førinput er adskilt fra faktisk udført SQL. Den ene nye append er nu lokalt udstedt gennem normalvejen. Frisk FULL/PG/native, installation og hosted/offentlig AI-accept for601 er fortsat åbne. Native/FULL-admission kræver det komplette aktuelle77/49/28-appfacit og producentens egne releasebindinger; den generiske migrationsgenlæsning vælger kun én familievalidator. App600s manuelle kontoslettefunktion og selvstændige levering bevares.

De tidlige normale593/591-orakler registrerer også den navngivne after599-familie med autentiske594-/599-kildeinput; historiske facit, den særskilte SQL-forberedelsesguard og de rå aktuelle ordinary-runtimeafslag bevares.

Arkivlæseren medtager en selvstændig rettelse af et autentisk DATA/42501-afslag: den allerede ejede lokale supabase_admin-session nedskiftes ikke længere til postgres før ROLES/SCHEMA/DATA. Tre identitetskontroller og alle fem originale SQL-strømme med deres hashes bevares; ingen ny GRANT, ownerændring eller rolletildeling indføres.

HISTORY beholder postgres og faktisk uafprøvet originalautoritet. Den normale lokale selvtest er bestået, men præcis samlet kildekvalifikation, Linux/SQL, originalrestore, indholds-/Auth-accept, autonom kvittering, rotation og Free-klarhed er fortsat åbne. Ingen produktionsgendannelse er udført. Se håndbog 89.350.

## 4.0.600 — manuel kontosletning som samlet leveringskandidat

Senere bekræftet levering: App600 er nu faktisk databaseinstalleret og server-/UI-leveret gennem den normale rene kodevej med fortsat numerisk modelfamilie599. Normal FULL-kvalifikation, de28 præcise CHECK-definitioner og kataloggenlæsning er bekræftet; offentlig210/673 og den terminale afslutning er verificeret. Det oprindelige fejlede installerforløbs udfald står særskilt UNKNOWN og omskrives ikke til succes. Ejerens normale kontomodal og præference er browserlæst på600, men faktisk sletning, privacy- og samlet målopfyldelse er ikke accepteret. Alle fem hovedmål er fortsat åbne. Ældre600-kandidatposter nedenfor er erstattet på dette leveringsstatuspunkt.

Den manuelle kontosletning er nu forberedt som én samlet app600-kandidat med fast modelfamilie599: holdbar UUID-outbox og slettebarrierer, normal Auth/D1-controller, ejerens genoptagelsesflade og serverbundet pendingliste. Den ene appmigration skal kvalificeres gennem faktisk normal PostgreSQL og installeres/genlæses før server/UI. Lokale prøver og den særskilte Auth-UUID-prøve er ikke accept af hele appen, låseracer, D1 eller faktisk sletning. Automatisk inaktivitet/varsel, statistik/privacy og backup-/restorebarrierer forbliver åbne. Se håndbog89.351.

Den eksisterende rene kodevej leverer også kontoens trip-log-kode, efter at både privat runtime og checkpoint er bekræftet publiceret. Den separate appSQL-installation giver ikke alene en ny server- eller weblevering.

Appversionen opdaterer browsermodulernes cacheadresser, service-worker og håndbogsmetadata gennem normal versionssætning. Den udstedte numeriske modelfamilie599, modelregler, DMI-cadence, LF7-observation og gyldige originaler bevares. Den afgrænsede arkivdiagnostic forklarer kun faste rettighedsafslag; den ændrer ikke restore eller adgangsrettigheder. Ingen faktisk sletning eller produktionsaccept påstås.

## LF7-observation, historiske prøveinput og uafhængig levering

Den afgrænsede LF7-opfølgning observerer det normale vandstandskildevalg, T+3-støtte og beregnede slutværdier i de syv kystzoner. Den ændrer ikke kildevalg, strøm-/temperaturudelukkelse, interpolation, scoreformel, administratorpunkter eller geometri. Manglende eller modstridende observation mærkes ærligt; den bliver ikke en ny produktionsgate eller et bevis for komplet dækning.

Historiske updaterorakler bruger deres eksisterende autentiske SOURCE598-original før de uændrede inverser. Aktuelle produktkaldere prøves fortsat på rå aktuel kode. De kendte helper-/kalderfiler vælger hele normale mål gennem permanent naturligt testansvar, og protokolprøven forbereder kun sine egne kunstige mål. Ukendte og beskyttede input beholder de normale udvidede kontroller.

Kun den begrænsede LF7-metadata bevares før den store arbejdsejer frigives. Kildekvalifikation, faktisk installation og generationsbundet LF7-/SOURCE-/T+3-accept dokumenteres særskilt; lokale prøver eller en plan afslutter ikke revisionens syv krav eller målets øvrige områder.

## Afgrænset forklaring af arkivets rettighedsafslag

Ved en SQLSTATE42501 under arkivets DATA eller HISTORY kan den eksisterende fejllæser projicere en fast rettigheds- eller ejerkategori. Det kræver præcis én verbose-fejlramme og den afsluttende PostgreSQL-rutine aclcheck_error i aclchk.c samt en dokumenteret fast beskedform. Kun kendte ressourceklasser accepteres; ukendt, flertydig, flerlinjet eller ændret diagnostic giver UNAVAILABLE. Egen RAISE og andre rutiner bliver ikke gættet til en ACL-årsag.

En fast relationslabel kræver ét entydigt match i den pågældende fases allerede komplette, identitetskontrollerede arkivinventar. Manglende eller modstridende inventory og private eller ukendte relationer beholder UNKNOWN-binding. Kun faste kategorier og SHA-256 af den begrænsede native objekttekst kan rapporteres. Denne hash er hverken et kanonisk kvalificeret relationsnavn, katalogbevis eller ret til at ændre adgang. Frie navne, SQL, fejltekst, rækker og andre private værdier udskrives ikke.

Dette forklarer en allerede afvist operation; det ændrer ingen rolle, grant, SQL-strøm, constraint, rækkefølge, frist, oprindelig fejl eller acceptregel. De fem autentiske SQL-filer, indholds-/dublet-/sekvensparitet, Auth-funktion og ejet oprydning bevares. Den normale hele selvtest dækker klassifikation, privacy og de faktiske DATA-/HISTORY-fejlkaldere med syntetisk stderr. Den beviser ikke en bestemt årsag i originalarkivet eller en vellykket originalgendannelse. Præcis kildekvalifikation og et senere normalt originalforsøg skal stadig levere deres egne beviser.

## Afsluttende Pages-oprydning med verificeret ejeradgang

Den sidste oprydning efter en offentligt verificeret Pages-udgivelse skal have workflowets eksisterende GitHub-læseadgang med til kontrollen af den oprindelige skriver. Den afsluttede føraktiveringsfase må først fjernes efter den præcise terminalkvittering og de normale ejer- og offentlige kontroller. Lokal kalderkontrol er ikke bevis for, at en konkret fase er fjernet; faktisk oprydning og normal kildekvalifikation verificeres særskilt.

## Arkivets komplette CHECK-kontrol og afgrænsede udsættelse

Den lokale arkivlæser skelner nu mellem det komplette CHECK-katalog og det mindre sæt, som skal udsættes under DATA. Kun oprindeligt ikke-validerede CHECKs på katalogbeviste selvstændige almindelige tabeller i den pågældende fases direkte COPY-inventar udsættes og genetableres. Hele kataloget før og efter, inklusive validerede og urørte ikke-validerede regler, skal fortsat være identisk. Udsatte, bevarede ikke-validerede og validerede regler tælles særskilt; deres sum skal være det komplette antal.

Kendte lokale arve- og partitionsregler forbliver urørte og aktive. En REPLICA- eller ALWAYS-trigger kan stadig skrive uden for de direkte COPY-mål; den skrivning møder de bevarede CHECKs og skal ved en reel overtrædelse stoppe med sin oprindelige fejl. Direkte COPY til ikke-understøttede familier samt foreign-/ukendt relationstype, domæne, system, extension og for stor metadata afvises fortsat. Der tilføjes ingen familiegenopbygning eller specialcase på en bestemt relation.

Baggrunden er et faktisk lukket afslag før DATA: det komplette katalog indeholdt én ikke-valideret arve-/partitionsregel, som den tidligere globale guard krævede udsættelsesstøtte for. Den præcise relation og dens berøring er ikke identificeret. Den samme reader og SQL-fixture har faktisk bestået den eksisterende normale syntetiske Linux-B-vej, inklusive bevarede arve-/partitionsregler, direkte og triggerudløste afslag, katalogmismatch og rollback. Den ejede proces-/Dockerlukning er bekræftet i dette forløb. Det kvalificerer den syntetiske lokale kæde; det er ikke faktisk original-/Auth-gendannelse, tab af hele runneren, autonom kvittering, rotation eller samlet Free-accept. Frisk kildekontrol og uafhængigt review af den endelige samling kræves fortsat.

## Produktionsreferencen styrer DMI-recoverys firetimerspause

Den normale planlægger og DMI-updater starter på forskellige tidspunkter. En firetimerspause må derfor ikke alene måles fra updaterens senere start, når næste almindelige produktionsreference allerede er rykket fire timer frem. Den afgrænsede rettelse gemmer den faktisk låste produktionsreference i den eksisterende markør for en valgt lang recoveryprofil. Planlæggeren kan kun lade denne pause udløbe via mindst fire timers fremrykket H0, når både den lange profil, den målte femkomponentbaseline og de ikke-fremtidige UTC-referencer er kendte.

Manglende, ugyldig eller historisk reference udfyldes ikke fra en senere caches ledger; den beholder den hidtidige vægursregel. Samme H0 får ingen ny gentagelsestilladelse, og reglen om mere end 100 pars målt fremgang består. De eksisterende profiler på 1500 og 3600 sekunder, downloadlofter, RAW-loft, finalize-reserver, behovsadmission og kildeprioritet ændres ikke.

Et officielt katalogtilbud er ikke bevis for hentning, og et lokalt checkpoint er ikke bevis for den valgte vandstandskilde i alle kystdele. Den observerede lokale overspringning og den udførte LF-hentning er skilt fra offentlig dækning. Den konkrete komponentkilde i halens enkelte timer og virkningen af en længere profil på hele halen er fortsat ukendt; nærmeste native kant er kun en mulig kodevej uden en faktisk generationsbundet observation.

Hele det eksisterende lokale dmiBudget-mål består med regressionsprøver for firetimers H0-fremrykning, samme og tidligere H0, ukendte referencer, uændret 100-par-grænse samt den normale producents markør. Det er lokal kildeforberedelse, ikke præcis kilde-CI, installation eller bevist offentlig forbedring. Faktisk generationsbundet komponentobservation og de øvrige revisionskrav består.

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

## 15. november 2026 — lokal599-udstedelse og adskilt app-/modelfamilie

Den afgrænsede599-kandidat samler assistentens rettelse af sammensatte strøm-/bølgespørgsmål med faste årsagsoplysninger ved komponentcachens eksisterende størrelsesafslag. Den normale C-bygger, I-bygger og T-afledning danner de faktiske bindinger før den almindelige originalbevarende SQL-konstruktør, metadata- og håndbogssynkronisering. Den nye append-only migration er `20261115174259_assistant_after598_original598_bound_successor.sql`. Alle 74 tidligere SQL-filer bevares. Scoreregler, kildeprioritet og administratorens geometri følger deres eksisterende kontrakter.

En almindelig appopdatering skal beholde den installerede modelfamilie, når modelinput er uændrede. Den aktuelle package-læser binder appversionen præcist til kildens version.json og den fulde normale releasekontrakt med de udstedte C/I-bindinger. Native-kvitteringer og direkte familiekrav beholder deres faste modelrelease. Kun de normale aktuelle kaldere fører den verificerede appkontekst til den faste familie; gamle profiler og gamle kvitteringer ommærkes ikke. FULL-genbrug læser den historiske producents egne committed appmetadata.

Udstedelsen og den efterfølgende almindelige appversionsprøve er lokalt afprøvet. Den nye familie kræver fortsat faktisk PostgreSQL-kvalifikation, præcis samlet kildekontrol, installation gennem normalvejen og verificeret offentlig virkning. Alle fem hovedmål og de syv særskilte revisionskrav består. Den tidligere førudstedelsespost er et historisk forberedelsescheckpoint, ikke den aktuelle lokale outputtilstand.

### Prøveforberedelse og faktisk FULL-kontrolejerskab

Den normale CURRENT-fixture kan genbruge sin deterministiske plandel til et syntetisk PR-review ved præcis samme Git-, profil-, mappe- og namespaceidentitet. Den genopbygger fortsat reviewtekst, hash, state og API-svar ved hver læsning. Ukendte eller ændrede input og funktioner bruger den normale beregning. Alle faktiske producer-/consumerplaner, målprocesser, før-/efterkontroller og ændringsafslag er uændrede.

Den eksisterende FULL-kontrolkæde udfører nu også hele det normale CURRENT-mål én gang med samme hårde grænse på 300 sekunder. TARGETED-grenen udfører fortsat sine relevante hele mål gennem den normale producent. Den historiske workflowprøve bruger en præcis inverse til sit allerede autentiske grundlag; der tilføjes ingen ny head- eller hashkohorte.

Genbrug af prøveforberedelse er ingen genbrug af kilde-, PostgreSQL- eller produktionsaccept. Faktisk afsluttet CURRENT, nødvendig ny PostgreSQL-kvalifikation, præcis kildekontrol og normal installation skal fortsat dokumenteres; en tidligere tidsafbrudt prøve er ikke bestået.

### Normale 599-kaldere og uændrede historiske beviser

Historiske prøver beholder deres egne originale konstruktører, migrationer og forventninger, når den aktuelle familie bliver 599. De normale kaldere vælger den allerede autentiske 594- eller 598-kontekst efter den konkrete rolle. Den aktuelle førskrivnings- og runtimekontrol bruger fortsat den faktisk udstedte 599-binding. Et nyt familienavn alene er ikke grund til at acceptere en gammel prøve på nye input. Workflow- og actionprøver læser de allerede autentiske førbilleder for hver rolle og anvender de eksisterende inverser i deres oprindelige rækkefølge. SDK-kalderen anvender først den eksisterende inverse for det ejede cache- og nativetrin; gamle forventninger og hashkrav bevares, mens aktuelle 599-ruter og afslag prøves særskilt. Den aktuelle kildebevislæser projicerer først den allerede gennemgåede FULL-CURRENT-registrering og derefter de ejede cache-/nativetrin, før hele workflowets oprindelige hash og trinforløb kontrolleres. Flaget for de ekstra cachetrin sammenlignes alene med resultatet efter den første projektion. Rå aktuelle input prøves særskilt; historiske hash-, status-, tids- og kvitteringskrav bevares uden nye head- eller versionskohorter.

Før- og efteraflæsning af PostgreSQL-programkvartetten er påkrævet, når public591, scalar597, after597 eller after598 er valgt. Den afsluttende programidentitet bekræftes efter bevist processtop og ejet oprydning og før den færdige rapport.

Den historiske efter597-CLI prøves med sin egen allerede autentiske 598-kodekæde, CODE822; dens normale læser kører selv `--assistant-after597 --check`. Den aktuelle kalder prøves særskilt med `--active --check`. De eksisterende produktguards og facit samt C/I/T- og SQL-bytes bevares. Præcis samlet CI, nødvendig PostgreSQL-kvalifikation og verificeret produktionseffekt er fortsat selvstændige åbne krav.

Det afledte 599-kildeinventar bygger på det bytevaliderede 598-inventar, den autentiske releasekontrakt og den eksisterende historiske 598-factory. Den kendte udstedte C/I-kombination, hele appreleasekontrakten, 75 originale migrationer og de faktiske transitive input bestemmer familien; intet appversionsinterval eller aktuelt head giver adgang. Gamle profiler bevares, og der indføres ingen ny JSON-profil eller per-head-kohorte. Inputanalyse er ikke et PostgreSQL- eller produktionsbevis.

Samme 599-kode og en almindelig app600 med fast modelfamilie599 kan analyseres på deres egne committed input. Kildepariteten mellem forskellige versioner må stadig afvise ændrede rå modul-, pakke-, model- eller kontrolinput. Den ældre domæneplan vælger eksplicit FULL for denne familie; den aktuelle V4-plan bruger det faktisk beregnede inventar. De fulde guards ved almindelig afslutning ændres ikke.

Præcis kildekvalifikation, faktisk nødvendig PostgreSQL, installation og offentlig virkning er fortsat åbne. Se DEC-0302 og håndbog 89.342.


## 16. november 2026 — fast fejlprojektion i Pages-schema-læseren

- Udvid kun den eksisterende skrivefri fejlkvittering med afgrænset form/antal, præcis kode eller dokumenteret beskedkategori og faste offentlige query-symboler som kandidater. Ukendt og modstridende forbliver ukendt; rå fejltekst og private værdier udskrives ikke.
- Bevar den faste query, alle adgangs-/transport-/no-write-afslag og eksisterende testejere. Den hele normale controllerprøve består lokalt med 127 cases, inklusive de 44 hidtidige schema-cases.
- Hold faktisk schema-/årsagsafklaring, CPU-enhed/GET-P99, Pages599-forbruger og Cloudflare Free-accept åbne. Version 4.0.598, SQL og C/I/T bevares.

## 16. november 2026 — originalrestore og oprindeligt ikke-validerede CHECKs

- Ret den lokale restore-rækkefølge: komplet katalogbundet udsættelse af understøttede NOT VALID-tabel-CHECKs under uændret DATA og identisk genetablering før commit; validerede regler bevares.
- Stop før DATA ved ikke-understøttet domæne-, partitions-, arve- eller extensionsemantik. Bevar fem originale SQL-filer, første fejl, paritet, Auth og ejet oprydning.
- Udvid den eksisterende syntetiske B-fixture med egentlige PostgreSQL-cases; lokale Node-prøver, kildekvalifikation og faktisk originalrestore har særskilte bevisgrænser.
- Fasthold ejerens egressbudgetaccept som grundlag for Free uden en ekstra målerunde. Fysisk DB-margin, retention og autonom recovery færdiggøres før abonnementsændring. Version4.0.598 og PG/C/I/T bevares.

## 4.0.598 — Afgrænset identifikation af arkivets CHECK-fejl

Den eksisterende arkivlæser kan binde den primære DATA/23514-fejl til et begrænset CHECK-katalog fra samme transaktion før DATA. Kun entydig tuplehash og faste metadata kan vises; ukendt forbliver ukendt. Original SQL, constraints, rækkefølge, rollback, første fejl og stærke gendannelseskrav bevares. Normal selvtest og lifecycle-kalder er lokalt afprøvet; faktisk constraint-identitet, årsag og originalrestore/Auth er fortsat åbne. Dette er diagnose og giver ingen Free- eller restoreaccept.

## 4.0.598 — Normale vendorversioner til isoleret arkivgendannelse

Den ældre lokale bootstrap indeholder ikke arkivets fire SCIM-/recovery-relationer og to Storage-lifecycle-relationer. Identiteterne er afklaret ved navne-SHA mod officielle migrationer. Kun det friske, ikke tilknyttede archive-B får create-only lokale versionspins til Auth v2.197.0 og Storage v1.86.0 før den normale CLI 2.117.0-start. Gamle pins, projekttilknytning og Storage-migrationsloft afvises; pinfilerne genlæses efter start. Den syntetiske vej, de tre vedvarende tjenester, image-/netværks-/stop-/oprydningskontroller og alle fem originale SQL-strømme bevares.

Den lokale kandidat skal bruge leverandørernes fulde normale migratorer, ikke stubtabeller eller omskrevet original SQL. Faste labels og Auth-migrationsmetadata er diagnose, ikke accept. Præcis kildekvalifikation, faktisk vendorbootstrap, arkivets kolonner, fuld indholds-/dubletparitet, Auth-funktion og ejet oprydning kræver fortsat deres reelle beviser. En lokal imagecachepost beviser ikke den brugte transiente Storage-container. Ingen SQL-installation, gendannelse, automatisk backup/rotation eller Free-overgang udføres ved kildeforberedelsen.

## 4.0.598 — GraphQL-schema: dokumenteret fejlfri null-konvolut

Cloudflares normale fejlfri GraphQL-svar kan indeholde `errors: null`. Den faste schema-læser afviste denne dokumenterede form. Den afgrænsede rettelse accepterer kun fraværende fejl, null eller en tom fejlliste; ikke-tomme fejl, fremmede felter og manglende typedata afvises fortsat. Konvolut, leverandørfejl og typedata har særskilte faste kategorier og HTTP-status uden rå svartekst.

Det er en dokumenteret protokolrettelse i den skrivefri tilstand. Den tidligere samlede konvolutafvisning viser ikke, hvilken konkret del af svaret der var forkert. Lokal og præcis kildekvalifikation, faktisk genlæsning af de faste schemafelter og enheds-/Free-accept er særskilte beviser. Ingen projekt-, DNS-, database-, vejr-, model-, nøgle- eller planændring.

## 15. november 2026 — kildeidentitet i metadataprøvens afslag

En afgrænset prøvekorrektion fjerner en forældet lighed med fejltekstens familienavn. ERR_ASSERTION, SHA-256 af hele den muterede kanoniske kilde og den aktive udstedte SHA-256 identificerer fortsat den præcise kontrol. Alle fire mutationer og øvrige immutable-/no-write-/schemaafslag bevares. Ingen ny label-liste, wrapper, produktkode, SQL eller modelbinding indføres. Hele det ændrede normale mål og præcis kildekvalifikation er fortsat krav.

## 15. november 2026 — præcist kontrolvalg og Pages-controllerens normale testansvar

En afgrænset kildekandidat vælger fire hele kontrolmål alene for det regulære planner-/CURRENT-prøvepar; andre ændrede kontrolinput beholder standardens otte. De tre eksisterende Pages-delingscontrollerstier får naturligt sharing-ansvar med hele controllerprøven samt de bevarede timeline-/projection-mål. Unknown-/protected-/modeafslag, frisk review, historiske kataloger, normal FULL-kvalifikation og sene negativer bevares. Korte lokale selektionscases er ikke hele CURRENT eller endelig kilde-CI; faktisk Linux-tidsmargin og offentlig accept forbliver åbne. Ingen ændret timeout, model, migrations-SQL eller version.

Samme kandidat retter årsagen til, at et almindeligt appversionsskift omskrev historiske C/I-bundne engangs-/kapacitetspolicyer. Setter og to metadataprøvestier får to hele normale releaseMetadata-mål med regulær filgrænse og frisk review også for setter alene; validatoren beholder de otte sourceControls-mål. Pages-controllerens særskilte schemafunktion foretager kun én fast skrivefri forespørgsel med uændrede kilde-/adgangskrav. Fuld slutkvalifikation, faktisk Cloudflare-læsning og offentlig/Free-accept er fortsat åbne.

## 15. november 2026 — separat inventory af originalarkivets mål

Den private inventory-kandidat tilføjer én eksplicit læsetilstand til det eksisterende manuelle arkivworkflow. Alle fem autentiske originale SQL-filer hentes og materialiseres med reelt wireforbrug; kun faste kategorier, tællere og hashmetadata udgives. Docker, SQL, restore og rotation startes ikke. Naturligt backupRestore-ejerskab kvalificerer den nye faste CLI-/workflowrolle med de fire hele eksisterende mål og frisk kontrolreview. De fire eksisterende hele backupmål er bestået lokalt på samme kode: fixture-selvtest, arkivprøve, workflowprøve og lifecycleprøve. Præcis kildekvalifikation på inventory-leveringens endelige head og faktisk læsning af originalarkivet er fortsat åbne. Faktisk inventory, originalrestore, Auth-kompatibilitet og Free-klarhed er fortsat åbne. Version 4.0.598, model, migrationer og originaler bevares. Se håndbog 89.350 og 89.342.

## 15. november 2026 — hele SDK-native-prøven i den normale kildevej

Den normale CURRENT-plan kan vælge dependency-kontrollen og hele nativefilens 19 cases med faktisk Node24 og egen credential-fri npm-cache. V4 accepterer den præcise Pythonkommando i den krævede rækkefølge; ældre kvitteringsformater og FULL-betydning bevares. De to tidlige miljøsteps kan kun godkendes mod producer-heads hele workflow og den eksisterende lukkede inverse.

Den historiske 598-V2-prøve læser sin samlede kontrol- og workflowkæde fra den allerede autentiske FULL-producent. Dens oprindelige V2-forventninger og beskyttede PG/C/I/T-input bevares. Den aktuelle V4-kæde prøves særskilt med aktuelle input; manglende historiske Gitobjekter afvises uden netværkshentning.

De fire eksisterende native-/FULL-kontrollæsere og deres målprøver hører til det samme sourceControls-område. Området vælger også hele test-native-postgres-evidence.mjs og test-source-impact-full-baseline.mjs. Ukendte nabostier og ændrede beskyttede PG/C/I/T-input afvises fortsat; ændrede kontrollæsere kræver frisk uafhængig gennemgang. Det er ikke en ny PostgreSQL-eksekvering eller tilladelse til genbrug.

Den historiske V1-producentprøve bruger hele sit allerede autentiske program, sine navnerum og sine ressourcer fra samme oprindelse. Gamle V1-orakler bevares. Kun syv hele, uændrede aktuelle sikkerhedsrammer sammenlignes med dette grundlag; ændrede rammer kræver en aktuel prøve. De historiske CLI-kald beviser ikke den aktuelle V4-CLI. V2-profilerne 594, 597 og 598 læser hver deres allerede faste historiske kontroltilføjelser uden aktuelle erstatningsfiler; originale PG/C/I/T-input og workflows bevares efter profilens egen kontrakt.

Den aktuelle forbruger af gamle V1-kvitteringer forbliver aktuel. Dens prøve stiller de kendte lazy-moduler, tre faktisk fraværende nyere navnerum og den aktuelle fire-producenthistorik til rådighed. Både normal opdagelse og genlæsning henter desuden den autentiske producer-heads workflow, når de præcise SDK-miljøsteps flytter de efterfølgende trinnumre. Navnene udløser kun læsning; hele workflow-inversen og alle metadata-, artifact-, review-, FULL-, race- og budgetkontroller bestemmer stadig accept. En særskilt normal SDK-kaldercase bruger reelt committed workflow og afviser forkert trinplacering eller sprunget miljøbevaring; dens syntetiske FULL-felter er ikke faktisk SQL-eksekvering.

Hele nativefilens 19 cases har bestået på Linux med faktisk Node24. Den efterfølgende præcise kildekontrol bestod alle 17 valgte mål, er merget til main og har bestået normal main-admission. Det tidligere V1-fixtureafslag bevares som historik. Faktisk brug i en almindelig vejrkørsel, tab af hele runneren og holdbar fjernlagring er fortsat særskilte åbne beviser. Der påstås ingen ny PG-eksekvering eller løst produktionsproblem. Version 4.0.598, model, PG/C/I/T, gamle SQL og produktionsgates er uændrede. Se DEC-0302 og håndbog 89.342/89.232.

## 15. november 2026 — arkivmålets Storage-bootstrap og faste Auth-metadata

En lokal kildekandidat initialiserer Storage-skemaet gennem den normale leverandørkalder alene på det isolerede arkivmål. Før original SQL aflæses lokale Auth-migrationsnumre og faste relationskategorier; ukendte mål og alle afslag efter DDL bevares. De fem originalfiler, CLI-/Auth-pin, vedvarende tjenester, budgetter og gendannelseskæde ændres ikke. Den normale lokale selvtest på denne restorekode er bestået; det er ikke en gendannelse af originalarkivet. Auths fire manglende mål, kolonnekompatibilitet, faktisk originalrestore, autonom kvittering, rotation og Free-klarhed er fortsat åbne. Se håndbog 89.350.

## 15. november — entydigt evidensvalg og struktureret AI-svar

Den afgrænsede assistentkandidat gør hele systeminstruksen til evidensvalg og beder den eksisterende GPT-OSS-model om samme femfeltsprotokol gennem Cloudflares direkte JSON-schema-format. Svarfeltet er en lokaliseret fast markør; modellen vælger fortsat disposition og alle nødvendige eksisterende fakta-ID’er. Serveren skriver fortsat det viste svar fra de godkendte tekstenheder.

Dette erstatter de modstridende instrukser om både kort markør og fri forklaring samt den løse json_object-request. De 45 fakta, vidensbindingen, normal udtrækning, råsvars- og helspørgsmålskontrol, begge 900-tegnsgrænser, model, kvoter og tidsfrister bevares. Der tilføjes ingen afskæring, automatisk modelgentagelse eller ny fallback.

Cloudflares egen GPT-OSS-adapter bruger direkte json_schema uden OpenAI-wrapperen name/schema. Et skema er ikke en garanti for korrekt leverandøradfærd. Præcis kildekvalifikation, sikker installation og faktiske normale danske, tyske og engelske svar kræves fortsat; syntetiske prøver lukker ikke offentlig AI-accept. De seneste normale prøver på den forrige kode afviste for lange råsvar før kanonisk komposition. Deres rå indhold og konkrete faktaudvalg er ikke aflæst, og promptmodstriden er derfor ikke bevist som eneste årsag.

Version 4.0.598, RavScore, kildeprioritet, SQL-regler, geometri og vejrhentning ændres ikke. Den pensionerede samlede Source-pakke genåbnes ikke.

## 15. november 2026 — korrekt parent-S før stage-lineage

Genoptagelsens kalder bruger en frisk beskyttet parent-S frem for en eventuelt nyere lokal child-S. To separate tomme mål bevarer frisk efterkontrol uden at overskrive gyldig arbejdscache. Den aktuelle normale transportprøve dækker også manglende/korrupt parent; fuld admission og offentlig levering er særskilte gates. Ingen version, model, original, migration eller publiceringsgrænse ændres.

## V4-kvittering med afgrænset filplads før prøver

Den afgrænsede V4-kildekandidat bevarer alle felter og oprindelseskrav, men tillader en komplet kvitteringsfil på 48 KiB inklusive linjeskift. En konservativ byteberegning stopper en for stor plan før afhængighedsklargøring og prøver, uden at udstede resultater eller kildebevis. Begge normale læseveje bruger samme filgrænse. Ældre formater, fulde baselinebeviser og planlæseren bevarer deres tidligere grænser; ZIP-pakken er fortsat begrænset til 64 KiB. Den faktiske slutkvittering kræver stadig alle valgte resultater og de friske kilde-/job-/reviewkontroller. Præcis kildekvalifikation og uafhængigt kontrolreview kræves fortsat.

## 15. november 2026 — samlet plads før privat vejrpublicering

- Én normal weather-transport bruger det vedtagne 2,5 GB-loft og kræver målt plads til 350 MB ny generation plus 100 MB reserve før første nye PUT. Frisk/staged/code-only deler kaldet; eksisterende HEAD-genbrug, frozen arkiv-/modelbytes, readback, parent-CAS og alle data bevares.
- Naturligt CURRENT-ejerskab og én fælles præcis argvregel adskiller transportændringen fra beregningen. En retningsbestemt helinverse bevarer hele den gamle planner; ukendt drift får ingen ny kort kvalifikation.
- Historiske stage-workfloworakler læser deres autentiske faste Git-input, mens aktuelle kalderkontroller fortsat læser aktuelle bytes. Kilde-CI, installation, genoptagelse og Free er særskilte beviser; ingen ny model, version eller migration udstedes.

## Autentisk historisk workflowinput og aktuelle kalderprøver

Den normale fremskridtsprøves ældre workflowasserter læser deres allerede fastlagte, autentiske workflowgrundlag. De aktuelle workflowkaldere og alle udførte Node-, Python- og Bash-blokke læses særskilt fra den aktuelle kilde. Historisk testinput giver ingen drifts- eller genbrugsautoritet. Det gamle orakel og alle sikkerhedsasserter bevares; der ændres ingen workflow, CLI, model, kvote eller produktionspolitik. Præcis kildekvalifikation og reel Linux-/Bash-afprøvning kræves fortsat.

## Præcis HEAD-forventning i den normale delingsprøve

Den normale tidsskyder-/delingsprøve kræver nul prognoselæsninger ved HEAD. Den gamle forventning om tre læsninger er rettet til den gennemgåede handlerkontrakt; GET-, route-, query-, score- og negative kontroller bevares. Prøvens eksisterende publicUI-ejerskab bevares uden ændret kontrolkatalog. Både hele timeline- og projectionsprøven skal fortsat bestå på det præcise kildehead; denne testrettelse er ikke hosted delings- eller Free-accept.

## 14. november — kompakt assistentvalg og præcise aktive statusgrænser

Den normale syntetiske restore med den uændrede fixture har faktisk bestået alle fire relationscases på det pinnede PostgreSQL 17 med samme SQL-builder og psql-læser: eksisterende tabel og sekvens, tom historik, manglende relation og forkert relationstype. Canary-rollback og ikke udført DATA-hale er bekræftet. Standardens fem filers roundtrip, UTF-8/decimaler, roller/migrationshistorik, ny syntetisk Auth-adgang og ejet Docker-oprydning er også bestået. Ægte arkiv-/Auth-gendannelse, den konkrete manglende relations årsag og Free-klarhed er fortsat åbne; Storage forbliver deaktiveret.

Den næste afgrænsede assistentkandidat genkender implicitte UV-fundspørgsmål gennem samme normale Edge-vej og beder modellen vælge disposition og dækkende kilde-id'er med en kort lokaliseret markør frem for en fri forklaring, som alligevel ikke udgives. Femfeltsprotokollen, alle råsvarsvagter, 45 fakta, K-bindingen og den kanoniske sammensætning under 900 tegn bevares. Den observerede tyske længdeafvisning skete før den kanoniske komposition; den engelske provider-timeout er fortsat uafklaret. Frister, kvoter og providerparametre ændres ikke. Syntetiske normale mål er ikke faktisk ekstern AI- eller helsvarsaccept; boblers diagnostiske betydning og den numerisk bundne enkeltleds-/tegnsætningsgrænse er særskilt åbne.

Revisionens syv målkrav består hos de aktuelle ejere: Fur og bevarelse af gyldige timer; de syv zoners begrænsede LF-vandstandsundtagelse; kilde-/historik-/interpolationskæden inklusive T+3; fysisk processtop, eksklusiv skrivning og holdbarhed; afgrænset fejlafslutning; original-B/S-før-T; og national 210/673-kapacitet. De følges gennem de normale DMI-/CP-kaldere, kilde- og historikvalg, SAVE/SDK, bundle/reentry og private/offentlige gates. Pensionerede Source-pakker genåbnes ikke som leveringsenheder, og ingen af disse mål lukkes alene af pensioneringen.

Den konkret identificerede 240-sekunders failure-worker tilhører den pensionerede private Source-tail. Den er ikke en ny global frist for almindelig R2-/cacheupload. Den normale lokale SAVE og efterfølgende upload er adskilte operationer. DMI-finalisering og CP-timeout-recovery bevarer deres egne vedtagne budgetter samt fysisk stop, afventning og første fejl. Kravet om sikker, tidsafgrænset fejlafslutning består som en afgrænset acceptrest. Den additive normale SDK-prøve for tab af actionparent er separat kildeforberedt og indgår ikke i denne pakke; syntakskontrol er ikke faktisk Linux-/SDK-accept eller bevis for en produktfejl.

Den normale beskyttede månedsrapport er læseaccepteret via den eksisterende ejerknap med færdig rapport og genetablerede kontroller. De ni relevante kalder-/adgangs-/schemafiler er bytebevist uændrede siden den accepterede læsning; installations-SQL er uændret uden for håndbogspayload. Dette lukker kun den almindelige beskyttede visningsprøve. JSON-eksport, andre rollers adgang, privacybevis, kalibreringsgyldighed og offentlig statistikaktivering har egne rester.

## 14. november — afgrænsede kaldere og permanent testejerskab

Kildekandidat: delings-HEAD afsluttes efter normal route-, metode- og querykontrol uden prognosehentning. Ejerens eksisterende slettekalder bruger opaque Supabase-servernøgler kun som apikey og bevarer Bearer for legacy service-role JWT. GET-visning, ejer-HMAC, bekræftelsesflag, slette-/genlæsningsrækkefølge og første fejl er uændrede.

Ved størrelsesafvist progress-SAVE tilføjes en fast privat observation af 21 kendte filklasser efter læserlukning. Det er efterfølgende metadata, ikke et atomisk snapshot, årsagsbevis eller kapacitets-/restorebevis. Sharing, ejer-sletning og progress/recovery får præcist naturligt testansvar med hele eksisterende mål. Den eksisterende credentialfri CP-klargøring gælder også den eksakte samlede progressprøve og sker kun én gang. Uklassificerede og beskyttede input beholder deres fulde afslag; nye testflags og hash-kohorter tilføjes ikke. Tidligere beståede lokale mål genbruges på uændrede kodebytes. Præcis samlet kilde-CI og faktisk virkning mangler; version, model, originaler og SQL bevares.

## 14. november — samlet relationsdiagnose og normal PostgreSQL-kalder

Den autentiske prøve har bestået kilde- og rollekontrollen uden manglende roller og er nået til DATA-gendannelse, men stopper med SQLSTATE 42P01 for en manglende relation. Den konkrete relation og årsagen er fortsat uafklaret. En ny kildekandidat indsamler alle COPY- og setval-referencer fra begge verificerede datafiler og kontrollerer relationernes tilstedeværelse og type efter den oprindelige DDL, før hver fases DATA i samme transaktion. Rapporter viser kun faste kategorier og tællere; originale SQL-filer, roller og grants ændres ikke.

Den lokale protokolprøve og den eksisterende syntetiske kalder er forberedt; faktisk PostgreSQL 17, fuld arkiv-/Auth-accept og den konkrete manglende relation er ikke bevist. Storage forbliver deaktiveret. Ingen original SQL, rettighed eller produktionsdata ændres af diagnosen.

Gamle samlede Source-pakker er udgået som leveringsenheder. Målkrav verificeres på aktuel main; en ny Source-overgang er ikke et selvstændigt slutmål. Kun konkrete aktuelle kodehuller begrunder nye ændringer. Relevante krav til numerik, originaler, adgang og faktiske beviser består. Alle fem mål og ukendte beviser bevares.

## 14. november — afgrænset varig adminarkivretention og genoptagelse

Kildekandidat til de tre dokumentkeys: bevar hele legacy-reserven, og behold ti nye arkivversioner pr. key efter en udtrykkelig overgang. Private forberedelsesmetadata bindes før dataupload, så en kendt halvleverance kan genoptages uden generel orphan-adoption. To kompakte create-only pegerækker skaber ingen automatisk scratchhistorik. Uafklaret første metadata-PUT bevarer sin positive reservation uden genforsøg; et snævert oprydningsvidne tåler afbrydelse efter sletning. Kun positivt udløbet egen V3-locatormetadata kan ryddes præcist. Current/top5, nødvendige referencer, gamle originaler, øvrige keys, score, vejr, model, migrations-SQL og adgang bevares.

Normale berørte controller-/workflow- og fejlforløb er målprøvet. Den naturlige adminHistory-ejer vælger også controllerens eksisterende normale prøve og bevarer unknown-/PG-/C/I/T-afslag. Faktisk overgang, R2-oprydning, fysisk DB-margin, autonom ACK og samlet Free-klarhed mangler; denne kildeændring aktiverer intet. Se DEC-0255 og håndbog 89.298.

## 14. november — selvstændig fornyelse af kildebevis er forberedt

En afgrænset kildekandidat lader den eksisterende cadencecontroller kræve en ny reel fuld kildeprøve ved positivt manglende eller udløbet artifact uden først at genkvalificere hele den gamle fejl-/vejrhistorik. En ny faktisk grøn kildeprøve skal fortsat kvalificeres normalt af en anden kørsel, før den kan bruges til vejr. Kendte kildefejl, uafklarede kildetrin og andre ukendte afslag forbliver stop. Cache er kun en læsevej; hovedgren, run, attempt og kildetrin verificeres live. Frisk cadencekontrol efter prøveafslutning forhindrer et dispatch uden for det normale vindue.

De konkrete controller-/kildeejere får naturligt sourceControls-ansvar med begge eksisterende hele prøver og den almindelige scopeprøve. Workflowets Actions-versioner har deres eksisterende særskilte kontrol. Præcis kilde-CI, uafhængigt kontrolreview og faktisk hosted fornyelse er fortsat særskilte krav. Der påstås ingen ny PostgreSQL-eksekvering, installation eller fuldt selvstændig drift alene fra private syntetiske prøver. Version, model, migrations-SQL, kvoter, vejr- og produktionsgates bevares. Se DEC-0045, DEC-0302 og håndbog 89.342.

## 14. november — manuel arkivprøve uden vejrets kø

Den normale ejerprøve er accepteret af mailafsenderen, leveret og modtaget i testkontoens indbakke. Prøvefunktionen er efterfølgende fjernet; de tre permanente funktioner er bevaret. Det aktiverer ikke automatisk varsling eller kontosletning.

Kun den manuelle autentiske archive-prøve får sin egen ydre kø; trip-låsen mod samtidig optagelse og rotation bevares. Den syntetiske standardvej og automatikkens vedvarende restorekvittering, rotation og writerkrav er uændrede. Faktisk arkiv-/Auth-gendannelse og samlet Free-klarhed kræver stadig egne beviser. De aktive restpunkter er samlet uden at slette dateret historik. Version 4.0.598, SQL, model og vejr bevares.

Den kumulative kildeguard tillader kun denne præcise udskiftning af yderkøen, med alle øvrige workflowbytes og fixtureimport-/kommandorammen bevaret. Hele backupområdets normale prøver og frisk uafhængig kontrolreview kræves fortsat; der tilføjes ingen per-head undtagelse.

## 14. november — normal leverandørbootstrap før autentisk arkivgendannelse

## 2026-11-14: DMI: tom vedligeholdelse uden falsk parserpause

En vedligeholdelsestur, som ikke gennemgår nogen GRIB-fil, registreres som nul fremskridt i stedet for en parserfejl. Den gamle fejlklassifikation kan genvurderes én gang gennem det normale budget. En faktisk ugenkendelig fil får fortsat den normale 24-timers blokering, som bevares gennem gemning, genlæsning og backfill. Rettelsen ændrer ikke dekodning, RAW-grænser eller kildeprioritet. Den er kildeforberedt; faktisk DMI-hentning og gemning skal stadig verificeres i næste almindelige vejrkørsel.


Kun archive-målets midlertidige konfiguration aktiverer den pinnede CLI's normale Realtime-engangsinitialisering. Den vedvarende Realtime-tjeneste forbliver udelukket, og de tre normale tjenester, syntetisk standardadfærd, generisk rolleaudit og originale SQL-/ACL-regler bevares. Der indføres ingen egen rolleoprettelse eller SQL-udeladelse. Den normale lokale egenprøve består; præcis kildekvalifikation og faktisk fuld arkiv-/Auth-gendannelse er fortsat særskilte krav. Ingen rotation, beskæring, produktionsrestore eller Free-overgang aktiveres. Version 4.0.598 og numeriske bindinger bevares. Se håndbog 89.345.

## 14. november — kanoniske assistentsvar med samme sprog og længdebudget

Den lokale kandidat viser svarmodellen de faktiske komplette kanoniske tekster på DA/DE/EN samt det eksisterende samlede budget på 900 tegn, afsnitsadskillelse, usikkerhedstekst og gennemgåede sammenfatningers tegnpris. To eksisterende UV-fakta får en kortere fælles formulering med alle påstande og forbehold bevaret; begge valgte id'er, de 45 originalfakta og K-bindingen består. Et for langt helt svar afvises stadig uden at klippe eller fjerne valgte fakta.

Den ene faktiske fælles assistentkontrakt får naturligt ansvar i den eksisterende assistantEdge-gruppe med samme tre hele normale mål. Andre fælles moduler og ukendte eller beskyttede input får ingen undtagelse; frisk kontrolreview og normal kildekvalifikation består. Lokale syntetiske mål er ikke ekstern AI-accept. Valgte id'er i de observerede browserhændelser er ukendte, og større tysk promptinput har en uafprøvet tidsvirkning. Den særskilte C/I-bundne komma-routing ændres ikke. Version 4.0.598, model, SQL, 7/8-sekundersfrister, kvoter og providerparametre bevares. Se DEC-0091, DEC-0302 og håndbog 89.279.

## 14. november — kvalificerede vandstandsbehov vælger eksisterende DMI-profil

En afgrænset driftskandidat vælger den eksisterende lange DMI-profil efter den kvalificerede plan for reelle vandstands- og trendhuller. Supervisorens valgte profil registreres særskilt fra barnets afrundede resttid, så den uændrede firetimers-/100-par-cooldown virker. Det er en varig ressourcepolitik og kan gentages efter hver firetimer; et behov beviser ikke et upstreamtilbud eller bedre dækning. RAW-loft, kildeorden, nyere-vinder, originaler, checkpoint, model, releaseversion og migrations-SQL bevares.

Det normale budgetmål får snævert kildeansvar for de berørte workflowtrin og metadatafelter; øvrige workflow-, updater-, supervisor-, PG- og modelændringer beholder deres afslag. Første almindelige leverance skal måle vandstand og samtidige fem felter i sidste 24 timer samt samlet varighed. Se håndbog 89.294. Den statiske installationsbog synkroniseres alene med håndbogens normale payload.

## 14. november — faste private assistenttider og præcist kildeansvar

En lokal observationskandidat føjer faste monotone tal for afsluttet kvoteventetid og lokalt providerkald samt første deadlineårsag til assistentens eksisterende private fejlmarkør. Den skelner providergren fra faktisk lokal fetchinvokation og lover ikke modtagelse hos Cloudflare. Brugerindhold, rå svar, URL, nøgler og request-id logges ikke. Syv sekunders samlet serverfrist, otte sekunders klientfrist, alle kvoter, model, requestparametre, offentlige svar, headers, validering og oprydning bevares.

Sikkerhedskernens timerkontrol accepterer de to tilsvarende callbackformer med fortsat præcis 7.000 ms. Den normale Edge-prøve bevarer adfærdsbeviset for frist, afbrydelse, bodylæsning og kvoteventetid; ingen tidsgrænse hæves.

Et lukket assistantEdge-ansvar omfatter kun den eksisterende handler og tre tilhørende testfiler. Det vælger de eksisterende hele Edge-, klient-rundtur- og faste loglæsermål. Faktiske UI-ændringer beholder deres normale roundtripprøve; samme kommando deduplikeres. Frisk uafhængigt kontrolreview, normal PG/C/I/T-analyse og alle ukendte/beskyttede inputafslag består.

Dette er fasetidsdiagnostik og afgrænset målvalg, ikke en timeoutrettelse eller ekstern AI-accept. Den fulde normale scopeprøve og præcise kildekvalifikation skal bestå før levering. Den eksisterende historiske logprojektion og gamle kvitteringer er urørte. Version 4.0.598, faktaliste, model og SQL bevares; den statiske installation ændres kun i håndbogens normale payload. Se håndbog 89.279, DEC-0091 og DEC-0302.

## 14. november — præcist testomfang ved ren Pages-transportrettelse

Den normale målplan får en snæver transportafgrænsning: kun ændringer af den eksisterende Pages-statuslæser eller dens egen normale prøve kan vælge de fire øvrige fulde Pagesmål uden den brede deploymentprøve. Den brede prøve kalder ikke statuslæseren. Fast sikkerhedskerne, dokumentkontrol og frisk uafhængig kontrol af ændret testvalg består. Transportafgrænsningen bruger ikke owner-completion-only.

Blanding med offentlig verifier, ejerafslutning, completion, workflow, den brede fixture eller andre program- og prøvefiler beholder den brede kontrol. Kun ændringer af eksisterende regulære filer kan bruge afgrænsningen; nye, slettede, omdøbte, modeændrede, dobbelte eller ukendte input giver ingen snæver adgang. Databaser, numeriske bindinger, tidsgrænser, adgang og selve Pages-transporten ændres ikke. Den brede deploymentprøves tidsmargin er fortsat åben: en faktisk kildekørsel nåede den uændrede grænse på 300 sekunder uden en påvist assertionfejl. Rettelsen kvalificerer det relevante testomfang; den påstår ikke en forbedret køretid for den brede prøve. Hele den nye normale kildekontrol skal bestå på det præcise nye head før levering. Version 4.0.598 bevares. Se DEC-0302 og håndbog 89.342.

## 14. november — behold statusaflæsning også ved ukendte ikke-strenge

Efter en positiv, identitetsvalideret Pages-kvittering fortsætter hele klassen STATUS_VALUE_UNPROVED de allerede afgrænsede GET-aflæsninger. Det gælder også null, tal, sand/falsk, lister og objekter; værdien forbliver ukendt og skaber ikke PENDING, succes, terminal fejl eller ret til POST, CANCEL, genforsøg eller ejerafslutning. Kun en senere kendt status kan anvende de eksisterende regler. Forkert svarform, statusadresse eller kendt id-/artifact-/kodeidentitet stopper fortsat straks. Ved fortsat ukendt slutstatus holdes udgivelsen uden annullering. Frister, antal forsøg og øvrige kontrolkrav er uændrede.

Det bevarede 315-bevis viser fejlkategorien efter en accepteret bestilling, men hverken den oprindelige statusværdi eller dens type. Den tidligere rettelse omfattede kun strenge; denne lokale kandidat omfatter hele den samme validerede klasse. Det er ikke et bevis for, hvilken konkret værdi GitHub returnerede, og de ældre ti minutters synkroniseringstimeouts er fortsat uforklarede. Præcis kildekvalifikation og faktisk almindelig offentlig levering kræves fortsat; version 4.0.598, model, SQL, prognoser og kildeprioritet ændres ikke. Se håndbog 89.340.

## 14. november — målrettet ejerprøve ved rene helperrettelser

Den afgrænsede lokale forberedelse vælger den eksisterende owner-completion-only-indgang, når ændringen kun omfatter de to eksisterende ejer-/reentryhelpers, deres fuldt udførte øvrige Pagesprøver og eventuel dokumentation eller den normale plancontroller. Kun en almindelig ændring af en eksisterende regulær helper kan vælge indgangen. Den store deploymentprøve skal være uændret. De fire øvrige Pagesmål udføres fortsat fuldt; ejerafslutning, readiness, fuld offentlig verifier, CAS, raceafslag og arkivbevarelse bevares.

Ændret deploymentprøve, workflow, transport, browserkode eller andet relevant input beholder den brede kommando. Nye eller slettede helpers, ændret filmode og ukendte inputs får ingen snæver adgang; eksisterende FULL-/afvisningsregler for model, backend og ukendt påvirkning bevares. PR911 ville fortsat blive bredprøvet, fordi den ændrede selve deploymentprøven. Der indføres ingen ny CLI-indgang, ny testpakke, per-head hashgruppe eller højere tidsgrænse.

Den normale scopeprøve og den præcise kildekvalifikation skal være afsluttet, og en faktisk tidsbesparelse skal måles, før denne forberedelse omtales som leveret optimering. Version 4.0.598, numeriske bindinger, SQL, vejrdata og produktionskontroller ændres ikke. Aktuelle prøve- og leveringsresultater føres i privat checkpoint.

## 14. november — offentlig producent og nyere backend-parathed

Ved afslutning af en allerede offentlig almindelig prognose kan den installerede backend-parathed være fra en nyere, færdig vejrkørsel. Målarkivets oprindelige kontrakt og den aktuelt beskyttede parathed bevares da hver for sig. Begge skal passe fuldt til den normale builder på deres egne autentiske kildeidentiteter; den faktiske Git-afstamning og uændrede backend-, model-, SQL-, kontrol-, profil- og vidensinput bevises positivt. Den aktuelle kontrakt gennemgår fortsat den normale friske database-, tur- og assistentkontrol. Kun målarkivets uændrede kontrakt gives til den eksisterende atomiske vedligeholdelse. Den aktuelle parathed genlæses med samme version og payload før CAS. Ingen kontrakt ommærkes eller skrives baglæns, og manglende original eller drift stopper afslutningen. Private pakker og reservationskrav bevares. Kildeændringen kræver normal kvalifikation og faktisk afslutningsbevis; den er ikke i sig selv hosted succes.

## 13. november — almindelig offentlig Pages-generation uden overgangsfase

Den afgrænsede completionvej omfatter nu også en almindelig, allerede offentliggjort Pages-skriver uden pre-activation-fase. Den beskyttede målpakke binder producent, ejer, model og oprindelig centralversion; frisk ACTIVE/nonpending operation/profil skal passe præcist. Samme normale kildekvalifikation, terminalitetskontrol, fulde offentlige verifier, database-/Edge-parathed og atomiske maintenance-CAS består. Kun faktisk færdiggørelse giver den eksisterende TARGET_RECONCILE-disposition; den næste almindelige kørsel vælger fortsat frisk UTC-time. Reservations- og snapshot-hashkrav bevares. Private B/S og en eventuelt nyere gemt generation ændres ikke; gamle forseglede håndoffs får ingen implicit ny centralversion. Dette er en lokal kildekandidat, ikke hosted afslutning eller ny vejrlevering. Se håndbog 89.340.

## 13. november — behold tidsbegrænset statuskontrol efter positiv Pages-kvittering

En ukendt statusstreng efter en accepteret, præcist bundet Pages-bestilling får nu den eksisterende GET-kontrol til at fortsætte inden for samme frist. Ingen ny bestilling, ekstra annullering, genforsøgsret eller succes udledes af den ukendte værdi. Ugyldig body og modstridende identiteter afvises fortsat. Den normale målprøve består lokalt med 47 cases.

Den bagvedliggende hændelse var en faktisk workflowfejl efter positiv CREATE; den nye prognose blev senere observeret offentligt uden en ny genforsøgskørsel. Den oprindelige ukendte status er ikke bevaret. Fuld offentlig verifikation, sikker skriverafslutning og de tidligere synkroniseringstimeouts er særskilte beviser. Dette er en lokal kildekandidat. Version 4.0.598, model, SQL, vejr og scorer bevares. Se håndbog 89.340.

Den beskyttede ejerafslutning kan særskilt afklare et rødt observationstrin, når den autentificerede kørsel er afsluttet, den præcise forseglede målpakke findes i beskyttet lager, hele den normale offentlige verifikation består, to stabile manifestaflæsninger matcher, og alle skrivere samt den centrale peger genlæses uændret. En intern observation er ikke selv en afslutningskvittering. Ukendt offentlig kode eller ændret peger fastholder afslaget. Der gives hverken ny POST, genforsøg eller en klassifikation uden POST. Den normale CLI og reservationskalder giver den eksisterende beskyttede lagerklient videre til denne kontrol. Faktisk hosted afslutning og ny normal vejrlevering er fortsat særskilte åbne beviser.

En ny, kildekvalificeret hovedkode kan færdiggøre den samme almindelige generation, som allerede er beregnet og offentliggjort. Den oprindelige producentidentitet læses fra den beskyttede målpakke; den nye kørsel er kun en verificeret afslutter. Frisk database-/Edge-parathed, fuld offentlig kontrol og uændrede peger-/skriveraflæsninger kræves før den eksisterende atomiske versionskontrol kan færdiggøre aktiveringen. Denne afslutning forsøges før den gamle retirement- og genoptagelsesvej. Den sædvanlige efterkontrol skal derefter selv verificere og rydde den afsluttede fase. Næste planlagte kørsel skal hente frisk vejr på sin normale kanoniske UTC-time; den færdige gamle generation må ikke bruge næste vejrhentning. Der beregnes ikke nyt vejr eller scorer i selve afslutningen, og der sendes ingen ny Pages-bestilling. Originale fasearkiver bevares. Kildelevering, faktisk hosted afslutning og den næste friske vejrhentning kræver fortsat egne beviser.

## 13. november — små supportmetadata erstatter gentagne projektkopier

Den automatiske supportpakke gemmer kun de eksisterende runoplysninger: repository, kørselsnummer, præcis Git-commit, ref og dannelsestidspunkt. En lille formatbeskrivelse henviser til den samme commit og markerer tydeligt, at pakken ikke er et projektsnapshot eller en gendannelsespakke. Begge metadatafiler må tilsammen højst fylde 8 KiB før ZIP-indpakning.

Hele projektmappen kopieres ikke længere ved hver vejropdatering. Supportpakken indeholder ingen vejrdata, scorer, private originaler eller hydrateret administratorkonfiguration. Kildekoden findes fortsat på den præcise Git-commit og gennem projektets normale kilde- og releasedownload. Det eksisterende artifactnavn og 14 dages retention bevares; antallet af kørsler og GitHubs samlede lager er fortsat særskilte forhold.

Pages-pakker, krypteret private-stage, R2/B/S, RAW-caches og de typede kilde-, PostgreSQL- og genoptagelsesbeviser ændres ikke. Oprydning af gamle store supportpakker er en separat koordineret handling. De gamle hydraterede konfigurationskopier er diagnostiske arbejdsmappekopier uden selvstændigt bevaringskrav; der påstås ingen byteparitet for hele gamle ZIP-filer.

Rettelsen er lokalt forberedt på 4.0.598. Præcis kildekvalifikation, levering og målt ny artifactstørrelse kræver deres egne beviser. Den normale planner kræver uændrede model-/databaseinput og en uafhængig kontrolgennemgang af den snævre supportgrænse; denne optimering giver ingen ny database-, deploy- eller sletteret.

## 13. november — tom OPTIONS-body skal kontrolleres som indhold

Ejerprøvens CORS-forprøve afviste en fysisk, men tom Request-body, fordi den kun så på body-pointeren. Null-fastvejen bevares, mens en tilstedeværende stream nu skal nå et kontrolleret tomt EOF inden for en kort absolut frist. Indhold, læsefejl, stilstand og ukendt afslutning afvises fortsat. Der bruges ingen ubegrænset body.text-læsning, og den ejede læser annulleres højst én gang og frigives.

Den normale handlerprøve reproducerer den gamle BODY_POINTER_REJECTED med en rigtig Request og body: tom streng. Den afprøver derefter tomhed, ikke-tomt indhold, stilstand, læsefejl, gentagne tomme chunks og uafklaret annullering. Alle OPTIONS-kald holder sig uden for Auth og mail. Path, query, origin, ønsket metode, reservation, tidsvindue, POST-ejerskab og deduplikering bevares. Faktisk hosted forprøve og modtaget mail kræver fortsat eget bevis. Version 4.0.598, SQL, score og vejr ændres ikke. Se håndbog 89.343.

Det efterfølgende POST-kald kan også have en fysisk, men tom body-stream. Den offentlige indgang genbruger derfor samme begrænsede tomhedskontrol. Kun bevist tomt EOF omsættes til en bodyless Request med samme adresse, metode, headers og abortsignal, før den uændrede ejer- og mailkæde kaldes. En Request uden body beholder sin direkte vej. Ikke-tomt eller ukendt indhold afvises fortsat med samme JSON404 og CORS; der logges ingen bodytekst.

Den normale lokale prøve dækker nu både null body og en fysisk tom streng med friske handler-/forsøgstilstande. Begge går gennem Auth, aktiv ejerprofil, signatur og den faste Resend-afsender til én simuleret accept; et ekstra klik sender ikke igen. Negative streams afprøves for både OPTIONS og POST. Der sendes ingen rigtig mail i kildeprøven.

Hosted er OPTIONS observeret med HTTP204 og et efterfølgende POST med HTTP404 og registreret eksekvering. POST-bodyens pointer er ikke observeret. Den lokale body-pointer-fejl er reproduceret, men er derfor fortsat en hypotese om netop det hostede afslag. Faktisk afsenderaccept, levering og modtagelse kræver fortsat særskilt bevis.

## 13. november — fast, privat diagnose ved afvist rollearkiv

Den eksisterende private rolleaudit angiver nu en fast statementtype, en fast afvisningsgren og et ordinal, når et autentificeret statement afvises. Det gør næste afgrænsede undersøgelse præcis uden at udskrive SQL, rollenavne eller værdier. Tokenisering og accepteret grammatik er uændrede; originale SQL-/ACL-regler og den isolerede gendannelse bevares.

Ved afvist GRANT eller REVOKE skelner den samme private rapport nu mellem fire faste strukturklasser: NO_TO ved manglende modtagerkeyword, TO_POSITION ved forkert placering, OBJECT_PARAMETER ved det præcise keyword-par ON PARAMETER før modtageren og OBJECT_OTHER ved en anden objektform. Kun tokenizerens egentlige keywords tæller; citerede identifikatorer, strenge og kommentarer bliver aldrig keywords. Statementtype og nummer bevares, og ingen SQL-tekst, rolle- eller parameternavne vises.

Klasserne præciserer kun det eksisterende afslag. Den faktiske arkivform skal stadig observeres; ON PARAMETER er ikke bekræftet alene af den tidligere medlemskabsafvisning. Ingen tidligere afvist form accepteres, og fuld arkiv-/Auth-gendannelse og Free-klarhed er fortsat åbne.

Den eksisterende normale parsercase dækker de nye faste koder sammen med de tidligere accepterede og afviste input. Diagnostikken er ikke en formatrettelse eller bevis for faktisk arkiv-/Auth-gendannelse. Ingen ny arkivhentning, restore, aktivering eller Free-overgang startes af kodeleverancen. Version 4.0.598, C/I/T, migrationer og vejr ændres ikke. Se håndbog 89.345.

### Opfølgning: rettigheder til databaseindstillinger

Den autentificerede tidlige rollekontrol har nu bekræftet, at arkivet indeholder ON PARAMETER før store SQL-filer. PostgreSQLs normale rollebackup kan også beskrive rettigheder til databaseindstillinger. Den hidtidige kontrol behandlede denne særskilte form som et medlemskab mellem roller og standsede.

Den afgrænsede kildekandidat læser nu GRANT og REVOKE ON PARAMETER efter den officielle syntaks: SET og ALTER SYSTEM kan stå i en kommasepareret liste, eller alle rettigheder kan angives med ALL og valgfrit PRIVILEGES. Parameterlister, TO/FROM, valgfri grant option, rettighedsgiver og REVOKE-afhængigheder læses i deres faste rækkefølge. Hele udsagnet skal være læst. Kun modtagere og en eventuel rettighedsgiver registreres som roller; navnene på indstillinger er ikke rollenavne. Andre objekttyper og ukendte rester afvises fortsat.

Den tidligere diagnose ændrede ikke accepteret syntaks. Den nye parameterrettelse erstatter derfor alene udsagnene her om uafklaret objektform og uændret grammatik. Den gamle medlemskabskontrol, tokenisering, krypterings- og målkontrol samt de originale SQL- og adgangsregler bevares. Der gættes ikke på roller, og ingen SQL eller grants springes over. Den normale afgrænsede parserprøve består; præcis kildekvalifikation, faktisk fuld arkiv-/Auth-gendannelse, autonom rotation og Free-klarhed kræver fortsat deres egne beviser.

Syntaksgrundlag: [PostgreSQL GRANT](https://www.postgresql.org/docs/17/sql-grant.html) og [REVOKE](https://www.postgresql.org/docs/17/sql-revoke.html). Version 4.0.598, numerisk model, migrationer, score og vejr ændres ikke. Se håndbog 89.345.

## 13. november — afgrænset femminuttersfrist for offline scalarplan

Den afgrænsede lokale rettelse giver den eksisterende offlineplan for vind, vandstand og vandtemperatur én fælles frist på 300 sekunder. En faktisk almindelig kørsel overskred 180-sekundersfristen efter 190.264 ms; overskridelsen blev opdaget efter den normale kontrol af den gemte Open-Meteo-bank. Tiden gælder hele kalderen, ikke kun denne fase. Leverandørbudgetter, originalkontrol, model og SQL bevares. Færdig plan og bedre prognosehale skal stadig verificeres i en efterfølgende almindelig vejrhentning.

Den samme normale fysiske CLI-prøve afviser den gamle frist efter et kontrolleret forbrug over 180 sekunder og færdiggør den samme plan byte for byte under 300 sekunder. Reelt stop ved den nye grænse, ukendt transportstop, offline bytekontrol og snapshotbevarelse prøves fortsat. Der ventes ikke tre minutter i testen, og der indføres ingen ny callerparameter.

## 13. november — privat diagnose af ejerprøvens forbindelseskontrol

Ejerprøvens OPTIONS-forbindelseskontrol kan afvises på flere bevarede regler med samme tomme 404-svar. Den lille kildekandidat giver én fast privat diagnose med kategorier og booleans for det faktisk nåede afvisningspunkt. Der logges ingen rå requestværdier, ejer-/modtagerdata, identiteter eller nøgler, og de offentlige svar ændres ikke. Manglende hændelse forbliver ukendt.

Den eksisterende normale handlerprøve dækker de accepterede stier, tidlige afslag, vinduesgrænser, privatliv og en utilgængelig logger; den normale ejerknap og deduplikering bevares. Ingen ny hosted prøve eller mail startes. Den præcise årsag samt faktisk afsendelse og modtagelse er fortsat åbne. Version 4.0.598, C/I/T, SQL, adgangsrettigheder og vejr ændres ikke. Se håndbog 89.343.

## 13. november — særskilt oprydning af udløbet ejerprøve

En read-only gatewaykontrol kunne standse mailprøven efter positiv installation og fuld kildegenlæsning, før den kendt-ejede oprydning blev nået. Den lokale rettelse forbinder dette punkt med samme oprydning efter det oprindelige udløb. Den oprindelige gatewayfejl bevares; ukendt installation eller DELETE giver fortsat stop uden automatisk gentagelse.

Det eksisterende workflow får det særskilte formål CLEANUP-EXPIRED-OWNER-PROBE-ONLY ved siden af TEST-EXISTING-OWNER-MAIL-ONCE. Oprydning kræver en begrænset kanonisk JSON-reservation for den aktuelle bekræftede ejer, præcis ti minutter, udløb, uændret fast kilde, samme fire funktionsidentiteter, eksakt main og ingen anden skriver. Kun den faste prøve slettes én gang; efterlæsning skal vise de tre normale funktioner uændret. Der skabes ingen ny reservation, funktion, mail eller brugerbesked.

Free-kandidatens historiske workflowlæser og meningsfulde gamle cases bevares sammen med de nye normale cleanup-cases. Alle ni probe/shared-templatefiler forbliver uændrede. Version 4.0.598, C/I/T, SQL, score, vejr og adgangsrettigheder bevares. Præcis kildekvalifikation, faktisk oprydning og mailmodtagelse er særskilte åbne beviser; ingen automatisk varsling, sletning eller statistik aktiveres. Se håndbog 89.343.

## 13. november — automatisk databasebackup og dokumenteret oprydning

Den private 598-kandidat samler backupvedligeholdelsen efter det eksisterende, botbestilte adminjob. Den normale passage vælger én handling: gendannelse af aktuel backup med reel indholds-/Auth-kontrol, sikker rotation af én gammel gruppe eller ny optagelse efter syv døgn. Der kræves mindst 35 minutter til kildevejrets oprindelige næste slot. Vejrjobbet, den manuelle backupvej, originaler, SQL/ACL-regler og numerisk model bevares.

Sletning kræver positiv tidligere publicering for hver kandidat, en verificeret aktuel backup og en særskilt verificeret reserve. Locatorhistorikkens auditrækker bevares. Løse managed SQL-objekter og dele fra det allerede komplette inventar giver HELD og blokerer ny optagelse. Indekset slettes sidst; en senere normal passage afklarer bekræftet fravær uden at gentage en ukendt DELETE blindt. Målet er to verificerede generationer og højst én ny under kontrol, ikke automatisk sletning af ukendte originaler.

Forløbet er forberedt og deaktiveret. Den faktiske fulde arkiv-/Auth-gendannelse, præcis kildekvalifikation, afklaring af gamle rester og samlet målt Free-margin er stadig åbne krav. Der påstås ikke atomisk live-snapshot, gendannede Storage-filbytes, produktionsgendannelse eller afsluttet brugersletning. Se håndbog 89.347 og tillægget til DEC-0255; aktuelle målinger og variabelkvitteringer føres privat.

## 13. november — faktisk Pages-kodeversion og afvist CREATE

Den installerede kildevælger skelner nu også mellem en almindelig kodeopdatering og det eksisterende valg om at udgive nyere gemt vejr. Hvert formål skal passe præcist med sine flag. Begge veje kræver fortsat den faktisk aktuelle model og installeret SQL, afsluttet genoptagelseskontrol og en inaktiv skriver. En standardkodeopdatering beholder den offentlige prognosetime; gemt vejr skal stadig være nyere, komme fra en godkendt forfader og bestå de normale kontroller af horisont, 210 zoner, 673 kystdele, originale data og offentlig levering. Ingen leverandørhentning eller opgraderingsret følger af kildevalget.

Den almindelige current-installed-kildevælger blev indført 26. oktober med standardformålets saved=false-krav, selvom workflowet allerede havde det særskilte saved-weather-valg. Den præcise rettelse accepterer kun de allerede deklarerede formål/flag-par. Alle øvrige upgrade-/recovery-/writerafslag og faktiske I/C/T-/SQL-kontroller bevares. Den aktuelle kontrolfortegnelse har et særskilt currentInstalledCodeOnly-område med kun de to præcise kode-/prøvestier og deres eksisterende normale kalderprøve. Den brede kompatibilitetskategori kører også hele jordravsamlingen og passer derfor ikke til denne ændring; dens eksisterende ejere og prøver bevares byteidentisk. Ukendte stier, manglende kvalifikation og reelle PG-/C/I/T-ændringer følger fortsat den normale afvisning eller fulde kontrolvej. Der indføres ingen ny parser, hashgruppe eller modelbinding.

Den særlige almindelige Pages-transport sendte en afledt lokal bestillingshash som serverens byggeversion; den officielle action sender den faktiske Git-commit. Den afgrænsede kandidat følger den officielle kontrakt og bevarer den fulde lokale hensigt, den beskyttede reservation, det præcise artifact og den faktisk modtagne CREATE-identitet. Et delt commit-opslag kan vise en ældre pakke: uden observeret ny PENDING eller en særskilt kvitteret serveridentitet giver den gamle terminalstatus ingen luknings- eller retryautoritet. En allerede synlig præcis ny prognose kan kun gå videre til den fulde offentlige verifier.

En faktisk CREATE-HTTP404 får en intern særskilt afvisningsklassifikation. Alle transportinvocations, outcomes og deliveries skal være bogført, og forgængeren skal være frisk uændret, før CLOSED_UNPUBLISHED må udstedes. Afvisningen er aldrig NO_POST, en terminal deployment eller ret til endnu et POST. Timeout, uklart svar, GET-/token404 og modstridende metadata beholder deres afslag.

En enkelt allerede afsluttet historisk hændelse uden den nye klassifikation kvalificeres i den eksisterende ejerlæser gennem dens faktiske run/attempt/job, alle skrivere, seks oprindelige Git-blobs og hele den autentiske private log. Loggen indgår ikke i repositoryet. Dette er en eksplicit historisk hændelsesafgrænsning, ikke et nyt per-head testcohort, kildekatalog eller kontrolsystem. Den eksisterende før-POST-historik bevares. Normal genoptagelse kræver stadig fase, friskhed, ny eksklusiv ejer, præcist gemt mål, no-loss og offentlig effekt.

Transportforskellen er dokumenteret; HTTP404's serverinterne rodårsag er endnu ikke bevist. Tidligere Pages-timeouts og artifact-metadata404 er særskilte fejl. Kandidaten ændrer hverken C/I/T, scoreformel, SQL, kildeprioritet, geometri eller providerbudgetter. Kildekvalifikation, sikker levering, faktisk genoptagelse og næste almindelige vejrhentning udestår; alle fem hovedmål består. Se håndbog 89.340 og privat checkpoint.

## 12. november — sene adminvisninger og faktisk arkivparitet

Administratorens Kalibrering og System kan åbnes, mens den offentlige model stadig hentes. Den lokale rettelse opdaterer kun den oprindelige modelvisning: AFVENTER under læsning, BLOKERET ved faktisk verifikationsfejl og gyldig model efter en normal vellykket genprøvning. Rapporter, prøvemail og deres igangværende kontroller bevares. Retningseditoren monteres én gang efter den eksisterende admin-ready-grænse med de afsluttede input; en senere offentlig læsning genopretter ikke editoren eller overskriver kladden. Den eksisterende admin-UI-adresse ændres ens i side og offlinecache, mens data-service-adressen bevares.

Den isolerede databasegendannelse får en reel indholdskontrol mod det autentificerede arkiv. PostgreSQL læser de originale COPY-records i midlertidige tabeller med målets faktiske kolonnetyper og sammenligner begge veje med EXCEPT ALL og bytefast tekstsortering. Det kontrollerer også dubletter; samme rækketal er ikke tilstrækkeligt. Sekvenser aflæses uden ny setval. Den eksisterende Auth-tjeneste prøves gennem dens verificerede interne, ejede Docker-endepunkt med én disponibel testkonto, uden at logge ind som en rigtig bruger. Kun fuldt afsluttet indholdsparitet, Auth-funktion og ejet oprydning kan give de stærke databaseflag. Det er paritet med arkivets fem filer, ikke et atomisk live-snapshot, gendannelse af Storage-objekter, produktionsinstallation eller bevis for Free-klarhed.

Dette er en privat kildekandidat. De eksisterende målrettede lokale prøver er bestået; præcis GitHub-kvalifikation, den normale syntetiske Linux-gendannelse og faktisk gendannelse af det valgte autentiske arkiv er særskilte åbne beviser. Ingen numerisk model, version 4.0.598, migration, score, kildeprioritet, geometri, adgangsrettigheder, automatisk kontosletning eller backuprotation ændres af forberedelsen.

## 12. november — tidlig rollekontrol og kort aktiv projekthukommelse

Den eksisterende arkivgendannelse får en afgrænset rollekontrol før fuld materialisering og arkiv-SQL. Den læser det ejede, tomme måls reserverede platformroller og autentificerer kun den valgte backups roles.sql, højst 4 MiB, med fuld cipher-/GCM-/SQL-hash før rapport. Kun faktiske supabase_-rolleoperander og faste tællere må vises; kommentarer og almindelige indstillingsværdier tælles ikke med. Rollevalg via SET og Unicode-identifikatorer afvises som ikke understøttet syntax. Ingen roller oprettes, ingen GRANT springes over, og hverken fuld restore, automatisk backuprotation eller Free-klarhed påstås. De normale arkiv- og restoreprøver vælges som samme backupområde, mens PG/C/I/T fortsat kræver uændrede autentiske input.

Fem korte aktive indgange samler gældende arbejdsform og restpunkter. Alle tidligere filbytes bevares som dateret opslagsmateriale; skiftende kørselsstatus føres privat. Det er ikke en ny model, releaseversion eller lukning af de åbne mål.

## 12. november — dokumentoprydning efter botstartet vejr

En tidligere kvalificeret ændringskvittering skal reproduceres med planlæggeren fra dens egen faktisk committed kilde. En senere ændring af mål- og ejerkataloget må ikke ændre betydningen af den gamle kontrol. Den næste normale kvalifikation påviste, at en cached kandidatplanlægger ellers kan genfortolke en korrekt ældre kvittering som en modstrid. Den afgrænsede rettelse bruger den gamle normale planlægger i en credential-fri, tidsafgrænset læseproces; den overordnede kontrol bevarer faktisk Git-/CI-/artifactkontrol, uændrede PG/C/I/T-input og afvisning af reelle fejl. Nye funktionsprøver vælges fortsat med den nye planlægger på den aktuelle ændring.

Den eksisterende Action-versionskontrol omfatter hele det aktive workflowinventar. Bevidst forkerte versionsnumre i negative testinput er ikke aktive workflows og giver ikke længere falske afslag. Tre forældede aktive SDK-pins følger nu den allerede gældende versionspolitik; faktiske forkerte workflowversioner afvises fortsat. Tilladelser, gates, tidsgrænser, model og SQL ændres ikke.

Faktiske botstartede vejrhentninger har manglet det efterfølgende adminjob, selv om RAVRADAR_ADMIN_HISTORY_MAINTENANCE var enabled. Den eksisterende ejerudløste vej har derimod gennemført en passage med 25 fjernede, verificeret arkiverede historikrækker. Den afgrænsede kildekandidat tilføjer derfor én eksplicit bestilling efter verificeret almindeligt deploy og binder GitHubs returnerede modtager-id til et afsluttet trin i samme kørsel.

Afsenderen venter ikke på modtageren. Modtageren tager de eksisterende vejr- og turlagerlåse i samme rækkefølge og kræver den afsluttede, grønne kildekørsel og sin præcise binding før privat adgang. Arkiv, fuld genlæsning, aktuelle dokumenter, de fem nyeste versioner og højst 25 ældre rækker pr. passage bevares. Ved under 30 minutter til det oprindelige næste vejrslot springes passagen over; ukendt bestillingsudfald genforsøges ikke.

Seneste gemte faktiske variabelaflæsning fra 10. november var enabled; denne forberedelse har ikke ændret den. Lokale normale kalderprøver består, men den samlede kildekvalifikation og en faktisk efterfølgende botudløst arkiv-/beskæringspassage er stadig åbne. Der påstås ingen fysisk databasepladsgevinst, automatisk backuprotation eller Free-klarhed. Vejrdata, score, SQL og modelbindinger ændres ikke.

## 12. november — aktuel ændring, kvalificeret genbrug og afgrænset mailprøve

Den første faktiske Linux-kvalifikation bestod den nye V4-kontrolvej og mailmålet, men påviste manglende forudsætninger i scalarprøvens miljø. Den normale vejrhentning installerer allerede det eksisterende requirements-copernicus.txt før offline planlægning; den målrettede kildeproducent forbereder nu samme krav, når netop dette mål vælges. Prøvens barn bevarer Linux-/macOS-interpreterens biblioteksstier og udelukker fortsat credentials. Produktlæser, fejlafvisning, model og providerbudgetter ændres ikke af forberedelsen. Ny præcis Linux-kvalifikation kræves fortsat.

Den nye V4-kandidat vælger normale mål fra PR'ens faktiske merge-base til dens præcise head. Før tidligere godkendte områder kan genbruges, kvalificerer den den mergede bases faktiske producent, job, hele typede kvittering, træ og afsluttende upload samt senere negativ evidens. Den normale forbruger udføres på basens rigtige Git-checkout; kandidaten gendannes og kontrolleres bagefter. En verificeret direkte sammenfatning hindrer rekursiv genåbning af hele forfaderkæden. V3 beholder sin oprindelige kumulative betydning. Manglende eller udløbet basekvittering vælger kendte kumulative mål; konkret FAIL, modstrid eller ukendt kvalifikation stopper. PostgreSQL og C/I/T kvalificeres fortsat selvstændigt mod deres autentiske, uændrede input; ingen ny databaseprøve påstås.

Den eksisterende workflowprøve får én fast ægte historisk fortegnelse. Ekstra aktuelle workflows skal have en kendt ejer og et normalt mål i det samme aktuelle katalog; målet køres uden credentials, før den gamle fortegnelse bruges. Ukendte, manglende eller dobbelte navne afvises. Der indføres ingen ny per-head hashgruppe, parser eller produktionsadgang.

Den særskilte mailprøve bruger eksisterende CLI og adgang til én midlertidig, ejerbundet funktion. Den bekræfter ejerens aktuelle Auth-konto, kontrollerer fast kilde og faktisk installation og fjerner kun samme funktion efter det ti minutter lange vindue. Kun ejerens normale admin-knap kan sende den faste prøvemail; afsenderens idempotens bevarer samme notice-id. Ukendt skrive- eller sletteudfald stopper uden automatisk gentagelse. Automatisk varsling og kontosletning aktiveres ikke.

Den særskilte scalar-kapacitetskandidat giver den eksisterende offline planlægning én fælles absolut frist på 180 sekunder i stedet for 120. Tidligere faktiske kørsler har ramt PART_RETENTION/TIMEOUT omkring 120 sekunder; vandstand er stadig obligatorisk uden planen, men den kvalificerede prioritering af reelle scalarhuller og ekstra haleefterspørgsel kan da mangle. Den normale fysiske CLI-prøve afviser 120-sekundersgrænsen før rettelsen og giver byteidentisk plan efter rettelsen med simuleret forbrug over denne grænse; 180 sekunder er fortsat et hårdt loft. Ingen ny cache, ny proof-memo eller forlænget providerhentning. Det er endnu ikke bevis for, at nutidens fulde produktionsplan kan afsluttes eller for bedre offentlig dækning.

Dette er en lokalt forberedt kodeleverance. Eksakt GitHub-kvalifikation, faktisk mailinstallation, mailmodtagelse og Free-overgang er særskilte åbne beviser. Version 4.0.598, numerisk model, vejr, SQL, kildeprioritet, administratorpunkter og geometri bevares. Alle fem mål består; aktive kørsler og leveringskvitteringer føres privat.

## 12. november — præcis backupfejl og afledte håndbogsfakta

Backupprøvens fejlaflæsning viser nu syv faste offentlige Supabase-rollekategorier i stedet for kun en fælles navnerumskategori. Ingen roller oprettes eller tildeles; import af det gemte arkiv er ikke dermed rettet eller bestået. Den normale kildeplan vælger den eksisterende credential-fri selvprøve for netop denne kendte fixture, mens dens import-/dispatchramme og produktionsworkflow bevares.

Den eksisterende håndbogssynkronisering udleder nu aktuelle C/I/T-oplysninger fra de faktiske genererede kilder og releasekontrakten. Den opdaterer kun egne aktuelle blokke og installationsfilens håndbogspayload. Dateret historik, gamle afsnit og SQL uden for payloaden bevares. Den normale håndbogsprøve kontrollerer skrivefrit, at synkroniseringen er sket; dette er ikke bevis for automatisk kald fra alle modelbyggere. Version 4.0.598, model, score, vejr, administratorpunkter og geometri bevares. Kildekvalifikation, ægte backupgendannelse, Free-overgang og offentlig effekt er fortsat særskilte krav.

## 12. november — samme kildegrundlag før kontrol og udgivelse

Udgivelsesreservationen og den tidlige genoptagelseskontrol læser samme tidligere kildefiler. Den tidlige kontrol havde hele Git-historikken, mens flere senere kaldere kun hentede den nyeste commit. Den afgrænsede rettelse giver hele historikken til de faktiske reservations-, afklarings-, claim- og afslutningskaldere. Kildehash, byteantal, autentificeret læsning, eksklusiv reservation og afvisning ved ukendt skriveudfald bevares. Der tilføjes ingen alternativ API-læser eller ny særregel for en bestemt kørsels fejltekst.

Dette ændrer kun runnerens kildegrundlag. Version 4.0.598, SQL-regler, modelbindinger, vejrdata og scorer bevares. Den lokale normale kalderprøve skal bestå før kilde-PR; faktisk hovedkode, genoptagelse og offentlig levering kvalificeres særskilt. Den oprindelige synkroniseringstimeout og alle fem hovedmål er fortsat åbne. Kørselsstatus føres i privat checkpoint.

## 12. november — bevis for afvisning før Pages-bestilling

Den lokale efterfølger skelner et bevist forløb uden Pages-POST fra et ukendt skriveudfald efter POST. Transporten udsteder kun intern, ikke-kopiérbar evidens, før POST er forsøgt; den almindelige caller kan derefter bruge det eksisterende afslutningstrin. Kendt igangværende eller allerede brugt fjernidentitet forbliver afvist. Et blandet forløb med tidligere POST og senere afvisning får ingen ny automatisk afslutningsret.

Den konkrete gamle kørsel308 kan kun få denne klassifikation efter den normale autentificerede læsers kontrol af fast ejer/job, hele loggens bytes og fire præcise kildeblade samt alle tre writerroller. En faktisk skrivefri gennemlæsning er bestået. Tomt API-svar, afsluttet job, en løs fejltekst eller selvskrevet JSON er ikke lukningsbevis. Kildekvalifikation, kontrolleret genoptagelse og offentlig levering er fortsat åbne. Den oprindelige synkroniseringstimeout er et særskilt åbent årsagsspor; alle fem mål består.

## 12. november — tom Pages-status før oprettelse

En faktisk almindelig vejrhentning er stoppet før CREATE, fordi GitHubs statusopslag for en ubrugt udgivelsesidentitet svarer HTTP 200 med præcis objektet {"status":""}. Den nye afgrænsede rettelse klassificerer dette som ukendt/tom status, på samme måde som et tomt objekt. Det er ikke bevis for fravær eller ret til genforsøg. En ny bestilling kræver fortsat unik hensigt, den beskyttede eksklusive reservation og en positiv CREATE-kvittering; ukendt skriveudfald, fremmed metadata og kendte igangværende udgivelser stopper fortsat.

Rettelsen er lokalt målprøvet, ikke endnu samlet kildekvalificeret eller offentligt verificeret. Vejr, score, originaler, SQL, modelbindinger og den faste cronplan ændres ikke. Den tidligere synkroniseringstimeouts rodårsag er fortsat et særskilt åbent punkt. Alle fem mål består; faktiske kørsler og genoptagelse føres i privat checkpoint.

## 12. november — lokal rettelse af Pages-kildeobservation

- Brug RavRadars faste hovedadresse for begge godkendte indgange før writer-reservation; bevar redirect-afvisning, to friske manifestkontroller, originaler og CAS. Normal indgang dækker den reproducerede aliasfejl og negative tilfælde. Egen CI og offentlig levering er endnu åbne.

## 12. november — ny normal kontrolvej under forberedelse, uden versionsløft

- Beskriver en lille fast sikkerhedskerne og prøver for det faktisk berørte område og dets normale kaldere.
- Adskiller historiske input fra aktuel produktkode; per-head lexer-fingeraftryk og helfil-cohorts skal ikke være den normale testudvælgelse.
- Fastholder inputbundet PG/C/I/T-genbrug, ærlige udførelsesstatusser og uændrede produktionsgates.
- Præciserer, at V3 er kvalificeret 42704-diagnostik med syntetisk Linux-PASS, ikke bevist rolleafhjælpning eller ægte arkivgendannelse.
- UNDER FORBEREDELSE; ingen samlet grøn CI, installation eller levering loves. Se DEC-0302 og håndbog 89.342. Alle fem mål er åbne.

## 12. november – Pages-vedligeholdelseskandidat uden versionsløft

- Præciserer årsagsskellene og forskellen mellem kørsels- og PR-numre i DEC-0206's tillæg af 12. november.
- Beskriver intent/CREATE-id, ét straksgenforsøg, separat kendt lukning og holdbar ejer før POST. Retire gælder kun nye, lukkede ACTIVE-faser med `current.pending=false`, uændret hel binding og det snævre oprindelsesbevis; gamle faser uden bevis, første installation og eksplicit recovery bevares.
- Lokal kandidat, ikke samlet grøn CI eller levering. 4.0.613 mangler bundne Pages-værn og må ikke installeres. Rettelsen skal med før RAW i ny genuine førsteudstedelse 4.0.614. Alle fem mål er åbne. Se håndbog 89.340.

## 8. november — genlæsning af den gemte databasehenvisning

Den første krypterede databasebackup blev gemt og genlæst fra det private lager. Databasen gemte også henvisningen, men backupkontrollen meldte fejl, fordi databasen returnerede felterne i en anden rækkefølge. Rettelsen sammenligner den validerede henvisning i den oprindelige rækkefølge og bevarer de præcise værdier, versionskontrollen og det eksisterende krypterede arkiv.

En isoleret gendannelse kan bruge det allerede gemte arkiv. Kontrol af gendannelse, særskilt fillager, løbende backup og samlet forbrug er fortsat åbne krav før overgang til Free.

Den isolerede gendannelsesprøve kunne læse og autentificere de fem gemte SQL-filer. Opstarten af testdatabasen stoppede ved hentning af et containerbillede. Prøven bruger nu det offentlige billedlager, som den eksisterende CLI-installation allerede vælger, og kontrollerer den tomme, isolerede testdatabase, før den læser arkivet. Det samme arkiv kan bruges igen. Gennemført import og fungerende lokal Auth skal stadig verificeres.

## 8. november — plads til den samlede private databasebackup

Den seneste almindelige backupkørsel passerede adgangskontrollerne, men stoppede før upload, da den komprimerede og krypterede eksport oversteg den samlede grænse på 180 MB. Den gennemgåede rettelse tillader 288 MB fordelt på højst 12 dele. Der reserveres fortsat plads til hele transporten før første upload. Grænserne er fortsat 36 MB krypteret indhold pr. del, 50 MB pr. lagerobjekt, 300 MB pr. samlet transport og 2 GB i det private backup-lager.

Den samlede størrelse af den afbrudte eksport er ukendt. En rigtig arkivering med autentificeret genlæsning og en særskilt isoleret gendannelse skal stadig gennemføres, før backuppen kan bruges som grundlag for at ændre abonnement. Se håndbog 89.300.

## 8. november — mindre gentaget arbejde i vejrplanlægningen

To almindelige vejrhentninger ramte den fælles tidsgrænse, da RavRadar gennemgik gemte værdier for kystdelene. RavRadar fortsatte efter den normale reservevej. Den målte tid gælder hele planlægningen.

Rettelsen undgår at kontrollere en strengt ældre DMI-kilde en ekstra gang, når den nyere værdi for samme time allerede er kontrolleret. Mulige vindere, huller og kilder fra samme modelkørsel går stadig gennem den eksisterende kontrol. Det gælder kun den interne plan for vind, vandstand og vandtemperatur.

Den normale prøve med kunstige data for 673 kystdele gav samme plan byte for byte på cirka 72 sekunder med den gældende grænse på 120 sekunder. Kildekontrol, levering og virkningen i en ny almindelig vejrhentning er fortsat åbne. Årsagen til manglende vandstand sidst i prognosen skal undersøges særskilt.

## 8. november — samme slettebarriere for en sent afsluttet turgemning

En sent afsluttet, signeret turgemning, der ser ejerens slettemarkering, bruger den samme beskyttede oprydning som almindelig ejersletning. Alle ti lokale markeringer skal være kvitteret, før en række eller dens registrybinding må fjernes. Ved en delvis barriere afvises gemningen. Den eksisterende slettemarkering holder ejerens historik skjult, mens en fuld sletning afventer de resterende kvitteringer. Den signerede lokale prøve er bestået. Faktisk Worker-levering afventer.

## 7. november — planlagt genoptagelse efter udtømte Pages-opslag

Når alle seks metadataopslag giver 404 efter en kvitteret Pages-upload, kan næste planlagte kørsel genbruge den gemte prognose efter positiv adgangskontrol og eksakt verifikation af den afsluttede kørsel og pakkens metadata. Den bygger og forsegler en ny Pages-pakke gennem de normale kontroller. Målrettede lokale prøver er bestået. Den nye automatiske virkning er endnu ikke verificeret i drift. Se håndbog 89.322.

## 7. november — vent kort på synlig Pages-pakke efter upload

En ordinær vejrkørsel gemte både vejr og scorecheckpoint. GitHub kvitterede for upload, men det umiddelbare opslag af pakkens metadata svarede HTTP 404. Det samme pakkes ID, digest og kilde var efterfølgende tilgængelige. Den afgrænsede rettelse giver den ordinære metadataaflæsning en kort, fast genforsøgsgrænse ved HTTP 404. Et andet svar, timeout eller udløbet grænse stopper. Den eksisterende kontrol af eksakt kørsel, pakke, kilde, digest og offentlig leveringsidentitet bevares. Målrettede lokale prøver er bestået. GitHub-kvalifikation og offentlig virkning er fortsat åbne.

## 7. november — ordinær genoptagelse efter en annulleret Pages-udgivelse

Den afgrænsede kandidat undersøger kun Pages-udfaldet fra den forrige ordinære kørsel. Ved en bekræftet annullering og et eksakt match med den nyeste beskyttede generation kan næste planlagte kørsel bruge den eksisterende vej til genoptagelse fra de gemte data. Den genlæser den offentlige forgænger og de centrale bindinger, og bevarelses-, release- og Pages-kontrollerne består som hidtil. Et ukendt udfald eller ændrede data giver ingen genoptagelsesautoritet. En bestået foregående kørsel går videre til almindelig vejrhentning. Kildekvalifikation og faktisk automatisk offentlig effekt er åbne.

## 7. november — lokal backuprettelse for store SQL-filer

Den første faktiske eksport stoppede ved den lokale grænse på 50 MB for én krypteret fil, før nogen R2-upload. Den lokale rettelse kan dele én af de fem krypterede filer over flere objekter i den samme private bucket. Delene er højst 36 MB hver, med højst ni dele og 180 MB krypteret indhold for hele gruppen. Transportgrænserne på 50 MB pr. objekt, 300 MB pr. gruppe og 2 GB for bucketen består. Første upload kræver plads til hele gruppen. Det autentificerede indeks binder delene til de fem originale filer, og gamle arkiver kan stadig læses. Eksakt materialisering er lokalt prøvet med syntetisk transport. Faktisk capture, isoleret Auth- og datagendannelse, Storage, målt forbrug og Free er fortsat åbne. Se håndbog 89.300.

## 2026-11-07 – GitHub-input til vandstandskontrol af gemt vejr

GitHub leverer de inaktive tomme tekstindstillinger som fraværende i jobkonteksten. Den afgrænsede vandstandskontrol blev derfor afvist før den gemte pakke blev åbnet. Kontrollen accepterer nu fraværende, inaktive indstillinger og afviser fortsat ukendte felter, aktive sidevalg og afvigende kørsel, forsøg eller main. Den normale målprøve bruger selve jobbets indgangskontrol med den observerede inputform. Den gemte pakke og aflæsningens effekt skal stadig verificeres.

## 2026-11-06 – Privat statistik: frossen genlæsning, fast sortering og støjforklaring

- Frossen genlæsning kræver normal senest afsluttede UTC-måned og fuldt match af oprindelig rapport-/modelbindingshash. Den eksisterende signerede verify læser den gemte rapport; replay foretager ingen prepare, resampling, retagging eller automatisk gentagelse. Ordinary-standardforløbet, komplette præferenceoversigter før/efter, erasure-barriere og insert-only beskyttet admintransport bevares.
- De lukkede gruppenøgler får fast binær sortering; udvælgelse, grupper, støjkald, originaler og forbrugsregistreringer bevares. Adminforklaringen gør tydeligt, at 0/1 og små forskelle ikke er præcise turantal; positivt støjtal kan forekomme uden ture.
- En særskilt study-markør føres gennem admin-HTML, dashboardets statistikimport og de præcise offlineadresser. Observationsmarkøren og cachepolitikken bevares; eksisterende koldstart- og adminmål skal sikre, at næste indlæsning når den nye tekst uden versionsløft eller rydning af brugerdata.
- Én normal lokal målprøve bestod tre tilfælde (fast sortering, eksisterende kategorisk rapport og frozen replay). Den normale ændringsbaserede 598-vej er forberedt med strengt bevarede gamle flader og afslag. Den faktiske kumulative plan skal beregnes på slutkoden fra den ægte kvalificerede fulde baseline; en tidligere målrettet rettelse er ikke en ny fuld baseline. Plan og lokale prøver er ikke faktisk CI eller levering. Fortsat ÅBENT: endelig head-bundet CI; faktisk Worker-adgang/tilstand; kontrolleret frossen genlæsning; beskyttet adminindsættelse og efterlæst identitet; UI/adgang/privacy og målt Free-kapacitet.
- Statistik OFF forbliver OFF. Ingen aktivering, automatisk konto-/inaktivitetssletning, mailafsender, ny plan, database-/SQL-installation eller ændring af vejr, RavScore, administratorpunkter og geometri. Ingen garanti om anonymitet eller godkendt minimumsgrænse for små bidrag. Private rapport-/bindingshashes, brugeroplysninger og driftsdiagnostik hører ikke til i offentlig dokumentation. Se håndbog 89.321.

## 2026-11-06 – Bevar begge gennemgåede koldstartgrænser i registret

- Eksisterende isolerede HTML-/service-worker-tilfælde påviste før merge, at den gamle koldstartvariants præcise bindingsflade manglede, selv om den nye variants flade var registreret. Den strenge ukendt-flade-afvisning virkede korrekt; ingen produkt- eller timeoutfejl er påvist af dette fund.
- Den minimale rettelse registrerer begge præcist gennemgåede flader og synkroniserer plannerens pin. Produkt, testkroppe, normale kaldere, gamle profiler, tidsgrænser, ægte 598 og PostgreSQL/C/I/T-værn bevares.
- Ny præcis kildekontrol og offentlig effekt er fortsat åbne. Ingen ny suite, produktionsændring eller aktivering af SOURCE599. Se håndbog 89.320.

## 2026-11-06 – Samme adminmoduladresse i side, offlinecache og kontrol

Den normale tidlige 598-kildeudvælgelse kobler ændringer i præcis admin.html eller service-worker.js til de samme to eksisterende mål for kold start og admin-kontrakt, også uden en ændret testfil; ældre profiler og alle øvrige kontroller bevares.

- Rodårsagen til den seneste artifactafbrydelse er påvist: adminsidens ekstra observations-markør manglede i service-workerens præcise cacheadresse og cold-start-prøvens faste forventning; den uændrede admin-kontrakt påviste uoverensstemmelsen. Den afgrænsede rettelse synkroniserer de eksisterende adresser; ingen score-, vejr-, rettigheds- eller modelændring.
- Ingen Pages-størrelsesfejl er påvist. Den særskilte komponentcache nåede sin grænse, mens færdig beregningspakke, beskyttet runtime og centralt scorecheckpoint faktisk blev gemt/publiceret gennem deres normale, forskellige trin.
- Seneste offentlige generation bevares; ny genoptagelse, artifactkontrol, deploy og offentlig effekt afventer. Cron er pauset med UTC-tidsplanen uændret; SOURCE599 er fortsat privat og inaktiv. Se håndbog 89.319.

## 2026-11-06 – Kvalificeret DMI-hulomfang og normalt CI-miljø

- Gennemgået kandidat: reelle brede PART-komponenthuller sorteres før små huller efter tid/cursor inden samme kritiske klasse; first3, regionalt genbrug og ukendt-plan-adfærd bevares.
- Samme budgetter, DMI > Copernicus > Open-Meteo, databevarelse og score/admin/geometri. Python 3.12 og hele det eksisterende requirements-dmi-sæt (requests samt låste ecCodes/ecCodeslib) før uændret kildeproducent; den normale Linux-prøve kræver rigtig decoder frem for Windows-stub; præcis 23-trinsconsumer og historiske 22/FULL-kontroller.
- Kildekontrollens ekstra 598-profil beholder ni aktuelle scenarier samt ægte 148/74/C101/I100/T12-input og 16 frosne ankre. De 15 generiske marker-/fallback-/format-/childfejl-kombinationer bevares fuldt i begge ældre 143/144-inputprofiler; kun en tredje gentagelse undlades. Aktuel native/FULL-/nationalform, frisk review, PostgreSQL/C/I/T-drift, alle gamle assertions og tidsgrænser bevares. Afgrænsningen er ikke en bestået CI- eller produktionskontrol.
- Normale målprøver og syntetisk national planlægningspris er dokumenteret. Ny vejrgeneration og offentlig effekt er fortsat åbne; lokal/kilde-CI er ikke produktionsbevis. Se 89.318.

## 6. november — privat følgepakke: backupbyteantal og delingsformatering

- Klargjort videreførsel af kontrollerede SQL-/cipherbyteantal i den faste backup-capture-rapport. Ingen rå data eller målt egress påstås; cadence og retention bevares.
- Klargjort én datoformaterer pr. sprog og tre faste objekter ved delingshandlerens opstart. Datoer, browseropstart, læsninger, score og sikkerhed bevares.
- Identiske lokale målbeviser genbruges; ny samlet kildekvalifikation, faktisk hostkapacitet og offentlig effekt er åbne. Ingen ændring af 4.0.598, C/I/T, migrationsfiler eller abonnementer.

## 6. november — samme kontrollerede assistentsvar før AI-kaldet

- Klargjort den eksisterende forklaring om ukendt ravudstyr og manglende fundgaranti som et fast serversvar før unødvendig kvote- og leverandørbehandling.
- Bevarer hele spørgsmålet, sikkerhed, sprog, bindinger, ukendte udstyrs normale AI-forløb og alle vejr-, score- og brugerdata. Klientkode, 4.0.598, C/I/T og migrationsfiler ændres ikke.
- Lokal transportprøve er ikke offentlig AI-accept; præcis samlet kildekvalifikation, levering og browseraccept dokumenteres særskilt. Ingen generel URL- eller Edge-undtagelse indføres i den afgrænsede kontrol.

## 6. november — admin: tydelig kilde for lokale observationer

- Klargjort en præcis forklaring af, at tallene og eksporten på Observationer gælder denne enhed; den samlede D1-tæller på Overblik er uændret.
- Bevarer eksisterende adminfunktioner og tilføjer kun en særskilt adresse til modulcachen. Ingen ændring af version 4.0.598, C/I/T, SQL-DDL, vejr, score, geodata eller rettigheder.
- Håndbog og RDKS er ajourført; faktisk kvalifikation og offentlig effekt dokumenteres særskilt.

## 5. november — 4.0.598: afgrænset kildekontrol med ægte normalbaseline

Den fulde normale kilde-PR for 4.0.598 er faktisk kvalificeret, inklusive dens PostgreSQL-kontrol. Den skrivefri standardkontrol på den indholdslige mergede main har derefter godkendt det eksisterende kildebevis før privat adgang. Producentcommitten og mergecommitten er forskellige identiteter. Den normale toforældre-merge må kun knyttes til producentens bevis gennem det verificerede PR-forhold, samme hele kildetræ og de oprindelige kørsels-, forsøgs- og artifactidentiteter. Et andet commitnavn kræver ikke i sig selv en ommærket profil eller et nyt PostgreSQL-bevis.

En senere afgrænset kontrol skal bruge hele den faktiske kumulative ændring og præcise, gennemgåede ejere, imports, ressourcer og målprøver. Model-, SQL- og nativeinput samt bevisernes friskhed, filtype, byteidentitet og normalforløb skal stadig kontrolleres. Ukendte ejere, ændrede beskyttede input eller brudt beviskæde kræver FULL. En mappes navn eller generel R2-tilknytning giver ingen undtagelse; de ældre 594-/597-profiler og deres afslag bevares.

Det oprindelige udførte PostgreSQL-bevis forbliver knyttet til sin producent. eligibleForReuse=false bevares. Hvis den normale inputkontrakt beviser, at PostgreSQL ikke er relevant for netop en senere ændring, er det en afgrænsning af den nye kontrol — ikke en ny kørt eller genbrugt native-kvittering på det nye head. Fuld kildekvalifikation er heller ikke i sig selv offentlig levering eller gendannelsesbevis.

De tretten kontrolmål er nu gennemført i det normale Linux-forløb. Den uændrede baselinecase, som tidligere overskred den indre procesgrænse på 180 sekunder på Windows, bestod her inden for samme grænse. Den samlede kontrol stoppede derefter på en reel, allerede eksisterende håndbogsmangel: de aktive bindingskapitler havde stadig gamle bundle- og fortsættelsesbindinger. Den fulde kildeplan havde ikke kørt denne håndbogsprøve. Håndbogens aktuelle bindingsblokke og installerens dokumentationskopi skal derfor ajourføres fra de faktisk udstedte metadata, mens dateret historik bevares. Hverken prøven, dens forventninger eller dokumentationsdomænet må fjernes for at opnå grønt udfald. Frister forhøjes ikke, og beståede delprøver er ikke en samlet grøn kontrol, ny FULL-baseline eller offentlig levering.

Kontrolporten ændrer ingen releaseversion, C/I/T, SQL, score, vejrdata, geodata eller runtimeadgang. Den separate SOURCE-revision forbliver privat og inaktiv. Konkrete commit-, kørsels- og prøvepins samt næste sikre leveringsvindue føres i privat evidens; de ovenstående regler erstatter ikke de øvrige krævede gates.

## 5. november — 4.0.598: egne aktiveringsfixturer efter forgængerens CAS-prøver

Den frosne 597-forgængers normale CAS-prøver tømmer deres syntetiske admin_documents og genopretter kun checkpointet før hver case. Den tidligere antagelse om, at to aktiveringsdokumenter med 594-binding overlevede hele forgængerprøven, er derfor erstattet. Dette er prøvens livscyklus, ikke dokumentation for tab af produktionsdata.

Efter597-prøven skal kræve begge faste aktiverings-/profilnøgler fraværende og oprette præcis to kendte 597-fixturer før den fulde bevaringsbaseline. Den allerede validerede 594-originalbank og dens C/I/T-kontrol bevares. Eksisterende uvedkommende adminrækker sammenlignes som hele rækker før og efter opsætningen; historik, kontodata, originalbank og funktionskatalog bevares også. Den efterfølgende fulde baseline må ikke filtreres eller indsnævres.

Den faktiske native-historiktrigger udløses kun ved UPDATE. De to nye INSERTs skal derfor bevare hele den eksisterende historik nøjagtigt. Præcis genlæsning af begge nye payloads samt de eksisterende kontroller af kvote, afventende aktivering, gammel/ny binding og rollback består fortsat. Ukendte eksisterende aktiveringsrækker skal afvises uden overskrivning.

Den korte prøve bruger den normale eksporterede fixtureforberedelse med en strengt afgrænset syntetisk SQL-transport. Den erstatter ikke PostgreSQL-prøven, native-bevis, slut-head-kildekontrol eller faktisk levering. Rettelsen ændrer ingen produktionsfunktion, scoreformel, kildeprioritet, geometri, C/I/T-binding eller migrationsfil. Den allerede forberedte, endnu ikke leverede version er fortsat 4.0.598.

## 5. november — 4.0.598: præcis afvisning af anonym arkivadgang

Den private arkivkontrol skelner mellem faktisk læseadgang og en afvist usigneret forespørgsel. R2 kan afvise den normale GET/Range-metode med HTTP400 og den præcise XML-fejl InvalidArgument/Authorization. Kun denne begrænsede fejlkuvert med korrekt indholdstype og højst 4.096 accepterede byte giver den afgrænsede fortolkning. Friske private EU-bucketegenskaber og autentificeret objektlæsning med nøjagtigt byteantal og SHA-256 kræves fortsat. HTTP401/403/404 bevares; succes, redirect, ukendt400, serverfejl, for stor eller forkert XML afvises. Anonyme successvar annulleres uden objektlæsning.

Den oprindelige fælles R2-transport og dens historiske kaldere bevares bytepræcist. En separat privat adapter bruges kun af dokumenthistorik og databasebackup. De eksisterende autentificerede læse- og bytebudgetkontroller bevares; kun den præcise usignerede probe føres ulæst frem til den afgrænsede fejlkontrol eller annullering. Et klassificeret læseafslag er ikke selv bevis for private bucketindstillinger, locator, fuld backup eller databasegendannelse.

Et gyldigt målt HTTP-statusfelt fra en senere childfejl bevares i workflowets fejlrapport. Det erstatter den tidligere udeladelse af operationsstatus, men må ikke blandes sammen med Supabases særskilte privacyHttpStatus og privacyStage. Manglende eller ugyldige målinger forbliver ukendte. Arkivering kan have gemt et uændrligt objekt før et senere afslag; det giver ingen automatisk genkørsel eller adgang til locator-publicering eller prune.

Den afgrænsede rettelse bevarer 4.0.598-kandidatens C/I/T og version, alle gamle migrationsbytes og den nye598-migration, scoreformel, kildeprioritet, originale vejr- og scoredata, administratorpunkter og geometri. Den normale håndbogssynkronisering ændrer kun dokumentations-JSON i INSTALL, aldrig DDL. De samlede eksisterende R2-, dokumenthistorik-, databasebackup- og workflowmål er de relevante kontrolindgange. Præcis slut-head-kildekontrol, sikker levering og faktisk gendannelses-/FreeReady-bevis er fortsat selvstændige krav.

Se håndbog 89.313. Private statusaflæsninger, kørselspins og konkrete prøvekvitteringer føres i privat evidens; løbende kørselstilstande hører ikke til i denne dokumentation.

## 5. november — 4.0.598: sammensatte ravspørgsmål og bevarede originaler

4.0.598 er den selvstændige efterfølger til den installerede 4.0.597 for Spørg RavRadar. Den samler de allerede gennemgåede rettelser til kombinerede spørgsmål om ravudstyr og prognose, relevante ukendte udtryk og afvisning af fundgarantier. Dansk, tysk og engelsk følger samme afgrænsning. Når et ukendt udstyrsnavn kombineres med et spørgsmål om brug, skal assistenten sige, at den ikke kan bekræfte udstyret eller dets brug. Den må ikke erstatte det nævnte udstyr med en ravkese eller svare med sine generelle funktioner. Den offentlige faktabanks faglige indhold bevares; interne driftsfejl, private forhold og turdata må ikke blive assistentviden. Tidspunkt og konkret prognose skal fortsat komme fra gyldige lokale data, aldrig fra opdigtede AI-tal.

Assistentklienten indgår i den eksisterende modelbindings implementeringskæde. Derfor kræver denne levering en korrekt ny C/I/T-binding og den normale originalbevarende efterfølger, selv om RavScore-formel, kildeprioritet, administratorpunkter og geometri er uændrede. Den normale compiler bevarer hele den ægte 597-canonical ved inverse, bevarer de eksisterende SQL-funktioners egenskaber og føjer præcis de to gamle 597-validatorer til som afgrænsede aliaser. Den gamle samme-time-gren ændres ikke; den nye overgang kræver en strengt senere gyldig normal generation. Gamle migrationsfiler, originale vejrpakker og offentliggjorte scorer må ikke omskrives eller nulstilles.

Den private SOURCE-revision følger sin egen integration og aktiveres ikke for at levere assistenten. Efter en assistentlevering skal revisionens senere integration bruge den da faktisk installerede forælder med ægte nyt kilde- og originalbevis; gamle 597-beviser må ikke ommærkes. Ingen ny tjeneste, nøgle, betalingsplan, manuel ekstra vejrhentning eller ændret tidsplan følger af denne kildekandidat.

De otte målrettede lokale indgange bestod på den uændrede 27-ejerforberedelse: de fem normale efterfølgerprøver, begge normale sammensatte/ukendte-spørgsmålsforløb og UI-fejlgrænsen. Det er lokal syntetisk evidens. Ny fysisk C/I/T og hele den normale transaktion er derefter afledt uden kildeoverrides; begge geodokumenter ændrer kun topversionsfeltet, og alle gamle migrationsbytes er bevaret. Ny faktisk PostgreSQL-kontrol, præcis slut-head-kildekontrol, autentisk installeret B/S, sikker levering og offentlig ekstern AI-afprøvning afventer. Kandidaten må ikke beskrives som installeret, offentligt leveret eller en afsluttet hovedopgave alene på dette grundlag.
## 5. november — forseglet offentlig kilde og streng normalstandard, 4.0.597

En offentlig pakke fra 4.0.594 kan være den reelle aktive kilde, mens den lokale kode er 4.0.597. Serverens skrivefri kildeverifikation har allerede den gamle kildes præcise modelbinding, kontrakt, bundle og browserforsegling. Prognosedelingens fælles læsekontrol brugte alligevel den lokale modelbinding og afviste derfor en anden bundlehash, før en ny aktivering kunne begynde. Det er en fejl i valg af kontrolforventning; den gemte vejrpakke og dens beskyttede checkpoint skal bevares.

Kontrolrettelsen fører den eksternt forseglede forventning gennem delingsdescriptor, alle zonefiler, den samlede projektion og paritetskontrollen. Alle elleve modelbindingsfelter skal stemme præcist. Manifestets identitet, filstørrelser, SHA-256, generation, tidsakse og hele sammenligningen af 210 zoner, 118 timer og to tilstande bevares: 49.560 sammenligninger. Den fulde kontrol af kontrakt, bundle og browserkode skal stadig bestå, før verifieren må aflevere et godkendt resultat. En forventet binding er ikke i sig selv en forsegling eller skriveadgang.

Almindelig opstart og produktion bruger fortsat den strenge aktuelle modelbinding som standard. Den gamle binding må hverken omstemples til den lokale version, ignoreres eller udledes som en undtagelse fra det payload, der kontrolleres. Den samme rettelse skal dække kildeverifikationen før den sene backendlevering, deploy-jobbets gentagne kildeverifikation før beginCAS og den endelige kontrol af det nye target. Den gamle kilde bevarer sin gamle forsegling; det nye target skal passe til sin egen aktuelle binding og nye browserforsegling.

Rettelsen ændrer ingen C/I/T-input, udstedte SQL-funktioner, RavScore-formel, scorer, vejrdata, kildeprioritet, administratorpunkter eller geometri. En ændret offentlig helper skal indgå i den normale nye browserforsegling uden at blive en ny modelbinding. Installerens håndbogskopi synkroniseres kun som dokumentations-JSON; SQL- og DDL-rammen er uændret. Afgrænsede diagnostiske public-audit-fund følger fortsat de eksisterende beslutninger. Forkert modelbinding, forsegling eller paritet er fortsat et hårdt stop.

Den relevante normale regression skal bruge reelle historiske C-/I-kildefiler og kunstige vejrfixtures. Den kombination er syntetisk og er ikke bevis for den levende offentlige kilde, nye leverandørdata eller en leveret generation. Et nyt bestået prøveudfald må først registreres, når den faktiske normale prøve er afsluttet. Kildekontrol på den endelige kode, sikker genoptagelse med frisk autentificering af gemt B/S, de relevante artifact- og releasekontroller samt offentlig slutverifikation er fortsat åbne krav. SOURCE-revisionen forbliver adskilt og inaktiv, og de øvrige åbne mål erklæres ikke afsluttet.

Se håndbog 89.311. Aktuelle kørselsidentiteter, tekniske prøveudfald og genoptagelsespins føres i det private checkpoint; der er endnu ingen ny offentlig leveringsgodkendelse. Ældre daterede beviser bevares med deres oprindelige afgrænsning.

## 5. november — direkte normal workflowregression, 4.0.597

En eksisterende direkte workflowtest sammenlignede filen med en gammel helfilslængde, før den brugte den allerede gennemgåede inverse for publiceringsporten. Det stoppede kildekontrollen, selv om den præcise inverse var korrekt. Testen følger nu hele kæden: den fulde aktuelle workflowfil med publiceringsporten, den fulde gennemgåede forgænger uden denne port og den fulde tidligere timeforgænger. Hver helfil bindes til både størrelse og SHA-256; der gives ingen fri størrelsestolerance.

Alle eksisterende afslag på ukendte, delvise og dobbelte ændringer er bevaret. Testen afprøver også en ændret eller dobbelt publiceringsport, ukendte kontrolnavne og en blanding af gammel timekode med den nye port. Den historiske projektion må kun håndtere de nøjagtigt gennemgåede hele filer; den bliver ikke en generel mekanisme til at fjerne kontrolkode.

Når en workflowprojektion eller wrapper ændres, skal det eksisterende normale testmål, som faktisk bruger den, afprøves samlet før levering. En ny afgrænset prøve af helperen alene er ikke tilstrækkelig, hvis den gamle normale kalder stadig kan være forkert. Hele det berørte normale mål er kørt lokalt: 54 beståede, ingen fejl og én uændret Linux-prøve, der ikke kan udføres på Windows. Den nødvendige Linux- og kildekontrol skal stadig bestå på den endelige GitHub-kode.

Denne følgekorrektion ændrer kun en eksisterende testfil og normal projektdokumentation. Workflow, runtime, modelversion 4.0.597, udstedte migrationer, scoreformel, data, punkter og geometri er uændrede. Den særskilte videre forkortelse af kildekontrollen er ikke med i leverancen og er ikke erklæret færdig. Genoptagelse skal fortsat bruge det eksisterende completed_private_runtime-forløb med frisk autentificering af de gemte B/S-data, beståede artifact- og releasekontroller og faktisk offentlig kontrol. Ingen ny leverandørhentning eller genberegning er nødvendig i denne første genlevering.

Se håndbog 89.310. Kildekontrol, sikker levering og faktisk offentlig genlevering er fortsat påkrævet. De øvrige åbne mål og den isolerede revision erklæres ikke færdige.

## 4. november — kontrolrettelse før genlevering af gemt vejr, 4.0.597

Den almindelige vejrhentning den 4. november gemte nye originaler og checkpoint, men stoppede før Pages. Den sene current-grid-port afviste et fejlet udfald fra artifactkontrollen. Den lille autentificerede rapport viser seks fejl blandt 55 kontroller; releasekontrollen bestod tre af tre. Morgens tidligere offentligt leverede kørsel havde præcis de samme seks fejl. Den gamle almindelige vej havde behandlet denne samling diagnostisk, mens den nye modelovergang krævede et bestået udfald. En grøn tidligere kørsel beviste derfor ikke, at disse kontroller var bestået.

De seks fejl lå i kontrolkode, som forventede tidligere inline-funktioner, en tidligere adressestruktur eller en ufuldstændig VM-kontekst. Den nuværende forside vælger et gyldigt kompakt landing-view og ellers normale prognosedata; zonevalg og pile bruger deres aktuelle fælles funktioner. Testene følger nu disse reelle forbindelser. De afprøver også forkert eller forældet landing-binding og manglende data uden at opfinde et fallback. Piltesten får den variabel, den virkelige app allerede deklarerer. Adminens faktiske HTML-, import- og service-worker-adresser sammenlignes direkte i stedet for at kræve en forældet UI-tag.

Almindelige og kandidatbaserede vejrbundter kræver nu et faktisk bestået full-validation- og release-gate-udfald, før Pages-pakken bygges. Fejl, manglende, ukendt, annulleret eller sprunget udfald stopper før byggegrænsen. Kun den særskilte eksisterende integrated-cutover-rute beholder sine egne allerede gældende kontroller. B/S gemmes fortsat før den sene publiceringsport, så en visnings- eller kontrolfejl ikke kasserer beregningen. DEC-0193, DEC-0208 og DEC-0209 gælder fortsat for afgrænsede datamangler i den offentlige runtimeaudit med calibration=false; de bruges ikke til at springe de krævede artifact- og releaseudfald over.

De seks eksisterende normale UI- og adminkontroller bestod alle i første samlede lokale kørsel. De eksisterende numeriske, geometriske, proveniens-, performance- og sikkerhedskrav er bevaret. Den faktiske Pages-build-kalders shellkode er afprøvet med 16 udfald, og regressionen indgår i et eksisterende normalt testmål. En præcis helinvers over den gennemgåede workflowændring bevarer de historiske orakler; ukendte eller blandede ændringer får ingen generel stripning eller scannerfallback. Lokal bestået prøve er ikke en grøn GitHub-kontrol eller offentlig levering.

Se håndbog 89.309. Seks UI-/admintestfiler og en fælles almindelig publiceringsport rettes uden at ændre brugerfunktion, numerik eller gemte data. Model-/lagerbindinger og udstedte migrationer bevares. Normal sourcekontrol, sikker levering, frisk autentificeret completed-private-runtime-genoptagelse og faktisk offentlig effekt er endnu påkrævet. Den isolerede SOURCE-revision og øvrige mål erklæres ikke færdige.

## 4. november — diskoprydning efter målt behov, 4.0.597

Den nye samlede kildekontrol stoppede den 4. november i sin indledende oprydning af runnerens forudinstallerede Android SDK. Før sletningen målte den 91.089.567.744 ledige byte og 18.422.396 ledige inoder. Den unødvendige sletning nåede sin faste grænse på 120 sekunder; proceslukningen blev derefter bevist. Det er en konstateret fejl i kontrollens diskoprydning, ikke bevis for fejl i databasegendannelse eller i den aktive vejrhentning.

Den faste helper bevarer nu SDK-mappen, når der allerede er mindst 64 GiB ledigt og mindst 1.000.000 kendte ledige inoder. Den rapporterer ærligt RETAINED_SUFFICIENT_CAPACITY og en målt ændring på nul; den påstår ikke, at noget er slettet. Vært, arbejdsmappe, kanonisk SDK-sti, filsystem og mappeidentitet kontrolleres fortsat, også i denne gren. Den faste tærskel er kun et valg om diskoprydning; den er hverken en reservation af plads eller bevis for hele vejrhentningens kapacitet.

Ved mindre plads, for få inoder eller ukendte inodetal bruges den hidtidige, præcist afgrænsede sletning. Den uændrede grænse er 120 sekunder plus højst fire sekunder til fysisk proceslukning. En fejlet eller ubevist sletning stopper stadig forløbet. Manglende SDK rapporteres fortsat som ABSENT. Den skrivefri måling før RAW-genlæsning besøger eller sletter fortsat ikke SDK-mappen. Ingen caller-valgte stier, nye indstillinger, udvidede tidsgrænser eller svækkede lukningskrav tilføjes.

Den målrettede normale helperprøve består lokalt med 22 af 22 prøver. De nye tilfælde omfatter den faktisk observerede ledige kapacitet, de præcise tærskler, ukendte tal og afvisning af ændret sti, link, filsystem eller mappeidentitet. De eksisterende normale workflowkald kræver kun en vellykket afslutning, så den nye ærlige status kræver ingen workflowændring. De to produktfiler og dokumentationen er forberedt til ny præcis kildekontrol; lokal prøve og denne dokumentation er ikke bevis for bestået Linux-kontrol, installeret kode eller ny offentlig prognose.

Se håndbog 89.308. Kun den faste SDK-helper, dens normale målprøve og dokumentation/statisk håndbogsseed ændres. Alle øvrige kandidatbytes bevares. Ingen ny version, modelbinding, migration, vejrhentning eller produktionsaktivering. Rigtig backup og Free-klargøring er fortsat åbne; Pro beholdes.

## 4. november — faktisk hosted syntetisk standardrestore, 4.0.597

Den normale syntetiske Supabase-standardprøve er faktisk bestået på Linux gennem det eksisterende workflow og CLI 2.117.0. Fem normale dumps er gendannet i et nyt eget projekt; UTF-8, store tal/decimaler, metadata, roller, migrationshistorik og nyt passwordlogin med samme testpassword er verificeret. De syv Auth-forløb har fem forventede HTTP 200 og to forventede HTTP 400-afslag. Alle 81 processer afsluttede med exit 0 og lukket procesgruppe; egne Dockerressourcer er genlæst som lukkede.

Første forsøg stoppede, fordi --local valgte værtens loopbackport, mens --network-id placerede dumpet i sin egen bridgecontainer. Kun dumpets argumenter er rettet til den allerede verificerede egne DB-container/5432 gennem --db-url. Den strenge loopback-statuskontrol, navn/id/label/projekt/netværk/health, samme credentials, ingen caller-/linked-/prodadresse, netværksisolering, alle fem filvalg, lukning og grænser bevares. Den rå første stderrtekst er ikke bevaret; den understøttede kodeårsag må ikke præsenteres som en citeret rå logadresse.

Dette lukker hosted syntetisk standardrestore, ikke rigtig RavRadar-backup eller Authgendannelse. productionBackupVerified, cryptoR2Verified og productionAuthRestoreVerified er fortsat false. Rigtigt arkiv/capture, krypteret R2-genlæsning og isoleret gendannelse, komplet kompatibilitet, Storage-bytes, slettebarrierer, uafhængig nøglerecovery, målt Free-forbrug og varig frekvens/retention er åbne. Pro beholdes; ingen automatisk backup, beskæring, sletning eller FreeReady aktiveres. Se håndbog 89.307 og de uændrede krav i 89.300/DEC-0272.

Kun dokumentation og normal statisk installationsseed ændres. Helper/workflow og alle produktbytes bevares på den præcist hosted afprøvede kilde. Version 4.0.597, model-/lagerbindinger, migrations-SQL, geometri, score og vejrhentning er uændrede. Ingen restoretest er gentaget i dokumentporten.

## 4. november — præcis597-profil med bevaret fuld inputlukning

Den separate lokale kontrolkandidat bevarer alle 634 ressourcer og følger hver faktisk import-/læsekant. Kun den nye faste597-profil undlader uudnyttet kilde-preload og har en målt 56 MiB batch-/residentramme;594/48 MiB,8 MiB pr. blob og64 MiB Git-output bevares. Overskridelse, ukendte grænser eller ændrede beskyttede input kræver fortsat FULL. Ingen caller-knob, åben allowlist, producer-/consumer-/workflowændring eller skipautoritet.

Den historiske Open-Meteo-fixture bruger kun sine tre genuine historiske ownerbytes med bevaret bankrettelse. Aktuel597-lukning afprøves særskilt. Normal planner består12/12 på254475,1405ms=254,4751405s, og historisk integration består23scenarier. Samlet597-integration er IKKE PASS: Windowschild nåede180000ms=180s og ETIMEDOUT/statusnull/SIGTERM; hele kaldet sluttedeexit1 efter564868ms=564,868s. Ingen højere timeout eller gentagelse. Komplet privat output og sidste nåede syntetiske mål bevares.

Denne dokumentationsport bygger på201-kandidatens kommende kildebase og bevarer dens15stier samt89.305; den hævder ikke merge eller drift. Den normale Linux-kilde-PR og ægte normal FULL-kvalifikation af det endelige head mangler. Ingen aktiv kort kontrolvej, baselinegenbrug, nativepåstand eller dokumenteret tidsgevinst. Modelbindinger,73migrationer,version,geometri og alle tidligere afgrænsninger bevares; INSTALL ændrer kun håndbogsseed. Se89.306 og privat checkpoint.

## 4. november — præcis Management-201-kontrakt og adskilt privatlivsstatus

Supabases officielle POST /database/query returnerer 201 ved succes. Kun de to nye historik-/backuphjælpere havde en forkert 200-only-forventning; eksisterende typede Management-kaldere håndterer allerede 201. Den afgrænsede rettelse accepterer kun 200/201 sammen med de uændrede fulde metadata-, ACL-, RLS-, funktions- og policykrav. Ingen generel 2xx-regel eller mutation på ukendt svar. Den fejlede vedligeholdelses faktiske HTTP-status er stadig ukendt; 201 er reproduceret kontraktfejl, ikke målt liveårsag.

privacyHttpStatus/privacyStage følger kun katalog-/privatlivskontrollen; det eksisterende generiske httpStatus og bucket-403 bevares. Ukendt status er null. En senere arkivfejl må ikke arve den vellykkede katalogkontrols 201 som sin egen fejlstatus. Kun faste status-/trinoplysninger må rapporteres, ingen rå svar, SQL-data, private payloads eller nøgler.

Begge gamle fejl er reproduceret. Den første lokale pakke kvalificerer 12 forskellige målrettede cases og fem faktiske syntetiske CLI-forløb. Diagnoseopfølgningen genkørte kun to berørte normale mål, begge bestået, med seks syntetiske CLI-forløb inklusive senere fejl efter VERIFIED. Ingen liveforespørgsel, virkelig SQL eller faktisk oprydning er udført. De eksisterende historik-/backupkaldere vælger allerede regressionerne i normal kilde-CI; der tilføjes ingen ny kontrolkanal.

Kandidaten er separat fra vejrleveringen og mangler sin præcise normale kildekontrol, sikker levering og faktiske effekt. Automatisk oprydning er fortsat OFF, Pro beholdes, og ingen Free-parathed eller automatisk gentagelse erklæres. Version, model-/kilde-/lagerbindinger, 73 SQL-migrationer, geometri og originaler bevares. INSTALL ændrer kun kanonisk håndbogsseed. Hele den foregående dokumentation, inklusive 89.303–304 og deres historiske kvalifikationsudsagn, bevares. Se 89.305.

## 4. november — samme H0-format i den normale vejrproces

Vejrhentning 255 stoppede efter leverandørarbejdet, fordi workflowet gav npm-vejrprocessen H0 med Z, mens den uændrede oprindelseskontrol kræver samme hele UTC-time med .000Z. Den præcise kalder normaliserer nu kun den indre proces gennem den eksisterende resolver og beviser både samme tekstlige time og tidsstempel. Globalt H0, låse, originalbindinger og admissions ændres ikke.

Den lokale time-lock-prøve og helinverse består med deres dokumenterede platformsafgrænsning: 54 beståede og én Linux-skip blandt 55 inverseprøver; faktisk Bash/npm og den rene efterfølgende beskedencoding skal kvalificeres på præcis slut-CI. Ingen fuld suite eller ny SQL/modelversion er kørt/udstedt lokalt. SDK-, backup- og alle tidligere håndbogsafsnit bevares; se 89.304.

Time-lock-prøven var ikke automatisk valgt af sourcepakkens kommandooversigt. Derfor kalder det eksisterende CI-trin 6 nu den præcise scripts/test-production-hour-lock-4.0.236.mjs først, før den normale SDK-kalder og den øvrige korte matrix. Trinnets navn, tre minutter og de 21 deklarerede trin bevares. En ny præcis helinverse fører kun denne kaldertilføjelse tilbage til det allerede gennemgåede SDK-workflow; de direkte SDK-testkaldere bruger samme normale inverse før deres gamle forventninger og kontrollerer fortsat den rå aktuelle rækkefølge. De 37 normale source-impact-assertioner og de to berørte statiske SDK-workflowcases er bestået lokalt uden SDK-kørsel. Faktisk Bash/npm og de endelige bytes kræver fortsat denne valgte Linux-CI.

255 udførte normal RAW-save, men den senere komponent-save gav CACHE_MISS / WEATHER_PACK_SIZE_LIMIT og saved=false. Ingen ny holdbar 597-B/S eller Pages-generation blev skabt; CP/OM-genbrug fra denne kørsel og providerfri checkpointgenoptagelse må ikke påstås. Dette særskilte bevarelsesled er ikke rettet ved tidsformatændringen. Normal præcis kildekontrol, sikker levering og faktisk offentlig effekt mangler fortsat. Version, C/I/T/F/P, 73 migrationer, package, kilder og geometri bevares.

## 4. november — privat backupport over den aktuelle SDK- og workflowkandidat

Den separate backup- og målerpakke er nu lokalt sammensat med præcis PR810-kilde 45594e185f087ff02c8e72649d02cb45cf79cf16. Alle 21 gennemgåede produkt- og testejere bevarer deres tidligere efterbytes. PR810s SDK-, statfs-, én-pass- og direkte workflowkalderrettelser bevares; gamle dokumentbaser må ikke overskrive dem.

Diskrettelsen fra PR808 er kilde- og nativekvalificeret og merget til main. PR810 og denne backupport har hver deres faktiske leveringsstatus. Denne private komposition ændrer ingen drift og ommærker hverken den tidligere SDK-Linux-prøve, historisk584-nationalprøve eller 597-databasebevis som et nyt resultat.

Backuphjælperens 12 allerede beståede formatmål genbruges kun med præcis samme helper, test, transportafhængighed og Node-version. Samlet ny kildekvalifikation og levering, faktisk særskilt backupbucket- og arkivadgang, fuld database- og Authgendannelse, uafhængig nøglerecovery, varig frekvens/retention samt målt egnethed til Free er fortsat åbne. Pro beholdes; ingen automatisk backup, beskæring, sletning eller FreeReady aktiveres.

## 4. november — én normal SDK-gennemgang og den manglende direkte workflowkalder

Den faktiske SDK-kommando bestod i tidlig Linux-CI, men det forklarer ikke den tidligere60-sekundersfejl. Den efterfølgende korte kontrol stoppede i en overset selvstændig prøve af rå workflow-SHA. Netop den gamle grant-orakelkalder bruger nu den eksisterende præcise SDK-helinverse, mens rå workflowkontrol, ukendtafvisning og gamle fixturefingeraftryk bevares. Hele den faktiske korte syvkommanders kæde er gennemført; den lange matrix og PostgreSQL gentages ikke lokalt.

De allerede udførte statfs-resultater logger nu tilgængelige bytes og frie/samlede inoder før SDK og RAW; ukendt er null, uden nye kald, gates eller returændring. Normal reclaim springer unødvendig du over og bruger én fast rm med120 sekunder samt samme højst2+2 sekunders lukningsbevis:124 mod tidligere128 sekunders normal kommandogrænse, inden for uændret ydre tre minutter. Begge canonical/device/inodekontroller og faktisk SDK-fravær/stop bevares. allocatedBytes er null uden måling, mens ABSENT bevarer0. Den direkte measure-API beholder60 sekunder.

Et enkelt begrundet normalt genforsøg er startet på den allerede validerede main efter uafhængig SDK-Linux-succes, med standardvalg og normale låse. Det er hverken et permanent fejlbevis eller tilladelse til ukendt write/retry, force, reset eller overlappende produktionsændring. Den nye én-passvariant afventer egen faktisk Linux-kvalifikation; tidligere succes ommærkes ikke. Model-/kilde-/lagerbindinger, SQL, version, geometri og databevarelse er uændrede. INSTALL ændrer kun håndbogsseed. Alle tidligere frosne pakker bevares; ingen merge under aktiv writer. Se håndbog89.303.

## 4. november — backupkandidat efter diskrettelsen og klargjort arkivadgang

Den særskilte lokale backup-/metricskandidat er ført frem over den samlede 808-diskrettelse uden at ændre dens produktfiler, hele workflowinverse eller læren i håndbog 89.302. Den eksisterende generelle og administrative Cloudflare-adgang er klargjort; den normale dokumentarkivkontrol stoppede senere på R2_BUCKET_PROPERTIES, som 808-kandidaten retter. Det tidligere HTTP 403 er ikke det aktuelle stop.

Den separate backupbucket-hjælper får samme præcise korrektion for sparsomme liste-/oprettelsesmetadata. Fuld frisk EU/Standard-detailaflæsning, privat r2.dev/domæneafgrænsning og alle oprindelige afslag består. De øvrige 17 backup-produkt-/testejere og begge gennemgåede metricsfiler bevares byteidentisk. Den særskilte backupbucket, arkiv, Auth-restore og FreeReady er fortsat ubekræftede.

Denne kildeport aktiverer ingen backup, dokumentbeskæring, tidsplan, SOURCE, statistik eller sletning. Tre dokumentnøglers tabsfri vedligeholdelse har egne arkiv-/restore-/prunegates; fuld database-/Authbackup og gendannelse kræves før en senere Pro-opsigelse. Pro og den nuværende tilbagevej bevares. Version 4.0.597, C/I/T/F/P, de 73 migrationer, kilder og geometri er uændrede. Normal præcis kildekvalifikation og faktisk levering mangler; et 597-bevis ommærkes ikke som ny nativeeksekvering eller genbrug. Se håndbog 89.298, 89.300 og 89.302.

## 4. november — præcis historisk workflowinverse før ny kildekontrol

Den tidlige normale kildeindgang krævede den oprindelige workflowfil efter SDK-ændringen. Den fælles historiske adapter genkender nu alene det nye, præcise hele før-/efterdelta og fører det tilbage til de autentiske forgængerbytes før den uændrede gamle kæde. Ukendte ændringer afvises fortsat. De aktuelle RAW-/CURRENT-grænser, SDK-adfærd og hele de allerede gennemgåede produktrettelser bevares.

Den faktiske tidlige import- og adgangsindgang prøves målrettet før næste lange kildekontrol. Windows-kalderprøver erstatter ikke den rigtige Linux-CI for filbeskrivelser eller andre platformskrav. Ingen falsk native-/genbrugsstatus, bredere allowlist, nye godkendelsesflag, model-, SQL-, lagerbindings- eller versionsændring indføres. Samlet præcis kildekvalifikation og normal produktionsvirkning er fortsat åbne. Se håndbog 89.302.

## 4. november — diskplads før RAW-genlæsning og præcis privat arkivkontrol

Den almindelige vejrhentning stoppede på en fuld runnerdisk under RAW-cachegenlæsning, før nye leverandørkald. Den originalbevarende overgang holdt mindst fem fulde runtimekopier mod tre uden overgangen. Den lokale rettelse fjerner kun kaldets egen overflødige kontrolprojektion efter fuld normal verifikation; fejl bevarer scratch, og original B/S, source, working, installerede filer og cache bevares.

En fast hjælper må kun frigøre det ubrugte Android-SDK på faktisk GitHub-hostet Ubuntu 24.04 efter kontrol af kanonisk sti, mappeidentitet og samme filsystem. Den måler virkelig ledig plads før/efter og lige før RAW. Stop- og tidsgrænser består; ingen fast GB-gevinst eller fuld kapacitet erklæres.

Bucketlisten og oprettelsessvaret må udelade jurisdiction/lagerklasse, men fuld frisk EU/Standard-detailkontrol samt privat r2.dev/domæneafgrænsning er fortsat nødvendig. Den private EU-arkivbucket og eksisterende adgang er klargjort uden at fjerne vejradgangen; normalt arkiv/restore/prune er endnu ikke verificeret, automatisk oprydning er OFF, og Pro beholdes.

Præcis kildekvalifikation og faktisk vejr-/arkivvirkning mangler. Version 4.0.597, model- og lagerbindinger, 73 udstedte migrationer, kilder, administratoropsætning og geometri bevares. INSTALL ændrer kun håndbogens statiske seed. Se håndbog 89.302 og de uændrede krav i 89.298.

## 4. november — afgrænset målerapport for dokumentoprydning

Den lokale backup-/driftskandidat udvider kun den eksisterende DOCUMENT_HISTORY_COMPLETE-rapport med én fast measurements-liste. Operationstypen er fast afgrænset, tællere skal være ikke-negative sikre heltal, og arkivindikatoren skal være boolesk. Manglende felter fra ældre operationer rapporteres som null, aldrig som et målt nul. Dokumentindhold, rækkeidentiteter, filstier, fingeraftryk og brugeroplysninger er udelukket.

Bytefelterne er controllerens læste administrations- og R2-svar samt deklarerede svarlængder, ikke præcist faktureret egress. Tilsætningen ændrer hverken arkivcontroller, mutationer, ukendte udfald, låse eller aktiveringskrav. Lokal måltest genbruges; samlet kildekvalifikation, faktisk arkiv/oprydning og Free-vurdering er fortsat særskilte åbne beviser. Ingen ny modelversion eller påstand om genbrug af 597-databasebevis. Se håndbog 89.298.

## 4. november — lokal arkivgren til isoleret databasegendannelse

Den lokale backupkandidat forbinder den eksisterende autentificerede arkivmaterialisering med den eksisterende standardrestore. Syntetisk prøve er fortsat default. Kun den udtrykkelige arkivgren vælger eksakt indeks-SHA og gendanner de fem oprindelige SQL-filer i et nyt, ejet lokalt B-projekt.

Den nye gren kræver intern Dockerbridge, adskiller arkivnøgler fra Docker/psql og strømmer filerne i højst 64 KiB med normal hash-/filkontrol, backpressure og transaktionsafslag. Eksisterende processtop, egen Dockerlukning og tidsgrænser bevares. Ingen score-, kilde-, model- eller produktions-DB-ændring.

Målrettede lokale prøver er gennemført; faktisk hosted arkivrestore, bevaret Auth-login, fuld dataparitet, Storage-/slettebevaring og FreeReady er fortsat åbne. Denne dokumentation er del af den lokale kildeforberedelse, ikke offentlig levering eller nye testkørsler.

## 4. november — native-prøvens egne dokumenter hører til før baselinen

Den faktiske 597-kildekontrol stoppede i databaseprøvens bevaringssammenligning, efter at prøven selv havde oprettet sine to faste drifts- og profildokumenter efter baseline. Den normale testadapter klargør nu disse fixtures før det samme ufiltrerede bevaringsinventar. Midlertidige aktiveringskontroller udføres i rollback-transaktioner, og hele dokumenter og triggerhistorik genkontrolleres bagefter. Historikkrav, gamle SQL-fingeraftryk, CAS-, original- og adgangskontroller bevares. En lille prøve af den faktiske adapter fanger disse fixturefejl før de store tilstandspakker; den er ikke en rigtig PostgreSQL-prøve. Produktets modelbindinger, migrations-SQL og beregninger ændres ikke af denne kontrolrettelse. Den samlede nøjagtige GitHub- og PostgreSQL-kvalifikation mangler stadig.

## 4. november — afgrænset automatisk vedligeholdelse af dokumenthistorik

Ejerens nye ordre er at gøre oprydningen løbende. Den lokale kandidat genbruger det eksisterende V2-arkiv og genlæsningsforløb: kun gamle versioner af rdks-documentation-center, handbook og handbook-source-baseline kan beskæres. Aktuelle dokumenter og de fem nyeste historikversioner pr. nøgle bevares. En passage vælger internt højst 25 af de ældste berettigede rækker, arkiverer deres præcise originale REST-bytes og verificerer dem gennem den varige private arkivhenvisning før nogen DELETE. Resten genarkiveres ikke ved hver passage.

Automatisk vedligeholdelse er lukket som standard. Først efter faktisk privat bucket/adgang, tabsfrit arkiv, genlæsning og den første afgrænsede passage kan den eksisterende repositories ikke-hemmelige indstilling RAVRADAR_ADMIN_HISTORY_MAINTENANCE sættes til enabled. Derefter følger den en vellykket afslutning af det eksisterende vejrforløb på den præcist kvalificerede aktuelle main. Hændelsen er ikke i sig selv bevis for nye vejrdata: også en vellykket genoptagelse eller et korrekt preflight-skip kan udløse den særskilte oprydning. Den kræver et sikkert vindue før næste uændrede firetimersslot, tager de eksisterende vejr- og turlagerlåse og afviser fremmed kilde, ændret main eller ukendt udfald. Ingen separat GitHub-tidsplan eller keepalive tilføjes. Ukendte writes må kun afklares ved læsning; passagen standser derefter uden blind gentagelse.

Dette er kildeforberedelse, ikke udført oprydning. Faktisk bucket/adgang, fuldt arkiv og genlæsning, friske current/top5/ACL/RLS-kontroller, præcis kildekvalifikation og den første kontrollerede livepassage mangler. Den eksisterende Pro-rollback bevares. En fuld database-/Authbackup er nødvendig før Pro-opsigelse, men er ikke en ekstra forudsætning for den særskilt afgrænsede dokumentoprydning med dens egne bevaringsbeviser. Arkivlofter og faktisk forbrug skal stadig måles; gratis drift erklæres ikke. Vejrdata, originaler, ture, konti, scoremodel, kilder, geometri og version ændres ikke. Se håndbog 89.298.

## 4. november — lokal 4.0.597-kandidat til hurtigere vejrplanlægning

4.0.597 er en lokal kandidat til hurtigere planlægning af, hvor prognosen mangler data. Den bruger de samme kontrollerede kildedata og giver det forventede planoutput byte for byte på den eksisterende syntetiske landsprøve for 210 zoner og 673 kystdele på cirka 81 sekunder. Den samlede frist er fortsat 120 sekunder. DMI er førstevalg, derefter Copernicus og Open-Meteo. RavScore-formlen, administratorpunkter og geometri bevares.

Overgangen bruger den senest gyldige, autentificerede 594-generation og kræver en nyere hel prognosetime. De gemte originale data og scorehistorikken bevares. En kontrolleret arbejdskopi fører de samme tal og den samme historik ind under nye modelbindinger. Den normale arbejdsgang bevarer originaldata før det tilhørende scorecheckpoint og gennemfører de beskyttede kontroller før Edge og Pages.

Den første almindelige kørsel bruger den eksisterende overgang for historisk vedligeholdelse og kører uden den nye scalarplan. Den efterfølgende almindelige integrerede vejrhentning skal vise, om planen holder tidsgrænsen og forbedrer dækningen. Sammenlign alle forventede timer og zoner for hver af de fem vejrfamilier, og opgør prognosehalen og bevarede fælles timer særskilt.

De 118 offentlige prognosetimer understøttes af 121 private timer. De sidste tre bruges til at vurdere vandstandsændringen tre timer frem fra den centralt valgte vandstandskilde. Manglende støtte giver fortsat en manglende værdi. De syv kystzoner kan fortsat bruge dkss_lf til vandstand alene. dkss_lf-strøm, tilhørende strømhukommelse og vandtemperatur er fortsat udelukket i de zoner.

Den offentlige PLAIN-læserbro fra PR #803 er leveret. Den kompakte Pages-kandidat i PR #804 afventer fortsat kontrolleret levering og måling af den faktisk uploadede pakke. De isolerede SOURCE-alternativer 595 og 596 skal tilpasses 597, før de kan vurderes til en senere levering. Ingen af dem installeres med denne kandidat. Alle fem hovedmål er fortsat åbne.

Den samlede kandidat kræver præcis kildekontrol, rigtig PostgreSQL-prøve og kontrol af originalbevarelse, aktiv binding og faktisk offentlig levering. Driftsbeviset skal følge de normale vejrhentninger.

## 4. november — lokal kandidat til kompakt kort og mindre Pages-pakke

4.0.594-kandidaten har 118 PLAIN V3-korttimer til kort, tidsskyder og Top20. De første 12 fulde timer og alle 210 zonefiler bruger almindelig JSON. De næste 106 fulde timer bruger streng gzip-base64. Startpakke, kyst- og zoneregister samt deling bruger fortsat almindelig JSON. Assistentens konkrete vejrgrundlag og turstart kan indlæse den fulde verificerede time efter behov.

Et særskilt single-gzip-arkiv bærer de samlede offentlige detaljer til genopretning med samme logiske byteantal og SHA-256. Den rå runnerfil bevares, og Pages udelader den redundante rå kopi efter kontrol. Staging udelader kun den gamle Jordrav 0.1-pakke og beholder 0.2.

Denne kandidat er lokal. Den tidligere PLAIN-læserbro fra PR #803 er offentligt leveret. PR #804 afventer sin egen sikre levering, faktisk samlet Pages-størrelse samt offentlig og mobil accept. Versionsfelt og beregningsbindinger bevares, og SOURCE-revision, statistik og automatisk sletning har særskilte leveringsspor.

## 3. november — én sammenhængende runtimekontrol i databaseeksporten

Eksportøren bruger nu platform og Node-version fra samme allerede eksisterende processensor. Standardkaldet bruger fortsat den faktiske process og kræver Linux samt Node 24 eller nyere, før midlertidige filer eller CLI startes. Den manuelle backupkalder vælger fortsat den rigtige Node 24-vært; kravet lempes ikke.

Den første kildekontrol kørte de syntetiske transportprøver under Node 22, mens eksportøren blandede den simulerede Linux-proces med værtens Node-version. Det gav ét tidligt runtimeafslag med mange følgefejl. De tre transportfixtures angiver nu deres syntetiske Node 24-miljø eksplicit. Nye negative runtimeprøver og faktisk standardvalg består sammen med de gamle 109 cases, i alt 111. Det er lokal syntetisk evidens, ikke faktisk Linux/CLI-, database-, cloud- eller restoreeksekvering. Præcis ny GitHub-kvalifikation og alle live-, backup-, privatlivs- og Free-gates består som åbne krav.

## 2026-11-02 — lokal privat databasebackup og Pages-byteoptælling

- Saml manuel femfilseksport med GCM/eksakt SHA, central og DB-uafhængig R2-genfinding samt eksplicit privat SQL-materialisering uden restore.
- Bevar skrivefri standard, eksisterende vejr→turlager-køer, Linux/Node 24/CLI 2.117.0 og 20/30-minuttersgrænser. Ingen nye nøgler, tjenester eller planer.
- 109 backupcases, kildeplan, gammel DMI75-map-case og privacy består lokalt. Walkerens byteoptælling er tilføjet uden ekstra gennemgang; faktisk _site er ikke målt.
- Præcis kildekvalifikation, faktisk lageradgang og isoleret Auth/schema/datarestore samt øvrige Free/Pro-gates er åbne. Separate dumps er ikke ét atomisk snapshot.

- Tilføjelse 3. november: forbered særskilt manuel syntetisk standard-CLI-/Auth-restoreprøve uden produktionsadgange; faktisk hosted udførelse er åben.

Ingen model-, SQL-, versions-, geometri-, scheduler- eller SOURCE-aktivering. Se håndbog 89.300 og DEC-0272.

## 3. november — ens filkontrol på tværs af runtimeversioner

Den faktiske Node 22-kontrol påviste, at indbygget gzip-udpakning kan acceptere flere sammenkædede medlemmer, selv om Node 24 afviser dem. Den lokale rettelse kontrollerer derfor med den samme medfølgende kode, at filen rummer præcis ét medlem, også efter vellykket indbygget udpakning. De indbyggede outputbytes bevares; valideringschunks kasseres uden endnu en stor outputallokering. Et indbygget fejlforløb gentages stadig aldrig i fallback. Normalparenten består nu med 37 codec-prøver, 19 brocases, de 9 gamle kortcases og den eksisterende særskilte coldstart-prøve på Node 24. Ny præcis Node 22-kvalifikation og offentlig accept er åbne.

To ældre Open-Meteo-bankprøver antog inputarrayets rækkefølge, selv om den leverede producent bruger den krævede faste strengorden. Fixtures er rettet, så drænprøven faktisk starter den langsomme søskende, og rotationsprøven forventer SECOND før TEST. Alle oprindelige stop-, ingen-ny-start-, ingen-ekstra-skrivning- og databevarelseskrav består. Produktkode og budgetter ændres ikke. Den korte kontrolprofil er nu også lokalt udvidet til at vælge den eksisterende bankprøve sammen med runtimeprøven. Ukendte ændringer kræver fortsat fuld kontrol; den samlede kandidats normale GitHub-kontrol er stadig nødvendig.

## 3. november — afgrænset genlæsning ved GitHub-serverfejl

Den eksterne firetimerskontrol stoppede ved en faktisk HTTP 502 fra GitHub, før nogen vejrhentning blev bestilt. Den lokale rettelse gentager kun kendte, skrivefri GitHub-læsninger ved HTTP 502, 503, 504 eller læserens egen tidsgrænse. Højst tre forsøg pr. læsning, ti sekunder pr. forsøg og pauser på ét og to sekunder holder de fem nødvendige læsninger inden for jobbets eksisterende fem minutter. Forkert adgang, ukendt svar eller modstridende metadata stopper fortsat.

Begge friske kontroller, det samme firetimersslot, overlapværn, standardvalg og tidsplan bevares. En bestilling af vejrhentning forsøges kun én gang og afbrydes efter tyve sekunder; ukendt skriveudfald må aldrig gentages automatisk. Det er lokal kildeforberedelse, ikke leveret selvstændig genopretning. Den rigtige Linux-kalderprøve og præcis GitHub-kvalifikation mangler endnu; Windowsprøver er ikke Linux-bevis. Ingen model-, score-, kilde-, SQL-, administrator- eller geometriændring. Se DEC-0277 og håndbog 89.127. Alle fem mål består.

Den eksisterende prøve af en helt ny åbning bruger nu også de faktisk allerede leverede adresser til zonepanel, assistent og kort delingsdomæne. Den normale kortprøve kører denne oprindelige prøve i en særskilt, kort underproces. Gamle cacheposter og alle oprindelige assertions bevares; en gammel adresse må hverken skjule den nye kode eller udløse sletning af brugerdata. Dette er rettelse og tilkobling af en forældet prøve, ikke en ny score- eller modelregel.

## 3. november — PLAIN-klientbro før senere komprimering

Lokal 4.0.594 UI-build, endnu ikke offentlig levering. Almindelig JSON/PLAIN bevares. Klienten forberedes til strengt kontrolleret udpakket transport efter ydre manifestintegritet og før de eksisterende semantik-/modelkontroller. Cachebudgettet bruger udpakkede bytes og bevarer separat ydre byteintegritet samt gamle raw-poster.

Updateren starter efter storage-safety og før ventende app-import, straks ved interactive/complete og via DOMContentLoaded ved loading. Eksisterende UI-argumenter og turens currentAppVersion bevares; nye transportadresser og en frisk SW-assetcache adskiller klientkoden. Ingen version:set, C/I/T-udstedelse eller SQL-migration.

Den normale parent er lokalt prøvet med 9 gamle, 19 nye bro- og 36 codec-cases i en isoleret sameNode-underproces. Faktisk Node 22-CI og offentlig accept afventer. Mere komprimering, samlet 1 GB-bevis og opgradering af gamle åbne ukontrollerede klienter er særskilt åbne. Håndbog 89.301 tilføjes; Sourcebackup 89.300 forbliver reserveret. Ingen SOURCE, statistik eller automatisk sletning aktiveres.

Transporttilladelsen gælder kun manifestvaliderede time-/zonefiler. Startpakke, samlede detaljer, kystdata, zoneregister og kompakt deling forbliver PLAIN, også ved gyldig ydre integritet. Cache og in-flight må ikke føre et udpakket entrysvar over i en plain-only-læsning.

## 3. november — zonebredde i den afgrænsede komponentreserve

Den lokale kørettelse roterer mellem zoner og nødvendige kystdele særskilt for vind/bølge og temperatur. Hver gruppe tager én nødvendig kystdel pr. zone pr. omgang i fast strengorden. Den eksisterende fletning med to vind-/bølgeopgaver til én temperaturopgave, to transportslots og alle start-, forsøgs- og tidslofter bevares. Zonebredde loves kun inden for hver behovsgruppe og den kapacitet, der faktisk når at starte; ikke på tværs af grupper eller som fuld landedækning i én kørsel.

Fremdrift er alene et privat rækkefølgehint kvitteret ved første HTTP-start. Bankens originale svar, parser, fulde målidentitet, kildeprioritet, score og administratorpunkter ændres ikke. Se DEC-0295s tillæg og håndbog 89.281. Syntetisk køfremdrift er ikke målt offentlig dækning, et fuldt halefix eller aktivering af SOURCE596.

## 3. november — aktuelle jobvalg prøves samlet

Den nye faste metadataoperation ændrer den fælles jobvælger i det eksisterende auditworkflow. Den aktuelle Voersaa-prøve skal derfor kontrollere hele den nye OR-betingelse og begge søskendejobbers negative metadataafgrænsning. Dens øvrige kilde-, original-, arkiv-, credential- og privacykrav samt alle historiske helfilinverser bevares. Produktkode og workflow er uændrede af denne testrettelse.

Når en ændring berører fælles jobvalg eller modeadskillelse, køres hele den eksisterende hurtige workflowmålfil tidligt. Et navnemønster for kun den nye mode dækker ikke de berørte søskendetilstande. Langsomme, uvedkommende datalæserprøver gentages fortsat ikke uden konkret grund. Den normale workflowfil reproducerer det gamle afslag og består med den aktuelle kontrakt; præcis ny kildekvalifikation og faktisk metadataaflæsning er fortsat åbne.

## 3. november — fast 245 RAW-manifestdiagnose, kun lokal metadataforberedelse

Den særskilte manuelle kandidat læser kun asset-manifest.json fra én eksakt gemt 245-RAW-cache og undersøger 14 faste WAM-identiteter fra de allerede afsluttede 244/245-kørsler. Den genbruger det eksisterende auditjob og dets main-, kilde-, eksklusive vejrkanal- og eksakte cachekontroller. Progress-cache og beskyttet B indgår ikke. Den fælles DKSS-only-capturevalidator, udstedt C/I/T og alle migrations-SQL bevares; kun håndbogens statiske installationskopi følger den opdaterede webhåndbog.

Resultatet er deklarerede metadata: manifestets hele SHA/størrelse, fast identitet og erklæret content-SHA/filstørrelse. Manglende, tvetydig, ugyldig eller ændret metadata giver fast afslag. rawBytesVerified=false, decoderExecuted=false og partRegistryAuthenticated=false bevares. Ingen RAW-fil åbnes, hashes eller afkodes; der beregnes ingen score eller tilstand. Ingen provider, bankskrivning, pruning eller produktionshandling følger med.

Dette er ikke bevis for, at alle 14 originaler stadig findes i 245-cachen, eller for bølgehullernes decodedårsag. Metadataresultatet skal først aflæses og reviewes efter normal kvalifikation. En senere offline-decode kræver faktisk verificerede originalbytes og det autentiske 245-bundne PART-grundlag; den implementeres ikke her. Alle fem mål og endelig Source-/driftskvalifikation er fortsat åbne.

## 4. november — scalarplanens tidsforbrug før DMI

På samme syntetiske landsprøve nåede den stærkere DMI-fil alene alle 673 kystdele, men den samlede plan stoppede efter cirka 195 sekunder da den fælles frist blev kontrolleret ved indgangen til den offline Copernicus-verifikation. De 195 sekunder er hele kalderens tid. Der blev ikke skrevet en plan. Den samlede kandidat med ni produktfiler genbruger de samme kontrollerede tidsakser, undgår overflødigt arbejde og samler behovene efter den normale offline kontrol af reserverne.

Den samlede kandidat gav det forventede planoutput byte for byte på den eksisterende 210/673-prøve på cirka 81 sekunder. De gamle forløb nåede ikke at skrive en plan. Ligheden gælder den gemte forventning for prøvepakken, og faktisk drift skal måles i en almindelig vejrhentning.

Rækkefølgen DMI → Copernicus → Open-Meteo, kildevalg, originalkontrol, scoreformel og de 120 sekunder bevares. Det normale krav om nye sammenhængende kilde- og modelbindinger, autentificeret førskrivning og efterfølgende offentlig kontrol gælder fortsat. Levering og faktisk dækning er åbne.

## 3. november — faste fejlfaser for den normale scalarplan

Når den normale plan for reelle vejrhul afvises, viser den nu en fast fase, fejlkategori og elapsedMillis sammen med den eksisterende markør. Rå fejltekst, filstier, vejrværdier og underprocessens fejludskrift udleveres ikke. Ukendte fejl forbliver UNKNOWN_FAILURE; et ukendt transportstop bevarer STOP_UNPROVED og exit 2.

Den eksisterende normale testcase dækker deadline, mislykket offline bytekontrol, ukendt fejl og ukendt stop samt den hidtidige CP → Python → DMI-kæde. Budgetter, adgang, originaler, model, kildeprioritet og konservativ fallback bevares. Dette er lokal kildeforberedelse. Præcis GitHub-kvalifikation, levering og faktisk årsagsafklaring i en almindelig vejrhentning er åbne; bedre diagnostik er ikke bevis for løste vejrhul. Se håndbog 89.299.

## 3. november — delingens cacheadresse gennem hele datalæseren

Den fulde klientkontrol påviste, at app og delingsknap brugte den nye kontraktadresse, mens datalæseren stadig importerede den gamle. Den afgrænsede rettelse fører den samme adresse gennem datalæseren og giver appens datalæserimport en frisk cacheadresse. Zone, tidspunkt, søgemåde, sprog, vejrdata, model og scoreformel bevares.

Den eksisterende browsercacheprøve skal indeholde de faktisk allerede leverede adresser. Den samme prøve har afvist både den oprindelige kontraktforskel og genbrug af den gamle datalæser efter kun den første rettelse. Begge nødvendige produktændringer består nu gennem den normale test:map-timeline-indgang. Alle gamle assertions bevares; der tilføjes ingen testgruppe, version, binding, SQL eller produktionsændring. Præcis ny GitHub-kvalifikation og faktisk domæne-/klientlevering er fortsat åbne.

Ved ændringer af appens, bootstrapens eller delingens indlæsnings-/cachekæde bruges den eksisterende normale test:map-timeline-forælder tidligt. Den omfatter delings-/tidsskyderprøven og panel-/generationsprøverne; en enkelt vellykket bladprøve dækker ikke alene modulidentitet og allerede installeret browsercache. Kør ikke samme blad endnu en gang gennem en anden lokal indgang. Dette ændrer ikke kontrolregistret eller kravene til frisk GitHub- og offentlig kvalifikation.

## 3. november — klienten til den korte delingsadresse er særskilt forberedt

Den afgrænsede klientkandidat vælger del.ravradar.dk som delingsadresse og giver index → bootstrap → app → delingsmoduler en ny, sammenhængende cacheadresse. Den oprindelige selection for zone, UTC-time, søgemåde og sprog bevares; ingen score eller data fastfryses. Den gamle Worker beholder sin særskilte, uændrede adresse og allerede delte links.

Den normale lokale delings-/tidsskyderprøve består med 171 cases. Præcis samlet kildekvalifikation er åben. Kandidaten må først merges og offentliggøres efter den leverede controller, faktisk Pagesdomæne, én Simply-CNAME, aktiv TLS og korrekt hosted visning. Formfelter eller en gennemført kildeprøve er ikke domæne-/Facebook-/Free-bevis. Ingen ændring af RavScore, vejrforløb, model, SQL, administratorpunkter eller geometri. Se DEC-0294 og håndbog 89.278; skiftende beviser føres privat.

## 3. november — delingsprojektet bevarer det præcise korte domæne

Prøveadressen ravradar-del.pages.dev er faktisk oprettet og har vist kontrollerede scorer fra den offentlige 594-prognose. Hjemmesidens delingsknap bruger fortsat den gamle adresse. del.ravradar.dk, DNS/TLS, klientovergang, Facebookaccept og målt CPU-kapacitet er fortsat åbne; en lokal prøve eller de observerede vellykkede svar lukker ikke disse krav.

Den afgrænsede controllerkandidat accepterer nu kun pages.dev alene eller sammen med præcis del.ravradar.dk. Projektidentitet, forgænger og den samlede domænemængde skal være uændrede gennem før-/efterkontrollerne. Fremmede værter, dubletter og domæneskift under opdatering afvises. Controlleren ændrer ikke DNS og opretter ikke et eksisterende projekt på ny.

Lever den kildekvalificerede controller før domænet tilknyttes. Derefter følger Pagesbinding, én Simply-CNAME, TLS/hostkontrol og særskilt frontend-/cacheovergang. Navneservere, hovedhjemmeside, mail, gammel Worker og allerede delte links bevares. Ingen ændring af model, version, SQL, vejr, score, administratorpunkter eller geometri. Se DEC-0294 og håndbog 89.278; aktuelle identiteter og detaljeret evidens står i det private checkpoint.

## 2. november — normal scalarplan med begge kendte kontinuitetsformater

Den normale producent gemmer native strømhistorik som schema2. Før-DMI-kalderen skal tillade både schema1 og schema2, før den normale læser vurderer de gemte komponenter og planlægger reelle vejrhul.

Den tidligere selector tillod kun schema1, selv om den normale producent allerede udstedte schema2 og den efterfølgende læser accepterede begge. Derfor kunne en almindelig gyldig genlæsning springe den nye plan over. Den afgrænsede rettelse udvider kun denne formatkontrol til de to kendte værdier. Alle øvrige almindelig-genlæsning-, model-, bindings- og særforløbsvagter bevares; ukendte formater giver fortsat ingen adgang.

Den samme normale testcase er rød før og grøn efter rettelsen: producentens faktiske schema2 går gennem workflowets selector, Node-planen, den offline reservekilde og Python-/DMI-læseren. Hele de gamle workfloworakler og afslag på ukendt format eller ændret helfil bevares. Et særskilt, eksakt helfiltrin fører schema1/2-ændringen tilbage til den ægte forgænger, før den gamle scalarprøve læser den. Den nye helfil og ændrede eller ukendte varianter prøves særskilt; gamle forventninger ændres ikke. Det er ikke bevis for, at alle øvrige vagter var opfyldt i en bestemt produktionskørsel, eller at leverandørerne har alle manglende timer.

DMI → Copernicus → Open-Meteo, hentebudgetter, originaler, cache, scoreformel, modelbindinger, administratorpunkter og geometri ændres ikke. Den konkrete ændring bruger den normale fulde kildevej; kontrolregistret udvides ikke for at gøre kandidaten målrettet. Native- og databasegenbrug afgøres fortsat af den normale læser på faktiske uændrede input og runtime. Præcis GitHub-kvalifikation, sikker levering efter writer og faktisk ny offentlig effekt er åbne.

## 2026-11-02 — lokal provisionskandidat til privat dokumentarkiv

- Tilføj særskilt bucket-readonly og eksplicit bekræftet bucket-create til den nye vedligeholdelseskalder.
- Brug kun eksisterende Cloudflare-adgang og den faste EU/Standard-bucket; genlæs private metadata før archive/publish/prune. Eksisterende buckets og offentlig adgang ændres ikke.
- Bevar numerisk HTTP-afslag og stop ved ukendt oprettelsesudfald uden automatisk genforsøg. Normale syntetiske mål består; faktisk adgang og levering er åbne.

Ingen vejr-, model-, version-, tupel-, SQL- eller betalingsændring. Se håndbog 89.298.

## 2026-11-02 — lokal kandidat til afgrænset dokumenthistorik

- Bevar aktuelle RDKS-/håndbogsdokumenter og de fem nyeste historikversioner pr. nøgle; ældre originaler arkiveres før eventuel beskæring.
- Bevar eksakte REST-bytes i særskilt privat R2-arkiv med central V2-henvisning og verificeret genlæsning.
- Tilføj en særskilt manuel vedligeholdelseskalder: skrivefri standardplan, bekræftet beskæring og uændret vejr→turlager-låserækkefølge.
- Giv jobklargøring en fem minutters buffer; operation/controller forbliver 20 minutter. Lukket prune-valg 25/100/600, standard 25, mindsker behovet for gentagne fulde forudkontroller.
- Normale lokale prøver består; selvstændig præcis main-baseret kildekvalifikation, privat lager-/backupkontrol og livevirkning er åbne. SOURCE 595 er ingen aktiveringsforudsætning; en senere sammenføring skal gennem normale endelige import-/bindings- og kildekontroller. Ingen automatisk oprydning, FreeReady eller Pro-opsigelse er leveret.

Ingen versions-, tupel-, RavScore-, vejrdata-, original- eller geometriændring. Se håndbog 89.298.

## 2. november — de historiske kildeprøver bevarer deres oprindelige input

Den første samlede kontrol af DMI-kandidaten stoppede i to gamle inputkontrakter: den udvidede kommandofortegnelse og den flyttede scalar-kalder i updateren. De 32 afslag er kortlagt til disse to fælles årsager; de er ikke i sig selv bevis for fejl i nye vejrdata.

Den afgrænsede efterfølger genskaber kun de præcist gennemgåede, hele forgængerinput ved de eksisterende testlæsegrænser. Gamle størrelser, hashes, assertions og funktionelle prøver bevares. Ukendte eller ændrede bytes afvises fortsat, mens de nye normale DMI-/loaderprøver læser den faktiske nye kode. Ingen produktionsværdi, scoreformel, kildeprioritet, administratoropsætning, geometri eller SQL ændres.

Den fælles package-helper er et beskyttet native-kontrolinput. Dens ændring kræver derfor korrekt ny samlet kvalifikation; tidligere native-bevis må ikke kaldes uændret eller stiltiende genbruges. Normale målprøver, præcis GitHub-kvalifikation og faktisk vejreffekt er fortsat særskilte krav. Aktuelle kørsler og fejlevidens står i det private checkpoint.

## 2026-11-02 — lokal DMI-hentekø på uændret 4.0.594

- Skeln reelle vind-/vandstands-/temperaturhuller fra native opgraderinger gennem normale bevarede PART-/SOURCE-læsere.
- Bevar T og T+3 samt eksisterende samlings-/zoneadgang i første plan, omplanlægning og feltfilter.
- Tilkobl to manglende normale kildekalderindgange; bevar gamle hele workflow-orakler. Otte lokale mål består; GitHub og faktisk levering er åbne. Ingen version/model/SQL, score, kilder, budget eller geometri ændres.

## 2026-11-02 — lokal metadata-parallelisering for privat statistik

Læs de to uafhængige, komplette metadatafortegnelser samtidig. Bevar alle svar-, samtykke-, slette- og før-/efterkontroller samt eksisterende frister. Den normale målprøve bevarer rapportgenbrug og afviser ufuldstændige eller ændrede svar. Den faktiske kontrolbase viser et allerede gemt rapportforslag; normal verify/adminaccept og hosted Free-kapacitet er fortsat åbne. Den eksisterende lukkede kilderegistrering udvides kun med de gennemgåede private operatør-/testafhængigheder; ukendt påvirkning kræver stadig fuld kontrol.

## 2026-11-02 — lokal sikker fejlrapportering for privat statistik

Den eksisterende private rapportoperatør bevarer nu lukkede fase-/fejlkoder og skelner ikke-startet skrivning fra ukendt udfald. Rå data og fejltekst skjules fortsat. Normale lokale cases består; kildekvalifikation og levering er åbne. Det er ikke en rettelse af den endnu ukendte oprindelige årsag, ny eksport, ændrede frister, model, SQL eller offentlig statistik.

## 1. november — lokal privat enable-efterfølger efter installeret 007

Forbered særskilt enable med fast bekræftelse i det eksisterende private statistikworkflow; bevar OFF-standard og normale kilde-/main-/schema-/bindings-/vedligeholdelses-/readback-kontroller. 007 er faktisk installeret med verificeret OFF. Enable starter ingen rapport, datajob eller charge.

Reproducer og ret den fælles bindingslæsers afslag på forventet true: kun det eksisterende ene felt accepterer præcis true/false. 17 normale bindingscases og 10 controller-/inversecases består med den virkelige verifier, inklusive kendt ON → almindelig deliver → OFF. Bevar den eksisterende kontrollerede recovery og faktisk afklaring af ukendte writes.

Kildekvalifikation, aktivering, hosted rapport/adgang og Free-/CPU-/D1-måling er fortsat åbne; ingen hosted PASS eller ny version/SQL. Kontakt/mail/retention, samtykke, 4/8-budget, 160 celler og publicReleaseIssued=false bevares.

## 1. november — lokal kandidat: begrænset temperaturandel i OM-køen

Ret den påviste køpolitik fra forløb 236: 515 OM-starter, 0 temperaturstarter, 673 udsatte temperaturjobs og budgetReached=1. Temperatur/MF-SST er en separat request og stod efter hele den kritiske kø. Flet højst to kritiske jobs med ét temperaturjob; bevar begge listers relative/roterede orden, budgetter, to slots, DMI→CP→OM, admission og no-loss.

Erstat den gamle eksplicitte 0-temperatur-under-pres-testpolitik efter ejerens alle-fem-krav; ingen repinning. Samme normale 2019-job/515-starters prøve er RED 0 temperatur før og GREEN 171 temperatur + 344 kritiske efter. 26 runtime- og 24 bank-tests består med faktisk kandidat-/childlæsning. Temperatur får mulighed ved tilstrækkelige starter, ikke garanti for gyldige upstreamværdier. C100/I99/T12 og selektive native-inputs bevares. Præcis SourceCI og ny generationseffekt er åbne; DMI-only-vandstand er separat. Ingen version, SQL eller aktivering.

## 1. november — én samlet lokal kandidat, endnu ikke kvalificeret

Denne kandidat samler P0-kontrollen af forseglet manifest/startup, vanddiagnosens eksisterende nøglemapping og prognosedelingens Pages-læsekompatibilitet oven på de bevarede 785-/786-rettelser. Hele den nyere 5067-dokumentation bevares. Samlingen er endnu ikke kvalificeret i GitHub eller leveret; tidligere fejlede kørsler forbliver fejlede.

Pages-projektlisten bruger nu samme per_page=10 som den allerede pinnede officielle Wrangler 4.28.1. Det er en afgrænset kompatibilitetskandidat, ikke bevis for årsagen til HTTP 400. Femkaldsgrænsen, faktisk tom slutside og alle byte-, tids-, identitets-, skrive- og ingen-retry-kontroller bevares. Ved ti rækker pr. side kan 40 projekter plus tom slutside bevises; større lister afvises sikkert.

ROOT ejer efterfølgende kildekvalifikation og levering. SOURCE19 forbliver isoleret; model, C/I/T, SQL, version, geometri og kildeprioritet ændres ikke. Årsagen til Voerså-afvigelsen og 236-forløbets oprindelige startupafvigelse er fortsat ukendt.

## 1. november — lokal kandidat: genbrug vanddiagnosens eksisterende nøglemapping

Ret den ene fejlagtige nøglereference til den allerede eksisterende normale mapping. Tre relevante normale workflowcases består lokalt; gamle orakler og helinverse bevares. Ingen nøgleinstallation, kryptografi-, vejr- eller scoreændring. Den gamle diagnose er stadig fejlet, og Voerså-årsagen er ukendt. Nyt forsøg afventer egne kontroller, faktisk mainbinding og ingen aktiv writer; udløb må ikke omgås.

## 1. november — lokal P0: afvent både manifest og startup før Pages-kvittering

Forbered bounded observation af præcist forseglet manifest og startup før én fuld kontrol af den store pakke. Genbrug de verificerede startupbytes; bevar 121-observationsgrænsen, det delte HTTP-budget og alle hårde hash-, størrelse-, model- og privatlivskrav. Den normale afgrænsede kalderprøve er RED før og GREEN efter; samlet lokal kontrol, CI og levering er åbne.

236 har Pages-write SUCCESS, men fuld terminal FAIL. Senere små manifest-/startupaflæsninger matcher target uden at bevise hele pakken eller endelig rodårsag. Providerfri resume fandt NONE og gentages ikke; korrekt terminalkalder skal afklares. Ingen ny vejrhentning, SOURCE-, model-, SQL- eller versionsudstedelse.

## 1. november — lokal dialogopfølgning på prognosedage

Den offentlige afprøvning viste, at »og på mandag?« blev afvist efter et fuldt spørgsmål om tirsdag, mens det fulde mandagsspørgsmål gav gyldig landsrangering. Den lokale rettelse bevarer kun en afgrænset prognoseintention i dialogens eksisterende tilstand. En hel kendt DA/DE/EN-forespørgsel med ugedag eller i dag/i morgen/i overmorgen kan efterfølges af et entydigt dagspørgsmål. Det sendes som en fuld forespørgsel gennem de samme normale kalender-, model-, datagenerations-, rangliste- og tidspunktkontroller; brugerens oprindelige tekst vises stadig.

Ukendte led, næste-uge-kvalifikationer, modstridende dage, sammensatte, private, sikkerhedsfølsomme og for lange spørgsmål omsættes ikke. Dialog-, zone-, søgemåde-, sprog- og generationsskift samt sene svar bevarer de eksisterende nulstillingsgrænser. Kun den finite intention gemmes; ingen rå samtalehistorik, egen kalenderberegning, nye scorer eller AI-emneinstruktion tilføjes. En særskilt cacheadresse følger HTML, bootstrap og app; den uændrede modelservice beholder sin normale adresse.

Den normale app-VM reproducerede fejlen før rettelsen og består efter sammen med livscyklus-, kalender- og søgemåderangeringens mål. C/I/T, modelservice, viden, fakta, version og SQL bevares. Dette er lokal kildeforberedelse; præcis GitHub-kvalifikation og offentlig opfølgningsaccept udestår.

## 1. november — spring kun en bevist ikke-kørt databasefase over ved søgning

Den lokale 594-kontroller kunne vælge et nyere målrettet kildeforløb uden udført databasefase og derfor overse et ældre gyldigt native-bevis. Efterfølgeren går kun videre ved de normale, præcist bundne TARGETED-statusser: trin 1–14 bestået og kilde/database/upload 15–17 udtrykkeligt sprunget over i en frisk genlæst succesfuld kørsel. Et målrettet bevis bliver aldrig et native-bevis. Senere databasefejl, annulleret databasefase, ukendt databasestatus og manglende eller ændret artifact efter en faktisk databasefase giver fortsat afslag. Eksisterende kilde-, input-, integritets- og tidsgrænser bevares.

Den eksisterende normale målfil gav 45 PASS; ét uændret historisk tilfælde bestod derefter ved en afgrænset genprøve med den eksisterende Python-runtime på PATH. De to kode-/testfiler er byteidentiske med den gennemgåede lokale rettelse. Facebook-linket og assistentkoden fra PR784 er allerede leveret; faktisk ekstern AI-accept og stabil kvalitet er fortsat åbne. Dette ajourfører de ældre lokale leveringsbeskrivelser nedenfor. Denne nativeforbedring er fortsat kun lokal; ny præcis GitHub-kvalifikation og sikker levering udestår. Ingen tidsgevinst er målt. Ingen ændring af produktionsdata, scoremodel, SQL eller kildeprioritet.

## 1. november — lokal assistentrettelse af emnerelevans og samlet svartid

Spørg RavRadar får én samlet syvsekunders serverfrist og præcist emnevalg for genkendte generelle identifikationsspørgsmål. Uvedkommende zonevejledning afvises; ukendte led og identifikationsmetodernes begrænsninger behandles ærligt. De to normale lokale klient-/Edge-mål består med syntetisk transport. Offentlig levering og ekstern AI-accept er fortsat åbne. Ingen ændring af vejr, scoremodel, klientfrist, fakta, bindinger eller SQL.

## 1. november — Facebook-gruppen tættere på

Forsiden har fået et lokalt f-ikon og et kort link til RavRadars Facebook-gruppe ved logoet. Teksten følger dansk, tysk og engelsk, og placeringen tilpasser sig mobil og computer. De øvrige funktioner og beregninger bevares. Layout, sprogskift, klik og tastaturfokus er afprøvet lokalt; kildekvalifikation og offentlig levering er endnu ikke dokumenteret.

## 1. november — lokal rettelse af kildekontrollens læseadgang

PR-kontrollen får den nødvendige read-only adgang til at genfinde eksisterende PR-kildebeviser. Gamle hele kontroller bevares bag en præcis inverse, og de nærmeste normale mål består lokalt. Faktisk GitHub-kvalifikation og levering er fortsat åbne; ingen dokumenteret tidsgevinst eller ændring af vejr, model og SQL påstås.

## 1. november — find det autentiske fulde kildebevis

Den korte kildevej søgte kun seks forfædre tilbage. Et fortsat gyldigt fuldt kildebevis kunne derfor falde uden for søgningen efter flere almindelige merges, selv om alle beskyttede model- og PostgreSQL-input var uændrede.

Den lokale rettelse bruger højst én henvisning fra den eksisterende ROOT-gennemgang som et ubetroet sted at lede. Den skal være en virkelig forfader til den aktuelle fælles kilde. Derefter kontrolleres hele den kumulerede ændring samt det oprindelige fulde GitHub-bevis, native-bevis, identiteter, integritet og frister gennem præcis de normale læsere. En henvisning giver aldrig i sig selv adgang, og et målrettet bevis bliver ikke et fuldt bevis. Den eksisterende begrænsede søgning, transportbudgetter og efterfølgende komplette ROOT-gennemgang bevares. En ubrugelig henvisning må ikke ændre et eksisterende CONTROL-afslag til automatisk fuld kontrol.

Workflowets faktiske indgang bevarer desuden kun det faste valg og en lukket fejlkode, når fuld kontrol kræves. Rå fejltekst eller privat indhold udskrives ikke. Normale målprøver og præcis GitHub-kvalifikation er fortsat krav; lokal forberedelse er ikke leveret tidsgevinst. Produktionsdata, SQL, scoremodel, administratoropsætning og geometri er uændrede. Alle fem hovedmål består.

## 1. november — oprindelig producentvej og sikker HTTP-fejlstatus

Den faste private vandstandsdiagnose skal kontrollere den workflowvej, som den autentificerede originalproducent faktisk brugte. Den tidlige workflowkontrol og den normale completed-stage-læser havde samme forkerte antagelse. Den afgrænsede rettelse binder kun den navngivne historiske undtagelse til præcis kørsel, forsøg og kildehead; alle andre almindelige producenter beholder den eksisterende vej. Afsluttet producent, de fem krævede gemningstrin, artifactidentitet, udløb, hel ZIP/GCM/B-verifikation og uændret central pointer består. En senere samlet kørselsfejl gør ikke et allerede korrekt gemt originaltrin til en succesfuld offentlig levering.

Prognosedelingens Pages-kontrol bevarer nu fast læsetype og valideret numerisk HTTP-status, når projektlisten afvises. Den gemmer ingen rå leverandørfejltekst og ændrer hverken pagination, fraværsbevis, rettigheder, skrivegrænser eller genforsøgsregler. Dette retter en konkret mangel i fejlrapporten; årsagen til den faktiske HTTP-afvisning er endnu ukendt.

De relevante normale lokale vandstands-, completed-stage-, workflow- og Pages-prøver består med syntetiske input. Præcis samlet kildekvalifikation og de faktiske efterfølgende aflæsninger er åbne. Ingen ny vejrhentning, score-, model-, SQL-, kilde-, administrator- eller geometriændring følger med. Årsagen til den observerede vandstandsafvigelse er ikke fastslået. Alle fem hovedmål består; aktuelle kørsler og detaljeret privat evidens føres i checkpointet.

## 1. november 2026 — lokal privat vandstandsdiagnose, endnu ikke leveret

- Forbered én fast skrivefri sporing af vandstand i to autentiske gemte originalgenerationer med normal fuld B-/GCM-verifikation og uændret central pointer.
- Bevar snævert feltudvalg i en privat krypteret rapport, faste sikre fejlkoder og særskilt bevis for GitHubs temp-root. Manglende historisk konfiguration forbliver ukendt.
- Forbered fast lokal rapportmodtager med faktisk job-/artifactverifikation før privat dekryptering; tilføj præcis læserettighed til to normale PR-beviskaldere og isolér den negative tokenprøve fra CI-miljøet.
- Normale lokale syntetiske mål består; kildekvalifikation, faktisk pakkeaflæsning og årsagskonklusion er åbne. Ingen ændring af model, SQL, score, vejrdata, kilder eller geometri.

## 1. november — afgrænset assistentdiagnose, uændret 4.0.594

- Tilføjer én fast, skrivefri læsning af assistentens fejlkategorier gennem det eksisterende kontrollerede læsejob. Ingen rå log, spørgsmål, brugerdata, installation eller automatisk gentagelse.
- Bevarer Git-historikken ved læsejobbets main-kontroller. To historiske workflowprøver bruger en præcis hashbundet inverse; den nye normale måltest læser den faktiske nye kode. Kontrolregistreringen udvides uden at fjerne gamle ejere eller afhængigheder.
- Lokal syntetisk måltest er bestået. Præcis GitHub-kvalifikation og faktisk logaflæsning er fortsat åbne; dette beviser ikke fungerende ekstern AI. Ingen ændring af scoreformel, modelbinding, SQL, vejrdata eller geometri.
- Adminmodellens særskilte originalkontrol fra afsnittet nedenfor er nu offentligt leveret og afprøvet. Det afslutter denne konkrete fejl, ikke hele adminrevisionen. Aktuel kørselsevidens føres privat.

## 1. november — admin skal kontrollere den oprindelige modelpakke

Den lokale adminrettelse holder to læsninger af samme offentlige generation adskilt. Modelkontrollen får den oprindelige, hash- og modelbundne startpakke med dens faktiske referencetime og navne. Overblik og kysteditor beholder den normale aktuelle prognosevisning. Et senere tidspunkt eller navne, som den aktuelle projektion har omdannet til zone-IDer, må ikke udlægges som den oprindelige startpakke. Den strenge sammenligning af model, profil og scoretilgængelighed bevares; metadata omskrives ikke for at få kontrollen til at bestå.

Den nye læser bruger den eksisterende verificering og deler den normale igangværende hentning. Administratorens to importveje bruger samme særskilte cacheadresse; HTML og service-worker følger den samme adresse. Hovedkortets imports, scoreformel, kilder, vejrtal, administratorpunkter, geometri, version, modelbindinger og PostgreSQL-input er uændrede.

Den faktiske normale kalderprøve består med oprindelig referencetime og navne, uændret aktuel visning, én fælles hentning samt afvisning af afvigende metadata og blandet model. De eksisterende admin-, modulversions- og browserkildekontroller består også lokalt; det er ikke offentlig levering. Præcis kildekvalifikation, sikker levering efter afsluttet writer og målrettet administratorafprøvning på den leverede kode er fortsat åbne. Den korte kontrol skal følge den konkrete påvirkning og bevare ukendt eller bred påvirkning som udvidet prøveomfang. Alle fem mål består; skiftende kørsels- og leveringsbeviser føres i det private checkpoint.

## 1. november — privat kodeopdatering til det ejede Pages-delingsprojekt

P0 har faktisk leveret offentlig 4.0.594, og genoptagelsen er terminalt afsluttet. Denne lokale Pages-efterfølger ændrer ikke vejrdata eller modelbinding og er endnu ikke kilde- eller hostingkvalificeret. Aktuel kørselsstatus føres privat.

Den lokale kandidat tilføjer en særskilt update-handling til det eksisterende Pages-workflow. Standard create kræver stadig entydigt fravær og afviser et eksisterende projekt. Update kræver egen bekræftelse samt projekt-ID fra ROOTs faktisk vellykkede første create-kvittering og et tidligere verificeret deployment-ID/commit. Projekt, forgænger, canonical/latest, main og lokale input genlæses; præcis allerede leveret kode giver kun en fuldt genlæst no-op. Update opretter eller patcher aldrig et projekt, og ukendt write-/procesudfald bevarer UNKNOWN_NO_RETRY.

Pages-controller og workflow registreres som delingsproduktkode med deres normale controllerprøve; produktkode er ikke test-only eller databaseudførelse. De gamle konservative import-/læse-/bindingflader og hele PG143/C100/I99/T12 bevares. Den faktiske direkte PR-plan og kumulative plan fra den kvalificerede FULL-forfader skal begge kontrolleres; kontrolændringen kræver den eksisterende CONTROL-suite og eksakt uafhængigt ROOT-review. Ukendt eller fælles påvirkning udvider prøverne. Nye præcise kildeplaner, kvalifikation og sikker levering er stadig åbne; detaljeret evidens føres privat.

Dette er lokal kildeforberedelse i pages.dev-fasen, ikke hosting eller offentlig levering. Customdomæne afvises fortsat; senere domænebinding, én Simply-CNAME, TLS og klient-/cachebusterlukning er åbne sammen med aktuel offentlig 594-kompatibilitet, legacy-Worker, hosted GET/HEAD/OG/robots, Facebook og målt delt Free-/CPU-kapacitet. Ingen ny version, C/I/T, migration, SQL-eksekvering, vejr-/scoreændring, geometri eller aktivering. Ældre create-only-beskrivelser er erstattet alene for denne kontrollerede kodeopdatering; alle eksisterende identitets- og sikkerhedsafslag består.

## 31. oktober — observeret offentlig forgænger skal følge almindeligt deploy

Ved overgang til en nyere model skal deployet medtage identiteten på den faktisk observerede offentlige forgænger. Den samme observerede kilde skal følge både den almindelige og den genoptagne kalder. En nyere offentlig generation må ikke forveksles med den ældre generation, som stadig står centralt.

Den lokale rettelse fører den allerede producerede kildeidentitet videre gennem den almindelige kalder. Den eksisterende korte prøve reproducerer manglen og består efter rettelsen; installation, checkpoint-genoptagelse og offentlig levering er fortsat åbne. Modelbinding, scoreformel, CAS, originale data og hård databevarelse ændres ikke. Se DEC-0303 og det private checkpoint for den aktuelle kørselsstatus.

### Sikker genoptagelse efter stop før offentlig aktivering

Den gemte beregning og dens originale producent bevares, selv om en senere kodeversion udfører leveringen. En ny executor må ikke ommærke den gamle producent eller genstarte leverandører og beregning. Den særskilte normale checkpoint-indgang bruger den eksisterende genoptagelseskalder og samme eksklusive produktionslås; den er kun vellykket, når der faktisk er gennemført en godkendt genoptagelseshandling.

En levering, der aldrig nåede Pages, afbrydes fortsat som udgangspunkt. Den snævre undtagelse kræver frisk, autentificeret føraktiveringsevidens, den oprindelige plan og originalpakke, en faktisk afsluttet gammel ejer, et faktisk sprunget Pages-trin samt en uændret og fuldt verificeret offentlig kilde. Kun de præcist gennemgåede reparationsfiler må skille producent og executor. Den centrale overgang bruger den eksisterende CAS og genlæses; et ukendt skriveudfald giver ingen automatisk gentagelse.

Beviset genafledes fra de normale, varigt gemte originaler og frisk central tilstand, også efter tab af runner. En kopieret lokal kvittering giver ingen adgang. Workflowkædens læserettighed til kilde-PR-beviset skal følge alle normale kaldere; den ændrer ikke deres standardvalg eller leverandørforløb.

Dette er en lokal, afgrænset leveringsrettelse. Præcis samlet kildekvalifikation, faktisk checkpoint-genoptagelse og ny offentlig vejrlevering er fortsat åbne. Der hentes eller beregnes ikke nyt vejr i checkpoint-indgangen. Modelbinding, scoreformel, kildeprioritet, administratorpunkter, geometri, udstedte SQL-filer, originale B/S og hård databevarelse ændres ikke. SOURCE, statistik og automatisk sletning forbliver inaktive; alle fem hovedmål består.

## 31. oktober — testvalg opdeles efter den faktiske ændring

En negativprøve for Git-filers executable-mode skal have samme mode på arbejdsfilen og i indeks/commit samt bevise rent checkout, før den forventer afvisning af en leveringsfils mode. Kun at ændre indekset efterlader på Linux en anden, tidligere afvisningsgrund. Testfixturen følger nu denne rækkefølge; produktets clean-head-kontrol og forventede modeafvisning bevares.

Den normale forberedelse af historiske kildepins henter kun en manglende commit og bruger ikke depth-begrænsning. En lokal Git-reproduktion påviser, at det tidligere ubetingede depth=1-kald gjorde et fuldt checkout shallow og brød forfaderkontrollen trods tilstedeværende objekter. De konkrete commit-/trækontroller består. Kun den gennemgåede hele workflowovergang er registreret; dette er ingen generel kort godkendelse af senere workflowændringer.

De syntetiske kildeprøver får nu et afgrænset host-/CI-miljø frem for vejrhentningens produktionsindstillinger og leverandørnøgler. Den normale CLI-prøve påviser arvet miljø som rødt og det samme forløb med isoleret miljø som grønt; en faktisk fejl i et valgt mål forbliver rød. Historiske updaterprøver får kun den præcise ydre helfilinverse for READY-kalderrettelsen, før deres uændrede gamle orakler. De konkrete PostgreSQL- og modelinput ændres ikke; kontrolkodens egen kvalifikation og uafhængige review består. Den uændrede Python-provenanceprøves observerede timeout er et særskilt åbent FULL-testbudgetproblem, ikke en bestået prøve eller et bevis for en produktregression.

Den korte PR-kontrol er faktisk kvalificeret. Den almindelige vejrkalder faldt imidlertid tilbage til den brede kildekontrol, fordi dens egen Git-adapter kasserede batch-input. Den afgrænsede efterfølger ændrer kun adapterens stdin til pipe. Den eksisterende integrationsprøve udfører nu også den faktiske top-level check-indgang og kræver både required=false og den skrevne præcise locator. Den normale CLI er rød før og grøn efter rettelsen; ny præcis GitHub-kvalifikation og virkning i en almindelig vejrhentning er fortsat åbne.

De valgte mål køres fortsat én ad gangen, men producenten venter nu asynkront på hver proces’ faktiske close. Dermed kan forælderens timere og netforbindelser arbejde under prøverne. Program, argumenter, timeout og den strenge PASS-betingelse bevares. Den normale timerregression påviser den tidligere blokering; netfejlens konkrete årsag er endnu ikke bevist.

Den første faktiske målrettede Linux-kørsel gennemførte de valgte prøver uden ny native SQL, men stoppede i den efterfølgende GitHub-genlæsning før udstedelse af kvitteringen. Den afgrænsede slutdiagnose skelner nu faste transport-/HTTP-kategorier uden rå fejltekst, nøgler eller svarindhold. Samme to læsninger, grænser og røde udfald bevares; ingen automatisk gentagelse eller påstand om offentlig levering.

### Afgrænset rettelse af genoptaget beregning

Den normale beregning kan få et nyt hul i strømhistorikken, selv om den forrige gyldige tilstand var fuldt klar. Updaterens kalder skal derfor give de tre allerede validerede kompagnonkilder mulighed for den eksisterende lokale vurdering af ufuldstændig historik. Den må ikke kræve, at alle senere timer stadig er READY. Legacy-, kold- og manglende initialisering bevarer deres særskilte grænser. Den strenge rollbackkontrol, numeriske state, scoreformel og 48 reelle timers modning ændres ikke.

Fejlmekanismen er reproduceret i den normale produktionskalder. Den lokale kalderrettelse og den eksisterende strenge rollbackprøve består; deres PostgreSQL-, C/I/T- og modelbindingsinput er uændrede. En præcis helfilovergang og de to relevante normale mål registreres i den korte kontrolvej. Faktisk GitHub-kvalifikation, sikker genoptagelse, offentlig vejrlevering og tidsgevinst er fortsat åbne. De nye lokale domæne-/producent-/forbrugerkaldere er prøvet med ægte Git og syntetisk transport; det er ikke en ny SQL-eksekvering eller offentlig levering.

Den nye domænekandidat udvider den eksisterende korte kildevej. Hele Git-diffen og de konkrete læse-, import- og kommandoforbindelser skal være klassificeret; de komplette PostgreSQL- og C/I/T-input skal være uændrede, før deres dybe prøver kan være ikke relevante for ændringen. D1, adminvisning, deling og den aktuelle offentlige audit får hver sine normale mål. En historisk584-nationalprøve er fortsat et andet område. Ukendt påvirkning vælger større omfang; et fejlet valgt mål bliver rødt.

Den nye V2-kvittering skelner ikke-relevans fra faktisk syntetisk udførelse og bevarer gamle V1-beviser. En ændring af kontrollernes egen tillidskæde kræver den faste korte CONTROL-prøve og et uafhængigt ROOT-review af hele ændringen. Reviewreferencen står i den eksisterende kilde-PR og bindes til præcist head, kvalificeret FULL-forfader samt hele inventar-, afhængigheds- og plandigests. Den genlæses før/efter; den er intet caller-valgt godkendelsesflag. Ved senere forbrug kræves et frisk review af samme præcise kilde og plan, ikke en påstand om historisk reviewkontinuitet.

Dette er kontrakten for den lokale, endnu ikke leverede integration. Første komplette normale V2-forløb, faktisk GitHub-kvalifikation, sikker levering og målt tidsgevinst er fortsat åbne. Ingen ændring af version, modelbinding, PostgreSQL-migrationer, vejr-/scoreværdier, kildeprioritet, administratorpunkter eller geometri. SOURCE, statistik og automatisk sletning aktiveres ikke. Alle fem mål består. Se DEC-0302 og håndbog89.293; aktuel kørsels- og testevidens føres privat.

## 31. oktober — fremadrettet594-nativegenbrug uden ny modelbinding

Den eksisterende nativekalder, nationale kvittering og FULL-baselinelæser får en særskilt594-V2 med hele faktiske input/runtime og ægte oprindelig udførelse. Gamle V1/593-beviser bevares uden ommærkning; genbrug er ikke ny SQL-eksekvering. De normale lokale læser-/baselineprøver har54 PASS; en ny særskilt transportprøve har1 PASS. Første reelle V2-oprindelse, senere genbrug og målt tidsgevinst er endnu ikke leveret. Den gennemgåede34-ejers admin-/brugerdataforbedring indgår i samme kildekandidat med uændret OFF/UNISSUED-statistik.

Ingen version/model-/PostgreSQL-udstedelse, score-, kildeprioritets- eller geometriændring. Den brede kontroludtynding er fortsat åben; flere timers gennemløb er ikke et accepteret slutresultat. Se DEC-0302 og håndbog89.292.

## Privat kildeforberedelse 31. oktober — admin og deling efter den udstedte 594-kilde

Den private sammenføring bevarer de nyere 594-kildetestrettelser. Uafklaret sundhed giver en neutral alarmtekst, og en sen sundhedsafgørelse opdaterer det eksisterende kort. Zoner venter på bekræftet register og viser først en verificeret offentlig vejrkilde; søge-/kysttypefiltre og menneskelige kystkladder bevares ved sene svar. Historiske dashboardorakler læser særskilte, faste Git-CODE/DATA; rå aktuel import/render/adgang og de normale loading/failure/retry/draft-/identitetsforløb prøves uden stor ny tekstinverse. Ingen offentlig virkning eller ny kvalifikation følger af denne private sammensætning.

Det allerede gennemgåede PR768-delta er lokalt sammenført oven på den præcise udstedte 4.0.594-kilde. Denne forberedelse leverer intet offentligt: 594 skal først gennem sin egen vejrlevering. Adminens læse-/retry-/draftadfærd, den aktuelle eksportprøve, rollbackens tidlige metadataafslag og den afgrænsede tohostadapter bevares. Deadline-testrettelsen findes allerede i 594 og dubleres ikke.

594-version, importernes cacheparametre, modelbindinger og alle migrationsfiler bevares. De to dokumenthistorikker nedenfor bevares; ældre henvisninger til en kommende offentlig 593-generation er historisk leveringsrækkefølge og er ikke den nye forudsætning. Offentlig Pages-deling, hosted Free/Facebook, DNS/TLS, klientskifte og den faktiske adminbrowservirkning er fortsat åbne. Denne private kombination er ikke ny præcis CI, SQL, installation eller offentlig levering. Ingen ny version, model-/SQL-udstedelse eller aktivering følger.

## 31. oktober — kontrolvejen er kildeleveret; reservens deadline testes deterministisk

Den afgrænsede ændringsbaserede kontrolvej har bestået sin fulde kildekvalifikation og er lagt i main. Det er ikke bevis for en faktisk senere TARGETED-levering, automatisk nativegenbrug eller målt tidsbesparelse. De første korte profiler er fortsat afgrænsede; ukendt eller fælles påvirkning vælger fuldt omfang. Vejrhentningens separate originalovergang er ikke løst af denne kontrollevering.

En efterfølgende kildekontrol fandt en tidsfølsom antagelse i Open-Meteo-PART-prøven: den krævede mindst én HTTP-start inden for 80 ms, selv om normal banklæsning og første checkpoint indgår i samme frist. Den lokale testrettelse styrer alene testens monotone ur under rigtig bank-I/O. Setup på 0/79/80/81 ms kræver præcist 1/1/0/0 starter; uændret pacing afviser næste start. Requests, udskudte opgaver, bank og cursor skal følge faktisk start. Produktkode, 800-loft, 150-ms-pacing, samlet deadline og parameterafslag ændres ikke.

Førfejlen er reproduceret gennem normal forsinket banklæsning; den rettede normale prøve og konkrete negative mutationer består lokalt. Den præcise nye GitHub-kvalifikation og offentlig effekt er åbne. Ingen SQL- eller national produktionsprøve påstås udført eller genbrugt af dette lokale testbevis. Se DEC-0302; detaljeret drifts- og testbevis føres privat.

## 31. oktober — den private eksportprøve følger den aktuelle adminkalder

Den private eksportprøve kontrollerer den aktuelle learning/render/mount-kobling, korrekt host og adgangsobjekt samt faneskift. Historiske dashboard-helfilinverser, der afviste uvedkommende UI-ændringer, erstattes af relevante adfærds- og mutationsbeviser. Workflow-/publisher-/installationsgrænser og øvrige model-/SQL-orakler bevares. Den eksisterende adminindlæsningsprøve køres nu gennem den normale callers-deltest. Rettelsen er lokal og afventer præcis CI/levering; produktkode ændres ikke.

Den særskilt gennemgåede rollback-CLI retter desuden rækkefølgen: tre små metadata læses og de seks eksisterende negative cases afvises, før fem store payloads åbnes. Den samme afvisningsblok er flyttet til en helper; hele den efterfølgende positive auditkrop, no-loss og SQL-/modelgates er uændrede. Den eksisterende normale målprøve er gennemført; der påstås ingen målt før-/efter-tidsgevinst. Dette er også lokal forberedelse, ikke sikker levering eller produktionseffekt.


## 31. oktober — admin-overblik og kysteditor: lokal rettelse, offentlig effekt åben

Forberedt adminrettelse: Overblik viser afventende/ukendte statusfelter uden falske fejl eller tomme zonetal. Forbindelse og lager kan opdateres uafhængigt af den offentlige vejrpakke. Et afslag kan genprøves gennem samme normale manifest-/modelkontrol, uden at genmontere turtælleren eller en redigeringsvisning.

Kysteditorens første åbning afventer også den centrale konfiguration. Fejl og manglende central payload giver en tydelig Prøv igen; sen preload kan ikke længere erstatte en lokalt sikret draft. Gemme- og rettighedsvejen bevares. Lokale normale mål består; samlet kildekvalifikation, levering og offentlig effekt er endnu ikke gennemført. Ingen ny version/model, SQL eller ændring af vejr, RavScore, administratoropsætning eller geometri.

## 4.0.594 — præcis origin-kontrakt med installeret 593 og originale 591

Den normale origin-kontrol samles med controllerens allerede gennemgåede kontrol af T og kompakt offentlig projektion med uændret lager-ABI. En additiv assistant-installed593-origin591-successor adskiller databaseforgænger 593 fra originale 591-B/S; gamle profiler, originaler og alle 71 tidligere SQL-filer bevares. Ny C/I-kilde kræver normal afledning, de syv normale forbrugere og én ny append-only migration fra ægte 593.

Den historiske workflowprøve genkender desuden præcis de fem normale 594-User-Agent-felter og bevarer hele 593-forgængeren og alle tidligere afslag. Denne testrettelse ændrer ikke produktionsworkflow eller den udstedte model-/SQL-binding.

Kontrolplanen registrerer de fem faktisk gennemgåede 594-tekstrammer ved siden af de uændrede 593-rammer. Begge ændringssider skal matche samme præcise ramme; blandede og ukendte importer, ændret kode, markup og escaping kræver fortsat fuldt omfang. Historiske native- og dashboardprøver bruger deres autentiske forgænger særskilt fra de aktuelle 594-prøver.

Historiske planner-/updaterprøver genbruger den fælles præcise 594-læserinverse, mens den rå aktuelle rolle fortsat prøves særskilt. Timeoutprøven validerer den nye 594-migrations hele SQL og scoped55s-række før de bevarede historiske inventarer. Begge rettelser er afgrænset til tests; produktionskode, SQL og modelbindinger bevares.

4.0.594 er lokalt udstedt gennem den normale afledning; samlet kvalifikation, installation og offentlig levering er fortsat åbne. Lokal normal metadatagrænse og routing består med konkrete negative cases; de beviser ikke autentisk produktions-B/S, ny nativeeksekvering eller offentlig levering. Strengt senere generation, numerisk helinverse, frisk pointer, CAS og hård no-loss består. Krypteret indhentning er ikke completed-checkpoint og giver ikke automatisk genbrug over modelskift. Scoreformel, kildeprioritet, admin/geometri og godkendte brugertekster bevares. Se DEC-0303 og håndbog 89.291; skiftende driftsstatus føres privat.

## 30. oktober — P0: DMI-originalers conditions skal følge producentens grænse

Den præcise 591→593-controller er kvalificeret og leveret til main; den efterfølgende normale prepare/install og genbrug af kildekontrollen bestod. Vejrhentningen stoppede senere, fordi Pythons normale RAW-retention stadig anvendte 256 MiB på den beskyttede B-conditions-fil. Producenten tillader allerede 535.822.312 bytes. Den primære DMI-afvisning skete før ny ledger; selectorens afvisning af den gamle referencetime er en følgefejl og bevares. Det er ikke ugyldige leverandørdata.

Den afgrænsede P0-kandidat ændrer kun conditions-rollens maksimum til producentens eksisterende grænse. Manifest beholder 256 MiB; filtype, nlink, hele SHA, registry, originale B/S og no-loss består. Den normale fysiske målprøve består med repræsentativ og maksimal gyldig fil samt negative grænse-/integritetscases. C/I og de syv forbrugere er uændrede; ingen ny version, SQL eller geninstallation følger af denne Pythonrettelse. Præcis kildekvalifikation og faktisk nyt offentligt vejr er fortsat åbne. Alle fem mål består; detaljeret kørsels- og cacheevidens føres privat. Se DEC-0301.

## 30. oktober — lokal sammenføring af ændringsbaseret kildekontrol

Komplet Git-plan, kvalificeret fuld forfader og særskilt TARGETED-rapport er koblet til normal CLI og det eksisterende workflow. Opdagelse giver kun en locator; forbrugeren skal selv verificere beviset, hele merge-/kildeidentiteten og senere modstridende evidens. Den gamle digest bevarer sin offlineadfærd. Ukendt eller fælles påvirkning bevarer normal FULL, og denne kontrolændring kræver selv sin første fulde kvalifikation.

De 22 normale runtime-trin og de dybe FULL-programmer bevares. Relevante korte mål afvikles kun ved en kvalificeret tekst-/dokumentprofil; ikke-berørt database/national mærkes ikke udført. Nye kontrollere er registreret tidligt i normal FULL. Gennemgået præcis helinverse bevarer gamle workflow-orakler uden at tillade andre forskelle. Samlet review, præcis CI, levering og faktisk målt senere gevinst er åbne. Kandidaten er lokal og særskilt fra den akutte vejrrettelse. Se DEC-0302; ingen ny version, modelbinding, SQL, scoreformel eller produktionsaktivering følger af dette dokumentationsdelta.

Den samlede normalcaller-gennemgang fandt og rettede tre lokale integrationshuller før levering: legitim central runtimehydrering udløste fejlagtigt fuld kontrol, den normale manuelle vejrindgang manglede i senere kildeevidens, og den genbrugte native-transportramme var for lille til den indlejrede source-kvalifikation. Source får én lukket 64-kald/60-sekundersramme; native beholder 24/60. Producentens egen FULL-forfaderkvalifikation bruger også den lukkede source-adapter, så legitime senere jobtilsyn ikke unødigt udløser fuld kontrol. Desuden er en reel V2-origin-afvisning efter merge reproduceret på uændrede autentiske bevisbytes og rettet med uafhængig PR-kontrol. Gamle V1-mutationsførbilleder bevares gennem den allerede gennemgåede strenge helinverse. Dette er lokale kilde-/kalderbeviser, ikke ny SQL-eksekvering, faktisk automatisk genbrug eller offentlig levering.

## 30. oktober — ret den præcise591 → 593-runtimeovergang før leverandørerne

Den første almindelige overgang efter faktisk593-SQL-installation blev afvist af en forældet antagelse om, at kun fortsættelseskontrakten ændredes. Den gennemgåede kompakte delingskopi ændrer også den offentlige projektion. Den normale controller kræver nu de to præcise kontraktmapper, uændret lager-ABI, korrekt gammel/ny T og hele feltmængden. Alle metadata-only-, original-, inverse-, pointer- og no-loss-kontroller består; gamle profiler bevares. Ingen ny version, modelbinding, SQL eller geninstallation. Præcis samlet kvalifikation og faktisk offentlig593-levering er endnu åbne. Se DEC-0301 og håndbog89.290.

## 30. oktober — privat genoptagelseskapacitet og selvstændigt nativefasegenbrug

Den særskilte private kandidat samler to gennemgåede genoptagelsesfiler og seks native-ejere oven på 4.0.593. Den er ikke den allerede igangværende kildekontrol, og dens lokale beviser må ikke ommærkes som ny Linux-/PostgreSQL-kvalifikation eller offentlig levering. Den udstedte 593-version, C/I/T og alle 71 SQL-filer bevares.

Completed-stage-genoptagelsen følger producentens eksisterende conditions-grænse. Kun tre præcise installerede id-/stipar får deres eksisterende producentgrænser; andre roller, Candidate-bulk og komprimeret transport beholder deres grænser. Installerede filer gennemlæses med løbende SHA-256, fuldt byteantal og før-/efterkontrol af samme filidentitet. Oprindelse, GCM, attest, normal B/S-kæde, frisk pointer, CAS, oprindelig fejl og hård no-loss består.

Nativegenbrug får en særskilt V2-type for assistant-public591-successor/4.0.593. Den binder 65 hele moduler, fire JSON-filer, alle 71 SQL-filer, tolv frosne ankre, endelige package-scopes samt de konkrete bevis-/setupinput og faktisk valgte PostgreSQL-programmer. Genbrug kræver den friskt verificerede oprindelige EXECUTED-V2-fase og upload med korrekte identiteter; REUSED er ikke ny SQL-eksekvering. V1 bevares og kan ikke opgraderes bagefter. Ukendt, drift eller senere negativ evidens vælger normal udførelse. Den præcise samlede kildekontrol og normale nationale efterfølgere består.

Målrettede lokale kaldere og ni593-forløb foreligger; det er ikke samlet Linux-kontrol, stor autentificeret helgenoptagelse, faktisk V2-oprindelse, målt genbrug eller tidsgevinst. Normal samlet integration, kvalifikation og sikker levering er åbne. Ingen ny version/model/SQL, scoreformel, kildeprioritet, adminpunkter, geometri, SOURCE-, statistik- eller sletteaktivering. Alle fem mål består. Se de nye præciseringer i DEC-0045/DEC-0301 og håndbog89.288–89.289; skiftende kørselsevidens føres privat.

## 30. oktober — 4.0.593-kandidat: samme kapacitet i de nødvendige normale læsere

Den faktisk anvendte forgænger er 4.0.591. Den nye 4.0.593-kandidat samler de allerede forberedte forbedringer og den konkrete kapacitetsrettelse; 4.0.592 samt dens udstedte kilder og SQL bevares, men 592 er ikke installeret eller offentligt leveret. Ældre daterede 591-/592-fronter er historik på disse statuspunkter.

Producenten tillader allerede en parsebar conditions-fil på op til 535.822.312 bytes. Kildegennemgangen fandt stadig særskilte 256-MiB-lofter i normal origin-kontrol, læsning af bevarede originaler og den navngivne 591-snapshotgren før første overgang. En større gyldig fil kan derfor blive gemt og senere afvist. Den tidligere normale syntetiske B/S-prøve beviser fejlklassen; den beviser ikke den aktuelle produktionsfils størrelse eller dens konkrete afvisningsårsag.

De tre afgrænsede læsere genbruger producentens eksisterende PRIVATE_CONDITIONS_MAX_BYTES. Origin udvider kun den aktuelle familie og den præcise 591-forgænger; gammel arkivkontrol og seed bevarer 256 MiB. Snapshot udvider kun FROZEN591; 586/587/588/590-profiler og særlige genoptagelser ændres ikke. Hele byte-/SHA-identiteten, originale B/S, attest, filidentitet, frisk genlæsning, CAS og no-loss skal fortsat bestå. Transportloftet er ikke en ny JSON-grænse.

To af kildefilerne indgår i modelbindingens input. Derfor kræver 593 normal ny afledning og kvalifikation; en importvariant må ikke skjule den faktiske kapacitetsændring. Den faktiske afledning giver C99/I98 ved at medtage den eksisterende bounded-writer som afhængighed. Intet input fjernes; det integrerede modelkontraktdigest og de øvrige normaliserede faglige input er bevaret. 4.0.593 er nu lokalt udstedt gennem normal versionssynk, C/I/T-afledning og den nye append-only migration 20261030105202_assistant_public591_later_h0_original_bound_successor.sql. De syv eksisterende forbrugere er synkroniseret, og de normale friske C/I-, aktive/named-builder- og synkkontroller består til fastpunkt. Alle 70 tidligere SQL-filer er bevaret byteuændrede; der er nu 71 i kilden. Den normale installation vælger 591 som ægte forgænger og kræver ikke installation af 592. Ingen SQL er installeret, og 593 er ikke offentligt leveret.

Scoreformel, numeriske vejrværdier og historiske scorer, DMI → Copernicus → Open-Meteo, administratorpunkter, geometri og kildeprioritet bevares. Lokal forberedelse er ikke normal kapacitetsprøve, grøn kildekontrol, autentificeret førskrivning eller faktisk ny offentlig generation. De relevante normale mål, samlet kvalifikation, sikker installation og senere almindelig levering er åbne; alle fem hovedmål består. Ingen SOURCE-, statistik-, slette-, DNS- eller Pages-projektaktivering følger af dette dokumentationsdelta. Se DEC-0301 og håndbog 89.287; skiftende driftsevidens føres privat.

## Forberedt 592-port af de særskilte kritiske 591-B/S-rettelser

Den kommende 4.0.592-kilde får den gennemgåede observation af faste B/S-fejlkategorier og den fælles conditions-kapacitet. Den kritiske 591-leverance er fortsat et særskilt kvalifikations- og driftsforløb; 592-porten er privat og endnu ikke offentliggjort. Den genbruger den allerede udstedte 592-modelbinding og alle 70 SQL-filer.

Den normale syntetiske fil over den gamle 256-MiB-grænse bevarer alle bytes gennem producent, beskyttet pakning og rettet parring. Producentens eksisterende parsebare grænse genbruges; transportloftet er ikke en ny JSON-grænse. De faste fejlkvitteringer viser ingen rå fejltekst, stier, nøgler, brugerdata eller vejrindhold. Den faktiske produktionsfils størrelse og den konkrete udløsende fejl er stadig ukendte.

Se [DEC-0299](docs/rdks/10_DECISIONS/DEC-0299-PRIVATE-BS-RECONCILE-FIXED-FAILURE-CATEGORIES.md) og [DEC-0300](docs/rdks/10_DECISIONS/DEC-0300-RECONCILE-CONDITIONS-CAPACITY-AND-SAFE-BYTE-MEASUREMENT.md).

### Forberedt adminpræcisering i samme 592-kildeport

I Læring får det eksisterende kort betegnelsen **Ture i lokalt datagrundlag**. Tallet er fortsat kun de lokale ture, der opfylder visningens model- og evidenskrav. Det centrale samlede turtal hører fortsat til **Overblik**. Kun label og forklaring ændres; optælling, analyse, rettigheder, kalibrering og samlet statistik ændres eller aktiveres ikke. Præciseringen er endnu en privat 592-kildeændring, og offentlig effekt er ikke påstået.

## 30. oktober — samme scoreusikkerhed, korrekt operationel readiness-kontrol fra kritisk 591 til den endnu ikke leverede 592-kandidat

Retter en påvist modstrid: producent og privat audit accepterede et fuldt aktuelt strømvindue med resterende bølgemobiliseringsusikkerhed, mens deployefterkontrollen afviste enhver HISTORY_INCOMPLETE sammen med klar hukommelse. Kontrollen bruger nu faktisk historyCoverageHours mod politikvinduet og bevarer 24-timersafvisningen samt modelhash-, profil-, advisory- og dækningskrav. Bølge-/last-mile-forbehold og scorer bevares.

Nye data var faktisk offentliggjort, men afsluttende verifikation og terminal kvittering var ikke godkendt. Den foreløbige checkpointgenoptagelse er trukket tilbage. Ingen ny vejrhentning, beregning, scorenulstilling, version, C/I/T eller SQL. Den separate auditressourceændring og dens ubeviste tidligere rodårsag må ikke blandes sammen med denne fejl. Den kritiske 591-målprøve er bestået; den fremtidige 592-kilde har fortsat sine egne åbne krav til samlet kvalifikation, sikker levering og faktisk effekt. Se DEC-0298 og håndbog 89.284.

## 30. oktober — samme runtime-audit med færre store kopier fra kritisk 591 til den endnu ikke leverede 592-kandidat

Den lokale kritiske kandidat erstatter auditprogrammets monolitiske join/lowercase-kopi med en overlappende bidvis kontrol. Hele rapporten og afslutningskoden er bevaret i den faktiske store syntetiske normalprøve; maksimal proceshukommelse faldt cirka 111 MiB i én lokal sammenligning. Det beviser ikke nattens rodårsag eller runnerkapacitet.

Faste, indholdsfrie .failure- og .execution-sidefiler skal gøre et programstop før rapporten synligt uden at erstatte den krævede audit eller et READY-bevis. Ingen hævet heap, score-/model-/SQL-ændring eller lempet gate. Den gennemgåede reserveforbedring fra DEC-0295 bevares. Præcis kildekvalifikation, sikker levering og faktisk produktionseffekt er åbne. Se DEC-0297 og håndbog 89.283.

## 4.0.592 – assistentrettelser og kompakt prognosedeling

Retter de fire påviste browserfejl: tysk Ravkese, EN/DE-formuleringer om hvad RavRadar kan, ærlig afklaring af ukendte instrumentdefinitioner og tydelig adskillelse af områdescore fra bedste lokale RavScore. Ingen scoretal eller scoreformel ændres. Den normale591-forgængerbank, senere-H0-overgang, originale B/S og alle69 gamle SQL-filer bevares gennem en ny append-only metadataovergang.27 målrettede normale forløb består lokalt; offentlig levering og faktisk ekstern AI er ikke dermed bevist. Den særskilte AI502 er fortsat åben.

Tilføjer faste private fejltrin, HTTP-status og afvisningskoder på assistentens eksterne fejlvej. Der logges intet brugerindhold, nøgler, fakta-id eller rå output. Offentlige svar, validatorens accept, prompt, viden, kvoter og modelbinding bevares, også hvis loggeren fejler. Den ukendte offentlige 502 er fortsat åben; observationen er ikke bevis for fungerende ekstern AI.

Kompakt prognosedeling samles i samme lokale 592-kandidat: ét indeks og én fil pr. zone med hele 118-timersperioden og begge søgemåder, genbrugt fra allerede beregnede offentlige scores. Normalproducenten undgår en ny stor detail-JSON-læsning; fuld normal paritet og artifact/privacykontrol bevares. Ingen nye billeder, databasebindinger, vejrdata eller ekstra model-/SQL-udstedelse. Faktisk nyt public artifact, 592-kompatibel legacy-Worker og hosted CPU/kvote-/Facebook-/Pages-/domæneaccept er fortsat åbne. Se DEC-0296 og håndbog 89.282.


## 29. oktober — lokal afgrænset kapacitet i komponentreserven

Forbereder bedre plads til nødvendige vind- og bølgehuller i den normale reservekø: fair rækkefølge, uændret to-slots-transport, fælles pacing og forsøgsloft samt én deadline, der også omfatter indledende bankarbejde. Normal reserve får ti minutter; kort og cachevej bevares. De øvrige kilde-, data- og modelkrav ændres ikke. Det er en lokal leveringskandidat, ikke bevis for produktionseffekt, fuld dækning eller samlet Free-råderum. Se DEC-0295 og håndbog89.281.

## 29. oktober — separat Pages-kandidat til prognosedeling på uændret 4.0.591

- Ejerens godkendte projekt `ravradar-del` forberedes med Pages Functions, først pages.dev og senere én Simply-CNAME til `del.ravradar.dk`; ingen navneserverflytning.
- Den gennemgåede adapter genbruger den uændrede handler; gammel Worker og frontend beholdes. Robots tillader previewscraperen, mens noindex/no-store består. Ingen database, billedlager, vejr-, score-, model-/SQL- eller versionsændring.
- Adapter, controller og en afgrænset læseroptimering er lokalt sammenført. Delingsstien genbruger faste datoformater og sin egen modelidentitet; alle stærke modelkontroller og andre kalderes oprindelige gennemgang bevares. Præcis samlet kontrol, faktisk Pages-oprettelse/deploy, DNS/TLS, Facebookaccept og målt delt Free-kapacitet er åbne.
- Den senere almindelige 591-generation og de tre serverfunktioner er faktisk leveret. Legacy-Workeren er særskilt opdateret og viser igen en kontrolleret score; dette er ikke bevis for den nye Pages-host, ekstern AI eller Free-kapacitet.
- Håndbog 89.278 og DEC-0294 dokumenterer den nye beslutning og den risikovurderede leveringsvej. Installationsfilens håndbogspayload følger normal spejlsynk alene. Alle fem mål består som åbne.

- Tillæg 31. oktober: privat tohostadapter for præcis ravradar-del.pages.dev og del.ravradar.dk; OG/canonical beholder den validerede egen host. De oprindelige 153 normale cases bevares, og 171 består lokalt. Ingen frontend-/DNS-aktivering, ny version/model/SQL eller Pages-levering. Hosted Free, Facebook, DNS/TLS og klientskifte er fortsat åbne.

## 29. oktober — skrivefri aflæsning af gemte komponenttællere, lokal forberedelse

Den afgrænsede diagnose kan genlæse én præcist angivet, autentificeret originalpakke B gennem dens egen normale, arkiverede læser. Den kræver samme friske centrale pointer før og efter læsningen. Den bruger ikke det separat gemte beregningscheckpoint S, krypteret fremdrift eller råcachen. Dermed kan de allerede gemte komponenttællere undersøges, selv om fremdriftspakken tilhører en ældre generation.

Resultatet er den eksisterende faste, privatlivssikre optælling for vind, bølger, vandstand og vandtemperatur før reservekilder, efter Copernicus og efter den sidste reserve. Strøm kommer fra en særskilt producent og indgår ikke i denne firefamilieopsummering. Manglende tællere forbliver ukendte. Dækningsgrad for alle fem vejrtyper måles fortsat over alle forventede timer og zoner; diagnosens deltal må ikke erstatte den måling.

Den nye tilstand er udtrykkeligt tilvalgt og slået fra som udgangspunkt. Den deler den eksisterende eksklusive vejrkanal og skal planlægges i et skrivefrit vindue. De eksisterende grænser for kald, bytes og køretid bevares; der hentes ingen nye leverandørdata og udføres ingen cachegemning, beregning, SQL, Pages-deploy eller ændring af vejr/scorer. Der må kun returneres faste tællere og afgrænsede læse-/kapacitetsoplysninger, aldrig rå fejltekst, strømværdier, koordinater, proveniens eller nøgler.

Fire gennemgåede kilde-/testfiler er lokalt sammensat med deres uændrede afhængigheder. Der findes målrettede lokale API-/workflowbeviser; uafhængig YAML-aflæsning var ikke tilgængelig lokalt. Præcis ny GitHub-kontrol, sikker levering og den faktiske autentificerede læsning er fortsat åbne. Der er endnu ingen årsagskonklusion om hullerne sidst i prognosen. Assistentlevering, inaktiv SOURCE-revision og normal vejrhentning beholder deres særskilte krav. Alle fem hovedmål til 18. november 2026 er åbne. Se håndbog 89.277 og privat checkpoint.

## 4.0.591 — lokalt udstedt assistentefterfølger, endnu ikke offentligt leveret

- Kaldemålene følger den faktiske ACTIVE590-/591-kontrakt. Legitimt erstattede gamle dispatcheraccepts er ændret til præcise afslag, samtidig med at aktuelle positive/mutationsnegative mål og gamle script-/SHA-orakler bevares. Companion- og 55s-inventarmål bruger de allerede udstedte normale inverser og migrationer. Ingen ny historisk testloader, skip eller produkt-/bindingsændring.
- Det historiske workflow-testinput genkender den præcise normale 591-versionssynk gennem en helfilbundet 591→590-inverse. Gamle hash-orakler og assert-udtryk bevares; den fortsat ukendte fremtidige UA testes nu med 592. Den normale B/S-målprøve og fire versionsmål består lokalt. Ingen produkt-, workflow-, SQL- eller bindingsændring følger af testrettelsen.
- Normal fysisk C/I/T-afledning, originalbevarende append-only migration og syv forbrugeres synk er gennemført og genkontrolleret i frisk proces.
- De tre normale lokale assistentmål består på den udstedte kandidat. En streng historisk DATA-inverse bevarer de gamle kildeorakler; den berørte målprøve består.
- Alle 68 gamle migrationsfiler er uændrede. Geodatadiffene indeholder alene topversionen. Ingen scoreformel, kilder, administratorpunkter, geometri eller rettigheder ændres.
- Præcis samlet kilde-CI, rigtig PostgreSQL, kontrolleret installation, senere offentlig generation og faktisk browser-/AI-accept er fortsat åbne. SOURCE-revisionen forbliver inaktiv.

## Selvstændig assistentkandidat — lokal, endnu ikke offentligt leveret

- Forbedret genkendelse af almindelige spørgsmål om egne funktioner, ravkese, ålegræs, vind og ukendt udstyr samt korte relevante opfølgninger på dansk, tysk og engelsk.
- Tydeligere forklaring af den eksisterende strømhukommelse uden ændring af scoreformel eller vejrdata.
- Normal originalbevarende efterfølger til offentlig590; nye bindinger afledes fra den faktiske kilde, og den offentlige levering kræver den normale senere generation.
- Kilde- og leveringsarbejdet er adskilt fra den endnu inaktive SOURCE-revision. Eksisterende admin- og tidsskyderrettelser bevares.
- Tilføjet håndbog89.276 om assistentens forbedringer og dens grænser.

Samlet kildekvalifikation, installation, offentlig virkning og kontrol af den eksisterende eksterne AI er fortsat åbne. Ingen nye tjenester, nøgler, planer, statistikaktivering, automatisk sletning eller DNS-ændring.

## 28. oktober — lokal Datakvalitet-opfølgning på adminrettelsen

- Skelner mellem fire aktuelle felter, DMI-cachens 96/24-timerskrav og femfamilie-runtime ved generering. Delmål præsenteres ikke som fuld landsdækkende time-for-time-dækning.
- Bruger faktiske marine-/cacheauditfelter og egne rapporttidspunkter. Ukendt eller modstridende grundlag bliver ikke nul eller grøn status.
- Bevarer den præcise adminforgængers loginfornyelse og hele historiske testinverser. Fire relevante normale mål består lokalt; ingen fuldsuite gentages alene for dokumentationen.
- Flere almindelige 4.0.590-generationer er faktisk leveret. PR747 og denne Datakvalitet-opfølgning er stadig ikke installeret; samlet kildekontrol, sikker levering og administratoraccept er åbne.
- Ingen ny version, scoremodel, dækningsdefinition, runtimeinput, kildeprioritet, SQL-regel, administratoropsætning, geometri eller rettighed. Kun den kanoniske håndbogspayload spejles i installationskopien. Alle fem hovedmål består.

## 28. oktober — lokal adminrettelse på uændret 4.0.590

- Ajourfører faktisk almindelig vejrlevering med efterfølgende normale kørsler og særskilt offentligt leverede zonepaneler; fysisk panelaccept og selvstændig fejlgenopretning er fortsat åbne.
- Tilføjer lokalt beskyttet samlet lagertotal og særskilt eksplicit testtal; ingen individuelle turposter eller falsk nul ved fejl.
- Adskiller kontokategorier fra defaultroller og permissions med afgrænsede filtre; eksisterende rettigheder og ukendte profiler bevares.
- Bevarer adminfelter ved normal fornyelse af samme login og afviser stadig gamle svar efter kontoskift. De to påviste gamle prøveseams tilpasses med faktiske normale hjælpere og præcis test-only kildeinverse uden ommærkning af historiske orakler.
- Normale målprøver består lokalt. Adminens præcise CI, installation og accept udestår. Ingen ny version, model, SQL, score, geometri eller DNSændring; alle fem hovedmål er åbne.

## 28. oktober — selvstændig visningsrettelse til zonens prognosepaneler

Zonens femdøgnsprognose og vandstand time for time skal blive stående, også når tidsskyderen viser en fremtidig time. Den øverste score, forklaring og vejrfelter følger stadig den valgte time og den samme valgte lokale kystdel. Zoneklik i forsiden femdøgnsliste vælger fortsat Nu; dagsfanens egen handling ændres ikke.

Rettelsen er udskilt fra den ufærdige DMI-metadatadiagnose og den akutte vejrhentningsrettelse. Kun den allerede gennemgåede UI-/testdelta genbruges på den nyere kildebase. Det tidligere målbevis omfatter den oprindelige røde panelprøve og efterfølgende beståede panel-, tidslinje-, generations- og indlæsningsprøver; uændrede bytes er genkontrolleret, ikke en ny fuldsuite påstået.

Kun den normale zonepakke bruges. Der indføres ingen indlæsning af hele landets timehorisont, ny vejrhentning, scoreændring eller svækkelse af generations- og referencekontroller. Vejr, modelbinding, SQL-regler, kilder, administratorpunkter og geometri er uændrede. Den statiske installationskopi spejler kun den kanoniske håndbog.

Dette er lokal, særskilt klargøring. Præcis samlet kildekontrol, sikker levering og offentlig brugeraccept udestår. Den akutte vejrhentningsrettelse har førsteprioritet og må ikke forsinkes eller blandes med denne pakke. Ældre afsnit, der beskriver skjulte prognosepaneler ved valgt korttime, er erstattet af ejerens nyere beslutning. Alle fem mål til 18. november 2026 består.

## 28. oktober — adskilt akut rettelse af originalernes aktive forgænger

Den almindelige vejropdatering kan standse før leverandørerne, når en bevaret original fra 588 kontrolleres mod den lokale 590-binding gennem den generiske vej. Det er en integrationsfejl i valget af læser, ikke bevis for ugyldige DMI-data eller en ændret scoreformel.

Den afgrænsede produktrettelse bruger den eksisterende aktive retentionslæser før leverandørfasen. Efter leverandørfasen læses kun den autentificerede, uforanderlige original gennem den korrekte 588-bank med frisk genkontrol; ændret arbejdsvejr må hverken erstatte originalen eller bruges som grund til at afvise den. Den nye normale regression viste den gamle fejl og bestod efter rettelsen. Det uændrede produktmål har tidligere afsluttet 40 tilfælde uden fejl eller skip; det er ikke nyt produktionsbevis.

Den tidligere samlede kandidat bestod ikke sin kildekontrol. Fem historiske prøver så den nye 12.536-byte læser, før deres uændrede 12.200-byte og ældre whole-source-orakler var rekonstrueret. En test-only, præcis inverse skal bevare disse gamle orakler og afvise enhver ændret eller manglende ny hunk; gamle hashes må ikke blot ommærkes. Den nye DMI-metadatadiagnose har en særskilt kontraktfejl mellem sanitiseret og fuld attest og er ikke del af denne akutte leverance. Både diagnosearbejdet og ejerens godkendte vedvarende zonepaneler bevares særskilt til efterfølgende levering.

Ejeren har godkendt mindre, adskilte leverancer og tidligere fejlfangst. De uafhængige kildeprøver flyttes foran den lange PostgreSQL-prøve uden ændring af deres kommandoer, miljø, rettigheder eller grænser. Den nationale kontrol skal fortsat stå efter faktisk PostgreSQL og faseupload, og det afsluttende kilde-/træbevis kræver stadig hele kontrollen. Historiske workflow-orakler bevares gennem en eksakt blokflytningsinverse; ingen ny skip- eller genbrugsregel indføres.

Score, kildeprioritet, admin/geometri, C/I/T, gamle SQL-filer og bevarede originaler må ikke ændres af denne rettelse. Lokal rettelse og målprøver er ikke installation, ny vejrhentning eller offentlig effekt. Præcis ny samlet kildekontrol, sikker levering, almindelig ny generation og efterfølger er åbne. Efter kvalificeret levering skal den nødvendige almindelige vejrhentning startes manuelt uden at afvente cron og uden overlap. SOURCE, samlet statistik og automatisk sletning forbliver inaktive; alle fem mål til 18. november 2026 består.

## 27. oktober — dansk datoformatering genbruges uden at flytte prognosen

Den almindelige beregning stoppede ved sin uændrede 80-minuttersgrænse. Den målte publicfase tog 36 minutter og 23 sekunder; sidste fremdriftslinje beviser færdige offentlige filer, ikke færdig privat timepakke eller atomisk cacheinstallation. Der er ikke dokumenteret OOM. Gentagen national dagsrangering konstruerede den samme danske datoformatering igen for hver time, zone, søgemåde og dag.

Den lokale kalenderrettelse genbruger lazy kun formatteren for den eksakte primitive streng Europe/Copenhagen, ikke datoresultater. Andre tidszoner får fortsat en frisk formatter, ugyldige datoer afvises før oprettelse, og sommer-/vintertid bevares. Den eksisterende normale kalenderprøve er faktisk RED med to konstruktioner i stedet for én før rettelsen og PASS efter med alle gamle assertions samt additive constructor-count-, DST-, custom-TZ- og invalid-input-kontroller. En særskilt lokal måling af 4.096 kald viser 10,44×; det er ikke samlet produktionshastighed eller bevis for løst hukommelsesforbrug.

Kalenderrettelsen er nu lokalt kildeudstedt som 4.0.590 gennem den eksisterende normale 588-successor; den er ikke samlet kvalificeret, installeret eller offentliggjort. De normale C98/I97/T-bindinger er genafledt, syv forbrugere er synkroniseret, og én ny append-only migration er bygget. Gamle SQL-filer og numeriske SQL-regler er bevaret. Geodatafilernes versionssynk er særskilt bevist som kun topversion 588→590; geometri, administratorpunkter, scoreformel, originaler, kildeprioritet og 80-minuttersgrænse ændres ikke. Den isolerede SOURCE589-draft bevares særskilt og inaktiv.

Efter den lokale udstedelse er hele den normale native-evidenstest faktisk afsluttet med 22 PASS, 0 FAIL, 0 SKIP og exit 0 på 6509ms. De tidligere 21 PASS, Python-miljøfejlen og den efterfølgende beståede miljøgenprøve bevares som historik; de seks additive tilfælde er med. Dette er testfilens lokale resultat, ikke udført PostgreSQL, CI, samlet sluthead-kvalifikation eller produktion.

Samme 4.0.590-leverance medtager nu én handlerlinje i prognosedelingen: redirect:'error' ændres til redirect:'manual'. Den oprindelige lokale workerd-prøve gav TypeError før I/O; med rettelsen viste den lokale prøve Lyngsås gemte score 89 fra tre SHA-kontrollerede input. HTTP 302 blev afvist uden at følge omdirigeringen. Det er ikke offentlig levering eller målt Free-kapacitet, og de øvrige acceptkontroller bevares. Den normale afstemning af gemte B/S-pakker får også præcis den nye udstedte590-familie, så genoptagelse ikke afviser et ellers autentificeret nyt par. Alle tidligere familier og kontroller af originaler, hele bytes og friske genlæsninger bevares.

Den første præcise GitHub-kontrol af 4.0.590 udførte den rigtige PostgreSQL-prøve, som bestod. Den efterfølgende kildekontrol fejlede i prøvernes gamle bindingsforventninger: en syntetisk migrationsliste stoppede ved588, isolerede testkald manglede den nye faste forgænger, og den historiske kommando-inverse kendte ikke ACTIVE590. De påviste prøvefejl tilpasses afgrænset; gamle negative kontroller og hele historiske kildeidentiteter bevares. Det er ikke en fejl i den særskilt vellykkede almindelige vejrhentning og giver ikke tilladelse til at springe en ny eksakt kildekontrol over.

Præcis samlet kildekontrol, faktisk database-/installationskvalifikation og offentlig effekt er fortsat åbne; lokal kildeudstedelse er ikke leveringsbevis.

SOURCE, samlet statistik og automatisk sletning forbliver inaktive. Alle fem mål er fortsat åbne til 18. november 2026. Hele ældre fronts, evidens og røde forløb bevares; se håndbog 89.273. Aktuelle kørselsidentiteter føres privat.

## 27. oktober — præcis kompatibilitet med tomt Cloudflare-domænefejlfelt

Den tidligere formdiagnose er kildeleveret efter præcis kontrol. En faktisk kontrolleret aflæsning har nu påvist HTTP 200, success=true, errors=null og result som liste på det ufiltrerede domæneendpoint. Det hidtidige afslag skete før skrivning. Officiel dokumentation angiver et errors-array; den nye undtagelse beskrives derfor som målt endpointkompatibilitet, ikke som et dokumenteret null-skema.

Kun den præcise CF_DOMAINS-læsning på /workers/domains kan bruge et udtrykkeligt null-felt sammen med success=true. Hele resultatlisten, fuldstændighed, hver række og fravær af domæner for denne Worker skal fortsat bestå. Manglende felt, reelle fejl, ukendt indhold, eget domæne eller andre CF-endpoints afvises stadig; svaret omskrives ikke til en tom fejlliste. Alle tidligere kontroller og særskilt negativ dækning af de øvrige endpoints bevares.

Kildekvalifikation og faktisk Worker-/offentlig effekt skal fortsat dokumenteres særskilt. Ingen database, vejrdata, scoreformel, C/I/T, kildeprioritet, administratoropsætning eller geometri ændres. SOURCE og øvrige tilbageholdte aktiveringer er adskilte; alle fem mål til 18. november består. Tidligere diagnostikafsnit er historik på den nu målte svarform.

## 27. oktober — prognosedelingens afslag får kun lukkede formkategorier

Den allerede afviste delingskontrol havde HTTP 200 og success=true, men dens tidligere lukkede rapport kunne ikke skelne et manglende errors-felt fra null eller en anden ikke-array-form. Den faktiske oprindelige feltform er fortsat ukendt. Den lokale kildeændring tilføjer alene faste formkategorier for errors og result i den eksisterende diagnostik; rå svar, beskeder, feltværdier, konti, værtsnavne, URL'er og tokens medtages ikke. De tidligere diagnostikfelter og højst otte numeriske fejlkoder bevares.

Hele API-accepten, den fulde domænekontrol og alle andre produktbytes uden for diagnostikfunktionen er byteuændrede. Manglende, null eller forkert errors-form normaliseres ikke til et gyldigt svar. Den normale cf→stop-kæde skal fortsat afvise før skrivning efter netop én læsning. Ingen endpointændring, genforsøg, Worker-installation eller adgangsudvidelse følger af diagnosen.

Hele det eksisterende normale workflowmål er faktisk kørt én gang på de samme to uændrede kodeejere og består 14/14 uden fejl, skip eller afbrydelse på 119967,172ms. Alle tidligere kontroller og de additive form-/stop-/privatlivsassertions er med. Dette er lokal kildeprøve, ikke bevis for Cloudflares faktiske nye svar, installeret Worker, offentlig forhåndsvisning eller Free-kapacitet. Præcis CI og kontrolleret ekstern levering er endnu ikke udført; ROOT koordinerer særskilt.

Ingen ny version, C/I/T, funktionel SQL, database, kontodata, vejrdata, scoreformel, kilder eller geometri. SOURCE/statistik og andre tilbageholdte aktiveringer forbliver særskilte. Gamle dokumentafsnit og røde kørsler bevares; faktisk Worker-/delingsaccept er fortsat uløst. Kun håndbogens kanoniske payload i den statiske installationskopi synkroniseres; ingen SQL installeres. Alle fem mål til 18. november består som åbne mål.

## 26. oktober — delingskontrol sammenført med gennemgået Pages-rettelse

Den afgrænsede prognosedelingsrettelse og den gennemgåede Pages-rettelse er samlet lokalt med den aktuelle installerede 588-rute. Begge forældres præcise kildekontroller har faktisk bestået; det kvalificerer ikke denne nye samlede head. Den eksisterende normale målprøve, dokumentkontroller og én præcis samlet kildekontrol skal fortsat bestå før sikker levering. Begge hele dokumenthistorikker og håndbogsændringer bevares; installationskopien følger den kanoniske håndbog uden anden SQL-ændring.

Ingen Worker er installeret af sammenføringen, og hverken prognosedelingens offentlige forhåndsvisning eller Free-kapacitet er bevist. Aktuel vejrhentning, den tidligere røde offentlige kontrol og næste leveringsvindue føres privat. Score, vejrdata, C/I/T, version og geometri ændres ikke; SOURCE og statistik aktiveres ikke. Ingen produktionsændring må ske under aktiv writer.

## 26. oktober — afgrænset gentagelse af et afvist offentligt filkald

- Kun HTTP 502/503/504 må genprøves på samme fil; højst tre ekstra forsøg samlet og højst tre i alt pr. fil.
- Hele pakkekontrollen og godkendte filer gentages ikke. Afbrudt svarlukning, fejl i indhold, adgang eller øvrige HTTP-svar afvises fortsat.
- Den normale samlede Pages-målprøve består lokalt; præcis CI og offentlig afslutning er åbne. Det allerede observerede 503-forløb ommærkes ikke som grønt.

Ingen ny version, C/I/T, SQL, vejr- eller scorerettelse. Se DEC-0194 og håndbog 89.270.

## 26. oktober — lokal aktuel installed-only-rute, uændret 4.0.588

- Reproduceret det konkrete gamle 586-bindingskrav ved normal kode-only på installeret 588; samme fejlklasse i 585 og de efterfølgende origin-planer håndteres samlet.
- Vælg den udstedte aktuelle C/I/T-familie med alle opgraderinger slået fra. Kræv tom plan, faktisk installeret historie og database-/schema2-genlæsning uden SQL-apply.
- Kræv autentificeret current-runtime, ingen automatisk historisk fallback og B før S. Gamle førskrivningsplaner og afslag bevares.
- Hele normale kaldermål består lokalt med 39 tilfælde. Præcis kilde-CI, sikker levering og offentlig effekt udestår; SOURCE589 får ikke implicit adgang.

Ingen ny version, modelbinding, gammel SQL, scoreformel, kildeprioritet eller geometri. Se håndbog 89.272 og DEC-0148-tillæg; detaljeret driftsevidens føres privat.

## 26. oktober — afgrænset ventetid ved offentliggørelse, uændret 4.0.588

- Lokal rettelse: vent kun på hele det forseglede manifest i op til 121 forsøg med fem sekunders mellemrum, før én fuld uændret pakkekontrol gennemføres.
- Bevar alle digest-, envelope-, 210/673-, delivery- og browserkontroller. Samme dataset-ID eller et delvist match giver ingen adgang; øvrige filafvigelser afvises straks.
- Normal rød/grøn reproduktion og hele den eksisterende Pages-målprøve består lokalt. Præcis kildekontrol og levering udestår; ingen versions-, model-, SQL-, vejr- eller scorerettelse følger med.

En senere offentlig fuldkontrol af det tidligere target ændrer ikke den røde GitHub-kørsel eller dens manglende centrale reseal. Den oprindelige HTTP-respons mangler, så cacheforklaringen er ikke historisk bevist. Håndbog 89.270 og DEC-0194-tillæg beskriver afgrænsningen.

## 26. oktober — offentlig 588 og afgrænset kontrol af prognosedeling

588 er faktisk offentliggjort med de bevarede vejrdata; det er ikke bevis for fuld ny leverandørdækning. Den almindelige vejrhentning og den separate SOURCE-kvalifikation følges i det private checkpoint. Ingen produktionsændring må ske under aktiv writer, og alle fem mål til 18. november består.

Prognosedelingens første kontrollerede installation stoppede før skrivning i Cloudflares svarkontrol. HTTP200 alene er ikke API-succes, og den oprindelige konvoluts årsag er ukendt. Den lokale rettelse bruger den dokumenterede ufiltrerede kontoliste, kontrollerer alle domæneposter og afviser fortsat ethvert domæne på den præcise Worker, også i et andet miljø. Kun faste svarkategorier og højst otte numeriske fejlkoder bevares ved samme stop; rå svar, beskeder og kontodata offentliggøres ikke. Alle øvrige skrive-, kapacitets- og adgangsgrænser består.

Den normale syntetiske prøve skal bruge de to præcise hjælpefunktioner uden deres moduleksport i sin eksisterende VM; produktkoden og afvisningskontrollen lempes ikke. Præcis samlet kildekontrol, sikker installation, offentlig forhåndsvisning og målt Free-forbrug er fortsat åbne. Ingen ny version, modelbinding, SQL, vejrdata, scoreformel, adminpunkter, geometri, tjeneste ud over den allerede godkendte Worker eller automatisk genforsøg følger af denne kildeændring. Håndbog 89.268 præciserer leveringsgrænsen; ældre dateret afventningsstatus er historik på de konkret afsluttede punkter.

## 25. oktober — klientkode er ikke privat vejrdata; central profil læses som et par

Den seneste almindelige vejrhentning nåede leverandører, beregning og gemning af beskyttet B/S. Pages blev derefter afvist alene på navnene på to nye, normale JavaScript-klienter til administratorens statistikvisning. Den eksisterende navnekontrol må ikke forveksle offentlig programkode med privat rapportindhold. En særskilt administrator-synkronisering havde desuden afvist den aktive centrale profil mod den nyere lokale skabelon før den operationelle aktivering.

Den afgrænsede lokale efterfølger tillader kun de to præcise klientstier, når hver er en regulær fil med de fulde, uændrede bytes fra den aktuelle kilde. Alle andre private navne, JSON-referencer, symlinks, afvigende klientbytes og private payload-fingeraftryk kontrolleres fortsat. Administrator-synkronisering skal genbruge den eksisterende strenge resolver på et frisk, samlet læst operation/profil-par; skabelonen valideres stadig lokalt, og generisk synkronisering skriver aldrig nogen af de to aktiveringsdokumenter.

Dette er lokal fejlrettelse, ikke offentlig levering eller dokumenteret genoptagelse. De normale målprøver, præcis samlet kildekontrol og sikker genbrug af den faktisk nyeste gemte beregning skal fortsat bestå. Bevar allerede offentliggjorte data, originaler, modelbinding, SQL, scoreformel, kildeprioritet og geometri. SOURCE, statistikfrigivelse og automatisk sletning aktiveres ikke. Aktuel cron-/kørselsstatus og genoptagelsesidentiteter føres kun i privat checkpoint; ældre statusfronter er historik på de konkret erstattede punkter.

## 25. oktober — søgemåden følger den delte score

Den lokale prognosedelingsrettelse medtager nu strand eller waders i både den statiske forhåndsvisnings beskrivelse og den synlige delingsside på dansk, tysk og engelsk. Tidspunkt, sted og score må ikke læses uden søgemåden. Den eksisterende håndbog 89.268 kræver allerede denne sammenhæng og er fortsat gældende.

Rettelsen ændrer kun den fælles beskrivelsestekst. De seks normale sprog-/søgemådetilfælde kontrollerer nu både OG-beskrivelsen og den synlige tekst; alle tidligere assertions bevares. Hele den normale tidsskyder-/delingsprøve består lokalt med 129 tilfælde på den faktiske 588-kilde uden netkald. Score, datoformat uden tidszonesuffiks, URL, kildekontrol, udløb, logo og manglende-data-adfærd er uændrede.

Det er lokal kilde- og testfremdrift, ikke en installeret Worker eller bevis for Facebook-forhåndsvisning, indlæsningshastighed eller Free-kapacitet. Disse faktiske leveringskrav er fortsat åbne; ingen database, billedlager, ny vejrhentning eller produktionsændring følger af tekstrettelsen. P0 og den aktuelle almindelige vejrhentning har førsteprioritet. Den præcise kilde skal kvalificeres før sikker levering.

## 25. oktober — varig privat Fur-rapport uden ekstra vejrhentning

Den lokale runtimeaudit udvides med en afgrænset Fur-rapport på de samme 118 forventede timer. Den bruger de allerede indlæste data og den eksisterende private rapportvej; ingen ny workflowfil, leverandørhentning, stor pakkegenlæsning eller upload indføres. Kun observeret tilstedeværelse og faste hashes medtages. Manglende eller ugyldige observationer er UNKNOWN/null, ikke opfundne mangler eller værdier.

Den normale målprøve for 210/673 består, inklusive de gamle assertions, uændrede fejl/status/optællinger, ingen ændring af input samt uændret offentlig startup/details. De syv bindingsforbrugere er fortsat synkroniserede. Det er lokal evidens, ikke præcis kilde-CI eller faktisk rapport fra en ny almindelig generation.

Rapporten ændrer ikke routing, kildeprioritet, scoreformel, geometri, C/I/T, SQL eller nogen acceptgrænse. Den beviser ikke T+3, national køprioritet eller årsagen i en gammel kørsel og afslutter ikke Fur-opgaven. Offentlig levering og kontrol af en faktisk ny generations rapport er fortsat åbne. P0-vejrhentningen har førsteprioritet; aktuelle kørsler og næste trin står i det private checkpoint. Ældre daterede fronter bevares som historik.

## 25. oktober — normal indgang ved assistentens senere vejrtime

Den seneste almindelige kørsel stoppede før leverandører, fordi assistentovergangens kontrol krævede navnet på den ældre top-level-indgang. GitHub bevarer den faktiske top-level-kalders identitet i genbrugte workflows; den nyere almindelige indgang var derfor ikke et ugyldigt kald. En målrettet prøve gennem den faktiske select-kalder har reproduceret præcis fejlen.

Kun den aktive 587→588-familie får en særskilt kontrol for de to eksisterende almindelige indgange. Hovedgren, event, forsøg, commitformat, operation og alle afslag på blandede genoptagelses-/nulstillings-/kode-only-modes bevares. Den historiske 586→587-kontrol er uændret. Identiteten omskrives ikke, og gammel original- eller målvalidering springes ikke over. Den samme aktive kontrol bruges ved select, prepare og installation af arbejdsvisningen.

Den nye målprøve er rød før og grøn efter rettelsen; hele den normale kalderprøve består med 32 prøver uden skip. Den installerede 588-binding skal ikke geninstalleres. Offentlig vejr-/assistentvirkning og normal efterfølger er fortsat åbne, indtil den præcise kildekontrol og faktiske levering er gennemført. Senest gyldige offentlige 587-data bevares. Ingen ny version, SQL, C/I/T, scoreformel, kildeprioritet, administratorpunkter eller geometri; SOURCE, statistik og automatisk retention forbliver inaktive. Aktuelle kørselstal og evidens står i privat checkpoint. Ældre statusfronter er historiske på disse konkrete punkter.

## 25. oktober — samme manuelle tur skal genforsøges uden ændrede originaler

Den normale manuelle indsendelse kunne ved samme tur-ID danne et nyt indsendelsestidspunkt og ændre registreringen ved genforsøg. Fejlen er reproduceret i de faktiske normale kaldere. Rettelsen genbruger den fulde oprindelige registrering, kræver samme ejer og uændret indhold og afviser en modstridende kø før skrivning eller transport. Et allerede sendt forsøg kræver stadig en frisk normal serverkvittering; et ukendt udfald kaldes ikke gemt. Ny konto efter afventning afvises fortsat.

Den afgrænsede rettelse og seks regressioner er sammenført med brugerdata-/delingskilden. Hele den normale uploadprøve består lokalt med alle tidligere tilfælde bevaret. Den ændrer ikke C98/I97/T12, SQL, score, kildeprioritet, geometri, statistik eller retention. Det er ikke hosted accept eller offentlig levering: den samlede præcise sluthead og det normale leveringsforløb skal stadig bestå. Den private frivillige ratingpakke indgår ikke.

## 25. oktober — lokal sammenføring af brugerdata, prognosedeling og udstedt 588

Den normale adgangs-/eksportprøve havde en historisk 587-forventning til dashboardets importversioner. Den samlede kilde har 588-importer; produktet skal ikke ændres tilbage for at bestå prøven. En præcis ydre testvisning kræver hele den aktuelle fil, ændrer kun de tyve importversioner og versionsliteralen og genfinder derefter hele den uændrede 719-fil. Ændret import, versionsliteral eller renderkrop afvises; den faktiske aktuelle fil bruges stadig til rendering. Alle tidligere inverse kontroller bevares. De berørte lokale adgangs-/eksport- og klient-/Edge-prøver består, men den samlede kilde kræver fortsat egen præcis GitHub-kontrol og sikker levering.

Den kvalificerede 719-forælder er lokalt sammenført med den særskilt udstedte 588-kilde. Begge dokumenthistorikker og produktfunktioner bevares; browserimporterne følger 588 uden ændring af den udstedte modelbinding eller migrationerne. Dette er ikke kvalifikation af den samlede head, installation eller offentlig levering. Offentlig 587 er nået, og det numeriske strømmål er lukket; fire hovedområder er fortsat åbne. Statistik, automatisk sletning og SOURCE forbliver inaktive. De private rating- og same-ID-kandidater indgår ikke. Ældre daterede statusafsnit nedenfor bevares som historik.

## 25. oktober — lokal sammenføring af kvalificeret brugerdata-/delingskilde og P0-originalgrænse

Den ægte, præcist kildekvalificerede PR719-forælder er nu lokalt sammenført med P0-rettelsen, der skelner original B fra assistentens arbejdsdata. Forælderens beståede kontrol er ikke kvalifikation af denne slutkomposition; dens normale samlede kontrol og sikre levering skal fortsat gennemføres. Begge daterede dokumenthistorikker nedenfor bevares uændrede.

Sammenføringen udsteder hverken ny version, SQL eller modelbinding og ændrer ikke geodata eller produktion. Den særskilte 587-databaseovergang er faktisk installeret og genlæst; det er ikke offentlig Edge-/Pages-levering. Mål 1 om den numeriske strømrettelse er lukket; de fire øvrige hovedområder er åbne. Offentlig I97 afventer fortsat normal P0-vejrhentning og offentlig kontrol. Statistik, automatisk retention og SOURCE forbliver OFF. Ældre modstridende afventninger nedenfor er historik, ikke den aktuelle leveringsstatus.

## 25. oktober — præcis workflowprøve for brugerdata og versionsbundne browserprøver

Den lokale brugerdata-kilde retter et påvist orakelgab: den aktuelle 006-/eksport-workflowfil genkendes på hele sin hash og føres gennem entydige inverse ændringer tilbage til den uændrede historiske workflowkontrol. Ændrede installationsflag, myndighed, eksportkalder, frister og samtidighed afvises fortsat. Produktworkflowet og dets sikkerhedsgrænser ændres ikke for at få prøven grøn.

Rapportens normale browserprøve læser nu releaseversionen fra package.json til de samme otte eksplicitte importkontroller. Alle eksisterende VM-, adgangs-, kontoskift- og racekontroller bevares; det er ikke bevis for installeret statistik eller offentlig rapport. Slutkilden skal fortsat bestå sin normale kontrol før levering. Den numeriske strømrettelse er særskilt produktionsverificeret; de fire øvrige hovedområder er åbne. 587-installation og den efterfølgende offentlige generation er stadig udestående, og SOURCE samt statistik og automatisk sletning forbliver inaktive.

## Ikke udgivet — fælles brugerdata-/delingskilde med checkpointrettelser

- Bevarer begge ægte Git-historikker, begge rettede checkpointdestinationer, hele destinationsregressionen og alle tidligere dokumentafsnit.
- Bevarer hele brugerdata-/delingskoden og alle 66 Supabase-migrationer uden ny version, model-/SQL-udstedelse eller produktionsændring.
- Den tidligere brugerdata-/delingskilde har bestået sin samlede kontrol; den nye komposition kræver sin egen normale kvalifikation. Offentlig I97 og de særskilte leveringskrav kommer fortsat før brugerdata-/Worker-/UI-levering.

## Ikke udgivet — ægte fælles kandidat uden nyt model- eller SQL-delta

- Den isolerede app-/assistentprøve medtager appens egne delings-livstidsbindinger. Den rigtige oprydning, nulstilling, fejlkast og alle tidligere kontroludsagn bevares; produktkoden ændres ikke af testrettelsen.
- Sammenfører de to 587-forløb med hele disjunkte kodeejere og begge dokumenthistorikker. Model, geodata, gamle migrationer og almindelig vejrlevering bevares; ingen ny version eller aktivering.
- Kvalifikation af den præcise slutkilde er påkrævet. Ældre målprøver og Node-læsning på 586 er ikke bevis for den nye samlede kandidat eller hosted Free-drift; den genuine 587-bundle er 141,04 KiB.
- Bevarer statistik-OFF, offentligt uudstedt rapport og inaktiv automatisk sletning. Fund/ikke-fund ommærkes ikke til oplevet turkvalitet. Alle fem hovedmål og de faktiske leveringskrav består.

## Ikke udgivet — offentlig prognosedeling på særskilt Free-Worker

- Forbereder deling af den faktisk viste zone, time, søgemåde og sprog via den faste adresse til ravradar-prognosedeling. Brugeren vælger selv destination og opslagstekst; der deles ikke en nyberegnet eller brugerbestemt score.
- Genbruger den eksisterende offentlige datalæser og dens kontrol af størrelse, kontrolsum, modelbinding og udløb. Den tynde Worker-indgang og konfiguration har ingen database, billedlager, KV/R2, assets-binding, egne DNS-ruter, cron eller secrets.
- Ejerens nye godkendelse gælder kun denne ene Worker på den eksisterende Free-konto og workers.dev. Levering skal ske særskilt efter normal kildekontrol og uden ændring af det almindelige vejr-/Pages-workflow.
- 129 normale lokale tilfælde består. Lokal bundle er 140,75 KiB; en Node-læsning af rigtige offentlige data gav en korrekt forhåndsvisning. Det er ikke Worker-oprettelse, målt Free-kapacitet eller faktisk Facebook-kontrol. Disse leveringskrav er fortsat åbne. Ingen versions-, model- eller SQL-udstedelse. Se håndbog 89.268.

## 24. oktober — privat userdata-sammenføring med genuine 587 og P0

Den private 006-/ejerrapportkandidat er lokalt sammenført med genuine 587-kilden og de særskilt main-leverede P0-rettelser til DMI-køobservation og fair tidsandel. Dette er ikke præcis samlet kildekvalifikation, installation, aktiveret statistik eller offentlig rapport. Begge grenes fulde historik bevares; de daterede afventninger nedenfor om netop P0-main-leveringerne er historik.

4.0.587, C98/I97/T12, 66 gamle Supabase-migrationer, originale 004/005 og den særskilte 006-kandidats standard OFF-/plan-grænser bevares. De 29 faktisk beståede account-tilfælde er fortsat deres oprindelige bevis, ikke et nyt samlet PASS. Præcis samlet kilde-/nativekontrol, faktisk schema-/Workerinventory, kontrolleret OFF-installation/genlæsning og ejerens browseraccept er åbne. Ingen statistik- eller frigivelsesautoritet følger af sammenføringen. Kontinuerligt vejr og dækningsgrad er P0; alle fem mål er fortsat åbne.

## Ikke offentliggjort — assistentens spørgsmål, kalenderdag og nationale prognoser

- Retter de påviste kese-/ravkese-, funktions- og vindspørgsmål samt kalenderafgrænsning og læsning af den allerede beregnede nationale prognose. Hele inputtets emne-, sikkerheds- og privacygrænser bevares; scoremodel og leverandørdata ændres ikke.
- Styrker eksisterende fagligt kurateret viden om ravets overflade, sprækker og opbevaring på DA/DE/EN efter en faktisk, men kun delvist besvaret ekstern case. Modellen skal besvare alle understøttede led eller vise usikkerhed; dette promptkrav er ikke i sig selv et kvalitetsbevis.
- Normale afgrænsede mål består lokalt. Den nødvendige originalbevarende 587→588-port og lokale 4.0.588-binding med append-only migration er udstedt. Præcis samlet kilde-/databasekontrol, installation og offentlig accept er åbne. Ingen ny offentlig release følger alene af den lokale rettelse.

## Ikke offentliggjort — Sådan virker RavRadar og ravkese i Grundbogen

Ejeren har godkendt det nye afsnit Sådan virker RavRadar mellem MobilePay-støtte og kontakt på Om-siden. Det forklarer den eksisterende score og dens usikkerhed på dansk, tysk og engelsk. Strømfiguren viser retning ved 8 centimeter hvert sekund, ikke RavScore-point; den ændrer ingen vejrdata eller model. Den godkendte forklaring om vindens betydning for udsynet med en ravlygte er bevaret. Eksisterende kontakt, støtte, sprogvalg og tilbagefunktion bevares, og Om-sidens nye filer får en særskilt cachekæde.

Den danske Grundbog bruger ravkese i de to sætninger om redskabet ved revlerne og i vandkanten. HTML-fallback og dansk runtime-tekst følges ad; tysk, engelsk og faglige regler ændres ikke. De tre præcise gamle testforventninger er tilpasset den godkendte klient uden assistentproduktændring. Dette er en samlet lokal kildeforberedelse oven på offentligt leveret 4.0.587, ikke en allerede offentliggjort tekstændring eller ny version, modelbinding eller SQL.

## 25. oktober — original B-kontrol adskilt fra assistentens arbejdsdata

Den efterfølgende kildekontrol fandt to gamle testlæserforventninger til plannerens førbillede. De bruger nu den allerede gennemgåede, strenge hele P0-inverse før de uændrede historiske orakler; den faktiske nye destrukturering kontrolleres direkte. Gamle kontrolsummer, assertions og mutationsafslag bevares. Dette er kun testkompatibilitet, ikke en ny produkt-, model-, SQL- eller håndbogsændring.

Den afgrænsede 587-rettelse bevarer originalpakkens egen conditions-kontrolsum i raw-retentionens B-grænse. Den afledte arbejdskopis sti og kontrolsum samt den faktisk installerede arbejds-S-generation bevares særskilt. Begge kildeled kontrolleres fortsat; Python-grænsen lempes ikke. Ingen ændring af vejrdata, scoreformel, modelbinding, gamle migrationer, kildeprioritet eller geometri. Præcis kildekontrol og en ny almindelig vejrgenerations offentlige effekt er fortsat særskilte krav.

## Ikke udgivet — korrekt checkpointdestination før assistentbinding på 4.0.587

- Retter de midlertidige scorecheckpointstier både før SQL og i den efterfølgende almindelige vejrhentnings overgang til den dedikerede cachesti, som den uændrede normale læser kræver.
- Tilføjer én regression gennem den ægte frosne 586-læser og begge kalderes faktiske destinationskonstruktioner: tidligere stier afvises før requester; rettede stier når requester uden at skrive data.
- Bevarer afgrænset fejlaflæsning, alle tidligere hele importvarianter, modelbindinger, SQL, originaler og sikkerhedskontroller. Lokal reproduktion/rettelse er ikke bevis for installation eller fungerende offentlig assistent.

## Ikke udgivet — fair tidsandel til første kritiske havmodel på 4.0.586

- Erstatter første kritiske havmodels faste ottefilersstop med den normale filgrænse og samme tidsfordeling, som allerede beskytter de øvrige ventende familier.
- Bevarer normal enkeltpassage, vedligeholdelsesgrænse, autentificeret engangsstart, samlet budget og kontroller før hver fil.
- Den normale kildeprøve får ét nyt tilfælde i sin eksisterende kalder. Lokal målprøve består; samlet kildekontrol, levering og målt effekt afventer. Det fælles bytebudget er fortsat en begrænsning.


## Ikke udgivet — afgrænset DMI-køobservation på 4.0.586

- Tilføjer `firstTurnOrder` med klassifikationsprioritet, faste årsagskategorier, faktisk køplacering og korrekt startmarkør pr. samling.
- Bevarer første observation gennem senere omplanlægning uden at ændre kø, kildeadgang, budgetter eller tal.
- Leverer ingen scalar-plan eller prioriteringsændring. Lokal målprøve består; præcis samlet kildekontrol og faktisk driftsobservation afventer.


## Ikke udgivet — privat ejeroversigt for afsluttede månedsrapporter, uændret 4.0.587

- Gemmer en korrekt afsluttet rapport under dens faktiske lukkede måned, også når et ældre job afsluttes senere. Bevarer originalbinding, frisk samtykke-/slettekontrol, sidste VERIFY og insert-only genlæsning.
- Tilføjer frisk beskyttet ejeroversigt og en læsbar tabel med de eksisterende 40 støjede celler i 20 rækker. Viser faktisk måned og fund/ikke-fund; ingen enkeltdata, ny estimator, summation eller automatisk RavScore-ændring.
- Bevarer kontoskift-/logoutafslag, aktuelle full_admin-rettigheder, ingen ældre fallback, OFF/default-plan og den gennemgåede 006-installationsarm.
- Hele normale account-callers består lokalt med 29/0/0; browsermiljø og transport er syntetiske. Installation, faktisk hosted browser, Free-kapacitet, anonymitet og tilladt statistikfrigivelse er fortsat åbne. Ingen ny version, modelbinding eller SQL-udstedelse.

## Ikke udgivet — oprindelig modelbinding i statistikjob, uændret 4.0.587

- Bevarer et gemt statistikjobs fulde oprindelige modelgrundlag gennem programopdateringer, alle kvitteringer og sidste genlæsning. Kun serverens faktiske jobvalg giver adgang; nyeste statistikvalg og sletning kontrolleres fortsat. Ukendte gamle hashes bevares og afvises.
- Forbereder særskilt 006-installation med eksplicit false-default tilladelse, eksakt kontrol0-schema, faktisk Worker-OFF, engangsintention, stop ved ukendt skriveudfald og præcis genlæsning. 004/005, deres data og privacybudgetter bevares.
- Retter fælles modullæsers forveksling af Array.from i deklarationseksport med re-export. Indlejrede imports og alle ukendte-/dynamiske afslag består; DP-koden ændres ikke.
- Hele normale account-callers består lokalt med 28/0/0, inklusive rollover og Workerindsamling. Tre normale model-/bindingschecks består; ingen ny version, C/I/T eller RavScore-SQL-binding udstedes.
- Synkroniserer håndbogens eksisterende 89.260 og dens statiske installationskopi uden ændring af SQL-definitioner. Præcis ny CI, faktisk installation, hosted kapacitet, anonym statistik og offentlig effekt er ikke gennemført. Aggregate og automatisk retention aktiveres ikke.

## 24. oktober — lokal 587-sammenføring med den leverede DMI-kilde

DMI-rettelsen er præcist kildekvalificeret og merget særskilt på den installerede 586-familie. Den senest afsluttede naturlige vejrhentning er offentligt verificeret; den næste almindelige kørsel er ved denne lokale sammenføring fortsat i DMI-arbejdet. Det er ikke offentlig 587, bevist fuld dækning eller en afsluttet assistentlevering. Kontinuerligt vejr og alle forventede timer/zoners dækning har fortsat førsteprioritet; ingen produktionsændring må ske under den aktive writer.

Den særskilte 587-kandidat har bestået sin præcise kildekontrol. Den nye lokale kombination kræver sit eget samlede bevis; den tidligere afbrudte 587+DMI-kontrol er ikke et helt PASS. Alle produktblade, udstedte modelbindinger, migrationsfiler og den eksisterende SQL uden for håndbogsliteralen bevares. Assistentens håndbogsafsnit 89.265 og stabile ID er uændrede; det særskilte DMI-afsnit har 89.267. Begge dokumenthistorikker nedenfor bevares. Installation, hosted AI og faktisk 587-virkning er åbne; alle fem hovedmål er åbne til 18. november 2026.

## Ikke udgivet — afgrænset DMI-cacheopfølgning på 4.0.586

- Bevarer bedre allerede kvalificerede strømvindere uden at afvise en ellers fuldt gennemgået marin DMI-fil alene på nul numeriske ændringer.
- Kræver stadig officiel filidentitet, parser/signatur, faktisk targetregister, udfaldsbevis, samplingkvittering og faktiske tuple-/originalbeviser ved normal gemning, ledger og genoptagelse. Scalar-support, WAM og ikke-marine grene ændres ikke.
- Overfører kun de tre gennemgåede DMI-/testblade; assistent587, modelbindinger, SQL, version, scoreformel, geometri og kildeprioritet er uændrede. Normal lokal målprøve består; egen præcis kilde-/native-kontrol og faktisk vejr-/cacheeffekt er åbne.
- Registrerer faktisk offentlig almindelig levering og genaktiveret uændret cron, uden at forveksle nul tab på fælles timer med fuld ny prognosehale.

## 23. oktober — DMI-filer med gyldige, uændrede strømvindere

- Lokalt rettet marine DMI-filer med fuldt gennemgået input og uændrede, allerede kvalificerede bedre strømvindere gennem main, gemning, fælles kildekontrol, ledger og genoptagelse.
- Tilføjet én normal navngiven regression uden at erstatte de gamle seks cases. Model-/bindingskontrol består; de tre persistente kontrakthashes og udstedt SQL er uændrede. Ny præcis CI/nativekontrol og faktisk produktionseffekt står åbne; daterede P0-/587-statusudsagn nedenfor er historik.

## 23. oktober — privat dokumentunion for P0 og 587; ingen ny levering

Denne private forberedelse bevarer begge grenes hele dokumenthistorik. Den uændrede 664a-assistentkandidat er særskilt præcist kildekvalificeret; det er ikke kvalifikation af den nye sammenføring eller en installeret 587. P0s seneste faktiske genoptagelse stoppede på proceshukommelse før ny B/S og offentlig levering. Den efterfølgende P0-kildekontrol og den operative status føres i ROOTs private checkpoint; denne pakke udleder ikke et nyt resultat. Faktisk P0-levering og almindelig efterfølger skal fortsat komme før kontrolleret 587-installation og hosted AI. Alle fem hovedmål er åbne. Ingen ny modelbinding, SQL-udstedelse, drift eller aktivering følger af dokumentunionen. Ældre modstridende ventestatus nedenfor bevares som dateret historik.

## Ikke udgivet — frigiv afsluttede arbejdsforløb før offentlig eksport

- Afgrænser den seneste faktiske beregningsfejl til Node/V8-hukommelse efter national originalattestering, før offentlig runtime; ikke en deploy- eller DMI-værdifejl.
- Frigiver lokalt to komponent-/scoreejere efter deres sidste vellykkede awaitede grænse. Ingen original, map, historik, score eller delt outputværdi ændres. Model, SQL, heapgrænse, kildeprioritet og geometri bevares.
- Normalt lokalt mål består med 18 tilfælde og bevarede hele historiske kildeorakler. Normal modelbygger og alle tre private kompatibilitetskontrakter er uændrede. Samlet kildekontrol, faktisk kapacitet og ny offentlig generation med almindelig efterfølger er stadig nødvendige. Den tidligere tretten-strømpars no-loss er ikke nået i det fejlede forsøg og er ikke frikendt. Ingen ny version.

- Indpasser lokalt kun den senest gemte præcise fremdrift i samme arkiv og mål-time, med bevaret ældre adgang. Hele key, autentificeret GCM, originalgrundlag og faktisk DMI-genbrug kræves stadig; ingen vilkårlig cache, ny start, større budgetter eller genbrug af ikke-gemt beregning. Wrapperens otte tilfælde består. Workflowmålets 56 PASS/ét eksisterende Windows-spring er ikke et grønt mål: en efterfølgende asynkron Git-læsning ramte en lokal stigrænse. Samme objektlæsning består med midlertidig longpaths; præcis Linux-kontrol afventer.
- Retter lokalt det særskilt beviste CP-stop før netværk ved sen genoptagelse: oprindeligt H0 bevares, nye uforanderlige anskaffelsesvidner får egen faktisk reference og requestgrænse, og positiv donorcertificering sker før uændret filtrering af den negative H0-journal. Reelle anskaffelses-/model-/shadow-/donortider bevares; sen afledt stage er ærligt IN_PROGRESS, aldrig tilbagedateret READY/OPERATIONAL_COMPLETE.
- Normale lokale source-stage/pilot/journal/dataset/challenge-mål består efter ægte CLI-RED mod uændret forgænger, med fresh bytebevarelse ved samme hashseed, replay, refresh og downstream-kontrol. To gamle prøvekonflikter er særskilt reproduceret mod forgængeren, uden ændring eller waiver. Dette er ikke præcis samlet Linux-kontrol, hosted CP-hentning eller bevis for dækning af de tretten tidligere tabspar. Firetimersgrænse, kildeprioritet, validatorer og no-loss bevares.

## 23. oktober — privat sammenføring af P0 og 587; samlet kvalifikation er åben

P0-genoptagelsen og den udstedte 587-assistentkandidat forberedes til én kildeintegration, men er to adskilte evidensforløb. Den tidligere P0-beregning standsede på tretten strømtimer i no-loss uden ny B/S eller offentlig levering. 587s senere source17-stop skyldtes et historisk testorakel for seneste migration; den præcise lokale rettelse består, mens samlet kvalifikation af den nye komposition stadig mangler. Gamle native- og lokalresultater ommærkes ikke til dette bevis. P0s faktiske genoptagelse/offentlige levering og almindelige efterfølger skal være dokumenteret før den kontrollerede 587-installation og hosted AI-kontrol. Ingen nye modelbindinger, SQL-udstedelse eller aktivering af SOURCE, statistik eller retention følger af sammenføringen.

## Ikke udgivet — samme strømstart genoptages uden gamle strømdonorer

- Retter et faktisk observeret lokalt otteforsøgsstop hos førende DMI-strøm alene efter ægte autentificeret opstart; det eksisterende katalogloft og alle tids-, byte-, proces- og reservegrænser bevares. Almindelige kørsler ændres ikke. Dette beviser ikke hele årsagen til de tretten strømtimer, som no-loss afviste efter første beregning.
- Forbereder samme arkiv, samme oprindelige mål-time og præcist krypteret leverandørcheckpoint uden ny nulstilling eller tavs cachemiss-fallback. Hele gamle originalpakke valideres, men netop gamle CP-/OM-strømdonorer genindføres ikke i aktiv union; øvrige komponenter og nye data bevares.
- Privat normal prepare-capability/GCM/original-target-integration består; det er ikke produktionsarkivets genåbning. Retter også den påviste konflikt i kalder-scope på de fire fase-reserver. De faktiske kald består for begge cold- og begge epoch-måder uden at ændre budgetmodul, tidsgrænser eller almindelig drift.
- Bevarer normal beregning, kildeprioritet, originaler, historiske scorer, no-loss og fulde B/S-/Pages-kontroller. Ægte samlet integration, præcis CI, offentlig levering og almindelig efterfølger er endnu ikke afsluttet. Ingen ny version, model, SQL, kystpunkter eller geometri.

## 23. oktober — præcis rettelse af assistentovergangens testopsætning

- Den samlede 587-kildekontrol bestod native PostgreSQL, men fandt én reproduceret testfejl: VM-opsætningen manglede det normale `assistant-later-h0-source.outputs.required`. Produktets eksisterende selector leverer dette output; der ændres ingen workflow- eller runtimekode for at tilpasse testen.
- Den ene berørte normale prøve består med faktisk Node22 efter fixturrettelsen. Tidligere hele workflow-inverser og ændringsafslag bevares; senere assistentvej, tomme output og kandidatveje kontrolleres særskilt. Ny samlet kontrol på den præcise rettede head og offentlig 587-levering er fortsat åbne.
- P0707 er siden faktisk kildekvalificeret og merget; første faktiske nye vejrpakke, almindelig efterfølger og reel dækning er særskilte produktionskrav. Ingen ny version, modelbinding, SQL, kildeprioritet, geometri eller scoreformel ændres af denne testrettelse.

## 23. oktober — inaktiv privat PLAN-diagnostik, ikke en årsagsrettelse

Det faktiske skrivefri PLAN-forsøg39873339236/1 fejlede; den konkrete årsag er UKENDT. Den private sammenføring tilføjer kun otte faste deltrinsnavne før de otte eksisterende PLAN-kald og én additiv normal kildeprøve. Ingen underliggende kald, kvote, SQL, sikkerhedsgrænse, genkørsel eller produktionsskrivning ændres; intet mål er kørt her. 004/005, statistik, SOURCE og automatisk retention aktiveres ikke af denne forberedelse. Første fejlevidens og alle eksisterende005-/587-prøver bevares.

## 4.0.587 — lokal kildekandidat, ikke offentligt leveret

- Samler de allerede gennemgåede lokale DA/DE/EN-assistentforbedringer: vandstand uden fundgaranti, sammenhængende forklaring af bevægelse ved bunden/mellem revler uden nyt opskyl og enkel identifikationsgrammatik fra eksisterende kontrolleret viden. Generel kystgren, aktuelle zonekrav, safety/private-afslag og ærlig usikkerhed bevares; ingen hosted AI-kvalitet påstås.
- Tilkobler den særskilte normale autentificerede 586-forgænger/prewrite og strengt senere almindelige H0-fortsættelse med hele schema2-originalbanken og original-/tal-/historikbevarelse. Generisk kode-only forbliver installed-only; ingen ny samme-H0-hændelse eller nulstilling.
- Faktisk lokal udstedelse: releasedAt 2026-10-22T18:14:03.047Z, C98/I97/T12, én ny append-only 20261022181403-SQL på 325.470 bytes, syv forbrugeres fixedpoint,65 gamle migrationer byteuændrede og geodata kun topversion.
- Sammenhængende lokalt to-filsmål 29 PASS/0 FAIL/0 SKIP og separat bindings-prewrite-mål 5 PASS/0 FAIL/0 SKIP er bestået. De er ikke ny native PostgreSQL, præcis 587-source-CI, ægte produktions-B/S, installation, offentlig vejrlevering eller hosted AI-bevis.
- P0/PR703, ny schema2-B/S/ordinaryfollower, lager-/økonomivalg, samlet kilde-/databasekvalifikation og kontrolleret offentlig levering er fortsat åbne. Offentlig version er senest verificeret som 4.0.586. Ingen SOURCE/statistik/retentionaktivering eller sletning følger med.

## Ikke udgivet — præcise prøvelæsere til den nye strømstart

- Retter fire reproducerede testlæserkonflikter fra første PR707-kontrol uden at ændre produktkoden: eksplicit almindelig `coldInputs=null`, aktuelt kalderudtag og præcis ydre zonehistorik-inverse før de uændrede historiske kildeorakler. Alle gamle assertions og manipulationsafslag bevares.
- Bestået native PostgreSQL er et delbevis; ny samlet præcis kildekontrol og faktisk vejrhentning/almindelig efterfølger mangler. Ingen ny version, modelbinding, SQL eller ændring af scoreformel, kilder, adminpunkter eller geometri.

## Kildeleveret — ni kilde-/testblade for færre gentagelser

- Samler de to tidligere gennemgåede nativefase-/Candidate-G-rettelser og den mindste lukkede test-only fixture-/inventarkorrektion: ni forskellige kode-/teststier. De oprindelige frozenpakker og historiske whole-oracles bevares; ingen ny produktmæssig genbrugsautoritet eller clean-head-waiver.
- Bevarer P0s fælles restore-mkdir, hele121-timers native-originalbank, RAW-/SAVE-krav, alle19 gamle audit-CLI-forløb og fulde positive210/673-/hash-/privacykrav. Ny kildekontrakt er28 trin med første nativefase faktisk udført og uploadet samt separat ægte slutproof.
- PR704 er kildeleveret efter faktisk bestået normal kontrol med alle28 trin, inklusive udført nativefase og slutproof; main er 7b6af21a. Gamle delbeviser og12PASS/2FAIL bevares som historik. Det dokumenterer ikke en ny vejrhentning, målt produktionsbesparelse eller løst P0-forløb; den nye strømstart kræver sin egen præcise kontrol og faktiske levering. Ingen ny version/model/SQL.

## Ikke udgivet — afgrænset ny strømhistorik med bevaret arkiv

- Færdiggør den eksisterende current-family-starts første targetgrænse og fysiske isolation af gamle strømindgange, inklusive gemt prognosebank. Øvrige vejrkomponenter, vandkildebank, autentiske originaler og offentliggjorte scorer bevares.
- Afviser ventende punktpromotion før arbejdsændringer og genlæser kun de bevarede gamle kopier, så en ny producents filer ikke fjernes. Bevarer alle øvrige vejrtimer i PART-banken og isolerer gammel strøm i private zone-samples; normale lagrings-/genlæsnings- og retentionprøver består. Faste fejlkoder bevares uden private fejltekster.
- Tilkobler eksisterende jobur og efterbehandlingsreserve uden længere leverandørbudgetter. Normale efterfølgerregler og offentlig no-loss er uændrede.
- Sammenførte målprøver og normal før/efterberegning af bindinger består lokalt; C/I/T, storage-ABI og udstedt SQL er uændrede. Samlet præcis CI, første faktiske opstart og almindelig efterfølger er ikke afsluttet.
- Fastholder Supabase Free og Cloudflare Free som krav med faktisk forbrugskontrol; lokal test eller komprimeringsgrad er ikke bevis for gratis drift.

## Ikke udgivet — fælles privat arbejdsmappe til præcis originalgenopretning

- Retter den reproducerede SETUP-forudsætning efter PR702: opretter ét eksklusivt privat audit-område før både checkpoint- og CURRENT586-grenen, med umask 077 og mode 0700; eksisterende sti eller symlink afvises.
- Fjerner kun den gamle grens dobbelte mkdir. Udvider det eksisterende workflowmål med begge grenes rækkefølge/ejerskab og en præcis additiv inverse; alle gamle hele workflowpins og sikkerhedsassertioner bevares.
- Første faktiske restore nåede ikke B/S, DMI-transport eller SAVE. Normal lokal auditorrepro har nul fjernkald. Det normale workflowmål er bestået med otte tilfælde. Samlet kildekontrol og faktisk genopretning er fortsat åbne; ingen model-, versions-, SQL- eller talændring.

## Ikke udgivet — samlet genopretning og bevarelse af strømoriginaler

- PR701 er faktisk native-/kildekvalificeret og merget. Den efterfølgende præcise prøve fandt ved første krævede original intet eksakt manifestmatch og intet observeret filnavneprefix. Prefix er aldrig adgang til en fil eller afkodning; der påstås ikke sletning eller fravær af alle originaler.
- Tilføjer en særskilt, som udgangspunkt inaktiv CURRENT B/S-plan til eksisterende præcise originaltransport. Den faktiske fejlkørsel får ikke et opdigtet fremdriftscheckpoint. Eksisterende transport, supervisor, grænser og gamle scopes bevares.
- Holder autentificeret originalcapture og faktisk ny læsecapture adskilt. Eksplicit normal mode kræver identiske fulde bytes og øvrige capturefelter, normal CURRENT-afkodning og hel kilde-/tal-/alders-reprojektion. Strikt default bevares.
- Samler bankbevarelse for hele den gemte 121-timersprognose og fremadrettet historik, recordvis stage/genlæsning og samme tidsgrænse gennem den afsluttende kontrol. Original B/S, gamle tal og offentliggjort scorehistorik ændres ikke.
- Bevarer de validerede faktiske læsecaptures som almindelig RAW-eviktionsbeskyttelse efter arbejdsfilens installation og før demand gemmes. Afgrænsede normale regressionsmål består; faktisk RAW-SAVE og ny holdbar B/S er fortsat åbne.
- Kontrollerer fysisk ledig plads og filsystemets allokeringsenhed før præcis genopretning, inklusive midlertidige filer og manifestvækst inden for uændrede RAW-/downloadgrænser. Den eksisterende portable genopretningsprøve består med 52 tilfælde; det er ikke målt produktionsplads eller native Linux-bevis.
- Undgår gentagen genopbygning ved læsning af en allerede gemt originalbank, men kun for entydige normale data efter fuld originalvalidering og præcis kilde-/tal-/tids-/aldersbinding. Den gamle fulde vej bevares ved tvetydighed. Hele kodekprøven består med uændrede tidligere afslag; lokal tidsgevinst er målt, ikke national kapacitet.
- Den efterfølgende samlede lokale tætte strømprøve består faktisk med alle 673 × 121 gemte timer og efterfølgerens seks fremadrettede timer pr. del. Original B/S og tal bevares; projektionsgrænsen på 600 sekunder og alle bytegrænser er uændrede. Faktisk native RAW, femfamilieproduktion, præcis ny kildekontrol og offentlig levering er fortsat åbne.
- Afgrænsede lokale kontraktmål består. Den faktiske tætte nationale controller stoppede efter 494 af 673 dele ved sin eksisterende projektionsgrænse; den nåede ikke installation eller efterfølger. Gentaget arbejde og RAW-originalernes beskyttelse frem til holdbar B/S er åbne rettelser, ikke begrundelse for højere budget eller lempet kontrol. Tæt national kapacitet, fysisk ledig plads, faktisk originaltilgængelighed, præcis ny kildekontrol og normal offentlig effekt er fortsat åbne. Ingen ny SQL, modelbinding, scoreformel, kildeprioritet, geometri, nulstilling eller pruning.

## Ikke udgivet — afgrænset genopbygning af præcise strømoriginaler

- Retter kun den nye native wrapper-prøves input til den eksisterende elleve-felts capture-normalform. Rå manifestposter bevares, og et direkte ni-felts afslag tilføjes uden lempelse af produktkontrollen. Første kildekontrol er fejlet; korrigeret native Linux-kontrol og faktisk RAW-prøve er åbne.
- Den faktisk gennemførte diagnose afgrænser første afvisning til modelkørslens identitet, ikke punkt/gitter. Tællingen skelner endnu ikke forskellige tidsinstanter fra forskellig tidsstreng; ingen automatisk normalisering foretages.
- Forbereder en særskilt, som udgangspunkt frakoblet skrivefri prøve af de præcise egne RAW-captures gennem uændret normal decoder og fuld kilde-/tal-reprojektion. Prøven bruger den faktisk restaurerede cache, ikke en antaget cache fra det fejlede run. Ingen ny vejrhentning eller ekstern skrivning.
- Den lokale proof-only-udvidelse dækker både fremadrettet historik og alle 121 gemte prognosetimer, inklusive de sidste støttetimer. Normal pakning/genlæsning bevarer det gamle udgangspunkt og samtlige tal; en afledt arbejdsfil udgives ikke for original B. Gamle profiler og alle før-score-stop bevares.
- Eksakt RAW-tilgængelighed, faktisk native Linux-afkodning, samlet kildekontrol, national genopbygning og ny almindelig offentlig levering er fortsat åbne. Ingen ny version, C/I/T, SQL, scoreformel, kildeprioritet eller geometri udstedes her.

## Ikke udgivet — præcisering af den gennemførte originaldiagnose

- Første fejl-kystdel kan få en særskilt, værdifri metadataopgørelse over sine egne komplette filoplysninger. Manglende eller tvetydige oplysninger afvises samlet; RAW er fortsat ikke undersøgt. Hele det eksisterende post-H0-mål består lokalt med 23 prøver uden fejl eller skip. Det er årsagsundersøgelse, ikke en installeret vejrrettelse.

- Værdifri opdeling af wire-identitet og normale native-identitetsgrupper i den eksisterende faste CURRENT586-diagnose; overlappende kandidatforekomster er hverken unikke originaler eller en påstået enkeltårsag.
- Pilotens mål-fingerprint bruger nu den eksisterende normale Python-projektion frem for hele registrets JSON-hash. Lokal diagnose-/fingerprintkontrol og det bevarede kildeorakel består; almindelig vejrgenopretning, præcis ny samlet kontrol og offentlig effekt er fortsat åbne.
- Ingen ny version, modelbinding, SQL, kildeprioritet, scoreformel, geometri, originaladmission eller nulstilling.

## Ikke udgivet — afgrænset diagnose af aktuelt originalgrundlag

- 4.0.586 er faktisk kildekvalificeret, installeret og offentligt verificeret med samme gemte vejr. Den almindelige efterfølger fejler stadig før leverandører på manglende native-endepunktsbevis; intet nyt beregningscheckpoint eller deploy blev lavet.
- Forbereder en CURRENT-only-udvidelse af eksisterende saved-input-audit uden krypteret fremdrift, fordi den faktiske læser afviste genbrug med BASELINE_MISMATCH. Kun faste roller og originaltilgængelighed må rapporteres; ingen rå værdier, ny vejrhentning, produktionsadmission, SQL eller ændrede kilder/scorer. Det er ikke en færdig diagnose eller årsagsrettelse.
- Bevarer version 4.0.586, C96/I95/T12, tidligere udstedte originaler og alle normale stop. Cron er faktisk pauset. Ny kildekontrol, faktisk afgrænset måling, begrundet rettelse og ny almindelig offentlig levering er fortsat nødvendige.
- De tre eksisterende prøver af normal native-brug, helkildeorakel og autentificeret B-kalder består efter den delte kildeprojektion. Den nye snævre diagnoseprøve består efter rettelse af sin egen identitetssammenligning: kun originalens eksisterende identitetsfelter bruges, ikke hele timeregisteret. Normal originaladmission er uændret. Modelbundle og alle syv bindinger er kontrolleret uændrede; dette er endnu ikke en produktionsdiagnose eller vejrrettelse.

## Bevaret lokal udstedelseshistorik: 4.0.586-native-originalkontinuitet

- Bevarer den normalt byggede originalbank pr. PART sammen med præcis de samme 121 DMI-timer i versioneret schema2. Gammel schema1 læses uændret; manglende lagret selektionsbevis ommærkes ikke til fysisk originalfravær eller fabrikeret bevis.
- Bevarer nativeGridSampling-feltets præcise egen tilstedeværelse ved endepunktsmatch, som den normale rekonstruktion kræver. Den gamle original og den kvalificerede genfortolkning af samme original må ikke fejlagtigt blandes og afvises som numerisk konflikt.
- Planner og updater bruger en fælles autentificeret læser af B-pakkens to faste DMI-ledsagere. Mutable arbejdsfiler giver hverken original-B-autoritet, en ny scorekandidat eller undtagelse fra normal originalkontrol. Normal 585-samme-H0-metadataovergang og kontrolleret kode-only-workflow er lokalt tilkoblet; ingen installation udført.
- De normale regressionsfixtures følger nu de faktiske companion-/originalbank-input og bruger ægte frosne 584/585-fabrikker til gamle familiekrav. Manglende originaler prøves mod den tidligere native-kontrol, mens ændrede kildeidentiteter fortsat prøves mod den præcise grid-kontrol. Gamle positive assertions, guards og 55s-CAS-krav bevares; ingen produktkode, modelbinding eller SQL ændres af denne testsynkronisering. En målrettet oprydningsaudit giver ikke grundlag for at fjerne de normale original-/sikkerhedstests.
- Hele continuity-målet, syv gamle originalbevisprøver, to entrypoint- og to plannerprøver består lokalt. Én national syntetisk strømkomponentprøve består med 673×121 rækker, 596.790 ms, maxRSS 1.405.552 KiB, 452.782.914 rå / 34.156.315 komprimerede bytes. Det er ikke hele femfamiliepakken, remote B, native PostgreSQL, præcis CI, installation eller offentligt vejr.
- Den faktisk gennemgåede fysiske graf efter tilkobling er C96/I95/T12: tre ægte 585-autentifikationsinput indgår og otte controllere ligger udenfor, uden nye inventarundtagelser. Version 4.0.586, C96/I95/T12 og én normal append-only SQL er lokalt udstedt med releasedAt 2026-10-21T15:05:07.445Z; de præcise felter/hashes står i den aktuelle IMPLEMENTATION_STATUS. Alle 64 tidligere SQL-originaler er byteuændrede, og de to geodatadiffs ændrer kun topversionen. Gamle numeriske værdier, SQL, kildeprioritet, admin/geometri og alle no-loss-/stopkrav bevares.
- Efter lokal udstedelse består den normale caller med fem PASS uden skip, native-evidensmålet med seks PASS og den rå workflowkontrol med tre PASS; de fire uændrede snævre orakelmål genbruges. Native-evidensmålet er ikke en faktisk native PostgreSQL-kørsel. Normal fixedpoint og synk af syv forbrugere består lokalt; den fulde CLI-/native-PG-/præcise CI-kæde, installation og offentlig levering er fortsat åbne.
- Sidste verificerede almindelige offentlige levering er 39520623069/1 den 21. oktober kl. 05.39 dansk tid, allerede med retentionguard. 39608743697/1 stoppede før leverandører på manglende valgt endepunktsbevis blandt leverede kontekster. Ingen ny offentlig effekt eller skyld hos DMI/revision/strømpilen hævdes. Cronstatus er UKENDT; SOURCE, statistik og automatisk retention er inaktive, og alle fem mål er åbne til 18. november 2026.

## 21. oktober — afgrænset fejllokation i normal historikplan

- PR691 er siden faktisk kildekvalificeret og leveret. Normal efterfølger afslørede `SELECTED_ENDPOINT_UNAVAILABLE`. Den lokale præcisering skelner originalvisning, provenance-forskel og lukkede native-underkoder gennem samme syvfeltsrapport; fejlbesked, originalkontrol og stop ændres ikke. Normale mål består på Node22/24. Ny samlet kildekontrol, faktisk undergrund, årsagsrettelse og offentlig vejrlevering er fortsat åbne; dette er ikke en vejrrettelse eller ny version.

- Efterfølger: Den faktisk leverede rapport nåede `COMMITTED_RAW_RETENTION` og post-H0-kontrollens fejlfabrik, men tabte dens eksisterende `originalDependencyCode`. Den afgrænsede lokale efterfølger bevarer kun modulets faste, kvalificerede fejlkategorier; den viser fortsat hverken rå fejlbesked, værdier eller private identiteter. Det konkrete produktionsafslag, årsagsrettelse og ny offentlig generation er fortsat åbne.
- PR-kontrollens samlede maksimum følger den særskilt afprøvede 180-minutters kontrakt med bevaret præcis 120-minutters forgænger. Ingen kommando eller gate fjernes, og almindelig vejrhentning samt leverandørbudgetter ændres ikke. Det er en kontrolgrænse, ikke en påstået hastighedsgevinst.
- Bevarer første faktiske fase, fast fejltype og kvalificeret kildested, når den normale historikplan fejler uden en særskilt kode. Ingen rå fejltekst, værdier eller private identiteter vises; stop, exitstatus og alle eksisterende input-/B/S-/historikkrav bevares. Dette forbedrer årsagsgrundlaget og er ikke i sig selv en rettelse af den ukendte indre fejl eller en offentlig vejrlevering. Præcis kildekontrol og faktisk effekt kræves fortsat.

## 20. oktober — lokal Candidate-public: korrekt genbrug af pakket input

- 21. oktober: Den præcise kildekontrol påviste reserveauditens gamle krav om fem rankingrækker mod normal Top20. Auditen kræver nu hele normale kanoniske dage, og et tidligt mål bevarer afslag ved afkortning samt ændrede scorer, zoner, datoer og model. Normal ranking, scoreformel og vejrdata ændres ikke. Ny samlet CI og sikker levering er endnu ikke dokumenteret.
- 21. oktober: Den fulde lokale generation nåede alle 118 Candidate-timer, men normal audit afviste producentens efterfølgende `detailDelivery`-indeks. Retter denne særskilte to-fase-manifestkonflikt med normal inventarvalidering, eksakte felter og bevaret hel kanonisk kontrol; fire mutationsafslag tilføjes. Samlet ny kildekontrol og levering mangler; ingen ny lokal fuldgeneration påstås.
- Retter den normale reserveforberedelse gennem den eksisterende tabsfri hydrator og invalidering af en anden models afledte visningscache alene i den nye kopi. Originalt input og original integreret timepakke bevares; normale public-/bindings-/horisontkontroller må ikke omgås.
- Den udvidede normale stage-regression og levering er endnu åbne. Ingen ny version, modelbinding, SQL, scoreformel, leverandørprioritet, geometri eller SOURCE-aktivering. Ældre leveringsstatus nedenfor er dateret historik; aktuel vejrhentning står i CURRENT_TRUTH og privat checkpoint.

## 20. oktober — lokal DMI-rettelse: genbrug ren tidsfortolkning

- Genbruger kun fortolkningen af højst 2.048 korte, almindelige tidsstrenge gennem den uændrede parser. Lange input, ændrende objekter og tekstunderklasser følger den gamle vej. Ingen kilde-, række-, proveniens- eller ledgerkontrol springes over.
- Den normale målprøve reproducerer 200 gentagne fortolkninger før rettelsen og to efter. Seks afgrænsede parser-/checkpointprøver består; fuld Windows-filprøve stopper fortsat på den eksisterende Linux-læsekontrakt og er ikke et samlet PASS.
- Kobler de seks aktuelle parser-/checkpointprøver på den allerede registrerede Python-kildegruppe. Gruppen kræver faktisk seks gennemførte prøver uden skip; den eksisterende kildeplan kontrollerer den præcise tilkobling. Den første kandidats kildekontrol omfattede ikke disse seks og må ikke bruges som deres bevis.
- Dataværdier, kildeprioritet, budgetter, score, version og modelbinding bevares. Ny præcis Linux-kildekontrol, sikker levering og faktisk effekt i almindelig vejrhentning mangler. Andre leverancer holdes tilbage under ejerens vejrfokus.

## 20. oktober — lokal 585-rettelse: behold originalernes rigtige lagervej

- Bevarer normal backendudvælgelse og videresender den faktiske storage-klient gennem genuine 584-originalrestore; central dokumentadgang er fortsat Supabase, aktuelle private objekter R2. Workflowet fører kun de tre eksisterende R2-miljøfelter frem.
- Tilføjer faste, payloadfri stagefaselogs. Første installation stoppede i trin 45 før SQL, ny B/S, Worker, Edges og Pages; indre råfejl og nået restore kan ikke udledes af den gamle generiske log. Lokal rettelse/prøve er ikke installation eller live årsagsbevis.
- ROOTs ene normale lokale callerprøve består og genfinder gammel manglende-storage-fejl; efterkaldet bruger faktisk R2-adapter frem til én syntetisk dokumentlæsning, uden downloads eller B/S-admission. Hel workflow-inverse med ti mutationsafslag består; den særskilte workflowcase afventer Linux efter en uændret lokal CRLF/raw-JSON-grænse.
- Dokumenterer særskilt faktisk almindelig levering 39392596895/1 og 89,919 % samtidig fem-komponentdækning af hele zoneprognosen. Cron er faktisk pauset, tidsplanen uændret; alle fem mål er åbne til 18. november 2026. Ingen ny version, C/I/T eller SQL. Håndbog 89.261 og dens ene installationspayload synkroniseres; historik og SQL udenfor payloaden bevares.

## 20. oktober — samlet 585-kandidat: bevar ventende arbejde ved månedsskifte

- 21. oktober: Særskilt privat `TARGET_TESTED`-forberedelse lukker statistikcontrollerens manglende 005-leveringsvej. Bevarer gammelt 004-flag og alle gamle SQL-bytes; nyt 005-flag er false som standard. Kun kontrol0 kan opdateres efter eksakte forudsætninger, med uændret policy/lifetime-budget, stop ved ukendt DDL-udfald og aggregate OFF. Fire normale Node22-mål og to JavaScript-syntakskontroller består; YAML-formatkontrollen er ikke gennemført på grund af manglende lokal PyYAML. Samlet kildekontrol, 004/005-installation, faktiske D1-/fejludfald og Worker-/Free-CPU-/hukommelse, anonymitet, origin og statistikrelease mangler. Ingen ny version, migration eller offentlig aktivering.

- Retter den eksplicitte OFF-attestation til den eksisterende kontrol af den faktisk aktive Worker-versions bindinger; lokal false og versionsnummer alene må ikke kvalificere leveringen. Kontrollen skal også bevare de ti D1-bindinger og uændret deployment. Det er endnu ikke en installeret eller offentligt verificeret rettelse.
- Sammenfør den selvstændigt kildekvalificerede 585-kandidat med den faktisk mergede 584-hukommelsesrettelse; begge historikker og gamle model-/SQL-originaler bevares.
- Den eksisterende private statistikforberedelse bruger nu afgrænsede, varigt kvitterede trin. Et faktisk eksisterende job vælges på serveren, også efter månedsskifte; ingen klientparameter eller kopieret kvittering giver historisk skriveadgang.
- Samtykke, kontosletning, bindinger, oprindelige rækker og de eksisterende tids-/forespørgselsgrænser kontrolleres fortsat. Ukendt skriveudfald får ingen automatisk gentagelse. Den eksisterende verify-vej genlæser kun et allerede gemt forslag.
- Den afgrænsede kandidatprøve og den permanente normale regression består; samlet nyt exact-head-bevis, installation og offentlig effekt mangler. Statistik, 004/005 og automatisk sletning aktiveres ikke. Alle fem hovedmål er åbne til 18. november 2026; aktuel vejr-/cronstatus står alene i CURRENT_TRUTHs P0-linje og privat checkpoint.
- Præciserer kun de allerede udstedte 585-bindingsfelter, filantal og fortsættelsesmarkør i de aktuelle bogafsnit; historik og C/I/T bevares. Normal håndbogskontrol består efter synk af installationsfilens ene dokumentpayload. Den samlede builder-/callerkæde er fortsat ikke lokalt grøn på Windows' kendte raw-SQL/CRLF-grænse; nye eksakte Linux-beviser kræves.

## 20. oktober — fælles integrationsfront: P0 678 og sourcekvalificeret 585

Denne front er privat dokumentforberedelse til en senere samlet kilde, ikke en merge, installation eller offentlig levering. PR678s afgrænsede 584-memoryrettelse bevarer kun færdigbrugte arbejdsreferencer kortere; præcis source-/mergestatus føres alene i den aktuelle P0-statuslinje øverst i CURRENT_TRUTH.md. Lokal RED/GREEN eller source-PASS er ikke bevis for løst produktions-OOM.

PR676/029462e43414d803bc251fda99f168117a921e0f er selvstændigt sourcekvalificeret som 4.0.585-kandidat. Det kvalificerer ikke kombinationen med 678 og er ikke installation af 585, dens SQL, Worker, Edges eller Pages. Det senere præcise kombinerede head kræver sit eget normale kildebevis. Genuine historiske 584-kilder, deres pins/inverser og allerede udstedte model-/SQL-originaler må ikke ommærkes eller repinnes af denne dokumentpatch.

P0 og den almindelige vejrrute har førsteprioritet. Ejerens aktuelle valg er ingen checkpoint-genoptagelse nu; genoptagelsesønsker i de bevarede ældre afsnit er historiske på dette punkt. Aktuel cron-, leverings- og kørselsstatus må kun opdateres af ROOT fra faktisk evidens i den fælles P0-statuslinje; denne patch tænder, pauser eller udløser intet.

Alle fem hovedmål er fortsat åbne med ejerens måldato 18. november 2026. Ældre henvisninger til 18. oktober og til afventede eller daværende kørsel-/cronudfald bevares som dateret historik, ikke som den aktuelle frist eller drift. SOURCE, statistikinstallation og automatisk retention/sletning aktiveres ikke her; gamle autentiske originaler bevares.

Begge nedenstående historiesider er bevaret. Denne nye front erstatter kun modstridende status-/fristfortolkninger, ikke deres faglige krav, bevarede fejlevidens eller øvrige beslutninger.

## 20. oktober — 4.0.584 kildekandidat: færdigbrugte DMI-arbejdskopier

- Frigiver kun updaterens to afsluttede arbejdsreferencer efter vellykket hashbundet continuity-pakning. Ingen ændring eller sletning af originalmaps, rækker eller gemt historik.
- Faktisk normal RED/GREEN bevarer hele pakkens bytes, hashes, genlæsning og afslag før frigivelse. Tilføjer faste hukommelsestal og præcisere slutpunkter til den eksisterende faselog.
- Ingen ny version, C/I/T, SQL, scoreformel, kildeprioritet, tidsbudget eller geometri. Præcis kildekontrol, sikker levering og faktisk produktionsbevis mod OOM er endnu åbne.

## 4.0.585 — lokal kandidat, 20. oktober 2026

- Lokal målerettelse: Bevarer schema4-hovedpunktsprognosen som mærket særskilt scope og tilføjer lokal zone-/søgemådedækning over hele 118-timersaksen, med normal nulbølge-semantik, eksplicit missing/unknown, fem komponenter/intersektion og dansk dagfordeling. Den eksisterende normale audit og source-testindgang bruges; strøm-/scorehistorik og PART-dækning er fortsat særskilte mål. Ingen version, C/I/T, SQL, scoreformel eller data ændres. Lokal måltest er ikke installeret måling eller nye dokumenterede produktionstal.

Nyeste kildekontrol: `b02745d6` bestod faktisk native 585-PostgreSQL og hele source-trinnet, men nationaltrinnet stoppede før prøven på en manglende præcis 75→90-jobheaderinverse. Den lokale test-/kalderrettelse bevarer hele gamle workflow-orakel og består sit målrettede normale mutationsmål. Fremadrettet faktisk tidsgrundlag efterlader kun cirka 79 sekunder under 90 minutter; alene kilde-PR-jobbets ydre loft hæves derfor til 120 med præcis projektion til den genuine 90-/75-kæde og alle gamle assertions bevaret. Begge præcise 90-/120-kontraktmål består; den normale 585-workflowinterface passerede 23 tilfælde med én oprindelig Linux-skip. Det samlede tofilmål stoppede på den private værts 300-sekundersgrænse uden observeret assertionafslag; det er ikke et fuldfil-PASS. RDKS, sikkerheds- og versionskontrol består, og 64 SQL-/syv native input er uændrede. Ny præcis samlet CI skal faktisk køre 585-PostgreSQL; ingen ny genbrugskontrakt, produkt-, C/I/T-, SQL-, vejr-, leverandør- eller procesbudgetændring. Offentlig 585-levering mangler. Almindelig `39368970562/1` er startet af cron på uændret 584-kode kl. 06.19 dansk tid; dens cache/deploy er endnu ikke verificeret. Den fungerende vejrrute og cacheopbygning beskyttes.

Nyeste status: Ny 585-PostgreSQL er faktisk bestået, men den samlede kildekontrol og offentlig 585-levering mangler. Almindelig 584-kørsel `39340901993/1` har siden leveret nye vejrdata og gemt begge caches; cron er ON uændret. Dette erstatter alene de ældre afventninger om samme kørsel, PostgreSQL og cron nedenfor. Fuld DMI, komplet cache/historik og alle fem mål er fortsat åbne.

- Retter reconciliation-prøvernes familiekobling og eksplicitte saved/CLI-flag uden produktændring: ægte hashbundne 584-fabrikker bevarer gamle assertions, mens 585 får særskilte overgangs-/reply-loss-prøver og afslag for direkte ældre familie. Frosne inventarer læses med deres originale Git-LF-bytes, ikke generel JSON-normalisering. Ny 585-PostgreSQL bestod faktisk før det særskilte teststop; ny samlet præcis CI og offentlig 585-levering mangler. Aktiv vejrkode, cron, originaler, C/I/T og alle SQL-filer er uændrede.
- Retter fire forventninger i kandidatens databaseprøve til de eksisterende afslag for direkte ældre-familie-overgange og tilføjer snæver førsteårsagslogning. Positive 584-prøver, produktions-SQL, modelbindinger og aktiv vejrkode bevares. Ny præcis PostgreSQL/source-CI mangler.
- Dokumenterer faktisk almindelig 584-levering, begge gemte cacheposter, Copernicus-genoptagelse og genaktiveret uændret cron den 20. oktober. Fuld DMI, komplet historik og selvstændig drift er fortsat åbne.
- Retter kandidatens frosne 584-PostgreSQL-prøvevært med tre præcist hashbundne testblade og beskyttet førsteårsagslogning/oprydning. Normal import-/kontraktindgang er lokalt reproduceret rød til grøn; ny præcis GitHub-/PostgreSQL-kontrol mangler. C/I/T, producenthelper og alle SQL-filer er uændrede; det er ikke en ændring af den aktive vejrhentning.
- Samler bedre DA/DE/EN-spørgsmålsforståelse, hele sammensatte spørgsmål og afgrænsede emneopfølgninger; beholder privacy, ærlig tidsusikkerhed og read-only assistent.
- Nye almindelige ture og kontoindberetninger mærkes `self-reported`; det er ikke samtykke, ægte vejrsnapshot eller automatisk model-/statistikgodkendelse. Gamle payloads omskrives ikke.
- Moderne `sb_secret_` sendes kun som apikey i normal kvote- og turlagertransport; legacy service-role JWT bevarer Bearer. Kvote, RPC, body, timeout og adgangsgrænser bevares.
- Bevarer den allerførste rå fejl, også `undefined`/`null`/`false`/`0`, ved den autentiske 584-kildelæser; præcis modelimport-pin og ægte normal regression følger rettelsen.
- Fastholder kanoniske LF-bytes ved friske Windows-checkouts af de præcist navngivne, hashbundne SQL-/reviewinput; gamle Git-blobs ændres ikke, og ingen hashkontrol lempes.
- Normal versionssynk udført én gang; ny ægte C94/I93/T og append-only `20261019100000_account_statistics_assistant_original_bound_successor.sql` er lokalt genereret/kontrolleret med normal consumer-/releasekontrakt og fixedpoint. Gamle 63 migrationsfiler, originale attester, numeriske værdier og historik bevares.
- Leveringskandidaten kræver original-B/S/prewrite, ny SQL/readback, B før S, samme-SQL Worker med aggregate eksplicit OFF og derefter tre Edges/Pages. Ingen 004/005-installation, statistikrelease eller automatisk retention følger med.
- LOCAL_TARGETED_PASSED med genbrug af uændrede beståede målgrupper; den eksisterende Linux-specifikke case er ikke kørt på Windows. Midlertidige SQL-/guarddataarbejdsvisninger er gendannet til fysiske originalbytes. Ikke udført for 585: ny PostgreSQL, præcis samlet source-CI, installation, offentlig levering eller hosted AI-kontrol.
- Faktisk offentlig baseline er 584 fra almindelig `39299413035/1`, leveret 19. oktober omkring kl. 23.02 dansk tid. PR675 er siden kildeleveret som `954ca00a`; næste almindelige kørsel er endnu ikke verificeret færdig. Cron er OFF, fuld DMI/cache/historik/autonomi og alle fem hovedmål er åbne; 18. oktober-fristen er overskredet uden forlængelse.

Ældre afsnit bevares som historik og er kun erstattet på de ovenfor konkret beskrevne statuspunkter. Se håndbog 89.259.

## 19. oktober — 4.0.584: PR-kildekontrollens ydre jobloft

- Den præcise PR673-kontrol bestod native PostgreSQL på 28:46 og den efterfølgende kildevalidering på 30:43, men blev afbrudt omkring det konfigurerede 75-minuttersloft under den anden nationale efterfølger. Loggen nåede 601 af 673 dele; tidsforløbet peger stærkt på jobloftet, og loggen viser ingen assertionsfejl. Dette er ikke bestået samlet kildekontrol.
- Kun PR-kildejobbets ydre loft hæves fra 75 til 90 minutter. Samtlige normale kommandoer, rækkefølger, gates og fejlkrav bevares; vejr-, leverandør-, kode-only- og underprocesbudgetter ændres ikke. Ingen produktkode, C/I/T, model eller SQL ændres.
- Den ene aktuelle PR-workflowprøve er eksplicit ikke-native input med mutation-, symlink-, forsvindings- og nabofilafslag; alle historiske Git-blade bevares. Den uændrede genbrugskontrakt må afvise den ændrede workflowkilde og køre rigtig PostgreSQL. Ny præcis samlet kontrol og offentlig genopretning er fortsat åbne.

## 19. oktober — 4.0.584: tidsskyderens normale artifactprøver

- Faktisk genoptagelse 39246956714/1 gennemførte beregningen på 21 minutter og 49 sekunder uden nye leverandørkald. Alle 55 artifactprøver blev forsøgt: to fejlede; alle tre releaseprøver bestod. Ingen ny SQL, privat B/S eller Pages blev leveret.
- Mobilprøven krævede forældet direkte naboskab mellem kort og farveforklaring. Den kontrollerer nu reel placering og rækkefølge, inklusive den godkendte tidsskyder, samt afslag på fejlplaceringer.
- Strømpileprøvens VM manglede de faktiske korttidsfunktioner. Hele normale funktioner og controller indlæses; de eksisterende geometri-, kilde-, time- og maskekrav bevares. Ingen produktkode, vejrdata, scoremodel eller geometri ændres.
- Kun de to navngivne aktuelle UI-prøver klassificeres som ikke-native PostgreSQL-input. Oprindelige Git-træer, rigtige databaseinput, miljø- og fejlkontroller bevares; faktisk genbrug afhænger fortsat af friskt gyldigt bevis. Ny præcis kildekontrol og offentlig genopretning er endnu åbne.

## 19. oktober — 4.0.584: normal artifactkontrol efter arkivberegning

- Den sidste providerfrie arkivgenstart gennemførte arkiv og beregning, men blev annulleret under en forældet fuld validering omkring jobloftet. Intet nyt B/S, SQL-installation, leveringsartifact eller Pages er bevist.
- Lokal workflowrettelse: genbrug den normale, uændrede 55+3-collectorplan; forsøg begge og kræv faktiske beståede udfald før arkivgrenens writes. Alle selvstændige sikkerhedskontroller består.
- Kun arkivgenstartens jobloft ændres fra 60 til 90 minutter; almindelig kode-only forbliver 60. Ingen nye leverandørbudgetter, cronændring, releaseversion, C/I/T eller SQL.
- Ikke leveret eller driftsbevist: ny præcis kildekontrol, faktisk B/S og SQL, Pages og almindelige efterfølgere. Alle fem hovedmål er åbne; fristen 18. oktober er overskredet. Se DEC-0184s tillæg og privat checkpoint.

## 19. oktober — genbrug bestået databaseprøve ved uændrede input

Den ægte native PostgreSQL-prøve for 4.0.584 bestod, inklusive den nye append-only migration på syntetiske data. Den efterfølgende kildekontrol fejlede i syv konkrete test-/værtsårsager: historiske kildepins og kildepositioner, manglende almindelige NULL-defaults i udskårne testfixtures samt forældet kalder-/timeoutregistrering. Opfølgningen retter disse samlet, bevarer de gamle assertions på deres præcise historiske input og tilføjer helkilde- og mutationskontrol af den nye arkiverede opstartsvej. Ingen produktkode, SQL, scoreformel, modelbinding, adminpunkter eller geometri ændres i denne testopfølgning. Præcis samlet kildekontrol, national kapacitet, faktisk installation, ny B/S, Pages og almindelige efterfølgere er fortsat åbne. Alle fem hovedmål er åbne; den offentlige baseline er fortsat senest verificeret 4.0.581. Det private checkpoint ejer kørselsnumre, fejlpartition og kvitteringer.

## 4.0.584 — lokal kandidat, 19. oktober 2026

- Retter de to reproducerede producentfejl i sidste-mile-feltmapping og kanonisk checkpointserialisering; seks målrettede prøver består. Databasegrænsen lempes ikke.
- Lokalt genereret ægte ny model-/lagringsbinding fra den fulde versionssynkroniserede kilde og en separat append-only 20261019060000-migration; ingen gammel migrationsfil ændres, og ingen ny migration er installeret.
- Forbereder permanent, særskilt arkiv af faktiske B/S/offentlige originaler og normal genberegning på en nyere reference fra gemte vejr-/PART-inputs. Den nye aktive historik bruger ikke gammel I/G eller replay før reference; almindelige efterfølgere skal opbygge den fremad.
- Lokale C/I-/SQL-byggere, syv bindingsforbrugere og planens ni mål består efter endelig versionssynk; ingen PostgreSQL- eller produktionspåstand.
- Fjerner en dobbelt registrering af den omfattende B/S-prøve; hele prøven beholdes gennem den eksisterende normale kalder. De fem nye User-Agent-versionsfelter kvalificeres med en præcis helkilde-inverse, uden ændring af produktworkflow eller gamle testorakler.
- Ikke leveret: kalder-/workflowintegration, endelig præcis kilde-/native-/PostgreSQL-kontrol, 673-dels horisont og faktisk ny B/S, Pages og almindelige efterfølgere. Offentlig 4.0.581 og vejr fra 16. oktober kl. 12 dansk tid er seneste verificerede status; cron er senest slået fra. Alle fem mål er åbne, og fristen 18. oktober er overskredet.

## 19. oktober — panelprøvens klokke, ikke en ændret prognoseregel

PR667's første præcise kildekontrol bestod de indledende native Linux- og PostgreSQL-prøver, men den samlede kildevalidering fejlede i én UI-prøve. Dens faste prognosedato var 18. oktober, mens den normale renderer brugte værtsmaskinens aktuelle danske dag. Efter dansk midnat udløb prøveprognosen korrekt. Den samme fejl er reproduceret lokalt; det er ikke et nyt produktionsstop eller bevis for en defekt scoremodel.

Kun prøvens klokke fastlåses til dens syntetiske input. Alle gamle kontroludsagn bevares, og en ny prøve kræver fortsat udløb efter dansk midnat i begge søgemåder. De to panelprøver og den normale generations-/livscyklusprøves syv tilfælde består lokalt uden skip. Produktionsrenderer, opstartsrettelse, modelbinding, SQL, scoreformel, kilder, adminpunkter og geometri ændres ikke her. Ny præcis samlet kildekontrol kræves stadig før levering.

Den særskilte størrelsesregression for 673 kunstige dele og 121 timer er faktisk gennemført rød til grøn: samme normalt lagrede input og alle tre korrigerede scalar-kopier er cirka 29,7 MB, ikke de tidligere udpakkede cirka 352 MB; originalerne og det afkodede indhold bevares. Det er ikke måling af den konkrete produktionsfil eller en ny offentlig vejrgeneration. Den aktive strømhistorik må fortsat begynde fra nu uden gamle strømtimer. Cron og de tilbageholdte leverancer forbliver inaktive. Fristen 18. oktober er passeret uden færdiggørelse; alle fem hovedmål er åbne. Det private checkpoint ejer kørselsevidens og næste handling. Ældre afsnit bevares som dateret historik.

## 18. oktober — tabsfri scalar-lagring ved den nye historikstart

Den præcise PR664-kildekontrol er bestået, og samme træ er merget. Den første faktiske engangsstart arkiverede originalerne og klargjorde sin kontekst, men stoppede i den efterfølgende historikplan før leverandører, beregning og deploy. Fejlkoden er FILE_SIZE; hvilken konkret fil der udløste den, er endnu ikke bevist. Der er ingen ny offentlig vejrgeneration.

En konkret konstruktionskonflikt er fundet: scalar-reserver blev skrevet som udpakket JSON med op til 768 MiB, men genlæst med 256 MiB. Den lokale rettelse bruger i stedet de allerede kvalificerede, normalt ordbogsgemte arbejdsbytes til de tre uforanderlige kopier. Eksklusiv skrivning, fsync, fysisk lukning, præcis byteidentitet og 256-MiB-lagergrænsen bevares. Genlæsningen decoder kun de faktisk autentificerede bytes og kræver uændret semantisk indhold. Den normale lille lagringsprøve består med konstruktør, tre kopier, ændret hash/indhold, mutabelt output og bevaret original. En særskilt normal prøve med 673 kunstige dele og 121 timer har faktisk reproduceret samme FILE_SIZE ved den udpakkede seed: cirka 29,7 MB normalt lagret input bliver til tre kopier på cirka 352 MB, mens konteksten kun er 5,5 KB. Original B/S og conditions bevares. Dette beviser konflikten, ikke den konkrete filstørrelse i produktionen. Samlet størrelsesregression efter rettelsen, præcis CI og offentlig effekt er fortsat åbne.

Ejerens nye aktive historik begynder fortsat fra nu; gamle strømtimer og gammel strømhukommelse er ikke et krav. Gamle originaler forbliver arkiv, og gyldige scalar-reserver bevares. Ingen ny scoreformel, kildeprioritet, administratorpunkter, geometri, modelbinding eller SQL. Gamle rå kontekster får ikke lovet kompatibilitet; særskilt checkpoint-genoptagelse i denne engangsindgang er ikke implementeret. Cron og øvrige tilbageholdte aktiveringer forbliver inaktive, og alle fem hovedmål er åbne. Det private checkpoint ejer nyere kørselsevidens.

## 18. oktober — kildekontrollens testværter skal følge den faktiske indgang

Ejeren har igen præciseret, at historikken gerne må begynde fra nu. Gamle strømtimer og gammel strømhukommelse må ikke være en forudsætning for den første nye generation. De gamle originaler bevares som arkiv; manglende ny historik skal behandles ærligt og derefter opbygges fremad. Historiske kildekodeprøver er ikke et krav om at sammenføje gamle vejrtimer.

Den første præcise PR664-kontrol bestod native Linux og PostgreSQL, men fejlede i tre normale kommandogrupper. De konkrete afslag var gamle updater-inverser, manglende ny kontekst i testværter samt workflow-/kommandolistens præcise forventninger. Kun fem testfiler er rettet; alle gamle kildepins, kontroludsagn og mutationsafslag bevares. De tre berørte normale kommandogrupper består nu samlet lokalt med 328 beståede prøver, nul fejl og to dokumenterede udeladelser: den eksisterende særskilte storfilprøve og Linux-shellprøven. Produktguard, model, originaler, workflow og SQL-semantik er uændrede. Ny samlet kontrol på rettelsens præcise head kræves før merge eller aktivering.

En særskilt privat prøve har gennemført første beregning og to almindelige efterfølgere for 673 kunstige dele med normale 121-timers PART-pakker og faktisk B/S-gemning/genlæsning. De gemte H0-beviser bruger de nye strømdata i begge hukommelser. Den oprindelige afsluttende testværtsfejl bevares; en separat, eksakt inputkvalifikation og genlæsning består. Dette er ikke faktisk landsgeometri, leverandørhentning, fuld offentlig payload, samlet kapacitet eller produktionseffekt.

Seks timers jobloft er ikke en samlet fasegaranti. Den nye indgang har ikke den gamle epoch-vejs særskilte efterbehandlingsreserve, og denne robusthedsrest må ikke kaldes lukket. Den større model-/databaseovergang forbliver inaktiv. Offentligt vejr er fortsat senest verificeret fra 16. oktober kl. 12 dansk tid, cron er slået fra, og alle fem hovedmål er åbne. Det private checkpoint ejer den detaljerede, nyere kørselsevidens; ældre afventninger nedenfor er dateret historik.

## 18. oktober — én samlet genopretningsvej under den installerede datafamilie

PR663 har faktisk bestået hele sin præcise kildekontrol og er merget med identisk træ. Det lukker kildeleveringen af de to konkrete RAW-cachefejl, ikke vejrhentningens P0. Offentligt vejr er senest verificeret fra 16. oktober kl. 12 dansk tid; cron forbliver pauset, og alle fem hovedmål er åbne.

Den nye lokale kandidat genbruger den installerede strøm-/tilstandsfamilie. Den større forberedte model-, database- og serverovergang holdes inaktiv. En særskilt, som udgangspunkt frakoblet engangsindgang skal først bevise ægte normal vejrpakke og beregningstilstand, uændrede originaler samt faktisk arkivgemning og genlæsning. Kun derefter må begge gamle strømtilstande og numeriske strømdonorer udelades fra den godkendte nye beregning. Det er ikke en tilladelse til falske kvitteringer eller manglende gyldige felter.

Producent, reserveleverandører, efterbehandling, beregning og normal delvis gemning skal bruge én fælles arbejdsfil. Den præcise installerede forgænger bevares før atomisk scalar-klargøring; arkiv, uforanderlig seed og scalar-reserver ligger særskilt privat. Ukendt fysisk procesophør stopper andre forbrugere, ikke blot upload. Kun engangskørslen får seks timers samlet jobloft til leverandører og efterbehandling; almindelige budgetter og cron ændres ikke.

En særskilt arkivbundet RAW-politik må ikke kalde gamle afhængigheder et kvalificeret tomt, gemt historiksæt. Den kræver faktisk katalog, original tilstand og uændret grænse. Normale kilde-, native-, SOURCE/T+3- og femfelts-no-loss-kontroller, også for strøm, består. Den nye tilstand skal gemmes og genlæses normalt; efterfølgende almindelige kørsler må ikke kræve engangsflag eller genopbygge H0 fra et flyttet kildevindue.

Kvitteringen for producentens ophør holdes nu uden for producentens miljø og kræver adapterens egen eksklusive fil efter faktisk afslutning. Den reproducerede fremmede kvittering afvises; kendte faste hjælperfejl bevares uden rå log. Den nye start springer også selve admin-promotion over, så en gammel ventende punktændring ikke kan følge med. Den almindelige indgang er uændret. Fem korte supervisorprøver og tolv normale original-/native-gemningsprøver består lokalt uden skip; de nye billige kontrakter indgår i normal kildekontrol. Windows kunne ikke installere den fastlåste ecCodes-afhængighed, så fuld lokal kildekontrol er ikke bestået og må ikke erstatte præcis Linux-CI.

Lokalt er de 42 normale opdaterings-/historiktilfælde bestået uden skip. Afgrænsede nye kaldere, native PART-gemning/genlæsning og arkivkontroller er særskilte, syntetiske beviser, ikke offentlig levering. Den fulde nationale nye beregning, to almindelige efterfølgere, præcis samlet CI, faktisk engangsarkiv, leverandørkapacitet, ny B/S og offentlig effekt er fortsat åbne. Den første CLI tillader kun frisk opstart; en særskilt checkpoint-genoptagelse må ikke påstås implementeret. Ingen ny modelbinding, udstedt SQL, scoreformel, kildeprioritet eller admin/geometri ændres her. Ældre valgte større overgangsveje er erstattet alene på dette lokale kandidatvalg.

## 18. oktober — samlet genopretningsvalg før ny produktionsændring

Den anden normale cachefejl er nu også reproduceret og rettet lokalt: den tidligere rent marine kontrol gjorde registrerede vind- og bølgefiler umulige at frigive. Kun de tre normale ikke-marine familier får nu den eksisterende RAW-ejerskabsvej, med fuld kontrolsum, længde, fysisk identitet og uændret fortegnelse før nogen planlagt sletning. Beskyttede strømoriginaler, ukvalificeret historikgrænse, ukendte filer og alle budgetter bevares. Hele det normale bevaringsmål består med 16 nye tilfælde; den samlede transport-/originalprøve består med 48 og ingen skip. Det er lokal kildeevidens, ikke native Linux, kvalificeret ny opstart, ny B/S eller offentlig vejrgeneration. De to cacheændringer kan kildekontrolleres særskilt uden at aktivere den forberedte nye start.

Den fulde gennemgang afviser både de to gamle donorcacher og den foreslåede almindelige indhentning omkring de 26 første stop. De 26 er ikke den samlede historikunion. Den aktuelle RAW-cache efterlader cirka 441 MB i sin eksisterende 4-GiB-grænse; de 26 estimerede erstatninger efterlader kun cirka 53 MB før metadata. En faktisk observeret normal vindfil på cirka 620 MB kan derfor ikke være der. Manglende gamle afhængigheder forhindrer samtidig almindelig frigivelse af plads. Mere køretid eller endnu et uændret forsøg løser ikke dette.

En særskilt nødvendig transportfejl er faktisk reproduceret rød og rettet lokalt i den normale downloader: manglende STAC-størrelse reserverede hele downloadbudgettet og kunne afvise selv en tom cache. Kandidaten reserverer i stedet den positive, entydige HTTP-længde før midlertidig fil og body. Den ægte STAC-størrelse forbliver ukendt; kendte størrelser, eksakt originalgendannelse, grænser, oprydning og bevaring er uændrede. De portable mål består; native Linux og præcis samlet kildekontrol er endnu åbne. Dette er ikke ny offentlig vejrgeneration.

Den allerede godkendte arkivbevarende nye start vurderes nu som næste samlede vej. Den gamle engangsindgang kan ikke genbruges uændret på den nu installerede datafamilie. Før aktivering kræves den faktiske nuværende families arkiv/inputvisning, ægte metadata- og bindingskontroller, målt første-kørselskapacitet samt sammenhæng gennem ny beregningstilstand, B/S og mindst to almindelige efterfølgere. Den målte gamle 3,824-GB-hentning var ufuldstændig og er ikke et kapacitetsbevis. Gamle originaler og offentliggjort historik bevares; ingen ny scoreformel, kildeprioritet eller admin/geometri. Ingen ny opstart eller SQL er aktiveret. Cron forbliver pauset, og alle fem mål er åbne. Ældre valgte genopretningsveje nedenfor er erstattet kun på disse dokumenterede punkter.

## 4.0.581 — 2026-10-18 — målt originalmangel og lokal gemt-cache-genopretning

PR660 er faktisk præcist kvalificeret og merget. Den autentificerede rapport gennem alle 673 normale delkald viser 26 manglende originalreferencer fra modelkørsler 12.–13. oktober; ingen matcher den snævre alternative downloadadresse. Den uændrede kataloghentning gentages ikke. De to valgte ældre cacher er afvist som komplette donorer ud fra allerede gemt anskaffelses-/oprydningsbevis; højst tre gamle filer kan være bevaret, og efterfølgeren tilførte ingen. Privat importarbejde er stoppet før stor restore eller kildekontrol. Normal historisk indhentning af nyere ægte DMI-data for samme timer undersøges; faktisk tilgængelighed, optagelse og offentlig effekt er endnu åbne. Producent, model, SQL, scoreformel, kildeprioritet og admin/geometri er uændrede.

Femdøgnslistens Nu-rettelse er særskilt faktisk leveret kl. 15.43 dansk tid: fremtidstime efterfulgt af nationalt zoneklik åbner eksisterende Nu og normal flerdøgnsprognose. Normal offentlig browserprøve ved standard- og mobilbredde bevarer også listens valgte dag/rækkefølge. Samme gamle vejr genbruges; dette er ikke P0-genopretning. Alle fem hovedmål er fortsat åbne.

## 4.0.581 — 2026-10-18 — afgrænset originaldiagnose efter faktisk katalogafslag

Den samlede kildeændring tilføjer nu den faste metadata-/tilstedeværelsesrapport og en snæver historisk transportvej: kun STAC 404/410 og fuldt match af den allerede autentificerede URL-SHA vælger én adresse blandt højst to lokalt sammenlignede DMI-stavemåder. Indholds-SHA, størrelse, alle GRIB-tider, faktisk hentetid, budgetter, eksklusiv skrivning og cachelukning bevares. Ingen S3-udvidelse, nye kilder eller opdigtet katalogbevis. Tolv portable målprøver består i den reelle sammenføring. Den nye faktiske kommandoprøve kræver Linux: Windows' forskellige oprettelses-/ændringstider gjorde dens tidligere lokale resultat ustabilt. Hele prøvens kontroludsagn bevares i den obligatoriske native-kontrol; produktidentiteten lempes ikke. Native Linux, præcis samlet CI, faktisk filtilgængelighed, SAVE og offentlig effekt er endnu åbne. Rapportens filtilstedeværelse er ikke kvalificeret genbrug.

PR659's samlede præcise kildekontrol er bestået, og samme træ er merget. Den efterfølgende faktiske genopretning passerede checkpoint og originalplan, men stoppede på et eksakt historisk katalogopslag med HTTP 404/410 før cachegemning. En skrivefri metadata-/tilstedeværelsesrapport forberedes, så næste genopretningsvej vælges ud fra faktiske originaler frem for gæt om modelalder. Ingen ny vejrgeneration, ændret scoreformel, kildeprioritet, geometri eller SQL-installation.

## 4.0.581 — 18. oktober — femdøgnslistens zoneklik vælger Nu

Klik fra forsiden femdøgnsliste vælger i den lokale UI-kandidat først eksisterende Nu og åbner derpå zonen normalt. Kortklik og øvrig tidsadfærd er uændrede; den annullerede større kontekstomlægning er ikke med. Kun de nødvendige bootstrap-/app-UI-adresser ændres, ikke versionsnummer, model eller data. Eksisterende lokale mål genbruges kun med hele kildepins; præcis CI, sikker levering og offentlig kontrol mangler.

## 4.0.581 — 2026-10-18 — kapacitetsprøvens transportinput

PR659's næste kontrol bestod native Linux, PostgreSQL, hele kildegennemgangen og baseline, men stoppede i den afsluttende kapacitetsprøve. Tre fixtures placerede en uregistreret gammel fil på den indkommende destination og nåede derfor ikke længere deres deadline-/fejlbevaringsgren. Kun testinput adskiller nu den bevarede gamle fil fra en faktisk ny destination. Alle eksisterende timeout-, førsteårsags-, luknings-, checkpoint-, byte- og identitetskrav består; produktguard og Linux-prøven omgås ikke. Ny præcis samlet CI og faktisk originalgenopretning/deploy er fortsat påkrævet.

## 4.0.581 — 2026-10-18 — normal transportprøve følger den nye bevaring

Den første PR659-kontrol stoppede på en ældre test, som krævede overskrivning af en ukendt lokal fil. Prøven kræver nu faktisk bevarelse og ingen HTTP ved afslaget, mens normal frisk download og fravær af exact-restore-indblanding efterprøves på en anden, ny sti. Samme fejl er reproduceret og alle 29 portable transportprøver består. Ingen produktguard eller tidligere gemte data ændres; præcis Linux/native og samlet kildekontrol kræves fortsat.

## 4.0.581 — 2026-10-18 — lokal rettelse af genopretningens cirkulære selvventning

Den præcist kvalificerede PR658 er merget, men den efterfølgende genopretning fejlede før originalrestore og cache-SAVE. Den nye forward-gren genimporterede dynamisk sin egen uafsluttede modulcyklus. Kun de allerede statiske planbindingskald anvendes nu; kildebunden native RED/GREEN og genindført-fejl-mutation samt 74 normale auth-/planprøver består lokalt. Ingen autenticitet, scope, planbody, model eller SQL ændres. Faktisk RAW-oprydning og lokal normal regression kræver desuden varig B/S-bundet originalbeskyttelse før almindelige vejrhentninger/cron. Lokal cyklusrettelse og engangsgenopretning er ikke en samlet løst driftsfejl. Ny præcis CI og faktisk produktion er åbne.

## 4.0.581 — 2026-10-18 — eksplicit hash i isolerede testlæsere

PR658's samlede kildekontrol fejlede i den integrerede generators isolerede VM, fordi en ny testinverse brugte en skjult process-afhængighed. Den faktisk røde kalder reproduceres lokalt. Inversen bruger nu den eksisterende ægte SHA-256-funktion, og de to andre indirekte læsere binder samme afhængighed eksplicit. Alle gamle hele kontrolsummer, assertions og produktfiler bevares. Ny samlet præcis kildekontrol og faktisk vejrgendannelse er fortsat nødvendige.

## 4.0.581 — 2026-10-18 — normale testlæsere efter asynkron fejlbevaring

To faktisk fejlede tekstgrænser i komponentkalderprøven følger nu updaterens særskilte erklæring og tildeling. Alle gamle kontroludsagn og faktiske normale VM-kodeudsnit bevares; hele målet består fem tilfælde uden skip. Produkt, model, SQL og originaler ændres ikke. Ny præcis samlet kildekontrol og faktisk vejrgendannelse er fortsat åbne.

## 4.0.581 — 2026-10-18 — præcis post-H0-originalplan og local-first-genopretning

Den faktiske normaldiagnose har nået alle 673 dele og afgrænset 33 forward-stop uden en korrekt samplingkvitteret efterfølger. Den lokale default-OFF-forberedelse følger de faktiske normale prioriterede rækker og deres egne native-captures, ikke den gamle brede H0−51-plan. Alle deludfald, ægte B/S-origin, frisk pointer og faste private output kræves; plan er ikke numerisk admission. Den eksisterende eksakte RAW-restorer kontrollerer alle lokale originaler før transport og samlet manglende plads/download før første hentning uden pruning. Korruption, races og ukendt lukning afvises. Normal genaflæsning og checkpoint-genoptagelse skal fortsat gennemføre de strenge kontroller. Gamle orakler bevares gennem eksakte inverser; ingen model-, SQL-, kildeprioritets-, scoreformel-, geometri- eller originalændring. Fem relevante supportjob-linjer fastlåses til den allerede anvendte ubuntu-24.04 før leverandørens varslede imageovergang. Ny præcis CI og faktisk produktion er åbne; alle fem mål består.

## 4.0.581 — 2026-10-18 — offentlig mobilrettelse og afgrænset forward-gate-diagnose

Mobil-PR655 er faktisk merget, og rettelsesdeploy 39084415873/1 bestod hele Pages-/210/673-/model-/terminalkæden kl. 03.03 dansk tid. Offentlig browserkontrol ved 375 og 320 pixels indholdsbredde viser én dagrække uden vandret rulning. Det genbrugte vejrsæt slutter fortsat 21. oktober kl. 09; en femte dag og den normale vejrhentning er ikke dermed leveret.

Den skrivefri standardaudit målte 833 manglende egne samplingkvitteringer efter B-state, men ingen modstridende/kildeugyldige blandt 55.195 originalbeviste DMI-rækker. Den lokale default-OFF-forbedring af præcis 390663/20Z-diagnosen bruger normal replay til et faktisk forward-gate-input og afgrænsede donor-/continuity-kategorier. Anden prefixguard afviser lokalisering, første fejl genkastes, og endelig unionvinder/native-admission påstås ikke. Ingen version-, model-, SQL-, sourceprioritets-, scoreformel- eller originalændring. Ny præcis CI, faktisk årsagsbevis og ny offentlig vejrgeneration er åbne; alle gamle kontroludsagn og kildeinverser bevares.

Kun PR-kildejobbets ydre kapacitetsgrænse øges fra 60 til 75 minutter: den seneste faktisk grønne samlede kontrol tog 56 minutter og 59 sekunder, og den næste kontrol har stadig alle obligatoriske faser. Ingen trin, assertions eller ordenskrav fjernes. Kode-only-jobbets 60 minutter, vejrhentningens budgetter og underprocessernes grænser bevares; længere maksimal kildekontrol er ikke en produktionshastighedsgaranti.

## 4.0.581 — 2026-10-18 — credentialfrit miljø i normale VM-kildeprøver

PR656's første præcise CI bestod native PostgreSQL, men fandt to `process is not defined` i én kildekommandogruppe. De to eksisterende VM-kaldere får et fælles, frosset tomt miljø til det faktiske integrationsudsnits default-OFF-diagnoseflag. Alle gamle assertions og produktkoden er uændrede. Det normale berørte mål består fem tilfælde lokalt uden skip; ny præcis samlet CI og faktisk checkpoint-diagnose er fortsat åbne. Ingen version-, model-, SQL-, score- eller produktionsændring; mobil-PR655 fortsætter uændret.

## 4.0.581 — 2026-10-18 — særskilt lokal checkpoint-diagnose

Efterfølgerprøvens testinput bevarer dens ægte hele 140000-updater gennem præcis diagnostic-inverse. Alle gamle pins og øvrige assertions er uændrede; ny afgrænset målcase består, mens normal fuld 673-kæde fortsat kræves i CI. Lille produktkritisk kildegate består; ingen ny lokal fuldsuite eller produktændring følger af dette testlæserfund.

Faktisk ROOT-kontrol på de sammenførte filer: tre normale mål 46/46, audit 55/55, workflow 10/10 og uændret model-/otte forbrugerbindinger består. Ingen fejl eller skip i disse lokale mål; Linux, normal produktionsauth og faktisk diagnose er fortsat åbne.

Den eksisterende saved-input-audit får en fast, som udgangspunkt inaktiv 390663/20Z-diagnose gennem ægte Git-scratch og normale B/GCM/registry/origin-/delkald. Kun faste normale B/S-GETs tillades; første UNKNOWN-fejl bevares og genkastes før output/finalizer. Rapporten begrænser sig til kandidatoptælling og faktisk nåede dele, uden at påstå replayforbrug eller minimal gendannelsesplan. Gamle scopes, kilder, SQL, modelbindinger og originaler bevares. Det er ikke en vejrhentningsrettelse, installation eller offentlig levering; præcis kildekontrol og faktisk diagnose er åbne. Mobilrettelsen holdes særskilt.

## 4.0.581 — 2026-10-18 — UI-build på uændret releaseversion

### Mobilens dagslabels og eksisterende browsercachevej

Første præcise PR655-kildekontrol bestod native PostgreSQL, men fandt én gammel auth-cacheadresse i kildeprøven. Den og cold-start-prøvens tilsvarende adressekrav er rettet til de præcise gennemgåede indgangsadresser. De normale worker-prøver bevarer gamle cacheposter og kontrollerer faktisk hentning og genbrug af de nye filer. Øvrige auth-, opstarts- og maskekontroller er uændrede. Begge mål og den tidligere fejlede privacy-gruppe består lokalt; gruppens eksisterende Windows-skip og krav om ny præcis samlet CI bevares. Ingen yderligere produkt- eller cachepolitikændring.

Den eksisterende interne saved-input-audit får særskilte, faste nativeGridSampling-tællinger omkring B's autentificerede tilstandstid. Originalbevis og korrekt gitterfortolkning holdes adskilt; ukendte grænser og faktisk replayudvælgelse udledes ikke af optællingen. 55 normale mål består lokalt; præcis kilde-CI og ny produktionsaflæsning er fortsat åbne. Ingen ændring af vejrdata, model, optagelsesregel eller leverandørkald.

Ejerens iPhonefoto viste, at sidste dagslabel rykkede ned på en ny række. Den afgrænsede rettelse i js/ui/map-timeline.js og style.css holder alle dagslabels på én vandret dagrække med kort ugedag og dato på to linjer inde i hver label. Placeringen følger de faktiske timeintervaller, også delvise første og sidste dage; kun teksten forskydes ved risiko for overlap, mens daggrænserne står præcist. Den eksisterende normale test udvides i scripts/test-map-forecast-timeline.mjs. Timevalg, indlæsning, seneste-valg/racekontrol, model og scorer ændres ikke.

Dette er en UI-build på uændret 4.0.581, ikke en 4.0.582-release. Den eksisterende fuld-URL-cachevej opdaterer ui-nøglen i index.htmls CSS- og bootstrap-adresser og bootstrap.js' app-adresse samt app.js' import af tidsskyderen med en afgrænset timeline-nøgle dateret 20261018. v=4.0.581 og de delte auth-/i18n-adresser bevares. Ingen version:set, nye C/I/T-bindinger, modelændring eller SQL følger med. Den ændrede offentlige kode kræver stadig normal ny kilde-/artifactforsegling og sikker levering.

ROOTs direkte normale test:map-timeline-kommando bestod med 66 tilfælde, panelprøven og seks generations-/livscyklustilfælde uden netkald eller udeladelser (1d225c, exit 0). Efter den nye cacheassert er den normale målprøve bevaret RED→GREEN: AD0857 fejlede, A4826E bestod syv tilfælde. ROOTs faktiske normale Chrome3-kontrol af den lokale syntetiske preview viste én dagrække uden vandret rulning: fire dage ved 390 pixels samt fem dage på dansk og seks på tysk ved 320 pixels. Torsdagsklikket valgte 22. oktober kl. 00 korrekt i den særskilte syntetiske horisont; dette er ikke en ny offentlig prognosedag. Previewen er lukket, og viewporten er nulstillet. Normale UI-cache-, model- og Pages-kontroller af 87 moduler består. Fysisk iPhone/Safari, præcis samlet kilde-CI og offentlig hotfix-effekt er fortsat åbne.

Fem dage er et maksimum, ikke et løfte om fem resterende datoer. Det faktisk genbrugte datasæt har reference 16. oktober kl. 12 dansk tid og slutter 21. oktober kl. 09 dansk tid. Fra 18. oktober er der derfor fire kalenderdage, 18.–21. oktober. En femte dag kræver en ny gyldig offentlig generation; der må ikke tilføjes tomme eller falske dage eller genberegnes vejr for denne UI-rettelse.

Faktisk drift skal holdes adskilt fra UI-kandidaten: rettelsesdeploy 39064823783 bestod 17. oktober kl. 22.18 dansk tid og leverede 4.0.581 med genbrugte vejrdata. Den almindelige vejrhentning 39066350748 fejlede 18. oktober kl. 00.22 dansk tid ved native-gitterets replaykontrol før Pages. Krypteret cache er faktisk uploadet og genfundet som cachehit, men det er ikke bevis for ny offentlig generation eller fuld genoptagelse. Den skrivefri audit 39075947316 bestod på 6 minutter og 24 sekunder. Hele GCM-indholdet blev autentificeret, de eksakte gamle B-kontrakter bestod, og den aktuelle beskyttede pointer var uændret. Alle 55.195 persisterede DMI-rækker havde det traditionelle eksakte native-original-/projektionsbevis. Det beviser IKKE sammenhængende nativeGridSampling, og den konkrete række bag replayafvisningen er fortsat ukendt. Der påstås ingen lukning af denne fejl. Cron forbliver inaktiv, alle fem hovedmål er åbne, og SOURCE19 samt tilbageholdte aktiveringer er inaktive.

Ældre daterede status- og pendingnoter nedenfor bevares som historik. Denne front erstatter kun deres aktuelle leveringsstatus på de udtrykkeligt dokumenterede punkter.

## 4.0.581 — 2026-10-17

### Normal genlæsning af allerede installeret databasefase

PR652's præcise samlede kildekontrol bestod inklusive PostgreSQL, baseline og kapacitet, og samme træ er merget. Det efterfølgende kontrollerede rettelsesdeploy bevarede de autentificerede 0200-originaler og numeriske værdier. Databaseinstallationen sluttede 17. oktober kl. 20.59 dansk tid; den efterfølgende migrationstabel viser 20261017140000 både lokalt og centralt. Den fulde databasebindingskontrol blev ikke nået, og ny privat B/S-publicering, serverfunktioner, Pages og frisk vejrgeneration er ikke leveret.

Den konkrete fejl er den normale genlæser: dens fælles applied-kommando kaldte stadig den strenge liste for forrige 0200-fase og afviste derfor den forventede 140000-migration. Kun kaldet skiftes til den allerede eksisterende strenge validator for den aktuelle fase. Den normale CLI-regression fejlede med samme årsag før rettelsen og består nu sammen med hele målfilens seks tilfælde. Alle 52 migrationer skal stadig findes på begge sider; mangler, dubletter, arkiverede og ukendte fremtidige versioner afvises. Gamle testkilder og orakler bevares.

Ændringen tilføjer ingen SQL, modelbinding, nulstilling eller lempelse. Ny præcis samlet kildekontrol kræves. Derefter skal det normale installerede forløb genlæse den allerede registrerede migration uden at gentage installationsflaget eller db push. Faktisk B før S, offentlig rettelseslevering, ny almindelig vejrgeneration og efterfølger er fortsat åbne før cron. Offentlig 579 er senest verificeret; alle fem mål og de tilbageholdte aktiveringer er uændrede. Tidligere daterede statusbeskrivelser nedenfor er historik.

### Bevar autentisk H0 og fortsæt kun fremad

Fremadrettet kontrol af den faktiske almindelige kalder fandt en ekstra integrationsfejl: vejropdatererens nye autentificerede B/S-læser kræver de eksisterende Supabase-adgangsoplysninger, men workflowets vejrtrin gav tomme værdier uden epoch-opstart. De to eksisterende felter skal også forsynes ved almindelig kørsel; R2-felternes epoch-afgrænsning bevares. Den normale workflow-regression skal kontrollere denne forbindelse, ikke blot syntetikkens egen transport. Ingen nye nøgler, origin-genvej, model-/SQL-ændring eller lempet datakontrol følger med. Levering afventer den samlede rettede kandidats præcise kontrol og faktisk produktion.

Almindelig integreret drift får en afgrænset B-før-S-gemning og autentificeret CURRENT-B-til-S-genoptagelse før leverandører. Normal afledning, strenge særskilte læsere, CAS, hele pointer/version og fuld frisk genlæsning bevares; identisk S skriver ikke, og ukendt/skæv modsat generation stopper. Kort-, checkpoint-, completed-, epoch- og native-genoptagelser samt candidate-/vedligeholdelseshandlinger får ingen ny reparationsautoritet. Produktmodel, C/I/T, SQL, kilder og geodata er uændrede. Normale lokale afbrydelsesudfald, målrettet rettet undercase, faktisk pre-B-uploadafslag og workflow-/helinversebeviser er bevaret; ny samlet præcis CI og produktion mangler fortsat. SOURCE19 forbliver inaktiv.

Tredje præcise kildekontrol på 85fe6f7 bestod den native PostgreSQL-fase, men fire kildekommandogrupper fandt fem testfejl. Fem testfiler får den faktiske VM-deklarationsafhængighed, præcis helkildebundet stackprojektion og eksakte syntetiske B/S-referencepar for Node 22/24. De gamle orakler og afslag bevares; ukendt Node-version afvises, og produktnumerik, C/I/T, SQL og geodata ændres ikke. Den normale 673-dels kæde med tre efterfølgere samt de berørte 8 og 18 måltilfælde består på GitHubs Node 22.23.3. Ny samlet præcis CI mangler. Fremadrettet gennemgang har desuden fundet en endnu åben afbrydelseskant mellem gemt beregningstilstand og vejrpakke; den skal lukkes før produktion. Ingen installation, ny vejrhentning eller offentlig levering følger af disse lokale prøver.

Anden præcise kildekontrol på 76b7dd9 standser med en assertion i den samme kunstige selectorfase, ikke i en ny vejrhentning eller produktionsinstallation. Den uafhængige kodegennemgang påviser, at testens invoker-kalder mangler adgang til sin særskilt oprettede CAS-kopi. Kun testkopien får den normale service-role-rettighed; direkte native rettighedskontrol og alle anonyme afslag bevares. De fire uafhængige tilfælde afprøves før første assertionsfejl genkastes, med faste fejlkoder og uændret oprydning. Den normale lokale firetilfældeprøve består, inklusive afslag ved manglende rettighed og separator; dette er ikke native PostgreSQL-bevis. Migrationsfil, C/I/T og produktion er uændrede. Ny præcis samlet CI og faktisk levering er fortsat påkrævet.

Første præcise CI på 7b467bb stoppede i den kunstige SQL-selectorprøves manglende separator efter en kataloglæst funktionsdefinition, efter den egentlige isolerede migrationsinstallation og genlæsning. Testklargøringen får det manglende semikolon og en normal regression; SQL, C/I/T og produktkontroller bevares. Almindelig checkout bruger desuden den eksisterende fulde Git-historik, så fremtidige kildeændringer ikke skjuler en autentisk pakkeforgænger. Hele historiske orakler og alle afslag bevares; syv inverseprøver og én direkte normal kildeprøve består lokalt. Samlet ny CI og faktisk offentlig vejropdatering er endnu åbne. Ingen produktionsændring følger af den røde kontrol.

Historikgennemgangen genfinder den tidligere læring om bevaret punktvis historik og adskillelse af engangsovergang fra almindelig fortsættelse. Den aktuelle fejl skyldes konkret, at en engangskontrol genberegner allerede gemt strømtilstand fra et senere, flyttet kildevindue. Den normale videreberegner validerer allerede gemt tilstand og anvender kun timer efter dens tidspunkt. Ny historiknulstilling, ekstra stor originaljournal og svækkelse af no-loss er derfor ikke den valgte P0-løsning.

Den lokale rettelse knytter den faktisk autentificerede nye H0-opstart og den efterfølgende tabsfri metadataovergang til en privat oprindelseskæde. Kun præcist validerede I/G-par med uændret delidentitet og kontekst kan bruge normal fremadrettet fortsættelse. Gamle eller ukendte tilstande, ændrede punkter og uægte kopier får ikke denne adgang; kildevalg, native/HOLD-grænser, scoreformel, administratorpunkter og geometri bevares. Den private attest må ikke følge offentlig eksport eller assistentviden.

En samlet lokal syntetisk prøve har faktisk gennemført 673 dele gennem tre efterfølgere, med normal tilstands- og pakkegemning, genlæsning og bevaret H0. Den genfinder også det konkrete tab af 16 timer i den gamle vej. Det er ikke autentificering af den faktiske produktionspakke, PostgreSQL-kørsel, installation eller offentlig effekt. Fremadrettet gennemgang har desuden fundet rækkefølgen for kortregisteret og en afledt rapportkontrolsum før publicering; de håndteres før nyt leveringsforsøg.

Version 581, modelbinding og den nye append-only databaseovergang er lokale kandidater. Gamle migrationsfiler, originaler og offentliggjorte scorer bevares. Præcis samlet GitHub-kontrol, rigtig PostgreSQL-prøve, sikker installation og faktisk almindelig ny generation med genbrug ved efterfølger er fortsat åbne. Offentlig version er senest verificeret som 4.0.579 med genbrugte data fra 16. oktober kl. 12 dansk tid; cron er senest verificeret slået fra. SOURCE19 og øvrige tilbageholdte aktiveringer er fortsat inaktive. Alle fem hovedmål til 18. oktober er åbne. Se håndbog 89.252 og det private checkpoint; ældre daterede statusafsnit er historik.

## 17. oktober — 4.0.580: fysisk lukning og en anden gyldig filtype

Den seneste præcise kildekontrol bestod PostgreSQL, men fejlede i én af 58 normale kommandogrupper ved pakkens B/S-rundtur. Observationen viste en anden gyldig, ikke-almindelig filtype efter lukning; det beviser hverken en konkret mappe eller en læk. Den tidlige isolerede prøve genfandt ikke fejlen. De senere baseline-, kapacitets- og trækontroller blev ikke kørt, og der kom intet leveringsartifact.

Den lokale rettelse kræver stadig en almindelig oprindelig fil. Efterkontrollen må kun godkende filstatistik fra den normale OS-kontrol med samme prototype, egne BigInt-felter for identitet og filtype og en af syv kendte OS-filtyper, når en anden identitet er bevist. Samme identitet, ukendte typer, proxy og falsk lukning afvises; en anden ejer lukkes aldrig. Samme kontrol genbruges ved særskilt epoch-gendannelse, som ikke var årsagen til B/S-fejlen.

De fire tidlige mål omfatter faktisk mappegenbrug på Linux, de to bevarede filprøver og en reel åben/lukket-prøve af den fælles kontrol. De placeres før B/S og PostgreSQL. Linux-tilfældet er ikke kørt på Windows og må ikke kaldes bestået. Lokale mål erstatter ikke ny præcis CI; push, merge og produktion er endnu ikke udført for rettelsen. Version 580, C/I/T, udstedt SQL og geodata er uændrede. Den almindelige strømhistorikfejl er fortsat åben; offentlig 579 genbruger vejrdata med referencetid 16. oktober kl. 12 dansk tid. Cron er slået fra, tilbageholdte leverancer er inaktive, og alle fem mål til 18. oktober er åbne. Ældre statusafsnit bevares som dateret historik.

## 17. oktober — 4.0.580: resterende pakkelæserfejl skal måles før nyt forsøg

Den fjerde præcise PR648-kontrol bestod de native anskaffelses- og PostgreSQL-prøver, men hele kildeplanen fandt stadig én fejl i den normale B/S-rundtur: pakkelæserens fysiske lukning var ikke bevist. Den tidligere lokale genbrugsrettelse er derfor ikke en færdig løsning. Loggen viser endnu ikke, hvilken indre afvisningsgren der blev ramt. Ingen kilde- eller produktionssucces må udledes af de beståede deltrin.

En prøve-only observation af de ægte filkald tilføjes til netop den eksisterende syntetiske rundtur og køres også tidligt på Linux. Kun faste udfald og optællinger må vises; kald, resultater, fejlidentitet og alle produktkontroller bevares. Den fulde normale kildeplan og alle gamle negativprøver er fortsat obligatoriske. Et tidligt PASS uden reproduktion er ikke en årsag eller en produktrettelse. Ingen rå filnumre, inoder, stier eller private data følger med rapporten.

Vejrhentningens særskilte stop i strømhukommelsens vinduessammenligning er fortsat åbent. Dens krypterede fremgang er gemt; ny offentlig generation mangler. Offentlig 579 bruger genbrugte data, cron forbliver pauset, og 580, SOURCE19 samt assistentens næste overgang er ikke leveret. Alle fem mål til 18. oktober er åbne. Ældre daterede udsagn bevares som historik alene på de konkret erstattede punkter.

## 17. oktober — 4.0.580: fysisk identitet ved genbrugt filnummer

Tredje PR648-kontrol bestod PostgreSQL, men fandt en fysisk lukningskontrol i pakkelæseren. Den normale kalder er nu reproduceret rød: en anden fil kan overtage samme nummer efter korrekt lukning. Seks livstidsveje bevarer EBADF-beviset og kan desuden genkende en valideret anden filidentitet med præcise BigInt-inoder. Samme inode, ukendte resultater, falsk lukning og proxy afvises fortsat; den nye ejer lukkes aldrig. To nye tilfælde og 80 eksisterende målrettede kontroltilfælde består, inklusive normal B/S-genopbygning; den uafhængige kodegennemgang er udført. Ingen scoreformel, modelbinding, geometri eller gammel original ændres. Ny præcis samlet kildekontrol og offentlig 580-effekt mangler. Den almindelige vejrhentning fejlede særskilt i strømhukommelsens vinduessammenligning; krypteret fremgang er gemt, men intet nyt B/S eller deploy. Årsagen undersøges fra checkpoint. Offentlig 579 er leveret med genbrugte data; cron er slået fra. Alle fem hovedmål er fortsat åbne, og ældre pending-udsagn er dateret historik.

En afgrænset fejldiagnostik i den normale vejropdaterers eksisterende fejlgren bevarer det oprindelige stop og bruger de uændrede normale historik- og tilstandsbyggere. Rapporten viser kun faste forskelskategorier og optællinger, aldrig strømværdier, koordinater eller privat indhold. Syv måltilfælde og hele den normale indgangsprøves 26 tilfælde består; alle gamle hele kildeorakler og deres afslag bevares. Begge nye diagnostikmål er tilføjet én gang til den eksisterende kildegruppe med bevaret kommandorækkefølge. En særskilt, som udgangspunkt frakoblet audit må kun analysere det præcise gemte checkpoint i egen privat kildekopi. Normal originalinstallation sker før den ene baseline og cipher; derefter kræves normal autentificering, original time, registry og genlæsning uden leverandørkald, publicering eller produktionsautoritet. Ukendt arbejde rapporteres som ukendt. Scoreformel, C/I/T, udstedte databasefiler og de faktisk anvendte lagringskontrakter er uændrede. Samlet præcis kildekontrol, faktisk checkpoint-diagnose, rettet beregning og ny offentlig vejrgeneration mangler fortsat.

## 17. oktober — 4.0.580: kildekontrollens tidsloft, ikke vejrbudgettet

Den anden PR648-kontrol på 229d119 blev afbrudt efter cirka 45 minutters jobtid med fortsat bestået prøveaktivitet. Den native PostgreSQL-prøve og de nye normale tidsskyder-, panel- og generationsprøver var bestået; den samlede kildegate og dens afsluttende trin var ikke færdige. Tidslinjen stemmer med jobbets eksisterende loft på 45 minutter, men de tilgængelige metadata beviser ikke alene afbrydelsens aktør. En ufuldstændig kontrol er ikke grøn eller en påvist fejl i vejrhentningen.

Kun PR-jobbets loft hæves til 60 minutter, og den tilsvarende normale forventning følger med. Alle kommandoer, gates, native prøver, samtidighedsregler og vejr-/providerbudgetter bevares. Den nye præcise head skal bestå den normale samlede GitHub-kontrol. Offentlig 4.0.579 er faktisk leveret med genbrug af det gemte datasæt; den nye almindelige vejrhentning er endnu ikke verificeret færdig. 4.0.580 er ikke offentligt leveret. SOURCE19, assistentens næste overgang og statistik aktiveres ikke; alle fem mål til 18. oktober er åbne. Ældre daterede pending-udsagn nedenfor er historik.

## 4.0.580 – kortets tidsskyder (lokal kildekandidat, 17. oktober 2026)

### Opfølgning efter første præcise kildekontrol

PR648's første præcise kildekontrol på a47465b1 bestod den native PostgreSQL-prøve, men fem kommandogrupper standsede på tre testlæserkonflikter. Kun test/support tilpasses: den nøjagtigt hashbundne 580-til-579-versionsinverse før den eksisterende historik, de to nye tidsskyderkommandoers præcise placering og den normale UI-prøves manglende kortafhængigheder. Prøven indlæser hele appens faktiske tilstandsfunktion og scorecache-initialisering samt den normale kortcontroller; ingen produktfunktion stubbes. Alle historiske kontroludsagn, rækkefølger, dubletkontroller og mutationsafslag bevares.

De målrettede lokale workflow- og kommandoprøver, hele normale main/Edge/UI-mål og den normale privacy-kontrol består. Eksisterende Linux-specifikke tilfælde er fortsat ikke lokale Windows-beviser. En ny samlet kontrol på det rettede præcise head kræves stadig; intet kildebevis eller offentlig 580-levering følger af den røde kontrol. P0's præcise 355ce-kontrol er særskilt bestået, og PR647 er faktisk merget som d897 med samme træ som 355ce. 0200 er installeret og genlæst i 39004552563/1 omkring kl. 05.09 UTC. Kode-only-bygning, originalbevarelse, genbrug af offentlige data og lokal gemning af beregningstilstanden består; beskyttet B/S-publicering, tre serverfunktioner, Pages og offentlig 579 er endnu ikke bekræftet. Produkt, C69/I71/T12, 0200-SQL, version og gamle originaler ændres ikke her. Offentlig version er senest bekræftet 4.0.578; cron er senest bekræftet slået fra, SOURCE19 og assistent-/statistikaktivering er inaktive, og alle fem mål til 18. oktober er åbne. Ældre pending-udsagn nedenfor er daterede førbilleder, ikke den aktuelle P0-status.

Den gennemgåede tidsskyder er nu lokalt sammenført som en særskilt 4.0.580-kildekandidat på præcis P0-kilde 355ce3b2. Det er bevidst forberedelse før P0-main, ikke offentlig levering eller en godkendelse af den igangværende P0-kontrol 39001572880. Offentlig version er fortsat 4.0.578. Den gamle UI-kandidat og dens historik bevares; der er ikke kopieret gamle modelbindinger, migrationer eller den separate assistentkandidat.

Tidsskyderen ligger i fuld bredde under kortet og over forklaringen. Den viser hele ugedagen, dato og klokkeslæt i Europe/Copenhagen på dansk, tysk og engelsk. Nu, en time tilbage/frem, dagsmærker og tastatur/berøring vælger kun manifestets reelt resterende eksakte timer fra 118-timershorisonten. Kortet og den åbne zone følger den valgte time og søgemåde; rigtig klokke, Aktuelt/rangliste, ture og assistent beholder deres normale aktuelle grundlag.

Visningen bruger eksisterende kontrolsums-, byte-, model- og generationsbundne timefiler uden forhåndshentning af horisonten. Hurtige valg samles i 200 millisekunder med ét fysisk timekald ad gangen og seneste ønske i kø. Kun den faktisk godkendte time må skifte kort og pile. Ved fejl holdes ønsket tidspunkt adskilt fra det sidst verificerede viste tidspunkt; manglende data erstattes ikke af en nærmeste time. Udløbet eller skiftet generation må ikke genbruge gamle lag. Nu og søgemådeskift bruger de normale kontroller, og strømpile kommer fra den valgte times egne data.

Dette ændrer ikke scoreformel, vejr, kildeprioritet, administratorpunkter eller geometri. P0's C69/I71/T12, originalbevarende opvarmningsrettelse og alle udstedte migrationsfiler bevares; ingen ny SQL eller bindingsretag følger af UI. Normal 580-versionssynk, herunder browsercache, User-Agent og alene de to geodatafilers øverste versionsfelt, er særskilt mekanisk arbejde. Installationsfilens eneste indholdsændring ud over førkilden er den normale håndbogskopi, ikke schema.

Den tidligere lokale syntetiske desktop-/mobillayout- og DA/DE/EN-browserprøve genbruges kun som afgrænset UI-bevis. Den er ikke offentlig kontrol, fysisk telefon, WAN-hastighed eller en hastighedsgaranti. Den normale tidsskyderkommando er faktisk bestået én gang på denne sammensætning: 30 tilfælde med 210 zoner og 673 dele, 250 hurtige valg, nul forhåndshentning og netkald samt panelprøven og seks normale generations-/livscyklustilfælde uden udeladelser. Nødvendige versions-, modul-, bindings-, RDKS-, håndbogs- og sikkerhedskontroller samt ROOT-review kræves før commit/push. Ny præcis source-CI, P0-main, sikker kode-only-levering og faktisk offentlig accept er fortsat åbne.

Cron er senest bekræftet slået fra med uændret tidsplan. SOURCE19, assistent- og samlet statistikaktivering forbliver inaktive; alle fem hovedmål og fristen 18. oktober består. Ældre afsnit er kun erstattet på de her udtrykkeligt beviste kilde-/UI-punkter. Se håndbog 89.251.

## 17. oktober — 4.0.579: almindelig opvarmning skal bevare ærlig, ufuldstændig historik

Den seneste præcise kildekontrol gennemførte hele den almindelige kildeplan og fandt to fejl i prøvekalderne, ikke en ny produktionskørsel. En gammel kommandoliste kontrolleres nu mod sin faktiske, uændrede historiske kilde; den nye vej kontrolleres særskilt, og alle gamle kontroludsagn bevares. Den historiske testvært manglede desuden én fast workflowfil, som det uændrede normale readiness-mål læser dynamisk. Kun denne autentiske fil føjes til værtens materialisering. Begge kommandoforløb og hele det normale readiness-mål består nu lokalt; ingen produktkode, binding eller databasefil ændres af disse to opfølgninger. Ny samlet kontrol på det nye præcise head og faktisk installation/levering er fortsat åbne.

Den beskyttede genoptagelse har faktisk leveret offentlig 4.0.578. Den første almindelige efterfølger stoppede derimod 17. oktober kl. 04.00 dansk tid før ny privat slutpakke og Pages. Den konkrete fejl er reproduceret: en ekstra kalderkontrol accepterede kun én ufuldstændig status, selv om de normale producenter og validatorer lovligt danner andre. Manglende timer skal fortsat være manglende; ingen falsk READY, nuludfyldning eller ændret scoreformel.

Den lokale 4.0.579-kandidat retter kun dette kalderkrav og forbereder den nødvendige originale-bevarende C/I/T- og databaseovergang. Målprøven består 17 tilfælde; en normal 673-dels metadataovergang og den nye SQL-kildeprøve består lokalt. En præcis PostgreSQL-prøve er nu faktisk bestået; ny samlet kildekontrol, installation/genlæsning og almindelig offentlig levering er endnu åbne. Gamle originalvalidatorer og offentliggjort historik bevares.

For netop denne overgang publiceres den nye beskyttede vejrpakke og dens verificerede pointer før den nye beregningstilstand. Før pakkens publicering bevares den gamle pakke/tilstand; efter publicering kan normal gendannelse bruge den nye pakke ved en afbrydelse. Øvrige kode-only-ruter beholder deres rækkefølge. Fejlprøverne bruger normale gemme-, publicerings- og gendannelseskald og skal bevare alle originaler samt undgå gentagelse ved et ukendt skriveudfald. Første præcise GitHub-kontrol bestod Linux-prøverne, men stoppede i databaseprøvens førkontrol før den nye SQL-installation. Efter den rækkevise inventarrettelse er den rigtige PostgreSQL-prøve faktisk bestået på præcis kilde. Derefter afviste kildeplanen den citerede måltestkommando før teststart. Registreringen af den ene nye prøve skal bruge det eksisterende normale argumentformat; parser, testindhold, ukendte kommandoafslag og alle produktkontroller bevares. Ny samlet kontrol på rettelsens præcise head er fortsat påkrævet. Dette er ikke produktionslevering; produktions-SQL er uændret.

Gammel krypteret fremgang kræver en byteeksakt baseline og må ikke ommærkes efter metadataovergangen. Næste sikre vej er derfor en almindelig vejrhentning fra det nye beskyttede B/S med eksisterende RAW-cache; ingen ny historiknulstilling eller GCM-genvej. Cron er pauset. Tidsskyderen holdes separat til efter P0, SOURCE19 forbliver inaktiv, og alle fem mål til 18. oktober er åbne. Se håndbog 89.250 og seneste private checkpoint; ældre status er kun erstattet på disse faktisk beviste punkter.

## 17. oktober — beskyttet gendannelse bevarer de oprindelige kontrolsummer

PR642 har faktisk bestået sin samlede præcise kildekontrol og er merget. Den efterfølgende særlige genoptagelse 38979426989 gendannede den færdige private beregningspakke, men stoppede i trin 58 ved normal gendannelse af den beskyttede beregningstilstand: `RavScore checkpoint state integrity is invalid`. Stoppet var før leverandører, scoring og Pages. De allerede publicerede nye private originaler bevares; ingen ny offentlig generation eller almindelig efterfølger er bevist.

En normal 673-dels prøve reproducerer præcis samme fejl ved alene at vende objekters feltrækkefølge rekursivt. Værdier, rækkefølgen i lister og oprindelige kontrolsummer er uændrede. PostgreSQLs JSONB-lager bevarer ikke objekters feltrækkefølge; det forklarer den reproducerede transportfejl, men rækkefølgen i den faktiske fjernpayload er endnu ikke særskilt bevist. Ingen ændring af numerik eller gamle originaler er påvist.

Den afgrænsede lokale rettelse ligger kun i den beskyttede transportwrapper. Først køres den normale validator. Kun ved den præcise tilstands- eller ledsagertilstands-integritetsfejl må kendte indlejrede felter sættes i den normale producents rækkefølge. Fuld strukturlighed skal bevise uændret indhold, også lister og ukendte felter. Derefter kræves igen den uændrede normale validator og de oprindelige SHA-256- og generationskontroller. Der udstedes ingen nye kontrolsummer eller attesteringer. Ved samme tidspunkt sammenlignes hele det validerede indhold uafhængigt af objekters feltrækkefølge.

Hele den normale beskyttede backup-/restore-prøve bestod lokalt uden skip med den nye regression, som faktisk fejlede før rettelsen. Dette bevis ligger før de sidste to ekstra assertions og samme-tidspunkt-tilfældet; de afventer den endelige præcise CI. En ny test-only PostgreSQL-rundtur skal læse faktisk lagret JSONB og kalde normal beskyttet gendannelse både til tom destination og igen ved samme tidspunkt. Dens syntaks er kontrolleret, men selve rundturen er endnu ikke kørt lokalt på Windows og må kun markeres gennemført efter faktisk kørsel. Den lille produktkritiske kildegate, tre normale transport-/diagnostikmål uden skip, modelkontrollen og otte bindingsforbrugere består. Core, C69/I71/T12, SQL og gemte originaler er uændrede. Ny præcis samlet CI og hosted genoptagelse er åbne; lokale prøver er ikke offentlig levering.

Version 4.0.578/offentlig 4.0.577 og alle fem åbne mål med frist 18. oktober er uændrede. Cron er senest bekræftet slået fra med bevaret tidsplan; SOURCE19 og øvrige tilbageholdte kandidater er inaktive. Næste genoptagelse skal bruge de autentiske allerede gemte nye data gennem normal optagelse, Pages, føraktivering, serverfunktioner og offentlig kontrol; derefter kræves en faktisk almindelig efterfølger før cron. Ingen ny epoch-start, genberegning af den færdige pakke eller SQL-installation følger af rettelsen. Se håndbog 89.249 og privat checkpoint. Ældre daterede udsagn er kun erstattet på de her faktisk beviste trin.

## 17. oktober — oprindeligt fixturebevis bevaret efter testlæserrettelsen

PR642s anden præcise kontrol bestod faktisk native DMI og PostgreSQL, men to tilfælde i den normale epoch-kalderprøve fejlede på samme oversete afhængighed: prøven kontrollerer hele inputvisningstestens kildefingeraftryk. Den første testlæserrettelse havde ændret denne fil. De tidligere fejlede workflowassertions bestod nu; samlet CI var fortsat rød, og de senere trin blev sprunget over. Ingen ny produktionsvejrhentning fejlede i denne kontrol.

Kun den afhængige testlæser tilpasses nu. Den beviser først hele den gennemgåede nye testfil og inverterer derefter præcis dens import og workflowlæser. Det oprindelige hele fixturefingeraftryk, alle gamle assertions, ægte arkiv-/kalderforløb og afvisning af anden kildedrift bevares. Begge normale mål består faktisk lokalt uden skip på 60,329 sekunder, inklusive 673 deles valgte opstart. En søgning efter begge relevante kildepins og kalderfilens afhængigheder fandt ingen yderligere låst læser, der skal ændres.

Dette er en testopfølgning, ikke en ændring af produkt, data, kildeprioritet, sikkerhedskrav, SQL, bindinger eller håndbogens produktbeskrivelse. Ny samlet kontrol på det nye eksakte head kræves før merge og den afgrænsede genoptagelse af den færdige private generation. Ingen ny offentlig generation er leveret her; cron er fortsat pauset, og alle fem mål til 18. oktober er åbne.

## 16. oktober — PR642: præcise workflowlæsere før ny samlet kontrol

PR642s første kildekontrol bestod faktisk native DMI og PostgreSQL, men fejlede i to gamle workflowassertions: epochens gemme-/gendannelsesprøve og den normale RavScore-generator. Den nye, som udgangspunkt frakoblede rutes præfiks gjorde deres gamle tekstlæsning forkert. Kun disse testlæsere føres gennem den eksisterende hashbundne helfil-inverse; alle oprindelige assertions bevares.

En fremadrettet gennemgang af den endnu ikke nåede DMI-kapacitetskontrol fandt samme konkrete fejl i dens WAM- og RAW-gemmekontroller. Begge bruger nu samme præcise inverse, uden ændring af de gamle krav, produktkode eller CI-listen. Generator, ægte lokal epoch-gemning/gendannelse og de to berørte kapacitetsprøver består målrettet. Det lokale Windows-runtime krævede geninstallation af Requests; fuld native ecCodes er fortsat GitHub-bevis, ikke et lokalt PASS.

Ny samlet kontrol på det nye eksakte head kræves før merge. Ingen ny vejrhentning, SQL-installation, Pages-levering eller offentlig effekt er udført af denne testopfølgning. Cron er pauset; alle fem mål til 18. oktober er fortsat åbne. Version, bindingskontrakter og håndbogens produktbeskrivelse er uændrede.

## 16. oktober — genbrug færdig privat generation gennem hele efterkæden

Den nye, som udgangspunkt frakoblede rute optager kun den aktuelt autentificerede færdige private pakke og dens sammenhørende gemte beregningstilstand. Den låser pointer/version, oprindeligt datasæt-id, genereringstid, target, model-/lagerkontrakter, filinventar og producentens faktiske Git-forfædre. Normal genberegning af den gemte tilstand skal være identisk med den centralt gemte. Originaler og historiske scorer bevares.

Leverandører, progressgendannelse, punktaktivering og selve vejrberegningen springes fysisk over. Vejrtrinnet bliver derfor ikke succes; den særlige optagelse har sit eget faktiske udfald. Den normale efterkæde skal stadig gennemføre proveniens, offentlig genopbygning, hård no-loss, streng runtimekontrol, produktions-/releasekontroller, gemning/genlæsning, privat adgangskontrol, præcis Pages-forsegling, holdbar føraktivering, tre serverfunktioner, readiness og offentlig levering. En byteidentisk privat samme-time-publicering er genbrug, ikke en ny gemning. Ukendt eller ændret central kilde, kalibreringsflag eller profil afvises før publicering; målt opvarmning kræver den faktiske allerede tilladte centrale tilstand.

Den normale lokale målprøve har nu faktisk kaldt både optagelse og efterkontrol med normalt bygget tilstand for 673 dele og normalt gemt checkpoint. Et andet gyldigt checkpoint afvises. Normale operational-prøver afviser ændret kilde/profil, forkert eller ukendt kalibrering, uacceptabel opvarmning og streng auditfejl. Disse lokale beviser er ikke præcis samlet CI eller produktionseffekt.

Version 4.0.578/offentlig 4.0.577, installeret databasebinding og de fem åbne mål til 18. oktober er uændrede. Ingen ny epoch-start, leverandørhentning eller SQL-installation følger heraf. Cron forbliver pauset; SOURCE19 og øvrige tilbageholdte kandidater aktiveres ikke. Efter faktisk første offentlig genopretning kræves en almindelig efterfølger fra de gemte nye data før cron. Se håndbog 89.248 og privat checkpoint; tidligere daterede tekster bevares som historik.

## 16. oktober — historikdækning er ikke en anden opstart

PR640 er kildeleveret efter præcis samlet GitHub-kontrol. Den efterfølgende providerfri genoptagelse gennemførte faktisk beregningen, den videnskabelige strøm-/gitterkontrol, offentlig genopbygning, hård databevarelse og produktions-/releasekontroller. Nyt atomisk checkpoint og ny privat beregningspakke blev faktisk publiceret og genlæst; originalarkivet bevares. Kørslen stoppede senere før Pages-upload og de tre serverfunktioner, fordi den strenge strømlevering kræver en grøn historikkontrol.

Den konkrete kontrolfejl er reproduceret med den normale tilstandsbygger: to dele med samme ægte nye opstart, men henholdsvis 48/0 og 47/1 komplette/ukendte historiktimer, blev talt som forskellige cohorts. Rettelsen bruger kun en fælles proveniensidentitet efter fuld kontrol af den enkelte dels sandfærdige mærkning, regnskab, recovery, kilde og eksakte aktuelle target. Begge nationale enkelt-cohort-værn bevares. Ukendt, falsk, forskudt, migreret eller fortsat historik må ikke blandes ind som ny opstart. Ingen data, oprindelige mærkninger, scoreformel eller model-/SQL-binding ændres.

Tre positive og 13 negative måltilfælde samt hele den eksisterende nationale 210/673-audittest består i samme private normale kildekomposition uden netkald. ROOT har gennemgået og materialiseret de to eksakte kildefiler. Fuld kildeinverse, normal modelberegning, otte bindingsforbrugere, RDKS, sikkerhed, håndbog og den lille produktkritiske gate består; C69/I71/T12 og udstedte SQL-filer er uændrede. Den første lokale gateaflæsning ramte Windows' Python-alias; samme gate består med den allerede installerede runtime, uden produktændring. Dette er ikke præcis CI eller ny offentlig effekt.

Den fremadrettede leveringsgennemgang fandt, at almindelig genberegning ved samme time ville skabe et nyt datasæt-id og ramme den hårde private samme-time-kontrol. Den generiske kode-only-rute mangler desuden strømovergangens obligatoriske Pages-/føraktiverings-/serverrækkefølge. Derfor forberedes en afgrænset adgang for den allerede gemte nye pakke til den eksisterende fulde efterkæde; identitet, numerik, originaler og alle reelle guards skal bevares. Ingen ny epoch-start eller leverandørhentning følger af forberedelsen. Målt opvarmning kræver fortsat faktisk central accept; et ukendt kalibreringsflag må ikke gættes.

Pages, ny offentlig generation og en faktisk almindelig efterfølger er fortsat åbne. Cron er pauset med bevaret tidsplan; SOURCE19 og øvrige tilbageholdte kandidater aktiveres ikke. Version 4.0.578/offentlig 4.0.577 og alle fem åbne mål med frist 18. oktober er uændrede. Se håndbog 89.247. Ældre status er kun erstattet på de her dokumenterede faktiske trin.

## 16. oktober — bevar gyldige øvrige vejrfelter uden at genindføre gammel strøm

En fremadrettet gennemgang har fundet et konkret kalderhul i den nye historiks beregning: komponentplanen kan kvalificere gyldige gemte vind-, bølge-, vandstands- og vandtemperaturdata, som derefter ikke følger med til selve scorerens input. Den nye historiks isolation af gammel strøm, hukommelse, replay og donorer er korrekt og skal bevares. Fundet er kildebevist; det er ikke et påvist tab i den stoppede produktionskørsel 389312.

Den afgrænsede rettelse fører kun de fire øvrige vejrfamilier videre gennem de normale merger-, identitets- og provenienskontroller. Både Feggesund-forhåndskontrollen og selve scoringen bruger samme afgrænsede bro før normal bølgeproxy og strømpilot; den faktiske valgte datamap bevares til gemning. Gammel strøm eller strømhukommelse får ingen ny adgang, og den almindelige rute er uændret. Kildeprioritet, centralt valgte kilder, de syv kystzoners kildeafgrænsning, gyldige originaler, T+3-støtte og hård no-loss bevares; manglende data må ikke omklassificeres som gyldige.

Den normale komponentforbindelsesprøve består i den gennemgåede lokale kildekomposition med fem prøver uden skip på 1,508 sekunder. Samme endelige prøve reproducerer fejlen i én ny regression mod den oprindelige updater; alle fire gamle tilfælde består. Regressionen påviser de fire manglende vejrfamilier. Prøverne når den virkelige merge-, proxy- og adgangskontrol, den valgte datamap samt pakkens normale serialisering/genlæsning af 121 timer med T+3-støtte. Den normale indgangsprøve består også med 25 prøver uden skip på 0,358 sekunder. Fire præcise testinverser og fire mutationsnegativer bevarer de gamle kildehashes og kontrolorakler; fysiske checkpointfejlprøver er uændrede. ROOTs efterfølgende normale målkørsel i faktiske checkoutfiler består alle 32 prøver uden skip på 1,803 sekunder: fem komponentforbindelsesprøver, 25 indgangsprøver samt én bulk- og én atomisk tupleprøve. Produktrettelsen er alene 32 updaterlinjer. Det er lokale, syntetiske kildebeviser, ikke bevis for tab eller rettet dækning i en faktisk vejrgeneration.

Dette er en lille fremadrettet kalderrettelse, ikke en model-, scoreformel-, SQL-, bindings-, administrator- eller geometriændring. Ny præcis kildekontrol, sikker levering, faktisk checkpoint-gendannelse og ny offentlig generation udestår. Første nye generation skal bestå normal beregning, databevarelse, gemning/genlæsning, upload, Pages og offentlig kontrol; en faktisk almindelig efterfølger kræves fortsat før cron-genaktivering. Version 4.0.578 og offentlig 4.0.577 er uændrede. Cron er pauset med bevaret tidsplan, og SOURCE19 samt øvrige tilbageholdte leverancer forbliver inaktive. Alle fem mål er åbne med frist 18. oktober. Se håndbog 89.246; tidligere dokumentation bevares som historik.

## 16. oktober — genoptagelsens gamle strømforventning holdes ude af den nye historik

PR638 har faktisk bestået hele sin præcise GitHub-kontrol inklusive PostgreSQL og er sikkert kildeleveret på main. Den efterfølgende providerfri genoptagelse gendannede og autentificerede faktisk checkpointets oprindelige time 16. oktober kl. 12 dansk tid, RAW-cachen og den nye arbejdsbaseline. DMI-trinnet var cache-only og delvist, med nul downloadede bytes eller nybehandlede aktiver; det var ikke fuld READY eller bevis for fuld dækning. De gemte Copernicus-/Open-Meteo-kilder samt strøm- og historiklukningen bestod.

Beregningen stoppede kl. 19.12.57 dansk tid på WEATHER_STATE_EPOCH_TRANSITION_COLLISION: den ældre originalforventningsrute blev fejlagtigt valgt ved checkpoint-only og sendte gammel strømforventning ind i den nye historik. Kollisionsværnet afviste korrekt. Den snævre selectorrettelse holder hele denne ældre rute ude ved både ny-start- og epoch-genoptagelsesflaget. Dermed forbliver dens tre afledte miljøfelter tomme ved normalt skip. Den almindelige historiske checkpointvej og produktets strenge kollisionsværn bevares; ingen gammel numerisk strøm godkendes som ny.

Nyt krypteret fremskridt og RAW er faktisk gemt i fjerncachen. Det nye checkpoint er endnu ikke selv GCM-gendannet. Beregningen stoppede før nye conditions og før publicering af ny S/B; fuld beregningspakke, Pages og ny offentlig generation blev ikke leveret. En kildegennemgang fandt ingen yderligere konkret gammel/ny-flagkollision i resten af kæden, men er ikke bevis for fremtidig produktionssucces.

Den faktiske normale workflowprøve består lokalt med otte prøver uden skip på 0,445 sekunder. De syv gamle tilfælde bevares, og den nye prøve kontrollerer 15 selectorvalg, seks mutationsnegativer, de tre afledte miljøfelter, den ydre kalders flagforbindelse og det uændrede produktværn. Produktrettelsen er kun én if-linje i workflowet; hele vejropdatereren er byteuændret. Denne lokale prøve er ikke præcis samlet GitHub-kontrol eller offentlig genopretning.

Ny præcis kildekontrol, sikker levering og faktisk genoptagelse fra det bedst egnede autentiske checkpoint udestår. Oprindelig time, arkiv, egen eksakt RAW-kilde, gyldige originaler, no-loss, kildeprioritet, budgetter og alle efterkontroller bevares. Først en verificeret ny generation gennem gemning/genlæsning, upload, Pages og offentlig kontrol og derefter en faktisk almindelig efterfølger kan begrunde cron-genaktivering. Version 4.0.578 og offentlig 4.0.577 er uændrede. Cron er pauset med bevaret tidsplan; SOURCE19 og øvrige tilbageholdte leverancer aktiveres ikke. Alle fem mål er åbne med frist 18. oktober. Se håndbog 89.245; tidligere daterede tekster er kun erstattet på de konkret gennemførte punkter.

## 16. oktober — PR638: sidste kapacitetsprøves præcise genoptagelsesrute

Kontrol 38919405521 på 01dc bestod faktisk PostgreSQL, hele kildekontrollen og Copernicus-prøven. Den sidste DMI-kapacitetsprøve kørte alle 71 tilfælde: 70 bestod, mens ét gammelt workflow-orakel forventede fallback-udtrykket fra før den særskilte checkpoint-genoptagelse. Hele fejlloggen er bevaret privat før udvalg. Det er en kildeprøvefejl, ikke en ny fejlet vejrhentning.

Opfølgningen udvider alene den normale prøve til den eksakte gennemgåede genoptagelsesrute og bevarer det gamle standard-/fresh-epoch-orakel, kandidatadskillelsen, faktisk udtryksevaluering og mutationsnegativer. Produktkode, kildeprioritet, budgetter, SQL, model og sikkerhedskrav ændres ikke. Hele den berørte normale prøve består faktisk lokalt uden skip på 0,672 sekund, og RDKS består; ny samlet kontrol på det præcise head kræves fortsat. Ingen levering eller genoptagelse er udført. Cron er pauset. Alle fem mål til 18. oktober forbliver åbne; tidligere dokumentation bevares nedenfor.

## 16. oktober — PR638: fire konkrete kontrolprøver rettet

Den præcise kildekontrol på ca109 fejlede i fire kontrolkommandoer, ikke i en ny vejrhentning. Tre prøver forventede den gamle grænse: fresh-only-forbuddet mod original-target-restore, den første i stedet for den normale branches DMI-assertion og de tidligere 19 workflow-inputs. De gamle orakler bevares gennem præcis projektion eller korrekt brancherækkefølge; den nye genoptagelsesgrænse har særskilte præcise kontroller og mutationsnegativer. Den fjerde prøves Linux-output gik forkert til /dev/stdout; den bruger nu sin egen fysiske outputfil som GitHub. Linux kører fortsat faktisk Bash, mens den eksplicit valgte lokale POSIX-shell ikke kaldes Linux-bevis.

Alle fire berørte mål består lokalt; den normale progressprøves to eksisterende Linux-Bash-tilfælde er fortsat Windows-skippet. Langt tidligere beståede prøver gentages ikke lokalt uden grund. Ingen produktbytes, scoreformel, kildeprioritet, data, SQL, version eller håndbog ændres af denne testopfølgning. Ny præcis samlet CI, genoptagelse og offentlig effekt udestår; alle fem mål er åbne. Det fulde første fejlloggrundlag er bevaret privat.

## 16. oktober — providerfri forhåndskontrol ved epoch-genoptagelse

Den særskilte epoch-checkpoint-rute kunne betinget spørge DMI om modelmetadata i den lette forhåndskontrol, før den senere lukkede leverandørindgange. Ruten skal nu vælge beregning direkte, når både checkpoint-only og epoch-checkpoint-reentry er slået til. Den må ikke materialisere preflight-state eller kalde den normale DMI-probe. Almindelige kørsler, budgetter, originale data, kildeprioritet, scoreformel og alle efterdatagates bevares. Det normale mål består lokalt i sine statiske assertions; den udtrukne POSIX-guard består desuden 25 flagkombinationer i den eksisterende lokale shell. Faktisk Bash-kørsel er åbent Linux-bevis, ikke et lokalt PASS. Normal workflowrækkefølge og RDKS består. Præcis samlet CI og faktisk genoptagelse/offentlig effekt udestår; dette er ikke en ny påvist produktionsfejl eller en leveret vejrgeneration.

## 16. oktober — PR637: manglende historisk testinverse

PR637s præcise kildekontrol fejlede i fem mål. Den fælles årsag er en manglende kontroladapter: updaterens nye ATOMIC_COMPONENT_TUPLE_KEYS-import og shared-modulets tilsvarende eksport indgik ikke i testens historiske whole-inverse; integrated-generator bruger samme inverse. Rettelsen afgrænses til denne testadapter med alle gamle hele kildehashes og assertions bevaret. De gennemgåede produktbytes ændres ikke.

De fire berørte normale indgangsmål og den normale RavScore-generatortest består nu lokalt uden skip; den første CI-fejl bevares som RED-evidens. En ny præcis CI kræves før levering. Fundet frikender ikke produktionsdata og er ikke bevis for GCM-genoptagelse, ny B/S eller offentlig levering. Version 4.0.578, model og SQL er uændrede; håndbog 89.243/89.244 og tidligere historik bevares. Alle fem mål er fortsat åbne til 18. oktober.

## 16. oktober — særskilt providerfri epoch-checkpoint-genoptagelse (4.0.578)

Der forberedes en særskilt, som udgangspunkt frakoblet genoptagelse af et eksakt epoch-checkpoint uden nye providerkald eller SQL-installation. Samme autentiske gamle B/S-arkiv og den allerede installerede nye databasekontrakt skal genlæses skrivefrit, før en særskilt ny arbejdsbaseline, den ægte inputvisning, baselinecapture og GCM-gendannelse bindes til checkpointets oprindelige target og aktuelle registry. Cipher og RAW skal komme fra den eksakt valgte kilde.

Kun den arkividentiske gamle aktive arbejdskopi må isoleres; originaler og cipher bevares. En aktiv progresskopi kræver særskilt optagelse, og en ukendt anden aktiv kopi afvises. Almindelige standardruter, historik, kildeprioritet, budgetter og efterkontroller bevares. Den samlede normale lokale prøve består på 106,911 sekunder uden skip med syntetisk arkiv for 673 dele, normal ledger og GCM-gemning/genoptagelse gennem den normale Python-kalder ved oprindeligt target. Negative tilfælde, 180 minutters efterbehandlingsreserve og afsluttende prøver af seks faktiske filbeskrivere indgår; den friske rutes budget er uændret.

Lokale prøver og fjerncachemetadata er ikke faktisk GCM-gendannelse, ny B/S, Pages eller offentlig levering. Præcis CI, hosted readiness og kontrolleret genoptagelse udestår. Version 4.0.578 og offentlig 4.0.577 er uændrede; cron er pauset, og alle fem mål er åbne med frist 18. oktober. Se håndbog 89.244; tidligere dateret tekst bevares som historik.

## 16. oktober — rettet manglende ESM-forbindelse i vejrberegningen (4.0.578)

Vejrkørslen stoppede 16. oktober kl. 14.41.44 dansk tid i beregningens trin 125, fordi ATOMIC_COMPONENT_TUPLE_KEYS efter moduludtræk ikke blev eksporteret og importeret af den faktiske ESM-kalder. Den lokale rettelse er alene disse to forbindelser. En ny normal ESM-regression reproducerer ReferenceError på d0 og består på rettelsen; hele det berørte mål består på 0,45 sekunder, og de 23 tidligere beståede sammensætningsprøver genbruges. Model, numerik, score, geometri og SQL er uændrede.

DMI var delvis; CP og OM var gennemført før stoppet. Krypteret fremgang er gemt lokalt og registreret i fjerncachen, men er endnu ikke GCM-autentificeret ved restore. Ingen ny B/S, Pages eller offentlig generation blev leveret. Præcis CI, sikker kildelevering og produktionsvirkning udestår. Providerfri genoptagelse er en separat forberedelse, ikke del af denne rettelse. Cron er pauset; offentlig generation er fortsat fra 13. oktober/version 4.0.577. Alle fem mål er åbne til 18. oktober.

Version 4.0.578 er uændret. Se håndbog 89.243. De tidligere daterede tekster bevares som historik; denne rettelse ændrer ikke øvrige leverings- eller sikkerhedskrav.

## 16. oktober — isoleret gammel aktiv DMI-cache ved ny start

Den normale kalder havde et betinget hul: den arkiverede aktive DMI-cache kunne blive installeret som arbejdskopi, selv om den nye start ellers holdt gammel strømtilstand adskilt. Det er kildebevist, ikke påvist som fejl i den igangværende vejrhentning. Rettelsen kræver den ægte, uigennemsigtige arkivbundne inputvisning og hele pakkens kontrolsum fra samme faktisk læste filbeskrivelse. Kun den gamle aktive arbejdskopi udelades; dens destination skal være fraværende. Intet flyttes eller slettes. Originale B/S, RAW, alle øvrige filer og normal adfærd uden denne inputvisning bevares.

Én normal prøve reproducerede fejlen og består efter rettelsen på 76,9 sekunder uden skip. Første nye gemning, offentlig levering og almindelige efterfølger er ikke afprøvet. En fremadrettet rettelse reparerer ikke en allerede gemt ny B-pakke: faktisk READY, forfremmet kandidat og den strenge aktive kopi skal kontrolleres før normal genbrug. Den aktuelle vejrhentning er i DMI-fasen. PR633s præcise samlede kildekontrol er faktisk bestået, inklusive PostgreSQL. Den nye cacheisolationsrettelse ovenpå PR633 har endnu ikke sin egen præcise kildekontrol.

Version 4.0.578 og offentlig 4.0.577 er uændrede. Cron er pauset; SOURCE19 aktiveres ikke. Alle fem mål er åbne med frist 18. oktober. Se håndbog 89.240; tidligere dateret tekst bevares som historik.

## 16. oktober — fast runner og afgrænset assistentkontrol (4.0.578)

Præcis 22 runnerfelter i ni vejr-, genopretnings-, Pages-, overvågnings- og kildekontrolworkflows er lokalt fastlagt til `ubuntu-24.04`. Fratrukket den særskilte gennemgåede PR630-læserdelta er alle øvrige workflowbytes, herunder epoch-adskillelsen fra PR632, den tidlige PostgreSQL-kontrol, budgetter og sikkerhedskrav, bevaret. Versionen er fortsat 4.0.578.

Samme lokale kildeleverance sammensætter den allerede gennemgåede PR630-konsollæser med runnerfastlåsningen. Læseren er en særskilt, fast og skrivefri driftskontrol med normal main-, kilde- og writer-afgrænsning; den ændrer hverken offentlig assistentfunktion, viden eller vejrfunktion. De 34 tidligere beståede offlineforløb genbruges på læserens uændrede kode. PR632 er faktisk merget, og den efterfølgende epoch-kørsel er startet; udfald og ny offentlig generation er endnu ikke verificeret. Faktisk logaflæsning, AI-årsagsbevis og præcis CI for denne sammensætning er fortsat åbne. Se håndbog 89.216; runnergrænsen står i 89.239.

GitHub har annonceret automatisk OS-skift for `ubuntu-latest` fra 19. oktober 2026, efter arbejdsfristen 18. oktober ([officiel runnerplan](https://github.com/actions/runner-images/issues/14748)). Fastlåsningen forhindrer dette OS-major-skift, men fryser ikke pakkeopdateringer eller garanterer kapacitet. Præcis CI og offentlig virkning af denne kildeændring er endnu ikke verificeret.

## 16. oktober — arkiv og database gennemført; ældre kalderrute skal holdes adskilt

Den præcise PR629-kildekontrol, inklusive faktisk PostgreSQL, består. Første engangskørsel har faktisk arkiveret og genlæst de gamle B/S-originaler og seks offentlige filer samt installeret og genlæst den uændrede 230-overgang og den nye native-identitetsbinding. Den efterfølgende autentificerede NEW-arbejdsbaseline bestod også. Disse trin er nu produktionsbeviser og erstatter de ældre afventningsudsagn alene på disse punkter.

Kørslen stoppede derefter før leverandørerne: en gammel 11Z-genopretningsklassifikation forsøgte at læse metadata, som den særskilte nye-start-rute korrekt ikke opretter. Kaldergennemgangen fandt også den gamle engangs-DMI-PART-donor som forkert krav til den nye start. De to lokale selectors udelukker kun disse ældre specialruter ved det eksplicitte epoch-flag. Faktiske inlinekroppe reproducerer begge fejl mod den ægte før-YAML; hele det berørte mål består derefter med syv prøver uden skip, inklusive almindelig/default/native-adfærd og gamle donor-/afvisningsgrene. Den normale reusable-workflowprøve og RDKS består også. Den skrivefri gennemgang af hele kalderen fandt ikke flere konkrete fil-/legacy-rutehuller; den er ikke et nyt produktionsbevis. Ingen nye vejrdata, ny scoregeneration eller nyt offentligt deploy er leveret i det stoppede forsøg.

Version er fortsat 4.0.578; offentlig version er 4.0.577. Cron er pauset med uændret tidsplan. Den nye rettelse kræver præcis kildekontrol og sikker levering før et begrundet nyt forsøg. Et allerede installeret databasetrin må kun genbruges efter faktisk readback; ukendt udfald må ikke gentages blindt. Første nye generation og dens almindelige efterfølger skal verificeres gennem normal gemning, genlæsning, upload og Pages før cron. SOURCE19 og øvrige tilbageholdte leverancer forbliver inaktive, alle fem mål åbne. Se håndbog 89.239 og det private checkpoint.

## 16. oktober — bevaret arkiv og ny fremadrettet historik

Ejeren har nu valgt at bevare det gamle datasæt som et selvstændigt, verificeret arkiv og begynde en ny fremadrettet strøm- og scorehistorik. Det erstatter historikbroen som den primære genopretningsvej. Den gamle fortolkning må ikke levere numerisk initialtilstand til den nye historik. Originale B/S, den faktisk offentliggjorte generation og dens scoreværdier må ikke slettes eller ommærkes. Den almindelige rullende current/previous-opbevaring er ikke i sig selv permanent arkivering.

Den særskilte, som udgangspunkt frakoblede engangsvej skal først autentificere de oprindelige pakker med deres ægte tidligere kode, gemme særskilte private arkivobjekter og genlæse dem. Den nye beregning bruger en særskilt typesikret inputvisning uden gamle scoretilstande, aktiveringsindsprøjtninger eller gamle numeriske strøm-donorer. De oprindelige vejrdata bevares særskilt til den normale databevarelseskontrol. Nye strømværdier skal stadig bestå de normale native-, proveniens- og OWNER-kontroller. Manglende historik er ukendt/opvarmning, ikke nul eller kunstig READY.

Engangskørslen må ikke blot forlænge leverandørtiden. Den eksisterende udvidede profils nominelle led kan overskride dens samlede jobtid allerede før fulde kontroller og upload. Den lokale nye profil forberedes med højst 360 minutter og en målt reserve på 180 minutter til efterbehandling, med fasekontroller før leverandørerne. Almindelige kørsler beholder 230 minutter og deres normale budgetter. Fejlworkerens fire minutter, fysisk proceslukning, kildeprioritet, grænser og alle efterdatagates bevares. Mere tid er ikke garanti for tilgængelige DMI-timer eller fuld dækning.

Lokale prøver viser arkivgemning/genlæsning samt alle 673 kystdele fra ærlig ny opvarmning gennem normal checkpointgemning og genlæsning til en almindelig efterfølger uden nyt startflag. Det er ikke produktionsarkiv, faktisk SQL-installation eller offentlig levering. Normal kalderintegration, samlet præcis kilde-/Linux-/PostgreSQL-kontrol, første nye generation gennem upload/Pages og en faktisk almindelig efterfølger fra gemt ny tilstand skal fortsat verificeres. De seneste to PR629-fejl var kildekontroller, ikke nye fejlede vejrhentninger.

Lokal version er fortsat 4.0.578; offentlig version er 4.0.577. Cron er deaktiveret med bevaret tidsplan og genaktiveres først efter verificeret genopretning. Ingen ny start er udført i produktionen. SOURCE19 og de øvrige tilbageholdte leverancer aktiveres ikke af denne beslutning. Alle fem arbejdsområder er fortsat åbne med frist 18. oktober. Tidligere krav om numerisk videreførelse fra gammel historik er erstattet alene for den udtrykkeligt besluttede, arkivbevarende nye start; øvrige sikkerheds- og databevarelsesgrænser består. Se håndbog 89.238 og privat checkpoint.

## 16. oktober — lokal 4.0.578: native originaler og sikker arbejdsbaseline

De to normale årsager er nu lokalt rettet og frosset: sammenligningen af administratorens fulde punkt med Pythons tekniske punkt afrundet til syv decimaler samt blandingen af et eksisterende eget nyt native endepunkt og et manglende gammelt endepunkt. Kun det hele fulde punkt eller det hele punkt efter Pythons eksakte afrundingsregel accepteres. Egne eksisterende originaler og deres samplingbeviser bevares; kun faktisk manglende gamle endepunkter genafkodes. Dokument, rolle og kystdel må ikke blandes, og normal projektion, fuld præcision, filkontrol og fysisk lukning kræves fortsat. Ingen nærhedstolerance, nye DMI-tal eller omskrivning af administratorpunkter indføres.

Lokal version 4.0.578 er faktisk udstedt med C69 2786145, I71 aa1e364 og T12 15f0eb samt den nye append-only migration 20261016060000_native_sampling_identity_original_bound_successor.sql. Filantallene er uændrede; identiteterne er nye. Bindingen og SQL-kilden er ikke installeret. Gamle 220/230-SQL, deres pins, originale B/S og offentliggjorte historiske scorer bevares byteuændret.

Den typesikre lokale overgang autentificerer den gamle I71-baseline med dens ægte gamle kode og opretter en særskilt ny arbejdsbaseline. Den normale prøve omfatter alle 673 kystdele og viser kun metadataovergang med nul genberegnede zoner, nul genberegnede modelvarianter og nul reparerede fortsættelser. Fem tilstande for kystpunkternes klargøring bevares gennem gamle og nye normale validatorer i en separat arbejdskopi; afventende administratorændringer udføres ikke. Disse beviser er ikke ny numerisk kildeadgang eller faktisk gendannelse fra cloud.

Den særskilte installationsrute kræver rækkefølgen installeret 220, uændret 230 og derpå den nye binding med selvstændig genlæsning efter hvert trin. Ukendt udfald må ikke gentages blindt. Den almindelige readiness- og kodeopdateringsrute må kun se den nye binding som allerede installeret, aldrig bruge gamle tilladelser til at installere den. Gammel krypteret fremgang, originale data og den nye arbejdsbaseline holdes adskilt gennem den normale checkpointvej.

Målrettede lokale prøver af originalidentitet, blandede endepunkter, afrundingsparitet, databevarelse, arbejdsbaseline, installation og historiske/aktuelle readiness-kontrakter består. Den nye præcise samlede CI, Linux/native, PostgreSQL, faktisk SQL-installation, checkpoint-genoptagelse, cachegemning/genbrug, upload, deploy og offentlig effekt er fortsat åbne. Scoreformel, kildeprioritet, administratoropsætning, geometri, storage-ABI, tidsbudgetter og hård no-loss er uændrede.

Offentlig version er fortsat 4.0.577. Cron er deaktiveret med tidsplanen bevaret og må først genaktiveres efter verificeret levering. SOURCE19, samlet statistikaktivering og den separate assistentkandidat aktiveres ikke. Alle fem mål er åbne med frist 18. oktober. Stående autoritet dækker nødvendigt aftalt rutinearbejde uden gentagne spørgsmål; konkrete afvisninger og sikkerhedsgrænser består. Tidligere afventningsstatus er erstattet alene på de faktisk gennemførte lokale trin. Se håndbog 89.237.

## 4.0.578 — lokal native-identitetsrettelse, 16. oktober 2026

- Rettet de normale punktidentitets- og blandingsfejl uden ændring af scoreformel, administratorpunkter eller gamle originaler.
- Udstedt nye præcise C/I/T-bindinger og én append-only SQL-efterfølger; ingen installation eller offentlig levering er udført.
- Sammenført typesikker gammel baseline til særskilt ny arbejdsbaseline, bevaret klargøringstilstand og eksplicit sekventiel installationsrute. Lokale målbeviser er ikke CI-, PostgreSQL- eller produktionsevidens.

## 16. oktober — egne originalfiler og kausal genafkodning

PR626-kontrollen og den autentificerede skrivefri kontrol af normalt valgte strømendepunkter er faktisk gennemført. De rapporterede stop skyldes manglende native endepunkter, ikke påviste ugyldige DMI-tal. Første stop pr. kystdel er fortsat en delvis timegennemgang, ikke en frifindelse af alle øvrige timer.

Den nye lokale plan bruger kun metadata til at finde en entydig, komplet filidentitet i samme autentificerede dokument. Filmetadata kan være registreret ved egen eller en anden kystdel; strømværdier må aldrig lånes fra andre dele. Manglende egne native tal genskabes kun fra egne eksakte RAW-bytes med den fastlagte tidligere afkodningskontekst, fuld præcision, fuld gennemlæsning og bevist fysisk lukning. Korrigeret ny afkodning holdes separat. Uændrede prognosevidner skal stadig bestå normal projektion; OWNER og hård no-loss bevares. Metadata eller en plan er ikke et originalbevis.

En ny gennemgået producent var ikke optaget i den historiske originalmodtagers præcise producentliste og blev derfor sikkert afvist. Det er en reel bindingsfejl i produktet, ikke kun en forældet prøve. Den lokale rettelse optager kun denne eksakte producent og kræver ni faste kildehashes for de seks nye originalmoduler, den normale historikplanlægger, vejropdatereren og genopretningsforberedelsen. Manglende eller ændrede moduler og ukendte byteudgaver afvises fortsat. Gamle familie- og producentbindinger samt hele den tidligere referencefil bevares.

Højst tre timers støtte i hver ende gælder kun egne nødvendige native timepar, ikke en længere scorehorisont eller generel opbevaring. Originale B/S og historiske scorer ændres ikke. Lokale og native delprøver er ikke fuld præcis kildekontrol eller bevis for faktisk originalgendannelse, cachegemning/genbrug, upload, deploy eller offentlig levering. Disse trin, en fungerende ny generation og senere cron-genaktivering er åbne; tidsplanen er uændret.

Version 4.0.577, I71/C69/T12, storage-ABI, SQL, model, scoreformel, kildeprioritet, admin/geometri og budgetter er uændrede. SOURCE19, den bevarede assistentkandidat og statistikaktivering forbliver inaktive. Alle fem mål er fortsat åbne med frist 18. oktober. Stående autoritet dækker nødvendigt rutinearbejde i det godkendte forløb; konkrete afvisninger og sikkerhedsgrænser ophæves ikke. Tidligere status om afventende PR626-kontrol og årsagsaflæsning er erstattet alene på de gennemførte trin. Se håndbog 89.236 og privat checkpoint.

## 16. oktober — kildeleveret originalrettelse og valgt-endepunktskontrol

PR625 er faktisk kildeleveret efter præcis Linux/native/source/PostgreSQL-kontrol. Genopretningen gendannede checkpoint og RAW-cache, men stoppede i valgt-endepunktsforberedelsen før DMI-kald, cachegemning, beregning og deploy. Kildegrønt er ikke offentlig genopretning.

Det samme faste stop dækker to forskellige steder: afvist original-endepunktsbevis eller sanitizertab uden bevist valgt erstatning. Den lokale default-OFF skrivefri kontrol følger den samme normale private udvælgelse og rapporterer første stop pr. kystdel med faste årsager. Den må ikke fremstille en delvis gennemgang som fuld dækning. Den er begrænset til de to allerede navngivne checkpoints, kræver normal autentifikation og afviser RAW-restore, providerkald, planfil, SAVE og scorebygning. Enkel target-48h-inddeling er kun diagnostik; initialtilstand, replay, egne brackets og holdstøtte må ikke ignoreres.

Ny præcis kildekontrol, faktisk årsagsaflæsning og en helkæderettelse er åbne. Originaler, strømkontrol, no-loss, I71, C69, T12, SQL, kildeprioritet, admin/geometri og budgetter bevares. Ingen isoleret revision eller øvrig produktionslevering aktiveres. Cron forbliver deaktiveret med uændret tidsplan. Alle fem mål og fristen 18. oktober består. Se håndbog 89.235 og privat checkpoint; tidligere lokalstatus om PR625 er erstattet alene på de faktisk gennemførte kildetrin.

## 16. oktober — lokale originaler først og fælles normal udvælgelse

PR624 er kildeleveret efter præcis Linux/native/source/PostgreSQL-kontrol. Den efterfølgende genopretning passerede faktisk CLI-opstart og autentificeret forberedelse, men stoppede på utilgængelig historisk original før cachegemning. Det er ikke bevis for ugyldige DMI-data eller en ny offentlig generation. Den nye skrivefri audit af det nyere gemte checkpoint er gennemført med normal baseline og fuld autentifikation; manifestfravær er fortsat ikke bevis for fysisk fravær i alle arkiver.

To konkrete forhold er reproduceret lokalt: genopretningen spurgte DMI før verificerbar lokal genbrug, og den uafhængige donoroptælling kunne kræve en gammel original, selv om normal privat udvælgelse valgte dens fuldt kvalificerede samme-original-efterfølger. Kildekandidaten prøver nu lokal original gennem den normale ejede læser før netværk. Fejl i indhold, capture, hoveder, EOF, fysisk lukning eller en fil, som forsvinder under læsning, må aldrig blive et netværksfallback. Kun faktisk oprindeligt fravær må gå videre til den præcise historiske DMI-revision.

Ejeren har særskilt godkendt, at de eksisterende rene record-, retention- og mergefunktioner flyttes uændret til ét importsikkert fællesmodul. Den normale vejrhentning bruger samme funktioner som før; byteinverse og målprøver bevarer den gamle normale adfærd. Genopretningens behov skal følge den faktiske private udvælgelse, bevaret tilstand, originale timeforløb og fuldt beviste native endepunkter, ikke PUBLIC alene, en proofmarkør eller kopieret topmetadata til en manglende bracket. Manglende nødvendige originalbeviser forbliver et ærligt stop. Nul faktisk behov må ikke fremstilles som udført download eller gemning.

Dette er lokal kilde og målbevis, ikke samlet præcis kildekontrol, installeret genopretning eller faktisk produktionseffekt. Nye kilde-/native-/PostgreSQL-gates, reel originaltilgængelighed og cachegemning/genbrug samt efterfølgende checkpoint-beregning, upload, deploy og offentlig kontrol er åbne. I71, scoreformel, kildeprioritet, admin/geometri, originaler, historiske scorer og budgetter bevares. Ingen SQL eller isoleret revision aktiveres af denne kildeændring. Ejeren har stående forhåndsgodkendt nødvendige handlinger i det aftalte arbejde uden gentagne rutinespørgsmål; databevarelse og konkrete sikkerhedsgrænser består. Cron forbliver deaktiveret med uændret tidsplan indtil verificeret genopretning. Alle fem mål og fristen 18. oktober består. Tidligere status om afventende CLI-opstart er erstattet; øvrige historiske beviser bevares. Se håndbog 89.234 og privat checkpoint.

## 15. oktober — faktisk CLI-opstart i checkpoint-genopretningen

PR623 har bestået præcis Linux-, native-, source- og PostgreSQL-kontrol og er merget. Det er kildelevering, ikke en ny offentlig vejrgeneration. Det ene godkendte genopretningsforsøg gendannede de gemte cacher, men stoppede i selve programopstarten før DMI-originalhentning og cachegemning. En ventecirkel mellem CLI-modulets top-level await og den autentificerede læsers import af samme moduls planfunktioner er faktisk reproduceret uden driftsnøgler eller netværk.

Den afgrænsede lokale rettelse afslutter modulindlæsningen før den asynkrone CLI-kommando afventer læseren. Samme scope-, autentifikations-, original-, proces-, budget- og no-loss-kontroller består. Faktiske lokale underprocesprøver rammer nu de faste scope- og filsystemafslag i stedet for exit 13; en direkte funktionstest alene er ikke bevis for kommandovejen. Den nye præcise kildekontrol, faktisk originaltilgængelighed, ejet cachegemning/genbrug og efterfølgende checkpoint-beregning/upload/Pages/offentlig effekt er stadig åbne. Ejeren har stående godkendt nødvendige tilsvarende fejllæsninger, rettelser og kontrollerede genoptagelser inden for det samme eksisterende vejrforløb uden nye spørgsmål. Et nyt forsøg kræver en faktisk rettet årsag og beståede kontroller, ikke en blind gentagelse; data-, destinations- og sikkerhedsgrænser bevares. Cron forbliver deaktiveret med uændret tidsplan. Alle fem mål og fristen 18. oktober består; øvrige leverancer holdes tilbage. Tidligere status om en rent lokal PR623-kilde er erstattet på kildetrinnet, ikke på produktionstrinnet. Se håndbog 89.233 og privat checkpoint.

## 15. oktober — afgrænset genopretning af historiske DMI-originaler

De to nye normale vejrhentninger stoppede før deploy ved ny brug af gammel strøm i OWNER-historikken. Den gennemførte ældre RAW-audit fandt heller ingen mulige filer for de undersøgte manglende identiteter; det er ikke bevis for ugyldige DMI-data eller fravær i alle arkiver. Den godkendte næste vej er en særskilt, manuel genopretning fra det allerede autentificerede checkpoint: kun nødvendige historiske originaler, fuld kontrolsum, størrelse, officiel revision og model-/tidshoveder, additiv normal RAW-cache og fysisk afsluttet skrivning før normal ejet SAVE. Ingen nyere vejrdata, beregning, pruning, SQL eller deploy i genopretningen. Se håndbog 89.233.

Kilden er lokal, ikke installeret eller produktionsverificeret. Nye målprøver og uændret modelbinding er delbeviser; præcis Linux/native/source/PostgreSQL, faktisk originaltilgængelighed, cache-SAVE/genbrug og efterfølgende checkpoint-beregning/upload/Pages/offentlig effekt er åbne. Ejeren har igen godkendt levering efter kontrollerne og checkpoint-afprøvning med hensyn til nye gemte kørsler. Cron er deaktiveret af ejeren og faktisk kontrolleret i browseren; tidsplanen er uændret. Ingen blind tilbagerulning eller nødpolicy er aktiveret. Alle fem mål og fristen 18. oktober består; øvrige leverancer holdes tilbage. Ældre afventningsstatus nedenfor er historik på de konkret gennemførte trin.


## 15. oktober — faktisk manifestkontrol og én godkendt ældre cache

PR619 har faktisk bestået præcis Linux-, source- og PostgreSQL-kontrol og er merget. Den korrigerede skrivefri audit gennemførte normal baselinegenskabelse, fuld autentifikation og manifestoptælling. De ukvalificerede gamle strømoriginalers identiteter matcher ikke den undersøgte fortegnelse; forskellen i acquiredAt forklarer derfor ikke det aktuelle produktionsstop. Manglende manifestidentitet er ikke bevis for fysisk fravær, ugyldige DMI-data eller fejl i deres værdier. Den gennemførte audittilladelse er forbrugt.

Ejeren har særskilt godkendt præcis én anden, allerede gemt ældre RAW-cache sammen med det samme checkpoint. Den afgrænsede kilde til denne kontrol bevarer checkpointets egen identitet og vælger kun den ene faste ældre kilde gennem et eksplicit, som udgangspunkt tomt valg. Filtilstedeværelse er et separat default-OFF lstat-inventar: et 24-tegns filnavn og en størrelse er kun en mulig filkandidat, aldrig indholds-, sampling- eller admissionsbevis. Ingen RAW-fil åbnes, hashes eller afkodes. Næsten identisk nyere cache genhentes ikke.

Streng kontrol ved faktisk ny strømbrug, gamle originaler, historiske scorer, kildeprioritet, budgetter, SQL, admin/geometri og alle efterfølgende gates bevares. Lokal gennemgang fandt ikke en ændret identitetsalgoritme eller en dokumenteret OWNER-historikfejl, der tillader at fjerne kontrollen. Den ene nye providerfri produktionsgenoptagelse er fortsat ubrugt og må ikke sendes uændret på den afkræftede hypotese. Præcis kildekontrol, den nye godkendte aflæsning, en faktisk årsagsrettelse og ny offentlig generation er åbne. Alle fem mål og fristen 18. oktober består; 230/assistent og SOURCE19 forbliver tilbageholdt. Se håndbog 89.230 og privat checkpoint. Ældre afventende status er kun historik på disse konkret afsluttede punkter.

## 15. oktober — kildeleveret samme-originalrettelse og afvist checkpoint-diagnose

PR618 har faktisk bestået præcis Linux-, source- og PostgreSQL-kontrol og er merget. Det er kildelevering, ikke en ny offentlig vejrgeneration. Den ene skrivefri audit gendannede de præcise gemte pakker, men stoppede ved PROGRESS_AUTHENTICATION_REJECTED før manifest-/strømoptællingen. Dens engangstilladelse er forbrugt; ingen automatisk gentagelse.

Koden og den normale 673-dels migrationsprøve beviser forskellen mellem gammel og korrekt genskabt baseline. Den afgrænsede lokale auditrettelse er eksplicit og default-OFF og genbruger den normale, typesikre overgang i en ny privat midlertidig mappe. Originaler, målinger, historiske scorer, GCM og byteeksakt baselinekontrol bevares; forkert nøgle afvises fortsat. Den normale audit består 47 prøver og tre målrettede diagnoseprøver. De sidst additive original-/gentaget-outputassertions afventer præcis CI, ikke en ny stor lokal gentagelse. Den indre hosted årsag og faktisk manifestmatch er fortsat ubekræftede. Ejeren har nu givet det nye ja til præcis én gentagelse af samme gemte pakker efter rettelse og bestået kontrol; den er endnu ikke startet.

Den ene nye providerfri produktionsgenoptagelse er fortsat ubrugt. Ingen ny providerhentning, SQL, 230/assistent, SOURCE19 eller cronændring følger af denne auditrettelse. Ny beregning, holdbar gemning, upload, Pages og offentlig effekt skal bevises særskilt; alle fem mål og fristen 18. oktober består. Se håndbog 89.230 og privat checkpoint. Tidligere status nedenfor er historik på de konkret afsluttede punkter.


## Nyt faktisk historikstop og bevaret checkpoint — 15. oktober 2026

Lokalstatus: Den afgrænsede samme-originalrettelse er nu materialiseret, og de normale planner-, originalmodtager-, bindings-, audit-/workflow- og dokumentationsprøver består. Auditten skelner autentiske, men policy-udelukkede eller allerede receipt-markerede originaler fra de ukendte rækker, som RAW-joinet faktisk vedrører. Metadata er ikke ny kildeautoritet. Hele den præcise Linux/native/source/PostgreSQL-kontrol, faktisk manifestårsag, sikker levering og offentlig virkning er fortsat åbne.

Den seneste providerfri genoptagelse gennemførte autentificeret restore, DMI-cachetrinnet med ærlig PARTIAL og gemte reservekontroller, men stoppede ved ny brug af ukvalificeret gammel strøm i OWNER-historikken. Nyt krypteret fremskridt blev faktisk gemt; beregningsoriginaler, publicering og Pages blev ikke leveret. Tidligere lokal-/afventningsstatus nedenfor er historik alene på de konkret gennemførte trin. Fejlen er ikke den tidligere PUBLIC-kalder.

Et normalt, rent manifestjoin er lokalt reproduceret rødt: identiske officielle originalbytes med kun et andet gyldigt acquiredAt får intet job. Reparationssporet skal bevare begge fulde captures og bruge den faktiske ejede RAW-capture til ny kvalifikation; ingen gammel original eller tidsangivelse ommærkes. Om netop denne forskel forklarer produktionsstoppet, er endnu ikke bevist. En særskilt default-OFF skrivefri audit må efter præcis kildekontrol genlæse den nøjagtige gemte RAW-cache og autentificerede fremskridt og rapportere kun faste matchantal; helt cache-restore er ikke det samme som rå GRIB-analyse. Ingen providerhentning, cache-SAVE, replay, score eller deploy i auditten.

Ejerens nyeste direkte ordre giver efter rettelse og nødvendige kontroller én ny genoptagelse uden vejrhentning, helst fra det nye checkpoint og samme oprindelige target. Den er endnu ikke brugt. Streng ny strømbrug, kilderegler, ægte originaler, no-loss, 220-floor og alle efterfølgende databevarelses-/deploygates består. Faktisk årsag, præcis Linux/source/PostgreSQL, sikker levering og ny offentlig effekt er åbne; 230/assistent og SOURCE19 holdes tilbage. Alle fem mål og fristen 18. oktober består. Se håndbog 89.230 og privat checkpoint.

## Godkendt checkpoint-genoptagelse — 15. oktober 2026

Ejeren har nu konkret godkendt, at korrekt færdiggemt, men delvis DMI i checkpoint-only kan fortsætte med checkpointets gemte reservekilder. Kun denne mode får PARTIAL efter fuld gemning; ready=false, kildeledger, originaler og tidligere aktive DMI-data bevares. Udskudt eller utilgængelig nødvendig historik, replay-/gemmefejl og bootstrapkonflikt stopper fortsat. Der hentes ikke nyt vejr, og alle efterfølgende beregnings-, databevarelses- og deploykontroller består.

Kilden er lokalt sammenført med main615 og bevarer dens faktisk Linux-verificerede processtoprettelse samt begge dokumentationshistorikker. De målrettede routing-, workflow- og originalmodtagerprøver består; Windows-provenanceprøven passerede de nye terminalprøver, men stoppede senere på den eksisterende native-læsegrænse. Ny præcis samlet Linux/source/PostgreSQL-kontrol og faktisk genoptagelse/offentlig effekt er endnu åbne. Vejrfloor220 bevares; 230/assistentinstallation og SOURCE19 aktiveres ikke. Alle fem mål til 18. oktober består. Ældre afventende tilladelses- og leveringsudsagn nedenfor er historik på disse konkrete punkter.

## Separat SAVE-kildekandidat — 15. oktober 2026

Den normale cachegemning skal også stoppe sine egne underprocesser, hvis den styrende action-proces forsvinder brat. Den afgrænsede kandidat overvåger den allerede verificerede forælder gennem et kernel-håndtag og bevarer fysisk gruppeafslutning, første fejl, originalfiler og privat skrivelås. Den nye normale Linux-prøve dækker action-SIGKILL, ikke ødelæggelse af hele runneren. Lokale syntakskontroller er ikke native-, upload- eller produktionsbevis.

Dette er et selvstændigt kildespor fra faktisk main 213942 efter PR613, ikke kopiering eller aktivering af den isolerede SOURCE19-revision. Produktbladet er særskilt registreret som producentkilde, men indgår ikke i den faktiske gemmekontrakt: den bruger den uændrede storage-ABI. Den normale beregning bekræfter uændrede fullRuntime-, publicProjection- og continuationState-kontrakthashes. Der kræves derfor ingen ny model-/SQL-/lagringsovergang for denne procesrettelse; gamle originaler og kontraktbeviser må ikke ommærkes. Model-/scorebindinger, SQL, fd3-kommunikation, kildeprioritet, administratorpunkter og budgetter bevares. Normal præcis kilde-/Linux-kontrol, sikker levering og faktisk effekt er åbne. Checkpoint-PARTIAL, 230/614-installation, fuld revision og alle fem mål til 18. oktober er fortsat særskilte åbne krav. Se håndbog 89.232.

## 4.0.577 — lokal statistikpræferencekandidat, 15. oktober 2026

- Beskyt nyere OFF mod forsinket ON med kontobundet serverrevision og lås.
- Bevar default ON og konto-/loginadskillelse; vis ikke ukendt skriveudfald som gemt.
- Forbered den normale 220→230-installationsfase uden ændring af gamle SQL-filer eller modelbindinger. Ingen installation, offentlig effekt, anonym statistik eller retention er dokumenteret af denne lokale kandidat.

## 4.0.576 — strømhistorik og faktisk inputbehov, 14. oktober 2026

Aktuelt 15. oktober — genoptagelse fra checkpoint: PR612 er merget på main6b3e0262 efter grøn source-, Linux- og PostgreSQL-kontrol, uden ny vejrhentning eller offentlig generation. Den lokale checkpoint-only-mode låser oprindelig target og lukker providerindgange; standardforløbet er uændret. Lokale prøver og åbne Linux/native/source/PG-/produktionsgrænser er præciseret i håndbog 89.230 og er ikke leveringsbevis. Alle fem mål er åbne med frist 18. oktober; SOURCE19, KB og statistik forbliver inaktive. Ældre status nedenfor bevares som historik.

Aktuelt 15. oktober: PR610 er kildeleveret efter præcis CI inklusive Linux og PostgreSQL. Den næste genoptagelse stoppede før vejrhentning på miljøtimens Z/.000Z-format. Den normale 673-dels CLI-prøve har reproduceret fejlen og består efter en snæver miljønormalisering, inklusive fem ugyldige input og originalbevarelse. Den lille kildegate består lokalt; ny præcis CI, levering og offentlig effekt er åbne. Tilstands- og originalkrav, version, SQL, model og SOURCE-afgrænsning er uændrede. Se håndbog 89.230; ældre status nedenfor er erstattet kun på disse punkter.

- Registrér den faktisk kildeleverede PUBLIC-sammeoriginal-/fulde genoptagelseskilde med præcis Linux-/PostgreSQL-evidens. Næste normale beregning stoppede i kystdelens strømhistorik før offentlig levering; kildebevis er ikke en vellykket vejrhentning.
- Registrér lokal normal kystdelshistorik-/behovsprøve 70/70 uden skip, faktisk valgt starttilstand, historiske strømendepunkter og normal bro, ægte ledger og reservekomplement samt registry-target-/ældningsprøver. Bevar første sandboxfilfejl og manglende kørsels-signaturs fixturefejl som før-evidens.
- Afgræns den lokalt integrerede historiske cachelæser til strøm med normal filfangst, ejet læselease og EOF. Første Linux-nativekontrol på ca827 består; historiske råfilers tilgængelighed i næste faktiske generation er fortsat ukendt og afklares ikke ved en generel source- eller guardlempelse.
- Ny samlet CI/merge, national kapacitet/no-loss, CAS, Pages og faktisk ny generationseffekt står åbne. I71/C69/T12, SQL, scoreformel, admin/geometri, kildeprioritet, budgetter og ABI bevares. Ingen versionsbump. Se håndbog 89.230.

Den historiske strøm-only cachelæser har nu sin første faktisk beståede Linux-nativekontrol på PR610-head ca8273d58fb37 i CI 38644100696/1. Den normale native-wrapper og alle syv obligatoriske native-underprøver er gennemført, herunder ejet læselease, procesafslutning, EOF, tilbagerulning og historisk genbrug. Den regionale normale prøve og den nationale producentkæde består lokalt med 673 dele og 118 timer gennem CLI til JavaScript. De tilknyttede lokale Open-Meteo- og kontrolprøver består efter præcis rettelse af prøveinput-headeren for otte mål; de oprindelige fejl bevares. Det er lokale/syntetiske input, ikke bevis for providerdata, national produktionsdrift eller hård databevarelse i næste faktiske generation. Den private 72-timers-/51-timersbehovsbro mapper højst 127 rækker med højst to eksisterende 121-timersvinduer. Tre private slutstøttetimer bevares til den uændrede scalar-T+3-sanitizer; offentlige 118 timer og det normale 121-timersunderlag ændres ikke. Den normale lokale 673-dels CLIprøve består også med nøgleomordnet input og eksklusiv outputoprettelse. Status 15. oktober: Den samlede source-kontrol i samme CI fejlede i fem kontroller; De efterfølgende trin 15–19, herunder PostgreSQL-kontrollen, blev derfor ikke kørt. De afgrænsede lokale kildekompatibilitetsrettelser bevarer ægte gamle kildepins, updaterens fulde historiske kildeinverse og alle gamle model-/SQL-/ABI-grænser. Den normale updater-indgangsprøve består lokalt 21/21 uden skip; første værtsfejl er bevaret, og ingen produktguard er lempet. Ny samlet CI på det rettede præcise head, PostgreSQL, sourceproof og sikker offentlig levering er fortsat åbne; det første native-PASS er ikke samlet CI- eller produktionsbevis.

## 4.0.576 — samme strømoriginal og præcis fuld genoptagelse, 14. oktober 2026

- Registrér faktisk kildeleveret PR #606 og det efterfølgende stop ved ny strømbrug før offentlig levering. Bølgefixets kildebevis er ikke en vellykket vejrhentning.
- Forbered en snæver PUBLIC-præference for den kvalificerede genfortolkning af de samme originale filbytes, dokumenteret for hvert faktisk native endepunkt. En gammel tættere kolonne må ikke genindsættes over netop denne rettelse. Almindelig kildeprioritet, kvalificerede originaler, historisk replay og strenge nybrugskontroller bevares.
- Forbered exact fremskridtsvalg i det normale fulde forløb med uændret kryptering, baseline/admission, budgetter og original-/ny-time-krav; ingen prefixfallback, forkortet kørsel eller løfte om providerfrihed.
- Lokal før/efterevidens findes for selektionskanten. Continuity og acquisition består; den samme eskalerede fysiske entrypoint-/inverse-/componentflowprøve består med 51 PASS og én udtrykkelig Linux/Bash-skip uden ændrede bytes. Præcis Linux/Bash, kildekontrol, levering og ny offentlig effekt er fortsat åbne. Den faktisk fejlede PART/time og DMI's resterende deludfald er ikke forklaret af denne kildekandidat. Se håndbog 89.229.

## 4.0.576 — bølgeforvalg uden ubrugt strømkrav, 14. oktober 2026

- Den indledende Feggesund-kontrol skal kun kvalificere bølger og må ikke kræve nyt strøm-gitterbevis før det faktiske strømvalg. Den normale score-, strømhukommelses-, native-hold- og replaykontrol bevares; de 118 scoretimer og tre ekstra vandstandstimer ændres ikke.
- Den sidste normale vejrhentning stoppede i netop dette forvalg før offentlig levering. Dette afsnit beskriver en kildekandidat, ikke gennemført rettelseslevering, cachegenbrug eller ny prognose. Gamle originaler, offentlig historik, kildeprioritet, scoreformel og administratorpunkter bevares. Se håndbog 89.228.

## 4.0.576 — strømguard ved faktisk forbrug, 14. oktober 2026

- Genbrug faktisk installeret/genlæst220 med bevarede originaler efter PR #600. Den næste normale vejrhentning fejlede i ikke-strømplanen før offentlig levering; gammel prognose bevares.
- Afgræns current-grid-kravet til faktisk ny strømbrug: ikke i planen for fire scalar-/vejrfamilier og ikke i tre ekstra private T+3-vandstandstimer uden for de118scoretimer. Streng score-/recovery-/referencekontrol, alle121timer, originaler og no-loss bevares.
- Ingen modelbinding, SQL, sourceprioritet, scoreformel, adminpunkter eller geometri ændres. Normale måltests, præcis kildekontrol og faktisk ny generation kræves stadig; cron er pauset.
- Kræv coherent sampling for valgfri PUBLIC-genindsættelse af active-native-strøm over et allerede kvalificeret strømvalg. Hele den normale assembly-prøve består; gamle originaler, protected replay, kildeprioritet og tidligere assertions bevares. Første PR #603-kontrol viste en manglende præcis inverseadapter for de nye kalderhunks; den historiske hele sourcehash skal fortsat bestå, før ny samlet kildekontrol.

## 4.0.576 — historisk checkpointlæsning efter databasetransport, 14. oktober 2026

- Genbrug faktisk source-/PostgreSQL-verificeret 599-kilde og afgræns den skrivefri diagnoses stop til den gamle LOAD_TARGET-læser; ingen SQL-/Edge-/publiceringsskrivning.
- Ret den normale kalder efter ægte RED→GREEN med den genuine gamle læsers nøgleordensafvisning. Kræv fuld B/S-lighed med uændret gammel producent før historisk læsning og bevar originale bytes/checksums. Hele den normale lokale 673-dels prøve består med begge rollback-/warmup-forløb, alle gamle negative tilfælde og nye ændrede S-/B-afvisninger uden skip; præcis ny GitHub-kontrol kræves stadig.
- Prioritér faktisk installeret/genlæst strøm220 før ny vejrhentning. Ejeren accepterer nogle timers udsættelse. Ingen ændring af gammel SQL, modelbindinger, scoreformel, kilder, administratorpunkter eller geometri; offentlig ny generation og genoptaget cron afventer stadig.

## 4.0.576 — præcis afgrænset strømoriginaldiagnose, 14. oktober 2026

- Bevar den ældre workflowprøves Edge-krav og gør dens assertion præcis for begge uafhængige diagnose-/Edge-betingelser. Den hele normale prøve består lokalt; det tidligere source-stop er ikke en installations- eller vejrhentningsfejl.
- Genbrug faktisk gennemført 003-/Worker-installation efter PR #597 og præcis grøn Linux/PostgreSQL-kildekontrol af strømrettelsen i PR #598.
- Følg den efterfølgende afvisning før SQL med en afgrænset rapport af første fejl og særskilt skrivefri originalkontrol. Ingen rå fejldata, nye providerhentninger, lempede originalgates eller automatisk installationsgentagelse.
- Den numeriske overgang og nye generationers offentlige effekt er ikke installeret/verificeret af kildeændringen. Gamle originaler, offentlig historik, scoreformel, administratorpunkter og geometri bevares; cron er midlertidigt pauset med uændret plan indtil verificeret normaldrift.

## Installationskontrol med historisk kilde og nøglefrie offline prøver — 14. oktober 2026

PR #596 er kildeleveret efter præcis grøn Linux- og PostgreSQL-kontrol. Den efterfølgende 003-installation stoppede før nogen ekstern skrivning: det normale installationsjob manglede historisk Git-kilde til arkivprøverne, og en offline prøve arvede en Supabase-adgangsnøgle. Alle efterfølgende SQL-, D1- og Worker-trin blev sprunget over; dette var ikke en ny vejrhentning eller et datatab.

Den afgrænsede kilderettelse lader begge normale turlagerjob hente fuld Git-historik ligesom PR-kontrollen og fjerner kun SUPABASE_ACCESS_TOKEN fra miljøet for den ene offline kildekontrol. Efterfølgende godkendte produktionskald beholder deres oprindelige miljø. De gamle testassertions, kildebevisregler og alle installations-, databevarelses- og writer-kontroller består. Lokale prøver og ny præcis GitHub-kontrol kræves før en ny kontrolleret installation; ingen automatisk gentagelse følger af denne kildeforberedelse.

En særskilt, dokumenteret Storage-formatkant rettes samtidig: immutable upload genkender kun de præcise dubletkoder KeyAlreadyExists og ResourceAlreadyExists i code/error ved de eksisterende HTTP 400/409-grænser. Gamle tekst-, fejl- og genforsøgsregler bevares. En dubletkode er ikke uploadkvittering; uændrede bytes skal fortsat genlæses og SHA-verificeres før pointer-CAS. Ingen overskrivning eller ekstra forespørgsel indføres. Den observerede Storage 400/KeyAlreadyExists og gateway 520 er ikke bevis for samme objekt eller den præcise tidligere leverandørårsag.

003 og Worker er fortsat ikke installeret af det stoppede forsøg. Strøm220, SOURCE-G4, statistik og assistentvidensudvidelsen er særskilte senere leverancer. Vejrdata, ture, modelbindinger, gamle SQL-filer, scoreformel, kilder, administratorpunkter, geometri og cron ændres ikke her. De ældre afsnit nedenfor bevares som dateret historik og er kun erstattet på disse konkrete statuspunkter.

## Aktuel kildekomposition efter PR #596 — 14. oktober 2026

PR #596 blev faktisk merget som main 666964b0 den 14. oktober kl. 00.21.59 dansk tid efter den præcise kildekontrol med 400 beståede Linux-turlagerprøver og rigtig PostgreSQL. Den særskilte 003-kørsel 38477614445 stoppede kl. 00.35.19 dansk tid i kildekontrollen før nogen ekstern skrivning. Alle efterfølgende SQL-, D1- og Worker-trin blev sprunget over; 003 og Worker er ikke installeret af dette forsøg. Fejlen kræver korrekt historisk Git-kilde til de normale arkivprøver og et nøglefrit miljø til de offline prøver, ikke lempede assertions. Tidligere afsnits afventende PR #596-kildestatus er historik. Den senest dokumenterede offentlige genlevering af gemt vejr bevares som selvstændigt leveringsbevis.

Oven på denne kilde er den særskilte current-only-komposition på 87 blade nu samlet lokalt. Den normale I71/C69-kildeberegning, de otte bindingsforbrugere og 220000-kildebyggeren består lokalt. Dette er ikke en afsluttet strømlevering: præcis samlet kildekontrol, de krævede installations-/originalkontroller og en faktisk ny offentlig generation er fortsat særskilte gates. Fortsat leveret er 4.0.576/213 med I68/c1ac og inaktiv C66/2fdc; lokal I71/994 og inaktiv C69/d192 er alene den nye kildekandidat. Den fysiske scorekontrakt og gamle udstedte SQL-filer bevares. 003-/Worker-fasen skal afsluttes og verificeres før current220 kommer på main. SOURCE-G4, statistikrevisionen og den særskilte assistentvidensudvidelse indgår ikke i denne strømkomposition.

Alle tidligere afsnit nedenfor bevares som dateret beslutnings- og leveringshistorik; nye kildepins er ikke bevis for ny installation eller produktion.

## Kildeklargøring: turlager og fast assistentkontrol efter Storage-rettelsen — 13. oktober 2026

Den lille kildebevis-diagnoserettelse bevarer nu discovery-kalderens faktiske afvisningskategori i stedet for den tidligere generelle missing-or-mismatched-proof. Alle eksisterende krav om gyldigt kildebevis og stop ved required=true består; der tilføjes ingen forespørgsel eller gentagelse. Den konkrete hosted afvisningsårsag er stadig ukendt. Den normale kalderprøve og alle tidligere assertions består lokalt; Windows/LF-tekst læses ens uden at ændre en produktregel. Den nye 003-kilde bevares som præcis gennemgåede LF-bytes på begge platforme. Samlet præcis GitHub-kontrol og faktiske installationer afventer stadig.

Denne komposition forbereder kun de allerede gennemgåede PR #590/#591 oven på Storage-kilden i PR #595. Den beholder den installerede 213-kontrakt og de genuine C66/I68/T12-kilder. 220000, statistikrevisionen, den særskilte vidensudvidelse og SOURCE-G4 er ikke del af denne leverance. Den senest dokumenterede offentlige genlevering af gemt vejr er faktisk gennemført; det er ikke bevis for fuld DMI, rettet national strømfortolkning eller afslutning af alle fem mål.

Den faste Storage-læser, dens tidsrum, finite kode-/rækkegrænser, ene GET og ingen gentagelse bevares. 520-genforsøget forbliver begrænset til immutable upload og ændrer ikke sletning, bucket- eller anonym kontrol. 003-vejen kræver ti faktiske schema-kvitteringer; den udfører ikke Worker-opdatering, fysisk dræning, ejer-/Auth-sletning eller backupkontrol. Den særskilte kontrollerede Worker-reparation bevarer sine eksisterende hårde gates og maksimalt det ene afgrænsede reparationsforsøg.

De to præcise tilladelser til 003/Worker og den ene faste 13. oktober-assistentaflæsning er fortsat ubrugte på dette forberedelsespunkt. Deres faktiske anvendelse kræver grøn kontrol af det samlede source-head og frisk writer-fri kontrol; tidligere forbrugte læsninger må ikke genbruges. Normal installer på current220-kilde kræver allerede installeret 220 før D1/Worker. Derfor skal denne 213-kompatible leverance lukkes før current220 lægges på main, hvis 003/Worker skal udføres først. Der indføres ingen accept af begge bindingsfamilier eller svækkelse af applied-/DB-/Edge-gates.

De daterede afsnit nedenfor er bevaret tabsfrit fra begge genuine forældre. Deres historiske main-, writer- og tilladelsesstatus er alene erstattet på ovenstående konkrete punkter. Denne kildekomposition er hverken ny kildekontrol, hosted installation, logårsagsbevis eller ny offentlig levering; alle fem hovedmål er fortsat åbne.

# 4.0.576 – afgrænset håndtering af gatewayfejl, 2026-10-13

Den tidligere præcise uploaddiagnostik har bestået GitHubs kildekontrol og er lagt på main. Den faktisk gennemførte, snævre aflæsning registrerede HTTP 400 i lagringen og HTTP 520 i gatewayen. De to kategorier er ikke bevis for samme forespørgsel eller objekt; størrelse, kvote, MIME og den konkrete leverandørårsag er fortsat uafklarede. En genlevering fra den allerede gemte vejrpakke er startet gennem det normale kontrollerede forløb uden nye providerkald; startkvittering er ikke offentlig leveringssucces.

Den nye lokale kildekandidat tilføjer kun HTTP 520 til uploaderens eksisterende begrænsede genforsøg. Der er fortsat højst to forsøg med samme uændrede indhold og uden overskrivning. Et andet afvist svar standser fortsat; efterfølgende SHA-, genlæsnings-, versions- og CAS-kontroller, private bytegrænser, originaler og historik bevares. Dette er robusthed over for et ukendt gatewaysvar, ikke bevis for en bestemt nedbrudsårsag eller permanent leverandørreparation.

Den faste loglæser foretrækker den aktuelle primære Storage-logserializers faste error.errorCode og bevarer den afgrænsede legacy error.code-fallback. Ukendte værdier forbliver UNKNOWN; raw, message, stack, stier og private oplysninger læses eller vises ikke. Det samme præcise tidsrum, én GET, ti sekunder, 32 KiB og færre end otte rækker består. Første præcise engangslæsning er forbrugt; en ny tilsvarende kontrolleret diagnose følger ejerens nyeste mål, aldrig automatisk gentagelse.

Kandidatens normale beskyttede runtime-mål og alle 29 loglæserprøver består lokalt; den præcise GitHub-kildekontrol afventer. Den nye 520-regel gælder kun immutable upload, ikke bucket-, slette- eller anonymitetskald. Ingen merge eller produktionsaktivering under den aktive writer. Der ændres ikke på vejrfortolkning, scoreformel, kilder, modelbindinger, adminpunkter, geometri, cron eller planer. Alle fem hovedområder er åbne med frist 18. oktober. Denne driftsviden er ikke assistentens offentlige spørgsmål/svar-viden. Ældre statusafsnit nedenfor er dateret historik på de konkret erstattede punkter.

# 4.0.576 – afgrænset uploaddiagnostik, 2026-10-13

Den almindelige vejrhentning afsluttede beregning, gemning, datakontroller og klargøring af hjemmesidepakken, men et afvist Supabase-svar ved gemning af genoptagelsesbeviset stoppede leveringen før aktivering og Pages. De allerede gyldige offentlige data bevares. En ny lokal kilderettelse bevarer nu faktisk HTTP-status, en fast tilladt fejlkode og den tilbudte pakkestørrelse ved netop dette afviste svar. Tilbudte bytes er ikke bevis for afsendelse, modtagelse eller holdbar gemning. Rå fejltekst, objektstier, headers, nøgler, brugerdata og strømværdier logges ikke.

Den nye faste, skrivefri operation `fixed-storage-upload-log-read-20261013` undersøger alene uploaden af genoptagelsesbeviset den 13. oktober kl. 21.27.08–21.27.19 dansk tid. Den bruger de eksisterende repository-, main-, første-forsøg-, kildebevis- og friske writer-fri kontroller samt højst én GET, ti sekunder, 32 KiB og færre end otte resultatrækker. Historiske læsere og deres intervaller bevares. Kun registreret HTTP-status og faste fejlkategorier returneres; tomt svar eller formatfejl er ikke en frikendelse. Ejerens nye præcise tilladelse er endnu ubrugt.

Den faktisk integrerede uploadrettelse består det normale lokale uploadmål og de seks eksisterende krops-/genforsøgsforløb. Eksakt GitHub-kildekontrol, faktisk hosted årsag og sikker offentlig genoptagelse er endnu ikke dokumenteret. Der ændres ikke på immutable gemning, genforsøg, duplicate-kontrol, efterfølgende SHA-/readback-/CAS-kontroller, bytegrænser, modelbindinger, scoreformel, originaler, historik, administratorpunkter eller geometri. R2, kvote, MIME og størrelsesvækst er ikke beviste årsager.

Alle fem hovedmål og fristen 18. oktober består. Ejerens nyeste mål tillader nu nødvendige tilsvarende diagnoser og driftsændringer; sikkerheds-, databevarelses- og kontrollerede leveringsgrænser gælder fortsat. Der er ikke udført en ny vejrhentning, cronændring, installation eller offentlig levering som følge af denne kildeforberedelse. Den isolerede numeriske strømovergang og den samlede SOURCE-revision forbliver særskilte. Detaljeret privat driftsevidens er ikke offentlig assistentviden. Ældre daterede statusafsnit nedenfor er historik på de præcist erstattede punkter.


## Samlet kildeforgænger for den afgrænsede strømlevering — 13. oktober 2026

Den gennemgåede brugerdata-/læserkilde fra PR #591 på `49bcf267c32d384580528f3ba027062800e8de87` er nu kildeforgænger for den forberedte strøm-/publiceringskæde fra PR #592 på `c74737575e1404e98bbcef7f644684ab250e1b6c`. Begge hele kildehistorier bevares. Sammenføringen krævede kun fire dokumentfronter, inklusive alle kendt-issue-deltaer; der var ingen produktkonflikt. Dette er en kildekomposition, ikke en main-merge, installation eller ny offentlig generation.

PR #588's faktisk grønne kilde på `5e1ade133de5476be624faa7d4ed53b0d2934883` bevares som præcis historisk evidens. PR #591's egen grønne head bevares særskilt. Ingen af disse beviser eller PR #592's tidligere kørsel er et alias for det nye samlede træ: én ny normal kildekontrol på den præcise samlede PR #592-head skal faktisk udføre source, native/PostgreSQL, uændret træ og kildebevis før levering.

Ejeren har nu givet den særskilte tilladelse til alene de gennemgåede PR #588-/PR #592-strøm- og publiceringshandlinger gennem deres eksisterende sikkerhedskontroller. Ældre udsagn om kun kilde-PR-autoritet er historik på netop dette godkendte omfang. Autentiske B/S-originaler, tre originale I/C/T-familier, frisk pointer/version, førskrivningsplan og genlæsning samt relevante destinations- og efterdatagates må ikke springes over. Tilladelsen omfatter ikke SOURCE-G4, statistikrevisionen, vilkårlige nye destinationer eller en ny manuel vejrhentning.

De særskilte 003-/eksisterende-Worker- og faste assistentloglæsningstilladelser er fortsat ubrugte ved denne klargøring. De gamle forbrugte læsninger forbliver forbrugte, og ingen automatisk gentagelse følger af sammenføringen. Driftens aktive writer skal faktisk være afsluttet, og frisk writer-fri kontrol skal bestå før main-merge eller produktionshandlinger.

C69/I71/T12, alle 58 migrationsfiler i strømgrenen og de 57 genuine gamle SQL-filer fra 213-forgængeren bevares uændret. Originaler, offentliggjort scorehistorik, kilders prioritet, scoreformel, administratorpunkter, geometri og cron ændres ikke af dokumentkompositionen. Den samlede strøm-/scoreeffekt og revisions-, brugerdata-, assistent- og selvstændig-driftsmål er fortsat åbne, indtil deres faktiske normale leverings- og effektbeviser foreligger. Denne front erstatter kun de nedenstående historiske kilde-/tilladelsesudsagn på de præcist nævnte punkter; alle øvrige afslag, grænser og evidens bevares.

## Lokal integration af levering og genoptagelse — 13. oktober 2026

Den isolerede kilde indeholder nu den gennemgåede kæde, hvor en ny strømovergang først bygger, kontrollerer og fjernforsegler sit præcise Pages-mål, før de tre eksisterende serverfunktioner opdateres. Et afbrudt forløb kan fastholde samme mål gennem en versionskontrolleret overtagelse efter den tidligere runners dokumenterede afslutning. Genoptagelsen bruger et særskilt, fast attempt-navn; den må ikke forveksles med den efterfølgende normale levering eller låne et andet datasæt.

Den lokale integration fandt og rettede en reel fejl i de to nye routingkaldere: de brugte den bevidst historiske bindingsmigration i stedet for den aktuelle krævede migration. Den historiske konstant, modelbindingerne og alle oprindelige kontroller bevares. Førskrivningskontrollen for autentiske B/S-originaler, plan, frisk plan og databasegenlæsning kan ikke springes over af den særskilte udsættelse af serverfunktionerne. Efter faktisk offentlig kontrol og friske central-/pointerkontroller gendannes den præcise gamle pointerkontrakt uden at omskrive eller slette de bevarede arkiver.

Alle fire berørte normale mål består lokalt på den faktisk integrerede kilde: workflow/kalderorden, terminale udfald, syv arkiv-/overtagelses-/versionskonfliktprøver og den hele syntetiske offentlige 210/673-kontrol inklusive sikker afslutning og normal genlæsning. Det tidligere workflowmål var ikke kørt i den private forberedelse; Pages- og identitetsdelprøver er ikke omdøbt til samlet integrationsbevis. Den første lokale routingfejl og den efterfølgende faktiske rettelse bevares i privat evidens.

Dette er fortsat isoleret, ikke aktiveret kode. Præcis kildekontrol, relevante nye destinations-/installationsrettigheder, faktisk databevarelse og offentlig ny generation mangler. Fysisk processtop, samlet fireminuttersgrænse, fuld DMI-kapacitet og de øvrige revision-/bruger-/assistentkrav er ikke dermed lukket. Ingen historisk migration, scoreformel, geometri, administratoropsætning, cron eller produktionsdata er ændret. Alle fem hovedmål er åbne.


## SQL-skabeloner følger den præcise syntaksrettelse — 13. oktober 2026

Den nye kildekontrol stoppede før PostgreSQL, fordi den kanoniske 220-definition havde de rettede CASE-parenteser, mens de to vedligeholdte installationsskabeloner endnu manglede dem. Den normale synkroniseringskilde udpeger netop `supabase/schema.sql` og sikkerhedsinstallationsskabelonen som redigerbare forbrugere; historiske migrationsfiler afvises som skrivemål.

Rettelsen tilføjer kun de samme to parenteser i hver skabelon. Begge hele genererede blokke matcher derefter den normale kanoniske kilde, og en hel inverse giver præcis den gamle skabelon tilbage. Ingen separat hash skal ommærkes: metadatafunktionen og de øvrige definitioner, håndbogstekst, kontodel, roller og indhold uden for blokken bevares. Alle 58 migrationsfiler samt modelbindinger, version, administratoropsætning og geodata er uændrede.

Den normale skrivefri synkronisering og det faktiske fejlede installationskontraktmål består nu lokalt uden ændrede assertions. Ny præcis GitHub-kildekontrol inklusive rigtig PostgreSQL skal stadig bestå; dette er ingen installation eller numerisk produktionseffekt. Strømrettelsen har fortsat kun kilde-PR-autoritet. Alle fem hovedmål er åbne.


## Konkret SQL-syntaksrettelse i strømovergangen — 13. oktober 2026

Den faktiske PostgreSQL-kildeprøve nåede den nye 220000-fase og afviste SQL med syntakskode 42601. Gennemgang af den normale builder og PostgreSQLs parser har fundet en konkret fejl: den nye SQL-CASE i ELSIF-betingelsen mangler parenteser. Den afgrænsede rettelse tilføjer kun disse to syntakstegn i builderen og den endnu ikke installerede migration; betingelser, rækkefølge, gamle validatorer, numerik, roller, no-loss og 55/5-sekunders grænser er uændrede.

De nye definitionstekst-, migrations- og kanoniske kildehashes er beregnet fra hele de faktiske eftertekster. Begge hele kanoniske versioner inverterer til den genuine 213-forgænger; fjernelse af kun de to parenteser giver hele den gamle 220-tekst tilbage. Ingen gamle SQL-filer, originalvalidatorer eller C69/I71/T12-bindinger er ommærket. Tre additive normale assertions fastholder den præcise parsergrænse.

Den normale builders skrivefri kontrol og hele det berørte readiness-mål består lokalt. Ny faktisk PostgreSQL-kontrol på den præcise kilde-head skal stadig bevise den samlede 220-kæde; dette er ikke hosted installation eller numerisk produktionseffekt. Strømbranchens tilladelse gælder fortsat kun kilde-PR og normale kontroller, ikke main-merge, SQL-installation, aktivering eller ny vejrhentning. Alle fem hovedmål er åbne.


## Leveret læserkilde bevaret; engangslæsning forbrugt — 13. oktober 2026

Den forberedte strømbranch er forenet med den faktisk leverede main-læserkilde, så den normale kilde-PR kan køre uden dokumentationskonflikter. Begge hele kildehistorier og kontroller bevares. Den naturlige vejrhentning afsluttede faktisk gemning, upload, deploy og offentlig 210/673-kontrol kl. 17.24 dansk tid; det er ikke fuldt DMI- eller numerisk strømovergangsbevis.

Den ene godkendte 13. oktober-logforespørgsel og den særskilte ene joblog er nu forbrugt. Supabase svarede HTTP 200, men læseren afviste envelope-formatet. Faktiske rate-limit-fejlkoder og 503-årsagen er stadig ukendte; ingen automatisk ny forespørgsel eller logdownload udføres. Ældre afsnits afventende læserlevering og ubrugt tilladelse er historik på disse præcise punkter. Strømbranchens main-merge, SQL-installation og numeriske aktivering er fortsat ikke godkendt.


## Faktisk PostgreSQL-fejl og afgrænset fejlaflæsning — 13. oktober 2026

Den præcise kildekontrol af strømbranchens seneste head bestod de normale routingprøver og nåede rigtig PostgreSQL, men et normalt `psql`-kald fejlede. Den tidligere routingfejl er altså ikke denne fejl. Den oprindelige rapport oplyste ingen SQLSTATE eller kalderfase; rodårsagen er fortsat uafklaret.

Kildeprøvens normale kalder registrerer nu kun en fast fase, en tilladt SQLSTATE og en fast fejlkategori som GitHub-fejlannotation. Rå SQL, stderr, JSON og værdier udskrives ikke. SQL-filer, testinput, assertions, tidsgrænser, adgangskontrol og oprydning bevares; forventede negative kald bliver ikke til falske fejlannotationer. Den normale syntetiske checkpointprøve består lokalt, men dette er ikke PostgreSQL-bevis eller en SQL-fejlrettelse. En ny præcis normal GitHub-kontrol skal afklare næste konkrete trin. Ingen main-merge, installation, ny vejrhentning eller numerisk aktivering er udført. Alle fem hovedmål er fortsat åbne.


## Adskilte normale 213/220-routingprøver — 13. oktober 2026

Den nye kildekontrol bestod source- og native-trinene, men stoppede i routingprøven før PostgreSQL blev startet. Prøven forventede den historiske 213-binding fra den aktuelle 220-kilde. Alle 11 oprindelige tilfælde udføres nu med den genuine, fastlåste 213-kilde og den uændrede normale kalder; ni særskilte tilfælde bruger den faktiske aktuelle 220-kilde. Alle 20 normale kald består lokalt. Kalderens terminale linjeskift medregnes præcist i den eksisterende helkildehash. Ingen produktionskalder, migrationsfil, modelbinding, original eller installationskontrol ændres. Ny præcis Linux/PostgreSQL-kontrol og offentlig effekt afventer fortsat.

## Lokal førskrivningskontrol for strømovergangen — 13. oktober 2026

Den normale installationsvej har nu en særskilt, som udgangspunkt fravalgt kontrol af de autentificerede gamle B/S-originaler før præcis 220000-plan og igen umiddelbart før skrivning. Den bruger de genuine gamle byggere på uændrede filer, sammenligner alle 673 originalpar og genlæser pakkens aktuelle pointer samt checkpointets version. Den gamle checkpoint-loader må kun validere en byteidentisk kontrolkopi, ikke ommærke originalen. Den historiske 416-byte politikfil med fast kildehash bevares særskilt; aktuelle modeldata lånes ikke som gammel kilde. Windows' korte og lange stinavne sammenlignes som faktiske, linkfri filstier, mens filer uden for den private mappe fortsat afvises.

Den berørte normale originalprøve består med begge 673-del-forløb, 118 offentlige timer pr. forløb og alle 12 eksisterende negative tilfælde; nye pointer-, versions-, familie- og mappegrænser afprøves samme sted. Den gamle kode-only importkontrol og 213/220-fixtureadskillelse er rettet: 29 prøver består, én Linux-specifik prøve er udtrykkeligt sprunget over på Windows. Den præcise nye Linux/native/PostgreSQL-kildekontrol afventer. Dette er lokal kildeintegration, ikke hosted restore, autentisk produktionspakke-, SQL-, ny strøm- eller offentlig effekt. Den nye private restore-destination, hosted B/S-læsning, main-merge og aktivering kræver fortsat deres konkrete tilladelser. Alle fem målområder er åbne.

# Lokal strømrettelse – afgrænset kildeforberedelse, 2026-10-13

Den normale Linux-nativeprøve bestod på den første rettede kilde-head. Efterfølgende kildekontrol fandt gentaget metadataarbejde pr. zone. Den forberedte kilde bruger nu én frisk beskedlokal klassifikation og geometri i normale batchkald, med uændrede offentlige signatures, strøm-/scalar-adskillelse, lookup/værdier, originaler og tomt-zone-resultat. Forældede kontrolforventninger følger den gennemgåede current220-kæde og rekonstruerer hele genuine forgænger, uden at acceptere andre kilder eller ændre historisk SQL. Berørte JavaScript-mål består lokalt; ny præcis Python-/native-/PostgreSQL-kontrol afventer. Stadig ingen numerisk produktionsaktivering eller ny release.

Forslaget korrigerer kun DKSS GRIB1-strømmens U/V-fortolkning og dens sammenhæng gennem native gitter, datacache, historik, ny strømhukommelse og fremtidig score. Andre felters numeriske valg og cacheadgang, kildeprioritet, scoreformel, administratorpunkter og geometri bevares. Gamle originalpakker og offentliggjorte scorer må ikke omskrives.

Den samlede aktuelle kilde er endnu ikke native-/nationalt eller offentligt verificeret. Legitim bindingsfølge, autentiske originalers bevarelse og den særskilte numeriske SQL-/aktiveringsgrænse står åbne; konto-/assistenttilladelsen er ikke numerisk tilladelse. Ingen ny version eller SOURCE-G4-procesrettelse indgår. Alle fem hovedmål er fortsat åbne.

## Samlet kildeklargøring af turlager og fast assistentlæser — 13. oktober 2026

PR #590 på `59c12f9f89fa1a9649d879a36fcf4de8c38e6e1d` og PR #591 på `3360cba769ae653ee37452efdea21e112cf169da` har hver bestået deres præcise normale kildekontrol. Deres produkt- og kalderrettelser er adskilte; kun denne changelog og de to RDKS-statusfronter kræver tabsfri sammenføring. De to tidligere grønne træer er ikke bevis for det nye samlede træ. Den samlede kilde-head skal bestå én faktisk normal PR-kontrol inklusive native PostgreSQL, uændret træ og kildebevis før levering.

Den aktuelle produktions-main er fortsat `9179c261613cfadacd3da344dbdb4336d3f1f2f4` med den installerede 21310000-kontokontrakt. Ved denne klargøring var vejrhentning `38429584918` aktiv; ingen merge, hosted D1-/Worker-ændring eller ny Supabase-læsning er udført af sammenføringen. 220000-strømrevisionen, statistikrevisionen og SOURCE-G4 er ikke del af denne leverance. Gamle Supabase-SQL-filer, numeriske originaler, modelbindinger og geometri bevares.

Ejeren har givet to særskilte nye, endnu ubrugte engangstilladelser: det afgrænsede 003-værn i de ti eksisterende D1-databaser med den ene eksisterende Worker-opdatering gennem det kontrollerede reparationsforløb, og den præcist fastlåste skrivefri assistentloglæsning. De må først anvendes efter relevant grøn kildekontrol og faktisk writer-fri kontrol og må ikke lånes til andre handlinger. De tidligere forbrugte Supabase-/jobloglæsninger forbliver forbrugte; ingen automatisk gentagelse tillades.

Denne front erstatter alene de nedenstående historiske udsagn om manglende kildekontrol og de nu givne, nye tilladelser. Hosted 003-installation, faktisk Worker-opdatering, præcis 503-årsag og fungerende ekstern AI er stadig åbne indtil de relevante normale handlinger og deres faktiske resultater foreligger. 003-schemaets kvitteringer er ikke fysisk dræning, kontosletning eller Auth-/backup-sletning. Alle fem hovedmål er fortsat åbne.

## Dokumenteret rettelse: logsvarets fejlfelt er valgfrit — 13. oktober 2026

Den officielle, tokenfri Supabase OpenAPI-kontrakt gør HTTP 200-svarets `error`-felt valgfrit. Læserens tidligere krav om præcis både `result` og `error` var derfor en konkret overstramning. Den minimale rettelse tillader nu også præcis `result` alene, når den uændrede normale array-/række-/status-/fejlkodevalidering består. Manglende resultat, ekstra felter, ugyldigt eksplicit fejlfelt, delvise eller ukendte rækker og de tidligere grænser afvises fortsat.

Den faktisk integrerede normale offline-målfil består 33 tilfælde, inklusive alle 23 oprindelige, et konkret udfyldt result-only-svar og afvisning af en ekstra privat rækkeegenskab. Ingen ekstern netforespørgsel eller gentagelse udføres i prøven. Hele gamle parser- og forbrugsgrænser, ni-felters rapport, sikker formdiagnose, gamle læser, workflow, SQL og modelbindinger bevares.

Dette retter en dokumenteret lokal læsefejl. Den faktisk tidligere kasserede private svarform og assistentens 503-årsag er endnu ikke kendt. Begge tidligere læsetilladelser er forbrugt; enhver ny hosted loglæsning kræver en ny præcis tilladelse efter kildekontrol og writer-fri kontrol. Ingen ny produktionslæsning, installation eller vejrhentning er udført. Alle fem hovedmål er fortsat åbne.


## Afgrænset formdiagnose efter forbrugt assistentlæsning — 13. oktober 2026

Den ene godkendte 13. oktober-logforespørgsel og den særskilte ene joblog er forbrugt. HTTP 200 blev modtaget, men det private svar bestod ikke den strenge envelope-kontrol. Supabases dokumenterede `result`/`error`-format er ikke grundlag for at acceptere et ukendt faktisk svar. Rate-limit-fejlkoden, den konkrete 503-årsag og fungerende ekstern AI er fortsat uafklarede.

Den lille læserrettelse bevarer alle tidligere afslag og den oprindelige ni-felters rapport. Kun fire faste strukturelle kategorier kan nu følge en formatfejl som GitHub-fejlannotation: topniveauets type, tilstedeværelse af de to kendte felter og deres typer. Faktiske feltnavne, værdier, rækker og rå logindhold opbevares eller udskrives ikke. Præcis projekt-/RPC-/tidsafgrænsning, ingen argumenter, én GET, ti sekunder, 32 KiB, otte-rækkers stopgrænse og ingen gentagelse bevares.

Den faktisk integrerede normale offline-målfil består 31 tilfælde inklusive alle 23 tidligere og den reelle kropsfrist. Det er ikke hosted format- eller AI-årsagsbevis. Ny præcis kildekontrol og sikker kildelevering mangler; en eventuel ny Supabase-læsning kræver en ny særskilt engangstilladelse. Ingen ny forespørgsel, installation, vejrhentning eller ændring af bindinger, SQL og data er udført. Alle fem målområder er åbne.


## Faktisk status efter den faste assistentaflæsning — 13. oktober 2026

Den almindelige vejrhentning afsluttede faktisk gemning, upload, Pages-deploy og offentlig 210/673-kontrol kl. 17.24 dansk tid. Det er ikke fuld DMI-/genopretnings- eller numerisk strømovergangsevidens. Den separate læserkilde blev derefter sikkert leveret efter præcis kildekontrol og frisk writer-fri kontrol.

Ejerens ene 13. oktober-logforespørgsel er nu forbrugt: Supabase svarede HTTP 200, men læseren afviste envelope-formatet. Det er ikke et vellykket fejlkode- eller AI-årsagsbevis. Den særskilt godkendte ene joblog er også læst og forbrugt; der udføres ingen automatisk ny backendforespørgsel eller logdownload. Den konkrete 503-årsag og fungerende ekstern AI er åbne. Ældre afsnits afventende kildelevering og ubrugt tilladelse er historik på netop disse punkter; alle øvrige grænser bevares.


## Lokal turlagring: afværg forsinket genindsættelse — 13. oktober 2026

Den forberedte Worker kontrollerer samme databasedels slettemarkør ved indsættelse og opretter alle ti markører før fysisk sletning. En forsinket indsættelse fra den genuine gamle Worker kræver også et databaseværn; derfor er en særskilt, som udgangspunkt fravalgt 003-installationsvej forberedt. Den kontrollerer alle ti eksisterende EU-databaser, 001/002-schema, den eksisterende Worker-version, bindingskort og eksakt triggerdefinition før den første mulige ændring. Kun en manglende, navngiven INSERT-trigger må tilføjes. Den opretter ingen databaser, opdaterer ingen Worker/Edge, og udfører ingen automatisk reparation eller gentagelse.

Den normale målfil registrerede 400 prøver: 399 bestod, ingen fejlede, og én Linux-specifik prøve er udtrykkeligt udeladt på Windows. Fysiske SQLite-prøver omfatter den gamle Workers tilbageholdte indsættelse, alle ti databasekvitteringer, 15 ugyldige kvitteringer og fem stopforløb. Testens workflowfortolker følger nu GitHubs implicitte `success()` for almindelige betingelser; tidligere negative forløb bevares.

Dette er lokal kildeintegration, ikke hosted D1-installation, udført kontosletning, fysisk dræning af gamle requests eller Auth-/backup-sletning. Kvitteringen angiver udtrykkeligt disse grænser. Automatisk inaktivitetsvarsling, login-redning, anonym statistik og backupfristen er fortsat åbne. En særskilt præcis installations-/Worker-tilladelse og den normale kildekontrol mangler. Modelbindinger, gamle SQL-filer, geometri og eksisterende ture er ikke ændret. Alle fem hovedmål er åbne.


# 4.0.576 – forberedt driftsopfølgning: tidsforbrug ved behandlingsfejl, 2026-10-13

Den offentlige 4.0.576-levering er faktisk afsluttet den 13. oktober kl. 05.37 dansk tid: 21310000-migrationen er installeret og genlæst, og de tre eksisterende Edge-funktioner ravradar-assistant, trip-log og submit-observation er opdateret. Databevarelseskontrollen, gemning, central publicering og Pages bestod i dette forløb. Den afgrænsede installationstilladelse er forbrugt. D1- og Worker-trin blev sprunget over og er ikke bevis for en ny installation. Ældre afsnits afventende leveringsstatus og ubrugte tilladelse er historik på disse punkter; ingen ny installation eller gentagelse følger heraf. Efter lokal integration på den leverede main-førside består den ene nye normale kalderprøve med fire kontrollerede forløb. Hele målfilens 69 prøver, præcis ny kilde-head i CI, native stop og offentlig effekt er endnu ikke verificeret.

4.0.576 er offentligt leveret; denne særskilte pipelineopfølgning er kun forberedt. Tre små ændringer i DMI-producenten (+8/−4 linjer) registrerer allerede brugt hente- og behandlingstid også ved almindelige behandlingsfejl. Den eksisterende controller får observationen for samme kildefamilie før fejlhåndteringens checkpoint. En bølgeafvisning, som allerede blev målt, tælles ikke dobbelt.

`GribReadUnproven` genkastes fortsat før denne almindelige fejlgren og får hverken tidsobservation eller checkpoint fra den nye gren. Fejlklassifikation, commitstatus, gyldige originaler, no-loss, faste budgetter, watchdogs og kildeprioritet bevares. UI, version 4.0.576, browsercache, RavScore-formel, modelbindinger, lagerformat, adminpunkter og geometri ændres ikke; der indføres ingen migration.

Basens 68 gamle DMI-testmetoder bevares ordret; én ny metode med fire afgrænsede forløb giver 69. Den tidligere beståede syntetiske prøve vedrører en separat revisionsførside, ikke dette main-baserede forslag. Den nye præcise kilde-head skal bestå den normale målfil og kildekontrol; offentlig effekt er ikke målt. Ukendt første filpris, den oprindelige behandlingsfejl, samlet processtop, gemning/upload, runner-tab og national kapacitet lukkes ikke her. Alle fem hovedmål er fortsat åbne. Ældre daterede afsnit bevares som historik.

# 4.0.576 – samlet assistent-/kontokandidat, 2026-10-13

Konto-vinduets allerede viste turhistorik følger nu den samme konto- og dialoglevetid som den ventende læsning: logout, en ny loginidentitet, udløbet session, lukning eller tilbage-navigation fjerner den gamle visning. Gyldig fornyelse af samme login bevares; et forsinket svar kan ikke vise gamle ture igen eller hente en anden kontos historik. Den snævre UI-rettelse ændrer ingen gemte ture, bindingshashes eller SQL. De 52 normale ejerskabs-/præferenceprøver, herunder ti historikforløb, består lokalt; offentlig afprøvning afventer levering.

4.0.575 er faktisk offentligt leveret. PR #585 og det kontrollerede rettelsesdeploy har installeret 200000-rettelsen, genlæst databasekontrakten, gemt og publiceret beregningscheckpointet, gemt den beskyttede originalpakke, opdateret assistentens serverfunktion og bestået Pages- samt 210/673-kontrollen. De tidligere daterede beskrivelser af afventende 200000-installation og offentlig 4.0.574 er erstattet på disse punkter. Rettelsesdeployet genbrugte vejrdata og beviser ikke en ny fuld DMI-generation.

Ejerens ene efterfølgende almindelige manuelle vejrhentning er afsluttet med succes den 13. oktober kl. 01.15 dansk tid, og engangsordren er forbrugt. Normal cachegemning, fuld artifactkontrol, releasegate, lokal checkpointgemning, central checkpointpublicering, beskyttet originalpakke, Pages, offentlig 210/673-kontrol og terminal forsegling er faktisk udført og bestået. Det er dermed også et normalt publiceringsbevis efter checkpointrettelsen, ikke kun et rettelsesdeploy. DMI-READY og konkrete dækningsprocenter er ikke udledt af grønne trin. Ejeren har selv aktiveret cron; frisk skrivefri browserkontrol viste korrekt adresse og uændret firetimersplan. Ingen ny manuel start, genkørsel, annullering eller cronændring følger af dette afsnit.

Den nye kildekandidat samler kontofunktioner og assistentrettelser. Generelle spørgsmål om høj score uden fund kræver ikke et irrelevant zonevalg. Sammensatte begynderspørgsmål kan bruge både identifikation og udstyr; den afgrænsede dagslysopfølgning følger det lokale emne. Praktiske spørgsmål, DA/DE/EN, kontoskift, logout, forsinkede svar, private og ukendte spørgsmål bevarer sikkerhedsgrænserne. De 38 tidligere fakta bevares, og ét fagligt gennemgået Raman-emne tilføjes. Teknisk utilgængelighed skelnes fra gyldig faglig usikkerhed. Ingen intern fejllog, privat tur eller rå samtale bliver offentlig assistentviden.

Kontobundet aktivitet bruger kun den aktuelle autentificerede konto og serverens tid, uden historisk tilbagefyldning. Statistikpræferencen er slået til som udgangspunkt efter ejerens beslutning; eksplicit fravalg bevares. Præferencen er ikke samtykke, anonymitetsbevis eller aktiveret statistik. Anonym samlet viderebrug, to års inaktivitet, 30 dages varsel, faktisk konto-/backup-sletning og installerede normale brugerforløb er fortsat åbne krav.

Assistenten er fortsat i modelbindingernes normale kildegraph. De normale byggere giver en legitim ny C66/I68/T12-identitet uden ændring af fysisk scoreformel, kildeprioritet, adminpunkter eller geometri. Append-only migrationen `20261013210000_account_assistant_original_bound_successor.sql` bevarer numeriske værdier, offentliggjort historik, autentiske originaler, alle 673 tilstande, hele validatoren og database-/låsefrister på 55/5 sekunder. Den gamle 130000- og 200000-kilde ændres eller geninstalleres ikke. Førskrivningskontrollen følger normale pakkede/udpakkede originaler og tabsfri sammenligning; gamle originaler får ikke nye beviser ved genlæsning.

Ejeren har givet ny, afgrænset betinget tilladelse til præcis denne migration, de tre eksisterende funktioner ravradar-assistant, trip-log og submit-observation samt ét kontrolleret rettelsesdeploy i det eksisterende projekt og på ravradar.dk. Tilladelsen er ubrugt. Præcis kildekontrol, rigtig PostgreSQL-prøve, databevarelse og afsluttet vejrhentning skal bestå først. Ingen automatisk gentagelse, ny vejrhentning, D1-/Worker-geninstallation, nøgler eller planer. Fast metadata-genlæsning af to tabeller og fire kontofunktioner skal kontrollere RLS, profilbinding, definitioner og adgang før Edge- og offentlig levering; ingen kontorækker læses.

De tidligere samlede lokale assistent-/kontoprøver genbruges. Den nye normale førskrivningsprøve består 12/12 uden springede prøver, og hele readiness-target består med kontrollerede input. Den faktisk integrerede kilde følger de gennemgåede kildepins; normal bindingsbygning samt versions-, RDKS- og browsercachekontrol består lokalt. Rigtig PostgreSQL-prøve og præcis kildekontrol i GitHub afventer; statisk gennemgang eller Windows-skip er ikke PostgreSQL-bevis. Den nye kandidat er ikke installeret eller offentligt afprøvet. Fungerende ekstern AI skal fortsat verificeres gennem den eksisterende normale brugerfunktion, uden nye tjenester.

Alle fem hovedmål er fortsat åbne. Strømkoordinater/data gennem cache, historik, strømhukommelse og score; Fur og gyldige timer; syvzonernes dkss_lf-vandstandsundtagelse alene; fysisk samlet processtop, eksklusiv skrivning, holdbar gemning/upload, fireminutters fejlworker, runner-tab, original-B/S-før-T, national heljobskapacitet og selvstændig drift uden Codex lukkes ikke af denne kandidat. Den separate revision forbliver isoleret og inaktiv. Gældende sikkerheds-, tilladelses- og hårde no-loss-grænser bevares. Ældre daterede afsnit er historik; dette afsnit har forrang på de konkret erstattede punkter.

# 4.0.575 – delvist installeret; checkpoint-publicering afventer, 2026-10-12

Nyeste status 12. oktober: PR #584 bestod sin præcise kildekontrol og er lagt i main. Den rettede kontrol af originalerne umiddelbart før skrivning bestod derefter. Den uforanderlige 130000-migration er nu faktisk installeret og bekræftet ved databasekontrol; D1, Worker og turfunktionernes Edge-trin er også installeret. Det er en delvis installation, ikke en færdig offentlig 4.0.575.

Det beskyttede checkpoint blev gemt lokalt, men publiceringen til databasen ramte dens forespørgselsfrist i begge forsøg, også efter den ene eksisterende gentagelse. Assistentens Edge-opdatering og Pages blev derfor ikke kørt. Den offentlige app forbliver på 4.0.574. En lokal gemning er ikke bevis for holdbar central publicering eller for, at almindelig vejrhentning kan fortsætte med en gammel originalpakke under en ny databasebinding.

En afgrænset lokal rettelse genbruger nu én allerede fuldt valideret forgængerprojektion i checkpointets versionskontrollerede skrivning i stedet for at beregne den igen. Den forberedes som en ny 200000-migration; 130000 omskrives eller geninstalleres ikke. Normal definitionskontrol og migrationsplan følger den nye funktion, mens den afsluttende kontrol af det installerede brugerdata-lager fortsat kræves. Seks normale workflowprøver og hele det eksisterende readiness-target består lokalt. Det er ikke udførelse af den nye SQL i PostgreSQL.

Den nye SQL-prøve i en rigtig PostgreSQL-instans, rettelsens præcise kildekontrol og en faktisk central publicering afventer. Ejeren har nu godkendt den præcise nye checkpoint-SQL-rettelse og ét kontrolleret rettelsesdeploy efter kontrollerne. Tilladelsen er endnu ubrugt; der følger ingen automatisk gentagelse med. Ingen kort eller anden manuel vejrhentning må startes. Efter faktisk verificeret checkpoint-rettelse og fuldt rettelsesdeploy skal cron aktiveres igen med uændret tidsplan; en forudgående pause er endnu ikke bekræftet. Databasefunktionens grænse på 55 sekunder, I68/C66/T12, lagerformat, scoreformel, kildeprioritet, ture, historik, autentiske originaler, adminpunkter og geometri er uændrede.

Alle fem hovedmål er fortsat åbne. Den samlede private original-/producentkæde, Fur, fungerende ekstern AI og de fulde brugerforløb er ikke færdigbevist. Interne fejl og private data må ikke blive assistentens offentlige viden. Ældre afsnit bevares som dateret historik; denne nyeste status erstatter kun deres tidligere installations- og afventningsstatus.

# Lokal 4.0.575-opfølgning – pakket førskrivningskontrol; installation afventer

Nyere status 12. oktober: Forsøget på at installere 4.0.575 blev afvist i kontrollen umiddelbart før skrivning, fordi den forberedte pakke blev vurderet til at ændre mere end metadata. Den eksisterende 050000-binding bestod sin kontrol. SQL-installation og de efterfølgende D1-, Worker-, Edge- og Pages-trin blev ikke udført; 4.0.575 og 130000-overgangen er ikke installeret.

Den kompatible 4.0.574-kilde er igen sikkert leveret via PR #583 med vejrrettelserne fra PR #578–#580 og kontrollæserne fra PR #581 bevaret. Tilbageførslen gælder kun kildekode, ikke vejrdata, autentiske originaler eller offentliggjort historik. Den nye 575-kilde afventer egen præcis kildekontrol. Ét nyt installationsforsøg er særskilt forespurgt og afventer svar; tidligere tilladelse er ikke automatisk gentagelsestilladelse.

En konkret formatforskel er reproduceret lokalt: normal metadata-genbinding indlæser den pakkede tilstand i dens udpakkede form og pakker den igen, mens skrivekontrollen sammenlignede med det pakkede JSON-format direkte. Rettelsen på to linjer genbruger den eksisterende indlæsning i kontrollen. Den nye målprøve med faktisk pakket grænse gav RED før rettelsen og PASS efter den. Efter integrationen bestod alle ni prøver i det normale måltesttarget; ændrede vejrdata, Integrated-/Candidate-scorer og beskadiget gzip afvises fortsat.

Dette lokale bevis identificerer ikke den faktisk afvigende private datasti i installationsforsøget og er ikke et bestået installations- eller originalpakkebevis. Ingen kontrol lempes, og ingen gammel original ommærkes. Den uforanderlige 130000-migration, I68/C66/T12, storage-ABI, scoreformel, kildeprioritet, adminpunkter og geometri ændres ikke af rettelsen.

Det offentlige forbliver på 4.0.574. Den seneste hashbundne generation dækker 210 zoner og 673 kystdele; tre-timers vandstandstendens er numerisk i 89 zoner mod tidligere 0, mens 121 er null. Komponenternes dækningsantal er uændrede, og 14 zoner har fortsat ufuldstændig historik. Fuld DMI-/original-/strømhukommelseskontrol og alle fem hovedmål er stadig åbne. Ældre afsnit og alle håndbogskapitler bevares som dateret historik; denne nyere status har forrang.

# Lokal 4.0.575-kildekandidat – selektiv integration med aktuel main, 2026-10-12

Den faktiske lokale sammensætning har nu bestået de berørte produktmål, originalbevarelse og de aktuelle normale kaldere. Det godkendte brugerdataforløb afgrænser også assistentens opdatering til ét forsøg uden automatisk gentagelse ved fejl; den øvrige leveringspolitik ændres ikke. De to præcist bytebundne migrationer bevares med deres originale LF-linjeskift på begge platforme, uden ændret SQL-indhold. Ny præcis GitHub-kontrol, faktisk installation og offentlig effekt afventes fortsat.

Den gennemgåede brugerdata- og assistentkilde forberedes som en selektiv efterfølger til den aktuelle kilde med de senere DMI-, T+3-, publicerings- og kontrollæserrettelser. Der kopieres ikke en ældre samlet revision oven på main. Alle aktuelle vejrblade og læsernes nye kontroller bevares; kapitlerne til og med 89.216 og deres dokumenterede historik overskrives ikke.

Kandidaten samler kontobundet sideopdelt eksport, ejerskifte-/afbrudsbeskyttelse, negativ rapportoprindelse og kontrolleret sletning af turkilder med de allerede gennemgåede, afgrænsede assistentrettelser. Langs-kysten-opfølgning bruger kun et midlertidigt lokalt emne, ikke rå samtalehistorik. Tyske ordgrænser og datasikre kvotefejlmarkører bevares. Interne fejl, private ture og driftsdiagnoser må ikke blive offentlig assistentviden. En gemt tur er ikke tilladelse til statistisk viderebrug.

Den frosne 575-kilde på 87f48cea har faktisk bestået den normale præcise kildekontrol 38173134597/1 og sit verificerede kildebevis. De allerede beståede konto-, eksport-, hybridlager- og assistentprøver genbruges som delbeviser. De er ikke kontrol af denne nye sammensætning. Nye berørte kaldere, hele den præcise samlede kilde og dens kildebevis skal kontrolleres før sikker levering; dette dokumentationsforslag udfører ingen tests.

Ejerens præcise betingede godkendelse den 12. oktober kl. 09.38 omfatter den samlede 565/575-overgang direkte fra 050000 til 130000 efter gates. Den skal ikke spørges igen og kræver ikke en irrelevant 120000-melleminstallation. De to særskilt godkendte faste kontoaflæsninger er gennemført og forbrugt; deres detaljer er private. Katalogets krav om gennemgang eller manglende andre GRID-kildeorakler er ikke i sig selv en ny 575-installationsgate eller tilladelse til disse andre migrationer.

575 er fortsat en kildekandidat, ikke installeret eller offentligt verificeret. Autentificerede originale pakker, tabsfri metadataovergang, den aktuelle main-identitet, afsluttet writer, præcis migrationsplan samt database-, D1/Worker-, Edge- og brugerforløbsreadback skal fortsat bestå. Ingen produktionsændring sker under aktiv writer. Den faktiske RATE_LIMIT_UNAVAILABLE-fejl ligger før AI-kaldet og er fortsat årsagsmæssigt uafklaret; sikre fejlmarkører er ikke en årsagsrettelse eller bevis for ekstern AI.

Det godkendte mål bevarer de fysiske scorekontrakter, storage-ABI, administratorpunkter, geometri, kildeprioritet og historiske originaler. Dets allerede beregnede I68/C66/T12-identiteter genbruges uændret; der genereres ikke nye bindinger for at få integrationen til at passe. Alle 54 gamle migrationer bevares. Statistikdefault-ON, behandling af inaktivitet, varsling og automatisk sletning er særskilte åbne krav, ikke aktiverede funktioner eller bevis for samtykke/anonymitet. Alle fem hovedmål er åbne.

De ældre afsnit nedenfor er dateret historik. Deres tidligere afventende tilladelser, kildekontroller og leveringsstatus erstattes kun af den konkrete nyere evidens ovenfor; de senere leverede vejrrettelser og kontrollæsernes faktiske begrænsninger består.

# 4.0.574 lokal fejlrettelse – kontrollæsernes normale formater, 2026-10-12

PR #578, #579 og #580 har faktisk bestået hver sin præcise kildekontrol og er sikkert merget; nuværende main er c0b5cddff3b4168f083ebd197cbd8e4e8fe50fb0. De to godkendte engangslæsninger er gennemført og forbrugt. Resultaterne kræver fortsat gennemgang; de detaljerede kontokvitteringer gemmes kun i det private checkpoint. Ingen installation, fungerende brugerforløb eller ekstern AI er dermed bevist.

To afgrænsede fejl i selve kontrollæserne er reproduceret og rettet lokalt gennem det eksisterende normale readiness-target. Loglæseren accepterer nu også de to sikre PostgreSQL-kategorier NOT_RECORDED og UNRECOGNIZED_CODE, som dens uændrede forespørgsel selv kan danne. Kataloglæseren accepterer den native pg_get_functiondef-form uden afsluttende SQL-input-semikolon. Samme dollar-tag og slutanker kræves fortsat. Ændret funktionskrop, efterfølgende DDL, forkert tag, fravær, overload og forkert konfiguration afvises.

Begge nye reproduktioner gav faktisk RED før produktrettelsen og PASS efter den. Hele det normale måltesttarget består, og uafhængig kildegennemgang bevarer alle gamle assertions. Den faste SELECT på 11.725 LF-bytes/SHA256 825ee5c9674923c0a3601c893ba871b2518d91cb12026a513e72fc9d6893944b, logforespørgslen, frister, grænser, privatliv og engangsregler er uændrede. READ_REVIEW_REQUIRED og alle fire ubeviste fuldkontroller forbliver uændrede. Dette er ikke bevis for årsagen til det faktiske logsvar eller alle katalogets funktionsafvigelser.

Denne efterfølgers præcise GitHub-kildekontrol og sikre kildelevering afventes. De forbrugte kontoaflæsninger gentages ikke uden ny præcis tilladelse. Ingen produktionsændring sker under aktiv writer. Samme 4.0.574, uændrede I68/C66/T12, modelbindinger, storage-ABI, scoreformel, kildeprioritet, adminpunkter, geometri og originaler. Ingen SQL-installation, ny tjeneste/nøgle/plan, ekstra vejrhentning eller cronændring. Alle fem mål er fortsat åbne; ældre afventende afsnit nedenfor er historik.

# 4.0.574 lokal kildeopfølgning – faste Supabase-læsninger, 2026-10-12

- Ny inventarkalder er faktisk integreret, og det komplette normale readiness-target består lokalt: gamle kontroller, katalog 15 sekunder, log 10 sekunder og ny inventarprøve 5 sekunder med tre præcise historiske kørsler, friske nul-job-aflæsninger, ændret identitet og afvisningsvagter. Ingen faktisk kontoaflæsning, produktion eller nyt kildebevis for læserleverancen. Frisk, fuldstændigt og begrænset main-inventar afviser alle reelle eller ændrede queued-kørsler; kun de tre allerede menneskeligt afgrænsede historiske kørsler kan undtages ved hver sit eksakte id/SHA/UTC-dato/main/update-and-deploy.yml/attempt 1/workflow_dispatch/queued og hver sin friske jobaflæsning med nul jobs. Ukendt, ændret eller ufuldstændig evidens afvises. Ingen blanketregel, annullering, cronændring eller atomisk lease. Den specifikke .gitattributes text eol=lf-regel bevarer SELECTens 11.725 LF-bytes/SHA256 825ee5c9674923c0a3601c893ba871b2518d91cb12026a513e72fc9d6893944b.
- Forudgående PR #579 er sikkert merget den 12. oktober kl. 13.28.51 dansk tid til main da4bcf51968fa938bfa3708c83c82f128e305b63 med hele det genlæste fdbc1404-træ. Alle 68 kapacitetsprøver, fem normale Linux-prøver, kildekontrol og kildebevis bestod. Faktisk ny generationseffekt er fortsat åben; forgængerens grønne bevis erstatter ikke læserleverancens egen præcise kildekontrol.
- Tilføjer særskilt læsejob til ejerens to allerede godkendte undersøgelser: fast metadata-only turkatalog-SELECT og fast historisk rate-log-GET. Ingen frit SQL-/projekt-/destinations-/tidsvinduesvalg, brugerrækker eller install/repair.
- SELECT låst til 11.725 bytes/SHA256 825ee5c9674923c0a3601c893ba871b2518d91cb12026a513e72fc9d6893944b. Always READ_REVIEW_REQUIRED; manglende current-grid-original/owner-FFC-historical successor-kildeorakler står eksplicit ukendte og deres SQL tilføjes ikke. Lokal SQL-kildelæsning er ikke databaseudførelse eller installation.
- Bevarer 15/30 sekunders katalogfrister, 256/192/16 KiB svar-/metadata-/rapportgrænser og loggens 10 sekunder/32 KiB/færre end otte faste kategoripar; otte eller flere afvises. Ingen retry, redirect, rå logs, funktionskroppe, rækkedata eller credentials i output. Tom log er ikke sundhedsbevis.
- Det eksisterende normale readiness-target består lokalt, inklusive faktisk afventede fristprøver. Første URL-fixturefejl rettet kun i fire nye globalThis.URL-referencer; gammelt testprefix og tidligere assertions bevares.
- Nyt heads præcise kildekontrol, levering og faktiske kontolæsninger afventes. Eksakt main/første forsøg, allerede grønt kildebevis, frisk afsluttet-writer-kontrol og genkontrol af main kræves; snapshot er ikke atomisk lease. Eksisterende Supabase-nøgle gives kun til det valgte særskilte læsestep.
- Ingen privat konto faktisk aflæst, produktionsskrivning, SQL-installation, nye nøgler/planer/tjenester eller ekstra vejrhentning. Kildeleverancen beviser ikke fungerende turlagring, Auth eller ekstern AI. Alle fem mål er åbne; gamle DMI/T+3-afsnit bevares som historik. Håndbogens statiske lokale kopi synkroniseres særskilt uden SQL-udførelse.

# 4.0.574 lokal opfølgning – SOURCE T+3 og DMI-statistik, 2026-10-12

- Retter lokalt normal SOURCE-routing, hvor verificerede T/T+3-punkter i hver sin bank mistede den afledte vandstandstrend. Det samlede indeks kræver fortsat samme kilde, samling, run og grid, hver rækkes gyldige originalbinding og fremtidig kildeadmission, men ikke en gammel bank-lokal trend.
- Eksisterende normal måltest går fra reel RED til PASS for aktiv/beskyttet/historisk/retained/gemt-koldt bank. Blandede, manglende og falske beviser samt ufuldstændig kildevægt afvises fortsat; ingen renormalisering. Offentlig effekt og årsagen til hele det aktuelle T+3-hul er ikke bevist.
- DMI-produktændringen er gennemgået og lokalt integreret uden V1-testhunkene. Første 22 felter, rækkefølge, messagesSeen, caps 120/240, klassifikation, numeriske data, provenance og API bevares. Efter produktrettelsen består nu alle fem normale Linux-prøver på 42748 med tre plus nul statistikopslag og samme syntetiske prøves fulde original-/output-/inventar-/rækkefølge-/filhåndtags-/EOF-/frigivelseskontrol. Trin 14's almindelige kildegate og trin 15's Copernicus-kontrol bestod.
- Den tidligere baseline-RED på 5a60d665 målte seks plus seks opslag efter øvrige bevaringskontroller. Den samlede efterfølgende 42748-kørsel fejlede stadig i trin 16: 67 af 68 prøver bestod, én gammel syntetisk WAM-fixture mockede field_signature i stedet for det normale inventars codes_get. Kun dette seam er lokalt rettet til codes_get og samme tre fields.get(key)-felter; classifier, kandidater, capture, stagevalidator, alle assertions og øvrige 67 prøver er uændrede. Ingen produktfix eller gate-undtagelse.
- Ny normal Linux-kontrol af rettet 68-prøvers target og det nye heads fulde præcise kontrol/kildebevis afventes. Gammel FAIL/skipped proof må ikke bruges til merge. requests mangler lokalt; ingen installation/shim. Antal opslag er ikke CPU-tid, numerisk produktionsgeneration eller national kapacitet. Native-provenance-prøven er med i den normale kildegruppe; ældre sourcegrønt uden kaldet er ikke dens bevis.
- PR #578 bestod præcis kildekontrol på bb926b5f og er sikkert merget den 12. oktober kl. 12.56.27 dansk tid efter frisk writer-kontrol. Main 310298a6f38b5cffbd9e73df75665e88868d5227 bevarer hele det gennemgåede Git-træ. Det er faktisk kildelevering, ikke endnu upload-/gemnings- eller ny vejrgenerationseffekt. Samme 4.0.574; I68/C66/T12, parser 20/parametermapping 4/grid 9, processing-signatur, storage-ABI, kildeprioritet, scoreformel, adminpunkter, geometri og gamle originaler bevares. Producentens reviewinventar følger faktiske bytes uden ommærkning af historik.
- Ingen produktionsændring under aktiv writer, SQL-installation, nye nøgler/planer eller ekstra vejrhentning. Håndbogens statiske lokale kopi skal synkroniseres uden SQL-udførelse. DMI's fulde nye generation, den samlede revision og alle fem mål er fortsat åbne. Ældre afventende status nedenfor er kronologisk historik.

# 4.0.574 opfølgning – verificeret privat upload, 2026-10-12

- Recovery af et mistet pointer-svar kræver nu fuld upload og byteverificeret genlæsning. En samtidig matchende pointer må ikke skjule tidligere upload-, download- eller integritetsfejl.
- Første fejl, eksisterende gyldige B/S-originaler, referencekontrol og gamle positive mistet PATCH-svar-forløb bevares. Afvist arkiv må ikke udløse oprydning.
- To normale lokale målprøver består, nul fejl og nul skip. Præcis kildekontrol, sikker levering og faktisk upload-/driftseffekt afventes; lokale tests er ikke produktion.
- Samme 4.0.574; ingen implementation-closure-, modelbindings-, SQL-regel-, score-, geometri- eller budgetændring. Kun håndbogens statiske lokale installerkopi synkroniseres; ingen SQL udføres. DMI's delvise nye generation og revisionens øvrige punkter er fortsat åbne.

# Historik: lokal 4.0.574 samme-GRIB-læsning – 2026-10-11

- Opfølgning 12. oktober: Første præcise kildekontrol fejlede på den gamle statiske watchdog-forventning til den nye interne adapter. Den afgrænsede testrettelse kræver præcis adapter, videresendte argumenter og samme ejede transaktionslæser; alle syv normale watchdogs bevares. Én målrettet suite består med 29 tests og syv negative kodeændringer; 27 øvrige gamle metoder er uændrede. Ny præcis Linux-kildekontrol og offentlig effekt afventes.
- Samme originale åbne fil og Linux-læselease binder capturekontrol, ecCodes-læsning, EOF og copy-on-write-transaktion. Ukendt fil-/lease-/oprydningsstatus afvises; en genåbnet fil kan ikke erstatte den oprindelige.
- Pending SIGIO drænes aldrig. Den første fejl bevares, og uafsluttede referencer fastholdes uden at godkende næste asset eller checkpoint.
- Statisk helbyte-/inversekontrol består; 232 øvrige produktdefinitioner, 68 gamle testmetoders assertions og gammelt native-prefix bevares. Tre fixtures får egne faktiske filer. Fire nye normale Linux-native scenarier er forberedt; direkte positiv Linux-kvittering, fuld præcis kildekontrol og offentlig effekt mangler. Samlet source-RED er ikke bevis for, at de er ukørte.
- Ingen versions-, budget-, prioriterings-, modelbindings-, storage-ABI-, score-, admin- eller geometriændring. Kun producentens faktiske kildeidentitet ændres. Historiske originaler bevares; ingen SQL-installation eller merge under aktiv writer. Hele revisionen og de fem hovedmål er fortsat åbne.

# Historik: 4.0.574 stopkontrol uafhængig af logudskrivning – 2026-10-11

- Den normale supervisor adskiller kontrolmarkører fra ordnet logudskrivning, så en blokeret modtager ikke holder asset-watchdog tilbage. Første fejl bevares gennem EOF og oprydning.
- Reader og logger deler én samlet eksisterende tosekundersfrist. Uafsluttede tråde/processer fastholdes; ingen falsk succes, replacement eller finalizer. Proces-/gruppeejerskab og eksisterende stopbudgetter er uændrede.
- Ti målrettede prøver består lokalt; 24 gamle supervisor-testmetoder og fire gamle native-procesprøver er uændrede. Ny fysisk Linux-prøve med eget fyldt log-rør og præcis GitHub-kildekontrol afventes. PR574's downloadrettelse har bestået alle 68 prøver og præcis kildekontrol, men er ikke leveret i produktion.
- Ingen model-, score-, admin-, geometri-, storage-ABI- eller SQL-ændring. Kildeidentitet følger reelle bytes; originaler ommærkes ikke. Hele revisionen og de fem hovedmål er fortsat åbne.

# Historik: 4.0.574 samlet DMI-downloadfrist – 2026-10-11

- Én absolut arbejdsfrist minus den aktuelle caller-reserve omfatter request, retries, backoff og chunks på Linux; ingen udvidede tidsbudgetter eller ændret kildeprioritet.
- Budgetudløb følger de normale reserve-/budgetgrene, ikke upstream-fravær. WAM giver ved positiv reserve plads til senere samlinger; forskningsbootstrap stopper uden cursorfremskridt. Afbrudt download må ikke erstatte gammel cache eller registreres som gennemført.
- I68/C66/continuation, storage-ABI, scoreformel, adminpunkter, geometri og historiske originaler bevares. Samlet processtop, native blokering/logning, holdbar fjernlagring, runner-tab og national kapacitet er fortsat åbne.
- To nye offline måltests og to berørte ældre måltests består; 65 gamle testmetoder er uændrede. Native Linux-prøven med fire syntetiske Requests/Retry-faser, præcis kildekontrol og normal driftseffekt afventes. PR572/573 er merget, cron er aktivt; ejerens nye særskilte korte kørsel på leveret main er accepteret uden gentagelsestilladelse.

# Historik: 4.0.574 DMI-kapacitetsmåling omfatter hentning – 2026-10-11

- Flytter alene startmålingen foran download_asset i hovedløkken og WAM-bootstrap; slutmåling og observation bevares. Senere kapacitetsvalg kan dermed medregne den faktisk brugte hente-/genbrugstid.
- Faste budgetter, prioritetspolitik, originaler, parser, cacheformat, I68/C66/continuation og storage-ABI bevares. Ingen bindingsgenerering eller SQL-installation.
- Første ukendte download, processing-fejl, deadlinehåndhævelse og historisk årsag afklares ikke af denne efterfølger. Den syntetiske kapacitetsprøve består lokalt. Den første native-observerfejl er historik. Observerrettelsen kræver fuldt fast npm-argv eller færdig npm/npm ci-titel, to ens aflæsninger med stoppet barn og genkontrol af samme pidfd/startidentitet/parent/gruppe/executable. Overgange må kun observeres videre inden den oprindelige 8-sekundersalarm; ingen ny frist, skip eller udvidet tilladelsesliste. De 12 gamle native-testmetoder er AST-uændrede; fire nye helperprøver består lokalt over tre plus ét måltestkald. Den korrigerede native-kontrol, fulde kildekontrol og Copernicus-kontrol består faktisk. Den efterfølgende DMI-målfil kørte 64 tests; to forældede statiske workflowforventninger fejlede. Kun disse to metoder er rettet til de eksisterende budgetvalg og den faste ejede cipher-action med begge seal-vagter; begge består lokalt. Øvrige DMI-tests er uændrede. Den første afviste CI-buffer blev ikke logget; Node/npm-koden forklarer observerhullet, ikke den historiske hændelsesårsag. Vejrprodukt, workflow, budgetter og kildebinding er uændrede af testrettelserne. PR572 har bestået den fulde GitHub-kildekontrol på det præcise head samt kildebeviset og er lagt i main. Dens effekt i en efterfølgende ny vejrgeneration er endnu ikke verificeret. Efterfølgerens præcise CI og produktionseffekt er endnu ikke verificeret.
- Samme 4.0.574; tidligere Copernicus-beviser bevares nedenfor.
- Den lokale efterfølger tilføjer otte observationslinjer: brugt downloadtid registreres på samme controller og samlingsfamilie før main-grenens normale budgetstop eller checkpoint/continue og før WAM-grenens checkpoint/genkast. Kontrolflow, fejlhåndtering, commitstatus, originaler, faste budgetter og watchdogs bevares. Én ny syntetisk caller-måltest består med faktisk WAM-kalder og den eksakte main-fejlgren udtrukket fra AST. Den bekræfter observation før flush, samme WAM-fejlobjekt, korrekt familieadmission og ingen parser/commit eller ændrede originalrækker. Alle 64 eksisterende testmetoder er uændrede; de er ikke genkørt lokalt for denne efterfølger.

# Historik: 4.0.574 Copernicus-arbejdsstatus gemmes før hentning – 2026-10-11

- Det seneste kortforsøg fejlede efter Copernicus-timeout/recovery-timeout. Slutkontrollen afviste en udløbet tidsreference i kildeoplysningerne. Forløbet passer med, at gemningen af den validerede projektion ikke nåede at blive færdig; det præcise afbrydelsespunkt er ikke målt.
- Kun før-provider-trinnet får --persist-validated-rebase: eksisterende stage-/donorbankvalidering, frisk kontrol af inputbytes og normal atomisk snapshot-skrivning af alene source-stage. Positive originaler, friskhed, forsøgstidspunkter, budgetter og streng slutkontrol bevares.
- Rå SAVE og krypteret UPLOAD lykkedes faktisk; vejrhentning og deploy gjorde ikke. Cron er efter ejerens anmodning gemt inaktivt.
- Lokal workflow-måltest og rangechecker-v2 består. Source-stage-prøven er lokalt ukørt grundet manglende xarray og er ført til normal Linux-kildekontrol. Ingen versionsændring; præcis CI og driftseffekt mangler, alle fem mål er åbne.

# Historik: 4.0.574 kort vejrhentning fra aktuel beskyttet generation – 2026-10-11

- PR #569 første Linux-kontrol afslørede den eksisterende tests manglende npm-opstartstitel. Test-only accepteres nu præcis npm før npm ci; kernestyret executable-, ejerskabs- og afslutningskontrol bevares. Ny præcis kilde- og driftseffekt mangler endnu.

- Retter den korte kørsels kildevalg efter en succesfuld generationsovergang: explicit protected-current bruger normal autentificeret current B/S, ikke gammel cipher bundet til forgængeren.
- Frisk eksakt current/restored/manifest/model/kontrakt-/bytekontrol; legitim kandidat bevares og kontrolleres mod B-packen. Separat tabsfri materialisering kun ved fravær. Ingen tom bootstrap i denne gren.
- Gamle cipherkontroller, producentens READY, dataintegritet og alle senere gates bevares. Ingen ændret tidsplan, budget, scoreformel, originaler, modelbindinger eller SQL.
- Faktisk kortforsøg 38132323971/1 fejlede før providerarbejde på korrekt BASELINE_MISMATCH; ingen nye offentlige data. Normale måltests består lokalt, kilde- og driftsbevis mangler. PR #567 er merget, men faktisk cachegemning/upload er endnu ikke verificeret.

# Historik: 4.0.574 driftsopfølgning – 2026-10-11

- Den faste cache-actions proceskontrol accepterer samme faste script med overflødigt /./, som den officielle GitHub Runner kan bevare. Ingen øvrig stinormalisering eller ændring af ejerskabs-/ophørskontroller.
- Afvist gemning får en sikker fast-enum-fase og årsagskode. Oprindelig afvisningsmarkør, exitstatus, første fejl og kvitteringskrav bevares; ingen rå fejl eller private data logges.
- 21/21 gennemgåede normale Node-prøver genbruges. Den additive normale Linux-case med faktisk /proc-scriptargument og præcis source-CI er endnu åbne; ingen leveringspåstand.
- Faktisk vejrhentning 38124400431/1 fejlede kl. 11.24 dansk tid uden nye offentlige data. Rå gemning og krypteret upload blev afvist. /./ er en begrundet regressionshypotese, ikke en målt historisk root cause; producentens særskilte fejl er fortsat åben.
- Pipelineopfølgning på eksisterende version, ikke ny UI-/modelrelease. Ingen ændring af modelbindinger, score, geometri, originaler, scheduler eller installationstilladelser. 574 var allerede offentligt leveret kl. 10.05; gammel kandidatstatus nedenfor er historik.

# Historik: lokal 4.0.574 – 2026-10-11

- Kassér tur gemmer null under den eksisterende aktive nøgle. En ældre browserbackup kan dermed ikke genskabe netop den kasserede tur ved normal opstart, så længe nulværdien er bevaret.
- Tre beståede normale kontroller genbruges: kassering/genstart, bevaret original og første fejl ved skrivefejl, samt gendannelse af en ikke-kasseret tur. Nye ture, afventende ture, outbox og gamle assertions bevares.
- To funktionelle blade: turens lokale lager og den eksisterende opstartsmåltest. Normal versionsmekanik og dokumentation følger; ingen SQL, backendinstallation, model-/score-/geometriændring eller ny vejrhentning.
- Opbevaring med to års inaktivitet og 30 dages varsel/login-redning er godkendte krav, ikke implementeret kontosletning. Statistik som standard er et ejerønske, ikke samtykke eller en anonymitetsgaranti, og aktiveres ikke. Den særskilte brugerdata50-installation holdes uden for denne release.
- Lokal kandidat, ikke offentlig levering. Præcis kildekontrol og sikker kode-only-levering efter 573 og ledig writer mangler.

# Historik: Lokal 4.0.573 – 2026-10-11

- Adskiller lokal saved-kvittering fra uploaded efter positiv officiel servicekvittering, faktisk eget procesophør og frigivelse. HTTP 200 med afvist finalisering er ikke uploadsucces.
- Bruger kun eksisterende faste ciphertext-sti og run-/attempt-nøgle. Samme åbne filidentitet og bytes kontrolleres omkring uploaden; begge gamle seal-success/saved-guards bevares. Ingen fri sti, ny tjeneste eller ændring af SAVE/RESTORE-format.
- Den første 573-kandidat 4e777 havde syv blade i forhold til den gennemgåede 572-kandidat. Denne opfølgning tilføjer to eksisterende testlæsere til i alt ni blade, uden yderligere produktændring. Egne npm-konfigurationer, observatøren for de otte hidtidige native-prøver og øvrige assertions bevares. Lokal normal workflow-måltest består 29/29, og workflow-rækkefølgeprøven består; de to nye native SDK-prøver er ukørte lokalt. Alle ti native-prøver bestod faktisk på Linux på 5,711 s i trin 11 kl. 04.12.10 og native-current i trin 13 kl. 04.12.16 dansk tid i 38104326935/1.
- 573-kildekontrol 38104326935/1 på præcis 4e77740967c18c108d52d7331e89320228cf4fc7 fejlede kl. 04.21.40 dansk tid den 11. oktober i fuld kildekontrol, trin 14. To statiske workflow-læsere forventede endnu den tidligere actions/cache/save@v6 og caller-valgte filsti: test-ravscore-integrated-generator.mjs og test-weather-acquisition-workflows.mjs. Kun disse to tests er lokalt tilpasset den allerede gældende faste action, upload-operation og nøglefamilie. Begge seal-guards, continue-on-error og afvisning af caller-sti eller parallel cache-save bevares; den faste CIPHER_PATH kontrolleres. Produkt, action og workflow ændres ikke. Den normale acquisition-prøve består lokalt (6b6df7). Generatorprøvens første forsøg ramte Windows Python Store-alias med kode 9009, ikke en produktfejl; med den eksisterende bundlede Python i proceslokal PATH består samme normale prøve, én test uden skip på cirka 986 ms (d50059). Dette er en rettelse af kildekontrollens forældede forventninger, ikke en observeret fejl i vejrhentning eller upload. Trin 15 for uændret kildetræ og trin 16 for kildebevis blev sprunget over. 573 er hverken merget eller offentligt leveret; rettet head kræver ny præcis kildekontrol før sikker levering.
- PR #562 på præcis aacab3b5fea8e373fe4f54587480ad35711841b2 har bestået normal kildekontrol 38102579362/1 kl. 03.45.44 dansk tid den 11. oktober; det syvfelts kildebevis er uafhængigt kontrolleret. PR er klar, men ikke merget eller offentligt leveret. RAW571 med de egne npm-konfigurationer og 572-assistentens samling af fem identifikationsfakta er forløbere, som bevares. 573 kræver sin egen præcise kildekontrol og sikker levering; ingen ny produktions- eller vejrstatus antages.
- Alle fem hovedmål er fortsat åbne. Samlet fireminuttersforløb, alle skriveres deltagelse, runner-tab, national kapacitet, holdbar fjernlagring og senere autentificeret genbrug er ikke afsluttet. Decoder-/190000-SQL-/RESTORE-afklaringer og source33-grænsen består uændret. I68/C66, continuation, faktabank, lager-ABI, låste afhængigheder, scoreformel, geometri og historiske originaler ændres ikke. Den særskilte C272-/RESTORE-kandidat og øvrige lokale ændringer er ikke med. Ingen ny tjeneste, SQL-installation eller aktivering følger.

# Historik: Lokal 4.0.572 – 2026-10-11

- Samler fem allerede valgte identifikationsfakta i gennemgået DA/DE/EN-ordlyd på 861/893/828 tegn. Samtlige påstande, negationer og forbehold bevares; ingen nye fakta eller spørgsmålsspecifik routing.
- Bevarer ekstra sikkerhed, kontekst og usikkerhed. Hele svaret skal passe inden for 900 tegn; ellers gives fortsat ærlig fokusafklaring, ikke afskæring eller de første få fakta.
- Normal standardmåltest består med syv nye forløb samt hidtidige kontekst-, sprog-, privatlivs-, kvote-, svar- og bindingskontroller; nul rigtigt netværk. Den kontrollerede reproduktion beviser ikke browserkaldets skjulte faktaudvalg.
- Offentlig 570 gav fortsat kun fokus på det kendte rav/sten-spørgsmål; offentlig 572-effekt er åben. Et ukendt ravudstyrsspørgsmål gav nu ærlig usikkerhed i 570, ikke som effekt af denne kandidat.
- I forhold til den gennemgåede RAW571-kandidat tilføjes kun to yderligere ubundne funktionelle blade. I68/C66/continuation/ABI, 38-faktabank og SHA 9926586b, klientens normaliserede kode, scoreformel, geometri og historiske originaler bevares. Geodata ændres kun i topversionen.
- RAW571-kildekontrol 38101181608/1 på præcis d3feb3692288c23b778b9e8461cde1e4b29d7736 er faktisk bestået: alle otte native prøver og native-current-trin 13 bestod; fuld kildekontrol i trin 14 bestod kl. 03.24.55, uændret kildetræ i trin 15 kl. 03.24.56 og proof-upload i trin 16 kl. 03.24.57. Hele jobbet afsluttede med succes kl. 03.25.02 dansk tid den 11. oktober. Det lille kildebevis er særskilt verificeret mod head og den uafhængigt beregnede kildedigest cf07a45c3eab1da16d18d01c6bbfbe79e9055cca84734c9d78103ac099964e33. De tidligere native fejl og rettelser bevares som historik nedenfor; kildebeviset er ikke produktionslevering. 572 forbereder én samlet levering af den gennemgåede RAW571-kandidat og de to yderligere assistentrettelser. Før levering kræves 572-kandidatens egen præcise kildekontrol og en ledig normal writer. Offentlig 570 er leveret; offentlig 572-effekt og alle fem hovedmål er fortsat åbne. Ingen ny vejrhentning eller produktionshandling følger af denne dokumentation. Decoder-/190000-SQL-/RESTORE-grænser er uændrede; ingen source33-genforsøg, modelbundet compound-integration eller SQL-installation.

# Historik: Lokal 4.0.571 – 2026-10-11

- Samler en isoleret 17-blads kildekandidat til rå DMI-cachegemning gennem fast Node24-action og låst officiel cache-API. Klargøring og gemning holdes adskilt; ukendt procesophør eller ejerskab giver ingen normal kvittering.
- Bruger egen kooperativ skrivelås og faktisk ejet procesgruppe. Actionens afhængigheder installeres i dens egen .npm-cache; ingen bred bruger-cachekopi. Eksisterende vejrsproducenter vender tilbage til Node22 efter klargøring.
- Samlet lokal workflow-prøve 20/20 og workflow-rækkefølgeprøve består. Lokal afhængighedsprøve var IMPORT_FAILED uden node_modules. Første faktiske kildekontrol 38097743747/1 på head 1359704b4d82cc3d911a586dd4a3a6e9b593cbf4 viste 18 beståede Node-prøver, derefter trin 11 uden Python-resultater ved den gennemlæste aflæsning; ikke en terminal CI-fejl eller grønt Linux-bevis.
- Retter tre forløb i den eksisterende Python-måltest, hvor global os.close-injektion også ramte Popen-rør. Konkurrentprøven er flyttet uden for injektionen; alle 19 tilfælde og gamle assertions samt én ekstra afvisningskontrol bevares. Afgrænset Windows-støtteprøve og de tre berørte normale mål bestod uden produktændring.
- Faktisk kildekontrol 38099046598/1 på 0c3076364384972d3e798318ef68b1926aab0bd5 fejlede kl. 02.41.36 dansk tid: JavaScript 18/18 på 570 ms, Python faktisk Linux 19/19 på 0,656 s, native 4 beståede/2 fejl på 1,866 s. Varm offline-cache gav npm-returkode 1 mod 0; tom cache gav nul debuglogs mod én. Kildekontrolfejlen er ikke en fejlet produktionsvejrhentning.
- Afgrænset lokal produktrettelse erstatter fælles /dev/null userconfig/globalconfig med to forskellige, ejede tomme configfiler i samme action-cache. Officiel npm-kode understøtter forklaringen om afvist dobbelt konfigurationskilde; faktisk native genprøve mangler. Fysisk lukning, identitetskontrol, første fejl, usikkert ophør, cachekey, låst graf, tjeneste og tidsgrænser bevares. Node-mål: otte nye delprøver, ni noder med overordnet prøve, PASS uden skip på 2,55 s; gamle statiske assertions uændrede, gamle 20 protokolprøver ikke gentaget. Native mål har 35 additive linjer og lokal syntaks-PASS, ikke Linux-bevis. Ny præcis Linux-kildekontrol/alle seks native/fuld kildegate afventes.
- Nyere faktisk kildekontrol 38100716639/1 på præcis 44f54b11fa23533b6b210815202110b65ea549eb fejlede kl. 03.07.37 dansk tid den 11. oktober. Alle 18 JavaScript- og 19 Python-prøver bestod faktisk på Linux; de seks native prøver gav fem beståede og én observer-fejl. Den kolde offline-prøve bestod med forventet ENOTCACHED og de to ejede konfigurationsfiler. Den varme klargøring nåede klar-kvitteringen, men testens læsning af /proc/2709/fd blev afvist med EACCES under Node-processens afslutning. Dette erstatter den tidligere afventende native-status ovenfor, men er ikke et samlet bestået forløb eller en produktionsvejrhentningsfejl.

- Den nye lokale rettelse ændrer kun native måltestens observatør. Ved ENOENT, ESRCH, EACCES eller EPERM under læsning af procesfilbeskrivelserne skal det allerede fastholdte pidfd for netop actionprocessen faktisk vise ophør inden for den oprindelige SIGALRM-resttid. Levende eller ukendt proces samt andre fejl afvises stadig; der gives ingen ny frist, skip eller produktændring. To additive, platformneutrale helperprøver består på 0,002 s. De seks gamle native forløb bevares, så normalmålet nu har otte prøver; faktisk Linux-kørsel af alle otte og ny præcis fuld kildekontrol mangler. npm-produktet og den tidligere workflow-måltest er uændrede.

- Allerede gemt observation omkring kl. 02.53: naturlig 38098034982/main 63751c6 aktiv i DMI-trin 79 uden fejlet trin. Ingen ny polling eller produktionshandling her.
- 570 exact 28ef1d37f bestod kildekontrol 38096235154/1 kl. 01.57.18 dansk tid og er merget som main 63751c6. Kode-only 38096843930/1 på main 63751c6 afsluttede faktisk Edge kl. 02.06.43, Pages kl. 02.08.10, offentlig 210/673-kontrol kl. 02.08.54 og terminal succes kl. 02.09.02 dansk tid. Gemte runtime-, checkpoint- og private publiceringstrin bestod; ingen ny SQL-installation udledes. 567–569 er merget; naturlig 38083296276 afsluttede offentlig 210/673-levering kl. 01.23.32.
- 571 er ikke merget, aktiveret eller produktionsverificeret. Alle fem mål, samlet writer, CP-cohort, SAVE/RESTORE, capture, runner-tab, fjernholdbarhed og heljobsbudget er åbne. Fælles decoder, numerisk 190000-SQL og krypteret RESTORE afventer; ingen nye tilladelser.
- I68/C66/continuation/ABI, canonical569, profile570, originaler, scoreformel og geometri bevares. Kun mekaniske releasefelter og geodataenes topversion ændres. Ingen source33-genforsøg eller SQL-installation.

# Historik: lokal 4.0.570 – 2026-10-11

- Profilens ejer kontrolleres i det faktisk modtagne svar, før getCurrentRole bruger rollen. Et korrekt forespørgselsfilter eller HTTP 200 er ikke alene ejerbevis.
- Tom profilliste er fortsat gyldig. Én række skal være et ikke-null objekt, ikke et array, med præcis forventet bruger-id. Forkert ejer, manglende id, ugyldig form og flere rækker afvises; normale ejer-/loginforløbskontroller, samme-login-fornyelse og gemte data bevares.
- Den eksisterende normale profil-/ejerprøve består 50/50: 41 hidtidige og ni additive kontroller uden rigtigt netværk. Den lokale regression er ikke bevis for en hostet RLS-læk eller offentlig 570-effekt.
- 569 exact 388f6f118909a1a891b654a37654572bc6ae84ac har bestået kildekontrol 38094833674/1. Den tidligere ventestatus nedenfor er historik; kildekontrol er ikke offentlig levering. 570 kræver egen præcis kildekontrol og sikker levering.
- I68/C66, continuation, lager-ABI, assistentfakta, scoreformel, admin/geometri og historiske originaler er uændrede. Geodata følger kun releaseversionen i topfeltet; øvrig versionsmekanik ændrer alene releasefelter/cache-suffikser.
- Alle fem mål og de særskilte decoder-/190000-SQL-/RESTORE-afklaringer er fortsat åbne. Revision/global writer/CP-cohort/SAVE/runner-tab/heljobsbudget er ikke afsluttet. Ingen nye tilladelser, SQL-installation, ekstra vejrhentning eller produktionsændring følger.

# Historik: lokal 4.0.569 – 2026-10-11

- Faktabaserede assistentsvar gengives som hele, gennemgåede DA/DE/EN-tekstenheder for de 38 eksisterende fakta. Fri providertekst bliver ikke fagligt dokumenteret alene ved at medtage et kendt id; den konkrete lokale modsætningsprøve består nu.
- Valgt zone gengives kun fra faktisk modtagne, validerede værdier med konservativ historikgrænse/interval, dansk tid og tydelig ukendt-ikke-nul-kvalifikation. Ingen aktualitet, proveniens eller landretning opfindes.
- Sammensatte svar bevarer alle enheder og forbehold; over 900 tegn gives en afklarende fokusforespørgsel. Usikkerhed, privatliv, sikkerhed, præcis vægtkombination, kvote og seks bindingsheaders bevares.
- Begge normale måltests består: 114 kanoniske enheder + 15 sammensætningskontroller og 12 kontekstrundture med nul rigtigt netværk. De hidtidige parser-, sprog-, privatlivs-, sikkerheds-, kvote- og bindingskontroller bevares; parserens svarforventning følger den kanoniske tekst. Ikke en offentlig AI-/569-leveringskvittering.
- I68/C66/continuation, knowledge992 og den normaliserede klient er uændrede. Den særskilte 95-fakta/456-emners kandidat, ID-relevans, fuld compound-/opfølgningsdækning og alle fem hovedmål er åbne. Ingen source33-genforsøg eller nye tilladelser.
- 568 exact 0d634c5a4a673ab466bcd7f5f22b88896d8233cd bestod 38091525175/1 kl. 00.34.19 dansk tid; den tidligere statiske testfejl er historik. 567/568 er stadig ikke merget eller offentligt leveret. Seneste aflæsning kl. 01.03.55 viste naturlig 38083296276/main 008 aktiv i trin 104; ingen vejrfejl antages.
- Decoder-, numerisk 190000-SQL- og RESTORE-afklaringer afventer. Revision/global writer/CP-cohort/SAVE/runner-tab/heljobsbudget er ikke aktiveret eller lukket. Geodata ændres kun i topversionsfeltet.

# Historik: lokal 4.0.568 – 2026-10-10

- Afventer den faktisk startede transport, svarkrop og annullering før retry/fallback. Afvist eller ukendt oprydning fastholder den faktiske ressource og stopper det berørte forløb før næste skrivning; afbrydelsesanmodning er ikke en afslutningskvittering.
- Samme samtidige observationsopslag afventes også efter første fejl. Første fejl bevares, og senere stopusikkerhed må ikke blive almindelig manglende observation. Normal fallback efter kendt afslutning, budgetter og providerprioritet bevares.
- Berørte normale syntetiske måltests består lokalt. Ingen samlet writer-, CP-cohort-, SAVE-, RESTORE-, capture- eller runner-tab-frikendelse. Fremtidige claim/raw-save/source-CI- og særskilte numeriske kandidater holdes ude.
- 568 er sendt som PR #558. Kildekontrol 38090257227/1 på exact 936821954340e96e501eb36d647347314911f36b fejlede 11. oktober kl. 00.15.26 dansk tid i trin 9 på én forældet statisk fetch-assertion; cache-only-kontrollen før netværk er bevaret. Ingen ny grøn kontrol, merge eller offentlig 568-levering påstås. Det er ikke en vejrhentningsfejl.
- Den statiske kontrol er lokalt rettet til den faktiske fetchJson; fire negative kontroller og én normal cache-only-prøve består uden netværkskald. Den rettede head afventer ny præcis GitHub-kontrol.
- 567 exact ed80f381 bestod native Linux- og kildekontrol kl. 22.41 og er klar, men fortsat ikke merget. Ved seneste aflæsning kl. 00.14.07 var naturlig vejrhentning 38083296276 på main 008 aktiv i trin 104 siden kl. 00.06.40. Faktisk offentlig 565/566-evidens genbruges uden nye kald. Særskilt RESTORE-tilladelse er ubesvaret; afviste produktændringer er ikke genforsøgt.
- I68/C66/continuation, historiske originaler, scoreformel, admin og geometri bevares. Geodata ændres kun i topversionsfeltet. Decoder-/190000-SQL-afklaringer og alle fem hovedmål er stadig åbne; ingen nye tilladelser eller installationer følger.

# Historik: lokal 4.0.567 – 2026-10-10

- Normal Linux-vejrhentning og strømsupplement afslutter nu den verificeret ejede procesgruppe, ikke kun den direkte underproces. Sidste gruppesignal sendes før hovedprocessen afventes; derefter kræves gruppefravær uden nye signaler. Windows-adfærd og eksisterende budgetter, signaler og første fejl bevares.
- Tretten berørte Windows-DMI-prøver og den gamle Copernicus-prøve består. Seks nye normale Linux-forløb med fortsat skrivende underproces afventer faktisk kildekontrol. Ingen generel runner-tab-, SAVE- eller fireminuttersfrikendelse.
- 566 er præcist kildeverificeret kl. 22.13 og faktisk leveret med offentlig 210/673-kontrol og terminal afslutning kl. 22.24 dansk tid. Browseren viser versionen og HTTP 200 med ærlig usikkerhed uden udokumenteret forklaring. Privat restore/lokal gemning er faktisk; private publiceringer var ikke nye uploads, SQL allerede ajour. Varm syvzone-SOURCE/T+3 består isoleret, ikke som ny produktionsgeneration.
- Ingen nye kilder, numeriske data, modelbindinger, SQL, scoreformel, adminpunkter eller geometri. Geodata ændres kun i topversionsfeltet. Alle fem hovedmål er åbne; særskilte numeriske ændringer er ikke med.

# Historik: lokal 4.0.566 – 2026-10-10

- Stopper udokumenterede forklaringer i usikre assistentsvar uden fakta-id'er. Den generelle instruktion kræver fagligt belæg; validatoren giver en lokaliseret afklaring efter eksisterende schema-, sprog-, privatlivs- og sikkerhedskontroller. Tre normale klient-/Edge-forløb på dansk, tysk og engelsk består med kontrolleret provider; dokumenterede svar og vidensbindinger er uændrede.
- Genlæsning af privat gemt produktion må ikke oprette et manglende Supabase-lager. Normal måltest består, og almindelig publicerings oprettelses-/retryadfærd bevares. Ingen nye nøgler, lagerkald, migrationer eller originalændringer.
- 565 er faktisk leveret og offentligt kontrolleret kl. 21.46 dansk tid. Browseren viste både fjernet relevansafvisning og en konkret udokumenteret magnetisk forklaring, som 566 retter. SQL var allerede ajour; rettelsesdeployets private publiceringer var ikke nye uploads. Den naturlige vejrhentning leverede faktisk kl. 21.25 med ny privat gemning/upload.
- 566 afventer præcis GitHub-kildekontrol, sikker levering og offentlig effekt. De isolerede numeriske strøm-/cache-/rollbackændringer er ikke med. Alle fem hovedmål er fortsat åbne; nye præcise decoder-/SQL-tilladelser afventer, og samlet descendant-/runner-tab-/SAVE-afslutning er ikke bevist.

# Historik: lokal 4.0.565 – 2026-10-10

- Retter den generelle assistentinstruktion efter en faktisk offentlig afvisning af et relevant ravspørgsmål: manglende faktastøtte skal give usikkerhed eller afklaring. Ingen nye fakta, spørgsmålsspecifik validator, vidensbinding eller sikkerhedsundtagelse. Normal klient-/servertest består med kontrolleret provider; offentlig effekt mangler.
- Den tidligere eksakte 565-kilde bestod GitHub-kontrollen kl. 19.42 dansk tid. Assistenttilføjelsen kræver ny præcis kildekontrol; gamle ventestatusser nedenfor er historiske.
- Dokumenterer ejerens afgrænsede decoder-overgang for nye strømdata og ny strømhukommelse. Gamle originaler og offentliggjort scorehistorik bevares. Databevarelse, gyldig historik, korrekte bindinger og afsluttet writer kræves før aktivering. Ingen nye DMI-downloads, SQL-installation eller ændring af kildeprioritet, formel, adminpunkter eller geometri.

- Lukker tre faktisk reproducerede afbrydelseshuller i normale DMI-finalizer-/Copernicus-provider-/recovery-kaldere. Første SIGTERM/SIGINT fastholdes før Popen; egen direkte proces afsluttes og afventes før fejlbehandling eller genbrug. Gamle kill/reap-grænser, fuld recovery-tid, første fejl og tidligere signalhåndteringer bevares.
- Fire DMI-målprøver og to Copernicus-prøver plus hele den gamle retry-test består lokalt. Den eksisterende Copernicus-måltest køres også gennem den normale kildebro; alle andre børn og budgetter bevares. Ny præcis kildekontrol, merge og offentlig effekt mangler.
- Et forslag med ny endelig oprydningsfrist er forkastet, fordi normal cachegemning efter en procesfejl ikke beviser fysisk writerophør. Ingen samlet SAVE-/descendant-/runner-tab-frikendelse eller hård totalfrist følger af rettelsen. Original-B/S-før-T, fireminuttersgrænsen og national heljobskapacitet er fortsat åbne.
- 564 bestod faktisk præcis GitHub-kildekontrol og den afgrænsede native Linux-prøve kl. 18.40 dansk tid, men er ikke offentligt leveret. 563 er faktisk offentligt leveret. Browserkontrol virker igen; strøm-/scoregrundlag og ekstern AI er ikke frikendt. Alle fem opgaver er fortsat åbne.
- Ingen nye kilder, numeriske data, scoreformel, geometri, adminpunkter, modelbindinger eller tjenester. Geodata ændres kun i topversionsfeltet. Ingen produktionsændring under aktiv writer og ingen ny manuel vejrhentning følger.

# Historik: lokal 4.0.564 – 2026-10-10

- Retter DMI-supervisorens egen SIGTERM/SIGINT-grænse: første signal fastholdes før Popen, den faktiske underproces forsøges stoppet ved afbrydelse, og ukendt ophør eller en åben outputlæser må ikke give normal succes. Eksisterende stopgrænser, kaldere og første fejl bevares.
- Fire eksisterende lokale EOF-/afbrydelses-/reader-/logmål består; alle assertions bevares. Normal Linux-routing har tre afgrænsede direkte producer-/reader-/pipe-kontroller, som endnu ikke er udført her. Præcis ny kildekontrol og offentlig effekt mangler.
- Ingen samlet writer-/SAVE-/runner-tab-frikendelse, særskilt finalizerrettelse, reserveudvidelse, original-, model-, score-, kilde- eller geometriændring. Geodata ændres kun i topversionsfeltet.
- 563 er kildeverificeret og merget. Det ene nye rettelsesdeploy leverede faktisk Pages og bestod offentlig 210/673-kontrol samt reseal/terminal kl. 18.20 dansk tid uden nye vejrkald eller ændrede værdier. Private publiceringer var allerede aktuelle og SQL allerede ajour; det er ikke nye uploads eller migrationer. Ingen ny vejrhentning eller automatisk genforsøg følger. De fem samlede opgaver er fortsat åbne.

# Historik: lokal 4.0.563 – 2026-10-10

- Retter den konkrete tokenformat-afvisning i rettelsesdeployet. Tokenet var faktisk til stede; normal vejrhentning havde gennemført hele leveringen. Det fejlede forløb var kun et rettelsesdeploy før produktionsskrivning.
- Den faktisk brugte headerbygger accepterer HTTP-bearer-grammatik uden fast GitHub-prefix eller længde. Linjeskift, kontroltegn, anførselstegn og backslash afvises; stdin-transport og neutral child-miljø bevares. Eksisterende normaltest består med syntetiske gamle og nye tokenformer.
- Ingen nye nøgler, tjenester, rettigheder, grænser, vejr-/score-/historikværdier eller modelbindinger. Geodata ændres kun i topversionsfeltet. Ny præcis kildekontrol, sikker levering og offentlig effekt mangler; alle fem hovedmål er fortsat åbne.

# Historik: lokal 4.0.562 – 2026-10-10

- Afgrænser normal kode-only-transport til det allerede forseglede Pages-artifact ved præcis central/offentlig identitet. De seks filer og deres grænser samt alle efterfølgende genbrugs-/original-/modelkontroller bevares; ingen automatisk nyere kilde, alternativ destination eller providerhentning.
- Ny samlet 360-sekundersfrist og ny streaminggrænse under 10 milliarder dekodede bytes. Den gamle 60-sekundersgrænse var pr. curl-forsøg, ikke samlet. Pages garanterer ikke deployment over 1 GB; en læsergrænse er ikke kapacitetsbevis.
- Supplerer normal fil-/HTTP-/størrelseslogning med faktiske udtrukne størrelser og sikre fejlgrunde; bevarer fuld EOF/CRC, præcis rå manifestkontrol og private arbejdsrester ved usikker afslutning. Ingen tar-fil eller komplet website udtrækkes til disk.
- Node-måltesten og 13 faktiske Linux-forløb består i GitHub. Første kildekontrol fandt en statisk kontrol af det gamle workflowkald; den følger nu den normale læser og kræver fortsat manifestbundet detailstørrelse. Måltesten består lokalt; ny præcis kildekontrol og faktisk levering afventer. Historisk curl63-årsag er ikke bevist, og alle fem samlede mål er fortsat åbne.

# Lokal 4.0.561 – 2026-10-10

- Supplerende workflowrettelse: det eksisterende kode-only-kald logger fil, uændret størrelsesgrænse, HTTP-status, erklæret Content-Length, modtagne bytes og faktisk curl-version. Den eksisterende måltest består; ingen ekstra læsning eller genkørsel følger. PR #551 er flettet ind efter præcis kildekontrol. Det efterfølgende deploy stoppede før produktionsskrivning, og den historiske transportårsag er fortsat åben. Dette er ikke offentlig levering af 561 eller afslutning af de fem samlede opgaver.
- Normal privat cache kontrollerer fysisk lukning, egen arbejdsfil og de faktisk skrevne bytes før publicering. Forkert indhold med uændret længde eller usikker lukning må ikke erstatte en gyldig pakke; usikre arbejdsrester bevares.
- Normale admin-, håndbogs- og besøgsopslag holder den eksisterende svarfrist gennem JSON og fejltekst. Frisk genlæsning før fjernelse af en kvitteret kladde bevarer samtidige tilføjelser og sletninger.
- 40 cachemål, 56 admin-/kladde-/svartidsmål og otte tidligere authmål består lokalt. Eksisterende modelbindinger, format, rettigheder og tidsbudget bevares.
- Første præcise kildekontrol fandt en forældet fejlindsprøjtning i den eksisterende CP-måltest. Den følger nu den faktiske ejede læsehåndtering; oprindelige fejl- og bevarelsesassertions og alle produktkontroller bevares. Kildekontrol på e777b06 bestod.
- Underprocessen bevarer nu GitHub-runnerens eksisterende procesmærke uden at sende credentials videre eller opfinde et mærke. Tre nye testnoder gennem normal SAVE består med originalerne bevaret. Dette er ikke samlet processtop eller bevis ved tab af runner; den ændrede head kræver ny præcis kildekontrol.
- 4.0.560 er faktisk offentligt leveret og verificeret for 210 zoner/673 dele. 561 afventer præcis kildekontrol, sikker levering og faktisk effekt. Alle fem samlede målområder er fortsat åbne.
- Samler kendte fejl i konkrete leverancer og genbruger relevant evidens. Ingen ny vejrhentning, ændret cron, isoleret revisionsaktivering eller ny installationstilladelse.

# Lokal 4.0.560 – 2026-10-10

- Bevarer den eksisterende 12-sekundersfrist gennem JSON-læsning i normale auth-kald, profil-/rettighedslæsninger og tilvalgte egne tur-/indsendelseskald. Ukendt profilformat bliver ikke vellykket adgang. Standardens Response-retur, ejergrænser, tokenfornyelse og hidtidige tidsbudgetter består.
- Ukendt udfald efter POST bevarer den uændrede originale tur og kø; sent svar er ikke afleveringskvittering eller bevis for serverstop. 66 tur-/authmål og 41 profil-/rettighedsmål består; alle tidligere assertions og begge vejrbundles er bevaret.
- Den præcist godkendte eksisterende-Worker-operation er faktisk gennemført og normal D1-drift kontrolleret. Ingen SQL/Edge-installation eller ekstra recovery; engangstilladelsen er forbrugt.
- PR #549's præcise kildekontrol, merge, genbrug af gemt vejr, faktisk Edge-/Pages-deploy og offentlig 210/673-kontrol er gennemført. Browseren viser 4.0.559. Ny 4.0.560-kildekontrol og offentlig effekt afventer. Cache-/numerikpakkerne er ikke del af denne release; alle fem målområder består.

# Historik: 4.0.559 – 2026-10-10

- Normal profiloversigt bindes til oprindeligt login/ejer; forsinkede svar efter logout eller kontoskift afvises uden at blokere normal fornyelse.
- Ulæselig lokal turbank/kø må ikke autorisere tom overskrivning. Den enkelte manuelle turs kvittering adskilles fra andre ventende ture; eksisterende payload, kø og brugerfunktioner består.
- Eksisterende Edge-svarudtræk accepterer ikke udtrykkelige reasoning-, user- eller ikke-final-kanaler som slutsvar. Normale svarformer, privat afvisning og alle seks bindingsheaders bevares.
- Syv faktisk integrerede filer med helfilkontrol og normale måltests. Begge vejrbundles uændret; præcis ny source-CI og faktisk offentlig effekt afventer. Den åbne cachelæsepakke er udtrykkeligt ikke del af releasen.
- Procesrettelsen på PR #548 har bestået præcis GitHub-kontrol inklusive rigtig Linux-underprocesprøve. Den betinget godkendte eksisterende-Worker-operation er ikke udført og må ikke køres under aktiv vejrhentning.
- Alle fem målområder, bred viden/AI, strøm-/scoreovergang, hele revisionen, brugerrettigheder og selvstændig drift forbliver åbne; dagens frist ændrer ingen sikkerheds- eller tilladelsesgrænser.

# Historik: 4.0.558 – 2026-10-10

- Afgrænset deploy-processtop: timeout må ikke tillade recovery, før den egne normale npm/Wrangler-procesgruppe faktisk er væk og direkte child-close er observeret. Fast kommando, 180 sekunders udførelse, højst fem sekunders afslutning og eksisterende one-primary/one-recovery-grænse bevares. Rigtig Linux-prøve og ny præcis source-CI kræves før operationen.
- Rettet den normale installationskontrol til dens entydige job, uden at ændre de tidligere tre main-kontroller eller øvrige assertions. Første #548-CI blev afvist; ændret head skal gennem ny fuld kontrol. Ejerens præcise, betingede reparationsautoritet er registreret, ikke udført.
- Tilføjet et udtrykkeligt valgt, eksklusivt forløb til afgrænset reparation af den eksisterende turlager-Worker. Normal fuld installation bevares; ukendte valg afvises.
- Reparationen læser og kontrollerer eksisterende SQL, aktivering, ti EU-shards, skema og private grænser; ingen databaseoprettelse, SQL-installation, turmigration, Edge-deploy eller secret-skrivning.
- Eksakt main, afgrænset maintenance/drain/lease, én syvminutters Worker-erstatning og højst ét eget D1-fremadgående recoveryforløb. Faktisk trafikførende versionskvittering skal passe før normal afslutning; oprydning må ikke skjule den oprindelige fejl.
- PR #547's præcise 4.0.557-kildekontrol er bestået. Den nye leveringsvej er ikke installeret; egen CI, sikker merge, konkret driftstilladelse og hosted brugerforløb mangler.
- Alle fem målområder forbliver åbne med ejerens frist 10. oktober. Ingen ny autoritet til afviste overgange, revision eller manuelle vejrhentninger.

# Historik: Lokal 4.0.557 – 2026-10-10

- Hærdet normale D1-kvitteringer i eksisterende count/store/list/delete: ugyldige resultater må ikke blive nul, tom historik eller falsk skrive-/slettekvittering. Sletning kræver en kvitteret barriere og sikre del- og totalantal, før næste trin.
- Bevaret SQL, lagerskema, ejerskab, idempotens og begge vejrbundles. Det eksisterende regressionsmål nås én gang gennem privacygruppen; 47 topkommandoer bevares.
- Faktisk lokalt integreret og måltestet: 102/102 samt alle 13 normale privacy-childforløb. Præcis ny source-CI, merge og særskilt Worker-installation afventer. Ingen eksportaktivering eller ny beslutning om opbevaring og viderebrug.
- 4.0.556 er siden faktisk leveret via PR #546 og kode-only `38020500484` med samme vejrpakke og offentlig 210/673-kontrol. Hele revisionen, strøm-/scoreovergangen, brugerdata, bred assistentviden og Codex-uafhængig drift er ikke færdige.

# Historik: 4.0.556 – kildeforgænger før verificeret offentlig levering

Denne særskilte kandidat er udtaget fra den aktuelle main-kode. Den forbedrer normale brugerforløb uden at overføre hele brugerdata-, assistent- eller vejrhentningsrevisionen. De eksisterende 68- og 66-fils vejrbundles er uændrede; versioneringen må kun ændre geodataenes topversionsfelt og de eksisterende release-/cachefelter.

Profil- og rettighedssvar bindes nu til det loginforløb og den ejer, der startede opslaget. Logout, nyt login til samme ejer eller kontoskift under et forsinket svar må ikke give gamle profil- eller administratorrettigheder tilbage. Normal tokenfornyelse og første brugerhydrering bevares. En åben turformular må heller ikke afslutte eller kassere en ny eller ændret aktiv tur. Den aktuelle lokale tur og kø bevares ved afvisning; dette er ikke en atomisk lås mellem faner eller server-RLS-bevis.

Den eksisterende ejersletningskommando må kun melde verificeret tom Supabase-turlagring efter et faktisk tomt array. Fejlobjekter, manglende/ugyldig JSON og HTTP-fejl må ikke give falsk slettekvittering. Der er ikke udført sletning eller kontoskabning. Spørg RavRadars yderste UI-fejlgrænse bruger en eksisterende oversat, neutral fejlmeddelelse i stedet for interne exceptiontekster; normale svar, genforsøg og indlæsningsstatus bevares.

En tur, som kun er gemt lokalt eller afventer serveren, må ikke få en falsk afleveringskvittering eller fjernes fra den lokale v2-kø. Genforsøg bruger den oprindelige ejer, tur-id, indhold og indsendelsestid; kontoskift eller ændret indhold afvises før ny skrivning. Kvitteringen kontrolleres for den konkrete tur, ikke blot det samlede køantal. En frisk kvittering fra normal baggrundssynkronisering kan kun afslutte den præcist matchende, uændrede v2-tur under samme ejer og loginforløb; en gammel synkroniseringsmarkør er ikke bevis. Ingen automatisk overdragelse af anonyme ture til en ny konto indføres.

En afbrydelse efter gemning af den komplette tur, men før den aktive tur fjernes, må ikke lade en ny besvarelse overskrive den første gemte rapport. Identisk genbesvarelse bevarer køens oprindelige bytes og genforsøger kun oprydningen; ændret indhold afvises med begge originaler bevaret. Lagerfejl bevarer den første fejl. Det er en normal lokal lagringskontrol, ikke bevis for fysisk browserholdbarhed eller atomisk samordning mellem faner.

Den normale lokale backup må ikke gemme eller gendanne loginoplysninger. En gammel sikkerhedskopi kunne tidligere genoprette et lokalt login efter faktisk logout; det er nu afvist både ved ny backup og ved genlæsning af eksisterende snapshots. Aktive login og de oprindelige tur-/kødata bevares. Tre nye prøver gennem den eksisterende normale opstartstest kontrollerer faktisk logout, frisk loginmodulindlæsning, backup uden credentials og tabsfri genlæsning. Dette er ikke bevis for serverens token-tilbagekaldelse eller fysisk sletning af gamle backupbytes ved en mislykket ny gemning.

HTTP-success alene er ikke en gemmekvittering. Den normale indsendelse kræver et faktisk JSON-objekt med stored: true og samme oprindelige loginforløb efter hele svaret. Ugyldige svar, logout og nyt login til samme eller en anden konto bevarer indsendelsen; legitim tokenfornyelse består. Fjorten nye prøver gennem den faktiske controller, uploader og indsendelsesfunktion kontrollerer dette med egne kunstige input. Automatisk v2-oprydning er fortsat en særskilt kontrol, ikke en følge af HTTP-status.

Spørg RavRadars eksisterende kontrollerede svar om lav score udvides med otte præcise hele spørgsmålsformer på dansk, tysk og engelsk, herunder to offentligt observerede danske fejlforløb. Svaret fastslår, at lav score ikke udelukker ravfund, men heller ikke er en målt fundchance. Sammensatte, private eller sted-/tidsafhængige spørgsmål må ikke matches som et fragment. Normale client/Edge-prøver giver 15 kontrollerede svar, 48 bindingsafvisninger, fem private afvisninger og 12 normale fail-closed-forløb; den eksisterende tyske trotzdem-misrouting er fortsat åben. Dette er ikke den brede vidensudvidelse eller bevis for fungerende ekstern AI.

Oprydning efter turens kvittering er bundet til den faktisk sendte lokale rapport. Ændret indhold eller en modstridende dublet med samme tur-id bevares; harmløs nøgleorden og identiske dubletter accepteres uden tab af andre ture. To samtidige normale kald kan dele den samme friske serverkvittering uden en falsk fejl, men en allerede fjernet køpost accepteres kun gennem den faktiske indsendelsesfunktion med præcis tur, ejer og uændret loginforløb. En løs eller indpakket callbackkvittering giver ikke denne undtagelse. Femten nye målprøver består gennem samme normale controller, uploader og loginfunktioner. Denne kontrol giver ikke kontoovertagelse eller atomisk skrivning mellem faner; den særskilte normale baggrundsoprydning kræver den samme uændrede rapport og en frisk kvittering.

Kontoens manuelle tur- og fundformular fastholder den ejer og det loginforløb, som åbnede formularen. Nyt login eller kontoskift under formularen må ikke sende den gamle besvarelse som den nye konto; et forsinket svar må heller ikke vise den gamle afleveringskvittering under et nyt login. Normal tokenfornyelse, annullering og gemning med efterfølgende visning i egen turlog bevares. Ti nye prøver bruger de faktiske login-, indsendelses- og kontofunktioner; syntetiske formularer og HTTP-svar er ikke installeret brugerdata- eller adgangskontrolbevis.

Et uafsluttet login-, signup-, callback- eller logoutvalg må ikke lade nye profilopslag eller turindsendelser låne det tidligere login. En synkron kontrol af det igangværende kontovalg beskytter alle tre normale indsendelsesfunktioner, før de gemmer lokale rækker eller køposter. Manuel efterregistrering fastholder også det oprindelige login gennem første brugerhydrering. Udløbet, allerede kendt login bevarer den normale offline-gemning; samme-logins fornyelse er ikke et kontoskift. Et færdigt login er afklaret før dets normale notifikationer, mens gamle callbacks, fornyelser og oprydning ikke må frigive et nyere kontovalg. Lager- og notifikationsfejl bevarer den første fejl og eksisterende sessionsadfærd. Der indføres ikke nye konti, endpoints, lagerformater eller atomisk beskyttelse mellem faner.

Normal opstart og online-genforsøg kan nu afslutte den uændrede bevarede v2-tur efter en direkte, frisk JSON-kvittering med stored: true. Den oprindelige ejer, loginforløb, tur-id, indhold og indsendelsestid skal stadig passe, og den samme lokale observation og outboxpost skal faktisk være afklaret. Den normale uploader reserverer hele sit eksisterende køudsnit før første ventepunkt, så også indpakkede callbacks og flere ventende ture bevarer deres legitime afslutningsforløb. Reservationerne er bundet til hver konkret rapport og frigives i egen finally; andre baggrundsture kan fortsat afsluttes. Ukendte eller modstridende kødata, kontoskift, manglende kvittering og ændret indhold bevares. En lokal oprydningsfejl ændrer ikke en faktisk gemt observation til uploadfejl. Fyrre nye målprøver og 22 relevante tidligere kontroller består lokalt gennem de faktiske normale kaldere. Dette er ikke atomisk samordning mellem faner eller installeret serverbevis.

198 brugerdata-målprøver og 12 UI-målprøver består lokalt med faktiske normale funktioner og egne kunstige input. To samtidige indsendelser under den første brugerhydrering genlæser den oprindelige tur efter hydreringen og bevarer dens første indsendelsestid; en ny lokal række må ikke overskrive den faktisk kvitterede original. Den normale privacy-sourcegruppe kører alle seks nye mål præcis én gang sammen med sine seks tidligere mål; der er stadig 47 sourcekommandoer. Den tidligere kandidats præcise GitHub-kontrol er afsluttet, men den nye funktionelle head skal kontrolleres særskilt. Lokal evidens er ikke installation, ekstern AI eller offentlig effekt. Versions-, dokumentations-, integrations- og produktionskontroller skal gennemføres før levering.

Ejeren kræver udtrykkeligt delegation på alle fem arbejdsområder. Afgrænsede spor arbejder parallelt i eksisterende isolerede checkouts, mens hovedagenten koordinerer integration og produktionsskrivning. Målet om selvstændig drift uden Codex omkring 21. oktober 2026 består. Dette giver ikke nye diagnose-, installations-, destinations-, manuel-vejrhentnings-, cron- eller revisionsaktiveringstilladelser, og ingen produktionsændring må ske under aktiv writer.

Strøm-/scoreovergangen, hele vejrhentningsrevisionen, varig brugerdata med ejerrettigheder og anonym samlet viderebrug, bred assistentviden samt selvstændig drift er stadig åbne. De numeriske strømrettelser ligger særskilt på HOLD: faktisk historisk anvendelse og SOURCE/T+3 kontrolleres lokalt, men kompakt legacy-strømhukommelse og tidligere regionale referencer har konkrete uafsluttede anvendelseshuller. Bevar gyldige originaler, central routing og hård no-loss; ingen sletning, nulstilling, falske nye beviser, blanketlandmaske, renormalisering, kilde-, admin-/geometri- eller scoreformelændring følger af klientkandidaten. Interne fejlundersøgelser er ikke offentlig assistentviden. De tidligere konkrete afvisninger består.

# Historik: Lokal 4.0.554 – bevist afslutning og publicering af DMI-checkpoint

Den næste afgrænsede kandidat tager den normale checkpointrettelse til faktisk main-kode. Den kopierer ikke hele den isolerede revision eller aktiverer den. 4.0.553's særskilte tur-, login-, backup- og Edge-rettelser er videreført som kildeforgænger, ikke erklæret offentligt leveret. Den præcise nye GitHub-kontrol, sikker integration og faktisk produktionseffekt mangler.

Et normal-kald kunne tidligere acceptere en tilsyneladende filflytning uden bevis for målfilen eller fjerne en midlertidig fil, selv om dens filhåndtag ikke var bevist lukket. Den normale atomiske DMI-gemmer kontrollerer nu sine fulde serialiserede bytes med afgrænset hashscan, den oprindelige parserpolitik på samme sporede læsehåndtag, faktisk afslutning af egne håndtag, fil-/mappeidentitet, flytning og fravær af den midlertidige fil. Første fejl bevares. Usikker afslutning eller publicering bevarer arbejdet og stopper den normale DMI-kø før senere skrivning; en fejltekst alene kan ikke give adgang til genstart. En faktisk lukket, selvstændigt kontrolleret sikker fejl tillader fortsat legitimt senere genbrug. En sen flyttefejl må ikke rulle en allerede gyldig målfil tilbage.

Reelt falsk success ved et tredje parserhåndtag blev reproduceret og rettet: writerens hashscan og strukturkontrol bruger nu ét eget læsehåndtag før flytning. Parserpolitik, offentlige læsesignaturer, serializer, record-writer og updaterens øvrige kode er bevaret med mekanisk invers refaktor- og bytekontrol mod faktisk main. Nye mål er nåbare én gang gennem den eksisterende sourcegruppe; der er stadig 47 kommandoer og ingen ekstra produktionsworkflowblade. Den relevante ottefils sourcegruppe bestod før sidste caller-regression lokalt med 185 beståede testnoder og én eksisterende, frivillig kapacitetsprøve sprunget over; den brede gruppe er ikke gentaget for status. Den endelige lille DMI-gruppe består med 51 beståede og samme kapacitetsskip. Dette er ikke bestået national kapacitetsprøve eller præcis ny GitHub-kontrol.

Den faktiske normale checkpoint-Promise-kæde bevarer sin første afvisning: et andet kald i samme updater starter ikke en ny writer, selv efter en sikkert lukket fejl. Genbrug er bevist for writerfunktionen og en frisk faktisk udtrukket caller-kæde, ikke automatisk recovery eller nulstilling af den gamle kæde. Tre nye måltestnoder kontrollerer sikkert lukket fejl, samme første fejl, privat usikkerhed og afvisning af falske fejlkloner. En usikker writer fastholder egne filhåndtag og midlertidig fil og afviser også en frisk caller uden ny filåbning. Det ekstra afgrænsede fuldfilscans nationale tids-/kapacitetsomkostning er endnu ikke bevist; tidsbudgetter ændres ikke.

Rettelsen ændrer ingen vejr-/historik-/strømhukommelsesværdi, scoreformel, routing, kildeprioritet, adminpunkt, geometri, datakontrakt, tidsbudget eller workflowaktivering. Begge vejrbundles skal være eksakt uændrede; geodata må kun ændre det stående godkendte topversionsfelt. Håndbogens statiske SQL-kopi er kun en lokal kildefil, aldrig en databaseinstallation.

Bevist afslutning i denne ene proces er ikke samlet eksklusiv skrivning mellem processer, sikring mod tab af runner eller strøm, holdbar fjernupload eller original-B/S-før-T-bevis. Hele revisionens SOURCE-/historik-/timeout-/fireminutters-/210/673-/save-upload-kæde er fortsat åben. Normal produktion og kontrolleret effekt skal verificeres efter sikker levering; en lokal prøve eller grønt source-run er ikke færdiggørelse. Ingen manuel vejrhentning, annullering, replacement eller ændret cron følger af kandidaten.

Den fjerde specifikt godkendte originaldiagnose er nu gennemført uden produktionsskrivning. Alle 22 Limfjords- og 51 Nordsø/Østersø-vektorlag i de to aftalte prognosefiler blev kontrolleret med uændret decoder. Limfjordsfortolkningen afviger op til cirka 0,13 breddegrad fra gitterets endepunkter; den samme forskel findes ikke i den undersøgte Nordsø/Østersø-fil. Afprøvede kandidatindekser og værdier svarer til native decoderen, men det er ikke bevis for fysisk korrekt geografi. Ingen centrale adminmål, historik, strømhukommelse eller konkrete scorer er frikendt. Fundet forklarer ikke alene landpilene ved Øster Hurup. Tilladelsen er forbrugt; ingen femte gentagelse er tilladt. Den sikre numeriske rettelse og dens faktisk målte effekt er fortsat åbne, ligesom bred assistentviden, holdbar brugerdata og selvstændig drift uden Codex omkring 21. oktober. Bindingsadskillelsen er fortsat i bero og særskilte afvisninger består.

# Videreført kildeforgænger 4.0.553 – ventende brugerdata bevares; afgrænsede score-/fundsvar

Fire konkrete rettelser er ført til en separat kandidat på aktuel main: bevarelse af ventende ture, korrekt kvittering af lokal backup, sessionbundet loginfornyelse og afgrænsede score-/fundsvar. Den store isolerede revision og assistentens brede vidensudvidelse er ikke kopieret eller aktiveret. Kandidaten er lokalt kontrolleret, ikke offentligt leveret. Egen præcis GitHub-kontrol, sikker integration uden aktiv writer, normalt kontrolleret deploy og offentlig effekt mangler.

Normal loginfornyelse og brugeropslag er knyttet til deres oprindelige session. Gamle svar og deres oprydning må ikke genskabe logout, overskrive en nyere konto eller rydde dens fornyelse. Et eksplicit login-, signup-, callback- eller logoutvalg markeres før første afventede kald; et gammelt loginresultat må ikke tilsidesætte et senere valg. Et autoriseret kald låser den oprindelige loginidentitet før fornyelse og bevarer den gennem svar og den normale ene 401-genkørsel. Kontoskift, logout og nyt login til samme konto afviser det gamle kald; legitim fornyelse af samme login består. Turloggen kontrollerer ejeren igen efter hele det private JSON-svar. Et gammelt historiksvar må ikke tegne private ture under en anden konto eller overskrive en nyere kontovisning. Den reelle loginmodulimport består 27 ejer-/sessionforløb, 19 eksisterende formularforløb og fire cachekald; almindelig turlog består fem private bodyforløb og elleve dialog-/historikforløb uden netværk. Dette er målrettet beskyttelse af de normale kald, ikke garanti for alle brugerflader eller atomisk sikkerhed mellem faner. Faktisk fjernlagring og installeret kontodataeksport er stadig åbne; eksportens tilbageholdte expectedUserId-ændring er ikke kopieret.

Den eksisterende lokale backup kunne melde succes efter et enkelt databasekald, selv om hele gemningen bagefter blev afbrudt. Samme normale læse-/gemmehjælp venter nu på IndexedDB-transaktionens afslutning. En afbrudt læsning må ikke gendanne dens snapshot, og en afbrudt første eller senere gemning når den eksisterende fejlbehandling. Den reelle opstart er afprøvet med adskilt request-succes og transaktionskvittering samt bevaret bfcache-genoptagelse. Databasenavn, skema, nøgler, gendannelsespolitik og netværk er uændrede. Det er ikke bevis for fysisk diskholdbarhed, fjernlagring eller installeret brugerdataeksport.

Den normale observationskø kunne efter et afventet netværkskald erstatte hele køen fra et gammelt øjebliksbillede og dermed fjerne en nyere ventende tur. Samtidige kald deler nu ét sendeforløb; køen genlæses mellem indsendelser, og et svar må kun ændre eller fjerne den præcise oprindelige post. Senere indsat, ændret eller allerede kvitteret indhold bevares. Hver identitet forsøges højst én gang pr. forløb; fejl forbliver ventende til et senere legitimt genforsøg. Regressionsprøven går gennem almindelig indsendelse med et reelt afventet HTTP-kald, en nyere fejlet tur og efterfølgende genforsøg. Genlæsning er ikke en atomisk lås mellem browserprocesser eller bevis for varig fjernlagring. Den samlede brugerdata-/eksportleverance og faktisk installation er fortsat åbne.

Repræsentativ afprøvning i den offentlige browser har vist fjernsvar, som udleder reduceret fundchance af en lav score. En afgrænset Edge-resolver svarer nu på otte hele DA/DE/EN-spørgsmålsformer med allerede godkendt offentlig viden: lav score udelukker ikke fund, men er hverken målt fundchance eller en mængdeforudsigelse. Kun spørgsmål, der faktisk når Edge, er omfattet; kendte lokale fejlrutninger er ikke løst af dette. Sammensatte, sted-/tidskvalificerede og ukendte spørgsmål beholder den almindelige vej. Hele inputtet kontrolleres før et afkortet providerinput; eksplicitte forespørgsler efter andres private fund afvises. Origin, størrelse, sprog, model-/vidensbinding, kvote og eksisterende provider er bevaret. Der gives ingen adgang til intern fejlvurdering, private fakta eller diagnostik.

De eksisterende måltests og en ny normal klient-/Edge-kædeprøve er forbundet præcis én gang til den normale source-privacygruppe uden nye produktionsartifact-kontroller eller flere end de eksisterende 47 sourcekommandoer. Den reelle Edge-handler er afprøvet med 16 kontrollerede svar, 24 sammensatte/kvalificerede spørgsmål og ni private afvisninger. Den normale klient sender og accepterer syv DA/DE/EN-svar gennem samme handler og alle seks uændrede bindingsheaders. 36 manglende/forkerte headers giver ærlig fallback; tre private forespørgsler afvises, og ni sammensatte/kvalificerede/ukendte spørgsmål bevarer den almindelige kvotevej. CORS og kontekstminimering er kontrolleret uden netværk eller provider. Den præcise tyske BernsteinScore/trotzdem-form fejlrutes stadig lokalt til farveviden og tælles ikke som et korrekt svar. Det er ikke bevis for installeret Edge, fungerende ekstern AI eller offentlig levering.

Begge vejrbundles er fortsat eksakt uændrede. Ingen scoreformel, adminpunkt, geometri, kildeprioritet, vejr-/historik-/strømhukommelsesværdi, databasekontrakt eller modelovergang ændres. Geodata følger kun det stående godkendte topversionsfelt; en særskilt diff beviser dette. Den statiske håndbogsinstallationskopi synkroniseres og kontrolleres som en lokal kildefil, ikke som en databaseinstallation. Kun håndbogspayloaden må ændres; ingen SQL er udført. Produktion og bindings-/SQLinstallation afventer fortsat de relevante tilladelser og fravær af aktiv writer.

Originaldiagnosens særskilte fjerde tilladelse er stadig ubrugt. Den præcise nye native-/kildekontrol er grøn, men merge og engangsdiagnose afventer den faktiske vejrhentnings afslutning og frisk writerkontrol. De tre tidligere forsøg er forbrugt; intet femte forsøg er godkendt. Numerisk strømgeografi, strømhukommelse og scoregrundlag er stadig åbne. Den brede assistentleverance, revisionsrestplan, holdbar brugerdata og selvstændig drift uden Codex omkring 21. oktober er ikke færdigmeldt. Assistent-/vejrbindingsadskillelsen er i bero; øvrige konkrete afvisninger består.

# Fast rapportstørrelse for originaldiagnosen – 9. oktober 2026

Det tredje særskilt godkendte forsøg er gennemført efter bestået præcis kildekontrol, 20 native måltests og sikker integration. Begge faste originalfiler blev gennemgået, men diagnosens rapport overskred sin egen grænse på 64 KiB. Rapporten blev derfor ikke publiceret. Dette er en fejl i diagnoseværktøjets rapportering, ikke dokumentation for ugyldige DMI-data. Alle tre tidligere engangstilladelser er forbrugt; numerisk strømgeografi, strømhukommelse og score er fortsat uafklaret.

Den lokale rettelse opsummerer alle undersøgte strømfelter i to faste komponentoversigter pr. fil. Tællerne omfatter forekomster på tværs af felter og lag, ikke unikke geografiske punkter. Alle afvigelser og de største koordinatforskelle bevares, også i sidste felt. Parring kræver fortsat samme oprindelige gitter, lag og tid; gentagne eller uparrede lag skjules ikke. Hver felttid kontrolleres. Ingen felter springes over for at få rapporten til at passe. Originale værdier, decoder, filgrænser, 4096-feltsgrænse, 120/180-sekundersgrænser og 64-KiB-rapportgrænse er uændrede.

Nitten netfri lokale måltests består. En prøve med 4096 kunstige strømfelter i hver fil giver 3772 bytes rapport og bevarer fejl i sidste felt. Størst tilladte tællere, blandede gitre, tomme celler, ændret sidste felttid og ugyldige tællersammenhænge kontrolleres særskilt. GitHub skal desuden kontrollere to komplette kunstige GRIB-filer med 500 felter gennem den normale analyse, rapportkodning og forældrekontrol. Lokal kontrol er ikke native produktionsbevis eller en faktisk originalrapport.

Ejeren har givet én ny, afgrænset tilladelse til et fjerde skrivefrit forsøg på de samme to filer efter ny præcis GitHub-kontrol og afsluttet aktiv vejrhentning. Engangskontrollen kræver alle tre præcise fejlede forgængere og ét nyt første forsøg på verificeret main; femte forsøg, genkørsel og gamle bekræftelser afvises. Tilladelsen er endnu ikke brugt. Lokal rettelse, PR og kildekontrol kan forberedes under vejrhentningen, men merge og diagnose venter. Ingen annullering, ekstra vejrhentning, data-/score-/historikændring, bindingsændring eller deploy følger af dette arbejde.

# Historik: Diagnosens feltgrænse og tredje særskilte tilladelse – 9. oktober 2026

Det andet, særskilt godkendte originalforsøg er gennemført efter præcis grøn kildekontrol og sikker integration. Begge faste filer blev hentet og identitetskontrolleret. Analysen stoppede ved diagnosens egen grænse på 128 GRIB-felter i NSBS-filen; ingen færdig rapport blev produceret. Dette er en diagnosebegrænsning, ikke dokumentation for fejl i DMI-data. Det første forsøgs præcise fejlårsag kan stadig ikke fastslås. Begge engangstilladelser er forbrugt.

Den lokale rettelse tillader højst 4096 felter i både analysen og rapportkontrollen. De præcise filadresser, størrelser og headerhashes, den uændrede decoder, 120 sekunders analysegrænse, 180 sekunders procesgrænse og højst 64 KiB ufølsom rapport bevares. Hele filen skal være gennemgået; en delrapport må ikke kaldes fuld kontrol. Femten lokale måltests består, herunder strømfelter efter 300 andre felter og bevarede hårde grænser. En rigtig kunstig GRIB-fil med 302 felter skal også bestå i GitHub; lokal kontrol er ikke native eller offentlig leveringsdokumentation.

Ejeren har givet én ny, præcis tilladelse til et tredje skrivefrit forsøg på de samme to filer efter bestået GitHub-kontrol. Engangsreglen kræver begge præcise fejlede forgængere og ét nyt første forsøg på kontrolleret main. Fjerde forsøg, genkørsel, gammel bekræftelse eller ændret forgænger afvises. Ny præcis kildekontrol og sikker integration uden aktiv writer mangler. Der er ikke foretaget en numerisk rettelse, ny vejrhentning, ændring af scorer/historik/cache eller deploy. Kortvisningen er leveret; det samlede strøm- og scoregrundlag er fortsat åbent.

# Historik: Diagnoseprocessens runtime og private fejlkvittering – 9. oktober 2026

Den særskilt godkendte originaldiagnose er forsøgt efter præcis grøn kilde-/native-kontrol og sikker integration uden aktiv writer. Læse-/analyseleddet fejlede uden rapport. Det kan ikke udledes af den begrænsede log, om stoppet skete under download, processtart eller rapportkontrol. Engangstilladelsen er forbrugt; ingen automatisk gentagelse eller nye providerlæsninger. Kortrettelsen er leveret, men numerisk strømgeografi, historik, strømhukommelse og score er fortsat åbne.

En ny lokal prøve går gennem den faktiske private Python-proces med kunstige filer og blokeret netværk. Den viste, at runtime-indstillingen for delte biblioteker blev fjernet. Den lokale rettelse bevarer denne eksisterende runtime-indstilling, men ingen credentials. Hele kaldet samt syv fejlforløb består lokalt. Faste, ufølsomme fase-/fejlkoder erstatter den anonyme fejl; rå stderr, koordinater og strømværdier offentliggøres ikke. Første fejl bevares ved oprydningsfejl, og succes meldes først efter oprydning.

Den første præcise kilde-CI består. Den kunstige Linux-prøve viser, at både det gamle og det rettede procesmiljø kan gennemføre en native start. Den fjernede runtime-indstilling er derfor ikke dokumenteret som originalstoppets årsag. Diagnosen returnerer nu kun faste kilde-/fejlkoder ved kendte analysefejl; ukendt, for stor eller tvetydig bibliotekstekst forbliver skjult.

Ejeren har efter fejlen givet en ny, præcis tilladelse til én yderligere skrivefri diagnose af de samme to filer. Den nye engangskontrol kræver præcis den kendte fejlede forgænger og ét nyt første forsøg på verificeret main. Ændret forgænger, tredje forsøg, genkørsel og gammel bekræftelse afvises. Den faktiske workflow-skal afprøves med kunstige kørselskvitteringer i Linux-kildekontrollen. Den udvidede kode kræver sin egen nye præcise kilde-CI før merge og diagnose. Decoderen, filadresserne, datagrænser og produktionsdata er uændrede. Ingen numerisk rettelse, ekstra vejrhentning, bindingsændring eller deploy udføres her.

# Historik: Afgrænset kontrol af originale DMI-strømgitre – 9. oktober 2026

Ejeren har godkendt én skrivefri GitHub-diagnose af præcis to allerede identificerede DMI-filer. Der må ikke hentes andre filer eller gentages efter fejl. Den eksisterende låste decoder fra verificeret main læser originale strømfelter; kandidatindeks, koordinater, værdimatch samt parring af samme gitter, lag og tid kontrolleres uden at eksponere rå strømværdier. En særskilt kontrol sammenholder decoderens koordinater med de deklarerede endepunkter. Det er ikke en produktionsrettelse eller bevis for korrekt score.

Diagnosen har læserettigheder, ingen produktionshemmeligheder, samme eksklusive kø som vejrhentningen og kræver præcis grøn kilde-CI. Den accepterer kun første forsøg og første dispatch, faste filadresser, størrelser og allerede læste headerhashes. Decoderen arbejder i privat midlertidigt område; kun en strengt feltkontrolleret, størrelsesbegrænset rapport kan uploades. Ingen cache, produktionsdata, geometri, kildevalg, historik, strømhukommelse, scoreformel, binding eller deploy ændres.

Ti lokale måltests består uden providerdata. Afvigelser tælles særskilt for alle gitterceller, gyldige strømværdier og de faktiske afprøvede kandidater. Manglende værdier må ikke frikende eller belaste de gyldige data; gyldig nulstrøm bevares. En ekstra kunstig native GRIB-prøve er koblet til den normale PR-kontrol og skal bestå før originalerne læses. Ny præcis kilde-CI, sikker integration uden aktiv writer og faktisk diagnose mangler stadig. Den tidligere anden pakkediagnose er allerede gennemført; dens tilladelse er forbrugt og kan ikke genbruges. Den store revision, numerisk kildeårsag, brugerdata, Spørg RavRadar og selvstændig drift er fortsat åbne.

# Historik: Originaldiagnose udført; læsning af gemte scoretimer rettet lokalt – 8. oktober 2026

4.0.552's landsdækkende pilevisning er fortsat produktionsleveret. Den første
særskilt godkendte skrivefri originaldiagnose er nu faktisk gennemført efter
sin præcise kilde-CI og sikre integration. Den bekræfter match mellem gemt
strømhukommelse og input med punkter på kortland. Det frikender ikke det
numeriske scoregrundlag, men beviser heller ikke ugyldige marineceller.
De afgrænsede konkrete resultater og kørselskvitteringer opbevares privat.

Diagnosen overså den normale lagringskontrakt: hovedfilen beholder aktuel
score, men kystdelenes prognosetimer gemmes i en separat autentificeret
timepakke. Nul læste scoretimer var en diagnosefejl, ikke datatab eller
bevis for fravær af strøm i scorer. Den lokale rettelse læser både bevaret
aktuel score og timepakken med den præcise originale pakkelæser. Den
skelner mellem privat proveniens og den bevidst mindre offentlige projektion.
Gyldige originale bindinger, kryptering, hashes, tidspunkt og delidentitet
bevares; ingen score beregnes på ny, og manglende timer opfindes ikke.

Den nye regression bruger normal komprimering, original kryptering og
gendannelse med 673 syntetiske dele og en separat prognosepakke. Den finder
de gemte aktuelle og senere scorer, som den første diagnose overså.
Yderligere mål dækker manglende time, ændret hash, forkert delidentitet,
proveniens, tilstand og uoverensstemmende mode-/pileprojektion. Dette er
lokalt bevis, ikke en ny faktisk originalpakkeinspektion eller fysisk
korrekthedsbevis. Egen ny kilde-CI og sikker integration mangler endnu.

Den første engangsdiagnose er forbrugt. En præcis ny tilladelse til endnu
én læsning af samme pakke er efterspurgt; ingen automatisk gentagelse.
Ingen vejrhentning, deploy, score-, historik-, punkt- eller bindingsændring.
Den store revision, native celleårsag, Spørg RavRadar og brugerdata er
fortsat åbne; assistentadskillelse er i bero og særskilte afvisninger består.

# Historik: Strømpile leveret; skrivefri score-/hukommelsesdiagnose udvidet – 8. oktober 2026

Visningsrettelsen 4.0.552 er nu produktionsleveret efter den almindelige
vejrhentnings fulde kontroller, beskyttet gemning, deploy og offentlig
210/673-kontrol. Browserkontrol ved Tofte/Øster Hurup viser den forventede
adskillelse: ingen blå landpil, bevaret havstrøm og hvide vindpile. Dette er
ikke et bevis for strømværdiernes fysiske gyldighed eller korrekt scoregrundlag.
Ejerens manuelle engangsordre er forbrugt; eksisterende cron fortsætter.
Antal og størrelse af pile ændres ikke.

Den særskilte faste diagnose af én udtrykkeligt godkendt, gemt krypteret
originalpakke bruger fortsat pakkens præcise producentkode, GCM/AAD og
originale kontrakter. DMI-kontrollen er nu udvidet lokalt med den normale
kildevalgsvej for Copernicus/Open-Meteo samt gemt evidens i både integreret
strømhukommelse og beholdt Candidate G. Manglende gemte timer bliver uafklarede,
ikke opdigtede input. Candidate G kræver entydig privat rod, originale bindinger
og normal validering/genafspilning af den gemte tilstand.

13 måltests består efter udvidelsen, herunder ægte originale læsere fra
pakkeversionen, normale kildebeviser, ændrede data, forkert punkt, manglende
historik, entydig tilstand og oprindelig GCM/AAD med syntetisk tom vejrpakke.
Dette er lokal validering, ikke faktisk inspektion af produktionspakken.
Ny præcis kilde-CI, sikker integration uden writer og den godkendte læsning
mangler. Tidligere grøn CI må ikke krediteres denne udvidede kode.

Rapporten indeholder kun afgrænsede aggregater. Time-/kilde-/værdimatch er
ikke en lagret kausal sammenkædning, og kortland er ikke en native vådmaske.
Ingen score, vejrdata, historik, adminpunkt, binding eller produktionspointer
ændres. Den gamle faste læsegren og alle særskilte afvisninger består.
Den store revision, brugerdata og Spørg RavRadar er fortsat åbne.

# Historik: landsdækkende lokal 4.0.552-kandidat før merge, 8. oktober 2026

Ejerens nyeste menneskelige ordre kræver en fælles rettelse i hele landet,
også for hidtil usete landpile. Den separate kandidat fra faktisk main
4.0.551 kontrollerer alle blå hoved-/lokalpile mod samme statiske,
checksummede OpenStreetMap-landmaske. Ingen stednavneliste, flytning,
zone-/administratorændring eller scoreændring anvendes. DMI-cache skal
have samme originale punktbevis som DMI; en navngiven gitterkilde med
manglende eller ugyldigt punkt må ikke låne zoneankeret eller en anden time.

Land, kystgrænse, ukendt koordinat eller manglende/beskadiget maske giver
ingen blå pil. Gyldige vandpunkter bevarer original koordinat, retning og
kilde. Vind, vejrdata, prognoser, central routing, strømhukommelse, cache,
provenance og hård no-loss er uændrede. Dette er en visningskontrol, ikke
bevis for ugyldige marinemodelværdier eller afsluttet native-maskediagnose.

Ejerens scoreopfølgning er særskilt åben: Pil og score kan bruge samme
strømdata; skjulte pile fjerner ikke data fra score eller de to strømtilstande.
Uændrede scorer er ikke bevis for korrekt scoregrundlag. Original celle,
native maskestatus og faktisk score-/hukommelsesbrug skal spores uden
blanketafvisning, historikreset, renormalisering eller tab af gyldige originaler.

Den faktiske landsmaske, nationale land-/vandprøver, øer, huller, overlap,
kystgrænser, alle eksisterende strømkildeklasser og valgte timer består
målrettet lokal kontrol. Browserens normale installFlowArrows-kald udelader
landstrøm ved Thy og Hals og bevarer havstrøm ved Dokkedal samt vindpile.
Dette er lokal rendering, ikke offentlig levering eller 210/673-livebevis.
Masken indlæses efter den øvrige visning fra samme hjemmeside; blå pile
venter på gyldig kystviden. Filen er 4,48 MB før HTTP-komprimering, genbruges
via cache og er ikke en ekstra vejrhentning eller ny GIS-tjeneste i drift.

Egen præcis kilde-CI, sikker merge uden aktiv writer, normalt fuldt kontrolleret
deploy og faktisk offentlig effekt mangler. Den allerede mergede alarmrettelse
PR535 er del af main, ikke leverancebevis for denne kandidat. Daterede lokale
statusser nedenfor er historiske. Den store revision, Fur/native årsager,
brugerdata, Spørg RavRadar og Codex-uafhængig drift er stadig særskilt åbne;
assistentadskillelse er i bero. Tidligere engangs-vejrhentninger er forbrugt,
og cron fortsætter uden ny manuel kørsel. Alle særskilte afvisninger består.
Se DEC-0293 og håndbog 89.174/56; detaljeret diagnostik gemmes kun privat.

Lokal Windows-klargøring stopper på den eksisterende låste eccodeslib-version;
den lokale fulde kildegate er derfor ikke grøn. GitHubs normale kildekontrol
har faktisk bestået den nye NetCDF-prøve gennem den normale Copernicus-læser:
deklarerede manglende værdier afvises, og gyldige nulværdier bevares. Det er
ikke korrekthedsbevis for produktionsceller. Første samlede kildekontrol
stoppede på korttestens relative import fra dens data-URL. Testadapteren
indlæser nu den rigtige maskemodul via fil-URL; alle eksisterende kortmål og
berørte pilemål består lokalt. Ny samlet kontrol på præcis rettet head kræves
før merge. Ingen afhængighed, produktionslæser eller sikkerhedsgate ændres.

# Lokal alarmrettelse – 2026-10-08 00.47 DK – ikke leveret

En fuldt pagineret læsekontrol viser fire afsluttede fejlede almindelige
vejrhentninger den7.oktober uden en tilsvarende alarmkørsel eller ejer-issue.
Alarmworkflowet er aktivt; en menneskestartet fejl den6.oktober fik alarm.
Bot-skabte hændelsers begrænsninger er en sandsynlig forklaring, ikke en
uafhængig leverandørkvittering for de manglende events.

Den lokale normale kalder sender nu kun ved bot og fejlet terminalkontrol
ét eksplicit kald til den eksisterende alarm. Alarmen afventer alene det
præcise forsøg: højst12 metadataaflæsninger og11 femsekunderspauser. Først
faktisk afsluttet failure kan nå den uændrede link/status-issuekontrol.
Ukendt status, manglende forsøg, scopefejl eller ukendt skrivning giver ingen
blind gentagelse. Den eksisterende afslutningsalarm bevares for både
mennesker og bot. Den fælles alarmkø og den eksisterende issuekontrol
serialiserer og deduplikerer event og eksplicit kald; en fungerende
alarmvej må ikke fjernes.

Tre nye mål var først røde og består efter lokal rettelse. Den faktiske
normale alarmkommando består også otte egne offlineforløb. Eksisterende
sikkerheds- og workflowkontrakter består; dette er ikke live dispatch,
gemt issue, modtaget mail eller selvstændig driftsverifikation. Egen præcis
kilde-CI, sikker levering uden aktiv skriver og offentlig effekt mangler.
Ingen vejrdata, cache, modelbinding, brugerdata, version, cadence, nøgle,
tjeneste eller plan er ændret. Assistentadskillelse og engangsovergang er
fortsat i bero. Den store revision og selvdrift omkring18.oktober er åbne.
PR534's uafhængige testrettelse og dens grønne head er ikke denne kandidat.
Se DEC-0290 og89.156; detaljeret kørselsevidens opbevares kun privat.

Senere lokal kontrol8.oktober kl.01.10: Den nye bevaringsprøve var først
rød, fordi kandidaten fjernede botens eksisterende completion-event. Den
vej er nu bevaret. Otte normale offline-CLI-forløb og alle11 alarmmål samt
de berørte workflow- og sikkerhedskontroller består. Et leveret event
deduplikeres mod en allerede gemt ejer-issue; samlet runner-tab er stadig
ikke bevist dækket.

Den bredere håndbogskontrol består nu for438 kapitler efter ren tekstlig
læsehjælp,551-versionslinje og lokal statisk håndbogskopi. Kopien blev først
synkroniseret efter faktisk afsluttet vejrhentning og fuldt pagineret idle.
Git-kanoniske SQL-bytes uden for håndbogens payload er identiske; begge
modelbundles og version er uændrede. Ingen SQL er udført eller installeret.
PR534's uafhængige testrettelse er merged efter sin præcise grønne kilde-CI;
denne alarmkandidat ligger på en separat branch fra den nye main. Kandidatens
egen kilde-CI, sikker levering og faktisk alarm i drift er fortsat åbne.

## Udgivelsesuafhængig testrettelse – opstartens konto-UI-cachemarkør

Den eksisterende cold-start-test kræver nu den allerede leverede UI-markør
ud over versions- og footer-markøren. Den normale service-worker afprøves
mod begge ældre same-version kopier, bevarer dem og genbruger de nye assets
uden ekstra hentning. Måltesten består lokalt; præcis kilde-CI, sikker merge
og næste naturlige driftskontrol mangler. Kun test og dokumentation; ingen
produktionskode, ny version, assistentbinding eller ændret vejrhentning.

## 4.0.551 – cachegenbrug med schedulerens gyldige UTC-format

4.0.551 er en separat minimal cache-rettelse fra main 4.0.549. Den normale gendannelseskalder accepterer allerede en gyldig hel UTC-time uden millisekunder, men SOURCE-kontinuitet kræver kanonisk tidsformat. Kun den validerede kaldertime kanoniseres før sammenfletning; lagrede referencer, autentificering, originale kildebeviser, central routing og hård no-loss er uændrede. Seks eksisterende CLI-varianter dækker gyldige og beskadigede beviser ved kanonisk time, schedulerformat og næste time; et manglende nyt sluttidspunkt opfindes ikke. Ejerens konkrete ja omfatter denne separate GitHub-rettelse med kontrolleret levering og derefter én vejrhentning uden overlappende writer. Den tidligere ordre om ingen ekstra hentning er erstattet alene for dette ene efterfølgende forløb. Særskilte afvisninger, den isolerede store revision og assistentkandidaten ændres ikke. Kilde-CI, sikker merge, deploy og faktisk ny cache-/vejrgeneration er endnu åbne; generisk produktionsfejlkode er ikke bevis for den skjulte indre exception. Tidligere Fur/no-loss-tab er en særskilt åben årsag. Brugerdata, Spørg RavRadar og Codex-uafhængig drift før abonnementets udløb er ikke færdige.

## 4.0.549 – normal DMI-supervisor ved logfejl og afbrydelse (lokal kandidat)

Lokal 4.0.549 er klargjort fra aktuel main 4.0.548 med den afgrænsede DMI-supervisorrettelse og dens eksisterende måltests samt cachetests for afbrudt gemning/gendannelse. Den samme stopguard omfatter logfejl, læseropsætning, afslutningsventning og aktiv asset efter EOF; første fejl bevares, og ukendt ophør starter ingen ny producer eller finalizer. Signaler, frister, kilder, geometri, scoreformel, autentificering og no-loss er uændrede. Begge modelbundles er byteidentiske; geodata ændres kun i godkendt topversionsfelt. Den lokale håndbogskopi er en statisk tekstkopi, ikke SQL-installation. Egen exact-head kildekontrol, sikker merge og faktisk offentlig effekt mangler fortsat. BIG519 er isoleret/inaktiv; revisionens seks samlede restområder, Spørg RavRadar og GDPR er ikke afsluttet, og særskilte afvisninger består. Supervisorens eksisterende Python-prøver er nu koblet til den normale afgrænsede sourcegruppe og kræves præcis én gang; sourceplanen bevarer sine 47 kommandoer og alle tidligere kontroller.

# Lokal cacheprøve – tvangsafslutning ved normal commit, 2026-10-07 00.30 DK

Tillæg 7. oktober kl.01.51: Kl.01.51 dansk tid den 7. oktober er håndbogens statiske lokale installerkopi synkroniseret efter en frisk kontrol uden aktiv writer. Kun håndbogens JSON-payload er ændret; SQL uden for payload og begge særskilt afviste modelbundle-artifacts er byteidentiske. Ingen SQL er udført eller installeret, og ingen produktionsændring er sket. Den tidligere lokale kopigates fejl er lukket: alle437 webkapitler består den normale håndbogskontrol. Egen kilde-CI og sikker levering af supervisor-/cachekandidaten mangler stadig; dette afslutter ikke revisionen eller Spørg RavRadar.

Kl.01.15 dansk tid den 7. oktober består en ny normal main/finalize_checkpoint-prøve med én rigtig egen syntetisk finalizer-skriveproces. Den virkelige subprocess-timeout stopper og afventer processen, før den normale kalder skriver terminal failure. Prøven bevarer original test-B/S byteidentisk, starter ingen replacement og kalder finalizer præcis én gang. Den eksisterende420-sekunders kaldkontrakt kontrolleres; kun testtransporten bruger0,3sekund. Én ny måltest PASS på0,333sekund, nul fejl/skips; tidligere14 supervisormål genkøres ikke. Dette er ikke fejlworkerens samlede fireminuttersfrist, alle efterkommere, runner-tab, fjernupload eller autentificeret673-dels original-B/S-før-T. Runtime, stopstrategi, workflow, budgetter og modelbindinger er uændrede. Den statiske installerkopi og sikker levering er fortsat åbne efter den særskilte afvisning.

Kl.00.43 dansk tid den 7. oktober består en særskilt målprøve for tvangsafslutning under den normale gendannelseskommando: før og efter den første faktiske komponentombytning. Den krypterede, autentificerede slutfil og original baseline er byteidentiske; før ombytning er alle tre arbejdsfiler gamle, og efter er kun den første ny. Der findes ingen succesrapport eller succesoutput. Originalens sikkerhedskopi bevares, og efterladte staging-/backupfiler indgår aldrig i det autentificerede inventar. En frisk egen normal kommando efter bevist procesophør gendanner alle tre kvalificerede filer; de gamle transaktionsrester hverken adopteres eller ryddes af runtime. Prøven består på1,153sekunder, én parent/to delscenarier/tre testnoder, nul fejl/skips. Kun testens egne midlertidige filer ryddes efter faktisk ophør. Dette lukker et lokalt afbrydelsesbevis, ikke automatisk produktionsgenstart i delvist ændret workspace, fjernupload, tab af hosted runner, hele jobtræet eller nationalt673-dels original-B/S-før-T-bevis. Runtime, workflow, budgetter og bindinger er uændrede. Den eksisterende normale workflowkalder bruger fortsat set -euo pipefail og kræver en faktisk gyldig gendannelsesrapport; en afbrudt kommando er ikke et ufarligt cachemiss.

Kl.00.29 dansk tid den 7. oktober blev en afgrænset afbrydelsesprøve føjet til den eksisterende cachetest. Den normale gemningskommando med egne autentificerede syntetiske input holdes kun i prøven ved sin eksisterende filombytning, umiddelbart før eller efter den faktiske commit; prøvens egen Node-proces tvangsafsluttes og afventes. Før commit er den tidligere krypterede fil byteidentisk, og en efterladt .new-fil bruges ikke som gemt data. Efter commit kan den nye komplette fil autentificeres. I begge tilfælde er gemningsrapport og succesoutput fraværende; der er intet uploadbevis. En frisk normal gendannelseskommando genbruger kun den faktisk ombyttede fil og bevarer original baseline, bank og korrekt cursor. Én måltest med to delscenarier består på1,120sekunder; tre testnoder, nul fejl/skips. Prøven rydder kun sine egne midlertidige filer efter faktisk procesophør. Det er virkelig afslutning af egen lokal proces ved en testholdt filgrænse, ikke samlet jobstop, tab af hosted runner, strømsvigt, fjernupload eller national fireminutterskapacitet. Runtime, workflow, modelbindinger og produktionsdata er ikke ændret af prøven.

Den naturlige main548-vejrhentning var ved seneste passende aflæsning
kl.00.27 fortsat i beregningstrin104; gemning/upload/efterdatakontrol/deploy
var ikke gennemført. Ingen ekstra hentning eller produktionsændring under
writer. Den allerede afviste statiske håndbogskopi og assistentens særskilt
afviste genbinding omgås eller gentages ikke. Ingen ny version, commit,
push, egen CI eller offentlig effekt. Revisionens seks restområder består;
Spørg RavRadar/GDPR er særskilte uafsluttede opgaver.

# Lokal supervisor-kandidat – EOF og afslutningsguard, 2026-10-06 23.45 DK

En ny normal main/run_supervised-prøve viste, at virkelig afsluttet output
ikke beviser ophør: afbrydelse i den efterfølgende wait efterlod stadig den
egne skriveproces. Før rettelsen fejlede begge delscenarier. Den samme
eksisterende stopguard omfatter nu også join, wait og egen pipe-lukning.
Normal EOF uden aktiv asset stopper ikke en legitim producer; dens wait
afventer fortsat faktisk exit. Første afbrydelse bevares, og ukendt stop
starter ingen ny producer/finalizer eller lukker dens pipe.

En yderligere prøve kl.23.45 viste et selvstændigt EOF-vindue: en stadig levende producer med aktiv asset kunne lukke output, så den eksisterende asset-watchdog blev forladt.
Den normale main-prøve var først rød på5,054sekunder.
Nu fortsætter præcis samme watchdog, mens asset er aktiv og processen lever; ingen frist eller stopstrategi ændres.
Den samme prøve består på0,390sekunder med faktisk stop og lukket pipe før en ny egen syntetisk producer.
Kun den nøjagtige asset sættes til side.
Fremkaldt stopafvisning ved EOF giver fortsat første fejl uden gentaget stop/genstart/finalizer; en afbrudt markør beholder generisk watchdog uden at opfinde en assetidentitet.
Normal EOF uden aktiv asset afventer fortsat legitim afslutning uden stop.14 måltestmetoder består på3,702sekunder, nul fejl/skips; ikke fuld suite, OS-signal, alle efterkommere, eksklusiv skrivning eller runner-tab.
Signaler, stopgrænser, scheduler, kilder, geodata og modelbindinger er urørte.

Dette er kun lokal kode-/dokumentationsdelta uden ny version, commit, push,
CI eller deploy. Naturlig main548 passerede DMI-trin79 kl.23.28.14 DK og
havde kl.23.43 et aktivt trin94; gemning/upload/efterdatakontrol/deploy
mangler. Ingen produktionsændring under writer. Den statiske installerkopi
opdateres ikke under aktiv writer efter den særskilte afvisning; håndbogens
kopisynkronisering er derfor en åben lokal gate, ikke en offentlig fejl.
Assistentens særskilte genbindingsafvisning og allerede stillede konkrete
spørgsmål består; ingen gentagelse eller omgåelse. Revisionens seks samlede
restområder samt Spørg RavRadar/GDPR er fortsat uafsluttede.

# Lokal supervisor-kandidat på main 4.0.548 – 2026-10-06 22.38 DK

Kun den præcise fejl-/stoprettelse i den normale DMI-supervisor og dens
måltests er overført til en separat lokal gren på aktuel main. Den gamle
supervisor og testbaseline er byteidentiske med det allerede prøvede grundlag;
hele den separate519-revision er ikke kopieret eller aktiveret.

En rigtig lukket logpipe efterlod før rettelsen en levende egen skriveproces.
Den eksisterende afgrænsede stopmekanisme bruges nu også ved kontrolfejl eller
afbrydelse. Første fejl bevares; allerede forsøgt watchdogstop gentages ikke.
Outputpipe lukkes kun ved bevist ophør og lukket læser. Ukendt ophør er
terminalt og starter hverken en ny producer eller finalizer. Signaler,
tidsgrænser, scheduler, sourceprioritet, geodata og scoremodel er uændrede.

Den aktuelle main-integration består syv målrettede tests på1,115sekunder,
heraf de tre nye fejlforløb gennem normal main/run_supervised med egne
syntetiske processer. Stopafvisning fremkaldes kun i testmetoden; det er ikke
et faktisk OS-kill-svigt, alle efterkommere, runner-tab eller national lukning.

En yderligere normal main→run_supervised-målprøve består i0,272sekunder:
én test med to delscenarier fremkalder KeyboardInterrupt med gennemført og
med afvist stop. Begge bevarer den præcise første afbrydelse, starter ingen
ny producer/finalizer og kontrollerer faktisk egen skriveproces og oprydning.
Det er en testindsprøjtet BaseException, ikke et faktisk OS-signal, runner-tab
eller lukning af hele jobtræet. Denne prøve ændrede ikke runtime.

Derefter viste en ny rød prøve, at fejl ved opstart af outputlæseren også
kunne efterlade den allerede startede egen skriveproces. Den samme eksisterende
stopbeskyttelse omfatter nu hele læseropsætningen efter beholdt Popen: kø,
læseroprettelse og start. Oprydning tåler en ikke-oprettet/ikke-startet læser,
men lukker stadig kun egen pipe efter bevist procesophør og ingen levende læser.
Seks fejlmål består på1,757sekunder, inklusive de tre opsætningsstadier med
både gennemført og fremkaldt afvist stop. Fire normale regressioner består også;
10 forskellige måltestmetoder er prøvet, ikke hele suite/jobtræ/runner-tab.
Ingen nye signaler, stopgrænser, kilder, modelbindinger eller produktion er ændret.

Main548s godkendte SOURCE512-rettelse er faktisk merged med eksakt kildebevis.
Den naturlige vejrhentning er nu aktiv; seneste kontrol viste DMI-trin79.
Grønne restoretrin er ikke i sig selv bevis for optional progress-genbrug.
Ny offentlig effekt afventer beregning, gemning, upload, efterdatakontrol og
deploy. Ingen merge, produktionsændring eller ekstra vejrhentning under writer.

Denne kandidat har endnu ingen ny releaseversion, commit, push eller egen CI.
De seks samlede revisionsområder er fortsat åbne. Spørg RavRadar har særskilt
440 lokale emner/1320 skrevne DA-DE-EN-svar og en uafklaret original-/leveringsgate;
det er ikke ny offentlig eller ekstern AI. GDPR er undersøgt, ikke implementeret.
Roadmap1/2/3/5 er udgået og4 dækket; det ændrer ikke de planlagte opgavers restplan.
Ældre daterede statusafsnit nedenfor er historik.

# NYESTE – lokal 4.0.548, 2026-10-06 20.30 DK – godkendt SOURCE-antalsgrænse

SOURCE-codec og den fælles grænsefil er med i den normale producentoversigt.
Workflowprøven består uden at ændre den gemte storage-ABI eller modelbindinger.

Ejeren har efter den konkrete sikkerhedsafvisning udtrykkeligt godkendt at
hæve SOURCE-antalsloftet256→512. Den afsluttede547-acquisition havde373
SOURCE-targets; det nøjagtige kvalificerede live indexantal blev ikke logget.
Codec og forecastfilens streaminglæser bruger nu én fælles antalskontrakt.
Ingen gyldige kilder afskæres, og overflow afviser stadig hele pakken.
128MiB rå/16MiB komprimeret, per-record-, fil-, arkiv- og tidsgrænser,
originale beviser, central routing og kildeprioritet er uændrede. LF er
fortsat kun tilladt for vandstand i syvzonerne, aldrig strøm/hukommelse/temp.

Første373-kilde positive prøve reproducerede INPUT_INVALID. Efter den første
codecændring fandt begge normale målprøver et særskilt STRUCTURE_LIMIT i
fillæserens gamle256-loft. Den samlede rettelse består373-kilde pack/atomic
fil/read/unpack med45133 syntetiske timer og uændrede originaler; præcis512
små kvalificerede banker accepteres og513 afvises. Dubletter og for stor
byte-markør afvises stadig. Normale kolde/roterende SOURCE- og T+3-prøver
samt produktionskalderkontrakten består. Filparent13PASS/0FAIL/én opt-in-skip.

Den faktisk kørte store opt-in-prøve består1PASS/0FAIL/SKIP/CANCEL:
569708270B forecast,373SOURCE/45133timer, krypteret2735683B, gemning5,686s,
frisk normal CLI-genbrug17,678s. Alle originaler, baseline og geometri er
uændrede; tomme fyldrecords tæller ikke som vejr. ParentRSS er ikke alle
childprocessers hukommelse. Lokal cipherkopi er ikke remoteupload/runnerloss.
De eksisterende tekniske modelbindinger består uændret; ingen migration
eller centrale admin-/score-/punkt-/geometridata ændres.

Dette er lokal reparations- og kapacitetsevidens, ikke offentlig548 eller
samlet revisionsafslutning.547 fejlede før deploy; krypteret fremdrift blev
faktisk gemt/uploadet, restore havde baseline-mismatch. Ingen ekstra
vejrhentning/replacement startes. Egen eksakt GitHub-kildekontrol,
kontrolleret levering og faktisk effekt i ny naturlig generation mangler.
Jordrav er afsluttet og koordineret; hele519-revisionen forbliver isoleret/OFF.
Spørg RavRadar og GDPR er særskilte, ikke færdigmeldte. Den daterede tidligere
afvisning er historik efter ejerens konkrete godkendelse, ikke omgået.

## Lokal kapacitetskontrol – 2026-10-06 19.42 DK

En ny målprøve kombinerer en syntetisk forecastfil på 568.634.628 bytes
(over V8s strenggrænse) med den maksimale bank på 256 SOURCE-kilder og
30.976 kvalificerede timer. Normale egne save- og restore-CLI-processer
består: gemning 6,943 sekunder, krypteret fil 2.063.903 bytes, genbrug
17,292 sekunder. Alle SOURCE-originaler, originalbaseline, beskyttede
conditions og egen geometri bevares. De 180 bevidst tomme fyldrecords
afvises som ukvalificerede; de tæller ikke som gyldig national vejrdækning.
Kun den nye prøve: 1 PASS, 0 FAIL/SKIP/CANCEL, samlet 47,684 sekunder.
Første røde forventning om nul afviste fyldrecords var en testfejl og er rettet.

Dette er lokal kombineret byte-/kalderkapacitet, ikke national heljobstid,
hele processernes hukommelsesforbrug, remote upload eller tab af runner.
Gemningen er målt inden for den eksisterende fireminuttersgrænse; upload
er en særskilt grænse og er ikke bevist af en lokal filkopi. Runtime,
scoreformel, kildepolitik, bindinger og budgetter er urørte.

Den tidligere 547-kandidat er allerede sikkert merget som PR522/main b999
efter sin eksakte kildekontrol. Den tilhørende normale vejrhentning er aktiv;
nyt offentligt datasæt og effekt er endnu ikke verificeret. Denne nye
test-/dokumentationsdelta er kun lokal og er ikke med i den kørende release.
Den samlede revision og dens øvrige restområder forbliver åbne.

# Lokal 4.0.547-kandidat – samlet integration, 2026-10-06

Den lokale 4.0.547-kandidat samler de godkendte vandstandsrettelser,
SEO-navnesignaler/kapitellinks, ejerens roadmap-fravalg og konto-knapper/
e-mailbaseret loginlink med main adeee3f1. Jordravs leverede 4.0.546-kode,
90.1-grundbog og dokumenterede kilde-/deploybeviser er bevaret. Gamle
lokale eller ventende statusser nedenfor gælder deres daterede faser.

Vandstandens SOURCE-bank bevarer selvstændigt kvalificerede originaler
gennem kolde genindlæsninger og skift af reference. Native/protected/
historical har fortsat prioritet; kun kvalificerede huller genvindes.
T+3 bruger samme sammenlignelighed i normale zone- og kystdelskaldere.
Den komplette krypterede progressfil synkroniseres og lukkes før erstatning.
Dette ændrer ikke kildevægte, central routing, punkter eller scoreformel.

Ejerens præcise godkendelse af genberegning/opdatering er udført. Efter
integration og normalt versionsløft er integrated-/Candidate-bindinger,
fortsættelsesbinding, otte normale forbrugere og den gamle vandstands-
migrations reproduktion fortsat uændrede og kontrolleret. Ingen ny
vandstandsmigration eller administratorændring er nødvendig. Assistentens
separate nye binding og endnu ikke installerede migration er ikke medsendt.
Geodata-diff viser kun topversion 546 til 547; geometri og målepunkter består.

Kontoens sekundære knapper er læsbare, og loginlink kræver gyldig e-mail
uden at kodefeltet blokerer. Login/oprettelse beholder mindst seks tegn.
Ingen rigtig mail, kontooprettelse eller ændret Auth-konfiguration bestilles.
SEO bruger RavRadar.dk som foretrukket navn og relevante interne kapitler;
grundbogen omskrives ikke for Google, og ingen nye Ravfund-links tilføjes.
Roadmap 1/2/3/5 er fortsat udgået og 4 allerede dækket, ikke en ny restplan.

Dette er lokal integration, ikke offentlig levering eller ny vejreffekt.
Egen exact-head CI, kontrolleret deploy og relevant offentlig kontrol mangler.
Ingen overgang under aktiv eller ventende vejrhentning, ekstra vejrhentning
eller replacement. Over 95 procent er ejerens tilfredsstillende dækningsmål,
men identisk-time no-loss, gyldige originaler og hårde sikkerhedsgates består.
Fur-årsag, privat syvzone-historik/strømhukommelse, runner-tab/holdbar upload,
fireminutters fejlworker, samlet processtop/eksklusiv skrivning og national
heljobskapacitet skal stadig lukkes med faktisk evidens. Den separate
519-revision forbliver isoleret og inaktiv. Spørg RavRadar har separat
437 lokale emner og 1311 skrevne DA/DE/EN-svar; det er ikke en offentlig
leverance eller bevis for ekstern AI. GDPR-arbejdet er fortsat særskilt åbent.

---

## Historisk checkpoint – 2026-10-06 17.55 DK – vandstandsbindinger genberegnet og uændrede, klar til kontrolleret main-integration

Ejerens præcise godkendelse af genberegning og nødvendige bindinger er
udført på denne lokale vandstandskandidat. De normalt beregnede integrerede,
Candidate G- og continuationbindinger er alle uændrede. Otte eksisterende
forbrugere og den uændrede vandstandsmigrations generator består. Derfor
kræver netop denne SOURCE-/cacheændring ikke en ny migration eller
administratorændring. Assistentens separate nye binding må ikke kopieres hertil.

Den naturlige vejrhentning afsluttede faktisk med fulde artifact- og
releasekontroller, gemning, privat publicering og deploy kl.17.12.53 dansk
tid. Det er den eksisterende produktionskode, ikke offentlig effekt af
denne lokale SOURCE-bevarelse eller den nye komplette cipher-synkronisering.
Jordravs separate 546-produktdeploy og efterfølgende dokumentationsmerge
er afsluttet. Main adeee3f1 er hentet; integration skal bevare Jordravs
grundbog og kildebeviser samt vores allerede godkendte SEO-, roadmap- og
kontoknaprettelser. Aktiv eller ventende vejrhentning blokerer fortsat
produktionsovergang; ingen ekstra vejrhentning eller replacement må startes.

SOURCE-bevarelsens kolde, fremrykkede og normale krypterede målprøver fra
17.10 genbruges som lokal evidens, ikke som faktiske nye produktionstimer.
Den nye generation skal stadig måles for syvzonernes vandstand, udelukket
strøm/temperatur, historisk strømhukommelse, central SOURCE-routing og T+3.
Fur-årsag, samlet processtop/eksklusiv skrivning, holdbar upload/genbrug ved
runner-tab, fireminutters fejlworker og national heljobskapacitet er åbne.
Over95% er ejerens tilfredsstillende dækningsmål; identisk-time no-loss,
gyldige originaler og øvrige gates er ikke ophævet. Den samlede 519-revision
forbliver isoleret og inaktiv; kun målrettede kontrollerede delrettelser leveres.

# HISTORISK – 2026-10-06 17.10 DK – kold SOURCE-bevarelse og fremrykkede referencer består lokalt

Den normale lokale kandidat gemmer nu selvstændigt kvalificerede SOURCE-
vandstandstimer som en separat valgfri bank i den eksisterende autentificerede
private forecastfil. Det er ikke et SOURCE-as-zone/PART-aggregat, en ny privat
destination eller en kopi af hele 519-revisionen. Native/protected/historical
input har fortsat prioritet; kun manglende kvalificerede timer genvindes.
Gamle snapshots uden banken kan læses. Originale timestamps og kildebeviser
bevares; ændret centralt målepunkt, beskadiget indhold, fremtidig markør og
udløb afvises. 121 private timer inkluderer allerede offentlig118h plus T+3.

Tre faktiske kolde filgenindlæsninger ved samme reference består med192
no-loss-timekontroller. Tre fremrykkede referencer består med yderligere192
kontroller på syv zoner plus Fur og både dkss_nsbs/dkss_lf. Det eksisterende
95-minutters native-edge-hold er uændret; ingen ny native måling opfindes.
De oprindelige SOURCE-records ændres ikke, mens den nye routede projektion
beregner konservativ prognosealder ved den aktuelle generationstid.

Den første samlede kompressionspakke fejlede den målte kildekapacitet og er
erstattet lokalt af særskilt begrænsede SOURCE-records. Faktisk filgenbrug
af256 kilder/30976 kvalificerede timer består; det er ikke national heljob-
kapacitet. Eksisterende samlede fil-, arkiv- og krypteringsbudgetter bevares.
Normal krypteret gemning/genbrug genvinder fire kvalificerede SOURCE-huller.
En indre ugyldig kildeforsegling afvises af forecast-recovery og den faktiske
workflow-gate uden at erstatte beskyttede forecastbytes. Den komplette
krypterede fil synkroniseres fortsat før erstatning, jf.89.167.

De direkte berørte cache-/filprøver består:10 rapporterede enheder,
0FAIL/SKIP/CANCEL. Den berørte filtestfamilie har12PASS og én eksplicit
fravalgt stor opt-in-kapacitetsprøve, ikke et fuldt nationalt kapacitetsbevis.
Dette lukker lokale kolde SOURCE-huller, ikke faktisk upload, tab af runner,
gamle Fur-årsag eller offentlig ny-generationseffekt. Bindingsopdatering og ny
migration er udtrykkeligt godkendt6oktober; de er endnu ikke gennemført her.
Gamle migrationer, scoreformel, central routing, kildevægte, strøm/hukommelse,
vandtemperatur, Limfjord-data og hård no-loss bevares. Ingen installation,
merge eller anden produktionsændring under aktiv writer. Lokalversion543;
PR522/Jordrav527-koordinering, egen exact-head-kontrol og sikker levering
mangler. Den samlede revision, Spørg RavRadar og GDPR er ikke færdigmeldt.
Ældre beskrivelser af manglende lokal SOURCE-bank er historiske; de tidligere
negative legacy-prøver bevares og dokumenterer hvorfor banken er nødvendig.

---

# HISTORISK – 2026-10-06 16.31 DK – komplet krypteret cachefil synkroniseres før erstatning

En snæver driftsrettelse er isoleret i den normale cachegemmer: det komplette
krypterede indhold inklusive autentificeringsmærket synkroniseres til disk,
og eget filhåndtag lukkes, før tidligere snapshot atomisk erstattes.
Synkroniseringsfejl og lukningsfejl giver faste fejlkoder; første fejl bevares.
Tidligere gyldige bytes bevares ved fejl før erstatning, og egne tempfiler ryddes.
Kun ti runtime-linjer og én eksisterende testfamilie er tilføjet; ingen hel
kopi af den separate 519-revision, nyt format, originalbinding eller scoreændring.

Målprøven var først rød og består nu i fire fejlforløb samt faktiske normale
save-/restore-CLI-kald i særskilte processer. Seks rapporterede test-enheder
består, ikke seks nye uafhængige tests. To eksisterende roundtrip-/budgetprøver
og den eksisterende normale workflow-kontrakt består også. Originalbaseline,
beskyttede conditions og originale bankrecords er uændrede. Dette er lokal
krypteret gemning og genbrug på samme disk, ikke faktisk Actions-upload,
strømsvigt, tab af runner, national kapacitet eller offentlig levering.

Statisk sporing af de normale modelimporter finder ikke cachegemmeren i
integrated-/Candidate-closure eller fortsættelsesinventaret; ingen nye model-
kontrolsummer blev beregnet i denne kontrol. Gemmeren er i det eksisterende
producentinventar, mens det persistente ABI-format er uændret. Normal upload
kræver fortsat faktisk saved=true. Exact-head-kontrol, sikker integration,
deploy og dokumenteret produktionseffekt er åbne. Lokal version forbliver543.

Ejeren ønsker revisionen afsluttet i dag og alle aktive opgaver videreført.
Det er ikke en garanti eller lempelse af hård no-loss og autentiske originaler.
Kl.16.31 gav ejeren konkret ja til genberegning/opdatering af de tre tidligere
blokerede efterfølgerbindinger samt nødvendige bindingsfiler og ny migration.
Tilladelsen omfatter ikke scoreformelændring, gamle migrationsændringer eller
installation under aktiv vejrhentning. Den endelige kode skal først være fast.
Syvzonernes vandstandsundtagelse, kold SOURCE-bevarelse, Fur, samlet processtop,
holdbar upload/runner-tab, B/S-før-T, nationalkapacitet og privat/offentlig
slutkontrol er fortsat åbne. >95% dækning er accepteret; gyldige timer må
stadig ikke gå tabt. Produktroadmap og planlagt revision er forskellige;
de ejerfravalgte roadmap-punkter genindføres ikke. Spørg RavRadar og GDPR-
arbejdet forbliver særskilt aktive og er ikke leveret af denne rettelse.

---

# HISTORISK LOKALT CHECKPOINT – 2026-10-06 – konto-knapper og loginlink, lokal rettelse

- Ejerbestilt mørk tekst og fokusmarkering på kontoens sekundære knapper;
  primærknappen bevares. Målt tekstkontrast 12,28:1.
- Loginlink ignorerer tom/kort kode, men kræver fortsat gyldig e-mail.
  Login/oprettelse beholder native validering og minimum seks tegn.
- Gammel successtatus ryddes før ny e-mailkontrol. Eksisterende Auth-kald,
  callback, sprog, rettigheder og brugerdata er uændrede.
- Fire præcise UI-cachemarkører i eksisterende importkæde; ingen cache-reset,
  versionløft, score-/vejrændring eller nye tjenester/nøgler.
- 19 normale submit-forløb, fire normale cache-kald og lokal mobilkontrol
  består uden ægte Auth, mail eller konto. Ingen offentlig levering endnu;
  integration, eksakt CI og offentlig effekt afventer sikker workflow.

# Historisk tidligere status – SEO-kildepakke på 4.0.543

- Interne links fra DA/DE/EN-indgange til eksisterende kapitler om rav,
  felttegn og jagt; grundbogens body er ikke omskrevet.
- Om/grundbog har entydig canonical; seks offentlige sider henviser til
  det eksisterende 192px-ikon. Ingen nye eksterne links eller CSP-lempelse.
- Eksisterende fire SEO-tests udvidet for faktiske fragmentmål, canonical,
  ikon og ejerudelukkede linkdestinationer; måltest/sikkerhed består.
- Search Console-ejerskab faktisk verificeret og eksisterende sitemap
  behandlet med seks sider. Rapporttal er endnu ikke tilgængelige.
- Ejeren godkender forsendelse til den eksisterende PR522. Ny exact-head
  kildekontrol kræves; main-konflikten skal løses før merge. Ingen ny release
  eller offentligt SEO-deploy og ingen ufærdig vandstandskode i forsendelsen.

# Historisk tidligere leveringstilstand – ejerens roadmap-fravalg

Ejeren har også stoppet Ravudsigten-sammenligningen. Projektroadmapets
punkt 1, 2, 3 og 5 er fravalgt; punkt 4 er allerede dækket og ikke en
restopgave. Ingen nye scoreinput, efterkalibrering, fundprocent, gemte
områder/varslinger eller videre sammenligning bestilles. Historiske
journaler og leverede funktioner bevares; fravalg genaktiveres ikke fra
ældre bokse. Vandstandsrettelser og Spørg RavRadar fortsætter separat.

Ejeren har bedt om at sende det klarstående til GitHub inklusive roadmap.
Roadmap, dokumentation og godkendte SEO-navnesignaler kan sendes særskilt. Den lokale
SOURCE-kodekandidat er endnu ikke releaseklar: holdbar bevarelse gennem
flere kolde generationer, relevante binding-/releasegates og faktisk
produktionseffekt er åbne. Vandstandskode, private checkpointdata og ufærdig
assistent blandes ikke ind i den afgrænsede leverance. Ingen ny version,
ekstra vejrhentning eller gentagelse af afviste writes.

Forsiden angiver lokalt RavRadar.dk som foretrukket webstedsnavn via ét
statisk WebSite-Microdata og og:site_name, med RavRadar som alternativ.
Titel, beskrivelse, canonical-URL, synlig UI, CSP og scoremodel bevares.
Ejerens observation gælder ravkort, ikke rav. Levering og søgemaskinernes
behandling skal skelnes; ingen garanti for navn, uddrag eller placering.
Den eksisterende sikkerhedsmåltest dækker navnesignalerne uden nye scripts.

# NYESTE – 2026-10-06 – SOURCE-genbrug og ens vandstandstrend, kun lokal kandidat

Den ejer-godkendte T+3-delrettelse er lokalt implementeret på 4.0.543-basis.
En syntetisk, uafhængigt kvalificeret SOURCE-støttetime fra en anden DMI-kørsel
gav før rettelsen en zone-trend, mens kystdelen korrekt svarede ukendt.
Begge normale kaldere bruger nu samme krav om præcis T+3, endepunktsbevis og
samme SOURCE/collection/modelRun/gridDefinition/gridPoint for hver valgt kilde.
Gyldig aktuel vandstand, administratorens routing/vægte og øvrige vejr bevares;
kun den ikke-sammenlignelige trend bliver null. Ensartede gyldige nye serier
og vandstand-only-undtagelsen for dkss_lf på de syv ejerzoner består.

Eksisterende routingstest reproducerede først fejlen og består efter rettelsen
med 40 blandede-serieprøver samt sammenlignelige kontroller, inklusive private
H118–H120-støttetimer. Normal produktionskæde, vandstandsregression og DMI
Forecast Store består også offline. Ingen ny version, CI, merge eller deploy.
Modelbindingsmetadata er ikke ændret; nødvendige binding-/releasegates er ikke
bestået for denne kandidat. Ingen genberegning af tidligere afviste bindingsmål.

Den normale SOURCE-bankbygger genbruger nu lokalt de eksisterende beskyttede
og historiske native banker. Hver donor bygges/kvalificeres selvstændigt ved
den aktuelle centrale SOURCE-identitet; kun manglende gyldige timer fyldes.
Alle gyldige aktive timer og originalbeviser bevares. Den færdige union får
et nyt record og kvalificeres igen før de normale zone/PART-forbrugere.
Den eksisterende måltest reproducerede 117 i stedet for 121 timer ved to
native run-sømme; efter rettelsen består 64 retention-/no-loss-timekontroller
på de syv præcise zoner plus Fur med både dkss_nsbs og dkss_lf. Ugyldige
donoridentiteter afvises, og usammenlignelig T+3 er ukendt i begge kaldere.
Alle fire berørte offline måltests består. Lokal integration er ikke faktisk
produktionseffekt; gamle Fur-årsager og samlet revision er ikke lukket.
Ejeren har genbekræftet vandstandsarbejdet, men fravalgt senere scoreændringer,
empirisk fit, nye vind-/struktursignaler og gemte områder/varslinger. Projekt-
roadmap og planlagt restplan er adskilt. DEC-0291/0292 og håndbog 89.164.

---

## 4.0.546 – tydelig kortdeling og hensyn til lodsejeren, 6. oktober 2026

- 21 lokale Chrome-forløb, fuld exact-head CI og providerfri kode-only
  levering består. Otte offentlige checks afstemmer 18 kortassets og
  DA/DE/EN, tilladelse, faktisk clipboard og genåbning ved 390/1440 px.

- Knappen hedder nu **Gem eller del kortvisning** og forklarer, at den
  kopierer et link til det valgte område, zoom, baggrund og lag.
- Et tydeligt felt før kortet opfordrer til altid at spørge lodsejeren
  om lov, før man går på deres jord og leder efter rav. Kortets farver
  og markgrænser giver ingen adgangstilladelse.
- Dansk, tysk og engelsk samt begge kildehåndbøger er opdateret.
  Linkfunktionen, kortdata, model, RavScore og geometri bevares.

## 4.0.545 – Jordravsidens design og betjening, 6. oktober 2026

- Hele Jordravsiden får nyt visuelt hierarki, varme flader, tydelig navigation
  og kortværktøjer over kortet. Lag og farver får eget panel med tastaturadgang.
- Regioner, kortfarver, mulig ravhistorie og uddybende kilder bliver lettere
  at finde. Alle eksisterende undersøgelser og kildelinks bevares.
- Mobil får en tidlig regionsindgang, kortnavigation og en direkte vej fra
  valgt sted til områdeforklaringen. DA/DE/EN og 360–1024 px er kontrolleret.
- 108 lokale Chrome-checks, fuld exact-head CI og providerfri kode-only
  levering består. Offentlig Chrome afstemmer alle kortassets og kontrollerer
  levende lag, luftfoto, tastatur og 390 px DA/DE/EN. Kystens 210/673-kontrol består.
- Hele Jordravmodulkæden er releasebundet. Tre faktiske Chrome-cacheforløb
  bevarer både nye og eksisterende tekster hos genbesøgende besøgende.
- Geologiske farver, datasæt, jagtbarhed, dybe lag og RavScore er uændrede.
  Begge håndbøger og projektets aktive hukommelse følger den nye betjening.

## 4.0.544 – nationalt Jordravkort, 6. oktober 2026

- PR #521/#523 og fuld exact-head CI består med uafhængigt afstemte
  kildebeviser. Kode-only 37431340473 attempt 3 er faktisk leveret.
- Første profilprivacyfejl er rettet med præcis filsti/SHA/bytes og to
  koordinatblade; rekursiv privatkontrol bevares. To Supabase-authafvisninger
  efterfulgtes af bestået adgang med samme opsætning, uden omgået gate.
- Offentlig Chrome afstemmer alle kortassets og kontrollerer levende lag,
  luftfoto og 390 px DA/DE/EN; fysisk telefon er ikke afprøvet.

- Landsdækkende geologisk model 0.2 og alle fem farvede mulighedsspor,
  med fysisk materialevejledning, laghistorie og undersøgelsesprioritet.
- Almindeligt kort/luftfoto, markgrænser 2026, JB2024 ved kliksted,
  terrænskygge 2005–2007/10 m og offentlige Jupiter-profiler.
- 16 kildebundne profilregistreringer/126 lagrækker; dybder, manglende
  oplysninger og jagtbarhed adskilles. Ingen ravbonus eller fundkrav.
- Dansk/tysk/engelsk, mobile browserflader, sporfiltre og gemte lagvalg.
- Punkt 4 om automatisk aktuelle søgeforhold er udgået efter ejerordre.
- Nyere main er bevaret; providerfri deploy og offentlig kortkontrol består.
  Normal vejropfølgning følger separat efter DEC-0148.

## Ikke udgivet – Jordrav sporfiltre og gemte kortvisninger (2026-10-05)

## Lokal Jordravfortsættelse 2026-10-06 – national jordbund og dybdekontekst

- Syv undersøgelsesprioriteter og fem evidenskædeled for alle nationale
  materiale-/landskabskombinationer, uden find-score eller fundkrav.
- Opt-in JB2024 og faktisk klikpunkt; DHM2007/10 m med korrekt projektion;
  landsdækkende Jupiter/profillinks samt 16 kontrollerede profilpunkter.
- 126 registrerede lagrækker; manglende geologi/grænser bevares. Totaldybde
  sidestilles ikke med ravlagsdybde, og profilpunkter giver ingen extent.
- Gamle gemte links bevares; nye lagvalg gemmes. Faktisk Chrome, luftfoto,
  alle profilmarkerklik, DA/DE/EN og 390 px består lokalt.
- Automatisk aktuelle søgeforhold er udgået efter ejerordre. Main/CI/deploy
  følger næste fase; model-0.2-data/farver, RavScore og vejr er uændrede.

## Lokal Jordravfortsættelse 2026-10-05 – landskabsform og laghistorie

- Klikpanelet viser præcis landskabsform og 27 formtilpassede forløb for
  alle 33 navngivne former; form, øvre sediment og adgang adskilles.
- Yngre sedimentgruppe på gammel hævet form forklares som lokal hypotese.
  Alle 37 originale navn/kode-par bevares; kode 50 har to navne.
- Alle 196 filer/4.652 forklaringer/505.834 fragmenter SHA-kontrolleres.
  Fire nye kontrakttests og 34 nye + 56 eksisterende Chrome-checks PASS;
  alle forløb er klikket på rigtige nationale flader.
- Selvstændig landskabsvejledning 0.1.0, DA/DE/EN og tastatur/mobil.
  Model 0.2/app 4.0.541, geodata, farver og RavScore bevares. RDKS,
  Markdown og forberedt webtillæg følger den lokale leverance.
  Rapport: docs/research/JORDRAV_LANDSKABSFORM_LAGHISTORIE_2026-10-05.md.

## Lokal Jordravfortsættelse 2026-10-05 – lagadgang

- Ny landsdækkende lagvejledning viser øvre/dybere fysisk materiale og
  konkrete undersøgelsestrin for syv lagforløb, med samme ukendte jagtbarhed.
- Ældre brede materialefakta erstattes med faktiske kodebeskrivelser;
  marine underkoder og begravet tørv beskrives konsekvent i hele panelet.
- Alle 196 filer/4.652 forklaringer/505.834 fragmenter er SHA-kontrolleret.
  Originale GEUS-/AU-metoder er læst og hashmålt; tekstur-/SOC-intervaller
  bruges ikke som målte lagkontakter eller ravbonus.
- Selvstændig lagadgangsvejledning 0.1.0; model 0.2/app 4.0.541 bevares.
  RDKS, Markdown og forberedt webtillæg følger leverancen. Ingen publicering.
  Rapport: docs/research/JORDRAV_LAGADGANG_2026-10-05.md.

- Alle fem geologiske spor kan undersøges enkeltvis i nationale og lokale
  flader. Forklaringen bevares med eksplicit besked, hvis valget skjules.
- Kopiér link til sted, baggrund, lagvalg og præcist detailfragment eller
  dybdepunkt. Datasetbinding hindrer genvalg af en forkert flade efter
  dataændringer; manglende valg og clipboardfejl forklares eksplicit.
- Fire nye kontrakttests og 15 nye faktiske Chrome-kontroller samt
  eksisterende 20+8 kontroller PASS. Alle 505.834 detailoprindelser kan
  gemmes. RDKS, Markdown og forberedt webtillæg følger ændringen.
- Model 0.2, søgevejledning 0.1.0, datasetbytes og app 4.0.541 bevares.
  Rapport: docs/research/JORDRAV_KORTPLANLAEGNING_2026-10-05.md.

## Ikke udgivet – Jordrav materialer og nationale markgrænser (2026-10-05)

- Hele kataloget og alle 192 detailudsnit undersøgt igen for fysisk
  materialetype, vandrette blandinger og øvre/dybere lagrelation.
  Klikvejledning adskiller bl.a. marine tørv/gytje fra ler/silt og
  forklarer den konkrete søgeopgave uden at udlede pløjeadgang.
- Valgbare offentlige Marker 2026-omrids for hele Danmark på begge
  baggrunde. Kun lokale rasterfliser fra zoom 12; ingen ejer-/afgrøde-
  opslag, fyldfarve, ravbonus eller omfortolkning af manglende data.
- Fire kontrakttests og otte nye Chrome-kontroller med live marklag,
  faktiske polygonklik, DA/DE/EN, mobil og eksplicit fejlvisning.
  RDKS, Markdown og forberedt webtillæg ajourføres. Geologisk model 0.2,
  alle datasetbytes og appversion 4.0.541 bevares. Ingen publicering.
- Rapport: docs/research/JORDRAV_SOEGEBARHED_MATERIALE_MARKER_2026-10-05.md.

## Ikke udgivet – Jordrav national geologisk model 0.2 (2026-10-05)

- Landsdækkende genberegning erstatter guide-only leverance: alle nationale
  materiale-/landskabskombinationer får samme begrundede procesbehandling.
  Blå marine aflejringer, rosa bassiner, okker omlejring og turkise/stiplede
  dæklag supplerer orange transport/sortering. Generel geologi er ufarvet.
- Alle 192 udsnit og 505.834 detailfeatures bevarer original geometri,
  feltværdier og kilde-ID; nyt katalog og overblik ligger i prototype-0.2.0.
  Historisk 0.1 og dets audits bevares. Ingen sted-/fund-/arealbonus.
- Fokus viser alle fem mulighedsklasser. DA/DE/EN forklarer de nye farver
  og landsdækkende behandling. Almindeligt kort/luftfoto og dybe lilla
  punkter bevares. Ens symbolsæt dokumenterer ikke adgang ved pløjning.
- Originalinventar, fuld artifact-readback og målrettet model/UI-kontrol;
  RDKS, Markdown-håndbog og forberedt webtillæg følger den nye model.
  Appversion 4.0.541, aktiv webhåndbog og kyst-/vejrproduktion er uændrede.
  Rapport: docs/research/JORDRAV_NATIONAL_MODEL_0_2.md.

**Tidligere 0.1-noter nedenfor er historik.**

## Ikke udgivet – Jordrav forskningsprototype 0.1 (2026-10-04)

- Overflødig generel grøn flade fjernet: generel geologi er ufarvet og
  klikbar, uden at betyde ravfravær eller forskningsstatus. Kortets
  jagtbarhedsvisning og lilla dybe punkter bevares særskilt.
- Asaa–Voerså-eksemplet generaliseret med national native diagnose af
  199.653 jordartsposter og fem marine landskabstyper samt mark-/laganalyse
  af Hals–Hou, Jerup–Ålbæk, Lammefjord, Rødbyfjord og Hjardemål. Arkiverede
  minimale markkilder, originalkontrol og JH-018–025; 11 områdevejledninger.
  Systematisk manglende særudpegning af marine flader er dokumenteret,
  men regler/datasæt er uændrede og national prioritering fortsat åben.
- Ny Stenstrup-markanalyse med faktiske Marker 2026/JB2024, arkiverede
  regionale råsvar uden ejerfelter og separat trepanelsfigur. 12,853 km²
  registreret markareal; 39,60 ha yngre dæklagspar i dyrkningsudvalget.
  JB-grænseoverlap bevares særskilt; ren topjord og faktisk pløjning er
  uafklarede. Original-SHP/WFS-kontrol og JH-015–017; ingen runtimeændring.
- Separat farvevalg for jagtbarhed: gråblå/uafklaret på materialeflader;
  lilla dybdepunkter med registrerede intervaller og tydelig tekst om
  manglende umiddelbar jagtbarhed. To tidligere undersøgte Jupiterprofiler
  vises som statiske punkteksempler, uden ravfund, buffers eller klassebonus.
  Ejerens første ønske om at udelade dybe lag er erstattet med særvisning.
- Regional Stenstrup-analyse fra native kildepolygoner og uafhængig original-
  SHP/DBF-kontrol: sedimentkontakter, yngre dække og modtagere/JH-012–014.
  Analysefigur og audit viser, at fokus på forhøjet skjuler næsten hele den
  undersøgte issøflade. Ingen omklassificering eller ny kortfunktion.
- Ny selvstændig Jordrav-fane med almindeligt kort/luftfoto, farvestyrke og
  klikforklaringer for materiale, proces, sikkerhed, dybde og kilde.
- Fokus på forhøjet procespotentiale og 11 regionale ravhistorier med
  kilder og undersøgelsesretning. Regionsvalg under zoom bevarer seneste
  ønskede egn; lokale detaljer viser indlæsning efter kortbevægelse.
- Ny dyb analyse af fysisk ravtransport, bevaring og forbindelsen til
  pløjelaget. Markguide adskiller pløjningens blotlægning og regnens
  afvaskning/synlighed. GEUS' øvre symbol vises som kortlagt aflejring,
  ikke som dokumentation af rav i pløjelaget. Ingen klasse-/dataændring.
- Read-only diagnose af alle 192 udsnit viser mulige marine og finere
  bassinmiljøer uden for fokus. Generaliserede visningsarealer holdes
  adskilt fra native kildearealer; ingen ny national ravrangliste.
- To aktuelle offentlige Jupiterprofiler sammenholdt med kortets faktiske
  visningsflader. Ny analyse skelner prøvedybde, lagidentitet og pløjerelevans;
  gentagelig punktopslagsaudit. Senere tilføjet to statiske dybdepunkter;
  ingen landsdækkende/live boringsintegration eller klassebonus.
- Gennemgåelige potentialehypoteser fra faktiske GEUS-polygoner; tidligere
  ravfund er ikke et krav. Uafklaret er adskilt fra begrænset potentiale.
- Statisk national oversigt og lokale udsnit med SHA-/modelbinding, bounded
  visning/cache og lazy-load. Ingen vejr-/database-/læringspipeline tilføjes.
- Sporbar kilde- og grænsebehandling samt målrettede model-, data- og UI-tests.
  192 native udsnit, 11 modelcases, fem datakontroller og 18 browserkontroller
  består lokalt. Luftfoto og almindeligt kort er visuelt gennemgået.
  Detaljer: `docs/research/JORDRAV_PROTOTYPE_0_1.md` og forskningscheckpointet.
- Ingen ny apprelease, ændring af kystgeodata, merge eller deploy.

# Reservekørettelse på 4.0.543 – 2026-10-05 – endnu ikke leveret

- Normal Open-Meteo-indhentning bruger de eksisterende to forbindelser som
  en løbende kø. En langsom marinekomponent spærrer ikke næste vindhentning
  i den anden ledige forbindelse.
- Vellykkede originale søskendekomponenter gemmes uafhængigt. Ved gemmefejl
  stoppes nye kald, startede kald afventes, og den første fejl bevares.
- Tidsbudgetter, retry, rotation, kvalifikation, kildeidentiteter, private
  formater, DMI-only-vandstand, no-loss og alle modelbindinger bevares.
- Dækningsanalysen adskiller samme timer fra nye haletimer. Prognosevinduet
  og nævneren er uændrede. Lokale tests er ikke målt national effekt;
  vandstandshuller, Fur og samlet revision er fortsat åbne.

# Tekstrettelse på 4.0.543 – 2026-10-05 – leveret og offentligt kontrolleret

Ejerbestilt fjernelse af forklaringen om ukendt alder på vejrberegninger.
Footerens tilsvarende DA/DE/EN-gren viser kun prognosetidspunktet. Faktiske
metadata, datakontroller, nødvisning og fejlbeskeder er uændrede. Ingen ny
produktversion, modelbinding, databaseovergang, score- eller geodataændring.
Separat lille kode-only rettelse; lokal og CI-kontrol er ikke offentlig effekt.
Spørg RavRadar-udvidelsen og samlet revision fortsætter separat.

Bootstrap/app bruger en afgrænset copy-cachemarkør, så eksisterende besøgende
får rettelsen ved næste sideindlæsning. Den normale serviceworker er uændret;
ingen caches slettes. Eksisterende cold-start-test dækker tidligere 543-assets.

Vandstandsundtagelsen er faktisk leveret i 543 kl.06.04 dansk tid. Ny almindelig
543-generation afsluttede kl.08.45; detaljerede resultater/kildeeffekt mangler.
Ældre modstridende leverancestatus nedenfor er historik.

# Historisk 4.0.543-kandidat – 2026-10-05 – præcis ny original før vandstandsrelease

Vandstandsovergangen følger nu den faktisk nye almindeligt publicerede
542-generation rr-20261005020412-210/reference 5. oktober 00Z. Den ældre
original er ikke en alternativ initializer. Eksisterende måltest gengav
først den forældede forventning og består med afvisning af gammel original
og tidligere målreference. 541-originalarkiv, historik, modelbindinger og
migrationer er uændrede. Ny eksakt kildekontrol og kontrolleret release
kræves; offentlig kode er 542 og vandstandsundtagelsens effekt er ikke målt.

# HISTORIK – KILDEKONTROL – 2026-10-05 – præcis migrationsforventning repareret

Første 543-kildekontrol fandt én gammel forventning til sidste migration.
Samme workflowtest reproducerer fejlen lokalt; kun det eksakte navn ændres
til den nye append-only vandstandsovergang. Begge 55s-indstillinger og
alle gamle migrations-/runtime-/binding-/deploybytes bevares. Den fejlede
head må ikke merges; ny exact-head CI/proof og faktisk release mangler.
542 er fortsat offentlig. Ingen ny produktversion eller SQLinstallation.

# NYESTE – 2026-10-05 – lokal 4.0.543: kun vandstand fra dkss_lf på syv kystzoner

Ejeren har godkendt, at de præcise syv zoner må hente verificeret vandstand
fra dkss_lf. Strøm, temperatur og strømhukommelsens input er fortsat udelukket.
Nye, genbrugte, private og beskyttede PART-input samt valgte SOURCE-input og
trendens sluttid kontrolleres komponentvis. Central interpolation, vægte,
punkter og scoreformler er uændrede; manglende kilder omvægtes ikke.

En ny append-only teknisk databaseovergang er klargjort til 4.0.543.
Den faktiske 542-original valideres under sin egen binding før metadata
løftes; bevist historik, begge states og det oprindelige 541-arkiv bevares.
Gamle migrationer ændres ikke, og ingen særskilt SQLinstallation udføres.
Målprøver og lokale bindinger består; exact-head CI, kontrolleret release
og faktisk ny vejreffekt mangler. 4.0.542 er fortsat offentlig kode.

Seneste fejlede vejrhentning mistede 21 vandstandstimer ved Agger, Lyngby
og Harboøre, ikke Fur. Undtagelsen fjerner en kildeafvisning når gyldige
valgte LF-timer findes, men er ikke garanti for dækning eller gammel
Fur-årsagsbevis. No-loss består. CP-bankens lokale første-fejl-rettelse
følger med; samlet revision og sikker timeretention er stadig åbne.
Spørg RavRadar forbedres separat; begge opgaver er indarbejdet i den
eksisterende planlagte opgave. Ældre modstridende lokale statusser er historik.
Se DEC-0291, DEC-0292 og begge håndbøgers afsnit 89.160.

# LOKAL REVISION – 2026-10-05 – CP-bankens egen lukning må ikke skjule gemmefejlen

Den allerede prøvede, afgrænsede rettelse er nu isoleret i den normale
komponentbank på den leverede 4.0.542-basis. Én eksisterende funktion og ét
eksisterende testforløb er ændret; resten er bytekontrolleret uændret.
Fire underprøver reproducerede først den skjulte synkroniseringsfejl og
består efter rettelsen. Egen lukning forsøges stadig; lukningsfejl alene
er et hårdt stop. Tidligere bank og kvitteringer bevares før udskiftning.
Frisk normal genoptagelse kontrollerer bankens faktisk overlevende bytes.

Normale modelbyggere og private lagrings-/fortsættelses-/publickontrakter
matcher fortsat de leverede bindinger. Ingen generation, score, kildevalg,
format, budget, SQL-runtime eller produktion er ændret. Dette er kun lokalt,
ikke en ny version, commit, CI eller deploy. Samlet writer-/stop-/runner-/
kapacitetsbevis og Fur-timeretention er fortsat åbne. Se DEC-0266 og 89.159.

# NYESTE LEVERANCE – 2026-10-04 22:45 DK – 4.0.542 faktisk leveret; ny vejreffekt afventer

PR516 og PR517 er merged efter hver sin exact-head kildekontrol og proof.
Den reparerede kontrollerede release afsluttede kl.22.20 DK med faktisk
original-restore, privat overgang/publicering, eksakt datagenbrug og Pages.
Hjemmesiden viser 4.0.542. Første releasefejl før Pages er historisk.
Den allerede installerede nye databaseovergang blev ikke gentaget; faktisk
migrationsplan var tom. Gamle migrationer, scoreformler og kystpunkter er urørte.

Kode-only genbrugte gyldige 16Z-data uden providerkald eller ny scoreberegning.
Syvzoners kilderene strøm og 48h-state behandles først ved ægte NEW-T;
faktisk offentlig effekt er stadig åben. Originaler og bevist øvrig historik bevares.
Cron er ikke ændret efter ejerens »pyt«. Den naturlige vejrhentning var kl.22.41
aktiv ved DMI uden fejlede trin; restorecounts/save/cache/deploy er ikke målt endnu.
Den godkendte manuelle kørsel venter på faktisk ledig writer. Ingen overlap/replacement.

NORMAL Fur-diagnosen er leveret, ikke automatisk timeretention. Gamle 7/12 timers
årsag og sikker genvinding er åbne. Hash/presence kan ikke genskabe gamle vægte
eller tilsidesætte central routing. No-loss består; første legacy-spor kan være ukendt.
Ingen hjemmesidealarm/usermail. FIELD-dækning er stadig 96.440426121%, alle fem
samtidig 92.842571839% over 210/673/118h i samme 16Z-data, ikke ny coverage/privathistorik.
Detaljeret privat evidens ligger i checkpoint. Modstridende ældre statusser er historik.

# HISTORISK – 2026-10-04 21:56 DK – PR516 merged; konkret original-zonekontrol repareret

PR516 er merged kl.21:35 DK med bestået exact-head CI og content-proof.
Kontrolleret release stoppede kl.21:38 før privat offentliggørelse og Pages.
Den godkendte nye migration er faktisk installeret; offentlig kode er stadig 541.
En lokal prøve reproducerede samme arkivfejl: en ID-regex afviste gyldige
Samsø-/Læsø-zoner. Parentkontrollen bruger nu begge autentificerede originale
210-zoneinventarer med identiske nøgler samt de uændrede 673 delidentiteter.
Ukendte parents, forskellige zoneinventarer og forkert del-id afvises fortsat.
Originalpar og øvrig historik bevares; ingen scoreformel, geometri, no-loss,
originalpin, native binding eller gammel migration ændres. Samme arkivparent
består 6 parent/subtest-enheder; normale migration/code-only- og 8 bindinger
består. Det er lokal reparation, ikke gennemført deploy eller kilderen effekt.

Næste: én exact-head kontrol/proof for reparationen, fornyet writer/main og
kontrolleret release med forventet tom migrationsplan. Derefter én almindelig
manuel vejrhentning uden overlap. Cron er ikke ændret efter ejerens »pyt«.
Fur-diagnosen er ikke automatisk timeretention; gammel årsag og sikker bevarelse
af gyldige Fur-timer før uændret no-loss er stadig åbne. Ældre status er historik.

# NYESTE – 2026-10-04 21:16 DK – PR516 sendt; konkret CI-regression repareret lokalt

Syvzonerettelsen og NORMAL Fur-diagnosen er pushet i PR516, ikke online.
Første exact-head kildekontrol stoppede på to kommandoer: det gamle PART-
testudtræk og code-only-routingtesten. Udtræksgrænsen følger nu den faktiske
routingcaller; begge legacy/protected regressioner består. Klassifikations-
testen kræver både den særskilte ejerbro og den uændrede strenge fallback.
Kontrollen fandt desuden en manglende plain-helper i den eksisterende legacy
restore-lukning. Den kopieres nu sammen med wrapperen efter originalforventning;
forgængerens model og bundle-verifier bevares. Berørt code-only-regression består.

Ingen scoreformel, datatabsgate, originalpin, native binding eller gammel
migration er ændret af denne reparation. Ny exact-head CI/proof kræves før merge.
Ejerens ønskede rækkefølge er sikker deploy, én almindelig manuel vejrhentning
og cron aktiv igen. Cronpause kunne ikke verificeres i browseren; ejeren siger
efterfølgende, at der er tid nok. Cron er ikke ændret; faktisk writer skal fortsat
kontrolleres før levering og manuel kørsel. Ingen ekstra eller overlappende kørsel.
Automatisk Fur-timeretention og gammel rodårsag er stadig åbne.

# NYESTE – 2026-10-04 20:46 DK – 4.0.542 klargjort efter afsluttet vejrhentning

Den naturlige vejrhentning og deploy er faktisk afsluttet kl.20:31 DK.
Actual cachegemning og uændret tabs-kontrol er målt: ingen tab i de fem
vejrfamilier. Komponentrestore afviste legitimt en forkert baseline; grønt
trin er ikke restorebevis. Det er ikke en forklaring eller rettelse af gammel Fur-fejl.

Syvzonerettelsen og privat NORMAL Fur-diagnose er klar til GitHub-kildekontrol.
Den eksakte ORIGINALpin er nu bundet til den faktisk nye 16Z-generation;
berørt forventningstest og native/bindings-/append-migration-kontrol består.
Ingen scoreformel, geometri, gammel migration, budget eller tabsbarriere ændres.
Same-T-overgangen bevarer scorehistorik; kilderen strøm kræver næste ægte NEW-T.
Originaler og bevist øvrig historik bevares. Automatisk Fur-timeretention er OPEN.

Nyt rr-20261004172305-210/ref16Z er nationalt hashkontrolleret én gang over
210 zoner/673 dele/118 timer: 382936/397070 numeriske felter = 96.440426121%.
Alle fem samtidig: 73730/79414 = 92.842571839%. Kun Agger19 og Lyngby25 timer
har offentlig dkss_lf-current uden central Limfjordstype; andre fem ejerzoner0.
Dette er målt forecast-kildevalg, ikke fremtidig garanti, score-/observations-
eller privat historiedækning. Top20 består begge modes; Nibe108/118 brugbare
scoretimer, 47 ufuldstændig historie/61 projekteret fuld/10 utilgængelige.

Kandidaten er endnu ikke offentligt deployet. Commit/push/én exact-head CI/proof,
fornyede mergegates og kontrolleret release kræves; lokale tests er ikke effekt.
Nedenstående statusser er historik, hvor de strider mod denne opdatering.

# NYESTE – 2026-10-04 19:55 DK – lokal 4.0.542-kandidat: syv zoner og NORMAL Fur-diagnose

Ejeren kræver begge klargjort til GitHub efter den faktisk aktive vejrhentning.
FEATURE er afstemt til MAINd778; den gamle alarm er bevaret, backupstash bevares.
Den afgrænsede dkss_lf-regel, ægte originalarkiv og eksakt teknisk OLD→NEW-overgang
for syv zoner er implementeret lokalt. Den nye append-only migration og otte
bindinger er kontrolleret; fysiske scorekontrakter og gamle migrationer er urørte.
4.0.542 er en LOKAL kandidat, ikke offentliggjort; offentlig kode er fortsat 541.
Geodata-diff er bevist som KUN topversionsfelt, ingen punkter eller geometri.

Fur-diagnosen er nu koblet til faktisk NORMAL-routing og den eksisterende
private conditions/cache-transaktion. Den gemmer kun kildevalg-/konteksthashes,
boolean presence og optællinger, ikke vandstandsværdier, koordinater eller rå
konfiguration. Kun faste koder/optællinger føres til den eksisterende no-loss-
kontrol. Begge offentlige projektioner er byte-neutrale. 118h-vinduet, eksakt
dataset/reference/generation og privat kildevalg kontrolleres; den korte
8-dels-fejlsample kan ikke skjule et Fur-tab. Faktisk router med syv syntetiske
tab genkender ændret bracket og bevaret tidligere SOURCE, men det er IKKE
årsagsbevis for de gamle 7/12 timer. Første generation uden tidligere trace
meldes ærligt TRACE_NOT_RECORDED. Ingen alternativ cipher eller movingconfig.

Målrettede eksisterende router-/no-loss-/offentligprojektionstests PASS;
privat hourpack-parent PASS/0skip og NORMAL-caller 2 PASS/0skip. Friske native
builders, otte bindinger og NEW migration-check består efter Fur-tilføjelsen.
Same-T-release bevarer originaler og scorehistorik; kilderen current-rekonstruktion
sker først ved ægte NEW-T. Frisk CURRENT ORIGINALpin efter vejrhentningen,
slutdokumentation, exact-head CI/proof, merge og faktisk release er stadig åbne.
Ingen commit/push/CI/merge/SQLinstallation/deploy af kandidaten er endnu udført.

Fortsat deploy ved Fur-lignende tab kræver en endnu åben gyldig timeretention
før uændret slutkontrol. Diagnosen er ikke retentionrettelsen; no-loss er ikke
lempet, og nye manglende timer må ikke skjules eller publiceres som gyldige.
PR515/old exactcache er fortsat HOLD uden dispatch; gammel Fur-årsag OPEN.
Sidst målte nationale FIELD-dækning er 98.451406553% for 12Z/210/673/118h,
alle fem samtidig 96.030926537%, ikke score-/observations-/privathistoriebevis.
Nedenstående tidsbestemte status er historik, hvor den strider mod ovenstående.

# NYESTE – 2026-10-04 19:12 DK – kontrolleret syv-zone-overgang implementeret lokalt, ikke leveret

Den godkendte afgrænsning ved begge Limfjordsudløb er stadig LOCAL. De normale
input-/genbrugs-/SOURCE-/live- og to-model-statecallers følger syv-zone-reglen.
Den eksisterende private læser kontrollerer nu præcis ORIGINALmanifest,
kilde/digest/binding/kontrakter/tid før teknisk overgang; ingen arkiveret
model-body kopieres eller evalueres. Same-T-overgangen ændrer kun tekniske
metadata og bevarer det første ægte originalpar i privat arkiv. Kilderen
48h-strøm genopbygges først i den næste ægte NEW-T-vejrhentning; ukendt kilde
kaldes aldrig LF, og bevist bølge-/øvrig historik eller scoreformel ændres ikke.

Normale native builders har nu faktisk skrevet og kontrolleret lokale
bindinger: Candidate3e5aae87…/integrated4ebe158f…/continuation3dd9b7f0…;
fysiske kontrakter er uændrede. Otte mutable forbrugere er synkroniseret.
NY append-only 20261004190000_owner_current_source_domain_binding.sql er
bygget og måltestet lokalt med eksakt inverse diff mod den uændrede tidligere
CP-migration. De gamle broveje, fulde validatorer, rettigheder og 55s-grænser
bevares. Ingen gammel applied migration er redigeret, og ingen SQL er installeret.
Normal og kontrolleret kode-only-release bruger autentificeret original og
aktuel læser/migrator; en generisk rapport kan ikke ommærkes til ejerbroen.
Måltests for begge modeller, syv zoner, arkiv, binding og releasekæde består.

Releasegates, eksakt hovedgren/aktuelle writers, frisk ORIGINALpin, én exact-head
CI/proof og faktisk restore/CAS/Pages/NEW-T-effekt er endnu åbne. Ingen commit,
push, merge, ny produktversion eller deploy af rettelsen er sket. Den naturlige
18:19-vejrhentning var ved seneste aflæsning 19:08 stadig aktiv ved Copernicus
uden fejlede trin; ingen produktionsændring må ske under den.

Ejer ønsker nu Fur-diagnose i fremtidige normale vejrhentninger og fortsat deploy
ved samme type tab. Næste arbejde efter kystleveringen er faktisk kilde-/routing-
diagnose og bevarelse af gyldige originale timer før uændret slutkontrol, IKKE
no-loss-bypass eller offentliggørelse med skjult tab. Det er ikke implementeret.
Den gamle præcise Fur-cache mangler; PR515 holdes uden merge/dispatch og erstattes
ikke med en anden cipher eller baseline alene. Gammel Fur-årsag er stadig OPEN.
Sidst målte offentlige FIELD-dækning er 98.451406553% for 12Z/210/673/118h;
alle fem felter samtidig 96.030926537%, ikke privat historik eller scorebevis.

Nedenstående tidsbestemte status er historik, hvor den strider mod ovenstående.

## Ikke-release – 2026-10-04: originalarkiv gennem normal metadataovergang

En reproduceret konflikt i den normale metadata-migrator er lokalt rettet:
hele originalarkivet og aktive kystdelidentiteter kontrolleres før ændring,
og kun dette historiske ROOT-arkiv bevares uden ommærkning. Aktuelle eller
nested gamle bindinger afvises stadig. Én ny subcase og eksisterende
metadataregression består. En efterfølgende reproduceret tidsgrænse er rettet:
begge normale callers binder arkivet til deres låste generationstid, og
fremtidig/ugyldig reference afvises. To eksisterende subcases er udvidet;
samme5parent/subtestunits består. Nye tekniske RAM-only hashes er afledt;
fysiske kontrakter og actual continuation med gamle metadata er uændrede.
Ingen full-private-migration, genererede bindinger, SQLinstallation, ny
version eller faktisk levering. Initialisering/restore/CAS/newT og effekt OPEN.

## Historisk ikke-release – 2026-10-04: originalarkiv under originalbinding

Syv-zone-feature får en snæver archive-only canonical29ea-originalkontrol;
originalpar bevares uændret og normal initializer kræver stadig currentbinding.
Én ny archive-subcase og eksisterende kontroller/regression består lokalt.
RAM-only closure/continuation er beregnet igen; ingen generatedmetadatawrite,
modelbodycopy/eval, SQLinstallation, hashalias, reset eller faktisk levering.
Fur-læseren er særskilt menneskeligt godkendt og PUSHED som PR515, ikke kørt
eller bevis for gammel tabsårsag. Slutovergang/restore/CAS/newT/produktion OPEN.

## Historisk ikke-release – 2026-10-04: syv åbne kystzoner lokalt afgrænset fra dkss_lf

Ejerordren omfatter nu DK-B01-01/02, DK-B02-08/09/11 og DK-B03-01/02.
Fælles kildeguards og actual statecallers er måltestet på alle syv efter
konkrete RED-tests; centrale Limfjordszoner/Fur bevares. Narrow teknisk
NEWmigration-binding og original Fur-presence-only er godkendt, ikke udført.
Ingen releaseversion, scoreformel, geometri/punkt, SQLinstallation eller
historikreset. Actual bindings-/slutgates/produktion og Furårsag OPEN.

## Historisk ikke-release – 2026-10-04: lokal dkss_lf-afgrænsning ved Lyngby og Agger

Ejerens nyere ordre frakobler både DK-B01-02 og DK-B01-01 fra dkss_lf.
Nye og genbrugte input, målzonens SOURCE-routing og live/hold har lokale
guards; original autentificering bevares særskilt. Målrettede kontroller
dækker afviste LF-input, tilladte NSBS/Fur/andre-zone-input og malformed
source-afvisning. Begge48h-stateveje er fortsat åbne; ingen blind reset,
scoreformel, punkt/geometri, blanketpolicy eller ny produktversion.

Alle210zoner/673dele/118timer i den NYE offentlige prognose
rr-20261004060425-210 er faktisk hash- og identitetskontrolleret:
dkss_lf-strøm uden central limfjord-kysttype kun Agger15timer/Lyngby18timer.
Det beviser ikke privat historik, andre kildefamilier eller havcellemask.
Samme feltmål376300/397070=94.7692%; rullende vinduer er forskellige.
Naturalordinary37176673170/Pages/requireddeploySUCCESS09:26DK og faktiske
femfamiliers tab0 er ikke årsagsbevis for de gamle Fur7/12vandstandstab.
AlarmPR513 er merged09:34DK, én datasikker ownerissue514 faktisk tildelt
09:35DK; mailreceipt er ikke bevist og hjemmesiden har ingen ny fejlalarm.
DEC-0291 er lokal/DELVIST IMPLEMENTERET. Feature ikke merged/deployet.

En målrettet prøve reproducerede verified LF-bypass i den fælles normale
beregningscaller ved begge zoner. Den er lokalt lukket for nye rækker og
native-hold-referencer før begge modeller: seks cases/7unitsPASS/0skip;
eksisterende bounded recovery-regression består. Gammel48h-state er åben.
Fur-jobloggen viser central routing hentet og uændrede globale counts før/
efter reservehentning, ikke de syv konkrete tabs kildejoin. Ingen ny version.

Senere lokal NORMAL strøm-only to-state-overgang genbygger fra tilladte,
kvalificerede48h-input før state og bevarer wave/last-mile/lineage/bindings.
Originalpair beholdes privat gennem restart, aldrig som nyt kildebevis.
Fuld NSBS bevares, missing er ukendt/ikke sikker nulscore. Beggezoner x
delvis/fuld/manglendeproof6cases/7unitsPASS samt private compaction/restore og
public projectionPASS. Arkivet ændrer ikke offentlig data. Slutgates, øvrige
initialiseringsgrene og faktisk produktion er stadig åbne; ingen gatelempelse.

Senere arkivkontrol reproducerede tab af originalpar ved kold genindlæsning;
format/aktive mål/tid/canonical par kontrolleres nu før genbrug og originaler
bevares uden ny overgang. Virkelige selectors for privat integrated state,
checkpoint og exact point-activation består ved begge zoner. Legacy-only
migration afvises eksplicit uden modelrelabel. Tre berørte parents med
fjorten subcases/17units PASS/0skip; aktiveringsprøvens null-bølgefixture
blev repareret uden runtimebølgeændring. Ikke release eller faktisk effekt.

Read-only native beregning påviser stale generated binding for begge modeller
og afledt continuation; ingen hashfil, gammel migration eller SQLbinding
ændret. Eksakt teknisk releaseovergang er spurgt afgrænset og afventer.
Fælles policyinventarhul reproduceret og rettet; én målparent1PASS/0skip.
StorageABI og aktuelle privatekontrakthashes matcher RELEASE. Ikke live.

## Historisk ikke-release – 2026-10-04: national skrivefri kontrol i samme originalpakke

## Ikke-release – 2026-10-04: ejeralarm og nyere Lyngbyordre (lokalt)

Separat GitHub-fejlalarm med kun fast runlink/status og assignment til den
eksisterende ejerkonto. Repository forbliver offentligt; ingen driftsalarm
på hjemmesiden eller mail til brugerne. Syv network-free caller-/workflow-
testparents består uden skip, gamle kadencetests urørte. Exact-head CI,
merge, faktisk issue og modtaget mail afventer. Ingen vejrkørsel, deploy,
score, geometri, cache eller produktversion ændres. Se DEC-0290.

PR512 og national original-state-read er faktisk afsluttet05:41 DK:
673 matched/648 ready/25 ikke-ready. Ny offentlig210/673-kontrol ved TO
faste timer finder kun Lyngby med LF uden central limfjord-kysttype ved
første time. Cached nabo118h i begge modes har Lyngby84LFtimer og
Agger/Porskær30; Stenbjerg0. Ejeren bestiller Lyngby uden LF samt kontrol
af andre zoner. Nyt kildevalg og tidligere input/state er endnu ikke rettet;
det er ikke global vandmask, national118h-kontrol eller scoreårsagsbevis.
Fur-tabsårsag stadig åben. Ældre national-pending-status nedenfor er historisk.

## Historisk – 2026-10-04: national skrivefri kontrol i samme originalpakke


PR511 blev merged kl.04:48 DK efter egen exact-head kildekontrol.
Den ene korrigerede faste læsning37172221379 autentificerede og undersøgte
originalpakken kl.04:50 DK. Lyngbys gemte48h-hukommelse blev reproduceret,
men netto-opbygningen kunne ikke tilskrives det kendte landpunkt. Original
GRIB-mask og lagret kausal kildekobling er ikke målt; UNMATCHED er ikke
automatisk ugyldig historik.

Den særskilt godkendte alle-zoneplan er nu implementeret lokalt i samme
læser: eksplicit NATIONAL_210_673-valg, fast bekræftelse, 210/673-identitet,
kanonisk replay af hver tilstedeværende state og eksplicit optælling af fravær.
Samme originalartifact, autentificering, gates, oprydning og32KiB-rapportgrænse.
To eksisterende måltestforløb består uden fejl eller skip; egen CI, merge
og faktisk national læsning afventer. Ingen produktversion, model, geometri,
provider, cachegemning, SQL-installation eller deploy ændres.
Ordinary37164593278 blev afvist på syv Fur-vandstandstab trods faktisk
genindlæst fremdriftscache; rodårsag stadig åben. Se DEC-0289.

## Historisk – 2026-10-04: læseren bruger den eksisterende producernøgle

PR510 er merged. Den første faste læsning stoppede sikkert før autentificering,
fordi workflowet slog et forkert secretnavn op og modtog tomt input. Kun denne
binding rettes til samme eksisterende nøgle som producenten. Den genbrugte
workflowtest gik fra én RED/tre PASS til fire PASS uden skip. Ingen nye nøgler,
rettigheder, private payloads, provider, model-, data- eller deployændringer.
Egen exact-head CI/merge og faktisk læsning afventer; version forbliver4.0.541.
Stående privatloglæsetilladelse og godkendt alle-zoneplan er registreret i
DEC-0289. Begge undersøgelser og Fur-vandstandstabet er stadig uafsluttede.

## Historisk – 2026-10-03: fast skrivefri Lyngbydiagnose (lokal)

Ejerens særskilte ja godkender en læsefunktion til den præcise eksisterende
krypterede pakke. Den genbruger original autentificering og model-/filgates,
validerer gemt 48-timers strømstate og udsender kun sikre aggregater for
Lyngby og to naboer. Ingen provider, cache-/produktionswrite, modelændring,
geometriændring eller deploy. Lokal test er ikke faktisk privatlæsebevis.
Exact-head CI, merge og diagnose afventer; offentlig version er 4.0.541.
Se DEC-0289. Ældre lokale541-statusser nedenfor er historiske.

## 4.0.541 – Godkendt Copernicus-lukning og korrekt native genbinding (lokal kandidat)

- Ny konkret direkte CP-kalderfejl: egen planoprydning maskerer outputfejl.
  Samme realPython/offline-parent RED→minimal failed/catch/rethrow/try-ownrm;
  cleanup-only HARD. Isoleret to parents/12underprøver14PASS13730ms/0skip,
  alle øvrige parents uændrede. Native29ea/28a6/d983/storageABI/SQL urørte.
  Grøn3d1/exactCI37111171421/ROOTproof er historisk; ny funktionel head kræver
  egen exact-CI. Ingen statusrerun, offentlig540 eller mainændring mens weatheraktiv.
- Første exact-head source-CI afviste kandidaten. En målrettet lokal prøve
  fandt stale continuation i den historiske hourly-v1→v2-fixture. Kun fixture
  korrigeres til sit præcise gamle endpoint; current continuation får en ekstra
  negativ kontrol. Produktionsadgang er uændret, og ny exact-head CI kræves.
- Lokal branch codex/copernicus-child-close-binding på actual main8df23a9c;
  offentlig4.0.540 er leveret. 4.0.541 er kun en lokal releasekandidat.
- Kun den godkendte låste CP-kalder: første fejl bevares, faktisk child-close
  kræves før oprydning/reservehentning. Stopforsøg er ikke lukningsbevis.
- Normal nativeberegning omfatter også samme index i Candidate G: integrated
  29ea9a19…/67, Candidate G28a69936…/65 og afledt continuationd983bb08…/12.
  Begge fysiske kontrakter er uændrede; intermediate0dfa som endelig binding
  er forkastet. Ingen hashgenvej, modelkopi, score-/budget-/prioritetsændring.
- Ny lokal append-only20261003080000-successor bevarer673 states, præcise
  predecessorgrænser, hele same-T-indholdet og faktisk55s/readback. Otte lokale
  forbrugere følger nativebindingen; applied008/00945 er byteuændrede.
- Genbrugte procesprøver, lokale bindings-/installationskontrakter og419
  håndbogskapitler består. Det er ikke SQL-eksekvering, privat produktionsrestore,
  fullCP-SførT, OSdescendant/kill/writer/runnerloss/nationalkapacitet eller deploy.
  Resterende versionspligt, exact-head-kildekontrol og sikre produktionsgates består.
  Se DEC-0288 og checkpointets allerøverste aktuelle status.

## 4.0.540 – Bevar Copernicus-kædens første gemmefejl (leveret; kandidatnoter nedenfor er historiske)

- Kun atomic_json, BoundedComponentTransport.download og save_component_bank:
  første receipt/request/bankfejl bevares; egen oprydning forsøges og cleanup-only HARD.
- Tre eksisterende testparents/7underprøver genbruges;23gamleparents byteidentiske.
  Isoleret5målparentsPASS4.011s/0skip inklusive2gamle retry-/timeoutkontroller.
- Gamle receipt/bankbytes, komplet nycommit og faktisk lille diskresume bevares;
  ingen rollback/pruning/falsk last_receipt/normalproducerreturn ved fejl.
- Model67/3a14/8bindinger/args/budgetter/format/hash/admission/OFF/SQL-runtime uændrede.
  Egen exact-head CI/proof og sikker produktion afventer. DEC-0287/begge håndbøger89.148.
-538/539 er faktisk leveret21:21:47/21:42:04, ordinary37036350223 færdig21:02:23.
  FIELD16Z99.540131463% mod12Z92.179464578% samme metode; Nibe118brugbare/BOTH.
  Ikke privat historik/nativeprovider/kausal gevinst; CP-no-close/fullrevision stadig åben.

## 4.0.539 – Bevar normal selection-writers første gemmefejl (leveret; nedenstående kandidatnoter er historiske)

- Kun eksisterende persistWeatherComponentSelections primærfejl vs egetclose/
  tempcleanup; close-/cleanup-onlyHARD, korrektledgerbevarelse/ingenfalsksaved.
- GenbrugtBIGRED/2testparents5subcases,13gamleparentsuændrede:20unitsPASS
  443.2039ms +existingawaitedsourcewiring1/1PASS107.5073ms. Ikke fuld673execution.
- STACKED på538branch/head74805d6d;538/PR506CI37038700918SUCCESS19:17:11DK/
  proof11242055418ROOTmatched URØRT. Lever538FØRST efteraktivordinaryresultatkontrol.
-539 egenexactCI/retargetmain/gates/DEC0148false/publiceffekt åbne. Ingen score/
  Top20/model67/3a14/8binding/SQL/priority/budget/geodata/OFFændring. DEC-0286.
- NyfastPUBLIC12ZFIELD19:10DK92.1794645780%/397070 mod09Z92.0444757851%,
  +0.1349887929procentpoint; ikke historik/score/retentionårsag. Aktivownerordinary
  37036350223 på537 endnuikkemed. Cron8348098aktiv/uændret22:19DK.

## 4.0.538 – Følg Rav Jagt og lær om rav (exact-head CI bestået; ikke offentlig endnu)

- Ejerens ønskede sætning står direkte under takken og over uændrede links.
- DA/DE/EN følger eksisterende sprogvalg; CSS, fagligt indhold og links bevares.
- Eksisterende grundbogskontrol består med alle tidligere krav bevaret.
-537 er faktisk leveret via37034344180SUCCESS18:39DK/main1b3e172d/public537.
- Cron8348098 er igen aktiv/uændret22:19DK. NYejerordinary37036350223 på537
  startede18:47:48DK; ingen mainændring/merge/kode-only mens aktiv.
-538 egenexactCI/DEC0148/offentligeffekt efter actualweathercompletion/gates.
  Ingen score/model67/3a14/8bindinger/Top20/geometri/cache/SQL/OFFændring. DEC-0285.

## 4.0.537 – Tak til Rav Jagt og klikbare kontolinks (leveret18:39DK; ældre kandidatdetaljer nedenfor)

- Ejerens ønskede tak står under illustrationsbemærkningen og før Del1.
- Præcise Facebook-/YouTube-konti som sikre HTTPS-links, DA/DE/EN og mobil.
- Fagligt indhold, illustration, score, Top20, model/data/cache/SQL urørte.
- ONEordinary37009507544 er faktisk færdig17:53DK/saved+upload/deploy;
  536/PR504 er leveret via37030746757SUCCESS18:07DK/public536/samme gyldige data.
- Cron8348098 er kort pauset KUN til denne nødvendige leverance og genaktiveres
  efter sikker537-deploy. Samme plan; ingen ekstra vejrhentning. DEC-0284.

## 4.0.536 – Bevar første fejl i de to normale DMI-readers (leveret18:07DK; ældre kandidatdetaljer nedenfor)

- inspect/readRecord forsøger fortsat eget close, men samtidig close-fejl
  erstatter ikke parser/hash/readbackfejl. Close-only er fortsat hård.
- Genbrugt BIG RED, normal eksisterende suite12PASS/0FAIL/1gammel capacitySKIP.
  Ingen ny API/parser/hash/stat/auth/format/cap eller descriptor/OFF-stack.
-533/534/535 er faktisk leveret/public535. Top20/datoer/begge modes/pc/mobil
  kontrolleret. Ejerens ENEordinary37009507544 start14:54DK, cron aktiveret
  derefter/servergenlæst næste18:19DK/uændret.536CI/produktion afventer.
- Sammenlignelig weatherFIELD92.0444758%/397070, ikke score90.6174%/historik.
 210wavewarnings/288h fra SIDSTE hul, ingen kalenderETA. DEC-0283/håndbøger.
- Ingen fysisk score/Top20/modelbinding/geometri/SQL/vejrplanændring;
  fullCP-S-T/writer/kill/runner/kapacitet stadig åbne/OFF.

## 4.0.535 – Scoped Dask i den eksisterende komponentworker (historisk kandidattekst; nu leveret)

- Kun actualsubsetworker vælger threads/poolNone og genopretter config ved
  succes, primærfejl og DatasetUpdating76.533normalpilot er en anden caller.
- Genbrugt BIG RED og eksisterende23-case offline suite:23/23PASS11.693s.
- Ingen OFF-aktivering, ny executor, score/Top20/binding/SQL/budget-/planændring.
- Lyngby-pilens kildepunkt er ikke scoreinput; fælles strømdata og maritim
  cellevaliditet er endnu ikke uafhængigt afklaret. Nibe upstreamårsag åben.
-533/534 exact-head-grønne og urørte, leveres først efter aktive ordinary.
 535 kildekontrol/levering/faktisk effekt afventer; DEC-0282/begge håndbøger.

## 4.0.534 – Læs Top20 nedad i hver pc-kolonne (historisk kandidattekst; CI grøn)

- Pc:1–10 til venstre,11–20 til højre. Mobil:én liste1–20, samme DOM/Taborden.
- Gamle fem og delvise/tomme dage bevares uden opdigtede resultater eller
  tomme gridrækker. Lange navne og eksisterende kontroller bevares.
- Ingen scorer, sortering, fysisk model, producerantal, binding, SQL, data,
  budget, vejrplan eller workflowgate ændres. DEC-0281/begge håndbøger ajour.
- Måltest og kunstigt faktisk browserlayout består; exact-headCI/offentlig
  levering er åbne.533/PR501 er grøn/urørt og leveres først efter aktiv ordinary.
- Storrevisionen fortsætter separat/OFF; offentlig532 og cron er uændrede.

## 4.0.533 – Afgrænset Copernicus-beregning i egen proces (historisk kandidattekst; nu kildekontrolleret)

- Den normale faste Copernicus-geoseries/NetCDF-hentning bruger kortvarigt
  Dasks lokale threads og ingen arvet pool. Tidligere konfiguration genoprettes.
- Samme argumenter, workers, tidsbudgetter, retries, DMI→CP→OM og datakontroller.
  Ingen fysisk score-, Top20-, binding-, SQL- eller cronplanændring.
- Eksisterende offline8-case subset/checkpoint-suite genbruges i samme
  pilot-sourcegruppe; alle tidligere selectionchecks og47grupper bevares.
-532 er leveret/exact-deploy-kontrolleret, cron genaktiveret. Ejerbestilt
  ordinary36988295501 kører på532; freshTop20-effekt og533levering afventer.
- Ikke fuldt descendant-/writer-/runner-stop eller afsluttet storrevision.
  Se DEC-0280; ældre kandidat-/pausestatus nedenfor er historisk.

## 4.0.532 – Bevar checkpointets godkendte tidsgrænse (historisk kandidattekst; nu leveret)

- Top20-overgangen havde nulstillet checkpoint-kaldet fra den allerede
  godkendte55s til30s. En ny append-only migration genopretter kun55s.
- Eksisterende database-readback kræver nu også den faktiske55s-indstilling;
  alle tidligere state-, model-, CAS-, privacy- og ACLkontroller bevares.
- Anvendt531-migration røres ikke. Ingen ny fysisk score-, vejr-, historik-,
  cap- eller cronplanændring. Offentlig530/seneste data er bevaret.
-531 er merged/kildekontrolleret, men dens deploy stoppede før Pages.
  Cron er midlertidigt pauset til sikker levering;532 exact-head/deploy afventer.

## 4.0.531 – Top20 med urørt fysisk scoremodel (merged, deploy stoppet)

- Fem-dageslisten udvides fra højst5 til højst20 zoner med samme scorer,
  handicap, sortering og tidsvalg. Bedsteområder nu er fortsatTop5.
- Pc får to kolonner, mobil én med navneombrydning; ingen stor detaljehentning
  indføres. Gamle forseglede femrækkers indeks bevares uden opdigtning.
- Fast Top5-sourcebackup/ZIP og kontrolleret teknisk bindingsovergang efter
  ejerens særskilte godkendelse. Ingen scoreformel-, målings- eller historikændring.
- Exact-headCI/deploy og faktisk ny20rækkeproduktion afventer. Stor519 er separat.
-529SEO og530kadence er leveret; tidligere kandidattekster er historiske.

## 4.0.530 – Et genkørt vejrforsøg tæller i sit startslot (lokal kandidat)

- Den eksisterende firetimerskontrol bruger seneste forsøgs faktiske start
  ved genkørsel, ikke blot runets oprindelige oprettelse. Ukendt eller
  modstridende forsøgsmetadata stopper fortsat uden dispatch.
- Ingen ny retry/cronplan/payload, ændret model eller efterdatagate. Alle
  gamle overlap-/legacy-/tidsvinduesregler bevares. Se DEC-0277.
-529 er CI-grøn og leveres først efter aktiv528-weather.530 er separat
  stakket kandidat, ikke main/produktion eller målt dubletforebyggelse.

## 4.0.529 – Læsbare søgetekster på dansk, tysk og engelsk (lokal kandidat)

- Diskret læsbar footer lige over Kilder, kort og licenser med naturlige
  ravjagt-/udstyrstermer, via eksisterende udvidelige UI-copy.
- Tre rigtige statiske sprogguides med lokale links, canonical og gensidig
  hreflang samt robots/sitemap. Ingen skjult ordliste eller søgeranggaranti.
- Scoremodel67/8bindinger, data, top5 og vejrhentning er uændrede. Ingen
  workflow-/DNS-/loginændring eller betalt tilkøb. Se DEC-0276.
-527/528 og ravradar.dk HTTPS er faktisk leveret;528 kortbund er kontrolleret
  på pc/mobil. Fire529-måltests består; exact-head CI og levering afventer.

## 4.0.528 – Kortet følger hele sit felt (historisk kandidattekst; nu leveret)

- Kortet følger ændringer af eget felt efter indlæsning og layoutskift,
  ikke kun browservinduets resize. Ingen animation, nyt udsnit eller scoreændring.
- Top20 er udskilt og bevaret separat; begge rækkelofter er igen5. Den
  frosne67-filers model/hash består skrivebeskyttet, uden regenerering.
- Tre målkommandoer består; alle tidligere gates er bevaret. Exact-head CI
  og faktisk offentlig kortkontrol afventer.527 leveres først. Se DEC-0275.
- Ny ejerordre om ravradar.dk og SEO er dokumenteret. Domæne Verified hos
  GitHub; kun DNS-ejerskabs-TXT tilføjet, endnu ingen webrouting/HTTPS-cutover.
  Intet webhotel/tilkøb; GitHub vedligehold og uændret scoremodel består.

## 4.0.527 – Afvent hjælpeprocessen før oprydning (historisk kandidattekst)

- Tre faste offlinekald afventer close på deres egen proces før fejl og
  oprydning. Første fejl bevares; et kill-forsøg er ikke bevis for stop.
- En senere inventory-oprydningsfejl skjuler ikke den første fejl.
  Oprydningsfejl alene forbliver hård, og gammel pack/originaler bevares.
- Isolerede måltests60/60 består. Ingen model-, format-, loft- eller gateændring.
  Uden close ingen garanteret lokal returfrist; ydre jobgrænse er uændret.
  Descendants/runner-tab/4minutters-save er ikke løst eller produktionsmålt.
- Ordinary524 er deployet21.58;525 publiceret22.09,526 merged/leveres.527 følger separat.
  Velkendte driftsord og ekstra Copernicus-hentnings eksisterende rolle er
  præciseret uden workflowændring. Se DEC-0274.

## 4.0.526 – Sikker udpakning og afgrænset offlinemiljø (historisk kandidattekst)

- Komponentudpakning forsøger også at lukke inputfilen, når oprettelse af
  modtagermappen fejler. En senere lukningsfejl skjuler ikke længere den
  oprindelige læse-, skrive- eller formatfejl. Lukningsfejl alene er stadig hård.
- Tre faste offline Python-kald får kun nødvendige runtimefelter i miljøet,
  ikke forælderens provider-, GitHub- og progressnøgler. Valgt Python og
  bibliotekssøgning bevares. Det er ikke filsystem- eller netværksisolering.
- Scoremodel, onlineleverandører, frosset CP-authority, formater, lofter og
  gates er uændrede. Måltests49/49 består; exact-headCI og levering afventer.
  Ingen målt produktionslækage, kapacitetsgevinst eller prognosedækning påstås.
- 525 er exact-head-grøn og afventer afslutning af den aktive vejrkørsel.
  Denne næste kandidat må ikke forsinke525 eller ændre main under kørsel.

## 4.0.525 – Bevar backup ved mislykket tilbagerulning (historisk kandidattekst)

- Den private runtimeinstallation må ikke slette originalens lokale backup,
  hvis både installation og tilbagerulning fejler. Egne midlertidige filer
  ryddes stadig op; den hårde fejl og primære årsag bevares. Ingen automatisk
  reparation eller påstand om et konsistent arbejdsområde.
- Samtidig fejl under oprydning af komponenternes midlertidige mappe må
  heller ikke skjule den oprindelige unpack-, install- eller rollbackfejl.
  Oprydningsfejl efter ellers vellykket installation fejler fortsat hårdt.
- Eksisterende kunstig restoretest reproducerede fejlen og består efter
  den minimale rettelse. Format, model, lofter og workflowgates er uændrede.
  Exact-head CI og levering afventer; ingen målt produktionsforekomst.
- 524 er publiceret; cron er genaktiveret med uændret plan. Efter ejerens
  korrigerede ordre kører én ordinary36896697919 på524 sideløbende med den
  lokale klargøring. Ingen merge/mainændring under den aktive kørsel.

## 4.0.524 – DMI-prioritet med præcis aktiv native-binding (historisk kandidattekst; senere leveret)

- PUBLIC kan bevare gyldig DMI over tidligere valgt reserve, når præcis
  én aktiv native-række beviser samme vektor og fulde kildeidentitet.
  Eksisterende artifactmatcher og96h-prioritet genbruges; ingen bredere
  historisk donoradgang, ny validator eller ændring af de fire øvrige familier.
- Null, tom tekst og boolean må ikke blive gyldig nulstrøm i den fælles
  native-projektor. Faktisk numerisk nul bevares.
- Faktisk syntetisk producent/score/pil/native-artifact, negative cases
  og eksisterende replay/96h består i3/3 måltestfiler. CI/drift afventer.
- 523 er nu leveret og redundant UI-spænd faktisk fjernet på samme data.
  Cronaktivering afventer kun ejerlogin; den resterende revision fortsætter.

## 4.0.523 – samlede replay- og cachebeskyttelser (historisk kandidattekst)

- Historisk replay bruger eksisterende kildeprioritet på selvstændigt
  gyldige strøm-/bølgekomponenter og skelner faktisk tidligere valg fra
  tilfældig peerorden. Native DMI, regional reserve, CP/OM og responsbundet
  modelalder håndteres uden ændring af model, 96h-regel eller PUBLIC-admission.
- Private arkiver kontrolleres før store JSON-/base64-/UTF-8-allokeringer
  mod eksisterende bytepolitik og Nodes reelle strenggrænse. Ingen
  formatændring, loftsforhøjelse eller beskæring af gyldige data.
- Fejl efter installeret progress kræver beskyttet reparation i stedet
  for at ligne cache-miss; primære rollbackfejl må ikke skjules af cleanup.
  Eksisterende kryptografi/transport beholdes uden session/helperrefaktor.
- Rangliste og landsprognose skal, ligesom detaljevisningen, udelade
  redundant »muligt spænd 92–92«. Reelle intervaller og det farvede flag
  bevares; den separate app-renderer var ikke rettet i 4.0.511.
- Før historisk strømprioritering genanvender de to replay-callers
  DMI-først/96h på selvstændigt verificerede kandidater, så DMI ikke er
  overskrevet, før selektoren kan vælge. PUBLIC-merger/sanitizer bevares
  byte-identisk; closurebevis og de fire øvrige felter ændres ikke.
- Måltests og exact-head CI skal afsluttes før sikker release. Faktisk
  effekt kontrolleres i almindelig vejrkørsel med uændrede efterdatagates.
  Flere færdige rettelser samles efter ejerens arbejdsrækkefølge, DEC-0270.
- 4.0.522 er nu faktisk offentlig efter ordinary `36843972587`; næste
  ordinary `36865862773` kører på uændret main. Ingen merge under aktivt
  run. Stor SOURCE/proof/session/PUBLIC-revision følger ikke med.
- Efter pakkens sikre publicering og kontrol genaktiveres cron efter
  ejerens nye ordre; den må pauses igen ved konkret fejl eller releasebehov.

## 4.0.522 – samme kontrolbevis for positivt og negativt nul (historisk kandidat; senere produktionsverificeret)

- Regional strøm skrev præcis negativt nul forskelligt i Python og
  JavaScripts kontrolbevis. Tre afledte commitmentsteder bruger nu samme
  nulformat: regional evidens samt live- og referencebygning. Alle tal,
  rå shadow-/kildebeviser og ikke-nulværdier er uændrede; ingen ny
  tolerance, hash-alias eller lempelse af JavaScript-validatoren indføres.
- Ældre afledte beviser skal genbygges samlet fra de godkendte input;
  eksisterende forseglede bevisfelter må ikke blot omskrives. Scoremodel,
  geometri, kildeprioritet og privat filinventar ændres ikke.
- En konkret syntetisk kæde fejlede før rettelsen og består efter.
  Rootens prøve gennem de faktiske producenter på et kunstigt
  673 × 118-tildelingsdomæne består på 59,640 sekunder; alle tre
  JS-beviser accepteres, ændret indhold afvises, originalbytes bevares.
  Det er ikke en national prognose eller produktionsbevis. Fuld
  source-CI på eksakt head afventer.
- 4.0.521 er merged som `aeac44b4`, men run `36826445588` stoppede
  i no-loss-kontrollen: 11.616 tabte current-par, nul i de fire øvrige
  familier og nul identitetsbrud over 53.840 fælles PART-timer.
  Fremdrift `36826445588-1` blev krypteret gemt, cache-id `8353412294`.
  Negativt nul er ikke målt som årsagen i dette runs private input.
- Offentlig 4.0.510 bevares, cron forbliver pauset, og næste driftsbevis
  skal komme fra en sikker almindelig kørsel. Ingen ny audit, SOURCE-
  eller session-opt-in, SQL-installation eller ekstra tidlig workflowgate
  leveres her. Eksisterende no-loss- og artifactkrav består. Se DEC-0269.

## 4.0.521 – replay-først genstart (historisk kandidat; merged, normalrun fejlede senere)

- Afgrænset genstartskandidat fra audit-main 4.0.520/`590f01c6`:
  historisk DMI-replay bruger den faktisk gemte tidligere komponent og
  oprindelig godkendt kontekst. Nyere beviste kilder kan stadig overtage;
  strenge replay-, prioriterings- og artifactkrav bevares.
- Parent-forecast læses/flettes/skrives recordvist under det eksisterende
  768-MiB-loft. Afvist forecastrestore stopper ny hentning; gyldigt
  no-change og ældre pakker uden den valgfrie fil er særskilte tilstande.
  Beskyttet PART-kontinuitet bevares fra baseline.
- Bølgeretning skal passe til kildeattesten. Autentificerede OM-poster,
  som er ubrugelige efter kanonisk afrunding, må ikke blokere genhentning;
  gyldige naboposter og den uændrede bankvalidator bevares. CP-logning
  afstemmer kendte årsagstal/rest uden private koder, og R2-logning viser
  eksisterende sikre cleanup-tællere uden ny sletteadfærd.
- Offentlig DMI-admission og builderens standardsti forbliver main's
  active-context-only-kontrakt. Ingen ny PUBLIC-bevisbank, session eller
  normal opt-in aktiveres. Det større arbejde bevares separat i feggesund.
  Dette udskyder ikke-frigivet adfærd, ikke en eksisterende gate eller data.
- Replaymåltesten og rootens 57/57 målprøver består; forecast/progress
  har 20 beståede og to eksplicitte storfil-skips. Det er lokale,
  syntetiske delbeviser, ikke fuld source-CI eller produktionskapacitet.
  Yderligere kontrol, release, faktisk gemning og artifact/deploy afventer.
  Offentlig 4.0.510 og pauset cron er uændret. Se DEC-0266 og DEC-0268.

## 4.0.520 – isoleret læseaudit af allerede gemt vejr (historisk kandidat; merged)

- Manuelt exact-main/source-CI-bundet læseværktøj til beskyttet R2-pakke
  og præcis krypteret fremdrift. Ingen providerkald, cachebygning,
  progress-save, CAS eller deploy. Kun faste sikre aggregater udgives.
- Måler fil-/arkivstørrelser og skelner mellem DMI-kontekst og komplette
  originale kildebeviser. Eksisterende normal save/restore bevares.
- Funktionel 4.0.519-kandidat i PR #487 holdes tilbage; denne analyse
  aktiverer ingen af dens rettelser. Se DEC-0267. Syntetiske tests er
  ikke produktionsbevis. Efter dette kandidatafsnit blev PR #488 merged
  som `590f01c6`, og den ene godkendte læseaudit `36749250698` bestod;
  den hentede ikke nyt vejr og byggede/deployede ingen prognose.

## 4.0.518 – indholdsfrit bevis for havstrømskonflikt (lokal kandidat)

- PR #485/4.0.517 blev merged efter grøn exact-head source-CI.
  Kort normalrun `36677551077` gendannede beskyttet baseline og
  eksakt fremdrift, passerede DMI, Copernicus og Open-Meteo og kom
  forbi bølgereplay. Central cache stoppede derefter på en
  havstrømskonflikt. Ny krypteret fremdrift `36677551077-1` er
  gemt; ingen ny slutpakke, CAS, R2 eller Pages blev udgivet.
- Fejlstien tæller kun faste kategorier for mulige strømoverlap
  og prøver højst 96 par enkeltvis med den uændrede replayvalidator.
  Det første isoleret bekræftede par rapporteres kun som en fast
  klasse, aldrig som sted, tid, måling, hash eller rå payload.
  Kandidater eller isoleret bevis udpeger ikke nødvendigvis den
  fulde replays første par og vælger ingen vinder.
- Score, kildeprioritet, DMI's rådata, timeopbygning, modelbundle,
  scheduler og offentlig prognose er uændrede. Syntetisk måltest
  og modelbundle er lokalt grønne; exact-head CI og liveårsag
  afventer. Se DEC-0265. Ekstern cron forbliver pauset.
- To ældre testforventninger er synkroniseret med uændret produktionskode:
  PART-testens syntetiske kontekst omfatter nu de eksisterende
  DMI-kontinuitetsinput, og gate-testen kræver de 54 kontroller,
  som har været i produktionsplanen siden 4.0.438. Ingen test er
  fjernet fra den faktiske plan. Se DEC-0184/DEC-0217.

## 4.0.517 – bevar beskyttet DMI-historik ved ubevist same-run-opdatering (lokal kandidat)

- PR #484/4.0.516 bestod exact-head source-CI og blev merged.
  Kort normalrun `36667807638` passerede DMI, Copernicus og
  Open-Meteo, men stoppede i central cache. To same-run-DMI-
  bølgepar med forskellige værdier blev afvist af uændret
  replay i isolation: forskelligt native-antal og forskellige
  native tider. Ni par med samme værdier blev ikke afvist.
  Det beviser ikke en fejl i DMI's rå data eller første par
  i fuld replay. Krypteret `36667807638-1` er gemt;
  offentlig 4.0.510 er uændret.
- Ved eksakt deployed/progressive-DMI-overlap for samme sted,
  time, modelkørsel, collection, gitter og lag bevares den
  selvstændigt validerede gamle strøm- eller bølgekomponent,
  hvis en nyere officiel revision ikke kan bevises. Nyere
  beviste revisioner/modelkørsler vinder stadig. Ugyldige
  kilder, andre identiteter og generisk replay er uændret
  fail-closed. Kun aggregatantal for de to komponenter og faste
  ens-/forskellige-værdier-klasser logges.
- RavScore-formel/modelbundle, øvrig providerprioritet,
  96-timersundtagelse, vandstand, geometri, scheduler og
  offentlig UI er uændrede. Målrettet replay, DMI-forecast,
  kildevalg og modelbundle består lokalt. Exact-head source-CI,
  merge og fuldt produktionsbevis afventer; cron er pauset.
  Se DEC-0264.

## 4.0.516 – isoleret bølgekonfliktbevis uden modelændring (historisk kandidat; merged)

- Main 4.0.515 bestod kildekontrol, men kort run `36659094103`
  stoppede igen i bølgereplay efter de tre leverandører. Ni
  mulige same-run-DMI-par blev set; to med forskellige værdier
  og forskelligt native-antal/tid, syv med ens værdier/samme
  officielle assetbevis. Ny krypteret fremdrift `36659094103-1`
  er gemt; ingen slutpakke eller deploy.
- På den eksisterende fejlsti prøves højst 16 mulige par enkeltvis
  med den uændrede, strenge replayvalidator. Kun faste kategorier
  og antal logges. Et isoleret afvist par er ikke automatisk den
  fulde replays første fejlpar og vælger ingen vejrkilde.
- RavScore-modelbundle, score, vejrdata, prioritet, cache og
  scheduler ændres ikke. Syntetisk måltest og uændret bundle
  består lokalt; source-CI og produktionsbevis afventer. Se
  DEC-0263. Ekstern cron forbliver pauset.

## 4.0.515 – sikker DMI-bølgerevisionsdiagnose

- Kort normalrun `36650098594` passerede DMI, Copernicus og
  Open-Meteo på 4.0.514, men stoppede igen ved streng bølgekonflikt
  i historisk cache. Syv mulige DMI/DMI-overlap havde samme
  modelkørsel; to havde forskellige fysiske bølgeværdier, fem
  havde samme værdier. Diagnosen beviser ikke det præcise
  afviste par. Krypteret fremdrift `36650098594-1` blev gemt;
  ingen færdig pakke, CAS, R2 eller Pages blev udgivet.
- Fejlstien opdeler nu disse **mulige** overlap efter, om DMI's
  kilde-/gitteridentitet kan sammenlignes, om de native trin
  passer, og om en nyere officiel revision er bevist. Kun faste
  klasser, feltnavne og antal logges. Intet vejr-, score- eller
  prioriteringsvalg ændres; uafklaret same-run-bølge stopper
  fortsat fail-closed. Se DEC-0262. Måltest er lokalgrøn;
  exact-head CI og live resultat afventer.

## 4.0.514 – ret modstridende DMI-tidsbudget i kort bekræftelse

- Run `36645991041` gendannede eksakt krypteret fremdrift og
  beskyttet produktion, men gav DMI nul reel producenttid: 360
  sekunders quick-total var kortere end supervisorens 420 sekunders
  afslutningsreserve. Copernicus' strenge ledger-kontrol stoppede
  korrekt den videre bygning. Den nye fremdrift `36645991041-1`
  blev sikret; der blev ikke udgivet nyt vejr.
- Quick DMI får et muligt producentforsøg på op til 900 sekunder
  og op til 420 sekunders separat superviseret afslutning,
  samt 24 minutters ydre timeout. Reserven kontrolleres mellem
  forsøg og trækkes ikke fra det første producentforsøg.
  En modstridende
  konfiguration afvises nu med en fast sikker kode før arbejdet,
  og test kontrollerer både fail-fast og workflowets tidsmargin.
- Normal leverandørtid, kildeprioritet, gamle gyldige data,
  vandstandsinterpolation og score er uændrede. Den oprindelige
  bølgekonflikt blev ikke nået i den fejlede test og er fortsat åben.
  PR #482 bestod exact-head source-CI `36649441478` og blev
  merged som main `c57ea1d4`. Kort normalrun `36650098594`
  nåede DMI-producenten; hele produktionskæden er endnu ikke bevist.

## 4.0.513 – sikker afgrænsning af bølgekonflikt i gemt historik

- Ved den strenge stopkode for modstridende bølger opgøres nu kun faste,
  indholdsfri kategorier for mulige overlap i den berørte kystdels
  gendannelseskilder. Kategorien skelner bl.a. samme/gammel-ny kilde,
  leverandørtype, modelkørsel og om bølgeværdierne er forskellige.
- Diagnosen vælger eller ændrer ingen vejrdata. RavScores låste modelbundle,
  kildeprioritet, historik, scoreformel og selve stopkontrollen er uændrede.
  Tallene er kandidater, ikke bevis for præcis hvilket par der stoppede.
- Normalkørsel `36625547109` på 4.0.512 gemte krypteret fremdrift, men
  stoppede i `RAVSCORE_RECOVERY_REPLAY_CONFLICT` for bølger inden nyt
  produktionsartifact/CAS/R2/Pages. Ekstern cron er pauset for at undgå
  endnu en lang kørsel med samme systemiske fejl. PR #480 blev merged
  som main `75c01656` efter grøn exact-head source-CI `36644336295`;
  vejrmæssigt livebevis og faktisk rodårsag afventer.

## 4.0.512 – sikre årsagskoder for DMI-gendannelse

- Når den krypterede DMI-fremdrift ikke kan flettes med den beskyttede
  produktionscache, rapporteres nu en fast kode for filrolle og trin
  (læsning, fletning eller gemning). Stier, payloads og fejltekst
  offentliggøres ikke. Gamle gyldige data forbliver beskyttet.
- Dette er diagnostik, ikke en dokumenteret rettelse af det DMI-tabte
  fremskridt i run `36596877513`. Ingen leverandørprioritet,
  vejrværdi, score eller normal scheduler ændres. Først et nyt
  normalrun kan påvise den konkrete årsag og en senere dataeffekt.
- 4.0.511's rene UI-PR #478 bestod exact-head kilde-CI og blev
  merged på main `86b4528d`; offentlig UI-verifikation afventer
  næste ordinære Pages-deploy.

## 4.0.511 – tydeligere historikadvarsel og farvet engelsk flag

- Kun visning ændres: ved 48/48 bekræftede strøm-timer forklarer
  advarslen den længere ufuldstændige bølgehistorik i stedet for
  at hævde, at de 48 strøm-timer mangler. Delscoreforklaringer
  knyttes til den vejrtype, der faktisk har en historikgrund.
- Et vist muligt spænd som 92–92 udelades; et reelt spænd som
  71–78 vises stadig. RavScores beregning og rå usikkerhedsgrænser
  er uændrede. Rødt/hvidt/blåt flag vises på forside, Om og Grundbog.
- 4.0.510 blev efter den oprindelige kandidattekst nedenfor
  kildekontrolleret, merged og produktionsverificeret i normalrun
  `36596877513`. Ny offentlig target 29/9 16 UTC har
  370.007/397.070 femfeltspar; på 110 identiske timer kom
  +6.526 uden tab. Vandstand gav +0 og kræver særskilt analyse.

## 4.0.510 – Feggesund-forhåndskontrol på samme beskyttede vejrgrundlag

Se [CHANGELOG-4.0.510.md](CHANGELOG-4.0.510.md). Den oprindelige
kandidat fulgte det fejlede run `36567354134`; exact-head CI, merge
og efterfølgende normalrun `36596877513` har nu bevist fuld
validering, 354/354 Feggesund-bølgedeltimer, R2 og offentligt deploy.

## 4.0.509 – første offentlige normalrun (2026-09-29)

- Det eksternt startede run `36478379298` gennemførte tre
  leverandører, cache, no-loss, fuld validering/releasegate,
  Supabase-CAS, privat R2 og Pages. Offentlig version og dataset
  `rr-20260928215954-210` er kontrolleret direkte.
- På samme 114 timer og 673 dele steg gyldige vind-, bølge-,
  havstrøms-, vandstands- og temperaturpar med henholdsvis
  2.791, 0, 72, 5.580 og 3.880; nul gyldige par gik tabt.
  Hele 118-timerspakken har 357.307/397.070 femfeltspar.
- Tre zoner har endnu kun 20/20/46 scoretimer, og syv LF-zoner
  kun 67/118 vandstandstimer. Rettelsens tilsigtede sen-LF-
  dækning er ikke bevist; ingen ny kilde-/scorekode er ændret.

## 4.0.509 – ens DMI-prioritet og fair LF-restkø (merged, 2026-09-28)

- To normale kørsler viste kronologiske LF-forsøg, mens offentlig
  Limfjordsvandstand fortsat sluttede efter prognosetime 70.
  Omplanlægningen af den resterende DMI-kø mistede prioritet mellem
  faktiske vandstandshuller og allerede dækkede havstrømsopgraderinger;
  den flyttede desuden rotationspivot efter hvert forsøg.
- Begge planlægningssteder bruger nu samme komponentprioriteter og
  turens uændrede indgangscursor. Den gemte cursor opdateres fortsat
  ved faktiske forsøg til næste kørsel. Måltesten dækker begge brister
  og produktionskald. Ingen ændring af U/V-lag, kildeaccept,
  vandstandsinterpolation, score eller no-loss. Exact-head CI
  `36476446904` og merge `9fcd996f` er gennemført; levende
  DMI-/deploybevis afventer. Se DEC-0261.
- Offentlig 4.0.508 efter `36450204193`: 352.513/397.070 gyldige
  femfeltspar på target 28/9 kl. 16 UTC. Tre tidligere tomme zoner
  har delvise scorer, ikke fuld prognose. Den eksterne firetimersplan
  er aktiv; der startes ingen ekstra eller overlappende kørsel.

## 4.0.508 – årsag til DMI-afvisning kan måles (lokal, 2026-09-28)

- Den seneste fulde vejrkørsel leverede prognose, men afviste seks
  genbrugte DMI DKSS-timefiler med en generisk proveniensbesked.
  Tidligere behandling af samme officielle filer lykkedes; den
  præcise afvisningsbetingelse er ikke bevist.
- Sikker fejllog skelner nu mellem tolv faste pre-commit-grunde.
  Datavalg, kildeprioritet, no-loss, rollback og cacheidentitet
  ændres ikke. 34 målrettede tests består; exact-head CI og
  faktisk DMI-bevis afventer.
- 4.0.507 er merged; eksternt cron-job er fortsat deaktiveret,
  indtil en faktisk test med særskilt IP-samtykke er gennemført.

## 4.0.507 – tre eksakte fastlåste legacy-kørsler (merged, 2026-09-28)

- Efter merge af 4.0.506 viste levende tørkørsel `36365055249`,
  at tre gamle, uændrede `queued`-poster fejlagtigt blokerede
  den eksterne firetimerskontrol. Kun deres eksakte identiteter
  undtages; alle nye eller ændrede ventende kørsler spærrer fortsat.
- Ingen vejrdata eller deploygate ændres. Live-test af en faktisk
  ekstern start afventer exact-head CI og sikker merge; se DEC-0260.

## 4.0.506 – ekstern firetimersplan (merged, 2026-09-28)

- GitHubs egen vejr-`schedule` fjernes efter ejerens beslutning;
  den ene eksisterende cron-job.org-post genbruges ved UTC-minut
  19 hver fjerde time, efter sikker aktivering.
- Eksternt intent dobbeltkontrollerer begge produktionsindgange
  og kan starte højst én normal `force=false`-kørsel pr. slot.
  En fejl i forrige slot spærrer ikke næste ordinære slot;
  samme forsøg genstartes ikke straks. Gammel hurtig vagt er slukket.
- Lokale tests er ikke bevis for ekstern levering eller korrekt
  vejr-/cache-/Pages-resultat; exact-head CI og livekontrol kræves.

## 4.0.505 – firetimers vejrkadence og fair reservekø (2026-09-28)

- Normal GitHub-plan ændres til hver fjerde time efter merge og
  aktivering. Alle produktioner deler fortsat én concurrencygruppe;
  den gamle separate watchdog åbnes ikke.
- Normalt Copernicus-budget bliver 25 minutter, cachebygning får
  80 minutter og buildjobbet 230. Kort bekræftelse og udvidet
  bootstrap beholder særskilte budgetter.
- Copernicus og Open-Meteo roterer én køposition pr. firetimersslot
  i stedet for UTC-time/kvartal, som ellers kunne springe mange
  grupper over permanent. DMI's eksisterende gemte forsøgsrotation
  beholdes. DMI's rapporterede EDR-tidsestimat følger nu 240-minutters
  kadencen, og den gamle DMI-workflowtest kontrollerer den aktuelle
  krypterede cachevej. Ingen score-, kildegyldigheds- eller geometriændring.
- Sidste fulde 4.0.504-run `36347957014` leverede 383.054/397.070
  vejrpar fordelt på fem typer. Tre zoner er helt uden score; den
  eksakte offentlige pakke viser ikke en fjerde. Effekten af de nye
  budgetter og rotation måles først i efterfølgende livekørsler.

## 4.0.504 – udvid intern DMI-PART-kapacitet (lokal, 2026-09-27)

- Fuldt normalrun `36331715231` stoppede efter tre leverandører i
  DMI's interne PART-timepakning. Krypteret hente-fremdrift blev
  gemt; privat slutpakke og deploy skete ikke.
- Rå samlegrænse hævet fra 512 MiB til 2 GiB, gzipgrænse fra
  96 til 160 MiB, krypteret checkpointgrænse fra 256 til 384 MiB.
  Rå og komprimeret stop får hver sin sikre kode og summerede mål.
- Dette ændrer ikke vejrprioritet, score eller offentlig kontrakt.
  Kapacitet, gemning og levering kræver exact-head CI og en kort
  livefortsættelse fra den gemte fremdrift; fuld dækning er åben.

## 4.0.503 – bevar DMI's dokumenterede vejrtime gennem næste kørsel (2026-09-27)

- Helhedsgennemgang fandt også, at en afvist kørsel før DMI kunne
  udgive et misvisende nyt krypteret checkpoint-id. Det kræver nu
  et faktisk forsøgt DMI-trin. Store streamede DMI-input kan rummes
  inden for den fortsat samlede pakkegrænse, og ufølsomme faste
  fejlkoder erstatter den uklare gemmefejl. Den gamle fulde kørsels
  præcise gemmeårsag er ikke bevist; ny livekontrol kræves.

- Kort 4.0.502-run `36312278335` blev stoppet ved 68 tidligere
  gyldige vandtemperaturpar på 34 kystdele og to timer. Vind,
  bølger, havstrøm og vandstand tabte nul i netop den sammenligning.
  Den gamle offentlige 4.0.500-prognose blev stående; krypteret
  hentefremdrift er gemt, men ingen ny slutpakke/CAS/R2/Pages.
- DMI's dokumenterede timer gemmes nu pr. kystdel i den private
  DMI-cache på tværs af normale runs. Hver af fem vejrfamilier
  udvælges selvstændigt, og ændret prøvepunkt kan ikke arve data.
  Den kendte 4.0.500-forgænger får en engangsbro fra den eksakte
  beskyttede tidligere native DMI-cache, uden gammel scorestate.
- Lokale tests dækker flere generationer, alle fem vejrfamilier,
  pakkeintegritet, punktændring og eksakt donor. Dette ændrer ikke
  scoreformel, offentlig datakontrakt eller leverandørprioritet.
  Exact-head CI, merge og rigtig kort normal bekræftelse mangler;
  fuld vejrdækning er ikke bevist.

## 4.0.502 – bevar vejr- og scorezoners uafhængige rækkefølge (lokal, 2026-09-27)

- Kort produktionsrun `36306037218` målte, at de private zonetimer blev
  pakket fra 421.904.065 rå byte til 12.010.732 gzip-byte. Den færdige
  private `conditions.json` var 52.370.498 byte mod V8-grænsen
  535.822.312 byte. 4.0.501's størrelsesrettelse virker dermed på denne
  virkelige pakke; det er ikke et bevis for komplet vejrdækning.
- Runnet stoppede senere ved genopbygning af offentlig prognose, før
  ny R2-/Pages-publicering. Den krypterede hente-fremdrift blev gemt som
  `weather-private-progress-encrypted-v2-Linux-main-36306037218-1`.
- Privat pakning og udpakning bevarer nu vejr- og scorezonernes
  selvstændige rækkefølge. En prøve med bevidst forskellig rækkefølge
  beviser uændret offentlig detaljer-hash; fejlen i det faktiske run
  havde kun en generel kode, så den præcise mismatch-type er ikke
  dokumenteret. En udvidelse af fejlteksten er fravalgt her, fordi den
  ville ændre den låste score-/public-kontrakt og afvise cachegenbrug.
- Ingen scoreformel, leverandørprioritet, vejrkomponent eller offentlig
  datakontrakt er ændret. Exact-head CI, merge og en kort normal
  bekræftelse med gemt fremdrift mangler.

## 4.0.501 – tabsfri privat zonehistorik til fuld vejropfyldning (PR, 2026-09-27)

- Kort 4.0.500-run `36288805313` blev offentligt leveret. Første fulde
  run `36293202251` nåede vejr- og scorebygning, men privat
  `conditions.json` blev for stor til V8's enkeltstrengsgrænse;
  ingen ny slutpakke eller Pages blev leveret.
- Begge store private zone-timeserier pakkes tabsfrit med bundne
  byteantal og SHA-256 og udpakkes ved aktive læsere. ABI v2 har
  kun en eksakt 4.0.500-v1-forgænger. Offentlig timeprojektion,
  model og kildeprioritet ændres ikke.
- 210×118 femfeltsrækker, ti cachegenerationer og fejl i marker/
  hash testes lokalt. Målt 490,8 MB ældre privat fil og dokumenteret
  cirka 631 MB groft fuldskøn kræver mindst cirka 95 MB besparelse;
  faktisk komprimering og slutdækning kræver produktionsbevis.
- PR-kildekontrol afslørede en ældre fejl, hvor Python-testen for
  Copernicus blev startet med Node. Runner-bindingen er rettet til
  Python og selve testen bestod målrettet. Vandstandens sidste døgn
  og leverandørandele er fortsat åbne.

## 4.0.500 – behold ældre gyldige DMI-timer i normal vejrhentning (lokal, 2026-09-27)

- 4.0.499 er offentligt leveret. Næste normale run `36278712741`
  byggede ny prognose, men stoppede korrekt, fordi 529 tidligere
  gyldige vandtemperaturværdier ville blive tomme på samme kystdel og
  time. Vind, bølger, havstrøm og vandstand mistede ingen gyldige
  værdier i sammenligningen. Hente-fremdriften blev gemt krypteret;
  en ny privat slutpakke/R2/Pages blev ikke leveret.
- PART-plan og scorebygning genskaber nu den beskyttede forrige DMI-
  generations verificerede timer, før en nyere DMI-generation vælges
  pr. vejrtype. Nyt gyldigt vinder; et hul kan ikke slette en gammel
  gyldig værdi for samme sted og time. Nye prøvepunkter arver ikke
  gamle punkters data, og gamle planlægningsmarkører importeres ikke.
- Måltests dækker alle fem vejrfamilier gennem ti sparse generationer
  samt faktisk DMI-run-seam og normal runtime-wiring. Produktion,
  Copernicus' nul optagelse, rester og Free-kvoter er endnu ikke
  afklaret af lokale tests.
- En ældre test forventede fejlagtigt, at en ældre DMI-model med et
  nærmere gridpunkt slog en nyere gyldig DMI-model. Testen følger nu
  nyere-model-først med afstand/dybde som valg inden for samme run.
  Den historiske DEC-0122-engangsundtagelse er eksplicit lukket i
  runtime og releasekontrol; mekanisk versionsløft kan ikke åbne den.

## 4.0.498 – eksakt central checkpointovergang (historisk, 2026-09-26)

- Backendbindingen er livegrøn; kort normalrun `36252591071` gemte
  hente-fremdrift, men stoppede ved central CAS før R2/Pages.
- Den gamle schema-5-række kan nu kun være forgænger, hvis dens
  fulde SHA-256 matcher det skrivefrit verificerede fingeraftryk.
  Ny payloadvalidator, CAS og den tidligere schema-4-bro bevares.
- Exact-head CI, merge, live migration og næste korte levering
  mangler; scoreformel og vejrprioritet er uændrede.

## 4.0.497 – opdater backend uden at røre det beskyttede vejrpar (historisk, 2026-09-26)

- 4.0.496/PR #459 blev merged efter grøn kildekontrol. Code-only-run
  `36250874394` stoppede med vilje før eksterne ændringer, fordi et
  privat genbyg ville forstyrre det bevarede 11Z/15Z-cachepar.
- Den eksisterende vejrfri bindingskørsel leverer nu også den præcise
  assistant Edge-funktion efter database-readback og en ny main-kontrol.
  Den afslutter med live kontrol af modelbinding og backend-readiness.
- Ingen vejrdata, scoreformel, offentlig prognose eller Pages ændres af
  denne vej. Kilde-CI, live backendlevering og kort normalrun mangler
  endnu; R2-ny skrivning og komplet cache er ikke bevist.

## 4.0.496 – luk testmangel og lever aktuel Edge-binding (historisk, 2026-09-26)

- Kort normalrun `36244956035` nåede vejrleverandører og cache,
  gemte krypteret fremdrift, men stoppede før R2-produktionspakke
  og Pages: én vandstandstest manglede en fixture, og live assistant
  Edge bar en ældre modelbundle-hash.
- Den manglende fixture er tilføjet; begge berørte vandstandstests
  kører nu i kildekontrollen, så samme testfejl ikke først opdages
  efter lang vejrhentning. Den eksisterende providerfri code-only-
  levering var den daværende plan, men cacheparrets værn afviste den.
  4.0.497 bruger i stedet den vejrfri backendlevering.
- Vejr-, score- og prioriteringsregler er uændrede. R2-læsning og
  gemt fremskridt er bevist; ny R2-produktionsskrivning, Pages,
  fuld dækning og Supabase/R2 Free er ikke bevist endnu.

## 4.0.495 – brug låst prognosetime ved samling af gemte vejrkilder (historisk, 2026-09-26)

- Den korte 4.0.494-kørsel `36242754220` gendannede R2-parret og
  krypteret fremdrift, men stoppede i 11Z/15Z-samleren før
  leverandørarbejde, ny R2-gemning og Pages.
- Samleren brugte fejlagtigt den faktiske byggetid som heltime.
  Nu sammenlignes den låste prognosetime, og regressionstesten
  bruger realistiske byggetider med minutter.
- Fremtidige stop i samme samler rapporterer en fast, privatdatafri
  fasekode. Ingen scoreformel, leverandørprioritet, geometri eller
  vejrvaliditet er ændret.
- R2 viste fortsat 199,96 MB/$0; Supabase viste 0,20 GB cachet og
  0,003 GB øvrig egress i ny periode. Free kræver mere driftsbevis.
  Ny R2-skrivning, offentlig deploy og fem vejrfamiliers nul tab
  afventer én kort virkelig bekræftelse.

## 4.0.494 – bevar vejrkilder gennem afbrudte og almindelige kørsler (lokal, 2026-09-26)

- Genvalider 15Z's privat forseglede DMI-, Copernicus- og
  Open-Meteo-originaler og foren dem med 11Z og den gemte
  krypterede fremdrift. Kopiér ikke offentlig score eller vejr-JSON,
  og overtag ikke gamle schedulerpositioner.
- Saml de separate verificerede havstrømsdonorbanker ved normal
  progress-restore i stedet for at overskrive dem med en tyndere
  fejl-kørsels snapshot. Nyere verificerede 15Z-input får forrang
  i den ekstraordinære 11Z/15Z-samling.
- Ved to kørsler for samme time bevares gyldig scorehistorik for
  hver vejrtype, når et nyt felt er tomt. En nyere gyldig værdi
  erstatter den gamle; retning, trend og strømverifikation følger
  deres eget fysiske felt og blandes ikke med en anden hentning.
  Samme UTC-time genkendes med og uden `.000Z`.
- Målrettede DMI-/sourcepack-/R2-kontroller er grønne. De 34
  historiske temperaturfelter, faktisk R2-produktion, offentlig
  tabsfrihed, fem vejrtypers slutdækning og Supabase Free-budget
  kræver stadig livebevis; ingen score- eller kildeprioritetsregel
  ændres.

## 4.0.493 – samlet leverandørrotation og bevaret fremdrift (2026-09-26)

- Kort DMI-bekræftelse tæller ikke længere som en lang genopfyldning.
  Fjern kun tidligere falske markører med præcist tids-/budgetbevis.
- Copernicus roterer huller og opgraderinger hver for sig og
  rapporterer begge gennemløb, også når forsøgstallene er ufuldstændige.
- Læs NWS 202511's dokumenterede bathymetri-/overflademaskeformater
  uden at tillade forkerte eksplicitte enheder eller dybe lag.
- Hent den bestilte krypterede cache direkte ved kort bekræftelse.
- Bevar verificerede DMI-prognose-/stationsinput i krypteret
  fremdrift uden ændring af modelbundet produktionsinventar.
- Scoreformel, leverandørprioritet, admininterpolation og eksisterende
  gemte datakontrakter bevares. Liveeffekt og fuld dækning afventer.

## 4.0.492 – genbrug gemt vejr uden tids- og unionsfejl (2026-09-26)

- Accepter workflowets eksakte UTC-time med eller uden `.000`;
  normalisér før cacheunion, uden at runde eller acceptere andre tider.
- Saml valgte Open-Meteo-poster efter originalvalidering i stedet for
  at genafspille hele overlappende svar. Gyldige eksisterende værdier
  bevares; ikke-valgte poster opfindes ikke som nye hullerstatninger.
- Hold operationel recovery uden for scorepakken: eksisterende model-,
  continuation- og krypteret baselinebinding er uændrede.
- Vis faste, sikre fejlårsager for unionstrinnet uden private detaljer.
- R2-migration og første restore er livebevist. Ny cachegemning/Pages
  og de tidligere 34 temperaturtab afventer kort normalbekræftelse.
- Permanente R2/Supabase-Free-krav består; dagens kvoteopgave er
  sprunget over efter ejeren, ikke generelt aflyst.

## 4.0.491 – privat cachelager i R2, stadig fail-closed (lokal, 2026-09-26)

Den store private produktionsruntime kan flyttes fra Supabase Storage
til en privat EU/Standard-bucket i Cloudflare R2. Supabase er fortsat
standard, indtil begge aktive cachegenerationer er kopieret og
verificeret; migrationen ændrer hverken pointer eller originaler.
R2 har snævert bucket-/objektloft, begrænset credential-scope,
anonym-læsebevis og genoptagelig byte-/SHA-læsning. Vejr- og
code-only-workflows samt den historiske restore-lukning følger
samme backend. En fejlet R2-gendannelse stopper før enhver ældre
"fortsæt uden cache"-gren. Score, leverandørprioritet, geometri og offentlige
prognosedata er ikke ændret. Supabase Pro er midlertidigt aktiv;
Free-retur kræver faktisk måling efter R2-skiftet. Local tests er
ikke bevis for live migration, GitHub-gate eller offentlig deploy.
4.0.490's separate komponentbevarende vejrrettelse er merged på
`main` som `66e0f1b5`, men mangler stadig bevis fra et normalt run.

## 4.0.489 – kort bekræftelse af gemt vejr-fremdrift (lokal, 2026-09-25)

Run `36153463393` gemte krypteret leverandørfremdrift, men den
færdige prognose blev afvist før privat produktionscache og Pages,
fordi 34 tidligere gyldige vandtemperaturpar ville blive tomme.
4.0.489 tillader kun en eksakt 11Z-bundet dekryptering af den gemte
fremdrift og kræver netop run `36153463393`, forsøg 1, før en kort
bekræftelseskørsel må hente nyt vejr. Den bruger afgrænsede DMI-,
Copernicus- og Open-Meteo-budgetter, men gennemfører stadig rigtig
scorebygning, tabsbeskyttelse, privat gemning og Pages, hvis data
består. Copernicus' faste genforsøgsårsag rapporteres tydeligere;
en kort tabsrapport kan vise de berørte offentlige kystdel-id'er.
Ingen scoreformel, geometri eller kildeprioritet ændres. Lokal
måltest er grøn; GitHub- og produktionsbevis afventer.
Første PR-kontrol fandt et forældet centralt workflowinterface.
De to nye valgfri inputs er nu registreret og videreført gennem
begge kaldere; automatisk drift har fortsat normale budgetter.
Ny exact-head-kontrol kræves.

## 4.0.488 – samlet cache- og vejrrecovery (lokal, 2026-09-25)

Efter en måling af begge gemte generationer vælges den verificerede
11Z-pakke som eneste private fortsættelse. Den nyere, men tyndere
15Z-pakke beholdes som separat tabsanker. På 92 endnu fremtidige
fælles timer har 11Z 72.520 gyldige feltpar, som 15Z tabte;
15Z har 3.238 gyldige par, som 11Z mangler. Almindelig vejrhentning
skal forsøge at genhente de sidste, og ingen ny privat pakke eller
offentlig prognose må udgives med tab mod nogen af originalerne.
En frisk/tom produktionscache og automatisk fuld fletning er ikke
valgt. Ulæselig privat DMI-candidate eller forecast-store stopper
fortsættelsen; gyldig nyere DMI-fremdrift bevares over en ældre
READY-donor. Copernicus' originalbevis, DMI's komponentvise
modelvalg, kildeprioritet og admin-valgt DMI-vandstandsrouting er
rettet lokalt og afventer faktisk normalrun-bevis.

PR #449's første exact-head-kørsel fandt, at de ændrede vejrvalgsfiler
også er del af de kryptografiske modelpakker. Begge pakkeidentiteter
og continuation-identiteten er nu regenereret, og append-only-migration
`20260925150000` fører dem ind i den aktuelle databinding uden at
ændre de anvendte historiske migrationer. Scoreformlen er fortsat
uændret. Målrettede binding-, migrations- og scorekontroller består;
en ny exact-head-kontrol og livekørsel afventer.

Den nye modelidentitet kræver også en eksplicit overgang fra de to
beskyttede vejrpakker. Den præcise gamle læser verificerer begge,
4.0.485-kilden kontrollerer og genbinder 11Z's scorehistorik uden at
ændre vejrmålinger, og 15Z bruges stadig kun som tabsanker. Det
gamle checkpoint indlæses ikke i denne ene overgang. En ny manuel
database-only installation af den seneste binding bevarer begge
private pakker urørte, før den almindelige vejrhentning starter.
Code-only deploy afvises, mens denne særlige 11Z/15Z-genopretning
afventer, så den komplette forgænger ikke bliver skubbet ud.

Intet er endnu merged eller online som 4.0.488. Cron forbliver
pauset. De tre gamle queued vejr-runs står fortsat i GitHub, men
deres egen tidlige main-SHA-kontrol afviser dem før beskyttet læsning
eller skrivning, hvis de vækkes på deres gamle commits.

Et grønt normalrun tabte gyldig data i alle fem vejrtyper, da
den tidligere fulde private cache blev afvist på grund af en for
bred kildekodehash. Normal drift kræver nu faktisk verificeret
cache; den eksakte sidst komplette forgænger kan gendannes, og
fremtidig kodevedligeholdelse bruger en eksplicit lagrings-ABI.
Før offentliggørelse stoppes gyldig-til-tom-tab på fælles
kystdele/timer i vind, bølger, strøm, vandstand og temperatur.
DMI's køretid vælges fra bevist fem-komponentdækning og giver
bred vandstandsmangel særskilt prioritet. Copernicus' senere
indhentning roterer i afgrænsede 24-timers segmenter. Den
godkendte Limfjord-fastholdelse, DMI-only-vandstand og scoremodel
er uændrede. Koden er lokal; livebevis afventer. Se DEC-0254.

## 4.0.486 – forståelige score- og prognoseforklaringer (2026-09-24)

Offentlige forklaringer på dansk, tysk og engelsk bruger nu almindeligt
sprog om strøm over tid, bølger, søgeforhold, historikhuller og bedste
tidspunkt. En indadgående strøm lige nu forklares særskilt fra
strømscoren over flere timer. Teksten er ikke forkortet på bekostning
af mening. Den oprindelige modelpræcise begrundelse kan fortsat åbnes
under tekniske detaljer. Modellen, vejrdata, geometri og de numeriske
scorer ændres ikke; bundlehash er fortsat `61ec5474…`. Release og
offentlig kontrol flyttes til 4.0.487, da næste normalrun
`36009816840` stoppede i bølgehistorikken. Den forrige `35993736090` gemte privat cache og
deployede 11:00 UTC-prognosen uden tabte gyldige felter på fælles mål.

## 4.0.485 – komponentvis DMI-marin time og korrekt rumlig audit (2026-09-24)

PR #447 er merged som `cc45e971` efter grøn exact-head `35991803426`.
Kode-only-run `35992546525` deployede uden ny vejrhentning. Én normal
vejrkørsel `35993736090` gennemførte på denne main med privat cache
og Pages. Eksakt 114×673-overlap viste nul gyldig→tom i alle fem
vejrtyper, herunder temperatur. Resterne er fortsat betydelige. Se
`CHANGELOG-4.0.485.md`.

## 4.0.482 – samme præcise cachebevis i begge restore-trin (2026-09-24)

4.0.481 kom på main, men run `35952076841` stoppede før vejrhentning:
den aktuelle 4.0.480-cache blev først godkendt og derefter afvist af
en anden, strengere hashkontrol. 4.0.482 lader kun denne eksakte,
manifest- og indholdsbundne forgænger passere også i andet trin.
Alle andre sikkerheds- og datakontroller består; DMI-/Copernicus-
fremgang kræver stadig en virkelig normalrun. Se `CHANGELOG-4.0.482.md`
og DEC-0252.

## 4.0.481 – rotér DMI's kritiske timer og giv Copernicus en krypteret kvalitetstur (2026-09-24)

4.0.480 er online uden tab af gamle gyldige værdier på fælles timer,
men fem vejrtype-rester består. DMI kan ikke længere begynde ved samme
første Limfjordstime i hvert nyt modelrun uden at give prognosens hale
en tur. Copernicus får bounded næste-run-forbedring af Open-Meteo-
dækkede par gennem samme krypterede private cache. Den eksakte
4.0.480-pakke kan genbruges med fuldt bevis. Lokal rettelse afventer
exact-head og produktion. Se `CHANGELOG-4.0.481.md` og DEC-0251.

## 4.0.480 – behold gyldige DMI-timer ved modelrunskift (2026-09-24)

Præcis sammenligning af de to seneste deployede vejrpakker afslørede
22 tabte havstrøm-, 41 vandstands- og 41 temperaturpositioner ved én
Limfjordstime. En gyldig DMI-kantværdi bruges nu inden for den gamle
tidsgrænse uden at blande modelruns. Den eksakte seneste private pakke
kan genbruges med fuldt integritetsbevis. Lokal måltest er grøn;
produktion afventer. Se `CHANGELOG-4.0.480.md` og DEC-0250.

## 4.0.479 – vejrcache og afgrænset Copernicus-fremgang (2026-09-23)

Run `35903476784` viste afvist privat forgængercache, nul nye
Copernicus-par efter ét langt kald og timeout ved beskyttet checkpoint.
Den eksakte cacheovergang, 24-timers Copernicus-segmenter og en snæver
30-sekunders checkpointgrænse er rettet lokalt. Se
`CHANGELOG-4.0.479.md` og DEC-0249; livebevis afventer.

## 4.0.464 – samlet rebind af public-hour-pakken (2026-09-22)

Run `35767690294` livebeviste canonical targetrettelsen og kom gennem restore,
rebind, offentlig genopbygning, runtimeaudit, privat bundle og Pages-preflight.
Den sidste protected-publicering afviste derefter den med vilje genbundne
`public-hour-delivery.pack`, fordi dens successor-kontrol stadig antog, at kun
`conditions.json` måtte ændre sig. Migrationsrapporten er nu schema 2 og
binder pakkens eksakte byteantal/hash. Protected-publicering tillader kun den
matchende afledte pakke sammen med conditions ved modelmigration; alle øvrige
private filer, contract-only-rebind og forkerte digests forbliver afvist.

Saved-weather-run `35763572487` livebeviste først, at den nyere centrale
generation nu passerer aldersklassifikationen. Det efterfølgende protected-
runtime-led afviste derefter workflowets omskrivning af canonical
`2026-09-21T19:00:00.000Z` til den tidsmæssigt identiske, men tekstligt
anderledes `2026-09-21T19:00:00Z`. Workflowet bevarer nu descriptorens
canonical streng uændret, regressionen forbyder omskrivningen, og bindingen
registrerer canonical UTC som en del af runtime-identiteten. Ingen vejrdata,
score eller provideradfærd ændres.

Code-only-run `35749000940` viste, at den bounded migreringswriter fra 4.0.463
nu kom igennem. Den næste kontrol afviste derefter den bevarede 118-timerspakke:
startprognosens digest var stadig beregnet med forgængerens modelbinding.

4.0.464 rebinder derfor den komplette private public-hour-pakke som ét
atomisk artefakt ved modelhash-migration: hver timefil, dens delivery-binding,
details-digest, startprognose, manifest og alle rå/komprimerede SHA-256-værdier
opdateres samlet. Målinger og vejrindhold ændres ikke. En måltest materialiserer
den nye pakke igen og kontrollerer alle bindinger.

Ingen providerkald, scoreformel, geometri, prioritet eller MISSING-regel
ændres. Næste trin er exact-head sourcegate, PR/merge og en ny providerfri
code-only-kørsel.

4.0.464 indeholder også det append-only migrationsled
`20260922170000_integrated_model_binding_successor.sql`. PR-gaten viste, at
den nye runtimekode ændrede den transitive modelpakke, mens den tidligere
historiske migration stadig bandt `dafee019…`. Den gamle migration er bevaret
urørt; successor-migrationen gør `2c26b855…` til den aktuelle integrerede
modelbundlebinding i checkpoint-CAS, schema, installer og release/readback.

Den første providerfri main-kørsel `35754548745` kom derefter gennem
migration, database-readback, predecessor-restore og importkontrol. Den
stoppede i pakkens eksakte metadataændringsliste, fordi `rawBytes` med rette
havde samme tal før og efter en hash-/bindingsændring af samme længde. Listen
registrerer nu kun metadatafelter, hvis deres faktiske værdi er ændret;
details-, startprognose- og pakkehash skal fortsat beviseligt skifte. Hele
public-hour-identiteten er samtidig tilføjet som én post i det additive
bindingregister. Der er ikke startet providerkald eller ændret vejrdata.

Den næste providerfri kørsel `35757878823` livebeviste hele rebindningen og
den atomiske private installation. Det efterfølgende offentlige rebuild blev
dræbt ved Nodes standardheap omkring 4 GiB, før artifact eller deploy. Samme
210/673/118-produktionsform bruger allerede en afgrænset 8 GiB heap i den
normale vejrkørsel. Code-only-jobbet arver nu den samme ramme på jobniveau,
så også efterfølgende Node-bundle- og sealingtrin er dækket. Ingen
datakontrakt eller provideradfærd er ændret.

Run `35759861916` beviste derefter også 8 GiB-rebuild, runtimeaudit, private
bundle og Pages-preflight. Dets gamle offentlige target blev korrekt afvist
som regression mod en nyere central generation. Saved-weather-run
`35761693070` valgte denne nyere generation, men afslørede en gammel
`status=FRESH`-grep, som stred mod DEC-0119: klassifikatorens
`STALE_TARGET_VALID` er horizon-gyldig og må kun advare. Workflowet accepterer
nu begge gyldige statusser, mens fremtidig/udløbet horizon, monotoni,
source-forgænger, completeness, privacy og bindinger forbliver hårde. Den
centrale pointer er registreret som `runtime.protectedCurrentIdentity`.

## 4.0.463 – bounded skrivning i post-cutover-migreringen (2026-09-22)

Code-only-run `35746937526` viste, at 4.0.462 korrekt fjernede det store
strengbyggeri fra lighedskontrollen, men migreringen derefter stadig skrev den
samlede `conditions.json` med `JSON.stringify(value, null, 2)`. Den samme V8-
grænse udløste derfor igen `Invalid string length` før nogen provider eller
public deploy blev startet.

4.0.463 bruger nu den eksisterende bounded, kompakte og atomiske JSON-writer i
selve migreringsfunktionen og hasher filen efter skrivning. En målrettet test
skriver den fulde 673-dele × 118-timers form uden at bygge en forventet samlet
streng. Bindingregisteret og den tidligere iterative sammenligning er uændret.

Ingen vejrdata, scoreformel, prioritet, geometri eller fallbackregel ændres.
Næste trin er exact-head sourcegate, PR/merge og én ny providerfri code-only-
kørsel; vejrleverandører startes først efter grøn migration/readback.

## 4.0.461 – bind migration til valgt protected generation (2026-09-22)

Code-only-run `35740940791` viste, at pointerens current-generation var
`19:00`, mens restore korrekt valgte previous-generationen `16:00` til det
offentlige mål. Migrationen sammenlignede fejlagtigt med current-descriptoren.
4.0.461 bruger en målbaseret descriptor, så source-archive, restore-manifest
og migration altid identificerer samme generation. Ingen providerkald eller
vejrdata ændres. Se `CHANGELOG-4.0.461.md`.

## 4.0.460 – synlig predecessor-identitetsmismatch (2026-09-22)

Code-only-run `35738220142` kom gennem source, migration, readback, restore og
importkontrol, men stoppede i predecessor-genbindingen med en generisk
identitetsfejl. 4.0.460 tilføjer en begrænset feltdiagnose for de seks flade
identitetsfelter, mens den fail-closed kontrol er uændret. Ingen vejrkørsel,
cache eller public artifact ændres. Se `CHANGELOG-4.0.460.md`.

## 4.0.459 – Komplet predecessor-manifestidentitet (2026-09-22)

Code-only-run `35734072736` brugte den korrekte predecessor-source, men den
fail-closed manifestkontrol fandt, at den faste identitet manglede
`productionReferenceAt` og `generatedAt`. 4.0.459 tilføjer de verificerede
tider fra `rr-20260921170645-210`; ingen data eller model ændres. Se
`DEC-0236` og `CHANGELOG-4.0.459.md`.

## 4.0.458 – Neutral predecessor-workspace i code-only workflow (2026-09-22)

Code-only-run `35732235540` stoppede korrekt, fordi workflowet stadig havde en
historisk SHA i predecessor-arbejdsstien, selv om den levende runtime-pointer
leverede en anden forgænger. 4.0.458 gør stien neutral og lader kun den
validerede descriptor bestemme source-indholdet. Se `DEC-0235` og
`CHANGELOG-4.0.458.md`.

## 4.0.457 – Genbinding af den faktiske beskyttede runtime (2026-09-22)

- Opdater den faste predecessor-identitet til den runtime, som den centrale
  protected-runtime-pointer faktisk leverer: `a6d89798…` /
  `rr-20260921170645-210`.
- Medtag den korrekte integrated-/Candidate G-binding og contract-hashes, så
  code-only kan genbruge den gemte runtime uden at acceptere ukendte forgængere.
- Ingen ændring af score, vejrdata, cache, fallback, MISSING-semantik eller
  historiske migrationsfiler. Se `CHANGELOG-4.0.457.md`.

## 4.0.456 – Korrekt checkpoint-readback efter append-only repair (2026-09-22)

- Ret readback-kilden for checkpoint-CAS: trip-politikken læses fortsat fra
  den seneste fulde binding, mens checkpoint-kontrakten læses fra den nye
  append-only successor `20260922100000`, som faktisk genindsætter den.
- Forhindr, at en korrekt deployet database afvises som hashdrift, fordi
  readbacken sammenligner med den forkerte historiske migrationsfil.
- Ingen ændring af score, vejrdata, cache, fallback, MISSING-semantik eller
  historiske migrationsfiler. Se `CHANGELOG-4.0.456.md`.

## 4.0.455 – Selvstændig backend-forhåndskontrol og robust vejrkæde (2026-09-22)

- Tilføj append-only repair-migration for den dokumenterede Supabase-drift i
  de tre integrerede trip-policy-funktioner. Historikken ændres ikke, og den
  forventede policy-hash er uændret.
- Kør backend-readback før leverandørhentning, så en kørsel ikke bruger lang
  tid på DMI/Copernicus/Open-Meteo, hvis den ikke kan afsluttes korrekt.
- Bring migrationsplan, gates og code-only-plan i samme rækkefølge.
- Opdater forældede statiske UI-kontroller og adskil statisk manifest fra den
  dynamiske leveringsoversigt, så en kendt falsk rød kontrol ikke stopper en
  ellers gyldig kørsel.
- Gør driftsmålet eksplicit: GitHub/cron skal kunne køre hele kæden uden Codex
  som overvågning eller manuel reparation.

Se `CHANGELOG-4.0.455.md`.

## 4.0.452 – Node-hukommelse til normal cachebygning (2026-09-22)

Run `35662538047` nåede leverandørkæden og komponent-runtime, men
`Update central weather cache` blev afsluttet af Node/V8's cirka 4 GB
heapgrænse under den integrerede runtimeforsegling. Den krypterede private
vejr-fremgang blev gemt, og en midlertidig DMI 429 blev håndteret af fallback.
4.0.452 sætter derfor kun cachetrinnets `NODE_OPTIONS` til 8192 MB og har en
målrettet workflow-regression. Næste normale kørsel skal genbruge fremgangen
og bevise resten af kæden. Se `CHANGELOG-4.0.452.md`.

## 4.0.451 – officielle DMI-revisioner i recovery (2026-09-21)

- Recovery genbruger DMI-vælgerens bevis for alle ændrede native endepunkter
  ved samme modelRun. Nyeste beviste revision vinder i det kendte kildepar.
- Kildenavne alene accepteres ikke som bevis. Årsagen til produktionskonflikten
  i `35567119842` er fortsat ikke bevist; se `CHANGELOG-4.0.451.md`.
- Normal integreret vedligeholdelse opdaterer nu det beskyttede readiness-
  dokument til den eksakte aktuelle main-head efter gennemført model-,
  database- og Edge-kontrol. Det forhindrer, at en ny vejrkørsel afvises i
  deploy, fordi markøren stadig peger på den foregående commit. En reel
  binding-/backendfejl er fortsat blokerende.
- Hver normal kørsel beskriver og gendanner først den senest beskyttede
  runtime fra den foregående kørsel. Først derefter bygges næste generation,
  og den atomiske protected-runtime-pointer flytter den gamle `current` til
  `previous`. Det gør fortsættelsen eksplicit og forhindrer uafhængige,
  forældede cachekæder.

## 4.0.439 – den genkendte forgænger tilpasses før installation (2026-09-20)

- 4.0.438 bestod exact-head `35471789111`, blev merged via PR #383 som
  `2fbfe3b2` og fik den nye backendbinding anvendt i `35472148224`.
- Normalrun `35472299635` gennemførte leverandørkæden og byggede 673/673
  scoreklare aktuelle kystdele, men stoppede før score-runtime og deploy.
- Runnet fandt og gendannede den eksakte gamle private runtime korrekt, men
  udførte ikke den allerede eksisterende kontrollerede tilpasning af dens
  modelbundlemærke. Alle 673 gyldige fortsættelser bar derfor forgængerens
  hash og blev afvist af 4.0.438-læseren.
- 4.0.439 fører kun den eksakt validerede bounded-conditions-forgænger gennem
  den hærdede migrering før installation. Målinger og Candidate G-state
  bevares uændret; ukendt source, binding, kontrakt, inventar eller datafejl
  stopper fortsat.
- Den historiske bølgeovergang køres nu kun for sin egen overgangstype.
  RavScore, leverandørprioritet, vandstandsregel, vejrdata og geometri er
  uændret. Se `CHANGELOG-4.0.439.md` og DEC-0217's 4.0.439-tillæg.

## 4.0.438 – public timer bevares i en privat leveringspakke (2026-09-19)

- Normalrun `35463989289` på main `65bda6a9` gennemførte DMI, Copernicus,
  Open-Meteo og scorebygning med vind/bølger/brugbar strøm/score 673/673.
- Det sidste stop var stadig den monolitiske private conditions: streaming
  kunne ikke hjælpe de senere læsere, der skal parse hele filen samlet.
- De eksakte 118 public timefiler pakkes nu privat, gzip-komprimeret,
  hashbundet og størrelsesbegrænset; conditions fjerner kun deres dobbelte
  `parts[*].hourly`-kopi.
- Conditions og pakke installeres atomisk, og publicering genskaber de samme
  timefiler byte-for-byte. Strømproveniens færdiggøres før forsegling.
- Startsidens færdigberegnede nationale ranking hashbindes også, så den ikke
  bliver tom ved restore af den kompakte conditions.
- Faktisk audit: 203.510.947 rå bytes → 9.331.534 pakkede bytes.
- Eksakt forgængerovergang, privat fuldruntime og append-only migration
  `20260919231000_public_hour_delivery_binding.sql` er opdateret.
- Ingen scoreformel, kildeprioritet, vandstandsregel eller geometri ændres.
  Se CHANGELOG-4.0.438.md og DEC-0217.

## 4.0.437 – workflowets hele UTC-time accepteres i overgangen (2026-09-19)

- 4.0.436 bestod exact-head `35462534974`, PR #381 og merge `0d72ce41`.
- Normalrun `35462863128` stoppede før alle providers, fordi den nye
  overgangskontrol kun accepterede `.000Z`, mens workflowet korrekt leverer
  samme hele UTC-time som `...:00Z`.
- Begge eksakte overgangsveje accepterer nu kun de to ækvivalente heltime-
  former, normaliserer til `.000Z` og afviser fortsat andre tidsformer.
- Engangsovergangen er flyttet til exact release 4.0.437 uden ændring af dens
  faste source-, bundle-, binding-, 210/673- eller hashkrav. Se
  CHANGELOG-4.0.437.md og DEC-0216.

## 4.0.436 – stor privat conditions skrives uden én kæmpestreng (2026-09-19)

- 4.0.435 bestod exact-head `35457292220`, PR #380 og merge `725068be`.
- Normalrun `35457642258` gennemførte DMI, Copernicus, Open-Meteo og
  DMI-first-samling. Produktionssporet viste gyldigt vindpar og beregnelig
  vade-/strandscore på alle 673 kystdele.
- Runnet stoppede bagefter ved `JSON.stringify(output)` med
  `RangeError: Invalid string length`; krypteret fremgang blev gemt.
- 4.0.436 skriver den uændrede private JSON kompakt, løbende og atomisk under
  en parsebar grænse. Fejl bevarer den gamle gyldige fil, og størrelsesfordeling
  logges uden private værdier. Se CHANGELOG-4.0.436.md og DEC-0215.
- En eksakt engangsovergang gendanner den bundle, som den krypterede fremgang
  er bundet til, med dens egen godkendte reader. Det undgår blind genhentning;
  ukendt version, head, bundle, binding eller kontrakthash stopper fortsat.

## 4.0.435 – delvis DMI-fremgang kan genoptages (2026-09-19)

- 4.0.434 bestod exact-head `35453677623`, PR #379 og merge `d4e8844e`;
  providerfri `35454050404` deployede den integrerede kode uden providers.
- Første almindelige run `35456148104` stoppede før providerarbejde, fordi en
  gendannet delvis DMI-fil blev krævet strict READY før DMI-producenten.
- Normalworkflowet skelner nu mellem strict aktiv donor og resumérbar kandidat.
  Kun en valideret aktiv generation kan være fallback; en ikke-READY fil
  bevares som kandidat, som DMI kan fortsætte og senere forfremme efter de
  eksisterende READY- og registerkontroller.
- Ingen score-, geometri-, providerprioritets- eller datakomplethedslempelse.
  Lokal vind er fortsat 0/673 i senest publicerede runtime, indtil en almindelig
  kørsel produktionsbeviser fremgang. Se CHANGELOG-4.0.435.md og DEC-0214.

## 4.0.434 – pensioneret checkpoint blokerer ikke integreret drift (2026-09-19)

- 4.0.433 bestod exact-head `35451524450`, PR #378 og merge `b6afcdca`.
- Providerfri `35451791985` passerede den gamle auditblokering, men stoppede
  på et Candidate G-checkpoint, selv om Candidate G kun var measured warmup.
- Code-only og normal weather følger nu igen den eksisterende N/A-kontrakt:
  checkpoint-build/save/publish er eksplicit sprunget over under warmup, mens
  den integrerede private runtime fortsat gemmes og kontrolleres strengt.
- Ingen vejr-, score-, geometri- eller modelbundleændring. Se
  CHANGELOG-4.0.434.md og DEC-0213's 4.0.434-tillæg.

## 4.0.433 – afgrænset kodelevering før lokal vind genhentes (2026-09-19)

- Providerfri `35449470349` bestod restore, migration og 210/673-genbygning,
  men stoppede på seks følgefund fra manglende lokal kystdelsvind.
- Code-only må nu kun fortsætte ved det eksakte kendte fejlsæt, metadata-only,
  nul replay-/privacy-/continuationfejl og de observerede 420 manglende modes.
- Jobgrænsen er 60 minutter. Candidate G er pensioneret som produktionsvalg;
  RavRadar har kun den integrerede RavScore-model.
- Se CHANGELOG-4.0.433.md og DEC-0213. Normal weather/livebevis er åbent.

## 4.0.432 – komplet forgænger-restore før ny kørsel (2026-09-19)

- 4.0.431 bestod exact-head `35448032367`, PR #376 og merge `686ebec4`.
- Providerfri `35448284914` afsluttede central PENDING som ACTIVE31/profil73
  og anvendte/læste migration `20260919020000` tilbage uden providers/deploy.
- Det efterfølgende stop var en ufuldstændig historisk importlukning. Den
  aktuelle restore-wrapper får nu begge modeluafhængige hjælpefiler samlet,
  mens forgængerens modelkontrakt og bundleverifier bevares urørte.
- Eksakt 4.0.429-kilde kan importere lukningen lokalt. Source-testen
  klassificerer alle relative imports og afviser nye skjulte afhængigheder.
- Se CHANGELOG-4.0.432.md og DEC-0212. Vejrkædens livebevis er stadig åbent.

## 4.0.431 – historisk PENDING følger sit forseglede bevis (2026-09-19)

- 4.0.430 bestod exact-head `35446765316`, PR #375 og merge `f7c954fe`.
- Providerfri reentry `35447099504` verificerede det allerede offentlige
  target og backfillede holdbar source-/targetevidens, men stoppede før CAS,
  deploy og providers på to historiske kontraktkanter.
- Reentry kræver ikke længere, at en forseglet forgænger-readiness indeholder
  senere migrationer. En forseglet diagnostisk maintenance-audit accepteres
  kun med calibration=false og fortsat eksakte hashes, positive bounded
  fejltællere, 210/673, privacy, binding og warmup/historik.
- Se CHANGELOG-4.0.431.md og DEC-0211.

## 4.0.430 – samlet vejrkæde og holdbar automatisk fremgang (2026-09-19)

- DMI-plan/rotation, per-komponent databevaring, fuld CP/OM-reserve,
  DMI-first/96 timer, DMI-only-vandstand, PP1D-peak, H118–H120,
  historik/checkpoint, reentry/Pages og browser/current-hour er rettet samlet.
- Private providerfremskridt gemmes kun krypteret og kan fortsætte på en ren
  runner; gamle rå private cachewriters er fjernet eller permanent deaktiveret.
- Holdbar privat terminalevidens understøtter genoptagelse efter GitHubs
  14-dages artifactudløb. Supabase body-retry er afgrænset og idempotent.
- Kildegaten er reduceret til 24 direkte produktionskritiske kommandoer.
- Recovery-workflow og warmup-migration er bundet til releasekontrakt,
  bindingsfixture og releasegate.
- Koden blev merged som `f7c954fe` efter exact-head `35446765316`; providerfri
  central afslutning/deploy og almindelige produktionskørsler mangler fortsat
  som bevis for komplethed og selvkørende drift.
  Se CHANGELOG-4.0.430.md og DEC-0210.

## 4.0.429 – gemt vejr fortsætter og HARMONIE får reel tid (2026-09-19)

- 4.0.428 bestod exact-head `35416314162`, PR #373 og main `a2d03d95`.
- Normalrun `35416641052` gemte alle providercacher, men stoppede på gammel
  readiness. Providerfri `35419876748` afgrænsede den næste fejl til en for
  snæver saved-weather-auditregel.
- Saved-weather følger nu normaldriftens diagnostiske fortsættelse, mens alle
  privacy-, artifact-, main/target- og deploykrav bevares.
- HARMONIE får korrekt officiel STAC-/resumeidentitet og normal DMI hæves fra
  900 til 1.500 sekunder, så H0-forsøget kan starte uden at fjerne marine
  reserver. Se CHANGELOG-4.0.429.md og DEC-0209.

## 4.0.428 – H0-cooldown og diagnostisk deployfortsættelse (2026-09-19)

- 4.0.427 bestod exact-head `35410861514`, PR #372 og main `abf0274f`.
- Kritisk H0-vind fik ét afgrænset forsøg trods arvet cooldown, og historical
  maintenance kunne fortsætte med afgrænsede diagnostiske auditfund.
- Strømaudittens rapportreference blev rettet uden ændrede kriterier.
- De reelle datamangler var fortsat åbne. Se CHANGELOG-4.0.428.md og DEC-0208.

## 4.0.427 – aktuel strøm bevares og DMI lukker tidligste hul først (2026-09-19)

- 4.0.426 bestod exact-head `35404863947`, PR #371 og main `41a39bbc`.
- Normalrun `35405307261` byggede 673/673 scoreklare aktuelle strømdele, men
  en valgfri historik-/referencekontrol fik adapteren til kun at bevare de 56
  direkte DMI-dele. 4.0.427 adskiller disse tillidsdomæner uden at svække den
  operationelle closure.
- Kritisk HARMONIE spørger nu kun efter den låste produktionstime, og DKSS
  behandler reelle huller fra tidligste time fremad.
- Nyere privat produktion kan afløse en gyldig historisk modelbinding;
  samme-time-konflikt og tidsregression stopper fortsat.
- De 1.122 resterende par af 79.414 er fortsat ufuldstændige og skal lukkes i
  almindelig drift. Se CHANGELOG-4.0.427.md og DEC-0207.

## 4.0.426 – measured recovery ved reelt checkpointfravær (2026-09-19)

- 4.0.425 bestod exact-head `35403040711`, PR #370 og main `05892afc`.
- Normalrun `35403510608` beviste, at checkpointet ikke fandtes i hverken
  GitHub-cache eller Supabase, og stoppede før provider uden dataændring.
- Den allerede aktive `integrated-historical-maintenance` må nu bruge den
  eksisterende afgrænsede 48-timers measured recovery ved helt manglende fil.
- En eksisterende ugyldig, inkompatibel, fremtidig eller udløbet checkpointfil
  stopper stadig. Candidate G, cutover, retur og ukendte actions åbnes ikke.
- Scoremodel, vejrlogik, geometri, providerprioritet og rotation er uændrede.
  Se CHANGELOG-4.0.426.md og DEC-0206.

## 4.0.425 – historical maintenance fortsætter fra valideret checkpoint (2026-09-19)

- 4.0.424 bestod exact-head `35401458027`, PR #369 og main `0b4a08ec`.
- Normalrun `35401927838` stoppede før provider, fordi den korrekte midlertidige
  action var `integrated-historical-maintenance`, mens fallbacken kun kendte
  `integrated`.
- 4.0.425 fortsætter den historiske integrated-vedligeholdelse uden en gammel
  runtime kun efter fuld validering af et aktuelt 673-dels schema-6-checkpoint.
- Historical maintenance får ingen stateless cold start. Candidate G, cutover,
  retur og ukendte actions forbliver lukkede. Score, vejr, geometri,
  providerorden og rotation er uændrede. Se CHANGELOG-4.0.425.md og DEC-0206.

## 4.0.424 – aktiv integrated kan genopbygge gammel privat runtime (2026-09-19)

- 4.0.423 bestod exact-head `35400101123`, PR #368 og main `8718c1ec`.
- Backendrun `35400575522` installerede den nye binding og bestod Supabase, D1,
  Edge og readiness.
- Normalrun `35400832705` afviste de gamle runtime-generationer korrekt og
  stoppede før provider. 4.0.424 åbnede measured stateless recovery for exact
  `integrated`; normalrun `35401927838` viste bagefter den manglende historiske
  actionkant, som 4.0.425 retter.

## 4.0.422 – aktiv integrated source-repair føres sikkert gennem Pages (2026-09-18)

- 4.0.421-kørsel `35383989821` bestod hele providerfri byggejobbet, inklusive
  den eksakte audit og alle prewrite-/privacy-/artifactkontroller.
- Pages stoppede før deploy på en gammel antagelse om, at enhver source-repair
  skulle være historisk maintenance; den korrekte handling var `integrated`.
- 4.0.422 tillader begge gyldige integrerede tilstande og kræver stadig
  manifest-, source-seal-, 79/79- og evidensverifikation før deploy.
- Target og central afslutning forbliver strenge. Se CHANGELOG-4.0.422.md og DEC-0205.

## 4.0.421 – eksakt kendt audit fortsætter til de afgørende kontroller (2026-09-18)

- 4.0.420 bestod exact-head `35381401273`, PR #365 og merge `069de220`.
- Providerfri `35381918986` stoppede før skrivning og deploy på en audit, som
  er byte-identisk med begge audits fra den allerede offentlige kilde.
- 4.0.421 fortsætter kun ved det eksakte repair-id og tre ens fastlåste
  audithashes. Ukendt eller ændret diagnostik stopper stadig, og alle senere
  private-, privacy-, artifact-, Pages- og centrale kontroller bevares.
- Ingen vejrprovider eller cache ændres. Se CHANGELOG-4.0.421.md og DEC-0204.

## 4.0.420 – eksakt samling af komplet offentlig kilde og central status (2026-09-18)

- Normal weather `35374238410` gennemførte hele provider- og byggekæden,
  deployede og offentligt verificerede 210/673 med 79/79 browserfiler.
- Den sene centrale afslutning stoppede på gammel readiness-head; Pages er
  derfor foran central status, selv om model og implementering matcher.
- 4.0.420 accepterer kun den eksakte fastlåste central/offentlig-kombination
  og leverer målpakken providerfrit. Ukendt drift og enhver manglende fil
  afvises. Se CHANGELOG-4.0.420.md og DEC-0203.

## 4.0.419 – model-neutral privat runtimeombinding (2026-09-18)

- 4.0.418 bestod exact-head `35366221956`, PR #362 og main `9573264f`, men
  code-only stoppede før private writes og Pages.
- `35366953774` klassificerede korrekt en ren kontraktombinding; workflowet
  krævede bagefter fejlagtigt en ændret score.
- 4.0.419 fører transitionstypen gennem code-only og Pages. Ren ombinding
  kræver uændret vejr, score, geometri og tid samt nul providerkald.
- Kontrakthash-kontrollen bevares. Gemte providercacher genbruges efter den
  providerfri levering. Se CHANGELOG-4.0.419.md og DEC-0202.
- Produktionsbevis: exact-head `35370864611`, PR #363, main `1ec8358f` og
  providerfri code-only `35371475804` er grønne; Chrome viser 4.0.419.
- Et efterfølgende same-version driftstillæg åbner én almindelig weather via
  en særskilt manuel current-main-kø og de eksisterende reusable build- og
  Pages-workflows. Det gamle schedulerworkflow og dets tre fastlåste
  historiske køposter vækkes ikke. Ingen oneoff eller extended bootstrap.

## 4.0.418 – præcis offentlig vejrakse (2026-09-18)

- 4.0.417 er live gennem exact-head `35356064367`, PR #361, main `0890ed0e`
  og providerfri levering `35356645337`.
- Normalrun `35357557315` gemte fremgang fra alle providerled, men stoppede
  før publicering på én forskudt offentlig 118-timersakse.
- Hver zone bindes nu til produktionstimen +0..+117. Et ærligt lokalt hul
  bliver `MISSING` på den rigtige time og kan ikke forskyde resten.
- Providerorden, DMI-rotation, scoremodel og geometri er uændrede. Se
  CHANGELOG-4.0.418.md og DEC-0201.

## 4.0.417 – repareret state og viste scorer hænger sammen (2026-09-18)

- 4.0.416 bestod exact-head `35351272955`, PR #360 og main `496ba278`.
- Providerfri code-only `35351928923` reparerede 673/673 continuations uden
  måleændringer; replay blev grøn, men 156 aktuelle modes var ikke genberegnet.
- 4.0.417 genberegner mode, offentlig delscore og aktuel zonevinder samlet og
  stopper ved ændret tilgængelighed/historikkvalitet.
- En særskilt same-time-proof tillader scoreændringen, men kræver uændret vejr,
  tid, geometri og flowpunkter. Se CHANGELOG-4.0.417.md og DEC-0200.

## 4.0.416 – privat same-time-runtime kan bruge den kendte last-mile-reparation (2026-09-18)

- 4.0.415 bestod exact-head `35348220691`, PR #359 og main `3a705259`.
- Saved-weather `35349088863` beviste den rettede handlingskontrol, men havde
  ikke et target, som var nyere end offentlig 09:00.
- Samme-time code-only `35349313096` gendannede 4.0.410-runtime og stoppede,
  fordi den gamle validator afviste den kendte 673-dels last-mile-kant før den
  nyere deterministiske reparation.
- 4.0.416 tillader kun den aktuelle kanoniske last-mile-reparation og samler
  ens fejl i læsbare tællinger. Formel, modelbundle, vejr og geometri er
  uændrede. Se CHANGELOG-4.0.416.md og DEC-0199.

## 4.0.415 – gemt vejr gennem historisk integreret vedligeholdelse (2026-09-18)

- 4.0.414 bestod exact-head `35346135848`, blev merged gennem PR #358 som
  `f1f33c44`, og recovery `35346704791` samlede central version 24 med live.
- Saved-weather `35346790218` installerede den korrekte binding, men stoppede
  før private runtime, artifact og Pages på en for snæver handlingskontrol.
- 4.0.415 tillader både almindelig og historisk integreret vedligeholdelse i
  netop den providerfri fortsættelse; modelskift er stadig afvist.
- Allerede installeret migration genbruges sikkert. Vejr, score, geometri og
  kildeprioritet ændres ikke. Se CHANGELOG-4.0.415.md og DEC-0198.

## 4.0.414 – direkte bevis af same-binding-source (2026-09-18)

- 4.0.413 bestod exact-head `35343692557`, blev merged gennem PR #357 som
  `50216cd6`, og recovery `35344230599` bestod artifacts og frisk Pages.
- Recovery stoppede før CAS på et irrelevant første-cutover-transitionnavn;
  source-runnet viser normal integrated maintenance.
- 4.0.414 validerer alle materielle sourcefelter og maintenance-sealen direkte
  og samler afvigelser før skrivning. Target- og CAS-beviser er uændrede.
- Formel, vægte, cacheindhold, providerprioritet og geometri ændres ikke. Se
  CHANGELOG-4.0.414.md og DEC-0197.

## 4.0.410 – friske prognoser trods ikke-sikkerhedskritiske kontrolfund (2026-09-18)

- 4.0.409 er live gennem exact-head `35318809153`, PR #353, main
  `013baac8` og providerfri code-only `35320190547`.
- Normalrun `35320738621` gennemførte vejrkæden og beviste 4.0.409, men en
  replayaudit med 673 `LAST_MILE_STATE`-fund stoppede alle senere kontroller
  og deploy.
- Normale driftskontroller fortsætter nu, og deres udfald samles i én
  payloadfri rapport. Et kontrol- eller scorefund blokerer ikke alene gyldige
  friske prognoser.
- Eksakt target/main, privat state, artifactbygning, privacy og deployhandoff
  forbliver hårde. RavScore-formel, vægte og modelbundle er uændrede. Se
  CHANGELOG-4.0.410.md og DEC-0193.

## 4.0.409 – nyeste gyldige DMI-komponent i recovery (2026-09-18)

- 4.0.408 er live gennem exact-head `35310381268`, PR #352, main
  `891b5f3c` og providerfri code-only `35310919329`.
- Normalrun `35311408813` gennemførte alle providerled, gemte cacher og
  livebeviste Copernicus-rettelsen, men central weather stoppede på en
  bølgekonflikt mellem gammel og nyere gyldig DMI-prognose.
- 4.0.409 vælger den gyldige komponent fra nyeste dokumenterede `modelRun`.
  Mangler den nyere strøm eller bølge, bevares den gamle gyldige komponent.
- Samme prognoseversion med forskellige værdier stopper fortsat. RavScore-
  model, vægte og bundle er uændrede. Se CHANGELOG-4.0.409.md og DEC-0192.

## 4.0.408 – frisk Copernicus-journal efter referenceflyt (2026-09-18)

- 4.0.407 er live gennem exact-head `35305418536`, PR #351, main
  `74ce8c38` og providerfri code-only `35306056877`.
- Normalrun `35306467385` gennemførte DMI og gemte fremgangen, men stoppede i
  Copernicus, da en gammel segmentjournal genindførte et forældet forsøg
  efter source-stage-rebasen.
- 4.0.408 lader kun korte forsøgs-/udmattelseskvitteringer overleve inden for
  den eksisterende firetimersgrænse. Gyldige målinger bevares i donorbanken.
- Ingen score-, data-, geometri- eller kildeprioritetsændring. Se
  CHANGELOG-4.0.408.md og DEC-0191.

## 4.0.407 – korrekt vindgrund og sikker replaydiagnose (2026-09-17)

- 4.0.406 er live gennem PR #350, main `459dc41c` og code-only `35252644724`.
- Normalrun `35253587766` gemte fremgang fra DMI, Copernicus og Open-Meteo,
  men udgav ikke den forbedrede runtime: HARMONIE blev ikke planlagt, og den
  fælles state-replay-audit fejlede for 673/673 dele.
- HARMONIE-triggeren bruger nu manglende 96-timers vindhorisont i stedet for
  “ingen vind nogensinde”. Replayfejl samles i faste, payloadfrie kategorier.
- Ingen oneoff; næste almindelige weather genbruger de gemte cacher. Se
  CHANGELOG-4.0.407.md og DEC-0190.

## 4.0.406 – brugbart mobilsnapshot og aktuel delvind (2026-09-17)

- Viser den kompakte, tidsmærkede samme-model-startpakke uden cirka 175 MB opstartshentning.
- Giver ét HARMONIE-asset førsteplads, når delpunkter mangler vind, og fortsætter derefter normal DKSS/WAM.
- Bevarer aktiv RavScore-bundle `d9ba75ed...`; rene UI-tekster ligger uden for modelclosure, så ingen databasebinding ændres.
- Ingen oneoff. Se CHANGELOG-4.0.406.md, DEC-0188 og DEC-0189.

## 4.0.405 – fælles UTC-timekontrakt i hele deploykæden (2026-09-17)

- 4.0.404 bestod exact-head 35215528731 og blev main 5fc6e2fd gennem PR #348.
- Saved-weather-run 35216079458 genbrugte 09Z-data uden providerkald, bestod
  runtime/privacy, publicerede privat runtime og Edge og byggede Pages-artifactet.
- Pages-kaldet brugte stadig den fælles freshness-parser direkte og afviste
  den ækvivalente tekst 09:00:00.000Z før offentlig Pages-aktivering.
- 4.0.405 lader den fælles parser acceptere præcis hele UTC-timer med eller
  uden .000. Halve timer, offsets, fremtid, udløb og alder kontrolleres uændret.
- Se CHANGELOG-4.0.405.md og DEC-0187.

## 4.0.404 – kanonisk produktionstime for gemt runtime (2026-09-17)

- 4.0.403 bestod exact-head 35214029193 og blev main c685c83d gennem PR #347.
- Providerfri fortsættelse 35214668708 stoppede før writes og Pages, fordi
  descriptorens gyldige 09:00:00.000Z ikke var normaliseret til freshness-
  kontraktens identiske 09:00:00Z.
- 4.0.404 fjerner kun den valgfrie .000-del og kræver fortsat eksplicit FRESH
  under 240 minutter. Ingen provider, scoreformel eller vejrdata ændres.
- Se CHANGELOG-4.0.404.md og DEC-0186.

## 4.0.402 – kritisk produktionsgate og korrekt vist version (2026-09-17)

- 4.0.401 blev leveret gennem exact-head 35187093136, PR #345, main
  82f4fb08 og providerfri code-only 35187388134.
- Normalrun 35187767148 gennemførte alle provider-, cache-, closure-,
  historik-, runtime- og uafhængige audittrin, men den brede validering
  stoppede bagefter på en forældet DMI-testforventning.
- Normal produktion bruger nu 52 artifactkritiske kontroller plus tre hurtige
  version-/modelbindingskontroller. Alle forsøges og samles i payloadfri
  rapporter; 225 øvrige validate-kontroller og 44 historiske releasegatetests
  bevares uden for hver almindelig vejrleverance.
- Faktiske runtime-, Supabase-, privacy-, artifact- og deploytrin består som
  hårde krav. Browseren kan ikke længere overskrive 4.0.402 med en
  hardkodet 4.0.398-fallback. Se CHANGELOG-4.0.402.md og DEC-0184.

## 4.0.401 – eksakt historisk kilde før fuldvalidering (2026-09-17)

- 4.0.400 blev leveret gennem exact-head `35181131552`, PR #344, main
  `0744c79c` og providerfri code-only `35181573799`.
- Normalrun `35181918091` gennemførte alle providere, gemte cacher, byggede
  closure/historik/runtime og bestod den uafhængige runtimeaudit.
- Den efterfølgende Candidate G-rollbacktest stoppede, fordi runnerens shallow
  checkout ikke havde den historiske commit `49dd4cb`, når sourceproofet blev
  genbrugt.
- Workflowet genbruger nu committen, hvis den findes, og henter ellers kun den
  eksakte pinnede commit samt bekræfter dens kendte træ før fuldvalideringen.
- RavScore, vejr, cache, providerprioritet og geometri er uændrede. Se
  `CHANGELOG-4.0.401.md` og DEC-0183.

## 4.0.400 – præcis workflowtest efter grøn vejr- og scorebygning (2026-09-17)

- 4.0.399 blev leveret gennem exact-head `35175844570`, PR #343, main
  `b86bcf97` og providerfri code-only `35176215202`.
- Normalrun `35176561317` gennemførte alle providere, gemte cacher, byggede
  closure/historik/runtime og bestod 210/673-audit med 420 lokale `MISSING`.
- Fuldvalideringen stoppede bagefter, fordi en gammel test kun søgte 180 tegn
  efter et trinnavn og derfor overså et allerede korrekt 3.000-sekunders
  budget.
- Testen udtrækker nu hele det eksakte YAML-trin og kører tidligt i
  deploy-source-gaten. Versionsværktøjets capture group-erstatninger er gjort
  entydige for at forebygge en ny `$14.0.x`-importfejl.
- RavScore, vejr, cache, providerprioritet og geometri er uændrede. Se
  `CHANGELOG-4.0.400.md` og DEC-0182.

## 4.0.399 – gyldige browserimports ved versionsløft (2026-09-17)

- Code-only `35175276505` stoppede efter 19 sekunder før data, writes og deploy,
  fordi 21 imports i `app.js` og `bootstrap.js` havde fået `$1` i stedet for
  `?v=` ved det manuelle 4.0.398-versionsløft.
- Alle 21 imports bruger nu `?v=4.0.399`.
- Versions- og modullukningskontrollerne afviser fremover ugyldige
  dollarmarkører, selv om selve versionsnummeret er korrekt.
- Scoremodel, vejr, cache, providerprioritet og offentlige data er uændrede.
  Se `CHANGELOG-4.0.399.md` og DEC-0181.

## 4.0.398 – præcis offentlig audit og korrekt delvis zonedækning (2026-09-17)

- Normalrun `35168055561` gennemførte alle providere, gemte cacher og byggede
  118 timer for 210 zoner og 673 kystdele, men auditten stoppede Pages med
  86 del- og 1.250 zoneformelfejl samt én profilfejl.
- Tre bidrag og råsummen afrundes hver for sig til seks decimaler. Auditten
  accepterer nu den matematisk mulige forskel på højst `2e-6` og afviser
  fortsat `3e-6` og større.
- Fuld dækning af alle kystdele er ikke det samme som brugbarhed af alle
  zoner. En gyldig delvis fler-delszone må fortsætte, mens profilfelterne
  stadig genberegnes og kontrolleres hver for sig.
- Scoremodel, vægte, vejrdata, providerprioritet og offentlig score er
  uændrede. Se `CHANGELOG-4.0.398.md` og DEC-0180.

## 4.0.397 – korrekt kontrol af offentlig scoreafrunding (2026-09-17)

- Normalrun `35159168292` byggede 118 timers prognoser for 210/673 efter alle
  providerled, men udgav dem ikke, fordi slutauditten genberegnede heltal fra
  tre allerede afrundede bidrag.
- Ved en præcis halv-point-grænse kunne kontrollen derfor være én point uenig
  med den korrekte forseglede score. 4.0.397 accepterer kun de matematisk
  mulige udfald inden for den seksdecimale publiceringsusikkerhed og bevarer
  den uafhængige bidragssumkontrol.
- Kontrakt- og formelfejl samles nu hver for sig i samme audit. Scoremodel,
  vejrdata og brugerens score er uændrede. Se `CHANGELOG-4.0.397.md`.

## 4.0.396 – delvis zonedækning når den offentlige prognose (2026-09-16)

- Normalrun `35147366418` hentede hos DMI, Copernicus og Open-Meteo, men udgav ikke datasættet, fordi lokalprojektionen tabte deldækningens metadata før den offentlige prognose blev bygget.
- Den lokale RavScore bevarer nu status, delantal, score-spredning, manglende dele og modelbinding. En gyldig delvis score kan derfor vises uden at skjule hullerne eller stoppe resten af landet.
- Regressionen fører den virkelige `partial-zone`-kontrakt helt gennem den offentlige prognoseliste. Ingen vejr-, score-, geometri- eller kildekrav er lempet.
- En forældet tekstsøgning i den lokale visningstest er synkroniseret med appens eksisterende sikre nøddata-gren, så testen ikke fejlagtigt stopper fuld produktion.
- Næste normale kørsel genbruger de gemte providercacher. Ingen oneoff. Se `CHANGELOG-4.0.396.md`.
- Første exact-head `35155765121` bestod alle øvrige kritiske led og afslørede kun den forventede modelhashændring. 4.0.396 bruger derfor en ny deterministisk bundlehash og en 19. append-only bindingmigration; den tidligere anvendte migration omskrives ikke.

## 4.0.391 – gyldig fastholdelse før lokalt MISSING (2026-09-16, lokal kandidat)

- Bindende prioritet for alle vejrkilder: ny gyldig værdi → ældre fortsat gyldig værdi for eksakt sted/time → eksplicit lokalt `MISSING`.
- Et tomt, ugyldigt eller modstridende nyt svar må ikke skygge for en ældre entydig værdi, som stadig er gyldig i 118-timersvinduet.
- Alle 79.414 identiteter repræsenteres fortsat. Kun nul `MISSING` kaldes komplet, men et ærligt lokalt hul må kun gøre berørt del/mode/time utilgængelig.
- En zone med mindst én gyldig kystdel viser en ærligt markeret delvis score med antal medregnede dele; den kalibreres ikke, og vinderen markeres usikker.
- Providerbootstrap `35081537023` nåede alle providerled og gemte fremgang, men blev globalt stoppet af 84 forsøgte provider-negative par. Se `CHANGELOG-4.0.391.md` og DEC-0173.

## 4.0.390 – forlænget post-cutover-providerbootstrap (2026-09-16, lokal kandidat)

- To normale 4.0.389-runs reducerede slutresten fra 5.025 til 4.565, mens target rykkede en time. Open-Meteo nåede hele køen; resten var provider-negative null-/gittertilfælde.
- Et eksplicit main-only `extended_provider_bootstrap` på `force=true` giver førsteprioriteten DMI 3.600 sekunder/seks samlinger og Copernicus 3.300 sekunder gennem den fungerende normale produktionsrute.
- Normaldrift forbliver kort, Open-Meteo forbliver 900 sekunder/`--critical-only`, og nul-missing-gaten lempes ikke. Se `CHANGELOG-4.0.390.md` og DEC-0172.

## 4.0.389 – realistisk normal Open-Meteo-restfyldning (2026-09-16, lokal kandidat)

- Normalrun `35064588725` livebeviste 4.0.388-journalrettelsen, cachegenbrug og alle tre providerled, men 240 sekunder gav kun fire vellykkede Open-Meteo-requests og 396 udfyldte par; 5.858 reelle rester stod tilbage uden providerfejl.
- Normal Open-Meteo får nu højst 900 sekunder og kører kun, mens eksakte kritiske huller findes. Batchstørrelse, validering, kildeprioritet og nul-missing-gate er uændrede.
- Den gamle før-cutover-oneoff `35067958289` stoppede før providers på Candidate G-bootstrap og bruges ikke som post-cutover-rute. Se `CHANGELOG-4.0.389.md` og DEC-0171.

## 4.0.388 – Copernicus-journal følger den aktuelle DMI-hulmatrix (2026-09-16, lokal kandidat)

- 4.0.387 bestod sourcegate `35051800082`, PR #330 og providerfri leverance `35052231130`; den integrerede model er levende som 4.0.387 på 210/673.
- Normalrun `35052715440` gennemførte DMI og gemte fremgang, men stoppede før Open-Meteo og writes, fordi en gammel segmentjournalpost havde nul overlap med den aktuelle DMI-hulmatrix.
- 4.0.388 fjerner kun nul-overlap-poster før strict source-stage. Blandede immutable poster med mindst ét aktuelt par bevares hele. Ingen data- eller komplethedsgate lempes. Se `CHANGELOG-4.0.388.md` og DEC-0170.

## 4.0.384 – central genoptagelse uden nyt deploy (2026-09-16, lokal kandidat)

- PR #326/sourcegate `35034134953` gav main `11f101f8`; providerfri
  `35034589754` deployede og verificerede levende 4.0.383 som 210/673 uden
  private payloadlæsninger. Ingen vejrprovider kørte.
- Central completion skrev intet, fordi maintenance-planen brugte en ældre
  offentlig closure i stedet for centralens aktive source-closure. Centralen
  er fortsat sikkert ACTIVE version 1 og var aldrig PENDING.
- 4.0.384 retter den normale closurekilde og tilføjer en eksakt, artifactlåst
  ACTIVE→ACTIVE-engangsrecovery. Den kører ikke sourcegate, weather, private
  build, Edge eller Pages. Se `CHANGELOG-4.0.384.md` og DEC-0166.

## 4.0.379 – ubrugte interne filer ud af Pages (2026-09-15, lokal kandidat)

- 4.0.378 sourcegate `34956693177` og PR #320 gav main `348d4a28`; providerfri `34957362872` bestod hele den tunge kæde til samlet prewrite.
- Privacy fandt gammel kystdata, intern zoneplan og admin-diagnostikdecoder i Pages. 4.0.379 udelader dem i både code-only og normal weather uden at lempe audit eller fjerne aktiv `zones.geojson`.
- Ingen geometri, punkter, vejrdata, score eller state ændres. Se `CHANGELOG-4.0.379.md` og DEC-0161.

## 4.0.378 – samlet robust providerfri leveringskæde (2026-09-15, merged; code-only stoppet før writes)

- PR #319/sourcegate `34946601576` gav main `ec26f8e4`; code-only `34947169348` beviste den kanoniske DMI-sti, men privat publicering stoppede før writes, fordi pointerlæseren afviste forgængerens nødvendige gamle modelhash.
- 4.0.378 tillader gammel current kun ved eksakt forgængermanifest, beviser historisk previous med et reelt selvstændigt arkiv og kan vælge ærlig koldstart efter udløb uden at kalde gammel state frisk.
- Code-only deployer kun den eksakte assistent, samler fire prewrite-kontroller, genbruger private data over rene versioner, bruger eksakt readback ved mistede svar, genprøver sikre transienter og følger manifestets detailgrænse. Se `CHANGELOG-4.0.378.md`, DEC-0159 og DEC-0160.

## 4.0.377 – kanonisk DMI-cache og eksakt runtimeefterfølger (2026-09-15, lokal kandidat)

- PR #318/sourcegate `34941640752` gav main `3144c557`; providerfri code-only `34942127741` gennemførte restore, komplet migration, offentlig genopbygning og 210/673-audit.
- Runnet stoppede før privat publicering og Pages, fordi specifikationen læste DMI fra en midlertidig kandidatfil trods en komplet installeret kanonisk cache.
- 4.0.377 bruger `data/live/dmi-bulk-cache.json` og tillader kun en ny privat bundle på samme vejrtid med eksakt forgænger-, migrations-, fil-, state- og målingsattestation. Se `CHANGELOG-4.0.377.md` og DEC-0158.

## 4.0.376 – korrekt privacy-rod i code-only-genopbygningen (2026-09-15, lokal kandidat)

- PR #317/sourcegate `34939186051` gav main `e95339e5`; code-only `34939798892` beviste hele 4.0.375-migrationen og installationen af den gemte private runtime uden provider.
- Genopbygningen stoppede derefter fejlagtigt på et godkendt `flowPoints.current`, fordi wrapperen brugte en beskrivelse som teknisk privacy-rodsti.
- 4.0.376 bruger de samme kanoniske `startup`/`details`/`manifest`-rødder som generatoren. Privacyallowlisten lempes ikke. Se `CHANGELOG-4.0.376.md` og DEC-0157.

## 4.0.375 – komplet migration af gemt modelmetadata (2026-09-15, lokal kandidat)

- 4.0.374 bestod sourcegate `34933609573`, blev merged gennem PR #316 som main `dd59bc51`, og code-only `34934257354` genbrugte central tilstand, migrationer, privacy og gemt runtime uden provider.
- Runnet stoppede før publicering, fordi den gamle bundlehash stadig lå i scoreprofilen; samme hash findes i indlejrede resultater, forklaringer, zone-timer og Candidate G-backup.
- 4.0.375 migrerer alle eksakt genkendte modelmetadatafelter i én rekursiv gennemgang. Kun `modelBundleSha256` må ændres; faktisk leaf-diff skal matche en dynamisk allowlist, og ingen gammel hash må være tilbage. Scores, vejr, målinger og stateindhold bevares. Se `CHANGELOG-4.0.375.md` og DEC-0156.

## 4.0.374 – autoritativ privat runtimegrænse (2026-09-15, lokal kandidat)

- PR #315/sourcegate `34924287616` gav main `bf61970a`; code-only `34924664012` passerede 118 MB-detailfilen og installerede den migrerede private runtime uden provider.
- Offentlig genopbygning stoppede derefter på et gammelt 256 MiB-loft for den allerede bundleverificerede private `conditions.json`.
- 4.0.374 genbruger cachetransportens eksisterende 768 MiB per-fil-loft og bevarer eksakt bundlehash/-størrelse samt alle efterfølgende model-, datasæt-, inventar-, projektions- og privacybeviser. Se `CHANGELOG-4.0.374.md` og DEC-0155.

## 4.0.373 – manifestbundet offentlig detailruntime (2026-09-15, lokal kandidat)

- PR #314/sourcegate `34923460101` gav main `b2d401a1`; code-only `34923801295` gennemførte den private cachemigration og atomiske installation uden provider.
- Offentlig genopbygning stoppede på et gammelt 64 MiB-loft, mens live-manifestet attesterer en komplet detailfil på `117.820.378` bytes.
- 4.0.373 bruger manifestets eksakte byteantal inden for et 192 MiB loft og bevarer alle efterfølgende hash-, model-, datasæt-, projektions- og privacybeviser. Se `CHANGELOG-4.0.373.md` og DEC-0154.

## 4.0.372 – korrekt hydreret runtimeattestation (2026-09-15, lokal kandidat)

- PR #313/sourcegate `34921912516` gav main `36ea9374`; code-only `34922303619` nåede forbi den rettede 11-feltsbinding og genbrugte central/migration/privacy/restore uden provider.
- Næste stop var en ugyldig sammenligning mellem cachemanifestets hashes fra det hydrerede byggeworkspace og den rå Git-udpakning.
- 4.0.372 bevarer alle eksakte cache-, indholds-, model- og inventarbeviser, men fjerner kravet om at rå source og hydreret runtime skal være byteidentiske. Se `CHANGELOG-4.0.372.md` og DEC-0153.

## 4.0.371 – eksakt forgængerbinding (2026-09-15, lokal kandidat)

- PR #312/sourcegate `34920862401` gav main `9b5c82a8`; code-only `34921173187` beviste, at stor restore og udpakning nu virker uden provider.
- Næste trin fandt tre forenklede fixturefelter i migratorens gamle 11-feltsbinding. De matchede hverken `fa418f43` eller liveartifactet.
- Felterne er rettet, og testen sammenligner nu med den virkelige aktuelle kontrakt plus den kendte gamle bundlehash. Se `CHANGELOG-4.0.371.md` og DEC-0152.

## 4.0.370 – strømmet restore af store private caches (2026-09-15, merged; restore livebevist)

- PR #311/sourcegate `34918950377` gav main `329ce119`; code-only `34919375457` genbrugte beviset, installerede migration 17 og beviste anonym afvisning uden provider.
- Runnet stoppede ved udpakning, og GitHub-errexit afbrød den tiltænkte retry efter første forsøg.
- En 5 MiB regression reproducerede base64-regexens stackfejl. 4.0.370 bruger lineær syntakskontrol og strømmet decode/dekomprimering med størrelse/hash samt en reel tre-forsøgs-shell-løkke.
- Migration 17 genbruges; næste code-only må have nul pending migrationer. Se `CHANGELOG-4.0.370.md` og DEC-0151.
- PR #312/sourcegate `34920862401` gav main `9b5c82a8`; run `34921173187` beviste restore og udpakning. Den efterfølgende fixturebinding er afløst af 4.0.371/DEC-0152.

## 4.0.369 – sikker privat runtime-recovery (2026-09-15, merged; restore afløst af 4.0.370)

- 4.0.368 bestod sourcegate `34915216698`, blev merged som `c4610636`, og run `34915725308` installerede/læste migration 16 tilbage, men stoppede før runtime/Pages på forgænger-restore.
- Den oprindelige runtimepublicering havde samtidig vist anonym HTTP 200. Nyt append-only sikkerhedsled lukker netop den private bucket for `anon`/`authenticated` uden at ændre objekter, pointer eller andre buckets.
- Migration 16 forbliver model-/checkpointautoriteten; næste code-only-run må kun anvende sikkerhedsmigration 17.
- Restore genprøves højst tre gange og udskriver kun faste payload-frie afvisningskategorier. Ingen provider eller oneoff. Se `CHANGELOG-4.0.369.md` og DEC-0150.
- PR #311/sourcegate `34918950377` gav main `329ce119`. Run `34919375457` installerede migration 17 og lukkede anonym adgang; stor restore og reel retry blev efterfølgende overtaget af 4.0.370/DEC-0151.

## 4.0.368 – bevar boolske false-værdier i code-only-fortsættelsen (2026-09-15, lokal kandidat)

- PR #309/sourcegate `34914010157` blev merged som `d25dfe8e`, og run `34914399119` genskabte den historiske integrerede tilstand som central `INTEGRATED_ACTIVE` version 1 uden provider.
- Runnet stoppede derefter, fordi jq-standarden `// ""` gjorde tre ægte `false`-felter til tom tekst.
- Outputlæsningen bruger nu eksplicit felttilstedeværelse; næste code-only-run springer recovery over og fortsætter direkte gennem historisk-til-aktuel vedligeholdelse.
- Målrettet kontrakt, versionskontrol, RDKS, modelbinding og YAML er grønne; én exact-head PR-gate mangler. Se `CHANGELOG-4.0.368.md`.

## 4.0.367 – central cutover-recovery og sand deployterminal (2026-09-15, lokal kandidat)

- Retter den faktiske splittelse efter run `34877443841`: integreret Pages-target er offentligt, men den centrale operation/profilovergang blev aldrig fuldført.
- En engangsrecovery accepterer kun den eksakte legacy-starttilstand, fastlåst run-/artifact-/evidensidentitet og frisk offentlig implementation-verification, før central version 0→1 skrives atomisk.
- Samme code-only-run fortsætter gennem den eksisterende historisk-til-aktuel bindingsvedligeholdelse uden provider, oneoff eller gentagelse af den gamle cutover.
- Pages-terminalen kræver nu det handlingsspecifikke centrale completion- eller reconciliation-led og kan ikke længere blive falsk grøn efter `continue-on-error`.
- Versionsgeneratoren løfter kun aktive håndbogsfelter og omskriver ikke længere historiske RavScore-versioner.
- Målrettede state-machine- og workflowkontrakter samt de virkelige historiske recoverybeviser er grønne lokalt. Exact-head PR-gate, merge, code-only-deploy, central/offentlig kontrol og normal weather mangler. Se `CHANGELOG-4.0.367.md` og DEC-0149.

## 4.0.366 – kode-only deploy og samlet post-cutover-reparation (2026-09-15, lokal kandidat)

- DMI-vindmerge, retning 360, atomisk tidsdækning, uafhængig EDR-reparation og strømhold hen over null er rettet. UI bevarer manglende værdier som manglende, og kun den aktuelle UTC-time mærkes som nu.
- Om RavRadar har nu iPhone-/Android-installationsvejledning og link til Facebookfællesskabet.
- Almindelige rettelser leveres fremover kode-only med eksakt genbrug af senest gyldige data. Vejrhentning kører separat og tidsbegrænset bagefter; ingen provider eller oneoff indgår i rettelsesdeployet.
- Ny manuel exact-main deployvej og append-only migration `20260914234500`; installeret migration 15 er urørt. Under overgangen accepterer migrationsleddet den eksakte offentlige forgænger, men central `activeModelBinding` afviser den automatisk efter aktivering. Integrated bundle `65148b4a…`, rollback `7fe45de7…`, continuation `81045427…`.
- Målrettede produktkontrakter er grønne lokalt. PR-gate, merge, kode-only-deploy, offentlig kontrol og efterfølgende normal weather mangler. Se `CHANGELOG-4.0.366.md` og DEC-0148.

## 4.0.365 – auditrapportens manglende dataset-id (2026-09-14, lokal kandidat)

- 4.0.364 bestod sourcegate `34846130189`, blev merged gennem PR #301 som main `273cb052`, og providerfrit handoff `34848494028` blev grønt. Cutover `34849662988` forsøg 2 fortsatte efter en midlertidig Supabase 502.
- Runtimeauditen bestod med 0 fejl. De tidligere 8 H0-last-mile- og 16 følgefejl er væk; 4.0.364-rettelsen virker i den virkelige kæde.
- Installationen stoppede bagefter, fordi checkpoint-leddet krævede `.datasetId` i auditrapporten, mens auditproducenten aldrig skrev det allerede validerede felt. 4.0.365 fører `full.datasetId` ind i rapporten.
- Modelbundles, migration 15, score, vejr, rotation, cache og privacy er uændrede. Ingen oneoff eller normal weather før launch. Se `CHANGELOG-4.0.365.md` og DEC-0147.

## 4.0.364 – H0-auditen bruger den virkelige kildetid (2026-09-14, lokal kandidat)

- 4.0.363 bestod sourcegate `34838663036`, blev merged som main `b4024371`, og det providerfri handoff `34840938570` blev grønt. Cutover `34842010506` byggede 210 zoner, 673 dele og 1.346 modes, men stoppede før writes. 4.0.363 fjernede 32/48 tidligere fejl; de resterende 8 last-mile- og 16 modeudslag kom fra samme auditfejl: H0-rekonstruktionen udelod den virkelige ældre `currentReferenceAt`, så senere null-svar overskyggede målingen. 4.0.364 sender denne tid videre som `nativeHoldReferenceTime` kun ved verificeret `NATIVE_CADENCE_HOLD`. Direkte regression for begge modes er grøn; modelbundles, migration 15, score, vejr og cache er uændrede.
- Ingen oneoff eller normal weather før launch. Næste er én exact-head sourcegate, merge, kort same-head-handoff, cutover og offentlig kontrol. Se `CHANGELOG-4.0.364.md` og DEC-0146.

## 4.0.363 – rene H0-snapshots og korrekt holdaudit (2026-09-14, lokal kandidat)

- 4.0.362 bestod sourcegate og blev merged gennem PR #299. Cache-handoff `34830877368` blev grønt uden provider; cutover `34832259268` byggede 210/673, men stoppede før writes og deploy på samme otte H0-holds.
- En delt mutable intervalliste lod næste forecasttime ændre den tidligere H0-state. Hver time får nu sit eget snapshot, som kan genåbnes byte-for-byte.
- Candidate G-auditen tillader den virkelige ældre reference kun ved eksakt integreret `NATIVE_CADENCE_HOLD`, samme kildetid, regionalt bevis og højst tre timer. Negative cases forbliver røde.
- Bundles `327b989b…`/`1ccbb10e…` og append-only migration 15 er synkroniseret. Ingen oneoff eller weather før launch. Se `CHANGELOG-4.0.363.md` og DEC-0145.

## 4.0.362 – rettet H0-input og online-først (2026-09-14, lokal kandidat)

- Handoffets 79.414/79.414 er præciseret som komplet udfaldsregnskab, ikke komplet numerisk current.
- DKSS-`windTail` vælger sikkert samme-run-bracket ved modelrunskifte; HARMONIE er fortsat strict.
- Regional state-only-current bruger eksakt højst tre timer gammel H0-kildereference i både integrated og rollback uden opdigtet bevægelse.
- Bundles `b144ebcd…`/`b4b258f2…` føres frem gennem append-only migration 14.
- Første cutover gentager ikke fire brede kontrolsuiter; ærligt `UNAVAILABLE` må komme online. Ingen oneoff før launch. Se `CHANGELOG-4.0.362.md` og DEC-0144.

## 4.0.361 – strøm-audit følger den integrerede produktionsruntime (2026-09-14, lokal kandidat)

- 4.0.360 bestod sourcegate `34795741830`, blev merged som main `cbb56fcb`, og cache-handoff `34797345624` forseglede 79.414/79.414 currentpar uden provider eller oneoff.
- Cutover `34798027472` gennemførte alle fem hovedkontroller og 272/272 underkontroller. Fire hovedkontroller var grønne; kun den rumlige audit fejlede med 654/673 genkendte dele. Ingen writes eller deploy.
- Produktbygningen selv havde 673/673 scoreklare dele og bestod den særskilte integrerede 210/673/1.346-kontrol. De 19 auditudfald var fem DMI-visninger beregnet fra rå værdier før produktionsafrunding og fjorten gyldige `NATIVE_CADENCE_HOLD`, som en gammel Candidate G-gren ikke kunne læse.
- Auditten bruger nu de eksakte femdecimalers U/V-værdier fra produktionsprojektionen og læser den aktive holdtilstand under `ravScoreModel`; ukendte dele rapporteres enkeltvis.
- Modelbundles/hashes, score, vejr, rotation, cache, geometri, migrationer og privacy er uændrede. Alle fem gates og 272 kontroller består. Ingen oneoff. Se `CHANGELOG-4.0.361.md` og DEC-0143.

## 4.0.360 – den rumlige DMI-kontrol bruger produktionsprojektionen (2026-09-14, lokal kandidat)

- 4.0.359 blev merged som main `8ec6b8be` efter grøn exact-head-sourcegate `34788388836`. Cache-handoff `34789764309` genbrugte de eksisterende cacher uden provider/oneoff og forseglede 79.414/79.414 currentpar, missing 0.
- Cutover `34790416354` gennemførte alle fem hovedkontroller og 272/272 underkontroller. Fire hovedkontroller var grønne; kun den rumlige videnskabelige audit fejlede for 617 ægte DMI-dele. Ingen eksterne writes eller deploy blev udført.
- DMI-bulklageret indeholder den native kilderække. Runtimebuilderen udvider den deterministisk med blandt andet native tidsliste, trinliste, opløsning og forecastalder. Auditten sammenlignede fejlagtigt runtimeformen direkte med den rå række.
- En audit-only adapter fører nu den verificerede native række gennem den allerede eksisterende offentlige forecastbuilder. Auditten bruger samme fastlåste produktionsreference; en regression beviser både den virkelige rå rækkeform og forskellen på produktionsreference og senere wall-clock-byggetid.
- Ingen vejrværdier, scorematematik, modelbundle/hash, modelstate, rotation, geometri, database eller privacy ændres. Alle fem gates og alle 272 kontroller forbliver bindende. Ingen oneoff. Se `CHANGELOG-4.0.360.md` og DEC-0142.

## 4.0.359 – kontrolorakler rettet efter komplet cutoverrapport (2026-09-14, lokal kandidat)

- Main 4.0.358/`2a1c73d2`, sourcegate `34777480545` og cache-handoff `34781396538` er grønne; handoffet brugte ingen provider/oneoff og havde 79.414/79.414 currentpar, missing 0.
- Cutover `34781869394` gennemførte 272/272 underkontroller og alle fem hovedkontroller. Fire hovedkontroller var grønne; fuld validering samlede seks test-/kontekstfejl og stoppede samlet før deploy.
- DMI-rotationstests følger nu 6/3-kontrakten, availability-fixturen følger schema 2, collectoren bruger frisk DMI-candidate-cache, no-provenance forventer kun native tretimersdata, og kaldetællingen inkluderer Feggesund-readiness.
- PR #296/run `34786784374` fandt én manglende synkronisering af den ændrede webhåndbog til Supabase-installationskopien efter grøn releasegate og 30 sourceled. Kopien og direkte test er rettet; alle 90 efterfølgende sourcekommandoer er gennemført uden kodefejl ved korrekt Python-runtime.
- Alle seks fejl er rettet, ikke ignoreret. Ukendte eller materielle fejl forbliver blokerende. Score, vejr, modelstate, geometri, migrationer og privacy er uændrede. Ingen oneoff. Se `CHANGELOG-4.0.359.md` og DEC-0141.

## 4.0.358 – samlet cutoverrettelse og komplet underfejlrapport (2026-09-13, lokal kandidat)

- Alle 272 deklarerede selvstændige fuld-valideringskommandoer forsøges, og en SHA-planbundet payloadfri rapport opdateres løbende. Fem hovedkontroller forbliver bindende og samles før eksterne writes.
- Forecast- og public-runtime-testene følger nu de faktiske DMI-/integrerede kontrakter. Tre boolske shelludtræk accepterer gyldigt false, og Pages holder lokal tilgængelighed adskilt fra modelhukommelse.
- First-cutover får 180 minutters samlet loft; normaldrift og providerbudgetter er uændrede. Ingen oneoff. Se `CHANGELOG-4.0.358.md` og DEC-0140.

## 4.0.357 – kanonisk retningsafrunding efter samlet cutoverkontrol (2026-09-13, lokal kandidat)

- PR #293/sourcegate `34761823518`, main `b75672f7` og cache-handoff `34763228997` er grønne; handoffet brugte ingen provider, oneoff eller ny 210/673-audit.
- Cutover `34763820124` gennemførte alle fem kontroller og samlede præcis én fejl: fuld validering afviste `126.60000000000002` mod `126.6`. Runtime/model, referencezoner, releasegate og vejrdata bestod.
- Den kanoniske hav→land-retning normaliseres nu før én-decimal-afrunding og normaliseres ikke igen bagefter; kun afrundet `360` bliver fortsat `0`. Ingen retning, geometri, punkter, vejrdata eller scorematematik ændres. Se `CHANGELOG-4.0.357.md` og DEC-0139.

## 4.0.356 – caller/callee-tilladelser for den samlede cutover (2026-09-13, lokal kandidat)

- PR #292/sourcegate `34759300669` blev merged som main `5bcd5fb2`; cachefortsættelse `34760554781` bestod kapacitet og forseglede handoff uden provider, oneoff eller ny 210/673-audit.
- Cutover `34761090699` blev afvist før første job, fordi caller-jobbet ikke gav den read-only `pull-requests`-tilladelse videre, som det genbrugte buildworkflow kræver.
- 4.0.356 tilføjer kun den manglende read-only tilladelse og låser exact caller/callee-paritet for både build og deploy. Ingen produktdata, model eller grænse ændres. Se `CHANGELOG-4.0.356.md` og DEC-0138.

## 4.0.355 – genbrug af allerede valideret measured-warmup-runtime (2026-09-13, lokal kandidat)

- PR #291/sourcegate `34757328149` og main `78c083e8` er grønne og filtræ-identiske.
- Cachefortsættelse `34758328372` gendannede alle fire cacher og genbyggede runtime uden provider, oneoff eller ny 210/673-audit. Flerobjektpakningen passerede alle nye grænser i real-skala.
- Målingen stoppede bagefter, fordi den allerede parset og modelkontrollerede store `conditions.json` blev læst igen gennem en særskilt 16-MiB-evidensgrænse.
- Measured-warmup-felterne kontrolleres nu under første nødvendige parse, og kun en intern boolean genbruges. Den serialiserede create-spec forbliver metadata+filliste; auditfilens og Storage-lagets grænser ændres ikke.
- En conditions-fil over 16 MiB består regressionstesten. Vejr, RavScore, migrationer, geometri og 210/673/118 er uændrede. Se `CHANGELOG-4.0.355.md` og DEC-0137.

## 4.0.354 – privat runtime fordelt på hashbundne Storage-filer (2026-09-13, main)

- PR #290/sourcegate `34754075158` og main `6305dd82` er grønne og filtræ-identiske.
- Cachefortsættelse `34755365967` hentede intet nyt vejr og beviste, at 2-GiB-rågrænsen virker, men det færdige komprimerede arkiv var over 50 MiB og kunne derfor ikke være én Supabase-fil.
- Arkivet deles i højst otte immutable dele à højst 50.000.000 byte og højst 350.000.000 byte samlet. Alle delhashes og hele arkivhashen læses tilbage før atomisk pointer-CAS.
- Rollback, oprydning, anonym afvisning, legacy schema 1 og sekventiel atomisk filudpakning består. To generationer er begrænset til 700.000.000 byte.
- Et skjult `+` i den efterfølgende `jq`-gate blev rettet samtidig. PR #291/sourcegate `34757328149` mergede 4.0.354 som main `78c083e8`; cachefortsættelse `34758328372` beviste schema-2-pakningen i real-skala og fandt derefter den særskilte 16-MiB-evidensgenlæsning. Se `CHANGELOG-4.0.354.md` og DEC-0136.

## 4.0.353 – afgrænset samlet privat runtime og sekventiel udpakning (2026-09-13, lokal kandidat)

- Handoff-fortsættelse `34745557797` gendannede alle fire eksakte cacher uden providerhentning eller ny 210/673-audit og genbyggede runtime. 4.0.352's komprimering passerede den gamle V8-strengfejl.
- Runnet stoppede først, fordi flere verificerede private filer samlet oversteg det gamle 768 MiB-loft. Det var ikke en vejr-, score- eller køretidsfejl.
- Ejerens præcise godkendelse hæver alene nye `GZIP_BASE64`-arkivers samlede ukomprimerede loft til 2 GiB. Hver fil og legacyarkiver forbliver højst 768 MiB; første cutover forbliver højst 50.000.000 komprimerede byte inden for det tekniske 50 MiB-objectloft.
- Restore afkoder, dekomprimerer, hashkontrollerer og skriver én fil ad gangen til et privat stageområde, som først omdøbes atomisk efter fuld succes.
- Vejr, model, databasebinding, geometri og offentlig 210/673/118-kontrakt er uændrede. Næste trin er én exact-head-sourcegate og cachebaseret fortsættelse uden oneoff. Se `CHANGELOG-4.0.353.md` og DEC-0135.

## 4.0.352 – privat pakning uden V8-strengstop (2026-09-13, lokal kandidat)

- PR #288/sourcegate `34737474686`, main `099b70a8` og backend `34738543144` er grønne.
- Locked cache-only `34738698219` hentede intet providervejr og bestod current, WAM, freshness, modelbygning samt offentlig 210/673/118-struktur.
- Det næste private størrelsestrin stoppede på Nodes faste strenggrænse, fordi rå filer blev base64-kodet før komprimering. Intet handoff/cutover/deploy blev udstedt.
- Filer komprimeres nu deterministisk før base64. Udpakning er bounded til deklareret størrelse og kræver samme bytes/SHA-256; legacylæsning og alle eksisterende sikkerhedsgrænser består.
- PR #289's første sourcegate `34740223620` fandt kun to stale `4.0.351`-forventninger i private-runtime-workflowtesten. Begge følger nu package-versionen automatisk; den direkte test er grøn.
- Næste run genskaber kun den private runtime fra locked cache og fortsætter fra størrelsesmålingen uden provider-oneoff. Se `CHANGELOG-4.0.352.md` og DEC-0134.
- Fortsættelsen er exact bundet til failed run `34738698219` og fire konkrete cacher. Den genbruger GitHubs grønne trinbevis uden ny provider eller 210/673-audit, men udfører fortsat kapacitetsmåling og handoff; cutoverens fulde gates ændres ikke.
- Sourcegate `34742976226` gjorde resten af kontrolkæden grøn og fandt alene en forældet tværjob-artifactoptælling. Den og fire ugyldige multiline-markører i fortsættelsesjobbet er rettet samlet og måltestet.

## 4.0.351 – ens offentlig modelrekonstruktion før cutover (2026-09-13, main med lokal audit-hotfix)

- PR #286 bestod exact-head-sourcegate `34726624728` og blev merged som main `6d4adbb2`; backendrun `34727884447` anvendte/readback-verificerede migration 13.
- Cache-only-preflight `34728026044` genbrugte target `2026-09-12T08:00:00Z` uden providerhentning og bestod current, WAM, freshness samt 210/673-modelbygningen. Intet blev deployet, fordi slutauditten stoppede på tre kontrolkoder.
- Den konkrete H0-kant er nu lokalt reproduceret: producenten sætter current-historikgrænser til `null` ved manglende direkte H0-current, mens auditten fejlagtigt krævede endelige tal. Kastet blev misvisende registreret som last-mile-fejl og gav en afledt mode-fejl.
- Auditten rekonstruerer nu den samme rene lokale `UNAVAILABLE`-historiktilstand som producenten, mens profilets coverage, memory og migration fortsat udledes som tre selvstændige fakta. En ægte H0-current-mangel er dækket eksplicit.
- Den fulde målrettede 210/673-audit med datasikre negative fixtures er grøn. Modelkode, fysik, inputdata, bundle, migration og den komplette vejrcache er uændrede. Næste bevis er én exact-head-sourcegate og samme cache-only-preflight før cutover.
- PR #287/sourcegate `34732348167`, merge `a6e118d2` og backend `34733200143` er grønne. Cache-only `34733358422` lukkede H0-/last-mile-koderne og rekonstruerede alle 1.346 modes; kun profilens manglende anerkendelse af den source-attesterede nationale `genuine-cold-start` stod tilbage.
- Producenten tæller nu kun cold start som state-klar ved eksakt 673-dels cohort, lineage, private measured-only kilde, 48-timersregnskab og target; den uafhængige audit afviser blanding og tamper. Modelbundle, migration 13, cache og vejrdata er uændrede.
- PR #288's første sourcegate `34736227522` beviste selve release-/modelrettelsen, men fandt derefter en usynkroniseret beskyttet håndbogskopi. Installationskopien og webhåndbogens aktive bindingstal er nu synkroniseret og måltestet samlet.
- Se `CHANGELOG-4.0.351.md` og DEC-0133.

## 4.0.350 – lokal utilgængelighed og samlet cutoverkontrol (2026-09-12, lokal kandidat)

- Cache-only-run `34706453561` viste den konkrete scorefejl: 659 dele fik gyldig `windTail`-vind afvist af en adapter, som kun tillod navnet `wind`; 14 dele manglede direkte current ved H0, heraf otte regionale fastholdelser uden synligt privat præ-H0-kildebevis.
- Adapteren validerer nu både `wind` og `windTail`, og live-current fører closure-bundne regionale kildereferencer sikkert ind i den private scorebygning. Det gælder også kommende almindelige vejrdata.
- Direkte inputmangel gør kun berørt del, jagtform og time `UNAVAILABLE` med null-score. Resten af den strukturelt komplette 210/673-pakke kan publiceres, og utilgængelige dele kan ikke vinde en rangering.
- Conditions, manifest, Pages, audit, browser, administration, ture og nødruntime deler én eksakt availabilitykontrakt.
- `integrated-cutover` gennemfører fem uafhængige kontroller og samler resultaterne. Ved fejl stopper den én gang før ekstern skrivning; hvis alle er grønne, fortsætter cutover automatisk.
- En ny append-only tolvte migration fører kun model-/continuationforseglinger og readbackversion frem. Én exact-head GitHub-kildegate og alle post-data-gates består. Se `CHANGELOG-4.0.350.md` og DEC-0132.

## 4.0.349 – fælles v2-kontrakt for state-only-strømhold (2026-09-12, lokal kandidat)

- 4.0.348 blev exact-head-valideret, merged som `c86cc2a0`, og backendrun `34697586057` genbrugte kildebeviset uden dobbelt fuld gate, anvendte alene 4.0.348-bindingen og bestod readback.
- Cachekontrol `34697760571` beviste, at de gemte vejrdata kunne genbruges uden providerhentning: DMI/Copernicus blev sprunget over, Open-Meteo var reuse-only, og current-, WAM- og freshnessgates var grønne.
- Modelbygningen stoppede bagefter, fordi live-current udstedte den gældende closuremarkør v2, mens RavScore-recovery og fixtures stadig krævede v1. Intet handoff, artifact, cutover eller deploy blev dannet; Candidate G er fortsat offentlig.
- Producent og forbruger deler nu én v2-konstant, den virkelige live-adapter testes gennem RavScore-tillidsgrænsen, og v1 afvises stadig eksplicit. Ingen score-, fysik-, vejr-, grid-, afstands- eller geometriregel ændres.
- Ny append-only `20260912141641_state_only_hold_closure_v2_binding.sql` ændrer kun tre model-/continuationforseglinger og readbackversion. Den anvendte 4.0.348-migration forbliver immutable; begge builders er versionsfastlåste og reproducerbare.
- Exact-head-CI, merge, backendapply/readback, ny cache-only-kontrol, fulde post-data-gates/handoff, cutover, offentlig 210/673-verifikation og kontrolleret normal drift afventer. Se `CHANGELOG-4.0.349.md` og DEC-0131.

## 4.0.348 – målbar model-warmup og låst cachekontrol (2026-09-12, lokal kandidat)

- Main-oneoff `34682428800` genbrugte PR #281's exact-head-kildebevis uden en anden fuld kildegate. De 193 var en rest før Copernicus; den afsluttende currentclosure var 79.414/79.414 med missing 0, og native WAM var grøn 79.060.
- Modelbygningen stoppede bagefter, fordi Candidate G-rollback krævede READY 48 timer under en tilladt målt koldstart. Intet handoff, artifact, cutover eller deploy blev dannet.
- Rollback-oraklet kan nu opbygge privat numerisk state under attesteret koldstart eller valideret `BUILDING_MEASURED_ONLY`, mens offentlige/valgbare modes forbliver unavailable/null til READY. Ukendt og legacy non-READY stopper fortsat.
- Den allerede centralt anvendte WAM-migration forbliver checksumlåst. Ny append-only migration `20260912122607_measured_rollback_warmup_binding.sql` fører kun de nye integrated-, rollback- og continuationhashes samt readbackversionen frem; backendapply/readback skal være grøn før cachekontrollen.
- En eksplicit cachekontrol fastholder target `2026-09-12T08:00:00Z`, springer DMI og Copernicus over, bruger Open-Meteo reuse-only og stopper skjulte providerkald. Ufuldstændig cache stopper uden automatisk lang genopfyldning.
- PR'ens exact-content-kildebevis må også genbruges af backendworkflowet efter live GitHub-kontrol; enhver ukendt eller modstridende evidens udløser sikkert en fuld kildegate. Alle current-, WAM/Feggesund-, provenance-, freshness-, privacy-, post-data-, handoff-, cutover- og offentlig-verifikationsgates består. Ét DMI-pass er standard for senere acquisition; runnet beviste kun pass 1, så multipass og normal rotation er fortsat åbne driftsbeviser.
- PR #282's første head `cc06fa37` bestod alle model-/privacy-/runtimeled, men exact-head-run `34695465328` stoppede sent, fordi releasegatens statiske testinventar endnu ikke indeholdt den nye migrationsbygger. Intet sourceproof blev dannet. Inventaret, packageforventningen og en ny målregression er lokalt rettet; ny head og ny exact-head-gate kræves.
- Se `CHANGELOG-4.0.348.md` og DEC-0130.

## 4.0.347 – terminalbevist DMI-fortsættelse og frisk Pages-write (2026-09-12, lokal kandidat)

- Main-oneoff `34675040245` genbrugte sourceproofet uden dobbelt kildegate og gemte alle providerfremskridt, men 4.0.346 startede kun DMI-pass 1. Open-Meteo sluttede med 42 provider-negative par efter 21 isolerede genforsøg; der var intet handoff eller cutover.
- En intern opt-in-terminalkode adskiller nu forventet, fuldt finaliseret DMI-partial fra generisk exit 2. Post-cache-exception, finalize-only og tidligere watchdoghistorik kan derfor ikke åbne næste pass.
- DKSS/HARMONIE-runtime klassificeres efter eksakte beskeder og feltformer; downloadbudget, WAM og ukendte fejl stopper. Kun dette kalds færdigbehandlede assets tæller som fremgang, og pass 3 kræver fortsat voksende DMI-pardækning.
- Pages genkontrollerer target+117h-horisonten både før begin-CAS og umiddelbart før deployment, med eksisterende reconciliation ved fejl efter begin. De bløde 90/150/240-minuttersgrænser er fortsat kun advarsler.
- Kilde-, grid-, afstands-, score- og closurekrav er uændrede. Én exact-head PR-sourcegate kan genbruges på byteidentisk main; fulde post-data-gates kan ikke. Se `CHANGELOG-4.0.347.md` og DEC-0129.
- Første PR #281-gate `34680013012` bestod releasegaten og nåede WAM-integrationssuiten, men én statisk test ledte stadig efter de gamle direkte exitlinjer. Testen følger nu den nye terminalhelper og er grøn 63/63; produktionskoden er uændret, og en ny exact head kræver en ny gate.

## 4.0.346 – reelle bounded DMI-multipass (2026-09-12, lokal kandidat)

- 4.0.345-sourceproof blev live genbrugt uden dobbelt kildegate, men oneoff `34667430392` stoppede sikkert med 184 gennemprøvede Open-Meteo-null/grid-rester og intet handoff/cutover.
- Helkædeaudit viste, at DMI roterede hele 79.414-registeret, men at oneoff-wrapperen aldrig kunne starte pass 2 efter en runtime-uafsluttet ledger: producentens korrekte exit 2 blev returneret før den gemte fremgang blev klassificeret, og alle pass delte én 3.000-sekundersramme.
- Oneoff kan nu bruge højst tre særskilte 3.000-sekunders/4-GiB-pass. Exit-2-fortsættelse kræver exact target, valideret slutcache, kun allowlistet runtime-/lokal-skip-evidens og faktisk fremgang; et tredje strict-current-runtimepass kræver vækst i verificerede DMI-par.
- Normal drift, kilder, grids, afstande, score, geometri og fuld closure er uændrede. Se `CHANGELOG-4.0.346.md` og DEC-0128.

## 4.0.345 – varige Copernicus-segmenter og én exact-content kildegate (2026-09-12, lokal kandidat)

- Hvert afsluttet Copernicus-segment fsync'es/readback-hashes nu straks mod eksakt donorbase/reference/targets; seks receipts konsolideres gennem uændret strict bank→shadow→stage, og restart replayes uden at journalen selv kan autorisere data.
- 40.120-record benchmark reducerer seks segmenters efterbehandling 115,905 → 46,438 sekunder med byteidentisk bank, shadow og stage. Nulresultater bevarer attempt uden at opfinde native provider-tid.
- PR-sourcegaten kører én gang på exact head. Main må kun genbruge et SHA-256-identisk tracked tree efter live GitHub-verificeret PR/merge/artifact/run/job/step; enhver uvished falder tilbage til fuld gate. Post-data validate/releasegate består.
- 4.0.344-main/oneoff var negative: senest 78.381/79.414 current med 1.033 provider-negative OM-rester; WAM/Feggesund grøn, intet handoff/cutover. 4.0.345 er ikke CI-valideret, merged eller lanceret. Se `CHANGELOG-4.0.345.md` og DEC-0127.

## 4.0.344 – regionalt genbrug og målrettet vejrarbejde (2026-09-11, merged men negativ runtime)

- Originalt regionalt source/outcome-proof følger de konkrete samples; migration før recovery-write og no-loss EOF bevarer gyldige data ved native ejerskifte.
- DMI-leadbookkeeping, fair tidsdeling, LF's direkte/regionale hulgevinst og venstre kildekant er rettet. Katalogets nødvendige +120-terminal observeres separat uden at udvide 118-timerskravet.
- Copernicus genbruger præcist valideret internt checkpointarbejde med uændret streng admission/readback/recovery. Kørotationen fungerer ved time- og kvarterskadence; store tomme native-tidsrum segmenteres i fair pass med lokale fejl og immutable forsøgsbeviser.
- Faktisk læsende cache-replay beviste +656/−0 i en fast 1.658-rest. PR #278 bestod siden exact-head-sourcegaten og blev merged som `f2cc2a77`; geometri, afstande, fysik, score, SQL-migrationer og fulde artifact-/launchkrav var uændrede.
- Main-run `34635781802` sluttede med 1.335 currentrester, og oneoff `34642214559` sluttede 78.381/79.414 med 1.033 provider-negative Open-Meteo-rester. WAM/Feggesund var grøn, men intet handoff eller cutover blev dannet. DEC-0127/4.0.345 følger op på den målte checkpointflaskehals; se `CHANGELOG-4.0.344.md` og DEC-0126.

## 4.0.343 – fair providerbetjening og eksakt WAM-ejerskab (2026-09-11, lokal kandidat)

- Retter den systemiske køfejl fra oneoff `34565347360`: uløste DMI-currentfamilier får bounded fair service med vedvarende rotation, og prefetch flytter dokumenteret refresh-only arbejde efter reelle huller.
- Giver Baltic og AMM15 separate roterede Copernicus-køer med round-robin. AMM15-only kan starte straks, overlap kræver kun eksakt same-pair Baltic-bevis, og en lokal shardfejl blokerer ikke senere arbejde.
- Indfører én fælles WAM-owner-policy på tværs af plan, staging, salvage, historik og slutvalidering. Præcis to auditerede vestlige dele flyttes til `wam_dw`; samlet ejerskab er 458 DW og 212 NSB blandt 670 native dele.
- Binder owner-policy til targetregister, receipts og privat runtime. Gamle partielle receipts invalideres uden cache-reset; forkert gammel ejerproveniens ommærkes ikke og må ikke blokere korrekt ny data.
- Normal og oneoff bruger samme producentlogik. DMI → Copernicus → Open-Meteo, reelle huller før kvalitet, op til 48 timers verificeret historik og de fulde 79.414-closures består.
- Målrettede DMI-, Copernicus-, WAM-, workflow-, runtimebinding- og syntaxkontroller er grønne lokalt. Exact-head-CI, main-providerclosure, handoff, cutover og offentlig modelkontrol mangler fortsat. Se `CHANGELOG-4.0.343.md` og DEC-0125.

## 4.0.342 – granulær WAM- og Copernicus-admission (2026-09-11, lokal kandidat)

- Bevarer 4.0.341's isolerede WAM-candidate og alle promotions-/lineage-/slutgates, men erstatter whole-asset-rollback af uafhængigt gyldige søskende med complete, exact-asset-provenancebundne part/time-tuples efter fuldt assetgennemløb.
- Rejected WAM-slices forbliver uændrede; global fil-/tidsakse-/parserfejl og risiko for blandet komplet native lineage ruller fortsat hele stagen tilbage. Privat partial er cacheprogression, aldrig locked/history-complete eller launchbevis.
- Copernicus checkpoint'er eksakte returnerede native U/V-par fra et strukturelt validt shard, mens manglende bestilte timer går videre som rest. Hvert attempt gemmer de faktisk observerede native tider i det eksplicitte nested v2-contract; legacy-attempts fra 4.0.341 kan stadig læses, og Baltic-prerequisiten kan valideres efter pruning af sidste Baltic-søskende.
- Tom provider-timeakse og native tider med subsekunder er retryable malformed, aldrig no-record. Tidsinterpolation/hold, dubletter og out-of-request-rækker forbliver forbudt; den varige schema-3 seamtest beviser, at kun den eksakte rest går videre til Open-Meteo.
- Slutkravene er uændrede: current 79.414/79.414; bølger 79.060 native WAM + Feggesund 354/354; nul mangler/overlap/uløste lineage-konflikter før handoff/cutover.
- Den samlede aktuelle WAM-suite er grøn `63/63`; WAM-historik er grøn `35/35`, checkpoint er grøn `21/21`, de tre Copernicus-måltests er grønne, og Python compile samt code diff-check er grønne. Exact-head-CI, main-runtime, closure og produktion er fortsat åbne.
- DEC-0124 registrerer kontrakten, og DEC-0122's stående godkendte first-cutover-undtagelse flyttes snævert til exact-release 4.0.342. Se `CHANGELOG-4.0.342.md`.

## 4.0.341 – atomisk WAM-kandidat og kanonisk Open-Meteo-donor (2026-09-10, lokal kandidat)

- Bevarer den persistente cache uden reset og fastholder hele `673 × 118 = 79.414`-domænet, native WAM for 670 dele, Feggesund `3 × 118 = 354` samt op til 48 timers verificeret historik.
- Bygger WAM isoleret pr. collection/modelrun og accepterer kun en fil med fuld required denominator. Delvise filer kan ikke flytte aktiv cache, positive tællere, processed steps eller checkpointstate.
- Promoverer kun samme target med eksakt pair-superset og uden nye lineage-konflikter. Reelle huller/hale kan gemmes straks efter en fuldt accepteret fil; ved komplet cache promoveres ren kvalitetsrefresh samlet ved terminal faseafslutning for at undgå tretimers-seams.
- Tillader højst en bounded ældre kausal/akseopløselig WAM-fallback efter terminal primærfase, aldrig efter budget-/reserve-/interruptionsstop, og fører hvert assets egen modelrun-proveniens gennem hele behandlingskæden.
- Sorterer Open-Meteos required-par kanonisk som `(validTime, partId)`, så donorvalidering og henteplan bruger samme kontrakt, og føjer WAM-bootstrap til private-runtimens hashbinding.
- Bevarer kildeprioriteten DMI → Copernicus → Open-Meteo, gamle horizon-gyldige rækker indtil atomisk bedre erstatning og fallback uden permanent kildelås.
- Lokal evidens: WAM 52/52, historik 35/35, vejrplan 17/17, Open-Meteo-donor 32/32 samt grønne DKSS-, scheduler- og private-runtimekontroller. Exact-head-CI, merge, main-vejr, fulde gates, handoff, cutover og offentligt proof mangler. Normalworkflow og watchdog/shadow-dispatch forbliver deaktiveret; Candidate G er offentlig.
- Afstemmer tre gamle testforudsætninger med den allerede gældende parsergeneration 20, produktionsmodulets copy-on-write-type og den nye helper-baserede WAM-completenessgate. Rettelserne er test-only og lemper ingen runtime- eller releasekontrakt.
- DEC-0122's afgrænsede first-cutover er overført til exact-release 4.0.341 uden ændring af størrelse, storage, checkpoint, integritet, privacy, readback, closure eller kadence. Se `CHANGELOG-4.0.341.md` og DEC-0123.

## Lokal udvidelse 2026-09-10 – samlet vejrlivscyklus, måltestet; CI og drift afventer

- Exact-head-CI `34420641243` på `f44b7c9c` bestod bindingspreflight, fuld releasegate og de nye vejrlivscyklustests, men stoppede derefter på et forældet workflowtrinnavn i handoff-testen. Det gamle trin slettede source-stage; den nye godkendte kontrakt bevarer originalt Copernicus-bevis til kontrolleret donorbankmigration. Test-only-rettelsen følger og styrker denne kontrakt. Den isolerede test og alle 14 efterfølgende workflowtests er grønne; ingen produktionskode, workflow, migration, cache eller geodata ændres.
- Den foregående exact-head-CI `34417094732` bestod også bindingspreflight og fuld releasegate, men fandt én forældet target-registry-fixture. Testen forventede, at nyere `PROCESSED` metadata alene kasserede en ældre attesteret cachetuple. Den blev rettet test-only til både at bevare metadata-only-winneren og afvise gammelt proof efter reel nyere tuple+attestation.

- Bevarer hele den eksisterende 4.0.340 WAM-/bindingspakke og PR #274. Nye lokale ændringer er ikke dækket af de tidligere grønne måltests eller backendbeviser.
- Adskiller vedvarende private CP-/OM-reserver fra dagens restprojektion; bevarer originale acquisitioner og recordbundne positive beviser ved referenceskift og senere kvalitetsopdateringer.
- Tilføjer en fælles, eksakt target-/registerbundet arbejdsplan fra valideret kildeunion. Den prioriterer reelle huller, ikke blot mangler i en leverandørs egne data, uden at ændre kildeadgang eller DMI-klassifikation.
- Bevarer DMI's gyldige gamle tuple/proof til faktisk ny erstatning, fjerner dobbeltkontrol inden for samme checkpoint og lader genuine-cold-start beholde ufuldstændig historik uden obligatorisk fuld historikhentning før operationel WAM.
- Tilføjer fejlstyret OM-retry, private bank-recoverygrænser og sikker aggregeret diagnosedata. Legacycachekompatibilitet, alle writerkaldesteder og postbuild-kvalitetsforbedring indgår i integrationen.
- Afsluttende review 10. september: begge banker får originalmanifest og vedvarende konfliktmasker; CP bevarer canonical bankpointer til atomisk replace; lokale succesflag eksporteres før efterfølgende projection/reportfejl. OM-planen anvender samme in-memory-recovery som indsamlingen.
- En forkert lokal antagelse om obligatorisk parent-strøm er trukket tilbage før produktion: reelle PART-huller forbliver kritiske, mens de dokumenterede geografiske parenthuller ikke genåbner samme asset. De berørte måltests er grønne; faktisk tids-/RAM-/bankvækst er uverificeret.
- Den samlede målmatrix for plan, DMI/checkpoint/WAM, CP-/OM-banker, recovery, workflow og privat runtime er bestået. Fire testfixtures er tilpasset den besluttede rækkefølge, acquisition-, target- og handoffkontrakt; ingen produktionsregel er lempet i testfasen. Se WEATHER_LIFECYCLE_TEST_EVIDENCE_2026-09-10 i docs/ai.
- Modelbindingen er fortsat konsistent uden ny SQL-/modelhash alene fra Pythonændringerne. Ny runtimepakke skal dannes på endelig kode. Ny exact-head-CI, merge, backend, faktisk komplet vejr/handoff, vedligeholdelse og modelcutover mangler. Den gamle annullerede gate genstartes ikke.
- Ejer har godkendt Sol Ultra, autonom fortsættelse og launchovervågning. Udskudte opgaver revideres mod det, denne pakke faktisk løser; cachetransport og bæredygtig drift er ikke automatisk bevist af donorbankerne.
- Se `docs/ai/WEATHER_COLLECTION_SYSTEM_REVIEW_2026-09-09.md` og tillæggene til DEC-0118/0119/0114. De konkrete 535 rester, WAM MISSING_HOUR og bæredygtig normaldrift er åbne bevisgrænser, ikke erklæret løst.

## 4.0.340 – ens WAM-semantik fra producent til RavScore (2026-09-09)

- Samlet Astra-review retter desuden valg af nærmeste endepunkter pr. serie og fuld bølgetuple/retning før rangering, så et ugyldigt alternativ ikke skjuler et gyldigt.
- Synkroniserer integrated-/rollbackbundles og alle SQL-/profil-/Edge-/releasebindinger med append-only migration 9. Alle otte allerede anvendte migrationer er uændrede; readiness genoptager kun det præcise pending suffix.
- Flytter fem hurtige eksisterende bindingskontroller foran de tunge sourcefixtures, uden at fjerne eller svække den fulde gate.
- Den grønne backend fra 4.0.339 dækker ikke de nye hashes: efter merge kræves nyt backendbevis parallelt med corrected-main oneoff. Candidate G forbliver offentlig indtil hele launchkæden består. Se `docs/ai/RELEASE_4_0_340_ASTRA_REVIEW_2026-09-09.md`.

- Retter en dokumenteret kontraktforskel: DMI-planlæggeren kunne se en sikker WAM-interpolation inden for samme modelkørsel, mens slutvalidatoren og Forecast Store kun så de to nærmeste rækker og derfor kunne afvise ved et modelkørselsskifte.
- Eksakte WAM-rækker vinder fortsat. Kun hvis de nærmeste naboer ikke må blandes, vælges den smalleste validerede bracket fra samme collection, modelkørsel, gitter og fysiske celle; firetimersloftet består absolut.
- Bevarer fail-closed afvisning af interpolation på tværs af modelkørsel, collection, gitter eller celle. Ingen DMI→Copernicus→Open-Meteo-prioritet, cacheidentitet, geometri, scoreparameter eller offentlig model er ændret.
- Oneoff `34371642565` gemte providerprogression, men stoppede med 324 Open-Meteo-strømpar og den falske WAM-klassifikation `MIXED_RUN_INTERPOLATION`; intet handoff eller deploy blev produceret. Efterfølger `34387410217` fortsætter på den bevarede cache, mens rettelsen gøres klar.
- Backend `34371639398` forsøg 2 er grøn. Candidate G forbliver offentlig, indtil 4.0.340 har exact-head-kildegate, merge, komplet main-handoff, fulde post-data-gates, deploy og offentlig verifikation.
- DEC-0122's allerede ejerautoriserede first-cutover-binding flyttes snævert til exact-release 4.0.340; øvrige integritets-, privacy-, størrelse-, storage-, readback-, closure- og releasekrav er uændrede.
- Målrettede validator-, producent-, målbindings-, Forecast Store- og RavScore-adaptertests er grønne. Se `CHANGELOG-4.0.340.md` og `docs/ai/WAM_SAME_RUN_RESOLUTION_REVIEW_2026-09-09.md`.

## 4.0.339 – sikker genoptagelse af den integrerede backendpakke (2026-09-09)

- Bevarer 4.0.338's tre allerede anvendte migrationer og genoptager kun det eksakte pending suffix 4–8.
- Retter PostgreSQL-syntaksen i det fælles `historyTransition`-udtryk med en semantisk neutral parentes i fem pending migrationer, schemaet og installationskopien.
- Tilføjer en regressionstest, som afviser den oprindelige bare `IS DISTINCT FROM CASE`-form og kræver identiske rettede SQL-kopier.
- Dokumenterer isoleret PostgreSQL 16-bevis for migration 4–8 i rækkefølge samt grønne måltests for partial recovery, installer, readiness, releasepolicy og workflows.
- Flytter DEC-0122's uændrede one-shot-undtagelse til exact-release 4.0.339 og registrerer ejerens udtrykkelige autorisation til nødvendige successors med samme snævre grænser.
- Præciserer efter ejerens godkendelse, at den ene first-cutover må bruge Supabases officielle Free-grænse på højst 52.428.800 archive-byte; oneoffens strengere 50.000.000-byte-kontrol og alle øvrige sikkerheds-, kapacitets- og releasekrav består.
- Retter per-pair-testens forældede hash med bevis for kun to parentesers ændring; SQL-regressionen må ikke fejle på håndbogstekst. Supplerer installationsbeviset med faktiske positive/negative PostgreSQL 16.4-funktionskald.
- Dokumenterer den ekstra Astra-helkædekontrol: same-reference-handoff og backendbinding hænger sammen; aktuelle strøm-/WAM-huller samt OM-historik og bæredygtig cachetransport er fortsat åbne og må ikke skjules af et grønt build.
- Candidate G er fortsat offentlig. Exact-head, merge, produktionsbackend, komplet 4.0.339-weather-handoff, fulde gates og offentlig integreret model er åbne.
- Se `CHANGELOG-4.0.339.md` og DEC-0122.

## 4.0.338 – robust Supabase CLI-output før første backendwrite (2026-09-09)

- Fastlåser Supabase CLI til 2.117.0 og accepterer kun balancerede whole-cell-backticks før den eksakte migrationsversionskontrol.
- Bevarer fail-closed kontrol af header, kolonner, local/remote-entydighed, dubletter, rækkefølge samt dry-runnens no-write-markør og præcise filnavne.
- Bruger `--skip-vault` i både dry-run og apply, så backendplanen kun kan omfatte de otte migrationer og ikke Supabase CLI's separate Vault-secret-opdatering.
- Flytter DEC-0122's uændrede engangsundtagelse til exact-release 4.0.338 og binder policyversionen til `package.json`, så et 4.0.337-handoff afvises og 4.0.339 ikke arver undtagelsen lydløst.
- Backend `34333553305` forsøg 1 stoppede read-only på `SQLSTATE 28P01`; passwordsecretet blev rettet kl. 09:54Z. Forsøg 2 bestod auth, men stoppede lokalt på CLI-formatet. Begge stoppede før DB-, D1-, Edge-, readiness- og publicwrites.
- 4.0.337 er exact-head-grøn og merged som `af03659a`. Oneoff `34333689292` fortsætter; cachematerialiseringen er bestået, men komplet vejr, handoff og modelcutover er endnu ikke bevist.
- Parser-, workflow- og versionsbindingen er lokalt måltestet, og 4.0.338 er versionssat. Commit, exact-head-CI, merge, ny backendkørsel og live-readback mangler.
- Efter launch forbliver readiness-versioninterval, stale queued run `34228112413`, cachetransport/cron-hold og test-lane-refaktorering åbne P0-opgaver.
- Se `CHANGELOG-4.0.338.md`.

## 4.0.337 – tabsfri vejrcache og kontrolleret direkte modelcutover (2026-09-09)

- Fastlåser ecCodes og genbruger kompatible verificerede currentproofs granulært uden at omskrive original kildeidentitet.
- Bevarer gode proofs ved én defekt række og udfylder kun komplette validerede vejrkomponenter atomisk fra en kompatibel donor.
- Indfører fælles tabsfri Python/Node-codec for den store DMI-cache, retter alle fem fejl fra den afsluttende helhedsaudit og fører også oneoff-wrapperens progresskontrol gennem codec'en.
- Normaliserer en afgrænset stor legacycache til et separat kompakt output før første strenge DMI-reader i pilot, normal vedligeholdelse, oneoff og betinget punktaktivering. Originalen bevares ved fejl, mens en overstor allerede kodet fil fortsat afvises.
- Tillader direkte første integrerede cutover fra den fastlåste offentlige legacy Candidate G-kilde med ærlig manglende historik.
- Binder legacy-cutover til én eksakt succesfuld komplet oneoff. Ejerundtagelsen gælder kun archive højst 50 MB og ikke tilbagevendende automatisk drift.
- Registrerer cachetransport uden nulstilling som åben P0 før højfrekvent normal cron/watchdog.
- Opdaterer releasegatens og DMI/WAM-integrationstestens statiske bindinger til first-cutover-undtagelsen og den fælles codec-aware READY-/writevej samt gør begge tunge 210/673-public-runtime-tests hukommelsesbegrænsede uden at fjerne assertions.
- Den tidligere lokale målmatrix er grøn; read-only job `34288231609` beviser exact-codec på 760.487.472 byte/578.063 sourceposter til 94.150.151 byte med identisk logisk indhold og Node-readback. Basecommitten `bce970af` er pushet, mens den afsluttende legacy-normalisering fortsat er lokal og mangler ny samlet slutgate. GitHub exact-head, merge, main-runtime og offentlig modelaktivering er åbne.
- Se CHANGELOG-4.0.337.md og DEC-0122.

## 4.0.336 – kompakt WAM-cache og verificeret handoff fra normal kørsel (2026-09-08)

- Skriver DMI/WAM-cachen atomisk som kompakt UTF-8-JSON på alle persistensveje, så formatering ikke alene kan sprænge den uændrede hårde grænse på 256 MiB.
- Tillader, at præcis de godkendte source-steps i normal- og oneoff-workflowet genbruger ét live-verificeret grønt sourceproof på samme uændrede `main`-commit. Kildegaten er ikke fjernet, og en senere fejl invaliderer beviset på tværs.
- Gør den manuelle normale vejrkørsel til en eksplicit handoff-producent ved korrekt bekræftelse. Handoff forsegles først efter komplet providerclosure, WAM/Feggesund, fuld validate, releasegate og fornyet exact-main-kontrol.
- Bevarer partial providercacher før terminale stop. Mangler eller fejl skaber intet handoff og nulstiller ikke den validerede progression.
- Lokal målmatrix og uafhængigt P0/P1-review er grønne. Exact-head GitHub-kildegate, merge, positiv normal main-runtime, fulde produktionsgates og offentlig modelcutover er åbne.
- Se `CHANGELOG-4.0.336.md` og DEC-0121.

## 4.0.335 – vedvarende WAM-cache og sen completeness-gate (2026-09-08)

- Bevarer alle uafhængigt gyldige vejrdata og salvager kun den konkrete ugyldige bølgerække; ingen bred PART-bølgenulstilling.
- Tillader eksakte verificerede WAM-rækker på tværs af modelkørsler, men holder interpolation strengt inden for samme run, gitter og celle.
- Genbruger kun WAM-assets med eksakt kilde- og cachedækningsbevis og lader currentfallback gemme progression før den endelige fail-closed WAM-gate.
- Feggesunds tre dele afgøres fortsat af den særskilte direct/proxy-kontrakt og kræver 354/354 i slutproofet.
- Lokal målmatrix er grøn; exact-head CI, merge, main-oneoff, fulde gates og offentlig modelcutover er åbne.
- Se `CHANGELOG-4.0.335.md` og DEC-0120.

## 4.0.334 – lokal WAM-readiness-kandidat (2026-09-08)

- Fair runtime-reserve til begge kritiske WAM-familier og genbrug af allerede behandlede assets.
- Candidate G-bridge begrænset til højst fire inklusive timer; ældre ensartet target rebases til source-attesteret cold start.
- Eksakt 118-timersakse med `MISSING`, atomiske tuples, hashbundet Feggesund 3 × 118 og konkret runbundet første cutover.
- Oneoff `34161930631` beviste 79.414/79.414 strømpar, men stoppede korrekt på Feggesund; 4.0.334 er endnu kun lokal og måltestet.
- Se `CHANGELOG-4.0.334.md`.

## 4.0.333 – exact-unresolved Open-Meteo og adaptiv isolation (2026-09-07, lokal kandidat)

- 4.0.332 bestod exact-head sourcegate `34125927405` og blev merged via PR #265 som `1e1093de…`. Main-oneoff `34127986853` genbrugte cache og sluttede 79.132/79.414; Open-Meteo required 472, retained 76, fetched 114, filled 190 og missing 282. Ingen artifact/deploy/cutover.
- Open-Meteo checkpoint'er hvert succespar straks og genbestiller kun eksakte uløste `(partId, validTime)` gennem en bounded FIFO/BFS-kø. Binært split har fan-out højst to og fortsætter til singleton, så én defekt del/time ikke strander raske søskende.
- Transport er max tre forsøg pr. exact work, content ét same-work retry, total requests max 1.024, pending queue max 2.048 og én fælles monotonic deadline. Alle stop bevarer `required − selected` ærligt.
- Retrybar HTTP bruger provider-wide cooldown, også efter sidste work-forsøg. Numerisk/HTTP-date Retry-After begrænses til 15 sekunder. HTTP 400 og ukendt permanent status stopper globalt; kun 413/414 isoleres ved split.
- Privacy-safe diagnostik viser alene aggregater og budgetbooleans. Uændret gælder 15 km, target..+117, UTC/GMT, m/s/grader, combined-current-only, ingen syntese, `calibrationEligible=false` og hard 79.414/79.414 closure.
- Py_compile, udvidet Open-Meteo-test, den målrettede DMI/Copernicus/regional/closure-kæde og live builder/adapter/runtime er grønne; to uafhængige reviews er GO. Exact-head CI, merge og runtimebevis mangler endnu.

Se `CHANGELOG-4.0.333.md` og DEC-0118's bindende 4.0.333-tillæg.

## 4.0.332 – horizon-gyldigt vejr og run-bundet modelcutover (2026-09-07, lokal kandidat)

- En komplet prognoserække er brugbar uanset acquisition-/genereringsalder, så længe den eksakte forespurgte time ligger i pakkens forseglede horizon. 90/150/240-minuttersgrænserne giver nu `STALE_TARGET_VALID`-advarsel i stedet for missing/deploystop; præcis `validUntil` er gyldig, og +1 ms er udløbet.
- Den absolutte 72-timersgrænse for same-model emergency/continuation og det gamle generelle rå 72-timershistorikkrav er supersederet. Alder er fortsat nød-/confidence-/trip-/kalibreringsadvarsel, mens horizon, model, registry, hashes, completeness og trust stadig stopper fail-closed.
- Første integrerede cutover kan genbruge fem private weather-source-cacher fra ét eksakt grønt 118h-`main`-run via repository/head/run/attempt/cache/artifact/hashbundet, privacy-safe handoff og genbygget identisk closure. Det omgår ingen source-, kapacitets-, full validate-, release-, artifact-, Pages- eller offentlig gate, og `update:weather` forbliver bounded.
- DMI, Copernicus og Open-Meteo salvager parsebare cacher pr. proof-enhed: ugyldige leaves bliver ærlige huller, mens uafhængige verificerede positive par og canonical genopbygning bevares. Topidentitet, target/registry/control plane og manipulation er fortsat fatale.
- Exact `79.414/79.414`, én kilde pr. par og nul overlap/missing består. Ufuldstændig 48h historik holder alle zoner aktive med numerisk `HISTORY_INCOMPLETE`, advarsel, konservative bounds og kalibreringslås.
- 4.0.331-run `34083611297` endte 78.856/79.414 med 558 missing og intet deploy. Run `34093354004` sluttede sikkert med Copernicus success og Open-Meteo 2.735 required / 1.873 retained / 750 fetched / 2.623 filled; præcis 112 critical missing stod tilbage. Run `34104536681` på eksakt `main` `c2ce63ff` genbrugte DMI-cachen til 67.897/79.414 på 5m24s, fik 8.372 Copernicus-par og efterlod 3.145, men stoppede før første Open-Meteo-request på den lokalt rettede null-run-source-index-fejl. Copernicus-fremgangen blev gemt; ingen closure/artifact/deploy. Normal workflow er fortsat deaktiveret.
- Provider-overgangens overlap/hysterese og durable immutable multi-artifact-historik er eksplicit separate post-launch-issues.

Se `CHANGELOG-4.0.332.md` og `DEC-0119`.

## 4.0.331 – historisk sourceprecondition før kildegaten (2026-09-07, lokalt implementeret og målrettet valideret)

- Oneoff `34077360903` på eksakt `main`-head `8020cdfe539df0841246714c22705d78927c8bdb` stoppede før vejrhentning: releasegaten bestod, men `validate:source` kunne ikke slå det fastlåste historiske Candidate G-head `49dd4cb454656bdf629e5df760176705e38d2cb0^{tree}` op i workflowets shallow checkout.
- Fejlen er en sourceprecondition, ikke en provider-/cachefejl. Adminhydrering, alle vejrcacher, DMI, Copernicus, Open-Meteo, closure, runtime, kapacitet, artifact, deploy og modelcutover blev skipped; ingen vejrcachedata blev ændret. Den efterfølgende røde Open-Meteo-slutkontrol var alene sekundær til det skipped fill-trin.
- Alle vejrworkflows, som kan køre `validate:source`, materialiserer og verificerer nu det eksakte historiske sourcehead før gaten, også når operationen ikke er et modelcutover. PR-gatens fulde checkout bevares, og trip-storage harmoniseres fra eksakt HEAD-fetch til samme fail-closed HEAD+TREE-forhåndskontrol; dermed er alle sourcegate-workflows beskyttet. Checkout-head, private caches og centrale data ændres ikke af den målrettede fetch. Den fokuserede lokale matrix er grøn; exact-head-CI og runtimebevis mangler.
- 4.0.330 er supersederet før runtime, men dens provider-/cache-/fallbacklogik består uændret. Normal workflow er fortsat deaktiveret under den kontrollerede opfyldning. Frisk main-oneoff, 79.414/79.414, Feggesund 354/354, spatial audit, live kapacitet, fulde post-data gates, deploy og særskilt Phase B er fortsat åbne; Candidate G er offentlig.

Se `CHANGELOG-4.0.331.md`.

## 4.0.330 – vedligeholdelig vejrcache gennem hele fallbackkæden (2026-09-07, lokal kandidat)

- DMI prioriterer manglende/ugyldige/udløbne rækker og hale før bounded vedligeholdelsesrefresh af stadig gyldige rækker; en nyere currenttuple erstatter først atomisk efter fuld validering.
- Copernicus isolerer fejl pr. shard, bevarer genbrugelig incomplete progress uden stale residualudvidelse og sletter ikke validerede records ved rollover. Primærkørslen genbruger kun eksisterende 48t-historik; al history/advisory-netværksrefresh ligger i et ikke-blokerende, kandidat-atomisk postbuild-job.
- Et gyldigt Baltic-forudsætningsforsøg kan ved reference-rebase fortsat bære et overlappende AMM15-par inden for højst fire timer, men kun exact-current-reference-forsøg må undertrykke frisk Baltic-retry/upgrade; fallback er ikke kildelåst.
- Valgfri regional shadowevidens kan isoleres som pair-level missing, mens policy, targets, registry, DMI-ledger/attestation og gapmatrix fortsat stopper fail-closed.
- Open-Meteo schema v2 deler durable cache mellem normal/oneoff, checkpoint'er løbende, bruger fair bounded batchretry og opfrisker først mindst to timer gamle records, når den kritiske rest er nul.
- Normal og oneoff har samme sikkerhedskontrakt. Eksakt main-write-authority beskytter shared cache, den planlagte Copernicus-pilot fjernes, ekstern cron forbliver primær og GitHub-schedule reserve.
- Slutkravet er uændret 79.414/79.414; 48 timers historik er rådgivende. Candidate G forbliver offentlig, indtil frisk vejr, alle produktionsgates og særskilt Phase B-cutover er bevist.

Se `CHANGELOG-4.0.330.md`.

## 4.0.329 – DMI-modelrun-kontinuitet uden kunstig restgrænse (2026-09-06, planlagt hotfix)

- 4.0.328 bestod exact-head-kildegaten i run `34040547841`, blev merged via PR #261 som `31b98428dea163c11ded1fc1e428e27a0218a8f2` og nåede derefter DMI på `main`. Produktionsruns `34041885030` og `34044178502` stoppede imidlertid før Copernicus/Open-Meteo, fordi DMI's aktuelle attestation og assetbaserede outcome-proof divergerede.
- Første run havde 8.918 faktisk attesterede DMI-par mod 9.541 proof-klassificerede par, en forskel på 623. Efter det næste observerede kanoniske modelrunskift havde næste run 22.357 mod 25.826, en forskel på 3.469. De progressive DMI-cachetrin blev gemt; tallene er derfor bevis for brudt attestationskontinuitet og skjult genbrug, ikke for at cachebytes blev nulstillet.
- Gammel-main runs `34049794693` og `34051318868` på head `31b9842` nåede DMI og Copernicus, men Open-Meteo fejlede deterministisk med `OPEN_METEO_RESIDUAL_PLAN_INVALID_SHADOW_NATIVE_CADENCE_INVALID` henholdsvis `2026-09-06 18:16:28Z` og `18:42:49Z`; artifact/deploy blev korrekt skipped. Producenten havde gemt en hourly off-phase regional `dkss_lf`-prøve, mens consumeren gjorde selected-run `lead % 3 != 0` fatal. Det er præcis negativ runtimeevidens for regional producer/consumer off-phase-mismatch, ikke for retained-proof-admission og ikke positivt hotfixbevis. Retained-proof-kontinuiteten er alene lokalt fokustestet.
- Hotfixdesignet lader hvert genbrugt cached par beholde og genvalidere sit oprindelige per-pair/source-proof på tværs af modelruns. Genbrug kræver kompatibel processing-signatur og højst 120 timers native source-lead. Et nyt valgt assets generelle spatial-proof må ikke i sig selv ommærke en ældre cached række som aktuelt DMI-bevist.
- En active-donor valideres ved donorledgerens egen `productionReferenceAt` og dens eksakte +117-timersvindue, før kompatible rækker vælges til det nye target. Inden for DMI prioriteres reelt manglende, udløbne, interne huller og hale før sekundær refresh. En revideret officiel asset i samme modelrun må ikke fastholde den gamle revision som dækning; currenttuple skiftes først atomisk efter nyt asset-, outcome- og provenancebevis.
- Den tidligere absolutte whole-row-donorregel er supersederet. Kun en exact-proof-gated currenttuple må genbruges komponentatomart: U, V og `sources.current` flyttes samlet, primary-proof vinder, og et halvt eller uattesteret donorpar afvises. Bølge, vind, alle øvrige felter og deres kilder samt `processedSteps` bevares. En komplet donor-current-summary erstatter current-summary; ellers bevares en komplet same-grid primary-summary, mens kun partial eller grid-mismatchet current-summary fjernes.
- Den tidligere selected-run off-phase blanket-fatal-regel er scoped supersederet. Producenten skriver ikke en kanonisk off-phase regional prøve. Consumeren fastslår off-phase først efter dict og eksakt collection/modelRun/validTime samt `run <= validTime`, ignorerer den derefter før `capturedAt`/hash/`sampleKey`/spatial/vector og afleverer det eksakte par som missing til Open-Meteo. Legacybytes prunes ikke fysisk. Malformed collection/time/run og alle on-phase hash-/binding-/spatial-/vektorbeviser forbliver fail-closed.
- Den tidligere `RETAIN_PREFERRED_NATIVE_RUN`-regel, som blev udledt af `ledger.ready`, er supersederet. Exact retained per-pair/source-proofs bærer nu kontinuiteten, så både normal og oneoff skal vælge selectorens nyeste modne, native-complete run med `RETAIN_PREFERRED_NATIVE_RUN=false`, også når kandidaten er non-READY. Det fjerner 96-timers-pinningen, som ellers kunne forsinke refresh op til cirka 24 timer og skabe en unødvendig fallback-hale; selectorens `true`-path er kun dormant test/helper, ikke driftsregel.
- Hvert progressivt bulkcheckpoint forsegles før write med en ny availability-ledger bygget af allerede validerede retained proofs samt aktuelle kanoniske `processedStep`-poster og det officielle katalog. Den persistente kandidat er dermed selvkonsistent og valideres som helhed efter timeout/crash; ledgerløst checkpoint må ikke rekonstrueres til betroet state. `processedValidTimes` eller en tidligere complementliste er ikke i sig selv tillid.
- DMI's positive mængde skal være præcis de faktiske cached rækker, som den kanoniske attestation kan validere mod enten aktuelt eller bevaret kildebevis. Fallbackresten er derefter den matematiske inverse i det fulde 79.414-pars register. Der findes ingen maksimumgrænse, minimumsdækning eller fast antal, som må blokere Copernicus, regional DMI eller Open-Meteo.
- En availability-ledger med retained par forbliver `ready=false` og kan aldrig promovere active eller udgives, men dens eksakte residual må fortsætte til fallback. Public/runtime/deploy kræver fortsat præcis 79.414/79.414, én kildeklasse pr. par, nul overlap/missing og alle fulde gates.
- Lokal implementering og den endelige fokustestmatrix er grøn: `py_compile` for otte produktionsscripts; provenance, current-field-shadow, regional-current-operational, Open-Meteo-fallback og targetregistry; transactional 19/19 samt diff-check. Ny GitHub exact-head-kildegate, merge, frisk main-runtime, 79.414/79.414, fuld validate/releasegate og deploy afventer. Candidate G er fortsat offentlig.

## 4.0.328 – per-pair-verificeret vejrfallback (2026-09-06, lokalt)

- DMI-kandidatcachen genbruger alle kompatible verificerede currentpar. En separat availability-ledger afleverer den eksakte inverse rest, inklusive interne huller, hale, lokalt assetsvigt og registrybundet schema-3 total outage, uden at partial ommærkes som `DMI_READY`. En strukturelt ugyldig kandidat digest-karantæneres og genoprettes atomisk fra separat strict READY-active-donor.
- DMI download-/parse-/processingfejl ruller kun det konkrete asset tilbage og lader senere assets fortsætte. Supervisoren kan bounded genstarte med kun en collection/run/time/item/URL-/revisionsbundet asset sprunget over, håndhæver tidsgrænsen selv under kontinuerligt logoutput, og en malformed markør kan aldrig autorisere skip.
- Copernicus `READY` eller target/DMI/shadow-bound `IN_PROGRESS`, også med nul attempts, kan aflevere sin eksakte rest til regional DMI/Open-Meteo uden at påstå kildeudtømning. Ugyldige afledte private Copernicus shadow-/stagefiler kan karantæneres; centrale targets, registry og DMI-ledger forbliver fail-closed.
- Open-Meteo forbliver sidste target-only `open-meteo-combined-current`, højst 15 km, UTC/m/s/grader og altid `calibrationEligible=false`. 48h historik er rådgivende, mens public/runtime/deploy fortsat kræver præcis 673 × 118 = 79.414, nul overlap/missing og alle fulde gates.
- DMI-supervisor 11/11, transactional checkpoint/recovery 17/17, WAM-integration 21/21 samt ledger-, Copernicus-stage-/registry-, regional-, Open-Meteo-, closure-/diagnostik- og live-adaptermåltests er grønne lokalt. Den indekserede 673-opslagsregression undgår gentagen helscanning af 79.414 entries, og spatial slutgate reproducerer public strøm fra privat closurebundet U/V uden at publicere rå vektorer. Fuld GitHub exact-head sourcegate, merge, frisk main-oneoff, komplet closure, fulde produktionsgates og offentlig verifikation mangler; Candidate G er fortsat offentlig.
- Modelclosures er deterministisk genforseglet og verificeret: integrated `4346bf2d…`/55 og Candidate G rollback `71a093a4…`/56.
- Ekstern cron forbliver primær dispatcher, GitHub-schedules reserve og normal drift den varige updater. Oneoff er kun genopfyldning. Leverandørrækkefølge/tid/friskhed eftermåles efter stabilisering og model-online; pipelineoptimering er udskudt.

## 4.0.327 – run-afgrænset shadow og verificeret Open-Meteo-enhed (2026-09-06, lokalt)

- Oneoff 34017809629 attempt 1 gjorde DMI og Copernicus READY, men Open-Meteo stoppede før request, fordi en bevaret prøve fra et ikke-valgt regionalt modelrun stadig blev cadencevalideret som aktuel.
- Ikke-valgte runs sorteres nu fra før run-specifik cadence/asset/vektorkontrol; valgte runs forbliver fuldt fail-closed.
- Open-Meteo bruger nu wind_speed_unit=ms og kræver eksplicit GMT/UTC, m/s og grader. Live-prober bekræftede model, 118 timer og 50-punktsbatch; tre måltests er grønne.
- Active/candidate, historik, kildeorden, cron, geometri, punkter og model er uændrede. Exact-head, merge og frisk komplet main-oneoff afventer.

## 4.0.326 – regional shadow-rollover åbner korrekt Open-Meteo-rest (2026-09-06, lokalt)

- Oneoff `34004697179` gjorde DMI og Copernicus READY og efterlod 1.104 eksakte currentpar, men Open-Meteo stoppede før netværkskald, fordi den syv-dages regionale shadow fejlklassificerede prøver fra ældre modelruns som aktuelle asset-hashkonflikter.
- En gammel modelrun-prøve er nu fortsat utilgængelig for den aktuelle closure, men blokerer ikke næste fallback. Samme-run hashmismatch forbliver fatal, og reviderede assets kræver fortsat en eksakt ledgerbundet erstatningsprøve.
- En allowlistet versal domænekode kan nu følge den generiske residualplanfejl uden del-id''er, koordinater, rå U/V, payloads eller fritekst. Tre korte måltests er grønne; exact-head, merge og frisk main-oneoff afventer.
- Normalrun `34004873418` gemte DMI-fremgang, men stoppede korrekt før supplement/deploy, da DMI-producenten ikke var terminal success. Kildeorden, 673 × 118, historik, cron, geometri, punkter og model er uændrede.

## 4.0.325 – terminalbevist active-bootstrap uden hardkodet cache (2026-09-05)

- Når active-familien er tom, vælger workflowet den nyeste bevisbare main-scopede legacycache og genverificerer dens immutable exact-attempt, entydige key/version samt grøn DMI-producent, progressiv zonecache-save og terminaltrin via GitHub.
- Kun resolverens eksakte key må restores på main, uden wildcard. Strict READY, eksakt registry, active/candidate-isolation og promotionkrav er uændrede. En kandidat-404 prøver næste cache; øvrige API-/inventar-/evidensfejl stopper fail-closed.
- Samme resolver bruges i normal drift, 118h-oneoff og den private pilot. Kortlivet hardkodning er fjernet, og manuel pilot/oneoff kan ikke restore private caches fra en feature-branch.
- Skipped DMI-producenttrin må ikke længere re-save GRIB-, kandidat- eller researchcache under en ny run-key. Run `33991952081` bekræftede den gamle fejl og den unødvendige 2.778.397.542-byte GRIB-kopi efter cachemiss; sourcegaten i runnet var grøn.
- Den skærpede liveprøve valgte entydigt cache-id `7369179233`, version `2f5a0598…`, `33990516150` attempt 1 og 48.847.855 byte. DMI-leddet er terminalgrønt, mens det samlede run fejlede senere i Copernicus; cachen er derfor donor, ikke komplet produktionsbevis.
- PR #257/4.0.324 bestod exact-head `33989875253` og blev merged `948ba60b`. Den ventende kørsel `33991028274` blev stoppet under checkout uden DMI-, cache-, protected-write- eller deployeffekt.

## 4.0.324 – active/candidate-cache uden modelrun-nulstart (2026-09-05, lokalt)

- Normal vejrhentning og 118h-oneoff materialiserer begge seneste strict READY-active som donor, men skriver alt nyt DMI-arbejde til den samme `dmi-zone-candidate-v1`-familie. Fælles production-concurrency serialiserer writers; normalen er den fremtidige updater, mens oneoffen kun accelererer samme kandidat.
- Ikke-annulleret partial kandidat gemmes før terminalen. Active og deploykæden fortsætter først efter producer-success, allowlistet status, `DMI_READY`, strict current-anchor, `candidate_promoted=true` og eksakt registryvalidering.
- Partial kandidat kan beholde sit native run over seks timers modelskift alene med mindst normalt 96 timers moden/komplet fremtidshorisont og ikke-stale katalog. Manglende eller READY kandidat vælger nyeste komplette run, så retention ikke kan pinne til cirka +120 timers alder.
- Hele target..+117 scannes for interne huller, ugyldige/udløbne trin og hale; normal DKSS-ramme er tre collections. Historikvinduer, DMI → Baltic → AMM15 → regional DMI → Open-Meteo, ekstern cron/watchdog og GitHub-reserveschedules bevares.
- Den målrettede lokale matrix er grøn. Run `33986893042` fejlede alene på manglende `CHANGELOG-4.0.324.md`. Ejeren beordrede derefter et admin-bypass, men Codex-sikkerhedslaget afviste handlingen, så ingen bypass eller merge skete. Run `33988058582` bestod releasegaten, men stoppede senere alene på håndbogs-/installationspariteten. Den officielle synk retter én genereret SQL-payloadlinje; ny exact-head, merge, runtime, fuld produktionsgate og komplet 210/673/118 afventer.

## 4.0.323 – sidste operationelle currentfallback og friskhed (2026-09-05)

- DMI → Baltic → AMM15 → regional DMI → Open-Meteo lukker nu eksakte target..+117-currenthuller efter terminalt READY.
- Open-Meteo er combined-surface-current-only, højst 15 km, uden historiksyntese og altid `calibrationEligible=false`; fejl/null/stale target stopper før artifact.
- Regional residualpartition, bounded normal/oneoff-budgetter, targetfriskhed og append-only modelbinding `20260905090000` er tilføjet. Exact-head og frisk runtime afventer.

## 4.0.322 – et fastlåst HARMONIE-asset kan ikke blokere hele vejrjobbet (2026-09-05, lokalt)

- Engangsrun `33918250039` blev dræbt ved DMI-trinnets 55-minuttersgrænse, mens ét downloadet HARMONIE-forecasttrin havde været i ecCodes-behandling i mere end 52 minutter. De tre cache-save-trin bestod; færdige assets blev bevaret, men Copernicus blev ikke nået.
- Normal drift og engangsopfyldning bruger nu samme supervisor. Kun et igangværende HARMONIE-asset får en 180-sekunders watchdog; efter stop genvaliderer og finaliserer den eksisterende producent den atomiske cache inden for yderligere 420 sekunder. Downstream åbnes kun ved den eksisterende strenge DMI-terminalgate.
- Supervisoren er med i runtimehashen. Fem nye syntetiske tests samt de berørte oneoff-, workflow- og runtimekontrakter er grønne. DMI-first, Copernicus exact-gap, 673 × 118, historik, score, model-id/state, geometri og punkter er uændrede. Exact-head, merge og frisk main-kørsel afventer.

## 4.0.321 – bounded fortsættelse af engangsopfyldning (2026-09-04, lokalt)

- Gemte downloadbudgetstop kan fortsættes i højst tre DMI-blokke under samme samlede tidsramme og råcacheloft. Kun engangsjobbet ændres; normal produktion og scheduler er urørte. Ni måltests og workflowkontrakten består; ny CI/runtime afventer.

## 4.0.321 – kildekontrol uden dubletter og rettet testregistrering (2026-09-04, merged PR #252)

- Fælles current-closure får sikker restoptælling efter prognosetime og mangelstype, uden private id-lister/værdier eller ændret fejlstop. Præcis runtime-restfordeling afventer; fem måltests og eksisterende closure-test er grønne.
- Outcome-testen kontrollerer sin registrering i den fælles udførelsesliste, ikke en flyttet tekstmarkør i gatefilen; øvrige krav bevares.
- Fuld releasegate køres først i kildekontrollen; efterfølgende identiske tests gentages ikke. Alle oprindelige kontroller bevares, 33 gentagne starter undgås, og enhver fejl stopper stadig. Standalone produktionsgate er fortsat fuld.
- Releasekontrollens gamle forventning til testkommandoen er opdateret til både metadata- og append-only-migrationskontrol. Begge udføres også i standalone gate. Plan-, fejlstop-, workflow-, bindings- og migrationsmåltests er grønne; faktisk CI-tid afventer.

## 4.0.321 – HARMONIE-filformat og korrekt geografisk vind (2026-09-04, lokalt)

- PR #252-opfølgning: rollbackens backendtest kontrollerer nu den gældende migration fra produktionskædens liste. Den gamle historiske fil bevares; eksisterende assertions består. Dette lukker den konkrete kildekontrolfejl uden ændring af runtime eller SQL.
- Alle beslægtede migrations-, rollback-, installations-, release- og workflowtests er gennemgået og bestået samlet; øvrige gamle migrationsreferencer er bevidste historikkontroller.

- Fælles normal/engangs-DMI-læser håndterer Lambert-formatets fire ikke-anvendelige angular keys og omregner den faktiske samme-celle vindreference korrekt. Ukendte/mismatchede referencer afvises; HARMONIE source v2 følger gennem Python/JS.
- Kun HARMONIE får ny processing-markør; gemt DKSS/WAM/Copernicus/regional progression bevares. Scoreformel, model-id/stateversion, cron, geometri og punkter ændres ikke.
- Begge reelle modelbundles, continuation og forbrugere er synkroniseret via append-only hashmigration `20260904140000`; gamle migrationer er urørte. Syntetisk ecCodes-, uafhængig PROJ- og kontraktmåltest er grønne. Exact-head, merge, ny stor opfyldning og produktion afventer.

## 4.0.321 – sikker tidsramme og fuld cacheoverdragelse i engangsopfyldning (2026-09-04)

- Kun den manuelle, ikke-deployerende 118-timers engangsvej ændres. Samlet loft 110 → 180 minutter, eksplicit Copernicus-trinloft 47 minutter over wrapperens eksisterende 45 minutter, og mindst 60 minutters reserve ud over 55 + 47 + 17 minutters tunge trin. Normal indsamling, balance, kildeorden, score og datakrav er uændrede.
- Den regionale DMI-sidecache får samme restore/save-familie som normal drift. DMI-råfiler, behandlede DMI-data og regionalt grundlag gemmes før terminalkontrol; Copernicus' eksisterende tofil-progression gemmes fortsat før samlet closure og vejrbygning.
- Den målrettede workflowtest kontrollerer både budgetregnestykket, soft/hard-reserve, den regionale cachebinding og hele gemme-/kontrolrækkefølgen. Markdown-/webhåndbog og RDKS opdateres. Ingen model-/state-/geometri-/punktændring eller kildegate i engangsjobbet.
- Ejerens første engangsrun `33866679219` blev annulleret, mens det stod i kø: GitHub bekræfter cancelled og nul jobs, derfor intet dataarbejde tabt. Ny start sker først på rettet main. Lokal kontrol er ikke et nyt data-/releasebevis; fuld opfyldning og derefter målt vedligeholdelse afventer.

## 4.0.321-kandidat – PR #249 merged og pilotens tidsbinding lukket lokalt (2026-09-03)

- PR #249 bestod exact-head-kildegaten `33743253873` på `5879f5fdd71a1db5a2895b4ac3acadeafb2865e8` og blev merged som `a331e0dbb08a9ab9ffff26632a708828574bdcd8`. Dermed ligger den monotone, genoptagelige Copernicus-restopfyldning nu på `main`; Candidate G er fortsat offentlig.
- Den planlagte pilot `33766716934` stoppede før acquisition og publicering, fordi en gendannet DMI-ledger havde en anden starttime end pilotens implicitte nye target. Den lokale rettelse validerer hele den gendannede ledger og binder targetregistry til dens eksakte `productionReferenceAt`; en legitim uafsluttet ledger springes neutralt over.
- Målrettede workflow-, 55-filers bundle-, 78-modulers browserclosure-, releasebinding-, checkpoint-, assistent-, RDKS-, sikkerheds- og håndbogstests er grønne. Ingen scoreformel, state, geometri, kystnormal, land-/vandpunkt eller private data er ændret.
- Post-merge-vejrkørsel `33775957133` er startet på den eksakte mergecommit. Den er runtimeevidens under opbygning, ikke endnu et terminalt 673 × 118-, produktions- eller deploybevis.

## 4.0.321-kandidat – reel offentlig implementeringslukning (2026-09-03)

- Backendrun `33736292211` nåede den eksakte integrerede public-implementation-seal og stoppede sikkert før Supabase-, Edge-, database-, artifact- eller Pages-skrivning. Årsagen var, at den hidtidige 44-filers bundle ikke bandt de to direkte offentlige forbrugere `js/services/rav-assistant.js` og `js/services/trip-evidence-public-adapter.js`. Candidate G forblev offentlig, og state 6 blev ikke aktiveret.
- Bundlegeneratoren behandler nu begge filer som direkte entrypoints. Den uændrede parameterkontrakt `a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b` bindes til den reelle 55-filers implementeringsbundle `d5796289f645f1bcab6b4fe822c5ed6b0e919321013687302feb2139e814a286`. Browserlukningstesten bruger nu den faktiske genererede binding og actual-source closure over 78 offentlige moduler i stedet for en syntetisk bundlefixture. Begge måltests er grønne.
- Candidate G-rollback er uændret `c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8`/`7c7f2b4950b4ce7a04d560dde15dd93e408e045ca5e9ed4f9be33eac0255e89d` over 56 filer. Den tidligere integrated-hash `3192db304a6e613059cd66d1ae983583c3aaff832293bda978cdc03991bb49c3` bevares kun som revisionsspor for den ufuldstændige 44-filers lukning.
- En læsende live Supabase-kontrol gav `false/false/false`: migration-ledgerrelationen fandtes ikke, og hverken den nye trip-binding-RPC eller checkpointets integrated-state-RPC var installeret. Migrationerne er derfor fortsat ikke live. Den linkede migrationsliste og dry-run er den definitive stopgate før første write; fraværet må ikke omgås med gæt eller manuel ommærkning.
- GitHub-secretet `SUPABASE_DB_PASSWORD` er kun verificeret ved navn. Værdien er ikke læst, vist eller testet ved at gætte den, og Supabase-passwordet må ikke nulstilles som rutine. Hvis link/autentificering fejler, skal backend stoppe før writes og årsagen afklares.

## 4.0.321-kandidat – metadata-CAS og bounded RavScore-checkpoint (2026-09-03)

- PR #248 bestod exact-head-kildegate `33732430804` på `bc80821257c4f3c374df3135d98360ca9b02e836` og blev merged som `771dc75cb05b0c65e13ce63d8e737b250e0dc17d`. Det rettede backendworkflow henter den pinnede Candidate G-sourcecommit før kildegaten; frisk backendrun `33736292211` afventer terminalt bevis.
- Operational preflight `33729216244` beviste DMI-first `70.904/79.414` eksakte par og afgrænsede `8.510` reelle Copernicus-restpar. Den nåede 616 par før 1.200-sekundersgrænsen. Produktion `33729043877` gendannede præcis den generation, gjorde DMI READY og voksede den private progresscache 48.015 → 62.228 byte før samme kendte timeout; ingen central write, artifact eller deploy skete.
- Rodårsagen var intern: positive records blev checkpointet pr. shard, men gennemførte nul-resultatforsøg fandtes kun i RAM; 118-preflight og produktion kunne desuden skrive parallelle, divergerende immutable cacher, og keepalive brugte en anden én-fils cacheversion. Fire DMI-GRIB-cacher fyldte samtidig cirka 9,46 GB, så den ubeskyttede lille progresscache var udsat for LRU-udskiftning.
- Den lokale rettelse gemmer en hashbundet privat `IN_PROGRESS`-journal efter hver færdig shard, også ved nul records, og skriver altid shadow før journal. Kun eksakte dokumenterede product/pair-forsøg på samme reference springes over. `IN_PROGRESS` kan genoptages, men kan aldrig bestå `READY`, closure eller release.
- Alle Copernicus-writers deler nu den serielle `ravradar-weather-production`-kø og én kanonisk to-fils `copernicus-current-progress-v3`-cachefamilie; gamle prefixes er migrationsfallback. Keepalive og current-hour-gaten bruger samme to paths. Kun den isolerede 118-preflight får 2.700 sekunder; normal pilot og produktion beholder 1.200.
- De målrettede source-stage-, runner-, checker-, timeout-, keepalive-, workflow-, cachepreservation- og rollbacktests er grønne. Integrated bundlehash forbliver `3192db304a6e613059cd66d1ae983583c3aaff832293bda978cdc03991bb49c3`; score, modelbinding, geometri, punkter og offentlige data er uændrede. Ny exact-head og frisk 673 × 118/Feggesund-kørsel afventer.
- PR #247 bestod exact-head-kildegate `33725769649` på `88dab9f9db02132a92538ebf0f8fae7206ae0d5c` og blev merged som `1c05c03939083c635f7acc02690ee5d741f08df5`. Candidate G forbliver offentlig, indtil den særskilte Fase B-gate er lukket.
- Første exact-main-backendforsøg `33729278888` stoppede før eksterne writes, fordi det shallow checkout ikke indeholdt den pinnede Candidate G-sourcecommit. Turlagerworkflowet henter nu præcis den autoritative 40-tegns commit med depth 1 og attesterer `FETCH_HEAD` før `validate:source`; måltesten låser rækkefølge og eksakt én fetch.
- PR #246 bestod exact-head `33706215425` og blev merged som `7198b685f4bc9d86bd6432b049380f4279ab797c`; det er Phase A-kodegrundlaget med Candidate G fortsat som eneste offentlige model.
- Protected checkpointpublicering bruger nu service-role-only compare-and-swap med højst 16 MiB kanonisk checkpointpayload og højst 4 KiB metadatarespons. HTTP-wrapperen kan være lidt større. Normal post-write-verifikation læser ikke længere hele payloaden; fuld GET bruges kun ved reel restore/cache-miss.
- Same-payload retry er idempotent. Stale version, targetregression, invalid central state eller binding/privacydrift stopper fail-closed. Andet indhold på samme target stoppes også, med én eksakt overgang: 4.0.320-hash `082a5187…` fra sourcehead `7198b685…` må genattesteres til den platformsnormaliserede `utf8-bomless-lf-v2`-hash `35c45f8f…`, når kun continuation-hash og top-/companion-generation ændres, og resten er identisk.
- Checkpointet er føjet til den eksisterende no-history-trigger uden oprydning af gamle rækker. Restriktiv RLS afviser authenticated direkte læsning af current og historiske checkpointpayloads; CAS, validatorer og metadata-readback er service-role-only med låst `search_path`.
- Migration `20260903010000`, `supabase/schema.sql` og sikkerhedsinstalleren deler én eksakt genereret kontrakt. Readiness attesterer migrationsversion, funktionskroppe, trigger, RLS, ACL og security mode uden payloadread.
- Databasen validerer eksakt schema-6/Candidate G-envelope, 673 + 673 unikke dele, READY-paritet, kanoniske tider, bindinger, continuation-hash og privacy. JavaScript beholder replaymatematik og generationshash.
- Måltests for checkpoint, protected storage, private runtime, readiness, installer, release metadata og workflowrækkefølge er grønne. Geodata ændrer kun topversion 4.0.320 → 4.0.321; ingen zone, geometri, kystnormal eller land-/vandpunkt er ændret.
- Uafhængig read-only SQL-review fandt ingen P0/P1. Åbent før live state 6: remote Supabase dry-run/apply/readback, exact-head, 673 × 118, Feggesund 3 × 118, live Supabase før/efter-egress/database/lager med mindst 30 procent reserve, sikker merge, frisk fuld produktion, særskilt manuel Fase B og offentlig mobil-/desktopkontrol.

## 4.0.320-kandidat – deterministisk DMI-gridgenbrug (2026-09-02)

- Første integrerede aktivering er nu adskilt fra kode-/Candidate G-merget. Fase A må merge før 673 × 118, så cron kan opbygge den korrigerede cache med Candidate G fortsat offentlig. Et merge/push, schedule, watchdog eller almindeligt manuelt vejrjob kan kun vedligeholde Candidate G; legacy-Candidate føres gennem den eksisterende bro til current moderne Candidate G på samme head.
- State 6 kræver bagefter et særskilt manuelt `workflow_dispatch` med både `ravscore_integrated_first_cutover=true` og `EXECUTE-INTEGRATED-RAVSCORE-FIRST-CUTOVER-AFTER-CAPACITY-GATE`. Før DMI kræves forseglede central Phase-A-complete Candidate G med eksakt binding/manifesthash, dataset/reference, deployment-id, sourceHead, implementation closure og profil. Live public source/manifest/implementation genverificeres i deployleddet før begin-CAS. Wrong/orphan token og blandede operationer afvises.
- Bekræftelsen er kun operationsautorisation. Live Supabase før/efter, øvrig egress/lager og mindst 30 procent reserve skal være dokumenteret grønne før dispatch. Gamle forseglede planer/recovery bevares; controllerens 30/4/6-kontrakt og begge modelbundles/hashes er uændrede.
- Tofaselåsen og de direkte tests er lokale. Preflight `33695730459` attempt 2 nåede grøn DMI-terminal med 71.526/79.414 DMI-direct og gemte 364 Copernicus-par, men timeout gav intet 673 × 118-artifact; attempt 3 var endnu ikke terminal. Deltaet er ikke commit'et, pushet, exact-head-verificeret, merged eller live; Candidate G er fortsat offentlig.

- Hjemmeskærmsfunktionen er gjort robust med 192/512-pixels manifestikoner, 180-pixels Apple-touch-ikon, relative appgrænser og manifest-/ikonlinks på både forsiden og den eksisterende **Om RavRadar**-side. Om-siden forklarer trin for trin installation på iPhone/Safari og Android/Chrome på DA/DE/EN; ingen ny popup, model-, vejr-, geodata- eller brugerdataadfærd er tilføjet.
- Main-runs `33682062077` og `33687215451` opdaterede og gemte DMI-bulk-/zone-/GRIB-/researchcache og bevarede Copernicus-cachen; gammel main stoppede derefter ved exact-gap-selector før Copernicus-fill, 673 × 118 og deploy. Cacheprogressionen blev ikke mistet.
- Source-stage v2 binder hvert valgt Baltic-/AMM15-par til det valgte pinned produkts eget domæne. AMM15 kræver for samme eksakte par et komplet resultatløst Baltic-forsøg eller deterministisk target-/registry-/hashbundet `NOT_APPLICABLE`; timeout, manglende stage eller uafsluttet shard er ikke udtømning.
- Regionalt 1–3 timers derived hold er reduceret til en state-only markør bundet til præcis del, forecasttime, kildetime og alder. Den skaber ingen U/V, fart, retning, kystnormal strøm, gridprojektion eller pil, kan ikke autorisere nabotimer og er forbudt i target−48..−1-historikken. De relevante måltests er grønne, og den uafhængige exact-time-revision fandt ingen P0/P1.
- Beskyttet private-runtime-publicering rydder efter en CAS-fejl kun sit eksakte nyoprettede objekt, når frisk pointer-readback beviser, at objektet hverken er current eller previous. Ukendt readback sletter intet; rollbackretention og den oprindelige fejl bevares.
- Begge modelbundles og bindingsforbrugerne er nu synkroniseret: integrated `a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b`/`3192db304a6e613059cd66d1ae983583c3aaff832293bda978cdc03991bb49c3` over 44 filer/8 forbrugere og Candidate G-rollback `c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8`/`7c7f2b4950b4ce7a04d560dde15dd93e408e045ca5e9ed4f9be33eac0255e89d` over 56 filer. Den fokuserede slutmatrix er grøn; næste gate er commit/push og GitHubs exact-head.

- Fortsættelsesrun `33645673684` gendannede shardcachen, men initialinspektionen afviste korrekt uforseglet state, før fill kunne fortsætte. Checkeren accepterer nu en fuldt valideret partial cache kun under `--allow-nonmatching-seal`; strict og terminal `--require-complete` kræver uændret et activation-complete seal. Måltesten dækker alle tre udfald.

- Exact-head `33627490090` bestod. Preflight `33632361928` nåede grøn DMI-terminalgate og fandt 7.889 eksakte operationelle Copernicus-restpar; gammel all-or-nothing-persistens tabte færdige spatialshards ved timeout.
- Copernicus-rangeproducenten checkpoint'er nu hver valideret shard som uforseglet privat state. Ét hard-bounded 1.200-sekunders forsøg pr. workflowrun gemmer progression ved failure, og senere runs henter kun resten. Kun komplet target..+117 kan forsegles `OPERATIONAL_COMPLETE`; DMI-first, model, score, geometri og punkter er uændrede.

- Isolerede preflights viste, at DMI leverede DKSS-filer, mens titusinder af high-level nearest-kald genopbyggede samme grid-søgestruktur. Producenten genbruger nu ét message-lokalt ecCodes-nearest-handle med `CODES_GRIB_NEAREST_SAME_GRID`; smoketesten kræver low-level API'et, så den gamle langsomme vej ikke kan passere.
- `GRID_LOOKUP_VERSION=9`, `md5GridSection`, ecCodes API-version og bindingsversion invaliderer kun processed cache. Den offentlige legacy-`gridDefinitionSha256`, målte historik, provenance, state, recovery, sampling-/lagvalg og 5 km-grænse er uændrede.
- Eksakte currenttimer behandler fortsat U/V og vandstand; valgfrie DKSS-felter følger tretimersstride. Checkpoint sker senest efter otte afsluttede assets eller 60 sekunder og tvinges ved interruption, collectionslut og exception.
- Main-run `33591129416` hentede DMI-assets, men den gamle parser stoppede på tekstlig gridmetadata og deployede intet. Den lokale 4.0.320-parser accepterer kun finite tal og fejler fortsat lukket ved ugyldig metadata.
- DMI-first, exact-gap Copernicus, 118-timersgaten, Feggesund-reglen, model-id/state, `HISTORY_INCOMPLETE`, scoresemantik, geometri og punkter ændres ikke. Exact-head, frisk 673 × 118-currentpreflight, særskilt Feggesund 3 × 118-wavebevis, merge, fuld produktion og offentlig desktop-/mobilverifikation afventer.

## 4.0.319-kandidat – integrated-first med measured-only historikopbygning (2026-09-02)

- Den afsluttende lokale releasegate fandt to stale tekstmarkører fra før de stærkere DMI-refaktoreringer. Kildegaten binder nu den faktiske cache-key/row/native-time-kontrol og den gældende nested `resetWaveRowCount`-registrering; runtimekode og dataadfærd er uændret.
- Slutbundles er forseglet og lokalt måltestet: integrated `modelContractSha256=a226e7d10f5c9fa94e122c0e4e3dc1367f1d5e44e763593e4568ac8a3ed1b14b`/`modelBundleSha256=db475a1bbb1b85fe3e0277b8687d6f1edd6dd8d74e0d6fb4df748f955d5bafe1` over 44 filer/8 deklarerede forbrugere; Candidate G-rollback `modelContractSha256=c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8`/`modelBundleSha256=ea22921e298a03ed1ef8787a4dbd79fd4fdf1a9b8e188d3c4b44e03f16fdceb0` over 56 filer. Exact-head `33577887262` fandt en Candidate G-rollbackregression i calibration-ceiling; den symmetriske fem-validator-rettelse og fire måltests er grønne. Exact-head `33580532775` passerede derefter hele model-/rollbackkæden og stoppede kun på to stale DMI-testassertions; den runtime-neutrale testrettelse er grøn 21/21. Restkontrollen fandt desuden én gammel syntetisk live-current-fixture uden den nyere downloadindholdsbinding; fixture-only-rettelsen er grøn og ændrer ingen produktion. En samtidig hydreringstest var kun lokalt startet med WindowsApps-Python og er grøn med projektets bundled Python. Ny exact-head, slutligt 118-timers/Feggesund-bevis, merge, produktion og offentlig browserkontrol afventer.
- Supersederer den tidligere regel om, at en privat Candidate G-rollback skulle være 673/673 READY før første integrerede cutover. State 6 må gå online, når den direkte og operationelle akse er komplet med præcis 118 timer fra current til +117 for 673 kystdele og begge modes.
- Manglende ældre præ-target-historik giver fortsat score som `HISTORY_INCOMPLETE` med konservativ lower/upper, dækning, tydelig DA/DE/EN-advarsel og `calibrationEligible=false`. Manglende direkte eller operationelt input er fortsat `UNAVAILABLE` og stopper releasen.
- Den private Candidate G-side er eksklusivt enten 673/673 `READY` eller `BUILDING_MEASURED_ONLY`/`MEASURED_ONLY` med 673 målte fortsættelser og `activationReady=false`. Warmup er ikke offentlig, shadow, controllerstatus, automatisk fallback eller rollbackbevis; manuel Candidate G-rollback åbner først ved reelt READY.
- Checkpointschema 4 og den parrede READY companion er uændret. Under measured warmup skal build, save og protected publish være eksplicit `NOT_APPLICABLE_DURING_MEASURED_WARMUP`; tilfældigt skip eller ghost proof er en fejl.
- Aktiv integreret drift kan ved faktisk fraværende eller legitimt udløbet privat state bruge state-less same-model cold replay fra verificerede målinger. En tilstedeværende ugyldig eller manipuleret state er fatal, og Candidate G-only state kan ikke bruges som integreret continuation.
- Cold replay og warmup må ikke bruge syntese, carry, neutral nulstrøm eller generelt nabolån. Migrationens 40-timers sammenhængende WAM-bro forbliver migration-only. Den eneste operationelle nabo-undtagelse er Feggesund/`DK-B05-11`: direkte lokal DMI-WAM vinder; kun når hele den direkte bølgetuple mangler, må samtidige direkte verificerede `DK-B05-10` + `DK-B05-12` danne en 50/50 energikonsistent wave-only-proxy uden geometri-, punkt-, kystnormal-, current-, history- eller recoveryændring.
- Feggesund-proxyen fører `LOW|MODERATE|HIGH` uenighed, tydelig DA/DE/EN-advarsel og `calibrationEligible=false` gennem public/tur/observation — også ved `FULL_HISTORY`. Release kræver en privat, hashbundet 3 × 118-ledger med præcis 354 accepterede direkte/proxyinput, nul manglende og ingen offentlig proof-/koordinat-/råværdilæk.
- Schema 3 forsegler `OPERATIONAL_COMPLETE` med den hårde target..+117-akse, mens målt direkte target−48..target−1 er rådgivende warmuphistorik. Den rådgivende del må være ufuldstændig uden at fjerne score, men skal give `HISTORY_INCOMPLETE`, offentlig advarsel og `calibrationEligible=false`.
- Et særskilt branch-`workflow_dispatch` kan nu lokalt køre en afgrænset 118-timers data-preflight: DMI, tre save-trin, payloadfri terminalgate, operationel selector/checker, weather-update og integreret audit. Det kører ikke source/full/release/admin/Pages/deploy/browser og må kun gemme én privacy-safe rapport.
- Historisk 4.0.320-regel, supersederet af 4.0.329: DMI-cache-backfill kopierede kun en hel donor-time fra samme kompatible registry ind i en manglende eller strukturelt tom time. Gældende regel tillader alene exact-proof-gated, komponentatomar currenttuple-merge af samlet U+V+`sources.current`; øvrige felter, kilder og `processedSteps` bevares, og et halvt/uattesteret donorpar afvises. Alle saves sker fortsat før `DMI_READY`/strict-anchor-terminalgaten.
- Run `33520738058` fandt en efterfølgende lokal fasefejl: tidlig current-cache-health kunne være grøn, selv om den senere sampling-/gridvektoroprydning ville fjerne strømparret. Health-kontrollen bruger nu samme autoritative `samplingPoint` og top-level U/V-gridpar som slutoprydningen, så en beskadiget cache udløser DKSS-recovery i både Candidate G-drift og den nye model.
- Runs `33510636195` og `33512163102` behandlede HARMONIE/WAM, men nul trin i `dkss_idw`, `dkss_nsbs` og `dkss_lf`. `DMI_STRICT_CURRENT_ANCHOR_MISSING` var derfor ikke bevis for bred upstream-DMI-mangel. Cachelinjen førte tilbage til det negative run `33498108421`; den lokale rodårsag var stale preferred-run-fastholdelse uden fremskift, en “deployed donor” der blot kopierede samme progressive cache, og gamle DKSS-`processedSteps` uden strict anchor.
- Rettelsen binder ét jobtarget før DMI og bevarer snapshotet over UTC-timeskifte. En ældre preferred run må kun beholdes foran en nyere moden run ved kendt cadence og højst én cadences lag; ukendt cadence vælger den nyere modne run. Uden strict anchor prioriteres/genbehandles DKSS i den normale loop. En uafhængig offentlig Candidate G-DMI-donor under `RUNNER_TEMP` er valgfri og strict-valideret; frisk officiel DMI fortsætter uden donor.
- Den nye models første `integrated-cutover` bevarer den særskilt checkpointede WAM-historikbootstrap før den normale loop, hvor den kan fortsætte over flere forsøg. Den efterfølgende loop får seks collectionpladser og sætter DKSS foran WAM alene uden strict anchor; normal drift bevarer to. DMI-first og Copernicus alene som exact-gap-supplement er uændret. Ingen score-, geometri-, kystnormal-, punkt- eller private dataændringer indgår.
- Warmup bærer `calibrationEligible=false` gennem controller, tur-/observationsbindinger, admin, central hydration og reconciliation. `true` kræver en forseglet full-history-audit med komplet 210/673-, privacy- og modelbinding.
- Der tilføjes ingen ny controllerstatus, transition eller offentlig shadowmodel. De eksisterende integrated-first-måltests samt `test-dmi-scheduler-active-zones`, `test-dmi-bulk-model-download`, `test-workflow-validation-order` og Python-`py_compile` er grønne; frisk 118-timers preflight, exact-head, merge, frisk fuld produktion/releasegate/artifact/Pages, aktivering, Feggesund 3 × 118-ledger og offentlig desktop-/mobilverifikation afventer. Candidate G/4.0.316 er fortsat den eneste offentlige model.

## 4.0.318-kandidat – PR #244 merged; målt legacy-WAM-rebuild og sikker produktionskø (2026-09-01)

- PR #244 bestod den opdaterede exact-head-kildegate `33452730102` og blev merged som `27906d7d83883622d87d66b141869302b016d6c6`.
- Push-run `33471225980` blev annulleret før jobs, da den daværende enkelt-pending-concurrency lod et watchdog-dispatch erstatte det. Efterfølgeren `33471276238` stoppede derefter sikkert i legacy-WAM-kæden på manglende same-cell-bølgeproveniens og efterfølgende manglende strengt verificeret DMI-currentpar. Der blev ikke skrevet central vejrcache eller andre beskyttede data, og der blev ikke bygget artifact eller deployet Pages.
- Den lokale remediation behandler cache-first som optimering: afviste legacy-`PART::`-bølgerækker fjernes alene fra den private cache, et partial checkpoint gemmes, og bølgerne genhentes målt gennem den normale DMI STAC/GRIB-vej. Strøm, vind, vandstand, temperatur og punktidentitet bevares; manglende live-WAM stopper fortsat fail-closed.
- Den integrerede wave-bootstrap-resolver, forlænget runtime, force-refresh og first-cutover-attestering kan nu kun aktiveres af den eksakte action `integrated-cutover`. Schedule, watchdog og manuel Candidate G-vedligehold kan ikke starte den integrerede bootstrapvej.
- Produktionsworkflowet bruger `queue: max` sammen med `cancel-in-progress: false`. Watchdoggen henter den ufiltrerede runliste, filtrerer `main` lokalt, fejler lukket ved ukendt historik og gentager hele kontrollen umiddelbart før dispatch; begge beslutninger skal være positive.
- DMI/WAM-regressionerne er grønne 20/20, wave-validatoren 26/26 samt integreret generator, watchdog og workflowkontrakter er grønne. Ny exact-head, frisk fuld produktion/Pages og offentlig browserverifikation udestår. Candidate G er fortsat sidste offentlige model; state 6 er ikke live.

## 4.0.318-kandidat – strict DMI-kystdelscache og stabil dansk forecastkalender (2026-09-01)

- Retter en UTC-midnatsflaky Spørg RavRadar-test, så GitHubs kildegate bruger samme `Europe/Copenhagen`-kalender som appen.
- En DMI-cache kan kun genbruges, når dens aktive `PART::`-set er eksakt, og mindst ét finite U/V-par på samme række har fuld native provenance i `target−48..target+117`.
- Den valgte fallbackcache skrives atomisk til den fil, targetregistryen faktisk læser; normal og WAM kan ikke rapportere producentsucces med nul strict par.
- Ingen scoreformel, modelbinding, geometri, land-/vandpunkt eller privat data ændres. Exact-head, merge og frisk produktions-/Pagesbevis udestår.
- Første PR #244 exact-head `33450446237` fandt én forældet releasegate-assertion efter helperudtrækket. Attesten følger nu den fælles registry→helper-kontrakt; målrettet releasegate er grøn, og opdateret exact-head afventer.

## 4.0.318-kandidat – DMI/WAM-progressionscache og privat punktkandidat (2026-08-31)

- PR #242 bestod exact-head `33408976253` og blev merged som `29f39cce44ffe6e3a1c14d5b58e991b61da2faba`. Produktion `33412497717` passerede Candidate G-attesteringen og kildegaten, men stoppede i DMI/WAM før artifact, Pages og activation.
- En inaktiv privat punktkandidat kunne køre efter et fejlet DMI-producentforsøg og dermed forhindre de efterfølgende progressive caches i at blive gemt. Rettelsen kører kun kandidaten efter success og lader den aldrig blokere offentlig produktion.
- Progressive GRIB-, DMI-zone- og current-researchcaches gemmes nu efter ethvert ikke-annulleret producentforsøg. Den hårde WAM-gate er uændret, men dens begrænsede payloadfri fejlkode bliver synlig uden private data.
- DMI/WAM 18/18, integreret generator og reusable-production-workflow er målrettet grønne. Candidate G er fortsat offentlig; exact-head, merge, frisk produktion og browserbevis mangler.

## 4.0.318-kandidat – PR #241 merged; legacy-profilattestering lokalt rettet (2026-08-31)

- Denne topstatus superseder ældre topresumeer nedenfor, men bevarer dem som revisionsspor.
- PR #241 bestod exact-head-kildegaten i run `33397737159` og blev merged som `origin/main a1ce7632b4262d742ec4a8a59746a61241c3b79a`.
- Mergeproduktion `33400836760` passerede den tidligere Højbjerg/bearing-gate og beviste dermed den smalle `360→0`-rettelse. Den stoppede derefter fail-closed i den lokale legacy-kildeattestering, før DMI, beskyttede writes, artifact og Pages; Candidate G og den offentlige side blev ikke ændret.
- Rodårsagen er reproduceret: attesteringens testfixture tillod kun 11 profilfelter, mens den fastlåste 4.0.316-producent og den aktive offentlige Candidate G-manifestform har 20. Den lokale branch `codex/ravscore-legacy-profile-attestation` validerer nu den fulde eksakte feltmængde, readiness/advisory-konsistens og bit-for-bit samme profil i manifest og conditions. Ukendte felter og blandede profiler stopper fortsat.
- Målrettet legacy-, activation-, workflow-, deploy- og cutover-matrix samt privacy-sikker offentlig manifest/payload/53-fils source-closure-verifikation er grøn. Ingen private conditions-payloads, koordinater, rå U/V, geometri eller land-/vandpunkter er læst eller ændret.
- Candidate G/4.0.316 er fortsat eneste offentlige model. Ny exact-head, sikker merge, én frisk 4.0.318-produktion og offentlig desktop-/mobilverifikation udestår.

## 4.0.318-kandidat – nyeste checkpoint efter source-merge, workflowfixes og bearing-360 stop (2026-08-31)

- **Denne topstatus superseder ældre topresumeer nedenfor.** PR #238 (modelkilden) er merged som `origin/main 57f76d716310060e0d629c9f9d3691d386a2dd58`. Workflowfixes fra PR #239/#240 er derefter merged til `origin/main be81005b50294f54367f154c393bb27910e16c6f`.
- **Nyeste sikre produktionsstop:** Produktion `33391418061` og `33393684620` stoppede fail-closed før DMI, beskyttede writes, artifact og Pages. Den konkrete blocker var én aktiv offentlig Højbjerg-del i `DK-B04-01` / `dk-b04-01-national-part-03`, hvor en afrundet bearing stod som `360`, mens den aktive kontrakt kræver intervallet `[0,360)`.
- **Smalt lokalt hotfix:** PR #241 normaliserer kun afrundet `360` til `0` og ændrer ikke geometri, zoner, land-/vandpunkter eller kystnormal. Første exact-head-CI `33394343851` stoppede ved stale bundle-/binding-consumers; senere gates blev derfor ikke bevist. Bundle-/binding-consumerne er nu regenereret og målrettet lokalt verificeret; opdateret exact-head afventer. Ingen produktionsdata blev rørt.
- **Nyeste lokale bindinger:** Integrated `modelBundleSha256=e880d5425e6f7b93d8afc99cddf491e58ad5a4a2ab055f8e4455193609c90a73`; Candidate G-rollback `modelBundleSha256=4ccc2081982677aadbb47a5ee7d6f2b99fdcb7e42113e73029d5c60323a5ee96`. Candidate G er fortsat eneste offentlige model. Opdateret exact-head, merge, frisk produktion og offentlig desktop-/mobilverifikation udestår fortsat.
## 4.0.318-kandidat – source-attesteret målt first-cutover (2026-08-30)

- **Nyeste offentlige baseline:** Produktion `33368963614` på uændret `origin/main 8c03e25d` er grøn gennem build, frisk fuld validate, releasegate, protected sync/artifact og Pages; `rr-20260831074016-210` er komplet 210/673. Det er Candidate G/4.0.316-bevis, ikke state-6-bevis.
- **Lokal slutlukning:** Workflowet er opdelt i orchestrator/build/deploy, alle 40 direkte readers er migreret, role-aware workflowkontrakter og public-integrated 210/673 + 78 browsermoduler er grønne, profil/cutover/8-consumer-binding er grøn, assistentens state-6-fixture er fast i `validate:source`, og slutreviewet fandt ingen P0/P1. Exact-head, merge, frisk state-6-produktion, Feggesund 3 × 118 og offentlig desktop/mobil udestår.
- **Nyeste Candidate G-drift:** Normal produktion `33345476979`/`rr-20260831010337-210` var første grønne recoverybevis på den gendannede `c58deb78`-baseline. Det tidligere external-watchdog-`workflow_dispatch` `33347230240` (01:19–01:28Z) bestod fuld DMI, validate, releasegate, storage gate og Pages og publicerede `rr-20260831012407-210` (genereret 01:24:07Z, reference 00:00Z) komplet 210/673, `VERIFIED_ONLY`, med nul syntetiske samples. Candidate G er 0/210 aktiv på grund af historikmemory. `33343469247` og `33344823000` var transient-503-stop i build/prepare uden deploy; bounded retry-hotfixen er produktionsverificeret gennem PR #237, exact-head `33352520408`, merge `8c03e25d`, backend `33352661061` og fuld produktion `33352634365`; automatisk run `33354263148` publicerede `rr-20260831034128-210` komplet 210/673. Offentlig visuel desktop-/mobilkontrol er fortsat åben.
- **Endelige lokale 4.0.318-bindinger:** Integrated `modelContractSha256=778db7aa3946f925607a8304daa42ed17dd30294e4a51bf6d895d7293e84c4e7`/`modelBundleSha256=e880d5425e6f7b93d8afc99cddf491e58ad5a4a2ab055f8e4455193609c90a73` over 43 filer/8 consumers. Candidate G-rollback `modelContractSha256=c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8`/`modelBundleSha256=4ccc2081982677aadbb47a5ee7d6f2b99fdcb7e42113e73029d5c60323a5ee96` over 55 filer.
- **Lokal kontraktlukning:** `ravradar-production-workflow-outcome-v2`, Spørg RavRadar-skeln mellem historikmangel/direct missing og DA/DE/EN-plain-language om firetimers energivægtning/højst 15 % dæmpning er måltestet. Ét aktivt 15-minutters kontroljob diagnosticerer/reparerer vejrdrift og må ikke duplikere scheduler/watchdog eller blindt redispatche.
- **Første produktionsbase efter nødrollback:** PR #236 gendannede den eksakte 4.0.316/Candidate G-tree på `origin/main` `c58deb78`. Exact-head `33342157517` var grøn, og post-merge-produktion `33342219152` gennemførte fuld validate, releasegate, artifact og Pages. Det daværende første post-merge-manifest var `rr-20260830234144-210` med 210 zoner/673 kystdele; den nyere offentlige sandhed står ovenfor.
- Tilføjer eksplicit, planforseglet historisk vedligehold fra H0 til checkoutets H1 uden nye controllerfelter: `candidate-historical-maintenance` bruger `historical-refresh-begin/complete/abort`, og `integrated-historical-maintenance` bruger `integrated-historical-maintenance-begin/complete/abort`. Direct historisk Candidate H0→integrated H1 bruger fortsat en immutable `IntegratedReturnPlan`. Ordinary Candidate-/integrated-maintenance kræver uændret exact current binding og må ikke brede de historiske undtagelser ud. Controller-v4 forbliver præcis 30 felter, fire statusser og seks transitionstyper.
- Lukker den tvetydige Pages-fejlvej med en todelt exact-target recovery: Kun bevis for `FAILED_BEFORE_PAGES_ACCEPTANCE` må gendanne den forseglede source. Ved tvetydig Pages-start, hvor source stadig er synlig, genudgiver en isoleret writer de eksakte hash-/størrelses-/artifactbundne targetbytes; en separat finalizer uden Pages-rettighed kræver stabil targetobservation, exact main/PENDING/CAS og skriver derefter controller/profil atomisk. Tredje/mixed/reversed hash, manglende eller ændret plan, stale CAS og udløbet evidens stopper fail-closed. Den verificerede `pages-recovery-*`-deployment bevares som næste source-lineage.
- Gør state-6-`HISTORY_INCOMPLETE` operationel gennem hele den offentlige 118-timers akse (aktuel time + 117, fem kalenderdage), når hver times direkte obligatoriske input er gyldige. Brugeren får lower/upper/spænd/dækning og en tydelig DA/DE/EN-advarsel, som forsvinder ved `FULL_HISTORY`; `calibrationEligible=false`. Direkte inputmangel er fortsat `UNAVAILABLE` for den berørte time og må ikke skjules med interpolation, carry eller nabozonelån. Spørg RavRadar skelner disse to situationer. Den offentlige forklaring beskriver fire timers energivægtet halvering og højst 15 % dæmpning i almindeligt sprog uden intern W/N/T/EWMA-jargon; måltests er grønne, mens exact-head/offentlig kontrol udestår.
- Produktions-outcome-kontrakten for 4.0.318 er `ravradar-production-workflow-outcome-v2`: den payloadfri exact-key-kontrakt omfatter også historical actions samt recovery writer/finalizer/gate. Kode, releasegate og måltests er lokalt synkroniseret; dette må ikke overclaims som exact-head-/produktionsverificeret endnu.
- Bevarer 4.0.317 som et merged, men aldrig deployet checkpoint: PR #235 bestod exact-head `33332106627` på `30306a51` og blev merged som `a584d1cf`; mergeproduktion `33333490853` stoppede ved aggregate Candidate G-resolveren før DMI/Copernicus, scorebygning, beskyttet state/cache/checkpoint/adminskrivning, artifact, Pages, deploy eller activation. Den offentlige kilde var komplet 210/673 med 0 `READY` og 673 kanoniske warmupstates. Candidate G/4.0.316 og central profil blev ikke ændret.
- Deler første cutover i præcis to sikre datagrene. `candidate-g-migration` kræver 673 kanoniske `READY` schema-2-states, ét fælles target og identisk source/active samplingkontekst. Kun en samlet source-attesteret kanonisk warmup/missing-population eller et legitimt source→active-kontekstskift må vælge `genuine-cold-start` ved produktionstarget. Det push-only controllercutover kan tilsvarende starte fra én af to forseglede Candidate G-kilder: rowless exact legacy bruger `expectedVersion=0`/`legacySourceRequired=true`, mens en verificeret bridge-complete bruger exact current Candidate-marker, den aktuelle centrale CAS-version og `legacySourceRequired=false`.
- Hydrerer Candidate G-manifest, conditions og kildens eksakte `coastal-parts-v2.json` som én valideret kildeenhed og gemmer kilderegisteret isoleret. Det aktuelle aktive register materialiseres separat fra central adminkonfiguration før targetvalget. Ingen geometri, land-/vandpunkter eller kystnormal flyttes eller omskrives.
- Gør targetoverdragelsen entydig som kanonisk `YYYY-MM-DDTHH:00:00Z` mellem Node-resolver og Python-WAM. Aggregate-output indeholder kun mode, target, antal 673 og source-attestation; ingen state, evidens, koordinater, private payloads eller rå U/V.
- Afviser fortsat malformed, reconstructed, tampered, fremtidig eller ukendt state, forkert stateKey/model/schema, part-/zonesætmismatch, blandet migrationsmål uden legitim cold-årsag, en tidligere afvist ugyldig integreret continuation/checkpoint og uattesteret cold-start før DMI og mutation.
- Lader state 6 genuine cold start genafspille 0–48 faktisk tilgængelige, proveniensverificerede timer plus reel target. Alle WAM-timer i denne gren skal være exact native med `maximum_interpolation_hours=0`; `INTERPOLATED_COLD_START` fejler lukket. Højst fire timers same-run-interpolation forbliver afgrænset til Candidate G-migration/generisk acquisition. Den separate Candidate G-rollbackgren starter eksklusivt fra sit eget målte replay, må ikke hybridiseres med legacy/private continuation eller integreret state og skal selv nå `READY`, før checkpoint/cutover kan passere. Der gives ingen dobbelt targetcredit.
- Bevarer WAM-bootstrapcheckpoints og en eksisterende progressiv DMI-/WAM-cache efter både producersucces og reel producerfejl, men ikke efter cancellation. Genbrug skal stadig bestå byte-, run-, collection-, grid-, celle-, target-, horisont-, provenance-, 210/673-, validate- og releasegates; delvis cache er aldrig readiness.
- Gør Candidate G-vedligehold reachable fra en rowless exact legacyprofil: schedule/watchdog og manuelt vejr vælger `candidate-legacy-maintenance`, transition `LEGACY_CANDIDATE_G_REFRESH_BEFORE_INITIAL_CUTOVER` og CLI `legacy-refresh-begin/complete/abort`. Begin skriver `CANDIDATE_G_PENDING` med active/source legacy og requested current Candidate under bevaret legacyprofil. Complete/target-reconcile kræver exact offentlig implementation+210/673, sætter kun current Candidate aktiv/profil, bevarer `initialCutoverRequired=true` og sætter `legacySourceRequired=false`; abort/source-reconcile bevarer legacy public/profile og `legacySourceRequired=true`. Legacy-markøren består efter complete med exact current Candidate og fire `null`-returnfelter gennem senere pre-cutover maintenance; den må kun arves, aldrig opstå ved relabel, og `legacySourceRequired` følger den faktiske sourcebinding. Den særskilte four-hash-lineage `CANDIDATE_G_REFRESH_BEFORE_INITIAL_CUTOVER` bruges kun efter et sikkert afbrudt integreret first-cutover-forsøg og bevarer Candidate G-profilen samt `returnPlanSha256`, `integratedReadinessSha256`, `integratedPublicAuditSha256` og `integratedManifestSha256`. Controller-schemaet er nu `ravscore-operational-model-activation-v4` med fire statusser, seks transitioner og præcis 30 felter inklusive source/requested implementation-closure-hashes. Kun push må forsøge `integrated-cutover`; vedligehold må aldrig skrive `INTEGRATED_PENDING`, aktivere state 6 eller skabe historik.
- Bevarer state-6-kvaliteterne `FULL_HISTORY`/`HISTORY_INCOMPLETE`/`UNAVAILABLE`, same-model-nøddrift, Candidate G-rollback-READY-gaten og den samlede 20/50/30-model uændret. Ingen syntetisk historik, interpolation af strøm, nabozonelån, geometri-/punktændring eller empirisk præcisionspåstand tilføjes.
- **Status:** De målrettede lokale controller-, historical-maintenance-, exact-target-recovery- og workflowtests er grønne. Fuld `validate:source` på kandidatens endelige træ, egen exact-head, merge, frisk fuld 4.0.318-produktion/releasegate/artifact/Pages, Feggesund 3 × 118 og offentlig 210/673 current/fem døgn desktop-/mobilverifikation udestår. Candidate G/4.0.316 er fortsat eneste offentlige model.

## Historisk 4.0.317-kandidat – integreret RavScore state 6 under DEC-0110/DEC-0112 (2026-08-30)

- Samler næste RavScore under DEC-0110/DEC-0112 som én modelkontrakt: `RRS-COASTAL-PROCESS-INTEGRATED-1.1.0`, state `6.0.0`, variant `COASTAL-SUPPLY-MOBILISATION-BOUNDED-WAVE-APPROACH-HUNTABILITY-2`, profil `cn-003-015-in10-out8-full24-cos48-gap3-wave4-48-historybounds12d-lastmileewma4-tail40-atten15-v5`, komponent `ravscore-components-huntability-delivery-mobilisation-bounds-v5`, forklaring `ravscore-explanation-integrated-bounds-v5` og 20/50/30.
- Fastlåser den lokale 4.0.317-releasekandidats 11-feltsbinding til `modelContractSha256=778db7aa3946f925607a8304daa42ed17dd30294e4a51bf6d895d7293e84c4e7` og den reproducerbare 43-filers transitive bundle `modelBundleSha256=74bfc42bb008f6743f374fc35201d3ea6f81f6e360c99873541fed83eeadcbae`.
- Forsegler migrations-/rollback-oraklets faktiske offentlige Candidate G-kilde som produktionsverificeret 4.0.316 på head `49dd4cb454656bdf629e5df760176705e38d2cb0`/tree `975c3e9432cea7780564ffd56766bc1f0a0a9763`, central switch `RAVSCORE-PROFILE-SWITCH-4.0.316`, source contract `2f888a16190e9e43e44536536029f1b0021a1b850195524aa2312664ca74810b` og 53-filers closure `a366b4a64fc3ccc8f1b94f3fed24b3ce03ea23d906396bc8bea183338c5d2606`. PR-, build- og deployverifikation henter og attesterer denne eksakte pinned kilde, også i shallow checkout.
- Fjerner den historiske 13-timers helscore-gate. Et langt stærkt udgående forløb kan fortsat gøre transportbeviset 0, men det beviser ikke, at ravlageret er tømt, og nulstiller ikke søgeforhold eller mobilisering.
- Tilføjer et afgrænset sidste-mile-led fra den kausale energivægtede bølgeapproach med fire timers halveringstid, afledt som `W/N/T` med en ældre hale. DMI-WAM `FROM` roteres præcis én gang +180° til `TOWARD` mod den uændrede eksisterende kystnormal. `normalAlignment` er det energivægtede normalmoment divideret med aktivitet, `approach=clamp((normalAlignment+0,25)/1,25,0,1)`, `factor=clamp(1-0.15×W×(1-approach),0.85,1)`, og `delivery=supply×factor` anvendes præcis én gang. Bølger kan aldrig skabe eller øge supply; den rå totalscore kan højst dæmpes 7,5 point før slutafrunding; den viste heltalsscore kan derfor ændres 8 point. Aktiv direction-missing fejler lukket. Kun `waveHeightM=0` er eksakt calm og neutral; `wavePeriodS` skal stadig være finit og ikke-negativ. `waveHeightM>0` med `wavePeriodS=0` er `INVALID` og fejler lukket.
- Bevarer erkendelsesgrænsen: `physicalDeliveryResolved=false`, fysisk interval `null` og ingen påstand om empirisk højere fundpræcision. DDM 2024/v2's officielle 50 × 50 m-grid har moderne søopmåling, dybde/kilde/opmålingsår og også lavtvandsdata fra satellit/lidar; det er ikke fravalgt for mangel på lavtvandsdata. Men interpolerede utilstrækkeligt dækkede celler, generaliseret 1:100.000-kystlinje og fravær af dynamiske revler/ripkanaler/bølgeopløst surfzone gør det kun til statisk kontekst, ikke scoreinput. Rainville m.fl. 2026 er kun buoyant-object-analogi og ikke ravkalibrering. Ingen kystnormal, geometri eller land-/vandpunkter flyttes.
- Behandler fortsat faldende vand tosidet og score-neutralt: noget mobilt rav kan føres søværts, mens lavere vand samtidig kan blotlægge eller gøre fastholdt rav bag revler lettere at afsøge. Vandstandstrend bliver ikke en ekstra “hele vandsøjlen”-strøm oven på DMI/Copernicus-U/V.
- Erstatter den foreløbige cutover med `candidate-g-schema2-signed-current-reweight-bounded40h-wave-approach-to-integrated-schema6-v5`. Migrationen validerer og genvægter kun Candidate G's signerede, allerede afledte kystnormale currentevidens; den læser/kopierer ikke rå U/V og påstår ikke lighed med en rå genberegning.
- Genopbygger wave-approach fra 40 private præ-target-positioner i ét sammenhængende DMI WAM-run pr. anvendt collection med same-cell native provenance. Kun WAM-gap mellem native endepunkter højst fire timer fra hinanden i samme run/collection/grid/celle må interpoleres. Udeladt EWMA-hale er højst `1/1024`, og konservativ rå-scorefejl er højst `0.01171875` før afrunding. En aggregate-only gate kræver præcis 673 gyldige schema-2-states og ét fælles kanonisk target; mixed target, invalid state eller utilgængeligt coherent run stopper fail-closed og bevarer Candidate G offentlig. Ingen syntetisk eller offentlig historik dannes.
- Versionerer ægte cold start som `bounded-private-48h-history-cold-replay-v3` med 0–48 private kausale positioner plus reel target og eksakte count-/transitionfelter. Også 48/48 er `HISTORY_INCOMPLETE`, indtil 288-timers wave-tail closure eller attestert migration/continuation. Candidate G-rollback `integrated-schema6-to-candidate-g-schema2-v3` bruger samme targettid uden dobbelt recovery-credit. Den aldrig-offentlige schema-5-kandidat kan kun migreres fra et eksakt historisk `READY`-punkt gennem `integrated-schema5-ready-point-to-schema6-history-bounds-v1`; derefter fortsætter state fra privat hashbundet runtime eller state-6-checkpoint. Offentligheden får kun de fire schema-4-livefiler.
- Tilføjer numerisk konservativ `HISTORY_INCOMPLETE`: gyldige direkte scoretimeinput giver vist lower bound samt upper bound, spænd, årsager og historikdækning gennem hele 20/50/30-kæden; manglende direkte input giver fortsat `UNAVAILABLE`/`null`. Currentvinduet er 48 timer, bølgemobiliseringens usikkerhedshale 288 timer og last-mile-halen 40 timer. 168 timers researchretention har ingen scoreeffekt.
- Binder `FULL_HISTORY`/`HISTORY_INCOMPLETE`/`UNAVAILABLE`, bounds, advarsel og `calibrationEligible=false` til startup/detaljer/hashes, current/fem døgn, rangering/beste tidspunkt, strand/waders, DA/DE/EN, lokal/Edge-assistent, ture/observationer, admin/ekspert, central profil, scheduler, checkpoint/recovery/rollback og audits. Numerisk score rangerer først; full history vinder kun et eksakt tie. Trip-/observationspersistens af lower/upper/span/coverage/reasons er lukket lokalt gennem klient, immutable snapshot, DTO, Edge, SQL og målrettede tests. Sekundære bedste tider og alternative kystdele fører nu deres egen kvalitet, bounds, coverage og reasons: `HISTORY_INCOMPLETE` vises med kompakt markør og interval, mens `UNAVAILABLE` aldrig viser en opdigtet score. Den atomisk checkpointparrede READY rollback-companion er implementeret som checkpointschema 4/cache-v2 med grønne serializer-/protected-storage-tests; same-reference publish/restore sammenligner både `generationSha256` og hele den validerede companion før første mutation og stopper fail-closed ved divergens.
- Gør kystdelsstaging dual-state og atomisk: schema 3 indeholder både den eksakte integrerede state-6-aktivering og en eksakt Candidate G-rollback-companion med hver sin hash samt fælles parhash. Kun `POINT_ACTIVATION` må vælge companionen; cross-part, cross-target, mixed-generation, tamper og privacy-afvigelser fejler lukket.
- Lukker native-hold-slutrevisionen uden P1/P2/P3-fund: kun eksakt ejerautoriseret regional native cadence må attestere hold op til tre timer; et almindeligt spring over én time bliver ukendt historik med bounds, t0→t3 kan ikke retroaktivt lukke et hul, og normal DMI/Copernicus-evidens tilbagekalder holdautorisationen. De syv målrettede regressioner er grønne.
- Tilføjer det payloadfri workflow-outcome `NOOP`/`DEFERRED`/`BUILT`/`DEPLOYED`/`FAILED`. NOOP/DEFERRED må ikke bære falsk build-/deploybevis, BUILT må ikke bære Pages-/offentlig verifikation, DEPLOYED kræver hele den eksakte offentlige kæde, og FAILED holder runnet rødt.
- Binder releasegaten til den faktiske arkitektur frem for pensionerede tekstliteraler: det atomiske to-dokument-RPC/SQL-CAS-ejerskab og dets service-role-rettigheder, den eksakte native-time DMI-matrix fra -48 til +117 timer, den dynamiske 15-minutters eksterne/45-minutters interne watchdog, eksplicit afvisning af public fallbackfelter samt den virkelige DA/DE/EN-startuptekst. Den gamle fresh-startup-regression validerer nu schema-4-envelope, bytes/hash/modelbinding og fail-closed fallback; SQL/RPC-installationsparitet er gjort obligatorisk i `test:ravscore-integrated-profile` og dermed `validate:source`. Krævede filer og ugyldig JSON samles nu som diagnostik i samme slutrapport i stedet for at afbryde ved første filfejl, og dette er dækket af en hurtig sourcegate-test. Dette var grøn 4.0.317-kandidatevidens; efter 4.0.318's historical/recovery/outcome/P2-delta skal den fulde slutreleasegate køres igen.
- Registrerer Feggesund som en åben part-level-gate, ikke en implementeret proxy: `rr-20260830104132-210` har 118/118 parent-wave-missing, men de tre aktive dele findes, har `marineCoverage=full`, og Candidate G-current er tilgængelig i begge modes. Frisk integrated 3 × 118-bevis kommer først. Kun ved et reelt part-level-hul og dokumenteret umulig korrekt direkte DMI/egnet officiel data må den ejerautoriserede konservative nabozonehypotese for præcis `DK-B05-11` vurderes gennem særskilt RDKS/proveniens/usikkerhed/cache/recovery/kapacitet/rollback/test; ingen generel fallback, historieskabelse, strømlån eller punktflytning.
- Tillader kun same-model, komplet, atomisk og hashbundet nøddrift i højst 72 timer eller kortere forecastudløb; cross-model fallback og interpolation er forbudt. Kun VERIFIED_ONLY er kalibreringsegnet; reconstructed/emergency og ture er ikke kalibreringsgrundlag.
- Registrerer, at den planlagte fiktive udførelse af morgenhullets rekonstruktion blev opgivet før descriptor/apply/mutation/publicering. Fjerner de seks workflow-inputs, inspect-/apply-/rollback-/cleanup-vejene, incidentpolicyen, mutatoren og positive eksekveringstests. En negativ source-/releasegate forhindrer genåbning, mens nødvendig historisk read-/quality-kompatibilitet og Candidate G's separate helrollback bevares. DEC-0109 er dokumentation, ikke fallback.
- Binder ranglister, bedste tidspunkt, zonedetaljer, femdøgn, strand/waders, DA/DE/EN, Spørg RavRadar, ture/observationer, konto/turlog, admin, håndbøger, scheduler, audits og releasegates til samme model-/statekontrakt. Schema 3 accepterer kun eksakt integreret eller forseglet Candidate G-11-feltsbinding; Candidate G er altid ikke-kalibreringsegnet, og ukendt/forfalsket binding afvises i validator og SQL. Turloggen bevarer den oprindelige privacy-sikre binding og udleder current/historical/ineligible mod det aktive overlay uden ommærkning. Mens integreret er aktiv, findes Candidate G kun som privat migration-/offline-/rollback-orakel; den kan aldrig være samtidig eller automatisk offentlig fallback.
- Fører både `modelContractSha256=778db7aa3946f925607a8304daa42ed17dd30294e4a51bf6d895d7293e84c4e7` for parameterkontrakten og `modelBundleSha256=74bfc42bb008f6743f374fc35201d3ea6f81f6e360c99873541fed83eeadcbae` for den transitive 43-filers implementeringslukning gennem hele 11-feltsbindingen og afviser hvert felt særskilt ved mismatch.
- Holder bølgernes tre roller adskilt: `Hs² × T` bygger tidslig mobilisering, aktuel bølgehøjde påvirker metode-/sigtbarhed, og retnings-EWMA'en med fire timers halveringstid kan kun dæmpe delivery. Jagtbarhedsvejen giver ingen ekstra mobiliserings-, supply- eller last-mile-kredit.
- Harden strøm- og talkontrakten: verificeret DMI/Copernicus-U/V danner selv kanonisk fart til 0,01 m/s og toward-retning med 360°→0°, så modstridende cachefelter ikke kan blandes ind. Numeriske strenge, booleans og andre coercible typer afvises gennem model, state, migration, recovery, privat runtime og offentlig projektion.
- Låser red-team-kravet om observationsatomisk backend-/Edge-/Pages-cutover: migration `20260829010000_ravscore_operational_documents_no_history.sql` før `20260829020000_integrated_trip_calibration_binding.sql`, samlet protected readiness, eksakt Edge-`409`, eksklusiv point → bundle → checkpoint → engangsimport og durable v3-controller. Første push-only cutover observerer Candidate G-kildemanifestet, skriver `INTEGRATED_PENDING` med source/requested-hash og bevarer central Candidate-profil under integreret Pages-deploy; efter exact implementation+210/673 sætter én RPC samtidigt `INTEGRATED_ACTIVE` og central integrated 11-feltsprofil. Retry completer ved targethash, aborterer/rekonsoliderer ved sourcehash og stopper fail-closed ved tredje hash. Migrationen bevarer eksisterende `admin_document_versions`, og backendworkflowet genverificerer `origin/main == GITHUB_SHA` efter dry-run før første eksterne write.
- Tilføjer operationel Candidate G-helrollback og integreret tilbagevenden med samme source/PENDING/target/reconcile. Rollback/return er manual-only; ordinary schedulermaintenance bruger kun `CANDIDATE_G_REFRESH` på exact current Candidate-binding, mens en dokumenteret H0-binding kun må vedligeholdes gennem den senere planforseglede `candidate-historical-maintenance`-gren. Ingen schedulergren må initiere modelskift. Under manuel rollback må kun en eksakt `READY`/`memoryReady` Candidate G-runtime projicere sin egen mode-score som `FULL_HISTORY` + `EXACT_POINT_SCORE` med collapsed bounds, coverage 48 og tomme reasons; non-READY/mismatch stopper, og `calibration_eligible=false` består separat. Der deployes ingen særskilt Candidate G-assistent-Edge: integreret Edge svarer `409`, klienten bruger deterministiske lokale DA/DE/EN-svar. Det er fail-closed/local-only og ikke en skjult dualmodel. Candidate G-rollbackens separate 54-filers binding er forseglet som `modelContractSha256=c73dac1b4376005e792580791d84eb79c9370e905a2a7fd0bdee857506a20cf8` og `modelBundleSha256=fd3f7e70ec3706818c153c26140ae592e4f0ad2acc6c157183984689f74a2207`; exact-head-, produktions- og offentlig bevisførelse er fortsat åben.
- Den lokale kandidat er fysisk motiveret og mekanisk regressionstestet, men må ikke kaldes empirisk mere fundpræcis uden repræsentative fund og nul-fund.
- **Status:** 4.0.317 bestod efter de to dokumenterede safe-fail-runder sin afsluttende PR #235 exact-head `33332106627` på `30306a51c4e360c5054368f1b0167e3aaa3862ee` og blev merged som `a584d1cf1a53692b10b0f01244eab4fb91ca89b1`. Mergeproduktion `33333490853` stoppede derefter sikkert før DMI/Copernicus, protected writes, artifact og Pages ved 0 READY/673 kanoniske warmupstates. Versionen blev aldrig deployet eller offentlig; 4.0.318 overtager den åbne first-cutover-gate. Offentlig 4.0.316 fortsætter på Candidate G. Frisk `rr-20260830091913-210` er regressionsbevis, ikke state-6-releasebevis eller dokumentation for empirisk bedre fundpræcision. Geodata var uændret bortset fra det autoriserede topversionsfelt 4.0.316→4.0.317.

## 4.0.316 – frisk primary uden gyldig ældre fallback (2026-08-30)

- Same-version driftskandidat 2026-08-31: exact-main-runs `33343469247`, `33344823000` og `33348745681` stoppede alle på HTTP 503 ved det normale ikke-indloggede `trip-log`-kald. Det tredje run nåede dertil efter grøn vejrproduktion, 210/673, fuld validate og releasegate, men før deploy. Kodeaudit viste, at normalruten forbruger rate limit før auth og derfor ikke er no-write eller retryegnet. Der blev ikke skrevet turdata eller publiceret et nyt artifact.
- Fjerde uafhængige livehændelse: grønt external-watchdog `33351078871` oprettede præcis én produktion `33351090164`; den bestod vejr/DMI/Copernicus, 210/673, fuld validate, releasegate og datagates, men gammel step 69 stoppede igen før deploy på HTTP 503 fra normal unauthenticated `trip-log`. Det styrker behovet for hotfixen uden at ændre den fail-closed konklusion.
- Workerens count-read får sin egen faste, descriptor-ejede retry med eksakt `POST {}`, 0/250/750 ms og samme snævre transientliste. Usigneret svar skal være 401; signerede forsøg får frisk timestamp/HMAC og skal være eksakt 200 med kun `ok=true` og et ikke-negativt sikkert heltal. Count-funktionen er ren `SELECT`; kun dens interne readfejl bliver fast datasikker 503, mens andre kontraktfejl fortsat stopper straks.
- Retry er nu teknisk allowlistet til OPTIONS og en privat HMAC-signeret, statefri `trip-log`-GET uden request-body med fast syntetisk signature-path, per-attempt cachebuster og fast minimal 401 `LOGIN_REQUIRED`. Gammel Edge afviser GET med ikke-transient 405 før rate limit; ny Edge håndterer den før rate/auth/storage. Alle normale `trip-log`-kald samt alle `submit-observation`-/400-prober forbliver single-shot.
- Højst tre forsøg bruger deterministisk 0/250/750 ms og kun 429/502/503/504 eller bundet transporttimeout. Eksakt 204/403 eller den signerede faste 401-kontrakt kræves efter retry; forkert ikke-transient kontrakt stopper straks, udmattelse er rød, og transient body/cause logges ikke.
- Den signerede Edge-probe beviser kun liveness, response-kontrakt, modeheader og version—not auth-resolve eller lagerlæsning. Samme pre-write gate kører derfor også eksisterende Worker-health og HMAC-signeret `/v1/trips/count`, som er det faktiske D1-readiness-bevis.
- Patchen ændrer ingen offentlig app, Pages-payload, Candidate G/RavScore, model/state, DMI/Copernicus, turdata, cache/recovery, geometri eller punkter og beholder derfor version 4.0.316. Den er kun lokal kildekandidat; exact-head/merge/livebevis mangler.
- PR #233 bestod exact-head `33299676128` og blev merged som `63d789a4`. Post-merge-run `33299747300` frigav 4.0.315-D1-gaten og startede build, men stoppede rødt ved **“Stage audited last verified Candidate G public fallback”**, fordi ingen measured-only fallback var inden for både 72 timer og sin prognosehorisont. Intet nyt artifact/Pages blev publiceret.
- Gør last-verified fallback valgfri for en frisk measured-only primary, som består egne current-hour-, direkte input/provenance-, 210/673-, accounting-, audit-, validate- og releasegates.
- Gammel, udløbet, ufuldstændig, ukendt, blandet, rekonstrueret eller manipuleret fallback må aldrig vises. Den skal være fraværende i manifestet og fjernes fra publicerede fallbackfiler; forventet fravær må ikke blokere current+fem døgn.
- Uventet primary accounting/audit og manglende direkte input forbliver fail-closed. Ingen syntetiske eller interpolerede data skabes.
- DEC-0112/DEC-0102 binder state-6-kandidaten til numerisk konservativ `HISTORY_INCOMPLETE`-score over current+fem døgn ved gyldige direkte input, auto-forsvindende DA/DE/EN-advarsel og `calibrationEligible=false`; direct-input-mangel er separat `UNAVAILABLE`.
- Workflowmonolit, grøn-no-op/skipped-semantik og spredt version/docs/string-testkobling er bindende modelarkitekturroadmap og udvider ikke P0-hotfixen.
- Offentlig 4.0.316/Candidate G er observeret som `rr-20260830091913-210` med 210/673, men 0 aktive/210 `UNAVAILABLE` på grund af utilstrækkelig sammenhængende strømhistorik. Det beviser den gamle regression, ikke state 6.
- Candidate G, RavScore, DMI/Copernicus, storage, geometri, zoner og land-/vandpunkter er uændrede af hotfixen.

## 4.0.315 – pensioneret stale rekonstruktionsinterlock (2026-08-30)

- Lukker en offentlig P0, hvor 4.0.314's tilbagetrukne one-time Candidate G-operation stadig var prerequisite for normal vejrproduktion. Det umulige apply+Pages-bevis gjorde jobs grønne no-ops uden build, artifact eller Pages.
- Den offentlige primary var mere end otte timer gammel, og measured-only recovery var over sin absolutte 72-timersgrænse. RavRadar viste derfor korrekt **“Aktuelle data kunne ikke hentes. Gamle data vises ikke.”**, men aktuelle og femdøgnsprognoser var utilgængelige.
- Ingen descriptor blev forseglet, ingen apply/rollback/cleanup blev kørt, og ingen syntetiske eller interpolerede Candidate G-data blev anvendt, gemt i offentlig runtime eller deployet.
- DEC-0111 erstatter DEC-0109 operationelt. Operationsinput/jobs, aktuator, admin-descriptor, gamle operationstests og package-/releasegatebindinger pensioneres; apply+Pages-attestationen fjernes. Historical exact-D1-jobbet bevares for 4.0.311–4.0.314, men 4.0.315 returnerer eksplicit `ready=true`.
- Normal drift er fortsat measured-only. Gap-checkpoint, continuation, senest-komplet recovery, current-hour, DMI/Copernicus, 210/673, fuld validate/releasegate, artifact og Pages bevares. Defensive trust-/schema-/turkvalitetslæsere bevares fail-closed, men kan ikke skabe rekonstrueret state.
- Den eksisterende trip-quality workflowtest normaliserer kun CRLF i workflowteksten i hukommelsen, så dens uændrede regexkontrakt også kan køre på Windows; ingen produktionssemantik ændres.
- Kandidaten kræver fortsat målrettede lokale gates, exact-head sourcegate, merge, en frisk normal produktion med de fulde trin faktisk kørt og offentlig kontrol af frisk manifest/startpakke/detaljer samt aktuelle og femdøgnsprognoser. Grøn topstatus alene er ikke releasebevis.
- Candidate G-formel, RavScore, DMI/Copernicus, vejrsemantik, trip-storage-kontrakt, geometri, zoner og land-/vandpunkter er uændrede. Kun de autoriserede topversionsfelter i geodata følger releaseversionen.
## 4.0.314 – cadencepolicy bundet; recovery fortsat gated (2026-08-30)

- Før-primary-hotfixet bestod PR #231 exact-head `33279317463`/`99171645787`, blev merged som `d539fc9d`, og push `33279411885` var korrekt no-op. Exact-main D1 `33279463545`/`99172031927` bestod hele kæden.
- Read-only inspect `33279639424`/`99172534863` stoppede sikkert før descriptor/apply/build/Pages ved `ONE_TIME_GAP_AMBIGUOUS_NATIVE_CADENCE`. Ingen data, cache eller offentlig drift blev ændret.
- Erstatter suffixbaseret cadencegæt med den eksisterende regionale proxy-policy som per-del-identitetsautoritet. Kun en koordinatfri projektionshash bindes i descriptor/apply-CAS; 665/8 bevares som ekstra populationgate.
- Policyklassificerede 1h-dele accepterer eksakte målte 1/2/3h-afstande under Candidate G's eksisterende tre-timers continuitygrænse, uden at de manglende interne slots udfyldes. De otte `dkss_lf`-3h-dele kræver fortsat eksakt 3h på begge kanter og er de eneste med tilladt singleton-`AFTER`.
- Målrettet 210/673 cadence-/descriptor-/CAS-/rollback-/cleanup-/checkpointregression og workflowinterlock, fuld lokal `validate:source`, RDKS/håndbog/security/releasegate og tre slutreviews er grønne. Exact-head/merge, nyt D1, ny inspect/apply og offentlig verifikation afventer; 4.0.310-nøddriften er fortsat offentlig sandhed.
- PR #230 bestod på den korrigerede exact-head `7ad1a98b` i run `33277107562`/job `99165644953`, blev merged som `228725ea98a04e5d34c4bf4c74d40799e94081a0`, og push `33277217412` var en tilsigtet grøn no-op uden inspect, build, artifact eller Pages.
- Første exact-main D1 `33277253662`/`99166039224` stoppede på en forbigående 503 i den uautentificerede trip-log-probe efter Edge-deploy. Hele den kontraktbundne fail-closed roll-forward bestod; der blev ikke kørt inspect. Den idempotente genkørsel `33277510537`/`99166722076` bestod derefter hele source-, storage-, Edge-, Worker-, sync-, reconciliation- og slutattestationskæden på samme `228725ea`.
- Read-only inspect `33277738135`/`99167394284` bestod D1-readiness og stoppede før descriptor, apply, build og Pages med den nye datasikre kode `ONE_TIME_GAP_BEFORE_NOT_UNIFORMLY_READY`. Dermed blev hverken data, cache eller offentlig drift ændret.
- Den bundne før-run publicerede den komplette målte nødvisning separat, mens supportartifactets `data/live/conditions.json` korrekt bevarede den ærlige primary. Før-primary må derfor være målt schema 2.0 og eksakt replaybar `WINDOW_INCOMPLETE`; kun det samlede target-reference-replay efter den ene forseglede bracketinterpolation skal være `READY`. En for kort suffix, et ekstra hul, schema 2.1, ukendt status eller replayafvigelse stopper fortsat før descriptor.
- Den syntetiske positive fixture bruger nu 673 ærlige 24-timers `WINDOW_INCOMPLETE`-før-states. Hele 210/673 inspect/CAS/rollback/cleanup/checkpoint-regressionen består med og uden nedarvet Actions-miljø, mens ældre huller og manipulerede før-states fejler lukket. Same-version-rettelsens exact-head, merge, nye D1, inspect/apply og offentlige verifikation afventer.
- Registrerer 4.0.313 PR #226/exact-head `33269501339`, merge `ff62ba11`, korrekt no-op push `33269584236` og helt grøn exact-main D1-backend `33269631305`/`99145677813`.
- Registrerer read-only inspect `33269849748`/`99146287609`, som stoppede før descriptor/apply med `ONE_TIME_GAP_AFTER_EVIDENCE_COUNT`; ingen data eller cache blev ændret, og intet nyt descriptor-/releaseartifact eller Pages-deploy blev oprettet.
- Accepterer ét målt afteranker kun for de uafhængigt beviste native 3-timersdele. Før, target, rollback og cleanup beholder minimum to, og alle replay-, bracket-, targetanker-, source-, descriptor- og CAS-gates bevares.
- Udvider exact-D1 til 4.0.314, gør inspect D1-afhængig og holder normal produktion i grøn no-op indtil exact-head apply+Pages-bevis. Fælles concurrency annullerer aldrig apply, og hele hvert GitHub API-svar parse- og shapevalideres samlet, før id'er bruges. 4.0.315 er ulåst.
- 4.0.314-kilden bestod PR #227 exact-head `33272564543`/job `99153577550`, blev merged som `d1369d88bfa24d28fa0371fbfa50cff9d3642d58`, og push `33272676071` var en tilsigtet grøn no-op uden build, artifact eller Pages.
- Den ældre 4.0.313-produktion `33271863449`/job `99151692515` stoppede før releasegate og Pages på en stale marine-first-regression, som forventede den afløste dynamiske `cancel-in-progress`-tekst. Det var en test-/sourcegate-dækningsfejl, ikke evidens for fejl i den nye `cancel-in-progress: false`-kontrakt.
- Same-version-hotfixet kræver præcis én `cancel-in-progress:` med værdien `false`, forbyder `true` og føjer `test:dmi-marine-first-recovery` til `test:workflow-action-contracts`, som `validate:source` allerede kører. PR #228 bestod exact-head `33274411880`/`99158510299`, blev merged som `503697425dd107883b34537a6e5eafc46ab5dcc6`, og push `33274505196` var korrekt no-op uden build/inspect/Pages.
- Docs-checkpoint PR #229 bestod exact-head `33275025105`/`99160126852`, blev merged som `9291250cc0809cc4dde9aaf3e20bf5b93c2837f2`, og push `33275147023` var korrekt no-op. Exact-main D1 `33275218540`/`99160622956` bestod alle kritiske storage-, Edge-, Worker-, sync- og slutattestationstrin.
- Read-only inspect `33275438494`/`99161265720` stoppede i planforseglingen efter kildehydrering/-udtræk og før descriptorupload; build og Pages var skipped, så ingen data blev ændret eller publiceret. Den sikre API viste kun exit 1. Diagnostikhotfixet annoterer derfor kun allowlistede `ONE_TIME_GAP_*`-fejlkoder. Ved succes annoteres kun descriptor-SHA og de faste 673-/prøve-/665-/8-optællinger; vilkårlig tekst maskeres, og den målrettede 210/673-black-box-regression er grøn.
- PR #230's første exact-head `e8f579ba`/`33276791132` stoppede kun i testharnessen: normale CLI-cases arvede runnerens `GITHUB_ACTIONS=true` og skrev korrekt på annotationens stdout i stedet for den forventede lokale stderr. Harnessen isolerer nu miljøerne eksplicit, og hele 210/673-regressionen er grøn både med og uden nedarvet Actions-miljø. Ingen produktion eller data blev berørt.
- Candidate G-formel/model/state/trust, DMI/Copernicus, vejr, geometri, punkter og private data er uændrede. Datahullet er fortsat åbent indtil frisk produktion og offentlig 210/673-kontrol.

## 4.0.313 – afgrænset legacy-replay-roll-forward, backendverificeret (2026-08-29)

- Registrerer 4.0.312 PR #225/exact-head `33266087776`, merge `a5ece10d` og korrekt no-op push `33266184326`.
- Registrerer, at backend `33266229687` bestod de tidlige D1-/Edge-/Worker-gates, men fejlede idempotent sync på `TRIP_GATEWAY_UNAVAILABLE`; failure-roll-forward tæller ikke som readiness.
- Reproducerer 4.0.310-nullblade mod 4.0.311's bounded PostgREST-leafprojektion syntetisk og accepterer kun eksakt migration→migration-kompatibilitet.
- Bevarer gamle D1-rækker, hashes og registry byteidentisk, afviser ukendte/core/non-null-forskelle og bruger faste ikke-lækkende gatewayfejl.
- Udvider exact-D1-interlocken præcist til 4.0.313. PR #226/exact-head `33269501339`, merge `ff62ba11`, no-op push `33269584236` og backend `33269631305` er grønne. Det efterfølgende read-only inspect stoppede før descriptor/apply; morgenhullet er fortsat ikke lukket, og offentlig sandhed er 4.0.310.
- Candidate G, RavScore, vejr, state, geometri og punkter er uændrede. Se `CHANGELOG-4.0.313.md`, DEC-0082 og DEC-0109.

## 4.0.312-kandidat – robust PostgreSQL-verifikation før backend og rekonstruktion (2026-08-29)

- Ruller 4.0.311 frem uden at ændre migrations-SQL, schema, Supabase-/Edge-/D1-runtime, Candidate G, RavScore, vejrdata eller rekonstruktionssemantik.
- Erstatter den skrøbelige flade regex mod `pg_get_constraintdef` med en balanceret, quote-bevidst kontrol af præcis ét `jsonb_path_query_array`-kald og den forseglede reason-code-rækkefølge. PostgreSQLs semantisk uvæsentlige venstre- eller højreparentesering accepteres; ombytning, dubletter, ekstra predicates og tvetydige ekstra kald afvises fortsat.
- Udvider de målrettede regressioner med realistisk PostgreSQL-deparsertekst og negative cases. Målrettede tests, hele lokale sourcegate, releasegate, RDKS/håndbog/version og særskilt geodatabevis er grønne; exact-head PR, merge og live backend mangler endnu.
- Bevarer first-release-interlocken for 4.0.312: Pages/vejrproduktion forbliver en grøn no-op, indtil den eksakte `main` har et grønt `[d1]`-backendbevis. Inspect/apply, frisk produktion og offentlig kontrol er ikke kørt.
- Offentlig RavRadar er fortsat produktionsverificeret 4.0.310. Se `CHANGELOG-4.0.312.md` og DEC-0109.

## 4.0.311 – merged kilde; backend stoppet før drift (2026-08-29)

- Tilføjer en manuelt aktiveret, incidentlåst inspect/apply/rollback/cleanup-kæde for `RRGAP-2026-08-29-CANDIDATE-G-01`, inklusive isoleret byteidentisk apply→rollback-bevis og kausal descendant-cleanup.
- Rekonstruerer kun allerede afledt, signeret kystnormal Candidate G-transportstyrke mellem eksakte før-/efterankre; ingen vejr-, bølge-, vandstands-, U/V-, koordinat-, geometri-, punkt- eller privat data interpoleres eller publiceres.
- Løfter kun state med levende rekonstruktionsmarkør til schema 2.1.0, fører trust gennem public payloads og gør den hverken kalibreringsegnet eller gyldig som observeret 13-timers udtransportbevis.
- Bevarer målt-only last-verified nødvisning, karantæner reconstruction-mode fra delte continuation/checkpoint/fallbackcaches og kræver frisk normal 673-delsgenberegning før genåbning.
- Binder ture fra rekonstrueret score eller vist nødvisning til eksakte ikke-kalibrerbare kvalitetsflags gennem klient, Edge, D1/Supabase, schema og installer.
- Bevarer aktive/pending schema-v2-ture fra før 4.0.311, men markerer manglende trust som `ravscore-evidence-trust-unattested` og udelukker dem fail-closed fra kalibrering.
- Ændrer eller sletter ikke allerede gemte pre-4.0.311 schema-v2-observationer. Den lokale prediction-/kalibreringsforbruger medtager kun observationer med `appVersion >= 4.0.311`, `calibration_eligible=true` og eksakt attesteret tom kvalitetsflagliste.
- Lukker nested browser/Edge/D1-privacy med ét testlåst lokationsaliasmønster, type-/intervalallowlist og en deterministisk, no-mutation-kompatibel projektion af historiske fri-form-snapshots.
- Kræver exact-head `[d1]`-backendbevis før Pages. Maintenance-kapabel Edge predeployes under uændret mode/gammel Worker; existing D1 dobbeltattesteres før en 20-minutters lease, drain og den højst syv minutter lange Worker-gate, mens genuine fresh forbliver i Supabase gennem første synk. Partial existing D1 repareres kun fremad; partial fresh genopretter Supabase-secret og eksakt Edge. Legacy-installationen kræver både eksakte ti EU-shards og jobniveau-bevis fra run `33024408547`: alle D1-trin `completed/success`, Supabase-rollback `completed/skipped`. Uverificerbar readiness giver ingen Pages-udgivelse.
- PR #224 på head `4c4699fe` bestod exact-head CI `33263734108` og blev merged som `7c168b00`. Pushkørslen `33263858078` bestod som tilsigtet no-op, fordi first-release-interlocken endnu ikke havde et live exact-head D1-bevis; intet artifact eller Pages-deploy blev bygget.
- Backendkørslen `33263892151` mod den mergede kilde stoppede efter HTTP 201 fra den atomiske CHECK-transaktion, da den efterfølgende read-only katalogverifikation ikke accepterede PostgreSQLs venstreparenteserede `pg_get_constraintdef`. Transaktionen indeholder ingen row writes og kan kun være fuldt committed med valideret constraint og comment eller fuldt rullet tilbage; der findes ingen halv constrainttilstand.
- Ingen private payloads, D1-, Edge-, Worker-, sync-, vejr-, artifact- eller Pagesændringer blev udført. 4.0.311 blev derfor ikke en produktionsrelease, og rekonstruktionens inspect/apply blev ikke kørt. 4.0.312 erstatter kun den fejlslagne verifier/testvej og fører den uændrede kontrakt sikkert frem. Se DEC-0109 og `CHANGELOG-4.0.311.md`.

## 4.0.310 – ekstern overtagelse efter ét manglende interval (2026-08-29)

- 4.0.309-vagt `33246369618` bestilte den første virkelige redningsproduktion `33246376992` efter fortsat native schedulerstilhed og beviste, at 45 minutter kunne give cirka en time mellem produktionsstarterne.
- Sænker kun det eksplicitte eksterne `external_watchdog=true` til mere end 15 minutters samtidig gammel runhistorik og gammelt offentligt manifest. GitHubs interne vagt beholder 45 minutter.
- PR #222/exact-head `33247789054`, merge `792648c3`, post-merge-produktion `33247839121`, offentlig `rr-20260829103233-210` og automatisk 15-minuttersdispatch `33248692042` → `33248699516` er grønne.
- Bevarer aktiv-run-/friskhedsblokering, concurrency, normal `force=false` og alle current-hour-, DMI/Copernicus-, 210/673-, Candidate G-, validate-, release- og deploygates.
- Ingen model-, score-, input-, state-, recovery-, geometri- eller punktændring og ingen kunstig/interpoleret historik. Se DEC-0108 og `CHANGELOG-4.0.310.md`.

## 4.0.309 – ekstern vagthund mod GitHub-schedulerstilhed (2026-08-29)

- Bevarer GitHubs normale 15-minuttersproduktion, Copernicus-pilot og cacheplan.
- Tillader ét eksplicit, payloadfrit eksternt watchdog-kald ved `:04/:19/:34/:49` UTC.
- Starter kun normal `force=false`-produktion efter 45 minutters gammel workflowhistorik, gammelt offentligt manifest og ingen aktiv produktion.
- PR #221/exact-head `33244011544`, merge `aba3d669`, produktion `33244062982` og offentlig `rr-20260829085521-210` er grønne. Ét aktivt cron-job, id `8348098`, har bestået manuel test og de første to automatiske HTTP 204/no-op-kald som runs `33244853536`, `33245204517` og `33245798817`.
- Almindelig manuel cachekørsel udløser ikke watchdoget; Candidate G, RavScore, DMI/Copernicus, state/cache/recovery, geometri og punkter er uændrede. Se DEC-0107 og `CHANGELOG-4.0.309.md`.

## 4.0.308 – naturligt fosforspørgsmål og filtreret zonesøgning (2026-08-29)

- Den offentlige 4.0.307-slutkontrol fandt, at “Hvad er hvidt fosfor på stranden?” blev afvist trods eksisterende kildeviden, og at `lyn` kun hoppede til den første matchende zone.
- Naturlige DA/DE/EN-fosforspørgsmål svarer nu lokalt med den officielle sikkerhedsvejledning.
- Afslut tur og manuel indberetning filtrerer den bevarede rullemenu til alle delstrengsmatches, så tvetydige søgninger kan vælges korrekt.
- Ingen model-, vejr-, state- eller geometriændring. Se DEC-0106 og `CHANGELOG-4.0.308.md`.

## 4.0.307 – ekstra høj genkontrol og større ravviden (2026-08-29)

- Udvider Spørg RavRadar til 152 kildeklassificerede lokale emner med 456 DA/DE/EN-katalogspørgsmål, baseret på ekstern forskning, officielle kilder, RavRadars analyser, Grundbogen og Rav Jagt; svarene kræver hverken netværk eller AI-kvote.
- Udvider den dataminimerede Edge-kontrakt fra 23 til 38 offentlige fakta, ensretter UV til 395 nm og gør domænefilteret bredere med Unicode-helord, så eksempelvis Skagen ikke afvises som `kage`.
- Lader lokale fakta-, forsknings- og sikkerhedsspørgsmål svare uden prognosedetaljefilen; kun dynamisk bedste sted, bedste tid og aktuel score kræver den.
- Filtrerer udløbne femdøgnsdatoer efter dansk kalenderdag uden at give gamle prognoseværdier nye datoer. Ældre nøddrift viser færre gyldige dage eller en tydelig udløbsbesked.
- Bevarer 4.0.306's samlede ejerrettelser og retter Kyst B-pilen på dansk, tysk og engelsk. Candidate G, RavScore, DMI/Copernicus, state/cache/recovery, geometri og land-/vandpunkter er uændrede. Se DEC-0105 og `CHANGELOG-4.0.307.md`.

## 4.0.306 – ejerrettelser til læring, assistent og betjening (2026-08-28)

- Genopretter Candidate G som eneste offentlige model efter et for tidligt modelmerge og lukker den præcise schema-3→Candidate G-checkpointovergang uden private eller rå data. Se DEC-0104.
- Retter vejrforløb, 395 nm, koldt vands mobiliseringsforklaring, Kyst B og mobilknappen; tilføjer Rav Jagt-video og krediteret kysttværsnit.
- Udvider lokal assistentviden, tilføjer delstrengssøgning med bevaret zonerullemenu, pilesignatur og mørkere strømpil.
- Viser BernsteinScore/AmberScore uden at ændre interne RavScore-/Candidate G-kontrakter.
- Candidate G, DMI/Copernicus, offentlig score/state, geometri og land-/vandpunkter er uændrede. Se DEC-0103/0104.
- PR #217/exact-head `33212348031`, merge `8ebbd4e7`, produktion `33212435923` og Pages-deployment `6148930627` er grønne. Offentlig 4.0.306 består 210/673, desktop/390 px, 5 + 5 x 5 og zonedetalje uden konsolfejl eller mobil overflow. Frisk primary modnes ved 0/673 READY under den komplette auditerede 673/673-recovery; der er intet dækningshul.

## 4.0.305 – kort uden flisegitter (2026-08-28)

- Fjerner hårfine sømme mellem Leaflets rasterkortfliser med et målrettet 0,5 px overlap og normal fliseblanding.
- Standard- og satellitkort samt zoom er visuelt kontrolleret; zoner, pile, klikflader, Candidate G og alle data er urørte.
- 4.0.304's fælles RavRadar-kontakt er produktionsverificeret gennem PR #211 og bevaret. Se DEC-0100/0101 og `CHANGELOG-4.0.305.md`.
- PR #212/exact-head `33188425818`, merge `06ca96e9`, produktion `33190412990`, build `98914205954` og Pages `98916104285` er grønne. Offentlig 4.0.305, standard-/satellitkort, zoom og Om-retur er verificeret uden flisesømme.

## 4.0.304 – fælles RavRadar-kontakt (2026-08-28)

- Kontaktknappen på **Om RavRadar** hedder nu **Skriv til RavRadar** og åbner `RavRadar@outlook.dk`.
- Dansk, tysk og engelsk bruger samme RavRadar-identitet og mailadresse; kontrakttesten afviser de tidligere kontaktværdier.
- Ingen Candidate G-, score-, vejr-, bruger- eller geodata ændres. Se DEC-0100 og `CHANGELOG-4.0.304.md`.
- PR #211/exact-head `33183709302`, merge `e5eed868`, produktion `33183809909`, build `98891543382` og Pages `98893788414` er grønne. Offentlig 4.0.304 og DA/DE/EN-kontaktlink er verificeret.

## 4.0.303 – prioriteret mobilopstart uden første installationsreload (2026-08-28)

- Ruller 4.0.302's fysisk afviste parallelle opstart tilbage: ejerens iPhone viste cirka 30 sekunder koldt og 7–8 sekunder varmt trods grøn desktop-CI.
- Første service-worker-overtagelse genindlæser ikke længere siden, og installationen forhåndshenter ikke kortfilen eller de store Om-billeder.
- DEC-0098's fungerende historikretur bevares. Ingen Candidate G-, score-, vejr-, bruger- eller geodata ændres. Se DEC-0099 og `CHANGELOG-4.0.303.md`.
- PR #209/exact-head, produktion og Pages er grønne; offentlig 210 + 5 × 5 og Om-retur består. Ejeren bekræfter fysisk iPhone Safari med 4–5 sekunders både kold og varm start, fungerende retur og korrekt 4.0.303-version.

## 4.0.302 – parallel opstart, fysisk afvist (2026-08-28)

- Paralleliserede kort-/kystprojektion med manifest/conditions og bestod PR #207/exact-head samt produktion på desktop.
- Fysisk iPhone Safari viste cirka 30 sekunder koldt, 7–8 sekunder varmt og langsom første Om-navigation. Versionen er afvist og erstattet af 4.0.303/DEC-0099.
- PR #208's rollback var exact-head-grøn, men produktion stoppede fail-closed før deploy på `INVALID_SWITCH_VERSION`; offentlig side forblev 4.0.302. Se `CHANGELOG-4.0.302.md`.

## 4.0.301 – Om-knappen udfører rigtig historikretur (2026-08-28)

- Retter den afgørende forskel, som 4.0.300 overså: 4.0.292's tidligere bevis brugte browsertilbage, mens det interne `./`-link lavede en ny navigation.
- Den interne knap bruger nu `history.back()` ved verificeret samme-origin root-referrer og bevarer `./` som sikker fallback ved direkte/fremmed åbning.
- Ingen Candidate G-, score-, vejr-, bruger- eller geodata ændres. Se DEC-0098 og `CHANGELOG-4.0.301.md`.

## 4.0.300 – gendannet mobil sidecache-retur (2026-08-28)

- Fysisk iPhone viste fortsat ingen kort/prognoser efter den interne Om-knap i produktionsgrøn 4.0.299; lås/oplåsning fik visningen frem.
- Gendanner 4.0.292's statiske `./`-link og eksisterende state-redraw. Fjerner nonce-navigation, mobil hard reload, watchdog og DOM-sundhedsreload uden at rulle 4.0.295/296's startupforbedringer tilbage.
- Ingen Candidate G-, score-, vejr-, bruger- eller geodata ændres. Se DEC-0097 og `CHANGELOG-4.0.300.md`.

## 4.0.299 – én hurtig Om-retur uden tvungen reload (2026-08-28)

- Bevarer den unikke versions-/noncebaserede Om-navigation, men fjerner 4.0.298's ekstra synkrone head-script, timer og automatiske reload.
- Offentlig 4.0.298 var komplet efter cirka ét sekund med 210 zonelinjer og 5 + 5 + 5, hvorefter det fejlbehæftede værn genstartede den allerede færdige side. 4.0.299 lader den hurtige appopstart fuldføre præcis én gang.
- Ændringen følger direkte offentlig evidens og ejerens røde fysiske iPhone-test. Ingen Candidate G-, score-, vejr-, bruger- eller geodata ændres. Se DEC-0096 og `CHANGELOG-4.0.299.md`.

## 4.0.298 – sikker direkte retur fra Om RavRadar (2026-08-28)

- RavRadar-linket på **Om RavRadar** laver en entydig ny root-navigation med versionsmarkør og nonce i både Safari og Hjemmeskærm-app.
- Et lille værn i sidens `<head>` kræver synligt kort, fem **Bedste områder**, fem dagsfaner og fem viste prognoserækker og må højst udføre én frisk retry efter seks sekunder.
- Ændringen følger ejerens præcisering: den fejlede fysiske iPhone-rejse brugte den interne knap, ikke browserens tilbageknap. Den eksisterende bfcache-recovery bevares.
- Candidate G, RavScore, vejr, scorer, sortering, konto-/turdata, privatliv, assistent, geometri og land-/vandpunkter er uændrede. Se DEC-0095 og `CHANGELOG-4.0.298.md`.
- PR #203/exact-head `33164570642`, merge `077b6fb9`, produktion `33164639052`, build `98827073610` og Pages `98829261896` var grønne, men den offentlige vagt genkendte ikke de 210 zonelinjer i custom panes og genindlæste derfor fejlagtigt. Fysisk iPhone-test var rød; følg DEC-0096/4.0.299.

## 4.0.297 – mobil bfcache-retur med fail-safe genindlæsning (2026-08-28)

- Reagerer på ejerens fysiske mobilobservation: efter retur fra eksempelvis **Om RavRadar** kunne den genoptagne forside igen mangle kort og prognoser, selv om desktopretur var grøn.
- Installerer et tidligt returværn og genindlæser en persisted mobilside rent. Desktop beholder genoptegning med et tresekunders watchdog og konkret sundhedskontrol af kort, **Bedste områder** og **5-dages RavRadar**.
- PR #201/exact-head `33162270459`, merge `f1adf9b1`, produktion `33162334072`, build `98819572518` og Pages `98821497503` er grønne; offentlig funktion og ydelse bestod.
- Ejerens efterfølgende fysiske iPhone-test af RavRadars eget Om-link var fortsat rød. 4.0.297 ændrer derfor ingen faglig model eller data, men må heller ikke kaldes løsningen på den konkrete rejse. Se DEC-0094/0095 og `CHANGELOG-4.0.297.md`.

## 4.0.296 – minimal Candidate G-startpakke (2026-08-28)

- Lukker restflaskehalsen efter 4.0.295: aktiv READY-nødvisning havde stadig 3.562.253 byte/23,36 sekunders startup trods behovsstyrede detaljer og cirka 3,67 sekunders varm cache.
- Beholder kun aktuel score/status, dækningsfelter, tre komponenttal, kompakt vejr, minimale labels og vinderdelens lille DMI-`flowPoints`-bevis i startup; fulde forklaringer, timeforløb og state forbliver i detaljepakken.
- Bevarer detaljepakke/hash, dataset, tider, scorer, bestetid og national rangering. Den opdaterede READY-lignende test falder 591.295 → 29.670 byte uden scoreafvigelse.
- PR #199's exact-head var grøn og blev merged som `bdd23cc0`; første produktion `33157055276` stoppede fail-closed før deploy på manglende pilproveniens. Den afgrænsede korrektion bevarer kun de tre nødvendige `flowPoints`-felter.
- PR #200/exact-head `33158782786`, merge `f1cd5868`, produktion `33158840203`, build `98808126976` og Pages `98814032394` er grønne. Offentlig startup er 399.801 byte/1,37 sekunder no-cache og cirka 1,31 sekunder varm til komplet visning; farvet kort, fem aktuelle områder og fem resultater på alle fem prognosedage er verificeret. Se DEC-0093 og `CHANGELOG-4.0.296.md`.

## 4.0.295 – hurtig offentlig start og behovsstyrede detaljer (2026-08-28)

- Lader kort, **Bedste områder** og **5-dages RavRadar** bruge en kompakt startpakke med samme Candidate G-bestetid og nationale rangering som før.
- Henter den fulde 90–132 MB detaljepakke først, når område, konto, tur, assistent eller dybt zoom kræver den.
- Genbruger kun liveprognoser, når URL'en er bundet til både dataset-id og manifest-SHA; manifest, geometri og ikke-adresserede livefiler forbliver friske.
- Bevarer fuld detaljepakke, nødvisning, dataset-/tids-/hashgates, scorer og sortering. Ingen geometri eller punkt aktiveres; den nye Sibirien-revision forbliver privat staged. Se DEC-0092 og `CHANGELOG-4.0.295.md`.
- PR #198/exact-head `33153155088`, merge `6c0602d7`, produktion `33153271907`, build `98790063641` og Pages `98794513908` er grønne. Offentlig funktion og varm cache er verificeret; den resterende READY-startpayload følges op i 4.0.296.

## 4.0.294 – driftslukning af Cloudflare-credentialrotation (2026-08-28)

- Roterer Workers AI-credentialen med mindst-mulig kontoafgrænset Read + Edit og erstatter kun den eksisterende Supabase Edge-secret; ingen credentialværdi er vist eller gemt i repositoryet.
- Beviser den nye vej på DA/DE/EN, fast emneafvisning, tilladt CORS, fremmed-origin-afvisning, seks minutkald + `429` på det syvende og offentlig lokal fallback.
- Tilbagekalder efter særskilt ejerbekræftelse fire gamle generisk navngivne tokens. Et post-revoke-retry består `200` efter én fail-closed transient i Supabase-rate-limitlaget.
- Ændrer ingen kode, version, Edge-deploy, produktionsartifact, RavScore, vejr, prognose, brugerdata, privatliv, geometri eller land-/vandpunkter. Se `CHANGELOG-4.0.294.md`.

## 4.0.294 – naturlige oprindelsesspørgsmål i Spørg RavRadar (2026-08-28)

- Den offentlige 4.0.293-kontrol fandt, at den naturlige formulering **Hvordan opstod rav?** faldt uden for den ellers korrekte oprindelses-intent og derfor blev afvist.
- Dansk, tysk og engelsk genkender nu almindelige dannelsesformuleringer som **Hvordan opstod/dannes rav?**, **Wie entsteht Bernstein?** og **How is amber formed?** lokalt uden netværk eller AI-kvote.
- De oprindelige 51 balancerede emnecases er bevaret og suppleres af tre særskilte formuleringregressioner. Assistentens read-only-, privacy-, kvote-, gateway- og Candidate G-grænser er uændrede. Se DEC-0091 og `CHANGELOG-4.0.294.md`.
- PR #195/exact-head `33131976433`, merge `a3eb4ac5`, produktion `33132053882`, build `98723615102` og Pages `98725082313` er grønne. Offentlig DA/DE/EN-kontrol består de tre naturlige oprindelsesspørgsmål sammen med farvet kort, fem aktuelle områder og fem prognosedage; 4.0.294 er produktionsverificeret.

## 4.0.293 – bred read-only Spørg RavRadar-viden (2026-08-28)

- Udvider lokale DA/DE/EN-svar fra ni grove intents til 17 grundbogsbaserede emner, som virker uden netværk og AI-kvote.
- Udvider den offentlige GPT-OSS-viden fra 10 til 23 evidens-ID'er samt evalpakken til 51 lokale og 66 samlede, balancerede cases.
- Bevarer Candidate G for bedste sted/tid/score og alle eksisterende Edge-, privacy-, CORS-, rate-limit-, timeout-, gratis kvote-, fallback- og rollbackgrænser.
- Assistenten forbliver read-only. RavScore, vejr, prognoser, sortering, konto-/turdata, geometri og land-/vandpunkter ændres ikke. Se DEC-0091 og `CHANGELOG-4.0.293.md`.

## 4.0.292 – mobil sidecache- og punktskifte-selvrecovery (2026-08-28)

- CI-hotfix: punktstagingens syntetiske READY-test bruger nu en eksplicit reference og kan ikke overstyres af produktionsworkflowets låste time. Første post-merge-run stoppede sikkert før DMI/deploy; runtimekontrakten er uændret.
- Gatehotfix: den eksisterende DMI-schedulertest accepterer og kræver nu, at private punktkandidater holdes uden for den offentlige dækningsnævner; testen er flyttet ind i punktstagingens PR-kildegate.
- Den samme scheduler-adfærdstest er gjort selvstændig i den tidlige kildegate ved lokalt at stubbe ubrugte netværksafhængigheder; produktions-DMI installerer fortsat de virkelige pakker før dataarbejdet.

- Genopretter forsiden efter Safari/WebKit back/forward-cache: en færdig visning genoptegnes, mens ufuldstændig eller afbrudt opstart genindlæses rent.
- Dækker kort, **Bedste områder**, valgt zone og **5-dages RavRadar** gennem ét idempotent `pageshow`-forløb med dubletværn og fail-safe reload.
- Indfører staged land-/vandpunktkandidater: aktivt punkt bevares, kandidaten DMI-valideres og opvarmes privat, og kun en særskilt ejeraktivering kan skifte atomisk efter fulde gates og central versionskontrol.
- Udvider hel-datasæt-fallbacken til højst seks lokale Candidate G-warmups; gamle og nye zoner blandes aldrig.
- Tilføjer målrettede livscyklus-, privatheds-, DMI-, state-, aktiverings-, versionskonflikt- og recoveryregressioner uden at flytte et faktisk punkt eller ændre score, vejr, sortering, brugerdata eller geometri. Se DEC-0089/0090 og `CHANGELOG-4.0.292.md`.
- PR #192/exact-head `33127353135`, merge `d22d0867`, produktion `33127437790`, build `98708851478` og Pages `98711255270` er grønne. Offentlig 390 × 844-returkontrol viser 210 farvede zoner, fem aktuelle områder og fem færdige prognoserækker uden browserfejl; stagingstatus er tom og saniteret. Den eksisterende Candidate G-nøddrift fortsætter korrekt med 0/673 frisk `READY`, mens den virkelige 48-timersstate modnes.

## 4.0.291 – offentlig gratis Spørg RavRadar (2026-08-27)

- Aktiverer den valgte Cloudflare GPT-OSS 20B gennem den hærdede server-side Edge-gateway efter ejerens udtrykkelige go.
- Tilføjer synlig DA/DE/EN-kvotetekst i assistentdialogen: den begrænsede daglige AI-kvote holder RavRadar gratis og gælder kun Spørg RavRadar uden indflydelse på kort, prognoser, RavScore eller øvrige funktioner.
- Registrerer som næste særskilte leverancer den mobile returfejl for kort/ranglister/femdøgnsvisning og ejerønsket om en væsentligt bredere, versionsbundet lokal ravfaglig assistent.
- Cloudflare-dashboardet er kontrolleret som Workers Free / $0 med 10.000 neuroner/dag og fejl ved overskridelse; betalt overflow, Workers Paid og prepaid AI Gateway er forbudt.
- Bevarer lokal domæneafvisning, deterministiske Candidate G-svar, server-only credentials, dataminimering, CORS, rate limits, timeout, struktureret validering og lokal fallback. Se DEC-0088 og `CHANGELOG-4.0.291.md`.
- PR #187/exact-head `33114501539`, merge `c6c9998c`, produktion `33114598957`, build `98665953481`, Pages `98668455689` og offentlig desktop-/390 px-kontrol er grønne. Den fortsat markerede vejr-nøddrift er uafhængig af assistentaktiveringen.

## 4.0.290 – central DA/DE/EN og sikker assistentgrænse (2026-08-27)

- Tilføjer ét centralt offentligt tekstkatalog med dansk standard/fallback, parameteriserede nøgler, localeformatering og lokalt husket Dansk/Deutsch/English-valg med flag og tydelige navne.
- Oversætter hele den offentlige flade: hovedside, aktuelle/femdøgnsstatusser, områdepanel, konto/login, turformularer, lokal Spørg RavRadar, **Om RavRadar** og alle 12 sektioner i **Grundbog i ravjagt**. Admin-, ekspert- og interne flader forbliver danske.
- Afviser kendte uvedkommende og sikkerhedsfølsomme spørgsmål før provider, holder bedste sted/tid/score deterministisk i Candidate G og reducerer mulig fjernkontekst til en offentlig allowlist.
- Implementerer en fortsat deaktiveret server-side Cloudflare GPT-OSS Edge med credentials kun på serveren, CORS, domænegate, kvotebuffer, timeout, struktureret output-/evidensvalidering og lokal fallback. Gratis Gemini er forkastet som offentlig EØS-produktionskandidat under aktuelle vilkår, men Flash-Lite 27/27 bevares som reference.
- Udvider den reproducerbare DA/DE/EN-runner til Cloudflare Workers Free-kandidaterne GLM-4.7-Flash, Gemma 4 26B og GPT-OSS 20B med samme schema/hårde stop samt latenstids-, token- og neuronmåling. GLM/Gemma blev stoppet efter ikke-evaluerbare smoke-svar; GPT-OSS er valgt som fortsat deaktiveret Edge-kandidat efter 1/1 smoke, 4/4 mål-gate og 25/26 beståede evaluerbare fuldtests. Én længdeafvigelse og én irrelevant timeout skal fejle lukket i gatewayen.
- Målrettede sprog-, fallback-, assistent-, Edge-, sikkerheds-, konto-/tur-, 210/673/2.100-præsentations- og lokale desktop-/390 px-browserkontroller er grønne. Candidate G 20/50/30, vejr, sortering, konto-/turdata, privatliv, geometri og land-/vandpunkter er uændrede. Se DEC-0086/0087.
- PR #183/#184/#185 bestod exact-head CI. To gamle tekstbaserede fuldtests stoppede de første produktionsforsøg sikkert før deploy og er nu bundet til stabile i18n-nøgler med separat dansk fallbackkontrol. Produktion `33107232593`, build `98640417925` og Pages `98643230518` er grønne; offentlig 4.0.290 består DA/DE/EN, husket valg, fem **Bedste områder** og fem prognoserækker. Candidate G-fallbacken er fortsat tydeligt markeret under primærseriens genopbygning.

## 4.0.289 – årsagstro produktion og robust genopretning (2026-08-27)

- Forbyder, at en DMI-prognosetime efter den workflowlåste UTC-time bliver produktionstime; nærmeste fallbacktime vælges kun bagud inden for tre timer.
- Giver målrettet Copernicus to procesisolerede forsøg med seks minutters hard timeout og 20 sekunders pause.
- Gemmer et generisk hash-/modelbundet checkpoint med præcis 673 kompakte Candidate G-states før de sidste gates, uden vejr, scoreoutput, rå vektorer, koordinater eller private data.
- Udvider komplet nødvisning til højst 72 timer, men aldrig efter egen prognosehorisont, så Candidate G's 48-timers genopbygning har et sikkert overlap.
- Tilføjer ét automatisk retry efter fejlet, timeoutet eller før-start-fejlet schedule-run og et payloadfrit 45-minutters watchdog uden parallelle tunge builds; total GitHub-schedulerstilhed kræver fortsat ekstern overvågning.
- PR #181/exact-head `33076656266`, merge `6c8acf08` og produktion `33076772432`/build `98532962269`/Pages `98538133039` er grønne. Liveauditten består 4.0.289 med 210/673/420/2.100 og nul funktions-, konsol-, side- eller HTTP-fejl. Se DEC-0085 og `CHANGELOG-4.0.289.md`.
- Candidate G 20/50/30, fysik, DMI-først, vejr, sortering, konto-/turdata, privatliv, geometri og land-/vandpunkter er uændrede.

## 4.0.288 – automatisk Candidate G-genopretning (2026-08-27)

- Bevarer det seneste komplette, auditerede Candidate G-datasæt ved fejlet eller ufuldstændig ny datahentning og publicerer aldrig en halv ny runtime.
- Viser fallbacken som ét atomisk startup-/detaljedatasæt i højst 48 timer med tydelig besked om, at dataene ikke er aktuelle; **Bedste områder** og **5-dages RavRadar** kan derfor fortsætte sikkert.
- Genstarter Candidate G fra den reelle verificerede suffix efter et hul over tre timer og modner ny state i baggrunden uden interpolation eller backfill. Automatisk skift sker først ved 673/673 `READY` og grøn faktisk runtimeaudit.
- Tilføjer en eksakt hash- og tidslåst engangsrecovery af 09 UTC-checkpointet fra den fejlede produktion `33059522170`; kun kompakt afledt state kopieres.
- Målrettede tests og virkelige, dataminimerede artifactsimulationer er grønne. Exact-head-, produktions- og browserlukning afventer. Se DEC-0084 og `CHANGELOG-4.0.288.md`.
- PR #176 bestod exact-head `33066322196` og blev merged som `16ad8300`. Produktion `33066416034` gendannede den låste 09-state, men stoppede før DMI/deploy, fordi fallbackstage lå efter stateændringen. Opfølgningen flytter kun fallbackkopien før checkpointet og låser rækkefølgen i workflowtesten.
- Candidate G 20/50/30, fysik, vejr, normal sortering, konto-/turdata, privatliv, geometri og land-/vandpunkter er uændrede.

## Historisk forundersøgelse – gratis Gemini-reference til Spørg RavRadar (2026-08-27)

- Auditerer den nuværende lokale/Edge-assistent mod Candidate G og dokumenterer de åbne produktionshuller uden at aktivere fjern-AI.
- Tilføjer en versionsbundet offentlig Candidate G-videnspakke og 45 balancerede dansk/tysk/engelsk evalcases, herunder åbne uvedkommende emner uden fast ordlistematch.
- Tilføjer en offline self-test og en eksplicit live-Gemini-runner, der kræver både lokal API-nøgle og bekræftet Free Tier uden billing.
- Valgte historisk `gemini-3.5-flash-lite`/low efter 27/27 remote-kandidatcases, median/p95 1.329/1.896 ms og DA/DE/EN 9/9. `gemini-3.7-flash` blev afvist efter fem 12/30-sekunders-timeouts. Produktionsvalget er senere erstattet af DEC-0087 på grund af aktuelle EØS-vilkår; resultatet er fortsat kvalitetsreference.
- Låser DEC-0083: kun ravrelevante spørgsmål, deterministiske bedste sted/tid/score-svar, fast afvisning af uvedkommende/interne spørgsmål og lokal fallback uden betalt overflow.
- Ingen offentlig runtime, version, RavScore, vejr, konto-/turdata, geometri, land-/vandpunkter eller private data er ændret.

## 4.0.287 – Supabase-identitet og EU-D1-turlager (2026-08-26)

- Supabase bevarer Auth/Edge, mens normale ture går til ti EU-låste Cloudflare D1-shards med HMAC-pseudonym og uden rå ID, mail, navn, JWT, GPS eller rute.
- Privat service-HMAC, kanonisk payload-hash og klient-/tur-id låser tidsgrænse, idempotens og konfliktstop.
- Migration kører før og efter cutover uden kildesletning. `TRIP_STORAGE_MODE=supabase` er eksplicit rollback uden normal dual-write.
- Daglig payloadfri kapacitetskontrol og eksplicit ejersletning er implementeret. Supabase-varslet 9. september 2026 forbliver åbent.
- Infrastruktur-PR #162/#163 og deres exact-head-gates er merged. Dedikeret Cloudflare-konto, mindst-mulige tokens, krypterede GitHub-secrets og rollback-Edge-deploy `33014772035` er verificeret uden private data.
- Første D1-cutover `33019198166` oprettede ti EU-shards og deployede Workeren, men stoppede sikkert før migration/Edge ved en kort health-udbredelsesforsinkelse. Den efterfølgende health-kontrol var grøn; deployverifikationen har nu bounded retry uden svagere kontrakt.
- PR #166 bestod exact-head `33019805663` og blev merged som `2d12c085`. D1-cutover `33019868542` migrerede fire eksisterende rækker, beviste idempotent genkørsel og aktiverede D1-normaldrift gennem grøn Worker-, Edge- og CORS-kontrol uden payloadlog.
- Produktion `33019856228` og Pages-job `98351206091` udgav `rr-20260826224651-210`: 210/210 aktive zoner, befolket **Bedste områder**, 210/673/420/2.100-struktur og nul browser-/HTTP-fejl. Read-only monitor `33021364240` viste ti shards og 0 % lagerforbrug. Se DEC-0082 og `CHANGELOG-4.0.287.md`.
- Cloudflare deploy-/audit-token er nu uden udløb og med uændrede mindst-mulige rettigheder. Supabase-PAT'et blev historisk udskiftet til udløb 25. august 2027 og ende-til-ende-verificeret i D1-run `33024408547`, før de gamle PAT'er blev tilbagekaldt.
- Det daværende credential-varsel bestod PR #169/exact-head `33025102301`, merge `1e402834` og manuel main-prøve `33025289153` uden for tidlig issue. Ejerens senere driftspræcisering pensionerer varslet: Supabase-PAT er kun et behovsstyret management-token, må udløbe uden normaldriftseffekt og oprettes kortvarigt først ved en konkret verificeret deploy/migration/rollback.
- Produktion `33025210517`/Pages `98367528389` og offentlig `rr-20260827000855-210` er grønne på 210/210 aktive zoner, fem ranglisterækker og den fulde 210/673/420/2.100-browseraudit.
- Den interne, score-neutrale Ravudsigten-sammenligning er startet med en forståelig analysejournal og første tidsstemplede snapshot af aktuelle top-fem, femdøgnssignaler, zonematch og mulige forskelsårsager. Den er fortsat longitudinel og uvalideret efter ét vejrvindue og er forbudt i app, offentlig håndbog, ekspert-/adminflader og public runtime.
- PR #171 bestod exact-head `33029393300` og blev merged som `f15f5892`. Første produktion `33029447510` stoppede sikkert før Supabase-sync/artifact/Pages, fordi den globale kildeneutralitetstest ikke havde den godkendte interne RDKS-undtagelse. Opfølgningen afgrænser undtagelsen til præcis analysefilen og kræver dens interne, score-neutrale og ikke-offentlige sikkerhedsmarkører.
- PR #172 bestod exact-head `33030112665` og blev merged som `7a234653`. Produktion `33030166104`/Pages `98382359708` bestod fuld kæde; offentlig `rr-20260827013448-210` er komplet med 210/210 aktive zoner, 673/673 scoreklare kystdele og fem rangliste-/prognoserækker i begge søgemåder uden synlig runtimefejl.

## 4.0.286 – rullende Candidate G-kontinuitet og predeploy-funktionsgate (2026-08-26)

- Den offentlige positive audit afviste 4.0.285 korrekt efter ellers grønne gates: 0/210 aktive zoner og 665/673 `WINDOW_INCOMPLETE`.
- Grænsebeviset før et faseskudt 48-timersvindue bevares nu kompakt til næste rullende reference. Det afspilles ikke i det aktuelle vindue og tæller ikke som måling, interpolation eller ekstra dækning.
- To-trins regressionstests kræver fortsat `READY` og 48 timers dækning ved næste reference.
- Produktionsworkflowet auditerer den faktisk genererede `data/live/conditions.json` før Supabase-sync, artifact og Pages og stopper på den dokumenterede masseregression.
- Den dataminimerede produktion `32997118162` beviste 672 `READY`, én warmup og nul replaymismatch, men kun 1.328/1.344 modes. De sidste 16 var otte godkendte native holds, som en ældre Phase D-forbetingelse afviste før Candidate G-memory.
- En native hold kan nu kun score fra den allerede afledte `READY` memory ved allowlist-afledt eksakt tre-timers tilladelse, alder højst tre timer og uden aktuelle U/V-, fart-, retnings- eller alignmentfelter. Almindelig uverificeret, for gammel og ikke-READY strøm er fortsat fail-closed.
- PR #159/exact-head `33001615758`, merge `c0f42b33` og produktion `33001743118` er grønne. Offentlig `rr-20260826185603-210` viser 210/210 aktive zoner, befolket **Bedste områder**, komplet 210/673/420/2.100-struktur og nul browser-/HTTP-fejl.
- Candidate G 20/50/30, +10/-8-/13-timersfysikken, sikkerhed, vejr, zoner, geometri og land-/vandpunkter er uændrede. Geodatafilerne ændrer kun topversionsfeltet til 4.0.286. Se DEC-0081 og `CHANGELOG-4.0.286.md`.

## 4.0.285 – Candidate G-cadencefase ved 48-timersgrænsen (2026-08-26)

- Den offentlige 4.0.284-strukturaudit var grøn, men den aktuelle rangliste var tom. Pages-artifacts viste 672/673 `READY` og 209/210 aktive zoner i sidste 4.0.283-build mod 8/673 og 0/210 allerede i første 4.0.284-build.
- Et eksakt lighedskrav ved `reference - 48h` fjernede målingen umiddelbart før vinduet, når referencen flyttede én time væk fra native tretimersfasen. 665 sammenhængende forløb blev derfor kunstigt 46 timer.
- 4.0.285 accepterer kun grænsekrydsningen med et verificeret compact bevis før grænsen og højst tre timers sammenhæng til første bevis efter den. Der opfindes ingen måling eller interpolation.
- Et ægte kort vindue uden forgænger og et hul over tre timer er fortsat fail-closed. Den eksisterende bounded-memory-selftest stoppede en første for bred variant og er bevaret sammen med den nye regression.
- En engangsrecovery er låst til workflow `32978542594`, datasæt `rr-20260826142942-210`, 673 del-ID'er og SHA-256 `d5877f8a0945619b700efa3a97807ac9552033d244ab117e92d8fea87f1877d5`. Den fletter kun compact transport evidence.
- Lokal simulation mod de virkelige offentlige source-/target-artifacts genskabte 672/673 `READY`; den ene kendte umodne del forblev lukket, og recoveryen blev straks inaktiv.
- Onlineaudits kræver nu mindst én aktiv aktuel zone, og Candidate G-shadowgaten stopper den brede accepterede 45–48-timers `WINDOW_INCOMPLETE`-fejlsignatur.
- Candidate G 20/50/30, scorekurver, sikkerhedsgrænser, vejr, zoner, geometri og land-/vandpunkter er uændrede. De to beskyttede geodatafiler ændrer kun topversionsfeltet til 4.0.285 som godkendt i DEC-0076. Se DEC-0081.

## 4.0.283 – Moderzonen bevares i Candidate G-slutkontrollen (2026-08-26)

- Retter en afgrænset fejl i den afsluttende videnskabelige kontrol, som mistede kystdelens moderzone, når 210 zoner blev foldet ud til 673 kyststrækninger.
- Produktion `32912103679` dokumenterede allerede 673/673 scoreklare kyststrækninger, heraf otte godkendte native-kadencereferencer, men slutkontrollen kunne kun genkende 665/673 uden moderzonekoblingen og stoppede derfor korrekt før deploy.
- En fælles hjælpefunktion bevarer nu den autoritative zone-nøgle under udfladning. En regressionstest låser, at også en kystdel uden indlejret `zoneId` kan matches til sin verificerede native-kadencereference.
- Datakravene lempes ikke: der opfindes ingen måling, historik, pil eller retning. Candidate G 20/50/30, vejr, zoner, geometri, land-/vandpunkter, admin-data og brugerdata er uændrede. De beskyttede geodatafiler ændrer kun topversionsfelt til 4.0.283. Se DEC-0079.
- PR #153 bestod exact-head `32914734446`, blev merged som `1caad399`, og produktion `32914887586` bestod hele kæden inklusive releasegate og Pages.
- Offentlig kontrol beviser 210 zoner og 673/673 kyststrækninger på Candidate G-only. 657 dele har komplet transporthukommelse; 16 dele er ærligt lokalt utilgængelige med 30–48 timers naturlig historik og nul reset. Den falske **Mangler/Ukendt**-fejl er lukket uden kunstig historik.

## 4.0.282 – Eksakt Candidate G-reference ved native vinduesskift (2026-08-26)

- Lukker de sidste falske **Mangler/Ukendt** for de otte godkendte tretimers-regionalproxyer, når seneste ægte prøve ligger umiddelbart før beregningsvinduet.
- Genbruger kun en eksakt verificeret prøve på højst tre timer og kun som transportreference.
- Dataminimerer til tid og kystrelativ styrke; ingen rå vektorer, koordinater, punkt-id'er, ny pil eller mobilisering.
- Tilføjer målrettede tests. Candidate G 20/50/30, scorekurver, zoner, geometri og land-/vandpunkter er uændrede. Se DEC-0078.

## 4.0.281 – Candidate G-native teknisk diagnostik (2026-08-25)

- Retter den tekniske scorevisning, som fejlagtigt viste **Mangler**, **Ukendt**, `–/100` og **Ikke beregnet**, fordi brugerfladen stadig læste pensionerede felter fra den gamle scoremotor.
- Bevarer Candidate G's faktiske målingsstatus, retning mod den lokale kyst, 48-timers strømhistorik, fase, udgående episode og tab samt transport-, leverings- og mobiliseringsled gennem både kystdels- og zoneaggregationen.
- Native tretimers-mellemtimer beskrives som fastholdt afledt tilstand. De får ikke opdigtet rå måling, retning, klassifikation eller ny evidens.
- Teknisk visning siger udtrykkeligt, at vinden ikke indgår direkte i transportscoren, og forklarer beregningsleddene på almindeligt dansk.
- En landsdækkende kontrakttest låser den samme Candidate G-native forklaring for alle offentlige zoner og kyststrækninger. **Mangler/Ukendt** må kun vises ved reel manglende Candidate G-evidens.
- PR #150 er merged som `1308a07d`, og produktion `32899040618` er grøn. Offentlig audit viser 1.314 komplette tekniske modeforklaringer, 673 accepterede statefortsættelser og nul reset.
- Browserauditten følger nu Candidate G's lokale fail-closed-kontrakt og består 420 aktuelle visninger, 2.100 prognosevisninger og 673 kystdelsreferencer uden fejl. De 16 umodne dele viser utilgængelighed frem for falske felter eller gammel score.
- Candidate G 20/50/30, alle scorekurver, vejrregler, zoner, geometri, land-/vandpunkter, central admin-data og brugerdata er uændrede. De to beskyttede geodatafiler ændrer kun topversionsfelt til 4.0.281. Se DEC-0077.

## 4.0.280 – korrekt orienteret familiebillede (2026-08-25)

- Retter EXIF-orienteringen i familiebilledet på **Om RavRadar** uden at ændre originalen.
- Leverer tre korrekt orienterede, komprimerede billedvarianter og et responsivt layout med opret billede ved siden af teksten på pc og over teksten på mobil.
- PR #149 er merged som `42b7058f`, og ejeren har efter den offentlige udgivelse kontrolleret, at billedet står rigtigt på både mobil og pc.
- Candidate G, RavScore, vejr, zoner, geometri, land-/vandpunkter, admin-data og brugerdata er urørte. Geodatafilerne ændrede kun topversionsfelt til 4.0.280.

## 4.0.277 – årsagstro native tretimerskadence (2026-08-25)

- Retter et sikkert 666/673-stop, hvor en fremtidig regionalproxyprøve kunne tælles som aktuel dækning, mens den timeskarpe audit korrekt afviste den.
- Kun de otte ejerallowlistede `dkss_lf`-proxyer må fastholde den seneste afledte transporttilstand i højst tre timer mellem ægte prøver. Der tilføjes ingen bevægelse, evidens, U/V, hastighed, retning eller pil.
- Næste ægte prøve integrerer den faktiske tidsafstand. Over tre timer eller enhver ændret punkt-/kildekontekst stopper fortsat lokalt.
- Bevarer eksisterende Candidate G-historik uden backfill, interpolation eller rekonstruktion. Candidate G 20/50/30 er fortsat eneste offentlige profil uden rollback.
- Scorekurver, zoner, geometri, land-/vandpunkter og central admin-data er uændrede; geodatafilerne ændrer kun versionsfelt. Se DEC-0074.
- PR #140 bestod exact-head og blev merged. Første produktion byggede historik og runtime grønt, men stoppede sikkert før deploy på en forældet statisk test. Testen kræver nu den samme 673-kontrakt som produktionsauditen; ingen runtime-, score- eller dataadfærd er ændret af opfølgningen.
- Opfølgende PR #141 bestod exact-head `32817501003` på `128c71ce` og blev merged som `81e9b891`. Produktion `32817626537` bestod central hydrering, frisk vejr, 673/673-dækning, fuld validering, releasegate, artifact og Pages-deploy.
- Offentlig 4.0.277 viser 673/673 Candidate G-states, 673 accepterede fortsættelser, nul resets og 12–45 timers naturlig historik. Candidate G 20/50/30 er fortsat eneste profil; rollbackprofilen er `null`, og legacyfallback er forbudt. 0/210 zoner er endnu aktive, fordi ingen lokal kæde ved kontrollen havde nået de krævede 48 timer.

## 4.0.276 – strømhistorik bevares pr. kystpunkt (2026-08-25)

- Retter den private Copernicus-cache, så en dynamisk indsamlingsgruppe eller flytning af ét punkt ikke længere kan ugyldiggøre verificeret historik for uændrede kystpunkter.
- Genindsamling af samme time erstatter kun de valgte punkter. Et ændret punkt mister sin egen gamle historik, mens uændrede søsterpunkter og deres eksakte samlingsbevis bevares.
- Den fulde centrale punktidentitet følger hver opdatering. Ukendte punkter, moderzone-/vandpunktmismatch, dubletter og forkert delmængdefingeraftryk afvises fail-closed.
- Der udføres ingen backfill, interpolation eller rekonstruktion. Candidate G 20/50/30 forbliver eneste offentlige scoremodel, og lokale scorer åbner ved ægte komplet 48-timers historik.
- En dataminimeret audit dokumenterede cirka 36 timers fortsat kompakt state. Den ældre brede cache var ikke sikkert sammenhængende til målreferencen for hele landet og bruges derfor ikke som genvej.
- PR #138 bestod exact-head `32787344926` på `acb59cc6` og blev merged som `72913723`. Fuld produktion `32787715986` og de naturlige produktioner `32788514636`/`32790639192` er grønne.
- Seneste dataminimerede livekontrol viser 673/673 accepterede states, nul resets og 6–39 timers lokale kæder. Et flyttet punkt modner kun sin egen kæde; uændrede punkters historik er bevaret.
- Scoreformel, vejrregler, offentlig runtimekontrakt, zoner, geometri og land-/vandpunkter er uændrede. Se DEC-0073.

## 4.0.274 – holdbar Candidate G-only-kontrakt (2026-08-24)

- Retter den centrale migrationsgrænse, som fik mergeproduktionen for 4.0.273 til at stoppe før deploy: en historisk central rollbackkonfiguration kan ikke længere overskrive den ejerbesluttede Candidate G-only-kontrakt.
- Validerer Candidate G-only både før central persistence og efter readback. En legacyprofil kan ikke vinde på samme eller højere versionsnummer.
- Forsiden, zonepanelet og Rav-assistenten bruger nu kun den lokale Candidate G-beregning. Manglende evidens giver utilgængelighed, ikke en skjult 25/40/35-, parent-, nabo- eller anden-timescore.
- Releasegaten stopper ved central legacykonfiguration eller genindførte offentlige imports af den gamle scoremotor.
- Adminforsiden viser **ALLE AKTIVE** eller berørte zone-/søgemådepar med forståelige årsager; andre zoner fortsætter Candidate G.
- 4.0.273 blev ikke deployet. Geodatafilerne har kun fået versionsfelt 4.0.274; geometri og land-/vandpunkter er uændrede. Se DEC-0072.

## 4.0.273 – Candidate G-only og lokal scoretilgængelighed (2026-08-24)

- Candidate G 20/50/30 er nu den eneste offentlige scoremodel. Den gamle 25/40/35-model kan ikke længere vælges som reserve, rollback eller automatisk fallback.
- Manglende Candidate G-data gør kun den konkrete zone, søgemåde og tid utilgængelig. Der lånes ingen score fra gammel model, moderzone, nabo eller anden time.
- Utilgængelige scorer udelades fra **Bedste områder** og **5-dages RavRadar**, mens resten af landet fortsætter normalt på Candidate G.
- Adminforsiden viser, om alle zoner er aktive, og lister ellers berørte zoner, søgemåder og forståelige årsager.
- Profil-, pipeline-, lands-, UI- og shadowtests er opdateret til den nye kontrakt. Produktionshydrering og releasegates forbliver fail-closed.
- Geodatafilerne har kun fået versionsfelt 4.0.273; geometri og land-/vandpunkter er uændrede. Se DEC-0072.

## 4.0.272 – fail-closed Candidate G-tilstandsrecovery (2026-08-24)

- En ikke-fatal timeout ved hentning af tidligere offentlig tilstand nulstillede kunstigt alle 673 kystdele. 4.0.272 gør hentefejlen fatal, afviser global nulstart og genoptager kun den kompakte tilstand fra den eksakte låste sunde produktion.
- PR #131/merge `1bbb4cc2` indførte rettelsen. PR #132/merge `392fea15` bevarede den ældre hydratorindgang uden runtimeændring.
- Produktion `32761751284` bestod hele kæden og udgav `rr-20260824183620-210` på 210/673. Offentlig top-5 varierer igen 76–71, og femdøgnslisten sorterer 86–76.
- Scoreformel, vejrregler, zoner, geometri og land-/vandpunkter er uændrede. Én lokal punktkontekst opvarmes, og otte ældre aktuelle evidenshuller holder midlertidigt hele runtime på den eksisterende 25/40/35-reserve.

## 4.0.269 – aktuelle scoreforklaringer (2026-08-24)

- De tre RavScore-komponenter forklarer den viste kystdels konkrete vind-, bølge-, strøm- og stateforhold.
- Mobilisering forklares som bølgevirkning, og lavt vand fremstilles ikke længere som selvstændig indtransporthjælp.
- Fundprognose, offentlige scorelofter, rå samlet score-JSON og det tomme kortvalgsfelt er skjult; bagvedliggende data og logik bevares.
- Kilder og licenser er opdateret. Candidate G 20/50/30, global reserve, scoretal, vejr, Supabase, geometri og land-/vandpunkter er uændrede.
- PR #120 bestod exact-head `32703138969`, blev merged som `d745e0ba`, og produktion `32703271897` udgav live `rr-20260824080543-210` som 4.0.269 på 210/673.
- Browserkontrollen bestod 420 aktuelle, 2.100 femdøgns- og 673 kystdelsvisninger uden kontrol-, konsol-, side- eller HTTP-fejl. Se `CHANGELOG-4.0.269.md` og DEC-0068.

## 4.0.267 – komplet uploadskema for kontoindberetninger (2026-08-23)

- Den aktive observationstabel manglede de to POST-only-felter `forecast_target_at` og `report_accuracy`. Desuden afviste klientens privatlivskontrol den krævede tomme værdi `gps=null`, før turen blev gemt lokalt eller sendt.
- En databevarende, idempotent migration tilføjer felterne og genindlæser PostgREST-schemaet uden at ændre eller slette ture.
- Privatlivskontrollen accepterer kun lokationsfelter med værdien `null`; faktiske GPS-, koordinat-, positions-, rute- og spordata forbliver blokeret. Rettelsen dækker både kontoindberetning og **Start ravtur → Slut ravtur**.
- API-loggen viste intet POST-forsøg fra de to ejerprøver. De nåede derfor ikke outboxen og skal indberettes igen efter udgivelsen.
- Score, vejr, Candidate G, geometri og land-/vandpunkter er uændrede; geodatafilerne får kun versionsfeltet 4.0.267.

## 4.0.266 – virkeligt login og privat turlog (2026-08-23)

- Den første interaktive ejerprøve viste, at Supabase sendte magic links til `localhost:3000`, fordi den centrale Site URL var forkert, og ingen produktionsredirect var tilladt. Begge er nu sat til den aktuelle RavRadar-side.
- Den aktive `observations`-tabel manglede `data_quality_flags` og SELECT-policyen for egne ture. Den idempotente migration tilføjer begge dele uden ny tabel, dubletpost, `UPDATE`, `DELETE` eller sletning af historiske rækker.
- En dataminimeret `limit=0`-kontrol accepterer nu hele turloggens feltliste med HTTP 200, og Supabase viser **users can read own observations / SELECT / authenticated**.
- Turloggens fejltekst bruger almindeligt RavRadar-sprog i stedet for leverandørnavnet Supabase.
- Flytning til `ravradar.dk` kræver, at Supabases Site URL og redirect-liste ændres i samme deployment og prøves med et nyt magic link.
- Målrettede konto-, efterregistrerings-, auth- og syntakstests er grønne. PR #113/exact-head `32662085932`, merge `db4db876` og produktion `32662155582` bestod hele kæden.
- Et nyt magic link returnerede rent til 4.0.266, og den private turlog hentede uden fejl. Kun eftersendelsen fra ejerens oprindelige Chrome-outbox mangler at blive bekræftet ved en genindlæsning.
- Score, vejr, Candidate G, geometri og land-/vandpunkter er uændrede; geodatafilerne får kun versionsfeltet 4.0.266.

## 4.0.264 – forståeligt brugerflow og privat turlog (2026-08-23)

- Kontoen får **Mine ture og fund**, som viser brugerens eksisterende Supabase-ture uden en ny tabel, ekstra serverrække eller dobbelt lagring.
- Den aktive turknap bruger nu den komplette v2-rejse direkte og starter ikke længere den gamle GPS-baserede parallelrejse.
- Login forklarer magic link som et engangslink via mail, og callbacken henter den faktiske Supabase-bruger før kontoejerskab bruges.
- Centrale brugerord om RavScore, turen og fund er gjort mere almindelige og forklarende.
- Rodhåndbogen tilføjes til workflowets eksakte docs-only-skip; en separat ren dokumentationsmerge skal senere bevise, at ændringen giver 0 push-produktionskørsler.
- Candidate G, `20/50/30`, scorelogik, vejrruntime, geometri og land-/vandpunkter er uændrede. Versionsløftet må kun ændre versionsfeltet i de to geodatafiler.
- PR #104 bestod exact-head og blev merged. Den første produktionskørsel stoppede før release på en forældet UI-test. PR #105 rettede den, bestod exact-head og blev merged; den næste produktion stoppede før deploy på en anden gammel ordret stjernetest. Stjernetesten og den lokalt fundne gamle mobil-turtest følger nu den nye UI og indgår i kildegaten.
- PR #106 bestod exact-head og produktion `32652970105` udgav 4.0.264 på 210/673. Live konto-/turflowet er kontrolleret, og den fulde 420/2.100/673-audit er grøn efter at audittens gamle `3-timers trend`-opslag blev rettet til UI'ets `Vandstandsændring på 3 timer`.
- PR #107 bestod exact-head `32654048944`, merge `8b758337` og fuld produktion `32654119745`; live `rr-20260823171804-210` er grøn med den låste auditlabel.
- Den rene dokumentations-PR #108 bestod exact-head `32654780774` og blev merged som `98621bf9`. Mergecommitten oprettede 0 push-produktionskørsler, så rodhåndbogens docs-only-skip er bevist.

## 4.0.263 – Candidate G-gate følger den aktuelle zonereference (2026-08-23)

- 4.0.262-produktion `32642532892` beviste, at cadence-rettelsen virker: 673/673 states fortsatte, replaymismatch var 0, og 110 transportpotentialer blev positive mod 563 fysisk fortsat nul.
- Den efterfølgende audit fandt en særskilt profilfejl: et senere hul i femdøgnsprognosen gjorde `candidateWarmupEligible=false`, selv om alle 673 faktisk viste aktuelle referencer var sammenhængende `WINDOW_INCOMPLETE`.
- Candidate G's memory-/warmup-gate vurderer nu den nærmeste fælles aktuelle referencetime pr. zone. Hele femdøgnets Candidate G-scorecoverage kræves fortsat, og et gap ved den aktuelle reference udløser stadig global rollback.
- Fremtidige gaps forbliver fail-closed i deres egen state: der opfindes ingen strøm, og det brugbare suffix genstarter fra den faste rand efter hullet.
- Kontrakten eksponerer `CURRENT_COMMON_ZONE_REFERENCE` og er låst i målrettede tests og public-shadowen.
- Scorefysik, `20/50/30`, rollback `25/40/35`, geometri, land-/vandpunkter og beskyttede/private data er uændrede; kun versionsfeltet i de to geodatafiler løftes til 4.0.263.
- PR #101 bestod exact-head `32644701811`, blev merged som `9f5953f6`, og produktion `32644772373` bestod hele kæden. Live `rr-20260823142247-210` har Candidate G aktiv på 210/673 med 673 fortsatte states, nul reset/replaymismatch, 139 positive og 534 aktuelt fysiske nultransporter.
- Aktiv shadow `32645569741` og browserkontrollen er grønne med 420 aktuelle visninger, 2.100 femdøgnsvisninger, 673 kystdelsreferencer og nul fejl. P0 er produktionslukket.

## 4.0.262 – Candidate G følger produktionens native strømcadence (2026-08-23)

- Candidate G's rullende 48-timers transporthukommelse accepterer nu op til tre timer mellem to verificerede beviser, svarende til produktionens dokumenterede marine stride. Integrationen bruger fortsat den faktiske forløbstid; der opfindes ingen mellemliggende timeprøver.
- Mere end tre timers afstand, manglende seneste bevis eller missing inde i vinduet er fortsat et ægte datagab. DEC-0060's ejeraccepterede pre-public opvarmning må nu kun omfatte et kort, men sammenhængende `WINDOW_INCOMPLETE`-vindue; andre ikke-ready-statusser giver global legacyrollback.
- Den centrale profilgate eksponerer `candidateWarmupEligible`, og public-shadow genafspiller hver kompakt transportstate med aktuel kode og kræver identisk potentiale, udtransporttilstand, readiness, status og coverage.
- Målrettede tests dækker første native tre-timers fortsættelse, et komplet 17-punkts/48-timers vindue, opdelt mod ubrudt replay og fail-closed ved fire timers hul.
- Dataminimeret genafspilning af den fejlramte 4.0.261-runtime ændrer 673 fastlåste nuller til 110 positive og 563 fysisk fortsat nul. Det gamle artifact afvises som forventet med state-replaymismatch; ingen rå strømvektorer, koordinater eller private payloads vises.
- Model-id, state-schema, `20/50/30`, +10/-8-/13-timersreglerne, mobilisering 4/48 og waders-jagtbarhed er uændrede. Artifact, protected-dirty-data, privat cache, geometri og land-/vandpunkter er urørte; kun versionsfeltet i de to geodatafiler løftes til 4.0.262.
- Lokal implementation, målrettede tests og samlet source-/RDKS-/releasegate er grønne. Exact-head, frisk fuld produktion, aktiv 210/673-shadow og hændelseskrævet browserkontrol skal være grønne, før P0 kan kaldes produktionslukket.

## 4.0.261 – Candidate G aktiv og produktionsverificeret under pre-public opvarmning (2026-08-23)

- **Historisk P0 efter release:** Live `rr-20260823121818-210` viste transportpotentiale og transportkomponent 0 i 673/673 dele, fordi tre timers native bevisafstand blev afvist af en én-times-gate. Den lokalt implementerede 4.0.262-rettelse er beskrevet i DEC-0061 og afventer ovenstående produktionsbevis.

- Ejeren har i DEC-0060 valgt Candidate G som RavRadars gældende scoremotor nu og accepteret, at den første ikke-offentlige scoreperiode bruger mindre end 48 timers naturlig schema-2-historik.
- Den aktive profil er `RRS-CANDIDATE-G-CURRENT-LED-WAVE-MOBILISATION-RESEARCH-3` med `20/50/30`; modelregler, strømgrænser, +10/-8-kurven, 13-timers udtransportgate, mobilisering 4/48 og vindstyret waders-jagtbarhed er uændrede.
- Profilomskifteren skelner nu mellem fuld beregnelig Candidate G-dækning og moden transporthukommelse. Pre-public opvarmning tillades kun med eksakt ejerautoritet; én manglende nødvendig kandidatscore giver fortsat global rollback til `25/40/35`.
- Runtime mærker den første periode `candidate-active-pre-public-warmup` og bevarer faktisk `WINDOW_INCOMPLETE`-/coverage-status. Manglende timer opfindes ikke og kaldes ikke et 48-timersbevis.
- `ravscore-profile-selection` er et nyt privat centralt admin-dokument. En nyere ejer-godkendt repositoryversion kan promoveres én gang, hvorefter central samme/nyere konfiguration er autoritativ. Produktion skriver dokumentet tilbage og kræver identisk readback.
- Den aktive, dataminimerede shadow kontrollerer nu, at den offentlige score er identisk med Candidate G i alle 673 dele, samtidig med at rå U/V, koordinater og private payloads fortsat er forbudt.
- Eksakt legacyrollback, automatisk aktiveringsforbud og global fail-closed-adfærd er bevaret og målrettet testet.
- Ingen artifact, protected-dirty-data, private caches, geometri eller land-/vandpunkter er ændret. I `data/kystdata.json` og `data/zones.geojson` er kun versionsfeltet løftet til 4.0.261.
- PR #97/exact-head `32636378576`, produktion `32636433944` og central readback beviser den aktive profil. PR #98/produktion `32637387600` og shadow `32637833674` lukkede auditkontrakten; PR #99 registrerede den grønne 210/673/420/2.100-browserkontrol.


## Intern Candidate G-rettelse efter 4.0.260 – afgrænset transporthukommelse (2026-08-23)

- DEC-0059 erstatter Candidate G's ubundne transportfortsættelse og den forkastede startprior 50 med et fast, rullende 48-timers vindue af sammenhængende, verificeret og afledt kystnormal strømevidens.
- Transporten genafspilles fra en fast rand 0, der betyder “ingen dokumenteret indtransport før vinduet” og ikke fralandsstrøm. Persistéret transportoutput bruges ikke som ny startværdi.
- Fuld pålandsstrøm bygger fortsat 10 point pr. effektiv time; fuld fralandsstrøm trækker 8 point pr. effektiv time og udtømmer transporten fra 13 timer. Mobilisering og waders-jagtbarhed er uændrede.
- Statekontrakten er versionsbundet som schema 2. Missing og tidsgab må ikke foregives at være neutral strøm og holder Candidate G's globale aktiveringsgate lukket, indtil 48-timersvinduet igen er komplet.
- Syntetiske tests beviser samme resultat efter komplet vindue for tænkte starter 0, 50 og 100. En dataminimeret historisk audit finder 582 komplette vinduer og nul startafhængighed uden at udgive rå strømvektorer, koordinater, del-id'er eller private payloads.
- Der kræves ikke en ny 48-timers realtidsudviklingstest. Candidate G er fortsat inaktiv; offentlig `25/40/35`, UI, geometri, land-/vandpunkter, artifact, protected-dirty-data og private caches er uændrede.
- Exact-head `32633533257` bestod på `56824ab0`; PR #95 blev merged som `1d848724`, og fuld post-merge-produktion `32633607166` bestod frisk data, fuld validering, releasegate, Supabase, artifact og Pages.
- Live `rr-20260823102619-210` er integritetskontrolleret mod manifestet med 210 zoner og 673 kystdele. Alle 673 har schema 2 med ét første afledt timebevis, `transportMemoryReady=false` og `WINDOW_INCOMPLETE`; aktiv, ønsket og rollback er fortsat legacy, og Candidate G er aktiveret 0 steder.

## 4.0.259 – central Candidate G-tilstand og 210/673 public shadow (2026-08-23)

- Candidate G beregnes nu centralt for hver kystdel med den anbefalede `20/50/30`-model, men forbliver et adskilt `diagnostic-only`-navnerum. Den aktive offentlige `25/40/35`-score, UI, farver og zonevindere er uændrede.
- Transportpotentiale, effektive udtransporttimer og mobiliseringspotentiale føres videre ved den fælles aktuelle referencetime. Model, profil og kystkontekst er versionsbundet; samme-time-rekørsel og missing holder tilstanden, mens inkompatibel kontekst nulstiller fail-closed.
- Den kompakte tilstand indeholder ingen rå U/V, vind-, bølge- eller koordinatdata. Offentlige Candidate G-resultater viser kun de afledte værdier og de komponenter, der kræves for forklaring og kontrol.
- Den manuelle Candidate G-shadow auditerer nu den faktiske fallback-kompatible public runtime i stedet for at genhente en smallere native-only DMI-prøve. Kontrakten kræver 210 zoner, 673 dele og 1.346 rekonstruerbare modeevalueringer.
- DEC-0057 dokumenterer dataminimering, bootstrap, forklaring og rollback. Exact-head `32609888406`, PR #89/merge `31e50acb`, fuld produktion `32609952992` og read-only shadow `32610281620` er grønne på 210 zoner, 673 dele og 1.346 modeevalueringer. Alle 673 tilstande er første bootstrap og må ikke kaldes en modnet 48-timersfordeling; aktiv scorekobling afventer naturligt videreført state-alder og en frisk slutshadow.
- Første naturlige schedule `32613284735` udgav `rr-20260823023951-210` efter fulde gates. Den dataminimerede audit accepterede 673/673 tidligere tilstande, nulstillede 0 og dokumenterer 3/3 timers yngste/ældste naturlige state-alder; 48-timersslutshadow udestår.
- Artifact, protected-dirty-data, geometri, land-/vandpunkter, bundmodel og sikkerhedsbetydning er urørte.

## Intern RavScore-forskning efter 4.0.258 – Candidate G mobilisering (2026-08-23)

- `RESEARCH-3` samler den foretrukne private Candidate G: `20/50/30`, DEC-0054's jagtbarhed, DEC-0055's strømtransport og DEC-0056's nye mobilisering.
- Mobilisering beregnes som én kausal tilstand fra bølgehøjde² × periode med fire timers opbygning og 48 timers aftrapning. Direkte vind, aktuel strøm, separat varighed og statisk stedegnethed giver ikke ekstra mobiliseringspoint.
- En ny syntetisk audit tester kort spids mod vedvarende hændelse, præcis 48-timers halvering, missing-hold, kørselsfortsættelse og udtransportgate uden private input.
- Den eksisterende Git-ignorerede cache er genafspillet uden nye downloads: 1.460 evalueringer, gennemsnitlig ny mobilisering 73,348 mod 57,651 og samlet scoreændring +3,484 mod den valgte transportrevision.
- De nye mobiliseringstests indgår både i `test:score` og den hurtige kildegate. Samlet lokal `scripts/validate-source.ps1` og releasegate er grønne.
- Den gamle 243/673-shadow beskriver en tidligere snæver native-DKSS-testkontrakt, ikke manglende almindelig vejrdækning. Den aktuelle produktion har 673/673 dokumenterede strømidentiteter; en senere slutshadow skal bruge den endelige fallback-kompatible kontrakt.
- PR #86/merge `5d7d4c2b` og produktion `32606559443` er grøn transportbaseline med fulde gates, 210 zoner og 673 dele. En midlertidig DMI 429/uforandret collection blev håndteret af den godkendte fallback uden gateomgåelse.
- Mobiliseringscheckpointet bestod exact-head `32607989444` på `03083f92`, blev merged via PR #87 som `48240d73` og bestod fuld produktion `32608050112`. Central hydrering, frisk kontrolleret data, fuld validering, releasegate, Supabase, artifact og Pages er grønne; 210/673-kontrakten består.
- Offentlig RavScore `25/40/35`, UI, runtime, geometri, land-/vandpunkter og beskyttede data er uændrede. Næste delmål er samlet pipeline-/forklarings-/rollbackforberedelse før offentlig kobling.

## Intern RavScore-forskning efter 4.0.258 – Candidate G frigivelsesrevision (2026-08-23)

- PR #82 bestod exact-head-kildegate `32602287607` på `74624ac3` og blev merged som `189644a0`.
- Post-merge-produktion `32602328912` bestod frisk vejr/proveniens, fuld validering, releasegate, supportpakke, Supabase og Pages. Live `rr-20260822223539-210` er komplet med 210 zoner, 673 kystdele og samme datasæt-id i manifest, startdata og detaljedata.
- En ny syntetisk, reproducerbar audit låser den godkendte udtransportkurve: transportpotentialet falder 100, 92, 84, 76, 68, 60, 52, 44, 36, 28, 20, 12, 4 og 0 fra 13 effektive fuldstyrketimer.
- Auditten dækker samtidig halv styrke, deadband, neutral strøm, valgfri 24/48-timers halvering, manglende verificering, bølge-only, den begrænsede landingsfaktor og waders-vindstoppet.
- Den nationale shadowkontrakt bruger nu de aktuelle aktiveringsgates og afviser de erstattede waders-/pil-/ekstremmarkører.
- Ejeren har efterfølgende afgjort 13-timersbetydningen. Den nye interne `RESEARCH-2`-revision sætter Candidate G's slutscore til 0, når dokumenteret kraftig fralandsstrøm både har udløst reel udtransport og udtømt transportpotentialet. Mobilisering og jagtbarhed bevares som synlige delscorer.
- Den bindende forklaring er: `På grund af kraftig fralandsstrøm trækkes ravet ud i havet og derfor går scoren i nul, selv om der fortsat kan være mobilisering og god jagtbarhed`.
- Reglen udløses ikke af startpotentiale 0, missing, neutral strøm eller almindelig svag modstrøm. Den tidligere `RESEARCH-1`-betydning med samlet score cirka 35 ved udtømt transport bevares kun som revisionsspor.
- Implementationen bestod exact-head `32604792201` på `f6458f09`, blev merged via PR #84 som `800a93cb` og bestod fuld post-merge-produktion `32604850884`.
- Live `rr-20260822232159-210` er direkte verificeret som komplet med 210 zoner, 673 kystdele og samme datasæt-id i manifest, startfil og detaljefil. Candidate G er fortsat ikke offentligt aktiveret.
- Offentlig RavScore `25/40/35`, UI, produktion, geometri, land-/vandpunkter og beskyttede data er uændrede. Candidate G forbliver privat og kan ikke aktiveres automatisk.

## Intern workflowrettelse efter 4.0.258 – docs-only skip bevist (2026-08-23)

- PR #80 blev merged som `1565e073` med kun `CHANGELOG.md` og intern AI/RDKS-dokumentation.
- GitHub viste 0 workflowkørsler på mergecommitten; `Update weather and deploy RavRadar` blev derfor ikke oprettet.
- Den snævre rod-CHANGELOG-rettelse er dermed både kilde-, produktions- og skip-verificeret uden brede undtagelser.

## Intern workflowrettelse efter 4.0.258 – produktionsbevis på rod-CHANGELOG (2026-08-23)

- PR #79 bestod exact-head-kørsel `32600654326` på `24d944c0` og blev merged som `41f71900`.
- Den forventede fulde produktion `32600714319` bestod frisk vejr/provenance, fuld projektvalidering, release-gate, supportpakke, Supabase-synkronisering og Pages-deploy.
- Live-manifestet er komplet som `rr-20260822215524-210` med 210 zoner og 673 kystdele. Dette rene dokumentationscheckpoint er det særskilte skip-bevis; ingen ny push-produktion må oprettes ved merge.

## Intern workflowrettelse efter 4.0.258 – samlet CHANGELOG i docs-skip (2026-08-22)

- Den selektive dokumentationsregel dækkede versionsfilerne `CHANGELOG-*.md`, men ikke projektets aktuelle samlede `CHANGELOG.md`; derfor udløste PR #78's docs-only merge en unødvendig fuld produktion.
- Den eksakte rod-fil tilføjes til allowlisten ved siden af versionsmønstret. Regressionstesten kræver begge og bevarer forbuddet mod brede Markdown-, docs-, data-, script-, workflow- og HTML-undtagelser.
- Workflowrettelsen kræver én fuld produktionskørsel og derefter et separat docs-only skip-bevis.

## Intern RavScore-forskning efter 4.0.258 – strømstyret hukommelse (2026-08-22)

- Candidate G har fået en score-neutral variant, hvor verificeret kystnormal strøm bygger eller nedbryder transportpotentialet.
- Fuld indgående strøm bygger 10 point pr. effektiv time. Den ejerbesluttede udtransportkurve trækker straks 8 point pr. effektiv time og når 0 fra 13 timer.
- Bølger kan ikke skabe transport; de kan kun påvirke en allerede eksisterende levering med højst 15 procent.
- Privat replay og målrettede self-tests består. Følsomheden viser, at strømgrænse og start-/24–48-timers forældelsesregel skal afklares før aktivering.
- Offentlig RavScore `25/40/35`, UI, data, geometri og land-/vandpunkter er uændret. Candidate G forbliver privat og diagnostic-only.
- PR #75 bestod exact-head-kildegate `32598284279` på `d37d15fe` og blev merged som `4379606e`. Der blev ikke startet et nyt produktionsartifact.
- En efterfølgende score-neutral randkontrol understøtter valgfri neutral halvering på 24/48 timer. Start-0-scoren flytter -1,182/-0,697 point, men alle 12 replayvinduer har kun 24 timers forhistorie, så ingen fysisk levetid vælges.
- Referencegrænsen 0,05→0,20 m/s har ingen fuldstyrkeevalueringer i replayet; lavere profiler har kun sparsom fuldstyrkedækning uden fundlabels. Strømgrænsen er fortsat åben.
- Efterkontrollen bestod exact-head `32599255165`, PR #77/merge `75ed93d6` og fuld produktion `32599309735`. Live `rr-20260822212612-210` har 210 zoner og 673/673 dele; offentlig Candidate G er ikke aktiveret.

## 4.0.258 - vindstyret waders-jagtbarhed i Candidate G (2026-08-22)

- Den private foretrukne forskningsvariant er nu `G-50-50-NO-DIRECT-WIND-WADERS-WIND-LED` med den ejerbesluttede analyseprior `20/50/30`; offentlig RavScore er fortsat `25/40/35`.
- Waders-vindkurven er 100 til og med 6 m/s og falder gennem 7/80, 8/60, 10/35, 13/10 og 15/0. WAM-bølgehøjde kan kun give et blødt fradrag på højst 20 point og kan ikke alene lukke jagtbarheden.
- Replayet på 1.460 evalueringer bevarer alle 730 strandscorer, holder alle waders-scorer under jagtbarheden og giver gennemsnitligt fire points bølgefradrag. Alle replaytilfælde ved mindst 15 m/s ender på 0.
- Den nationale score-neutrale shadowkontrol følger nu også den nye variant gennem central regelkæde og waders-loft. Automatisk aktivering forbliver deaktiveret.
- DEC-0054 erstatter DEC-0053's tidligere `20/45/35`, 18 m/s-stop og mere selvstændige bølgekobling. Ældre modeller bevares som revisions- og følsomhedsspor.
- Ingen offentlig score, UI, data, DMI/fallback, geometri eller land-/vandpunkter er ændret. Private cachepayloads er ikke en del af Git.
- PR #73 bestod exact-head-kildegate `32586707063`, blev merged som `9bdb8de8` og bestod fuld produktion `32586958989`. Live 4.0.258/datasæt `rr-20260822171406-210` er verificeret med 210 zoner, 673 dele og 2.100 femdøgnsvisninger; offentlig `25/40/35` er fortsat aktiv.

## 4.0.257 - Candidate G-coverage uden skjult stedmodel (2026-08-22)

- Frisk central shadow på den produktionsverificerede 4.0.256-merge fandt 243/673 scorede dele; 430 mangler komplet lokal DKSS-familie.
- Den private coveragegate måler nu kun komplette dynamiske scoreinput. Statiske lokale rev-/lavtvands-/ålegræsfelter er diagnostic-only, har nul Candidate G-scorepåvirkning og kræves ikke for aktivering.
- Parentzonens morfologi må fortsat ikke arves som lokal evidens, og automatisk aktivering forbliver deaktiveret.
- Offentlig 25/40/35, Candidate G-beregningen, UI, geometri og land-/vandpunkter er uændrede.
- Efter produktionsverificering og exact-merge-shadow samler DEC-0053 ét ejerreviewspor: `G-50-50-NO-DIRECT-WIND-WADERS-LIMIT`. `20/45/35` er fortsat analysecentrum, mens endelig vægtning afventer komplette ture; ingen ekstra rådata hentes til den aktuelle mekaniske analyse.

## 4.0.256 - Candidate G-vægt og forklaring (2026-08-22)

- Den score-neutrale waders-variant er genafspillet med `15/50/35`, `20/45/35` og `25/40/35`; `20/45/35` bevares som gennemsigtigt analysecentrum.
- Candidate G udstiller nu eksakte komponentbidrag, pil nu, historik før nu, fysisk gate og synligt waders-loft i én maskinlæsbar diagnostic-only forklaring.
- Replay og kanoniske scenarier er grønne uden offentlig score-, UI-, data-, geometri- eller punktændring. Offentlig 25/40/35 er fortsat aktiv.
- Komplet dynamisk scoreinputcoverage og ejerens samlede go/no-go er fortsat nødvendige før aktivering. DEC-0052 erstatter den ældre kombinerede retention-coverageformulering.

## 4.0.255 - national waders-kontrakt i kildegaten (2026-08-22)

- PR #66's fulde post-data-validering stoppede korrekt på den gamle interne markør `candidate-waders-product-decision`; release, Supabase og Pages blev ikke kørt.
- Kontrakttesten følger nu den aktuelle åbne gate `candidate-waders-rule-order-public-product-review` og kører også i `validate:source`, så samme forskel stoppes før merge.
- Waders-kandidat, vindkurve, replayresultater, aktiv 25/40/35-score, geometri og land-/vandpunkter er uændrede.
- PR #67 exact-head-gate `32575697204`, merge `af8f30cf` og produktion `32575740539` er grønne. Live `rr-20260822133041-210` viser 210 zoner/673 dele, komplet `controlled-live`-manifest og byte-/SHA-match for begge offentlige datafiler.


## 4.0.253 - score-neutral Candidate G-produktkontrakt (2026-08-22)

- Kandidatens eksakte komponenter, vægtede bidrag og fysiske gate rekonstruerer nu 1.460/1.460 private scorer uden at ændre nogen scoreværdi.
- Den foretrukne no-direct-wind-variant dokumenterer waders-konflikten: 219 lave jagtbarheder, heraf 7 med mindst 55 point, samt det kanoniske 0/79-forløb.
- Pilen fastholdes som aktuel lokal strøm; historik får en separat forklaringskontrakt, når den modvirker den aktuelle retning.
- Den nationale shadow klassificerer coverage samlet og afviser parentzonens morfologi som lokal kystdelsevidens.
- Aktiv RavScore 25/40/35, offentlig UI, geometri, land-/vandpunkter, DMI/fallback og central admin er uændrede. Kandidat G er fortsat ikke aktiveret.
- PR #62 leverede kode-/analysebaselinen som `b2951d90`; dokumentationscheckpointene PR #63/#64 bestod exact-head-gates. Fuld produktionsverifikation `32570223437`, support `RavRadar-support-3382`, Supabase og Pages-deployment `6036286717` er grønne; det verificerede live-snapshot `rr-20260822112859-210` havde 210 zoner og 673/673 scorede dele.

## 4.0.243 - releasekandidat: komplette ture (2026-08-21)

- Nye læringsdata er komplette søgeture med start, slut, varighed, metode, faktisk zone/kystdel, grundighed og fund/ikke-fund.
- Prognosen ved turstart fastholdes med et dataminimeret kalibreringssnapshot; individuelle fund er ikke fit-enheden.
- GPS, rute, spor og præcis position fjernes fra fjernpayloaden.
- Eksisterende observationer bevares som v1-dækningsdata; RavScore 25/40/35 er uændret.
- Kandidaten er ikke produktion før Supabase-migration, fulde gates, deploy og 210/673-browserkontrol.

## 4.0.252 - fair landsrangering (2026-08-21)

- Begge nationale top-5-lister korrigerer nu for mange forskelligt vendte kystdele med den godkendte `direction-broad-19-v1`-model.
- Bred støtte i zonen beskytter reelt stærke placeringer; ved mindst 50 procent støtte er korrektionen nul.
- Den viste RavScore, lokale resultater, pile, forklaringer, geometri og land-/vandpunkter er uændrede.

## Intern RavScore-forskning efter 4.0.252 (2026-08-21)

- En parret historisk kontrol isolerer nu retning fra styrke og tidspunkt paa 1.460 modelpar.
- Analysen viser, at den aktive score reagerer for ens paa retning ved svag og kraftig flytteevne.
- Kandidat G er registreret som privat arbejdshypotese med historisk stroem-/vindhukommelse og foreloebigt vaegtcentrum 20/45/35.
- Den offentlige RavScore, UI, DMI-first, geometri og alle land-/vandpunkter er uændrede.

## Privat RavScore-regimehukommelse (2026-08-21)

- Nyt score-neutralt analysevaerktoej tester styrke-, varigheds- og historikstyrede vendinger for stroem, boelger og vind.
- 12 historiske 96-timersforloeb peger foreloebigt paa 24 timers aktivt regimespor og 48 timers baggrundsspor som naeste foelsomhedstest.
- Ingen point, produktionsscore, UI, datafelter, geometri eller land-/vandpunkter er ændret.

## Privat RavScore 24/48-matrix og ablation (2026-08-22)

- Et nyt kausalt analysevaerktoej sammenligner 24 timer, 48 timer og tre dobbeltsportsblandinger uden fremtidslaek.
- Separate ablationer maaler stroem, boelgeenergi og alternative vindspor uden at gemme raa vejrdata eller aendre score.
- Naeste replay afgraenses til 24 alene, 50/50 og 48 alene; lineaer vind er hovedanalyse, og vindstress er foelsomhedsgrænse.
- Aktiv RavScore, offentlig runtime, DMI-first, geometri og alle land-/vandpunkter er uændrede.

## Privat RavScore kandidat G replay (2026-08-22)

- Ny diagnostic-only kandidat G bevarer kandidat E's fysiske procesvej og tilføjer kapacitetsbevarende 24/48-timers historik.
- Privat replay dækker 1.460 evalueringer; separate strøm-, bølge-, direkte vind- og totalvindablationer er dokumenteret.
- 24 timer, 50/50 og 48 timer er næsten scoreidentiske. Varianten uden direkte vind er foretrukken til næste shadow, fordi direkte vind kun flytter 0,086 point absolut i gennemsnit.
- Centralt hydreret national shadow kontrollerede 673 aktive dele/210 zoner: 243 dele blev scoret, 430 var eksplicit u-scorede, og ingen offentlig score eller runtime blev ændret.
- G 50/50 lå nationalt i gennemsnit 5,50 point under aktiv model for strand og 3,74 for waders; 24/48 og no-direct-wind var praktisk identiske.
- Waders-jagtbarhed 0 kan sameksistere med høj kandidatscore og er registreret som aktiveringsstopklods før ejer-go/no-go.

## Intern shadowgate-rettelse efter PR #59 (2026-08-22)

- Den private RavScore-shadow må fortsat læse centralt gemte ekspertregler, men må ikke skrive dem tilbage, deploye eller aktivere en score.
- Kildegaten kontrollerer nu denne kontrakt direkte og forbyder konkrete centrale skrive- og Pages-veje.
- Rettelsen ændrer ikke Candidate G, offentlig RavScore 25/40/35, data, geometri eller land-/vandpunkter.

## 4.0.254 - score-neutral waders-vind- og jagtbarhedsvariant (2026-08-22)

- Ny diagnostic-only `G-50-50-NO-DIRECT-WIND-WADERS-LIMIT` bevarer alle strandscorer og begrænser waders-scoren synligt til waders-jagtbarheden.
- Waders-vinddelen er 100 til og med 6 m/s og falder glidende gennem 7/80, 8/60, 10/35, 13/10 og 18/0; bølger indgår fortsat separat.
- 1.460 private replayevalueringer og 132 syntetiske vind-/bølgekombinationer er kontrolleret uden rå vejrdata, U/V, koordinater eller beskyttede payloads i Git.
- Ingen sikkerhedsadvarsel eller automatisk bund-/dybde-/adgangsvurdering er tilføjet. Offentlig RavScore 25/40/35, UI, DMI/fallback, geometri og land-/vandpunkter er uændrede.
## Intern RavScore-forskning efter 4.0.258 – transporttærskel og kørselskontinuitet (2026-08-23)

- Efter ejerreview anbefales `0,03→0,15 m/s` som Candidate G's private kystnormale produktprior. `0,15` matcher RavRadars eksisterende betydning af en velegnet strømstyrke; profilen er ikke fundkalibreret.
- Det opdaterede `RESEARCH-2`-replay på 1.460 evalueringer giver 31,360 i gennemsnit og 213 ændrede scorebånd mod 28,291 for 0,05→0,20. Den mere følsomme 0,02→0,12 ændrer 377 bånd.
- Neutral og missing giver intet passivt tab. 24-/48-timers neutral halvering bevares som følsomhed, ikke produktadfærd.
- Regimemodellen kan nu fortsætte en kompakt afledt tilstand over en pipelinegrænse. En opdelt syntetisk kørsel reproducerer potentiale, effektive udtransporttimer og 13-timers nul-gate eksakt.
- Offentlig RavScore `25/40/35`, UI, produktion, private payloads, artifact, protected-dirty-data, geometri og land-/vandpunkter er uændrede.
# 4.0.260 – versionsbundet RavScore-omskifter uden offentlig aktivering (2026-08-23)

- RavRadar kan nu vælge én eksakt RavScore-profil for hele den lokale 210/673-runtime og rulle deterministisk tilbage til `RRS-CURRENT-B0-4.0.247`.
- Standard, aktiv og rollback er fortsat offentlig `25/40/35`; Candidate G's `20/50/30` er ikke aktiveret.
- Candidate G kræver eksplicit aktivering, komplet global dækning, frisk grøn slutshadow og særskilt ejerbeslutning. Manglende eller ukendt konfiguration falder fail-closed tilbage for hele datasættet.
- Profilkontrakten følger startpakke, detaljepakke og manifest. Nye tests låser legacyidentitet, Candidate G-projektion, udtransportforklaring, forbud mod blandede profiler og eksakt rollback.
- Den naturlige state er dokumenteret videreført i seks timer på alle 673 dele uden nulstilling. Det er praktisk evidens efter ejerbeslutning, ikke et 48-timersbevis.
- Ingen artifact-, cache-, geometri-, punkt-, bund-, sikkerheds- eller offentlig scoreændring indgår.
- PR #92 bestod exact-head `32628441062` på `eabf7e8b` og blev merged som `c5898ce8`. Fuld produktion `32628516066` udgav `rr-20260823083627-210` efter alle gates.
- Den dataminimerede audit består 210/673/1.346 med 673 accepterede tilstande, nul nulstillinger og 9/9 timers alder; browserauditten består 420/2.100/673 uden fejl.
- Candidate G er fortsat ikke aktiv. Den friske scorefordeling er væsentligt lavere end aktiv score og afventer særskilt ejerreview før en eventuel aktiveringsversion.
- En dataminimeret bootstrapaudit af 42.551 eksisterende offentlige historikposter viste under den daværende ubundne regel, at 65–117 timers forløb ikke kunne bestemme startreserven uden passivt neutralt tab. Den historiske anbefaling om neutral startprior 50 er nu erstattet af DEC-0059; 0 og 100 bevares kun som følsomhedsspor, og ingen score aktiveres.
## 4.0.265 – fleksibel kontoindberetning og ærligt fravalg (2026-08-23)

- En indlogget bruger kan vælge **Indberet tur eller fund** fra kontoen uden først at starte en tur.
- Efterregistreringen kræver, at brugeren selv vælger dato og klokkeslæt for turens start samt turens varighed. Dato og klokkeslæt er ikke forudfyldt. Formularen genbruger samme spørgsmål og zoneafhængige kyststrækningsvalg som en almindelig tur.
- Rapporten gemmes i den eksisterende `observations`-tabel uden ny tabel, dubletrække eller databaseændring. Aktuelle vejrforhold bruges aldrig som historisk erstatning.
- Når et sikkert historisk snapshot ikke kan genskabes, gemmes efterregistreringen med tomme forecast-/snapshotfelter og `calibration_eligible=false`; den kan bruges som erfaring, men ikke direkte til scorejustering.
- Den lokale sandsynlighedsberegning filtrerer nu udtrykkeligt rækker med `calibration_eligible=false`, så en efterregistrering uden historisk vejr ikke ændrer brugerens aktuelle fundchance.
- En startet tur kan nu **Afsluttes uden at indberette** efter bekræftelse. Det rydder den lokale aktive tur uden observationspost, outboxpost eller Supabase-række; **Svar senere** bevarer turen lokalt.
- **Mine ture og fund** viser tid og mærker efterregistrering, men viser ikke længere intern tekst om databasekopier.
- Gramfeltets maksimum følger nu databasens eksisterende grænse, så en ellers gyldig rapport ikke kan ende fastlåst i offlinekøen.
- Målrettede kontrakt-, observation-, turlog- og syntakstests er grønne. De tre første PR-kørsler stoppede sikkert på henholdsvis et gammelt profilversionsmærke, to manglende webhåndbogssætninger og den manglende versionsspecifikke changelog. Alle tre afgrænsede mangler blev lukket uden scoreændring. PR #111 bestod derefter exact-head `32658661075`, blev merged som `cb7d2232`, og produktion `32658724861` bestod frisk vejr, fuld validering, releasegate, Supabase og Pages. Live `rr-20260823184330-210` er 4.0.265 på 210/673; den udgivne formular kræver selvvalgt dato og tid uden forudfyldning.
- Candidate G, `20/50/30`, scorelogik, vejrruntime, database, geometri og land-/vandpunkter er uændrede. Versionsløftet må kun ændre versionsfeltet i de to geodatafiler.
## 4.0.284 – Sikkerhedsgrænser og offentlige Edge-gateways (2026-08-26)

- Saniterer dynamisk HTML, indfører CSP og fjerner inline JavaScript fra offentlige sider.
- Begrænser ekspertadministration i RLS, RPC og UI og flytter observationsinsert til en validerende, rate-limited Edge-gateway.
- Samler fælles CORS/gatewaykode. Begge funktioner er live-verificeret uden private testdata; lokal assistent er standard, fordi fjernsecret ikke er installeret.
- Overvåger Supabases varsel om mulig begrænsning fra 9. september 2026. Se `CHANGELOG-4.0.284.md` og DEC-0080.
## 4.0.403 – fortsæt den gemte validerede vejrpakke (2026-09-17)

- 4.0.402 blev leveret gennem exact-head 35203813380, PR #346, main
  0132900c og providerfri deploy 35204369048.
- Normalrun 35205052150 gennemførte alle providere, cache, closure, historik,
  runtimeaudit og 52+3-kontroller og gemte den validerede private 09Z-runtime.
- Beskyttet adminsync bruger nu en defineret stabil JSON-digest i stedet for
  det fejlagtige stableDigest-kald.
- En eksplicit providerfri fortsættelse kan udgive præcis den nyere gemte
  runtime efter alder-, kilde-, model-, 210/673-, privacy- og Pages-kontrol.
- Standard-code-only er uændret. Ingen scoreformel, vejrdata, geometri eller
  providerprioritet ændres. Se CHANGELOG-4.0.403.md og DEC-0185.
## 4.0.450 – normal cacheforsegling får realistisk bounded tid (2026-09-21)

- Run `35546109889` gennemførte leverandørkæden og 673/673 scoredele, men
  blev afbrudt præcist ved 25 minutter i `Update central weather cache`.
- 4.0.450 hæver kun denne bounded grænse til 45 minutter og anvender samme
  grænse i den private kapacitetsfortsættelse. Score, prioritet, dataregler og
  providerbudgetter er uændrede. Se `CHANGELOG-4.0.450.md` og DEC-0228.

## 4.0.449 – append-only migrationshistorik (2026-09-20)

- Den allerede anvendte public-hour-migration bevares før sin append-only
  successor i recovery- og testlisten. Se `CHANGELOG-4.0.449.md`.
## 4.0.453 – verificeret reservebølge i normal recovery (2026-09-22)

Normalrun `35695267017` gennemførte leverandørkæden, men cachetrinnet
afviste en gyldig reservebølge som `RAVSCORE_RECOVERY_REPLAY_WAVE_UNVERIFIED`.
4.0.453 binder nu Copernicus/Open-Meteo-reserven til kystdel, præcis time,
komponent-record og godkendt provenance i normal integreret recovery. Den
historiske Candidate G-wave-bridge forbliver direkte DMI-only.

Se `CHANGELOG-4.0.453.md` og `DEC-0231`.
## 4.0.454 – højere desktopkort ved siden af ranglisten (2026-09-22)

Desktopforsiden bruger nu den ledige højde i kortkolonnen, så kortet fylder
ned langs “Bedste områder” i stedet for at efterlade et stort tomt felt.
Ændringen er begrænset til skærme på mindst 881 px; mobil- og tabletlayout,
kortdata, score og ranglisteindhold er uændret. Se `CHANGELOG-4.0.454.md`.
## 4.0.462 – stor runtime-sammenligning uden V8-strengoverløb (2026-09-22)

Code-only-run `35743282510` kom forbi den tidligere predecessor-/target-
binding, men stoppede i migratorens Candidate G-sammenligning med
`RangeError: Invalid string length`. Det er samme V8-strenggrænse som i
4.0.436, men denne gang i en kontrol og ikke i skrivningen af
`conditions.json`. 4.0.462 sammenligner den store 673-dels state direkte og
iterativt, så integritetskontrollen bevares uden at samle hele runtime i én
streng. En stor regressionstest er tilføjet. Se `CHANGELOG-4.0.462.md`.
## 4.0.465 – offentlige timefiler får én gennemgående modelbinding (2026-09-22)

Det vellykkede providerfri deploy `35771214115` publicerede en nyere gemt
generation, men indre scorefelter i dens 118 timefiler bar stadig den gamle
modelhash. Browseren afviste derfor prognose og rangliste. Post-cutover-
migrering genbinder nu også disse indre metadata, og Pages-audit afviser
uforenelige filer før deploy. Score, vejrdata og modelbundle er uændrede.
Den annullerede normale kørsel `35773937409` hentede eller gemte intet; en
frisk almindelig kørsel efter merge skal bevise opbygning og offentlig visning.
## 4.0.465 – offentlig timebinding og Pages-udbredelse (2026-09-22)

Den nyere vejrpakke mistede prognose/rangliste, fordi indre modelmærker i
timefilerne stadig var gamle. Migreringen genbinder nu også dem, og Pages-
auditen afviser en blandet pakke. Normalrun `35778530384` byggede og
deployede et nyt datasæt; begge visninger er igen synlige. Kørslen blev
alligevel rød, fordi Pages brugte mere end det gamle minut på at servere
det nye manifest. Den samme eksakte slutkontrol bestod bagefter; dens
begrænsede ventetid er derfor øget til cirka tre minutter uden lempede krav.
## 4.0.466 – kanonisk kildehash i eksakt Pages-genopretning (2026-09-23)

Efter den vellykkede vejrdeploy `35778530384` nåede Pages-slutkontrollen
ikke at se den nye offentlige pakke. Providerfri genopretning
`35791637412` nåede artifact og beskyttet runtime, men blev afvist før
Pages, fordi den sendte et hash af manifestfilens rå bytes til en kontrol,
som kræver kanonisk JSON-hash. Begge Pages-kontroller får nu det korrekte
kanoniske hash; den rå bytekontrol bevares. Regression dækker samme indhold
med forskellig formattering. Vejr og score ændres ikke.
## 4.0.471 – checkpointets sidste time og sikker kodelevering (2026-09-23)

En providerfri 4.0.470-levering stoppede på checkpoint-RPC, selv efter
de manglende migrationer var installeret. Lokal 4.0.471 samordner SQL
med scorekodens klassifikation af en tilstedeværende, men tom sidste
time. Den nye migration er append-only. Normal kode-only-levering
anvender og læser nu nye præcise migrationer tilbage, og en eventuel
RPC-afvisning får en ufølsom fejlklasse i loggen. Ingen vejrdata,
scoreformel, kystgeometri eller kildeprioritet ændres. Livebevis,
Copernicus-fremgang og fuld datadækning afventer.
## 4.0.472 – ærlig manglende scorehistorik kan gemmes (2026-09-23)

Main `9927d09c`/4.0.471 installerede seneste migration i providerfri
`35855497915`, men den beskyttede database afviste stadig et lokalt
valideret 673-dels checkpoint med `INPUT_INVALID`; intet nyt Pages-
artifact blev udgivet. 4.0.472 retter to yderligere JS/SQL-afvigelser:
integreret ikke-READY må have tom/ældre evidens ved faktisk manglende
måling, og privat Candidate G-ikke-READY må markere fravær af sidste
række. Append-only `20260923120000` bevarer alle tidligere migrationer;
READY, 48 timer, proveniens, privatliv og fail-closed består. Ved ny
afvisning logges kun summerede antal og statusser. Ingen vejrdata,
scoreformel, kildeprioritet eller geometri ændres. 5.201 havstrømspar,
vindhalen og skæv DMI/CP/OM-fordeling er fortsat åbne, indtil en
normal produktionskørsel måler dem. Se DEC-0243.
## 4.0.473 – mål præcis databaseafvisning uden ny vejrhentning (2026-09-23)

Providerfri 4.0.472-kørsel `35858910881` genbrugte den aktuelle private
vejrpakke, men stoppede før Pages ved checkpoint `INPUT_INVALID`.
Alle 673 integrerede dele havde seneste evidens, så sidste hypotese var
ikke den udløsende fejl. En ny append-only, skrivefri og kun
service-role-tilgængelig diagnose viser faste SQL-regelkoder og antal
ved afvisning uden private data. CAS, score, leverandørvalg og data
er uændrede. Efter præcis diagnose følger bevis for deploy og én normal
kørsel med komponent- og leverandøropdelt før/efter. Se DEC-0244.
## 4.0.474 – checkpointdiagnose i små portioner (2026-09-23)

4.0.473's providerfri run anvendte den nye skrivefri SQL-funktion,
men diagnosen gav kun `UNAVAILABLE`, mens den oprindelige
checkpointafvisning bestod. Diagnosen kontrollerer nu højst 32
kystdele pr. kald og summerer faste regelkoder på tværs af alle 673.
En fejl i selve diagnosekaldet får en sikker HTTP-/netværks-/svar-
klasse. CAS, score, vejrdata, kildeprioritet og geometri er uændrede.
Samme cache genbruges ved næste korte forsøg. Se DEC-0245.
## 4.0.483 – forklar områdescore og bedste sted (2026-09-24)

Begge nationale top-5-lister beholder den store områdescore og den
hidtidige sortering, men viser også den bedste kyststræknings uændrede
RavScore mindre under området. Dagens forklaring er omskrevet med
ejerens godkendte enkle ord; femdøgnslisten forklarer sin valgte dag.
Ingen ændring af scoreberegning, vejrdata eller kildeprioritet. Se
`CHANGELOG-4.0.483.md` og DEC-0069's tillæg.
## 4.0.484 – vis hvorfor reserveleverandører ikke fylder hullerne (2026-09-24)

Normalrun `35954069186` gemte cache og deployede, men Copernicus'
særskilte bølge-/temperaturled tilføjede nul offentlige værdier, mens
feltvise huller består. Den sikre log viser nu kun samlede forsøg,
gyldige kandidater, rester, tids-/transportstatus og Open-Meteos
samlede forsøg; ingen steder, rå værdier eller private fejlposter.
Vejrhentning, score, kildeprioritet og cacheformat er uændrede.
Næste almindelige kørsel skal vise den konkrete årsag og om den gemte
Copernicus-kvalitetstur forbedrer havstrømmen. Se `CHANGELOG-4.0.484.md`.

## 4.0.483 – forståelig områdescore og bedste sted (2026-09-24)

Ranglisten bevarer områdescore og sortering og viser den bedste lokale
RavScore mindre under områdenavnet. Score og vejrdata er uændrede.
Kode-only-run `35967586655` deployede versionen med samme vejrpakke;
offentlig desktopvisning er kontrolleret. Se `CHANGELOG-4.0.483.md`.

## 4.0.485 – separate DMI-vejrtyper og korrekt Limfjord-kontrol (2026-09-24)

To seneste offentlige prognoser blev sammenlignet på præcis de samme
77.395 sted/time-par. 274 gyldige temperaturværdier forsvandt, mens
ingen gyldige vind-, bølge-, strøm- eller vandstandsværdier forsvandt.
En måltest genskabte en fejl, hvor en ny DMI-værdi for en anden
vejrtype skjulte en gyldig temperatur mellem egne målinger. Hver marin
vejrtype bruger nu kun sine egne tidspunkter i vejrproducenten,
også for kystdelens staging; den låste scoremodel, tids- og kildekrav
er uændrede. En direkte modelændring blev forkastet efter kildegaten.
Den eksakte sidste private cache er tilladt som forgænger i
begge restore-trin. Desuden læser strømauditten otte godkendte
Limfjord-fastholdelser fra den faktiske produktionsform. Livebevis
afventer. Se `CHANGELOG-4.0.485.md`.
## 4.0.487 – sikker bølgeprioritet i historik (2026-09-24)

Normalrun `36009816840` gemte vejrfremskridt fra alle tre leverandører,
men scorehistorikken stoppede på en bølgekonflikt før artifact/Pages.
Den lokale rettelse anvender den eksisterende DMI-first-regel ved
samling af to verificerede bølgekomponenter, bevarer gyldig gammel
reserve uden revisionsbevis og holder ukendte konflikter som fejl.
Den forståelige DA/DE/EN-tekst fra 4.0.486 følger med. Kun lokal
måltest er endnu bevist; se `CHANGELOG-4.0.487.md` og DEC-0253.
## Historisk første 4.0.488-afgrænsning – stop tab af vejrdata ved afvist privat cache (2026-09-24)

Normalrun `36022310055` deployede grønt, men mistede mange tidligere
gyldige vejrpar, fordi den fulde private cache blev afvist og
normaldrift fortsatte uden den. 4.0.488 stopper normal drift uden
fuld cache og tillader kun den eksakt verificerede 4.0.485-
generation som midlertidig forgænger. Begge restore-trin bindes til
den faktisk valgte pakke, også når to generationer deler tid og
datasæt-id. Ingen vejr-, score- eller geometriændring. Livebevis,
resterende datamangler og generel tabsbeskyttelse var da stadig åbne;
den samlede lokale rettelse står øverst.
## 4.0.490 – bevar verificerede vejrkomponenter ved fortsættelse (2026-09-26)

Den korte kørsel `36183093672` gendannede gemt fremdrift, hentede hos
leverandørerne og byggede prognosen, men stoppede før privat gemning og
Pages: 34 tidligere gyldige vandtemperaturfelter ville blive tomme på
samme kystdel og time. Fire andre vejrtyper havde nul sådanne tab.
Denne rettelse lader verificerede Open-Meteo- og Copernicus-komponenter
fra den beskyttede produktionspakke følge med, når nyere krypteret
fremdrift installeres. DMI-producenten kan særskilt udfylde manglende
gyldige komponenter fra den beskyttede DMI-pakke uden at overtage dens
gamle fremdriftsmarkører. Ukendt eller ugyldig beskyttet pakke stopper
sikkert. Målrettede tests består lokalt, men den præcise årsag til de
34 er ikke bevist; en kort virkelig vejrkørsel skal afgøre det.
## 4.0.499 – gem den færdige private bygning før sene fejl (2026-09-26)

- 4.0.498/PR #461 er merged som `67379880`; den vejrfri backendkørsel
  `36259580555` er grøn. Skrivefri livekontrol bekræftede, at den
  eksisterende checkpoint-række nu kan være forgænger. En ny vejrkørsel
  har endnu ikke bevist central skrivning, R2 eller Pages.
- Når en normal vejrkørsel har bestået de fulde data- og releasekontroller,
  bygger den nu den private slutpakke og gemmer den som et krypteret,
  autentificeret GitHub Actions-artifact *før* central checkpointskrivning.
  Kun `sealed.bin` forlader runneren; ingen privat råpakke uploades.
  Pakken bindes til repository, eksakt run/attempt og source-head,
  gemmes i ét døgn og kan kun åbnes med den beskyttede nøgle og den
  samme model-/kontraktbinding. Gemningen er obligatorisk.
- Dette er et sikret genoprettelsespunkt, ikke automatisk deploy eller
  tilladelse til at springe friskhed, validering, centrale CAS-værn eller
  privat R2/Pages-kontrol over. En fuld, sikker genoptagelsesvej for
  sen fejl er fortsat åben; ingen ny tung vejrkørsel før den er afklaret.


## 7. november 2026 — intern vedligeholdelse på 4.0.598

Den eksisterende vejrdiagnose får en lukket læsevej til vandstandsmetadata fra én tidligere, autentificeret pakke. Den hjælper med at skelne manglende gemte endepunkter fra tab senere i behandlingen. Den ændrer ingen vejrdata, scorer, brugerfunktioner eller modelbindinger. Årsag og faktisk driftseffekt afventer den normale kvalifikation og den afgrænsede læsning. Se RDKS' afsnit om gemt vandstandsgrundlag.

## 4.0.603 — assistentkontrollen i admin

Sitetesten bruger assistentens eksisterende genvejsspørgsmål, forventer den gældende afgrænsning og kræver en konkret lokal rangliste med tidspunkter.

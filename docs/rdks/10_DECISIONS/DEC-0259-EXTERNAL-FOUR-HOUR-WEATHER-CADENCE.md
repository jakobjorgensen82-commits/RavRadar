# DEC-0259 – ekstern firetimersplan for normal vejrhentning

**Dato:** 2026-09-28
**Status:** Udgivet i 4.0.506; ekstern aktivering afventer 4.0.507's præcise legacy-køundtagelse og livebevis

## 30. december — sidste afgrænsede reserve ved udebleven ordinær vejrstart

Efter gennemgangen bad ejeren om at rette de resterende driftsrisici. Cron-job.org beholder hovedstart og reserve på den eksisterende firetimersplan. Som en uafhængig sidste reserve får den eksisterende GitHub-vagt én native plan ved UTC-minut 57 hver fjerde time, efter begge de normale cron-kald. Kun en verificeret planlagt main-hændelse på første forsøg må bruge den særlige 40–60-minuttersfrist fra aktuelt slot. Begge normale produktionsindgange undersøges med samme eksisterende vagtkode og concurrency; enhver aktiv eller allerede startet kørsel i slottet giver no-op, også en afsluttet fejl. Før/efter kontrol af samme native slot, eksakt genbrugelig main-kildekvalifikation og eksplicit frist før højst ét POST er påkrævet. En sen native plan, ændret slot, ukendt historik, manglende kildebevis eller ukendt dispatch giver afslag uden genkørsel. Den nye reserve kører kun vejret, hvis den almindelige start reelt er udeblevet. GitHub kan forsinke eller deaktivere native tidsplaner, hvorfor den normale cron-plan bevares. Der er ingen ekstra cron-job.org-job, providerhentning eller produktionsvej i normal drift. En konkret native reservefejl før dispatch kan rapporteres af den eksisterende ejeralarm. Forbrugs-, konto-, backup- og månedsstudiejob beholder deres normale workflow_dispatch-krav. Det private månedsstudie placerer uvirksomme native wrapper-runs i sin idle-gruppe. Kontoforløbets eksisterende bogstavelige produktionslås bevares, fordi RAW-læseren verificerer den før cacheoprydning; konto-jobbet accepterer fortsat alene workflow_dispatch fra hovedvagten eller den eksterne reserve. Administrationens backupopslag tager højde for de 18 normale wrappers pr. døgn og fire ekstra (22 i alt) og udelader hele oversprungne workflow-runs fra jobopslag. Den senest faktisk udførte kontrol og den eventuelle nyere faktiske fejl vises stadig særskilt. De lokale målprøver dækker vindue, overlap, tidligere fejlforsøg, ændret slot, præcis event/CLI, afgrænset source proof og deadline. Hosted eksakt kontrol og en naturlig native reserve afventer. Den 30. december er main-branchesikkerheden derudover aktiveret med krav om pull request og den eksisterende grønne GitHub Actions-kontrol Source validation and release gate fra GitHub Actions, samt up-to-date branch. Der er ingen ekstra reviewkrav eller bypass. Gennemgået aktuelle producentworkflows anvender ikke direkte contents-write til main. Denne repositoryindstilling er faktisk efterlæst fra GitHub; normal produktion var aktiv og fortsatte.

Efter at den første 4.0.505-GitHub-`schedule` ved 00:17 UTC ikke havde
oprettet et run kl. 00:29 UTC, påpegede ejeren, at den uafhængige
cron-job.org-plan slet ikke var konfigureret. Direkte aflæsning viste
0 aktive og 1 deaktiveret RavRadar-job: id `8348098` pegede stadig på
den pensionerede Copernicus-watchdog og havde den gamle kvartersplan.
Dette er en konkret konfigurationsfejl i overdragelsen. Én manglende
GitHub-start beviser ikke alene, om GitHubs event var droppet eller
forsinket. Ejeren besluttede herefter at fjerne GitHubs native
vejrcron og lade cron-job.org eje firetimerskadencen.

Den eksisterende eksterne post genbruges; der oprettes ikke en
dublet. Den er gemt **deaktiveret** med UTC `19 */4 * * *`, POST til
`watch-missed-weather-schedule.yml/dispatches` på `main` og kun
`external_watchdog=true`. De øvrige eksisterende HTTP-indstillinger
bevares; svarkrop gemmes ikke. Jobbet må først aktiveres efter sikker
exact-head-kontrol, merge og én kontrolleret no-overlap-test.
Den gamle 15-/45-minutters-Copernicus-watchdog forbliver deaktiveret.

Det nye GitHub-workflow har **ingen** `schedule`; et almindeligt
`workflow_dispatch` uden eksplicit eksternt intent er kun tør
inspektion. Ved eksplicit intent må det i de første 1–90 minutter
efter UTC-slot 00:17, 04:17 osv. bestille højst én normal
`run-current-weather-once.yml`-kørsel med fulde leverandørbudgetter,
først efter to friske GitHub-API-kontroller
af begge produktionsindgange. En aktiv/ventende kørsel, en kørsel
startet i samme slot giver no-op. En afsluttet kørsel fra forrige slot
spærrer ikke, heller ikke hvis den sluttede efter slotgrænsen.
Ugyldig/manglende historik eller API-fejl giver rødt
vagtrun uden produktionsdispatch. Produktionsworkflowets fælles
concurrency og alle cache-, datatabs-, artifact- og releasegates består.

En fejl i **forrige** firetimersslot spærrer ikke automatisk næste
ordinære slot efter ejerens udtrykkelige præcisering. En kørsel, der
allerede startede og fejlede **i samme** slot, må derimod ikke
genstartes af vagten. Reelle fejl skal stadig rapporteres og
undersøges; en datatabs-/sikkerhedsgate må aldrig omgås.

Ekstern timing fjerner afhængigheden af GitHubs `schedule`-events,
men ikke af GitHubs API/Actions, cron-job.org eller leverandørerne.
Aktivering er ikke bevis for faktisk levering. Kræv HTTP 204 for
eksternt kald, synligt GitHub-vagtrun, korrekt dispatch/no-op,
efterfølgende normalrun og mindst flere ordinære slot uden overlap.
Budgetter og R2-/Supabase-Free-forbrug måles fortsat. Dette erstatter
DEC-0258's GitHub-planlagte 90-minuttersvagt og DEC-0257's
GitHub-ejede udløser, men ikke deres firetimersrotation og datakrav.

Efter merge af PR #469 som `1e2cc005` afslørede første levende
tørkørsel `36365055249` tre gamle fastlåste `queued`-poster, der
fejlagtigt blokerede dispatch. Den snævre fortsættelse står i
DEC-0260; cron-job.org er ikke aktiveret på dette grundlag alene.

## Afgrænset ejerbestilling efter en fejl i det aktuelle slot

Den almindelige cron-bestilling optager stadig slottet på første forsøg.
Ejeren kan særskilt bestille én almindelig vejrhentning fra den eksisterende
vejrvagt med det præcise GitHub-run-ID for sidste mislykkede ordinære
bot-start, mens samme vagtvindue er åbent. Vagtens normale og tidligere
recovery-bestillinger bruges hver for sig. Denne bestilling kræver ejerens
egen første workflow-attempt på main. Det faste navn på bestillingen og
komplet GitHub-historik for slottet binder autoriteten til første
ejerbestilling. En senere bestilling eller et GitHub-genforsøg kan derfor
ikke erstatte et afsendelsesudfald, som stadig er ukendt.

Ved begge observationer kræves et afsluttet, mislykket, autentisk første
botforsøg. Begge vejrun-indgange skal være fri for aktive og nyere
forsøg. Det komplette Actions-inventar skal ligeledes være frit, når den
aktuelle vejrvagt og de præcist kendte inerte legacy-poster er regnet ud.
Ufuldstændig eller tvetydig GitHub-metadata lukker vejen. Efter den normale
exact-main kildekvalifikation genlæses oplysningerne umiddelbart før højst
én eksisterende botbestilling. Den bestilte vejrkørsel anvender alle
normale skrive-, RAW-, B/S-, artifact- og deploykontroller. Cron-posten og
tidsplanen ændres ikke.

De skrivefri GitHub-læsninger af ejerbestillinger og aktive kørsler kan
læses op til tre gange med de eksisterende korte pauser, hvis svarets
gyldige optælling og antal rækker er forskellige. Et nyt svar skal være
fuldstændigt i sig selv. Fejl angiver læsningens navn og eventuelt
statusfilter. Vagtens adgangsregler og antal tilladte bestillinger gælder
fortsat.

Dette er en eksplicit ejerbeslutning om en ny ordinær kørsel. Bestillingen
gør ingen antagelse om, at den foregående kørsel var uden HTTP-kald, og
leverer ingen genoptagelses- eller udsagnsret om tidligere writes.

## Beskyttet start af frisk vejr

Når den normale RAW-beskyttelse er håndhævet, går ny almindelig
vejrhentning gennem den eksisterende vejrvagt. Ved en afsluttet fejl
kan ejeren bruge den afgrænsede bestilling i samme vagtvindue.
En direkte standard- eller force-start i de to vejrarbejdsgange
stoppes før leverandørhentning. De godkendte særkørsler og eksplicit
genoptagelse af gemt vejr har fortsat deres egne input- og
skrivekontroller.

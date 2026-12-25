import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const read = file => fs.readFileSync(file, 'utf8');
const index = read('index.html');
const guide = read('learn.html');
const learning = read('learn-international.html');
const learningCss = read('learn.css');
const learningDe = read('js/ui/learn-i18n-de.js');
const learningEn = read('js/ui/learn-i18n-en.js');
const learningJourneyI18n = read('js/ui/learn-i18n.js');
const serviceWorker = read('service-worker.js');
const infoPanel = read('js/ui/info-panel.js');
const assistant = read('js/services/rav-assistant.js');
const i18n = read('js/i18n.js');
const auth = read('js/services/auth-service.js');
const account = read('js/ui/account-panel.js');
const app = read('app.js');

assert.match(index, /href="\.\/learn\.html"/, 'Forsiden skal linke tydeligt til læringsmodulet');
const teaser = index.match(/<a class="learn-link" href="\.\/learn\.html">([\s\S]*?)<\/a>/)?.[1];
assert.ok(teaser, 'Hele grundbogskortet skal linke til den eksisterende grundbog');
assert.match(teaser, /<div class="learn-link-copy" lang="da">\s*<h2>Grundbog i ravjagt<\/h2>\s*<p>Lær at læse kysten, vinden, vandet og opskyllet\.<\/p>\s*<span class="learn-link-action">Lær ravjagt /);
assert.match(teaser, /<img src="assets\/grundbog\/grundbog-987d66be6b7e16dd\.jpg" alt="" width="640" height="427" loading="lazy" decoding="async">/);
const homeCss = read('style.css');
for (const language of ['da', 'de', 'en']) {
  assert.ok(teaser.includes(`class="learn-link-copy" lang="${language}"`));
  assert.ok(homeCss.includes(`html[lang="${language}"] .learn-link-copy[lang="${language}"]`));
}
assert.ok(fs.statSync('assets/grundbog/grundbog-987d66be6b7e16dd.jpg').size < 80_000, 'Forsidens dovent indlæste grundbogsbillede skal være under 80 kB');
assert.match(serviceWorker, /"\.\/learn-international\.html"/, 'En kort udgave skal være tilgængelig før første opslag i grundbogen');
assert.doesNotMatch(serviceWorker, /"\.\/learn\.html"/, 'Den udvidede grundbog skal hentes ved besøg');
assert.match(serviceWorker, /learn\.css/, 'Læringsmodulets typografi skal være en del af offlinepakken');

assert.match(guide, /<link rel="canonical" href="https:\/\/ravradar\.dk\/learn\.html">/);
assert.match(guide, /<script type="module" src="js\/ui\/learn-guide\.js\?/);
assert.doesNotMatch(guide, /Privat forhåndsvisning|name="robots"[^>]+noindex|data:image\//);
for (const language of ['de', 'en']) {
  assert.ok(guide.includes('href="./learn-international.html?lang=' + language + '"'));
}
const guideIds = [...guide.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
const guideTargets = new Set(guideIds);
assert.equal(guideIds.length, guideTargets.size, 'Opslag i grundbogen skal have entydige mål');
for (const [, target] of guide.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(guideTargets.has(target), 'Manglende opslagsmål: ' + target);
}
for (const [, target] of learning.matchAll(/<section\b[^>]*\sid="([^"]+)"/g)) {
  assert.ok(guideTargets.has(target), 'Eksisterende grundbogslink er gået tabt: ' + target);
}
for (const fragment of ['waders-titel', 'danske-ravkyster', 'emneoversigt', 'fund-i-felthaandbogen']) {
  assert.ok(guideTargets.has(fragment), 'Mangler opslag: ' + fragment);
}
const guidePhotos = new Set([...guide.matchAll(/assets\/grundbog\/grundbog-[a-f0-9]{16}\.jpg/g)].map(([file]) => file));
assert.ok(guidePhotos.size > 10, 'Grundbogen skal have de forklarende billeder med i udgivelsen');
for (const file of guidePhotos) {
  const sha = createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
  assert.equal(file, 'assets/grundbog/grundbog-' + sha + '.jpg');
}
assert.doesNotMatch(index.replace(teaser, '') + serviceWorker, /assets\/grundbog\/|learn-guide\.css|learn-guide\.js/, 'Kun det ene dovent indlæste grundbogsbillede må bruges på forsiden');

for (const marker of [
  'Grundbog i ravjagt',
  'Et fund kræver en hel kæde',
  'Det meste rav synker',
  'Bølgehøjde er ikke nok',
  'Vandlag kan gå hver sin vej',
  'Kysten er en sorteringsmaskine',
  'Læs det, stranden viser dig',
  'Selve jagten: søg systematisk',
  'Stranden',
  'Vandkanten',
  'Waders',
  'UV-lys',
  'Hvordan undersøger jeg, om et fund kan være rav?',
  'Det gode tidspunkt er ofte en fase',
  'Sådan omsætter RavRadar forløbet til en vurdering',
  'Viden, stærke analogier og åbne spørgsmål',
  'Miniordbog'
]) assert.ok(learning.includes(marker), `Læringsmodulet mangler: ${marker}`);

for (const marker of [
  '20 %',
  '50 %',
  '30 %',
  'Vind under 6 m/s',
  'ved 15 m/s',
  'seneste 48 timer',
  'kausalt, energivægtet gennemsnit af bølgernes retning',
  'fire timers halveringstid',
  'kun den aktuelle og de tidligere timer tæller, aldrig fremtidige timer',
  'ældre timer tæller gradvist mindre',
  'kun dæmpe det eksisterende supply med højst 15 %',
  'aldrig skabe eller øge det',
  'fysiske vej gennem revler og surfzone er fortsat uopløst',
  'De andre komponenter nulstilles ikke',
]) {
  assert.ok(learning.includes(marker), `Den aktive model forklares ikke korrekt: ${marker}`);
}
assert.doesNotMatch(learning, /uopløst og score-neutral/i, 'Den pensionerede score-neutrale last-mile-kontrakt må ikke stå aktivt i læringsmodulet');
assert.doesNotMatch(learning, /W\/N\/T|EWMA/i, 'Det offentlige læringsmodul må ikke vise intern bølgestate-jargon');
assert.doesNotMatch(learning, /seneste fire timers energivægtede bølgeapproach/i,
  'Fire timer må ikke fremstilles som et fast bølgeapproach-vindue i læringsmodulet');
assert.doesNotMatch(learning, /25\s*\/\s*40\s*\/\s*35/, 'Den gamle vægtning må ikke stå i det offentlige læringsmodul');
assert.match(learning, /Strømmen transporterer/, 'Strøm og bølger skal have forskellige roller');
assert.match(learning, /Bølgerne mobiliserer/, 'Mobilisering skal forklares i almindeligt dansk');
assert.match(learning, /Der findes ikke én dansk vind- eller strømretning, som altid er bedst/, 'Modulet må ikke lære en falsk universel retning');
assert.match(learning, /UV-lys omkring 395 nm/, 'UV-afsnittet skal angive ekspertens praktiske bølgelængde');
assert.match(learning, /ikke offentligt oplyste bølgelængder/, 'Praktisk erfaring med andre speciallygter skal forklares uden at opfinde et tal');
assert.match(learning, /se rav gennem alger/, 'Erfaringen med speciallygter i vand skal være med');
assert.match(learning, /flow-arrow">←<\/span><small>Strøm mod kysten/, 'Pilen skal pege ind mod Kyst A');
assert.match(learning, /Kyst B[\s\S]*flow-arrow">↑<\/span><small>Strøm langs kysten/, 'Kyst B skal have lodret kyst og opadgående pil');
assert.match(learningDe, /Küste B[\s\S]*flow-arrow">↑<\/span><small>Strömung entlang der Küste/, 'Tysk Kyst B skal have opadgående pil');
assert.match(learningEn, /Coast B[\s\S]*flow-arrow">↑<\/span><small>Current along the coast/, 'Engelsk Kyst B skal have opadgående pil');
assert.match(learningCss, /\.coast-b\{transform:rotate\(0\)/, 'Kyst B-stregen skal effektivt være lodret');
assert.match(learning, /Koldere saltvand er normalt lidt tættere end varmere saltvand med samme saltindhold/, 'Temperaturens lille og salinitetsafhængige tæthedseffekt skal forklares nøgternt');
assert.match(learning, /TiR96bdTRr0[\s\S]*Rav Jagt/, 'Temperaturforklaringen skal kreditere og linke til Rav Jagts video');
assert.match(learning, /rav-jagt-where-is-amber\.svg/, 'Rav Jagts kysttværsnit skal indgå i læringskæden');
assert.match(learning, /data-i18n="learn\.journey\.note"[\s\S]*class="journey-thanks"[\s\S]*data-i18n="learn\.journey\.thanks"[\s\S]*<section id="ravet"/, 'Takken skal stå under illustrationsbemærkningen og før Del 1');
for (const [href, label] of [
  ['https://www.facebook.com/profile.php?id=61550028713868&amp;locale=da_DK', 'Facebook'],
  ['https://www.youtube.com/@ravjagt887', 'YouTube'],
]) {
  assert.ok(learning.includes(`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`), `Rav Jagts ${label} skal have ejerens præcise HTTPS-link og sikker ny fane`);
}
for (const text of [
  'Tak til Rav Jagt for hans illustrationer og hjælpen undervejs med RavRadar.',
  'Vielen Dank an Rav Jagt für seine Illustrationen und seine Unterstützung bei der Entwicklung von RavRadar.',
  'Thank you to Rav Jagt for his illustrations and his help along the way with RavRadar.',
]) assert.ok(learningJourneyI18n.includes(text), `Rav Jagt-takken mangler i sprogkataloget: ${text}`);
assert.equal([...learningJourneyI18n.matchAll(/'learn\.journey\.thanks':/g)].length, 3, 'Takken skal følge alle tre eksisterende sprog');
assert.match(learning, /data-i18n="learn\.journey\.thanks"[^>]*>[^<]*<\/p>\s*<p data-i18n="learn\.journey\.follow">Følg ham på Facebook og YouTube, og lær en masse spændende om rav\.<\/p>\s*<p class="journey-thanks-links">/, 'Opfordringen skal stå direkte under takken og over de eksisterende klikbare links');
for (const text of [
  'Følg ham på Facebook og YouTube, og lær en masse spændende om rav.',
  'Folgt ihm auf Facebook und YouTube und erfahrt viel Spannendes über Bernstein.',
  'Follow him on Facebook and YouTube and learn lots of fascinating things about amber.',
]) assert.ok(learningJourneyI18n.includes(text), `Rav Jagt-opfordringen mangler i sprogkataloget: ${text}`);
assert.equal([...learningJourneyI18n.matchAll(/'learn\.journey\.follow':/g)].length, 3, 'Opfordringen skal følge alle tre eksisterende sprog');
assert.match(learningCss, /\.journey-thanks a\{[^}]*min-height:44px/, 'De synlige links skal have god klikflade på mobil');
assert.match(learning, /På havbunden[\s\S]*I vandsøjlen uden for revlerne[\s\S]*På ydersiden af revlerne[\s\S]*Mellem revler og strand[\s\S]*I vandkanten[\s\S]*På stranden/, 'Rav Jagts seks positioner skal stå i faglig rækkefølge');
assert.match(
  learning,
  /verificerede modelgridstrøm[\s\S]*DMI-værdien er et lagmiddel, ikke en lokal bundmåling/,
  'Den danske læringsside skal kalde strømmen verificeret grid-/lagmiddel og ikke bundmåling',
);
assert.match(
  learningDe,
  /verifizierte Modellgitterströmung[\s\S]*Schichtmittel, keine lokale Bodenmessung/,
  'Den tyske læringsside skal kalde strømmen verificeret grid-/lagmiddel og ikke bundmåling',
);
assert.match(
  learningEn,
  /verified model-grid current[\s\S]*layer mean, not a local bottom measurement/,
  'Den engelske læringsside skal kalde strømmen verificeret grid-/lagmiddel og ikke bundmåling',
);
assert.doesNotMatch(
  [learning, learningDe, learningEn].join('\n'),
  /bundnær repræsentation af strømmen|bodennahen Strömungsdarstellung|bottom-near representation of the current/iu,
  'Ingen læringsside må genindføre gridstrømmen som bundnær måling',
);
assert.match(
  learning,
  /faldende vand blotlægge materiale, som allerede er afleveret eller fastholdt[\s\S]*beviser ikke, at vandstandsfaldet har samlet materialet/,
  'Den danske læringsside skal skelne blotlægning og retention fra uprøvet koncentration ved faldende vand',
);
assert.match(
  learningDe,
  /fallendes Wasser Material freilegen, das bereits[\s\S]*beweist nicht, dass der fallende Wasserstand das Material konzentriert hat/,
  'Den tyske læringsside skal skelne blotlægning og retention fra uprøvet koncentration ved faldende vand',
);
assert.match(
  learningEn,
  /falling water may expose material already delivered or retained[\s\S]*does not prove the falling water level concentrated the material/,
  'Den engelske læringsside skal skelne blotlægning og retention fra uprøvet koncentration ved faldende vand',
);
assert.doesNotMatch(
  [learning, learningDe, learningEn].join('\n'),
  /blotlægge eller samle|freilegen oder konzentrieren|expose or concentrate/iu,
  'Læringsmodulet må ikke påstå, at faldende vand i sig selv samler materialet',
);
assert.match(
  learning,
  /ændret gridstrøm kan give nyt transportbevis[\s\S]*faldende vand kan blotlægge materiale, som allerede er afleveret eller fastholdt[\s\S]*beviser ikke lokal aflejring/,
  'Den danske hændelseskæde skal skelne transportbevis, blotlægning og uopløst lokal aflejring',
);
assert.match(
  learning,
  /gridstrømmens lagmiddel[\s\S]*negativt transportbevis[\s\S]*måler ikke den lokale bund- eller surfzonestrøm/,
  'Det danske fralandsvindseksempel må ikke ommærke modelgridstrøm som lokal bundstrøm',
);
assert.match(
  learningDe,
  /geänderte Gitterströmung kann neuen relativen Transportbeweis liefern[\s\S]*beweist keine lokale Ablagerung[\s\S]*Schichtmittel[\s\S]*misst weder die lokale Boden- noch Brandungszonenströmung/,
  'Den tyske hændelseskæde skal bevare grid-/lagmiddel- og last-mile-grænsen',
);
assert.match(
  learningEn,
  /changed grid current can provide new relative transport evidence[\s\S]*does not prove local deposition[\s\S]*current layer mean[\s\S]*measures neither the local bottom nor surf-zone current/,
  'Den engelske hændelseskæde skal bevare grid-/lagmiddel- og last-mile-grænsen',
);
assert.doesNotMatch(
  [learning, learningDe, learningEn].join('\n'),
  /faldende vand hjælper aflevering|fallendes Wasser Ablagerung und Suche erleichtern|falling water assists deposition and searching|bundnære strøm går|Richtung der bodennahen Strömung|direction of the bottom current/iu,
  'De pensionerede deposition- og lokale bundstrømspåstande må ikke komme tilbage',
);
assert.match(learning, /vestvendt kyst[\s\S]*østvendt kyst/, 'Retning skal forklares med konkrete kysteksempler');
assert.match(learning, /selve revlehullet[\s\S]*bagsiden af revlen/, 'De praktiske samlesteder ved revlehuller skal forklares');
assert.match(learning, /lige foran og bag linjen/, 'Der skal også søges bag en frisk tanglinje');
assert.match(learning, /Vinden fortæller ikke i sig selv, hvilken vej den verificerede modelgridstrøm går/, 'Vind og verificeret modelgridstrøm må ikke blandes sammen');
assert.doesNotMatch(learning, /\bgrus\b/i, 'Grus må ikke stå som et almindeligt ravtegn');
assert.doesNotMatch(learning, /Fem enkle påstande/, 'Den overflødige myteboks skal være fjernet');
assert.match(learning, /Undgå varme nåle, ild og andre ødelæggende hjemmetests/, 'Modulet skal fraråde ødelæggende ægthedstests');
assert.match(learning, /<svg[\s\S]*Strømmen transporterer/, 'Modulet skal have en tilgængelig illustration af processen');
assert.match(learningCss, /@media\(max-width:640px\)/, 'Modulet skal have en målrettet mobilopsætning');
for (const cssClass of ['process-chain', 'role-grid', 'sign-grid', 'method-grid', 'case-grid', 'glossary']) {
  assert.match(learningCss, new RegExp(`\\.${cssClass}\\b`), `Grundbogens layout mangler: ${cssClass}`);
}
const sectionIds = new Set([...learning.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
for (const target of [...learning.matchAll(/href="#([^"]+)"/g)].map(match => match[1])) {
  assert.ok(sectionIds.has(target), `Grundbogens link peger på et manglende afsnit: ${target}`);
}
assert.ok(learning.indexOf('Selve jagten: søg systematisk') < learning.indexOf('Sådan omsætter RavRadar forløbet til en vurdering'), 'Ravjagten skal læres før appens scoremodel forklares');

for (const internalTerm of ['lokal score uden blandede vejrdata', 'fælles komplet scorepost', 'Supabase-session']) {
  assert.ok(!index.toLowerCase().includes(internalTerm), `Forsiden viser internt sprog: ${internalTerm}`);
  assert.ok(!infoPanel.toLowerCase().includes(internalTerm), `Zonepanelet viser internt sprog: ${internalTerm}`);
  assert.ok(!auth.toLowerCase().includes(internalTerm), `Login viser internt sprog: ${internalTerm}`);
}
assert.ok(!infoPanel.includes('RavScore vurderer ravmuligheden, ikke om turen er sikker.'), 'Zonepanelet skal forklare søgeforhold uden gentagne sikkerhedsadvarsler');
assert.ok(!assistant.includes("'Er forholdene sikre?'"), 'En sikkerhedsadvarsel må ikke være et fremhævet standardspørgsmål');
assert.match(assistant, /t\('assistant\.local\.safety'/, 'Et direkte sikkerhedsspørgsmål skal bruge den stabile sikkerhedsnøgle');
for (const safetyText of [
  'RavScore er en vurdering af ravforholdene, ikke en sikkerhedsvurdering',
  'Der RavScore bewertet Bernsteinbedingungen, nicht die Sicherheit',
  'RavScore assesses amber conditions, not safety',
]) assert.ok(i18n.includes(safetyText), `Sikkerhedssvaret mangler i det offentlige sprogkatalog: ${safetyText}`);
assert.doesNotMatch(index, />Fallback-data/, 'Kildeafsnittet skal forklare reservekilder uden internt fagsprog');
assert.doesNotMatch(app, /Seneste datasæt/, 'Den offentlige status skal sige, hvornår siden er opdateret, ikke omtale et datasæt');
assert.doesNotMatch(auth, /new Error\(['"]Supabase|message:['"]Supabase/, 'Loginfejl må ikke vise leverandørnavnet til brugeren');
assert.match(auth, /E-mail eller adgangskode er forkert/, 'En almindelig loginfejl skal oversættes til forståeligt dansk');
assert.doesNotMatch(account, /RavRadars database/, 'Kontoen skal forklare lagring uden unødigt teknisk sprog');
assert.match(account, /t\('account\.coastMissing'\)/, 'Kontoen skal bruge den stabile nøgle for manglende kyststrækning');
for (const coastMissingText of ['Kyststrækning ikke angivet', 'Küstenabschnitt nicht angegeben', 'Coastal section not provided']) {
  assert.ok(i18n.includes(coastMissingText), `Kontoens tekst for manglende kyststrækning mangler: ${coastMissingText}`);
}

console.log('Offentligt læringsmodul og almindeligt brugersprog valideret.');

import './learn-i18n-de.js?v=4.0.606';
import './learn-i18n-en.js?v=4.0.606';
import { initialiseI18n, registerI18nMessages, setLanguage } from '../i18n.js?v=4.0.606';

registerI18nMessages({ da:{
  'static.back':'Tilbage til RavRadar', 'learn.meta.title':'Lær ravjagt – RavRadar',
  'learn.meta.description':'RavRadars grundbog i ravjagt: ravets oprindelse, mobilisering, strøm, vind, bølger, kystformer, felttegn, strandjagt og wadersjagt.',
  'learn.header':'Grundbog i ravjagt', 'learn.illustration.aria':'Bølger løsner materiale, strøm fører det langs bunden, og kysten samler noget af det i et opskyl',
  'learn.svg.waves1':'Bølger kan løsne', 'learn.svg.waves2':'rav og let materiale', 'learn.svg.current':'Strømmen transporterer',
  'learn.svg.coast1':'Kysten kan', 'learn.svg.coast2':'samle materialet', 'learn.nav.aria':'Emner i grundbogen',
  'learn.footer':'Grundbogen samler RavRadars aktuelle faglige viden. Den skelner mellem dokumenteret viden, fysiske analogier og regler, som fortsat skal læres af ture.',
  'learn.journey.eyebrow':'Illustrationer fra Rav Jagt', 'learn.journey.title':'Hvor kan ravet være på vej mod et fund?',
  'learn.journey.intro':'Rav kan befinde sig flere steder i kæden. Nummereringen følger vejen fra havbund til strand, men et stykke behøver ikke passere alle steder i én ubrudt bevægelse.',
  'learn.journey.alt':'Forenklet kysttværsnit med seks mulige placeringer for rav fra havbund til strand', 'learn.journey.credit':'Illustration bygget på skitser lavet af Rav Jagt.',
  'learn.journey.1.title':'På havbunden', 'learn.journey.1.body':'Kan normalt ikke samles op. Strøm, bølger og turbulens kan senere sætte det i bevægelse.',
  'learn.journey.2.title':'I vandsøjlen uden for revlerne', 'learn.journey.2.body':'Er ikke inden for rækkevidde endnu. Strøm kan føre det mod revlerne, langs kysten eller væk.',
  'learn.journey.3.title':'På ydersiden af revlerne', 'learn.journey.3.body':'Kan nogle steder nås ved lavt vand. Bølger og strøm kan føre det over eller gennem revlesystemet.',
  'learn.journey.4.title':'Mellem revler og strand', 'learn.journey.4.body':'Kan nås med ravkese ved højere vand og nogle steder med hånden ved lavere vand. Lokale render og strømveje er afgørende.',
  'learn.journey.5.title':'I vandkanten', 'learn.journey.5.body':'Kan samles op med ravkese eller hænder. Opskyl og tilbageskyl afgør, om det bliver afleveret eller ført ud igen.',
  'learn.journey.6.title':'På stranden', 'learn.journey.6.body':'Kan samles op, indtil nyt vand, vind, sand eller andre strandgæster flytter det.',
  'learn.journey.note':'Vigtigt: Tegningen viser mulige placeringer og transporttrin, ikke en garanti for, at rav altid følger samme rute.',
  'learn.journey.thanks':'Tak til Rav Jagt for hans illustrationer og hjælpen undervejs med RavRadar.',
  'learn.journey.follow':'Følg ham på Facebook og YouTube, og lær en masse spændende om rav.',
  'learn.temperature.title':'Koldt vand kan gøre rav lettere at mobilisere:',
  'learn.temperature.body':'Når vandet bliver koldere, bliver det normalt tættere, og ravet får større opdrift. Det meste rav synker stadig, men den mindre forskel mellem ravets og vandets tæthed kan gøre det lettere for bølger og turbulens at løfte og sætte ravet i bevægelse. Temperaturen virker sammen med saltindhold, bølger, strøm, vandstand og adgang til ravførende lag; den kan ikke alene love fund.',
  'learn.temperature.video':'Vil du vide mere, så se denne video fra Rav Jagt.',
} });

registerI18nMessages({
  de:{
    'learn.journey.eyebrow':'Illustrationen von Rav Jagt', 'learn.journey.title':'Wo kann sich Bernstein auf dem Weg zum Fund befinden?',
    'learn.journey.intro':'Bernstein kann an mehreren Stellen der Kette liegen. Die Nummern folgen dem Weg vom Meeresboden zum Strand; ein Stück muss jedoch nicht alle Stationen in einer Bewegung passieren.',
    'learn.journey.alt':'Vereinfachter Küstenquerschnitt mit sechs möglichen Bernsteinpositionen vom Meeresboden bis zum Strand', 'learn.journey.credit':'Illustration nach Skizzen von Rav Jagt.',
    'learn.journey.1.title':'Auf dem Meeresboden', 'learn.journey.1.body':'Normalerweise nicht erreichbar. Strömung, Wellen und Turbulenz können ihn später mobilisieren.',
    'learn.journey.2.title':'In der Wassersäule vor den Sandbänken', 'learn.journey.2.body':'Noch außer Reichweite. Strömung kann ihn zu den Sandbänken, entlang der Küste oder hinaus führen.',
    'learn.journey.3.title':'Außenseite der Sandbänke', 'learn.journey.3.body':'Mancherorts bei Niedrigwasser erreichbar. Wellen und Strömung können ihn über oder durch das System führen.',
    'learn.journey.4.title':'Zwischen Sandbänken und Strand', 'learn.journey.4.body':'Bei höherem Wasser mit Kescher und bei niedrigerem teils von Hand erreichbar. Lokale Rinnen und Strömungswege sind entscheidend.',
    'learn.journey.5.title':'An der Wasserkante', 'learn.journey.5.body':'Mit Kescher oder Händen erreichbar. Auflauf und Rücklauf entscheiden über Ablagerung oder erneuten Abtransport.',
    'learn.journey.6.title':'Am Strand', 'learn.journey.6.body':'Kann aufgehoben werden, bis Wasser, Wind, Sand oder andere Strandbesucher ihn bewegen.',
    'learn.journey.note':'Wichtig: Die Zeichnung zeigt mögliche Positionen und Transportschritte, keine feste Route oder Fundgarantie.',
    'learn.journey.thanks':'Vielen Dank an Rav Jagt für seine Illustrationen und seine Unterstützung bei der Entwicklung von RavRadar.',
    'learn.journey.follow':'Folgt ihm auf Facebook und YouTube und erfahrt viel Spannendes über Bernstein.',
    'learn.temperature.title':'Kaltes Wasser kann Bernstein leichter mobilisierbar machen:',
    'learn.temperature.body':'Kälteres Wasser ist gewöhnlich dichter und gibt Bernstein mehr Auftrieb. Der meiste Bernstein sinkt weiterhin, doch der kleinere Dichteunterschied kann es Wellen und Turbulenz erleichtern, ihn anzuheben und zu mobilisieren. Temperatur wirkt zusammen mit Salzgehalt, Wellen, Strömung, Wasserstand und zugänglichen Bernsteinschichten; allein verspricht sie keinen Fund.',
    'learn.temperature.video':'Mehr dazu zeigt dieses Video von Rav Jagt.'
  },
  en:{
    'learn.journey.eyebrow':'Illustrations by Rav Jagt', 'learn.journey.title':'Where can amber be on its way towards a find?',
    'learn.journey.intro':'Amber can occupy several places in the chain. The numbering follows the route from seabed to beach, but a piece need not pass every position in one uninterrupted movement.',
    'learn.journey.alt':'Simplified coastal cross-section with six possible amber positions from seabed to beach', 'learn.journey.credit':'Illustration based on sketches by Rav Jagt.',
    'learn.journey.1.title':'On the seabed', 'learn.journey.1.body':'Normally out of reach. Current, waves and turbulence may mobilise it later.',
    'learn.journey.2.title':'In the water column outside the bars', 'learn.journey.2.body':'Not within reach yet. Current may carry it towards the bars, alongshore or offshore.',
    'learn.journey.3.title':'On the outer side of the bars', 'learn.journey.3.body':'Reachable in some places at low water. Waves and current may carry it over or through the bar system.',
    'learn.journey.4.title':'Between bars and beach', 'learn.journey.4.body':'Reachable with a net at higher water and sometimes by hand at lower water. Local channels and flow paths are decisive.',
    'learn.journey.5.title':'At the waterline', 'learn.journey.5.body':'Reachable with a net or hands. Swash and backwash determine whether it is deposited or carried out again.',
    'learn.journey.6.title':'On the beach', 'learn.journey.6.body':'Can be picked up until water, wind, sand or other beach visitors move it.',
    'learn.journey.note':'Important: The drawing shows possible positions and transport steps, not a fixed route or guarantee of a find.',
    'learn.journey.thanks':'Thank you to Rav Jagt for his illustrations and his help along the way with RavRadar.',
    'learn.journey.follow':'Follow him on Facebook and YouTube and learn lots of fascinating things about amber.',
    'learn.temperature.title':'Cold water can make amber easier to mobilise:',
    'learn.temperature.body':'Colder water is normally denser and gives amber more buoyancy. Most amber still sinks, but the smaller density difference can make it easier for waves and turbulence to lift and mobilise it. Temperature works together with salinity, waves, current, water level and access to amber-bearing layers; it cannot promise a find on its own.',
    'learn.temperature.video':'To learn more, watch this video from Rav Jagt.'
  }
});

if (globalThis.location?.pathname.endsWith('/learn-international.html')) {
  const edition = new URL(location.href);
  const language = edition.searchParams.get('lang');
  if (language === 'de' || language === 'en') {
    setLanguage(language);
    edition.searchParams.delete('lang');
    history.replaceState(history.state, '', edition);
  }
  document.querySelector('[data-language="da"]')?.addEventListener('click', event => {
    event.stopImmediatePropagation();
    const danishGuide = new URL('./learn.html?lang=da', location.href);
    danishGuide.hash = location.hash;
    location.assign(danishGuide);
  });
}

initialiseI18n();
